import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { comparePricesStream, detectIpLocation, fetchCatalog, fetchFx, fetchRegions, fetchShopCategories, reverseGeocode } from "./api.js";
import ModelGuide from "./components/ModelGuide.jsx";
import CurrencySelect from "./components/CurrencySelect.jsx";
import LoadingState from "./components/LoadingState.jsx";
import LocationField from "./components/LocationField.jsx";
import SourceSearch from "./components/SourceSearch.jsx";
import PersonaToggle from "./components/PersonaToggle.jsx";
import ResultsDashboard from "./components/ResultsDashboard.jsx";

const DEFAULT_CATEGORIES = [
  {
    id: "electronics",
    label: "Electronics",
    enabled: true,
    icon: "cpu",
    description: "Phones, computers, TVs, audio, cameras, and gadgets on local Ethiopia markets.",
    children: [
      { id: "phones", label: "Phones" },
      { id: "computers", label: "Computers" },
      { id: "tvs", label: "TVs" },
      { id: "audio", label: "Audio" },
      { id: "cameras", label: "Cameras" },
      { id: "gaming", label: "Gaming" },
    ],
  },
  { id: "vehicles", label: "Vehicles", enabled: false, icon: "car" },
  { id: "fashion", label: "Fashion", enabled: false, icon: "shirt" },
  { id: "home", label: "Home", enabled: false, icon: "home" },
  { id: "property", label: "Property", enabled: false, icon: "building" },
];

