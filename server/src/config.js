import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(here, "../../.env") });
dotenv.config({ path: path.resolve(here, "../.env") });

export const config = {
  port: Number(process.env.PORT) || 8787,
  host: process.env.HOST || "127.0.0.1",
  nodeEnv: process.env.NODE_ENV || "development",
  serpapiKey: process.env.SERPAPI_KEY || "",
  forceMock: process.env.FORCE_MOCK === "1",
  requestTimeoutMs: 3000,
  overallBudgetMs: 28000,
  maxProductPages: 8,
  maxPerStore: 3,
};
