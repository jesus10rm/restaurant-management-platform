export function getCoverManagerUrl(value = process.env.COVERMANAGER_URL ?? process.env.NEXT_PUBLIC_COVERMANAGER_URL): string | null {
  if (!value?.trim()) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    if (url.hostname !== "covermanager.com" && !url.hostname.endsWith(".covermanager.com")) return null;
    return url.toString();
  } catch { return null; }
}

export function getReservationLink(phone?: string | null) {
  const url = getCoverManagerUrl();
  if (url) return { href: url, label: "Reservar mesa", shortLabel: "Reservar", external: true };
  const number = phone?.replace(/[^+0-9]/g, "");
  return number
    ? { href: "tel:" + number, label: "Reservar por teléfono", shortLabel: "Llamar", external: false }
    : { href: "/contacto", label: "Consultar reservas", shortLabel: "Contacto", external: false };
}
