// Guards the "keep in sync" rule between the TypeScript source of truth and
// supabase/schema.sql. If this fails, update both places (and re-run the SQL).
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { GTA_FSAS } from "./delivery";
import { DELIVERY_FEE_CENTS, PACKS, PAYMENT_METHODS } from "./pricing";

const sql = readFileSync(path.resolve(__dirname, "..", "supabase", "schema.sql"), "utf8");
const placeOrder = sql.slice(sql.indexOf("function public.place_order"), sql.indexOf("function public.subscribe"));

describe("supabase/schema.sql stays in sync with shared/", () => {
  it("has the same pack prices and delivery fees", () => {
    const rows = [...placeOrder.matchAll(/\('(\w+)',\s*'([^']+)',\s*(\d+),\s*(\d+),\s*(\d+)\)/g)].map(
      ([, id, name, cups, price, delivery]) => ({ id, name, cups: +cups, price: +price, delivery: +delivery }),
    );
    expect(rows).toEqual(
      PACKS.map((p) => ({
        id: p.id,
        name: p.name,
        cups: p.cups,
        price: p.priceCents,
        delivery: p.freeDelivery ? 0 : DELIVERY_FEE_CENTS,
      })),
    );
  });

  it("has the same GTA delivery FSAs", () => {
    const area = placeOrder.slice(placeOrder.indexOf("GTA delivery area"), placeOrder.indexOf("outside delivery area"));
    const sqlFsas = [...area.matchAll(/'(L\d[A-Z])'/g)].map((m) => m[1]);
    expect(new Set(sqlFsas)).toEqual(new Set(GTA_FSAS));
    expect(sqlFsas.length).toBe(GTA_FSAS.size);
  });

  it("allows the same payment methods", () => {
    const methods = Object.keys(PAYMENT_METHODS).map((m) => `'${m}'`).join(", ");
    expect(sql).toContain(`payment_method in (${methods})`);
  });
});
