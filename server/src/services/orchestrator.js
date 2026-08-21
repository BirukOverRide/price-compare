import { config } from "../config.js";
import { convert, getRates } from "../lib/fx.js";

import { isProductPageUrl, storeSearchUrl } from "../lib/links.js";
import { classifyMatch, relatedQueries } from "../lib/match.js";
import { resolveLocation } from "../lib/location.js";
import {
  dedupeAndSort,
  formatMoney,
  normalizeListing,
  summarize,
} from "../lib/normalize.js";
import { resolvePersona } from "../lib/personas.js";
import { matchesScope, resolveScope, storesForScope } from "../lib/scope.js";
import { decoratePersonaView, isLocalListing, stackLandedCost } from "../lib/taxStack.js";
import { isCategoryBrowse, matchesCategory, publicCategory, resolveCategory } from "../lib/category.js";
import { capWithCoverage } from "../lib/coverage.js";
import { listingKind, resolveSource, searchEthiopiaLocal } from "../providers/ethiopiaLocal.js";
import { searchBingImages } from "../providers/images.js";
import { buildMockListings } from "../providers/mock.js";
import { searchSerpApi } from "../providers/serpapi.js";
import { searchWeb } from "../providers/web.js";
import {
  buildCacheKey,
  cloneCacheEntry,
  clearRefreshing,
  getCacheEntry,
  isFresh,
  isRefreshing,
  markRefreshing,
  setCacheEntry,
  sharedRows,
} from "../lib/searchCache.js";

export async function comparePrices(payload, { onProgress } = {}) {
  const started = Date.now();
  const category = resolveCategory(payload.category);
  const typedQuery = String(payload.query || "").trim();
  const query = typedQuery || category?.browseQuery || "";
  if (query.length < 2) {
    const err = new Error("Enter a product name or pick a category.");
    err.status = 400;
    err.code = "VALIDATION";
    throw err;
  }

  const persona = resolvePersona(payload.persona);
  const quantity = Math.max(1, Number(payload.quantity) || persona.defaultQuantity);
  const region = resolveLocation(payload);
  const scope = resolveScope(payload.scope);
  // Every search runs at full scan power — Telegram, Facebook Marketplace, and every
  // Ethiopia website are always swept exhaustively, not just on an opt-in "deep scan".
  const deep = true;
  const source = resolveSource(payload.source);
  const rates = await getRates().catch(() => null);

  const cacheKey = buildCacheKey({
    query,
    categoryId: category?.id || null,
    source,
    scope,
    countryCode: region.countryCode,
    city: region.city,
  });
  const cached = getCacheEntry(cacheKey);

  let collected;
  let providers;
  let fallbackUsed;

  if (isFresh(cached)) {
    // Instant path: a background refresh (or an earlier search) already scanned
    // this exact query recently — skip the network entirely.
    ({ collected, providers, fallbackUsed } = cloneCacheEntry(cached));
  } else if (cached) {
    // Stale: serve what's cached right now so this request doesn't wait, and
    // kick off a live rescan in the background so the *next* search is fresh.
    ({ collected, providers, fallbackUsed } = cloneCacheEntry(cached));
    refreshCacheInBackground(cacheKey, { query, typedQuery, category, region, scope, source, deep });
  } else {
    // Cold: nobody has ever searched this exact query/location/category before —
    // this one request has to pay for the live scan. It still starts from
    // whatever the sibling source tabs already found for this same query, so a
    // cold "all" is never thinner than the tabs that ran before it.
    const scanned = await runLiveScan({ query, typedQuery, category, region, scope, source, deep, persona, quantity, rates, onProgress, seedRows: sharedRows(cacheKey) });
    ({ collected, providers, fallbackUsed } = scanned);
    setCacheEntry(cacheKey, scanned);
  }

  return assembleCompare({
    query,
    typedQuery,
    category,
    persona,
    quantity,
    region,
    scope,
    source,
    deep,
    collected,
    providers,
    rates,
    started,
    fallbackUsed,
    partial: false,
  });
}

