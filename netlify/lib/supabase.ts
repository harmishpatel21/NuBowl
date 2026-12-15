import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Supabase client for the Netlify functions. Uses the project's public
 * (publishable / anon) key, never the service-role key: the tables are locked by Row Level Security, so this key can only call
 * the place_order / subscribe database functions (see supabase/schema.sql).
 */
export function getSupabase(): SupabaseClient | null {
  // SUPABASE_DATABASE_URL / SUPABASE_ANON_KEY are set automatically by
  // Netlify's Supabase extension; the other names can be set by hand.
  const url = process.env.SUPABASE_URL || process.env.SUPABASE_DATABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) {
    console.error("Missing Supabase URL or public key environment variable");
    return null;
  }
  return createClient(url, key, { auth: { persistSession: false } });
}

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
