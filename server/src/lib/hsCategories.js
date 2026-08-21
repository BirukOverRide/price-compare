import { classifyEthiopia, ETHIOPIA_FALLBACK } from "../data/ethiopiaTariff.js";

const GENERIC = [
  {
    id: "phones",
    label: "Mobile phones",
    hs: "8517.13",
    dutyRate: 0.2,
    exciseRate: 0,
    unitWeightKg: 0.28,
    unitCbm: 0.002,
    test: /iphone|pixel|galaxy s|oneplus|smartphone|mobile phone/i,
  },
  {
    id: "computers",
    label: "Portable computers",
    hs: "8471.30",
    dutyRate: 0.05,
    exciseRate: 0,
    unitWeightKg: 1.8,
    unitCbm: 0.008,
    test: /macbook|laptop|notebook|chromebook|surface laptop|xps/i,
  },
  {
    id: "audio",
    label: "Headphones & speakers",
    hs: "8518.30",
    dutyRate: 0.2,
    exciseRate: 0,
    unitWeightKg: 0.45,
    unitCbm: 0.004,
    test: /headphone|earbud|airpods|wh-?1000|quietcomfort|speaker/i,
  },
];

const FALLBACK = {
  id: "general",
  label: "General merchandise",
  hs: "9999.00",
  dutyRate: 0.2,
  exciseRate: 0,
  unitWeightKg: 1.2,
  unitCbm: 0.01,
};

export function classifyProduct(query, hints = {}) {
  if (hints.countryCode === "ET") {
    return classifyEthiopia(query, hints);
  }
  const text = [query, hints.title, hints.category, hints.brand].filter(Boolean).join(" ");
  const match = GENERIC.find((entry) => entry.test.test(text));
  const row = { ...(match || FALLBACK) };
  delete row.test;
  return row;
}

export function listHsCategories() {
  return [...GENERIC, FALLBACK].map(({ test, ...rest }) => rest);
}

export { ETHIOPIA_FALLBACK };
