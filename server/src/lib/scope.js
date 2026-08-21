import { isLocalListing } from "./taxStack.js";

export const SEARCH_SCOPES = ["all", "local", "aliexpress", "other"];

export function resolveScope(value) {
  const scope = String(value || "all").toLowerCase();
  return SEARCH_SCOPES.includes(scope) ? scope : "all";
}

export function isAliExpress(item = {}) {
  const hay = `${item.store || ""} ${item.storeDomain || ""} ${item.url || ""} ${item.domain || ""}`.toLowerCase();
  return hay.includes("aliexpress");
}

export function matchesScope(item, scope, countryCode = "") {
  const resolved = resolveScope(scope);
  if (resolved === "all") return true;
  if (resolved === "aliexpress") return isAliExpress(item);
  const local = item.origin === "local" || isLocalListing(item.storeDomain || item.domain, countryCode);
  if (resolved === "local") return local;
  return !local && !isAliExpress(item);
}

export function storesForScope(stores, scope, countryCode) {
  return (stores || []).filter((store) =>
    matchesScope({ store: store.name, storeDomain: store.domain, domain: store.domain }, scope, countryCode),
  );
}
