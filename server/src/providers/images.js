import { fetchText } from "../lib/http.js";
import { sanitizeUrl } from "../lib/links.js";

export async function searchBingImages(query) {
  const url = `https://www.bing.com/images/search?q=${encodeURIComponent(query)}&first=1`;
  const { text } = await fetchText(url, { timeout: 8000, maxBytes: 900_000 });

  const murls = values(text, /murl&quot;:&quot;(https?:[^&]+)&quot;/g);
  const purls = values(text, /purl&quot;:&quot;(https?:[^&]+)&quot;/g);
  const titles = values(text, /t&quot;:&quot;([^&]+)&quot;/g);

  const out = [];
  const seen = new Set();
  const n = Math.max(murls.length, purls.length);
  for (let i = 0; i < n && out.length < 24; i += 1) {
    const image = sanitizeUrl(decodeBing(murls[i]));
    if (!image || seen.has(image)) continue;
    seen.add(image);
    out.push({
      image,
      url: sanitizeUrl(decodeBing(purls[i])),
      title: decodeBing(titles[i] || query),
    });
  }
  return out;
}

function values(text, pattern) {
  return [...text.matchAll(pattern)].map((match) => match[1]);
}

function decodeBing(value) {
  if (!value) return "";
  return String(value)
    .replace(/\\u0026/g, "&")
    .replace(/\\u002F/gi, "/")
    .replace(/&amp;/g, "&")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"');
}
