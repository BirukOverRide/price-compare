import { parsePrice } from "./normalize.js";
import { sanitizeUrl } from "./links.js";
import { classifyMatch } from "./match.js";

export function extractJijiAdLinks(html, base = "https://jiji.com.et") {
  const byUrl = new Map();
  const text = String(html || "");

  const add = (rawUrl, extra = {}) => {
    const url = sanitizeUrl(rawUrl, base);
    if (!url || !isJijiAdUrl(url)) return;
    const prev = byUrl.get(url) || { url, title: titleFromJijiPath(url), price: null };
    if (extra.title && String(extra.title).length > String(prev.title || "").length) {
      prev.title = extra.title;
    }
    if (extra.price != null) prev.price = extra.price;
    if (extra.thumbnail) prev.thumbnail = extra.thumbnail;
    byUrl.set(url, prev);
  };

  const hrefPattern = /href="(\/[^"?]+\/[^"?]+\/[^"?]+\.html)(?:\?[^"]*)?"/gi;
  let match;
  while ((match = hrefPattern.exec(text))) {
    add(match[1], { price: priceNear(text, match.index) });
  }

  for (const item of text.matchAll(/https?:\/\/(?:www\.)?jiji\.com\.et\/[^"'\s<>\\]+\.html/gi)) {
    const around = text.slice(Math.max(0, item.index - 500), item.index + 500);
    const title = around.match(/"title"\s*:\s*"([^"]{6,160})"/)?.[1];
    const price =
      parsePrice(around.match(/"value"\s*:\s*(\d{3,9})/)?.[1]) ||
      parsePrice(around.match(/"price"\s*:\s*"?(\d{3,9})"?/)?.[1]) ||
      parseEthiopiaPrice(around);
    add(item[0], { title, price });
  }

  return [...byUrl.values()];
}

export function extractWooProductLinks(html, base) {
  const found = [];
  const seen = new Set();
  const text = String(html || "");
  const pattern = /href="([^"]*\/product\/[a-z0-9][a-z0-9-]{2,}\/?)"/gi;
  let match;
  while ((match = pattern.exec(text))) {
    const url = sanitizeUrl(match[1], base);
    if (!url || seen.has(url) || !isWooProductUrl(url)) continue;
    seen.add(url);
    found.push({
      url,
      title: titleFromPath(url),
      price: priceNear(text, match.index),
    });
  }
  return found;
}

export function priceNear(html, index, radius = 420) {
  const start = Math.max(0, Number(index || 0) - 80);
  return parseEthiopiaPrice(String(html || "").slice(start, start + radius + 80));
}

function looksLikePhoneNumber(value) {
  const digits = String(value || "").replace(/,/g, "");
  return /^0[79]\d{8}$/.test(digits) || /^251[79]\d{8}$/.test(digits);
}

export function parseEthiopiaPrice(text) {
  const raw = String(text || "");
  // Number-before-marker ("65,000 Birr") is tried first: it's a much stronger price
  // signal than marker-before-number, which can false-match a phone number that
  // happens to follow the currency word (e.g. "PRICE - 65,000 Birr 0913979900").
  const candidates = [
    ...raw.matchAll(/([0-9]{1,3}(?:,[0-9]{3})+|[0-9]{4,9})\s*(?:ETB|Br|Birr|ብር)/gi),
    ...raw.matchAll(/(?:ETB|Br|Birr|ብር)\s*([0-9]{1,3}(?:,[0-9]{3})+|[0-9]{3,10})/gi),
  ];
  for (const candidate of candidates) {
    if (looksLikePhoneNumber(candidate[1])) continue;
    return parsePrice(candidate[1]);
  }
  const jsonMatch =
    raw.match(/"price(?:Amount|Value)?"\s*:\s*"?(\d{3,9})"?/i) ||
    raw.match(/data-price="(\d{3,9})"/i) ||
    raw.match(/class="[^"]*price[^"]*"[^>]*>\s*(?:ETB|Br)?\s*([0-9,]{3,})/i);
  if (jsonMatch && !looksLikePhoneNumber(jsonMatch[1])) return parsePrice(jsonMatch[1]);
  const thousands = raw.match(/\b([0-9]{1,3}(?:,[0-9]{3}){1,2})\b/);
  if (thousands && !looksLikePhoneNumber(thousands[1])) return parsePrice(thousands[1]);
  return null;
}

