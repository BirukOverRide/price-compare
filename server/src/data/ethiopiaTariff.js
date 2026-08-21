/**
 * Ethiopia import tax system — Customs Proclamation 859/2014 (as amended),
 * VAT 15%, surtax 10%, WHT 3% of CIF, excise on scheduled goods.
 *
 * Duty bands used by ECC: 0%, 5%, 10%, 20%, 30%, 35%.
 * Finished consumer goods usually sit at 20–35%. Raw/capital goods 0–10%.
 *
 * Sequential assessment (2merkato / ECC practice):
 *   CIF = FOB + insurance + freight
 *   A Duty      = CIF × duty rate
 *   B Excise    = (CIF + A) × excise rate
 *   C VAT       = (CIF + A + B) × 15%
 *   D Surtax    = (CIF + A + B + C) × 10%
 *   E WHT       = CIF × 3%   (commercial imports)
 *   F Scanning  = CIF × 0.07%
 *   Payable     = A+B+C+D+E+F
 *
 * Manufacturers exempt from surtax and WHT pay a 3% social welfare levy instead.
 */

export const ETHIOPIA_SYSTEM = {
  country: "Ethiopia",
  countryCode: "ET",
  legal: [
    "Customs Proclamation No. 859/2014 and Amendment No. 1160/2019",
    "Excise Tax Proclamation No. 1186/2020",
    "VAT 15% on imports unless exempt",
    "Surtax 10% on most finished imports (base = CIF + duty + excise + VAT)",
    "Withholding 3% of CIF on commercial imports",
    "Social Welfare Levy Reg. 519/2022 — 3% when surtax/WHT are exempt",
  ],
  dutyBands: [0, 0.05, 0.1, 0.2, 0.3, 0.35],
  vatRate: 0.15,
  surtaxRate: 0.1,
  withholdingRate: 0.03,
  scanningRate: 0.0007,
  socialWelfareRate: 0.03,
  steps: [
    { id: "cif", label: "CIF value", formula: "Product price + international freight + insurance (1.5%)" },
    { id: "duty", label: "Customs duty", formula: "CIF × HS duty rate (0 / 5 / 10 / 20 / 30 / 35%)" },
    { id: "excise", label: "Excise tax", formula: "(CIF + duty) × excise rate, if the good is scheduled" },
    { id: "vat", label: "VAT", formula: "(CIF + duty + excise) × 15%" },
    { id: "surtax", label: "Import surtax", formula: "(CIF + duty + excise + VAT) × 10%" },
    { id: "withholding", label: "Withholding tax", formula: "CIF × 3% (commercial importer / retailer)" },
    { id: "scanning", label: "Scanning charge", formula: "CIF × 0.07%" },
  ],
};

function cat(entry) {
  return entry;
}

