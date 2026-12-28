import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";
import ts from "typescript";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@/generated/prisma/client";
import { entryFood, entryInclude } from "./menu-entries";
import { specialMenuInDate, specialMenuStatus, validityError } from "./special-menu-validity";
import { getServiceDate } from "./service-date";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PreparationList, AllergenNotice } from "../components/site/preparation-list";

const nodeRequire = createRequire(import.meta.url);
const form = (data: Record<string, string>) => { const result = new FormData(); for (const [key, value] of Object.entries(data)) result.set(key, value); return result; };

test("special validity has inclusive optional bounds and restaurant-local dates", () => {
  const today = "2026-10-01";
  for (const menu of [{ startsOn: null, endsOn: null }, { startsOn: today, endsOn: null }, { startsOn: null, endsOn: today }, { startsOn: today, endsOn: today }]) assert.equal(specialMenuInDate(menu, today), true);
  assert.equal(specialMenuInDate({ startsOn: "2026-10-02", endsOn: null }, today), false);
  assert.equal(specialMenuInDate({ startsOn: null, endsOn: "2026-09-30" }, today), false);
  assert.ok(validityError("2026-10-02", "2026-10-01")); assert.ok(validityError("2026-02-30", null));
  const instant = new Date("2026-09-30T22:30:00Z");
  const menu = { activo: true, startsOn: today, endsOn: today };
  assert.equal(specialMenuStatus(menu, getServiceDate(instant, "Europe/Madrid")), "Publicado");
  assert.equal(specialMenuStatus(menu, getServiceDate(instant, "UTC")), "Fuera de vigencia");
  assert.equal(specialMenuStatus({ ...menu, activo: false }, today), "Borrador");
  assert.equal(renderToStaticMarkup(createElement(AllergenNotice, { text: null })), "");
  assert.equal(renderToStaticMarkup(createElement(AllergenNotice, { text: "  " })), "");
  assert.match(renderToStaticMarkup(createElement(AllergenNotice, { text: "Restaurant-approved test notice" })), /Restaurant-approved test notice/);
});

