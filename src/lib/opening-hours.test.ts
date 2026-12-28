import assert from "node:assert/strict";
import test from "node:test";
import {
  DAY_NAMES,
  getTodayOpeningHours,
  groupOpeningHoursByDay,
} from "@/lib/opening-hours";

test("uses the Date.getDay convention from Sunday through Saturday", () => {
  assert.deepEqual(DAY_NAMES, [
    "Domingo",
    "Lunes",
    "Martes",
    "Miércoles",
    "Jueves",
    "Viernes",
    "Sábado",
  ]);

  const grouped = groupOpeningHoursByDay([
    { dayOfWeek: 0, opens: "13:00", closes: "16:00" },
    { dayOfWeek: 1, opens: "20:00", closes: "23:00" },
    { dayOfWeek: 6, opens: "13:00", closes: "16:30" },
  ]);

  assert.equal(grouped[0].dayName, "Domingo");
  assert.equal(grouped[0].shifts[0].opens, "13:00");
  assert.equal(grouped[1].dayName, "Lunes");
  assert.equal(grouped[1].shifts[0].opens, "20:00");
  assert.equal(grouped[6].dayName, "Sábado");
  assert.equal(grouped[6].shifts[0].closes, "16:30");
});

test("selects Sunday, Monday, and Saturday using Date.getDay", () => {
  const hoursByDay = groupOpeningHoursByDay([]);
  const saturday = new Date(2023, 11, 30, 12);
  const sunday = new Date(2023, 11, 31, 12);
  const monday = new Date(2024, 0, 1, 12);

  assert.equal(
    getTodayOpeningHours(hoursByDay, { date: saturday })?.dayOfWeek,
    6
  );
  assert.equal(
    getTodayOpeningHours(hoursByDay, { date: sunday })?.dayOfWeek,
    0
  );
  assert.equal(
    getTodayOpeningHours(hoursByDay, { date: monday })?.dayOfWeek,
    1
  );
});

test("uses the restaurant's local day when UTC is still on the previous date", () => {
  const hoursByDay = groupOpeningHoursByDay([]);
  const beforeMadridMidnight = new Date("2026-03-28T23:30:00.000Z");

  assert.equal(
    getTodayOpeningHours(hoursByDay, {
      date: beforeMadridMidnight,
      timeZone: "Europe/Madrid",
    })?.dayOfWeek,
    0
  );
  assert.equal(
    getTodayOpeningHours(hoursByDay, {
      date: beforeMadridMidnight,
      timeZone: "UTC",
    })?.dayOfWeek,
    6
  );
});