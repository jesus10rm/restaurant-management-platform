import { formatPrice } from "@/lib/utils";
import { requireAdminPage } from "@/lib/admin-auth";
import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Settings2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DeleteButton } from "@/components/admin/delete-button";
import { ActiveSwitch } from "@/components/admin/active-switch";
import { prisma } from "@/lib/prisma";
import { getRestaurantInfo } from "@/lib/restaurant";
import { getServiceDate } from "@/lib/service-date";
import { specialMenuStatus } from "@/lib/special-menu-validity";
import { MenuEspecialDialog } from "./menu-especial-dialog";
import { deleteMenuEspecial, toggleMenuEspecialActive } from "./actions";

export const metadata: Metadata = {
  title: "Menús especiales",
};

export default async function AdminMenusPage() {
  await requireAdminPage();
  const menus = await prisma.menuEspecial.findMany({
    orderBy: { orden: "asc" },
    include: { secciones: true },
  });
  const info = await getRestaurantInfo();
  const today = getServiceDate(new Date(), info?.timeZone ?? "Europe/Madrid");

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl italic text-foreground">
            Menús especiales
          </h1>
          <p className="mt-1 text-muted-foreground">
            Menús de temporada o evento (San Valentín, Navidad...) con
            sus propias secciones y platos.
          </p>
        </div>
        <MenuEspecialDialog
          triggerLabel={
            <>
              <Plus className="size-4" />
              Nuevo menú
            </>
          }
        />
      </div>

      {menus.length === 0 && (
        <p className="text-muted-foreground">
          Todavía no hay menús especiales. Crea el primero para empezar.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {menus.map((menu) => (
          <Card key={menu.id}>
            <CardHeader className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle>{menu.nombre}</CardTitle>
                  <Badge variant={specialMenuStatus(menu, today) === "Publicado" ? "default" : "outline"}>{specialMenuStatus(menu, today)}</Badge>
                </div>
                <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                  <span className="font-semibold text-primary">
                    {formatPrice(menu.precio)}
                  </span>
                  {menu.tipo && <Badge variant="secondary">{menu.tipo}</Badge>}
                  <span>
                    {menu.secciones.length}{" "}
                    {menu.secciones.length === 1 ? "sección" : "secciones"}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <ActiveSwitch
                  label={`Publicar ${menu.nombre}`}
                  checked={menu.activo}
                  onToggle={toggleMenuEspecialActive.bind(null, menu.id)}
                />
                <MenuEspecialDialog
                  menuEspecial={menu}
                  triggerVariant="ghost"
                  triggerSize="icon"
                  triggerLabel={<><Settings2 className="size-4" /><span className="sr-only">Editar {menu.nombre}</span></>}
                />
                <DeleteButton
                  confirmMessage={`¿Eliminar el menú "${menu.nombre}" y todas sus secciones y platos?`}
                  action={deleteMenuEspecial.bind(null, menu.id)}
                />
              </div>
            </CardHeader>
            <CardContent>
              {(menu.startsOn || menu.endsOn) && <p className="mb-3 text-sm text-muted-foreground">{menu.startsOn ? `Desde ${menu.startsOn}` : "Sin fecha de inicio"} · {menu.endsOn ? `Hasta ${menu.endsOn}` : "Sin fecha de fin"}</p>}
              <Button variant="outline" size="sm" nativeButton={false} render={<Link href={`/admin/menus/${menu.id}`} />}>
                Gestionar secciones →
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
