import assert from "node:assert/strict";
import test from "node:test";
import { cleanTitle, dedupeAndSort, detectCurrency, isRelevantTitle, normalizeStock, parsePrice } from "./normalize.js";

test("parsePrice understands US and EU formats", () => {
  assert.equal(parsePrice("$1,299.00"), 1299);
  assert.equal(parsePrice("1.299,50 €"), 1299.5);
  assert.equal(parsePrice("USD 45"), 45);
  assert.equal(parsePrice("free"), null);
});

test("detectCurrency reads symbols and codes", () => {
  assert.equal(detectCurrency("£19.99", "USD"), "GBP");
  assert.equal(detectCurrency("ETB 2400", "USD"), "ETB");
  assert.equal(detectCurrency("no money", "USD"), "USD");
});

test("cleanTitle strips marketplace noise", () => {
  assert.equal(cleanTitle("New Listing Sony WH-1000XM5 | eBay"), "Sony WH-1000XM5");
});

test("normalizeStock accepts canonical values", () => {
  assert.equal(normalizeStock("in_stock"), "in_stock");
  assert.equal(normalizeStock("Only 2 left"), "low_stock");
  assert.equal(normalizeStock("Currently unavailable"), "out_of_stock");
});

test("isRelevantTitle keeps matching products", () => {
  assert.equal(isRelevantTitle("Sony WH-1000XM5 Wireless", "Sony WH-1000XM5"), true);
  assert.equal(isRelevantTitle("PlayStation 5 Slim Console", "Sony WH-1000XM5"), false);
});

test("dedupeAndSort keeps multiple products from the same store", () => {
  const rows = dedupeAndSort([
    {
      store: "Amazon",
      storeDomain: "amazon.com",
      title: "Sony WH-1000XM5 Black",
      url: "https://www.amazon.com/dp/B09XS7JWHH",
      price: null,
    },
    {
      store: "Amazon",
      storeDomain: "amazon.com",
      title: "Sony WH-1000XM5 Silver",
      url: "https://www.amazon.com/dp/B0BXYCS74H",
      price: null,
    },
  ]);
  assert.equal(rows.length, 2);
});
