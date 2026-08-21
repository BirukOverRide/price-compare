import { hashId, seededRng, titleCase } from "../lib/normalize.js";

const ADJECTIVES = ["", "Refurbished", "Open-box", "Newest model", "Official", "Certified"];

const CATALOG = [
  {
    test: /wh-?1000|headphones|earbuds|airpods|quietcomfort/i,
    brand: "Sony",
    category: "Headphones",
    color: "Black",
    weight: "250 g",
    dimensions: "7.3 × 3.0 × 9.9 in",
    warranty: "1-year limited manufacturer warranty",
    image: null,
    gallery: [],
    features: [
      "Industry-leading noise cancellation",
      "Up to 30 hours of battery life",
      "Speak-to-Chat and Auto NC Optimizer",
      "Multipoint Bluetooth connection",
      "Carrying case included",
    ],
    specs: {
      Driver: "30 mm dynamic",
      Bluetooth: "5.2",
      "Frequency response": "4 Hz–40 kHz",
      Microphones: "8",
      Charging: "USB-C, 3 min = 3 hours",
    },
    description:
      "Over-ear wireless headphones with adaptive noise canceling, high-resolution audio, and all-day battery life for travel, work, and commuting.",
  },
  {
    test: /iphone|pixel|galaxy s|oneplus/i,
    brand: "Apple",
    category: "Smartphones",
    color: "Natural Titanium",
    weight: "227 g",
    dimensions: "6.3 × 3.0 × 0.32 in",
    warranty: "1-year limited hardware warranty",
    image: null,
    gallery: [],
    features: [
      "Pro camera system with multiple lenses",
      "Super Retina XDR display",
      "All-day battery with fast charging",
      "Ceramic Shield front cover",
      "Satellite emergency features where available",
    ],
    specs: {
      Display: "6.3-inch OLED",
      Storage: "256GB",
      Chip: "A18 Pro",
      "Rear cameras": "48MP + 48MP + 12MP",
      "Water resistance": "IP68",
    },
    description:
      "Flagship smartphone with a pro-grade camera, bright OLED display, and a full-day battery. Unlocked listing unless the store notes a carrier lock.",
  },
  {
    test: /macbook|laptop|xps|surface laptop/i,
    brand: "Apple",
    category: "Laptops",
    color: "Midnight",
    weight: "1.24 kg",
    dimensions: "11.97 × 8.46 × 0.44 in",
    warranty: "1-year limited warranty",
    image: null,
    gallery: [],
    features: [
      "Liquid Retina display",
      "Fanless silent design",
      "MagSafe charging",
      "Up to 18 hours of battery life",
      "1080p FaceTime camera",
    ],
    specs: {
      Chip: "Apple M3",
      Memory: "16GB unified",
      Storage: "512GB SSD",
      Display: "13.6-inch 2560×1664",
      Ports: "2× Thunderbolt / USB 4, MagSafe",
    },
    description:
      "Thin-and-light laptop built for everyday work, creative apps, and long unplugged sessions. Specs vary by store configuration.",
  },
  {
    test: /dyson|vacuum/i,
    brand: "Dyson",
    category: "Home appliances",
    color: "Yellow / Nickel",
    weight: "3.5 kg",
    dimensions: "49.6 × 9.8 × 10.5 in",
    warranty: "2-year limited warranty",
    image: null,
    gallery: [],
    features: [
      "Laser dust detection on hard floors",
      "HEPA filtration",
      "Up to 60 minutes of fade-free suction",
      "LCD screen shows particle counts",
      "Whole-machine HEPA filtration",
    ],
    specs: {
      Type: "Cordless stick vacuum",
      Bin: "0.77 L",
      Filtration: "Advanced whole-machine HEPA",
      Charge: "4.5 hours",
    },
    description:
      "Cordless stick vacuum that reveals hidden dust with a laser headlight and reports particle counts on the LCD while you clean.",
  },
  {
    test: /switch|ps5|xbox|nintendo/i,
    brand: "Nintendo",
    category: "Gaming",
    color: "White",
    weight: "420 g",
    dimensions: "9.5 × 4.0 × 0.55 in",
    warranty: "1-year limited warranty",
    image: null,
    gallery: [],
    features: [
      "Handheld and docked play",
      "Vibrant 7-inch OLED screen",
      "Enhanced audio",
      "64GB internal storage, microSD expandable",
    ],
    specs: {
      Display: "7-inch OLED",
      Storage: "64GB",
      Battery: "4.5–9 hours",
      Resolution: "720p handheld / 1080p docked",
    },
    description:
      "Hybrid game console that moves from the TV dock to handheld mode without closing your game.",
  },
];

