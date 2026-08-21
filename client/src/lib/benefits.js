export function dealGuidance(item, { bestPrice, worstPrice } = {}) {
  const price =
    typeof item?.calculated_landed_cost === "number"
      ? item.calculated_landed_cost
      : typeof item?.price === "number"
        ? item.price
        : null;
  const stock = item?.stock;
  const save = price != null && worstPrice != null ? Math.max(0, worstPrice - price) : 0;
  const nearBest =
    price != null && bestPrice != null && bestPrice > 0 ? (price - bestPrice) / bestPrice : null;

  if (stock === "out_of_stock") {
    return {
      tier: "unavailable",
      label: "Out of stock",
      hint: "No benefit — this listing cannot be bought",
      save,
    };
  }
  if (price == null) {
    return {
      tier: "unknown",
      label: "Check price",
      hint: "Open the store to confirm the live price",
      save: 0,
    };
  }
  if (bestPrice != null && price <= bestPrice) {
    return {
      tier: "best",
      label: "Best price",
      hint: save > 0 ? `You save the most here` : "Lowest price in this comparison",
      save,
    };
  }
  if (nearBest != null && nearBest <= 0.06) {
    return {
      tier: "strong",
      label: "Strong deal",
      hint: "Close to the lowest price",
      save,
    };
  }
  if (worstPrice != null && price >= worstPrice) {
    return {
      tier: "high",
      label: "Highest price",
      hint: "You pay more than other stores",
      save: 0,
    };
  }
  if (bestPrice != null && worstPrice != null && worstPrice > bestPrice) {
    const place = (price - bestPrice) / (worstPrice - bestPrice);
    if (place >= 0.7) {
      return {
        tier: "high",
        label: "Higher price",
        hint: "Cheaper options are available",
        save,
      };
    }
  }
  return {
    tier: "fair",
    label: "Fair price",
    hint: save > 0 ? "A mid-range option" : "Comparable to other stores",
    save,
  };
}

export function stockTone(stock) {
  if (stock === "in_stock") {
    return { className: "bg-moss-soft text-moss", label: "Ready to buy" };
  }
  if (stock === "low_stock") {
    return { className: "bg-amber-soft text-amber", label: "Selling out — act soon" };
  }
  if (stock === "out_of_stock") {
    return { className: "bg-rose-soft text-rose", label: "Unavailable" };
  }
  return { className: "bg-line text-muted", label: "Stock unknown" };
}

export function tierStyles(tier) {
  switch (tier) {
    case "best":
      return {
        border: "#1f6b4a",
        surface: "rgba(31,107,74,0.08)",
        price: "text-moss",
        bar: "bg-moss",
        badge: "bg-moss text-cream",
        cta: "bg-moss text-cream hover:bg-moss/90",
      };
    case "strong":
      return {
        border: "#3d8b63",
        surface: "rgba(31,107,74,0.05)",
        price: "text-moss",
        bar: "bg-moss",
        badge: "bg-moss-soft text-moss",
        cta: "bg-ink text-cream hover:bg-moss",
      };
    case "high":
      return {
        border: "#c24d2c",
        surface: "rgba(194,77,44,0.05)",
        price: "text-clay",
        bar: "bg-clay",
        badge: "bg-clay/10 text-clay",
        cta: "border border-clay text-clay bg-cream hover:bg-clay hover:text-cream",
      };
    case "unavailable":
      return {
        border: "#e2d6c4",
        surface: "rgba(159,18,57,0.04)",
        price: "text-muted",
        bar: "bg-rose",
        badge: "bg-rose-soft text-rose",
        cta: "bg-line text-muted",
      };
    default:
      return {
        border: "#e2d6c4",
        surface: "transparent",
        price: "text-ink",
        bar: "bg-ink",
        badge: "bg-paper text-muted",
        cta: "bg-ink text-cream hover:bg-clay",
      };
  }
}

export function formatSave(amount, currency = "USD", locale = "en-US") {
  if (!amount || amount <= 0) return null;
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${Math.round(amount)}`;
  }
}
