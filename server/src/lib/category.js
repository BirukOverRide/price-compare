import { matchesCategory, resolveCategory } from "../data/categories.js";

export { listCategories, matchesCategory, publicCategory, resolveCategory } from "../data/categories.js";

export function isCategoryBrowse(query, category) {
  if (!category) return false;
  const q = String(query || "")
    .trim()
    .toLowerCase();
  if (!q) return true;
  return q === category.id || q === String(category.browseQuery || "").toLowerCase() || q === String(category.label || "").toLowerCase();
}

export function keepCategoryListing(title, query, category) {
  if (category && !matchesCategory(title, category)) return false;
  if (isCategoryBrowse(query, category)) return true;
  return null;
}
