import assert from "node:assert/strict";
import test from "node:test";
import { extractJsonProducts, extractRenderedListings } from "./browserSearch.js";

test("extractJsonProducts walks nested search hits for title, price, and url", () => {
  const payload = {
    data: {
      products: [
        {
          name: "iPhone 15 128GB",
          permalink: "https://ethiopiaonlinemarket.com/product/iphone-15-128gb",
          price: "86999",
          images: [{ src: "https://ethiopiaonlinemarket.com/img/15.jpg" }],
        },
        { name: "Case", url: "https://ethiopiaonlinemarket.com/category/cases", price: 200 },
      ],
    },
  };
  const rows = extractJsonProducts(payload, "https://ethiopiaonlinemarket.com/?s=iphone");
  assert.ok(rows.some((row) => row.price === 86999 && /iphone 15/i.test(row.title)));
  assert.equal(
    rows.some((row) => /category\/cases/.test(row.url)),
    false,
  );
});

test("extractRenderedListings reads product anchors and ETB prices from rendered HTML", () => {
  const html = `
    <a href="https://ethiopiaonlinemarket.com/product/iphone-15-128gb-ethiopia/">
      <img src="https://ethiopiaonlinemarket.com/i.jpg" />
      iPhone 15 128GB <span>86,999 Br</span>
    </a>
    <a href="https://ethiopiaonlinemarket.com/about">About</a>
  `;
  const rows = extractRenderedListings(html, "https://ethiopiaonlinemarket.com/?s=iphone");
  assert.equal(rows.length, 1);
  assert.match(rows[0].title, /iPhone 15/i);
  assert.equal(rows[0].price, 86999);
});
