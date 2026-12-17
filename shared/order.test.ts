import { describe, expect, it } from "vitest";
import { validOrder } from "../test/fixtures";
import { orderSchema } from "./order";
import { FLAVOURS } from "./pricing";

function issuesFor(input: unknown) {
  const result = orderSchema.safeParse(input);
  return result.success ? {} : result.error.flatten().fieldErrors;
}

describe("orderSchema", () => {
  it("accepts a valid order and normalises fields", () => {
    const result = orderSchema.parse(validOrder());
    expect(result.postalCode).toBe("M5V 2T6");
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

  it("rejects postal codes outside the GTA", () => {
    const issues = issuesFor(validOrder({ postalCode: "K1A 0B1" }));
    expect(issues.postalCode?.[0]).toMatch(/Greater Toronto Area/);
  });

  it("rejects malformed contact details", () => {
    const issues = issuesFor(validOrder({ email: "not-an-email", phone: "abc", name: "J" }));
    expect(Object.keys(issues).sort()).toEqual(["email", "name", "phone"]);
  });

  it("rejects a filled-in honeypot field", () => {
    expect(issuesFor(validOrder({ company: "Spam Inc" })).company).toBeDefined();
  });
});
