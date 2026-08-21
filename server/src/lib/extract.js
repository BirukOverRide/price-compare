import * as cheerio from "cheerio";
import { canonicalProductKey, isProductPageUrl, sanitizeUrl } from "./links.js";
import { detectCurrency, normalizeStock, parsePrice } from "./normalize.js";

export function extractProduct(html, pageUrl, fallbackCurrency = "USD") {
  const $ = cheerio.load(html || "");
  const jsonLd = extractJsonLd($);
  const offer = pickOffer(jsonLd);
  const title =
    firstText(
      offer.name,
      attr($, 'meta[property="og:title"]', "content"),
      attr($, 'meta[name="twitter:title"]', "content"),
      $("h1").first().text(),
      $('[itemprop="name"]').first().text(),
      $("title").text(),
    );

  const description = firstText(
    offer.description,
    attr($, 'meta[property="og:description"]', "content"),
    attr($, 'meta[name="description"]', "content"),
    attr($, 'meta[name="twitter:description"]', "content"),
    $('[itemprop="description"]').first().text(),
    $("#productDescription, #feature-bullets, .product-description").first().text(),
  );

  const price =
    parsePrice(offer.price) ||
    parsePrice(attr($, 'meta[property="product:price:amount"]', "content")) ||
    parsePrice(attr($, 'meta[itemprop="price"]', "content")) ||
    parsePrice(attr($, 'meta[property="og:price:amount"]', "content")) ||
    parseEmbeddedPrice(html);

  const listPrice =
    parsePrice(offer.listPrice) ||
    parsePrice(offer.highPrice) ||
    parseEmbeddedListPrice(html);

  const currency =
    offer.currency ||
    detectCurrency(attr($, 'meta[property="product:price:currency"]', "content"), "") ||
    detectCurrency(attr($, 'meta[itemprop="priceCurrency"]', "content"), "") ||
    fallbackCurrency;

  const availabilityRaw =
    offer.availability ||
    attr($, 'link[itemprop="availability"]', "href") ||
    $('[itemprop="availability"]').attr("content") ||
    $('[itemprop="availability"]').text() ||
    "";

  const images = collectImages($, offer, pageUrl, html);
  const features = collectFeatures($, offer);
  const specs = {
    ...offer.specs,
    ...tableSpecs($),
  };

  const rating =
    numberOrNull(offer.rating) ||
    numberOrNull(attr($, 'meta[itemprop="ratingValue"]', "content")) ||
    numberOrNull($('[itemprop="ratingValue"]').first().text());

  const reviews =
    intOrNull(offer.reviewCount) ||
    intOrNull(attr($, 'meta[itemprop="reviewCount"]', "content")) ||
    intOrNull($('[itemprop="reviewCount"]').first().text());

  const result = compact({
    title,
    titleFull: title,
    description,
    price,
    listPrice,
    currency,
    stock: normalizeStock(availabilityRaw),
    availabilityRaw: cleanOneLine(availabilityRaw),
    thumbnail: images[0] || null,
    images,
    rating,
    reviews,
    brand: offer.brand || firstText($('[itemprop="brand"]').first().text()),
    model: offer.model || firstText($('[itemprop="model"]').first().text()),
    sku: offer.sku || firstText($('[itemprop="sku"]').first().text()),
    gtin: offer.gtin || firstText($('[itemprop="gtin13"], [itemprop="gtin"]').first().text()),
    mpn: offer.mpn || firstText($('[itemprop="mpn"]').first().text()),
    color: offer.color || firstText($('[itemprop="color"]').first().text()),
    category: offer.category || firstText(attr($, 'meta[property="product:category"]', "content")),
    condition: offer.condition || parseCondition($('[itemprop="itemCondition"]').attr("href") || ""),
    seller: offer.seller || firstText($('[itemprop="seller"]').first().text()),
    sellerUrl: offer.sellerUrl || null,
    weight: offer.weight,
    dimensions: offer.dimensions,
    features,
    specs,
    url: pageUrl,
    fetchedFrom: pageUrl,
  });
  return {
    ...result,
    relatedUrls: extractProductLinks(html, pageUrl),
  };
}

