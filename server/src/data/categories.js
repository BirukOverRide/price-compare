/**
 * Shop departments. Only enabled categories are searchable.
 * Add a new department here — keep the same shape — then turn enabled on.
 */
const ELECTRONICS_KEYWORDS = [
  "iphone",
  "ipad",
  "macbook",
  "samsung",
  "galaxy",
  "pixel",
  "laptop",
  "notebook",
  "thinkpad",
  "headphone",
  "airpods",
  "earbud",
  "television",
  " tv ",
  "oled",
  "camera",
  "gopro",
  "playstation",
  "xbox",
  "ps5",
  "nintendo",
  "smartphone",
  "phone",
  "tablet",
  "monitor",
  "speaker",
  "console",
  "smartwatch",
  "charger",
  "tecno",
  "infinix",
  "xiaomi",
  "redmi",
  "huawei",
  "electronics",
];

const ELECTRONICS_RE =
  /\b(iphone|ipad|macbook|samsung|galaxy|pixel|laptop|notebook|thinkpad|headphone|airpods|earbud|television|\btvs?\b|oled|camera|gopro|playstation|xbox|ps5|nintendo|switch|smartphone|tablet|monitor|speaker|console|smartwatch|tecno|infinix|xiaomi|redmi|huawei|oneplus|nokia|imac|desktop|\bpc\b|electronics|gadget)\b/i;

export const CATEGORIES = [
  {
    id: "electronics",
    label: "Electronics",
    enabled: true,
    description: "Phones, computers, TVs, audio, cameras, and gadgets on local Ethiopia markets.",
    browseQuery: "electronics",
    icon: "cpu",
    jijiPaths: ["mobile-phones", "computers-and-laptops", "tv-dvd-equipment", "audio-and-music-equipment", "tablets"],
    indexExtra: ["smartphone", "laptop", "smart tv"],
    keywords: ELECTRONICS_KEYWORDS,
    children: [
      child("phones", "Phones", "smartphone", ["mobile-phones"], /iphone|pixel|galaxy s|\bs\d{2}\b|samsung|nokia|tecno|infinix|xiaomi|redmi|huawei|oneplus|smartphone|mobile phone|\bphone\b/i),
      child("computers", "Computers", "laptop", ["computers-and-laptops"], /macbook|laptop|notebook|thinkpad|chromebook|desktop|\bpc\b|imac|monitor|ssd|keyboard/i),
      child("tvs", "TVs", "smart tv", ["tv-dvd-equipment"], /\btv\b|television|oled|qled|smart tv|bravia|hisense/i),
      child("audio", "Audio", "headphones", ["audio-and-music-equipment"], /headphone|earbud|airpods|speaker|soundbar|wh-?1000|earpod/i),
      child("cameras", "Cameras", "camera", [], /camera|gopro|canon|sony a7|mirrorless|dslr/i),
      child("gaming", "Gaming", "playstation", [], /playstation|\bps5\b|xbox|nintendo|switch|steam deck|console/i),
    ],
  },
  comingSoon("vehicles", "Vehicles", "car", "Cars, motorbikes, and spare parts."),
  comingSoon("fashion", "Fashion", "shirt", "Clothes, shoes, and accessories."),
  comingSoon("home", "Home", "home", "Furniture, kitchen, and appliances."),
  comingSoon("property", "Property", "building", "Houses, rooms, and land."),
];

function child(id, label, browseQuery, jijiPaths, test) {
  return {
    id,
    label,
    enabled: true,
    browseQuery,
    jijiPaths,
    keywords: [],
    test,
    parentId: "electronics",
  };
}

function comingSoon(id, label, icon, description) {
  return {
    id,
    label,
    enabled: false,
    icon,
    description,
    browseQuery: label.toLowerCase(),
    jijiPaths: [],
    keywords: [],
    children: [],
  };
}

export function listCategories() {
  return CATEGORIES.map(publicCategory);
}

export function publicCategory(category) {
  if (!category) return null;
  return {
    id: category.id,
    label: category.label,
    enabled: Boolean(category.enabled),
    description: category.description || "",
    icon: category.icon || null,
    parentId: category.parentId || null,
    parentLabel: category.parentLabel || null,
    children: (category.children || [])
      .filter((entry) => entry.enabled !== false)
      .map((entry) => ({
        id: entry.id,
        label: entry.label,
        browseQuery: entry.browseQuery,
        parentId: category.id,
      })),
  };
}

export function resolveCategory(id) {
  const key = String(id || "")
    .trim()
    .toLowerCase();
  if (!key || key === "all") return null;
  for (const category of CATEGORIES) {
    if (category.id === key) {
      return decorate(category);
    }
    const childEntry = (category.children || []).find((entry) => entry.id === key);
    if (childEntry) {
      return decorate({
        ...childEntry,
        parentId: category.id,
        parentLabel: category.label,
        description: childEntry.description || category.description,
      });
    }
  }
  return null;
}

function decorate(category) {
  const test = category.test || (category.id === "electronics" ? ELECTRONICS_RE : null);
  return { ...category, test };
}

export function matchesCategory(title, category) {
  if (!category) return true;
  const text = String(title || "");
  if (category.test) return category.test.test(text);
  if (category.id === "electronics" || category.parentId === "electronics") {
    return ELECTRONICS_RE.test(text);
  }
  const keywords = category.keywords || [];
  if (!keywords.length) return true;
  const hay = text.toLowerCase();
  return keywords.some((word) => hay.includes(String(word).toLowerCase()));
}
