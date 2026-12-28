// Read-only browser smoke check. Only run against a local Bistro Demo instance.
import { chromium } from "playwright";
import { encode } from "@auth/core/jwt";
import Database from "better-sqlite3";
import "dotenv/config";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const origin = process.env.UX_ORIGIN ?? "http://localhost:3000";
const url = new URL(origin);
if (!["localhost", "127.0.0.1"].includes(url.hostname)) throw Error("Local server only");
const output = process.env.UX_OUTPUT ?? fs.mkdtempSync(path.join(os.tmpdir(), "bistro-demo-ux-"));
fs.mkdirSync(output, { recursive: true });
const browser = await chromium.launch();
const results = [];
const errors = [];
try {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  page.on("pageerror", error => errors.push(error.message));
  for (const privatePages of [false, true]) {
    if (privatePages) {
      if (!process.env.DATABASE_URL?.startsWith("file:")) throw Error("SQLite URL required");
      const db = new Database(path.resolve(process.env.DATABASE_URL.slice(5)), { readonly: true });
      const admin = db.prepare("SELECT id,email,name,updatedAt FROM AdminUser LIMIT 1").get();
      db.close();
      const token = await encode({ token: { id: admin.id, email: admin.email, name: admin.name, authVersion: new Date(admin.updatedAt).toISOString() }, secret: process.env.AUTH_SECRET, salt: "authjs.session-token", maxAge: 300 });
      await context.addCookies([{ name: "authjs.session-token", value: token, domain: url.hostname, path: "/", httpOnly: true, sameSite: "Lax" }]);
    }
    const routes = privatePages ? ["/admin", "/admin/carta", "/admin/menu-del-dia", "/admin/menus", "/admin/menus-grupos", "/admin/alergenos", "/admin/ajustes"] : ["/", "/carta", "/menus", "/contacto", "/login", "/pagina-inexistente-ux"];
    for (const width of [320, 375, 390, 430, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      for (const route of routes) {
        const response = await page.goto(origin + route);
        await page.locator("h1").first().waitFor();
        await page.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all([...document.images].filter(img => img.getBoundingClientRect().top < innerHeight).map(img => img.decode().catch(() => {})));
        });
        if (privatePages && new URL(page.url()).pathname === "/login") throw Error("Admin session rejected");
        const layout = await page.evaluate(() => ({
          fits: document.documentElement.scrollWidth <= innerWidth + 1,
          emptyLinks: document.querySelectorAll('a[href="tel:"],a[href="mailto:"],a[href=""]').length,
          overflow: [...document.querySelectorAll("main *")].filter(e => e.getBoundingClientRect().right > innerWidth + 1).slice(0, 4).map(e => ({ tag: e.tagName, class: e.className })),
        }));
        results.push({ route, width, status: response.status(), ...layout });
        if ([320, 768, 1280].includes(width)) await page.screenshot({ path: path.join(output, `${privatePages ? "admin" : "public"}-${route.replaceAll("/", "_") || "home"}-${width}.png`), fullPage: true });
      }
    }
  }
} finally { await browser.close(); }
fs.writeFileSync(path.join(output, "results.json"), JSON.stringify({ results, errors }, null, 2));
const failures = results.filter(r => !r.fits || r.emptyLinks || (r.status !== 200 && !(r.route.includes("inexistente") && r.status === 404)));
console.log(JSON.stringify({ output, pages: results.length, failures, errors }, null, 2));
if (failures.length || errors.length) process.exitCode = 1;
