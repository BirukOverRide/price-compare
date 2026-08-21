import { existsSync } from "node:fs";
import { extractPriceFromHtml, plausiblePrice } from "./productFacts.js";
import { decodeEntities, isProductPageUrl, sanitizeUrl } from "./links.js";
import { parseEthiopiaPrice } from "./localExtract.js";
import { isChallengePage } from "./http.js";

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  "/usr/bin/chromium",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium-browser",
].filter(Boolean);

let browserPromise = null;
let pageSlots = 0;
// A single headless page here costs ~10-25s (page load + typed search + settle),
// almost all of it spent waiting on the network, not the CPU. Exhaustive
// scanning routes most website sources through this fallback whenever their
// fast API/HTML path comes up short, so a low limit here means a dozen-plus
// markets serialize behind a handful of Chromium tabs — the whole reason most
// sources sat at "searching" for a minute or more instead of running
// alongside each other. There are at most 14 website markets total (see
// ETHIOPIA_MARKETS), so a page per market removes the bottleneck entirely
// without meaningfully raising memory use (~150MB/tab on 4 cores / ~11GB).
const PAGE_LIMIT = 14;
const waiters = [];

function acquirePage() {
  if (pageSlots < PAGE_LIMIT) {
    pageSlots += 1;
    return Promise.resolve();
  }
  return new Promise((resolve) => waiters.push(resolve));
}

function releasePage() {
  const next = waiters.shift();
  if (next) next();
  else pageSlots = Math.max(0, pageSlots - 1);
}

export function chromePath() {
  return CHROME_CANDIDATES.find((path) => existsSync(path)) || "";
}

export function extractJsonProducts(payload, pageUrl = "") {
  const found = [];
  const seen = new Set();

  const add = (raw) => {
    if (!raw || typeof raw !== "object") return;
    const title = String(raw.name || raw.title || raw.product_name || raw.full_title || "").trim();
    const href = raw.url || raw.permalink || raw.link || raw.slug || raw.path;
    const url = resolveProductUrl(href, pageUrl);
    if (!title || !url || seen.has(url) || !isProductPageUrl(url)) return;
    const price = firstPrice(
      raw.price,
      raw.sale_price,
      raw.regular_price,
      raw.price_html,
      raw.prices?.price,
      raw.min_price,
      raw.amount,
      raw.formatted_price,
    );
    seen.add(url);
    found.push({
      url,
      title: decodeEntities(title).replace(/\s+/g, " ").trim(),
      price,
      thumbnail: sanitizeUrl(raw.image || raw.thumbnail || raw.images?.[0]?.src || raw.images?.[0] || "", pageUrl),
    });
  };

  const walk = (node, depth = 0) => {
    if (!node || depth > 8) return;
    if (Array.isArray(node)) {
      for (const item of node) walk(item, depth + 1);
      return;
    }
    if (typeof node !== "object") return;
    const keys = Object.keys(node);
    if (keys.some((key) => /^(name|title|product_name)$/i.test(key)) && keys.some((key) => /price|url|permalink|slug/i.test(key))) {
      add(node);
    }
    for (const key of keys) {
      if (/product|item|result|hit|offer|listing|data|hits/i.test(key)) walk(node[key], depth + 1);
    }
  };

  walk(payload);
  return found.slice(0, 80);
}

export function extractRenderedListings(html, pageUrl) {
  const text = String(html || "");
  const found = [];
  const seen = new Set();
  const add = (href, title, price, thumb) => {
    const url = sanitizeUrl(href, pageUrl);
    if (!url || seen.has(url) || !isProductPageUrl(url)) return;
    const clean = decodeEntities(String(title || "")).replace(/\s+/g, " ").trim();
    if (clean.length < 4) return;
    seen.add(url);
    found.push({
      url,
      title: clean,
      price: plausiblePrice(price, clean) || parseEthiopiaPrice(clean) || extractPriceFromHtml(clean),
      thumbnail: sanitizeUrl(thumb, pageUrl),
    });
  };

  const card =
    /<a[^>]+href="([^"]+)"[^>]*>[\s\S]{0,900}?<\/a>/gi;
  let match;
  while ((match = card.exec(text))) {
    const href = match[1];
    if (!/product|listing|item|classifieds|\/p\/|\.html/i.test(href)) continue;
    const inner = match[0].replace(/<[^>]+>/g, " ");
    const img = match[0].match(/<img[^>]+src="([^"]+)"/i)?.[1];
    add(href, inner, parseEthiopiaPrice(inner) || extractPriceFromHtml(inner), img);
  }
  return found.slice(0, 60);
}

