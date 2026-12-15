import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Supabase client for the Netlify functions. Uses the project's *publishable*
 * key: the tables are locked by Row Level Security, so this key can only call
 * the place_order / subscribe database functions (see supabase/schema.sql).
 */
export function getSupabase(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    console.error("Missing SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY environment variable");
    return null;
  }
  return createClient(url, key, { auth: { persistSession: false } });
}

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
