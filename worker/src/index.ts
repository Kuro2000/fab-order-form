import type { PriceResult, SiteKey } from "./types";
import { parseTokyofab } from "./parsers/tokyofab";
import { parseGirafull } from "./parsers/girafull";
import { parseBlackfrog } from "./parsers/blackfrog";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
           "(KHTML, like Gecko) Chrome/124.0 Safari/537.36";

export default {
  async fetch(req: Request, _env: unknown, ctx: ExecutionContext): Promise<Response> {
    if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
    const url = new URL(req.url);
    if (url.pathname !== "/price") {
      return json({ ok: false, error: "not_found", site: "" }, 404);
    }
    const target = url.searchParams.get("url");
    if (!target) return json({ ok: false, error: "missing_url", site: "" }, 400);

    const site = detectSite(target);
    if (!site) return json({ ok: false, error: "unsupported_site", site: "" }, 400);

    const cacheKey = new Request(`https://cache.invalid/${site}?u=${encodeURIComponent(target)}`);
    const cache = caches.default;
    const cached = await cache.match(cacheKey);
    if (cached) return cached;

    let result: PriceResult;
    try {
      const resp = await fetch(target, { headers: { "User-Agent": UA, Accept: "text/html" } });
      if (!resp.ok) {
        result = { ok: false, error: `fetch_failed_${resp.status}`, site };
      } else {
        const html = await decodeBody(resp, site);
        result = dispatch(site, html);
      }
    } catch (e) {
      result = { ok: false, error: `fetch_error: ${(e as Error).message}`, site };
    }

    const response = json(result);
    if (result.ok) {
      const cacheable = new Response(JSON.stringify(result), {
        status: 200,
        headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "max-age=3600" },
      });
      ctx.waitUntil(cache.put(cacheKey, cacheable.clone()));
    }
    return response;
  },
};

function detectSite(target: string): SiteKey | null {
  try {
    const host = new URL(target).hostname;
    if (host.endsWith("tokyofab.com")) return "tokyofab";
    if (host.endsWith("girafull.co.jp")) return "girafull";
    if (host.endsWith("blackfrog.jp")) return "blackfrog";
  } catch {
    return null;
  }
  return null;
}

function dispatch(site: SiteKey, html: string): PriceResult {
  if (site === "tokyofab") return parseTokyofab(html);
  if (site === "girafull") return parseGirafull(html);
  return parseBlackfrog(html);
}

async function decodeBody(resp: Response, site: SiteKey): Promise<string> {
  const buf = await resp.arrayBuffer();
  const ct = resp.headers.get("Content-Type") || "";
  let charset = "utf-8";
  const m = ct.match(/charset=([^;]+)/i);
  if (m) charset = m[1].trim().toLowerCase();
  else if (site === "blackfrog") charset = "euc-jp"; // known site default
  try {
    return new TextDecoder(charset).decode(buf);
  } catch {
    return new TextDecoder("utf-8").decode(buf);
  }
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}
