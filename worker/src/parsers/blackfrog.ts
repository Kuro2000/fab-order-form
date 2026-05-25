import type { PriceResult } from "../types";

export function parseBlackfrog(html: string): PriceResult {
  const site = "blackfrog";
  const titleMatch = html.match(/<meta property="og:title" content="([^"]+)"/)
    ?? html.match(/<title>([^<]+)<\/title>/);
  // blackfrog shows price as "1,234円" or "¥1,234"
  const priceMatch = html.match(/([\d,]+)\s*円/)
    ?? html.match(/¥\s*([\d,]+)/);
  if (!titleMatch || !priceMatch) {
    return { ok: false, error: "parse_failed", site };
  }
  const name = titleMatch[1].replace(/\s*\|.*$/, "").trim();
  const jpy = parseInt(priceMatch[1].replace(/,/g, ""), 10);
  return { ok: true, name, jpy, card_type: inferCardType(name), site };
}

function inferCardType(name: string): string {
  if (/Rainbow Foil|RF/i.test(name)) return "RF";
  if (/Cold Foil|CF/i.test(name)) return "CF";
  return "NF";
}