export const ETHIOPIA_TARIFF = [
  cat({
    id: "phones",
    label: "Mobile phones",
    hs: "8517.13",
    dutyRate: 0.2,
    exciseRate: 0,
    vatExempt: false,
    surtaxExempt: false,
    unitWeightKg: 0.28,
    unitCbm: 0.002,
    test: /iphone|pixel|galaxy s|oneplus|smartphone|mobile phone|redmi|tecno|infinix/i,
  }),
  cat({
    id: "computers",
    label: "Computers & laptops",
    hs: "8471.30",
    dutyRate: 0.2,
    exciseRate: 0,
    unitWeightKg: 1.8,
    unitCbm: 0.008,
    test: /macbook|laptop|notebook|chromebook|surface laptop|xps|imac|desktop pc|computer/i,
  }),
  cat({
    id: "tablets",
    label: "Tablets",
    hs: "8471.30",
    dutyRate: 0.2,
    exciseRate: 0,
    unitWeightKg: 0.7,
    unitCbm: 0.003,
    test: /ipad|tablet|surface pro/i,
  }),
  cat({
    id: "audio",
    label: "Headphones, earphones & speakers",
    hs: "8518.30",
    dutyRate: 0.2,
    exciseRate: 0,
    unitWeightKg: 0.45,
    unitCbm: 0.004,
    test: /headphone|earbud|airpods|wh-?1000|quietcomfort|speaker|soundbar|headset/i,
  }),
  cat({
    id: "televisions",
    label: "Televisions & monitors",
    hs: "8528.72",
    dutyRate: 0.35,
    exciseRate: 0.1,
    unitWeightKg: 12,
    unitCbm: 0.08,
    test: /tv|television|oled|qled|monitor|smart tv/i,
  }),
  cat({
    id: "cameras",
    label: "Cameras",
    hs: "8525.81",
    dutyRate: 0.2,
    exciseRate: 0,
    unitWeightKg: 0.8,
    unitCbm: 0.004,
    test: /camera|gopro|dslr|mirrorless|canon eos|sony a7/i,
  }),
  cat({
    id: "accessories",
    label: "Phone / IT accessories",
    hs: "8517.70",
    dutyRate: 0.2,
    exciseRate: 0,
    unitWeightKg: 0.15,
    unitCbm: 0.001,
    test: /charger|cable|case|protector|power bank|adapter|usb/i,
  }),
  cat({
    id: "appliances",
    label: "Domestic electrical appliances",
    hs: "8508.11",
    dutyRate: 0.2,
    exciseRate: 0,
    unitWeightKg: 3.8,
    unitCbm: 0.04,
    test: /dyson|vacuum|blender|toaster|kettle|microwave|fridge|refrigerator|washing machine|iron/i,
  }),
  cat({
    id: "gaming",
    label: "Video game consoles",
    hs: "9504.50",
    dutyRate: 0.2,
    exciseRate: 0.1,
    unitWeightKg: 2.4,
    unitCbm: 0.02,
    test: /ps5|playstation|xbox|nintendo|switch|console/i,
  }),
  cat({
    id: "watches",
    label: "Wrist watches",
    hs: "9102.11",
    dutyRate: 0.3,
    exciseRate: 0.1,
    unitWeightKg: 0.2,
    unitCbm: 0.001,
    test: /watch|garmin|fitbit|smartwatch/i,
  }),
  cat({
    id: "footwear",
    label: "Footwear",
    hs: "6404.11",
    dutyRate: 0.35,
    exciseRate: 0,
    unitWeightKg: 0.9,
    unitCbm: 0.008,
    test: /nike|adidas|sneaker|shoe|jordan|boot/i,
  }),
  cat({
    id: "apparel",
    label: "Clothing & apparel",
    hs: "6109.10",
    dutyRate: 0.35,
    exciseRate: 0,
    unitWeightKg: 0.4,
    unitCbm: 0.005,
    test: /shirt|dress|jacket|hoodie|jeans|t-?shirt|clothing|apparel/i,
  }),
  cat({
    id: "cosmetics",
    label: "Cosmetics & perfume",
    hs: "3303.00",
    dutyRate: 0.35,
    exciseRate: 0.3,
    unitWeightKg: 0.35,
    unitCbm: 0.002,
    test: /perfume|cologne|lipstick|makeup|cosmetic|lotion/i,
  }),
  cat({
    id: "alcohol",
    label: "Alcoholic beverages",
    hs: "2208.30",
    dutyRate: 0.35,
    exciseRate: 0.5,
    unitWeightKg: 1.4,
    unitCbm: 0.002,
    test: /whisky|wine|beer|vodka|gin|alcohol/i,
  }),
  cat({
    id: "tobacco",
    label: "Tobacco",
    hs: "2402.20",
    dutyRate: 0.35,
    exciseRate: 0.75,
    unitWeightKg: 0.2,
    unitCbm: 0.001,
    test: /cigarette|tobacco|cigar|vape/i,
  }),
  cat({
    id: "vehicles",
    label: "Motor vehicles",
    hs: "8703.23",
    dutyRate: 0.35,
    exciseRate: 0.3,
    unitWeightKg: 1400,
    unitCbm: 12,
    test: /toyota|hyundai|sedan|suv|pickup|vehicle|car\b/i,
  }),
  cat({
    id: "furniture",
    label: "Furniture",
    hs: "9403.60",
    dutyRate: 0.3,
    exciseRate: 0,
    unitWeightKg: 18,
    unitCbm: 0.4,
    test: /sofa|chair|table|mattress|furniture|desk/i,
  }),
  cat({
    id: "toys",
    label: "Toys",
    hs: "9503.00",
    dutyRate: 0.3,
    exciseRate: 0,
    unitWeightKg: 0.8,
    unitCbm: 0.01,
    test: /lego|toy|doll|puzzle/i,
  }),
  cat({
    id: "books",
    label: "Books & printed matter",
    hs: "4901.99",
    dutyRate: 0,
    exciseRate: 0,
    vatExempt: true,
    surtaxExempt: true,
    unitWeightKg: 0.4,
    unitCbm: 0.002,
    test: /book|textbook|novel|isbn/i,
  }),
  cat({
    id: "medicines",
    label: "Medicines",
    hs: "3004.90",
    dutyRate: 0.05,
    exciseRate: 0,
    vatExempt: true,
    surtaxExempt: true,
    unitWeightKg: 0.2,
    unitCbm: 0.001,
    test: /medicine|tablet mg|antibiotic|pharmacy|drug/i,
  }),
  cat({
    id: "medical",
    label: "Medical devices",
    hs: "9018.90",
    dutyRate: 0.05,
    exciseRate: 0,
    surtaxExempt: true,
    unitWeightKg: 1.2,
    unitCbm: 0.01,
    test: /thermometer|oximeter|stethoscope|medical device|bp monitor/i,
  }),
  cat({
    id: "food_staple",
    label: "Staple foods",
    hs: "1001.99",
    dutyRate: 0.05,
    exciseRate: 0,
    vatExempt: true,
    surtaxExempt: true,
    unitWeightKg: 25,
    unitCbm: 0.04,
    test: /wheat|rice|sugar|edible oil|pasta|macaroni/i,
  }),
  cat({
    id: "solar",
    label: "Solar & generating sets",
    hs: "8541.43",
    dutyRate: 0.05,
    exciseRate: 0,
    surtaxExempt: true,
    unitWeightKg: 8,
    unitCbm: 0.05,
    test: /solar panel|inverter|generator|photovoltaic/i,
  }),
  cat({
    id: "tools",
    label: "Hand tools & producer goods",
    hs: "8205.59",
    dutyRate: 0.1,
    exciseRate: 0,
    unitWeightKg: 2.5,
    unitCbm: 0.01,
    test: /drill|wrench|toolbox|angle grinder/i,
  }),
  cat({
    id: "jewelry",
    label: "Jewellery",
    hs: "7113.19",
    dutyRate: 0.35,
    exciseRate: 0.2,
    unitWeightKg: 0.05,
    unitCbm: 0.0005,
    test: /gold ring|necklace|bracelet|jewellery|jewelry/i,
  }),
];

