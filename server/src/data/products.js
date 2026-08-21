export const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "Phones", label: "Phones" },
  { id: "Headphones", label: "Headphones" },
  { id: "Laptops", label: "Laptops" },
  { id: "Tablets", label: "Tablets" },
  { id: "TVs", label: "TVs" },
  { id: "Gaming", label: "Gaming" },
  { id: "Home", label: "Home" },
  { id: "Watches", label: "Watches" },
  { id: "Cameras", label: "Cameras" },
];

export const PRODUCTS = [
  product("sony-wh-1000xm5", "Sony WH-1000XM5", "Sony", "Headphones", 328, ["xm5", "wh1000xm5", "sony headphones"], ["headphones", "anc", "wireless"]),
  product("sony-wh-1000xm4", "Sony WH-1000XM4", "Sony", "Headphones", 248, ["xm4", "wh1000xm4"], ["headphones", "anc"]),
  product("sony-wf-1000xm5", "Sony WF-1000XM5", "Sony", "Headphones", 278, ["wf xm5", "sony buds"], ["earbuds", "anc"]),
  product("airpods-pro-2", "Apple AirPods Pro 2", "Apple", "Headphones", 229, ["airpods pro", "airpods"], ["earbuds", "anc"]),
  product("airpods-max", "Apple AirPods Max", "Apple", "Headphones", 549, ["airpods max"], ["headphones"]),
  product("bose-qc-ultra", "Bose QuietComfort Ultra", "Bose", "Headphones", 379, ["bose qc", "quietcomfort"], ["headphones", "anc"]),
  product("galaxy-buds-3-pro", "Samsung Galaxy Buds3 Pro", "Samsung", "Headphones", 249, ["galaxy buds", "buds 3"], ["earbuds"]),

  product("iphone-16", "iPhone 16 128GB", "Apple", "Phones", 799, ["iphone 16"], ["smartphone", "mobile"]),
  product("iphone-16-pro", "iPhone 16 Pro 256GB", "Apple", "Phones", 1099, ["iphone 16 pro", "iphone"], ["smartphone", "mobile"]),
  product("iphone-16-pro-max", "iPhone 16 Pro Max 256GB", "Apple", "Phones", 1199, ["iphone 16 pro max", "pro max"], ["smartphone"]),
  product("iphone-15", "iPhone 15 128GB", "Apple", "Phones", 699, ["iphone 15"], ["smartphone"]),
  product("pixel-9", "Google Pixel 9 128GB", "Google", "Phones", 799, ["pixel 9", "pixel"], ["smartphone"]),
  product("pixel-9-pro", "Google Pixel 9 Pro 256GB", "Google", "Phones", 999, ["pixel 9 pro"], ["smartphone"]),
  product("galaxy-s25", "Samsung Galaxy S25 256GB", "Samsung", "Phones", 799, ["galaxy s25", "s25"], ["smartphone"]),
  product("galaxy-s25-ultra", "Samsung Galaxy S25 Ultra 256GB", "Samsung", "Phones", 1299, ["s25 ultra", "galaxy ultra"], ["smartphone"]),

  product("macbook-air-m3-13", "MacBook Air 13-inch M3", "Apple", "Laptops", 1099, ["macbook air", "macbook air m3"], ["laptop", "notebook"]),
  product("macbook-air-m3-15", "MacBook Air 15-inch M3", "Apple", "Laptops", 1299, ["macbook air 15"], ["laptop"]),
  product("macbook-pro-14-m3", "MacBook Pro 14-inch M3", "Apple", "Laptops", 1599, ["macbook pro", "macbook pro 14"], ["laptop"]),
  product("xps-13", "Dell XPS 13", "Dell", "Laptops", 1199, ["xps 13", "dell xps"], ["laptop"]),
  product("thinkpad-x1", "Lenovo ThinkPad X1 Carbon", "Lenovo", "Laptops", 1549, ["thinkpad", "x1 carbon"], ["laptop"]),
  product("surface-laptop-6", "Microsoft Surface Laptop 6", "Microsoft", "Laptops", 1299, ["surface laptop"], ["laptop"]),

  product("ipad-air-m2", "iPad Air 11-inch M2", "Apple", "Tablets", 599, ["ipad air", "ipad"], ["tablet"]),
  product("ipad-pro-11-m4", "iPad Pro 11-inch M4", "Apple", "Tablets", 999, ["ipad pro"], ["tablet"]),
  product("galaxy-tab-s10", "Samsung Galaxy Tab S10+", "Samsung", "Tablets", 999, ["galaxy tab", "tab s10"], ["tablet"]),

  product("lg-c4-65", "LG OLED C4 65-inch", "LG", "TVs", 1797, ["lg c4", "oled c4", "65 oled"], ["tv", "oled", "television"]),
  product("samsung-s90d-65", "Samsung S90D OLED 65-inch", "Samsung", "TVs", 1798, ["s90d", "samsung oled"], ["tv", "oled"]),
  product("sony-bravia-7-65", "Sony Bravia 7 65-inch", "Sony", "TVs", 1998, ["bravia 7", "sony tv"], ["tv"]),

  product("switch-oled", "Nintendo Switch OLED", "Nintendo", "Gaming", 349, ["switch oled", "nintendo switch"], ["console", "gaming"]),
  product("ps5-slim", "PlayStation 5 Slim", "Sony", "Gaming", 449, ["ps5", "playstation 5"], ["console"]),
  product("xbox-series-x", "Xbox Series X", "Microsoft", "Gaming", 499, ["xbox", "series x"], ["console"]),
  product("steam-deck-oled", "Steam Deck OLED 512GB", "Valve", "Gaming", 549, ["steam deck"], ["handheld", "console"]),

  product("dyson-v15", "Dyson V15 Detect", "Dyson", "Home", 649, ["dyson v15", "v15"], ["vacuum"]),
  product("dyson-v8", "Dyson V8", "Dyson", "Home", 349, ["dyson v8", "v8"], ["vacuum"]),
  product("dyson-airwrap", "Dyson Airwrap Multi-styler", "Dyson", "Home", 599, ["airwrap"], ["hair", "styler"]),
  product("instant-pot-duo", "Instant Pot Duo 7-in-1", "Instant Pot", "Home", 99, ["instant pot"], ["cooker"]),
  product("nespresso-vertuo", "Nespresso Vertuo Plus", "Nespresso", "Home", 179, ["nespresso", "vertuo"], ["coffee"]),

  product("apple-watch-s10", "Apple Watch Series 10 46mm", "Apple", "Watches", 429, ["apple watch", "watch series 10"], ["watch", "smartwatch"]),
  product("apple-watch-ultra-2", "Apple Watch Ultra 2", "Apple", "Watches", 799, ["watch ultra", "ultra 2"], ["watch"]),
  product("galaxy-watch-7", "Samsung Galaxy Watch 7", "Samsung", "Watches", 299, ["galaxy watch"], ["watch"]),

  product("sony-a7iv", "Sony A7 IV", "Sony", "Cameras", 2498, ["a7 iv", "a7iv", "sony camera"], ["camera", "mirrorless"]),
  product("canon-r6-ii", "Canon EOS R6 Mark II", "Canon", "Cameras", 2499, ["r6 mark ii", "eos r6"], ["camera"]),
  product("gopro-hero-13", "GoPro HERO13 Black", "GoPro", "Cameras", 399, ["gopro", "hero 13"], ["camera", "action"]),
];

