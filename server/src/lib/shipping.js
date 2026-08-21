import { money } from "./money.js";

const COURIER_BASE = 22;
const COURIER_PER_KG = 14;
const AIR_PER_KG = 8.5;
const SEA_PER_CBM = 145;
const SEA_MIN = 95;
const LOCAL_DELIVERY = 4.5;
const INSURANCE_RATE = 0.015;

export function estimateFreight({
  unitPrice,
  quantity,
  unitWeightKg,
  unitCbm,
  freightMode,
  isLocal,
}) {
  const qty = Math.max(1, Number(quantity) || 1);
  const weight = Math.max(0.15, Number(unitWeightKg) || 1) * qty;
  const volume = Math.max(0.002, Number(unitCbm) || 0.01) * qty;
  const goods = money((Number(unitPrice) || 0) * qty);

  if (isLocal) {
    const shipping = money(LOCAL_DELIVERY * Math.min(qty, 4));
    return pack(goods, shipping, 0, "local_delivery", weight, volume, qty);
  }

  if (freightMode === "cargo" && weight >= 80) {
    const shipping = money(Math.max(SEA_MIN, volume * SEA_PER_CBM));
    return pack(goods, shipping, INSURANCE_RATE, "sea_container", weight, volume, qty);
  }

  if (freightMode === "cargo") {
    const shipping = money(Math.max(48, weight * AIR_PER_KG));
    return pack(goods, shipping, INSURANCE_RATE, "air_cargo", weight, volume, qty);
  }

  const shipping = money(COURIER_BASE + weight * COURIER_PER_KG);
  return pack(goods, shipping, INSURANCE_RATE, "courier", weight, volume, qty);
}

function pack(goods, shipping, insuranceRate, mode, weightKg, volumeCbm, quantity) {
  const insurance = money(insuranceRate > 0 ? (goods + shipping) * insuranceRate : 0);
  return {
    goods,
    shipping,
    insurance,
    insuranceRate,
    mode,
    weightKg: money(weightKg),
    volumeCbm: money(volumeCbm),
    quantity,
    cif: money(goods + shipping + insurance),
  };
}
