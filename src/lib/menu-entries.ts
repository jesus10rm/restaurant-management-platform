import type { Prisma } from "@/generated/prisma/client";
import { getServiceDate } from "@/lib/service-date";
import { specialMenuStatus } from "@/lib/special-menu-validity";

export const entryInclude = {
  allergens: { include: { allergen: true } },
  menuItem: { include: { allergens: { include: { allergen: true } } } },
} satisfies Prisma.MenuEntryInclude;
export type MenuEntryWithFood = Prisma.MenuEntryGetPayload<{ include: typeof entryInclude }>;
export type MenuKind = "daily" | "special" | "group";
export const isMenuKind = (value: unknown): value is MenuKind => value === "daily" || value === "special" || value === "group";
export const dailySections = [{ id: "starters", name: "Entrantes" }, { id: "mains", name: "Principales" }, { id: "rices", name: "Arroces" }];

export function entryFood(entry: MenuEntryWithFood) {
  return entry.menuItemId ? entry.menuItem : entry;
}

export function structuredDailyPublicationError(entries: { section: string; name: string }[]) {
  return entries.some(e => e.section === "starters" && e.name.trim()) && entries.some(e => ["mains", "rices"].includes(e.section) && e.name.trim())
    ? null : "Para publicar, añade al menos un entrante y un principal o arroz. Puedes guardar un borrador incompleto.";
}

export async function getMenuOwner(tx: Prisma.TransactionClient, kind: MenuKind, id: string) {
  if (kind === "daily") {
    const menu = await tx.dailyMenu.findUnique({ where: { id } });
    return menu ? { kind, id, structuredEntries: menu.structuredEntries, status: menu.published ? "Publicado para su fecha" : "Borrador", label: `Menú del día · ${menu.serviceDate ?? "Sin fecha"}`, href: `/admin/menu-del-dia?menuId=${id}`, where: { dailyMenuId: id } as Prisma.MenuEntryWhereInput, sections: dailySections } : null;
  }
  if (kind === "group") {
    const menu = await tx.fixedMenu.findUnique({ where: { id } });
    return menu ? { kind, id, structuredEntries: menu.structuredEntries, status: menu.active ? "Publicado" : "Borrador", label: menu.name, href: "/admin/menus-grupos", where: { fixedMenuId: id } as Prisma.MenuEntryWhereInput, sections: [] as { id: string; name: string }[] } : null;
  }
  const menu = await tx.menuEspecial.findUnique({ where: { id }, include: { secciones: { orderBy: { orden: "asc" } } } });
  const info = await tx.restaurantInfo.findFirst({ select: { timeZone: true } });
  return menu ? { kind, id, structuredEntries: menu.structuredEntries, status: specialMenuStatus(menu, getServiceDate(new Date(), info?.timeZone ?? "Europe/Madrid")), label: menu.nombre, href: `/admin/menus/${id}`, where: { specialSection: { menuEspecialId: id } } as Prisma.MenuEntryWhereInput, sections: menu.secciones.map(section => ({ id: section.id, name: section.nombre })) } : null;
}

export async function setMenuMode(tx: Prisma.TransactionClient, kind: MenuKind, id: string, structuredEntries: boolean) {
  if (kind === "daily") await tx.dailyMenu.update({ where: { id }, data: { structuredEntries, published: false } });
  else if (kind === "special") await tx.menuEspecial.update({ where: { id }, data: { structuredEntries, activo: false } });
  else await tx.fixedMenu.update({ where: { id }, data: { structuredEntries, active: false } });
}
