import assert from "node:assert/strict";
import test from "node:test";
import {
  extractFacebookMarketplaceItems,
  extractFacebookMarketplaceSearch,
  bestTelegramMatch,
  extractIndexedShopLinks,
  extractJijiAdLinks,
  extractTelegramPostLinks,
  extractTelegramPosts,
  parseJijiListingPayload,
  isAshewaProductUrl,
  isEngochaAdUrl,
  isFacebookMarketplaceItemUrl,
  isJijiAdUrl,
  isQefiraListingUrl,
  isTelegramPostUrl,
  parseFacebookPrice,
} from "./localExtract.js";
import { isProductPageUrl } from "./links.js";

test("extractJijiAdLinks finds exact ad pages", () => {
  const html = `
    <a href="/yeka/mobile-phones/apple-iphone-12-128-gb-red-aCWh7REZDhTEP85gTMpkfwNZ.html?indexPosition=0">x</a>
    <a href="/mobile-phones?query=iPhone">no</a>
    <a href="/bole/mobile-phones/apple-iphone-13-128-gb-dRtjAwFBLe4C3b2Q1DBK6eUY.html">y</a>
  `;
  const ads = extractJijiAdLinks(html);
  assert.equal(ads.length, 2);
  assert.ok(ads[0].url.includes("apple-iphone-12-128-gb-red"));
  assert.match(ads[0].title, /iPhone 12/i);
  assert.ok(isJijiAdUrl(ads[0].url));
  assert.ok(isProductPageUrl(ads[0].url));
});

test("extractJijiAdLinks reads the listed price from the search page", () => {
  const html = `
    {"title":"Apple iPhone 15 128GB","price":{"value":54999},"url":"https://jiji.com.et/bole/mobile-phones/apple-iphone-15-128gb-dRtjAwFBLe4C3b2Q1DBK6eUY.html"}
  `;
  const ads = extractJijiAdLinks(html);
  assert.equal(ads.length, 1);
  assert.equal(ads[0].price, 54999);
  assert.match(ads[0].title, /iPhone 15/i);
});

test("parseJijiListingPayload keeps priced Jiji ads", () => {
  const rows = parseJijiListingPayload({
    adverts_list: {
      count: 1,
      adverts: [
        {
          title: "Apple iPhone 15 128GB",
          url: "/bole/mobile-phones/apple-iphone-15-128gb-abc123xyz.html",
          price_obj: { value: 86999, view: "ETB 86,999" },
          image_obj: { url: "https://pictures-ethiopia.jijistatic.com/x.webp" },
          short_description: "Brand new",
          region_item_text: "Addis Ababa, Bole",
        },
      ],
    },
  });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].price, 86999);
  assert.match(rows[0].url, /jiji\.com\.et\/bole\/mobile-phones\//);
  assert.match(rows[0].title, /iPhone 15/i);
});

test("extractTelegramPostLinks finds exact channel posts", () => {
  const html = `Buy now https://t.me/heyonlinemarket/1776 iPhone 16 128,000 ETB`;
  const posts = extractTelegramPostLinks(html);
  assert.equal(posts[0].url, "https://t.me/heyonlinemarket/1776");
  assert.equal(posts[0].handle, "heyonlinemarket");
});

test("bestTelegramMatch uses the exact model line inside a catalog post", () => {
  const post = {
    title: "New stock",
    text: "🔹 iPhone 17 Pro Max 256GB 220,000\n⭐️ iPhone 15 Storage - 128GB 88,000 ETB\n⭐️ iPhone 15 Pro 128GB 108,000",
    price: 220000,
  };
  const match = bestTelegramMatch(post, "iPhone 15");
  assert.equal(match.tier, "exact");
  assert.match(match.title, /iPhone 15 Storage/i);
  assert.equal(match.price, 88000);
});

test("extractTelegramPosts uses the exact post URL", () => {
  const html = `
    <div class="tgme_widget_message" data-post="heyonlinemarket/1776">
      <a href="https://t.me/heyonlinemarket/1776">date</a>
      <div class="tgme_widget_message_text js-message_text">iPhone 16 · A18 Chip · 128,000 ETB</div>
    </div>
  `;
  const posts = extractTelegramPosts(html, "heyonlinemarket");
  assert.equal(posts.length, 1);
  assert.equal(posts[0].url, "https://t.me/heyonlinemarket/1776");
  assert.match(posts[0].title, /iPhone 16/i);
  assert.equal(posts[0].price, 128000);
  assert.ok(isTelegramPostUrl(posts[0].url));
  assert.ok(isProductPageUrl(posts[0].url));
  assert.equal(isProductPageUrl("https://t.me/heyonlinemarket"), false);
});

