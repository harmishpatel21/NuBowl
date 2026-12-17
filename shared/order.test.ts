import { describe, expect, it } from "vitest";
import { validOrder } from "../test/fixtures";
import { OUTSIDE_AREA_MESSAGE, POSTAL_CODE_EXAMPLE } from "./delivery";
import { orderSchema } from "./order";
import { FLAVOURS } from "./pricing";

function issuesFor(input: unknown) {
  const result = orderSchema.safeParse(input);
  return result.success ? {} : result.error.flatten().fieldErrors;
}

describe("orderSchema", () => {
  it("accepts a valid order and normalises fields", () => {
    const result = orderSchema.parse(validOrder());
    expect(result.postalCode).toBe("M1P 4N7");
    expect(result.notes).toBe("");
    expect(result.company).toBe("");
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

  it("rejects a filled-in honeypot field", () => {
    expect(issuesFor(validOrder({ company: "Spam Inc" })).company).toBeDefined();
  });
});
