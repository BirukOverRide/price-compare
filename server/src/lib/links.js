const BAD_HOSTS = new Set([
  "example.com",
  "localhost",
  "127.0.0.1",
  "0.0.0.0",
  "serpapi.com",
]);

export function slugify(query) {
  const slug = String(query || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return slug || "product";
}

export function decodeEntities(value) {
  return String(value || "")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(Number.parseInt(n, 16)));
}

export function unwrapRedirect(value) {
  let raw = decodeEntities(String(value || "").trim());
  if (!raw) return "";
  try {
    const url = new URL(raw, "https://invalid.local");
    const nested =
      url.searchParams.get("uddg") ||
      url.searchParams.get("u") ||
      url.searchParams.get("url") ||
      url.searchParams.get("q") ||
      url.searchParams.get("dest");
    if (nested && /^https?:\/\//i.test(nested) && nested !== raw) {
      return unwrapRedirect(nested);
    }
  } catch {
    /* keep raw */
  }
  return raw;
}

export function sanitizeUrl(value, base) {
  if (!value) return null;
  const raw = unwrapRedirect(value);
  if (!raw) return null;
  try {
    const url = new URL(raw, base || undefined);
    if (!/^https?:$/i.test(url.protocol)) return null;
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    if (!host || BAD_HOSTS.has(host) || host.endsWith(".example.com")) return null;
    if (host === "duckduckgo.com" || host.endsWith(".duckduckgo.com")) {
      const inner = url.searchParams.get("uddg") || url.searchParams.get("u");
      return inner ? sanitizeUrl(inner) : null;
    }
    url.hash = "";
    return url.href;
  } catch {
    return null;
  }
}

export function googleShoppingUrl(query, extra = "") {
  const q = [query, extra].filter(Boolean).join(" ").trim() || "product";
  return `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(q)}`;
}

