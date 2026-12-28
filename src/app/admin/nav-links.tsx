"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ADMIN_NAV_ITEMS } from "./navigation";

export function AdminNavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return ADMIN_NAV_ITEMS.map(item => {
    const active = pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href + "/"));
    return <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} onClick={onNavigate}
      className="flex min-h-11 items-center gap-3 rounded-md px-3 py-3 text-sm font-medium text-foreground/80 hover:bg-secondary hover:text-foreground aria-[current=page]:bg-secondary aria-[current=page]:text-primary">
      <item.icon className="size-4 shrink-0" aria-hidden="true" />{item.label}
    </Link>;
  });
}
