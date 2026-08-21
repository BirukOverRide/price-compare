import assert from "node:assert/strict";
import test from "node:test";
import { storeSearchUrl } from "./links.js";
import { isProductPageUrl } from "./links.js";
import { isLocalListing } from "./taxStack.js";
import {
  BASE_SCAN_LIMITS,
  buildLocalScanPlan,
  publicIndexQueries,
  scanLimits,
  searchEthiopiaLocal,
} from "../providers/ethiopiaLocal.js";

test("Facebook, Telegram, Jiji, and .et shops are local in Ethiopia", () => {
  assert.equal(isLocalListing("jiji.com.et", "ET"), true);
  assert.equal(isLocalListing("facebook.com", "ET"), true);
  assert.equal(isLocalListing("t.me", "ET"), true);
  assert.equal(isLocalListing("qefira.com", "ET"), true);
  assert.equal(isLocalListing("ashewa.com", "ET"), true);
  assert.equal(isLocalListing("engocha.com", "ET"), true);
  assert.equal(isLocalListing("2merkato.com", "ET"), true);
  assert.equal(isLocalListing("amazon.com", "ET"), false);
});

test("Ethiopia market search URLs open the real local site", () => {
  assert.match(storeSearchUrl("jiji.com.et", "Samsung S24"), /jiji\.com\.et\/search\?query=/);
  assert.match(storeSearchUrl("facebook.com", "Toyota Corolla"), /facebook\.com\/marketplace/);
  assert.match(storeSearchUrl("t.me", "MacBook Air"), /t\.me\//);
  assert.match(storeSearchUrl("ashewa.com", "sofa"), /ashewa\.com/);
  assert.match(storeSearchUrl("engocha.com", "laptop"), /engocha\.com/);
});

test("electronics category search still hits Marketplace and local shops", () => {
  const searches = publicIndexQueries("Samsung S24", false, { id: "electronics", browseQuery: "electronics" });
  assert.ok(searches.every((line) => line.includes("Samsung S24")));
  assert.ok(searches.some((line) => line.includes("facebook.com/marketplace/item")));
});

test("source-scoped plans and index queries stay inside one market", () => {
  const telegram = buildLocalScanPlan({
    source: "telegram",
    category: { id: "phones", parentId: "electronics", browseQuery: "smartphone" },
  });
  assert.equal(telegram.source, "telegram");
  assert.deepEqual(
    telegram.groups.map((group) => group.id),
    ["telegram"],
  );
  const facebookQueries = publicIndexQueries("iPhone 15", false, null, "facebook");
  assert.ok(facebookQueries.every((line) => line.includes("facebook.com/marketplace")));
  const shopQueries = publicIndexQueries("iPhone 15", false, null, "website");
  assert.ok(shopQueries.every((line) => !line.includes("facebook.com/marketplace")));
  assert.ok(shopQueries.some((line) => line.includes("jiji.com.et")));
});

test("Marketplace and Ethiopian shops are queried for every typed product", () => {
  for (const query of ["Samsung S24", "Toyota Corolla", "MacBook Air", "sofa"]) {
    const searches = publicIndexQueries(query, false);
    assert.ok(searches.length >= 4, query);
    assert.ok(searches.every((line) => line.includes(query)), query);
    assert.ok(searches.some((line) => line.includes("facebook.com/marketplace/item")), query);
    assert.ok(searches.some((line) => line.includes("engocha.com/classifieds")), query);
    assert.ok(searches.some((line) => line.includes("ashewa.com/product")), query);
    assert.ok(searches.some((line) => line.includes("qefira.com/listings")), query);
    assert.equal(
      searches.some((line) => /iphone/i.test(line)),
      /iphone/i.test(query),
      query,
    );
  }
});

test("extensive scan doubles listing and page limits", () => {
  const normal = scanLimits(false);
  const extensive = scanLimits(true);
  for (const key of Object.keys(BASE_SCAN_LIMITS)) {
    assert.equal(extensive[key], normal[key] * 2, key);
  }
});

test("local scan plan covers Telegram, Facebook Marketplace, and online shops", () => {
  const plan = buildLocalScanPlan({
    deep: false,
    category: { id: "phones", parentId: "electronics", browseQuery: "smartphone" },
  });
  assert.equal(plan.power, 1);
  const groups = Object.fromEntries(plan.groups.map((group) => [group.id, group]));
  assert.ok(groups.telegram.sources.length >= 8);
  assert.ok(groups.website.sources.length >= 12);
  const deepPlan = buildLocalScanPlan({
    deep: true,
    category: { id: "phones", parentId: "electronics", browseQuery: "smartphone" },
  });
  assert.equal(deepPlan.limits.jiji, plan.limits.jiji * 2);
  assert.ok(groups.telegram.sources.every((source) => source.kind === "telegram"));
  assert.ok(groups.facebook.sources.some((source) => source.id === "fb-mp-ethiopia"));
  assert.ok(groups.website.sources.some((source) => source.id === "jiji-et"));
  assert.ok(groups.website.sources.some((source) => source.id === "jumia-et"));
  assert.ok(groups.website.sources.some((source) => source.id === "web-index"));
  assert.equal(
    groups.telegram.sources.some((source) => /car/i.test(source.name)),
    false,
  );
});

test("searchEthiopiaLocal only returns exact product or post URLs", async () => {
  const rows = await searchEthiopiaLocal("iPhone");
  for (const row of rows) {
    assert.ok(isProductPageUrl(row.url), row.url);
    assert.equal(/\/(search|catalog)(\/|\?|$)/i.test(row.url), false);
    assert.equal(/facebook\.com\/(?!marketplace\/item\/)/i.test(row.url), false);
    assert.ok(!/^https:\/\/t\.me\/[A-Za-z0-9_]+\/?$/.test(row.url), row.url);
  }
});