export const ETHIOPIA_FALLBACK = {
  id: "general",
  label: "General finished merchandise",
  hs: "9999.00",
  dutyRate: 0.2,
  exciseRate: 0,
  vatExempt: false,
  surtaxExempt: false,
  unitWeightKg: 1.2,
  unitCbm: 0.01,
};

export function classifyEthiopia(query, hints = {}) {
  const text = [query, hints.title, hints.category, hints.brand].filter(Boolean).join(" ");
  const match = ETHIOPIA_TARIFF.find((entry) => entry.test.test(text));
  const row = { ...(match || ETHIOPIA_FALLBACK) };
  delete row.test;
  return {
    ...row,
    vatRate: row.vatExempt ? 0 : ETHIOPIA_SYSTEM.vatRate,
    surtaxRate: row.surtaxExempt ? 0 : ETHIOPIA_SYSTEM.surtaxRate,
    withholdingRate: ETHIOPIA_SYSTEM.withholdingRate,
    scanningRate: ETHIOPIA_SYSTEM.scanningRate,
  };
}

export function listEthiopiaTariff() {
  return ETHIOPIA_TARIFF.map(({ test, ...rest }) => ({
    ...rest,
    vatRate: rest.vatExempt ? 0 : ETHIOPIA_SYSTEM.vatRate,
    surtaxRate: rest.surtaxExempt ? 0 : ETHIOPIA_SYSTEM.surtaxRate,
    withholdingRate: ETHIOPIA_SYSTEM.withholdingRate,
  }));
}
