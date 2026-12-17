import { z } from "zod";
import { FLAVOURS, PACKS, PAYMENT_METHODS, getPack } from "./pricing";
import {
  OUTSIDE_AREA_MESSAGE,
  POSTAL_CODE_EXAMPLE,
  POSTAL_CODE_RE,
  formatPostalCode,
  normalizePostalCode,
  isInDeliveryArea,
} from "./delivery";
import { DELIVERY_WINDOW_MESSAGE, ISO_DATE_RE, isInDeliveryWindow, isValidIsoDate } from "./dates";

/** Max cups of a single flavour per order (also checked in place_order() SQL). */
export const MAX_QTY_PER_FLAVOUR = 5;

const packIds = PACKS.map((p) => p.id) as [string, ...string[]];
const paymentIds = Object.keys(PAYMENT_METHODS) as [string, ...string[]];

export const orderSchema = z
  .object({
    pack: z.enum(packIds),
    flavours: z
      .array(
        z.object({
          name: z.string().refine((n) => FLAVOURS.includes(n), "Unknown flavour"),
          qty: z.number().int().min(1).max(MAX_QTY_PER_FLAVOUR),
        }),
      )
      .min(1, "Pick at least one flavour"),
    name: z.string().trim().min(2, "Please enter your name").max(100),
    email: z.string().trim().email("Please enter a valid email").max(200),
    phone: z
      .string()
      .trim()
      .regex(/^[+\d][\d\s().-]{8,19}$/, "Please enter a valid phone number"),
    address: z.string().trim().min(5, "Please enter your street address").max(200),
    city: z.string().trim().min(2, "Please enter your city").max(80),
    postalCode: z
      .string()
      // Same normalisation the order form uses for its live "outside area" warning.
      .overwrite(normalizePostalCode)
      .regex(POSTAL_CODE_RE, `Please enter a valid postal code (e.g. ${POSTAL_CODE_EXAMPLE})`)
      .refine(isInDeliveryArea, OUTSIDE_AREA_MESSAGE)
      // Store one format ("M1P 4N7") whether or not the customer typed the space.
      .transform(formatPostalCode),
    // The window depends on "today" in Toronto, so it is checked when the order is validated.
    deliveryDate: z
      .string()
      .regex(ISO_DATE_RE, "Please pick a delivery date")
      .refine(isValidIsoDate, "Please pick a valid delivery date")
      .refine((d) => isInDeliveryWindow(d), DELIVERY_WINDOW_MESSAGE),
    paymentMethod: z.enum(paymentIds),
    notes: z.string().trim().max(500).optional().default(""),
    // Honeypot: real people never fill this in. It is checked in the order function,
    // not here, so a bot doesn't get a field error pointing at the trap.
    // Accept anything here, so validation errors never mention it.
    company: z.unknown().optional(),
  })
  .superRefine((o, ctx) => {
    const pack = getPack(o.pack);
    const count = o.flavours.reduce((n, f) => n + f.qty, 0);
    if (pack && count !== pack.cups) {
      ctx.addIssue({
        code: "custom",
        path: ["flavours"],
        message: `Pick exactly ${pack.cups} cup${pack.cups > 1 ? "s" : ""} (you have ${count})`,
      });
    }
  });

export type OrderInput = z.input<typeof orderSchema>;
export type Order = z.output<typeof orderSchema>;

export interface OrderResponse {
  orderNumber: string;
  totalCents: number;
}
