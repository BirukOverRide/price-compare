import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { faviconFor } from "../api.js";
import { dealGuidance } from "../lib/benefits.js";
import { imageList, listingHref } from "../lib/links.js";
import { specChips } from "../lib/product.js";
import LandedBreakdown, { TaxLines } from "./LandedBreakdown.jsx";

export default function ResultCard({
  item,
  best,
  bestPrice,
  worstPrice,
  onOpen,
  displayCurrency,
  rates,
  featured = false,
}) {
  const [taxOpen, setTaxOpen] = useState(false);
  const images = imageList(item);
  const image = images[0] || item.thumbnail;
  const href = listingHref(item);
  const deal = dealGuidance(item, { bestPrice, worstPrice });
  const isBest = Boolean(best) || deal.tier === "best";

  return (
    <article
      className={`border-b border-line last:border-0 transition hover:bg-paper/80 ${
        featured ? "border-moss/40 bg-moss-soft/70" : isBest ? "bg-moss-soft/40" : "bg-cream"
      }`}
    >
      <div className={`flex items-start gap-3 px-3 py-3 sm:px-4 ${featured ? "sm:py-5" : ""}`}>
        <button type="button" onClick={() => onOpen?.(item)} className="shrink-0">
          {image ? (
            <img
              src={image}
              alt=""
              referrerPolicy="no-referrer"
              className={`rounded-xl object-cover ${featured ? "h-24 w-24 sm:h-28 sm:w-28" : "h-16 w-16"}`}
              onError={(event) => {
                const next = images[1];
                if (next && event.currentTarget.src !== next) event.currentTarget.src = next;
              }}
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-paper text-[10px] text-muted">
              No photo
            </div>
          )}
        </button>

        <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-start">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <img src={faviconFor(item.storeDomain)} alt="" className="size-3.5 rounded-sm" />
              <p className="text-sm font-semibold">{item.store}</p>
              {item.origin && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                    item.origin === "local" ? "bg-moss-soft text-moss" : "bg-paper text-muted"
                  }`}
                >
                  {item.origin === "local" ? "Local" : "Import"}
                </span>
              )}
              {(featured || isBest) && (
              <span className="rounded-full bg-moss px-2 py-0.5 text-[10px] font-semibold text-cream">
                Best local price
              </span>
            )}
            </div>
            <button
              type="button"
              onClick={() => onOpen?.(item)}
              className="mt-0.5 line-clamp-2 text-left text-sm leading-snug hover:underline"
            >
              {item.title}
            </button>
            {specChips(item).length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {specChips(item).slice(0, 6).map((chip) => (
                  <span key={chip} className="rounded-full bg-paper px-2 py-0.5 text-[11px] font-medium text-ink">
                    {chip}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="sm:w-40 sm:shrink-0 sm:text-right">
            <LandedBreakdown
              item={item}
              compact
              open={taxOpen}
              onToggle={setTaxOpen}
              displayCurrency={displayCurrency}
              rates={rates}
            />
          </div>
        </div>
      </div>

      {taxOpen && (
        <div className="px-3 pb-2 sm:px-4">
          <TaxLines item={item} displayCurrency={displayCurrency} rates={rates} />
        </div>
      )}

      <div className="flex items-center justify-end gap-2 px-3 pb-3 sm:px-4">
        <button
          type="button"
          onClick={() => onOpen?.(item)}
          className="h-8 rounded-lg px-3 text-xs font-medium text-muted hover:text-ink"
        >
          Details
        </button>
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex h-8 items-center gap-1 rounded-lg px-3 text-xs font-semibold ${
            isBest ? "bg-moss text-cream" : "bg-ink text-cream"
          }`}
        >
          Open
          <ArrowUpRight className="size-3" />
        </a>
      </div>
    </article>
  );
}
