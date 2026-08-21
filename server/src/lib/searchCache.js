// Caches the *raw scrape results* for a given search (query + category + source +
// scope + location) so a repeat search skips the live network scan entirely and
// only re-runs the fast, local persona/landed-cost computation on top of it.
//
// Stale-while-revalidate: once an entry expires, it's still served immediately,
// while a background rescan refreshes it for the *next* request — a user only
// ever waits on the network for a search key nobody has ever searched before.

const TTL_MS = 5 * 60 * 1000;
const MAX_ENTRIES = 500;
// A row scraped longer ago than this is never carried into another source tab's
// scan. Without an age of its own, a shared row would live forever: tab A seeds
// tab B, B's entry gets a fresh timestamp, B seeds A again, and a dead listing
// keeps getting re-adopted. `scrapedAt` is stamped once, at first capture, and
// travels with the row so re-seeding can't launder its age.
const SHARE_MAX_AGE_MS = 15 * 60 * 1000;
// Position of `source` inside the cache key — the one field entries may differ
// on and still be worth sharing rows across.
const SOURCE_FIELD = 2;

const cache = new Map();
const refreshing = new Set();

export function buildCacheKey({ query, categoryId, source, scope, countryCode, city }) {
  return [
    String(query || "").trim().toLowerCase(),
    categoryId || "",
    source || "all",
    scope || "all",
    countryCode || "",
    String(city || "").trim().toLowerCase(),
  ].join("|");
}

export function getCacheEntry(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  // Touch it so a hot key survives eviction ahead of cold ones (Map keeps insertion order).
  cache.delete(key);
  cache.set(key, entry);
  return entry;
}

export function isFresh(entry) {
  return Boolean(entry) && Date.now() - entry.timestamp < TTL_MS;
}

export function setCacheEntry(key, { collected, providers, fallbackUsed }) {
  const now = Date.now();
  cache.set(key, {
    // Stamp first capture only — a row that arrived here via sharedRows keeps
    // the age it was actually scraped at.
    collected: (collected || []).map((row) => (row?.scrapedAt ? row : { ...row, scrapedAt: now })),
    providers: providers || [],
    fallbackUsed: Boolean(fallbackUsed),
    timestamp: now,
  });
  while (cache.size > MAX_ENTRIES) {
    const oldest = cache.keys().next().value;
    cache.delete(oldest);
  }
}

// Rows this exact search hasn't scraped itself, but a sibling search on another
// source tab already has. The scan behind each tab differs only in which sources
// it visits, so a Telegram row found by the Telegram tab is a perfectly good
// Telegram row for an "all" scan — and an "all" row is a good website row once
// the caller filters by listing kind. Seeding these costs no network at all,
// which is what makes "all" a superset of the tabs instead of half of each.
export function sharedRows(key) {
  const parts = String(key).split("|");
  const now = Date.now();
  const rows = [];
  const seen = new Set();

  for (const [otherKey, entry] of cache) {
    if (otherKey === key) continue;
    const other = otherKey.split("|");
    if (other.length !== parts.length) continue;
    if (!parts.every((part, index) => index === SOURCE_FIELD || part === other[index])) continue;

    for (const row of entry.collected) {
      // Demo listings are a per-scan fallback, not a finding — never let one
      // tab's placeholder rows leak into another tab's results.
      if (!row?.url || row.source === "mock" || seen.has(row.url)) continue;
      const scrapedAt = row.scrapedAt || entry.timestamp;
      if (now - scrapedAt > SHARE_MAX_AGE_MS) continue;
      seen.add(row.url);
      rows.push({ ...row, scrapedAt });
    }
  }

  return rows;
}

// Defensive shallow copy so nothing downstream can mutate the cached rows in place.
export function cloneCacheEntry(entry) {
  return {
    collected: entry.collected.map((row) => ({ ...row })),
    providers: entry.providers.map((row) => ({ ...row })),
    fallbackUsed: entry.fallbackUsed,
  };
}

export function isRefreshing(key) {
  return refreshing.has(key);
}

export function markRefreshing(key) {
  refreshing.add(key);
}

export function clearRefreshing(key) {
  refreshing.delete(key);
}
