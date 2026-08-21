import { Router } from "express";
import { listCategories } from "../data/categories.js";
import { getCatalog } from "../data/electronicsCatalog.js";
import { CATEGORIES, findExactProduct, getProduct, searchProducts } from "../data/products.js";

export const productsRouter = Router();

productsRouter.get("/products", (req, res) => {
  const query = String(req.query.q || req.query.query || "").trim();
  const category = String(req.query.category || "all");
  const limit = Math.min(80, Math.max(1, Number(req.query.limit) || 40));
  const products = searchProducts(query, { category, limit });
  res.json({
    query,
    category,
    count: products.length,
    exact: query ? findExactProduct(query) : null,
    products,
  });
});

productsRouter.get("/categories", (_req, res) => {
  const categories = listCategories();
  res.json({ categories, count: categories.length });
});

productsRouter.get("/catalog", (req, res) => {
  const category = String(req.query.category || "electronics");
  const catalog = getCatalog(category);
  if (!catalog) {
    res.status(404).json({ message: "No catalog for that category yet." });
    return;
  }
  res.json({ catalog });
});

productsRouter.get("/products/categories", (_req, res) => {
  res.json({
    categories: CATEGORIES,
    count: CATEGORIES.length,
  });
});

productsRouter.get("/products/:id", (req, res) => {
  const product = getProduct(req.params.id);
  if (!product) {
    res.status(404).json({ message: "Product not found" });
    return;
  }
  res.json({ product: searchProducts(product.name, { limit: 1 })[0] });
});
