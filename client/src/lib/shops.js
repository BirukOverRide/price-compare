const FAMILIES = [
  { id: "amazon", label: "Amazon", test: /amazon/ },
  { id: "ebay", label: "eBay", test: /ebay/ },
  { id: "walmart", label: "Walmart", test: /walmart/ },
  { id: "target", label: "Target", test: /target/ },
  { id: "bestbuy", label: "Best Buy", test: /best ?buy/ },
  { id: "newegg", label: "Newegg", test: /newegg/ },
  { id: "bh", label: "B&H Photo", test: /bhphoto|b&h/ },
  { id: "costco", label: "Costco", test: /costco/ },
  { id: "aliexpress", label: "AliExpress", test: /aliexpress/ },
  { id: "jumia", label: "Jumia", test: /jumia/ },
  { id: "jiji", label: "Jiji", test: /jiji/ },
  { id: "qefira", label: "Qefira", test: /qefira/ },
  { id: "merkato", label: "2merkato", test: /2merkato|merkato/ },
  { id: "zemen", label: "Zemen Express", test: /zemen express/ },
  { id: "zemen-gebeya", label: "Zemen Gebeya", test: /zemen gebeya/ },
  { id: "ethiopia-online", label: "Ethiopia Online Market", test: /ethiopia online/ },
  { id: "seregela", label: "Seregela Gebeya", test: /seregela/ },
  { id: "awra", label: "Awra Store", test: /awra/ },
  { id: "jabaa", label: "Jabaa Electronics", test: /jabaa/ },
  { id: "pozzer", label: "Pozzer Electronics", test: /pozzer/ },
  { id: "addis-smart", label: "Addis Smart", test: /addis smart/ },
  { id: "ashewa", label: "Ashewa", test: /ashewa/ },
  { id: "engocha", label: "Engocha", test: /engocha/ },
  { id: "facebook-marketplace", label: "Facebook Marketplace", test: /facebook marketplace|marketplace ·|facebook\.com/ },
  { id: "telegram", label: "Telegram", test: /telegram|^t\.me$|t\.me/ },
  { id: "sony", label: "Sony", test: /sony/ },
  { id: "argos", label: "Argos", test: /argos/ },
  { id: "currys", label: "Currys", test: /currys/ },
  { id: "flipkart", label: "Flipkart", test: /flipkart/ },
];

export function shopFamily(item) {
  const hay = `${item?.store || ""} ${item?.storeDomain || ""}`.toLowerCase();
  const match = FAMILIES.find((family) => family.test.test(hay));
  if (match) return match;
  const name = item?.store || "Other";
  return { id: name.toLowerCase().replace(/\s+/g, "-"), label: name };
}

export function groupByShop(results) {
  const groups = new Map();
  for (const item of results || []) {
    const family = shopFamily(item);
    if (!groups.has(family.id)) {
      groups.set(family.id, {
        id: family.id,
        label: family.label,
        domain: item.storeDomain,
        items: [],
      });
    }
    const group = groups.get(family.id);
    if (!group.domain && item.storeDomain) group.domain = item.storeDomain;
    group.items.push(item);
  }
  return Array.from(groups.values()).sort((a, b) => b.items.length - a.items.length || a.label.localeCompare(b.label));
}
