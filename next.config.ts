import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
      },
    ],
    // El optimizador fuerza "attachment" por defecto (piensa en proxys de
    // imágenes remotas arbitrarias). Aquí el dominio ya está restringido a
    // nuestro propio store de Blob y las subidas solo aceptan raster seguro
    // (jpg/png/webp/avif, sin SVG), así que "inline" es seguro y necesario
    // para que las fotos se puedan ver embebidas en <img>/<Image>.
    contentDispositionType: "inline",
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "8mb",
    },
  },
};

export default nextConfig;
