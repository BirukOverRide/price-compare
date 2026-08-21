import { ETHIOPIA_LOCAL_HOSTS } from "../data/ethiopiaMarkets.js";
import { ETHIOPIA_SYSTEM } from "../data/ethiopiaTariff.js";
import { classifyProduct } from "./hsCategories.js";
import { money } from "./money.js";
import { estimateFreight } from "./shipping.js";

const PROFILES = {
  ET: {
    code: "ET",
    name: "Ethiopia",
    vatRate: 0.15,
    surtaxRate: 0.1,
    withholdingRate: 0.03,
    scanningRate: 0.0007,
    stacksSurtaxOnVat: true,
    note: "Ethiopia ECC stack: CIF → duty (HS 0–35%) → excise → VAT 15% → surtax 10% on that total → commercial WHT 3% of CIF → scanning 0.07% of CIF.",
  },
  KE: {
    code: "KE",
    name: "Kenya",
    vatRate: 0.16,
    surtaxRate: 0.02,
    withholdingRate: 0,
    stacksSurtaxOnVat: false,
    note: "Duty on CIF, then VAT 16% on CIF+duty+excise, plus a small import declaration levy.",
  },
  NG: {
    code: "NG",
    name: "Nigeria",
    vatRate: 0.075,
    surtaxRate: 0.07,
    withholdingRate: 0,
    stacksSurtaxOnVat: false,
    note: "Duty on CIF, VAT 7.5%, surcharge on CIF+duty.",
  },
  DEFAULT: {
    code: "DEFAULT",
    name: "Standard import",
    vatRate: 0.15,
    surtaxRate: 0,
    withholdingRate: 0,
    stacksSurtaxOnVat: false,
    note: "Duty on CIF, then VAT on CIF+duty+excise.",
  },
};

const LOCAL_HOSTS = {
  ET: ETHIOPIA_LOCAL_HOSTS,
  KE: ["jumia.co.ke", "kilimall.co.ke"],
  NG: ["jumia.com.ng", "konga.com"],
  ZA: ["takealot.com", "makro.co.za"],
  US: ["amazon.com", "walmart.com", "target.com", "bestbuy.com", "costco.com", "newegg.com"],
  GB: ["amazon.co.uk", "argos.co.uk", "currys.co.uk", "johnlewis.com", "ebay.co.uk"],
  IN: ["amazon.in", "flipkart.com"],
};

export function taxProfileFor(countryCode) {
  return PROFILES[countryCode] || PROFILES.DEFAULT;
}

export function isLocalListing(storeDomain = "", countryCode = "") {
  const host = String(storeDomain || "")
    .replace(/^www\./, "")
    .toLowerCase();
  const hints = LOCAL_HOSTS[countryCode] || [];
  return hints.some((hint) => host === hint || host.endsWith(hint));
}

