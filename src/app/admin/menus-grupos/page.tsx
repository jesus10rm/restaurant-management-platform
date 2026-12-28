import { formatPrice } from "@/lib/utils";
import { requireAdminPage } from "@/lib/admin-auth";
import Link from "next/link";
import type { Metadata } from "next";
import { Plus, Pencil, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DeleteButton } from "@/components/admin/delete-button";
import { ActiveSwitch } from "@/components/admin/active-switch";
import { prisma } from "@/lib/prisma";
import { FixedMenuDialog } from "./fixed-menu-dialog";
import { EntradasMenuForm } from "./entradas-menu-form";
import { deleteFixedMenu, toggleFixedMenuActive } from "./actions";

export const metadata: Metadata = {
  title: "Menús para grupos",
};

export default async function AdminMenusGruposPage() {
  await requireAdminPage();
  const [fixedMenus, entradas] = await Promise.all([
    prisma.fixedMenu.findMany({ orderBy: { order: "asc" } }),
    prisma.entradaMenu.findMany({ orderBy: { orden: "asc" } }),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-heading text-3xl italic text-foreground">
          Menús para grupos
        </h1>
        <p className="mt-1 text-muted-foreground">
          Fórmulas cerradas de mesa (menú de temporada o degustación) y las entradas
          de referencia que los clientes eligen para compartir.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Entradas de menús</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="mb-4 text-sm text-muted-foreground">Esta lista es común y no asigna ingredientes ni alérgenos a cada menú. La descripción de un menú tampoco confirma su información alimentaria.</p>
          <EntradasMenuForm items={entradas.map((entrada) => entrada.nombre)} />
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-heading text-xl text-foreground">
          Menús cerrados
        </h2>
        <FixedMenuDialog
          triggerLabel={
            <>
              <Plus className="size-4" />
              Nuevo menú
            </>
          }
        />
      </div>

      {fixedMenus.length === 0 && (
        <p className="text-muted-foreground">
          Todavía no hay menús de grupo. Crea el primero para empezar.
        </p>
      )}

      {fixedMenus.map((menu) => (
        <Card key={menu.id}>
          <CardHeader className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 flex-wrap items-center gap-3">
              <CardTitle>{menu.name}</CardTitle>
              {!menu.active && <Badge variant="outline">Oculto</Badge>}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ActiveSwitch
                label={`Publicar ${menu.name}`}
                checked={menu.active}
                onToggle={toggleFixedMenuActive.bind(null, menu.id)}
              />
              <FixedMenuDialog
                fixedMenu={menu}
                triggerVariant="ghost"
                triggerSize="icon"
                triggerLabel={<><Pencil className="size-4" /><span className="sr-only">Editar {menu.name}</span></>}
              />
              <DeleteButton
                confirmMessage={`¿Eliminar el menú "${menu.name}"?`}
                action={deleteFixedMenu.bind(null, menu.id)}
              />
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            <Link href={`/admin/preparaciones/group/${menu.id}`} className="inline-flex min-h-11 items-center text-sm text-primary underline">Gestionar preparaciones e información alimentaria</Link>
            <p className="text-xs text-muted-foreground">{menu.structuredEntries ? "Usa la lista de preparaciones. La descripción anterior se conserva abajo." : "Usa la descripción anterior. Puedes preparar una lista de platos sin publicarla todavía."}</p>
            <div className="flex min-w-0 flex-wrap items-center gap-3">
              <span className="font-semibold text-primary">
                {formatPrice(menu.price)}
              </span>
              <Badge variant="outline" className="gap-1">
                <Users className="size-3" />
                Mín. {menu.minDiners} pax
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">{menu.description}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
