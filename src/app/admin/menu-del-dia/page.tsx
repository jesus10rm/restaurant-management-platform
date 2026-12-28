import { requireAdminPage } from "@/lib/admin-auth";
import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getRestaurantInfo } from "@/lib/restaurant";
import {
  getDailyMenuByDate,
  getDailyMenuById,
  getDailyMenuSchedule,
  linesFromText,
} from "@/lib/menus";
import { formatServiceDate, getServiceDate, isValidServiceDate } from "@/lib/service-date";
import { DailyMenuForm } from "./daily-menu-form";
import { DuplicateMenuForm } from "./duplicate-menu-form";

export const metadata: Metadata = {
  title: "Menú del día",
};

export default async function AdminMenuDelDiaPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; menuId?: string; upcomingPage?: string; historyPage?: string }>;
}) {
  await requireAdminPage();
  const params = await searchParams;
  const info = await getRestaurantInfo();
  const today = getServiceDate(new Date(), info?.timeZone ?? "Europe/Madrid");
  const pageNumber = (value?: string) => /^\d{1,6}$/.test(value ?? "") ? Math.max(1, Number(value)) : 1;
  const schedule = await getDailyMenuSchedule(today, pageNumber(params.upcomingPage), pageNumber(params.historyPage));
  function pageLink(key: string, value: number) {
    const query = new URLSearchParams();
    if (params.date) query.set("date", params.date);
    if (params.menuId) query.set("menuId", params.menuId);
    query.set("upcomingPage", String(schedule.upcomingPage)); query.set("historyPage", String(schedule.historyPage)); query.set(key, String(value));
    return `/admin/menu-del-dia?${query}`;
  }
  const selectedDate = isValidServiceDate(params.date ?? "")
    ? params.date!
    : today;
  const dailyMenu = params.menuId
    ? await getDailyMenuById(params.menuId)
    : await getDailyMenuByDate(selectedDate);
  const starters = dailyMenu ? linesFromText(dailyMenu.startersText) : [];
  const mains = dailyMenu ? linesFromText(dailyMenu.mainsText) : [];
  const rices = dailyMenu ? linesFromText(dailyMenu.ricesText) : [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-heading text-3xl italic text-foreground">
          Menú del día
        </h1>
        <p className="mt-1 text-muted-foreground">
          Prepara menús por fecha, revisa la vista previa y publica solo cuando
          estén listos.
        </p>
      </div>

      <nav aria-label="Acciones del menú seleccionado" className="flex flex-wrap gap-3">
        <Button variant="outline" nativeButton={false} render={<Link href="#editar-menu" />}>Editar menú seleccionado</Button>
        {dailyMenu && <Button variant="outline" nativeButton={false} render={<Link href="#duplicar-menu" />}>Duplicar menú seleccionado</Button>}
      </nav>

      <section className="space-y-4" aria-labelledby="daily-menu-schedule">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="daily-menu-schedule" className="font-heading text-xl text-foreground">
            Agenda de menús
          </h2>
          <Button variant="outline" nativeButton={false} render={<Link href={`/admin/menu-del-dia?date=${today}`} />}>
            Preparar menú de hoy
          </Button>
        </div>
        <form action="/admin/menu-del-dia" method="get" className="flex flex-wrap items-end gap-3">
          <label className="space-y-2 text-sm">Abrir o preparar otra fecha<input name="date" type="date" required defaultValue={selectedDate} className="block min-h-11 max-w-full rounded-md border border-input bg-background px-3" /></label>
          <Button type="submit" variant="outline">Abrir fecha</Button>
        </form>
        {[
          { title: "Hoy", items: schedule.current ? [schedule.current] : [], key: "today", page: 1, pages: 1 },
          { title: "Próximos", items: schedule.upcoming, key: "upcomingPage", page: schedule.upcomingPage, pages: schedule.upcomingPages },
          { title: "Histórico y sin fecha", items: schedule.history, key: "historyPage", page: schedule.historyPage, pages: schedule.historyPages },
        ].map(group => <section key={group.key} aria-label={group.title} className="space-y-2">
          <h3 className="font-medium">{group.title}</h3>
          <div className="divide-y divide-border rounded-md border border-border">
          {group.items.length === 0 && (
            <p className="p-4 text-sm text-muted-foreground">
              {group.key === "today" ? "Todavía no hay menú para hoy. " : group.key === "upcomingPage" ? "No hay menús programados. Elige una fecha arriba para preparar uno o duplica un menú guardado." : "Aquí aparecerán los menús anteriores para consultarlos o duplicarlos."}
              {group.key === "today" && <Link href={`/admin/menu-del-dia?date=${today}#editar-menu`} className="inline-flex min-h-11 items-center underline">Preparar el menú de hoy</Link>}
            </p>
          )}
          {group.items.map((menu) => {
            const href = menu.serviceDate
              ? `/admin/menu-del-dia?date=${menu.serviceDate}`
              : `/admin/menu-del-dia?menuId=${menu.id}`;
            const isToday = menu.serviceDate === today;

            return (
              <Link
                key={menu.id}
                href={`${href}#editar-menu`}
                className="flex min-h-14 flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-secondary/40 focus-visible:outline-2 focus-visible:outline-ring"
              >
                <span className="font-medium text-foreground">
                  {menu.serviceDate ? formatServiceDate(menu.serviceDate) : "Fecha pendiente"}
                  {isToday && " · Hoy"}
                </span>
                <Badge variant={menu.published ? "default" : "outline"}>
                  {menu.published ? "Publicado" : "Borrador"}
                </Badge>
              </Link>
            );
          })}
          </div>
          {group.pages > 1 && <nav aria-label={`Páginas de ${group.title}`} className="flex flex-wrap items-center gap-4 text-sm">
            {group.page > 1 && <Link className="inline-flex min-h-11 items-center underline" href={pageLink(group.key, group.page - 1)}>Anterior</Link>}
            <span>Página {group.page} de {group.pages}</span>
            {group.page < group.pages && <Link className="inline-flex min-h-11 items-center underline" href={pageLink(group.key, group.page + 1)}>Siguiente</Link>}
          </nav>}
        </section>)}
      </section>

      <section id="editar-menu" aria-labelledby="edit-menu-title" className="scroll-mt-6 space-y-4">
      <h2 id="edit-menu-title" className="font-heading text-xl">{dailyMenu ? "Editar menú" : "Preparar menú"} · {formatServiceDate(dailyMenu?.serviceDate ?? selectedDate)}</h2>
      <p className="text-sm text-muted-foreground">Borrador: no se muestra en la web. Publicado: se muestra únicamente en su fecha de servicio. Los cambios se aplican al guardar.</p>
      <DailyMenuForm
        key={`${params.menuId ?? "date"}-${selectedDate}`}
        dailyMenu={dailyMenu}
        serviceDate={dailyMenu?.serviceDate ?? selectedDate}
        starters={starters}
        mains={mains}
        rices={rices}
      />
      </section>
      {dailyMenu && <DuplicateMenuForm key={dailyMenu.id} sourceId={dailyMenu.id} />}
    </div>
  );
}
