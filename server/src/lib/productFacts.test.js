import assert from "node:assert/strict";
import test from "node:test";
import { extractPriceFromHtml, inferProductFacts, plausiblePrice, specChips } from "./productFacts.js";
import { normalizeListing } from "./normalize.js";

test("plausiblePrice rejects junk shop-widget amounts", () => {
  assert.equal(plausiblePrice(22, "iPhone 15"), null);
  assert.equal(plausiblePrice(86999, "iPhone 15"), 86999);
});

test("extractPriceFromHtml reads Facebook and Telegram price labels", () => {
  assert.equal(extractPriceFromHtml("&#x1f4b2;PRICE-154,999 birr&#x1f4b5;"), 154999);
  assert.equal(extractPriceFromHtml("PRICE - 88,000 Birr Contact : 093"), 88000);
});

test("inferProductFacts reads price, storage, color, and battery from listing text", () => {
  const facts = inferProductFacts(
    "iPhone 15 128GB Pink USA Version Battery Health - 93% Condition - Excellent 88,000 ETB",
  );
  assert.equal(facts.price, 88000);
  assert.equal(facts.specs.storage, "128GB");
  assert.equal(facts.specs.color, "pink");
  assert.equal(facts.specs.battery, "93% battery");
  assert.equal(facts.specs.variant, "USA");
  assert.equal(facts.specs.condition, "Excellent");
});

test("normalizeListing no longer says Price on site and fills specs", () => {
  const item = normalizeListing(
    {
      title: "Apple iPhone 15 256 GB Blue · 129,999 birr",
      url: "https://jiji.com.et/bole/mobile-phones/apple-iphone-15-256-gb-blue-abc123xyz.html",
      store: "Jiji Ethiopia",
      storeDomain: "jiji.com.et",
      source: "ethiopia-local",
    },
    { currency: "ETB", locale: "en-ET", stores: [] },
    "iPhone 15",
  );
  assert.equal(item.price, 129999);
  assert.notEqual(item.priceFormatted, "Price on site");
  assert.match(item.priceFormatted, /129/);
  assert.equal(item.specs.storage, "256GB");
  assert.equal(item.specs.color, "blue");
  assert.ok(specChips(item).includes("256GB"));
});
