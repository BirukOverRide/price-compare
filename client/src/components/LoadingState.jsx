import { Facebook, Send, Store } from "lucide-react";

const GROUP_META = {
  telegram: { label: "Telegram", Icon: Send },
  facebook: { label: "Facebook Marketplace", Icon: Facebook },
  website: { label: "Online shops", Icon: Store },
};

export default function LoadingState({ query, deep = false, progress = null, compact = false }) {
  const groups = progress?.groups?.length ? progress.groups : fallbackGroups();
  const sources = progress?.sources || {};
  const found = progress?.found || 0;
  const power = progress?.power || (deep ? 2 : 1);
  const searching = Object.values(sources).filter((row) => row.status === "searching").length;
  const finished = Object.values(sources).filter((row) => row.status && row.status !== "queued" && row.status !== "searching").length;
  const total = groups.reduce((sum, group) => sum + (group.sources?.length || 0), 0);
  const done = Math.min(finished, total);
  const percent = total ? Math.min(100, Math.round((done / total) * 100)) : 0;
  const width = total ? Math.max(8, percent) : 18;

  if (compact) {
    return (
      <section className="w-full px-5 pb-3 lg:px-8">
        <div className="rounded-2xl border border-line bg-cream px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm">Checking Telegram, Facebook Marketplace, and local shops…</p>
            <p className="text-xs tabular-nums text-muted">{power}× · {total || 0} sources · {percent}%</p>
          </div>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-clay transition-[width] duration-500" style={{ width: `${width}%` }} />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="w-full px-5 pb-16 lg:px-8">
      <p className="text-sm text-muted">{deep ? "Extensive scan · 2× coverage for" : "Searching every local market for"}</p>
      <p className="font-display text-2xl">{query}</p>
      <p className="mt-1 text-sm text-muted">
        Telegram, Facebook Marketplace, and online shops
        {searching ? ` · ${searching} source${searching === 1 ? "" : "s"} live` : ""}
        {found ? ` · ${found} listing${found === 1 ? "" : "s"} so far` : ""}
      </p>
      <div className="mt-3 flex items-center gap-3">
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-line">
          <div className="h-full rounded-full bg-clay transition-[width] duration-500" style={{ width: `${width}%` }} />
        </div>
        <p className="w-10 shrink-0 text-right text-sm font-semibold tabular-nums">{percent}%</p>
      </div>
      <p className="mt-2 text-xs text-muted">
        {power}× power
        {total ? ` · ${done}/${total} sources checked` : ""}
      </p>

      <div className="mt-5 grid gap-3 lg:grid-cols-3">
        {groups.map((group) => (
          <SourceGroup key={group.id} group={group} sources={sources} />
        ))}
      </div>
    </section>
  );
}

function SourceGroup({ group, sources }) {
  const meta = GROUP_META[group.id] || { label: group.label, Icon: Store };
  const Icon = meta.Icon;
  const rows = (group.sources || []).map((source) => sources[source.id] || { ...source, status: "queued", count: 0 });
  const found = rows.reduce((sum, row) => sum + (row.count || 0), 0);
  const live = rows.some((row) => row.status === "searching");

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-cream">
      <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2.5">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <Icon className="size-3.5 text-clay" />
          {meta.label}
        </p>
        <p className="text-xs text-muted">
          {live ? "searching…" : found ? `${found} found` : "checking"}
        </p>
      </div>
      <ul className="max-h-64 overflow-y-auto px-2 py-1.5">
        {rows.map((row) => (
          <li key={row.id} className="flex items-center justify-between gap-2 px-1.5 py-1 text-sm">
            <span className="flex min-w-0 items-center gap-2">
              <StatusDot status={row.status} />
              <span className="truncate">{row.name}</span>
            </span>
            <span className="shrink-0 text-xs tabular-nums text-muted">{statusLabel(row)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function StatusDot({ status }) {
  const tone =
    status === "searching"
      ? "bg-clay animate-pulse"
      : status === "ok"
        ? "bg-moss"
        : status === "error"
          ? "bg-rose"
          : "bg-line";
  return <span className={`size-1.5 shrink-0 rounded-full ${tone}`} />;
}

function statusLabel(row) {
  if (row.status === "searching") return "live";
  if (row.status === "ok") return String(row.count || 0);
  if (row.status === "empty") return "0";
  if (row.status === "error") return "miss";
  return "queued";
}

function fallbackGroups() {
  return [
    { id: "telegram", label: "Telegram", sources: [{ id: "telegram", name: "Shop channels" }] },
    { id: "facebook", label: "Facebook Marketplace", sources: [{ id: "facebook", name: "Ethiopia listings" }] },
    { id: "website", label: "Online shops", sources: [{ id: "website", name: "Local storefronts" }] },
  ];
}
