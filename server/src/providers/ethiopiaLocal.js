import { ETHIOPIA_MARKETS } from "../data/ethiopiaMarkets.js";
import { extractProduct } from "../lib/extract.js";
import { curlText, fetchJson, fetchText, readHtml } from "../lib/http.js";
import { decodeEntities, isProductPageUrl, sanitizeUrl } from "../lib/links.js";
import {
  cleanFacebookTitle,
  extractFacebookMarketplaceItems,
  extractFacebookMarketplaceSearch,
  extractIndexedShopLinks,
  extractJijiAdLinks,
  extractTelegramPostLinks,
  extractTelegramPosts,
  bestTelegramMatch,
  extractWooProductLinks,
  parseJijiListingPayload,
  isJijiAdUrl,
  parseEthiopiaPrice,
  parseFacebookPrice,
  parseTelegramPrice,
} from "../lib/localExtract.js";
import { classifyMatch } from "../lib/match.js";
import { isCategoryBrowse, keepCategoryListing } from "../lib/category.js";
import { expandSearchQueries, extractListingCards } from "../lib/deepScrape.js";
import { extractPriceFromHtml } from "../lib/productFacts.js";
import { recoverMissingPrices } from "../lib/recoverPrice.js";
import { parsePrice } from "../lib/normalize.js";
import { closeBrowser, searchShopInBrowser } from "../lib/browserSearch.js";

const FACEBOOK_CRAWLER_UA =
  "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)";

const SHOP_BY_HOST = new Map(ETHIOPIA_MARKETS.filter((m) => m.kind !== "telegram").map((m) => [m.domain, m]));

// Deliberately generous: a search must exhaust every source, not stop at an
// arbitrary sample size. These are safety ceilings, not target counts.
export const BASE_SCAN_LIMITS = {
  jiji: 240,
  telegram: 150,
  website: 60,
  facebook: 200,
  indexed: 60,
  // Some of these hosts alone can burn 5s+ on DNS resolution before the HTTP
  // request even starts (small/shared Ethiopian hosting, or a slow resolver
  // hop). 3500ms left no room for the actual fetch on top of that — requests
  // were timing out and silently contributing zero results, not because the
  // site was down, but because it hadn't even been reached yet.
  timeout: 6000,
  pages: 15,
  telegramRounds: 40,
  indexConcurrency: 5,
  marketConcurrency: 16,
};

const HTML_SKIP_WEBSITES = new Set(["jumia.com.et", "qefira.com", "engocha.com", "2merkato.com"]);
const BROWSER_FIRST = new Set([
  "ethiopiaonlinemarket.com",
  "addissmart.com",
  "zemengebeya.com",
  "seregelagebeya.com",
  "pozzerelectronics.com",
]);

const FACEBOOK_PLACES = {
  core: ["105822396124729", "addis-ababa"],
  more: ["hawassa", "dire-dawa", "mekelle", "bahir-dar", "adama"],
};

export function resolveSource(value) {
  const key = String(value || "all").toLowerCase();
  if (key === "telegram" || key === "facebook" || key === "website") return key;
  return "all";
}

export function listingKind(item) {
  const marked = item?.extras?.marketKind;
  if (marked === "telegram" || marked === "facebook" || marked === "website") return marked;
  const domain = String(item?.storeDomain || "");
  if (domain === "t.me" || domain.includes("telegram")) return "telegram";
  if (domain.includes("facebook")) return "facebook";
  return "website";
}

export function scanLimits(deep = false, source = "all") {
  const factor = deep ? 2 : 1;
  const focus = source !== "all" ? 2 : 1;
  return {
    jiji: BASE_SCAN_LIMITS.jiji * factor * (source === "website" ? focus : 1),
    telegram: BASE_SCAN_LIMITS.telegram * factor * (source === "telegram" ? focus : 1),
    website: BASE_SCAN_LIMITS.website * factor * (source === "website" ? focus : 1),
    facebook: BASE_SCAN_LIMITS.facebook * factor * (source === "facebook" ? focus : 1),
    indexed: BASE_SCAN_LIMITS.indexed * factor * (source === "website" ? focus : 1),
    timeout: BASE_SCAN_LIMITS.timeout * factor,
    pages: BASE_SCAN_LIMITS.pages * factor * (source === "website" ? focus : 1),
    telegramRounds: BASE_SCAN_LIMITS.telegramRounds * factor * (source === "telegram" ? focus : 1),
    indexConcurrency: BASE_SCAN_LIMITS.indexConcurrency * factor,
    marketConcurrency: BASE_SCAN_LIMITS.marketConcurrency * factor,
  };
}

export function buildLocalScanPlan({ deep = false, category = null, source = "all" } = {}) {
  const kind = resolveSource(source);
  const selected = selectMarkets(ETHIOPIA_MARKETS.filter((market) => marketFitsCategory(market, category)), deep);
  const asSource = (market) => ({
    id: market.id,
    name: displayMarketName(market),
    kind: market.kind,
    handle: market.handle || null,
    domain: market.domain,
  });
  const groups = [
    {
      id: "telegram",
      label: "Telegram",
      sources: selected.filter((market) => market.kind === "telegram").map(asSource),
    },
    {
      id: "facebook",
      label: "Facebook Marketplace",
      sources: ETHIOPIA_MARKETS.filter((market) => market.kind === "facebook").map(asSource),
    },
    {
      id: "website",
      label: "Online shops",
      sources: [
        ...selected.filter((market) => market.kind === "website").map(asSource),
        { id: "web-index", name: "Indexed shop pages", kind: "website", handle: null, domain: null },
      ],
    },
  ].filter((group) => kind === "all" || group.id === kind);
  return {
    scan: deep ? "extensive" : "normal",
    source: kind,
    power: deep || kind !== "all" ? 2 : 1,
    limits: scanLimits(deep, kind),
    groups,
  };
}

function selectMarkets(markets, _deep = false) {
  const websites = prioritizeMarkets(markets.filter((market) => market.kind === "website"));
  const telegrams = markets.filter((market) => market.kind === "telegram");
  return [...websites, ...telegrams];
}

