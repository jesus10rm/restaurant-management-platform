import Image from "next/image";
import { isDemoPhoto } from "@/lib/demo-photos";
import entrance from "./home-entrance.module.css";
import Link from "next/link";
import { CalendarCheck, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatMenuPrice, formatPrice } from "@/lib/utils";
import { getReservationLink } from "@/lib/covermanager";
import { getTodayOpeningHours } from "@/lib/opening-hours";
import { getServiceDate } from "@/lib/service-date";
import { getDailyMenuForDate } from "@/lib/menus";
import { formatShift } from "@/lib/opening-status";
import { OpeningStatus } from "@/components/site/opening-status";
import {
  getRestaurantInfo,
  getFeaturedItems,
  getOpeningHoursByDay,
} from "@/lib/restaurant";

export default async function HomePage() {
  const [info, featuredItems, hoursByDay] = await Promise.all([
    getRestaurantInfo(),
    getFeaturedItems(3),
    getOpeningHoursByDay(),
  ]);

  const todayHours = getTodayOpeningHours(hoursByDay, {
    timeZone: info?.timeZone ?? "Europe/Madrid",
  });
  const reservation = getReservationLink(info?.phone);
  const timeZone = info?.timeZone ?? "Europe/Madrid";
  const dailyMenu = await getDailyMenuForDate(getServiceDate(new Date(), timeZone));
  const mapHref = info?.address
    ? `https://www.google.com/maps?q=${encodeURIComponent(info.address)}`
    : undefined;

  return (
    <div>
      <section className="relative flex min-h-[min(44rem,calc(100svh-4rem))] items-center overflow-hidden px-4 py-14 sm:px-6 sm:py-20">
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_20%,#567b6b_0%,#254b43_42%,#142e2b_100%)]" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/45 to-black/80" />

        <div className="relative z-10 mx-auto max-w-4xl text-center">
          <p className={`${entrance.tagline} text-sm font-medium uppercase tracking-widest text-white/80`}>
            {info?.tagline}
          </p>
          <h1 className={`${entrance.title} mt-4 font-heading text-5xl italic tracking-tight text-white sm:text-6xl`}>
            {info?.name ?? "Bistro Demo"}
          </h1>
          <p className={`${entrance.description} mx-auto mt-6 max-w-2xl text-lg text-white/85`}>
            {info?.description}
          </p>
          <div className={`${entrance.actions} mt-10 flex flex-wrap items-center justify-center gap-4`}>
            <Button
              size="lg"
              nativeButton={false}
              render={<a href={reservation.href} target={reservation.external ? "_blank" : undefined} rel="noreferrer" />}
            >
              {reservation.external ? <CalendarCheck className="size-4" /> : <Phone className="size-4" />}
              {reservation.label}
            </Button>
            <Button
              size="lg"
              variant="outline"
              nativeButton={false}
              className="border-white/40 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              render={<Link href="/carta" />}
            >
              Ver la carta
            </Button>
          </div>
        </div>
      </section>

      <section aria-label="Tu visita" className="border-b border-border bg-secondary/40 px-4 py-5 sm:px-6">
        <div className="mx-auto grid max-w-6xl gap-4 text-sm sm:grid-cols-2">
          <div>
            <OpeningStatus days={hoursByDay} timeZone={timeZone} initialNow={new Date().getTime()} />
            <p className="mt-1 text-muted-foreground">Hoy: {todayHours?.shifts.length ? todayHours.shifts.map(formatShift).join(" · ") : "sin servicio"}</p>
            <Link href="/contacto#horario" className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4">Ver horarios</Link>
          </div>
          {info?.address && <div>
            <p>{info.address}</p>
            <a href={mapHref} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4">Cómo llegar</a>
          </div>}
          {dailyMenu && <Link href="/menus#menu-del-dia" className="flex min-h-12 flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/20 bg-background px-4 py-3 font-medium text-primary sm:col-span-2">
            <span>El menú de hoy está disponible</span><span>Ver menú · {formatPrice(dailyMenu.price)} →</span>
          </Link>}
        </div>
      </section>

      {featuredItems.length > 0 && (
        <section className="px-4 py-20 sm:px-6">
          <div className="mx-auto max-w-6xl">
            <div className="text-center">
              <h2 className="font-heading text-3xl italic text-foreground">
                Platos destacados
              </h2>
              <p className="mt-2 text-muted-foreground">
                Una selección de nuestra cocina de mercado
              </p>
            </div>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featuredItems.map((item) => (
                <Card key={item.id} className="overflow-hidden">
                  {item.imageUrl && (
                    <Image
                      src={item.imageUrl} unoptimized={isDemoPhoto(item.imageUrl)}
                      alt={item.name}
                      width={640}
                      height={480}
                      className="aspect-4/3 w-full object-cover"
                    />
                  )}
                  <CardContent>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h3 className="font-heading text-lg text-foreground">
                        {item.name}
                      </h3>
                      <span className="whitespace-nowrap font-semibold text-primary">
                        {formatMenuPrice(item)}
                      </span>
                    </div>
                    {item.description && (
                      <p className="mt-2 text-sm text-muted-foreground">
                        {item.description}
                      </p>
                    )}
                    <Badge variant="secondary" className="mt-4">
                      {item.category.name}
                    </Badge>
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="mt-10 text-center">
              <Button
                variant="outline"
                nativeButton={false}
                render={<Link href="/carta" />}
              >
                Ver la carta completa
              </Button>
            </div>
          </div>
        </section>
      )}

      <section className="px-4 py-16 sm:px-6">
        <div className="dark mx-auto max-w-4xl rounded-2xl bg-background px-6 py-12 text-center ring-1 ring-white/10 sm:px-12">
          <h2 className="font-heading text-3xl italic text-foreground">
            ¿Buscas algo especial?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
            Consulta los menús disponibles y nuestras propuestas para compartir.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button size="lg" nativeButton={false} render={<Link href="/menus" />}>
              Ver menús
            </Button>
            <Button
              size="lg"
              variant="outline"
              nativeButton={false}
              className="border-white/20 bg-white/5 text-foreground hover:bg-white/10 hover:text-foreground"
              render={<a href={reservation.href} target={reservation.external ? "_blank" : undefined} rel="noreferrer" />}
            >
              {reservation.external ? <CalendarCheck className="size-4" /> : <Phone className="size-4" />}
              {reservation.label}
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
