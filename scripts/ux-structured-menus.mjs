// All edits run against a disposable copy, with cloud uploads disabled.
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
const directory = fs.mkdtempSync(path.join(os.tmpdir(), "bistro-demo-structured-ux-"));
const database = path.join(directory, "test.db");
const source = new Database(path.resolve(process.env.DATABASE_URL.slice(5)), { readonly: true });
await source.backup(database); source.close();
const db = new Database(database);
const admin = db.prepare("SELECT id,email,name,updatedAt FROM AdminUser LIMIT 1").get();
const origin = "http://127.0.0.1:3102";
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--port", "3102", "--hostname", "127.0.0.1"], {
  env: { ...process.env, DATABASE_URL: `file:${database.replaceAll("\\", "/")}`, AUTH_URL: origin, BLOB_READ_WRITE_TOKEN: "" }, stdio: ["ignore", "pipe", "pipe"], windowsHide: true,
});
server.stdout.on("data", chunk => fs.appendFileSync(path.join(directory, "server.log"), chunk));
server.stderr.on("data", chunk => fs.appendFileSync(path.join(directory, "server.log"), chunk));
let browser, page;
const errors = [], accessibility = [], responsive = [];
try {
  for (let attempt = 0; ; attempt++) {
    if (server.exitCode !== null) throw Error("Fixture server stopped");
    try { if ((await fetch(origin)).ok) break; } catch {}
    if (attempt > 100) throw Error("Fixture server timeout");
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  const category = db.prepare("SELECT id FROM MenuCategory WHERE active=1 LIMIT 1").get();
  db.prepare("INSERT INTO MenuItem(id,name,price,categoryId,isVegan,active,updatedAt) VALUES(?,?,?,?,?,?,?)").run("structured-reference", "Structured reference fixture", 12, category.id, 1, 0, new Date().toISOString().replace("Z", "+00:00"));
  const timeZone = db.prepare("SELECT timeZone FROM RestaurantInfo LIMIT 1").get().timeZone;
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const today = ["year", "month", "day"].map(type => parts.find(p => p.type === type).value).join("-");
  browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 320, height: 900 }, reducedMotion: "reduce" });
  const token = await encode({ token: { id: admin.id, email: admin.email, name: admin.name, authVersion: new Date(admin.updatedAt).toISOString() }, secret: process.env.AUTH_SECRET, salt: "authjs.session-token", maxAge: 1200 });
  await context.addCookies([{ name: "authjs.session-token", value: token, domain: "127.0.0.1", path: "/", httpOnly: true, sameSite: "Lax" }]);
  page = await context.newPage();
  page.on("pageerror", error => errors.push(error.message));
  async function axe(label) {
    await page.addScriptTag({ path: require.resolve("axe-core") });
    const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] } })).violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => ({ target: n.target, summary: n.failureSummary })) })));
    accessibility.push({ label, violations });
  }
  async function addPreparation({ name, source = "local", section, reviewed = false, inspect = false }) {
    await page.getByRole("button", { name: "Añadir preparación", exact: true }).click();
    const dialog = page.getByRole("dialog");
    if (source === "reference") {
      await dialog.getByLabel("Usar plato de la carta", { exact: true }).check();
      await dialog.getByRole("searchbox").fill("Structured reference");
      await dialog.getByRole("radio", { name: /Structured reference fixture/ }).check();
    } else {
      await dialog.getByLabel("Nombre de la preparación", { exact: true }).fill(name);
      await dialog.locator('input[name="isGlutenFree"]').check();
      assert.equal(await dialog.locator('input[name="dietaryInfoReviewed"]').isChecked(), false);
      if (reviewed) {
        await dialog.locator('input[name="allergens"]').first().check();
        await dialog.locator('input[name="dietaryInfoReviewed"]').check();
        await dialog.locator('input[name="allergensReviewed"]').check();
      }
    }
    if (section) {
      const select = dialog.locator('select[name="section"]');
      if (await select.count()) await select.selectOption(section);
      else await dialog.locator('input[name="section"]').fill(section);
    }
    if (inspect) {
      await axe(`entry dialog ${source}`);
      assert.equal(await dialog.evaluate(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1; }), true);
    }
    await dialog.getByRole("button", { name: "Guardar preparación", exact: true }).click();
    await dialog.waitFor({ state: "hidden" });
  }
  async function activatePreparations() {
    await page.getByLabel("Confirmo usar las preparaciones de esta página", { exact: true }).check();
    await page.getByRole("button", { name: "Usar estas preparaciones", exact: true }).click();
    await page.getByText("Este menú usa las preparaciones de esta página.", { exact: true }).waitFor();
  }

  await page.goto(origin + "/admin/menu-del-dia?date=2098-11-10");
  for (const [index, label] of [[0, "Entrantes"], [1, "Principales"]]) {
    await page.locator("fieldset").nth(index).getByRole("button").last().click();
    await page.getByLabel(`${label}: plato 1`, { exact: true }).fill(`Legacy ${label}`);
  }
  await page.getByLabel("Condiciones de este menú", { exact: true }).fill("Conditions explicitly written in fixture");
  await page.getByRole("button", { name: "Guardar borrador", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "guardado correctamente" }).waitFor();
  const daily = db.prepare("SELECT * FROM DailyMenu WHERE serviceDate='2098-11-10'").get();
  assert.equal(daily.structuredEntries, 0);
  await page.getByRole("link", { name: "Gestionar preparaciones e información alimentaria" }).click();
  await axe("legacy mode builder");
  await addPreparation({ source: "reference", section: "starters", inspect: true });
  await addPreparation({ name: "Local preparation fixture", section: "mains", reviewed: true, inspect: true });
  assert.equal(db.prepare("SELECT structuredEntries FROM DailyMenu WHERE id=?").get(daily.id).structuredEntries, 0);
  await activatePreparations();
  await axe("structured daily builder");
  const activeDaily = db.prepare("SELECT * FROM DailyMenu WHERE id=?").get(daily.id);
  assert.equal(activeDaily.published, 0); assert.equal(activeDaily.startersText, daily.startersText);
  await page.getByRole("link", { name: "Volver al menú y su publicación" }).click();
  await page.getByRole("button", { name: "Vista previa", exact: true }).click();
  await page.getByText("Local preparation fixture", { exact: true }).waitFor();
  await page.getByRole("switch").check();
  await page.getByRole("button", { name: "Guardar y publicar", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "guardado correctamente" }).waitFor();
  await page.getByLabel("Fecha de la copia").fill("2098-11-11");
  await page.getByRole("button", { name: "Crear copia en borrador" }).click();
  await page.getByRole("link", { name: "Editar el borrador del 2098-11-11" }).click();
  await page.waitForURL("**date=2098-11-11");
  const copy = db.prepare("SELECT * FROM DailyMenu WHERE serviceDate='2098-11-11'").get();
  const copiedLocal = db.prepare("SELECT * FROM MenuEntry WHERE dailyMenuId=? AND menuItemId IS NULL").get(copy.id);
  assert.notEqual(copy.id, daily.id); assert.equal(copy.published, 0); assert.equal(copy.conditionsText, daily.conditionsText); assert.equal(copiedLocal.dietaryInfoReviewedAt, null); assert.equal(copiedLocal.allergensReviewedAt, null);
  assert.equal(db.prepare("SELECT menuItemId FROM MenuEntry WHERE dailyMenuId=? AND menuItemId IS NOT NULL").get(copy.id).menuItemId, "structured-reference");
  await page.getByRole("link", { name: "Gestionar preparaciones e información alimentaria" }).click();
  await page.getByRole("button", { name: "Editar Local preparation fixture", exact: true }).click();
  let dialog = page.getByRole("dialog");
  await dialog.getByLabel("Nombre de la preparación", { exact: true }).fill("Independent copied preparation");
  db.prepare("UPDATE MenuEntry SET updatedAt=? WHERE id=?").run(new Date(Date.now() + 1000).toISOString().replace("Z", "+00:00"), copiedLocal.id);
  await dialog.getByRole("button", { name: "Guardar preparación", exact: true }).click();
  await dialog.getByRole("alert").filter({ hasText: "ha cambiado" }).waitFor();
  assert.equal(await dialog.getByLabel("Nombre de la preparación", { exact: true }).inputValue(), "Independent copied preparation");
  await page.keyboard.press("Escape"); await dialog.waitFor({ state: "hidden" });
  await page.reload();
  await page.getByRole("button", { name: "Editar Local preparation fixture", exact: true }).click(); dialog = page.getByRole("dialog");
  await dialog.getByLabel("Nombre de la preparación", { exact: true }).fill("Independent copied preparation");
  await dialog.getByRole("button", { name: "Guardar preparación", exact: true }).click(); await dialog.waitFor({ state: "hidden" });
  assert.equal(db.prepare("SELECT name FROM MenuEntry WHERE dailyMenuId=? AND menuItemId IS NULL").get(daily.id).name, "Local preparation fixture");
  console.log("Structured daily transition, publication, conditions and independent duplication OK");

  const group = db.prepare("SELECT * FROM FixedMenu ORDER BY id LIMIT 1").get();
  await page.goto(`${origin}/admin/preparaciones/group/${group.id}`);
  await addPreparation({ name: "Unknown group preparation", section: "First course" });
  await activatePreparations();
  await page.getByRole("link", { name: "Volver al menú y su publicación" }).click();
  await page.waitForURL("**/admin/menus-grupos");
  await page.getByRole("switch", { name: `Publicar ${group.name}`, exact: true }).click();
  await page.getByRole("status").filter({ hasText: "Estado guardado" }).waitFor();
  assert.equal(await page.getByRole("switch", { name: `Publicar ${group.name}`, exact: true }).isChecked(), true);
  assert.equal(db.prepare("SELECT description FROM FixedMenu WHERE id=?").get(group.id).description, group.description);

  await page.goto(origin + "/admin/menus");
  await page.getByRole("button", { name: "Nuevo menú", exact: true }).click(); dialog = page.getByRole("dialog");
  await dialog.getByLabel("Nombre", { exact: true }).fill("Structured special fixture");
  await dialog.locator('input[name="precio"]').fill("25");
  await dialog.getByLabel("Fecha de inicio").fill("2099-01-01"); await dialog.getByLabel("Fecha de fin").fill("2000-01-01");
  await dialog.getByRole("button", { name: "Guardar", exact: true }).click();
  await dialog.getByRole("alert").waitFor();
  assert.equal(await dialog.getByLabel("Nombre", { exact: true }).inputValue(), "Structured special fixture");
  assert.equal(await dialog.locator('input[name="precio"]').inputValue(), "25");
  await axe("special validity validation");
  await dialog.getByLabel("Fecha de inicio").fill(today); await dialog.getByLabel("Fecha de fin").fill(today);
  await dialog.getByRole("button", { name: "Guardar", exact: true }).click(); await dialog.waitFor({ state: "hidden" });
  const special = db.prepare("SELECT * FROM MenuEspecial WHERE nombre='Structured special fixture'").get();
  await page.goto(`${origin}/admin/menus/${special.id}`);
  await page.getByRole("button", { name: "Nueva sección", exact: true }).click(); dialog = page.getByRole("dialog");
  await dialog.getByLabel("Nombre", { exact: true }).fill("Special section");
  await dialog.getByRole("button", { name: "Guardar", exact: true }).click(); await dialog.waitFor({ state: "hidden" });
  await page.getByRole("link", { name: "Gestionar preparaciones e información alimentaria" }).click();
  await addPreparation({ name: "Unknown special preparation" }); await activatePreparations();
  await page.goto(origin + "/admin/menus");
  await page.getByRole("switch", { name: "Publicar Structured special fixture", exact: true }).click();
  await page.getByText("Publicado", { exact: true }).waitFor();
  console.log("Group and special menu builders, draft transitions and date validation OK");

  await page.goto(origin + "/admin/ajustes");
  await page.getByLabel("Aviso de alérgenos para carta y menús").fill("Notice explicitly approved in fixture");
  await page.getByRole("button", { name: "Guardar datos", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "Datos guardados" }).waitFor();
  await axe("allergen notice settings");
  // Put the copied test menu on today's date only inside the disposable fixture.
  db.prepare("UPDATE DailyMenu SET serviceDate=NULL WHERE serviceDate=?").run(today);
  db.prepare("UPDATE DailyMenu SET serviceDate=? WHERE id=?").run(today, daily.id);
  await page.goto(origin + "/menus");
  await page.getByText("Notice explicitly approved in fixture", { exact: true }).waitFor();
  await page.getByText("Conditions explicitly written in fixture", { exact: true }).waitFor();
  await page.getByText("Structured reference fixture", { exact: true }).waitFor();
  const unknownReference = page.getByRole("listitem").filter({ has: page.getByText("Structured reference fixture", { exact: true }) });
  assert.match(await unknownReference.innerText(), /pendiente de confirmar/); assert.doesNotMatch(await unknownReference.innerText(), /Vegano/);
  const unknownGroup = page.getByRole("listitem").filter({ has: page.getByText("Unknown group preparation", { exact: true }) });
  assert.doesNotMatch(await unknownGroup.innerText(), /Sin gluten/);
  await axe("structured public menus");
  await page.goto(origin + "/admin/carta?q=Structured+reference");
  await page.getByRole("button", { name: "Editar Structured reference fixture", exact: true }).click(); dialog = page.getByRole("dialog");
  await dialog.locator('input[name="dietaryInfoReviewed"]').check(); await dialog.locator('input[name="allergensReviewed"]').check();
  await dialog.getByRole("button", { name: "Guardar", exact: true }).click(); await dialog.waitFor({ state: "hidden" });
  await page.goto(origin + "/menus");
  assert.match(await page.getByRole("listitem").filter({ has: page.getByText("Structured reference fixture", { exact: true }) }).innerText(), /Vegano/);
  await page.goto(origin + "/admin/carta?q=Structured+reference");
  page.once("dialog", d => d.accept());
  await page.getByRole("button", { name: '¿Eliminar el plato "Structured reference fixture"?' }).click();
  await page.getByRole("alert").filter({ hasText: "se utiliza en menús" }).waitFor();
  assert.equal(db.prepare("SELECT count(*) n FROM MenuItem WHERE id='structured-reference'").get().n, 1);
  console.log("Public confirmed/unknown food data, live reference updates and protected deletion OK");

  const routes = [`/admin/preparaciones/daily/${daily.id}`, `/admin/preparaciones/group/${group.id}`, `/admin/preparaciones/special/${special.id}`, `/menus`, `/carta`];
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const [index, route] of routes.entries()) {
      await page.goto(origin + route); await page.locator("h1").waitFor();
      const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
      responsive.push({ route, width, fits }); assert.equal(fits, true, route);
      await axe(`${route} at ${width}`);
      await page.screenshot({ path: path.join(directory, `structured-${index}-${width}.png`), fullPage: true });
    }
  }
  await page.goto(origin + "/admin/menus");
  await page.getByRole("button", { name: "Editar Structured special fixture", exact: true }).click(); dialog = page.getByRole("dialog");
  await dialog.getByLabel("Fecha de inicio").fill("2000-01-01"); await dialog.getByLabel("Fecha de fin").fill("2000-01-02");
  await dialog.getByRole("button", { name: "Guardar", exact: true }).click(); await dialog.waitFor({ state: "hidden" });
  await page.getByText("Fuera de vigencia", { exact: true }).waitFor();
  await page.goto(origin + "/menus"); assert.equal(await page.getByText("Structured special fixture", { exact: true }).count(), 0);
  // Clearing author-entered text removes public content without a fallback.
  await page.goto(origin + "/admin/ajustes"); await page.getByLabel("Aviso de alérgenos para carta y menús").fill("");
  await page.getByRole("button", { name: "Guardar datos", exact: true }).click(); await page.getByRole("status").filter({ hasText: "Datos guardados" }).waitFor();
  await page.goto(`${origin}/admin/menu-del-dia?menuId=${daily.id}`); await page.getByLabel("Condiciones de este menú", { exact: true }).fill("");
  await page.getByRole("button", { name: "Guardar y publicar", exact: true }).click(); await page.getByRole("status").filter({ hasText: "guardado correctamente" }).waitFor();
  await page.goto(origin + "/menus"); assert.equal(await page.getByText("Notice explicitly approved in fixture", { exact: true }).count(), 0); assert.equal(await page.getByText("Conditions explicitly written in fixture", { exact: true }).count(), 0);
  assert.deepEqual(db.pragma("foreign_key_check"), []); assert.deepEqual(db.pragma("integrity_check"), [{ integrity_check: "ok" }]);
  const report = { accessibility, responsive, errors };
  fs.writeFileSync(path.join(directory, "results.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ directory, accessibilityStates: accessibility.length, accessibilityFailures: accessibility.filter(item => item.violations.length), responsiveChecks: responsive.length, errors }, null, 2));
  assert.equal(accessibility.filter(item => item.violations.length).length, 0); assert.equal(errors.length, 0);
} catch (error) {
  if (page) {
    fs.writeFileSync(path.join(directory, "failure.txt"), `${page.url()}\n${await page.locator("body").innerText()}\n${JSON.stringify(errors)}`);
    fs.writeFileSync(path.join(directory, "failure.html"), await page.content());
    await page.screenshot({ path: path.join(directory, "failure.png"), fullPage: true });
  }
  console.error("Structured UX evidence:", directory); throw error;
} finally {
  await browser?.close();
  if (server.exitCode === null) { const stopped = new Promise(resolve => server.once("exit", resolve)); server.kill(); await stopped; }
  db.close(); fs.rmSync(database, { force: true });
}
