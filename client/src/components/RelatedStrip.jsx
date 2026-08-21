import { listingHref } from "../lib/links.js";
import { displayMoney } from "../lib/money.js";

export default function RelatedStrip({ items = [], queries = [], displayCurrency, rates, fromCurrency, onSearch }) {
  if (!items.length && !queries.length) return null;

  return (
    <section className="mt-10">
      <div className="mb-3">
        <h3 className="font-display text-2xl">Related</h3>
        <p className="text-sm text-muted">Close models and extras — not your exact search.</p>
      </div>
      {queries.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {queries.map((query) => (
            <button
              key={query}
              type="button"
              onClick={() => onSearch?.(query)}
              className="rounded-full border border-line bg-cream px-3 py-1.5 text-sm font-medium transition hover:border-ink hover:bg-ink hover:text-cream"
            >
              {query}
            </button>
          ))}
        </div>
      )}
      {items.length > 0 && (
        <div className="-mx-1 flex gap-3 overflow-x-auto pb-2">
          {items.map((item) => {
            const href = listingHref(item);
            const price = displayMoney(
              item.calculated_landed_cost ?? item.price,
              fromCurrency,
              displayCurrency,
              rates,
            );
            return (
              <a
                key={item.id}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="w-44 shrink-0 overflow-hidden rounded-2xl border border-line bg-cream transition hover:-translate-y-0.5 hover:border-ink"
              >
                {item.thumbnail ? (
                  <img src={item.thumbnail} alt="" referrerPolicy="no-referrer" className="h-28 w-full object-cover" />
                ) : (
                  <div className="flex h-28 items-center justify-center bg-paper text-xs text-muted">No photo</div>
                )}
                <div className="p-3">
                  <p className="text-[11px] font-semibold text-muted">{item.store}</p>
                  <p className="mt-0.5 line-clamp-2 text-sm leading-snug">{item.title}</p>
                  <p className="mt-2 font-display text-lg text-moss">{price || "On site"}</p>
                </div>
              </a>
            );
          })}
        </div>
      )}
    </section>
  );
}
