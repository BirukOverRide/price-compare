// How many rows every store is guaranteed before the cap is filled by rank.
const COVERAGE_GUARANTEE = 3;

// Slicing a price-ranked list straight to the cap lets one high-volume source
// (Jiji, a busy Telegram channel) take every slot and push whole storefronts out
// of an "all" scan — the same shops that show up fine on their dedicated tab,
// where they aren't competing with anyone. Give every store that returned
// something a first-round guarantee, fill the remainder by rank, then restore
// the incoming order so the display still reads cheapest-first.
export function capWithCoverage(items, total, guarantee = COVERAGE_GUARANTEE) {
  const list = items || [];
  if (list.length <= total) return list;

  const rank = new Map(list.map((item, index) => [item, index]));
  const byStore = new Map();
  for (const item of list) {
    const key = item.storeDomain || item.store || "unknown";
    if (!byStore.has(key)) byStore.set(key, []);
    byStore.get(key).push(item);
  }

  const picked = new Set();
  for (let round = 0; round < guarantee && picked.size < total; round += 1) {
    for (const rows of byStore.values()) {
      if (picked.size >= total) break;
      if (rows[round]) picked.add(rows[round]);
    }
  }
  for (const item of list) {
    if (picked.size >= total) break;
    picked.add(item);
  }

  return [...picked].sort((left, right) => rank.get(left) - rank.get(right));
}
