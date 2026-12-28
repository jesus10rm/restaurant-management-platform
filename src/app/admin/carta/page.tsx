import { requireAdminPage } from "@/lib/admin-auth";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { matchesCartaFilters, type CartaFilters } from "@/lib/food-review";
import type { Metadata } from "next";
import { Plus, Pencil } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { prisma } from "@/lib/prisma";
import { formatMenuPrice } from "@/lib/utils";
import { CategoryDialog } from "./category-dialog";
import { ItemDialog } from "./item-dialog";
import { DeleteButton } from "@/components/admin/delete-button";
import { ActiveSwitch } from "@/components/admin/active-switch";
import {
  deleteCategory,
  deleteItem,
  toggleCategoryActive,
  toggleItemActive,
} from "./actions";

export const metadata: Metadata = {
  title: "Carta",
};

export default async function AdminCartaPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdminPage();
  const params = await searchParams;
  const filters: CartaFilters = Object.fromEntries(["q", "category", "review", "visibility", "photo"].map(key => [key, typeof params[key] === "string" ? params[key] : ""]));
  const [categories, allergens] = await Promise.all([
    prisma.menuCategory.findMany({
      orderBy: { order: "asc" },
      include: {
        items: {
          orderBy: { order: "asc" },
          include: { allergens: { include: { allergen: true } } },
        },
      },
    }),
    prisma.allergen.findMany({
      where: { active: true },
      orderBy: [{ order: "asc" }, { name: "asc" }],
      select: { id: true, name: true },
    }),
  ]);

  const categoryOptions = categories.map((c) => ({ id: c.id, name: c.name }));
  const filtering = Object.values(filters).some(Boolean);
  const filteredCategories = categories.map(category => ({ ...category, items: category.items.filter(item => matchesCartaFilters(item, category, filters)) })).filter(category => !filtering || category.items.length > 0 || (filters.visibility === "hidden" && !category.active && !filters.q && !filters.review && !filters.photo && (!filters.category || filters.category === category.id)));
  const total = filteredCategories.reduce((count, category) => count + category.items.length, 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl italic text-foreground">
            Carta
          </h1>
          <p className="mt-1 text-muted-foreground">
            Gestiona las categorías y los platos que se muestran en la web.
          </p>
        </div>
        <CategoryDialog
          triggerLabel={
            <>
              <Plus className="size-4" />
              Nueva categoría
            </>
          }
        />
      </div>

      <form method="get" action="/admin/carta" className="grid gap-3 rounded-md border border-border p-4 sm:grid-cols-2 xl:grid-cols-3">
        <label className="space-y-2 text-sm">Buscar platos<Input name="q" type="search" defaultValue={filters.q} placeholder="Nombre o descripción" /></label>
        {[
          ["category", "Categoría", [["", "Todas las categorías"], ...categoryOptions.map(category => [category.id, category.name])]],
          ["review", "Revisión", [["", "Todos los estados"], ["pending", "Pendientes de revisión"], ["reviewed", "Ambas revisiones confirmadas"]]],
          ["visibility", "Visibilidad", [["", "Todos los platos"], ["visible", "Visibles"], ["hidden", "Ocultos (incluye categoría)"]]],
          ["photo", "Fotografía", [["", "Con o sin fotografía"], ["missing", "Sin fotografía"]]],
        ].map(([name, label, options]) => <label key={name as string} className="space-y-2 text-sm">{label as string}<select name={name as string} defaultValue={filters[name as keyof CartaFilters]} className="block min-h-11 w-full min-w-0 rounded-md border border-input bg-background px-3">{(options as string[][]).map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select></label>)}
        <div className="flex flex-wrap items-end gap-3"><Button type="submit">Aplicar filtros</Button><Link href="/admin/carta" className="inline-flex min-h-11 items-center text-sm underline">Limpiar filtros</Link></div>
      </form>
      <p role="status" className="text-sm text-muted-foreground">{total} platos encontrados. Revisado significa que alérgenos y características dietarias están confirmados.</p>
      {filtering && total === 0 && <p>No hay platos que coincidan con estos filtros. <Link href="/admin/carta" className="inline-flex min-h-11 items-center underline">Ver todos los platos</Link></p>}

      {categories.length === 0 && (
        <p className="text-muted-foreground">
          Todavía no hay categorías. Crea la primera para empezar a montar la
          carta.
        </p>
      )}

      {filteredCategories.map((category) => (
        <Card key={category.id}>
          <CardHeader className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 flex-wrap items-center gap-3">
              <CardTitle>{category.name}</CardTitle>
              {!category.active && <Badge variant="outline">Oculta</Badge>}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ActiveSwitch
                label={`Publicar ${category.name}`}
                checked={category.active}
                onToggle={toggleCategoryActive.bind(null, category.id)}
              />
              <CategoryDialog
                category={category}
                triggerVariant="ghost"
                triggerSize="icon"
                triggerLabel={<><Pencil className="size-4" /><span className="sr-only">Editar {category.name}</span></>}
              />
              <DeleteButton
                confirmMessage={`¿Eliminar la categoría "${category.name}" y todos sus platos?`}
                action={deleteCategory.bind(null, category.id)}
              />
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {category.items.map((item) => (
              <div
                key={item.id}
                className="flex min-w-0 flex-wrap items-center gap-3 rounded-md border border-border px-3 py-3"
              >
                <div className="min-w-0 basis-full xl:flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-foreground">{item.name}</p>
                    {item.isFeatured && (
                      <Badge variant="secondary">Destacado</Badge>
                    )}
                    {!item.active && (
                      <Badge variant="outline">Oculto</Badge>
                    )}
                    {!item.allergensReviewedAt && (
                      <Badge variant="outline">Alérgenos pendientes</Badge>
                    )}
                    {!item.dietaryInfoReviewedAt && (
                      <Badge variant="outline">Dieta pendiente</Badge>
                    )}
                  </div>
                  {item.description && (
                    <p className="text-sm text-muted-foreground">
                      {item.description}
                    </p>
                  )}
                </div>
                <span className="whitespace-nowrap font-semibold text-primary">
                  {formatMenuPrice(item)}
                </span>
                <div className="ml-auto flex flex-wrap items-center gap-2">
                <ActiveSwitch
                label={`Publicar ${item.name}`}
                checked={item.active}
                  onToggle={toggleItemActive.bind(null, item.id)}
                />
                <ItemDialog
                  item={item}
                  categories={categoryOptions}
                  allergens={allergens}
                  triggerVariant="ghost"
                  triggerSize="icon"
                  triggerLabel={<><Pencil className="size-4" /><span className="sr-only">Editar {item.name}</span></>}
                />
                <DeleteButton
                  confirmMessage={`¿Eliminar el plato "${item.name}"?`}
                  action={deleteItem.bind(null, item.id)}
                />
                </div>
              </div>
            ))}

            <ItemDialog
              categories={categoryOptions}
              allergens={allergens}
              defaultCategoryId={category.id}
              triggerVariant="outline"
              triggerSize="sm"
              triggerClassName="max-w-full whitespace-normal text-left"
              triggerLabel={
                <>
                  <Plus className="size-4" />
                  Nuevo plato en {category.name}
                </>
              }
            />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
