import { CITY_COUNTRY, COUNTRY_ALIASES, REGIONS } from "../data/regions.js";

export function resolveLocation({ location, country, city } = {}) {
  const raw = [city, location, country].filter(Boolean).join(", ").trim();
  const tokens = tokenize(raw);

  let code =
    matchCountryCode(country) ||
    matchCountryCode(location) ||
    matchCountryFromText(raw) ||
    matchCity(city) ||
    matchCity(location);

  if (!code) {
    for (const token of tokens) {
      code = matchCountryCode(token) || matchCity(token);
      if (code) break;
    }
  }

  const region = REGIONS[code] || REGIONS.US;
  const resolvedCity =
    pickKnownCity(city, region) ||
    pickKnownCity(location, region) ||
    inferCityFromText(raw, region) ||
    region.cities[0];

  return {
    raw: raw || `${resolvedCity}, ${region.name}`,
    city: resolvedCity,
    name: region.name,
    country: region.name,
    countryCode: region.code,
    currency: region.currency,
    locale: region.locale,
    googleGl: region.googleGl,
    stores: region.stores,
    assumed: !raw,
  };
}

export function flagEmoji(code = "US") {
  return String(code)
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .slice(0, 2)
    .replace(/./g, (char) => String.fromCodePoint(127397 + char.charCodeAt(0)));
}

function tokenize(text) {
  return String(text || "")
    .split(/[,|/]+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function matchCountryCode(value) {
  if (!value) return null;
  const upper = String(value).trim().toUpperCase();
  if (REGIONS[upper]) return upper;
  if (COUNTRY_ALIASES[upper]) return COUNTRY_ALIASES[upper];
  return null;
}

function matchCountryFromText(text) {
  const upper = String(text || "").toUpperCase();
  for (const [alias, code] of Object.entries(COUNTRY_ALIASES)) {
    if (upper.includes(alias)) return code;
  }
  for (const region of Object.values(REGIONS)) {
    if (upper.includes(region.name.toUpperCase()) || upper.includes(region.code)) {
      return region.code;
    }
  }
  return null;
}

function matchCity(value) {
  if (!value) return null;
  const key = String(value).trim().toLowerCase();
  if (CITY_COUNTRY[key]) return CITY_COUNTRY[key];
  for (const [city, code] of Object.entries(CITY_COUNTRY)) {
    if (key.includes(city)) return code;
  }
  return null;
}

function pickKnownCity(value, region) {
  if (!value) return null;
  const key = String(value).toLowerCase();
  return region.cities.find((city) => key.includes(city.toLowerCase())) || null;
}

function inferCityFromText(text, region) {
  const key = String(text || "").toLowerCase();
  for (const [city, code] of Object.entries(CITY_COUNTRY)) {
    if (code === region.code && key.includes(city)) {
      return titleCase(city);
    }
  }
  return null;
}

function titleCase(value) {
  return String(value)
    .split(/\s+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
