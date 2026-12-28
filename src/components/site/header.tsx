"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, Phone, CalendarCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/site/logo";
import type { getReservationLink } from "@/lib/covermanager";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const NAV_LINKS = [
  { href: "/", label: "Inicio" },
  { href: "/carta", label: "Carta" },
  { href: "/menus", label: "Menús" },
  { href: "/contacto", label: "Horarios y ubicación" },
];

export function SiteHeader({ phone, reservation }: { phone: string; reservation: ReturnType<typeof getReservationLink> }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/60 bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="shrink-0">
          <Logo className="h-9 w-auto" priority />
        </Link>

        <nav aria-label="Principal" className="hidden items-center gap-5 lg:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={pathname === link.href ? "page" : undefined}
              className="inline-flex min-h-11 items-center border-b-2 border-transparent text-sm font-medium text-foreground/80 transition-colors hover:text-primary aria-[current=page]:border-primary aria-[current=page]:text-primary"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {phone && reservation.external && (
            <Button variant="ghost" size="icon" nativeButton={false} render={<a href={`tel:${phone}`} />}>
              <Phone className="size-4" />
              <span className="sr-only">Llamar</span>
            </Button>
          )}
          <Button nativeButton={false} render={<a href={reservation.href} target={reservation.external ? "_blank" : undefined} rel="noreferrer" />}>
            {reservation.external ? <CalendarCheck className="size-4" /> : <Phone className="size-4" />}
            {reservation.shortLabel}
          </Button>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          {phone && reservation.external && (
            <Button variant="ghost" size="icon" nativeButton={false} render={<a href={`tel:${phone}`} />}>
              <Phone className="size-4" />
              <span className="sr-only">Llamar</span>
            </Button>
          )}
          <Button size="sm" nativeButton={false} render={<a href={reservation.href} target={reservation.external ? "_blank" : undefined} rel="noreferrer" />}>
            {reservation.external ? <CalendarCheck className="size-4" /> : <Phone className="size-4" />}
            {reservation.shortLabel}
          </Button>

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger render={<Button variant="ghost" size="icon" />}>
              <Menu className="size-5" />
              <span className="sr-only">Abrir menú</span>
            </SheetTrigger>
            <SheetContent side="right">
              <SheetHeader>
                <SheetTitle>
                  <Logo className="h-7 w-auto" />
                </SheetTitle>
                <SheetDescription>Carta, menús y visita al restaurante</SheetDescription>
              </SheetHeader>
              <nav aria-label="Principal móvil" className="flex flex-col gap-2 px-4 pb-6">
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setOpen(false)}
                    aria-current={pathname === link.href ? "page" : undefined}
                    className="flex min-h-12 items-center rounded-md px-3 text-base font-medium text-foreground/80 hover:bg-secondary aria-[current=page]:bg-secondary aria-[current=page]:text-primary"
                  >
                    {link.label}
                  </Link>
                ))}
                <Button className="mt-2" nativeButton={false} render={<a href={reservation.href} target={reservation.external ? "_blank" : undefined} rel="noreferrer" />}>
                  {reservation.external ? <CalendarCheck className="size-4" /> : <Phone className="size-4" />}
                  {reservation.shortLabel}
                </Button>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
