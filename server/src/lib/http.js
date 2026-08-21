import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { Agent, setGlobalDispatcher } from "undici";

const execFileP = promisify(execFile);

// Node's default fetch dispatcher caps concurrent connections per origin far
// below what this app actually issues (e.g. ~25 Telegram channels hitting
// t.me at once) — extra requests queue for a free connection instead of
// running in parallel, which silently serializes most of a scan. Raising the
// per-origin pool removes that self-imposed bottleneck without changing what
// gets fetched.
setGlobalDispatcher(new Agent({ connections: 64, keepAliveTimeout: 10_000, keepAliveMaxTimeout: 30_000 }));

export const DEFAULT_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";

export async function curlText(url, { timeout = 8000, maxBytes = 700_000, userAgent = DEFAULT_UA } = {}) {
  const seconds = Math.max(2, Math.ceil(timeout / 1000));
  const { stdout } = await execFileP(
    "curl",
    [
      "-sS",
      "-L",
      "--compressed",
      "-m",
      String(seconds),
      "-A",
      userAgent,
      "-H",
      "Accept: text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "-H",
      "Accept-Language: en-US,en;q=0.9",
      "--max-filesize",
      String(maxBytes),
      url,
    ],
    { timeout: timeout + 1500, maxBuffer: maxBytes + 80_000 },
  );
  return { url, status: 200, text: String(stdout || "") };
}

export async function fetchText(
  url,
  { timeout = 8000, headers = {}, method = "GET", body, maxBytes = 700_000, allowHttpError = false } = {},
) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);

  try {
    const res = await fetch(url, {
      method,
      body,
      redirect: "follow",
      signal: ctrl.signal,
      headers: {
        "User-Agent": DEFAULT_UA,
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        "Cache-Control": "no-cache",
        "Upgrade-Insecure-Requests": "1",
        ...headers,
      },
    });

    if (!res.ok && !allowHttpError) {
      const err = new Error(`HTTP ${res.status} from ${safeHost(url)}`);
      err.status = res.status;
      err.code = "HTTP_ERROR";
      throw err;
    }

    const reader = res.body?.getReader?.();
    if (!reader) {
      return { url: res.url, status: res.status, text: await res.text() };
    }

    const chunks = [];
    let received = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      received += value.byteLength;
      chunks.push(value);
      if (received >= maxBytes) {
        try {
          await reader.cancel();
        } catch {
          /* ignore */
        }
        break;
      }
    }
    const merged = Buffer.concat(chunks.map((c) => Buffer.from(c)));
    return { url: res.url, status: res.status, text: merged.toString("utf8") };
  } catch (error) {
    if (error.name === "AbortError") {
      const err = new Error(`Timed out after ${timeout}ms (${safeHost(url)})`);
      err.code = "TIMEOUT";
      throw err;
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchJson(url, options = {}) {
  const { text, status, url: finalUrl } = await fetchText(url, {
    ...options,
    headers: { Accept: "application/json", ...options.headers },
  });
  try {
    return { url: finalUrl, status, json: JSON.parse(text) };
  } catch {
    const err = new Error(`Invalid JSON from ${safeHost(url)}`);
    err.code = "BAD_JSON";
    throw err;
  }
}

export function isChallengePage(text) {
  const html = String(text || "");
  return (
    html.length < 24_000 &&
    /just a moment|cf-browser-verification|attention required|enable javascript to continue|checking your browser/i.test(
      html,
    )
  );
}

export async function readHtml(url, { timeout = 4000, maxBytes = 500_000, headers = {} } = {}) {
  let page = null;
  try {
    page = await fetchText(url, { timeout, maxBytes, headers, allowHttpError: true });
  } catch {
    page = null;
  }
  const blocked = !page?.text || isChallengePage(page.text) || (page.status && page.status >= 400);
  if (blocked) {
    page = await curlText(url, { timeout, maxBytes }).catch(() => page);
  }
  if (!page?.text || isChallengePage(page.text)) return null;
  return page;
}

export function withTimeout(promise, ms, label = "operation") {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error(`${label} timed out after ${ms}ms`);
      err.code = "TIMEOUT";
      reject(err);
    }, ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export function safeHost(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return "unknown-host";
  }
}
