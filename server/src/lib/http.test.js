import assert from "node:assert/strict";
import test from "node:test";
import { isChallengePage } from "./http.js";

test("isChallengePage detects Cloudflare interstitials", () => {
  assert.equal(isChallengePage("<html><title>Just a moment...</title></html>"), true);
  assert.equal(isChallengePage("<html><h1>iPhone 15</h1><p>ETB 88000</p></html>"), false);
});
