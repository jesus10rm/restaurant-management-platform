import assert from "node:assert/strict";
import test from "node:test";
import { foodChanges, reviewDate, matchesCartaFilters } from "./food-review";
import { matchesDietaryFilter } from "./menu-policy";

test("review is an explicit action: preserve dates, invalidate changed data, clear and confirm independently", () => {
  const old = new Date("2020-01-01"), now = new Date("2026-09-30");
  assert.equal(reviewDate(old, false, false, false, now), old);
  assert.equal(reviewDate(null, false, false, false, now), null);
  assert.equal(reviewDate(old, true, false, false, now), null);
  assert.equal(reviewDate(old, true, true, false, now), now);
  assert.equal(reviewDate(old, false, true, true, now), null);
  const before = { name: "Plato", description: null, isVegan: false, isVegetarian: false, isGlutenFree: false, allergens: [{ allergenId: "a" }, { allergenId: "b" }] };
  const after = { ...before, allergenIds: ["b", "a", "a"] };
  assert.deepEqual(foodChanges(before, after), { dietary: false, allergens: false });
  assert.deepEqual(foodChanges(before, { ...after, isVegan: true }), { dietary: true, allergens: false });
  assert.deepEqual(foodChanges(before, { ...after, allergenIds: [] }), { dietary: false, allergens: true });
  assert.deepEqual(foodChanges(before, { ...after, description: "Nueva preparación" }), { dietary: true, allergens: true });
});

test("public dietary filters never include unknown legacy flags or infer vegan implies vegetarian", () => {
  const item = { dietaryInfoReviewedAt: null as Date | null, isVegan: true, isVegetarian: false, isGlutenFree: true };
  assert.equal(matchesDietaryFilter(item, ""), true);
  for (const filter of ["isVegan", "isVegetarian", "isGlutenFree"] as const) assert.equal(matchesDietaryFilter(item, filter), false);
  item.dietaryInfoReviewedAt = new Date();
  assert.equal(matchesDietaryFilter(item, "isVegan"), true);
  assert.equal(matchesDietaryFilter(item, "isVegetarian"), false);
});

test("admin filters combine search, category, partial review, hidden parents and absent photos", () => {
  const item = { name: "Arroz del día", description: null, active: true, imageUrl: null, dietaryInfoReviewedAt: new Date(), allergensReviewedAt: null as Date | null };
  const category = { id: "rice", active: false };
  assert.equal(matchesCartaFilters(item, category, { q: "DIA", review: "pending", visibility: "hidden", photo: "missing", category: "rice" }), true);
  assert.equal(matchesCartaFilters(item, category, { visibility: "visible" }), false);
  assert.equal(matchesCartaFilters(item, category, { review: "reviewed" }), false);
  item.allergensReviewedAt = new Date();
  assert.equal(matchesCartaFilters(item, category, { review: "reviewed" }), true);
  assert.equal(matchesCartaFilters(item, category, { review: "pending" }), false);
  assert.equal(matchesCartaFilters(item, category, { category: "other" }), false);
});