export function publicIndexQueries(query, deep = false, category = null, source = "all") {
  const q = String(query || category?.browseQuery || "").trim();
  if (!q) return [];
  const kind = resolveSource(source);
  const searches = [];
  if (kind === "all" || kind === "facebook") {
    searches.push(`${q} site:facebook.com/marketplace/item Ethiopia`);
    searches.push(`${q} site:facebook.com/marketplace/item "Addis Ababa"`);
  }
  if (kind === "all" || kind === "website") {
    searches.push(`${q} site:engocha.com/classifieds`);
    searches.push(`${q} site:ashewa.com/product`);
    searches.push(`${q} site:qefira.com/listings`);
    searches.push(`${q} site:jumia.com.et`);
    searches.push(`${q} site:jiji.com.et`);
  }
  if (kind === "all" || kind === "telegram") {
    searches.push(`${q} site:t.me Ethiopia`);
  }
  if (category && isCategoryBrowse(query, category)) {
    for (const extra of (category.indexExtra || []).slice(0, deep ? 3 : 1)) {
      if (kind === "all" || kind === "facebook") {
        searches.push(`${extra} site:facebook.com/marketplace/item Ethiopia`);
      }
      if (kind === "all" || kind === "website") {
        searches.push(`${extra} site:engocha.com/classifieds`);
      }
    }
  }
  if (deep) {
    if (kind === "all" || kind === "facebook") {
      searches.push(`${q} "marketplace/item" Addis Ababa`);
      searches.push(`${q} site:facebook.com/marketplace/item Hawassa`);
    }
    if (kind === "all" || kind === "website") {
      searches.push(`${q} site:awrastore.com/products`);
      searches.push(`${q} site:ethiopiaonlinemarket.com/product`);
      searches.push(`${q} site:zemenexpress.com`);
    }
    if (kind === "all" || kind === "telegram") {
      searches.push(`${q} site:t.me/s`);
    }
  }
  return searches;
}

export async function searchEthiopiaLocal(query, { deep = false, category = null, onProgress, deadline = 0, source = "all" } = {}) {
  const kind = resolveSource(source);
  const plan = buildLocalScanPlan({ deep, category, source: kind });
  const tally = { found: 0 };
  const cap = scanLimits(deep, kind);
  onProgress?.({ type: "plan", ...plan, deadlineMs: deadline > 0 ? Math.max(0, deadline - Date.now()) : 0 });

  const timedOut = () => deadline > 0 && Date.now() >= deadline;
  const markets = selectMarkets(
    ETHIOPIA_MARKETS.filter((market) => {
      if (market.kind === "facebook") return false;
      if (!marketFitsCategory(market, category)) return false;
      if (kind === "telegram") return market.kind === "telegram";
      if (kind === "website") return market.kind === "website";
      if (kind === "facebook") return false;
      return true;
    }),
    deep,
  );

  const marketAcc = [];
  const indexJob = harvestPublicIndex(query, deep, category, onProgress, tally, deadline, kind).catch(() => []);
  const facebookJob =
    kind === "all" || kind === "facebook"
      ? harvestFacebookDirect(query, deep, category, kind, onProgress, tally).catch(() => [])
      : Promise.resolve([]);
  const marketWork = mapPool(markets, cap.marketConcurrency, async (market) => {
    if (timedOut()) {
      onProgress?.({
        type: "source",
        id: market.id,
        group: market.kind === "telegram" ? "telegram" : "website",
        name: displayMarketName(market),
        status: "empty",
        count: 0,
        found: tally.found,
      });
      return [];
    }
    const rows = await runTrackedSource(
      market.id,
      market.kind === "telegram" ? "telegram" : "website",
      displayMarketName(market),
      onProgress,
      tally,
      () => harvestMarket(market, query, deep, category, kind),
    );
    if (Array.isArray(rows) && rows.length) marketAcc.push(rows);
    return rows;
  });
  // Always wait for every market, the public-index sweep, and the Facebook
  // Marketplace sweep to fully finish — no time-boxed race that abandons them early.
  const [, indexRows, facebookRows] = await Promise.all([marketWork, indexJob, facebookJob]);

  const batches = [
    ...marketAcc,
    ...(Array.isArray(indexRows) ? indexRows : []),
    ...(Array.isArray(facebookRows) ? facebookRows : []),
  ];
  const seen = new Set();
  const listings = [];
  for (const row of batches.flat()) {
    if (!row?.url || !isProductPageUrl(row.url) || seen.has(row.url)) continue;
    if (!keepLocalRow(row.title, query, category)) continue;
    seen.add(row.url);
    listings.push(row);
  }
  try {
    // Recover a price for every listing that's missing one, not just the first batch.
    await recoverMissingPrices(listings, { timeout: Math.min(cap.timeout, 2800), limit: listings.length });
    return listings;
  } finally {
    await closeBrowser();
  }
}

function prioritizeMarkets(markets) {
  const rank = (market) => {
    if (market.domain === "jiji.com.et") return 0;
    if (market.domain === "jumia.com.et") return 1;
    if (market.kind === "telegram") return 2;
    return 3;
  };
  return [...markets].sort((a, b) => rank(a) - rank(b) || String(a.name).localeCompare(b.name));
}

function displayMarketName(market) {
  return String(market?.name || "").replace(/^Telegram · /, "");
}

async function runTrackedSource(id, group, name, onProgress, tally, fn) {
  onProgress?.({ type: "source", id, group, name, status: "searching", count: 0, found: tally.found });
  try {
    const rows = await fn();
    const list = Array.isArray(rows) ? rows : [];
    tally.found += list.length;
    if (list.length) onProgress?.({ type: "listings", rows: list, found: tally.found });
    onProgress?.({
      type: "source",
      id,
      group,
      name,
      status: list.length ? "ok" : "empty",
      count: list.length,
      found: tally.found,
    });
    return list;
  } catch {
    onProgress?.({ type: "source", id, group, name, status: "error", count: 0, found: tally.found });
    return [];
  }
}

function keepLocalRow(title, query, category) {
  const categoryFit = keepCategoryListing(title, query, category);
  if (categoryFit === false) return false;
  if (categoryFit === true) return true;
  return classifyMatch(title, query).tier !== "none";
}

function limits(deep, source = "all") {
  return scanLimits(deep, source);
}

async function harvestMarket(market, query, deep = false, category = null, source = "all") {
  if (category && !marketFitsCategory(market, category)) return [];
  if (market.kind === "facebook") return [];
  if (market.kind === "telegram") return harvestTelegram(market, query, deep, category, source);
  if (market.domain === "jiji.com.et") return harvestJiji(market, query, deep, category, source);
  // These shops serve nothing useful to a plain HTML fetch — the browser is the
  // only path that reads them, so always take it. (This used to fall through to
  // `return []` whenever `deep` was false, silently dropping Jumia, Qefira,
  // Engocha, and 2merkato from the scan.)
  if (HTML_SKIP_WEBSITES.has(market.domain)) {
    return harvestBrowserShop(market, query, deep, category, source);
  }
  return harvestWebsite(market, query, deep, category, source);
}

