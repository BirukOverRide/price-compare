import { POPULAR_CURRENCIES } from "../lib/money.js";

export default function CurrencySelect({ currency, currencies = [], onChange }) {
  const codes = unique(["ETB", ...POPULAR_CURRENCIES, ...currencies]);
  const popular = codes.filter((code) => POPULAR_CURRENCIES.includes(code));
  const rest = codes.filter((code) => !POPULAR_CURRENCIES.includes(code));

  return (
    <label className="block min-w-0">
      <span className="sr-only">Currency</span>
      <select
        value={currency}
        onChange={(event) => onChange(event.target.value)}
        className="h-12 w-full min-w-[5.5rem] rounded-2xl border border-line bg-cream px-3 text-sm font-semibold outline-none focus:border-ink"
        title="Display currency"
      >
        <optgroup label="Common">
          {popular.map((code) => (
            <option key={code} value={code}>
              {code}
            </option>
          ))}
        </optgroup>
        {rest.length > 0 && (
          <optgroup label="All currencies">
            {rest.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </optgroup>
        )}
      </select>
    </label>
  );
}

function unique(list) {
  return [...new Set(list.filter(Boolean))];
}
