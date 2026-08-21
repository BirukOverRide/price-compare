import { Facebook, Layers, Send, Store } from "lucide-react";

export const SEARCH_SOURCES = [
  {
    id: "all",
    label: "All Ethiopia",
    blurb: "Telegram, Marketplace, and shops in one scan.",
    Icon: Layers,
  },
  {
    id: "telegram",
    label: "Telegram",
    blurb: "Public shop channels and priced posts.",
    Icon: Send,
  },
  {
    id: "facebook",
    label: "Facebook Marketplace",
    blurb: "Ethiopia Marketplace listings with prices.",
    Icon: Facebook,
  },
  {
    id: "website",
    label: "Online shops",
    blurb: "Jiji and local storefronts we can read.",
    Icon: Store,
  },
];

export default function SourceSearch({ source = "all", onChange, onSearch, compact = false }) {
  if (compact) {
    return (
      <div className="grid grid-cols-4 gap-1 rounded-2xl border border-line bg-cream p-1" role="tablist" aria-label="Search in">
        {SEARCH_SOURCES.map((option) => {
          const active = source === option.id;
          return (
            <button
              key={option.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange?.(option.id)}
              className={`rounded-xl px-1 py-1.5 text-center text-sm font-semibold transition ${
                active ? "bg-ink text-cream" : "text-muted hover:text-ink"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {SEARCH_SOURCES.map((option) => {
        const active = source === option.id;
        const Icon = option.Icon;
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => {
              onChange?.(option.id);
              onSearch?.(option.id);
            }}
            className={`rounded-2xl border px-4 py-3 text-left transition ${
              active ? "border-ink bg-ink text-cream" : "border-line bg-cream hover:border-ink"
            }`}
          >
            <p className="flex items-center gap-2 text-sm font-semibold">
              <Icon className={`size-4 ${active ? "text-cream" : "text-clay"}`} />
              {option.label}
            </p>
            <p className={`mt-1 text-xs ${active ? "text-cream/80" : "text-muted"}`}>{option.blurb}</p>
          </button>
        );
      })}
    </div>
  );
}

export function listingKind(item) {
  const marked = item?.extras?.marketKind;
  if (marked === "telegram" || marked === "facebook" || marked === "website") return marked;
  const domain = String(item?.storeDomain || "");
  if (domain === "t.me" || domain.includes("telegram")) return "telegram";
  if (domain.includes("facebook")) return "facebook";
  return "website";
}
