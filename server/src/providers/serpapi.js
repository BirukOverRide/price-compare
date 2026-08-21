import { config } from "../config.js";
import { fetchJson } from "../lib/http.js";

export async function searchSerpApi(query, region) {
  if (!config.serpapiKey) {
    const err = new Error("SERPAPI_KEY is not configured");
    err.code = "DISABLED";
    throw err;
  }

  const params = new URLSearchParams({
    engine: "google_shopping",
    q: query,
    gl: region.googleGl || "us",
    hl: "en",
    api_key: config.serpapiKey,
    num: "20",
  });

  const { json } = await fetchJson(`https://serpapi.com/search.json?${params}`, {
    timeout: 9000,
  });

  if (json.error) {
    const err = new Error(json.error);
    err.code = "PROVIDER";
    throw err;
  }

  const rows = json.shopping_results || json.immersive_products || [];
  return rows.slice(0, 16).map((row) => ({
    title: row.title,
    titleFull: row.title,
    description: row.snippet || (Array.isArray(row.extensions) ? row.extensions.join(" · ") : null),
    snippet: row.snippet || null,
    price: row.extracted_price ?? row.price,
    listPrice: row.old_price || row.original_price,
    currency: row.currency || region.currency,
    store: row.source,
    url: row.product_link || row.link,
    thumbnail: row.thumbnail,
    images: [row.thumbnail, row.serpapi_thumbnail].filter(Boolean),
    rating: row.rating,
    reviews: row.reviews,
    stock: row.delivery || row.tag || "in stock",
    shipping: row.delivery || null,
    condition: row.second_hand_condition || "New",
    brand: row.brand,
    seller: row.source,
    source: "serpapi",
    extras: {
      productId: row.product_id || row.immersive_product_page_token || "",
      position: row.position != null ? String(row.position) : "",
      tag: row.tag || "",
      extensions: Array.isArray(row.extensions) ? row.extensions.join(", ") : "",
      numberOfComparisons:
        row.number_of_comparisons != null ? String(row.number_of_comparisons) : "",
    },
  }));
}
