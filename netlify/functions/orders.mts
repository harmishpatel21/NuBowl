import type { Config } from "@netlify/functions";
import { orderSchema } from "../../shared/order";
import { getSupabase, json } from "../lib/supabase";

/** Today's date in Toronto as YYYY-MM-DD. */
function torontoToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto" }).format(new Date());
}

function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export default async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const supabase = getSupabase();
  if (!supabase) {
    return json({ error: "Ordering is temporarily unavailable. Please call or email us." }, 503);
  }

  const parsed = orderSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return json({ error: "Please check your order details.", issues: parsed.error.flatten() }, 400);
  }
  const order = parsed.data;
  if (order.company) return json({ error: "Invalid request" }, 400); // honeypot

  const earliest = addDays(torontoToday(), 1);
  const latest = addDays(torontoToday(), 30);
  if (order.deliveryDate < earliest || order.deliveryDate > latest) {
    return json({ error: "Please choose a delivery date between tomorrow and the next 30 days." }, 400);
  }

  // The database computes the price from the pack (see supabase/schema.sql),
  // so totals can't be changed by the browser.
  const { data, error } = await supabase
    .rpc("place_order", {
      p: {
        pack: order.pack,
        flavours: order.flavours,
        name: order.name,
        email: order.email,
        phone: order.phone,
        address: order.address,
        city: order.city,
        postalCode: order.postalCode,
        deliveryDate: order.deliveryDate,
        paymentMethod: order.paymentMethod,
        notes: order.notes,
      },
    })
    .single<{ order_number: string; total_cents: number }>();

  if (error || !data) {
    console.error("place_order failed", error);
    return json({ error: "We couldn't save your order. Please try again or contact us." }, 500);
  }

  return json({ orderNumber: data.order_number, totalCents: data.total_cents }, 201);
};

export const config: Config = { path: "/api/orders" };
