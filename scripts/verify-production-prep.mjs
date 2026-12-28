// No real database, environment files, uploads or credentials are copied.
// Run with npm run verify:production-prep. Requires network for npm/fonts/Prisma.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";

const root = process.cwd();
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "bistro-demo-production-prep-"));
const npm = process.env.npm_execpath;
assert.ok(npm && fs.existsSync(npm), "Run this script through npm run verify:production-prep");
const env = { ...process.env };
for (const key of Object.keys(env)) {
  if (/^(AUTH_|NEXTAUTH_|ADMIN_|BLOB_|COVERMANAGER_|NEXT_PUBLIC_|DATABASE_URL$|SITE_URL$|ALLOW_DEMO_SEED$|NODE_ENV$|DOTENV_CONFIG_)/.test(key)) delete env[key];
}
Object.assign(env, {
  DATABASE_URL: `file:${path.join(temporary, "missing.db").replaceAll("\\", "/")}`,
  AUTH_SECRET: randomBytes(32).toString("base64url"),
  AUTH_URL: "http://127.0.0.1:3104",
  SITE_URL: "",
  BLOB_READ_WRITE_TOKEN: "",
  ALLOW_DEMO_SEED: "",
  NEXT_TELEMETRY_DISABLED: "1",
});
const report = { node: process.version, platform: process.platform, steps: [] };
let server;
function run(label, entry, args, customEnv = env, expected = 0) {
  console.log(label);
  const result = spawnSync(process.execPath, [entry, ...args], {
    cwd: temporary, env: customEnv, encoding: "utf8", maxBuffer: 20 * 1024 * 1024,
    timeout: 600000, windowsHide: true,
  });
  const output = (result.stdout ?? "") + (result.stderr ?? "");
  report.steps.push({ label, exit: result.status });
  if (result.status !== expected) throw Error(`${label}: ${result.error ?? output.slice(-8000)}`);
  console.log(output.slice(-4500));
  return output;
}
try {
  for (const name of ["package.json", "package-lock.json", "tsconfig.json", "next.config.ts", "postcss.config.mjs", "eslint.config.mjs", "prisma.config.ts"]) {
    fs.copyFileSync(path.join(root, name), path.join(temporary, name));
  }
  for (const name of ["src", "prisma", "public"]) {
    fs.cpSync(path.join(root, name), path.join(temporary, name), {
      recursive: true,
      filter: file => {
        const relative = path.relative(root, file).replaceAll("\\", "/");
        if (relative === "src/generated" || fs.lstatSync(file).isSymbolicLink()) return false;
        return fs.statSync(file).isDirectory() || /\.(ts|tsx|css|prisma|sql|toml|png|jpg|jpeg|webp|avif|svg|ico)$/.test(file);
      },
    });
  }
  const originalLock = fs.readFileSync(path.join(temporary, "package-lock.json"), "utf8");
  run("Clean npm ci (includes postinstall Prisma generate)", npm, ["ci", "--include=dev", "--no-audit", "--no-fund"]);
  assert.equal(fs.readFileSync(path.join(temporary, "package-lock.json"), "utf8"), originalLock);
  const prisma = path.join(temporary, "node_modules/prisma/build/index.js");
  const noDatabase = { ...env }; delete noDatabase.DATABASE_URL;
  run("Generate without DATABASE_URL: expected configuration failure", prisma, ["generate"], noDatabase, 1);
  run("Existing tests", npm, ["test"]);
  run("Lint", npm, ["run", "lint"]);
  const missingBuild = run("Build without SQLite schema: expected P2021 on 404 metadata", npm, ["run", "build"], env, 1);
  assert.ok(missingBuild.includes("P2021") && missingBuild.includes("RestaurantInfo"));
  report.buildCreatedDatabase = fs.existsSync(path.join(temporary, "missing.db"));
  env.DATABASE_URL = `file:${path.join(temporary, "reconstructed.db").replaceAll("\\", "/")}`;
  run("Reconstruct empty disposable SQLite: migrate deploy", prisma, ["migrate", "deploy"], { ...env, RUST_LOG: "info", RUST_BACKTRACE: "1" });
  run("Migration status on disposable SQLite", prisma, ["migrate", "status"]);
  run("Compare reconstructed SQLite and schema", prisma, ["migrate", "diff", "--from-config-datasource", "--to-schema", "prisma/schema.prisma", "--exit-code"]);
  run("Build with reconstructed schema, no restaurant data and no SITE_URL", npm, ["run", "build"]);
  // A child process releases the native DLL before removing the Windows temp tree.
  const inspect = spawnSync(process.execPath, ["-e", `
    const db=new (require('better-sqlite3'))('reconstructed.db',{readonly:true});
    const sql=db.prepare("SELECT sql FROM sqlite_master WHERE name='MenuEntry'").get().sql;
    console.log(JSON.stringify({
      migrations:db.prepare('SELECT count(*) n FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL').get().n,
      integrity:db.pragma('integrity_check'), foreignKeyErrors:db.pragma('foreign_key_check').length,
      checksPreserved:sql.includes('MenuEntry_exactly_one_owner')&&sql.includes('MenuEntry_reference_has_no_local_review'),
      emptyAdminCount:db.prepare('SELECT count(*) n FROM AdminUser').get().n
    }));db.close();
  `], { cwd: temporary, env, encoding: "utf8", windowsHide: true });
  assert.equal(inspect.status, 0, inspect.stderr);
  Object.assign(report, JSON.parse(inspect.stdout));
  assert.equal(report.foreignKeyErrors, 0);
  assert.equal(report.integrity[0].integrity_check, "ok");
  assert.equal(report.checksPreserved, true);
  let logs = "";
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--port", "3104", "--hostname", "127.0.0.1"], {
    cwd: temporary, env: { ...env, NODE_ENV: "production" }, windowsHide: true, stdio: ["ignore", "pipe", "pipe"],
  });
  server.stdout.on("data", chunk => { logs += chunk; });
  server.stderr.on("data", chunk => { logs += chunk; });
  for (let attempt = 0; ; attempt++) {
    if (server.exitCode !== null) throw Error(logs);
    try { if ((await fetch(env.AUTH_URL + "/robots.txt")).ok) break; } catch {}
    if (attempt > 100) throw Error("Start timeout");
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  report.routes = {};
  for (const route of ["/", "/carta", "/menus", "/contacto", "/login", "/sitemap.xml", "/robots.txt"]) {
    const response = await fetch(env.AUTH_URL + route);
    report.routes[route] = response.status;
    assert.equal(response.status, 200, route);
    const body = await response.text();
    if (route === "/sitemap.xml") assert.ok(!body.includes("<loc>"));
    if (route === "/robots.txt") assert.ok(!body.includes("Sitemap:"));
  }
  const denied = await fetch(env.AUTH_URL + "/admin", { redirect: "manual" });
  assert.ok([302, 307].includes(denied.status));
  assert.ok(denied.headers.get("location").includes("/login"));
  report.adminRedirect = denied.status;
  console.log(JSON.stringify(report, null, 2));
} finally {
  if (server && server.exitCode === null) {
    server.kill();
    await new Promise(resolve => server.once("exit", resolve));
  }
  // Only remove the directory created by this run, never a caller-supplied path.
  const target = fs.realpathSync(temporary);
  assert.equal(path.dirname(target).toLowerCase(), fs.realpathSync(os.tmpdir()).toLowerCase());
  assert.ok(path.basename(target).startsWith("bistro-demo-production-prep-"));
  fs.rmSync(target, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  console.log("Disposable directory removed.");
}
