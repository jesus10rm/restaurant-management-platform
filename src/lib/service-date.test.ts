import assert from "node:assert/strict";
import test from "node:test";
import {
  getServiceDate,
  isValidServiceDate,
  isValidTimeZone,
} from "@/lib/service-date";

test("uses the restaurant timezone when the UTC date differs", () => {
  const beforeMadridMidnight = new Date("2026-03-28T23:30:00.000Z");
  const afterMadridMidnight = new Date("2026-03-28T23:30:00.000Z");

  assert.equal(getServiceDate(beforeMadridMidnight, "UTC"), "2026-03-28");
  assert.equal(
    getServiceDate(afterMadridMidnight, "Europe/Madrid"),
    "2026-03-29"
  );
});

test("validates IANA timezones and calendar dates", () => {
  assert.equal(isValidTimeZone("Europe/Madrid"), true);
  assert.equal(isValidTimeZone("Not/A_Timezone"), false);
  assert.equal(isValidServiceDate("2024-02-29"), true);
  assert.equal(isValidServiceDate("2025-02-29"), false);
  assert.equal(isValidServiceDate("2025-13-01"), false);
});