function refreshCacheInBackground(cacheKey, { query, typedQuery, category, region, scope, source, deep }) {
  if (isRefreshing(cacheKey)) return;
  markRefreshing(cacheKey);
  runLiveScan({ query, typedQuery, category, region, scope, source, deep, seedRows: sharedRows(cacheKey) })
    .then((scanned) => setCacheEntry(cacheKey, scanned))
    .catch(() => {})
    .finally(() => clearRefreshing(cacheKey));
}

// The actual network scan: fans out to every provider, waits for all of them,
// and falls back to demo data if nothing usable came back live. This is the
// slow part — callers either await it once per cache key (cold path, real user
// waiting) or run it unattended in the background to refresh a stale entry.
async function runLiveScan({ query, typedQuery, category, region, scope, source, deep, persona, quantity, rates, onProgress, seedRows = [] }) {
  const started = Date.now();
  const providers = [];
  const collected = [];
  const wantLocal = scope === "all" || scope === "local";
  const wantWeb = scope === "all" || scope === "aliexpress" || scope === "other";
  const deadline = 0;
  let finished = false;
  let snapshotTimer = null;
  const seenUrls = new Set();

  const pushRows = (rows) => {
    let added = 0;
    for (const row of rows || []) {
      if (!row?.url || seenUrls.has(row.url)) continue;
      seenUrls.add(row.url);
      collected.push(row);
      added += 1;
    }
    if (added && !finished) {
      if (collected.length === added) emitSnapshot();
      else queueSnapshot();
    }
  };

  const emitSnapshot = () => {
    if (!onProgress || finished || !persona) return;
    onProgress({
      type: "snapshot",
      data: assembleCompare({
        query,
        typedQuery,
        category,
        persona,
        quantity,
        region,
        scope,
        source,
        deep,
        collected,
        providers,
        rates: rates || null,
        started,
        fallbackUsed: false,
        partial: true,
      }),
    });
  };

  const queueSnapshot = () => {
    if (!onProgress || snapshotTimer || finished) return;
    snapshotTimer = setTimeout(() => {
      snapshotTimer = null;
      emitSnapshot();
    }, 220);
  };

  // Seed before any job starts: these rows cost nothing, they paint on the very
  // first snapshot, and every provider below dedupes against them by URL.
  if (seedRows.length) {
    pushRows(seedRows);
    providers.push({ name: "shared-cache", status: "ok", count: collected.length, elapsedMs: 0 });
  }

  const jobs = [];
  if (wantWeb && config.serpapiKey) {
    jobs.push(runProvider("serpapi", () => searchSerpApi(query, region), providers, collected, pushRows));
  } else if (!config.serpapiKey) {
    providers.push({ name: "serpapi", status: "skipped", count: 0, error: "No SERPAPI_KEY" });
  }
  if (wantWeb) {
    jobs.push(runProvider("web", () => searchWeb(query, region, { scope }), providers, collected, pushRows));
  }
  if (wantLocal && region.countryCode === "ET") {
    jobs.push(
      runProvider(
        "ethiopia-local",
        async () =>
          searchEthiopiaLocal(query, {
            deep,
            category,
            deadline,
            source,
            onProgress: (event) => {
              if (finished) return;
              if (event?.type === "listings") pushRows(event.rows);
              onProgress?.(event);
            },
          }),
        providers,
        collected,
        pushRows,
      ),
    );
  }

  try {
    await Promise.allSettled(jobs);
  } catch (error) {
    providers.push({
      name: "orchestrator",
      status: "timeout",
      count: 0,
      error: error.message,
    });
  }
  finished = true;
  if (snapshotTimer) clearTimeout(snapshotTimer);

  const liveUseful = collected.filter(
    (row) =>
      row.source !== "mock" &&
      (row.price != null || row.thumbnail || (Array.isArray(row.images) && row.images.length)),
  );
  let fallbackUsed = false;

  if (scope !== "local" && (config.forceMock || liveUseful.length === 0)) {
    const photos = await searchBingImages(query).catch(() => []);
    const scopedRegion = {
      ...region,
      stores: storesForScope(region.stores, scope, region.countryCode),
    };
    if (scopedRegion.stores.length === 0 && scope === "aliexpress") {
      scopedRegion.stores = [
        {
          name: "AliExpress",
          domain: "www.aliexpress.com",
          searchUrl: (text) => storeSearchUrl("aliexpress.com", text),
        },
      ];
    }
    collected.push(...buildMockListings(query, scopedRegion, photos));
    fallbackUsed = liveUseful.length === 0 || config.forceMock;
    providers.push({
      name: "mock",
      status: liveUseful.length === 0 ? "fallback" : "supplement",
      count: scopedRegion.stores.length,
    });
  }

  return { collected, providers, fallbackUsed };
}

