import type { PriceResult } from "../types";

export function parseGirafull(html: string): PriceResult {
  const site = "girafull";
  // Shopify renders multiple JSON-LD blocks (Organization, Product, ...).
  // Iterate all of them and find the Product node.
  const ldBlocks = html.matchAll(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g
  );
  for (const block of ldBlocks) {
    try {
      const data = JSON.parse(block[1]);
      const candidates = Array.isArray(data) ? data : [data];
      const node = candidates.find((d) => d && d["@type"] === "Product");
      if (node && node.name && node.offers) {
        const offer = Array.isArray(node.offers) ? node.offers[0] : node.offers;
        const price = Number(String(offer?.price).replace(/,/g, ""));
        if (price > 0) {
          return {
            ok: true,
            name: String(node.name),
            jpy: Math.round(price),
            card_type: inferCardType(String(node.name)),
            site,
          };
        }
      }
    } catch {
      // ignore and try next block
    }
  }
  // Fallback: og:title + og:price:amount (Shopify always emits both)
  const titleMatch = html.match(/<meta property="og:title" content="([^"]+)"/);
  const ogPriceMatch = html.match(
    /<meta property="og:price:amount" content="([\d.,]+)"/
  );
  if (titleMatch && ogPriceMatch) {
    const price = Number(ogPriceMatch[1].replace(/,/g, ""));
    if (price > 0) {
      return {
        ok: true,
        name: titleMatch[1].trim(),
        jpy: Math.round(price),
        card_type: inferCardType(titleMatch[1]),
        site,
      };
    }
  }
  // Last-resort: ¥ followed by digits
  const priceMatch = html.match(/¥\s*([\d,]+)/);
  if (titleMatch && priceMatch) {
    return {
      ok: true,
      name: titleMatch[1].trim(),
      jpy: parseInt(priceMatch[1].replace(/,/g, ""), 10),
      card_type: inferCardType(titleMatch[1]),
      site,
    };
  }
  return { ok: false, error: "parse_failed", site };
}

function inferCardType(name: string): string {
  if (/Rainbow Foil/i.test(name) || /〈RF〉/.test(name)) return "RF";
  if (/Cold Foil/i.test(name) || /〈CF〉/.test(name)) return "CF";
  return "NF";
}
