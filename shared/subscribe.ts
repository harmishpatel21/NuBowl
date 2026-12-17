import { z } from "zod";

/** Newsletter signup. Used by the footer form and /api/subscribe so both validate the same way. */
export const subscribeSchema = z.object({
  email: z.string().trim().toLowerCase().max(200, "Please enter a valid email address").email("Please enter a valid email address"),
});

export type SubscribeInput = z.input<typeof subscribeSchema>;