function assembleCompare({
  query,
  typedQuery,
  category,
  persona,
  quantity,
  region,
  scope,
  source = "all",
  deep,
  collected,
  providers,
  rates,
  started,
  fallbackUsed,
  partial,
}) {
  const listings = collected
    .map((row) => normalizeListing(row, region, query))
    .filter((item) => item && keepComparedListing(item, typedQuery || query, category))
    .filter((item) => item.source !== "ethiopia-local" || isProductPageUrl(item.url))
    .filter((item) => source === "all" || listingKind(item) === source);

  for (const item of listings) {
    item.convertedPrice = convert(item.price, item.currency, region.currency, rates);
    item.convertedListPrice = convert(item.listPrice, item.currency, region.currency, rates);
    if (item.convertedPrice != null && item.currency !== region.currency) {
      item.convertedFormatted = formatMoney(item.convertedPrice, region.currency, region.locale);
    } else {
      item.convertedFormatted = item.priceFormatted;
    }
    if (item.convertedListPrice != null) {
      item.convertedListFormatted = formatMoney(
        item.convertedListPrice,
        region.currency,
        region.locale,
      );
    }
  }

  listings.sort((a, b) => {
    const left = a.convertedPrice ?? Number.POSITIVE_INFINITY;
    const right = b.convertedPrice ?? Number.POSITIVE_INFINITY;
    if (left === right) return (a.price ?? 0) - (b.price ?? 0);
    return left - right;
  });

  const mapped = listings.map((item) => ({
    ...item,
    price: item.convertedPrice ?? item.price,
    listPrice: item.convertedListPrice ?? item.listPrice,
    currency: item.convertedPrice != null ? region.currency : item.currency,
    priceFormatted:
      item.convertedPrice != null
        ? formatMoney(item.convertedPrice, region.currency, region.locale)
        : item.priceFormatted,
    listPriceFormatted:
      item.convertedListPrice != null
        ? formatMoney(item.convertedListPrice, region.currency, region.locale)
        : item.listPriceFormatted,
    originalPrice: item.price,
    originalListPrice: item.listPrice,
    originalCurrency: item.currency,
  }));

  const localBenchmark = minLocalPrice(mapped, region.countryCode);
  const withLanded = mapped.map((item) =>
    attachLanded(item, {
      persona,
      quantity,
      region,
      query,
      rates,
      localBenchmark,
    }),
  );

  const scoped = sortForPersona(dedupeAndSort(withLanded), persona).filter((item) =>
    matchesScope(item, scope, region.countryCode),
  );
  const browsing = isCategoryBrowse(typedQuery, category);
  const exact = [];
  const related = [];
  for (const item of scoped) {
    if (browsing) {
      exact.push(item);
      continue;
    }
    const match = classifyMatch(item.title, query);
    if (match.tier === "exact") exact.push(item);
    else if (match.tier === "related") related.push(item);
  }
  const results = capWithCoverage(preferPriced(exact), deep ? 160 : 80);
  const relatedResults = capWithCoverage(preferPriced(related), deep ? 96 : 64);
  const landedPrices = results
    .map((item) => item.calculated_landed_cost)
    .filter((value) => value != null);
  const lowestLanded = landedPrices.length ? Math.min(...landedPrices) : null;
  const highestLanded = landedPrices.length ? Math.max(...landedPrices) : null;
  const marketGuide = scope === "all" ? buildMarketGuide(results, region, formatMoney) : null;

  return {
    query,
    category: publicCategory(category),
    scope,
    persona: persona.id,
    quantity,
    location: {
      raw: region.raw,
      city: region.city,
      country: region.country,
      countryCode: region.countryCode,
      currency: region.currency,
      locale: region.locale,
    },
    results,
    meta: {
      sortedBy: persona.id === "retailer" ? "margin_desc" : "landed_asc",
      ...summarize(results, region),
      providers,
      scope,
      fallbackUsed,
      liveCount: results.filter((row) => row.source !== "mock").length,
      elapsedMs: Date.now() - started,
      persona: {
        id: persona.id,
        label: persona.label,
        role: persona.role,
        blurb: persona.blurb,
      },
      quantity,
      lowestLanded,
      highestLanded,
      landedSavings:
        lowestLanded != null && highestLanded != null
          ? Math.round((highestLanded - lowestLanded) * 100) / 100
          : 0,
      landedSavingsFormatted:
        lowestLanded != null && highestLanded != null
          ? formatMoney(highestLanded - lowestLanded, region.currency, region.locale)
          : null,
      marketGuide,
      rates: partial ? null : rates,
      related: relatedResults,
      relatedQueries: relatedQueries(query),
      scan: deep ? "extensive" : "normal",
      scanPower: deep ? 2 : 1,
      source,
      canScanDeeper: !deep,
      partial: Boolean(partial),
      category: publicCategory(category),
    },
  };
}

