import { Router } from "express";
import { listRegions } from "../data/regions.js";
import { fetchJson } from "../lib/http.js";
import { flagEmoji, resolveLocation } from "../lib/location.js";
import { ETHIOPIA_SYSTEM, listEthiopiaTariff } from "../data/ethiopiaTariff.js";
import { getRates } from "../lib/fx.js";
import { listPersonas } from "../lib/personas.js";

export const geoRouter = Router();

geoRouter.get("/fx", async (_req, res) => {
  const rates = await getRates().catch(() => ({ ETB: 162, USD: 1 }));
  const currencies = Object.keys(rates).filter((code) => /^[A-Z]{3}$/.test(code)).sort();
  res.json({
    base: "USD",
    default: "ETB",
    currencies,
    rates,
  });
});

geoRouter.get("/personas", (_req, res) => {
  res.json({ personas: listPersonas() });
});

geoRouter.get("/tax-system", (req, res) => {
  const country = String(req.query.country || "ET").toUpperCase();
  if (country !== "ET") {
    res.json({ country, message: "Detailed tariff schedule is published for Ethiopia (ET)." });
    return;
  }
  res.json({
    country: "ET",
    system: ETHIOPIA_SYSTEM,
    products: listEthiopiaTariff(),
  });
});

geoRouter.get("/regions", (_req, res) => {
  res.json({
    regions: listRegions().map((region) => ({
      ...region,
      flag: flagEmoji(region.code),
    })),
  });
});

geoRouter.get("/geo/ip", async (_req, res) => {
  try {
    const { json } = await fetchJson("http://ip-api.com/json/?fields=status,country,countryCode,city,query", {
      timeout: 4000,
    });
    if (json.status !== "success") throw new Error("Lookup failed");
    const resolved = resolveLocation({
      city: json.city,
      country: json.countryCode,
      location: `${json.city}, ${json.country}`,
    });
    res.json({
      ...resolved,
      flag: flagEmoji(resolved.countryCode),
      ip: json.query,
    });
  } catch {
    const resolved = resolveLocation({ location: "United States" });
    res.json({
      ...resolved,
      flag: flagEmoji(resolved.countryCode),
      assumed: true,
    });
  }
});

geoRouter.post("/geo/reverse", async (req, res) => {
  const lat = Number(req.body?.lat);
  const lng = Number(req.body?.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    res.status(400).json({ message: "lat and lng are required." });
    return;
  }

  try {
    const params = new URLSearchParams({
      lat: String(lat),
      lon: String(lng),
      format: "json",
    });
    const { json } = await fetchJson(`https://nominatim.openstreetmap.org/reverse?${params}`, {
      timeout: 5000,
      headers: {
        "User-Agent": "ParityPriceCompare/1.0 (local demo)",
        Accept: "application/json",
      },
    });
    const address = json.address || {};
    const resolved = resolveLocation({
      city: address.city || address.town || address.village || address.state,
      country: address.country_code || address.country,
      location: json.display_name,
    });
    res.json({
      ...resolved,
      flag: flagEmoji(resolved.countryCode),
      displayName: json.display_name,
    });
  } catch {
    res.status(502).json({ message: "Could not resolve that location." });
  }
});
