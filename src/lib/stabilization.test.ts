import assert from "node:assert/strict";
import test from "node:test";
import path from "node:path";
import { readAdminIdentity, verifyAdminIdentity } from "./admin-policy";
import { createLoginLimiter } from "./login-limiter";
import { optionalFormValue } from "./form-values";
import { dailyMenuPublicationError, hasReviewedDietaryInfo, specialMenuIsComplete } from "./menu-policy";
import { getCoverManagerUrl } from "./covermanager";
import { parseOpeningHours } from "./opening-hours-validation";
import { resolveDatabaseUrl } from "./database-url";
import { getServiceDate } from "./service-date";
import { getTodayOpeningHours, groupOpeningHoursByDay } from "./opening-hours";

test("admin identity fails closed for error objects, missing users and revoked versions", async () => {
  let reads = 0;
  const admin = { id: "admin", email: "admin@example.test", updatedAt: new Date("2026-09-01Z") };
  const lookup = async () => { reads++; return admin; };
  for (const value of [null, {}, { message: "configuration error" }, { user: {} }, { user: { id: "admin" } }]) {
    assert.equal(readAdminIdentity(value), null);
    assert.equal(await verifyAdminIdentity(value, lookup), null);
  }
  assert.equal(reads, 0);
  const session = { user: { id: admin.id, email: admin.email, authVersion: admin.updatedAt.toISOString() } };
  assert.deepEqual(await verifyAdminIdentity(session, lookup), admin);
  assert.equal(await verifyAdminIdentity(session, async () => null), null);
  assert.equal(await verifyAdminIdentity(session, async () => ({ ...admin, updatedAt: new Date() })), null);
  await assert.rejects(verifyAdminIdentity(session, async () => { throw Error("offline"); }), /offline/);
});

test("login attempts are bounded, normalized and expire", () => {
  let time = 0;
  const limiter = createLoginLimiter(() => time);
  for (let i = 0; i < 5; i++) assert.equal(limiter.consume(" Admin@Example.test "), true);
  assert.equal(limiter.consume("admin@example.test"), false);
  time += 15 * 60_000;
  assert.equal(limiter.consume("admin@example.test"), true);
  limiter.clear("admin@example.test");
  assert.equal(limiter.consume("admin@example.test"), true);
  const globalLimit = createLoginLimiter(() => time);
  for (let i = 0; i < 200; i++) assert.equal(globalLimit.consume(`account${i}`), true);
  assert.equal(globalLimit.consume("another"), false);
});

test("optional fields distinguish absent, cleared and present values", () => {
  const form = new FormData();
  assert.equal(optionalFormValue(form, "description"), undefined);
  form.set("description", "  ");
  assert.equal(optionalFormValue(form, "description"), null);
  form.set("description", " texto ");
  assert.equal(optionalFormValue(form, "description"), "texto");
});

test("incomplete menus may be drafts but cannot be published", () => {
  const empty = { published: false, startersText: "", mainsText: "", ricesText: "" };
  assert.equal(dailyMenuPublicationError(empty), null);
  assert.ok(dailyMenuPublicationError({ ...empty, published: true }));
  assert.ok(dailyMenuPublicationError({ ...empty, published: true, startersText: "Entrada" }));
  assert.equal(dailyMenuPublicationError({ ...empty, published: true, startersText: "Entrada", ricesText: "Arroz" }), null);
  assert.equal(specialMenuIsComplete({ secciones: [] }), false);
  assert.equal(specialMenuIsComplete({ secciones: [{ items: [] }] }), false);
  assert.equal(specialMenuIsComplete({ secciones: [{ items: [{ nombre: "Plato" }] }] }), true);
});

test("unreviewed dietary flags are never presented as confirmed", () => {
  assert.equal(hasReviewedDietaryInfo({ dietaryInfoReviewedAt: null }), false);
  assert.equal(hasReviewedDietaryInfo({ dietaryInfoReviewedAt: new Date() }), true);
});

function closedWeek() {
  const form = new FormData();
  for (let day = 0; day < 7; day++) { form.set(`day-${day}`, "present"); form.set(`closed-${day}`, "on"); }
  return form;
}
test("hours reject incomplete, malformed, conflicting and overlapping shifts; allow midnight", () => {
  assert.ok(parseOpeningHours(new FormData()).error);
  const form = closedWeek();
  assert.equal(parseOpeningHours(form).error, null);
  form.set("opens-6-0", "20:00"); form.set("closes-6-0", "02:00");
  assert.ok(parseOpeningHours(form).error);
  form.delete("closed-6");
  assert.equal(parseOpeningHours(form).error, null);
  form.set("closes-6-0", "25:00"); assert.ok(parseOpeningHours(form).error);
  form.set("closes-6-0", ""); assert.ok(parseOpeningHours(form).error);
  form.set("closes-6-0", "02:00");
  form.delete("closed-0"); form.set("opens-0-0", "01:00"); form.set("closes-0-0", "03:00");
  assert.ok(parseOpeningHours(form).error);
  form.set("opens-0-0", "02:00"); assert.equal(parseOpeningHours(form).error, null);
});

test("Sunday becomes Monday using the restaurant timezone, not UTC", () => {
  const before = new Date("2026-09-27T21:59:59Z"), after = new Date("2026-09-27T22:00:00Z");
  assert.equal(getServiceDate(before, "Europe/Madrid"), "2026-09-27");
  assert.equal(getServiceDate(after, "Europe/Madrid"), "2026-09-28");
  assert.equal(getServiceDate(after, "UTC"), "2026-09-27");
  const hours = groupOpeningHoursByDay([]);
  assert.equal(getTodayOpeningHours(hours, { date: before, timeZone: "Europe/Madrid" })?.dayOfWeek, 0);
  assert.equal(getTodayOpeningHours(hours, { date: after, timeZone: "Europe/Madrid" })?.dayOfWeek, 1);
});

test("CoverManager rejects missing, unsafe and unrelated URLs", () => {
  for (const value of ["", " ", "javascript:alert(1)", "http://covermanager.com/x", "https://covermanager.com.evil.test/x", "https://a@covermanager.com/x"]) assert.equal(getCoverManagerUrl(value), null);
  assert.equal(getCoverManagerUrl("https://www.covermanager.com/reservation/module/test"), "https://www.covermanager.com/reservation/module/test");
});

test("SQLite CLI and runtime use the same absolute root file", () => {
  assert.equal(resolveDatabaseUrl("file:./dev.db"), `file:${path.resolve("dev.db").replaceAll("\\", "/")}`);
  assert.throws(() => resolveDatabaseUrl(""));
  assert.throws(() => resolveDatabaseUrl("postgresql://example"));
});
