import { convert } from "../lib/money.js";
import { listingMatchesSpecs } from "../lib/specs.js";

const EMPTY = {
  text: "",
  source: "all",
  priced: false,
  condition: "all",
  min: "",
  max: "",
  sort: "match",
  specs: {},
};

export function emptyFilters() {
  return { ...EMPTY, specs: {} };
}

export function filtersActive(filters) {
  return (
    filters.text.trim() ||
    filters.source !== "all" ||
    filters.priced ||
    filters.condition !== "all" ||
    filters.min !== "" ||
    filters.max !== "" ||
    filters.sort !== "match" ||
    Object.values(filters.specs || {}).some(Boolean)
  );
}

export function applyFilters(items, filters, { fromCurrency = "ETB", displayCurrency = "ETB", rates } = {}) {
  const tokens = filters.text
    .toLowerCase()
    .split(/[^a-z0-9]+/i)
    .filter((token) => token.length > 1);
  const min = filters.min === "" ? null : Number(filters.min);
  const max = filters.max === "" ? null : Number(filters.max);

  const next = items.filter((item) => {
    const hay = `${item.title || ""} ${item.store || ""} ${item.condition || ""}`.toLowerCase();
    if (tokens.some((token) => !hay.includes(token))) return false;

    const kind = sourceKind(item);
    if (filters.source !== "all" && kind !== filters.source) return false;

    const price = item.calculated_landed_cost ?? item.price;
    if (filters.priced && price == null) return false;

    if (filters.condition === "new" && isUsed(item)) return false;
    if (filters.condition === "used" && !isUsed(item)) return false;

    if (min != null || max != null) {
      if (price == null) return false;
      const shown = convert(price, fromCurrency, displayCurrency, rates);
      if (shown == null) return false;
      if (min != null && Number.isFinite(min) && shown < min) return false;
      if (max != null && Number.isFinite(max) && shown > max) return false;
    }

    if (!listingMatchesSpecs(item, filters.specs)) return false;
    return true;
  });

  const sorted = [...next];
  if (filters.sort === "low") {
    sorted.sort((a, b) => priceValue(a) - priceValue(b));
  } else if (filters.sort === "high") {
    sorted.sort((a, b) => priceValue(b) - priceValue(a));
  }
  return sorted;
}

export default function SearchFilters({
  filters,
  onChange,
  displayCurrency = "ETB",
  resultCount,
  catalog,
}) {
  function set(key, value) {
    onChange({ ...filters, [key]: value });
  }

  function setSpec(key, value) {
    onChange({ ...filters, specs: { ...(filters.specs || {}), [key]: value } });
  }

  const specFilters = (catalog?.filters || []).filter((row) => row.id !== "condition");

  return (
    <div className="mb-4 rounded-2xl border border-line bg-cream p-3">
      <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
        <label className="block">
          <span className="sr-only">Narrow results</span>
          <input
            value={filters.text}
            onChange={(event) => set("text", event.target.value)}
            placeholder="Narrow by words — 256GB, Pro Max, Black…"
            className="h-10 w-full rounded-xl border border-line bg-paper px-3 text-sm outline-none focus:border-ink"
          />
        </label>
        <select
          value={filters.source}
          onChange={(event) => set("source", event.target.value)}
          className="h-10 rounded-xl border border-line bg-paper px-3 text-sm font-medium"
        >
          <option value="all">All sources</option>
          <option value="website">Websites</option>
          <option value="telegram">Telegram posts</option>
          <option value="facebook">Marketplace</option>
        </select>
        <select
          value={filters.sort}
          onChange={(event) => set("sort", event.target.value)}
          className="h-10 rounded-xl border border-line bg-paper px-3 text-sm font-medium"
        >
          <option value="match">Best match</option>
          <option value="low">Price: low to high</option>
          <option value="high">Price: high to low</option>
        </select>
      </div>

      {specFilters.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {specFilters.map((row) => (
            <label key={row.id} className="block">
              <span className="sr-only">{row.label}</span>
              <select
                value={filters.specs?.[row.id] || ""}
                onChange={(event) => setSpec(row.id, event.target.value)}
                className="h-9 rounded-lg border border-line bg-paper px-2 text-sm"
              >
                <option value="">{row.label}</option>
                {(row.type === "brand" ? catalog.brands.map((brand) => brand.name) : row.options || []).map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      )}

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-1 text-sm text-muted">
          Min {displayCurrency}
          <input
            type="number"
            min="0"
            value={filters.min}
            onChange={(event) => set("min", event.target.value)}
            className="h-9 w-24 rounded-lg border border-line bg-paper px-2 text-sm text-ink outline-none focus:border-ink"
          />
        </label>
        <label className="flex items-center gap-1 text-sm text-muted">
          Max {displayCurrency}
          <input
            type="number"
            min="0"
            value={filters.max}
            onChange={(event) => set("max", event.target.value)}
            className="h-9 w-24 rounded-lg border border-line bg-paper px-2 text-sm text-ink outline-none focus:border-ink"
          />
        </label>
        <select
          value={filters.condition}
          onChange={(event) => set("condition", event.target.value)}
          className="h-9 rounded-lg border border-line bg-paper px-2 text-sm"
        >
          <option value="all">Any condition</option>
          <option value="new">New</option>
          <option value="used">Used</option>
        </select>
        <label className="inline-flex items-center gap-1.5 text-sm">
          <input
            type="checkbox"
            checked={filters.priced}
            onChange={(event) => set("priced", event.target.checked)}
          />
          Priced only
        </label>
        <p className="ml-auto text-xs text-muted">
          {resultCount} match{resultCount === 1 ? "" : "es"}
        </p>
        {filtersActive(filters) && (
          <button type="button" onClick={() => onChange(emptyFilters())} className="text-xs font-semibold text-clay">
            Clear
          </button>
        )}
      </div>
    </div>
  );
}

function sourceKind(item) {
  const kind = item.extras?.marketKind || item.tax_profile?.marketKind;
  if (kind === "telegram" || item.storeDomain === "t.me") return "telegram";
  if (kind === "facebook" || /facebook/.test(item.storeDomain || "")) return "facebook";
  return "website";
}

function isUsed(item) {
  const text = `${item.condition || ""} ${item.title || ""}`;
  return /used|refurb|renewed|open-?box|second|pre-?owned|slightly used/i.test(text);
}

function priceValue(item) {
  const n = item.calculated_landed_cost ?? item.price;
  return n == null ? Number.POSITIVE_INFINITY : n;
}
