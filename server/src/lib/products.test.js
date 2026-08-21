import test from "node:test";
import assert from "node:assert/strict";
import { findExactProduct, searchProducts } from "../data/products.js";

test("searchProducts lists catalog products with no query", () => {
  const rows = searchProducts("");
  assert.ok(rows.length > 10);
  assert.ok(rows.every((row) => row.name && row.brand && row.category));
});

test("searchProducts finds phones for a broad query", () => {
  const rows = searchProducts("iphone");
  assert.ok(rows.length >= 3);
  assert.ok(rows.every((row) => /iphone/i.test(row.name)));
  assert.equal(rows[0].category, "Phones");
});

test("searchProducts matches category words like headphones", () => {
  const rows = searchProducts("headphones");
  assert.ok(rows.length >= 3);
  assert.ok(rows.every((row) => row.category === "Headphones"));
});

test("searchProducts can filter by category", () => {
  const rows = searchProducts("", { category: "Gaming" });
  assert.ok(rows.length >= 2);
  assert.ok(rows.every((row) => row.category === "Gaming"));
});

test("findExactProduct matches a model name", () => {
  const hit = findExactProduct("Sony WH-1000XM5");
  assert.equal(hit?.id, "sony-wh-1000xm5");
});
