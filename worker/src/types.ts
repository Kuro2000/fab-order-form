export type PriceResult =
  | { ok: true; jpy: number; name: string; card_type: string; site: string }
  | { ok: false; error: string; site: string };

export type SiteKey = "tokyofab" | "girafull" | "blackfrog";

export class ParserError extends Error {
  constructor(public reason: string) {
    super(reason);
  }
}
