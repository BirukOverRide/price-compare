import { stockLabel } from "../api.js";

export function specChips(item) {
  const specs = item?.specs || {};
  const chips = [
    specs.storage,
    specs.ram,
    specs.screen,
    specs.color || item?.color,
    specs.battery,
    specs.variant,
  ];
  const condition = String(item?.condition || specs.condition || "");
  if (condition && !/^local listing$/i.test(condition) && !/^new$/i.test(condition)) {
    chips.push(condition);
  }
  return [...new Set(chips.filter((chip) => chip && String(chip).trim()))];
}

export function specRows(item) {
  const specs = item?.specs || {};
  const rows = [
    ["Storage", specs.storage],
    ["RAM", specs.ram],
    ["Screen", specs.screen],
    ["Color", specs.color || item?.color],
    ["Battery", specs.battery],
    ["Variant", specs.variant],
    ["Condition", item?.condition && !/^local listing$/i.test(item.condition) ? item.condition : specs.condition],
    ["Brand", item?.brand],
    ["Model", item?.model],
  ];
  return rows.filter(([, value]) => value != null && String(value).trim() !== "");
}

export function detailRows(item) {
  const rows = [
    ["Store", item.store],
    ["Store domain", item.storeDomain],
    ["Title", item.titleFull || item.title],
    ["Brand", item.brand],
    ["Model", item.model],
    ["SKU", item.sku],
    ["MPN", item.mpn],
    ["GTIN / barcode", item.gtin],
    ["Category", item.category],
    ["Color", item.color],
    ["Condition", item.condition],
    ["Stock", stockLabel(item.stock)],
    ["Availability note", item.availabilityRaw],
    ["Price", item.priceFormatted],
    ["List price", item.listPriceFormatted],
    ["Currency", item.currency],
    ["Original price", formatOriginal(item)],
    ["Rating", item.rating != null ? String(item.rating) : null],
    ["Reviews", item.reviews != null ? Intl.NumberFormat().format(item.reviews) : null],
    ["Seller", item.seller],
    ["Shipping", item.shipping],
    ["Warranty", item.warranty],
    ["Weight", item.weight],
    ["Dimensions", item.dimensions],
    ["Source", sourceLabel(item.source)],
    ["Fetched from", item.fetchedFrom],
    ["Product URL", item.url],
  ];

  if (item.specs) {
    for (const [key, value] of Object.entries(item.specs)) {
      rows.push([key, value]);
    }
  }
  if (item.extras) {
    for (const [key, value] of Object.entries(item.extras)) {
      rows.push([titleCase(key), value]);
    }
  }
  if (item.features?.length) {
    rows.push(["Highlights", item.features.join(" · ")]);
  }
  if (item.description) rows.push(["Description", item.description]);
  if (item.snippet && item.snippet !== item.description) {
    rows.push(["Search snippet", item.snippet]);
  }

  return rows.filter(([, value]) => value != null && String(value).trim() !== "");
}

export function sourceLabel(source) {
  if (source === "serpapi") return "Google Shopping (SerpApi)";
  if (source === "web") return "Live product page";
  if (source === "mock") return "Demo listing";
  return source || "Unknown";
}

function formatOriginal(item) {
  if (item.originalPrice == null) return null;
  if (!item.originalCurrency || item.originalCurrency === item.currency) {
    return item.originalListPrice
      ? `${item.originalPrice} (was ${item.originalListPrice})`
      : String(item.originalPrice);
  }
  return `${item.originalCurrency} ${item.originalPrice}`;
}

function titleCase(value) {
  return String(value)
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}
