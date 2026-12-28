import { Badge } from "@/components/ui/badge";
import { entryFood, type MenuEntryWithFood } from "@/lib/menu-entries";

export function PreparationList({ entries }: { entries: MenuEntryWithFood[] }) {
  if (!entries.length) return null;
  return <ul className="space-y-4">{entries.map(entry => {
    const food = entryFood(entry);
    return <li key={entry.id} className="space-y-1 border-b border-border pb-3 last:border-0">
      <p className="font-medium text-foreground">{food?.name ?? entry.name}</p>
      {food?.description && <p className="text-sm text-muted-foreground">{food.description}</p>}
      {food?.dietaryInfoReviewedAt && <div className="flex flex-wrap gap-1">
        {food.isVegetarian && <Badge variant="outline">Vegetariano</Badge>}
        {food.isVegan && <Badge variant="outline">Vegano</Badge>}
        {food.isGlutenFree && <Badge variant="outline">Sin gluten</Badge>}
      </div>}
      <p className="text-xs text-muted-foreground">{food?.allergensReviewedAt
        ? food.allergens.length ? `Alérgenos declarados: ${food.allergens.map(a => a.allergen.name).join(", ")}.` : "Información revisada; sin alérgenos declarados."
        : "Alérgenos: información pendiente de confirmar."}</p>
    </li>;
  })}</ul>;
}

export function AllergenNotice({ text }: { text?: string | null }) {
  return text?.trim() ? <p className="mx-auto mt-6 max-w-4xl whitespace-pre-line rounded-md border border-border p-4 text-sm text-muted-foreground">{text}</p> : null;
}
