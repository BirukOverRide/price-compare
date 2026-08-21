export async function searchProducts({ query = "", category = "all", limit = 40 } = {}) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (category && category !== "all") params.set("category", category);
  if (limit) params.set("limit", String(limit));
  const res = await fetch(`/api/products?${params}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Product search failed.");
  return data;
}

export async function fetchCatalog(category) {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  const res = await fetch(`/api/catalog?${params}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return { catalog: null };
  return data;
}

export async function fetchShopCategories() {
  const res = await fetch("/api/categories");
  if (!res.ok) return { categories: [] };
  return res.json();
}

export async function fetchProductCategories() {
  const res = await fetch("/api/products/categories");
  if (!res.ok) return { categories: [] };
  return res.json();
}

export async function comparePrices(payload, { signal } = {}) {
  const res = await fetch("/api/compare", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || "Comparison failed. Try again in a moment.");
  }
  return data;
}

export async function fetchScanPlan({ scan = "normal", category, source } = {}) {
  const params = new URLSearchParams();
  if (scan) params.set("scan", scan);
  if (category) params.set("category", category);
  if (source) params.set("source", source);
  const res = await fetch(`/api/scan-plan?${params}`);
  if (!res.ok) return null;
  return res.json();
}

export async function comparePricesStream(payload, { onEvent, signal } = {}) {
  const res = await fetch("/api/compare/stream", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });
  if (!res.ok || !res.body) {
    const data = await comparePrices(payload, { signal });
    onEvent?.("result", data);
    return data;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let result = null;
  let errorMessage = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let sepIndex;
    while ((sepIndex = buffer.indexOf("\n\n")) !== -1) {
      const chunk = buffer.slice(0, sepIndex);
      buffer = buffer.slice(sepIndex + 2);
      if (!chunk || chunk.startsWith(":")) continue; // keepalive ping
      let type = "message";
      let dataLine = "";
      for (const line of chunk.split("\n")) {
        if (line.startsWith("event:")) type = line.slice(6).trim();
        else if (line.startsWith("data:")) dataLine += line.slice(5).trim();
      }
      let body = null;
      try {
        body = dataLine ? JSON.parse(dataLine) : null;
      } catch {
        continue;
      }
      if (type === "result") result = body;
      else if (type === "error") errorMessage = body?.message || "Comparison failed.";
      onEvent?.(type, body);
    }
  }

  if (result) return result;
  throw new Error(errorMessage || "Comparison failed. Try again in a moment.");
}

export async function fetchPersonas() {
  const res = await fetch("/api/personas");
  if (!res.ok) return { personas: [] };
  return res.json();
}

export async function fetchFx() {
  const res = await fetch("/api/fx");
  if (!res.ok) return { default: "ETB", currencies: ["ETB", "USD", "EUR"], rates: { ETB: 162, USD: 1, EUR: 0.86 } };
  return res.json();
}

export async function fetchRegions() {
  const res = await fetch("/api/regions");
  if (!res.ok) return { regions: [] };
  return res.json();
}

export async function detectIpLocation() {
  const res = await fetch("/api/geo/ip");
  if (!res.ok) throw new Error("Could not detect location from IP");
  return res.json();
}

export async function reverseGeocode(lat, lng) {
  const res = await fetch("/api/geo/reverse", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ lat, lng }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Could not resolve coordinates");
  return data;
}

export function stockLabel(stock) {
  if (stock === "in_stock") return "In stock";
  if (stock === "low_stock") return "Low stock";
  if (stock === "out_of_stock") return "Out of stock";
  return "Stock unknown";
}

export function faviconFor(domain) {
  if (!domain) return "";
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`;
}
