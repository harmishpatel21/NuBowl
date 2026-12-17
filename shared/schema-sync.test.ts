// Guards the "keep in sync" rule between the TypeScript source of truth and
// supabase/schema.sql. If this fails, update both places (and re-run the SQL).
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { MAX_LEAD_DAYS, MIN_LEAD_DAYS } from "./dates";
import { DELIVERY_AREAS, DELIVERY_FSAS } from "./delivery";
import { MAX_QTY_PER_FLAVOUR } from "./order";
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

  const areaStart = placeOrder.indexOf("-- Delivery area");
  const areaSql = placeOrder.slice(areaStart, placeOrder.indexOf("outside delivery area"));

  it("has the same delivery FSAs", () => {
    expect(areaStart).toBeGreaterThan(-1);
    const sqlFsas = [...areaSql.matchAll(/'([A-Z]\d[A-Z])'/g)].map((m) => m[1]);
    expect(new Set(sqlFsas)).toEqual(new Set(DELIVERY_FSAS));
    expect(sqlFsas.length).toBe(DELIVERY_FSAS.size);
  });

  it("groups the SQL FSAs by the same areas", () => {
    const groups = [...areaSql.matchAll(/-- ([A-Za-z ]+)\r?\n\s*((?:'[A-Z]\d[A-Z]',?)+)/g)].map(([, name, list]) => ({
      name: name.trim(),
      fsas: [...list.matchAll(/'([A-Z]\d[A-Z])'/g)].map((m) => m[1]),
    }));
    expect(groups).toEqual(DELIVERY_AREAS.map((a) => ({ name: a.name, fsas: [...a.fsas] })));
  });

  it("checks the postal code only against the FSA list (no blanket M-prefix or pattern rule)", () => {
    // Any `or`, LIKE, regex match or 1-character prefix would let codes outside the list through.
    expect(areaSql).not.toMatch(/\bor\b|\blike\b|~|,\s*1\s*\)/i);
  });

  it("has the same delivery date window", () => {
    expect(placeOrder).toContain(`v_date < v_today + ${MIN_LEAD_DAYS} or v_date > v_today + ${MAX_LEAD_DAYS}`);
  });

  it("caps cups per flavour at the same maximum", () => {
    expect(placeOrder).toContain(`not between 1 and ${MAX_QTY_PER_FLAVOUR}`);
  });

  it("checks emails with the same pattern in place_order() and subscribe()", () => {
    const patterns = [...sql.matchAll(/!~ '([^']+)'/g)].map((m) => m[1]);
    expect(patterns).toHaveLength(2);
    expect(patterns[0]).toBe(patterns[1]);
  });

  it("allows the same payment methods", () => {
    const methods = Object.keys(PAYMENT_METHODS).map((m) => `'${m}'`).join(", ");
    expect(sql).toContain(`payment_method in (${methods})`);
  });
});
