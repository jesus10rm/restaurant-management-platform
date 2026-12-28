import { formatPrice } from "@/lib/utils";
import type { Metadata } from "next";
import Link from "next/link";
import { Users, Soup, UtensilsCrossed, Wheat } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getRestaurantInfo } from "@/lib/restaurant";
import { getServiceDate } from "@/lib/service-date";
import { AllergenNotice, PreparationList } from "@/components/site/preparation-list";
import { entryFood } from "@/lib/menu-entries";
import {
  getFixedMenus,
  getDailyMenuForDate,
  getMenuEspeciales,
  getEntradasMenu,
  linesFromText,
} from "@/lib/menus";

export const metadata: Metadata = {
  title: "Menús",
};

export default async function MenusPage() {
  const [info, fixedMenus, menuEspeciales, entradasMenu] = await Promise.all([
    getRestaurantInfo(),
    getFixedMenus(),
    getMenuEspeciales(),
    getEntradasMenu(),
  ]);
  const serviceDate = getServiceDate(
    new Date(),
    info?.timeZone ?? "Europe/Madrid"
  );
  const dailyMenu = await getDailyMenuForDate(serviceDate);

  const starters = dailyMenu?.structuredEntries ? dailyMenu.entries.filter(e => e.section === "starters").map(e => entryFood(e)?.name ?? e.name) : dailyMenu ? linesFromText(dailyMenu.startersText) : [];
  const mains = dailyMenu?.structuredEntries ? dailyMenu.entries.filter(e => e.section === "mains").map(e => entryFood(e)?.name ?? e.name) : dailyMenu ? linesFromText(dailyMenu.mainsText) : [];
  const rices = dailyMenu?.structuredEntries ? dailyMenu.entries.filter(e => e.section === "rices").map(e => entryFood(e)?.name ?? e.name) : dailyMenu ? linesFromText(dailyMenu.ricesText) : [];

  return (
    <div className="px-4 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto max-w-4xl text-center">
        <h1 className="font-heading text-4xl italic text-foreground">
          Nuestros Menús
        </h1>
        <p className="mt-3 text-muted-foreground">
          Menú del día y menús cerrados para grupos, pensados para compartir.
        </p>
      </div>

      <AllergenNotice text={info?.allergenNotice} />
      {dailyMenu ? (
        <section id="menu-del-dia" className="dark mx-auto mt-10 max-w-5xl overflow-hidden rounded-2xl bg-background ring-1 ring-white/10">
          <div className="border-b border-white/10 px-6 py-8 text-center sm:px-10">
            <p className="text-sm font-medium uppercase tracking-widest text-primary">
              Disponible hoy
            </p>
            <h2 className="mt-2 font-heading text-3xl italic text-foreground">
              Menú del Día
            </h2>
            <p className="mt-2 text-sm text-muted-foreground"><time dateTime={serviceDate}>{new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${serviceDate}T12:00:00Z`))}</time></p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              <Badge className="px-3 py-1 text-sm">
                {formatPrice(dailyMenu.price)}
              </Badge>
              {rices.length > 0 && <Badge variant="outline" className="px-3 py-1 text-sm">
                Con arroz: {formatPrice(dailyMenu.price + dailyMenu.riceSupplement)}
              </Badge>}
            </div>
          </div>

          <div className="grid gap-8 px-6 py-8 sm:grid-cols-3 sm:px-10">
            <div>
              <h3 className="flex items-center gap-2 font-heading text-lg text-foreground">
                <Soup className="size-4 text-primary" />
                Entrantes
              </h3>
              {dailyMenu.structuredEntries ? <div className="mt-3"><PreparationList entries={dailyMenu.entries.filter(e => e.section === "starters")} /></div> : <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                {starters.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>}
            </div>
            {mains.length > 0 && <div>
              <h3 className="flex items-center gap-2 font-heading text-lg text-foreground">
                <UtensilsCrossed className="size-4 text-primary" />
                Principales
              </h3>
              {dailyMenu.structuredEntries ? <div className="mt-3"><PreparationList entries={dailyMenu.entries.filter(e => e.section === "mains")} /></div> : <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                {mains.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>}
            </div>}
            {rices.length > 0 && <div>
              <h3 className="flex items-center gap-2 font-heading text-lg text-foreground">
                <Wheat className="size-4 text-primary" />
                Arroces
              </h3>
              {dailyMenu.structuredEntries ? <div className="mt-3"><PreparationList entries={dailyMenu.entries.filter(e => e.section === "rices")} /></div> : <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                {rices.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>}
            </div>}
          </div>

          {dailyMenu.conditionsText?.trim() && <p className="whitespace-pre-line border-t border-white/10 px-6 py-6 text-sm text-muted-foreground sm:px-10">{dailyMenu.conditionsText}</p>}
        </section>
      ) : (
        <section id="menu-del-dia" className="mx-auto mt-10 max-w-5xl border-y border-border px-4 py-8 text-center">
          <h2 className="font-heading text-2xl italic text-foreground">
            Menú del día
          </h2>
          <p className="mt-2 text-muted-foreground">
            El menú de hoy todavía no está publicado. Puedes consultar la carta
            o llamarnos para más información.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Button variant="outline" nativeButton={false} render={<Link href="/carta" />}>
              Ver la carta
            </Button>
            {info?.phone && (
              <Button nativeButton={false} render={<a href={`tel:${info.phone}`} />}>
                Llamar al restaurante
              </Button>
            )}
          </div>
        </section>
      )}

      {menuEspeciales.length > 0 && (
        <section className="mx-auto mt-16 max-w-5xl">
          <h2 className="text-center font-heading text-3xl italic text-foreground">
            Menús especiales
          </h2>
          <p className="mt-2 text-center text-muted-foreground">
            Propuestas del restaurante
          </p>

          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {menuEspeciales.map((menu) => (
              <Card key={menu.id}>
                <CardContent>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-heading text-xl text-foreground">
                        {menu.nombre}
                      </h3>
                      {menu.tipo && (
                        <Badge variant="secondary" className="mt-1">
                          {menu.tipo}
                        </Badge>
                      )}
                    </div>
                    <span className="whitespace-nowrap font-semibold text-primary">
                      {formatPrice(menu.precio)}
                    </span>
                  </div>

                  <div className="mt-4 space-y-3">
                    {menu.secciones
                      .filter((seccion) => menu.structuredEntries ? seccion.entries.length > 0 : seccion.items.length > 0)
                      .map((seccion) => (
                        <div key={seccion.id}>
                          <h4 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                            {seccion.nombre}
                          </h4>
                          {menu.structuredEntries ? <div className="mt-2"><PreparationList entries={seccion.entries} /></div> : <p className="mt-1 text-sm text-foreground">
                            {seccion.items.map((item) => item.nombre).join(" · ")}
                          </p>}
                        </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto mt-16 max-w-5xl">
        <h2 className="text-center font-heading text-3xl italic text-foreground">
          Menús para grupos
        </h2>
        <p className="mt-2 text-center text-muted-foreground">
          Ideales para compartir en mesa
        </p>

        <div className="mt-10 grid gap-6 sm:grid-cols-2">
          {fixedMenus.map((menu) => (
            <Card key={menu.id}>
              <CardContent>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <h3 className="font-heading text-xl text-foreground">
                    {menu.name}
                  </h3>
                  <span className="whitespace-nowrap font-semibold text-primary">
                    {formatPrice(menu.price)}
                  </span>
                </div>
                <Badge variant="outline" className="mt-2 gap-1">
                  <Users className="size-3" />
                  Mínimo {menu.minDiners} personas
                </Badge>
                {menu.structuredEntries ? <div className="mt-4 space-y-4">{[...new Set(menu.entries.map(entry => entry.section))].map(section => <div key={section}>{section && <h4 className="mb-2 text-sm font-medium">{section}</h4>}<PreparationList entries={menu.entries.filter(entry => entry.section === section)} /></div>)}</div> : <p className="mt-3 text-sm text-muted-foreground">
                  {menu.description}
                </p>}
              </CardContent>
            </Card>
          ))}

          {entradasMenu.length > 0 && (
            <Card className="outline bg-background-propio ring-1 ring-white/10">
              <CardContent>
                <h3 className="font-heading text-xl italic text-primary">
                  Entradas de menús
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Para compartir al centro de la mesa
                </p>
                <ul className="mt-4 grid gap-x-4 gap-y-2 text-sm text-foreground sm:grid-cols-2">
                  {entradasMenu.map((entrada) => (
                    <li key={entrada.id}>{entrada.nombre}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>
      </section>
    </div>
  );
}
