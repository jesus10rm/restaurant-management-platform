import { prisma } from "@/lib/prisma";
import { verifyAdminIdentity } from "@/lib/admin-policy";

export function findAdminForSession(session: unknown) {
  return verifyAdminIdentity(session, (id) => prisma.adminUser.findUnique({
    where: { id }, select: { id: true, email: true, updatedAt: true },
  }));
}
