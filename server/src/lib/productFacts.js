const COLORS = [
  "natural titanium",
  "blue titanium",
  "black titanium",
  "white titanium",
  "desert titanium",
  "space black",
  "space gray",
  "space grey",
  "midnight",
  "starlight",
  "sierra blue",
  "alpine green",
  "graphite",
  "titanium",
  "black",
  "white",
  "blue",
  "pink",
  "purple",
  "violet",
  "red",
  "green",
  "gold",
  "silver",
  "yellow",
  "orange",
];

export function plausiblePrice(price, title = "") {
  const value = Number(price);
  if (!Number.isFinite(value) || value <= 0) return null;
  if (value < 100) return null;
  if (/\b(iphone|ipad|macbook|samsung|galaxy|pixel|laptop)\b/i.test(title) && value < 2000) {
    return null;
  }
  return value;
}

export function inferProductFacts(...parts) {
  const text = parts.filter(Boolean).join(" \n ");
  const hay = String(text || "");
  const specs = compact({
    storage: matchStorage(hay),
    ram: matchRam(hay),
    screen: matchScreen(hay),
    color: matchColor(hay),
    condition: matchCondition(hay),
    battery: matchBattery(hay),
    variant: matchVariant(hay),
  });
  return {
    price: plausiblePrice(inferListedPrice(hay), hay),
    specs,
    color: specs.color || null,
    condition: specs.condition || null,
  };
}

export function mergeFacts(item, facts) {
  if (!item || !facts) return item;
  const specs = { ...(facts.specs || {}), ...(item.specs || {}) };
  const price = item.price != null ? item.price : facts.price;
  const color = item.color && item.color !== "Local listing" ? item.color : facts.color || item.color;
  const condition =
    item.condition && !/^local listing$/i.test(item.condition) && item.condition !== "New"
      ? item.condition
      : facts.condition || item.condition;
  return { ...item, price, specs, color, condition };
}

export function specChips(item) {
  const specs = item?.specs || {};
  const chips = [
    specs.storage,
    specs.ram,
    specs.screen,
    specs.color || item?.color,
    specs.battery,
    specs.variant,
    meaningfulCondition(item?.condition || specs.condition),
  ];
  return [...new Set(chips.filter(Boolean))];
}

export function extractPriceFromHtml(html) {
  const text = String(html || "")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      try {
        return String.fromCodePoint(Number.parseInt(hex, 16));
      } catch {
        return " ";
      }
    })
    .replace(/&#(\d+);/g, (_, n) => {
      try {
        return String.fromCodePoint(Number(n));
      } catch {
        return " ";
      }
    })
    .replace(/&amp;/g, "&")
    .replace(/<[^>]+>/g, " ");
  const labeled = text.match(
    /price\s*[-–—:]?\s*([0-9]{1,3}(?:,[0-9]{3})+|[0-9]{4,9})\s*(?:etb|br|birr|ብር)?/i,
  );
  if (labeled) return Number(String(labeled[1]).replace(/,/g, ""));
  const withCurrency =
    text.match(/(?:ETB|Br|Birr|ብር)\s*([0-9]{1,3}(?:,[0-9]{3})+|[0-9]{4,9})/i) ||
    text.match(/([0-9]{1,3}(?:,[0-9]{3})+|[0-9]{4,9})\s*(?:ETB|Br|Birr|ብር)/i);
  return withCurrency ? Number(String(withCurrency[1]).replace(/,/g, "")) : null;
}

function inferListedPrice(text) {
  const raw = String(text || "");
  const match =
    raw.match(/price\s*[-–—:]?\s*([0-9]{1,3}(?:,[0-9]{3})+)/i) ||
    raw.match(/(?:ETB|Br|Birr|ብር)\s*([0-9]{1,3}(?:,[0-9]{3})+|[0-9]{4,9})/i) ||
    raw.match(/([0-9]{1,3}(?:,[0-9]{3})+|[0-9]{4,9})\s*(?:ETB|Br|Birr|ብር)/i);
  if (match) return Number(String(match[1]).replace(/,/g, ""));
  const k = raw.match(/([0-9]+(?:\.[0-9]+)?)\s*k\b/i);
  if (k) {
    const value = Number(k[1]) * 1000;
    if (Number.isFinite(value) && value >= 1000) return Math.round(value);
  }
  const comma = raw.match(/\b([0-9]{1,3}(?:,[0-9]{3}){1,2})\b/);
  if (comma) return Number(comma[1].replace(/,/g, ""));
  return null;
}

function matchStorage(text) {
  const match = String(text || "").match(/\b(1|2)\s*tb\b|\b(64|128|256|512)\s*g(?:b|igs?)?\b/i);
  if (!match) return null;
  if (match[1]) return `${match[1]}TB`;
  return `${match[2]}GB`;
}

function matchRam(text) {
  const match = String(text || "").match(/\b(4|6|8|12|16|24|32)\s*gb\s*ram\b|\bram\s*(4|6|8|12|16|24|32)\s*gb\b/i);
  return match ? `${match[1] || match[2]}GB RAM` : null;
}

function matchScreen(text) {
  const match = String(text || "").match(/\b(32|43|50|55|65|75|85)\s*(?:inch|"|”)\b/i);
  return match ? `${match[1]}"` : null;
}

function matchColor(text) {
  const hay = String(text || "").toLowerCase();
  return COLORS.find((color) => hay.includes(color)) || null;
}

function matchCondition(text) {
  const hay = String(text || "").toLowerCase();
  if (/brand\s*new|sealed|unopened/.test(hay)) return "Brand new";
  if (/\bnew\b/.test(hay) && !/news|renew/.test(hay)) return "New";
  if (/excellent|like\s*new/.test(hay)) return "Excellent";
  if (/foreign\s*used|uk\s*used|us\s*used/.test(hay)) return "Foreign used";
  if (/\bused\b|second\s*hand/.test(hay)) return "Used";
  return null;
}

function matchBattery(text) {
  const match = String(text || "").match(/battery(?:\s*health)?[^0-9]{0,12}(\d{2,3})\s*%/i);
  return match ? `${match[1]}% battery` : null;
}

function matchVariant(text) {
  const hay = String(text || "");
  if (/\busa\b|united states/i.test(hay)) return "USA";
  if (/\buk\b|united kingdom/i.test(hay)) return "UK";
  if (/\beu\b|europe/i.test(hay)) return "EU";
  if (/\bjv\b|japanese/i.test(hay)) return "JV";
  if (/\bdual\s*sim\b/i.test(hay)) return "Dual SIM";
  return null;
}

function meaningfulCondition(value) {
  const text = String(value || "").trim();
  if (!text || /^local listing$/i.test(text) || /^new$/i.test(text)) return null;
  return text;
}

function compact(obj) {
  return Object.fromEntries(Object.entries(obj).filter(([, value]) => value != null && value !== ""));
}