test("extractFacebookMarketplaceSearch keeps listings when item URLs and prices are nearby", () => {
  const html = `
    marketplace_listing_title":"iPhone 15 128 used"
    "listing_price":{"formatted_amount":"ETB72,000","amount_with_offset_in_currency":"45360","amount":"72000.00"}
    https://www.facebook.com/marketplace/item/333333333333333
    marketplace_listing_title":"iPhone 15 case"
    https://www.facebook.com/marketplace/item/444444444444444
  `;
  const items = extractFacebookMarketplaceSearch(html);
  assert.ok(items.some((row) => row.price === 72000 && /iPhone 15 128/i.test(row.title)));
  assert.ok(items.some((row) => /444444444444444/.test(row.url)));
});

test("extractFacebookMarketplaceSearch reads crawler titles and ETB prices", () => {
  const html = `
    GroupCommerceProductItem","id":"1024233127160882"
    "listing_price":{"formatted_amount":"ETB48,999","amount_with_offset_in_currency":"30869","amount":"48999.00"}
    marketplace_listing_title":"iPhone 15 base"
    GroupCommerceProductItem","id":"1845092239805021"
    "listing_price":{"formatted_amount":"ETB125,000","amount_with_offset_in_currency":"78750","amount":"125000.00"}
    marketplace_listing_title":"iPhone 15pro max"
  `;
  const items = extractFacebookMarketplaceSearch(html);
  assert.equal(items.length, 2);
  assert.equal(items[0].price, 48999);
  assert.equal(items[0].url, "https://www.facebook.com/marketplace/item/1024233127160882");
  assert.match(items[0].title, /iPhone 15/i);
  assert.equal(items[1].price, 125000);
});

test("extractFacebookMarketplaceItems keeps only exact item IDs", () => {
  const html = `
    <a href="https://www.facebook.com/marketplace/item/1269224617755315/">x</a>
    <a href="https://www.facebook.com/marketplace/105822396124729/search/?query=iphone">no</a>
    full_title:"iPhone 16 Pro - Cell Phones - Addis Ababa, Ethiopia | Facebook Marketplace",url:"https://www.facebook.com/marketplace/item/1269224617755315/"
  `;
  const items = extractFacebookMarketplaceItems(html);
  assert.equal(items.length, 1);
  assert.equal(items[0].url, "https://www.facebook.com/marketplace/item/1269224617755315");
  assert.match(items[0].title, /iPhone 16 Pro/i);
  assert.ok(isFacebookMarketplaceItemUrl(items[0].url));
  assert.ok(isProductPageUrl(items[0].url));
  assert.equal(isProductPageUrl("https://www.facebook.com/marketplace/105822396124729/search/?query=iphone"), false);
  assert.equal(parseFacebookPrice("PRICE-154,999 birr Real Place"), 154999);
});

test("indexed Ethiopia shop links are exact product pages", () => {
  const html = `
    url:"https://www.ashewa.com/product/default/apple-iphone-16-128-gb"
    url:"https://engocha.com/classifieds/208904-iphone-16-pro-max-256gb"
    url:"https://www.qefira.com/listings/iphone-16-pro-max-3453366"
    url:"https://engocha.com/mobile-phones/APPLE?city=Addis+Ababa"
    url:"https://awrastore.com/product-categories/electronics"
  `;
  const links = extractIndexedShopLinks(html);
  const hosts = links.map((row) => new URL(row.url).hostname.replace(/^www\./, ""));
  assert.ok(hosts.includes("ashewa.com"));
  assert.ok(hosts.includes("engocha.com"));
  assert.ok(hosts.includes("qefira.com"));
  assert.equal(links.some((row) => /product-categories|mobile-phones\/APPLE/i.test(row.url)), false);
  assert.ok(isAshewaProductUrl("https://www.ashewa.com/product/default/apple-iphone-16-128-gb"));
  assert.ok(isEngochaAdUrl("https://engocha.com/classifieds/208904-iphone-16-pro-max-256gb"));
  assert.ok(isQefiraListingUrl("https://www.qefira.com/listings/iphone-16-pro-max-3453366"));
  assert.ok(isProductPageUrl("https://ethiopiaonlinemarket.com/product/wireless-lavalier-microphone-for-iphone-android-type-c-ethiopia/"));
  assert.equal(isProductPageUrl("https://awrastore.com/product-categories/electronics"), false);
});
