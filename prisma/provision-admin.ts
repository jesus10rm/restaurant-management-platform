import "dotenv/config";
import { resolveDatabaseUrl } from "../src/lib/database-url";
import bcrypt from "bcryptjs";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { z } from "zod";
import { PrismaClient } from "../src/generated/prisma/client";

const adminSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(12),
  name: z.string().trim().min(1),
});

async function main() {
  const parsed = adminSchema.safeParse({
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
    name: process.env.ADMIN_NAME || "Administrador",
  });

  if (!parsed.success) {
    throw new Error(
      "Define ADMIN_EMAIL válido y ADMIN_PASSWORD de al menos 12 caracteres en el entorno."
    );
  }

  const adapter = new PrismaBetterSqlite3({
    url: resolveDatabaseUrl(),
  });
  const prisma = new PrismaClient({ adapter });

  try {
    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const user = await prisma.adminUser.upsert({
      where: { email: parsed.data.email.toLowerCase() },
      update: { passwordHash, name: parsed.data.name },
      create: {
        email: parsed.data.email.toLowerCase(),
        passwordHash,
        name: parsed.data.name,
      },
      select: { email: true },
    });

    console.log(`Administrador ${user.email} listo.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});