function marketFitsCategory(market, category) {
  if (!category) return true;
  const tags = market.categories || (market.kind === "telegram" ? ["electronics"] : null);
  if (!tags) return true;
  if (tags.includes(category.id)) return true;
  if (
    category.id === "electronics" &&
    tags.some((tag) => ["electronics", "phones", "computers", "audio", "cameras", "gaming"].includes(tag))
  ) {
    return true;
  }
  return false;
}

async function harvestFacebookDirect(query, deep, category, source, onProgress, tally) {
  const cap = limits(deep, source);
  const market = ETHIOPIA_MARKETS.find((entry) => entry.kind === "facebook") || {
    name: "Facebook Marketplace · Ethiopia",
    id: "fb-mp-ethiopia",
    city: "Addis Ababa",
    domain: "facebook.com",
  };
  onProgress?.({
    type: "source",
    id: "fb-mp-ethiopia",
    group: "facebook",
    name: displayMarketName(market),
    status: "searching",
    count: 0,
    found: tally.found,
  });
  const text = String(query || category?.browseQuery || "").trim();
  const queries = expandSearchQueries(text, { deep: true });
  // Search every known place, not just the core cities — a search must cover
  // all of Facebook Marketplace Ethiopia, not a sample of it.
  const places = [...FACEBOOK_PLACES.core, ...FACEBOOK_PLACES.more];
  const searchUrl = (entry, place) =>
    `https://www.facebook.com/marketplace/${place}/search/?query=${encodeURIComponent(entry)}`;
  const primaryUrls = FACEBOOK_PLACES.core.map((place) => searchUrl(text, place));
  const extraUrls = [];
  for (const entry of queries) {
    for (const place of places) {
      const url = searchUrl(entry, place);
      if (!primaryUrls.includes(url)) extraUrls.push(url);
    }
  }
  const collected = [];
  const seen = new Set();
  const absorb = (page) => {
    if (!page) return;
    for (const item of extractFacebookMarketplaceSearch(page)) {
      if (seen.has(item.url) || !item.title || !keepLocalRow(item.title, query, category)) continue;
      seen.add(item.url);
      collected.push({
        title: item.title,
        price: item.price,
        currency: "ETB",
        url: item.url,
        searchUrl: item.url,
        store: market.name,
        storeDomain: "facebook.com",
        thumbnail: null,
        images: [],
        stock: "in_stock",
        condition: /used|second\s*hand|lock/i.test(item.title) ? "Used" : "Local listing",
        source: "ethiopia-local",
        description: item.snippet || `Facebook Marketplace listing in ${market.city}`,
        extras: {
          listingType: "Facebook Marketplace",
          marketKind: "facebook",
          marketId: market.id,
          city: market.city,
        },
      });
    }
  };
  const first = await Promise.all(primaryUrls.map((url) => fetchFacebookSearch(url, cap.timeout)));
  for (const page of first) absorb(page);
  // Walk every remaining place x query combination — bounded only by the (generous)
  // result cap, never by a fixed batch count.
  for (let index = 0; index < extraUrls.length && collected.length < cap.facebook; index += 3) {
    const pages = await Promise.all(extraUrls.slice(index, index + 3).map((url) => fetchFacebookSearch(url, cap.timeout)));
    for (const page of pages) absorb(page);
  }
  collected.sort((left, right) => Number(right.price != null) - Number(left.price != null));
  const list = collected.slice(0, cap.facebook);
  tally.found += list.length;
  if (list.length) onProgress?.({ type: "listings", rows: list, found: tally.found });
  onProgress?.({
    type: "source",
    id: "fb-mp-ethiopia",
    group: "facebook",
    name: displayMarketName(market),
    status: list.length ? "ok" : "empty",
    count: list.length,
    found: tally.found,
  });
  return list;
}

async function fetchFacebookSearch(url, timeout) {
  try {
    const page = await fetchText(url, {
      timeout,
      maxBytes: 900_000,
      allowHttpError: true,
      headers: { "User-Agent": FACEBOOK_CRAWLER_UA, Accept: "text/html" },
    });
    if (page?.text && page.text.includes("marketplace_listing_title")) return page.text;
  } catch {
    /* try curl with the same crawler UA */
  }
  const viaCurl = await curlText(url, { timeout, maxBytes: 900_000, userAgent: FACEBOOK_CRAWLER_UA }).catch(() => null);
  return viaCurl?.text && viaCurl.text.includes("marketplace_listing_title") ? viaCurl.text : "";
}