function preferPriced(items) {
  return [...items].sort((left, right) => {
    const leftPrice = left.price != null || left.calculated_landed_cost != null ? 0 : 1;
    const rightPrice = right.price != null || right.calculated_landed_cost != null ? 0 : 1;
    return leftPrice - rightPrice;
  });
}

function keepComparedListing(item, query, category) {
  if (!item) return false;
  if (category && !matchesCategory(item.title, category)) return false;
  if (isCategoryBrowse(query, category)) return true;
  return item.source === "mock" || classifyMatch(item.title, query).tier !== "none";
}

function attachLanded(item, { persona, quantity, region, query, rates, localBenchmark }) {
  const unitPrice = item.originalPrice ?? item.price;
  const currency = item.originalCurrency || item.currency;
  const stack = stackLandedCost({
    unitPrice,
    currency,
    quantity,
    persona,
    region,
    query,
    title: item.title,
    category: item.category,
    storeDomain: item.storeDomain,
    rates,
    convert,
    formatMoney,
  });

  if (!stack) {
    return {
      ...item,
      original_price: unitPrice ?? null,
      estimated_shipping: null,
      cif_value: null,
      tax_breakdown: null,
      calculated_landed_cost: null,
    };
  }

  return {
    ...item,
    original_price: stack.original_price,
    estimated_shipping: stack.estimated_shipping,
    estimatedShipping: stack.estimated_shipping,
    cif_value: stack.cif_value,
    cifValue: stack.cif_value,
    tax_breakdown: stack.tax_breakdown,
    taxBreakdown: stack.tax_breakdown,
    calculated_landed_cost: stack.landed_local ?? stack.calculated_landed_cost,
    calculatedLandedCost: stack.landed_local ?? stack.calculated_landed_cost,
    landed_formatted: stack.landed_formatted,
    landedFormatted: stack.landed_formatted,
    landed_usd: stack.landed_usd,
    landedUsd: stack.landed_usd,
    landed_etb: stack.landed_etb,
    landedEtb: stack.landed_etb,
    landed_lot: stack.landed_lot,
    lot_formatted: stack.lot_formatted,
    shipping_formatted: stack.shipping_formatted,
    cif_formatted: stack.cif_formatted,
    origin: stack.origin,
    hs_code: stack.hs_code,
    hs_label: stack.hs_label,
    ethiopia_schedule: stack.ethiopia_schedule,
    tax_profile: stack.profile,
    freight: stack.freight,
    persona_view: decoratePersonaView(stack, { localBenchmark, persona }),
    personaView: decoratePersonaView(stack, { localBenchmark, persona }),
  };
}

function sortForPersona(items, persona) {
  return [...items].sort((a, b) => {
    const left = a.calculated_landed_cost ?? a.price ?? Number.POSITIVE_INFINITY;
    const right = b.calculated_landed_cost ?? b.price ?? Number.POSITIVE_INFINITY;
    if (persona.id === "retailer") {
      const marginL = a.persona_view?.implied_margin ?? Number.NEGATIVE_INFINITY;
      const marginR = b.persona_view?.implied_margin ?? Number.NEGATIVE_INFINITY;
      if (marginL !== marginR) return marginR - marginL;
    }
    if (left === right) return (a.price ?? 0) - (b.price ?? 0);
    return left - right;
  });
}

