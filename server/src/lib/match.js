const FAMILIES = [
  { id: "iphone", test: /\biphone\b/ },
  { id: "ipad", test: /\bipad\b/ },
  { id: "airpods", test: /\bairpods?\b/ },
  { id: "macbook", test: /\bmacbook\b/ },
  { id: "galaxy", test: /\bgalaxy\b/ },
  { id: "pixel", test: /\bpixel\b/ },
  { id: "sony-xm", test: /\b(?:wh-?1000|wf-?1000|xm[345])\b/ },
  { id: "dyson", test: /\bdyson\b/ },
  { id: "switch", test: /\b(?:nintendo\s*)?switch\b/ },
  { id: "ps5", test: /\b(?:ps5|playstation\s*5)\b/ },
];

const ACCESSORY = /\b(charger|case|cover|cable|screen|protector|adapter|earpods|earbuds|glass|pouch|holder|stand)\b/;

export function normalizeSearchText(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/\bi\s*phones?\b/g, "iphone")
    .replace(/\bipads\b/g, "ipad")
    .replace(/\bair\s*pods\b/g, "airpods")
    .replace(/\bmac\s*book\b/g, "macbook")
    .replace(/\bplay\s*station\b/g, "playstation")
    .replace(/(\d)\s*(pro\s*max|promax)\b/g, "$1 pro max")
    .replace(/(\d)(pro|max|plus|ultra)\b/g, "$1 $2")
    .replace(/\bpromax\b/g, "pro max")
    .replace(/\b(iphone)(\d)/g, "$1 $2")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function classifyMatch(title, query) {
  const q = normalizeSearchText(query);
  const t = normalizeSearchText(title);
  if (!q) return { tier: "none", score: 0 };

  const qFamily = familyOf(q);
  const tFamily = familyOf(t);
  const qGen = generationOf(q, qFamily);
  const tGen = generationOf(t, tFamily);
  const titleAccessory = ACCESSORY.test(t);
  const queryAccessory = ACCESSORY.test(q);

  const tokens = q.split(" ").filter((token) => token.length > 1);
  const hits = tokens.filter((token) => hasToken(t, token));

  if (qFamily) {
    if (tFamily !== qFamily) return { tier: "none", score: 0 };
    if (qGen && tGen && qGen !== tGen) {
      return { tier: "related", score: 40, reason: "other-generation" };
    }
    if (titleAccessory && !queryAccessory) {
      return { tier: "related", score: 50, reason: "accessory" };
    }
    if (variantMismatch(q, t)) {
      return { tier: "related", score: 55, reason: "other-variant" };
    }
    if (qGen && !tGen) return { tier: "related", score: 35, reason: "family-only" };
    if (hits.length < tokens.length) {
      return { tier: "related", score: 45, reason: "partial-tokens" };
    }
    if (qGen && tGen && qGen === tGen) {
      return { tier: "exact", score: 100 };
    }
    if (!qGen && hits.length === tokens.length) {
      return { tier: "exact", score: 80 };
    }
    return { tier: "related", score: 40, reason: "family" };
  }

  if (hits.length === 0) return { tier: "none", score: 0 };
  if (hits.length < tokens.length) {
    return hits.length >= Math.ceil(tokens.length * 0.5)
      ? { tier: "related", score: 40, reason: "partial-tokens" }
      : { tier: "none", score: 0 };
  }
  if (titleAccessory && !queryAccessory) return { tier: "related", score: 45, reason: "accessory" };
  return { tier: "exact", score: 90 };
}

export function relatedQueries(query) {
  const q = normalizeSearchText(query);
  if (/\biphone 16\b/.test(q) && !/pro|plus|max|16e/.test(q)) {
    return ["iPhone 16 Pro", "iPhone 16 Pro Max", "iPhone 16 Plus", "iPhone 15"];
  }
  if (/\biphone 16 pro\b/.test(q) && !/max/.test(q)) {
    return ["iPhone 16 Pro Max", "iPhone 16", "iPhone 15 Pro"];
  }
  if (/\biphone 15\b/.test(q)) return ["iPhone 16", "iPhone 15 Pro", "iPhone 14"];
  if (/\biphone\b/.test(q) && !/\d/.test(q)) return ["iPhone 16", "iPhone 16 Pro", "iPhone 15"];
  if (/wh-?1000xm5|sony xm5/.test(q)) return ["Sony WH-1000XM4", "Sony WF-1000XM5"];
  if (/\bdyson v15\b/.test(q)) return ["Dyson V8", "Dyson V15 Detect"];
  if (/\bmacbook air\b/.test(q)) return ["MacBook Air M3", "MacBook Pro 14"];
  return [];
}

function familyOf(text) {
  return FAMILIES.find((family) => family.test.test(text))?.id || null;
}

function generationOf(text, family) {
  if (family === "iphone") {
    const hit = text.match(/\biphone\s*(1[0-9]|[6-9])(e)?\b/);
    return hit ? hit[1] : null;
  }
  if (family === "galaxy") {
    const hit = text.match(/\b(?:galaxy\s*)?s(1[0-9]|2[0-9])\b/);
    return hit ? hit[1] : null;
  }
  if (family === "pixel") {
    const hit = text.match(/\bpixel\s*(\d{1,2})\b/);
    return hit ? hit[1] : null;
  }
  if (family === "sony-xm") {
    const hit = text.match(/\bxm\s*([345])\b/);
    return hit ? hit[1] : null;
  }
  return null;
}

function variantMismatch(query, title) {
  const asked = variantFlags(query);
  const got = variantFlags(title);
  if (asked.pro && !got.pro && !got.max) return true;
  if (asked.max && !got.max) return true;
  if (asked.plus && !got.plus) return true;
  if (asked.air && !got.air) return true;
  if (got.max && !asked.max) return true;
  if (got.plus && !asked.plus) return true;
  if (got.air && !asked.air) return true;
  if (got.pro && !asked.pro && !asked.max) return true;
  return false;
}

function variantFlags(text) {
  return {
    pro: /\bpro\b/.test(text),
    max: /\bmax\b/.test(text),
    plus: /\bplus\b/.test(text),
    air: /\bair\b/.test(text),
  };
}

function hasToken(text, token) {
  if (/^\d{1,4}$/.test(token)) {
    return new RegExp(`(?:^|[^0-9])${token}(?:[^0-9]|$)`).test(text);
  }
  return text.includes(token);
}
