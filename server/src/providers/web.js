import { config } from "../config.js";
import { extractProduct, extractProductLinks } from "../lib/extract.js";
import { fetchText, safeHost } from "../lib/http.js";
import { canonicalProductKey, isProductPageUrl, isSearchPageUrl, sanitizeUrl } from "../lib/links.js";
import { hostOf } from "../lib/normalize.js";
import { matchesScope } from "../lib/scope.js";
import { searchBingImages } from "./images.js";

const BLOCKED_HOSTS = [
  "wikipedia.org",
  "youtube.com",
  "youtu.be",
  "facebook.com",
  "instagram.com",
  "twitter.com",
  "x.com",
  "reddit.com",
  "tiktok.com",
  "pinterest.com",
  "linkedin.com",
  "duckduckgo.com",
  "bing.com",
  "google.com",
];

export async function searchWeb(query, region, { scope = "all" } = {}) {
  const [hits, photos] = await Promise.all([
    duckDuckGoHits(query, region, scope),
    searchBingImages(query).catch(() => []),
  ]);

  const fromPhotos = photos
    .filter((photo) => photo.url && isUsefulUrl(photo.url, region, scope) && isProductPageUrl(photo.url))
    .map((photo) => ({
      url: photo.url,
      title: photo.title || query,
      snippet: "",
      previewImage: photo.image,
    }));

  const pool = rankHits(dedupeByProduct([...hits, ...fromPhotos]));
  const perStore = config.maxPerStore || 3;
  const seed = capPerStore(pool, perStore).slice(0, config.maxProductPages || 8);

  const firstWave = await Promise.allSettled(seed.map((hit) => enrichHit(hit, region)));

  const listings = [];
  const seen = new Set();

  for (const entry of firstWave) {
    if (entry.status !== "fulfilled" || !entry.value) continue;
    const item = entry.value;
    const key = canonicalProductKey(item.url) || item.url;
    if (seen.has(key)) continue;
    seen.add(key);
    listings.push(item);
  }

  return attachFallbackPhotos(preferProductPages(listings), photos, query);
}

async function harvestStoreCatalogs(query, region) {
  const stores = (region.stores || []).slice(0, 8);
  const pages = await Promise.allSettled(
    stores.map(async (store) => {
      const searchUrl = store.searchUrl(query);
      const timeout = /amazon\.|bestbuy\.|bhphotovideo\./i.test(store.domain) ? 4500 : 8000;
      const { text, url } = await fetchText(searchUrl, { timeout, maxBytes: 900_000 });
      return extractProductLinks(text, url).map((link) => ({
        url: link,
        title: query,
        snippet: store.name,
        previewImage: null,
      }));
    }),
  );

  return pages.flatMap((entry) => (entry.status === "fulfilled" ? entry.value : []));
}

async function duckDuckGoHits(query, region, scope = "all") {
  let searches = [`${query} buy`, `${query} site:amazon.com/dp`, `${query} site:ebay.com/itm`];
  if (scope === "aliexpress") {
    searches = [`${query} site:aliexpress.com`];
  } else if (scope === "other") {
    searches = [`${query} site:amazon.com/dp`, `${query} site:ebay.com/itm`, `${query} site:walmart.com/ip`];
  } else if (scope === "local") {
    searches = [`${query} site:jumia.com.et`, `${query} site:jiji.com.et`];
  } else if (region.countryCode === "ET") {
    searches.push(`${query} site:jumia.com.et`);
  }

  const batches = await Promise.allSettled(searches.map((q) => duckDuckGoSearch(q)));
  return batches
    .flatMap((batch) => (batch.status === "fulfilled" ? batch.value : []))
    .filter((hit) => isUsefulUrl(hit.url, region, scope));
}

async function duckDuckGoSearch(query) {
  const getUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
  let text = "";
  try {
    const fetched = await fetchText(getUrl, { timeout: 8000 });
    text = fetched.text;
    if (!text.includes("result__a")) throw new Error("empty");
  } catch {
    const body = new URLSearchParams({ q: query, kl: "us-en" });
    const posted = await fetchText("https://html.duckduckgo.com/html/", {
      method: "POST",
      body,
      timeout: 8000,
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Referer: "https://html.duckduckgo.com/",
      },
    });
    text = posted.text;
  }

  const hits = [];
  const block =
    /<a[^>]*class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?(?:class="result__snippet"[^>]*>([\s\S]*?)<\/(?:a|td|div)>|)/gi;
  let match;
  while ((match = block.exec(text))) {
    const url = sanitizeUrl(match[1], "https://html.duckduckgo.com");
    const title = stripTags(match[2]);
    const snippet = stripTags(match[3] || "");
    if (url && title) hits.push({ url, title, snippet });
  }
  return hits;
}