export function extractProductLinks(html, pageUrl) {
  const found = [];
  const seen = new Set();
  const patterns = [
    /https?:\/\/(?:www\.)?amazon\.[a-z.]+\/(?:[^"'<\s]*?\/)?(?:dp|gp\/product)\/[A-Z0-9]{10}/gi,
    /\/(?:dp|gp\/product)\/[A-Z0-9]{10}/gi,
    /https?:\/\/(?:www\.)?walmart\.[a-z.]+\/ip\/[^"'<\s]+\/\d+/gi,
    /\/ip\/[A-Za-z0-9%-]+\/\d{5,}/gi,
    /https?:\/\/(?:www\.)?target\.com\/p\/[^"'<\s]+\/-\/A-\d+/gi,
    /\/p\/[A-Za-z0-9-]+\/-\/A-\d+/gi,
    /https?:\/\/(?:www\.)?ebay\.[a-z.]+\/itm\/\d{9,}/gi,
    /\/itm\/\d{9,}/gi,
    /https?:\/\/(?:www\.)?bestbuy\.com\/product\/[^"'<\s]+\/[A-Z0-9]+/gi,
    /https?:\/\/(?:www\.)?bhphotovideo\.com\/c\/product\/\d+/gi,
    /https?:\/\/(?:www\.)?newegg\.com\/p\/[A-Z0-9-]+/gi,
    /https?:\/\/www\.jumia\.com\.et\/[a-z0-9-]+(?:\.html)?/gi,
    /https?:\/\/jiji\.com\.et\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+\.html/gi,
    /\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+\.html/gi,
    /https?:\/\/(?:www\.)?qefira\.com\/[a-z0-9-]+/gi,
  ];

  for (const pattern of patterns) {
    for (const match of String(html || "").matchAll(pattern)) {
      const url = sanitizeUrl(match[0], pageUrl);
      const key = canonicalProductKey(url);
      if (!url || !key || seen.has(key) || !isProductPageUrl(url)) continue;
      seen.add(key);
      found.push(url);
      if (found.length >= 24) return found;
    }
  }
  return found;
}

function extractJsonLd($) {
  const blobs = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    const raw = $(el).contents().text() || $(el).text();
    if (!raw) return;
    try {
      blobs.push(JSON.parse(raw));
    } catch {
      const pieces = raw
        .replace(/^\s*\/\/.*$/gm, "")
        .split(/\n\s*(?=\{|\[)/)
        .map((chunk) => chunk.trim())
        .filter(Boolean);
      for (const piece of pieces) {
        try {
          blobs.push(JSON.parse(piece));
        } catch {
          /* ignore broken retailer JSON-LD */
        }
      }
    }
  });
  return blobs;
}

function pickOffer(blobs) {
  const nodes = [];
  for (const blob of blobs) walk(blob, nodes);

  const product = nodes.find((node) => hasType(node, "Product")) || {};
  const offerNode = firstOffer(product.offers) || nodes.find((node) => hasType(node, "Offer")) || {};
  const aggregate =
    (hasType(firstOffer(product.offers), "AggregateOffer") && firstOffer(product.offers)) ||
    nodes.find((node) => hasType(node, "AggregateOffer")) ||
    {};

  const price =
    offerNode.price ||
    offerNode.lowPrice ||
    aggregate.lowPrice ||
    product.price ||
    nested(offerNode, ["priceSpecification", "price"]);

  const listPrice =
    offerNode.highPrice ||
    aggregate.highPrice ||
    nested(offerNode, ["priceSpecification", "valueAddedTaxIncluded"]) ||
    product.offers?.highPrice;

  const currency =
    offerNode.priceCurrency ||
    aggregate.priceCurrency ||
    nested(offerNode, ["priceSpecification", "priceCurrency"]);

  return compact({
    name: asText(product.name || offerNode.name),
    description: asText(product.description || offerNode.description),
    price,
    listPrice,
    highPrice: aggregate.highPrice || offerNode.highPrice,
    lowPrice: aggregate.lowPrice || offerNode.lowPrice,
    currency,
    availability: String(offerNode.availability || aggregate.availability || ""),
    image: firstImage(product.image || offerNode.image),
    images: flattenImages(product.image),
    rating: numberOrNull(nested(product, ["aggregateRating", "ratingValue"])),
    reviewCount: intOrNull(nested(product, ["aggregateRating", "reviewCount"])),
    brand: brandOf(product.brand),
    model: asText(product.model),
    sku: asText(product.sku || product.productID),
    gtin: asText(product.gtin13 || product.gtin12 || product.gtin8 || product.gtin14 || product.gtin || product.isbn),
    mpn: asText(product.mpn),
    color: asText(product.color),
    category: asText(product.category),
    condition: parseCondition(offerNode.itemCondition || product.itemCondition),
    seller: sellerName(offerNode.seller),
    sellerUrl: sellerUrl(offerNode.seller),
    weight: measureOf(product.weight),
    dimensions: dimensionsOf(product),
    specs: specsFrom(product),
    features: Array.isArray(product.feature) ? product.feature.map(asText).filter(Boolean) : [],
  });
}

function collectImages($, offer, pageUrl, html = "") {
  const out = [];
  const push = (value) => {
    if (!value) return;
    if (Array.isArray(value)) {
      value.forEach(push);
      return;
    }
    if (typeof value === "object") {
      push(value.url || value.contentUrl || value.src);
      return;
    }
    const cleaned = String(value)
      .trim()
      .replace(/\\u0026/g, "&")
      .replace(/\\u002F/gi, "/");
    const url = sanitizeUrl(cleaned, pageUrl);
    if (!url || out.includes(url)) return;
    if (/\.(svg|gif)(\?|$)/i.test(url) && !/walmart|target|amazon/i.test(url)) return;
    if (/pixel|1x1|spacer|sprite|favicon|logo/i.test(url)) return;
    out.push(url);
  };

  push(offer.images);
  push(offer.image);
  $('meta[property="og:image"], meta[name="twitter:image"], meta[itemprop="image"]').each((_, el) => {
    push($(el).attr("content"));
  });
  $('img[itemprop="image"], img#landingImage, img[data-old-hires], img[data-zoom-image]').each((_, el) => {
    push($(el).attr("data-old-hires") || $(el).attr("data-zoom-image") || $(el).attr("src"));
  });

  const patterns = [
    /"hiRes"\s*:\s*"(https:[^"]+)"/g,
    /data-old-hires="(https:[^"]+)"/g,
    /"large"\s*:\s*"(https:\/\/m\.media-amazon\.com[^"]+)"/g,
    /"(?:heroImage|primaryImageUrl|imageUrl)"\s*:\s*"(https:[^"]+\.(?:jpg|jpeg|png|webp)[^"]*)"/gi,
  ];
  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(html))) push(match[1]);
  }
  return out.slice(0, 10);
}

