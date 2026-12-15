# Orders & newsletter (Supabase)

- **Project:** `nubowl` (Supabase, Canada Central) — schema in `schema.sql`, already applied.
- **View orders:** Supabase dashboard → Table Editor → `orders`. Change `status` as you go
  (`new` → `confirmed` → `paid` → `delivered`, or `cancelled`).
- **Newsletter signups:** Table Editor → `subscribers`.

## How it fits together
Browser `/order` page → Netlify function `/api/orders` (validates) → Supabase `place_order()`
(computes the price and saves the row). The newsletter form uses `/api/subscribe` → `subscribe()`.

Netlify environment variables: set automatically by Netlify's **Supabase extension**
(Project configuration → Supabase → connected to the `nubowl` project), which provides
`SUPABASE_DATABASE_URL` and `SUPABASE_ANON_KEY`. The functions only use the public anon key.
(`SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY` also work if set by hand.)

## Changing prices
Update **both** `shared/pricing.ts` (what the site shows) and the `values (...)` list in
`place_order()` in `schema.sql` (what is charged), then re-run the function in the SQL Editor.
