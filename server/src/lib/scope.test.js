import assert from "node:assert/strict";
import test from "node:test";
import { matchesScope, resolveScope, storesForScope } from "./scope.js";

test("resolveScope falls back to all", () => {
  assert.equal(resolveScope("aliexpress"), "aliexpress");
  assert.equal(resolveScope("nope"), "all");
});

test("matchesScope splits local, AliExpress, and other stores", () => {
  const jumia = { store: "Jumia Ethiopia", storeDomain: "jumia.com.et", origin: "local" };
  const ali = { store: "AliExpress", storeDomain: "aliexpress.com", origin: "import" };
  const amazon = { store: "Amazon", storeDomain: "amazon.com", origin: "import" };

  assert.equal(matchesScope(jumia, "local", "ET"), true);
  assert.equal(matchesScope(ali, "local", "ET"), false);
  assert.equal(matchesScope(ali, "aliexpress", "ET"), true);
  assert.equal(matchesScope(amazon, "aliexpress", "ET"), false);
  assert.equal(matchesScope(amazon, "other", "ET"), true);
  assert.equal(matchesScope(ali, "other", "ET"), false);
  assert.equal(matchesScope(jumia, "other", "ET"), false);
});

test("storesForScope keeps AliExpress alone", () => {
  const stores = [
    { name: "Jumia Ethiopia", domain: "jumia.com.et" },
    { name: "AliExpress", domain: "aliexpress.com" },
    { name: "Amazon", domain: "amazon.com" },
  ];
  const ali = storesForScope(stores, "aliexpress", "ET");
  assert.equal(ali.length, 1);
  assert.equal(ali[0].domain, "aliexpress.com");
});
