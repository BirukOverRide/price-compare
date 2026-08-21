import assert from "node:assert/strict";
import test from "node:test";

import { buildCacheKey, setCacheEntry, sharedRows } from "./searchCache.js";

const base = { query: "iphone 12", categoryId: "phones", scope: "local", countryCode: "ET", city: "Addis Ababa" };

function key(source) {
  return buildCacheKey({ ...base, source });
}

function listing(url, extra = {}) {
  return { url, title: "iPhone 12", source: "ethiopia-local", ...extra };
}

test("a scan seeds from its sibling source tabs, but not from itself", () => {
  setCacheEntry(key("telegram"), { collected: [listing("https://t.me/shop/1")] });
  setCacheEntry(key("website"), { collected: [listing("https://jiji.com.et/a.html")] });
  setCacheEntry(key("all"), { collected: [listing("https://ashewa.com/product/x")] });

  const seeded = sharedRows(key("all")).map((row) => row.url).sort();
  assert.deepEqual(seeded, ["https://jiji.com.et/a.html", "https://t.me/shop/1"]);
});

test("a different query or city is never shared", () => {
  setCacheEntry(buildCacheKey({ ...base, query: "iphone 13", source: "website" }), {
    collected: [listing("https://jiji.com.et/other.html")],
  });
  setCacheEntry(buildCacheKey({ ...base, city: "Hawassa", source: "website" }), {
    collected: [listing("https://jiji.com.et/hawassa.html")],
  });

  const seeded = sharedRows(key("all")).map((row) => row.url);
  assert.ok(!seeded.includes("https://jiji.com.et/other.html"));
  assert.ok(!seeded.includes("https://jiji.com.et/hawassa.html"));
});

test("demo fallback rows stay inside the scan that produced them", () => {
  setCacheEntry(key("facebook"), {
    collected: [listing("https://example.com/demo", { source: "mock" }), listing("https://facebook.com/marketplace/item/123456789")],
  });

  const seeded = sharedRows(key("all")).map((row) => row.url);
  assert.ok(seeded.includes("https://facebook.com/marketplace/item/123456789"));
  assert.ok(!seeded.includes("https://example.com/demo"));
});

test("scrapedAt is stamped once, so re-seeding cannot launder a row's age", () => {
  const old = Date.now() - 20 * 60 * 1000;
  setCacheEntry(key("telegram"), { collected: [listing("https://t.me/shop/9", { scrapedAt: old })] });

  // Fresh entry timestamp, but the row itself is 20 minutes old.
  const seeded = sharedRows(key("all")).map((row) => row.url);
  assert.ok(!seeded.includes("https://t.me/shop/9"));
});