export async function searchShopInBrowser(searchUrl, query, { timeout = 12000, limit = 24, domain = "" } = {}) {
  const browser = await getBrowser();
  if (!browser) return [];
  await acquirePage();
  let page = null;
  const jsonHits = [];
  try {
    page = await browser.newPage();
    await page.setUserAgent(
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
    );
    await page.setViewport({ width: 1280, height: 1800 });
    page.on("response", async (res) => {
      try {
        const type = res.headers()["content-type"] || "";
        if (!/json/i.test(type)) return;
        const body = await res.text();
        if (!body || body.length < 20 || body.length > 900_000) return;
        if (!/"price"|product|listing/i.test(body)) return;
        jsonHits.push(...extractJsonProducts(JSON.parse(body), searchUrl));
      } catch {
        /* ignore non-product JSON */
      }
    });

    const response = await page.goto(searchUrl, { waitUntil: "domcontentloaded", timeout });
    const htmlAfterGoto = await page.content();
    if (isChallengePage(htmlAfterGoto) || (response && response.status() >= 400 && response.status() !== 404)) {
      return [];
    }

    await typeSearch(page, query);
    await page.waitForNetworkIdle({ idleTime: 700, timeout: Math.min(timeout, 5000) }).catch(() => {});
    await scrollPage(page);
    await new Promise((resolve) => setTimeout(resolve, 600));

    const rendered = await page.evaluate(collectDomCards);
    const html = await page.content();
    if (isChallengePage(html)) return [];

    const merged = [];
    const seen = new Set();
    for (const row of [...jsonHits, ...rendered, ...extractRenderedListings(html, page.url() || searchUrl)]) {
      if (!row?.url || seen.has(row.url)) continue;
      if (domain && !hostMatches(row.url, domain)) continue;
      seen.add(row.url);
      merged.push(row);
      if (merged.length >= limit) break;
    }
    return merged;
  } catch {
    return [];
  } finally {
    await page?.close().catch(() => {});
    releasePage();
  }
}

export async function closeBrowser() {
  if (!browserPromise) return;
  try {
    const browser = await browserPromise;
    await browser?.close();
  } catch {
    /* already closed */
  }
  browserPromise = null;
}

async function getBrowser() {
  if (browserPromise) return browserPromise;
  const executablePath = chromePath();
  if (!executablePath) return null;
  browserPromise = import("puppeteer-core")
    .then(({ default: puppeteer }) =>
      puppeteer.launch({
        executablePath,
        headless: true,
        args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--disable-extensions"],
      }),
    )
    .catch(() => null);
  return browserPromise;
}

async function typeSearch(page, query) {
  const q = String(query || "").trim();
  if (!q) return;
  const typed = await page.evaluate((text) => {
    const input = document.querySelector(
      "input[type='search'], input[name='q'], input[name='s'], input[name='query'], input[placeholder*='Search' i], input[placeholder*='shopping' i]",
    );
    if (!input) return false;
    const value = String(input.value || "").trim();
    if (value && value.toLowerCase().includes(text.toLowerCase().slice(0, 6))) return false;
    input.focus();
    input.value = text;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    const form = input.closest("form");
    if (form) {
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      if (typeof form.requestSubmit === "function") form.requestSubmit();
    }
    return true;
  }, q);
  if (typed) {
    await page.keyboard.press("Enter").catch(() => {});
    await new Promise((resolve) => setTimeout(resolve, 900));
  }
}

async function scrollPage(page) {
  await page.evaluate(async () => {
    for (let i = 0; i < 4; i += 1) {
      window.scrollBy(0, 900);
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }).catch(() => {});
}

function collectDomCards() {
  const priceRe = /(?:ETB|Br|Birr|ብር)\s*[\d,]+|[\d,]{3,9}\s*(?:ETB|Br|Birr|ብር)/i;
  const cards = [];
  const seen = new Set();
  for (const anchor of document.querySelectorAll("a[href]")) {
    const href = anchor.href || "";
    if (!/product|listing|item|classifieds|\/p\/|\.html/i.test(href)) continue;
    if (seen.has(href)) continue;
    const root =
      anchor.closest("[class*='product'],[class*='card'],[class*='item'],article,li") || anchor;
    const text = String(root.innerText || anchor.innerText || "").replace(/\s+/g, " ").trim();
    if (text.length < 6 || text.length > 500) continue;
    const img = root.querySelector("img")?.src || "";
    const priced = priceRe.test(text);
    if (!priced && !/product|listing/i.test(href)) continue;
    const priceHit = text.match(/(?:ETB|Br|Birr|ብር)\s*([\d,]+)|([\d,]{3,9})\s*(?:ETB|Br|Birr|ብር)/i);
    const amount = priceHit ? Number(String(priceHit[1] || priceHit[2]).replace(/,/g, "")) : null;
    seen.add(href);
    cards.push({
      url: href,
      title: text.slice(0, 160),
      price: Number.isFinite(amount) && amount > 0 ? amount : null,
      thumbnail: img,
      snippet: text,
    });
    if (cards.length >= 40) break;
  }
  return cards;
}

function resolveProductUrl(href, pageUrl) {
  if (!href) return null;
  const raw = String(href);
  if (/^https?:\/\//i.test(raw)) return sanitizeUrl(raw);
  if (raw.startsWith("/")) return sanitizeUrl(raw, pageUrl);
  return sanitizeUrl(raw, pageUrl);
}

function firstPrice(...values) {
  for (const value of values) {
    if (value == null || value === "") continue;
    if (typeof value === "object") {
      const nested = firstPrice(value.price, value.amount, value.value, value.formatted);
      if (nested != null) return nested;
      continue;
    }
    const parsed = parseEthiopiaPrice(String(value)) || Number(String(value).replace(/[^\d.]/g, ""));
    const ok = plausiblePrice(parsed, String(value));
    if (ok != null) return ok;
  }
  return null;
}

function hostMatches(url, domain) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "").toLowerCase();
    const expected = String(domain || "").replace(/^www\./, "").toLowerCase();
    return host === expected || host.endsWith(`.${expected}`);
  } catch {
    return false;
  }
}
