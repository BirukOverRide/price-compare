const ALIASES = {
  "1tb": ["1tb", "1 tb", "1024gb"],
  "512gb": ["512gb", "512 gb", "512g"],
  "256gb": ["256gb", "256 gb", "256g"],
  "128gb": ["128gb", "128 gb", "128g"],
  "64gb": ["64gb", "64 gb", "64g"],
  "32gb": ["32gb", "32 gb"],
  "16gb": ["16gb", "16 gb"],
  "12gb": ["12gb", "12 gb"],
  "8gb": ["8gb", "8 gb"],
  "6gb": ["6gb", "6 gb"],
  "4gb": ["4gb", "4 gb"],
  '32"': ["32\"", "32 inch", "32inch", "32in"],
  '43"': ["43\"", "43 inch", "43inch", "43in"],
  '50"': ["50\"", "50 inch", "50inch", "50in"],
  '55"': ["55\"", "55 inch", "55inch", "55in"],
  '65"': ["65\"", "65 inch", "65inch", "65in"],
  '75"': ["75\"", "75 inch", "75inch", "75in"],
  oled: ["oled"],
  qled: ["qled"],
  led: ["led", "crystal"],
  "4k": ["4k", "uhd", "2160"],
  "full hd": ["full hd", "1080", "fhd"],
  hd: ["hd", "720"],
  anc: ["anc", "noise cancel"],
  headphones: ["headphone", "headset"],
  earbuds: ["earbud", "earpod", "airpods", "buds", "freepods"],
  speaker: ["speaker", "boombox"],
  laptop: ["laptop", "notebook", "macbook"],
  desktop: ["desktop", "optiplex", "mac mini"],
  playstation: ["playstation", "ps5", "ps4"],
  xbox: ["xbox"],
  nintendo: ["nintendo", "switch"],
  handheld: ["steam deck", "ally", "portal"],
};

export function listingMatchesSpecs(item, specs = {}) {
  const hay = `${item?.title || ""} ${item?.description || ""} ${item?.condition || ""}`.toLowerCase();
  for (const [key, raw] of Object.entries(specs || {})) {
    if (!raw || key === "condition") continue;
    const needle = String(raw).toLowerCase();
    if (key === "brand") {
      if (!hay.includes(needle)) return false;
      continue;
    }
    const aliases = ALIASES[needle] || [needle, needle.replace(/\s+/g, "")];
    if (!aliases.some((alias) => hay.includes(alias))) return false;
  }
  return true;
}

export function buildModelQuery(model, specs = {}) {
  const parts = [model?.query || model?.name];
  for (const [key, value] of Object.entries(specs || {})) {
    if (!value || key === "brand" || key === "condition") continue;
    parts.push(value);
  }
  return parts.filter(Boolean).join(" ").trim();
}
