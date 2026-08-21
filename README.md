# Parity — location-aware price comparison

Parity is a full-stack web app that takes a product name and a location, searches the public web for matching storefront listings, normalizes messy titles and prices, then sorts the result from lowest to highest.

If a live storefront times out, rate-limits, or blocks the request, the API falls back to realistic demo listings so the UI never breaks during a walkthrough.

## Stack

- **Frontend:** React 19, Vite 7, Tailwind CSS 4
- **Backend:** Node.js, Express 5, Cheerio
- **Sources:** optional SerpApi Google Shopping, DuckDuckGo HTML search + product-page extraction, location-aware mock fallback
- **FX:** [open.er-api.com](https://open.er-api.com) so listings in mixed currencies can be compared in the user's local currency

## File structure

```text
price-compare/
├── README.md
├── package.json                 # root scripts: install:all, dev, build, start
├── .env.example
├── client/                      # Vite + React UI
│   ├── index.html
│   ├── vite.config.js           # proxies /api → http://127.0.0.1:8787
│   └── src/
│       ├── App.jsx
│       ├── api.js
│       └── components/
└── server/                      # Express API
    └── src/
        ├── index.js             # HTTP server, CORS, production static hosting
        ├── routes/compare.js    # POST/GET /api/compare
        ├── routes/geo.js        # regions, IP lookup, reverse geocode
        ├── services/orchestrator.js
        ├── providers/           # serpapi, web scrape, mock
        └── lib/                 # normalize, extract, location, fx, http
```

## Run locally

Requires **Node.js 20+**.

```bash
cd price-compare
npm install
npm run install:all
npm run dev
```

Then open **http://127.0.0.1:5178**.

| Process | URL |
| --- | --- |
| Frontend (Vite) | http://127.0.0.1:5178 |
| Backend API | http://127.0.0.1:8787 |

### Optional SerpApi key

Copy `.env.example` to `.env` in the project root and add a key from [serpapi.com](https://serpapi.com) if you want Google Shopping results:

```bash
cp .env.example .env
# SERPAPI_KEY=your_key_here
```

Without a key, Parity still runs: it searches DuckDuckGo, fetches retailer product pages, extracts JSON-LD / Open Graph prices, and fills gaps with demo data.

### Production-style run

```bash
npm run build
NODE_ENV=production npm start
```

The Express server then serves `client/dist` from **http://127.0.0.1:8787**.

## API

### `POST /api/compare`

```json
{
  "query": "Sony WH-1000XM5",
  "location": "Addis Ababa, Ethiopia",
  "persona": "importer",
  "quantity": 20
}
```

`persona` is `consumer` (door-to-door, 1 unit), `importer` (bulk + full commercial stack), or `retailer` (local shelf vs import unit). `quantity` is used for importer/retailer lots.

Each result includes sticker price plus a sequential landed-cost stack:

`original_price` → `estimated_shipping` → `cif_value` → `tax_breakdown` (duty, excise, VAT 15%, surtax 10%, withholding 3%) → `calculated_landed_cost` in local currency, plus `landed_usd` / `landed_etb`.

Local storefronts (for example Jumia Ethiopia) skip the import stack. Personal consumer imports skip withholding.

Response (shape):

```json
{
  "query": "Sony WH-1000XM5",
  "location": {
    "city": "Addis Ababa",
    "country": "Ethiopia",
    "countryCode": "ET",
    "currency": "ETB"
  },
  "results": [
    {
      "store": "Walmart",
      "title": "Sony WH-1000XM5 …",
      "price": 28200.0,
      "currency": "ETB",
      "stock": "in_stock",
      "url": "https://www.walmart.com/ip/…"
    }
  ],
  "meta": {
    "sortedBy": "price_asc",
    "fallbackUsed": false,
    "providers": []
  }
}
```

Results are already sorted **lowest price first**. Out-of-stock rows sink to the bottom. Mixed currencies are converted into the location currency before sorting.

`GET /api/compare?query=…&location=…` is also supported.

### Other endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Liveness + whether SerpApi is configured |
| GET | `/api/regions` | Supported countries, cities, currencies |
| GET | `/api/geo/ip` | Best-effort location from the caller IP |
| POST | `/api/geo/reverse` | `{ "lat", "lng" }` → city/country via Nominatim |

## How the engine works

1. Resolve the location to a region (currency, Google `gl`, local store list).
2. Fan out providers in parallel with per-request timeouts:
   - **SerpApi** Google Shopping, if `SERPAPI_KEY` is set
   - **Web:** DuckDuckGo HTML search, then Cheerio extraction of JSON-LD / `og:price` / embedded `priceAmount`
3. Normalize titles, parse `$1,299.00` and `1.299,00 €`, detect currency, classify stock.
4. Convert into the region's currency and sort ascending.
5. If fewer than three live priced rows come back — or a provider is blocked — attach demo listings so the dashboard still has a complete comparison.

Network failures, empty SERP pages, HTTP 403/429, and timeouts are swallowed per provider. They never take the UI down.

## Tests

```bash
npm test
```

Runs Node's built-in test runner against price / title normalization.

## Notes

Major retailers often bot-block datacenter IPs. That is expected. The orchestrator is built around that reality: live rows are used when they parse cleanly; otherwise the fallback keeps a demo honest and the interface usable.
