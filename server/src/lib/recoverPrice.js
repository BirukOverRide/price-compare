import { extractProduct } from "./extract.js";
import { curlText, fetchText } from "./http.js";
import { extractPriceFromHtml, inferProductFacts, plausiblePrice } from "./productFacts.js";

const FACEBOOK_CRAWLER_UA =
  "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)";

export async function recoverMissingPrices(listings, { timeout = 2800, limit = 24 } = {}) {
  const missing = (listings || []).filter((row) => row && row.price == null && row.url).slice(0, limit);
  if (!missing.length) return listings;
  await mapPool(missing, 4, async (row) => {
    const recovered = await recoverOne(row, timeout);
    if (recovered?.price != null) {
      row.price = recovered.price;
      if (recovered.description && !row.description) row.description = recovered.description;
      if (recovered.thumbnail && !row.thumbnail) {
        row.thumbnail = recovered.thumbnail;
        row.images = row.images?.length ? row.images : [recovered.thumbnail];
      }
    }
    return row;
  });
  return listings;
}

async function recoverOne(row, timeout) {
  const fromText = inferProductFacts(row.title, row.description, row.snippet).price;
  if (fromText != null) return { price: fromText };

  const urls = recoveryUrls(row);
  for (const { url, headers } of urls) {
    const page = await readPage(url, { timeout, headers });
    if (!page?.text) continue;
    const extracted = extractProduct(page.text, page.url || url, row.currency || "ETB");
    const price = plausiblePrice(
      extracted.price ||
        extractPriceFromHtml(page.text) ||
        inferProductFacts(extracted.title, extracted.description, page.text.slice(0, 4000)).price,
      `${row.title} ${extracted.title || ""}`,
    );
    if (price != null) {
      return {
        price,
        description: extracted.description || row.description,
        thumbnail: extracted.thumbnail || row.thumbnail,
      };
    }
  }
  return null;
}

export function recoveryUrls(row) {
  const url = String(row?.url || "");
  const urls = [];
  const facebookId = url.match(/marketplace\/item\/(\d{8,})/i)?.[1];
  const telegram = url.match(/t\.me\/([A-Za-z0-9_]+)\/(\d+)/i);
  if (facebookId) {
    urls.push({
      url: `https://www.facebook.com/marketplace/item/${facebookId}/`,
      headers: { "User-Agent": FACEBOOK_CRAWLER_UA, Accept: "text/html" },
    });
  } else if (telegram) {
    urls.push({ url: `https://t.me/${telegram[1]}/${telegram[2]}?embed=1` });
    urls.push({ url: `https://t.me/s/${telegram[1]}/${telegram[2]}` });
  } else if (url) {
    urls.push({ url });
  }
  return urls;
}

async function readPage(url, { timeout, headers } = {}) {
  try {
    return await fetchText(url, {
      timeout,
      maxBytes: 350_000,
      allowHttpError: true,
      headers,
    });
  } catch {
    return curlText(url, { timeout }).catch(() => null);
  }
}

function mapPool(items, concurrency, worker) {
  const out = new Array(items.length);
  let next = 0;
  async function run() {
    while (next < items.length) {
      const index = next;
      next += 1;
      out[index] = await worker(items[index]);
    }
  }
  return Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => run())).then(() => out);
}