function collectFeatures($, offer) {
  const features = [...(offer.features || [])];
  const selectors = [
    "#feature-bullets li span.a-list-item",
    "#feature-bullets li",
    "[data-testid='product-highlights'] li",
    ".product-features li",
    "ul.product-bullets li",
    ".prod-FeatureList li",
  ];
  for (const selector of selectors) {
    $(selector).each((_, el) => {
      const text = cleanOneLine($(el).text());
      if (text && text.length > 8 && text.length < 240 && !features.includes(text)) {
        features.push(text);
      }
    });
    if (features.length >= 8) break;
  }
  return features.slice(0, 10);
}

function tableSpecs($) {
  const specs = {};
  const rows = [
    ...$("#productDetails_techSpec_section_1 tr, #productDetails_detailBullets_sections1 tr").toArray(),
    ...$("table.prodDetTable tr, table#productDetails_techSpec_section_1 tr").toArray(),
    ...$("dl").toArray().flatMap((dl) => {
      const pairs = [];
      const kids = $(dl).children("dt, dd").toArray();
      for (let i = 0; i < kids.length - 1; i += 1) {
        if (kids[i].tagName === "dt" && kids[i + 1].tagName === "dd") {
          pairs.push([$(kids[i]).text(), $(kids[i + 1]).text()]);
        }
      }
      return pairs;
    }),
  ];

  for (const row of rows) {
    let key;
    let value;
    if (Array.isArray(row)) {
      [key, value] = row;
    } else {
      key = $(row).find("th, td:first-child").first().text();
      value = $(row).find("td:last-child").last().text();
    }
    key = cleanOneLine(key);
    value = cleanOneLine(value);
    if (key && value && key.length < 48 && value.length < 160 && key !== value) {
      specs[key] = value;
    }
    if (Object.keys(specs).length >= 16) break;
  }
  return specs;
}

function walk(node, acc) {
  if (!node) return;
  if (Array.isArray(node)) {
    node.forEach((item) => walk(item, acc));
    return;
  }
  if (typeof node !== "object") return;
  acc.push(node);
  if (node["@graph"]) walk(node["@graph"], acc);
  if (node.offers) walk(node.offers, acc);
}

function hasType(node, type) {
  if (!node) return false;
  const value = node["@type"];
  const types = Array.isArray(value) ? value : [value];
  return types.some((item) => String(item || "").toLowerCase().includes(String(type).toLowerCase()));
}

function firstOffer(offers) {
  if (!offers) return null;
  if (Array.isArray(offers)) return offers[0];
  return offers;
}

function firstImage(image) {
  if (!image) return null;
  if (typeof image === "string") return image;
  if (Array.isArray(image)) return firstImage(image[0]);
  return image.url || image.contentUrl || null;
}

