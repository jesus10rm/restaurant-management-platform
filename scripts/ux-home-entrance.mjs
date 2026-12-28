// Visual frames and public navigation only, against a disposable database copy.
import { chromium } from "playwright";
import Database from "better-sqlite3";
import "dotenv/config";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";

const output = fs.mkdtempSync(path.join(os.tmpdir(), "bistro-demo-home-"));
const database = path.join(output, "test.db");
const source = new Database(path.resolve(process.env.DATABASE_URL.slice(5)), { readonly: true });
await source.backup(database); source.close();
const origin = "http://127.0.0.1:3103";
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--port", "3103", "--hostname", "127.0.0.1"], {
  env: { ...process.env, DATABASE_URL: `file:${database.replaceAll("\\", "/")}`, AUTH_URL: origin, BLOB_READ_WRITE_TOKEN: "" }, stdio: "ignore", windowsHide: true,
});
let browser;
const errors = [];
try {
  for (let i = 0; ; i++) {
    if (server.exitCode !== null) throw Error("Server failed");
    try { if ((await fetch(origin)).ok) break; } catch {}
    if (i > 100) throw Error("Server timeout");
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  browser = await chromium.launch();
  for (const width of [320, 430, 768, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await context.newPage();
    page.on("pageerror", e => errors.push(e.message));
    page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(origin, { waitUntil: "domcontentloaded" });
    const hero = page.locator("main section").first();
    // Save Animation objects before completion so intermediate frames remain inspectable.
    await hero.evaluate(el => { window.heroAnimations = el.getAnimations({ subtree: true }); window.heroAnimations.forEach(a => a.pause()); });
    assert.equal(await page.evaluate(() => window.heroAnimations.length), 4);
    for (const time of [0, 100, 250, 400, 600, 900]) {
      await page.evaluate(time => window.heroAnimations.forEach(a => { a.currentTime = time; }), time);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      assert.equal(await page.locator("header").evaluate(el => el.getAnimations({ subtree: true }).length), 0);
      assert.equal(await hero.evaluate(el => getComputedStyle(el).opacity), "1");
      assert.equal(await hero.locator("h1").evaluate(el => getComputedStyle(el.parentElement).opacity), "1");
      assert.equal(await hero.locator("a").first().evaluate(el => el.getAnimations().length), 0);
      await page.screenshot({ path: path.join(output, `home-${width}-${time}.png`) });
    }
    await page.evaluate(() => window.heroAnimations.forEach(a => a.finish()));
    await hero.locator('a[href="/carta"]').click();
    await page.waitForURL("**/carta");
    await page.locator('header a[href="/"]').first().click();
    await page.waitForURL(origin + "/");
    await page.waitForTimeout(1500);
    assert.equal(await hero.locator("h1").evaluate(el => getComputedStyle(el).opacity), "1");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    assert.equal(await hero.evaluate(el => el.getAnimations({ subtree: true }).length), 0);
    assert.equal(await hero.locator("h1").evaluate(el => getComputedStyle(el).transform), "none");
    await context.close();
  }
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ result: "PASS", widths: [320, 430, 768, 1440], errors, screenshots: output }, null, 2));
} finally {
  await browser?.close(); server.kill();
  await new Promise(resolve => server.exitCode !== null ? resolve() : server.once("exit", resolve));
  for (const suffix of ["", "-wal", "-shm", "-journal"]) fs.rmSync(database + suffix, { force: true });
}
