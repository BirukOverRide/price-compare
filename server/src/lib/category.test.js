import assert from "node:assert/strict";
import test from "node:test";
import {
  listCategories,
  matchesCategory,
  resolveCategory,
} from "../data/categories.js";
import { isCategoryBrowse } from "./category.js";

test("Electronics is the live department and others stay closed", () => {
  const rows = listCategories();
  const electronics = rows.find((row) => row.id === "electronics");
  assert.equal(electronics.enabled, true);
  assert.ok(electronics.children.some((row) => row.id === "phones"));
  assert.equal(
    rows.filter((row) => row.id !== "electronics").every((row) => row.enabled === false),
    true,
  );
});

test("electronics matcher keeps gadgets and drops cars", () => {
  const electronics = resolveCategory("electronics");
  const phones = resolveCategory("phones");
  assert.equal(matchesCategory("iPhone 16 Pro 256GB", electronics), true);
  assert.equal(matchesCategory("Samsung Galaxy S24 Ultra", phones), true);
  assert.equal(matchesCategory("MacBook Air M3", electronics), true);
  assert.equal(matchesCategory("Toyota Corolla 2007", electronics), false);
  assert.equal(matchesCategory("Leather sofa Addis", electronics), false);
  assert.equal(matchesCategory("Toyota Corolla 2007", phones), false);
});

test("category browse is not treated as a product name", () => {
  const electronics = resolveCategory("electronics");
  assert.equal(isCategoryBrowse("", electronics), true);
  assert.equal(isCategoryBrowse("electronics", electronics), true);
  assert.equal(isCategoryBrowse("iPhone 16", electronics), false);
});
