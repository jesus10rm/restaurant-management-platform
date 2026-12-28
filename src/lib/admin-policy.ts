export type AdminIdentity = { id: string; email: string; authVersion: string };

export function readAdminIdentity(session: unknown): AdminIdentity | null {
  if (!session || typeof session !== "object" || !("user" in session)) return null;
  const user = session.user;
  if (!user || typeof user !== "object") return null;
  if (!("id" in user) || typeof user.id !== "string" || !user.id) return null;
  if (!("email" in user) || typeof user.email !== "string" || !user.email) return null;
  if (!("authVersion" in user) || typeof user.authVersion !== "string" || !user.authVersion) return null;
  return { id: user.id, email: user.email, authVersion: user.authVersion };
}

export async function verifyAdminIdentity(
  session: unknown,
  lookup: (id: string) => Promise<{ id: string; email: string; updatedAt: Date } | null>
) {
  const identity = readAdminIdentity(session);
  if (!identity) return null;
  const admin = await lookup(identity.id);
  return admin && admin.email === identity.email && admin.updatedAt.toISOString() === identity.authVersion
    ? admin : null;
}
