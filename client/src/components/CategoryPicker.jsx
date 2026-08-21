import { Building2, Car, Cpu, Home, Shirt, Smartphone, Laptop, Tv, Headphones, Camera, Gamepad2 } from "lucide-react";

const ICONS = {
  cpu: Cpu,
  car: Car,
  shirt: Shirt,
  home: Home,
  building: Building2,
  phones: Smartphone,
  computers: Laptop,
  tvs: Tv,
  audio: Headphones,
  cameras: Camera,
  gaming: Gamepad2,
};

export default function CategoryPicker({
  categories = [],
  categoryId = "electronics",
  onSelect,
  onLocked,
  compact = false,
}) {
  const live = categories.filter((row) => row.enabled);
  const soon = categories.filter((row) => !row.enabled);
  const active = categories.find((row) => row.id === categoryId) || live.find((row) => row.id === categoryId?.parentId) || live[0];
  const childId = active?.children?.some((row) => row.id === categoryId) ? categoryId : null;

  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {live.map((row) => (
          <button
            key={row.id}
            type="button"
            onClick={() => onSelect?.(row.id)}
            className={`rounded-full px-3 py-1 text-sm font-semibold ${
              (categoryId === row.id || active?.id === row.id) && !childId
                ? "bg-ink text-cream"
                : "border border-line bg-cream text-ink hover:border-ink"
            }`}
          >
            {row.label}
          </button>
        ))}
        {(active?.children || []).map((child) => (
          <button
            key={child.id}
            type="button"
            onClick={() => onSelect?.(child.id)}
            className={`rounded-full px-3 py-1 text-sm ${
              childId === child.id ? "bg-clay text-cream" : "text-muted hover:text-ink"
            }`}
          >
            {child.label}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="mt-8 w-full">
      <p className="text-center text-xs font-semibold uppercase tracking-[0.16em] text-muted">Shop by category</p>
      <div className="mt-3 grid gap-2">
        {live.map((row) => {
          const Icon = ICONS[row.icon] || Cpu;
          const selected = active?.id === row.id;
          return (
            <button
              key={row.id}
              type="button"
              onClick={() => onSelect?.(row.id)}
              className={`flex w-full items-start gap-3 rounded-2xl border px-4 py-3 text-left transition ${
                selected ? "border-ink bg-ink text-cream" : "border-line bg-cream hover:border-ink"
              }`}
            >
              <span
                className={`mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl ${
                  selected ? "bg-cream/15" : "bg-paper"
                }`}
              >
                <Icon className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block font-display text-xl leading-tight">{row.label}</span>
                <span className={`mt-0.5 block text-sm ${selected ? "text-cream/75" : "text-muted"}`}>
                  {row.description}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {active?.children?.length > 0 && (
        <div className="mt-3 flex flex-wrap justify-center gap-1.5">
          {active.children.map((child) => {
            const Icon = ICONS[child.id];
            return (
              <button
                key={child.id}
                type="button"
                onClick={() => onSelect?.(child.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium ${
                  childId === child.id ? "border-ink bg-ink text-cream" : "border-line bg-cream hover:border-ink"
                }`}
              >
                {Icon ? <Icon className="size-3.5" /> : null}
                {child.label}
              </button>
            );
          })}
        </div>
      )}

      {soon.length > 0 && (
        <div className="mt-5">
          <p className="text-center text-xs text-muted">More categories coming next</p>
          <div className="mt-2 flex flex-wrap justify-center gap-1.5">
            {soon.map((row) => {
              const Icon = ICONS[row.icon] || Building2;
              return (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => onLocked?.(row)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-line px-3 py-1.5 text-sm text-muted"
                >
                  <Icon className="size-3.5" />
                  {row.label}
                  <span className="text-[11px] uppercase tracking-wide">Soon</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
