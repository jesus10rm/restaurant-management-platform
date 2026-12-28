import { isValidServiceDate } from "@/lib/service-date";

export const publicItemWhere = { active: true, category: { active: true } } as const;

export function publishedDailyMenuWhere(serviceDate: string) {
  if (!isValidServiceDate(serviceDate)) throw new Error("Fecha de servicio inválida");
  return { serviceDate, published: true } as const;
}

export function dailyMenuPublicationError(menu: {
  published: boolean; startersText: string; mainsText: string; ricesText: string;
}) {
  if (!menu.published) return null;
  if (!menu.startersText.trim() || !(menu.mainsText.trim() || menu.ricesText.trim())) {
    return "Para publicar, añade al menos un entrante y un principal o arroz. Puedes guardar un borrador incompleto.";
  }
  return null;
}

export function specialMenuIsComplete(menu: { structuredEntries?: boolean; secciones: { items: { nombre: string }[]; entries?: { name: string }[] }[] }) {
  return menu.secciones.length > 0 && menu.secciones.every(section => {
    const names = menu.structuredEntries ? (section.entries ?? []).map(entry => entry.name) : section.items.map(item => item.nombre);
    return names.length > 0 && names.every(name => name.trim().length > 0);
  });
}

export function hasReviewedDietaryInfo(item: { dietaryInfoReviewedAt: Date | null }) {
  return Boolean(item.dietaryInfoReviewedAt);
}

export type DietaryFilter = "" | "isVegetarian" | "isVegan" | "isGlutenFree";
export function matchesDietaryFilter(item: { dietaryInfoReviewedAt: Date | null; isVegetarian: boolean; isVegan: boolean; isGlutenFree: boolean }, filter: DietaryFilter) {
  return !filter || (hasReviewedDietaryInfo(item) && item[filter] === true);
}
