import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { validOrder } from "../fixtures";
import { OUTSIDE_AREA_MESSAGE } from "../../shared/delivery";
import { DELIVERY_WINDOW_MESSAGE } from "../../shared/dates";

const rpc = vi.fn();
vi.mock("../../netlify/lib/supabase", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../netlify/lib/supabase")>()),
  getSupabase: vi.fn(() => ({ rpc })),
}));

const { getSupabase } = await import("../../netlify/lib/supabase");
const { default: handler } = await import("../../netlify/functions/orders.mts");

function post(body: unknown) {
  return new Request("http://localhost/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("POST /api/orders", () => {
  beforeEach(() => {
    // Noon in Toronto on 2030-01-10 -> valid delivery window is Jan 11 .. Feb 9.
    vi.useFakeTimers({ now: new Date("2030-01-10T17:00:00Z"), toFake: ["Date"] });
    rpc.mockReset();
    rpc.mockReturnValue({ single: () => Promise.resolve({ data: { order_number: "NB-300110-ABCDE", total_cents: 2398 }, error: null }) });
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  const dbRejects = (message: string) =>
    rpc.mockReturnValue({ single: () => Promise.resolve({ data: null, error: { code: "22023", message } }) });

  afterEach(() => vi.useRealTimers());

  it("places a valid order and returns the DB-computed total", async () => {
    const res = await handler(post(validOrder()));
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ orderNumber: "NB-300110-ABCDE", totalCents: 2398 });
    expect(rpc).toHaveBeenCalledWith("place_order", {
      p: expect.objectContaining({ pack: "trio", postalCode: "M1P 4N7", notes: "" }),
    });
  });

  it("never forwards client-supplied prices or the honeypot to the database", async () => {
    await handler(post({ ...validOrder(), totalCents: 1 }));
    const payload = rpc.mock.calls[0][1].p;
    expect(payload).not.toHaveProperty("totalCents");
    expect(payload).not.toHaveProperty("company");
  });

  it("sends the postal code in one format whatever the customer typed", async () => {
    await handler(post(validOrder({ postalCode: "m1p4n7" })));
    expect(rpc.mock.calls[0][1].p.postalCode).toBe("M1P 4N7");
  });

  it("rejects a filled honeypot with a generic error that doesn't name the field", async () => {
    const res = await handler(post(validOrder({ company: "Spam Inc" })));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Invalid request" });
    expect(rpc).not.toHaveBeenCalled();
  });

  it.each([["a long string", "x".repeat(500)], ["a non-string", { a: 1 }]])(
    "rejects a honeypot filled with %s without revealing the field",
    async (_, company) => {
      const res = await handler(post({ ...validOrder(), company }));
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ error: "Invalid request" });
    },
  );

  it("returns 400 (not 500) for an impossible calendar date", async () => {
    const res = await handler(post(validOrder({ deliveryDate: "2030-02-31" })));
    expect(res.status).toBe(400);
    expect((await res.json()).issues.fieldErrors.deliveryDate).toBeDefined();
    expect(rpc).not.toHaveBeenCalled();
  });

  it.each([
    ["outside delivery area", OUTSIDE_AREA_MESSAGE],
    ["invalid delivery date", DELIVERY_WINDOW_MESSAGE],
    ["invalid customer details", "Please check your order details."],
  ])("turns a database rejection (%s) into a 400 the customer can act on", async (dbMessage, expected) => {
    dbRejects(dbMessage);
    const res = await handler(post(validOrder()));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe(expected);
  });

  it("rejects non-POST requests", async () => {
    const res = await handler(new Request("http://localhost/api/orders"));
    expect(res.status).toBe(405);
  });

  it("returns 400 with field issues for invalid input", async () => {
    const res = await handler(post(validOrder({ postalCode: "K1A 0B1" })));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.issues.fieldErrors.postalCode).toBeDefined();
    expect(rpc).not.toHaveBeenCalled();
  });

  it("rejects a downtown Toronto postal code without calling the database", async () => {
    const res = await handler(post(validOrder({ postalCode: "M5V 2T6" })));
    expect(res.status).toBe(400);
    expect((await res.json()).issues.fieldErrors.postalCode).toBeDefined();
    expect(rpc).not.toHaveBeenCalled();
  });

  it.each([
    ["Brampton", "L6Y 1N2"],
    ["Etobicoke", "M9C 1A1"],
    ["Vaughan", "L4K 1A1"],
  ])("places orders in %s", async (_, postalCode) => {
    expect((await handler(post(validOrder({ postalCode })))).status).toBe(201);
  });

  it("returns 400 for a malformed JSON body", async () => {
    expect((await handler(post("{not json"))).status).toBe(400);
  });

  it.each([
    ["today", "2030-01-10"],
    ["more than 30 days out", "2030-02-10"],
  ])("rejects a delivery date %s", async (_, deliveryDate) => {
    const res = await handler(post(validOrder({ deliveryDate })));
    expect(res.status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });

  it.each(["2030-01-11", "2030-02-09"])("accepts the boundary date %s", async (deliveryDate) => {
    expect((await handler(post(validOrder({ deliveryDate })))).status).toBe(201);
  });

  it("returns 503 when Supabase is not configured", async () => {
    vi.mocked(getSupabase).mockReturnValueOnce(null);
    expect((await handler(post(validOrder()))).status).toBe(503);
  });

  it("returns 500 when the database call fails", async () => {
    rpc.mockReturnValue({ single: () => Promise.resolve({ data: null, error: { message: "boom" } }) });
    expect((await handler(post(validOrder()))).status).toBe(500);
  });
});
