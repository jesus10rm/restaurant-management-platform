import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { getRestaurantInfo } from "@/lib/restaurant";
import { getPublicSiteUrl } from "@/lib/site-url";


export async function generateMetadata(): Promise<Metadata> {
  const info = await getRestaurantInfo();
  const siteName = info?.name ?? "Bistro Demo";
  const title = `${siteName} — Restaurante`;
  const description =
    info?.description?.trim() ||
    "Consulta la carta, los menús, los horarios y la ubicación del restaurante.";
  const siteUrl = getPublicSiteUrl();

  return {
    metadataBase: siteUrl ?? undefined,
    title: { default: title, template: `%s · ${siteName}` },
    description,
    robots: { index: false, follow: false },
    openGraph: {
      type: "website",
      locale: "es_ES",
      siteName,
      title,
      description,
      ...(siteUrl ? { url: siteUrl } : {}),
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
