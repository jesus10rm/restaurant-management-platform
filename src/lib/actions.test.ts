import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";
import ts from "typescript";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@/generated/prisma/client";

const nodeRequire = createRequire(import.meta.url);

test("real actions and queries against isolated SQLite: authorization, publication, clearing and visibility", async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "bistro-demo-phase1-"));
  const filename = path.join(directory, "test.db");
  const Database = nodeRequire("better-sqlite3");
  const db = new Database(filename);
  for (const migration of fs.readdirSync("prisma/migrations").sort()) {
    const file = path.join("prisma/migrations", migration, "migration.sql");
    if (fs.existsSync(file)) db.exec(fs.readFileSync(file, "utf8"));
  }
  db.close();
  const prisma = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: `file:${filename.replaceAll("\\", "/")}` }) });
  let session: unknown = null;
  const cache = new Map<string, { exports: unknown }>();
  const revalidated: string[] = [];
  const uploaded: string[] = [], deleted: string[] = [];
  const previousBlobToken = process.env.BLOB_READ_WRITE_TOKEN;
  process.env.BLOB_READ_WRITE_TOKEN = "test-only-never-sent";

  // Compile the actual action modules in memory. Only framework boundaries and
  // the database connection are replaced; validation and authorization run unchanged.
  function load<T>(file: string): T {
    file = path.resolve(file);
    if (cache.has(file)) return cache.get(file)!.exports as T;
    const loadedModule = { exports: {} as unknown };
    cache.set(file, loadedModule);
    const code = ts.transpileModule(fs.readFileSync(file, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    }).outputText;
    const scopedRequire = (id: string): unknown => {
      if (id === "@/auth") return { auth: async () => session };
      if (id === "@/lib/prisma") return { prisma };
      if (id === "@vercel/blob") return {
        put: async () => { const url = `https://fixture.public.blob.vercel-storage.com/platos/${uploaded.length}.jpg`; uploaded.push(url); return { url }; },
        del: async (url: string) => { deleted.push(url); },
      };
      if (id === "next/cache") return { revalidatePath: (route: string) => revalidated.push(route) };
      if (id === "next/navigation") return { redirect: () => { throw Error("redirect"); } };
      if (id.startsWith("@/")) return load(path.join("src", id.slice(2)) + ".ts");
      if (id.startsWith(".")) return load(path.resolve(path.dirname(file), id) + ".ts");
      return nodeRequire(id);
    };
    new Function("require", "module", "exports", code)(scopedRequire, loadedModule, loadedModule.exports);
    return loadedModule.exports as T;
  }
  try {
    const admin = await prisma.adminUser.create({ data: { email: "test@example.test", name: "Test", passwordHash: "test-only" } });
    const identity = { user: { id: admin.id, email: admin.email, authVersion: admin.updatedAt.toISOString() } };
    const groups = ["ajustes", "alergenos", "carta", "menu-del-dia", "menus", "menus-grupos", "preparaciones"];
    for (const group of groups) {
      const actions = load<Record<string, (...args: unknown[]) => Promise<unknown>>>(`src/app/admin/${group}/actions.ts`);
      for (const [name, action] of Object.entries(actions)) {
        if (typeof action !== "function") continue;
        for (const invalid of [null, { message: "auth misconfigured" }, { user: { id: admin.id } }]) {
          session = invalid;
          await assert.rejects(action(), /No autorizado/, `${group}.${name} must authorize before accessing input or writing`);
        }
      }
    }
    assert.equal(await prisma.menuCategory.count(), 0);
    session = identity;
    const settings = load<typeof import("../app/admin/ajustes/actions")>("src/app/admin/ajustes/actions.ts");
    const restaurant = await prisma.restaurantInfo.create({ data: { name: "Test", address: "Test", phone: "123", email: "test@example.test", tagline: "Old", latitude: 38, longitude: -1 } });
    const info = new FormData();
    for (const [key, value] of Object.entries({ name: "Test", address: "Test", phone: "123", email: "test@example.test", timeZone: "Europe/Madrid", tagline: "", latitude: "", longitude: "" })) info.set(key, value);
    assert.equal((await settings.updateRestaurantInfo(null, info)).error, null);
    const updated = await prisma.restaurantInfo.findUniqueOrThrow({ where: { id: restaurant.id } });
    assert.equal(updated.tagline, null); assert.equal(updated.latitude, null); assert.equal(updated.longitude, null);
    assert.ok(revalidated.includes("/"));

    const category = await prisma.menuCategory.create({ data: { name: "Hidden", slug: "hidden", active: false } });
    const item = await prisma.menuItem.create({ data: { name: "Legacy", description: "Old description", price: 10, categoryId: category.id, isFeatured: true, isVegan: true } });
    const queries = load<typeof import("./restaurant")>("src/lib/restaurant.ts");
    assert.equal((await queries.getFeaturedItems()).length, 0);
    assert.equal((await queries.getMenuCategoriesWithItems()).length, 0);
    await prisma.menuCategory.update({ where: { id: category.id }, data: { active: true } });
    assert.equal((await queries.getFeaturedItems()).length, 1);
    const carta = load<typeof import("../app/admin/carta/actions")>("src/app/admin/carta/actions.ts");
    const dish = new FormData();
    for (const [key, value] of Object.entries({ id: item.id, name: "Legacy", description: "", price: "10", categoryId: category.id })) dish.set(key, value);
    dish.set("version", item.updatedAt.toISOString());
    assert.equal((await carta.updateItem(null, dish)).error, null);
    const savedItem = await prisma.menuItem.findUniqueOrThrow({ where: { id: item.id } });
    assert.equal(savedItem.description, null);
    assert.equal(savedItem.dietaryInfoReviewedAt, null); assert.equal(savedItem.allergensReviewedAt, null);

    async function saveDish() {
      const current = await prisma.menuItem.findUniqueOrThrow({ where: { id: item.id } });
      dish.set("version", current.updatedAt.toISOString());
      assert.equal((await carta.updateItem(null, dish)).error, null);
      return prisma.menuItem.findUniqueOrThrow({ where: { id: item.id }, include: { allergens: true } });
    }
    dish.set("dietaryInfoReviewed", "on"); dish.set("allergensReviewed", "on");
    const confirmed = await saveDish();
    assert.ok(confirmed.dietaryInfoReviewedAt); assert.ok(confirmed.allergensReviewedAt); assert.equal(confirmed.allergens.length, 0);
    dish.delete("dietaryInfoReviewed"); dish.delete("allergensReviewed"); dish.set("price", "14");
    const priceOnly = await saveDish();
    assert.deepEqual(priceOnly.dietaryInfoReviewedAt, confirmed.dietaryInfoReviewedAt);
    assert.deepEqual(priceOnly.allergensReviewedAt, confirmed.allergensReviewedAt);
    dish.set("isVegan", "on");
    const changedDiet = await saveDish();
    assert.equal(changedDiet.dietaryInfoReviewedAt, null);
    assert.deepEqual(changedDiet.allergensReviewedAt, confirmed.allergensReviewedAt);
    const allergen = await prisma.allergen.create({ data: { name: "Test allergen", slug: "test-allergen" } });
    dish.append("allergens", allergen.id); dish.append("allergens", allergen.id);
    assert.equal((await saveDish()).allergensReviewedAt, null);
    dish.set("allergensReviewed", "on"); dish.set("dietaryInfoReviewed", "on");
    assert.equal((await saveDish()).allergens.length, 1);
    dish.delete("allergensReviewed"); dish.delete("dietaryInfoReviewed");
    const allergenActions = load<typeof import("../app/admin/alergenos/actions")>("src/app/admin/alergenos/actions.ts");
    const rename = new FormData(); rename.set("id", allergen.id); rename.set("name", "Renamed test allergen");
    assert.equal((await allergenActions.updateAllergen(null, rename)).error, null);
    assert.equal((await prisma.menuItem.findUniqueOrThrow({ where: { id: item.id } })).allergensReviewedAt, null);
    // Stale forms cannot restore a review invalidated by another administrator.
    assert.ok((await carta.updateItem(null, dish)).error);

    const beforePhoto = await prisma.menuItem.findUniqueOrThrow({ where: { id: item.id } });
    dish.set("imageFile", new File(["test-image"], "test.jpg", { type: "image/jpeg" }));
    const photographed = await saveDish();
    assert.deepEqual(photographed.dietaryInfoReviewedAt, beforePhoto.dietaryInfoReviewedAt);
    assert.deepEqual(photographed.allergensReviewedAt, beforePhoto.allergensReviewedAt);
    assert.equal(photographed.imageUrl, uploaded[0]);
    assert.equal(deleted.length, 0);
    await saveDish(); assert.deepEqual(deleted, [uploaded[0]]);
    dish.delete("imageFile"); dish.set("removeImage", "on");
    const noPhoto = await saveDish(); assert.equal(noPhoto.imageUrl, null); assert.deepEqual(deleted, uploaded);
    dish.delete("removeImage");
    const shared = await prisma.menuItem.create({ data: { name: "Shared image", price: 1, categoryId: category.id, imageUrl: uploaded[1] } });
    await prisma.menuItem.update({ where: { id: item.id }, data: { imageUrl: uploaded[1] } });
    const deletionCount = deleted.length;
    await carta.deleteItem(shared.id); assert.equal(deleted.length, deletionCount);
    // Upload succeeds but saving to a missing category fails: newly uploaded blob is cleaned.
    const invalidDish = new FormData(); invalidDish.set("name", "Unsaved"); invalidDish.set("price", "1"); invalidDish.set("categoryId", "missing");
    invalidDish.set("imageFile", new File(["test"], "test.jpg", { type: "image/jpeg" }));
    await assert.rejects(carta.createItem(null, invalidDish)); assert.equal(deleted.at(-1), uploaded.at(-1));
    const blobs = load<typeof import("./blob")>("src/lib/blob.ts");
    const beforeUnsafe = deleted.length;
    await blobs.deleteMenuImage("https://evil.test/fixture.public.blob.vercel-storage.com/platos/x");
    await blobs.deleteMenuImage("/images/local.jpg");
    assert.equal(deleted.length, beforeUnsafe);
    await assert.rejects(blobs.uploadMenuImage(new File(["x"], "test.txt", { type: "text/plain" })), /Formato/);

    const daily = load<typeof import("../app/admin/menu-del-dia/actions")>("src/app/admin/menu-del-dia/actions.ts");
    const menu = new FormData();
    menu.set("serviceDate", "2026-09-28"); menu.set("price", "12"); menu.set("riceSupplement", "3"); menu.set("published", "on");
    assert.ok((await daily.updateDailyMenu(null, menu)).error);
    assert.equal(await prisma.dailyMenu.count(), 0);
    menu.delete("published");
    assert.equal((await daily.updateDailyMenu(null, menu)).error, null);
    const draft = await prisma.dailyMenu.findFirstOrThrow(); menu.set("id", draft.id);
    const menus = load<typeof import("./menus")>("src/lib/menus.ts");
    assert.equal(await menus.getDailyMenuForDate("2026-09-28"), null);
    menu.set("published", "on"); menu.set("starters", "Starter"); menu.set("mains", "Main");
    assert.equal((await daily.updateDailyMenu(null, menu)).error, null);
    assert.equal((await menus.getDailyMenuForDate("2026-09-28"))?.id, draft.id);
    assert.equal(await menus.getDailyMenuForDate("2026-09-27"), null);
    assert.equal(await menus.getDailyMenuForDate("2026-09-29"), null);
    const duplicate = new FormData(); duplicate.set("sourceId", draft.id); duplicate.set("targetDate", "2026-09-29");
    const original = await prisma.dailyMenu.findUniqueOrThrow({ where: { id: draft.id } });
    assert.equal((await daily.duplicateDailyMenu(null, duplicate)).error, null);
    const copy = await prisma.dailyMenu.findUniqueOrThrow({ where: { serviceDate: "2026-09-29" } });
    assert.notEqual(copy.id, original.id); assert.equal(copy.published, false); assert.equal(copy.startersText, original.startersText);
    assert.deepEqual(await prisma.dailyMenu.findUniqueOrThrow({ where: { id: original.id } }), original);
    assert.ok((await daily.duplicateDailyMenu(null, duplicate)).error);
    duplicate.set("targetDate", "2026-02-30"); assert.ok((await daily.duplicateDailyMenu(null, duplicate)).error);
    await prisma.dailyMenu.update({ where: { id: copy.id }, data: { startersText: "Independent" } });
    assert.equal((await prisma.dailyMenu.findUniqueOrThrow({ where: { id: original.id } })).startersText, original.startersText);
    for (let day = 1; day <= 25; day++) await prisma.dailyMenu.create({ data: { serviceDate: `2025-01-${String(day).padStart(2, "0")}`, published: false } });
    const schedule = await menus.getDailyMenuSchedule("2026-09-28", 1, 2);
    assert.equal(schedule.current?.id, original.id); assert.equal(schedule.upcoming[0].id, copy.id); assert.equal(schedule.history.length, 10); assert.equal(schedule.historyPages, 3);

    const special = load<typeof import("../app/admin/menus/actions")>("src/app/admin/menus/actions.ts");
    const specialForm = new FormData(); specialForm.set("nombre", "Special"); specialForm.set("precio", "20");
    assert.equal((await special.createMenuEspecial(null, specialForm)).error, null);
    const specialMenu = await prisma.menuEspecial.findFirstOrThrow();
    assert.equal(specialMenu.activo, false);
    assert.match((await special.toggleMenuEspecialActive(specialMenu.id, true))!.error, /Completa/);
    const section = await prisma.menuEspecialSeccion.create({ data: { nombre: "Main", menuEspecialId: specialMenu.id, items: { create: { nombre: "Dish" } } } });
    await special.toggleMenuEspecialActive(specialMenu.id, true);
    const emptySection = new FormData(); emptySection.set("seccionId", section.id);
    await special.updateSeccionItems(null, emptySection);
    assert.equal((await prisma.menuEspecial.findUniqueOrThrow({ where: { id: specialMenu.id } })).activo, false);
    await prisma.adminUser.update({ where: { id: admin.id }, data: { updatedAt: new Date(admin.updatedAt.getTime() + 1000) } });
    await assert.rejects(carta.toggleItemActive(item.id, false), /No autorizado/);
  } finally {
    if (previousBlobToken === undefined) delete process.env.BLOB_READ_WRITE_TOKEN; else process.env.BLOB_READ_WRITE_TOKEN = previousBlobToken;
    await prisma.$disconnect();
    assert.ok(path.resolve(directory).startsWith(path.join(path.resolve(os.tmpdir()), "bistro-demo-phase1-")));
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
