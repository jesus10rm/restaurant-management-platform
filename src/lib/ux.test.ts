import assert from "node:assert/strict";
import test from "node:test";
import { z } from "zod";
import { getOpeningStatus, formatShift } from "./opening-status";
import { validationMessage } from "./validation-message";

test("opening status respects timezone, split service and previous-day overnight service", () => {
  const days = [{ dayOfWeek: 0, shifts: [{ opens: "20:00", closes: "02:00" }] }, { dayOfWeek: 1, shifts: [{ opens: "13:00", closes: "16:00" }, { opens: "20:00", closes: "23:00" }] }];
  const status = (iso: string) => getOpeningStatus(days, "Europe/Madrid", new Date(iso));
  assert.equal(status("2026-09-27T18:00:00Z").tomorrow, true);
  assert.equal(status("2026-09-27T23:00:00Z").open, true);
  assert.equal(status("2026-09-28T00:00:00Z").open, false);
  assert.equal(status("2026-09-28T11:00:00Z").open, true);
  assert.equal(status("2026-09-28T14:00:00Z").open, false);
  assert.equal(status("2026-09-28T18:00:00Z").open, true);
  assert.equal(getOpeningStatus([], "UTC", new Date()).open, false);
  assert.match(formatShift({ opens: "20:00", closes: "02:00" }), /día siguiente/);
});

test("validation errors identify the field without exposing technical English messages", () => {
  const result = z.object({ latitude: z.number().min(-90).max(90) }).safeParse({ latitude: 91 });
  assert.equal(result.success, false);
  if (!result.success) assert.equal(validationMessage(result.error), "Latitud: revisa el valor introducido.");
});
