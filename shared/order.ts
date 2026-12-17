import { z } from "zod";
import { FLAVOURS, PACKS, PAYMENT_METHODS, getPack } from "./pricing";
import { OUTSIDE_AREA_MESSAGE, POSTAL_CODE_EXAMPLE, POSTAL_CODE_RE, isInDeliveryArea } from "./delivery";

const packIds = PACKS.map((p) => p.id) as [string, ...string[]];
const paymentIds = Object.keys(PAYMENT_METHODS) as [string, ...string[]];

export const orderSchema = z
  .object({
    pack: z.enum(packIds),
    flavours: z
      .array(
        z.object({
          name: z.string().refine((n) => FLAVOURS.includes(n), "Unknown flavour"),
          qty: z.number().int().min(1).max(5),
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
      .trim()
      .toUpperCase()
      .regex(POSTAL_CODE_RE, `Please enter a valid postal code (e.g. ${POSTAL_CODE_EXAMPLE})`)
      .refine(isInDeliveryArea, OUTSIDE_AREA_MESSAGE),
    deliveryDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Please pick a delivery date"),
    paymentMethod: z.enum(paymentIds),
    notes: z.string().trim().max(500).optional().default(""),
    // Honeypot: real people never fill this in.
    company: z.string().max(0).optional().default(""),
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
