import "dotenv/config";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../src/generated/prisma/client";
import { getServiceDate } from "../src/lib/service-date";
import { resolveDatabaseUrl } from "../src/lib/database-url";

if (process.env.NODE_ENV === "production" || process.env.ALLOW_DEMO_SEED !== "true") {
  throw new Error("Demo seeding requires ALLOW_DEMO_SEED=true outside production.");
}
const url = resolveDatabaseUrl();
const prisma = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url }) });

const photo = (file: string) =>
  `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=960`;

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase() || "admin@example.test";
  const password = process.env.ADMIN_PASSWORD || randomBytes(24).toString("base64url");
  if (password.length < 12) throw new Error("ADMIN_PASSWORD must have at least 12 characters.");
  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.$transaction(async tx => {
    // Migrations initialize the allergen reference list. All other demo tables
    // must be empty. Seeding never deletes or replaces existing records.
    const counts = await Promise.all([
      tx.adminUser.count(), tx.restaurantInfo.count(), tx.openingHour.count(),
      tx.menuCategory.count(), tx.menuItem.count(), tx.fixedMenu.count(),
      tx.dailyMenu.count(), tx.menuEspecial.count(), tx.entradaMenu.count(),
      tx.menuEntry.count(), tx.zona.count(), tx.mesa.count(), tx.reserva.count(),
      tx.etiqueta.count(),
    ]);
    if (counts.some(Boolean)) throw new Error("Use a fresh, empty demo database. Existing records will not be overwritten.");
    await tx.adminUser.create({ data: { email, passwordHash, name: "Demo administrator" } });
    await tx.restaurantInfo.create({ data: {
      name: "Bistro Demo",
      tagline: "Cocina estacional",
      description: "Un restaurante ficticio para explorar la gestión de cartas y menús.",
      address: "", phone: "", email: "hello@example.test", timeZone: "Europe/Madrid",
      allergenNotice: "Información de demostración. No utilizar para decisiones alimentarias reales.",
    } });
    await tx.openingHour.createMany({ data: [1, 2, 3, 4, 5, 6].map(dayOfWeek => ({
      dayOfWeek, opens: "12:00", closes: "20:00", label: "Servicio",
    })) });
    const starters = await tx.menuCategory.create({ data: { name: "Entrantes", slug: "starters", order: 0 } });
    const mains = await tx.menuCategory.create({ data: { name: "Principales", slug: "mains", order: 1 } });
    const desserts = await tx.menuCategory.create({ data: { name: "Postres", slug: "desserts", order: 2 } });
    const soup = await tx.menuItem.create({ data: {
      categoryId: starters.id, name: "Crema de calabaza", imageUrl: photo("DSC_7126_Creamy_pumpkin_soup_garnished_with_a_swirl_of_cream_and_chopped_herbs_served_in_a_white_soup_cup.jpg"), description: "Calabaza asada, semillas y aceite de hierbas.",
      price: 7.5, isFeatured: true,
    } });
    await tx.menuItem.create({ data: { categoryId: starters.id, name: "Ensalada de temporada", imageUrl: photo("Strawberry_&_Apple_Salad.jpg"), description: "Hojas verdes, manzana y vinagreta.", price: 9, order: 1 } });
    const risotto = await tx.menuItem.create({ data: { categoryId: mains.id, name: "Risotto de setas", imageUrl: photo("Mushroom_and_Leek_Risotto_(49535206656).jpg"), description: "Arroz cremoso con setas de temporada.", price: 16.5, isFeatured: true } });
    await tx.menuItem.create({ data: { categoryId: mains.id, name: "Pollo al limón", imageUrl: photo("Red_Lion_and_Sun,_Highgate,_London_(5560981816).jpg"), description: "Pollo asado con patatas y hierbas.", price: 18, order: 1 } });
    const pear = await tx.menuItem.create({ data: { categoryId: desserts.id, name: "Pera asada", imageUrl: photo("Pinot_Poached_Pear_(13590162055).jpg"), description: "Pera con canela y crema.", price: 6, isFeatured: true } });
    const group = await tx.fixedMenu.create({ data: { name: "Menú de temporada", slug: "seasonal-menu", price: 26, minDiners: 2, description: "Una selección de tres platos.", structuredEntries: true } });
    const tasting = await tx.fixedMenu.create({ data: { name: "Menú degustación", slug: "tasting-menu", price: 32, minDiners: 2, description: "Platos de la carta en formato degustación.", structuredEntries: true } });
    for (const owner of [group, tasting]) {
      await tx.menuEntry.createMany({ data: [soup, risotto, pear].map((dish, order) => ({
        fixedMenuId: owner.id, menuItemId: dish.id, name: dish.name, order,
      })) });
    }
    const daily = await tx.dailyMenu.create({ data: { serviceDate: getServiceDate(new Date(), "Europe/Madrid"), price: 22, riceSupplement: 0, published: true, structuredEntries: true } });
    await tx.menuEntry.createMany({ data: [
      { dailyMenuId: daily.id, menuItemId: soup.id, name: soup.name, section: "starters", order: 0 },
      { dailyMenuId: daily.id, menuItemId: risotto.id, name: risotto.name, section: "mains", order: 1 },
    ] });
    const event = await tx.menuEspecial.create({ data: { nombre: "Menú de celebración", slug: "celebration-menu", precio: 35, tipo: "Evento", activo: true, structuredEntries: true } });
    const section = await tx.menuEspecialSeccion.create({ data: { menuEspecialId: event.id, nombre: "Selección del chef" } });
    await tx.menuEntry.create({ data: { specialSectionId: section.id, menuItemId: pear.id, name: pear.name } });
  });
  console.log("Demo data created.");
  if (!process.env.ADMIN_PASSWORD) {
    console.log("Local admin email:", email);
    console.log("One-time local password:", password);
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => prisma.$disconnect());
