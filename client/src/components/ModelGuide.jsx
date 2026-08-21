import { useEffect, useMemo, useState } from "react";
import { Camera, Gamepad2, Headphones, Laptop, Smartphone, Tv } from "lucide-react";
import { buildModelQuery } from "../lib/specs.js";

const DEPT_ICONS = {
  phones: Smartphone,
  computers: Laptop,
  tvs: Tv,
  audio: Headphones,
  cameras: Camera,
  gaming: Gamepad2,
};

export default function ModelGuide({
  catalog,
  departmentId,
  onDepartment,
  onPick,
  compact = false,
  variant = "default",
}) {
  const departments = catalog?.departments || [];
  const [brandId, setBrandId] = useState("");
  const [needle, setNeedle] = useState("");

  const activeDept =
    departments.find((row) => row.id === departmentId) ||
    (catalog?.brands?.length ? catalog : null) ||
    departments[0] ||
    null;

  useEffect(() => {
    setBrandId("");
    setNeedle("");
  }, [activeDept?.id]);

  const brands = activeDept?.brands || [];
  const activeBrand = brands.find((row) => row.id === brandId) || brands[0] || null;
  const q = needle.trim().toLowerCase();

  const visibleBrands = useMemo(() => {
    if (!q) return brands;
    return brands.filter(
      (row) =>
        row.name.toLowerCase().includes(q) ||
        row.models.some((model) => model.name.toLowerCase().includes(q)),
    );
  }, [brands, q]);

  const models = useMemo(() => {
    const pool = q
      ? brands.flatMap((row) =>
          row.models
            .filter((model) => model.name.toLowerCase().includes(q) || row.name.toLowerCase().includes(q))
            .map((model) => ({ ...model, brandName: row.name, brandId: row.id })),
        )
      : (activeBrand?.models || []).map((model) => ({
          ...model,
          brandName: activeBrand.name,
          brandId: activeBrand.id,
        }));
    return pool.slice(0, 40);
  }, [activeBrand, brands, q]);

  if (!activeDept || !brands.length) return null;

  const sidebar = variant === "sidebar";

  return (
    <section
      className={`rounded-2xl border border-line bg-cream ${
        sidebar ? "p-2.5" : compact ? "mb-4 p-2.5" : "mt-3 p-2.5 sm:p-3"
      }`}
    >
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        {(departments.length ? departments : [activeDept]).map((row) => {
          const Icon = DEPT_ICONS[row.id];
          const selected = activeDept.id === row.id;
          return (
            <button
              key={row.id}
              type="button"
              onClick={() => onDepartment?.(row.id)}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                selected ? "bg-ink text-cream" : "border border-line text-ink hover:border-ink"
              }`}
            >
              {Icon ? <Icon className="size-3" /> : null}
              {row.label}
            </button>
          );
        })}
        <input
          value={needle}
          onChange={(event) => setNeedle(event.target.value)}
          placeholder="Find model…"
          className={`h-8 rounded-full border border-line bg-paper px-3 text-xs outline-none focus:border-ink ${
            sidebar ? "mt-1 w-full" : "ml-auto min-w-[8rem] flex-1 sm:max-w-[11rem]"
          }`}
        />
      </div>

      <div className={`flex gap-1 pb-1 ${sidebar ? "flex-wrap" : "overflow-x-auto"}`}>
        {visibleBrands.map((row) => (
          <button
            key={row.id}
            type="button"
            onClick={() => {
              setBrandId(row.id);
              setNeedle("");
            }}
            className={`shrink-0 rounded-full px-2.5 py-1 text-xs ${
              !q && activeBrand?.id === row.id ? "bg-clay text-cream" : "border border-line text-ink hover:border-ink"
            }`}
          >
            {row.name}
          </button>
        ))}
      </div>

      <div
        className={`mt-2 overflow-y-auto rounded-xl border border-line bg-paper ${
          sidebar ? "max-h-[min(28rem,calc(100vh-14rem))]" : "max-h-48"
        }`}
      >
        {models.map((model) => (
          <div
            key={`${model.brandId}-${model.id}`}
            className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-line px-2.5 py-1.5 last:border-0"
          >
            <button
              type="button"
              onClick={() => onPick?.(buildModelQuery(model), activeDept.id)}
              className="shrink-0 text-left text-sm font-semibold hover:text-clay"
            >
              {model.name}
            </button>
            <div className="flex min-w-0 flex-1 flex-wrap gap-1">
              {specChips(model).map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => onPick?.(buildModelQuery(model, chip.specs), activeDept.id)}
                  className="rounded-full bg-cream px-2 py-0.5 text-[11px] text-muted hover:bg-ink hover:text-cream"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function specChips(model) {
  const specs = model.specs || {};
  const chips = [];
  for (const key of ["storage", "ram", "size", "panel", "type", "platform", "edition", "cpu"]) {
    const values = Array.isArray(specs[key]) ? specs[key] : specs[key] ? [specs[key]] : [];
    for (const value of values.slice(0, key === "storage" || key === "size" ? 4 : 2)) {
      chips.push({ key: `${key}-${value}`, label: value, specs: { [key]: value } });
    }
  }
  return chips.slice(0, 6);
}
