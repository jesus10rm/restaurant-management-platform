import { put, del } from "@vercel/blob";

const MAX_SIZE_BYTES = 4 * 1024 * 1024; // 4 MB
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

export async function uploadMenuImage(file: File): Promise<string> {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error(
      "Formato de imagen no soportado. Usa JPG, PNG, WEBP o AVIF."
    );
  }
  if (file.size > MAX_SIZE_BYTES) {
    throw new Error("La imagen no puede superar 4 MB.");
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error(
      "La subida de fotos todavía no está disponible. Contacta con la persona que mantiene la web. Puedes guardar el plato sin añadir una foto."
    );
  }

  try {
    const blob = await put(`platos/${crypto.randomUUID()}-${file.name}`, file, {
      access: "public",
    });
    return blob.url;
  } catch (error) {
    console.error("No se pudo subir la imagen del plato:", error);
    throw new Error("No se pudo subir la foto. Inténtalo de nuevo o retira la foto seleccionada para guardar el plato sin ella.");
  }
}

/**
 * Borra una imagen antigua de Vercel Blob al sustituirla por una nueva.
 * Es limpieza de mantenimiento, no una operación crítica: los errores se
 * registran pero nunca deben tumbar el guardado del plato, y las URLs que
 * no pertenecen a nuestro store (p. ej. rutas locales heredadas del seed)
 * se ignoran sin intentarlo.
 */
export async function deleteMenuImage(url: string): Promise<void> {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" || !/^[a-z0-9-]+\.public\.blob\.vercel-storage\.com$/.test(parsed.hostname) || !parsed.pathname.startsWith("/platos/")) return;
  } catch { return; }
  if (!process.env.BLOB_READ_WRITE_TOKEN) return;

  try {
    await del(url);
  } catch (error) {
    console.error("No se pudo borrar la imagen antigua de Vercel Blob:", error);
  }
}
