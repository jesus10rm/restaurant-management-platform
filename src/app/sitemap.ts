import type { MetadataRoute } from "next";

// The fictional restaurant must not be indexed as a real business.
export default function sitemap(): MetadataRoute.Sitemap {
  return [];
}
