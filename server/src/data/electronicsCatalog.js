/**
 * Ethiopia-focused electronics guide: brand → model → specs.
 * Used to build a precise search and to filter listings.
 * Add models here; the UI and filters pick them up automatically.
 */

const STORAGE_PHONE = ["64GB", "128GB", "256GB", "512GB", "1TB"];
const RAM_PHONE = ["3GB", "4GB", "6GB", "8GB", "12GB", "16GB"];

export const SPEC_FILTERS = {
  phones: [
    { id: "brand", label: "Brand", type: "brand" },
    { id: "storage", label: "Storage", options: STORAGE_PHONE },
    { id: "ram", label: "RAM", options: RAM_PHONE },
    { id: "condition", label: "Condition", options: ["New", "Used"] },
  ],
  computers: [
    { id: "brand", label: "Brand", type: "brand" },
    { id: "type", label: "Type", options: ["Laptop", "Desktop", "All-in-one"] },
    { id: "ram", label: "RAM", options: ["8GB", "16GB", "32GB", "64GB"] },
    { id: "storage", label: "Storage", options: ["256GB", "512GB", "1TB", "2TB"] },
    { id: "cpu", label: "Processor", options: ["M1", "M2", "M3", "M4", "i5", "i7", "i9", "Ryzen 5", "Ryzen 7"] },
  ],
  tvs: [
    { id: "brand", label: "Brand", type: "brand" },
    { id: "size", label: "Screen", options: ["32\"", "43\"", "50\"", "55\"", "65\"", "75\""] },
    { id: "panel", label: "Panel", options: ["LED", "QLED", "OLED", "Mini-LED"] },
    { id: "resolution", label: "Resolution", options: ["HD", "Full HD", "4K", "8K"] },
  ],
  audio: [
    { id: "brand", label: "Brand", type: "brand" },
    { id: "type", label: "Type", options: ["Headphones", "Earbuds", "Speaker", "Soundbar"] },
    { id: "feature", label: "Feature", options: ["ANC", "Wireless", "Wired"] },
  ],
  cameras: [
    { id: "brand", label: "Brand", type: "brand" },
    { id: "type", label: "Type", options: ["Mirrorless", "DSLR", "Compact", "Action", "Drone"] },
    { id: "sensor", label: "Sensor", options: ["APS-C", "Full Frame", "1-inch", "Micro Four Thirds"] },
  ],
  gaming: [
    { id: "brand", label: "Brand", type: "brand" },
    { id: "platform", label: "Platform", options: ["PlayStation", "Xbox", "Nintendo", "PC", "Handheld"] },
    { id: "edition", label: "Edition", options: ["Standard", "Slim", "Digital", "OLED", "Pro"] },
  ],
};