const GENERIC = {
  brand: null,
  category: "Consumer electronics",
  color: "Mixed",
  weight: null,
  dimensions: null,
  warranty: "1-year limited retailer warranty",
  image: null,
  gallery: [],
  features: [
    "Sold by a regional online store",
    "Standard manufacturer packaging",
    "Return window follows the store policy",
  ],
  specs: {
    Condition: "New unless noted",
    Fulfillment: "Ships from retailer warehouse",
  },
  description: "Retail listing assembled from the search query so you can still compare price, stock, and store terms.",
};

export function buildMockListings(query, region, photos = []) {
  const rng = seededRng(`${query}|${region.code}`);
  const base = estimateBasePrice(query);
  const prettyQuery = titleCase(query.trim());
  const variants = suffixesFor(query).filter(Boolean).slice(0, 3);
  if (variants.length === 0) variants.push("");
  const profile = profileFor(query, prettyQuery);
  const rows = [];

  region.stores.forEach((store, storeIndex) => {
    variants.forEach((suffix, variantIndex) => {
      const index = storeIndex * variants.length + variantIndex;
      const delta = storeMultiplier(store.name, rng);
      const price = sensiblePrice(base * delta * (1 + variantIndex * 0.04), region.currency, rng);
      const listPrice = sensiblePrice(price * (1.08 + rng() * 0.12), region.currency, rng);
      const roll = rng();
      const stock = roll > 0.9 ? "out_of_stock" : roll > 0.75 ? "low_stock" : "in_stock";
      const adjective = ADJECTIVES[(storeIndex + variantIndex) % ADJECTIVES.length];
      const title = [adjective, prettyQuery, suffix].filter(Boolean).join(" ");
      const condition =
        adjective.includes("Refurbished") || adjective.includes("Open-box") ? "Refurbished" : "New";
      const sku = `PRY-${hashId(`${store.name}|${title}`).slice(2, 10).toUpperCase()}`;
      const color = suffix.includes("Silver") ? "Silver" : suffix.includes("Black") ? "Black" : profile.color;
      const photo = photos[index % Math.max(photos.length, 1)] || null;
      const images = photo?.image
        ? [photo.image, ...photos.slice(0, 3).map((item) => item.image).filter(Boolean)]
        : [];

      rows.push({
        title,
        titleFull: title,
        description: `${profile.description} This ${store.name} listing is priced for ${region.city}, ${region.country || region.name}.`,
        snippet: profile.features[0],
        price,
        listPrice,
        currency: region.currency,
        store: store.name,
        url: store.searchUrl(`${query} ${suffix}`.trim()),
        stock,
        rating: Math.round((3.6 + rng() * 1.4) * 10) / 10,
        reviews: Math.floor(80 + rng() * 12000),
        condition,
        brand: profile.brand || guessBrand(prettyQuery),
        model: prettyQuery,
        sku,
        mpn: sku.replace("PRY-", ""),
        color,
        category: profile.category,
        seller: store.name,
        sellerUrl: `https://${store.domain}`,
        shipping:
          stock === "out_of_stock"
            ? "Unavailable"
            : index % 3 === 0
              ? "Free shipping"
              : "Ships in 2–5 days",
        warranty: profile.warranty,
        weight: profile.weight,
        dimensions: profile.dimensions,
        thumbnail: images[0] || profile.image || null,
        images,
        features: profile.features,
        specs: {
          ...profile.specs,
          Seller: store.name,
          Region: `${region.city}, ${region.country || region.name}`,
          Currency: region.currency,
        },
        fetchedFrom: store.searchUrl(query),
        extras: {
          listingType: condition === "New" ? "Retail" : "Renewed",
          fulfillment: index % 2 === 0 ? "Ships from store" : "Marketplace seller",
          returnWindow: "30-day returns on unused items",
        },
        source: "mock",
      });
    });
  });

  return rows;
}

