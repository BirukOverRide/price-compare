import { inferProductFacts, mergeFacts, plausiblePrice } from "./productFacts.js";
import { canonicalProductKey, resolveListingUrl, sanitizeUrl, storeSearchUrl } from "./links.js";

export { sanitizeUrl };

const NOISE = [
  /new listing/gi,
  /shop on ebay/gi,
  /sponsored/gi,
  /official site/gi,
  /\|\s*ebay$/gi,
  /-\s*ebay$/gi,
  /best seller/gi,
  /amazon\.com:?/gi,
  /\s{2,}/g,
];

const CURRENCY_SYMBOLS = {
  $: "USD",
  "£": "GBP",
  "€": "EUR",
  "¥": "JPY",
  "₹": "INR",
  A$: "AUD",
  C$: "CAD",
  NZ$: "NZD",
  R$: "BRL",
  R: "ZAR",
};

export function parsePrice(raw) {
  if (raw == null || raw === "") return null;
  if (typeof raw === "number") {
    return Number.isFinite(raw) && raw > 0 ? roundMoney(raw) : null;
  }

  let text = String(raw).trim();
  if (!text) return null;

  text = text.replace(/\s/g, " ").replace(/[^\d.,]/g, (ch) => {
    return ch === "," || ch === "." ? ch : "";
  });

  const digits = text.replace(/[^\d.,]/g, "");
  if (!digits) return null;

  const lastComma = digits.lastIndexOf(",");
  const lastDot = digits.lastIndexOf(".");
  let normalized = digits;

  if (lastComma !== -1 && lastDot !== -1) {
    normalized =
      lastComma > lastDot
        ? digits.replace(/\./g, "").replace(",", ".")
        : digits.replace(/,/g, "");
  } else if (lastComma !== -1) {
    const fraction = digits.length - lastComma - 1;
    normalized =
      fraction === 3 && digits.split(",").length > 2
        ? digits.replace(/,/g, "")
        : fraction <= 2
          ? digits.replace(",", ".")
          : digits.replace(/,/g, "");
  } else {
    const parts = digits.split(".");
    if (parts.length > 2) {
      const fraction = parts.pop();
      normalized = `${parts.join("")}.${fraction}`;
    }
  }

  const value = Number.parseFloat(normalized);
  if (!Number.isFinite(value) || value <= 0) return null;
  return roundMoney(value);
}

export function detectCurrency(raw, fallback = "USD") {
  if (!raw) return fallback;
  const text = String(raw).toUpperCase();
  const codes = [
    "USD",
    "GBP",
    "EUR",
    "CAD",
    "AUD",
    "JPY",
    "INR",
    "ETB",
    "KES",
    "NGN",
    "ZAR",
    "AED",
    "BRL",
    "MXN",
    "SGD",
    "NZD",
  ];
  for (const code of codes) {
    if (text.includes(code)) return code;
  }
  if (text.includes("A$")) return "AUD";
  if (text.includes("C$")) return "CAD";
  if (text.includes("NZ$")) return "NZD";
  if (text.includes("R$")) return "BRL";
  for (const [symbol, code] of Object.entries(CURRENCY_SYMBOLS)) {
    if (String(raw).includes(symbol)) return code;
  }
  return fallback;
}

