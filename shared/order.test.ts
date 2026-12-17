import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { validOrder } from "../test/fixtures";
import { OUTSIDE_AREA_MESSAGE, POSTAL_CODE_EXAMPLE } from "./delivery";
import { DELIVERY_WINDOW_MESSAGE } from "./dates";
import { MAX_QTY_PER_FLAVOUR, orderSchema } from "./order";
import { FLAVOURS } from "./pricing";

function issuesFor(input: unknown) {
  const result = orderSchema.safeParse(input);
  return result.success ? {} : result.error.flatten().fieldErrors;
}

describe("orderSchema", () => {
  // Noon in Toronto on 2030-01-10 -> valid delivery window is Jan 11 .. Feb 9 (fixture uses Jan 15).
  beforeEach(() => vi.useFakeTimers({ now: new Date("2030-01-10T17:00:00Z"), toFake: ["Date"] }));
  afterEach(() => vi.useRealTimers());

  it("accepts a valid order and normalises fields", () => {
    const result = orderSchema.parse(validOrder());
    expect(result.postalCode).toBe("M1P 4N7");
    expect(result.notes).toBe("");
    expect(result.company).toBeUndefined();
  });

  it("requires the flavour count to match the pack size", () => {
    const issues = issuesFor(validOrder({ flavours: [{ name: FLAVOURS[0], qty: 2 }] }));
    expect(issues.flavours?.[0]).toMatch(/exactly 3 cups \(you have 2\)/);
  });

  it("rejects unknown flavours", () => {
    const issues = issuesFor(validOrder({ pack: "single", flavours: [{ name: "Mystery Mush", qty: 1 }] }));
    expect(issues.flavours).toBeDefined();
  });

  it("rejects unknown packs and payment methods", () => {
    expect(issuesFor(validOrder({ pack: "mega" })).pack).toBeDefined();
    expect(issuesFor(validOrder({ paymentMethod: "bitcoin" })).paymentMethod).toBeDefined();
  });

  it("rejects postal codes outside the delivery area", () => {
    const issues = issuesFor(validOrder({ postalCode: "K1A 0B1" }));
    expect(issues.postalCode?.[0]).toBe(OUTSIDE_AREA_MESSAGE);
  });

  it("rejects downtown Toronto postal codes", () => {
    expect(issuesFor(validOrder({ postalCode: "M5V 2T6" })).postalCode?.[0]).toBe(OUTSIDE_AREA_MESSAGE);
  });

  it("uses an in-area example in the postal code format error", () => {
    expect(issuesFor(validOrder({ postalCode: "12345" })).postalCode?.[0]).toContain(POSTAL_CODE_EXAMPLE);
  });

  it("rejects malformed contact details", () => {
    const issues = issuesFor(validOrder({ email: "not-an-email", phone: "abc", name: "J" }));
    expect(Object.keys(issues).sort()).toEqual(["email", "name", "phone"]);
  });

  it("formats postal codes the same way with or without a space", () => {
    expect(orderSchema.parse(validOrder({ postalCode: "m1p4n7" })).postalCode).toBe("M1P 4N7");
    expect(orderSchema.parse(validOrder({ postalCode: " M1P  4N7 " })).postalCode).toBe("M1P 4N7");
  });

  it("rejects more than the maximum cups of one flavour", () => {
    const issues = issuesFor(
      validOrder({ pack: "family", flavours: [{ name: FLAVOURS[0], qty: MAX_QTY_PER_FLAVOUR + 1 }] }),
    );
    expect(issues.flavours).toBeDefined();
  });

  it.each(["2030-02-31", "2030-13-01", "2030-00-10"])("rejects the impossible date %s", (deliveryDate) => {
    expect(issuesFor(validOrder({ deliveryDate })).deliveryDate?.[0]).toBe("Please pick a valid delivery date");
  });

  it.each([
    ["today", "2030-01-10"],
    ["more than 30 days out", "2030-02-10"],
  ])("rejects a delivery date %s", (_, deliveryDate) => {
    expect(issuesFor(validOrder({ deliveryDate })).deliveryDate?.[0]).toBe(DELIVERY_WINDOW_MESSAGE);
  });

  it.each(["2030-01-11", "2030-02-09"])("accepts the boundary date %s", (deliveryDate) => {
    expect(orderSchema.safeParse(validOrder({ deliveryDate })).success).toBe(true);
  });

  it("does not flag the honeypot as a field error (the order function rejects it)", () => {
    const result = orderSchema.safeParse(validOrder({ company: "Spam Inc" }));
    expect(result.success).toBe(true);
    expect(result.success && result.data.company).toBe("Spam Inc");
  });
});
