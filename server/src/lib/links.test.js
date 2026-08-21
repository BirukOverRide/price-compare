import assert from "node:assert/strict";
import test from "node:test";
import {
  canonicalProductKey,
  googleShoppingUrl,
  isProductPageUrl,
  resolveListingUrl,
  sanitizeUrl,
  slugify,
  storeSearchUrl,
} from "./links.js";

test("sanitizeUrl unwraps DuckDuckGo and rejects junk", () => {
  const inner = "https://www.amazon.com/dp/B09XS7JWHH";
  const duck = `https://duckduckgo.com/l/?uddg=${encodeURIComponent(inner)}`;
  assert.equal(sanitizeUrl(duck), inner);
  assert.equal(sanitizeUrl("/relative/path"), null);
  assert.equal(sanitizeUrl("https://example.com/x"), null);
  assert.equal(
    sanitizeUrl("/dp/B09XS7JWHH", "https://www.amazon.com/s?k=sony"),
    "https://www.amazon.com/dp/B09XS7JWHH",
  );
});

test("storeSearchUrl builds working retailer searches", () => {
  assert.equal(
    storeSearchUrl("www.aliexpress.com", "Sony WH-1000XM5"),
    "https://www.aliexpress.com/w/wholesale-sony-wh-1000xm5.html?SearchText=Sony%20WH-1000XM5",
  );
  assert.equal(
    storeSearchUrl("www.argos.co.uk", "Dyson V15"),
    "https://www.argos.co.uk/search/dyson-v15/",
  );
  assert.match(storeSearchUrl("www.amazon.com", "iPad Air"), /amazon\.com\/s\?k=iPad/);
  assert.match(storeSearchUrl("unknown.store", "Widget"), /google\.com\/search\?tbm=shop/);
  assert.match(storeSearchUrl("jiji.com.et", "iPhone"), /jiji\.com\.et\/search/);
  assert.match(storeSearchUrl("facebook.com", "iPhone"), /facebook\.com\/marketplace/);
});

test("Ethiopia shop and Marketplace URLs count as product pages", () => {
  assert.equal(
    isProductPageUrl("https://www.facebook.com/marketplace/item/1269224617755315/"),
    true,
  );
  assert.equal(
    isProductPageUrl("https://www.ashewa.com/product/default/apple-iphone-16-128-gb?id=abc"),
    true,
  );
  assert.equal(isProductPageUrl("https://engocha.com/classifieds/208904-iphone-16-pro"), true);
  assert.equal(isProductPageUrl("https://www.qefira.com/listings/iphone-16-pro-3453366"), true);
  assert.equal(isProductPageUrl("https://awrastore.com/products/mini-projector-home-cinima"), true);
  assert.equal(isProductPageUrl("https://www.facebook.com/marketplace/105822396124729/search/?query=iphone"), false);
  assert.equal(isProductPageUrl("https://awrastore.com/product-categories/electronics"), false);
  assert.equal(isProductPageUrl("https://www.2merkato.com/news/banking-and-finance/"), false);
  assert.equal(isProductPageUrl("https://www.2merkato.com/directory/advsearch"), false);
});

test("resolveListingUrl prefers a real product page, else a store search", () => {
  const product = resolveListingUrl({
    url: "https://www.amazon.com/dp/B09XS7JWHH",
    storeDomain: "amazon.com",
    title: "Sony WH-1000XM5",
  });
  assert.equal(product, "https://www.amazon.com/dp/B09XS7JWHH");

  const fallback = resolveListingUrl({
    url: "https://example.com/broken",
    storeDomain: "walmart.com",
    title: "Sony WH-1000XM5",
  });
  assert.equal(fallback, storeSearchUrl("walmart.com", "Sony WH-1000XM5"));
  assert.ok(googleShoppingUrl("x").includes("tbm=shop"));
  assert.equal(slugify("Sony WH-1000XM5"), "sony-wh-1000xm5");
});

test("canonicalProductKey keeps different ASINs as different products", () => {
  const a = canonicalProductKey(
    "https://www.amazon.com/Sony-WH-1000XM5-Canceling-Headphones-Hands-Free/dp/B09XS7JWHH",
  );
  const b = canonicalProductKey(
    "https://www.amazon.com/Sony-WH-1000XM5-Headphones-Hands-Free-WH1000XM5/dp/B0BXYCS74H",
  );
  assert.equal(a, "amazon.com:asin:B09XS7JWHH");
  assert.equal(b, "amazon.com:asin:B0BXYCS74H");
  assert.notEqual(a, b);
});