export function isJijiAdUrl(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    if (host !== "jiji.com.et") return false;
    const parts = url.pathname.split("/").filter(Boolean);
    return parts.length >= 3 && /\.html$/i.test(parts[parts.length - 1]);
  } catch {
    return false;
  }
}

export function titleFromJijiPath(value) {
  try {
    const last = new URL(value).pathname.split("/").filter(Boolean).pop() || "";
    const slug = last.replace(/\.html$/i, "").replace(/-[a-zA-Z0-9]{8,}$/g, "");
    return slug
      .split("-")
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");
  } catch {
    return "";
  }
}

export function extractTelegramPostLinks(html) {
  const found = [];
  const seen = new Set();
  const text = String(html || "");
  for (const match of text.matchAll(/https?:\/\/t\.me\/([A-Za-z0-9_]+)\/(\d+)/gi)) {
    const handle = match[1];
    const url = `https://t.me/${handle}/${match[2]}`;
    if (seen.has(url) || /joinchat|addstickers|share/i.test(handle)) continue;
    seen.add(url);
    const around = text.slice(Math.max(0, match.index - 180), match.index + 220);
    found.push({
      url,
      handle,
      title: cleanIndexedTitle(around) || `Telegram · @${handle}`,
      price: parseEthiopiaPrice(around),
    });
  }
  return found;
}

export function parseJijiListingPayload(json) {
  const ads = json?.adverts_list?.adverts;
  if (!Array.isArray(ads)) return [];
  return ads.map(mapJijiAdvert).filter(Boolean);
}

function mapJijiAdvert(ad) {
  const raw = String(ad?.url || "");
  const url = sanitizeUrl(raw.startsWith("http") ? raw : `https://jiji.com.et${raw.startsWith("/") ? raw : `/${raw}`}`);
  if (!url || !isJijiAdUrl(url)) return null;
  const title = String(ad?.title || "").trim();
  if (!title) return null;
  const price = Number(ad?.price_obj?.value);
  const image = sanitizeUrl(ad?.image_obj?.url || ad?.images?.[0]?.url) || null;
  return {
    url,
    title,
    price: Number.isFinite(price) && price > 0 ? price : parseEthiopiaPrice(ad?.price_title || ""),
    thumbnail: image,
    description: String(ad?.short_description || ad?.details || title).slice(0, 280),
    city: ad?.region_item_text || ad?.region || "Addis Ababa",
  };
}

export function extractTelegramPosts(html, handle) {
  const cleanHandle = String(handle || "").replace(/^@/, "");
  const blocks = String(html || "").split(/class="tgme_widget_message[\s"]/);
  const posts = [];
  const seen = new Set();
  for (const block of blocks.slice(1)) {
    const dataPost = block.match(/data-post="([^"]+)"/);
    const href = block.match(new RegExp(`href="(https://t\\.me/${cleanHandle}/\\d+)`, "i"));
    const ref = dataPost?.[1] || "";
    const id = (ref.split("/")[1] || href?.[1]?.split("/").pop() || "").replace(/\D/g, "");
    if (!id) continue;
    const url = `https://t.me/${cleanHandle}/${id}`;
    if (seen.has(url)) continue;
    seen.add(url);
    const rawBits = [...block.matchAll(/class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/g)];
    const text = rawBits.map((match) => stripTags(match[1])).filter(Boolean).join("\n") || stripTags(block).slice(0, 800);
    const image =
      block.match(/background-image:url\('([^']+)'\)/)?.[1] ||
      block.match(/<img[^>]+src="([^"]+)"/)?.[1] ||
      null;
    posts.push({
      url,
      title: firstLine(text),
      text,
      price: parseTelegramPrice(text),
      currency: "ETB",
      thumbnail: image,
    });
  }
  return posts;
}

