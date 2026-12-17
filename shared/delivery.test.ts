import { describe, expect, it } from "vitest";
import { GTA_FSAS, POSTAL_CODE_RE, isInDeliveryArea, normalizePostalCode } from "./delivery";

describe("normalizePostalCode", () => {
  it("trims, upper-cases and collapses inner whitespace", () => {
    expect(normalizePostalCode("  m5v   2t6 ")).toBe("M5V 2T6");
  });
});

describe("POSTAL_CODE_RE", () => {
  it.each(["M5V 2T6", "M5V2T6", "L5B 1M3"])("accepts %s", (code) => {
    expect(POSTAL_CODE_RE.test(code)).toBe(true);
  });

  it.each(["M5V-2T6", "12345", "M5V 2T", "m5v 2t6", ""])("rejects %s", (code) => {
    expect(POSTAL_CODE_RE.test(code)).toBe(false);
  });
});

describe("isInDeliveryArea", () => {
  it("accepts every City of Toronto (M) code", () => {
    expect(isInDeliveryArea("M5V 2T6")).toBe(true);
    expect(isInDeliveryArea("m1b 0a1")).toBe(true);
  });

  it.each([
    ["Mississauga (Peel)", "L5B 1M3"],
    ["Markham (York)", "L3R 0A1"],
    ["Oshawa (Durham)", "L1H 1A1"],
    ["Oakville (Halton)", "L6H 0A1"],
  ])("accepts %s", (_, code) => {
    expect(isInDeliveryArea(code)).toBe(true);
  });

  it.each([
    ["Hamilton", "L8P 4R5"],
    ["Ottawa", "K1A 0B1"],
    ["Rural L0x code", "L0J 1C0"],
    ["Vancouver", "V6B 1A1"],
  ])("rejects %s", (_, code) => {
    expect(isInDeliveryArea(code)).toBe(false);
  });

  it("only lists 3-character L-prefixed FSAs", () => {
    for (const fsa of GTA_FSAS) expect(fsa).toMatch(/^L\d[A-Z]$/);
  });
});
