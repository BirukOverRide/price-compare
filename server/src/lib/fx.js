import { fetchJson } from "./http.js";

const FALLBACK_RATES = {
  USD: 1,
  EUR: 0.86,
  GBP: 0.74,
  CAD: 1.37,
  AUD: 1.53,
  NZD: 1.68,
  JPY: 159,
  INR: 95.5,
  AED: 3.67,
  ZAR: 16.2,
  NGN: 1359,
  KES: 129,
  ETB: 162,
  BRL: 5.4,
  MXN: 18.6,
  SGD: 1.28,
};

let cache = { at: 0, rates: FALLBACK_RATES };

export async function getRates() {
  if (Date.now() - cache.at < 1000 * 60 * 60) return cache.rates;
  try {
    const { json } = await fetchJson("https://open.er-api.com/v6/latest/USD", {
      timeout: 4000,
    });
    if (json?.result === "success" && json.rates) {
      cache = { at: Date.now(), rates: { ...FALLBACK_RATES, ...json.rates } };
    }
  } catch {
    cache = { at: Date.now(), rates: FALLBACK_RATES };
  }
  return cache.rates;
}

export function convert(amount, from, to, rates) {
  if (amount == null || !Number.isFinite(Number(amount))) return null;
  if (!from || !to || from === to) return Number(amount);
  const table = rates || FALLBACK_RATES;
  const fromRate = table[from];
  const toRate = table[to];
  if (!fromRate || !toRate) return Number(amount);
  return Math.round(((Number(amount) / fromRate) * toRate) * 100) / 100;
}
