export const PERSONAS = {
  consumer: {
    id: "consumer",
    label: "Consumer",
    role: "Retail buyer",
    blurb: "Door-to-door landed cost for one item versus buying locally.",
    defaultQuantity: 1,
    applyWithholding: false,
    freightMode: "courier",
  },
  importer: {
    id: "importer",
    label: "Importer",
    role: "Wholesaler",
    blurb: "Bulk lot, freight by weight, and the full commercial tax stack.",
    defaultQuantity: 20,
    applyWithholding: true,
    freightMode: "cargo",
  },
  retailer: {
    id: "retailer",
    label: "Retailer",
    role: "Local seller",
    blurb: "Competitor shelf prices versus what an import would cost per unit.",
    defaultQuantity: 6,
    applyWithholding: true,
    freightMode: "courier",
  },
};

export function resolvePersona(value) {
  const key = String(value || "consumer")
    .trim()
    .toLowerCase();
  if (key === "wholesale" || key === "wholesaler" || key === "import") return PERSONAS.importer;
  if (key === "seller" || key === "shop" || key === "merchant") return PERSONAS.retailer;
  return PERSONAS[key] || PERSONAS.consumer;
}

export function listPersonas() {
  return Object.values(PERSONAS);
}
