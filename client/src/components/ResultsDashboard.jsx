import { Component, useEffect, useMemo, useState } from "react";
import { listingHref } from "../lib/links.js";
import { groupByShop } from "../lib/shops.js";
import { faviconFor } from "../api.js";
import EthiopiaTaxGuide from "./EthiopiaTaxGuide.jsx";
import LocalVsGlobal from "./LocalVsGlobal.jsx";
import ProductDetail from "./ProductDetail.jsx";
import { displayMoney } from "../lib/money.js";
import RelatedStrip from "./RelatedStrip.jsx";
import ResultCard from "./ResultCard.jsx";
import CategoryPicker from "./CategoryPicker.jsx";
import ModelGuide from "./ModelGuide.jsx";
import SearchFilters, { applyFilters, emptyFilters } from "./SearchFilters.jsx";
import { SEARCH_SOURCES, listingKind } from "./SourceSearch.jsx";

export default function ResultsDashboard({
  data,
  persona,
  displayCurrency = "ETB",
  rates,
  categories = [],
  categoryId,
  catalog,
  onCategory,
  onDepartment,
  onSearch,
  onSource,
  onExtensiveScan,
}) {
  const [stockTab, setStockTab] = useState("all");
  const [shop, setShop] = useState("all");
  const [selected, setSelected] = useState(null);
  const [filters, setFilters] = useState(() => emptyFilters());
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    setShop("all");
    setStockTab("all");
    setFilters(emptyFilters());
  }, [data.query, data.persona, categoryId]);

  const sourceGroups = useMemo(() => {
    const groups = { telegram: [], facebook: [], website: [] };
    for (const item of data.results || []) {
      groups[listingKind(item)].push(item);
    }
    return groups;
  }, [data.results]);
  const shops = useMemo(() => groupByShop(data.results), [data.results]);
  const localItems = useMemo(
    () => data.results.filter((item) => item.origin === "local"),
    [data.results],
  );
  const globalItems = useMemo(
    () => data.results.filter((item) => item.origin === "import"),
    [data.results],
  );
  const showMarketLanes = persona === "consumer" && data.location?.countryCode === "ET";
  const activeShop = shops.find((entry) => entry.id === shop);
  const storeFiltered =
    shop === "all"
      ? data.results
      : shop === "local"
        ? localItems
        : shop === "global"
          ? globalItems
          : activeShop?.items || [];
  const stockCounts = {
    all: storeFiltered.length,
    in_stock: storeFiltered.filter((item) => item.stock === "in_stock").length,
    low_stock: storeFiltered.filter((item) => item.stock === "low_stock").length,
  };
  const stockFiltered = storeFiltered.filter((item) => {
    if (stockTab === "in_stock") return item.stock === "in_stock";
    if (stockTab === "low_stock") return item.stock === "low_stock";
    return true;
  });
  const filtered = applyFilters(stockFiltered, filters, {
    fromCurrency: data.location?.currency || "ETB",
    displayCurrency,
    rates,
  });
  const unpricedSocial = filtered.filter((item) => {
    const kind = listingKind(item);
    const priced = item.price != null || item.calculated_landed_cost != null;
    return !priced && (kind === "telegram" || kind === "facebook");
  });
  const unpricedIds = new Set(unpricedSocial.map((item) => item.id));
  const pricedList = filtered.filter((item) => !unpricedIds.has(item.id));

  const scored = pricedList.filter(
    (item) => (item.calculated_landed_cost ?? item.price) != null && item.stock !== "out_of_stock",
  );
  const best = scored[0] || pricedList.find((item) => item.price != null);
  const bestPrice =
    data.meta.lowestLanded ??
    scored[0]?.calculated_landed_cost ??
    scored[0]?.price ??
    data.meta.lowest?.price ??
    null;
  const worstPrice =
    data.meta.highestLanded ??
    (scored.length ? scored[scored.length - 1].calculated_landed_cost || scored[scored.length - 1].price : 0);

  const guide = catalog?.brands?.length || catalog?.departments?.length ? (
    <ModelGuide
      variant="sidebar"
      catalog={catalog}
      departmentId={categoryId || data.category?.id}
      onDepartment={onDepartment || onCategory}
      onPick={(next, dept) => onSearch?.(next, dept)}
    />
  ) : null;

  return (
    <section className="w-full px-5 pb-16 lg:px-8">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-moss">
            {data.category?.label || "Electronics"} · Exact matches
          </p>
          <h2 className="font-display text-2xl leading-tight">{data.query}</h2>
        </div>
        {best && (
          <p className="text-sm text-muted">
            Lowest door cost{" "}
            <span className="font-semibold text-moss">
              {displayMoney(
                best.calculated_landed_cost ?? best.price,
                data.location?.currency || "ETB",
                displayCurrency,
                rates,
              ) ||
                best.landed_formatted ||
                best.priceFormatted}
            </span>
            <span className="text-muted"> · {best.store}</span>
          </p>
        )}
      </div>

      {guide && (
        <button
          type="button"
          onClick={() => setShowGuide((open) => !open)}
          className="mb-3 h-9 rounded-full border border-line bg-cream px-3 text-sm font-semibold lg:hidden"
        >
          {showGuide ? "Hide models" : "Brands & specs"}
        </button>
      )}

      <div className="lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)] lg:items-start lg:gap-5">
        {guide && (
          <aside className={`mb-4 lg:sticky lg:top-3 lg:mb-0 ${showGuide ? "block" : "hidden lg:block"}`}>
            {guide}
          </aside>
        )}
        <div className="min-w-0">
      {categories.length > 0 && (
        <div className="mb-3">
          <CategoryPicker
            compact
            categories={categories}
            categoryId={categoryId || data.category?.id}
            onSelect={onCategory}
          />
        </div>
      )}

      <div className="mb-4 grid gap-2 sm:grid-cols-3">
        {SEARCH_SOURCES.filter((option) => option.id !== "all").map((option) => {
          const count = sourceGroups[option.id]?.length || 0;
          const active = (data.meta?.source || "all") === option.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onSource?.(option.id)}
              className={`rounded-2xl border px-3 py-2.5 text-left ${
                active ? "border-ink bg-ink text-cream" : "border-line bg-cream hover:border-ink"
              }`}
            >
              <p className="text-sm font-semibold">{option.label}</p>
              <p className={`text-xs ${active ? "text-cream/80" : "text-muted"}`}>
                {count} listing{count === 1 ? "" : "s"} · search only here
              </p>
            </button>
          );
        })}
      </div>

      <div className="mb-4 border-b border-line">
        <div className="-mb-px flex gap-0 overflow-x-auto" role="tablist" aria-label="Shops">
          <ShopTab
            active={shop === "all"}
            onClick={() => setShop("all")}
            label="All shops"
            count={data.results.length}
          />
          {showMarketLanes && (!data.scope || data.scope === "all") && (
            <>
              <ShopTab
                active={shop === "local"}
                onClick={() => setShop("local")}
                label="Local"
                count={localItems.length}
              />
              <ShopTab
                active={shop === "global"}
                onClick={() => setShop("global")}
                label="Global"
                count={globalItems.length}
              />
            </>
          )}
          {shops.map((entry) => (
            <ShopTab
              key={entry.id}
              active={shop === entry.id}
              onClick={() => setShop(entry.id)}
              label={entry.label}
              count={entry.items.length}
              domain={entry.domain}
            />
          ))}
        </div>
      </div>

      <SearchFilters
        filters={filters}
        onChange={setFilters}
        displayCurrency={displayCurrency}
        resultCount={filtered.length}
        catalog={
          catalog?.departments?.length
            ? catalog.departments.find((row) => row.id === (categoryId || data.category?.id)) ||
              catalog.departments[0]
            : catalog
        }
      />

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="text-muted">
          {pricedList.length} priced listing{pricedList.length === 1 ? "" : "s"}
          {unpricedSocial.length
            ? ` · ${unpricedSocial.length} without a listed price`
            : ""}
          {data.meta.fallbackUsed ? " · some demo prices" : ""}
        </p>
        <div className="flex items-center gap-1" role="tablist" aria-label="Stock">
          <StockFilter
            active={stockTab === "all"}
            onClick={() => setStockTab("all")}
            label="All"
            count={stockCounts.all}
          />
          <StockFilter
            active={stockTab === "in_stock"}
            onClick={() => setStockTab("in_stock")}
            label="In stock"
            count={stockCounts.in_stock}
          />
          <StockFilter
            active={stockTab === "low_stock"}
            onClick={() => setStockTab("low_stock")}
            label="Low stock"
            count={stockCounts.low_stock}
          />
        </div>
      </div>

      {data.meta?.partial && (
        <p className="mb-3 text-xs font-medium text-clay">Showing matches as they arrive — scan still running.</p>
      )}
      {data.meta?.canScanDeeper && !data.meta?.partial && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber/30 bg-amber-soft px-4 py-3">
          <div>
            <p className="text-sm font-semibold">
              {data.results.length} listing{data.results.length === 1 ? "" : "s"} at 1× power.
            </p>
            <p className="text-xs text-muted">
              Extensive scan doubles Telegram posts, Facebook Marketplace listings, and shop pages.
            </p>
          </div>
          <button
            type="button"
            onClick={onExtensiveScan}
            className="h-10 rounded-xl bg-ink px-4 text-sm font-semibold text-cream hover:bg-clay"
          >
            Extensive scan · 2×
          </button>
        </div>
      )}
      {data.meta?.scan === "extensive" && (
        <p className="mb-3 text-xs font-medium text-moss">
          Extensive scan complete — 2× coverage of Telegram, Facebook Marketplace, and online shops.
        </p>
      )}

      {pricedList.length === 0 && unpricedSocial.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line px-5 py-12 text-center">
          <p className="font-display text-2xl">No exact matches for this search.</p>
          <p className="mt-1 text-sm text-muted">Try a related search below, or clear the filters.</p>
        </div>
      ) : (
        <>
          {best && (
            <div className="mb-4 overflow-hidden rounded-3xl border border-moss/25 shadow-[0_18px_40px_-28px_rgba(31,107,74,0.7)]">
              <ResultCard
                item={best}
                best
                featured
                bestPrice={bestPrice}
                worstPrice={worstPrice}
                onOpen={setSelected}
                displayCurrency={displayCurrency}
                rates={rates}
              />
            </div>
          )}
          {pricedList.filter((item) => item.id !== best?.id).length > 0 && (
            <div className="overflow-hidden rounded-2xl border border-line">
              {pricedList
                .filter((item) => item.id !== best?.id)
                .map((item) => (
                  <ResultCard
                    key={item.id}
                    item={item}
                    best={false}
                    bestPrice={bestPrice}
                    worstPrice={worstPrice}
                    onOpen={setSelected}
                    displayCurrency={displayCurrency}
                    rates={rates}
                  />
                ))}
            </div>
          )}
          {unpricedSocial.length > 0 && (
            <div className="mt-8">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                Telegram & Facebook · no price listed
              </p>
              <p className="mt-1 mb-3 text-sm text-muted">
                These posts match the product, but the seller did not write a price. Open the listing to ask.
              </p>
              <div className="overflow-hidden rounded-2xl border border-dashed border-line">
                {unpricedSocial.map((item) => (
                  <ResultCard
                    key={item.id}
                    item={item}
                    best={false}
                    bestPrice={bestPrice}
                    worstPrice={worstPrice}
                    onOpen={setSelected}
                    displayCurrency={displayCurrency}
                    rates={rates}
                  />
                ))}
              </div>
            </div>
          )}
        </>
      )}

      <RelatedStrip
        items={[]}
        queries={data.meta.relatedQueries || []}
        displayCurrency={displayCurrency}
        rates={rates}
        fromCurrency={data.location?.currency || "ETB"}
        onSearch={onSearch}
      />

      {(data.meta.related || []).length > 0 && (
        <section className="mt-10">
          <h3 className="font-display text-2xl">Related searches</h3>
          <p className="mt-1 mb-4 text-sm text-muted">
            Other models, trims, and accessories — not an exact match for “{data.query}”.
          </p>
          <div className="overflow-hidden rounded-2xl border border-line">
            {(data.meta.related || []).map((item) => (
              <ResultCard
                key={item.id}
                item={item}
                best={false}
                bestPrice={bestPrice}
                worstPrice={worstPrice}
                onOpen={setSelected}
                displayCurrency={displayCurrency}
                rates={rates}
              />
            ))}
          </div>
        </section>
      )}

      {(showMarketLanes && data.meta.marketGuide) || data.location?.countryCode === "ET" ? (
        <div id="market-guide" className="mt-8 space-y-3 border-t border-line pt-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Market and tax</p>
          {showMarketLanes && data.meta.marketGuide && (
            <LocalVsGlobal
              guide={data.meta.marketGuide}
              displayCurrency={displayCurrency}
              rates={rates}
              fromCurrency={data.location?.currency || "ETB"}
            />
          )}
          {data.location?.countryCode === "ET" && (
            <EthiopiaTaxGuide
              query={data.query}
              schedule={data.results.find((item) => item.ethiopia_schedule)?.ethiopia_schedule}
            />
          )}
        </div>
      ) : null}

      <DetailBoundary item={selected} onClose={() => setSelected(null)}>
        <ProductDetail
          item={selected}
          onClose={() => setSelected(null)}
          bestPrice={bestPrice}
          worstPrice={worstPrice}
          displayCurrency={displayCurrency}
          rates={rates}
        />
      </DetailBoundary>
        </div>
      </div>
    </section>
  );
}

class DetailBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidUpdate(prevProps) {
    if (prevProps.item?.id !== this.props.item?.id && this.state.failed) {
      this.setState({ failed: false });
    }
  }

  render() {
    if (!this.props.item) return null;
    if (this.state.failed) {
      return (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-4" onClick={this.props.onClose}>
          <div
            className="w-full max-w-md rounded-2xl border border-line bg-cream p-5"
            onClick={(event) => event.stopPropagation()}
          >
            <p className="font-display text-xl">This listing could not be opened here.</p>
            <p className="mt-2 text-sm text-muted">The store link still works.</p>
            <a
              href={listingHref(this.props.item)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-xl bg-ink text-sm font-semibold text-cream"
            >
              Open {this.props.item.store || "store"}
            </a>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function ShopTab({ active, onClick, label, count, domain }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-semibold transition ${
        active ? "border-ink text-ink" : "border-transparent text-muted hover:border-line hover:text-ink"
      }`}
    >
      {domain && <img src={faviconFor(domain)} alt="" className="size-4 rounded-sm bg-white" />}
      {label}
      <span className={`rounded-full px-1.5 text-[11px] tabular-nums ${active ? "bg-ink text-cream" : "bg-paper"}`}>
        {count}
      </span>
    </button>
  );
}

function StockFilter({ active, onClick, label, count }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
        active ? "bg-ink text-cream" : "text-muted hover:text-ink"
      }`}
    >
      {label} {count}
    </button>
  );
}
