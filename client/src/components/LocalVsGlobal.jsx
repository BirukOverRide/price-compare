import { listingHref } from "../lib/links.js";
import { displayMoney } from "../lib/money.js";

export default function LocalVsGlobal({ guide, displayCurrency = "ETB", rates, fromCurrency = "ETB" }) {
  if (!guide?.enabled) return null;

  return (
    <section className="rounded-2xl border border-line bg-cream p-4">
      <p className="text-sm font-semibold">{guide.headline}</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Side
          label="Local"
          card={guide.local}
          win={guide.winner === "local"}
          displayCurrency={displayCurrency}
          rates={rates}
          fromCurrency={fromCurrency}
        />
        <Side
          label="Global after tax"
          card={guide.global}
          win={guide.winner === "global"}
          displayCurrency={displayCurrency}
          rates={rates}
          fromCurrency={fromCurrency}
        />
      </div>
    </section>
  );
}

function Side({ label, card, win, displayCurrency, rates, fromCurrency }) {
  return (
    <div className={`rounded-xl border px-3 py-3 ${win ? "border-moss bg-moss-soft" : "border-line"}`}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{label}</p>
        {win && <span className="text-xs font-semibold text-moss">Choose this</span>}
      </div>
      {card ? (
        <>
          <p className="mt-1 text-sm">{card.store}</p>
          <p className="font-display text-xl">
            {displayMoney(card.calculated_landed_cost ?? card.price, fromCurrency, displayCurrency, rates) ||
              card.landed_formatted ||
              card.priceFormatted}
          </p>
          <a
            href={listingHref(card)}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-semibold text-clay hover:underline"
          >
            Open
          </a>
        </>
      ) : (
        <p className="mt-2 text-sm text-muted">No priced listing</p>
      )}
    </div>
  );
}
