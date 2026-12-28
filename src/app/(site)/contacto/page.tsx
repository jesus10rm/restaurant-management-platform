import type { Metadata } from "next";
import { MapPin, Phone } from "lucide-react";
import { getRestaurantInfo, getOpeningHoursByDay } from "@/lib/restaurant";
import { HoursTable } from "@/components/site/hours-table";
import { OpeningStatus } from "@/components/site/opening-status";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Horarios y ubicación" };

export default async function ContactoPage() {
  const [info, hoursByDay] = await Promise.all([getRestaurantInfo(), getOpeningHoursByDay()]);
  const mapQuery = info?.address ? encodeURIComponent(info.address) : "";
  return (
    <div className="px-4 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto max-w-4xl text-center">
        <h1 className="font-heading text-4xl italic">Horarios y ubicación</h1>
        {info?.address && <p className="mt-3 text-muted-foreground">{info.address}</p>}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {info?.phone && <Button nativeButton={false} render={<a href={`tel:${info.phone}`} />}><Phone className="size-4" />Llamar</Button>}
          {mapQuery && <Button variant="outline" nativeButton={false} render={<a href={`https://www.google.com/maps/dir/?api=1&destination=${mapQuery}`} target="_blank" rel="noreferrer" />}><MapPin className="size-4" />Cómo llegar</Button>}
        </div>
      </div>
      <div className="mx-auto mt-10 grid max-w-5xl gap-8 md:grid-cols-2">
        <section id="horario" className="min-w-0">
          <h2 className="font-heading text-2xl">Horario</h2>
          <p className="mb-4 mt-2 text-sm text-primary"><OpeningStatus days={hoursByDay} timeZone={info?.timeZone ?? "Europe/Madrid"} initialNow={new Date().getTime()} /></p>
          <HoursTable hoursByDay={hoursByDay} timeZone={info?.timeZone ?? "Europe/Madrid"} />
        </section>
        <div className="min-w-0 space-y-6">
          {(info?.phone || info?.email || info?.instagram || info?.facebook) && <section>
            <h2 className="font-heading text-2xl">Contacto</h2>
            <ul className="mt-3 space-y-1 text-sm">
              {info?.phone && <li><a className="inline-flex min-h-11 items-center text-primary underline underline-offset-4" href={`tel:${info.phone}`}>{info.phone}</a></li>}
              {info?.email && <li><a className="inline-flex min-h-11 max-w-full items-center break-all text-primary underline underline-offset-4" href={`mailto:${info.email}`}>{info.email}</a></li>}
              {info?.instagram && <li><a className="inline-flex min-h-11 items-center text-primary underline underline-offset-4" href={info.instagram} target="_blank" rel="noreferrer">Instagram</a></li>}
              {info?.facebook && <li><a className="inline-flex min-h-11 items-center text-primary underline underline-offset-4" href={info.facebook} target="_blank" rel="noreferrer">Facebook</a></li>}
            </ul>
          </section>}
          {mapQuery && <section>
            <h2 className="mb-3 font-heading text-2xl">Ubicación</h2>
            <iframe title={`Ubicación de ${info?.name ?? "Bistro Demo"}`} className="h-72 w-full rounded-lg border border-border" loading="lazy" referrerPolicy="no-referrer-when-downgrade" src={`https://www.google.com/maps?q=${mapQuery}&output=embed`} />
            <a className="mt-2 inline-flex min-h-11 items-center text-sm text-primary underline underline-offset-4" href={`https://www.google.com/maps?q=${mapQuery}`} target="_blank" rel="noreferrer">Abrir ubicación en Google Maps</a>
          </section>}
        </div>
      </div>
    </div>
  );
}
