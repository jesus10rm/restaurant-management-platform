import { prisma } from "@/lib/prisma";
import { groupOpeningHoursByDay } from "@/lib/opening-hours";
import { publicItemWhere } from "@/lib/menu-policy";

export { DAY_NAMES } from "@/lib/opening-hours";

export function getRestaurantInfo() {
  return prisma.restaurantInfo.findFirst();
}

export async function getOpeningHoursByDay() {
  const hours = await prisma.openingHour.findMany({
    orderBy: [{ dayOfWeek: "asc" }, { opens: "asc" }],
  });

  return groupOpeningHoursByDay(hours);
}

export function getMenuCategoriesWithItems(onlyActive = true) {
  return prisma.menuCategory.findMany({
    where: onlyActive ? { active: true } : undefined,
    orderBy: { order: "asc" },
    include: {
      items: {
        where: onlyActive ? { active: true } : undefined,
        orderBy: { order: "asc" },
        include: { allergens: { include: { allergen: true } } },
      },
    },
  });
}

export async function getFeaturedItems(limit = 3) {
  return prisma.menuItem.findMany({
    where: { ...publicItemWhere, isFeatured: true },
    orderBy: { order: "asc" },
    include: { category: true },
    take: limit,
  });
}