function flattenImages(image) {
  if (!image) return [];
  if (typeof image === "string") return [image];
  if (Array.isArray(image)) return image.flatMap(flattenImages);
  return flattenImages(image.url || image.contentUrl);
}

function brandOf(brand) {
  if (!brand) return null;
  if (typeof brand === "string") return brand;
  if (Array.isArray(brand)) return brandOf(brand[0]);
  return brand.name || brand.legalName || null;
}

function sellerName(seller) {
  if (!seller) return null;
  if (typeof seller === "string") return seller;
  if (Array.isArray(seller)) return sellerName(seller[0]);
  return seller.name || null;
}

function sellerUrl(seller) {
  if (!seller || typeof seller !== "object") return null;
  return seller.url || seller["@id"] || null;
}

function measureOf(value) {
  if (!value) return null;
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value === "object") {
    const amount = value.value ?? value;
    const unit = value.unitText || value.unitCode || "";
    return cleanOneLine(`${amount} ${unit}`);
  }
  return null;
}

function dimensionsOf(product) {
  const parts = [product.width, product.height, product.depth]
    .map(measureOf)
    .filter(Boolean);
  return parts.length ? parts.join(" × ") : measureOf(product.size);
}

function specsFrom(product) {
  const specs = {};
  const props = product.additionalProperty || product.additionalProperties || [];
  const list = Array.isArray(props) ? props : [props];
  for (const prop of list) {
    if (prop?.name && prop?.value != null) specs[String(prop.name)] = String(prop.value);
  }
  return specs;
}

function parseCondition(value) {
  const text = String(value || "");
  if (/refurb/i.test(text)) return "Refurbished";
  if (/used/i.test(text)) return "Used";
  if (/new/i.test(text)) return "New";
  return text.replace(/^.*\//, "") || null;
}

function parseEmbeddedPrice(html) {
  const patterns = [
    /"priceAmount"\s*:\s*"?(\d+(?:\.\d{1,2})?)"?/i,
    /"currentPrice"\s*:\s*\{\s*"price"\s*:\s*"?(\d+(?:\.\d{1,2})?)"?/i,
    /"currentPrice"\s*:\s*"?(\d+(?:\.\d{1,2})?)"?/i,
    /"offerPrice"\s*:\s*"?(\d+(?:\.\d{1,2})?)"?/i,
    /"priceInfo"\s*:[^}]{0,120}"currentPrice"\s*:\s*"?(\d+(?:\.\d{1,2})?)"?/i,
    /"price"\s*:\s*"(\d+(?:\.\d{1,2})?)"/i,
    /"value"\s*:\s*(\d{3,9})/i,
    /data-price="(\d+(?:\.\d{1,2})?)"/i,
    /(?:ETB|Br|Birr)\s*([0-9]{1,3}(?:,[0-9]{3})+|[0-9]{4,9})/i,
  ];
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (!match) continue;
    const price = parsePrice(match[1]);
    if (price && price >= 5) return price;
  }
  return null;
}

function parseEmbeddedListPrice(html) {
  const match = html.match(/"listPrice"\s*:\s*"?(\d+(?:\.\d{1,2})?)"?/i);
  return match ? parsePrice(match[1]) : null;
}

function nested(obj, path) {
  return path.reduce((acc, key) => (acc && acc[key] != null ? acc[key] : null), obj);
}

function attr($, selector, name) {
  return $(selector).attr(name) || "";
}

function asText(value) {
  if (value == null) return "";
  if (typeof value === "string") return cleanOneLine(value);
  if (typeof value === "number") return String(value);
  if (Array.isArray(value)) return asText(value[0]);
  return asText(value.name || value.text || value.value || "");
}

function firstText(...values) {
  for (const value of values) {
    const text = cleanMultiline(value);
    if (text) return text;
  }
  return "";
}

function cleanOneLine(value) {
  return String(value || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanMultiline(value) {
  return String(value || "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]+/g, " ")
    .trim();
}

function numberOrNull(value) {
  const n = Number.parseFloat(String(value ?? "").replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

function intOrNull(value) {
  const n = Number.parseInt(String(value ?? "").replace(/[^\d]/g, ""), 10);
  return Number.isFinite(n) ? n : null;
}

function compact(obj) {
  const out = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value == null || value === "") continue;
    if (Array.isArray(value) && value.length === 0) continue;
    if (typeof value === "object" && !Array.isArray(value) && Object.keys(value).length === 0) continue;
    out[key] = value;
  }
  return out;
}