export function cleanTitle(title, query = "") {
  let text = String(title || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#\d+;/g, " ")
    .replace(/&[a-z]+;/gi, " ");

  for (const pattern of NOISE) {
    text = text.replace(pattern, " ");
  }

  text = text.replace(/\s+/g, " ").replace(/^[-–—|:.\s]+|[-–—|:.\s]+$/g, "").trim();

  if (!text && query) return titleCase(query);
  return text;
}

export function cleanDescription(value) {
  const text = String(value || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
  return text || null;
}

export function normalizeStock(value) {
  const text = String(value || "").toLowerCase().trim();
  if (!text) return "unknown";
  const canonical = text.replace(/[\s-]+/g, "_");
  if (["in_stock", "low_stock", "out_of_stock", "unknown"].includes(canonical)) {
    return canonical;
  }
  if (/(out of stock|sold out|unavailable|currently unavailable)/.test(text)) {
    return "out_of_stock";
  }
  if (/(only \d+ left|low stock|limited|almost gone)/.test(text)) return "low_stock";
  if (/(in stock|available|ships|delivery|add to cart|buy now)/.test(text)) {
    return "in_stock";
  }
  return "unknown";
}

export function isRelevantTitle(title, query) {
  const qTokens = String(query || "")
    .toLowerCase()
    .split(/[^a-z0-9]+/i)
    .filter((token) => token.length > 1);
  if (qTokens.length === 0) return true;
  const hay = String(title || "").toLowerCase();
  const hits = qTokens.filter((token) => {
    if (/^\d{1,4}$/.test(token)) {
      return new RegExp(`(?:^|[^0-9])${token}(?:[^0-9]|$)`).test(hay);
    }
    return hay.includes(token);
  });
  const needed = qTokens.length <= 2 ? qTokens.length : Math.ceil(qTokens.length * 0.5);
  return hits.length >= needed;
}

export function formatMoney(amount, currency, locale = "en-US") {
  if (amount == null || !Number.isFinite(Number(amount))) return "—";
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: currency === "JPY" || currency === "ETB" ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${Number(amount).toFixed(2)}`;
  }
}

export function storeNameFromHost(hostname = "", knownStores = []) {
  const host = hostname.replace(/^www\./, "").toLowerCase();
  const known = knownStores.find((store) => host.endsWith(store.domain.replace(/^www\./, "")));
  if (known) return known.name;

  const map = {
    "amazon.com": "Amazon",
    "amazon.co.uk": "Amazon UK",
    "amazon.ca": "Amazon CA",
    "amazon.de": "Amazon DE",
    "amazon.fr": "Amazon FR",
    "amazon.in": "Amazon IN",
    "amazon.com.au": "Amazon AU",
    "walmart.com": "Walmart",
    "walmart.ca": "Walmart CA",
    "target.com": "Target",
    "bestbuy.com": "Best Buy",
    "bestbuy.ca": "Best Buy CA",
    "ebay.com": "eBay",
    "ebay.co.uk": "eBay UK",
    "newegg.com": "Newegg",
    "bhphotovideo.com": "B&H Photo",
    "costco.com": "Costco",
    "argos.co.uk": "Argos",
    "currys.co.uk": "Currys",
    "johnlewis.com": "John Lewis",
    "flipkart.com": "Flipkart",
    "takealot.com": "Takealot",
    "jumia.com.ng": "Jumia",
    "jumia.co.ke": "Jumia",
    "jumia.com.et": "Jumia Ethiopia",
    "jiji.com.et": "Jiji Ethiopia",
    "qefira.com": "Qefira",
    "2merkato.com": "2merkato",
    "zemenexpress.com": "Zemen Express",
    "zemengebeya.com": "Zemen Gebeya",
    "ethiopiaonlinemarket.com": "Ethiopia Online Market",
    "seregelagebeya.com": "Seregela Gebeya",
    "awrastore.com": "Awra Store",
    "jabaaelectronics.com": "Jabaa Electronics",
    "pozzerelectronics.com": "Pozzer Electronics",
    "addissmart.com": "Addis Smart",
    "facebook.com": "Facebook Marketplace",
    "fb.com": "Facebook Marketplace",
    "m.facebook.com": "Facebook Marketplace",
    "t.me": "Telegram",
    "telegram.me": "Telegram",
    "telegram.org": "Telegram",
    "aliexpress.com": "AliExpress",
    "noon.com": "Noon",
  };
  if (map[host]) return map[host];
  const brand = host.split(".")[0];
  return brand ? titleCase(brand) : "Online store";
}

export function normalizeListing(item, region, query) {
  const price = parsePrice(item.price ?? item.extracted_price ?? item.amount);
  const listPrice = parsePrice(item.listPrice ?? item.old_price ?? item.wasPrice);
  const currency = detectCurrency(
    item.currency || item.price || item.priceFormatted,
    item.currencyCode || region.currency,
  );
  const title = cleanTitle(item.title || item.name || query, query);
  const rawUrl = sanitizeUrl(item.url || item.link || item.product_link);
  const domain =
    item.storeDomain ||
    hostOf(rawUrl) ||
    region.stores.find((store) => store.name === item.store)?.domain ||
    "";
  const searchUrl = sanitizeUrl(item.searchUrl) || storeSearchUrl(domain, title || query);
  const url = resolveListingUrl({
    url: rawUrl,
    searchUrl,
    storeDomain: domain,
    title: title || query,
    query,
  });
  if (!title || !url) return null;

  const images = uniqueUrls([
    ...(Array.isArray(item.images) ? item.images : []),
    item.thumbnail,
    item.thumbnailUrl,
    item.image,
  ]);
  const facts = inferProductFacts(title, item.description, item.snippet, item.priceFormatted);
  const resolved = mergeFacts(
    {
      price,
      specs: asStringMap(item.specs),
      color: cleanDescription(item.color),
      condition: item.condition || parseLooseCondition(item.second_hand_condition) || null,
    },
    facts,
  );
  const features = asStringList(item.features || item.extensions);
  const stock = normalizeStock(item.stock || item.availability || item.delivery);
  const listedPrice = plausiblePrice(resolved.price, title);

  return {
    id: item.id || hashId(canonicalProductKey(url) || url),
    store: item.store || storeNameFromHost(hostOf(rawUrl || url), region.stores),
    storeDomain: hostOf(domain ? `https://${String(domain).replace(/^https?:\/\//, "")}` : rawUrl || url),
    title,
    titleFull: cleanTitle(item.titleFull || item.title || title, query),
    description: cleanDescription(item.description || item.snippet),
    snippet: cleanDescription(item.snippet) || null,
    brand: cleanDescription(item.brand),
    model: cleanDescription(item.model),
    sku: cleanDescription(item.sku),
    gtin: cleanDescription(item.gtin),
    mpn: cleanDescription(item.mpn),
    color: resolved.color,
    category: cleanDescription(item.category),
    seller: cleanDescription(item.seller),
    sellerUrl: sanitizeUrl(item.sellerUrl),
    price: listedPrice,
    listPrice,
    currency,
    priceFormatted: listedPrice == null ? null : formatMoney(listedPrice, currency, region.locale),
    listPriceFormatted: listPrice == null ? null : formatMoney(listPrice, currency, region.locale),
    stock,
    availabilityRaw: cleanDescription(item.availabilityRaw) || null,
    url,
    searchUrl,
    thumbnail: images[0] || null,
    images,
    rating: typeof item.rating === "number" ? item.rating : Number.parseFloat(item.rating) || null,
    reviews: typeof item.reviews === "number" ? item.reviews : intOrNull(item.reviews),
    condition: resolved.condition || "New",
    source: item.source || "web",
    shipping: cleanDescription(item.shipping || item.delivery),
    warranty: cleanDescription(item.warranty),
    weight: cleanDescription(item.weight),
    dimensions: cleanDescription(item.dimensions),
    features,
    specs: resolved.specs || {},
    fetchedFrom: sanitizeUrl(item.fetchedFrom) || url,
    extras: asStringMap(item.extras),
  };
}

function uniqueUrls(values) {
  const out = [];
  for (const value of values) {
    const url = sanitizeUrl(value);
    if (url && !out.includes(url)) out.push(url);
  }
  return out;
}

function asStringList(value) {
  if (!value) return [];
  const list = Array.isArray(value) ? value : [value];
  return list
    .map((item) => cleanDescription(typeof item === "string" ? item : item?.value || item?.text || item?.name))
    .filter(Boolean)
    .slice(0, 12);
}

function asStringMap(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out = {};
  for (const [key, raw] of Object.entries(value)) {
    const text = cleanDescription(raw);
    if (key && text) out[key] = text;
  }
  return out;
}

function parseLooseCondition(value) {
  if (!value) return null;
  const text = String(value);
  if (/refurb/i.test(text)) return "Refurbished";
  if (/used|pre-?owned|second/i.test(text)) return "Used";
  if (/new/i.test(text)) return "New";
  return text;
}

function intOrNull(value) {
  const n = Number.parseInt(String(value ?? "").replace(/[^\d]/g, ""), 10);
  return Number.isFinite(n) ? n : null;
}

export function dedupeAndSort(listings) {
  const seen = new Set();
  const unique = [];

  for (const item of listings) {
    if (!item) continue;
    const key = canonicalProductKey(item.url) || item.url || item.id;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(item);
  }

  unique.sort((a, b) => {
    if (a.price == null && b.price == null) return a.store.localeCompare(b.store);
    if (a.price == null) return 1;
    if (b.price == null) return -1;
    if (a.stock === "out_of_stock" && b.stock !== "out_of_stock") return 1;
    if (b.stock === "out_of_stock" && a.stock !== "out_of_stock") return -1;
    return a.price - b.price;
  });

  return unique;
}

export function summarize(results, region) {
  const priced = results.filter((item) => item.price != null && item.stock !== "out_of_stock");
  const lowest = priced[0] || null;
  const highest = priced.length ? priced[priced.length - 1] : null;
  const savings =
    lowest && highest ? roundMoney(highest.price - lowest.price) : 0;

  return {
    count: results.length,
    pricedCount: priced.length,
    lowest: lowest
      ? { store: lowest.store, price: lowest.price, formatted: lowest.priceFormatted }
      : null,
    highest: highest
      ? { store: highest.store, price: highest.price, formatted: highest.priceFormatted }
      : null,
    savings,
    savingsFormatted: formatMoney(savings, region.currency, region.locale),
    currency: region.currency,
  };
}



export function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function titleCase(value) {
  return String(value)
    .split(/\s+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function hashId(value) {
  let hash = 2166136261;
  for (const char of String(value)) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return `p_${(hash >>> 0).toString(16)}`;
}

export function roundMoney(value) {
  return Math.round(value * 100) / 100;
}

export function seededRng(seedText) {
  let seed = 2166136261;
  for (const char of String(seedText)) {
    seed ^= char.charCodeAt(0);
    seed = Math.imul(seed, 16777619);
  }
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