async function enrichHit(hit, region) {
  const timeout = 3500;
  try {
    const { text, url } = await fetchText(hit.url, { timeout, maxBytes: 850_000 });
    const extracted = extractProduct(text, url, region.currency);
    const title = extracted.title || hit.title;
    if (!title) return null;
    const images = unique([...(extracted.images || []), hit.previewImage]);
    const relatedUrls = unique([
      ...(extracted.relatedUrls || []),
      ...extractProductLinks(text, url),
    ]);

    return {
      ...extracted,
      title,
      titleFull: extracted.titleFull || title,
      description: extracted.description || hit.snippet || null,
      snippet: hit.snippet || extracted.snippet || null,
      price: extracted.price,
      currency: extracted.currency || region.currency,
      url,
      images,
      thumbnail: images[0] || extracted.thumbnail || hit.previewImage || null,
      stock: extracted.stock === "unknown" ? inferStock(text) : extracted.stock,
      relatedUrls,
      source: "web",
      extras: {
        searchTitle: hit.title,
        searchSnippet: hit.snippet || "",
        pageHost: safeHost(url),
      },
    };
  } catch {
    if (!hit.title || !hit.url) return null;
    return {
      title: hit.title,
      description: hit.snippet || null,
      snippet: hit.snippet || null,
      price: null,
      currency: region.currency,
      url: hit.url,
      thumbnail: hit.previewImage || null,
      images: hit.previewImage ? [hit.previewImage] : [],
      stock: "unknown",
      relatedUrls: [],
      source: "web",
      extras: {
        searchTitle: hit.title,
        searchSnippet: hit.snippet || "",
        fetchError: "Product page blocked or timed out",
      },
    };
  }
}

function preferProductPages(listings) {
  const products = listings.filter((item) => isProductPageUrl(item.url));
  if (!products.length) return listings;
  const storesWithProducts = new Set(products.map((item) => hostOf(item.url)));
  const leftover = listings.filter(
    (item) => !isProductPageUrl(item.url) && !storesWithProducts.has(hostOf(item.url)),
  );
  return [...products, ...leftover.filter((item) => !isSearchPageUrl(item.url))];
}

function capPerStore(hits, maxPerStore) {
  const counts = new Map();
  const out = [];
  for (const hit of hits) {
    const host = safeHost(hit.url);
    const n = counts.get(host) || 0;
    if (n >= maxPerStore) continue;
    counts.set(host, n + 1);
    out.push(hit);
  }
  return out;
}

function attachFallbackPhotos(listings, photos, query) {
  if (!photos.length) return listings;
  return listings.map((item, index) => {
    const existing = unique([...(item.images || []), item.thumbnail]);
    if (existing.length) {
      return { ...item, images: existing, thumbnail: existing[0] };
    }
    const match =
      photos.find((photo) => similar(photo.title, item.title)) ||
      photos.find((photo) => similar(photo.title, query)) ||
      photos[index % photos.length] ||
      photos[0];
    if (!match?.image) return item;
    return {
      ...item,
      thumbnail: match.image,
      images: [match.image],
    };
  });
}

function similar(a, b) {
  const left = tokenize(a);
  const right = tokenize(b);
  if (!left.length || !right.length) return false;
  const hits = left.filter((token) => right.includes(token));
  return hits.length >= Math.min(2, left.length, right.length);
}

function tokenize(value) {
  return String(value || "")
    .toLowerCase()
    .split(/[^a-z0-9]+/i)
    .filter((token) => token.length > 2);
}

function rankHits(hits) {
  return [...hits].sort((a, b) => score(b) - score(a));
}

function score(hit) {
  const url = hit.url || "";
  if (isProductPageUrl(url)) return 6;
  if (hit.previewImage) return 3;
  if (isSearchPageUrl(url)) return 1;
  return 2;
}

function inferStock(html) {
  const text = String(html).toLowerCase();
  if (/(out of stock|sold out|currently unavailable)/.test(text)) return "out_of_stock";
  if (/(only \d+ left|low stock)/.test(text)) return "low_stock";
  if (/(add to cart|add to bag|buy now|in stock)/.test(text)) return "in_stock";
  return "unknown";
}

function isUsefulUrl(url, region, scope = "all") {
  const host = hostOf(url);
  if (!host) return false;
  if (BLOCKED_HOSTS.some((blocked) => host.endsWith(blocked))) return false;
  if (!matchesScope({ storeDomain: host, url, domain: host }, scope, region.countryCode)) return false;

  const known = region.stores.some((store) =>
    host.endsWith(store.domain.replace(/^www\./, "")),
  );
  if (known) return true;

  return /amazon\.|ebay\.|walmart\.|bestbuy\.|target\.|newegg\.|flipkart\.|takealot\.|jumia\.|aliexpress\.|noon\.|costco\.|currys\.|argos\.|bhphotovideo\.|sony\.|samsung\.|bose\.|dyson\./.test(
    host,
  );
}

function dedupeByProduct(hits) {
  const seen = new Set();
  const out = [];
  for (const hit of hits) {
    const key = canonicalProductKey(hit.url) || `${safeHost(hit.url)}|${String(hit.url).split("?")[0]}`;
    if (seen.has(key)) {
      const prev = out.find((item) => (canonicalProductKey(item.url) || item.url) === key);
      if (prev && !prev.previewImage && hit.previewImage) prev.previewImage = hit.previewImage;
      continue;
    }
    seen.add(key);
    out.push({ ...hit });
  }
  return out;
}

function unique(values) {
  return values.filter((value, index, all) => value && all.indexOf(value) === index);
}

function stripTags(value) {
  return String(value)
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
