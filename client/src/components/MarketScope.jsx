const OPTIONS = [
  { id: "local", label: "Local" },
  { id: "all", label: "All", locked: true },
  { id: "aliexpress", label: "AliExpress", locked: true },
  { id: "other", label: "Other stores", locked: true },
];

export default function MarketScope({ scope, onChange, onLocked }) {
  return (
    <div className="grid grid-cols-4 gap-1 rounded-2xl border border-line bg-cream p-1" role="tablist" aria-label="Search in">
      {OPTIONS.map((option) => {
        const active = scope === option.id && !option.locked;
        return (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => {
              if (option.locked) {
                onLocked?.(option.id);
                return;
              }
              onChange(option.id);
            }}
            className={`rounded-xl px-1 py-1.5 text-center text-sm font-semibold transition ${
              active ? "bg-ink text-cream" : "text-muted hover:text-ink"
            }`}
          >
            {option.label}
            {option.locked ? " · locked" : ""}
          </button>
        );
      })}
    </div>
  );
}
