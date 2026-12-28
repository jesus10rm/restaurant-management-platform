import { formatPrice } from "@/lib/utils";
import { requireAdminPage } from "@/lib/admin-auth";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil, Plus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DeleteButton } from "@/components/admin/delete-button";
import { prisma } from "@/lib/prisma";
import { SeccionDialog } from "./seccion-dialog";
import { SeccionItemsForm } from "./seccion-items-form";
import { deleteSeccion } from "../actions";

export const metadata: Metadata = {
  title: "Secciones del menú",
};

export default async function MenuEspecialBuilderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminPage();
  const { id } = await params;

  const menu = await prisma.menuEspecial.findUnique({
    where: { id },
    include: {
      secciones: {
        orderBy: { orden: "asc" },
        include: { items: { orderBy: { orden: "asc" } } },
      },
    },
  });

  if (!menu) notFound();

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/admin/menus"
          className="mb-2 flex items-center gap-1 text-sm text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="size-4" />
          Volver a menús especiales
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-heading text-3xl italic text-foreground">
              {menu.nombre}
            </h1>
            <p className="mt-1 text-muted-foreground">
              {formatPrice(menu.precio)} · Gestiona sus secciones y platos.
            </p>
          </div>
          <SeccionDialog
            menuEspecialId={menu.id}
            triggerLabel={
              <>
                <Plus className="size-4" />
                Nueva sección
              </>
            }
          />
        </div>
      </div>

      {menu.secciones.length === 0 && (
        <p className="text-muted-foreground">
          Este menú todavía no tiene secciones. Crea la primera (p.ej.
          &quot;Entradas de menús / Al centro&quot;) para empezar a añadir platos.
        </p>
      )}

      <div className="space-y-2 rounded-md border border-border p-4">
        <p className="text-sm">{menu.structuredEntries ? "Este menú usa preparaciones vinculadas a carta o propias." : "Este menú conserva su lista de platos anterior."}</p>
        <Link href={`/admin/preparaciones/special/${menu.id}`} className="inline-flex min-h-11 items-center font-medium text-primary underline">Gestionar preparaciones e información alimentaria</Link>
      </div>

      {menu.secciones.map((seccion) => (
        <Card key={seccion.id}>
          <CardHeader className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle>{seccion.nombre}</CardTitle>
            <div className="flex flex-wrap items-center gap-2">
              <SeccionDialog
                seccion={seccion}
                menuEspecialId={menu.id}
                triggerVariant="ghost"
                triggerSize="icon"
                triggerLabel={<><Pencil className="size-4" /><span className="sr-only">Editar {seccion.nombre}</span></>}
              />
              <DeleteButton
                confirmMessage={`¿Eliminar la sección "${seccion.nombre}" y todos sus platos?`}
                action={deleteSeccion.bind(null, seccion.id)}
              />
            </div>
          </CardHeader>
          <CardContent>
            {menu.structuredEntries ? <p className="text-sm text-muted-foreground">Gestiona los platos desde Preparaciones. La lista anterior se conserva y estará disponible si vuelves al contenido anterior.</p> : <SeccionItemsForm
              seccionId={seccion.id}
              items={seccion.items.map((item) => item.nombre)}
            />}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
