import Link from "next/link";
import { MapPin, Phone, Mail, Clock } from "lucide-react";
import type { RestaurantInfo } from "@/generated/prisma/client";
import type { getOpeningHoursByDay } from "@/lib/restaurant";
import { getReservationLink } from "@/lib/covermanager";
import { getTodayOpeningHours } from "@/lib/opening-hours";
import { formatShift } from "@/lib/opening-status";
import { Logo } from "@/components/site/logo";

export function SiteFooter({
  info,
  hoursByDay,
}: {
  info: RestaurantInfo | null;
  hoursByDay: Awaited<ReturnType<typeof getOpeningHoursByDay>>;
}) {
  const year = new Date().getFullYear();
  const todayHours = getTodayOpeningHours(hoursByDay, {
    timeZone: info?.timeZone ?? "Europe/Madrid",
  });
  const reservation = getReservationLink(info?.phone);
  const mapHref = info?.address
    ? `https://www.google.com/maps?q=${encodeURIComponent(info.address)}`
    : undefined;

  return (
    <footer className="border-t border-border/60 bg-secondary/40">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center [&_a]:break-words [&>div]:min-w-0">
        <div>
          <Logo className="h-10 w-auto" />
          <p className="mt-3 text-sm text-muted-foreground">
            {info?.tagline}
          </p>
          <div className="mt-4 flex gap-4 text-sm">
            {info?.instagram && (
              <a
                href={info.instagram}
                target="_blank"
                rel="noreferrer"
                className="text-muted-foreground hover:text-primary"
              >
                Instagram
              </a>
            )}
            {info?.facebook && (
              <a
                href={info.facebook}
                target="_blank"
                rel="noreferrer"
                className="text-muted-foreground hover:text-primary"
              >
                Facebook
              </a>
            )}
          </div>
        </div>

        <div>
          <p className="text-sm font-semibold text-foreground">Contacto</p>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            {info?.address && (
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0" />
                <a
                  href={mapHref}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-primary"
                >
                  {info.address}
                </a>
              </li>
            )}
            {info?.phone && (
              <li className="flex items-center gap-2">
                <Phone className="size-4 shrink-0" />
                <a href={`tel:${info.phone}`} className="hover:text-primary">
                  {info.phone}
                </a>
              </li>
            )}
            {info?.email && (
              <li className="flex items-center gap-2">
                <Mail className="size-4 shrink-0" />
                <a
                  href={`mailto:${info.email}`}
                  className="hover:text-primary"
                >
                  {info.email}
                </a>
              </li>
            )}
          </ul>
        </div>

        <div>
          <p className="text-sm font-semibold text-foreground">Horario</p>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li className="flex items-center gap-2">
              <Clock className="size-4 shrink-0" />
              <span>
                Hoy: {" "}
                {todayHours && todayHours.shifts.length > 0
                  ? todayHours.shifts
                      .map(formatShift)
                      .join(" · ")
                  : "sin servicio"}
              </span>
            </li>
            <li>
              <Link href="/contacto" className="hover:text-primary">
                Ver horario completo
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-sm font-semibold text-foreground">Enlaces</p>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>
              <Link href="/carta" className="hover:text-primary">
                Carta
              </Link>
            </li>
            <li>
              <Link href="/menus" className="hover:text-primary">
                Menús
              </Link>
            </li>
            <li>
              <a
                href={reservation.href}
                target={reservation.external ? "_blank" : undefined}
                rel="noreferrer"
                className="hover:text-primary"
              >
                {reservation.label}
              </a>
            </li>
            <li>
              <Link href="/admin" className="hover:text-primary">
                Acceso restaurante
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border/60 py-4 text-center text-xs text-muted-foreground">
        © {year} {info?.name ?? "Bistro Demo"}. Todos los derechos reservados.
      </div>
    </footer>
  );
}
