import assert from "node:assert/strict";
import test from "node:test";

import { capWithCoverage } from "./coverage.js";

function rows(storeDomain, count, from = 0) {
  return Array.from({ length: count }, (_, index) => ({
    storeDomain,
    url: `https://${storeDomain}/p/${from + index}`,
  }));
}

test("capWithCoverage returns the list untouched when it fits", () => {
  const items = rows("jiji.com.et", 5);
  assert.equal(capWithCoverage(items, 160), items);
});

test("every store survives a cap one high-volume source could fill alone", () => {
  // Jiji ranks ahead of everything and has more rows than the whole cap — the
  // exact shape that used to erase the other shops from an "all" scan.
  const items = [...rows("jiji.com.et", 200), ...rows("ashewa.com", 4), ...rows("t.me", 4)];
  const capped = capWithCoverage(items, 20);

  const stores = new Set(capped.map((row) => row.storeDomain));
  assert.equal(capped.length, 20);
  assert.deepEqual([...stores].sort(), ["ashewa.com", "jiji.com.et", "t.me"]);
  assert.equal(capped.filter((row) => row.storeDomain === "ashewa.com").length, 3);
  assert.equal(capped.filter((row) => row.storeDomain === "t.me").length, 3);
});

test("incoming rank order is preserved, so the display stays cheapest-first", () => {
  const items = [...rows("jiji.com.et", 50), ...rows("ashewa.com", 5)];
  const capped = capWithCoverage(items, 10);
  const positions = capped.map((row) => items.indexOf(row));

  assert.deepEqual(positions, [...positions].sort((a, b) => a - b));
});

test("more stores than slots means one row each, not three for the first few", () => {
  const items = Array.from({ length: 30 }, (_, index) => rows(`shop${index}.com`, 3)).flat();
  const capped = capWithCoverage(items, 10);

  assert.equal(capped.length, 10);
  assert.equal(new Set(capped.map((row) => row.storeDomain)).size, 10);
});