async function harvestPublicIndex(query, deep = false, category = null, onProgress = null, tally = { found: 0 }, deadline = 0, source = "all") {
  const kind = resolveSource(source);
  const cap = limits(deep, kind);
  const wantFacebook = kind === "all" || kind === "facebook";
  const wantWebsite = kind === "all" || kind === "website";
  const wantTelegram = kind === "all" || kind === "telegram";
  const facebookMarket = ETHIOPIA_MARKETS.find((entry) => entry.kind === "facebook") || {
    name: "Facebook Marketplace · Ethiopia",
    id: "fb-mp-ethiopia",
    city: "Addis Ababa",
    domain: "facebook.com",
  };
  const mark = (id, group, name, status, count = 0) =>
    onProgress?.({ type: "source", id, group, name, status, count, found: tally.found });
  if (kind !== "facebook") {
    mark("fb-mp-ethiopia", "facebook", displayMarketName(facebookMarket), "searching");
  }
  if (wantWebsite) mark("web-index", "website", "Indexed shop pages", "searching");
  try {
  if (deadline > 0 && Date.now() >= deadline) {
    mark("fb-mp-ethiopia", "facebook", displayMarketName(facebookMarket), "empty");
    mark("web-index", "website", "Indexed shop pages", "empty");
    return [];
  }
  const searches = publicIndexQueries(query, deep, category, kind);
  const pages = (
    await mapPool(searches, cap.indexConcurrency, (search) => fetchIndex(search, cap.timeout))
  ).flat();

  const facebookSeeds = [];
  const shopSeeds = [];
  const telegramSeeds = [];
  const seen = new Set();
  for (const html of pages) {
    if (wantFacebook) {
      for (const item of extractFacebookMarketplaceItems(html)) {
        if (seen.has(item.url)) continue;
        seen.add(item.url);
        facebookSeeds.push(item);
      }
    }
    if (wantWebsite) {
      for (const item of extractIndexedShopLinks(html)) {
        if (seen.has(item.url) || !isProductPageUrl(item.url)) continue;
        if (!keepLocalRow(item.title, query, category)) continue;
        seen.add(item.url);
        shopSeeds.push(item);
      }
    }
    if (wantTelegram) {
      for (const item of extractTelegramPostLinks(html)) {
        if (seen.has(item.url)) continue;
        if (!keepLocalRow(item.title, query, category) && classifyMatch(item.title, query).tier === "none") continue;
        seen.add(item.url);
        telegramSeeds.push(item);
      }
    }
  }

  const facebookRows = (
    await mapPool(facebookSeeds.slice(0, cap.facebook), 4, async (seed) => {
      const seeded = facebookSeedListing(seed, facebookMarket, query, category);
      if (seeded?.price != null && !deep) return seeded;
      return (await hydrateFacebookItem(seed, facebookMarket, query, cap.timeout, category)) || seeded;
    })
  ).filter(Boolean);
  const shopRows = (
    await mapPool(shopSeeds.slice(0, cap.indexed), 4, async (seed) => {
      const seeded = indexedSeedListing(seed, query, category);
      if (seeded?.price != null && !deep) return seeded;
      return (await hydrateIndexedShop(seed, query, cap.timeout, category)) || seeded;
    })
  ).filter(Boolean);
  tally.found += facebookRows.length;
  if (facebookRows.length) onProgress?.({ type: "listings", rows: facebookRows, found: tally.found });
  if (kind !== "facebook") {
    mark("fb-mp-ethiopia", "facebook", displayMarketName(facebookMarket), facebookRows.length ? "ok" : "empty", facebookRows.length);
  }
  const telegramRows = telegramSeeds
    .slice(0, cap.telegram)
    .map((seed) => indexedTelegramListing(seed, query, category))
    .filter(Boolean);
  tally.found += shopRows.length;
  if (shopRows.length) onProgress?.({ type: "listings", rows: shopRows, found: tally.found });
  mark("web-index", "website", "Indexed shop pages", shopRows.length ? "ok" : "empty", shopRows.length);
  tally.found += telegramRows.length;
  if (telegramRows.length) onProgress?.({ type: "listings", rows: telegramRows, found: tally.found });
  return [...facebookRows, ...shopRows, ...telegramRows];
  } catch {
    mark("fb-mp-ethiopia", "facebook", displayMarketName(facebookMarket), "error");
    mark("web-index", "website", "Indexed shop pages", "error");
    return [];
  }
}

async function hydrateFacebookItem(seed, market, query, timeout, category = null) {
  let title = cleanFacebookTitle(seed.title);
  let description = seed.snippet || "";
  let thumbnail = null;
  let price = parseFacebookPrice(`${seed.title} ${seed.snippet}`);

  try {
    const page = await fetchText(seed.url, {
      timeout,
      maxBytes: 220_000,
      headers: { "User-Agent": FACEBOOK_CRAWLER_UA, Accept: "text/html" },
    });
    const ogTitle = page.text.match(/<meta property="og:title" content="([^"]+)"/i)?.[1];
    const ogDesc = page.text.match(/<meta property="og:description" content="([^"]+)"/i)?.[1];
    const ogImage = page.text.match(/<meta property="og:image" content="([^"]+)"/i)?.[1];
    title = cleanFacebookTitle(decodeEntities(ogTitle || title));
    description = decodeEntities(ogDesc || description);
    thumbnail = sanitizeUrl(decodeEntities(ogImage || "")) || null;
    price =
      extractPriceFromHtml(page.text) ||
      parseFacebookPrice(`${title} ${description}`) ||
      price;
  } catch {
    /* Brave title is enough if the item URL is exact */
  }

  if (!title) title = cleanFacebookTitle(seed.title);
  if (!title || !keepLocalRow(title, query, category)) return null;

  return {
    title,
    price,
    currency: "ETB",
    url: seed.url,
    searchUrl: seed.url,
    store: market.name,
    storeDomain: "facebook.com",
    thumbnail,
    images: thumbnail ? [thumbnail] : [],
    stock: "in_stock",
    condition: /used|second\s*hand/i.test(`${title} ${description}`) ? "Used" : "Local listing",
    source: "ethiopia-local",
    description: description.slice(0, 280) || `Facebook Marketplace listing in ${market.city || "Ethiopia"}`,
    extras: {
      listingType: "Facebook Marketplace",
      marketKind: "facebook",
      marketId: market.id,
      city: market.city,
    },
  };
}

function facebookSeedListing(seed, market, query, category = null) {
  const title = cleanFacebookTitle(seed.title);
  const description = seed.snippet || "";
  if (!title || !keepLocalRow(title, query, category)) return null;
  return {
    title,
    price: parseFacebookPrice(`${seed.title} ${description}`),
    currency: "ETB",
    url: seed.url,
    searchUrl: seed.url,
    store: market.name,
    storeDomain: "facebook.com",
    thumbnail: null,
    images: [],
    stock: "in_stock",
    condition: /used|second\s*hand/i.test(`${title} ${description}`) ? "Used" : "Local listing",
    source: "ethiopia-local",
    description: description.slice(0, 280) || `Facebook Marketplace listing in ${market.city || "Ethiopia"}`,
    extras: {
      listingType: "Facebook Marketplace",
      marketKind: "facebook",
      marketId: market.id,
      city: market.city,
    },
  };
}

function indexedTelegramListing(seed, query, category = null) {
  const title = cleanPageTitle(seed.title || query);
  if (!title || !keepLocalRow(title, query, category)) return null;
  const handle = seed.handle || "telegram";
  return {
    title,
    price: seed.price || null,
    currency: "ETB",
    url: seed.url,
    searchUrl: seed.url,
    store: `Telegram · ${handle}`,
    storeDomain: "t.me",
    thumbnail: null,
    images: [],
    stock: "in_stock",
    condition: "Local listing",
    source: "ethiopia-local",
    description: title,
    extras: {
      listingType: "Telegram post",
      marketKind: "telegram",
      marketId: `tg-${handle}`,
      handle,
      city: "Addis Ababa",
      indexed: true,
    },
  };
}

