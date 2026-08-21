import { Router } from "express";
import { comparePrices } from "../services/orchestrator.js";
import { buildLocalScanPlan } from "../providers/ethiopiaLocal.js";
import { resolveCategory } from "../lib/category.js";

export const compareRouter = Router();

function comparePayload(input = {}) {
  return {
    query: input.query,
    location: input.location,
    country: input.country,
    city: input.city,
    persona: input.persona,
    quantity: input.quantity,
    scope: input.scope,
    scan: input.scan,
    category: input.category,
    source: input.source,
  };
}

function writeSse(res, event, data) {
  try {
    const payload = typeof data === "string" ? data : JSON.stringify(data);
    res.write(`event: ${event}\ndata: ${payload}\n\n`);
  } catch {
    res.write(`event: ${event}\ndata: {}\n\n`);
  }
  if (typeof res.flush === "function") res.flush();
}

compareRouter.get("/scan-plan", (req, res) => {
  const deep = req.query.scan === "extensive" || req.query.deep === "true";
  res.json(
    buildLocalScanPlan({
      deep,
      category: resolveCategory(req.query.category),
      source: req.query.source,
    }),
  );
});

compareRouter.post("/compare", async (req, res, next) => {
  try {
    const data = await comparePrices(comparePayload(req.body));
    res.json(data);
  } catch (error) {
    next(error);
  }
});

compareRouter.post("/compare/stream", async (req, res, next) => {
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  if (typeof res.flushHeaders === "function") res.flushHeaders();
  res.socket?.setNoDelay?.(true);

  let closed = false;
  let lastSnapshot = null;
  // `req` (the incoming request) fires "close" as soon as its body has been
  // fully read — which happens immediately, well before the response is sent —
  // not when the client actually disconnects. `res` is the correct stream to
  // watch for that.
  res.on("close", () => {
    closed = true;
  });

  // No hard time cap here either — the stream stays open for as long as the
  // exhaustive scan takes and just keeps forwarding progress events.
  const ping = setInterval(() => {
    if (!closed) res.write(":\n\n");
  }, 400);

  try {
    const data = await comparePrices(comparePayload(req.body), {
      onProgress: (event) => {
        if (closed) return;
        if (event?.type === "snapshot" && event.data) lastSnapshot = event.data;
        writeSse(res, event.type || "progress", event);
      },
    });
    if (!closed) {
      if (data.meta) data.meta.partial = false;
      writeSse(res, "result", data);
      clearInterval(ping);
      res.end();
    }
  } catch (error) {
    clearInterval(ping);
    if (closed) return;
    if (res.headersSent) {
      if (lastSnapshot) writeSse(res, "result", lastSnapshot);
      else writeSse(res, "error", { message: error.message || "Comparison failed.", code: error.code || "INTERNAL" });
      res.end();
      return;
    }
    next(error);
  }
});

compareRouter.get("/compare", async (req, res, next) => {
  try {
    const data = await comparePrices(comparePayload(req.query));
    res.json(data);
  } catch (error) {
    next(error);
  }
});
