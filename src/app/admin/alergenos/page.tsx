import { requireAdminPage } from "@/lib/admin-auth";
import type { Metadata } from "next";
import { Plus, Pencil } from "lucide-react";
import { ActiveSwitch } from "@/components/admin/active-switch";
import { DeleteButton } from "@/components/admin/delete-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { AllergenDialog } from "./allergen-dialog";
import { deleteAllergen, toggleAllergenActive } from "./actions";

export const metadata: Metadata = { title: "Alérgenos" };

export default async function AdminAllergensPage() {
  await requireAdminPage();
  const allergens = await prisma.allergen.findMany({
    orderBy: [{ order: "asc" }, { name: "asc" }],
    include: { _count: { select: { items: true, entries: true } } },
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl italic text-foreground">Alérgenos</h1>
          <p className="mt-1 max-w-2xl text-muted-foreground">
            Catálogo de opciones para carta y preparaciones de menú. La presencia de un alérgeno en un
            plato solo se muestra cuando el restaurante lo confirma.
          </p>
        </div>
        <AllergenDialog
          triggerLabel={<><Plus className="size-4" /> Añadir</>}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Catálogo de referencia</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border p-0">
          {allergens.map((allergen) => (
            <div
              key={allergen.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6"
            >
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="font-medium text-foreground">{allergen.name}</span>
                <Badge variant="outline">
                  {allergen._count.items} {allergen._count.items === 1 ? "plato" : "platos"}
                </Badge>
                {allergen._count.entries > 0 && <Badge variant="outline">{allergen._count.entries} preparaciones de menú</Badge>}
                {!allergen.active && <Badge variant="secondary">Inactivo</Badge>}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <ActiveSwitch
                label={`Publicar ${allergen.name}`}
                checked={allergen.active}
                  onToggle={toggleAllergenActive.bind(null, allergen.id)}
                />
                <AllergenDialog
                  allergen={allergen}
                  triggerVariant="ghost"
                  triggerLabel={<><Pencil className="size-4" /><span className="sr-only">Editar {allergen.name}</span></>}
                />
                <DeleteButton
                  confirmMessage={`¿Eliminar "${allergen.name}" del catálogo?`}
                  action={deleteAllergen.bind(null, allergen.id)}
                />
              </div>
            </div>
          ))}
          {allergens.length === 0 && (
            <p className="p-6 text-sm text-muted-foreground">
              El catálogo está vacío. Añade las opciones confirmadas por el restaurante.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
