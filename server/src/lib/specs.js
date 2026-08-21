const SPEC_ALIASES = {
  '1tb': ["1tb", "1 tb", "1024gb", "1t"],
  '2tb': ["2tb", "2 tb"],
  '512gb': ["512gb", "512 gb", "512g"],
  '256gb': ["256gb", "256 gb", "256g"],
  '128gb': ["128gb", "128 gb", "128g"],
  '64gb': ["64gb", "64 gb", "64g"],
  '32gb': ["32gb", "32 gb"],
  '16gb': ["16gb", "16 gb"],
  '12gb': ["12gb", "12 gb"],
  '8gb': ["8gb", "8 gb"],
  '6gb': ["6gb", "6 gb"],
  '4gb': ["4gb", "4 gb"],
  '3gb': ["3gb", "3 gb"],
  '32"': ["32\"", "32 inch", "32inch", "32in", "32\""],
  '43"': ["43\"", "43 inch", "43inch", "43in"],
  '50"': ["50\"", "50 inch", "50inch", "50in"],
  '55"': ["55\"", "55 inch", "55inch", "55in"],
  '65"': ["65\"", "65 inch", "65inch", "65in"],
  '75"': ["75\"", "75 inch", "75inch", "75in"],
  oled: ["oled"],
  qled: ["qled"],
  led: ["led", "crystal"],
  "mini-led": ["mini-led", "miniled", "mini led"],
  "4k": ["4k", "uhd", "2160"],
  "full hd": ["full hd", "1080", "fhd"],
  hd: ["hd", "720"],
  anc: ["anc", "noise cancel", "noise-cancel"],
  headphones: ["headphone", "headset"],
  earbuds: ["earbud", "earpod", "airpods", "buds", "freepods"],
  speaker: ["speaker", "boombox", "flip", "charge"],
  soundbar: ["soundbar", "sound bar"],
  laptop: ["laptop", "notebook", "macbook"],
  desktop: ["desktop", "optiplex", "mac mini"],
  "all-in-one": ["imac", "all in one", "aio"],
  playstation: ["playstation", "ps5", "ps4"],
  xbox: ["xbox"],
  nintendo: ["nintendo", "switch"],
  handheld: ["steam deck", "ally", "portal", "switch lite"],
};

export function normalizeSpecValue(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[”“]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

export function listingMatchesSpecs(item, specs = {}) {
  const hay = listingHay(item);
  for (const [key, raw] of Object.entries(specs || {})) {
    if (!raw || key === "condition") continue;
    if (key === "brand") {
      if (!hay.includes(normalizeSpecValue(raw))) return false;
      continue;
    }
    if (!hayIncludesSpec(hay, raw)) return false;
  }
  return true;
}

export function hayIncludesSpec(hay, value) {
  const needle = normalizeSpecValue(value);
  if (!needle) return true;
  const aliases = SPEC_ALIASES[needle] || [needle, needle.replace(/\s+/g, "")];
  return aliases.some((alias) => hay.includes(alias));
}

export function listingHay(item) {
  return normalizeSpecValue(
    [item?.title, item?.description, item?.condition, item?.store, item?.extras?.searchTitle]
      .filter(Boolean)
      .join(" "),
  );
}

export function buildSearchQuery(base, specs = {}) {
  const parts = [base];
  for (const [key, value] of Object.entries(specs || {})) {
    if (!value || key === "condition" || key === "brand") continue;
    parts.push(value);
  }
  return parts.filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
}
