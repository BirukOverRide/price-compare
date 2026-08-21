import assert from "node:assert/strict";
import test from "node:test";
import { classifyMatch, normalizeSearchText, relatedQueries } from "./match.js";

test("i phone 16 is treated as iphone 16", () => {
  assert.equal(normalizeSearchText("i phone 16"), "iphone 16");
});

test("iphone 16 search keeps only that generation in exact results", () => {
  assert.equal(classifyMatch("Apple iPhone 16 256 GB Black", "i phone 16").tier, "exact");
  assert.equal(classifyMatch("iPhone 16 128GB", "iphone 16").tier, "exact");
  assert.equal(classifyMatch("Apple iPhone 16 Pro 256 GB Black", "i phone 16").tier, "related");
  assert.equal(classifyMatch("iPhone 16 Plus 256 GB Green", "iphone 16").tier, "related");
  assert.equal(classifyMatch("Apple iPhone 15 Pro Max 256 GB", "iphone 16").tier, "related");
  assert.equal(classifyMatch("Slightly used iPhone 7 256 GB", "iphone 16").tier, "related");
  assert.equal(classifyMatch("iPhone 16 charger 50W", "iphone 16").tier, "related");
  assert.equal(classifyMatch("PlayStation 5 Slim", "iphone 16").tier, "none");
});

test("iphone 15pro without spaces still matches the model", () => {
  assert.equal(classifyMatch("iPhone 15pro 256GB", "iphone 15 pro").tier, "exact");
  assert.equal(classifyMatch("iPhone 15promax", "iphone 15").tier, "related");
  assert.equal(classifyMatch("iPhone15 128GB 88000", "iphone 15").tier, "exact");
});

test("typed variants stay exact and other trims become related", () => {
  assert.equal(classifyMatch("iPhone 15 Pro 256GB", "iphone 15 pro").tier, "exact");
  assert.equal(classifyMatch("iPhone 15 128GB", "iphone 15 pro").tier, "related");
  assert.equal(classifyMatch("iPhone 15 Pro Max", "iphone 15 pro").tier, "related");
});

test("relatedQueries suggests nearby models", () => {
  const next = relatedQueries("iPhone 16");
  assert.ok(next.includes("iPhone 16 Pro"));
  assert.ok(next.includes("iPhone 15"));
});
