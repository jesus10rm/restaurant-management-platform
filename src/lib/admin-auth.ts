import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { findAdminForSession } from "@/lib/admin-identity";

export async function requireAdmin() {
  const admin = await findAdminForSession(await auth());
  if (!admin) throw new Error("No autorizado");
  return admin;
}

export async function requireAdminPage() {
  const admin = await findAdminForSession(await auth());
  if (!admin) redirect("/login");
  return admin;
}
