import { extractPriceFromHtml } from "./productFacts.js";
import { isProductPageUrl, sanitizeUrl } from "./links.js";
import { decodeEntities } from "./links.js";

export function expandSearchQueries(query, { deep = false } = {}) {
  const q = String(query || "").replace(/\s+/g, " ").trim();
  if (!q) return [];
  const out = [q];
  const phone = /\b(iphone|galaxy|pixel|samsung)\b/i.test(q);
  const laptop = /\b(macbook|laptop)\b/i.test(q);
  if (!/\d{2,3}\s*gb|\b1\s*tb\b/i.test(q) && (phone || laptop)) {
    out.push(`${q} 128`, `${q} 256`);
    if (deep && phone) out.push(`${q} 512gb`);
  }
  if (!deep) return [...new Set(out)];
  if (/\biphone\s*1[0-9]\b/i.test(q)) {
    if (!/\b(pro|max|plus)\b/i.test(q)) out.push(`${q} pro`, `${q} plus`);
    else if (/\bpro\b/i.test(q) && !/\bmax\b/i.test(q)) out.push(`${q} max`);
  }
  if (/\b(galaxy|samsung)\b/i.test(q) && !/\b(ultra|plus|fe)\b/i.test(q)) {
    out.push(`${q} ultra`);
  }
  if (/\bmacbook\b/i.test(q) && !/\b(air|pro)\b/i.test(q)) {
    out.push(`${q} air`, `${q} pro`);
  }
  return [...new Set(out)];
}

export function extractListingCards(html, pageUrl) {
  const text = String(html || "");
  const found = [];
  const seen = new Set();

  const add = (rawUrl, title, price) => {
    const url = sanitizeUrl(rawUrl, pageUrl);
    if (!url || seen.has(url) || !isProductPageUrl(url)) return;
    seen.add(url);
    found.push({
      url,
      title: decodeEntities(String(title || "")).replace(/\s+/g, " ").trim(),
      price: price ?? extractPriceFromHtml(`${title || ""}`),
    });
  };

  for (const block of jsonLdBlocks(text)) {
    walkJsonLd(block, (node) => {
      const type = String(node["@type"] || "");
      if (!/Product|Offer/i.test(type)) return;
      const url = node.url || node["@id"] || node.offers?.url;
      const title = node.name || node.title;
      const price = Number(node.offers?.price || node.price || node.lowPrice);
      add(url, title, Number.isFinite(price) && price > 0 ? price : null);
    });
  }

  const card = /<a[^>]+href="([^"]+)"[^>]*>([\s\S]{0,400}?)<\/a>/gi;
  let match;
  while ((match = card.exec(text))) {
    const href = match[1];
    if (!/product|listing|item|classifieds|\.html/i.test(href)) continue;
    const inner = match[2].replace(/<[^>]+>/g, " ");
    const around = text.slice(Math.max(0, match.index - 80), match.index + 480);
    add(href, inner, extractPriceFromHtml(around));
  }

  return found.slice(0, 60);
}

function jsonLdBlocks(html) {
  const blocks = [];
  const pattern = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = pattern.exec(String(html || "")))) {
    try {
      blocks.push(JSON.parse(match[1]));
    } catch {
      /* ignore broken JSON-LD */
    }
  }
  return blocks;
}

function walkJsonLd(node, visit) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const item of node) walkJsonLd(item, visit);
    return;
  }
  visit(node);
  if (node.itemListElement) walkJsonLd(node.itemListElement, visit);
  if (node.offers) walkJsonLd(node.offers, visit);
}
