export default function ProductList({
  products,
  categories = [],
  category = "all",
  onCategory,
  onPick,
  query = "",
}) {
  return (
    <section className="mx-auto w-full max-w-5xl px-5 pb-16">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-2xl leading-tight">
            {query ? `Products matching “${query}”` : "Product list"}
          </h2>
          <p className="text-sm text-muted">Pick a product, then we compare store prices and landed cost.</p>
        </div>
        <p className="text-sm text-muted">
          {products.length} product{products.length === 1 ? "" : "s"}
        </p>
      </div>

      <div className="mb-4 flex gap-1 overflow-x-auto" role="tablist" aria-label="Categories">
        {categories.map((entry) => {
          const id = entry.id;
          const active = category === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onCategory?.(id)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-medium ${
                active ? "bg-ink text-cream" : "text-muted hover:text-ink"
              }`}
            >
              {entry.label}
            </button>
          );
        })}
      </div>

      {products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line px-5 py-12 text-center">
          <p className="font-medium">No products in this list.</p>
          <p className="mt-1 text-sm text-muted">Try another word, or pick a category.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-cream">
          {products.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onPick?.(item)}
              className="flex w-full items-center gap-3 border-b border-line px-3 py-3 text-left last:border-0 hover:bg-paper/70 sm:px-4"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-paper text-xs font-semibold">
                {initials(item.brand)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{item.name}</span>
                <span className="block text-xs text-muted">
                  {item.brand} · {item.category}
                </span>
              </span>
              <span className="shrink-0 text-right">
                {item.typicalUsd != null && (
                  <span className="block text-xs text-muted">Usually {usd(item.typicalUsd)}</span>
                )}
                <span className="text-sm font-semibold text-clay">Compare</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function initials(brand) {
  return String(brand || "?")
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function usd(amount) {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `$${Math.round(amount)}`;
  }
}
