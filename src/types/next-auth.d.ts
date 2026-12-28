import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      authVersion: string;
    } & DefaultSession["user"];
  }
  interface User { authVersion?: string }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    authVersion?: string;
  }
}
