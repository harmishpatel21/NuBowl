import { describe, expect, it } from "vitest";
import {
  DELIVERY_AREAS,
  DELIVERY_AREA_LIST,
  DELIVERY_AREA_NAMES,
  DELIVERY_FSAS,
  OUTSIDE_AREA_MESSAGE,
  POSTAL_CODE_EXAMPLE,
  POSTAL_CODE_RE,
  formatPostalCode,
  isInDeliveryArea,
  normalizePostalCode,
} from "./delivery";

describe("normalizePostalCode", () => {
  it("trims, upper-cases and collapses inner whitespace", () => {
    expect(normalizePostalCode("  m1p   4n7 ")).toBe("M1P 4N7");
  });
});

describe("formatPostalCode", () => {
  it.each(["m1p4n7", "M1P 4N7", " m1p  4n7 "])("formats %j as M1P 4N7", (code) => {
    expect(formatPostalCode(code)).toBe("M1P 4N7");
  });
});

describe("POSTAL_CODE_RE", () => {
  it.each(["M1P 4N7", "M1P4N7", "L6Y 1N2"])("accepts %s", (code) => {
    expect(POSTAL_CODE_RE.test(code)).toBe(true);
  });

  it.each(["M1P-4N7", "12345", "M1P 4N", "m1p 4n7", ""])("rejects %s", (code) => {
    expect(POSTAL_CODE_RE.test(code)).toBe(false);
  });
});

describe("isInDeliveryArea", () => {
  it.each([
    ["Brampton", "L6Y 1N2"],
    ["Vaughan", "L4K 1A1"],
    ["Etobicoke", "M9C 1A1"],
    ["North York", "M2N 6K1"],
    ["Scarborough", "M1P 4N7"],
  ])("accepts %s (%s)", (_, code) => {
    expect(isInDeliveryArea(code)).toBe(true);
  });

  it("accepts lower-case codes without a space", () => {
    expect(isInDeliveryArea("m1b0a1")).toBe(true);
  });

  it.each([
    ["Downtown Toronto", "M5V 2T6"],
    ["Midtown Toronto", "M4Y 1A1"],
    ["Central Toronto", "M5N 1A1"],
    ["York", "M6M 1A1"],
    ["York (Weston)", "M9N 1A1"],
    ["East York", "M4C 1A1"],
    ["Mississauga", "L5B 1M3"],
    ["Markham", "L3R 0A1"],
    ["Richmond Hill", "L4C 1A1"],
    ["Oshawa", "L1H 1A1"],
    ["Oakville", "L6H 0A1"],
    ["Kleinburg (rural L0J)", "L0J 1C0"],
    ["Hamilton", "L8P 4R5"],
    ["Ottawa", "K1A 0B1"],
    ["Vancouver", "V6B 1A1"],
  ])("rejects %s (%s)", (_, code) => {
    expect(isInDeliveryArea(code)).toBe(false);
  });
});

describe("delivery area data", () => {
  it("covers exactly the five areas, in display order", () => {
    expect(DELIVERY_AREA_NAMES).toEqual(["Brampton", "Etobicoke", "North York", "Scarborough", "Vaughan"]);
    expect(DELIVERY_AREA_LIST).toBe("Brampton, Etobicoke, North York, Scarborough and Vaughan");
  });

  it("only lists well-formed FSAs, none in two areas", () => {
    for (const fsa of DELIVERY_FSAS) expect(fsa).toMatch(/^[LM]\d[A-Z]$/);
    const total = DELIVERY_AREAS.reduce((n, a) => n + a.fsas.length, 0);
    expect(DELIVERY_FSAS.size).toBe(total);
  });

  it("uses an in-area example postal code", () => {
    expect(POSTAL_CODE_RE.test(POSTAL_CODE_EXAMPLE)).toBe(true);
    expect(isInDeliveryArea(POSTAL_CODE_EXAMPLE)).toBe(true);
  });

  it("names every area in the out-of-area message", () => {
    for (const name of DELIVERY_AREA_NAMES) expect(OUTSIDE_AREA_MESSAGE).toContain(name);
    expect(OUTSIDE_AREA_MESSAGE).not.toMatch(/GTA|Greater Toronto/);
  });
});
