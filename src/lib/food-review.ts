type FoodInformation = {
  name: string;
  description?: string | null;
  isVegetarian: boolean;
  isVegan: boolean;
  isGlutenFree: boolean;
};

/** Never interpret ingredients from prose: changed food text requires review. */
export function foodChanges(before: FoodInformation & { allergens: { allergenId: string }[] }, after: FoodInformation & { allergenIds: string[] }) {
  const textChanged = before.name !== after.name || (before.description ?? "") !== (after.description ?? "");
  return {
    dietary: textChanged || before.isVegetarian !== after.isVegetarian || before.isVegan !== after.isVegan || before.isGlutenFree !== after.isGlutenFree,
    allergens: textChanged || JSON.stringify(before.allergens.map(a => a.allergenId).sort()) !== JSON.stringify([...new Set(after.allergenIds)].sort()),
  };
}

export function reviewDate(previous: Date | null, changed: boolean, confirm: boolean, clear: boolean, now: Date) {
  if (clear) return null;
  if (confirm) return now;
  return changed ? null : previous;
}

export type CartaFilters = { q?: string; category?: string; review?: string; visibility?: string; photo?: string };
type FilterItem = {
  name: string; description: string | null; active: boolean; imageUrl: string | null;
  dietaryInfoReviewedAt: Date | null; allergensReviewedAt: Date | null;
};
export function matchesCartaFilters(item: FilterItem, category: { id: string; active: boolean }, filters: CartaFilters) {
  const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es");
  const reviewed = Boolean(item.dietaryInfoReviewedAt && item.allergensReviewedAt);
  const visible = item.active && category.active;
  return (!filters.q || normalize(`${item.name} ${item.description ?? ""}`).includes(normalize(filters.q.trim())))
    && (!filters.category || category.id === filters.category)
    && (filters.review !== "pending" || !reviewed)
    && (filters.review !== "reviewed" || reviewed)
    && (filters.visibility !== "hidden" || !visible)
    && (filters.visibility !== "visible" || visible)
    && (filters.photo !== "missing" || !item.imageUrl);
}
