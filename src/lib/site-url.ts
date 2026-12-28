export function getPublicSiteUrl(): URL | null {
  const configuredUrl = process.env.SITE_URL?.trim();
  if (!configuredUrl) {
    return process.env.NODE_ENV === "production"
      ? null
      : new URL("http://localhost:3000");
  }

  try {
    const url = new URL(configuredUrl);
    if (url.protocol === "https:") return url;
    if (
      process.env.NODE_ENV !== "production" &&
      url.protocol === "http:" &&
      ["localhost", "127.0.0.1"].includes(url.hostname)
    ) {
      return url;
    }
  } catch {
    return null;
  }

  return null;
}