function profileFor(query, prettyQuery) {
  const found = CATALOG.find((entry) => entry.test.test(query));
  if (!found) {
    return {
      ...GENERIC,
      brand: guessBrand(prettyQuery),
      description: `${prettyQuery}: ${GENERIC.description}`,
    };
  }
  return found;
}

function guessBrand(prettyQuery) {
  return prettyQuery.split(/\s+/)[0] || "Unbranded";
}

function suffixesFor(query) {
  const q = query.toLowerCase();
  if (/iphone|pixel|galaxy|oneplus|ipad|ssd|usb/.test(q)) {
    return ["", "128GB", "256GB", "512GB", "with warranty"];
  }
  if (/headphone|earbud|airpods|wh-?1000|quietcomfort/.test(q)) {
    return ["", "— Black", "— Silver", "with case", "with warranty"];
  }
  if (/tv|oled|qled/.test(q)) {
    return ["", "55\"", "65\"", "77\"", "with stand"];
  }
  return ["", "with warranty", "bundle", "official retailer"];
}

function estimateBasePrice(query) {
  const q = query.toLowerCase();
  const rules = [
    [/macbook|surface laptop|xps 1[35]/, 1299],
    [/imac|mac studio|mac mini/, 999],
    [/iphone 1[56]|galaxy s2[45]|pixel 9/, 999],
    [/iphone|pixel|galaxy s|oneplus/, 799],
    [/ipad pro|surface pro/, 899],
    [/ipad|tablet/, 449],
    [/oled|qled|65["”]|77["”]/, 1299],
    [/tv|television/, 649],
    [/rtx 40|rtx 50|rx 7900/, 799],
    [/gpu|graphics card/, 499],
    [/ps5|playstation 5|xbox series x/, 499],
    [/nintendo switch/, 299],
    [/airpods max|wh-?1000|quietcomfort ultra/, 329],
    [/airpods|earbuds|headphones|headset/, 179],
    [/watch ultra|garmin fenix/, 649],
    [/apple watch|galaxy watch|fitbit/, 249],
    [/dyson|vacuum/, 399],
    [/nespresso|espresso/, 189],
    [/nike|adidas|sneaker|jordan/, 129],
    [/lego|dyson/, 89],
    [/ssd|nvme/, 79],
    [/cable|case|charger|protector/, 19],
  ];
  for (const [pattern, price] of rules) {
    if (pattern.test(q)) return price;
  }
  return 69 + (q.length % 50);
}

function storeMultiplier(name, rng) {
  const key = name.toLowerCase();
  if (key.includes("ebay")) return 0.82 + rng() * 0.12;
  if (key.includes("walmart") || key.includes("aliexpress") || key.includes("jumia")) {
    return 0.88 + rng() * 0.1;
  }
  if (key.includes("costco") || key.includes("takealot")) return 0.91 + rng() * 0.08;
  if (key.includes("best buy") || key.includes("john lewis") || key.includes("currys")) {
    return 1.02 + rng() * 0.08;
  }
  if (key.includes("amazon")) return 0.96 + rng() * 0.08;
  return 0.93 + rng() * 0.16;
}

function sensiblePrice(value, currency, rng) {
  const cents = currency === "JPY" || currency === "ETB" || currency === "KRW";
  if (cents) return Math.max(10, Math.round(value * (currency === "ETB" ? 160 : 1)));
  const rounded = Math.round(value) - 0.01;
  return Math.max(1.99, Math.round((rounded + rng() * 0.4) * 100) / 100);
}
