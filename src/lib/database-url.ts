import path from "node:path";

/** Resolve SQLite consistently for Prisma CLI and the application from project root. */
export function resolveDatabaseUrl(value = process.env.DATABASE_URL) {
  if (!value?.startsWith("file:")) {
    throw new Error("DATABASE_URL debe indicar una base SQLite file: explícita.");
  }
  const filename = value.slice(5);
  if (!filename || filename.includes("?")) throw new Error("DATABASE_URL SQLite inválida.");
  return `file:${path.resolve(filename).replaceAll("\\", "/")}`;
}
