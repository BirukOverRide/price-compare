export default function SearchSuggest({ items = [], open, onPick, activeIndex = -1 }) {
  if (!open || items.length === 0) return null;

  return (
    <ul
      className="absolute inset-x-0 top-[calc(100%+6px)] z-30 max-h-80 overflow-auto rounded-xl border border-line bg-cream py-1 shadow-lg"
      role="listbox"
    >
      {items.slice(0, 8).map((item, index) => (
        <li key={item.id}>
          <button
            type="button"
            role="option"
            aria-selected={index === activeIndex}
            onMouseDown={(event) => {
              event.preventDefault();
              onPick?.(item);
            }}
            className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm ${
              index === activeIndex ? "bg-paper" : "hover:bg-paper"
            }`}
          >
            <span className="min-w-0">
              <span className="block truncate font-medium">{item.name}</span>
              <span className="block text-xs text-muted">
                {item.brand} · {item.category}
              </span>
            </span>
            <span className="shrink-0 text-xs font-semibold text-clay">Compare</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
