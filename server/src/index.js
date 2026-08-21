import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { config } from "./config.js";
import { compareRouter } from "./routes/compare.js";
import { geoRouter } from "./routes/geo.js";
import { productsRouter } from "./routes/products.js";

const app = express();
const here = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(here, "../../client/dist");

app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
app.use(cors({ origin: true }));
app.use(express.json({ limit: "32kb" }));

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    service: "parity",
    time: new Date().toISOString(),
    serpapi: Boolean(config.serpapiKey),
  });
});

app.use("/api", compareRouter);
app.use("/api", productsRouter);
app.use("/api", geoRouter);

app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  res.status(status).json({
    message: err.message || "Unexpected server error",
    code: err.code || "INTERNAL",
  });
});

if (config.nodeEnv === "production") {
  app.use(express.static(clientDist));
  app.get(/.*/, (_req, res) => {
    res.sendFile(path.join(clientDist, "index.html"));
  });
}

app.listen(config.port, config.host, () => {
  console.log(`Parity API listening on http://${config.host}:${config.port}`);
});
