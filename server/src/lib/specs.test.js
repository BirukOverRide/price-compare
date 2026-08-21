import assert from "node:assert/strict";
import test from "node:test";
import { getCatalog, searchQueryFor } from "../data/electronicsCatalog.js";
import { listingMatchesSpecs } from "./specs.js";

test("electronics homepage catalog includes every department with brands", () => {
  const home = getCatalog("electronics");
  assert.ok(home.departments.length >= 6);
  for (const dept of home.departments) {
    assert.ok(dept.brands.length > 0, dept.id);
    assert.ok(dept.models || dept.modelCount > 0, dept.id);
  }
  const phones = home.departments.find((row) => row.id === "phones");
  assert.ok(phones.brands.some((row) => row.id === "apple"));
});

test("phones catalog lists major Ethiopia brands and iPhone 16 Pro specs", () => {
  const phones = getCatalog("phones");
  const names = phones.brands.map((row) => row.id);
  for (const brand of ["apple", "samsung", "tecno", "infinix", "xiaomi", "itel"]) {
    assert.ok(names.includes(brand), brand);
  }
  const apple = phones.brands.find((row) => row.id === "apple");
  const pro = apple.models.find((row) => row.id === "iphone-16-pro");
  assert.ok(pro.specs.storage.includes("256GB"));
  assert.match(searchQueryFor(pro, { storage: "256GB" }), /iPhone 16 Pro 256GB/);
});

test("computers, TVs, audio, cameras, and gaming each have brands and models", () => {
  for (const id of ["computers", "tvs", "audio", "cameras", "gaming"]) {
    const catalog = getCatalog(id);
    assert.ok(catalog.brands.length >= 4, id);
    assert.ok(catalog.modelCount >= 8, id);
    assert.ok(catalog.filters.some((row) => row.id === "brand"), id);
  }
});

test("spec filter matches 256GB and 55 inch in listing titles", () => {
  assert.equal(
    listingMatchesSpecs({ title: "New Apple iPhone 16 Pro 256 GB Black" }, { storage: "256GB" }),
    true,
  );
  assert.equal(
    listingMatchesSpecs({ title: "iPhone 16 Pro 128GB" }, { storage: "256GB" }),
    false,
  );
  assert.equal(
    listingMatchesSpecs({ title: "Syinix 55 inch 4K Smart TV" }, { size: "55\"", resolution: "4K" }),
    true,
  );
});