function product(id, name, brand, category, typicalUsd, aliases = [], keywords = []) {
  return { id, name, brand, category, typicalUsd, aliases, keywords };
}

export function searchProducts(query = "", { category = "all", limit = 40 } = {}) {
  const q = normalize(query);
  const cat = category && category !== "all" ? category : null;
  let rows = PRODUCTS;
  if (cat) rows = rows.filter((item) => item.category === cat);

  if (!q) {
    return rows.slice(0, limit).map((item) => publicProduct(item, 0));
  }

  return rows
    .map((item) => ({ item, score: scoreProduct(item, q) }))
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name))
    .slice(0, limit)
    .map((row) => publicProduct(row.item, row.score));
}

export function findExactProduct(query) {
  const q = normalize(query);
  if (!q) return null;
  return (
    PRODUCTS.find((item) => normalize(item.name) === q) ||
    PRODUCTS.find((item) => item.aliases.some((alias) => normalize(alias) === q)) ||
    null
  );
}

export function getProduct(id) {
  return PRODUCTS.find((item) => item.id === id) || null;
}

function publicProduct(item, score) {
  return {
    id: item.id,
    name: item.name,
    brand: item.brand,
    category: item.category,
    typicalUsd: item.typicalUsd,
    score,
  };
}

function scoreProduct(item, q) {
  const name = normalize(item.name);
  const brand = normalize(item.brand);
  const category = normalize(item.category);
  const aliases = item.aliases.map(normalize);
  const keywords = item.keywords.map(normalize);
  const tokens = q.split(" ").filter(Boolean);

  if (name === q) return 100;
  if (aliases.includes(q)) return 95;
  if (name.startsWith(q)) return 88;
  if (aliases.some((alias) => alias.startsWith(q))) return 82;
  if (name.includes(q)) return 74;
  if (aliases.some((alias) => alias.includes(q))) return 68;
  if (brand === q) return 60;
  if (category === q || (q.length >= 3 && category.includes(q))) return 48;
  if (keywords.some((word) => word === q || (q.length >= 3 && word.includes(q)))) return 42;

  const hay = [name, brand, category, ...aliases, ...keywords].join(" ");
  const hit = tokens.filter((token) => hay.includes(token)).length;
  if (hit === 0) return 0;
  return Math.round((hit / tokens.length) * 36);
}

function normalize(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
