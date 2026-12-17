import type { Config } from "@netlify/functions";
import { OUTSIDE_AREA_MESSAGE } from "../../shared/delivery";
import { DELIVERY_WINDOW_MESSAGE } from "../../shared/dates";
import { orderSchema } from "../../shared/order";
import { getSupabase, json } from "../lib/supabase";

/** place_order() raises errcode 22023 (invalid_parameter_value) when it rejects an order. */
const DB_VALIDATION_ERROR = "22023";

/** Turn a place_order() rejection into a message the customer can act on. */
function rejectionMessage(dbMessage: string | undefined): string {
  if (dbMessage?.includes("outside delivery area")) return OUTSIDE_AREA_MESSAGE;
  if (dbMessage?.includes("delivery date")) return DELIVERY_WINDOW_MESSAGE;
  return "Please check your order details.";
}

export default async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const supabase = getSupabase();
  if (!supabase) {
    return json({ error: "Ordering is temporarily unavailable. Please call or email us." }, 503);
  }

  // Validates everything, including the postal code area and the Toronto-time delivery window.
  const parsed = orderSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return json({ error: "Please check your order details.", issues: parsed.error.flatten() }, 400);
  }
  const order = parsed.data;
  if (order.company) return json({ error: "Invalid request" }, 400); // honeypot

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

  if (error?.code === DB_VALIDATION_ERROR) {
    // Only reachable if shared/ and supabase/schema.sql disagree, e.g. during a rollout.
    console.warn("place_order rejected the order", error.message);
    return json({ error: rejectionMessage(error.message) }, 400);
  }
  if (error || !data) {
    console.error("place_order failed", error);
    return json({ error: "We couldn't save your order. Please try again or contact us." }, 500);
  }

  return json({ orderNumber: data.order_number, totalCents: data.total_cents }, 201);
};

export const config: Config = { path: "/api/orders" };
