/**
 * Ethiopia local sources only.
 * Telegram = public shop channels (verified @handles).
 * Facebook = Marketplace listings only — never pages, groups, or profiles.
 * Websites = storefronts / classifieds with a working search or catalog URL.
 */
export const ETHIOPIA_MARKETS = [
  website("jumia-et", "Jumia Ethiopia", "jumia.com.et", 1.68, (q) => `https://www.jumia.com.et/catalog/?q=${q}`),
  website("jiji-et", "Jiji Ethiopia", "jiji.com.et", 1.42, (q) => `https://jiji.com.et/search?query=${q}`),
  website("qefira", "Qefira", "qefira.com", 1.52, (q) => `https://www.qefira.com/search?q=${q}`),
  website(
    "2merkato",
    "2merkato",
    "2merkato.com",
    1.38,
    (q) => `https://www.2merkato.com/component/search/?searchword=${q}&ordering=newest&searchphrase=all`,
    "Merkato, Addis Ababa",
  ),
  website("zemen-express", "Zemen Express", "zemenexpress.com", 1.7, (q) => `https://www.zemenexpress.com/catalogsearch/result/?q=${q}`),
  website("zemen-gebeya", "Zemen Gebeya", "zemengebeya.com", 1.55, (q) => `https://zemengebeya.com/?s=${q}`),
  website("ethiopia-online-market", "Ethiopia Online Market", "ethiopiaonlinemarket.com", 1.58, (q) => `https://ethiopiaonlinemarket.com/?s=${q}`),
  website("seregela", "Seregela Gebeya", "seregelagebeya.com", 1.5, (q) => `https://seregelagebeya.com/search?q=${q}`),
  website("awra-store", "Awra Store", "awrastore.com", 1.56, (q) => `https://awrastore.com/search?q=${q}`),
  website("jabaa", "Jabaa Electronics", "jabaaelectronics.com", 1.48, (q) => `https://jabaaelectronics.com/?s=${q}`),
  website("pozzer", "Pozzer Electronics", "pozzerelectronics.com", 1.5, (q) => `https://pozzerelectronics.com/?s=${q}`),
  website("addis-smart", "Addis Smart", "addissmart.com", 1.54, (q) => `https://addissmart.com/?s=${q}`),
  website("ashewa", "Ashewa", "ashewa.com", 1.46, (q) => `https://ashewa.com/search?q=${q}`),
  website("engocha", "Engocha", "engocha.com", 1.44, (q) => `https://engocha.com/search?q=${q}`),

  marketplace("fb-mp-ethiopia", "Facebook Marketplace · Ethiopia", "Addis Ababa", 1.34, (q) =>
    `https://www.facebook.com/marketplace/105822396124729/search/?query=${q}`,
  ),

  telegram("tg-hello", "Hello Market", "helloomarketethiopia", 1.36, "Addis Ababa", ["home"]),
  telegram("tg-hey", "HEY Online Market", "heyonlinemarket", 1.33, "Addis Ababa", ["phones", "electronics"]),
  telegram("tg-get-tech", "Get Tech Store", "Get_tech_store", 1.35, "Addis Ababa", ["phones", "electronics"]),
  telegram("tg-ethio-electronics", "Ethio Electronics Shop", "ethio_electronics_shop", 1.34, "Addis Ababa", ["phones", "electronics"]),
  telegram("tg-addis-smart", "Addis Smart", "addissmart", 1.38, "Addis Ababa", ["phones", "electronics"]),
  telegram("tg-ab-mobile", "AB Mobile & Tech", "abmobilet", 1.32, "Addis Ababa", ["phones", "electronics"]),
  telegram("tg-plug-tech", "PlugTech Ethiopia", "PlugTech_Eth", 1.33, "Addis Ababa", ["phones", "electronics"]),
  telegram("tg-phones-laptops", "Phones and Laptops", "Phones_and_Laptops", 1.32, "Addis Ababa", ["phones", "computers", "electronics"]),
  telegram("tg-ethio-place", "Ethio Market Place", "ethio_market_place", 1.31, "Addis Ababa", ["phones", "electronics"]),
  telegram("tg-addis-mobile", "Addis Mobile", "AddisMobile", 1.34, "Addis Ababa", ["phones", "electronics"]),
  telegram("tg-idesire", "iDesire Computer", "ethicomputer", 1.4, "Addis Ababa", ["computers", "electronics"]),
  telegram("tg-eth-computer", "Eth Computer", "onewayisj", 1.39, "Addis Ababa", ["computers", "electronics"]),
  telegram("tg-zemen", "Zemen Gebeya", "zemengebeya_et", 1.41, "Addis Ababa", ["electronics"]),
  telegram("tg-merkato", "Online Merkato", "onlinemarketethio", 1.31, "Addis Ababa", ["electronics"]),
  telegram("tg-sheger-tools", "Sheger Tools", "shegertools", 1.37, "Addis Ababa", ["home"]),
  telegram("tg-markon", "Markon Computer", "Markoncomputer16", 1.4, "Addis Ababa", ["computers", "electronics"]),
  telegram("tg-awas", "AwasMart", "AwasMart", 1.34, "Addis Ababa", ["electronics"]),
  telegram("tg-abay", "Abay Mart", "abaymart", 1.36, "Addis Ababa", ["electronics"]),
  telegram("tg-instruments", "Ethiopia Musical Instruments", "musicalinstrumentsethiopia", 1.45, "Addis Ababa", ["audio", "electronics"]),
  telegram("tg-sheger-online", "Sheger Online Market", "shegeronlinemarket", 1.33, "Addis Ababa", ["phones", "electronics"]),
  telegram("tg-addis-gebeya", "Addis Gebeya", "addisgebeya", 1.32, "Addis Ababa", ["electronics"]),
  telegram("tg-ethio-market", "Ethio Online Market", "ethio_online_market", 1.34, "Addis Ababa", ["electronics"]),
  telegram("tg-phone-house", "Phone House Ethiopia", "phonehouseethiopia", 1.35, "Addis Ababa", ["phones", "electronics"]),
  telegram("tg-ethio-phones", "Ethio Phones", "ethiophones", 1.34, "Addis Ababa", ["phones", "electronics"]),
  telegram("tg-cars", "BeshBesh Car Market", "beshbeshcars", 1.3, "Addis Ababa", ["vehicles"]),
];

