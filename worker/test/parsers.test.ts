import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseTokyofab } from "../src/parsers/tokyofab";
import { parseGirafull } from "../src/parsers/girafull";
import { parseBlackfrog } from "../src/parsers/blackfrog";

const fixture = (name: string) =>
  readFileSync(join(__dirname, "fixtures", name), "utf8");

// blackfrog serves EUC-JP encoded HTML; decode buffer to UTF-8 string
// for the parser, which (like the real Worker) operates on UTF-8.
const fixtureEUC = (name: string) =>
  new TextDecoder("euc-jp").decode(readFileSync(join(__dirname, "fixtures", name)));

describe("parseTokyofab", () => {
  it("extracts name and JPY price from tokyofab product page", () => {
    const html = fixture("tokyofab-sample.html");
    const result = parseTokyofab(html);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.name).toContain("Rockyard Rodeo");
    expect(result.jpy).toBe(200);
    expect(result.card_type).toMatch(/JP|EN/);
    expect(result.site).toBe("tokyofab");
  });
});

describe("parseGirafull", () => {
  it("extracts name and JPY price from girafull (Shopify) product page", () => {
    const html = fixture("girafull-sample.html");
    const result = parseGirafull(html);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.name).toContain("Ser Boltyn");
    expect(result.jpy).toBeGreaterThan(0);
    expect(result.site).toBe("girafull");
  });
});

describe("parseBlackfrog", () => {
  it("extracts name and JPY price from blackfrog product page", () => {
    const html = fixtureEUC("blackfrog-sample.html");
    const result = parseBlackfrog(html);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.name.length).toBeGreaterThan(2);
    expect(result.jpy).toBeGreaterThan(0);
    expect(result.site).toBe("blackfrog");
  });
});
