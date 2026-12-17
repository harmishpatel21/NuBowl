import { describe, expect, it } from "vitest";
import { DELIVERY_FEE_CENTS, FLAVOURS, PACKS, computeTotals, formatCents, getPack } from "./pricing";

describe("getPack", () => {
  it("finds packs by id", () => {
    expect(getPack("trio")?.cups).toBe(3);
  });

  it("returns undefined for unknown ids", () => {
    expect(getPack("mega")).toBeUndefined();
  });
});

describe("computeTotals", () => {
  it("adds the delivery fee to packs without free delivery", () => {
    expect(computeTotals(getPack("single")!)).toEqual({
      subtotalCents: 699,
      deliveryCents: DELIVERY_FEE_CENTS,
      totalCents: 699 + DELIVERY_FEE_CENTS,
    });
  });

  it("charges no delivery for the family pack", () => {
    expect(computeTotals(getPack("family")!)).toEqual({
      subtotalCents: 3299,
      deliveryCents: 0,
      totalCents: 3299,
    });
  });
});

describe("formatCents", () => {
  it.each([
    [0, "$0.00"],
    [699, "$6.99"],
    [3299, "$32.99"],
  ])("formats %i as %s", (cents, expected) => {
    expect(formatCents(cents)).toBe(expected);
  });
});

describe("catalogue", () => {
  it("has unique pack ids and flavour names", () => {
    expect(new Set(PACKS.map((p) => p.id)).size).toBe(PACKS.length);
    expect(new Set(FLAVOURS).size).toBe(FLAVOURS.length);
  });
});
