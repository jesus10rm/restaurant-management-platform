// Production-build UX checks. All mutations happen in a disposable SQLite copy.
import { chromium } from "playwright";
import { encode } from "@auth/core/jwt";
import Database from "better-sqlite3";
import "dotenv/config";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const directory = fs.mkdtempSync(path.join(os.tmpdir(), "bistro-demo-ux-fixture-"));
const database = path.join(directory, "test.db");
const source = new Database(path.resolve(process.env.DATABASE_URL.slice(5)), { readonly: true });
await source.backup(database);
source.close();
const db = new Database(database);
const admin = db.prepare("SELECT id,email,name,updatedAt FROM AdminUser LIMIT 1").get();
const origin = "http://127.0.0.1:3101";
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--port", "3101", "--hostname", "127.0.0.1"], {
  env: { ...process.env, DATABASE_URL: `file:${database.replaceAll("\\", "/")}`, AUTH_URL: origin, BLOB_READ_WRITE_TOKEN: "" }, stdio: "ignore", windowsHide: true,
});
let browser;
const errors = [], accessibility = [];
try {
  for (let i = 0; ; i++) {
    if (server.exitCode !== null) throw Error("Test server could not start");
    try { if ((await fetch(origin)).ok) break; } catch {}
    if (i === 100) throw Error("Test server timeout");
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  if (process.env.UX_MATRIX === "1") {
    const matrix = spawn(process.execPath, ["scripts/ux-check.mjs"], {
      env: { ...process.env, UX_ORIGIN: origin, UX_OUTPUT: path.join(directory, "responsive"), DATABASE_URL: `file:${database.replaceAll("\\", "/")}` },
      stdio: "inherit", windowsHide: true,
    });
    await new Promise((resolve, reject) => {
      matrix.once("error", reject);
      matrix.once("exit", code => code === 0 ? resolve() : reject(Error(`Responsive matrix failed: ${code}`)));
    });
  }
  browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 320, height: 800 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  page.on("pageerror", e => errors.push(e.message));
  async function axe(label) {
    await page.addScriptTag({ path: require.resolve("axe-core") });
    const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] } })).violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => ({ target: n.target, summary: n.failureSummary })) })));
    accessibility.push({ label, violations });
  }
  for (const route of ["/", "/carta", "/menus", "/contacto", "/login", "/pagina-inexistente-ux"]) {
    await page.goto(origin + route);
    await axe(route);
  }
  await page.goto(origin);
  await page.keyboard.press("Tab");
  assert.match(await page.evaluate(() => document.activeElement.textContent), /Saltar/);
  await page.keyboard.press("Enter");
  assert.equal(await page.evaluate(() => document.activeElement.id), "contenido");
  await page.getByRole("button", { name: "Abrir menú", exact: true }).click();
  await axe("public sheet");
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  assert.match(await page.evaluate(() => document.activeElement.textContent), /Abrir menú/);
  await page.goto(origin + "/carta");
  await page.getByRole("searchbox").fill("no-results-ux");
  await page.getByRole("button", { name: "Limpiar búsqueda", exact: true }).last().click();
  assert.equal(await page.getByRole("searchbox").evaluate(e => e === document.activeElement), true);
  await page.getByRole("tab").first().focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  assert.equal(await page.getByRole("tab").nth(1).getAttribute("aria-selected"), "true");
  console.log("Public navigation, keyboard, search and sheets OK");

  const token = await encode({ token: { id: admin.id, email: admin.email, name: admin.name, authVersion: new Date(admin.updatedAt).toISOString() }, secret: process.env.AUTH_SECRET, salt: "authjs.session-token", maxAge: 600 });
  await context.addCookies([{ name: "authjs.session-token", value: token, domain: "127.0.0.1", path: "/", httpOnly: true, sameSite: "Lax" }]);
  for (const route of ["/admin", "/admin/carta", "/admin/menu-del-dia", "/admin/menus", "/admin/menus-grupos", "/admin/alergenos", "/admin/ajustes"]) {
    await page.goto(origin + route);
    assert.equal(new URL(page.url()).pathname, route);
    await axe(route);
  }
  await page.getByRole("tab", { name: "Horario", exact: true }).click();
  await axe("hours form");
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
  await page.getByRole("button", { name: "Abrir navegación", exact: true }).click();
  await axe("admin sheet");
  await page.getByRole("dialog").getByRole("link", { name: "Carta", exact: true }).click();
  await page.waitForURL("**/admin/carta");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await page.goto(origin + "/admin/carta");
  const trigger = page.getByRole("button", { name: "Nueva categoría", exact: true });
  await trigger.click();
  let dialog = page.getByRole("dialog");
  await axe("category dialog");
  await dialog.getByLabel("Nombre", { exact: true }).fill("UX fixture category");
  await dialog.getByRole("button", { name: "Guardar", exact: true }).click();
  await dialog.waitFor({ state: "hidden" });
  await page.getByText("Cambios guardados", { exact: true }).first().waitFor();
  assert.equal(db.prepare("SELECT count(*) n FROM MenuCategory WHERE name=?").get("UX fixture category").n, 1);
  console.log("Create dialog, save, close and success feedback OK (isolated DB)");

  await page.getByRole("button", { name: /Nuevo plato en/ }).first().click();
  dialog = page.getByRole("dialog");
  await axe("item dialog");
  assert.equal(await dialog.evaluate(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight; }), true);
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press("Tab");
    assert.equal(await dialog.evaluate(e => e.contains(document.activeElement)), true);
  }
  await dialog.getByRole("button", { name: "Guardar", exact: true }).scrollIntoViewIfNeeded();
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  console.log("Long dialog scroll and Escape OK");

  // Phase 3: conscious review, public filters, stale/changed food information.
  await page.getByRole("button", { name: /Nuevo plato en/ }).first().click();
  dialog = page.getByRole("dialog");
  await dialog.getByLabel("Nombre", { exact: true }).fill("Phase3 review fixture");
  await dialog.locator('input[name="price"]').fill("12");
  await dialog.locator('input[name="isVegan"]').check();
  await dialog.getByRole("button", { name: "Guardar", exact: true }).click();
  await dialog.waitFor({ state: "hidden" });
  let food = db.prepare("SELECT * FROM MenuItem WHERE name=?").get("Phase3 review fixture");
  assert.equal(food.dietaryInfoReviewedAt, null); assert.equal(food.allergensReviewedAt, null);
  await page.goto(origin + "/carta");
  await page.getByRole("searchbox").fill(food.name);
  await page.getByLabel("Características confirmadas por el restaurante").selectOption("isVegan");
  assert.equal(await page.getByRole("heading", { name: food.name, exact: true }).count(), 0);
  async function editFood() {
    await page.goto(origin + "/admin/carta?q=Phase3");
    await page.getByRole("button", { name: `Editar ${food.name}`, exact: true }).click();
    dialog = page.getByRole("dialog");
  }
  async function saveFood() {
    await dialog.getByRole("button", { name: "Guardar", exact: true }).click();
    await dialog.waitFor({ state: "hidden" });
    return db.prepare("SELECT * FROM MenuItem WHERE id=?").get(food.id);
  }
  await editFood();
  assert.equal(await dialog.locator('input[name="dietaryInfoReviewed"]').isChecked(), false);
  await dialog.locator('input[name="dietaryInfoReviewed"]').check();
  await dialog.locator('input[name="allergensReviewed"]').check();
  food = await saveFood(); assert.ok(food.dietaryInfoReviewedAt); assert.ok(food.allergensReviewedAt);
  await editFood();
  assert.equal(await dialog.locator('input[name="dietaryInfoReviewed"]').isChecked(), false);
  await dialog.locator('input[name="price"]').fill("14");
  const priced = await saveFood(); assert.equal(priced.dietaryInfoReviewedAt, food.dietaryInfoReviewedAt); assert.equal(priced.allergensReviewedAt, food.allergensReviewedAt);
  await page.goto(origin + "/carta");
  await page.getByRole("searchbox").fill(food.name);
  await page.getByLabel("Características confirmadas por el restaurante").selectOption("isVegan");
  await page.getByRole("heading", { name: food.name, exact: true }).waitFor();
  await page.getByText("Información revisada; sin alérgenos declarados.", { exact: true }).waitFor();
  await axe("reviewed public diet filter");
  await editFood();
  await dialog.locator('input[name="dietaryInfoReviewed"]').check();
  await dialog.locator('input[name="isGlutenFree"]').check();
  assert.equal(await dialog.locator('input[name="dietaryInfoReviewed"]').isChecked(), false);
  const invalidated = await saveFood(); assert.equal(invalidated.dietaryInfoReviewedAt, null); assert.equal(invalidated.allergensReviewedAt, food.allergensReviewedAt);
  await page.goto(origin + "/admin/carta?q=Phase3&review=reviewed");
  assert.equal(await page.getByText(food.name, { exact: true }).count(), 0);
  await page.goto(origin + "/admin/carta?q=Phase3&review=pending&photo=missing");
  await page.getByText(food.name, { exact: true }).waitFor();
  await axe("filtered admin carta");
  await editFood();
  await page.evaluate(() => { window.revokedPreviews = []; const revoke = URL.revokeObjectURL.bind(URL); URL.revokeObjectURL = url => { window.revokedPreviews.push(url); revoke(url); }; });
  await dialog.locator('input[type="file"]').setInputFiles({ name: "preview.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jWZ0AAAAASUVORK5CYII=", "base64") });
  await dialog.getByAltText("Vista previa").waitFor();
  const previewUrl = await dialog.getByAltText("Vista previa").getAttribute("src");
  await dialog.getByRole("button", { name: "Eliminar foto al guardar" }).click();
  assert.equal(await page.evaluate(url => window.revokedPreviews.includes(url), previewUrl), true);
  assert.equal((await saveFood()).imageUrl, null);
  console.log("Phase 3 review, conservative filters and local preview cleanup OK (isolated DB)");

  await page.goto(origin + "/admin/menu-del-dia?date=2099-01-01");
  await page.getByRole("switch").check();
  await page.getByRole("button", { name: "Guardar y publicar", exact: true }).click();
  await page.getByRole("alert").filter({ hasText: "Para publicar" }).waitFor();
  await page.waitForFunction(() => document.activeElement?.getAttribute("role") === "alert");
  assert.equal(await page.getByRole("alert").filter({ hasText: "Para publicar" }).evaluate(e => e === document.activeElement), true);
  assert.equal(db.prepare("SELECT count(*) n FROM DailyMenu WHERE serviceDate='2099-01-01'").get().n, 0);
  for (const [index, label] of [[0, "Entrantes"], [1, "Principales"]]) {
    await page.locator("fieldset").nth(index).getByRole("button").last().click();
    await page.getByLabel(`${label}: plato 1`, { exact: true }).fill("UX fixture dish");
  }
  await page.getByRole("button", { name: "Vista previa", exact: true }).click();
  assert.equal(await page.getByText("UX fixture dish", { exact: true }).count(), 2);
  await page.getByRole("button", { name: "Guardar y publicar", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "guardado correctamente" }).waitFor();
  assert.equal(db.prepare("SELECT published FROM DailyMenu WHERE serviceDate='2099-01-01'").get().published, 1);
  console.log("Daily preview, validation focus and publication feedback OK (isolated DB)");
  const originalDaily = db.prepare("SELECT * FROM DailyMenu WHERE serviceDate='2099-01-01'").get();
  await page.getByLabel("Fecha de la copia").fill("2099-01-02");
  await page.getByRole("button", { name: "Crear copia en borrador" }).click();
  await page.getByRole("link", { name: "Editar el borrador del 2099-01-02" }).click();
  await page.waitForURL("**date=2099-01-02");
  assert.equal(await page.getByRole("switch").isChecked(), false);
  await page.getByLabel("Entrantes: plato 1", { exact: true }).fill("Independent copy");
  await page.getByRole("button", { name: "Guardar borrador", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "guardado correctamente" }).waitFor();
  const copiedDaily = db.prepare("SELECT * FROM DailyMenu WHERE serviceDate='2099-01-02'").get();
  assert.notEqual(copiedDaily.id, originalDaily.id); assert.equal(copiedDaily.published, 0); assert.equal(copiedDaily.startersText, "Independent copy");
  assert.deepEqual(db.prepare("SELECT * FROM DailyMenu WHERE id=?").get(originalDaily.id), originalDaily);
  console.log("Daily duplication creates an independent draft without moving the source OK");

  await page.goto(origin + "/admin/menus");
  await page.getByRole("button", { name: "Nuevo menú", exact: true }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByLabel("Nombre", { exact: true }).fill("UX fixture special");
  await dialog.locator('input[name="precio"]').fill("20");
  await dialog.getByRole("button", { name: "Guardar", exact: true }).click();
  await dialog.waitFor({ state: "hidden" });
  await page.getByRole("switch", { name: "Publicar UX fixture special" }).click();
  await page.getByRole("alert").filter({ hasText: "Completa todas las secciones" }).waitFor();
  page.once("dialog", d => d.accept());
  await page.getByRole("button", { name: /Eliminar el menú "UX fixture special"/ }).click();
  await page.getByText("Elemento eliminado", { exact: true }).first().waitFor();
  assert.equal(db.prepare("SELECT count(*) n FROM MenuEspecial WHERE nombre=?").get("UX fixture special").n, 0);
  console.log("Expected publication error and deletion feedback OK (isolated DB)");
  // Exercise states absent from the live data without publishing anything there.
  const restaurant = db.prepare("SELECT timeZone FROM RestaurantInfo LIMIT 1").get();
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: restaurant.timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const part = type => parts.find(p => p.type === type).value;
  const today = `${part("year")}-${part("month")}-${part("day")}`;
  db.prepare("UPDATE DailyMenu SET serviceDate=NULL WHERE serviceDate=?").run(today);
  db.prepare("UPDATE DailyMenu SET serviceDate=? WHERE serviceDate='2099-01-01'").run(today);
  await page.goto(origin);
  await page.locator('a[href="/menus#menu-del-dia"]').waitFor();
  await page.goto(origin + "/menus");
  assert.equal(await page.locator("time").getAttribute("datetime"), today);
  await axe("published daily menu");
  db.prepare("UPDATE MenuItem SET dietaryInfoReviewedAt=NULL,allergensReviewedAt=NULL,isVegan=1").run();
  await page.goto(origin + "/carta");
  assert.equal(await page.locator('[data-slot="badge"]').filter({ hasText: /^Vegano$/ }).count(), 0);
  db.prepare("UPDATE RestaurantInfo SET phone='',email='',address='',instagram=NULL,facebook=NULL").run();
  await page.goto(origin + "/contacto");
  assert.equal(await page.locator('a[href="tel:"],a[href="mailto:"],iframe').count(), 0);
  console.log("Today CTA/date, unreviewed dietary data and missing contact fields OK (isolated DB)");
  for (const route of ["/", "/carta", "/menus", "/contacto", "/admin", "/admin/carta", "/admin/ajustes"]) {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(origin + route);
    await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, `${route}: 200% text reflow`);
  }
  console.log("200% text resizing and reduced-motion browser context OK");
  await page.setViewportSize({ width: 320, height: 800 });
  db.exec('ALTER TABLE "MenuCategory" RENAME TO "UX_UnavailableCategory"');
  try {
    await page.goto(origin + "/carta");
    await page.getByRole("heading", { name: "No se pudo cargar esta página" }).waitFor();
    await axe("error boundary");
    await page.screenshot({ path: path.join(directory, "error-320.png") });
  } finally { db.exec('ALTER TABLE "UX_UnavailableCategory" RENAME TO "MenuCategory"'); }
  await page.getByRole("button", { name: "Reintentar", exact: true }).click();
  await page.getByRole("heading", { name: "Nuestra carta" }).waitFor();
  console.log("Real error boundary and retry recovery OK (isolated DB)");
  fs.writeFileSync(path.join(directory, "accessibility.json"), JSON.stringify(accessibility, null, 2));
  console.log(JSON.stringify({ output: directory, accessibilityFailures: accessibility.filter(r => r.violations.length), errors }, null, 2));
  assert.equal(accessibility.filter(r => r.violations.length).length, 0);
  assert.equal(errors.length, 0);
} catch (error) {
  console.error(error);
  throw error;
} finally {
  await browser?.close();
  if (server.exitCode === null) {
    const stopped = new Promise(resolve => server.once("exit", resolve));
    server.kill();
    await stopped;
  }
  db.close();
  // Keep the report, but remove only this generated disposable SQLite file.
  fs.rmSync(database, { force: true });
}