export default function App() {
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("");
  const [persona, setPersona] = useState("consumer");
  const [regions, setRegions] = useState([]);
  const [detecting, setDetecting] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);
  const [scope, setScope] = useState("local");
  const [source, setSource] = useState("all");
  const [lockNote, setLockNote] = useState("");
  const [currency, setCurrency] = useState(() => localStorage.getItem("parity-currency") || "ETB");
  const [currencies, setCurrencies] = useState(["ETB", "USD", "EUR", "GBP", "AED", "KES"]);
  const [rates, setRates] = useState(null);
  const [scan, setScan] = useState("normal");
  const [categoryId, setCategoryId] = useState("phones");
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [catalog, setCatalog] = useState(null);
  const [progress, setProgress] = useState(null);
  const searchAbort = useRef(null);

  useEffect(() => {
    fetchShopCategories()
      .then((payload) => {
        if (payload.categories?.length) setCategories(payload.categories);
      })
      .catch(() => {});

    fetchRegions()
      .then((payload) => setRegions(payload.regions || []))
      .catch(() => setRegions([]));

    fetchFx()
      .then((payload) => {
        if (payload.currencies?.length) setCurrencies(payload.currencies);
        if (payload.rates) setRates(payload.rates);
      })
      .catch(() => {});

    detectIpLocation()
      .then((geo) => {
        if (!geo) return;
        if (geo.countryCode === "ET" || /ethiopia/i.test(geo.country || "")) {
          setLocation(`${geo.city}, ${geo.country}`);
          return;
        }
        setLocation("Addis Ababa, Ethiopia");
      })
      .catch(() => {
        setLocation("Addis Ababa, Ethiopia");
      });
  }, []);

  useEffect(() => {
    let alive = true;
    fetchCatalog("electronics")
      .then((payload) => {
        if (alive) setCatalog(payload.catalog || null);
      })
      .catch(() => {
        if (alive) setCatalog(null);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => () => searchAbort.current?.abort(), []);

  async function handleDetect() {
    setDetecting(true);
    setError("");
    try {
      const coords = await browserCoords();
      if (coords) {
        const geo = await reverseGeocode(coords.lat, coords.lng);
        setLocation(`${geo.city}, ${geo.country}`);
        return;
      }
      const geo = await detectIpLocation();
      setLocation(`${geo.city}, ${geo.country}`);
    } catch (err) {
      setError(err.message || "Could not detect location.");
    } finally {
      setDetecting(false);
    }
  }

  async function handleSearch(event, explicitQuery, explicitScan, explicitCategory, explicitSource) {
    event?.preventDefault();
    const text = String(explicitQuery ?? query).trim();
    const usedScan = explicitScan || "normal";
    const usedCategory = explicitCategory || categoryId;
    const usedSource = explicitSource || source;
    if (text.length < 2 && !usedCategory) {
      setError("Enter a product name or pick Electronics.");
      return;
    }
    setQuery(text);
    setScan(usedScan);
    setSource(usedSource);
    setError("");
    setProgress({ scan: usedScan, power: usedScan === "extensive" ? 2 : 1, found: 0, groups: [], sources: {} });
    setData(null);
    setLoading(true);
    searchAbort.current?.abort();
    const controller = new AbortController();
    searchAbort.current = controller;
    try {
      const payload = await comparePricesStream(
        {
          query: text,
          location,
          persona,
          quantity: 1,
          scope: "local",
          scan: usedScan,
          category: usedCategory || "electronics",
          source: usedSource,
        },
        {
          signal: controller.signal,
          onEvent: (event, body) => {
            if (event === "snapshot") {
              const next = body?.data || body;
              if (next?.results) setData(next);
            }
            setProgress((prev) => applyScanEvent(prev, event, body));
          },
        },
      );
      if (controller.signal.aborted) return;
      setData(payload);
    } catch (err) {
      if (err.name === "AbortError") return;
      setError(err.message);
    } finally {
      if (searchAbort.current === controller) {
        setLoading(false);
      }
    }
  }

  const hasResults = Boolean(data?.results);
  const showHero = !loading && !hasResults;

  return (
    <div className="grain min-h-screen">
      <header className="flex w-full items-center gap-2 px-5 py-4 lg:px-8">
        <span className="flex size-7 items-center justify-center rounded-lg bg-ink text-cream">≈</span>
        <p className="font-display text-lg leading-none">Parity</p>
      </header>

      <section className={`w-full px-5 lg:px-8 ${hasResults || loading ? "pt-1 pb-4" : "pt-3 pb-4"}`}>
        {showHero && (
          <div className="text-center">
            <h1 className="font-display text-2xl leading-tight sm:text-3xl">Find the one you actually want</h1>
          </div>
        )}

        <div className="mt-3">
          <PersonaToggle
            persona={persona}
            onChange={(next) => {
              setPersona("consumer");
              setLockNote("");
              localStorage.setItem("parity-persona", "consumer");
            }}
            onLocked={() =>
              setLockNote(
                "Importer is a paid subscription. Stay on Consumer for now — wholesale lot sizing and the commercial tax stack will open when that plan is ready.",
              )
            }
            compact={hasResults || loading}
          />
          <div className="mt-2">
            <SourceSearch
              source={source}
              compact={hasResults || loading}
              onChange={setSource}
              onSearch={(next) => {
                setSource(next);
                if (query.trim().length >= 2 || categoryId) {
                  handleSearch(null, query, "normal", categoryId, next);
                }
              }}
            />
          </div>
        </div>
        <form
          id="parity-search-form"
          onSubmit={handleSearch}
          className={`mt-3 grid w-full gap-2 rounded-2xl border border-line bg-cream p-2 ${
            hasResults || loading
              ? "md:grid-cols-[minmax(0,1.2fr)_minmax(200px,0.7fr)_6.5rem_auto]"
              : ""
          }`}
        >
          <label className="relative block">
            <span className="sr-only">Product</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                source === "telegram"
                  ? "Search Telegram shops — iPhone, laptop…"
                  : source === "facebook"
                    ? "Search Facebook Marketplace — iPhone, laptop…"
                    : source === "website"
                      ? "Search Jiji and local shops — iPhone, laptop…"
                      : "Search electronics — iPhone, laptop, TV, headphones…"
              }
              className="h-12 w-full rounded-2xl bg-paper px-11 text-[15px] outline-none ring-1 ring-transparent transition focus:ring-ink"
              autoFocus
            />
          </label>
          <div className={`grid gap-2 ${hasResults || loading ? "grid-cols-[1fr_auto] md:contents" : "sm:grid-cols-[1fr_6.5rem_auto]"}`}>
            <LocationField
              location={location}
              setLocation={setLocation}
              regions={regions}
              detecting={detecting}
              onDetect={handleDetect}
              compact={hasResults || loading}
            />
            <CurrencySelect
              currency={currency}
              currencies={currencies}
              onChange={(next) => {
                setCurrency(next);
                localStorage.setItem("parity-currency", next);
              }}
            />
            <button
              type="submit"
              disabled={loading}
              className="h-12 rounded-2xl bg-ink px-4 text-sm font-semibold text-cream transition hover:bg-clay disabled:opacity-60 md:px-6"
            >
              {loading && scan !== "extensive" ? "Searching…" : "Compare"}
            </button>
          </div>
        </form>
        <div className="mt-2 flex justify-end">
          <button
            type="button"
            disabled={loading}
            onClick={(event) => handleSearch(event, query, "extensive", categoryId)}
            className="h-10 rounded-xl border border-line bg-cream px-4 text-sm font-semibold text-ink transition hover:border-ink disabled:opacity-60"
          >
            {loading && scan === "extensive" ? "2× scanning…" : "Extensive scan · 2×"}
          </button>
        </div>

        {showHero && (
          <div className="mt-3">
            <ModelGuide
              catalog={catalog}
              departmentId={categoryId}
              onDepartment={(id) => setCategoryId(id)}
              onPick={(next, dept) => handleSearch(null, next, "normal", dept || categoryId)}
            />
          </div>
        )}

        {lockNote && (
          <p className="mt-4 rounded-2xl border border-amber-soft bg-amber-soft px-4 py-3 text-sm text-ink">
            {lockNote}
          </p>
        )}

        {error && (
          <p className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </p>
        )}
      </section>

      {loading && (
        <LoadingState
          query={query || findCategory(categories, categoryId)?.label || "Electronics"}
          deep={scan === "extensive"}
          progress={progress}
          compact={hasResults}
        />
      )}
      {hasResults && (
        <ResultsDashboard
          data={data}
          persona={persona}
          displayCurrency={currency}
          rates={data.meta?.rates || rates}
          categories={categories}
          categoryId={categoryId}
          catalog={catalog}
          onDepartment={(id) => setCategoryId(id === "electronics" ? "phones" : id)}
          onCategory={(id) => {
            const next = id === "electronics" ? "phones" : id;
            setCategoryId(next);
            handleSearch(null, query, "normal", next);
          }}
          onSearch={(next, dept) => handleSearch(null, next, "normal", dept || categoryId, source)}
          onSource={(next) => handleSearch(null, query, "normal", categoryId, next)}
          onExtensiveScan={() => handleSearch(null, query, "extensive", categoryId, source)}
        />
      )}

      <footer className="w-full px-5 pb-8 text-xs text-muted lg:px-8">
        Live scan of Telegram, Facebook Marketplace, and local shops. Demo prices fill gaps if a store blocks the request.
      </footer>
    </div>
  );
}

function applyScanEvent(prev, event, body) {
  if (event === "plan") {
    const sources = {};
    for (const group of body.groups || []) {
      for (const source of group.sources || []) {
        sources[source.id] = { ...source, group: group.id, status: "searching", count: 0 };
      }
    }
    return {
      scan: body.scan,
      power: body.power || 1,
      groups: body.groups || [],
      sources,
      found: 0,
    };
  }
  if (event === "source") {
    const current = prev?.sources || {};
    return {
      ...prev,
      found: body.found ?? prev?.found ?? 0,
      sources: {
        ...current,
        [body.id]: {
          ...(current[body.id] || {}),
          ...body,
        },
      },
    };
  }
  return prev;
}

function findCategory(categories, id) {
  for (const row of categories || []) {
    if (row.id === id) return row;
    const child = (row.children || []).find((entry) => entry.id === id);
    if (child) return child;
  }
  return null;
}

function browserCoords() {
  if (!navigator.geolocation) return Promise.resolve(null);
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => resolve(null),
      { enableHighAccuracy: false, timeout: 4000, maximumAge: 300000 },
    );
  });
}
