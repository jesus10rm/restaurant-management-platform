import { formatPrice } from "@/lib/utils";
import { getCoverManagerUrl } from "@/lib/covermanager";
import { requireAdminPage } from "@/lib/admin-auth";
import type { Metadata } from "next";
import Link from "next/link";
import { UtensilsCrossed, ChefHat, Settings, ShieldCheck, AlertCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { getRestaurantInfo } from "@/lib/restaurant";
import { getDailyMenuByDate } from "@/lib/menus";
import { getServiceDate } from "@/lib/service-date";

export const metadata: Metadata = {
  title: "Panel de administración",
};

export default async function AdminDashboardPage() {
  await requireAdminPage();
  const [info, categoryCount, itemCount, inactiveCategoryCount, inactiveItemCount] = await Promise.all([
    getRestaurantInfo(),
    prisma.menuCategory.count(),
    prisma.menuItem.count(),
    prisma.menuCategory.count({ where: { active: false } }),
    prisma.menuItem.count({ where: { OR: [{ active: false }, { category: { active: false } }] } }),
  ]);
  const today = getServiceDate(new Date(), info?.timeZone ?? "Europe/Madrid");
  const [todayMenu, pendingReviewCount] = await Promise.all([
    getDailyMenuByDate(today),
    prisma.menuItem.count({
      where: {
        OR: [
          { allergensReviewedAt: null },
          { dietaryInfoReviewedAt: null },
        ],
      },
    }),
  ]);
  const todayMenuHref = `/admin/menu-del-dia?date=${today}`;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-heading text-3xl italic text-foreground">
          Estado del restaurante
        </h1>
        <p className="mt-1 text-muted-foreground">
          Revisa lo importante para el servicio de hoy.
        </p>
      </div>

      {!getCoverManagerUrl() && <p role="status" className="rounded-md border border-border p-4 text-sm">Reserva online todavía no configurada. La web ofrece el teléfono del restaurante o la página de contacto. <Link href="/admin/ajustes#covermanager" className="inline-flex min-h-11 items-center font-medium underline">Ver cómo activar las reservas online</Link></p>}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between gap-3 text-base">
              Menú de hoy
              <Badge variant={todayMenu?.published ? "default" : "outline"}>
                {todayMenu?.published ? "Publicado" : todayMenu ? "Borrador" : "Sin preparar"}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              {todayMenu
                ? `${formatPrice(todayMenu.price)}${todayMenu.published ? " · Visible en la web" : " · Aún no visible"}`
                : "No hay un menú asignado a la fecha de hoy."}
            </p>
            <Button className="mt-4 min-h-11" size="sm" nativeButton={false} render={<Link href={todayMenuHref} />}>
              {todayMenu ? "Revisar menú" : "Preparar menú de hoy"}
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="size-4 text-primary" />
              Información por revisar
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold text-foreground">
              {pendingReviewCount}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              platos con alérgenos o características dietarias pendientes.
            </p>
            <Button className="mt-4 min-h-11" size="sm" variant="outline" nativeButton={false} render={<Link href="/admin/carta?review=pending" />}>
              Revisar carta
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertCircle className="size-4 text-primary" />
              Contenido oculto
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold text-foreground">{inactiveItemCount}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              platos ocultos; {inactiveCategoryCount} categorías desactivadas.
            </p>
            <Button className="mt-4 min-h-11" size="sm" variant="outline" nativeButton={false} render={<Link href="/admin/carta?visibility=hidden" />}>
              Gestionar contenido
            </Button>
          </CardContent>
        </Card>
      </div>

      <section aria-labelledby="content-summary-title" className="space-y-4">
        <h2 id="content-summary-title" className="font-heading text-xl text-foreground">
          Contenido de la web
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardContent className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Categorías</p>
                <p className="text-2xl font-semibold text-foreground">{categoryCount}</p>
              </div>
              <Link href="/admin/carta" className="text-sm font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring">
                Ver carta
              </Link>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Platos</p>
                <p className="text-2xl font-semibold text-foreground">{itemCount}</p>
              </div>
              <Link href="/admin/carta" className="text-sm font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring">
                Gestionar
              </Link>
            </CardContent>
          </Card>
        </div>
      </section>

      <section aria-labelledby="quick-actions-title" className="space-y-4">
        <h2 id="quick-actions-title" className="font-heading text-xl text-foreground">
          Accesos rápidos
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
        <Link href="/admin/carta">
          <Card className="h-full transition-shadow hover:shadow-md">
            <CardContent className="flex items-center gap-4">
              <UtensilsCrossed className="size-8 text-primary" />
              <div>
                <p className="font-medium text-foreground">Gestionar carta</p>
                <p className="text-sm text-muted-foreground">
                  Categorías y platos
                </p>
              </div>
            </CardContent>
          </Card>
        </Link>
        <Link href="/admin/menu-del-dia">
          <Card className="h-full transition-shadow hover:shadow-md">
            <CardContent className="flex items-center gap-4">
              <ChefHat className="size-8 text-primary" />
              <div>
                <p className="font-medium text-foreground">Menú del día</p>
                <p className="text-sm text-muted-foreground">
                  Entrantes y principales de hoy
                </p>
              </div>
            </CardContent>
          </Card>
        </Link>
        <Link href="/admin/ajustes">
          <Card className="h-full transition-shadow hover:shadow-md">
            <CardContent className="flex items-center gap-4">
              <Settings className="size-8 text-primary" />
              <div>
                <p className="font-medium text-foreground">Ajustes</p>
                <p className="text-sm text-muted-foreground">
                  Datos del restaurante y horarios
                </p>
              </div>
            </CardContent>
          </Card>
        </Link>
        <Link href="/admin/alergenos">
          <Card className="h-full transition-shadow hover:shadow-md">
            <CardContent className="flex items-center gap-4">
              <ShieldCheck className="size-8 text-primary" />
              <div>
                <p className="font-medium text-foreground">Alérgenos</p>
                <p className="text-sm text-muted-foreground">Gestionar catálogo</p>
              </div>
            </CardContent>
          </Card>
        </Link>
        </div>
      </section>
    </div>
  );
}