export const ETHIOPIA_LOCAL_HOSTS = [
  "jumia.com.et",
  "jiji.com.et",
  "qefira.com",
  "2merkato.com",
  "zemenexpress.com",
  "zemengebeya.com",
  "ethiopiaonlinemarket.com",
  "seregelagebeya.com",
  "awrastore.com",
  "jabaaelectronics.com",
  "pozzerelectronics.com",
  "addissmart.com",
  "ashewa.com",
  "engocha.com",
  "facebook.com",
  "fb.com",
  "m.facebook.com",
  "t.me",
  "telegram.me",
  "telegram.org",
  ".et",
];

function website(id, name, domain, priceFactor, searchUrl, city = "Addis Ababa") {
  return {
    id,
    name,
    kind: "website",
    domain,
    city,
    priceFactor,
    listings: 1,
    searchUrl: (query) => searchUrl(encodeURIComponent(query)),
  };
}

function marketplace(id, name, city, priceFactor, searchUrl) {
  return {
    id,
    name,
    kind: "facebook",
    domain: "facebook.com",
    city,
    priceFactor,
    listings: 1,
    searchUrl: (query) => searchUrl(encodeURIComponent(query)),
  };
}

function telegram(id, name, handle, priceFactor, city = "Addis Ababa", categories = ["electronics"]) {
  return {
    id,
    name: `Telegram · ${name}`,
    kind: "telegram",
    domain: "t.me",
    handle,
    city,
    priceFactor,
    categories,
    listings: 1,
    searchUrl: () => `https://t.me/s/${handle}`,
    channelUrl: `https://t.me/${handle}`,
  };
}

export function ethiopiaMarketSearchUrl(domain, query) {
  const host = String(domain || "")
    .replace(/^www\./, "")
    .toLowerCase();
  const market = ETHIOPIA_MARKETS.find((entry) => entry.domain === host);
  if (market) return market.searchUrl(query);
  if (host === "facebook.com" || host === "fb.com" || host === "m.facebook.com") {
    return `https://www.facebook.com/marketplace/105822396124729/search/?query=${encodeURIComponent(query)}`;
  }
  if (host === "t.me" || host.includes("telegram")) {
    return `https://t.me/s/helloomarketethiopia`;
  }
  return null;
}

export function isFacebookMarketplaceUrl(value) {
  try {
    const url = new URL(String(value || ""));
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    if (host !== "facebook.com" && host !== "fb.com" && host !== "m.facebook.com") return false;
    return url.pathname.includes("/marketplace/");
  } catch {
    return false;
  }
}
