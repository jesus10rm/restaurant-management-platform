import { getReservationLink } from "@/lib/covermanager";
import { SiteHeader } from "@/components/site/header";
import { SiteFooter } from "@/components/site/footer";
import { getRestaurantInfo, getOpeningHoursByDay } from "@/lib/restaurant";
import { getServiceDate } from "@/lib/service-date";
import { ServiceDayRefresh } from "@/components/site/service-day-refresh";

// The menu date and today's hours must be evaluated on every request.
export const dynamic = "force-dynamic";

export default async function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [info, hoursByDay] = await Promise.all([
    getRestaurantInfo(),
    getOpeningHoursByDay(),
  ]);
  return (
    <>
      <div className="bg-secondary px-4 py-2 text-center text-xs text-secondary-foreground">Proyecto de demostración · datos ficticios · no se aceptan reservas reales</div>
      <a href="#contenido" className="sr-only fixed left-4 top-2 z-50 rounded-md bg-background p-3 text-primary focus:not-sr-only">Saltar al contenido</a>
      <SiteHeader phone={info?.phone ?? ""} reservation={getReservationLink(info?.phone)} />
      <ServiceDayRefresh timeZone={info?.timeZone ?? "Europe/Madrid"} serviceDate={getServiceDate(new Date(), info?.timeZone ?? "Europe/Madrid")} />
      <main id="contenido" tabIndex={-1} className="min-w-0 flex-1">{children}</main>
      <SiteFooter info={info} hoursByDay={hoursByDay} />
    </>
  );
}
