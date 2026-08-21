import assert from "node:assert/strict";
import test from "node:test";
import { recoveryUrls } from "./recoverPrice.js";

test("recoveryUrls use Facebook crawler page and Telegram embed", () => {
  const facebook = recoveryUrls({ url: "https://www.facebook.com/marketplace/item/1269224617755315/" });
  assert.equal(facebook[0].url, "https://www.facebook.com/marketplace/item/1269224617755315/");
  assert.match(facebook[0].headers["User-Agent"], /facebookexternalhit/);

  const telegram = recoveryUrls({ url: "https://t.me/Get_tech_store/2824" });
  assert.equal(telegram[0].url, "https://t.me/Get_tech_store/2824?embed=1");
});
