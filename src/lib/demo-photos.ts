// Demo dish photos are served by Wikimedia Commons (credits in README.md).
// The browser loads them directly, without going through the Next.js optimizer.
export const isDemoPhoto = (url: string) =>
  url.startsWith("https://commons.wikimedia.org/wiki/Special:FilePath/");
