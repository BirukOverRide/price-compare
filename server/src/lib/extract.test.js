import assert from "node:assert/strict";
import test from "node:test";
import { extractProduct, extractProductLinks } from "./extract.js";

const html = `<!doctype html><html><head>
<meta property="og:title" content="Sony WH-1000XM5 Wireless Headphones">
<meta property="og:description" content="Noise canceling over-ear headphones.">
<meta property="og:image" content="https://images.bestbuy.com/xm5.jpg">
<meta property="product:price:amount" content="348.00">
<meta property="product:price:currency" content="USD">
<script type="application/ld+json">
{
  "@context": "https://schema.org/",
  "@type": "Product",
  "name": "Sony WH-1000XM5 Wireless Headphones",
  "brand": { "@type": "Brand", "name": "Sony" },
  "sku": "WH1000XM5B",
  "gtin13": "0027242911994",
  "mpn": "WH1000XM5/B",
  "color": "Black",
  "category": "Headphones",
  "description": "Industry-leading noise canceling headphones with 30-hour battery.",
  "image": ["https://images.bestbuy.com/xm5.jpg", "https://images.bestbuy.com/xm5-side.jpg"],
  "aggregateRating": { "@type": "AggregateRating", "ratingValue": "4.7", "reviewCount": "12890" },
  "additionalProperty": [
    { "@type": "PropertyValue", "name": "Bluetooth", "value": "5.2" },
    { "@type": "PropertyValue", "name": "Driver", "value": "30 mm" }
  ],
  "offers": {
    "@type": "Offer",
    "price": "348.00",
    "priceCurrency": "USD",
    "availability": "https://schema.org/InStock",
    "itemCondition": "https://schema.org/NewCondition",
    "seller": { "@type": "Organization", "name": "Best Buy", "url": "https://www.bestbuy.com" }
  }
}
</script>
</head><body>
<ul id="feature-bullets">
  <li><span class="a-list-item">Up to 30 hours of battery life</span></li>
  <li><span class="a-list-item">Auto NC Optimizer for flights</span></li>
</ul>
</body></html>`;

test("extractProduct keeps the fields published on the page", () => {
  const product = extractProduct(html, "https://www.bestbuy.com/site/sony/123", "USD");
  assert.equal(product.brand, "Sony");
  assert.equal(product.sku, "WH1000XM5B");
  assert.equal(product.gtin, "0027242911994");
  assert.equal(product.color, "Black");
  assert.equal(product.price, 348);
  assert.equal(product.currency, "USD");
  assert.equal(product.condition, "New");
  assert.equal(product.seller, "Best Buy");
  assert.equal(product.rating, 4.7);
  assert.equal(product.reviews, 12890);
  assert.ok(product.images.includes("https://images.bestbuy.com/xm5.jpg"));
  assert.equal(product.specs.Bluetooth, "5.2");
  assert.ok(product.features.some((line) => /30 hours/i.test(line)));
  assert.match(product.description, /noise canceling/i);
});

test("extractProduct pulls Amazon hiRes product photos", () => {
  const html = `<html><body>
    <script>var colorImages = {"hiRes":"https://m.media-amazon.com/images/I/61O3iMlnJIL._AC_SL1500_.jpg"};</script>
    <img data-old-hires="https://m.media-amazon.com/images/I/81plus.jpg" />
  </body></html>`;
  const product = extractProduct(html, "https://www.amazon.com/dp/B09XS7JWHH", "USD");
  assert.ok(product.images.some((src) => src.includes("media-amazon.com")));
});

test("extractProductLinks finds multiple Amazon product pages", () => {
  const html = `
    <a href="/dp/B09XS7JWHH">Black</a>
    <a href="/dp/B0BXYCS74H">Silver</a>
    <a href="https://www.amazon.com/gp/product/B09Z2S9FSX">Midnight</a>
    <a href="/s?k=sony">search</a>
  `;
  const links = extractProductLinks(html, "https://www.amazon.com/s?k=sony");
  assert.equal(links.length, 3);
  assert.ok(links.every((url) => /\/(dp|gp\/product)\//.test(url)));
});
