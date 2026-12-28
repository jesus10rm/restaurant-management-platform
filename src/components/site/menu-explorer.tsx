"use client";

import { useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { isDemoPhoto } from "@/lib/demo-photos";
import { Leaf, Sprout, WheatOff, Star, Search, X } from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { hasReviewedDietaryInfo, matchesDietaryFilter, type DietaryFilter } from "@/lib/menu-policy";
import { cn, formatMenuPrice } from "@/lib/utils";

const DIETARY_BADGE_CLASS = "gap-1 border-primary/30 bg-primary/5 text-primary";

export type MenuExplorerItem = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  halfPrice: number | null;
  priceUnit: string | null;
  imageUrl: string | null;
  isVegetarian: boolean;
  isVegan: boolean;
  isGlutenFree: boolean;
  isFeatured: boolean;
  dietaryInfoReviewedAt: Date | null;
  allergensReviewedAt: Date | null;
  allergens: { allergen: { name: string } }[];
};

export type MenuExplorerCategory = {
  id: string;
  name: string;
  slug: string;
  items: MenuExplorerItem[];
};

export function MenuExplorer({
  categories,
}: {
  categories: MenuExplorerCategory[];
}) {
  const [active, setActive] = useState(categories[0]?.slug ?? "");
  const [query, setQuery] = useState("");
  const [diet, setDiet] = useState<DietaryFilter>("");
  const searchInput = useRef<HTMLInputElement>(null);
  const clearSearch = () => { setQuery(""); setDiet(""); searchInput.current?.focus(); };
  const activeCategory =
    categories.find((c) => c.slug === active) ?? categories[0];
  const normalizedQuery = query
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es");
  const filtering = Boolean(normalizedQuery || diet);
  const searchResults = filtering
    ? categories.flatMap((category) =>
        category.items
          .filter((item) => matchesDietaryFilter(item, diet) &&
            `${item.name} ${item.description ?? ""}`
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, "")
              .toLocaleLowerCase("es")
              .includes(normalizedQuery)
          )
          .map((item) => ({ ...item, categoryName: category.name }))
      )
    : [];
  const visibleItems = filtering
    ? searchResults
    : (activeCategory?.items ?? []).map((item) => ({
        ...item,
        categoryName: activeCategory?.name ?? "",
      }));

  return (
    <Tabs value={active} onValueChange={setActive}>
      <div className="mx-auto max-w-2xl">
        <Label htmlFor="menu-search" className="sr-only">
          Buscar platos por nombre o descripción
        </Label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            ref={searchInput}
            id="menu-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar en la carta"
            className="min-h-11 pl-10 pr-12"
          />
          {query && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1/2 -translate-y-1/2"
              aria-label="Limpiar búsqueda"
              onClick={clearSearch}
            >
              <X className="size-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>

      <div className="mx-auto mt-4 w-full max-w-2xl space-y-2">
        <Label htmlFor="diet-filter">Características confirmadas por el restaurante</Label>
        <select id="diet-filter" value={diet} onChange={event => setDiet(event.target.value as DietaryFilter)} className="min-h-11 w-full rounded-md border border-input bg-background px-3">
          <option value="">Todos los platos</option><option value="isVegetarian">Vegetariano</option><option value="isVegan">Vegano</option><option value="isGlutenFree">Sin gluten</option>
        </select>
        {diet && <p className="text-sm text-muted-foreground">Solo aparecen platos con esta característica revisada. Este filtro no confirma la ausencia de otros alérgenos.</p>}
      </div>

      {!filtering && (
      <TabsList
        aria-label="Categorías de la carta"
        className="mx-auto flex h-auto max-w-full flex-wrap justify-start gap-2 bg-transparent p-1 sm:justify-center"
      >
        {categories.map((category) => (
          <TabsTrigger
            key={category.slug}
            value={category.slug}
            className="min-h-11 shrink-0 rounded-full border border-border px-4 py-2 text-sm data-active:border-primary data-active:bg-primary data-active:text-primary-foreground"
          >
            {category.name}
          </TabsTrigger>
        ))}
      </TabsList>
      )}

      {filtering && (
        <p className="mt-6 text-center text-sm text-muted-foreground" aria-live="polite">
          {searchResults.length} {searchResults.length === 1 ? "resultado" : "resultados"} en toda la carta
        </p>
      )}

      <MenuResults searching={filtering} active={active}>
        <h2 className="col-span-full font-heading text-xl">{filtering ? "Resultados de búsqueda" : activeCategory?.name ?? "Carta"}</h2>
        {visibleItems.map((item) => (
          <Card
            key={item.id}
            className={cn(
              "min-w-0 overflow-hidden transition-shadow hover:shadow-md",
              item.isFeatured && "border-primary/40"
            )}
          >
            <CardContent>
              <div className="flex items-start gap-3">
              {item.imageUrl && <Image src={item.imageUrl} unoptimized={isDemoPhoto(item.imageUrl)} alt="" width={96} height={96} sizes="80px" className="size-20 shrink-0 rounded-md object-cover" />}
              <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="flex min-w-0 items-center gap-2 break-words font-heading text-lg text-foreground">
                  {item.isFeatured && (
                    <Star className="size-4 fill-primary text-primary" />
                  )}
                  {item.name}
                </h3>
                <div className="text-left">
                  <span className="whitespace-nowrap font-semibold text-primary">
                    {formatMenuPrice(item)}
                  </span>
                  {item.halfPrice != null && (
                    <p className="text-[11px] text-muted-foreground">
                      Media ración / Ración
                    </p>
                  )}
                </div>
              </div>
              {item.description && (
                <p className="mt-2 text-sm text-muted-foreground">
                  {item.description}
                </p>
              )}
              </div>
              </div>
              {filtering && (
                <Badge variant="secondary" className="mt-3">
                  {item.categoryName}
                </Badge>
              )}
              {hasReviewedDietaryInfo(item) &&
                (item.isVegetarian || item.isVegan || item.isGlutenFree) && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {item.isVegan && (
                    <Badge variant="outline" className={DIETARY_BADGE_CLASS}>
                      <Sprout className="size-3" /> Vegano
                    </Badge>
                  )}
                  {item.isVegetarian && !item.isVegan && (
                    <Badge variant="outline" className={DIETARY_BADGE_CLASS}>
                      <Leaf className="size-3" /> Vegetariano
                    </Badge>
                  )}
                  {item.isGlutenFree && (
                    <Badge variant="outline" className={DIETARY_BADGE_CLASS}>
                      <WheatOff className="size-3" /> Sin gluten
                    </Badge>
                  )}
                </div>
              )}
              <div className="mt-4 border-t border-border pt-3">
                <p className="text-xs font-medium text-foreground">Alérgenos</p>
                {item.allergensReviewedAt ? (
                  item.allergens.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {item.allergens.map(({ allergen }) => (
                        <Badge key={allergen.name} variant="outline">
                          {allergen.name}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-1 text-sm text-muted-foreground">
                      Información revisada; sin alérgenos declarados.
                    </p>
                  )
                ) : (
                  <p className="mt-1 text-sm text-muted-foreground">
                    Información pendiente de confirmar.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
        {visibleItems.length === 0 && (
          <div className="col-span-full py-8 text-center">
            <p className="text-muted-foreground">
              {filtering
                ? "No encontramos platos con esos filtros confirmados."
                : "Próximamente nuevos platos en esta categoría."}
            </p>
            {filtering && (
              <Button
                type="button"
                variant="outline"
                className="mt-4 min-h-11"
                onClick={clearSearch}
              >
                Limpiar búsqueda
              </Button>
            )}
          </div>
        )}
      </MenuResults>
    </Tabs>
  );
}

function MenuResults({ searching, active, children }: { searching: boolean; active: string; children: ReactNode }) {
  const className = "mt-8 grid items-start gap-5 sm:grid-cols-2";
  return searching ? <div role="region" aria-label="Resultados de búsqueda" className={className}>{children}</div> : <TabsContent value={active} className={className}>{children}</TabsContent>;
}
