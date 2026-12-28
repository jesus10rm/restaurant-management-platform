/** Single-process protection. Shared edge limits must be configured at deployment. */
export function createLoginLimiter(now = Date.now) {
  const accounts = new Map<string, { count: number; expires: number }>();
  let globalWindow = { count: 0, expires: 0 };
  return {
    consume(email: string) {
      const time = now();
      for (const [key, entry] of accounts) if (entry.expires <= time) accounts.delete(key);
      if (globalWindow.expires <= time) globalWindow = { count: 0, expires: time + 60_000 };
      if (globalWindow.count >= 200) return false;
      globalWindow.count += 1;
      const key = email.trim().toLowerCase();
      const entry = accounts.get(key) ?? { count: 0, expires: time + 15 * 60_000 };
      if (entry.count >= 5 || (!accounts.has(key) && accounts.size >= 1000)) return false;
      entry.count += 1;
      accounts.set(key, entry);
      return true;
    },
    clear(email: string) { accounts.delete(email.trim().toLowerCase()); },
  };
}

const globalLimiter = globalThis as typeof globalThis & { bistroDemoLoginLimiter?: ReturnType<typeof createLoginLimiter> };
export const loginLimiter = globalLimiter.bistroDemoLoginLimiter ??= createLoginLimiter();