export function storeSearchUrl(domain, query) {
  const host = String(domain || "")
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .split("/")[0]
    .toLowerCase();
  const text = String(query || "").trim();
  const q = encodeURIComponent(text);
  const slug = slugify(text);
  if (!host || !text) return googleShoppingUrl(text);

  if (host.startsWith("amazon.")) return `https://www.${host}/s?k=${q}`;
  if (host === "walmart.com" || host === "walmart.ca") return `https://www.${host}/search?q=${q}`;
  if (host === "walmart.com.mx") return `https://www.walmart.com.mx/productos?n=${q}`;
  if (host === "target.com") return `https://www.target.com/s?searchTerm=${q}`;
  if (host === "bestbuy.com") return `https://www.bestbuy.com/site/searchpage.jsp?st=${q}`;
  if (host === "bestbuy.ca") return `https://www.bestbuy.ca/en-ca/search?search=${q}`;
  if (host.startsWith("ebay.")) return `https://www.${host}/sch/i.html?_nkw=${q}`;
  if (host === "newegg.com") return `https://www.newegg.com/p/pl?d=${q}`;
  if (host === "bhphotovideo.com") return `https://www.bhphotovideo.com/c/search?Ntt=${q}`;
  if (host === "costco.com") return `https://www.costco.com/CatalogSearch?dept=All&keyword=${q}`;
  if (host === "argos.co.uk") return `https://www.argos.co.uk/search/${slug}/`;
  if (host === "currys.co.uk" || host === "currys.ie") return `https://www.${host}/search?q=${q}`;
  if (host === "johnlewis.com") return `https://www.johnlewis.com/search?search-term=${q}`;
  if (host === "very.co.uk") return `https://www.very.co.uk/e/q/${slug}.end`;
  if (host === "flipkart.com") return `https://www.flipkart.com/search?q=${q}`;
  if (host === "croma.com") return `https://www.croma.com/search/?q=${q}`;
  if (host === "reliancedigital.in") return `https://www.reliancedigital.in/search?q=${q}`;
  if (host === "aliexpress.com") return `https://www.aliexpress.com/w/wholesale-${slug}.html?SearchText=${q}`;
  if (host === "jumia.com.et") return `https://www.jumia.com.et/catalog/?q=${q}`;
  if (host.includes("jumia.")) return `https://www.${host}/catalog/?q=${q}`;
  if (host === "jiji.com.et") return `https://jiji.com.et/search?query=${q}`;
  if (host === "qefira.com") return `https://www.qefira.com/search?q=${q}`;
  if (host === "ashewa.com") return `https://ashewa.com/search?q=${q}`;
  if (host === "engocha.com") return `https://engocha.com/search?q=${q}`;
  if (host === "2merkato.com") {
    return `https://www.2merkato.com/component/search/?searchword=${q}&ordering=newest&searchphrase=all`;
  }
  if (host === "zemenexpress.com") return `https://www.zemenexpress.com/catalogsearch/result/?q=${q}`;
  if (host === "ethiopiaonlinemarket.com") return `https://ethiopiaonlinemarket.com/?s=${q}`;
  if (host === "facebook.com" || host === "fb.com" || host === "m.facebook.com") {
    return `https://www.facebook.com/marketplace/105822396124729/search/?query=${q}`;
  }
  if (host === "t.me" || host === "telegram.me" || host === "telegram.org") {
    return `https://t.me/s/helloomarketethiopia?q=${q}`;
  }
  if (host === "takealot.com") return `https://www.takealot.com/all?qsearch=${q}`;
  if (host === "noon.com") return `https://www.noon.com/uae-en/search?q=${q}`;
  if (host === "canadiantire.ca") return `https://www.canadiantire.ca/en/search-results.html?q=${q}`;
  if (host === "jbhifi.com.au") return `https://www.jbhifi.com.au/search?query=${q}`;
  if (host === "kogan.com") return `https://www.kogan.com/au/shop/?q=${q}`;
  if (host === "thegoodguys.com.au") {
    return `https://www.thegoodguys.com.au/SearchDisplay?searchTerm=${q}`;
  }
  if (host === "mediamarkt.de") return `https://www.mediamarkt.de/de/search.html?query=${q}`;
  if (host === "saturn.de") return `https://www.saturn.de/de/search.html?query=${q}`;
  if (host === "otto.de") return `https://www.otto.de/suche/${slug}/`;
  if (host === "fnac.com") return `https://www.fnac.com/SearchResult/ResultList.aspx?Search=${q}`;
  if (host === "darty.com") return `https://www.darty.com/nav/recherche?text=${q}`;
  if (host === "cdiscount.com") return `https://www.cdiscount.com/search/10/${slug}.html#_his_`;
  if (host === "search.rakuten.co.jp" || host === "rakuten.co.jp") {
    return `https://search.rakuten.co.jp/search/mall/${q}/`;
  }
  if (host === "yodobashi.com") return `https://www.yodobashi.com/ec/category/index.html?word=${q}`;
  if (host === "kakaku.com") return `https://kakaku.com/search_results/${q}/`;
  if (host === "sharafdg.com" || host.endsWith(".sharafdg.com")) {
    return `https://uae.sharafdg.com/catalogsearch/result/?q=${q}`;
  }
  if (host === "makro.co.za") return `https://www.makro.co.za/search/?text=${q}`;
  if (host === "incredible.co.za") return `https://www.incredible.co.za/catalogsearch/result/?q=${q}`;
  if (host === "konga.com") return `https://www.konga.com/search?search=${q}`;
  if (host === "kilimall.co.ke") return `https://www.kilimall.co.ke/newsearch/keyword?keyword=${q}`;
  if (host === "magazineluiza.com.br") return `https://www.magazineluiza.com.br/busca/${slug}/`;
  if (host === "americanas.com.br") return `https://www.americanas.com.br/busca/${slug}`;
  if (host.includes("mercadolivre") || host.includes("mercadolibre")) {
    return googleShoppingUrl(text, host);
  }
  if (host === "lazada.sg") return `https://www.lazada.sg/catalog/?q=${q}`;
  if (host === "shopee.sg") return `https://shopee.sg/search?keyword=${q}`;
  if (host === "challenger.sg") return `https://www.challenger.sg/search?q=${q}`;
  if (host === "bol.com") return `https://www.bol.com/nl/nl/s/?searchtext=${q}`;
  if (host === "coolblue.nl") return `https://www.coolblue.nl/zoeken?query=${q}`;
  if (host === "mediaworld.it") return `https://www.mediaworld.it/search.html?query=${q}`;
  if (host === "elcorteingles.es") return `https://www.elcorteingles.es/search/?s=${q}`;
  if (host === "pccomponentes.com") return `https://www.pccomponentes.com/buscar/?query=${q}`;
  if (host === "harveynorman.ie") return `https://www.harveynorman.ie/search?q=${q}`;
  if (host === "thewarehouse.co.nz") return `https://www.thewarehouse.co.nz/search?q=${q}`;
  if (host === "noelleeming.co.nz") return `https://www.noelleeming.co.nz/search?q=${q}`;
  if (host === "pbtech.co.nz") return `https://www.pbtech.co.nz/search?sf=${q}`;

  return googleShoppingUrl(text, host.replace(/\./g, " "));
}

