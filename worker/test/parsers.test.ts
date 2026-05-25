import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseTokyofab } from "../src/parsers/tokyofab";

const fixture = (name: string) =>
  readFileSync(join(__dirname, "fixtures", name), "utf8");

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