export const ELECTRONICS_CATALOG = {
  phones: {
    id: "phones",
    label: "Phones",
    filters: SPEC_FILTERS.phones,
    brands: [
      brand("apple", "Apple", [
        phone("iphone-16e", "iPhone 16e", { storage: ["128GB", "256GB", "512GB"], chip: "A18", year: 2025 }),
        phone("iphone-16", "iPhone 16", { storage: ["128GB", "256GB", "512GB"], chip: "A18", year: 2024 }),
        phone("iphone-16-plus", "iPhone 16 Plus", { storage: ["128GB", "256GB", "512GB"], chip: "A18", year: 2024 }),
        phone("iphone-16-pro", "iPhone 16 Pro", { storage: ["128GB", "256GB", "512GB", "1TB"], chip: "A18 Pro", year: 2024 }),
        phone("iphone-16-pro-max", "iPhone 16 Pro Max", { storage: ["256GB", "512GB", "1TB"], chip: "A18 Pro", year: 2024 }),
        phone("iphone-15", "iPhone 15", { storage: ["128GB", "256GB", "512GB"], chip: "A16", year: 2023 }),
        phone("iphone-15-plus", "iPhone 15 Plus", { storage: ["128GB", "256GB", "512GB"], chip: "A16", year: 2023 }),
        phone("iphone-15-pro", "iPhone 15 Pro", { storage: ["128GB", "256GB", "512GB", "1TB"], chip: "A17 Pro", year: 2023 }),
        phone("iphone-15-pro-max", "iPhone 15 Pro Max", { storage: ["256GB", "512GB", "1TB"], chip: "A17 Pro", year: 2023 }),
        phone("iphone-14", "iPhone 14", { storage: ["128GB", "256GB", "512GB"], chip: "A15", year: 2022 }),
        phone("iphone-14-plus", "iPhone 14 Plus", { storage: ["128GB", "256GB", "512GB"], chip: "A15", year: 2022 }),
        phone("iphone-14-pro", "iPhone 14 Pro", { storage: ["128GB", "256GB", "512GB", "1TB"], chip: "A16", year: 2022 }),
        phone("iphone-14-pro-max", "iPhone 14 Pro Max", { storage: ["128GB", "256GB", "512GB", "1TB"], chip: "A16", year: 2022 }),
        phone("iphone-13", "iPhone 13", { storage: ["128GB", "256GB", "512GB"], chip: "A15", year: 2021 }),
        phone("iphone-13-mini", "iPhone 13 mini", { storage: ["128GB", "256GB", "512GB"], chip: "A15", year: 2021 }),
        phone("iphone-13-pro", "iPhone 13 Pro", { storage: ["128GB", "256GB", "512GB", "1TB"], chip: "A15", year: 2021 }),
        phone("iphone-13-pro-max", "iPhone 13 Pro Max", { storage: ["128GB", "256GB", "512GB", "1TB"], chip: "A15", year: 2021 }),
        phone("iphone-12", "iPhone 12", { storage: ["64GB", "128GB", "256GB"], chip: "A14", year: 2020 }),
        phone("iphone-12-mini", "iPhone 12 mini", { storage: ["64GB", "128GB", "256GB"], chip: "A14", year: 2020 }),
        phone("iphone-12-pro", "iPhone 12 Pro", { storage: ["128GB", "256GB", "512GB"], chip: "A14", year: 2020 }),
        phone("iphone-12-pro-max", "iPhone 12 Pro Max", { storage: ["128GB", "256GB", "512GB"], chip: "A14", year: 2020 }),
        phone("iphone-11", "iPhone 11", { storage: ["64GB", "128GB", "256GB"], chip: "A13", year: 2019 }),
        phone("iphone-se-2022", "iPhone SE (2022)", { storage: ["64GB", "128GB", "256GB"], chip: "A15", year: 2022 }),
      ]),
      brand("samsung", "Samsung", [
        phone("s25-ultra", "Galaxy S25 Ultra", { storage: ["256GB", "512GB", "1TB"], ram: ["12GB"], year: 2025 }),
        phone("s25-plus", "Galaxy S25+", { storage: ["256GB", "512GB"], ram: ["12GB"], year: 2025 }),
        phone("s25", "Galaxy S25", { storage: ["128GB", "256GB"], ram: ["12GB"], year: 2025 }),
        phone("s24-ultra", "Galaxy S24 Ultra", { storage: ["256GB", "512GB", "1TB"], ram: ["12GB"], year: 2024 }),
        phone("s24-plus", "Galaxy S24+", { storage: ["256GB", "512GB"], ram: ["12GB"], year: 2024 }),
        phone("s24", "Galaxy S24", { storage: ["128GB", "256GB"], ram: ["8GB"], year: 2024 }),
        phone("s24-fe", "Galaxy S24 FE", { storage: ["128GB", "256GB"], ram: ["8GB"], year: 2024 }),
        phone("s23-ultra", "Galaxy S23 Ultra", { storage: ["256GB", "512GB", "1TB"], ram: ["8GB", "12GB"], year: 2023 }),
        phone("s23", "Galaxy S23", { storage: ["128GB", "256GB"], ram: ["8GB"], year: 2023 }),
        phone("s22-ultra", "Galaxy S22 Ultra", { storage: ["128GB", "256GB", "512GB"], ram: ["8GB", "12GB"], year: 2022 }),
        phone("z-fold-6", "Galaxy Z Fold 6", { storage: ["256GB", "512GB", "1TB"], ram: ["12GB"], year: 2024 }),
        phone("z-flip-6", "Galaxy Z Flip 6", { storage: ["256GB", "512GB"], ram: ["12GB"], year: 2024 }),
        phone("a56", "Galaxy A56", { storage: ["128GB", "256GB"], ram: ["8GB"], year: 2025 }),
        phone("a55", "Galaxy A55", { storage: ["128GB", "256GB"], ram: ["8GB"], year: 2024 }),
        phone("a36", "Galaxy A36", { storage: ["128GB", "256GB"], ram: ["6GB", "8GB"], year: 2025 }),
        phone("a35", "Galaxy A35", { storage: ["128GB", "256GB"], ram: ["6GB", "8GB"], year: 2024 }),
        phone("a16", "Galaxy A16", { storage: ["128GB", "256GB"], ram: ["4GB", "6GB", "8GB"], year: 2024 }),
        phone("a15", "Galaxy A15", { storage: ["128GB", "256GB"], ram: ["4GB", "6GB", "8GB"], year: 2024 }),
        phone("a06", "Galaxy A06", { storage: ["64GB", "128GB"], ram: ["4GB", "6GB"], year: 2024 }),
        phone("a05", "Galaxy A05", { storage: ["64GB", "128GB"], ram: ["4GB", "6GB"], year: 2023 }),
      ]),
      brand("tecno", "Tecno", [
        phone("camon-30-premier", "Camon 30 Premier", { storage: ["256GB", "512GB"], ram: ["8GB", "12GB"], year: 2024 }),
        phone("camon-30", "Camon 30", { storage: ["256GB"], ram: ["8GB"], year: 2024 }),
        phone("camon-20-premier", "Camon 20 Premier", { storage: ["256GB"], ram: ["8GB"], year: 2023 }),
        phone("camon-20", "Camon 20", { storage: ["128GB", "256GB"], ram: ["8GB"], year: 2023 }),
        phone("spark-30-pro", "Spark 30 Pro", { storage: ["128GB", "256GB"], ram: ["8GB"], year: 2024 }),
        phone("spark-30", "Spark 30", { storage: ["128GB", "256GB"], ram: ["8GB"], year: 2024 }),
        phone("spark-20-pro", "Spark 20 Pro", { storage: ["128GB", "256GB"], ram: ["8GB"], year: 2023 }),
        phone("spark-20", "Spark 20", { storage: ["128GB", "256GB"], ram: ["8GB"], year: 2023 }),
        phone("pova-6", "Pova 6", { storage: ["256GB"], ram: ["8GB", "12GB"], year: 2024 }),
        phone("pova-5", "Pova 5", { storage: ["128GB", "256GB"], ram: ["8GB"], year: 2023 }),
        phone("phantom-v-flip", "Phantom V Flip", { storage: ["256GB"], ram: ["8GB"], year: 2023 }),
      ]),
      brand("infinix", "Infinix", [
        phone("zero-40", "Zero 40", { storage: ["256GB", "512GB"], ram: ["8GB", "12GB"], year: 2024 }),
        phone("zero-30", "Zero 30", { storage: ["256GB"], ram: ["8GB"], year: 2023 }),
        phone("note-50", "Note 50", { storage: ["256GB"], ram: ["8GB"], year: 2025 }),
        phone("note-40-pro", "Note 40 Pro", { storage: ["256GB"], ram: ["8GB"], year: 2024 }),
        phone("note-40", "Note 40", { storage: ["256GB"], ram: ["8GB"], year: 2024 }),
        phone("note-30", "Note 30", { storage: ["128GB", "256GB"], ram: ["8GB"], year: 2023 }),
        phone("hot-50", "Hot 50", { storage: ["128GB", "256GB"], ram: ["8GB"], year: 2024 }),
        phone("hot-40-pro", "Hot 40 Pro", { storage: ["128GB", "256GB"], ram: ["8GB"], year: 2023 }),
        phone("hot-40", "Hot 40", { storage: ["128GB", "256GB"], ram: ["8GB"], year: 2023 }),
      ]),
      brand("xiaomi", "Xiaomi", [
        phone("xiaomi-14t", "Xiaomi 14T", { storage: ["256GB", "512GB"], ram: ["12GB"], year: 2024 }),
        phone("xiaomi-14", "Xiaomi 14", { storage: ["256GB", "512GB"], ram: ["12GB"], year: 2024 }),
        phone("xiaomi-13t", "Xiaomi 13T", { storage: ["256GB"], ram: ["12GB"], year: 2023 }),
        phone("redmi-note-14-pro", "Redmi Note 14 Pro", { storage: ["256GB"], ram: ["8GB", "12GB"], year: 2025 }),
        phone("redmi-note-14", "Redmi Note 14", { storage: ["128GB", "256GB"], ram: ["8GB"], year: 2025 }),
        phone("redmi-note-13-pro", "Redmi Note 13 Pro", { storage: ["256GB", "512GB"], ram: ["8GB", "12GB"], year: 2024 }),
        phone("redmi-note-13", "Redmi Note 13", { storage: ["128GB", "256GB"], ram: ["6GB", "8GB"], year: 2024 }),
        phone("redmi-note-12", "Redmi Note 12", { storage: ["128GB", "256GB"], ram: ["6GB", "8GB"], year: 2023 }),
        phone("redmi-13c", "Redmi 13C", { storage: ["128GB", "256GB"], ram: ["4GB", "6GB", "8GB"], year: 2023 }),
        phone("redmi-a3", "Redmi A3", { storage: ["64GB", "128GB"], ram: ["3GB", "4GB"], year: 2024 }),
        phone("poco-x6-pro", "Poco X6 Pro", { storage: ["256GB", "512GB"], ram: ["8GB", "12GB"], year: 2024 }),
        phone("poco-x6", "Poco X6", { storage: ["256GB"], ram: ["8GB", "12GB"], year: 2024 }),
        phone("poco-m6", "Poco M6", { storage: ["128GB", "256GB"], ram: ["6GB", "8GB"], year: 2024 }),
      ]),
      brand("huawei", "Huawei", [
        phone("nova-12", "Nova 12", { storage: ["256GB"], ram: ["8GB"], year: 2024 }),
        phone("nova-11", "Nova 11", { storage: ["256GB"], ram: ["8GB"], year: 2023 }),
        phone("p60-pro", "P60 Pro", { storage: ["256GB", "512GB"], ram: ["8GB", "12GB"], year: 2023 }),
        phone("y9a", "Y9a", { storage: ["128GB"], ram: ["6GB", "8GB"], year: 2020 }),
      ]),
      brand("google", "Google", [
        phone("pixel-9-pro-xl", "Pixel 9 Pro XL", { storage: ["128GB", "256GB", "512GB", "1TB"], ram: ["16GB"], year: 2024 }),
        phone("pixel-9-pro", "Pixel 9 Pro", { storage: ["128GB", "256GB", "512GB"], ram: ["16GB"], year: 2024 }),
        phone("pixel-9", "Pixel 9", { storage: ["128GB", "256GB"], ram: ["12GB"], year: 2024 }),
        phone("pixel-8a", "Pixel 8a", { storage: ["128GB", "256GB"], ram: ["8GB"], year: 2024 }),
        phone("pixel-8-pro", "Pixel 8 Pro", { storage: ["128GB", "256GB", "512GB", "1TB"], ram: ["12GB"], year: 2023 }),
        phone("pixel-8", "Pixel 8", { storage: ["128GB", "256GB"], ram: ["8GB"], year: 2023 }),
        phone("pixel-7a", "Pixel 7a", { storage: ["128GB"], ram: ["8GB"], year: 2023 }),
        phone("pixel-7", "Pixel 7", { storage: ["128GB", "256GB"], ram: ["8GB"], year: 2022 }),
      ]),
      brand("nokia", "Nokia", [
        phone("g42", "Nokia G42", { storage: ["128GB"], ram: ["6GB"], year: 2023 }),
        phone("g21", "Nokia G21", { storage: ["64GB", "128GB"], ram: ["4GB", "6GB"], year: 2022 }),
        phone("c32", "Nokia C32", { storage: ["64GB", "128GB"], ram: ["3GB", "4GB"], year: 2023 }),
      ]),
      brand("oneplus", "OnePlus", [
        phone("oneplus-13", "OnePlus 13", { storage: ["256GB", "512GB", "1TB"], ram: ["12GB", "16GB"], year: 2025 }),
        phone("oneplus-12", "OnePlus 12", { storage: ["256GB", "512GB"], ram: ["12GB", "16GB"], year: 2024 }),
        phone("nord-4", "Nord 4", { storage: ["128GB", "256GB"], ram: ["8GB", "12GB"], year: 2024 }),
        phone("nord-ce-4", "Nord CE 4", { storage: ["128GB", "256GB"], ram: ["8GB"], year: 2024 }),
      ]),
      brand("oppo", "Oppo", [
        phone("find-x8", "Find X8", { storage: ["256GB", "512GB"], ram: ["12GB", "16GB"], year: 2024 }),
        phone("reno-12", "Reno 12", { storage: ["256GB", "512GB"], ram: ["8GB", "12GB"], year: 2024 }),
        phone("reno-11", "Reno 11", { storage: ["256GB"], ram: ["8GB", "12GB"], year: 2024 }),
        phone("a98", "A98", { storage: ["256GB"], ram: ["8GB"], year: 2023 }),
        phone("a78", "A78", { storage: ["128GB", "256GB"], ram: ["8GB"], year: 2023 }),
      ]),
      brand("vivo", "Vivo", [
        phone("x200", "X200", { storage: ["256GB", "512GB"], ram: ["12GB", "16GB"], year: 2024 }),
        phone("v40", "V40", { storage: ["256GB", "512GB"], ram: ["8GB", "12GB"], year: 2024 }),
        phone("v30", "V30", { storage: ["256GB"], ram: ["8GB", "12GB"], year: 2024 }),
        phone("y36", "Y36", { storage: ["128GB", "256GB"], ram: ["8GB"], year: 2023 }),
        phone("y27", "Y27", { storage: ["128GB"], ram: ["6GB"], year: 2023 }),
      ]),
      brand("itel", "Itel", [
        phone("s24", "Itel S24", { storage: ["128GB", "256GB"], ram: ["8GB"], year: 2024 }),
        phone("p55", "Itel P55", { storage: ["128GB"], ram: ["8GB"], year: 2024 }),
        phone("a70", "Itel A70", { storage: ["64GB", "128GB"], ram: ["3GB", "4GB"], year: 2023 }),
      ]),
      brand("realme", "Realme", [
        phone("realme-13-pro", "Realme 13 Pro", { storage: ["256GB", "512GB"], ram: ["8GB", "12GB"], year: 2024 }),
        phone("realme-12", "Realme 12", { storage: ["128GB", "256GB"], ram: ["8GB"], year: 2024 }),
        phone("c67", "Realme C67", { storage: ["128GB", "256GB"], ram: ["6GB", "8GB"], year: 2024 }),
        phone("c53", "Realme C53", { storage: ["128GB"], ram: ["6GB"], year: 2023 }),
        phone("note-50", "Realme Note 50", { storage: ["64GB", "128GB"], ram: ["3GB", "4GB"], year: 2024 }),
      ]),
      brand("honor", "Honor", [
        phone("honor-200", "Honor 200", { storage: ["256GB", "512GB"], ram: ["8GB", "12GB"], year: 2024 }),
        phone("x9c", "Honor X9c", { storage: ["256GB"], ram: ["8GB"], year: 2024 }),
        phone("x8b", "Honor X8b", { storage: ["256GB"], ram: ["8GB"], year: 2024 }),
      ]),
    ],
  },

  computers: {
    id: "computers",
    label: "Computers",
    filters: SPEC_FILTERS.computers,
    brands: [
      brand("apple", "Apple", [
        computer("mba-m4-13", "MacBook Air 13 M4", { ram: ["16GB", "24GB"], storage: ["256GB", "512GB", "1TB"], cpu: "M4", type: "Laptop", year: 2025 }),
        computer("mba-m3-13", "MacBook Air 13 M3", { ram: ["8GB", "16GB", "24GB"], storage: ["256GB", "512GB", "1TB"], cpu: "M3", type: "Laptop", year: 2024 }),
        computer("mba-m3-15", "MacBook Air 15 M3", { ram: ["8GB", "16GB", "24GB"], storage: ["256GB", "512GB", "1TB"], cpu: "M3", type: "Laptop", year: 2024 }),
        computer("mba-m2-13", "MacBook Air 13 M2", { ram: ["8GB", "16GB"], storage: ["256GB", "512GB"], cpu: "M2", type: "Laptop", year: 2022 }),
        computer("mbp-14-m4", "MacBook Pro 14 M4", { ram: ["16GB", "24GB", "32GB"], storage: ["512GB", "1TB", "2TB"], cpu: "M4", type: "Laptop", year: 2024 }),
        computer("mbp-16-m4", "MacBook Pro 16 M4", { ram: ["24GB", "36GB", "48GB"], storage: ["512GB", "1TB", "2TB"], cpu: "M4", type: "Laptop", year: 2024 }),
        computer("mbp-14-m3", "MacBook Pro 14 M3", { ram: ["8GB", "16GB", "18GB"], storage: ["512GB", "1TB"], cpu: "M3", type: "Laptop", year: 2023 }),
        computer("imac-m4", "iMac 24 M4", { ram: ["16GB", "24GB"], storage: ["256GB", "512GB"], cpu: "M4", type: "All-in-one", year: 2024 }),
        computer("mac-mini-m4", "Mac mini M4", { ram: ["16GB", "24GB"], storage: ["256GB", "512GB"], cpu: "M4", type: "Desktop", year: 2024 }),
      ]),
      brand("dell", "Dell", [
        computer("xps-13", "XPS 13", { ram: ["16GB", "32GB"], storage: ["512GB", "1TB"], cpu: "i7", type: "Laptop" }),
        computer("xps-14", "XPS 14", { ram: ["16GB", "32GB"], storage: ["512GB", "1TB"], cpu: "i7", type: "Laptop" }),
        computer("inspiron-15", "Inspiron 15", { ram: ["8GB", "16GB"], storage: ["256GB", "512GB"], cpu: "i5", type: "Laptop" }),
        computer("latitude-5440", "Latitude 5440", { ram: ["16GB", "32GB"], storage: ["256GB", "512GB"], cpu: "i5", type: "Laptop" }),
        computer("optiplex", "OptiPlex Desktop", { ram: ["8GB", "16GB", "32GB"], storage: ["256GB", "512GB", "1TB"], cpu: "i5", type: "Desktop" }),
      ]),
      brand("hp", "HP", [
        computer("pavilion-15", "Pavilion 15", { ram: ["8GB", "16GB"], storage: ["256GB", "512GB"], cpu: "i5", type: "Laptop" }),
        computer("envy-x360", "Envy x360", { ram: ["16GB"], storage: ["512GB"], cpu: "i7", type: "Laptop" }),
        computer("elitebook-840", "EliteBook 840", { ram: ["16GB", "32GB"], storage: ["256GB", "512GB"], cpu: "i5", type: "Laptop" }),
        computer("probook-450", "ProBook 450", { ram: ["8GB", "16GB"], storage: ["256GB", "512GB"], cpu: "i5", type: "Laptop" }),
        computer("omen-16", "Omen 16", { ram: ["16GB", "32GB"], storage: ["512GB", "1TB"], cpu: "i7", type: "Laptop" }),
      ]),
      brand("lenovo", "Lenovo", [
        computer("thinkpad-x1", "ThinkPad X1 Carbon", { ram: ["16GB", "32GB"], storage: ["512GB", "1TB"], cpu: "i7", type: "Laptop" }),
        computer("thinkpad-t14", "ThinkPad T14", { ram: ["16GB", "32GB"], storage: ["256GB", "512GB"], cpu: "i5", type: "Laptop" }),
        computer("ideapad-3", "IdeaPad 3", { ram: ["8GB", "16GB"], storage: ["256GB", "512GB"], cpu: "i5", type: "Laptop" }),
        computer("ideapad-slim-3", "IdeaPad Slim 3", { ram: ["8GB", "16GB"], storage: ["256GB", "512GB"], cpu: "i5", type: "Laptop" }),
        computer("legion-5", "Legion 5", { ram: ["16GB", "32GB"], storage: ["512GB", "1TB"], cpu: "Ryzen 7", type: "Laptop" }),
      ]),
      brand("asus", "Asus", [
        computer("zenbook-14", "Zenbook 14", { ram: ["16GB"], storage: ["512GB"], cpu: "i7", type: "Laptop" }),
        computer("vivobook-15", "VivoBook 15", { ram: ["8GB", "16GB"], storage: ["256GB", "512GB"], cpu: "i5", type: "Laptop" }),
        computer("tuf-f15", "TUF Gaming F15", { ram: ["16GB"], storage: ["512GB"], cpu: "i7", type: "Laptop" }),
        computer("rog-strix", "ROG Strix", { ram: ["16GB", "32GB"], storage: ["512GB", "1TB"], cpu: "i7", type: "Laptop" }),
      ]),
      brand("acer", "Acer", [
        computer("aspire-5", "Aspire 5", { ram: ["8GB", "16GB"], storage: ["256GB", "512GB"], cpu: "i5", type: "Laptop" }),
        computer("swift-3", "Swift 3", { ram: ["16GB"], storage: ["512GB"], cpu: "i7", type: "Laptop" }),
        computer("nitro-5", "Nitro 5", { ram: ["16GB"], storage: ["512GB"], cpu: "i7", type: "Laptop" }),
      ]),
      brand("microsoft", "Microsoft", [
        computer("surface-laptop-6", "Surface Laptop 6", { ram: ["16GB", "32GB"], storage: ["256GB", "512GB"], cpu: "i7", type: "Laptop" }),
        computer("surface-pro-11", "Surface Pro 11", { ram: ["16GB"], storage: ["256GB", "512GB"], cpu: "i7", type: "Laptop" }),
      ]),
      brand("huawei", "Huawei", [
        computer("matebook-d16", "MateBook D16", { ram: ["16GB"], storage: ["512GB", "1TB"], cpu: "i7", type: "Laptop" }),
        computer("matebook-d14", "MateBook D14", { ram: ["8GB", "16GB"], storage: ["256GB", "512GB"], cpu: "i5", type: "Laptop" }),
      ]),
    ],
  },

  tvs: {
    id: "tvs",
    label: "TVs",
    filters: SPEC_FILTERS.tvs,
    brands: [
      brand("samsung", "Samsung", [
        tv("samsung-s90d", "Samsung S90D OLED", { size: ["55\"", "65\"", "77\""], panel: "OLED", resolution: "4K" }),
        tv("samsung-q80d", "Samsung Q80D QLED", { size: ["55\"", "65\"", "75\""], panel: "QLED", resolution: "4K" }),
        tv("samsung-q60d", "Samsung Q60D QLED", { size: ["43\"", "50\"", "55\"", "65\""], panel: "QLED", resolution: "4K" }),
        tv("samsung-du8000", "Samsung Crystal UHD DU8000", { size: ["43\"", "50\"", "55\"", "65\"", "75\""], panel: "LED", resolution: "4K" }),
      ]),
      brand("lg", "LG", [
        tv("lg-c4", "LG OLED C4", { size: ["48\"", "55\"", "65\"", "77\""], panel: "OLED", resolution: "4K" }),
        tv("lg-b4", "LG OLED B4", { size: ["55\"", "65\""], panel: "OLED", resolution: "4K" }),
        tv("lg-qned80", "LG QNED80", { size: ["50\"", "55\"", "65\""], panel: "Mini-LED", resolution: "4K" }),
        tv("lg-ut80", "LG UT80 UHD", { size: ["43\"", "50\"", "55\"", "65\""], panel: "LED", resolution: "4K" }),
      ]),
      brand("sony", "Sony", [
        tv("bravia-9", "Sony Bravia 9", { size: ["65\"", "75\""], panel: "Mini-LED", resolution: "4K" }),
        tv("bravia-7", "Sony Bravia 7", { size: ["55\"", "65\"", "75\""], panel: "Mini-LED", resolution: "4K" }),
        tv("bravia-3", "Sony Bravia 3", { size: ["43\"", "50\"", "55\"", "65\""], panel: "LED", resolution: "4K" }),
      ]),
      brand("hisense", "Hisense", [
        tv("hisense-u8n", "Hisense U8N", { size: ["55\"", "65\"", "75\""], panel: "Mini-LED", resolution: "4K" }),
        tv("hisense-a6n", "Hisense A6N", { size: ["43\"", "50\"", "55\"", "65\""], panel: "LED", resolution: "4K" }),
        tv("hisense-32a4k", "Hisense 32A4K", { size: ["32\""], panel: "LED", resolution: "HD" }),
      ]),
      brand("tcl", "TCL", [
        tv("tcl-qm8", "TCL QM8", { size: ["55\"", "65\"", "75\""], panel: "Mini-LED", resolution: "4K" }),
        tv("tcl-s55", "TCL S-class", { size: ["43\"", "50\"", "55\"", "65\""], panel: "LED", resolution: "4K" }),
      ]),
      brand("syinix", "Syinix", [
        tv("syinix-32", "Syinix 32\" Smart", { size: ["32\""], panel: "LED", resolution: "HD" }),
        tv("syinix-43", "Syinix 43\" Smart", { size: ["43\""], panel: "LED", resolution: "Full HD" }),
        tv("syinix-55", "Syinix 55\" 4K", { size: ["55\""], panel: "LED", resolution: "4K" }),
      ]),
      brand("skyworth", "Skyworth", [
        tv("skyworth-43", "Skyworth 43\"", { size: ["43\""], panel: "LED", resolution: "Full HD" }),
        tv("skyworth-55", "Skyworth 55\" 4K", { size: ["55\""], panel: "LED", resolution: "4K" }),
      ]),
      brand("vitron", "Vitron", [
        tv("vitron-32", "Vitron 32\"", { size: ["32\""], panel: "LED", resolution: "HD" }),
        tv("vitron-43", "Vitron 43\"", { size: ["43\""], panel: "LED", resolution: "Full HD" }),
      ]),
    ],
  },

  audio: {
    id: "audio",
    label: "Audio",
    filters: SPEC_FILTERS.audio,
    brands: [
      brand("sony", "Sony", [
        audio("wh-1000xm5", "WH-1000XM5", { type: "Headphones", feature: "ANC" }),
        audio("wh-1000xm4", "WH-1000XM4", { type: "Headphones", feature: "ANC" }),
        audio("wf-1000xm5", "WF-1000XM5", { type: "Earbuds", feature: "ANC" }),
        audio("wf-c700n", "WF-C700N", { type: "Earbuds", feature: "ANC" }),
        audio("ult-field-1", "ULT Field 1", { type: "Speaker", feature: "Wireless" }),
      ]),
      brand("apple", "Apple", [
        audio("airpods-pro-2", "AirPods Pro 2", { type: "Earbuds", feature: "ANC" }),
        audio("airpods-4", "AirPods 4", { type: "Earbuds", feature: "Wireless" }),
        audio("airpods-max", "AirPods Max", { type: "Headphones", feature: "ANC" }),
      ]),
      brand("bose", "Bose", [
        audio("qc-ultra", "QuietComfort Ultra", { type: "Headphones", feature: "ANC" }),
        audio("qc-earbuds", "QuietComfort Earbuds", { type: "Earbuds", feature: "ANC" }),
        audio("soundlink-flex", "SoundLink Flex", { type: "Speaker", feature: "Wireless" }),
      ]),
      brand("jbl", "JBL", [
        audio("jbl-tune-770", "Tune 770NC", { type: "Headphones", feature: "ANC" }),
        audio("jbl-live-beam-3", "Live Beam 3", { type: "Earbuds", feature: "ANC" }),
        audio("jbl-flip-6", "Flip 6", { type: "Speaker", feature: "Wireless" }),
        audio("jbl-charge-5", "Charge 5", { type: "Speaker", feature: "Wireless" }),
        audio("jbl-bar-500", "Bar 500", { type: "Soundbar", feature: "Wireless" }),
      ]),
      brand("oraimo", "Oraimo", [
        audio("oraimo-freepods-4", "FreePods 4", { type: "Earbuds", feature: "ANC" }),
        audio("oraimo-freepods-3", "FreePods 3", { type: "Earbuds", feature: "Wireless" }),
        audio("oraimo-space-osw-810", "Space OSW-810", { type: "Headphones", feature: "Wireless" }),
        audio("oraimo-boombox", "BoomBox", { type: "Speaker", feature: "Wireless" }),
      ]),
      brand("anker", "Anker / Soundcore", [
        audio("liberty-4-nc", "Liberty 4 NC", { type: "Earbuds", feature: "ANC" }),
        audio("q45", "Life Q45", { type: "Headphones", feature: "ANC" }),
        audio("motion-boom", "Motion Boom", { type: "Speaker", feature: "Wireless" }),
      ]),
      brand("samsung", "Samsung", [
        audio("buds-3-pro", "Galaxy Buds3 Pro", { type: "Earbuds", feature: "ANC" }),
        audio("buds-fe", "Galaxy Buds FE", { type: "Earbuds", feature: "ANC" }),
      ]),
      brand("xiaomi", "Xiaomi / Redmi", [
        audio("redmi-buds-6", "Redmi Buds 6", { type: "Earbuds", feature: "ANC" }),
        audio("redmi-buds-5", "Redmi Buds 5", { type: "Earbuds", feature: "Wireless" }),
      ]),
    ],
  },

  cameras: {
    id: "cameras",
    label: "Cameras",
    filters: SPEC_FILTERS.cameras,
    brands: [
      brand("sony", "Sony", [
        camera("a7iv", "A7 IV", { type: "Mirrorless", sensor: "Full Frame" }),
        camera("a7c-ii", "A7C II", { type: "Mirrorless", sensor: "Full Frame" }),
        camera("a6700", "A6700", { type: "Mirrorless", sensor: "APS-C" }),
        camera("zv-e10-ii", "ZV-E10 II", { type: "Mirrorless", sensor: "APS-C" }),
        camera("rx100-vii", "RX100 VII", { type: "Compact", sensor: "1-inch" }),
      ]),
      brand("canon", "Canon", [
        camera("r6-ii", "EOS R6 Mark II", { type: "Mirrorless", sensor: "Full Frame" }),
        camera("r8", "EOS R8", { type: "Mirrorless", sensor: "Full Frame" }),
        camera("r50", "EOS R50", { type: "Mirrorless", sensor: "APS-C" }),
        camera("r10", "EOS R10", { type: "Mirrorless", sensor: "APS-C" }),
        camera("90d", "EOS 90D", { type: "DSLR", sensor: "APS-C" }),
      ]),
      brand("nikon", "Nikon", [
        camera("z6-iii", "Z6 III", { type: "Mirrorless", sensor: "Full Frame" }),
        camera("z5-ii", "Z5 II", { type: "Mirrorless", sensor: "Full Frame" }),
        camera("z50-ii", "Z50 II", { type: "Mirrorless", sensor: "APS-C" }),
      ]),
      brand("fujifilm", "Fujifilm", [
        camera("xt5", "X-T5", { type: "Mirrorless", sensor: "APS-C" }),
        camera("xs20", "X-S20", { type: "Mirrorless", sensor: "APS-C" }),
        camera("x100vi", "X100VI", { type: "Compact", sensor: "APS-C" }),
      ]),
      brand("gopro", "GoPro", [
        camera("hero-13", "HERO13 Black", { type: "Action" }),
        camera("hero-12", "HERO12 Black", { type: "Action" }),
      ]),
      brand("dji", "DJI", [
        camera("osmo-pocket-3", "Osmo Pocket 3", { type: "Compact", sensor: "1-inch" }),
        camera("osmo-action-5", "Osmo Action 5 Pro", { type: "Action" }),
        camera("mini-4-pro", "Mini 4 Pro", { type: "Drone" }),
        camera("air-3s", "Air 3S", { type: "Drone" }),
      ]),
    ],
  },

  gaming: {
    id: "gaming",
    label: "Gaming",
    filters: SPEC_FILTERS.gaming,
    brands: [
      brand("sony", "Sony", [
        game("ps5-slim", "PlayStation 5 Slim", { platform: "PlayStation", edition: "Slim" }),
        game("ps5-digital", "PlayStation 5 Digital", { platform: "PlayStation", edition: "Digital" }),
        game("ps5-pro", "PlayStation 5 Pro", { platform: "PlayStation", edition: "Pro" }),
        game("ps5-disc", "PlayStation 5 Disc", { platform: "PlayStation", edition: "Standard" }),
        game("ps4-slim", "PlayStation 4 Slim", { platform: "PlayStation", edition: "Slim" }),
        game("ps4-pro", "PlayStation 4 Pro", { platform: "PlayStation", edition: "Pro" }),
        game("ps-portal", "PlayStation Portal", { platform: "PlayStation", edition: "Handheld" }),
      ]),
      brand("microsoft", "Microsoft", [
        game("xbox-series-x", "Xbox Series X", { platform: "Xbox", edition: "Standard" }),
        game("xbox-series-s", "Xbox Series S", { platform: "Xbox", edition: "Digital" }),
        game("xbox-one-x", "Xbox One X", { platform: "Xbox", edition: "Standard" }),
      ]),
      brand("nintendo", "Nintendo", [
        game("switch-2", "Switch 2", { platform: "Nintendo", edition: "Standard" }),
        game("switch-oled", "Switch OLED", { platform: "Nintendo", edition: "OLED" }),
        game("switch-lite", "Switch Lite", { platform: "Nintendo", edition: "Handheld" }),
        game("switch-v2", "Switch (v2)", { platform: "Nintendo", edition: "Standard" }),
      ]),
      brand("valve", "Valve", [
        game("steam-deck-oled", "Steam Deck OLED", { platform: "Handheld", edition: "OLED" }),
        game("steam-deck-lcd", "Steam Deck LCD", { platform: "Handheld", edition: "Standard" }),
      ]),
      brand("asus", "Asus", [
        game("rog-ally-x", "ROG Ally X", { platform: "Handheld", edition: "Standard" }),
        game("rog-ally", "ROG Ally", { platform: "Handheld", edition: "Standard" }),
      ]),
    ],
  },
};

