import type { PriceResult } from "./types";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export default {
  async fetch(req: Request): Promise<Response> {
    if (req.method === "OPTIONS") {
      return new Response(null, { headers: CORS });
    }
    const url = new URL(req.url);
    if (url.pathname !== "/price") {
      return new Response("Not found", { status: 404, headers: CORS });
    }
    const target = url.searchParams.get("url");
    if (!target) {
      return json({ ok: false, error: "missing_url", site: "" } as PriceResult, 400);
    }
    return json({ ok: false, error: "not_implemented", site: "" } as PriceResult, 501);
  },
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}
