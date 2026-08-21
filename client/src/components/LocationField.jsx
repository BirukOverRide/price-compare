import { LoaderCircle, MapPin, Navigation } from "lucide-react";

export default function LocationField({
  location,
  setLocation,
  regions,
  detecting,
  onDetect,
  compact = false,
}) {
  const selected = matchRegion(location, regions);

  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <label className="sr-only">Location</label>
      <div className="relative min-w-0 flex-1">
        <MapPin className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <input
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          list="parity-cities"
          placeholder="City, country"
          className="h-12 w-full rounded-2xl border border-line bg-cream pl-10 pr-10 text-sm outline-none transition focus:border-ink"
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-base leading-none">
          {selected?.flag || "🌐"}
        </span>
      </div>
      <button
        type="button"
        onClick={onDetect}
        disabled={detecting}
        className={`shrink-0 items-center justify-center rounded-2xl border border-line bg-cream text-sm font-medium text-ink transition hover:border-ink disabled:opacity-60 ${
          compact ? "hidden h-12 w-12 md:inline-flex" : "inline-flex h-12 gap-2 px-3"
        }`}
        title="Detect location"
      >
        {detecting ? <LoaderCircle className="size-4 animate-spin" /> : <Navigation className="size-4" />}
        {!compact && <span className="hidden sm:inline">{detecting ? "Detecting" : "Detect"}</span>}
      </button>
      <datalist id="parity-cities">
        {regions.flatMap((region) =>
          region.cities.map((city) => (
            <option key={`${region.code}-${city}`} value={`${city}, ${region.name}`} />
          )),
        )}
      </datalist>
    </div>
  );
}

function matchRegion(location, regions) {
  const text = String(location || "").toUpperCase();
  return regions.find(
    (region) =>
      text.includes(region.code) ||
      text.includes(region.name.toUpperCase()) ||
      region.cities.some((city) => text.includes(city.toUpperCase())),
  );
}