function indexedSeedListing(seed, query, category = null) {
  const host = hostOf(seed.url);
  const market = marketForHost(host);
  const title = cleanPageTitle(seed.title);
  if (!title || !keepLocalRow(title, query, category)) return null;
  return {
    title,
    price: seed.price || null,
    currency: "ETB",
    url: seed.url,
    searchUrl: seed.url,
    store: market.name,
    storeDomain: market.domain,
    thumbnail: null,
    images: [],
    stock: "in_stock",
    condition: "Local listing",
    source: "ethiopia-local",
    description: title,
    extras: {
      listingType: "Ethiopia website",
      marketKind: "website",
      marketId: market.id,
      city: market.city,
      indexed: true,
    },
  };
}

const INDEX_CACHE = new Map();
const INDEX_CACHE_MS = 3 * 60 * 1000;
let braveQuietUntil = 0;

// Returns every engine's result page, not the first one to answer. Racing with
// Promise.any threw away two of three result sets on every search — a listing
// only Bing had indexed was lost purely because Brave replied sooner. All three
// run concurrently against the same per-engine timeout, so keeping them costs
// the slowest engine instead of the fastest, not the sum of the three.
async function fetchIndex(query, timeout) {
  const key = String(query || "").toLowerCase();
  const cached = INDEX_CACHE.get(key);
  if (cached && Date.now() - cached.at < INDEX_CACHE_MS) return cached.pages;

  const urls = [
    `https://www.bing.com/search?q=${encodeURIComponent(query)}`,
    `https://lite.duckduckgo.com/lite/?q=${encodeURIComponent(query)}`,
  ];
  if (Date.now() >= braveQuietUntil) {
    urls.unshift(`https://search.brave.com/search?q=${encodeURIComponent(query)}`);
  }

  const settled = await Promise.allSettled(
    urls.map(async (url) => {
      const fetched = await fetchText(url, {
        timeout: Math.min(timeout, 2200),
        maxBytes: 400_000,
        allowHttpError: true,
        headers: { Accept: "text/html", Referer: new URL(url).origin + "/" },
      });
      const html = fetched?.text || "";
      if (url.includes("search.brave.com") && isBlockedIndexPage(html)) {
        braveQuietUntil = Date.now() + 45_000;
        throw new Error("blocked");
      }
      if (!looksLikeIndexResults(html)) throw new Error("empty");
      return html;
    }),
  );

  const pages = settled
    .filter((result) => result.status === "fulfilled" && result.value)
    .map((result) => result.value);

  if (pages.length) INDEX_CACHE.set(key, { at: Date.now(), pages });
  return pages.length ? pages : cached?.pages || [];
}

function isBlockedIndexPage(text) {
  const html = String(text || "");
  if (looksLikeIndexResults(html)) return false;
  return /too many requests|rate limit|unusual traffic|Register error handler/i.test(html);
}

// A result page is worth keeping exactly when the extractors below can get
// something out of it — so ask them, rather than maintaining a second, separate
// list of URL shapes. The old hardcoded five patterns didn't include Jumia,
// Jiji, or t.me, so the `site:jumia.com.et`, `site:jiji.com.et`, and `site:t.me`
// searches this provider issues were fetched and then discarded as "empty"
// every single time — they could never contribute a row.
function looksLikeIndexResults(text) {
  const html = String(text || "");
  if (!html) return false;
  return (
    extractFacebookMarketplaceItems(html).length > 0 ||
    extractIndexedShopLinks(html).length > 0 ||
    extractTelegramPostLinks(html).length > 0
  );
}

async function hydrateIndexedShop(seed, query, timeout, category = null) {
  const host = hostOf(seed.url);
  const market = marketForHost(host);
  const hydrated = await hydratePage(seed, market, query, "ETB", timeout);
  if (hydrated) {
    return keepLocalRow(hydrated.title, query, category) ? hydrated : null;
  }
  if (!seed.title || !keepLocalRow(seed.title, query, category)) return null;
  return {
    title: seed.title,
    price: null,
    currency: "ETB",
    url: seed.url,
    searchUrl: seed.url,
    store: market.name,
    storeDomain: market.domain,
    thumbnail: null,
    images: [],
    stock: "in_stock",
    condition: "Local listing",
    source: "ethiopia-local",
    description: seed.title,
    extras: {
      listingType: "Ethiopia website",
      marketKind: "website",
      marketId: market.id,
      city: market.city,
      indexed: true,
    },
  };
}

function marketForHost(host) {
  const key = String(host || "").replace(/^www\./, "").toLowerCase();
  return (
    SHOP_BY_HOST.get(key) || {
      id: key.replace(/\./g, "-"),
      name: prettyHostName(key),
      kind: "website",
      domain: key,
      city: "Addis Ababa",
    }
  );
}

function prettyHostName(host) {
  if (host === "ashewa.com") return "Ashewa";
  if (host === "engocha.com") return "Engocha";
  if (host === "qefira.com") return "Qefira";
  if (host === "awrastore.com") return "Awra Store";
  if (host === "jumia.com.et") return "Jumia Ethiopia";
  if (host === "facebook.com") return "Facebook Marketplace · Ethiopia";
  return host.replace(/\.(com|et|net)$/i, "").replace(/[-.]/g, " ");
}

