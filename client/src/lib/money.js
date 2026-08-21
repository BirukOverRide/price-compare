const FALLBACK_RATES = {
  USD: 1,
  EUR: 0.86,
  GBP: 0.74,
  CAD: 1.37,
  AUD: 1.53,
  JPY: 159,
  INR: 95.5,
  AED: 3.67,
  SAR: 3.75,
  KES: 129,
  ETB: 162,
  CNY: 7.2,
  CHF: 0.8,
};

export const POPULAR_CURRENCIES = ["ETB", "USD", "EUR", "GBP", "AED", "SAR", "KES", "CNY", "INR", "CAD", "AUD", "JPY"];

export function convert(amount, from, to, rates) {
  if (amount == null || !Number.isFinite(Number(amount))) return null;
  if (!from || !to || from === to) return Number(amount);
  const table = rates && Object.keys(rates).length ? rates : FALLBACK_RATES;
  const fromRate = table[from];
  const toRate = table[to];
  if (!fromRate || !toRate) return Number(amount);
  return Math.round((Number(amount) / fromRate) * toRate * 100) / 100;
}

export function formatMoney(amount, currency = "ETB") {
  if (amount == null || !Number.isFinite(Number(amount))) return null;
  const whole = currency === "ETB" || currency === "JPY" || currency === "KRW";
  try {
    return new Intl.NumberFormat(currency === "ETB" ? "en-ET" : "en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: whole ? 0 : 2,
    }).format(amount);
  } catch {
    return `${Math.round(amount).toLocaleString()} ${currency}`;
  }
}

export function displayMoney(amount, fromCurrency, toCurrency, rates) {
  const converted = convert(amount, fromCurrency || "ETB", toCurrency || "ETB", rates);
  return formatMoney(converted, toCurrency || "ETB");
}
