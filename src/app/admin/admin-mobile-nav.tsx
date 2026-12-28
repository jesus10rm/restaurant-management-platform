"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Menu } from "lucide-react";
import { Logo } from "@/components/site/logo";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { AdminNavLinks } from "./nav-links";

export function AdminMobileNav({
  userEmail,
  logoutForm,
}: {
  userEmail?: string | null;
  logoutForm: ReactNode;
}) {
  const [open, setOpen] = useState(false);


  return (
    <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-border bg-background px-4 lg:hidden">
      <Link href="/admin" aria-label="Panel de administración">
        <Logo className="h-8 w-auto" />
      </Link>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger render={<Button variant="ghost" size="icon" />}>
          <Menu className="size-5" aria-hidden="true" />
          <span className="sr-only">Abrir navegación</span>
        </SheetTrigger>
        <SheetContent side="left">
          <SheetHeader>
            <SheetTitle>
              <Logo className="h-8 w-auto" />
            </SheetTitle>
            <SheetDescription>Panel de administración</SheetDescription>
          </SheetHeader>

          <nav aria-label="Navegación del panel" className="flex-1 space-y-1 px-3">
            <AdminNavLinks onNavigate={() => setOpen(false)} />
          </nav>

          <div className="mt-auto border-t border-border px-3 py-4">
            <p className="truncate px-3 pb-2 text-xs text-muted-foreground">
              {userEmail}
            </p>
            {logoutForm}
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}