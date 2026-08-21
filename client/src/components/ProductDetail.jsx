import { ArrowUpRight, Star, X } from "lucide-react";
import { faviconFor, stockLabel } from "../api.js";
import { dealGuidance, formatSave, stockTone } from "../lib/benefits.js";
import { imageList, isSafeOutbound, listingHref } from "../lib/links.js";
import { detailRows, sourceLabel, specRows } from "../lib/product.js";
import EthiopiaTaxGuide from "./EthiopiaTaxGuide.jsx";
import LandedBreakdown from "./LandedBreakdown.jsx";

export default function ProductDetail({ item, onClose, bestPrice, worstPrice, displayCurrency, rates }) {
  if (!item) return null;
  const images = imageList(item);
  const image = images[0] || item.thumbnail;
  const rows = detailRows(item);
  const href = listingHref(item);
  const deal = dealGuidance(item, { bestPrice, worstPrice });
  const stock = stockTone(item.stock);
  const saved = formatSave(deal.save, item.currency);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/40" onClick={onClose}>
      <aside
        className="flex h-full w-full max-w-md flex-col overflow-y-auto bg-cream shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-line bg-cream px-4 py-3">
          <div className="flex items-center gap-2">
            <img src={faviconFor(item.storeDomain)} alt="" className="size-5 rounded-md bg-white" />
            <div>
              <p className="text-sm font-semibold">{item.store}</p>
              <p className="text-[11px] text-muted">{sourceLabel(item.source)}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-line p-2 text-muted hover:text-ink"
            aria-label="Close details"
          >
            <X className="size-4" />
          </button>
        </div>

        {image && (
          <img
            src={image}
            alt={item.title}
            referrerPolicy="no-referrer"
            className="h-48 w-full object-cover"
          />
        )}

        <div className="px-4 py-4">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
            {deal.tier !== "unavailable" && (
              <span className="rounded-full bg-paper px-2 py-0.5">{deal.label}</span>
            )}
            <span className={`rounded-full px-2 py-0.5 ${stock.className}`}>{stockLabel(item.stock)}</span>
            {saved && item.stock !== "out_of_stock" && (
              <span className="rounded-full bg-moss px-2 py-0.5 text-cream">Save {saved}</span>
            )}
          </div>
          <h2 className="mt-2 font-display text-xl leading-snug">{item.title}</h2>
          {item.rating != null && (
            <p className="mt-1 inline-flex items-center gap-1 text-sm text-muted">
              <Star className="size-3.5 fill-clay text-clay" />
              {item.rating}
              {item.reviews != null ? ` · ${Intl.NumberFormat().format(item.reviews)} reviews` : ""}
            </p>
          )}

          <div className="mt-4">
            <LandedBreakdown item={item} openByDefault displayCurrency={displayCurrency} rates={rates} />
          </div>

          {specRows(item).length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Specs</p>
              <dl className="mt-2 divide-y divide-line rounded-xl border border-line">
                {specRows(item).map(([label, value]) => (
                  <div key={label} className="grid grid-cols-[7rem_1fr] gap-2 px-3 py-2 text-sm">
                    <dt className="text-muted">{label}</dt>
                    <dd className="font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {item.ethiopia_schedule && (
            <div className="mt-4">
              <EthiopiaTaxGuide schedule={item.ethiopia_schedule} />
            </div>
          )}

          {item.description && <p className="mt-4 text-sm leading-6 text-ink/80">{item.description}</p>}

          {Array.isArray(item.features) && item.features.length > 0 && (
            <ul className="mt-4 list-disc space-y-1 pl-5 text-sm">
              {item.features.slice(0, 8).map((feature, index) => (
                <li key={`${index}-${feature}`}>{String(feature)}</li>
              ))}
            </ul>
          )}

          <details className="mt-5">
            <summary className="cursor-pointer text-sm font-semibold">All source fields</summary>
            <dl className="mt-2 divide-y divide-line rounded-xl border border-line">
              {rows.map(([label, value], index) => (
                <div key={`${label}-${index}`} className="grid grid-cols-[120px_1fr] gap-2 px-3 py-2 text-xs">
                  <dt className="text-muted">{label}</dt>
                  <dd className="break-words font-medium">
                    {isSafeOutbound(value) ? (
                      <a
                        href={listingHref({ ...item, url: value })}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-clay underline"
                      >
                        {String(value)}
                      </a>
                    ) : (
                      String(value)
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </details>

          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-ink text-sm font-semibold text-cream"
          >
            Open original listing
            <ArrowUpRight className="size-4" />
          </a>
        </div>
      </aside>
    </div>
  );
}