export function stackLandedCost({
  unitPrice,
  currency = "USD",
  quantity,
  persona,
  region,
  query,
  title,
  category,
  storeDomain,
  rates,
  convert,
  formatMoney,
}) {
  if (unitPrice == null || !Number.isFinite(Number(unitPrice)) || Number(unitPrice) <= 0) {
    return null;
  }

  const profile = taxProfileFor(region.countryCode);
  const hs = classifyProduct(query, { title, category, countryCode: region.countryCode });
  const qty = Math.max(1, Number(quantity) || persona.defaultQuantity || 1);
  const local = isLocalListing(storeDomain, region.countryCode);
  const applyWithholding = Boolean(persona.applyWithholding) && !local && profile.withholdingRate > 0;

  const freight = estimateFreight({
    unitPrice,
    quantity: qty,
    unitWeightKg: hs.unitWeightKg,
    unitCbm: hs.unitCbm,
    freightMode: persona.freightMode,
    isLocal: local,
  });

  const cif = freight.cif;
  const dutyRate = local ? 0 : hs.dutyRate;
  const exciseRate = local ? 0 : hs.exciseRate;
  const vatRate = local ? 0 : hs.vatRate ?? profile.vatRate;
  const surtaxRate = local ? 0 : hs.surtaxRate ?? profile.surtaxRate;
  const withholdingRate = applyWithholding ? profile.withholdingRate : 0;
  const scanningRate = local ? 0 : profile.scanningRate || 0;

  const dutyLot = money(cif * dutyRate);
  const afterDuty = money(cif + dutyLot);
  const exciseLot = money(afterDuty * exciseRate);
  const afterExcise = money(afterDuty + exciseLot);
  const vatLot = money(afterExcise * vatRate);
  const surtaxBase = profile.stacksSurtaxOnVat ? money(afterExcise + vatLot) : afterExcise;
  const surtaxLot = money(surtaxBase * surtaxRate);
  const withholdingLot = money(cif * withholdingRate);
  const scanningLot = money(cif * scanningRate);
  const taxesLot = money(dutyLot + exciseLot + vatLot + surtaxLot + withholdingLot + scanningLot);
  const landedLot = money(cif + taxesLot);
  const landedUnit = money(landedLot / qty);
  const per = (amount) => money(amount / qty);

  const toUsd = (amount) => convert(amount, currency, "USD", rates);
  const toLocal = (amount) => convert(amount, currency, region.currency, rates);
  const toEtb = (amount) => convert(amount, currency, "ETB", rates);

  const tax_breakdown = {
    duty: {
      amount: toLocal(per(dutyLot)) ?? per(dutyLot),
      lot: dutyLot,
      rate: dutyRate,
      base: toLocal(per(cif)) ?? per(cif),
      label: "Customs duty",
    },
    excise: {
      amount: toLocal(per(exciseLot)) ?? per(exciseLot),
      lot: exciseLot,
      rate: exciseRate,
      base: toLocal(per(afterDuty)) ?? per(afterDuty),
      label: "Excise tax",
    },
    vat: {
      amount: toLocal(per(vatLot)) ?? per(vatLot),
      lot: vatLot,
      rate: vatRate,
      base: toLocal(per(afterExcise)) ?? per(afterExcise),
      label: "VAT",
    },
    surtax: {
      amount: toLocal(per(surtaxLot)) ?? per(surtaxLot),
      lot: surtaxLot,
      rate: surtaxRate,
      base: toLocal(per(surtaxBase)) ?? per(surtaxBase),
      label: "Import surtax",
    },
    withholding: {
      amount: toLocal(per(withholdingLot)) ?? per(withholdingLot),
      lot: withholdingLot,
      rate: withholdingRate,
      base: toLocal(per(cif)) ?? per(cif),
      label: "Withholding tax",
    },
    scanning: {
      amount: toLocal(per(scanningLot)) ?? per(scanningLot),
      lot: scanningLot,
      rate: scanningRate,
      base: toLocal(per(cif)) ?? per(cif),
      label: "Scanning charge",
    },
    insurance: {
      amount: toLocal(per(freight.insurance)) ?? per(freight.insurance),
      lot: freight.insurance,
      rate: freight.insuranceRate,
      base: toLocal(per(freight.goods + freight.shipping)) ?? per(freight.goods + freight.shipping),
      label: "Insurance",
    },
  };

  return {
    origin: local ? "local" : "import",
    persona: persona.id,
    quantity: qty,
    hs_code: hs.hs,
    hs_label: hs.label,
    category_id: hs.id,
    ethiopia_schedule: region.countryCode === "ET" ? ethiopiaSchedule(hs, profile, applyWithholding) : null,
    original_price: money(unitPrice),
    original_currency: currency,
    estimated_shipping: toLocal(per(freight.shipping)) ?? per(freight.shipping),
    estimated_shipping_lot: freight.shipping,
    estimated_shipping_mode: freight.mode,
    insurance: toLocal(per(freight.insurance)) ?? per(freight.insurance),
    cif_value: toLocal(per(cif)) ?? per(cif),
    cif_lot: cif,
    tax_breakdown,
    calculated_landed_cost: landedUnit,
    landed_lot: landedLot,
    taxes_total: per(taxesLot),
    landed_usd: toUsd(landedUnit),
    landed_etb: toEtb(landedUnit),
    landed_local: toLocal(landedUnit),
    landed_formatted: formatMoney(toLocal(landedUnit) ?? landedUnit, region.currency, region.locale),
    lot_formatted: formatMoney(toLocal(landedLot) ?? landedLot, region.currency, region.locale),
    shipping_formatted: formatMoney(
      toLocal(per(freight.shipping)) ?? per(freight.shipping),
      region.currency,
      region.locale,
    ),
    cif_formatted: formatMoney(toLocal(per(cif)) ?? per(cif), region.currency, region.locale),
    profile: {
      code: profile.code,
      name: profile.name,
      note: profile.note,
    },
    freight: {
      mode: freight.mode,
      weight_kg: freight.weightKg,
      volume_cbm: freight.volumeCbm,
    },
  };
}

function ethiopiaSchedule(hs, profile, applyWithholding) {
  return {
    country: ETHIOPIA_SYSTEM.country,
    hs_code: hs.hs,
    hs_label: hs.label,
    duty_rate: hs.dutyRate,
    excise_rate: hs.exciseRate,
    vat_rate: hs.vatExempt ? 0 : profile.vatRate,
    surtax_rate: hs.surtaxExempt ? 0 : profile.surtaxRate,
    withholding_rate: applyWithholding ? profile.withholdingRate : 0,
    scanning_rate: profile.scanningRate || 0,
    steps: ETHIOPIA_SYSTEM.steps,
    legal: ETHIOPIA_SYSTEM.legal,
    note: profile.note,
  };
}

export function decoratePersonaView(stack, { localBenchmark, persona }) {
  const unit = stack.landed_local ?? stack.calculated_landed_cost;
  if (persona.id === "retailer") {
    const shelf = localBenchmark ?? null;
    const margin = shelf != null ? money(shelf - unit) : null;
    return {
      focus: "competitor_margin",
      local_competitor_price: shelf,
      import_landed_unit: unit,
      implied_margin: margin,
      beats_local: margin != null ? margin > 0 : null,
    };
  }
  if (persona.id === "importer") {
    return {
      focus: "lot_landed",
      units: stack.quantity,
      lot_landed: stack.landed_lot,
      unit_landed: unit,
    };
  }
  return {
    focus: "door_landed",
    sticker: stack.original_price,
    door: unit,
    import_premium: money(unit - stack.original_price),
  };
}
