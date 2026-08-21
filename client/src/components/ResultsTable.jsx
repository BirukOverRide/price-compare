import { ArrowUpRight } from "lucide-react";
import { faviconFor, stockLabel } from "../api.js";
import { dealGuidance, formatSave, stockTone, tierStyles } from "../lib/benefits.js";
import { imageList, listingHref } from "../lib/links.js";

export default function ResultsTable({ results, bestId, bestPrice, worstPrice, onOpen }) {
  return (
    <div className="overflow-hidden rounded-3xl border border-line bg-cream">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1100px] text-left text-sm">
          <thead className="border-b border-line text-[11px] uppercase tracking-[0.16em] text-muted">
            <tr>
              <th className="px-5 py-4 font-medium">Benefit</th>
              <th className="px-5 py-4 font-medium">Store</th>
              <th className="px-5 py-4 font-medium">Product</th>
              <th className="px-5 py-4 font-medium">Sticker</th>
              <th className="px-5 py-4 font-medium">Duty</th>
              <th className="px-5 py-4 font-medium">VAT</th>
              <th className="px-5 py-4 font-medium">Surtax</th>
              <th className="px-5 py-4 font-medium">Landed</th>
              <th className="px-5 py-4 font-medium">You save</th>
              <th className="px-5 py-4 font-medium">Stock</th>
              <th className="px-5 py-4 font-medium">Link</th>
            </tr>
          </thead>
          <tbody>
            {results.map((item) => {
              const thumb = imageList(item)[0] || item.thumbnail;
              const deal = dealGuidance(item, { bestPrice, worstPrice });
              const look = tierStyles(deal.tier);
              const stock = stockTone(item.stock);
              const saved = formatSave(deal.save, item.currency);
              return (
                <tr
                  key={item.id}
                  className="border-b border-line/70 last:border-0"
                  style={{ background: item.id === bestId ? look.surface : "transparent" }}
                >
                  <td className="px-5 py-4">
                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${look.badge}`}>
                      {deal.label}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2 font-medium">
                      <img src={faviconFor(item.storeDomain)} alt="" className="size-4 rounded-sm" />
                      {item.store}
                    </div>
                  </td>
                  <td className="max-w-sm px-5 py-4">
                    <div className="flex gap-3">
                      {thumb && (
                        <img
                          src={thumb}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="h-12 w-12 shrink-0 rounded-lg object-cover"
                        />
                      )}
                      <div>
                        <button
                          type="button"
                          onClick={() => onOpen?.(item)}
                          className="text-left font-medium hover:underline"
                        >
                          {item.title}
                        </button>
                        <p className="mt-1 text-xs" style={{ color: look.border }}>
                          {deal.hint}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-display text-lg text-muted">{item.priceFormatted}</p>
                  </td>
                  <td className="px-5 py-4 text-sm">{taxCell(item, "duty")}</td>
                  <td className="px-5 py-4 text-sm">{taxCell(item, "vat")}</td>
                  <td className="px-5 py-4 text-sm">{taxCell(item, "surtax")}</td>
                  <td className="px-5 py-4">
                    <p className={`font-display text-lg ${look.price}`}>
                      {item.landed_formatted || item.priceFormatted}
                    </p>
                    {item.origin === "import" && (
                      <p className="text-[11px] text-muted">CIF {item.cif_formatted || item.cif_value}</p>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    {saved ? <span className="font-semibold text-moss">{saved}</span> : <span className="text-muted">—</span>}
                  </td>
                  <td className="px-5 py-4">
                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${stock.className}`}>
                      {stockLabel(item.stock)}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <a
                      href={listingHref(item)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center gap-1 font-semibold ${
                        deal.tier === "best" ? "text-moss" : "text-clay"
                      } hover:underline`}
                    >
                      Open <ArrowUpRight className="size-3.5" />
                    </a>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function taxCell(item, key) {
  const entry = item?.tax_breakdown?.[key] || item?.taxBreakdown?.[key];
  if (!entry) return "—";
  const amount = Number(entry.amount) || 0;
  const rate = entry.rate != null ? `${Math.round(entry.rate * 1000) / 10}%` : "";
  try {
    const formatted = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: item.currency || "USD",
      maximumFractionDigits: 0,
    }).format(amount);
    return (
      <span>
        {formatted}
        {rate ? <span className="block text-[10px] text-muted">{rate}</span> : null}
      </span>
    );
  } catch {
    return String(amount);
  }
}