function pickCheapest(items) {
  return [...items]
    .filter((item) => item.calculated_landed_cost != null && item.stock !== "out_of_stock")
    .sort((a, b) => a.calculated_landed_cost - b.calculated_landed_cost)[0] || null;
}

function guideCard(item) {
  if (!item) return null;
  return {
    id: item.id,
    store: item.store,
    title: item.title,
    url: item.url,
    origin: item.origin,
    priceFormatted: item.priceFormatted,
    landed_formatted: item.landed_formatted,
    calculated_landed_cost: item.calculated_landed_cost,
    thumbnail: item.thumbnail,
  };
}

function buildMarketGuide(results, region, formatMoney) {
  if (region.countryCode !== "ET") return null;
  const localBest = pickCheapest(results.filter((item) => item.origin === "local"));
  const globalBest = pickCheapest(results.filter((item) => item.origin === "import"));

  if (!localBest && !globalBest) {
    return {
      enabled: true,
      winner: null,
      headline: "Not enough priced listings yet to compare local vs global.",
      reason: "Search again, or try a more specific product name.",
    };
  }
  if (!localBest) {
    return {
      enabled: true,
      winner: "global",
      headline: `No local Ethiopia listing found. Cheapest import lands at ${globalBest.landed_formatted}.`,
      reason:
        "No priced Jumia, Jiji, Facebook, or Telegram listing matched. The landed figure already includes freight, duty, VAT, and surtax.",
      local: null,
      global: guideCard(globalBest),
      saveFormatted: null,
    };
  }
  if (!globalBest) {
    return {
      enabled: true,
      winner: "local",
      headline: `Buy locally at ${localBest.store} for ${localBest.landed_formatted}.`,
      reason: "No priced global listing survived the scrape. Local is the only door-ready option.",
      local: guideCard(localBest),
      global: null,
      saveFormatted: null,
    };
  }

  const localCost = localBest.calculated_landed_cost;
  const globalCost = globalBest.calculated_landed_cost;
  const winner = localCost <= globalCost ? "local" : "global";
  const save = Math.round(Math.abs(localCost - globalCost) * 100) / 100;
  const saveFormatted = formatMoney(save, region.currency, region.locale);
  const winnerCard = winner === "local" ? localBest : globalBest;
  const loserCard = winner === "local" ? globalBest : localBest;

  return {
    enabled: true,
    winner,
    headline:
      winner === "local"
        ? `Buy locally — ${localBest.store} is ${saveFormatted} cheaper than importing.`
        : `Import wins — ${globalBest.store} lands ${saveFormatted} cheaper than the local shelf.`,
    reason:
      winner === "local"
        ? `After Ethiopian duty, VAT 15%, and surtax 10%, the global option costs ${globalBest.landed_formatted}. Local delivery from ${localBest.store} is ${localBest.landed_formatted}.`
        : `Even after freight and the full Ethiopian tax stack, ${globalBest.store} lands at ${globalBest.landed_formatted} versus ${localBest.store} at ${localBest.landed_formatted}.`,
    local: guideCard(localBest),
    global: guideCard(globalBest),
    save,
    saveFormatted,
    winnerStore: winnerCard.store,
    loserStore: loserCard.store,
  };
}

function minLocalPrice(items, countryCode) {
  const prices = items
    .filter((item) => isLocalListing(item.storeDomain, countryCode) && item.price != null)
    .map((item) => item.price);
  return prices.length ? Math.min(...prices) : null;
}

async function runProvider(name, fn, providers, collected, onRows) {
  const started = Date.now();
  try {
    const rows = await fn();
    const list = Array.isArray(rows) ? rows : [];
    if (onRows) onRows(list);
    else collected.push(...list);
    providers.push({
      name,
      status: list.length ? "ok" : "empty",
      count: list.length,
      elapsedMs: Date.now() - started,
    });
  } catch (error) {
    providers.push({
      name,
      status: error.code === "DISABLED" ? "skipped" : "error",
      count: 0,
      error: error.message,
      elapsedMs: Date.now() - started,
    });
  }
}
