import type { PriceResult } from "../types";

export function parseTokyofab(html: string): PriceResult {
  const site = "tokyofab";
  const titleMatch = html.match(/<meta property="og:title" content="([^"]+)"/);
  // Price markup: ￥<span data-id="makeshop-item-price:...">200</span>
  // Fallback: JSON-LD "price":"200" or generic ￥/¥<span>...</span>
  const priceMatch =
    html.match(/[￥¥]\s*<span[^>]*makeshop-item-price[^>]*>\s*([\d,]+)\s*<\/span>/) ??
    html.match(/"price"\s*:\s*"([\d,]+)"/) ??
    html.match(/[￥¥]\s*<span[^>]*>\s*([\d,]+)\s*<\/span>/);
  if (!titleMatch || !priceMatch) {
    return { ok: false, error: "parse_failed", site };
  }
  const name = titleMatch[1].replace(/\s*\|.*$/, "").trim();
  const jpy = parseInt(priceMatch[1].replace(/,/g, ""), 10);
  let card_type = "NF";
  if (name.includes("【JP】")) card_type = "JP NF";
  if (name.includes("【EN】")) card_type = "EN NF";
  if (name.includes("《Rainbow Foil》")) card_type = card_type.replace("NF", "RF");
  if (name.includes("《Cold Foil》")) card_type = card_type.replace("NF", "CF");
  return { ok: true, name, jpy, card_type, site };
}
