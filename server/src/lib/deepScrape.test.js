import assert from "node:assert/strict";
import test from "node:test";
import { expandSearchQueries, extractListingCards } from "./deepScrape.js";

test("expandSearchQueries keeps the original and adds deeper variants", () => {
  const normal = expandSearchQueries("iPhone 15");
  assert.ok(normal.includes("iPhone 15"));
  assert.ok(normal.includes("iPhone 15 128"));
  assert.ok(normal.includes("iPhone 15 256"));
  const deep = expandSearchQueries("iPhone 15", { deep: true });
  assert.ok(deep.includes("iPhone 15"));
  assert.ok(deep.includes("iPhone 15 128"));
  assert.ok(deep.includes("iPhone 15 pro"));
  assert.ok(deep.includes("iPhone 15 plus"));
  const samsung = expandSearchQueries("Samsung S24", { deep: true });
  assert.ok(samsung.includes("Samsung S24 ultra"));
  const mac = expandSearchQueries("MacBook", { deep: true });
  assert.ok(mac.includes("MacBook air"));
  assert.ok(mac.includes("MacBook pro"));
});

test("extractListingCards reads JSON-LD products with prices", () => {
  const html = `
    <script type="application/ld+json">
      {"@type":"Product","name":"iPhone 15 128GB","url":"https://awrastore.com/products/iphone-15-128","offers":{"@type":"Offer","price":"86999"}}
    </script>
    <a href="https://awrastore.com/products/iphone-15-case">Case <span>ETB 900</span></a>
  `;
  const cards = extractListingCards(html, "https://awrastore.com/");
  assert.ok(cards.some((row) => row.price === 86999 && /iphone 15 128/i.test(row.title)));
});