export function isProductPageUrl(value) {
  const url = sanitizeUrl(value);
  if (!url) return false;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    const path = parsed.pathname;
    if (/\.(jpg|jpeg|png|gif|webp|css|js|svg|ico|woff2?|mp4|json)(\?|$)/i.test(path)) return false;
    if (/\/wp-content\//i.test(path)) return false;
    if (isSearchPageUrl(url)) return false;
    if (/\/(news|directory|blog|forum|jobs|author|tag|category)(\/|$)/i.test(path)) return false;
    if (/\/20\d{2}\/\d{2}\/\d{2}\//.test(path)) return false;
    if (host === "2merkato.com") {
      return /\/(ads|advert|classified|listing|item|product)\//i.test(path);
    }
    if ((host === "t.me" || host === "telegram.me") && /^\/[A-Za-z0-9_]+\/\d+\/?$/.test(path)) {
      return true;
    }
    if (host === "jiji.com.et" && path.split("/").filter(Boolean).length >= 3 && /\.html$/i.test(path)) {
      return true;
    }
    if (host.includes("facebook.com") && /\/marketplace\/item\/\d{8,}/.test(path)) return true;
    if (host === "jumia.com.et" && /\.html$/i.test(path) && !/catalog|search/.test(path)) return true;
    if (host === "ashewa.com" && /\/product\/[a-z0-9-]+/i.test(path) && !/product-categor/i.test(path)) {
      return true;
    }
    if (host === "engocha.com" && /\/classifieds\/\d{3,}/i.test(path)) return true;
    if (host === "qefira.com" && /\/listings\/[a-z0-9-]+-\d{4,}/i.test(path)) return true;
    if (host === "awrastore.com" && /\/products\/[a-z0-9][a-z0-9-]{2,}/i.test(path)) return true;
    if (/\/product[-_]?(categor|tag|brand)/i.test(path)) return false;
    if (/\/product\/[a-z0-9][a-z0-9-]{2,}/i.test(path)) return true;
    return (
      /\/(dp|gp\/product|gp\/aw\/d|ip|p|itm|i\/|sku|pd)\b/.test(path.toLowerCase()) ||
      /\/[a-z0-9-]+\/[a-z0-9]{6,}/i.test(path)
    );
  } catch {
    return false;
  }
}

export function isSearchPageUrl(value) {
  try {
    const parsed = new URL(sanitizeUrl(value) || value);
    const path = parsed.pathname.toLowerCase();
    return /\/(s|search|sch|catalog|browse|all)\/?$/.test(path) || /\/sch\//.test(path);
  } catch {
    return false;
  }
}

export function canonicalProductKey(value) {
  const url = sanitizeUrl(value);
  if (!url) return null;
  const parsed = new URL(url);
  const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
  const path = parsed.pathname;

  const asin = path.match(/\/(?:dp|gp\/product|gp\/aw\/d)\/([A-Z0-9]{10})/i);
  if (asin) return `${host}:asin:${asin[1].toUpperCase()}`;

  const walmart = path.match(/\/ip\/(?:[^/]+\/)?(\d{5,})/i);
  if (walmart) return `${host}:sku:${walmart[1]}`;

  const target = path.match(/\/A-(\d+)/i);
  if (target) return `${host}:tcin:${target[1]}`;

  const ebay = path.match(/\/itm\/(?:[^/]+\/)?(\d{9,})/i);
  if (ebay) return `${host}:itm:${ebay[1]}`;

  const bestbuy = path.match(/\/product\/[^/]+\/([A-Z0-9]{5,})\/?$/i);
  if (bestbuy) return `${host}:sku:${bestbuy[1].toUpperCase()}`;

  const bh = path.match(/\/c\/product\/(\d+)/i);
  if (bh) return `${host}:sku:${bh[1]}`;

  const newegg = path.match(/\/p\/([A-Z0-9-]+)/i);
  if (newegg) return `${host}:p:${newegg[1].toUpperCase()}`;

  const searchKey = parsed.searchParams.get("k") || parsed.searchParams.get("q") || parsed.searchParams.get("_nkw");
  if (searchKey) return `${host}:${path.replace(/\/+$/, "").toLowerCase()}?${searchKey.toLowerCase()}`;

  // No recognized id pattern and no search query — the path alone is the product's
  // identity (Jiji ad slugs, WooCommerce/Ashewa/Engocha/Qefira/Awra product paths,
  // Facebook Marketplace item ids, Telegram post ids). Any leftover query string at
  // this point is pagination/position/referrer tracking (?page=&pos=&lid=…), not
  // part of the product — keeping it made the same listing look like a different
  // product on every search-result page it appeared on, so it survived dedup twice.
  return `${host}:${path.replace(/\/+$/, "").toLowerCase()}`;
}

export function resolveListingUrl({ url, searchUrl, storeDomain, title, query } = {}) {
  const product = sanitizeUrl(url);
  if (product && isProductPageUrl(product)) return product;
  if (product && !isSearchPageUrl(product) && !isDeadSearch(product)) return product;
  const search = sanitizeUrl(searchUrl) || storeSearchUrl(storeDomain, title || query);
  return search || googleShoppingUrl(title || query);
}

function isDeadSearch(url) {
  return /aliexpress\.com\/w\/wholesale-[^?]*%20/i.test(url) || /example\.com/i.test(url);
}