export function bestTelegramMatch(post, query) {
  const text = String(post?.text || post?.title || "");
  const lines = text
    .split(/\n|•|🔸|🔹|\||(?=\biphone\b)/i)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length > 4);
  let best = { tier: "none", title: post?.title || "", price: post?.price ?? parseTelegramPrice(text), score: -1 };
  const consider = (raw) => {
    if (!raw) return;
    const match = classifyMatch(raw, query);
    if (match.tier === "none") return;
    const score = Number(match.score || 0) + (match.tier === "exact" ? 50 : 0);
    if (score <= best.score) return;
    best = {
      tier: match.tier,
      title: raw.slice(0, 140),
      price: parseTelegramPrice(raw) ?? (match.tier === "exact" ? null : post?.price ?? parseTelegramPrice(text)),
      score,
    };
  };
  for (const line of lines) consider(line);
  consider(text.slice(0, 700));
  return best;
}

export function isTelegramPostUrl(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    if (host !== "t.me" && host !== "telegram.me") return false;
    return /^\/[A-Za-z0-9_]+\/\d+\/?$/.test(url.pathname);
  } catch {
    return false;
  }
}

export function isFacebookMarketplaceItemUrl(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    if (!host.endsWith("facebook.com") && host !== "fb.com") return false;
    return /\/marketplace\/item\/\d{8,}/.test(url.pathname);
  } catch {
    return false;
  }
}