test("structured menus: real actions, foreign keys, current food data and safe legacy transition", async t => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "bistro-demo-menu-entries-"));
  const filename = path.join(directory, "test.db");
  const Database = nodeRequire("better-sqlite3");
  const db = new Database(filename);
  for (const migration of fs.readdirSync("prisma/migrations").sort()) {
    const sql = path.join("prisma/migrations", migration, "migration.sql");
    if (fs.existsSync(sql)) db.exec(fs.readFileSync(sql, "utf8"));
  }
  db.close();
  const prisma = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: `file:${filename.replaceAll("\\", "/")}` }) });
  const cache = new Map<string, { exports: unknown }>();
  function load<T>(file: string): T {
    file = path.resolve(file);
    if (cache.has(file)) return cache.get(file)!.exports as T;
    const loadedModule = { exports: {} as unknown }; cache.set(file, loadedModule);
    const code = ts.transpileModule(fs.readFileSync(file, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText;
    const require = (id: string): unknown => {
      if (id === "@/lib/prisma") return { prisma };
      if (id === "@/lib/admin-auth") return { requireAdmin: async () => ({ id: "test-admin" }) };
      if (id === "next/cache") return { revalidatePath: () => {} };
      if (id.startsWith("@/")) return load(path.join("src", id.slice(2)) + ".ts");
      if (id.startsWith(".")) return load(path.resolve(path.dirname(file), id) + ".ts");
      return nodeRequire(id);
    };
    new Function("require", "module", "exports", code)(require, loadedModule, loadedModule.exports);
    return loadedModule.exports as T;
  }
  try {
    const actions = load<typeof import("../app/admin/preparaciones/actions")>("src/app/admin/preparaciones/actions.ts");
    const dailyActions = load<typeof import("../app/admin/menu-del-dia/actions")>("src/app/admin/menu-del-dia/actions.ts");
    const carta = load<typeof import("../app/admin/carta/actions")>("src/app/admin/carta/actions.ts");
    const specialActions = load<typeof import("../app/admin/menus/actions")>("src/app/admin/menus/actions.ts");
    const groupActions = load<typeof import("../app/admin/menus-grupos/actions")>("src/app/admin/menus-grupos/actions.ts");
    const queries = load<typeof import("./menus")>("src/lib/menus.ts");
    const category = await prisma.menuCategory.create({ data: { name: "Hidden category", slug: "hidden", active: false } });
    const allergen = await prisma.allergen.create({ data: { name: "Declared test allergen", slug: "declared-test" } });
    const source = await prisma.menuItem.create({ data: { name: "Referenced dish", price: 10, active: false, categoryId: category.id, isVegan: true, dietaryInfoReviewedAt: new Date("2020-01-01"), allergensReviewedAt: new Date("2020-01-01"), allergens: { create: { allergenId: allergen.id } } } });
    const daily = await prisma.dailyMenu.create({ data: { serviceDate: "2026-10-01", published: true, startersText: "Legacy starter", mainsText: "Legacy main", ricesText: "Legacy rice", conditionsText: "Conditions expressly entered for testing" } });
    const group = await prisma.fixedMenu.create({ data: { name: "Group", slug: "group", price: 20, description: "Legacy group content" } });
    const special = await prisma.menuEspecial.create({ data: { nombre: "Special", slug: "special", precio: 20, activo: false, secciones: { create: { nombre: "Main", items: { create: { nombre: "Legacy special dish" } } } } }, include: { secciones: true } });
    let referenceId = "", localId = "";
    await t.test("database enforces exactly one owner and valid references", async () => {
      await assert.rejects(prisma.menuEntry.create({ data: { name: "No owner" } }));
      await assert.rejects(prisma.menuEntry.create({ data: { name: "Two owners", dailyMenuId: daily.id, fixedMenuId: group.id } }));
      await assert.rejects(prisma.menuEntry.create({ data: { name: "Missing reference", dailyMenuId: daily.id, menuItemId: "missing" } }));
      await assert.rejects(prisma.menuEntry.create({ data: { name: "Invalid local confirmation", dailyMenuId: daily.id, menuItemId: source.id, dietaryInfoReviewedAt: new Date() } }));
      assert.equal(await prisma.menuEntry.count(), 0);
    });
    await t.test("manual creation preserves legacy publication and keeps reference reviews local to the dish", async () => {
      assert.equal((await actions.saveMenuEntry(null, form({ kind: "daily", ownerId: daily.id, source: "reference", menuItemId: source.id, section: "starters" }))).error, null);
      const entry = await prisma.menuEntry.findFirstOrThrow({ include: entryInclude }); referenceId = entry.id;
      assert.equal(entry.menuItemId, source.id); assert.equal(entry.allergensReviewedAt, null); assert.equal(entry.dietaryInfoReviewedAt, null); assert.equal(entry.allergens.length, 0);
      assert.deepEqual(entryFood(entry)?.allergensReviewedAt, source.allergensReviewedAt);
      assert.match(renderToStaticMarkup(createElement(PreparationList, { entries: [entry] })), /Declared test allergen/);
      assert.deepEqual(await prisma.dailyMenu.findUniqueOrThrow({ where: { id: daily.id } }), daily);
      const localForm = form({ kind: "daily", ownerId: daily.id, source: "local", name: "Own preparation", section: "mains", isVegan: "on", allergens: allergen.id });
      assert.equal((await actions.saveMenuEntry(null, localForm)).error, null);
      const local = await prisma.menuEntry.findFirstOrThrow({ where: { name: "Own preparation" }, include: entryInclude }); localId = local.id;
      const html = renderToStaticMarkup(createElement(PreparationList, { entries: [local] }));
      assert.match(html, /pendiente de confirmar/); assert.doesNotMatch(html, /Declared test allergen|Vegano|sin alérgenos declarados/);
      localForm.set("id", local.id); localForm.set("version", local.updatedAt.toISOString()); localForm.set("dietaryInfoReviewed", "on"); localForm.set("allergensReviewed", "on");
      assert.equal((await actions.saveMenuEntry(null, localForm)).error, null);
      const confirmed = await prisma.menuEntry.findUniqueOrThrow({ where: { id: local.id }, include: entryInclude });
      assert.ok(confirmed.dietaryInfoReviewedAt); assert.ok(confirmed.allergensReviewedAt);
    });
    await t.test("owner boundaries and reference deletion are protected, including hidden dishes", async () => {
      const entry = await prisma.menuEntry.findUniqueOrThrow({ where: { id: localId } });
      assert.ok((await actions.saveMenuEntry(null, form({ kind: "group", ownerId: group.id, id: entry.id, version: entry.updatedAt.toISOString(), source: "local", name: "Wrong owner" }))).error);
      assert.ok((await actions.deleteMenuEntry("group", group.id, entry.id))?.error);
      assert.ok((await carta.deleteItem(source.id))?.error);
      assert.ok((await carta.deleteCategory(category.id))?.error);
      await assert.rejects(prisma.menuItem.delete({ where: { id: source.id } }));
      await carta.toggleItemActive(source.id, false);
      assert.equal((await prisma.menuEntry.findUniqueOrThrow({ where: { id: referenceId }, include: entryInclude })).menuItem?.id, source.id);
    });
    await t.test("explicit mode changes preserve every legacy text and require republishing", async () => {
      assert.ok((await actions.changeMenuMode(null, form({ kind: "daily", ownerId: daily.id, structuredEntries: "true" }))).error);
      const mode = form({ kind: "daily", ownerId: daily.id, structuredEntries: "true", confirmMode: "on" });
      assert.equal((await actions.changeMenuMode(null, mode)).error, null);
      const current = await prisma.dailyMenu.findUniqueOrThrow({ where: { id: daily.id } });
      assert.equal(current.structuredEntries, true); assert.equal(current.published, false); assert.equal(current.startersText, daily.startersText);
      assert.equal((await dailyActions.updateDailyMenu(null, form({ id: daily.id, serviceDate: "2026-10-01", price: "14", riceSupplement: "2", published: "on", conditionsText: "Explicit updated conditions" }))).error, null);
      const published = await queries.getDailyMenuForDate("2026-10-01");
      assert.equal(published?.conditionsText, "Explicit updated conditions"); assert.equal(published?.startersText, daily.startersText);
      mode.set("structuredEntries", "false"); await actions.changeMenuMode(null, mode);
      assert.equal((await prisma.dailyMenu.findUniqueOrThrow({ where: { id: daily.id } })).mainsText, daily.mainsText);
      mode.set("structuredEntries", "true"); await actions.changeMenuMode(null, mode);
    });
    await t.test("changes in the original dish are read live without copying food assertions", async () => {
      const current = await prisma.menuItem.findUniqueOrThrow({ where: { id: source.id } });
      const update = form({ id: current.id, version: current.updatedAt.toISOString(), categoryId: category.id, name: "Renamed source", price: "11", isVegetarian: "on", allergens: allergen.id });
      assert.equal((await carta.updateItem(null, update)).error, null);
      let reference = await prisma.menuEntry.findUniqueOrThrow({ where: { id: referenceId }, include: entryInclude });
      assert.equal(entryFood(reference)?.name, "Renamed source"); assert.equal(entryFood(reference)?.allergensReviewedAt, null);
      const unknownHtml = renderToStaticMarkup(createElement(PreparationList, { entries: [reference] }));
      assert.doesNotMatch(unknownHtml, /Vegetariano|Declared test allergen/);
      update.set("version", (await prisma.menuItem.findUniqueOrThrow({ where: { id: source.id } })).updatedAt.toISOString()); update.set("dietaryInfoReviewed", "on"); update.set("allergensReviewed", "on");
      await carta.updateItem(null, update);
      reference = await prisma.menuEntry.findUniqueOrThrow({ where: { id: referenceId }, include: entryInclude });
      assert.equal(reference.dietaryInfoReviewedAt, null);
      assert.match(renderToStaticMarkup(createElement(PreparationList, { entries: [reference] })), /Vegetariano/);
    });
    await t.test("structured duplication makes independent pending local copies and preserves references and conditions", async () => {
      const before = await prisma.dailyMenu.findUniqueOrThrow({ where: { id: daily.id }, include: { entries: { orderBy: { id: "asc" }, include: { allergens: true } } } });
      assert.equal((await dailyActions.duplicateDailyMenu(null, form({ sourceId: daily.id, targetDate: "2026-10-02" }))).error, null);
      const copy = await prisma.dailyMenu.findUniqueOrThrow({ where: { serviceDate: "2026-10-02" }, include: { entries: { include: { allergens: true } } } });
      assert.notEqual(copy.id, daily.id); assert.equal(copy.published, false); assert.equal(copy.structuredEntries, true); assert.equal(copy.conditionsText, before.conditionsText);
      assert.equal(copy.entries.length, 2); assert.equal(copy.entries.find(e => e.menuItemId)?.menuItemId, source.id);
      const localCopy = copy.entries.find(e => !e.menuItemId)!;
      assert.notEqual(localCopy.id, localId); assert.equal(localCopy.allergensReviewedAt, null); assert.equal(localCopy.dietaryInfoReviewedAt, null); assert.equal(localCopy.allergens[0].allergenId, allergen.id);
      const edited = form({ kind: "daily", ownerId: copy.id, id: localCopy.id, version: localCopy.updatedAt.toISOString(), source: "local", name: "Independent copy", section: "mains" });
      assert.equal((await actions.saveMenuEntry(null, edited)).error, null);
      assert.deepEqual(await prisma.dailyMenu.findUniqueOrThrow({ where: { id: daily.id }, include: { entries: { orderBy: { id: "asc" }, include: { allergens: true } } } }), before);
    });
    await t.test("switching source clears local review and detaching never transfers confirmations", async () => {
      let entry = await prisma.menuEntry.findUniqueOrThrow({ where: { id: localId } });
      const update = form({ kind: "daily", ownerId: daily.id, id: localId, version: entry.updatedAt.toISOString(), source: "reference", menuItemId: source.id, section: "mains" });
      await actions.saveMenuEntry(null, update);
      entry = await prisma.menuEntry.findUniqueOrThrow({ where: { id: localId } });
      assert.equal(entry.allergensReviewedAt, null); assert.equal(await prisma.menuEntryAllergen.count({ where: { entryId: localId } }), 0);
      update.set("version", entry.updatedAt.toISOString()); update.set("source", "local"); update.set("name", "Detached"); update.set("dietaryInfoReviewed", "on"); update.set("allergensReviewed", "on");
      await actions.saveMenuEntry(null, update);
      entry = await prisma.menuEntry.findUniqueOrThrow({ where: { id: localId } });
      assert.equal(entry.menuItemId, null); assert.equal(entry.dietaryInfoReviewedAt, null); assert.equal(entry.allergensReviewedAt, null);
      update.set("version", entry.updatedAt.toISOString()); await actions.saveMenuEntry(null, update);
      const reviewedEmpty = await prisma.menuEntry.findUniqueOrThrow({ where: { id: localId }, include: entryInclude });
      assert.match(renderToStaticMarkup(createElement(PreparationList, { entries: [reviewedEmpty] })), /sin alérgenos declarados/);
      update.set("version", reviewedEmpty.updatedAt.toISOString()); update.delete("allergensReviewed"); update.delete("dietaryInfoReviewed"); update.set("description", "Changed preparation");
      await actions.saveMenuEntry(null, update);
      assert.equal((await prisma.menuEntry.findUniqueOrThrow({ where: { id: localId } })).allergensReviewedAt, null);
      assert.equal((await prisma.dailyMenu.findUniqueOrThrow({ where: { id: daily.id } })).published, false);
    });
    await t.test("special/group modes validate their own preparations rather than legacy text", async () => {
      await actions.changeMenuMode(null, form({ kind: "special", ownerId: special.id, structuredEntries: "true", confirmMode: "on" }));
      assert.ok((await specialActions.toggleMenuEspecialActive(special.id, true))?.error);
      assert.ok((await actions.saveMenuEntry(null, form({ kind: "special", ownerId: special.id, source: "reference", menuItemId: source.id, section: "foreign-section" }))).error);
      await actions.saveMenuEntry(null, form({ kind: "special", ownerId: special.id, source: "reference", menuItemId: source.id, section: special.secciones[0].id }));
      assert.equal(await specialActions.toggleMenuEspecialActive(special.id, true), undefined);
      assert.equal((await prisma.menuEspecialItem.findFirstOrThrow()).nombre, "Legacy special dish");
      await actions.changeMenuMode(null, form({ kind: "group", ownerId: group.id, structuredEntries: "true", confirmMode: "on" }));
      assert.ok((await groupActions.toggleFixedMenuActive(group.id, true))?.error);
      await actions.saveMenuEntry(null, form({ kind: "group", ownerId: group.id, source: "local", name: "Group preparation", section: "Main" }));
      assert.equal(await groupActions.toggleFixedMenuActive(group.id, true), undefined);
      const current = (await queries.getFixedMenus())[0]; assert.equal(current.entries.length, 1); assert.equal(current.description, group.description);
      assert.match(renderToStaticMarkup(createElement(PreparationList, { entries: current.entries })), /pendiente de confirmar/);
    });
    await t.test("allergens used only by local preparations cannot be removed and renaming invalidates review", async () => {
      const localAllergen = await prisma.allergen.create({ data: { name: "Local allergen", slug: "local-allergen" } });
      await actions.saveMenuEntry(null, form({ kind: "group", ownerId: group.id, source: "local", name: "Reviewed own recipe", allergens: localAllergen.id, allergensReviewed: "on" }));
      const recipe = await prisma.menuEntry.findFirstOrThrow({ where: { name: "Reviewed own recipe" } });
      assert.ok(recipe.allergensReviewedAt);
      const allergenActions = load<typeof import("../app/admin/alergenos/actions")>("src/app/admin/alergenos/actions.ts");
      assert.ok((await allergenActions.deleteAllergen(localAllergen.id))?.error);
      assert.ok((await allergenActions.toggleAllergenActive(localAllergen.id, false))?.error);
      await allergenActions.updateAllergen(null, form({ id: localAllergen.id, name: "Renamed local allergen" }));
      assert.equal((await prisma.menuEntry.findUniqueOrThrow({ where: { id: recipe.id } })).allergensReviewedAt, null);
    });
    await t.test("optional dates/notice are explicitly editable and empty values clear them", async () => {
      const settings = load<typeof import("../app/admin/ajustes/actions")>("src/app/admin/ajustes/actions.ts");
      const info = form({ name: "Test", address: "Test", phone: "123", email: "test@example.test", timeZone: "Pacific/Kiritimati", allergenNotice: "Restaurant-approved test notice" });
      assert.equal((await settings.updateRestaurantInfo(null, info)).error, null);
      assert.equal((await prisma.restaurantInfo.findFirstOrThrow()).allergenNotice, "Restaurant-approved test notice");
      info.set("allergenNotice", ""); await settings.updateRestaurantInfo(null, info);
      assert.equal((await prisma.restaurantInfo.findFirstOrThrow()).allergenNotice, null);
      const specialForm = form({ id: special.id, nombre: special.nombre, precio: "20", startsOn: "2026-10-02", endsOn: "2026-10-01" });
      assert.ok((await specialActions.updateMenuEspecial(null, specialForm)).error);
      const today = getServiceDate(new Date(), "Pacific/Kiritimati");
      specialForm.set("startsOn", today); specialForm.set("endsOn", today);
      assert.equal((await specialActions.updateMenuEspecial(null, specialForm)).error, null);
      assert.equal((await queries.getMenuEspeciales()).some(menu => menu.id === special.id), true);
      specialForm.set("startsOn", "2000-01-01"); specialForm.set("endsOn", "2000-01-02"); await specialActions.updateMenuEspecial(null, specialForm);
      assert.equal((await queries.getMenuEspeciales()).some(menu => menu.id === special.id), false);
      specialForm.set("startsOn", ""); specialForm.set("endsOn", ""); await specialActions.updateMenuEspecial(null, specialForm);
      assert.equal((await queries.getMenuEspeciales()).some(menu => menu.id === special.id), true);
    });
  } finally {
    await prisma.$disconnect();
    assert.ok(path.resolve(directory).startsWith(path.join(path.resolve(os.tmpdir()), "bistro-demo-menu-entries-")));
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