export function getCatalog(categoryId) {
  const key = String(categoryId || "").toLowerCase();
  if (key === "electronics") {
    const departments = Object.values(ELECTRONICS_CATALOG).map((entry) => ({
      id: entry.id,
      label: entry.label,
      filters: entry.filters,
      brands: entry.brands,
      brandCount: entry.brands.length,
      modelCount: entry.brands.reduce((sum, row) => sum + row.models.length, 0),
    }));
    return {
      id: "electronics",
      label: "Electronics",
      filters: [],
      brands: [],
      departments,
      children: departments.map((entry) => ({
        id: entry.id,
        label: entry.label,
        brandCount: entry.brandCount,
        modelCount: entry.modelCount,
      })),
    };
  }
  const entry = ELECTRONICS_CATALOG[key];
  if (!entry) return null;
  return {
    id: entry.id,
    label: entry.label,
    filters: entry.filters,
    brands: entry.brands,
    brandCount: entry.brands.length,
    modelCount: entry.brands.reduce((sum, row) => sum + row.models.length, 0),
  };
}

export function findCatalogModel(categoryId, modelId) {
  const catalog = ELECTRONICS_CATALOG[String(categoryId || "").toLowerCase()];
  if (!catalog) return null;
  for (const row of catalog.brands) {
    const model = row.models.find((item) => item.id === modelId);
    if (model) return { brand: row, model };
  }
  return null;
}

export function searchQueryFor(model, specs = {}) {
  const parts = [model.query || model.name];
  for (const value of Object.values(specs)) {
    if (value) parts.push(value);
  }
  return parts.join(" ").replace(/\s+/g, " ").trim();
}

function brand(id, name, models) {
  return { id, name, models };
}

function phone(id, name, specs = {}) {
  return model(id, name, name, { storage: STORAGE_PHONE.slice(1, 4), ...specs });
}

function computer(id, name, specs = {}) {
  return model(id, name, name, specs);
}

function tv(id, name, specs = {}) {
  return model(id, name, name, specs);
}

function audio(id, name, specs = {}) {
  return model(id, name, name, specs);
}

function camera(id, name, specs = {}) {
  return model(id, name, name, specs);
}

function game(id, name, specs = {}) {
  return model(id, name, name, specs);
}

function model(id, name, query, specs = {}) {
  return {
    id,
    name,
    query: query || name,
    year: specs.year || null,
    specs: Object.fromEntries(Object.entries(specs).filter(([key]) => key !== "year")),
  };
}
