import { useEffect, useState } from "react";

export default function EthiopiaTaxGuide({ schedule }) {
  const [open, setOpen] = useState(false);
  const [catalog, setCatalog] = useState([]);

  useEffect(() => {
    fetch("/api/tax-system?country=ET")
      .then((res) => res.json())
      .then((payload) => setCatalog(payload.products || []))
      .catch(() => {});
  }, []);

  const product = schedule || {};

  return (
    <details
      className="rounded-xl border border-line bg-cream px-3 py-2"
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="cursor-pointer text-sm font-medium">
        Ethiopia tax
        {product.hs_code ? ` · HS ${product.hs_code} · duty ${Math.round((product.duty_rate || 0) * 100)}%` : ""}
      </summary>
      <p className="mt-2 text-xs text-muted">
        CIF → duty → excise → VAT 15% → surtax 10% → WHT 3% (commercial). Amounts are calculated on each card.
      </p>
      {catalog.length > 0 && (
        <div className="mt-3 max-h-48 overflow-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-muted">
                <th className="py-1">Class</th>
                <th>HS</th>
                <th>Duty</th>
                <th>Excise</th>
              </tr>
            </thead>
            <tbody>
              {catalog.map((row) => (
                <tr key={row.id} className="border-t border-line/70">
                  <td className="py-1">{row.label}</td>
                  <td>{row.hs}</td>
                  <td>{Math.round(row.dutyRate * 100)}%</td>
                  <td>{Math.round(row.exciseRate * 100)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </details>
  );
}
