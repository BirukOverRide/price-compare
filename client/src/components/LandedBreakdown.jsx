import { useState } from "react";
import { displayMoney } from "../lib/money.js";

export default function LandedBreakdown({
  item,
  openByDefault = false,
  compact = false,
  open: openProp,
  onToggle,
  displayCurrency = "ETB",
  rates,
}) {
  const [internalOpen, setInternalOpen] = useState(openByDefault);
  const open = openProp ?? internalOpen;
  const stack = item?.tax_breakdown || item?.taxBreakdown;
  const from = item.currency || item.originalCurrency || "ETB";

  if (!stack || item.calculated_landed_cost == null) {
    const listed = displayMoney(item.price, from, displayCurrency, rates) || item.priceFormatted;
    return listed ? (
      <p className={`font-display ${compact ? "text-xl" : "text-2xl"}`}>{listed}</p>
    ) : (
      <p className={`text-muted ${compact ? "text-sm" : "text-base"}`}>No price in listing</p>
    );
  }

  function toggle() {
    const next = !open;
    if (onToggle) onToggle(next);
    else setInternalOpen(next);
  }

  return (
    <div>
      {compact ? (
        <div>
          <p className="text-[11px] text-muted line-through">
            {displayMoney(item.price, from, displayCurrency, rates) || item.priceFormatted}
          </p>
          <p className="font-display text-xl leading-none text-moss">
            {displayMoney(item.calculated_landed_cost, from, displayCurrency, rates) || item.landed_formatted}
          </p>
        </div>
      ) : (
        <div className="flex items-baseline justify-between gap-3">
          <div>
            <p className="text-xs text-muted">Listed</p>
            <p className="text-sm text-muted line-through">
              {displayMoney(item.price, from, displayCurrency, rates) || item.priceFormatted}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-moss">You pay</p>
            <p className="font-display text-2xl leading-none text-moss">
              {displayMoney(item.calculated_landed_cost, from, displayCurrency, rates) || item.landed_formatted}
            </p>
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={toggle}
        className={`font-semibold text-ink underline-offset-2 hover:underline ${
          compact ? "mt-1 text-[11px]" : "mt-2 text-xs"
        }`}
      >
        {open ? "Hide tax" : "Show tax"}
      </button>
      {open && !compact && <TaxLines item={item} displayCurrency={displayCurrency} rates={rates} />}
    </div>
  );
}

export function TaxLines({ item, displayCurrency = "ETB", rates }) {
  const stack = item?.tax_breakdown || item?.taxBreakdown;
  if (!stack) return null;
  const from = item.currency || item.originalCurrency || "ETB";
  const show = (amount, source = from) => displayMoney(amount, source, displayCurrency, rates);
  const rows = [
    ["Product", show(item.original_price, item.originalCurrency || from)],
    ["Shipping", show(item.estimated_shipping)],
    ["CIF", show(item.cif_value)],
    ["Duty", taxLine(stack.duty, show)],
    ["Excise", taxLine(stack.excise, show)],
    ["VAT 15%", taxLine(stack.vat, show)],
    ["Surtax 10%", taxLine(stack.surtax, show)],
    ["Withholding", taxLine(stack.withholding, show)],
  ].filter(([, value]) => value);

  return (
    <dl className="mt-2 divide-y divide-line rounded-xl border border-line">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-3 px-3 py-1.5 text-xs">
          <dt className="text-muted">{label}</dt>
          <dd className="font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function taxLine(entry, show) {
  if (!entry || !entry.amount) return null;
  const amount = show(entry.amount);
  if (!amount) return null;
  return `${amount} (${pct(entry.rate)})`;
}

function pct(rate) {
  const n = Number(rate) || 0;
  if (n < 0.01 && n > 0) return `${(n * 100).toFixed(2)}%`;
  return `${Math.round(n * 100)}%`;
}
