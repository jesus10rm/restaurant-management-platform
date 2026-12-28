import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { loginLimiter } from "@/lib/login-limiter";

export const { handlers, signIn, signOut, auth } = NextAuth({
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  pages: {
    signIn: "/login",
  },
  providers: [
    Credentials({
      credentials: {
        email: {},
        password: {},
      },
      authorize: async (credentials) => {
        const email = credentials?.email;
        const password = credentials?.password;
        if (typeof email !== "string" || typeof password !== "string") {
          return null;
        }

        if (email.length > 254 || password.length > 1024) return null;
        const normalizedEmail = email.toLowerCase().trim();
        if (!loginLimiter.consume(normalizedEmail)) return null;
        const user = await prisma.adminUser.findUnique({
          where: { email: normalizedEmail },
        });
        if (!user) return null;

        const isValid = await bcrypt.compare(password, user.passwordHash);
        if (!isValid) return null;

        loginLimiter.clear(normalizedEmail);
        return { id: user.id, email: user.email, name: user.name, authVersion: user.updatedAt.toISOString() };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.authVersion = user.authVersion;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.authVersion = token.authVersion as string;
      }
      return session;
    },
  },
});