export function extractFacebookMarketplaceSearch(html) {
  const text = String(html || "");
  const seen = new Set();
  const items = [];

  const add = (id, title, amount, snippet) => {
    const cleanId = String(id || "").replace(/\D/g, "");
    if (cleanId.length < 8 || seen.has(cleanId) || cleanId === "105822396124729") return;
    const cleanTitle = cleanFacebookTitle(title || "");
    if (!cleanTitle) return;
    seen.add(cleanId);
    const price = Number(String(amount || "").replace(/,/g, ""));
    items.push({
      id: cleanId,
      url: `https://www.facebook.com/marketplace/item/${cleanId}`,
      title: cleanTitle,
      snippet: snippet || "",
      price: Number.isFinite(price) && price > 0 ? price : parseFacebookPrice(snippet || ""),
    });
  };

  const titles = [...text.matchAll(/marketplace_listing_title":"((?:\\.|[^"\\])*)"/g)].map((match) =>
    unescapeJson(match[1]),
  );
  const prices = [...text.matchAll(/"listing_price":\{[^}]*"formatted_amount":"([^"]+)"[^}]*"amount":"([^"]+)"/g)];
  const ids = [...text.matchAll(/GroupCommerceProductItem","id":"(\d{8,})"/g)].map((match) => match[1]);
  const count = Math.min(titles.length, prices.length, ids.length);
  for (let index = 0; index < count; index += 1) {
    add(ids[index], titles[index], prices[index][2], prices[index][1]);
  }

  for (const match of text.matchAll(/marketplace\/item\/(\d{8,})/gi)) {
    if (seen.has(match[1])) continue;
    const before = text.slice(Math.max(0, match.index - 700), match.index);
    const titleHits = [
      ...before.matchAll(/marketplace_listing_title":"((?:\\.|[^"\\])*)"/g),
      ...before.matchAll(/"(?:full_)?title":"((?:\\.|[^"\\]){6,160})"/g),
    ];
    const title = unescapeJson(titleHits.at(-1)?.[1] || "");
    const priceMatch = listingPriceNear(before);
    add(match[1], title, priceMatch?.amount, priceMatch?.formatted);
  }

  return items;
}

function listingPriceNear(text) {
  const match =
    String(text || "").match(
      /"listing_price":\{[^}]*"formatted_amount":"([^"]+)"[^}]*"amount":"([^"]+)"/,
    ) || String(text || "").match(/"formatted_amount":"([^"]+)"[^]{0,180}?"amount":"([^"]+)"/);
  return match ? { formatted: match[1], amount: match[2] } : null;
}

export function extractFacebookMarketplaceItems(html) {
  const byId = new Map();

  const add = (id, title = "", snippet = "") => {
    const cleanId = String(id || "").replace(/\D/g, "");
    if (cleanId.length < 8) return;
    const prev = byId.get(cleanId) || {
      id: cleanId,
      url: `https://www.facebook.com/marketplace/item/${cleanId}`,
      title: "",
      snippet: "",
    };
    if (title && title.length > prev.title.length) prev.title = cleanFacebookTitle(title);
    if (snippet && snippet.length > prev.snippet.length) prev.snippet = snippet;
    byId.set(cleanId, prev);
  };

  const text = String(html || "");
  for (const match of text.matchAll(/facebook\.com\/marketplace\/item\/(\d{8,})/gi)) {
    add(match[1]);
  }

  for (const key of ["full_title", "title"]) {
    const marker = `${key}:"`;
    let from = 0;
    while ((from = text.indexOf(marker, from)) !== -1) {
      const start = from + marker.length;
      const end = text.indexOf('"', start);
      if (end === -1) break;
      const title = text.slice(start, end);
      const nearby = text.slice(from, from + 700);
      const id = nearby.match(/marketplace\/item\/(\d{8,})/)?.[1];
      if (id && title.length >= 6) add(id, unescapeJson(title));
      from = end + 1;
    }
  }

  return [...byId.values()];
}

export function extractIndexedShopLinks(html) {
  const found = [];
  const seen = new Set();
  const text = String(html || "");

  const add = (raw, title = "") => {
    const cleaned = sanitizeUrl(
      unescapeJson(raw)
        .replace(/&amp;/gi, "&")
        .replace(/[),.;]+$/g, ""),
    );
    const url = stripTracking(cleaned);
    if (!url || seen.has(url) || !isEthiopiaShopProductUrl(url)) return;
    seen.add(url);
    found.push({
      url,
      title: cleanIndexedTitle(title) || titleFromPath(url),
    });
  };

  let from = 0;
  const titleMarker = 'title:"';
  while ((from = text.indexOf(titleMarker, from)) !== -1) {
    const start = from + titleMarker.length;
    const end = text.indexOf('"', start);
    if (end === -1) break;
    const title = text.slice(start, end);
    const nearby = text.slice(end, end + 800);
    const urlMatch = nearby.match(/url:"([^"]+)"/);
    if (urlMatch) add(urlMatch[1], unescapeJson(title));
    from = end + 1;
  }

  for (const href of text.matchAll(/https?:\/\/(?:www\.)?(?:ashewa\.com\/product\/[^"\s<>\\]+|engocha\.com\/classifieds\/\d+[^"\s<>\\]*|qefira\.com\/listings\/[^"\s<>\\]+|awrastore\.com\/products\/[a-z0-9-]+|jumia\.com\.et\/[^"\s<>\\]+\.html|ethiopiaonlinemarket\.com\/product\/[a-z0-9-]+|jiji\.com\.et\/[^"\s<>\\]+\.html)/gi)) {
    add(href[0].replace(/[),.;]+$/, ""));
  }

  return found;
}

export function isEthiopiaShopProductUrl(value) {
  return (
    isAshewaProductUrl(value) ||
    isEngochaAdUrl(value) ||
    isQefiraListingUrl(value) ||
    isAwraProductUrl(value) ||
    isWooProductUrl(value) ||
    isJijiAdUrl(value)
  );
}

export function isAshewaProductUrl(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    if (host !== "ashewa.com") return false;
    return /\/product\/[a-z0-9-]+/i.test(url.pathname) && !/product-categor/i.test(url.pathname);
  } catch {
    return false;
  }
}

export function isEngochaAdUrl(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    if (host !== "engocha.com") return false;
    return /\/classifieds\/\d{3,}(?:-[a-z0-9-]+)?\/?$/i.test(url.pathname);
  } catch {
    return false;
  }
}

export function isQefiraListingUrl(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    if (host !== "qefira.com") return false;
    return /\/listings\/[a-z0-9-]+-\d{4,}\/?$/i.test(url.pathname);
  } catch {
    return false;
  }
}

export function isAwraProductUrl(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    if (host !== "awrastore.com") return false;
    return /\/products\/[a-z0-9][a-z0-9-]{2,}\/?$/i.test(url.pathname);
  } catch {
    return false;
  }
}

export function isWooProductUrl(value) {
  try {
    const url = new URL(value);
    const path = url.pathname;
    if (/\/product[-_]?(categor|tag|brand)/i.test(path)) return false;
    return /\/product\/[a-z0-9][a-z0-9-]{2,}\/?$/i.test(path);
  } catch {
    return false;
  }
}

export function parseFacebookPrice(text) {
  return parseEthiopiaPrice(decodeHtml(String(text || "")));
}

export function isEthiopiaMarketplaceText(text) {
  return /(addis|ethiopia|etb|birr|ብር|shewa|hawassa|dire\s*dawa|mekelle|adama|bahir\s*dar|yeka|bole|merkato)/i.test(
    String(text || ""),
  );
}

export function cleanFacebookTitle(title) {
  return decodeHtml(String(title || ""))
    .replace(/\s*\|\s*Facebook.*$/i, "")
    .replace(/\s*[-–]\s*(?:cell phones|electronics|mobile phones|cases?[^,]*)\s*[-–]\s*.*$/i, "")
    .replace(/\s*[-–]\s*Addis Ababa.*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

function unescapeJson(value) {
  return decodeHtml(
    String(value || "")
      .replace(/\\u([0-9a-f]{4})/gi, (_, hex) => String.fromCharCode(Number.parseInt(hex, 16)))
      .replace(/\\"/g, '"')
      .replace(/\\\//g, "/")
      .replace(/\\n/g, " ")
      .replace(/\\\\/g, "\\"),
  );
}

function decodeHtml(value) {
  return String(value || "")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#8211;|&ndash;/gi, "–")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(Number.parseInt(n, 16)));
}

function cleanIndexedTitle(title) {
  return decodeHtml(String(title || ""))
    .replace(/\s*[|\-–].*?(Ashewa|Engocha|Qefira|Jumia|Awra|Ethiopia Online).*$/i, "")
    .replace(/\s*Smartphone for sale.*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

function stripTracking(value) {
  try {
    const url = new URL(value);
    url.hash = "";
    url.search = "";
    return url.href;
  } catch {
    return value;
  }
}

function titleFromPath(value) {
  try {
    const last = new URL(value).pathname.split("/").filter(Boolean).pop() || "";
    return last
      .replace(/\.html$/i, "")
      .replace(/^\d{3,}-/, "")
      .replace(/-\d{4,}$/, "")
      .split("-")
      .filter((part) => part && !/^[a-f0-9]{8,}$/i.test(part))
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");
  } catch {
    return "";
  }
}

export function parseTelegramPrice(text) {
  const raw = String(text || "");
  const thousandK = raw.match(/([0-9]+(?:\.[0-9]+)?)\s*k\b/i);
  if (thousandK) {
    const value = Number(thousandK[1]) * 1000;
    if (value >= 1000) return parsePrice(value);
  }
  return parseEthiopiaPrice(raw);
}

function firstLine(text) {
  const line = String(text || "")
    .split(/\n|•|🔸|🔹/)
    .map((part) => part.replace(/\s+/g, " ").trim())
    .find((part) => part.length > 8);
  return (line || String(text || "").slice(0, 90)).slice(0, 120);
}

function stripTags(value) {
  return String(value || "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}
