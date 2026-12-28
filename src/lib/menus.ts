import { prisma } from "@/lib/prisma";
import { publishedDailyMenuWhere } from "@/lib/menu-policy";
import { entryInclude } from "@/lib/menu-entries";
import { getServiceDate } from "@/lib/service-date";
import { specialMenuInDate } from "@/lib/special-menu-validity";

export function getFixedMenus() {
  return prisma.fixedMenu.findMany({
    where: { active: true },
    orderBy: { order: "asc" },
    include: { entries: { orderBy: [{ order: "asc" }, { id: "asc" }], include: entryInclude } },
  });
}

export function getDailyMenuForDate(serviceDate: string) {
  return prisma.dailyMenu.findFirst({
    where: publishedDailyMenuWhere(serviceDate),
    include: { entries: { orderBy: [{ order: "asc" }, { id: "asc" }], include: entryInclude } },
  });
}

export function getDailyMenuByDate(serviceDate: string) {
  return prisma.dailyMenu.findUnique({ where: { serviceDate }, include: { entries: { orderBy: [{ order: "asc" }, { id: "asc" }], include: entryInclude } } });
}

export function getDailyMenuById(id: string) {
  return prisma.dailyMenu.findUnique({ where: { id }, include: { entries: { orderBy: [{ order: "asc" }, { id: "asc" }], include: entryInclude } } });
}

export async function getDailyMenuSchedule(today: string, upcomingPage: number, historyPage: number) {
  const take = 10;
  const upcomingWhere = { serviceDate: { gt: today } };
  const historyWhere = { OR: [{ serviceDate: { lt: today } }, { serviceDate: null }] };
  const [upcomingCount, historyCount] = await Promise.all([
    prisma.dailyMenu.count({ where: upcomingWhere }), prisma.dailyMenu.count({ where: historyWhere }),
  ]);
  const upcomingPages = Math.max(1, Math.ceil(upcomingCount / take));
  const historyPages = Math.max(1, Math.ceil(historyCount / take));
  upcomingPage = Math.min(upcomingPages, Math.max(1, upcomingPage));
  historyPage = Math.min(historyPages, Math.max(1, historyPage));
  const [current, upcoming, history] = await Promise.all([
    getDailyMenuByDate(today),
    prisma.dailyMenu.findMany({ where: upcomingWhere, orderBy: { serviceDate: "asc" }, take, skip: (upcomingPage - 1) * take }),
    prisma.dailyMenu.findMany({ where: historyWhere, orderBy: [{ serviceDate: "desc" }, { id: "asc" }], take, skip: (historyPage - 1) * take }),
  ]);
  return { current, upcoming, history, upcomingPage, historyPage, upcomingPages, historyPages };
}

export async function getMenuEspeciales() {
  const info = await prisma.restaurantInfo.findFirst({ select: { timeZone: true } });
  const today = getServiceDate(new Date(), info?.timeZone ?? "Europe/Madrid");
  const menus = await prisma.menuEspecial.findMany({
    where: { activo: true },
    orderBy: { orden: "asc" },
    include: {
      secciones: {
        orderBy: { orden: "asc" },
        include: { items: { orderBy: { orden: "asc" } }, entries: { orderBy: [{ order: "asc" }, { id: "asc" }], include: entryInclude } },
      },
    },
  });
  return menus.filter(menu => specialMenuInDate(menu, today));
}

export function getEntradasMenu() {
  return prisma.entradaMenu.findMany({
    orderBy: { orden: "asc" },
  });
}

export function linesFromText(text: string) {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}
