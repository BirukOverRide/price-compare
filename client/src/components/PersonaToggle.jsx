export default function PersonaToggle({ persona, onChange, compact = false, onLocked }) {
  const options = [
    { id: "consumer", label: "Consumer", hint: "Door-to-door, one item" },
    { id: "importer", label: "Importer", hint: "Subscription", locked: true },
  ];

  return (
    <div className="w-full">
      {!compact && (
        <p className="mb-2 text-center text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
          Who is buying
        </p>
      )}
      <div
        className="grid grid-cols-2 gap-1 rounded-2xl border border-line bg-cream p-1"
        role="tablist"
        aria-label="Buyer persona"
      >
        {options.map((option) => {
          const active = persona === option.id && !option.locked;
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
              className={`rounded-xl px-2 text-center transition ${
                compact ? "py-1.5" : "py-2"
              } ${active ? "bg-moss text-cream" : "text-muted hover:text-ink"}`}
            >
              <span className="block text-sm font-semibold">
                {option.label}
                {option.locked ? " · locked" : ""}
              </span>
              {!compact && <span className="mt-0.5 hidden text-[10px] opacity-80 sm:block">{option.hint}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
