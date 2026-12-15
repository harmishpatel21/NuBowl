import type { Config } from "@netlify/functions";
import { z } from "zod";
import { getSupabase, json } from "../lib/supabase";

const schema = z.object({ email: z.string().trim().toLowerCase().email().max(200) });

export default async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const supabase = getSupabase();
  if (!supabase) return json({ error: "Signup is temporarily unavailable." }, 503);

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Please enter a valid email address." }, 400);

  // Re-subscribing with the same email is treated as success.
  const { error } = await supabase.rpc("subscribe", { p_email: parsed.data.email });
  if (error) {
    console.error("subscribe failed", error);
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
  return json({ ok: true });
};

export const config: Config = { path: "/api/subscribe" };