async function mapPool(items, concurrency, worker) {
  const out = new Array(items.length);
  let next = 0;
  async function run() {
    while (next < items.length) {
      const index = next;
      next += 1;
      out[index] = await worker(items[index]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => run()));
  return out;
}

function hostOf(value) {
  try {
    return new URL(value).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
}

async function harvestJiji(market, query, deep = false, category = null, source = "all") {
  const cap = limits(deep, source);
  const fromApi = await harvestJijiApi(market, query, deep, category, source).catch(() => []);
  if (fromApi.length) return fromApi.slice(0, cap.jiji);

  const pagesToFetch = [];
  const urls = jijiSearchUrls(market, query, category, cap);
  for (const searchUrl of urls) {
    pagesToFetch.push(fetchText(searchUrl, { timeout: cap.timeout, maxBytes: 800_000 }).catch(() => null));
  }
  const fetched = await Promise.all(pagesToFetch);
  const ads = [];
  const seen = new Set();
  for (const page of fetched) {
    if (!page?.text) continue;
    for (const ad of extractJijiAdLinks(page.text)) {
      if (seen.has(ad.url) || !keepLocalRow(ad.title, query, category)) continue;
      seen.add(ad.url);
      ads.push(ad);
    }
  }
  const picked = ads.slice(0, cap.jiji).map((ad) => jijiSeedListing(ad, market)).filter(Boolean);
  return attachMissingPrices(picked, market, query, category, cap.timeout, cap.jiji);
}

async function harvestJijiApi(market, query, deep, category, source = "all") {
  const cap = limits(deep, source);
  const pages = Math.max(1, cap.pages);
  const text = String(query || "").trim() || category?.browseQuery || "electronics";
  const queries = expandSearchQueries(text, { deep: true });
  const urls = [];
  for (const search of queries) {
    for (let page = 1; page <= pages; page += 1) {
      urls.push(`https://jiji.com.et/api_web/v1/listing?query=${encodeURIComponent(search)}&page=${page}&webp=true`);
    }
  }
  if (/\b(iphone|samsung|galaxy|pixel|phone|infinix|tecno|redmi)\b/i.test(text)) {
    urls.push(
      `https://jiji.com.et/api_web/v1/listing?slug=mobile-phones&query=${encodeURIComponent(text)}&page=1&webp=true`,
      `https://jiji.com.et/api_web/v1/listing?slug=mobile-phones&query=${encodeURIComponent(text)}&page=2&webp=true`,
    );
  }
  const collected = [];
  const seen = new Set();
  const batches = await mapPool([...new Set(urls)], 5, async (api) => {
    try {
      const { json } = await fetchJson(api, {
        timeout: cap.timeout,
        maxBytes: 700_000,
        headers: { Accept: "application/json", Referer: "https://jiji.com.et/" },
      });
      return parseJijiListingPayload(json);
    } catch {
      return [];
    }
  });
  for (const ads of batches) {
    for (const ad of ads) {
      if (seen.has(ad.url) || !keepLocalRow(ad.title, query, category)) continue;
      seen.add(ad.url);
      collected.push(jijiSeedListing(ad, market));
      if (collected.length >= cap.jiji) return collected.filter(Boolean);
    }
  }
  return collected.filter(Boolean);
}

function jijiSeedListing(ad, market) {
  const title = cleanPageTitle(ad.title);
  if (!title) return null;
  return {
    title,
    price: ad.price || null,
    currency: "ETB",
    url: ad.url,
    searchUrl: ad.url,
    store: market.name,
    storeDomain: market.domain,
    thumbnail: ad.thumbnail || null,
    images: ad.thumbnail ? [ad.thumbnail] : [],
    stock: "in_stock",
    condition: "Local listing",
    source: "ethiopia-local",
    description: title,
    extras: {
      listingType: "Ethiopia website",
      marketKind: "website",
      marketId: market.id,
      city: market.city,
    },
  };
}

async function harvestTelegram(market, query, deep = false, category = null, source = "all") {
  if (!market.handle) return [];
  const cap = limits(deep, source);
  const collected = [];
  const seen = new Set();
  let preview = `https://t.me/s/${market.handle}`;
  const rounds = cap.telegramRounds;
  for (let round = 0; round < rounds; round += 1) {
    const { text } = await fetchText(preview, { timeout: cap.timeout, maxBytes: 600_000 }).catch(() => ({ text: "" }));
    const posts = extractTelegramPosts(text, market.handle);
    for (const post of posts) {
      if (seen.has(post.url)) continue;
      seen.add(post.url);
      const match = bestTelegramMatch(post, query);
      if (match.tier === "none") continue;
      collected.push({
        ...post,
        title: match.title || post.title,
        price: match.price ?? post.price,
        matchTier: match.tier,
      });
    }
    // Keep paging back through the channel's history until it runs out of posts
    // (or the safety ceiling) — don't stop early just because enough matches were found.
    if (posts.length === 0) break;
    const oldest = posts[posts.length - 1]?.url?.split("/").pop();
    if (!oldest) break;
    preview = `https://t.me/s/${market.handle}?before=${oldest}`;
  }
  collected.sort((left, right) => Number(right.matchTier === "exact") - Number(left.matchTier === "exact"));
  const listings = collected.slice(0, cap.telegram).map((post) => ({
    title: post.title || telegramTitle(post, query),
    price: post.price,
    currency: "ETB",
    url: post.url,
    searchUrl: post.url,
    store: market.name,
    storeDomain: "t.me",
    thumbnail: post.thumbnail,
    images: post.thumbnail ? [post.thumbnail] : [],
    stock: "in_stock",
    condition: "Local listing",
    source: "ethiopia-local",
    description: post.text?.slice(0, 280) || `Exact post from @${market.handle}`,
    extras: {
      listingType: "Telegram post",
      marketKind: "telegram",
      marketId: market.id,
      handle: market.handle,
      city: market.city,
    },
  }));
  const missing = listings.filter((row) => row.price == null);
  const embedLimit = source === "telegram" ? 10 : deep ? 4 : 0;
  if (missing.length && embedLimit) {
    await mapPool(missing.slice(0, embedLimit), 3, async (row) => {
      const id = String(row.url || "").split("/").pop();
      if (!id) return row;
      const embed = await fetchText(`https://t.me/${market.handle}/${id}?embed=1`, {
        timeout: Math.min(cap.timeout, 2500),
        maxBytes: 180_000,
        allowHttpError: true,
      }).catch(() => null);
      if (!embed?.text) return row;
      const price =
        extractPriceFromHtml(embed.text) || parseTelegramPrice(embed.text.replace(/<[^>]+>/g, " "));
      if (price != null) row.price = price;
      return row;
    });
  }
  return listings;
}

async function harvestWebsite(market, query, deep = false, category = null, source = "all") {
  const cap = limits(deep, source);
  // One headless pass per market per scan, memoized. This function has four
  // separate places that want browser rows, and a BROWSER_FIRST shop that comes
  // back empty used to actually drive three of them — three identical ~20s page
  // loads for the same shop and query. That single shop set the tail for the
  // whole search (Addis Smart: 63s of a 65s scan). Asking once and reusing the
  // answer cuts that to a third and changes nothing about what's found.
  let browserPass = null;
  const openInBrowser = () => {
    if (!browserPass) browserPass = harvestBrowserShop(market, query, deep, category, source);
    return browserPass;
  };

  if (BROWSER_FIRST.has(market.domain)) {
    const opened = await openInBrowser();
    if (opened.length) return opened.slice(0, cap.website);
  }
  // "deep" query expansion means several variants per market now (e.g. "iPhone 12",
  // "iPhone 12 128", "iPhone 12 pro", …) — running the store API check for each one
  // sequentially meant a slow/unreachable API burned queries.length × its own
  // timeout before ever reaching the HTML fallback below. Run them in parallel
  // instead: bounded by the slowest single attempt, not their sum.
  const queries = expandSearchQueries(query, { deep: true });
  const pricedApi = [];
  const seenApi = new Set();
  const wooBatches = await Promise.all(
    queries.map((search) =>
      harvestWooStore(market, search, { ...cap, timeout: Math.min(cap.timeout, 2200) }).catch(() => []),
    ),
  );
  for (const fromApi of wooBatches) {
    for (const row of fromApi) {
      if (row.price == null || seenApi.has(row.url)) continue;
      seenApi.add(row.url);
      pricedApi.push(row);
    }
  }
  if (pricedApi.length >= cap.website) return pricedApi.slice(0, cap.website);

  if (BROWSER_FIRST.has(market.domain)) {
    const browserRows = await openInBrowser();
    for (const row of browserRows) {
      if (row.price == null || seenApi.has(row.url)) continue;
      seenApi.add(row.url);
      pricedApi.push(row);
    }
    if (pricedApi.length >= cap.website) return pricedApi.slice(0, cap.website);
  }

  const searchUrl = market.searchUrl(query);
  let htmlListings = [];
  try {
    const page = await readHtml(searchUrl, { timeout: cap.timeout, maxBytes: 500_000 });
    if (!page?.text) {
      if (pricedApi.length) return pricedApi;
      return openInBrowser();
    }
    const { text, url } = page;
    const extracted = [
      ...extractWooProductLinks(text, url),
      ...extractListingCards(text, url),
    ];
    const hrefs = [
      ...extracted,
      ...[...text.matchAll(/href="([^"]+)"/gi)]
        .map((match) => ({ url: sanitizeUrl(match[1], url), title: query }))
        .filter((item) => isSameStoreProduct(item.url, market.domain)),
    ];
    const unique = [];
    const seenHref = new Set();
    for (const item of hrefs) {
      if (!item.url || seenHref.has(item.url)) continue;
      seenHref.add(item.url);
      unique.push(item);
      if (unique.length >= cap.website) break;
    }
    htmlListings = unique
      .map((item) =>
        shopSeedListing(
          {
            ...item,
            title: item.title && item.title !== query ? item.title : titleFromHref(item.url) || query,
            price: item.price || parseEthiopiaPrice(text.slice(Math.max(0, text.indexOf(item.url) - 80), text.indexOf(item.url) + 420)),
          },
          market,
          query,
          category,
        ),
      )
      .filter(Boolean);
    htmlListings = await attachMissingPrices(htmlListings, market, query, category, cap.timeout, cap.website);
  } catch {
    htmlListings = [];
  }
  const seen = new Set(pricedApi.map((row) => row.url));
  let merged = [...pricedApi, ...htmlListings.filter((row) => !seen.has(row.url) && row.price != null)];
  // Any shop that came up short gets the browser retry, not just the ones on a
  // focused Website scan. Gating this on `source === "website"` is what made a
  // JS-rendered storefront contribute its full catalogue on the Website tab and
  // nothing at all on "all". Browser pages run concurrently across markets
  // (PAGE_LIMIT covers every website market), so this widens the tail rather
  // than lengthening the scan market by market.
  if (merged.length < Math.min(6, cap.website)) {
    const extra = await openInBrowser();
    for (const row of extra) {
      if (!row.url || seen.has(row.url) || row.price == null) continue;
      seen.add(row.url);
      merged.push(row);
    }
  }
  return merged.slice(0, cap.website);
}

async function harvestBrowserShop(market, query, deep = false, category = null, source = "all") {
  const cap = limits(deep, source);
  // Entry URLs are walked sequentially (each is a full page load), so on a
  // focused Website scan take every alternate entry point, and on "all" take
  // only the primary one — the extra entries are alternate search paths into
  // the same catalogue, worth a few more rows but not worth multiplying the
  // page loads of every shop in a combined scan.
  const allUrls = shopBrowserUrls(market, query);
  const urls = source === "website" ? allUrls : allUrls.slice(0, 1);
  const collected = [];
  const seen = new Set();
  for (const searchUrl of urls) {
    const rows = await searchShopInBrowser(searchUrl, query, {
      timeout: Math.min(12_000, cap.timeout * 3),
      limit: cap.website,
      domain: market.domain,
    });
    for (const item of rows) {
      const row = shopSeedListing(
        {
          url: item.url,
          title: item.title,
          price: item.price || parseEthiopiaPrice(item.title) || parseEthiopiaPrice(item.snippet || ""),
          thumbnail: item.thumbnail,
        },
        market,
        query,
        category,
      );
      if (!row?.url || seen.has(row.url)) continue;
      if (row.price == null && item.snippet) {
        row.price = parseEthiopiaPrice(item.snippet) || extractPriceFromHtml(item.snippet);
      }
      if (row.price == null) continue;
      seen.add(row.url);
      if (item.thumbnail && !row.thumbnail) {
        row.thumbnail = item.thumbnail;
        row.images = [item.thumbnail];
      }
      collected.push(row);
      if (collected.length >= cap.website) return collected;
    }
  }
  return collected;
}

function shopBrowserUrls(market, query) {
  const q = encodeURIComponent(query);
  const host = String(market.domain || "").replace(/^www\./, "");
  const urls = [market.searchUrl(query)];
  if (host === "ashewa.com") {
    urls.push(`https://ashewa.com/products?search=${q}`, `https://ashewa.com/shop?q=${q}`);
  }
  if (host === "awrastore.com") {
    urls.push(`https://awrastore.com/products?q=${q}`);
  }
  return [...new Set(urls.filter(Boolean))];
}

function titleFromHref(href) {
  try {
    const last = new URL(href).pathname.split("/").filter(Boolean).pop() || "";
    return last
      .replace(/[-_]+/g, " ")
      .replace(/\.[a-z]+$/i, "")
      .trim();
  } catch {
    return "";
  }
}

async function attachMissingPrices(rows, market, query, category, timeout, maxHydrate) {
  const list = (rows || []).filter(Boolean);
  const missing = list.filter((row) => row.price == null && row.url);
  if (!missing.length || maxHydrate <= 0) return list;
  const filled = await mapPool(missing.slice(0, maxHydrate), 4, async (row) => {
    const hydrated = await hydratePage(row, market, query, row.currency || "ETB", timeout, category);
    if (hydrated?.price != null) return hydrated;
    return hydrated || row;
  });
  const byUrl = new Map(list.map((row) => [row.url, row]));
  for (const row of filled) {
    if (row?.url) byUrl.set(row.url, row);
  }
  return [...byUrl.values()];
}

function shopSeedListing(item, market, query, category = null) {
  const title = cleanPageTitle(item.title || "");
  if (!title || !keepLocalRow(title, query, category)) return null;
  return {
    title,
    price: item.price || null,
    currency: "ETB",
    url: item.url,
    searchUrl: item.url,
    store: market.name,
    storeDomain: market.domain,
    thumbnail: null,
    images: [],
    stock: "in_stock",
    condition: "Local listing",
    source: "ethiopia-local",
    description: title,
    extras: {
      listingType: "Ethiopia website",
      marketKind: "website",
      marketId: market.id,
      city: market.city,
    },
  };
}

async function harvestWooStore(market, query, cap) {
  const origin = `https://${String(market.domain).replace(/^www\./, "")}`;
  const api = `${origin}/wp-json/wc/store/v1/products?search=${encodeURIComponent(query)}&per_page=${cap.website}`;
  let json = null;
  try {
    const fetched = await fetchJson(api, { timeout: cap.timeout, maxBytes: 400_000 });
    json = fetched.json;
  } catch {
    const raw = await readHtml(api, { timeout: cap.timeout, maxBytes: 400_000 });
    if (raw?.text) {
      try {
        json = JSON.parse(raw.text);
      } catch {
        json = null;
      }
    }
  }
  if (!Array.isArray(json)) return [];
  return json
    .map((product) => wooToListing(product, market, query))
    .filter((row) => row && row.price != null)
    .slice(0, cap.website);
}

function wooToListing(product, market, query) {
  const url = sanitizeUrl(product?.permalink);
  if (!url || !isProductPageUrl(url)) return null;
  const title = decodeEntities(String(product?.name || "")).trim();
  if (!title || classifyMatch(title, query).tier === "none") return null;
  const prices = product.prices || {};
  const minor = Number(prices.currency_minor_unit || 0);
  const raw = Number(prices.price);
  const price = Number.isFinite(raw) && raw > 0 ? raw / 10 ** minor : null;
  const image = sanitizeUrl(product.images?.[0]?.src || product.images?.[0]?.thumbnail) || null;
  return {
    title,
    price,
    currency: prices.currency_code || "ETB",
    url,
    searchUrl: url,
    store: market.name,
    storeDomain: market.domain,
    thumbnail: image,
    images: image ? [image] : [],
    stock: product.is_in_stock === false ? "out_of_stock" : "in_stock",
    condition: "Local listing",
    source: "ethiopia-local",
    description: decodeEntities(String(product.short_description || product.description || title).replace(/<[^>]+>/g, " ")).slice(0, 280),
    extras: {
      listingType: "Ethiopia website",
      marketKind: "website",
      marketId: market.id,
      city: market.city,
    },
  };
}

async function hydratePage(seed, market, query, currency, timeout = 4000, category = null) {
  try {
    const page = await readHtml(seed.url, { timeout, maxBytes: 500_000 });
    if (!page?.text) return null;
    if (!isProductPageUrl(page.url) && !isJijiAdUrl(page.url)) return null;
    const extracted = extractProduct(page.text, page.url, currency);
    const title = cleanPageTitle(extracted.title || seed.title);
    if (!keepLocalRow(title, query, category)) return null;
    const price =
      extractPriceFromHtml(page.text) || jijiPrice(page.text) || extracted.price || seed.price || null;
    return {
      title,
      price,
      currency: extracted.currency || currency,
      url: page.url,
      searchUrl: page.url,
      store: market.name,
      storeDomain: market.domain,
      thumbnail: extracted.thumbnail || extracted.images?.[0] || null,
      images: extracted.images || [],
      stock: extracted.stock || "in_stock",
      condition: extracted.condition || "Local listing",
      source: "ethiopia-local",
      description: extracted.description || title,
      extras: {
        listingType: market.kind === "telegram" ? "Telegram post" : "Ethiopia website",
        marketKind: market.kind,
        marketId: market.id,
        city: market.city,
      },
    };
  } catch {
    return null;
  }
}

function isSameStoreProduct(href, domain) {
  if (!href || !isProductPageUrl(href) || isSearchLike(href)) return false;
  try {
    const host = new URL(href).hostname.replace(/^www\./, "").toLowerCase();
    const expected = String(domain || "").replace(/^www\./, "").toLowerCase();
    return host === expected;
  } catch {
    return false;
  }
}

function jijiSearchUrls(market, query, category, cap) {
  const urls = [];
  const text = String(query || "").trim();
  const browse = isCategoryBrowse(text, category);
  const paths = (category?.jijiPaths || []).slice(0, cap.pages > 1 ? 3 : 1);
  if (text && !browse) {
    urls.push(market.searchUrl(text));
    for (let page = 2; page <= cap.pages; page += 1) {
      urls.push(`${market.searchUrl(text)}&page=${page}`);
    }
  }
  for (const path of paths) {
    const base = `https://jiji.com.et/${path}`;
    urls.push(text && !browse ? `${base}?query=${encodeURIComponent(text)}` : base);
  }
  if (!urls.length) urls.push(market.searchUrl(text || category?.browseQuery || "electronics"));
  return [...new Set(urls)];
}

function isSearchLike(href) {
  return /[?&](q|query|search|s)=/i.test(href) || /\/(search|catalog)(\/|$|\?)/i.test(href);
}

function jijiPrice(html) {
  const fromTitle = String(html || "").match(/Price:\s*ETB\s*([\d,]+)/i);
  if (fromTitle) return parsePrice(fromTitle[1]);
  const fromBody = String(html || "").match(/ETB\s*([\d,]{4,})/);
  return fromBody ? parsePrice(fromBody[1]) : null;
}

function cleanPageTitle(title) {
  return String(title || "")
    .replace(/\s+-\s+Best Market.*$/i, "")
    .replace(/\s*Price:.*$/i, "")
    .replace(/\s*[-|].*?(Jiji|Jumia|Qefira|Gebeya).*$/i, "")
    .trim();
}

function telegramTitle(post, query) {
  const lines = String(post?.text || "")
    .split(/\n|•|🔸|🔹/)
    .map((part) => part.replace(/\s+/g, " ").trim())
    .filter((part) => part.length > 6);
  const hit = lines.find((line) => classifyMatch(line, query).tier !== "none");
  return hit || post?.title || query;
}
