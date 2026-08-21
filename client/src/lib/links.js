const BAD_HOSTS = [
  "example.com",
  "localhost",
  "127.0.0.1",
  "serpapi.com",
  "duckduckgo.com",
];

export function listingHref(item) {
  const query = item?.title || item?.model || item?.query || "product";
  const store = item?.store || item?.storeDomain || "";
  const candidates = [item?.url, item?.fetchedFrom];
  for (const candidate of candidates) {
    if (isSafeOutbound(candidate) && isProductPage(candidate)) return candidate;
  }
  for (const candidate of candidates) {
    if (isSafeOutbound(candidate)) return candidate;
  }
  return `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(`${query} ${store}`.trim())}`;
}

function isProductPage(href) {
  try {
    const parsed = new URL(href);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    const path = parsed.pathname;
    if (/\/(s|search|sch|catalog)(\/|$)/.test(path.toLowerCase())) return false;
    if ((host === "t.me" || host === "telegram.me") && /^\/[A-Za-z0-9_]+\/\d+\/?$/.test(path)) {
      return true;
    }
    if (host === "jiji.com.et" && /\.html$/i.test(path)) return true;
    if (host.includes("facebook.com") && /\/marketplace\/item\/\d+/.test(path)) return true;
    if (host === "jumia.com.et" && /\.html$/i.test(path)) return true;
    if (host === "ashewa.com" && /\/product\/[a-z0-9-]+/i.test(path)) return true;
    if (host === "engocha.com" && /\/classifieds\/\d{3,}/i.test(path)) return true;
    if (host === "qefira.com" && /\/listings\/[a-z0-9-]+-\d{4,}/i.test(path)) return true;
    if (host === "awrastore.com" && /\/products\/[a-z0-9-]+/i.test(path)) return true;
    return /\/(dp|gp\/product|ip|p|product|itm|sku)\b/.test(path.toLowerCase());
  } catch {
    return false;
  }
}

export function isSafeOutbound(href) {
  try {
    const url = new URL(String(href || ""));
    if (!/^https?:$/.test(url.protocol)) return false;
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    if (!host) return false;
    return !BAD_HOSTS.some((bad) => host === bad || host.endsWith(`.${bad}`));
  } catch {
    return false;
  }
}

export function imageList(item) {
  const raw = item?.images;
  if (Array.isArray(raw)) return raw.filter((src) => isSafeOutbound(src));
  if (isSafeOutbound(item?.thumbnail)) return [item.thumbnail];
  return [];
}

export function openListing(item) {
  const href = listingHref(item);
  const link = document.createElement("a");
  link.href = href;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.referrerPolicy = "no-referrer";
  document.body.appendChild(link);
  link.click();
  link.remove();
}
