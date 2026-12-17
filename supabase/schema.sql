-- NuBowl database schema (already applied to the "nubowl" Supabase project).
-- To recreate it elsewhere: Supabase SQL Editor -> New query -> paste -> Run.
--
-- Security model: the tables have Row Level Security on and NO policies, so the
-- public (publishable/anon) key can't read or write them directly. The website's
-- Netlify functions call two SECURITY DEFINER functions instead, which validate
-- input and compute prices in the database, so totals can't be tampered with.

create table if not exists public.orders (
  id              bigint generated always as identity primary key,
  order_number    text not null unique,
  created_at      timestamptz not null default now(),
  status          text not null default 'new'
                  check (status in ('new', 'confirmed', 'paid', 'delivered', 'cancelled')),
  pack            text not null check (pack in ('single', 'trio', 'family')),
  pack_name       text not null,
  cups            int  not null check (cups > 0),
  flavours        jsonb not null,           -- [{ "name": "...", "qty": 2 }, ...]
  customer_name   text not null,
  email           text not null,
  phone           text not null,
  address         text not null,
  city            text not null,
  postal_code     text not null,
  delivery_date   date not null,
  payment_method  text not null check (payment_method in ('etransfer', 'cash')),
  notes           text,
  subtotal_cents  int  not null check (subtotal_cents >= 0),
  delivery_cents  int  not null check (delivery_cents >= 0),
  total_cents     int  not null check (total_cents >= 0)
);

create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_delivery_date_idx on public.orders (delivery_date);

create table if not exists public.subscribers (
  id         bigint generated always as identity primary key,
  email      text not null unique,
  created_at timestamptz not null default now()
);

alter table public.orders enable row level security;
alter table public.subscribers enable row level security;

-- Places an order. Prices MUST match shared/pricing.ts.
create or replace function public.place_order(p jsonb)
returns table (order_number text, total_cents int)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pack      text := p->>'pack';
  v_pack_name text;
  v_cups      int;
  v_price     int;
  v_delivery  int;
  v_count     int;
  v_date      date := (p->>'deliveryDate')::date;
  v_today     date := (now() at time zone 'America/Toronto')::date;
  v_number    text;
begin
  select x.name, x.cups, x.price, x.delivery
    into v_pack_name, v_cups, v_price, v_delivery
  from (values
    ('single', 'Single Cup',  1,  699, 499),
    ('trio',   'Trio Pack',   3, 1899, 499),
    ('family', 'Family Pack', 5, 3299,   0)
  ) as x(id, name, cups, price, delivery)
  where x.id = v_pack;

  if v_pack_name is null then
    raise exception 'invalid pack' using errcode = '22023';
  end if;

  if jsonb_typeof(p->'flavours') <> 'array' then
    raise exception 'invalid flavours' using errcode = '22023';
  end if;
  select coalesce(sum((f->>'qty')::int), 0) into v_count
  from jsonb_array_elements(p->'flavours') f
  where coalesce(f->>'name', '') <> '' and (f->>'qty')::int > 0;
  if v_count <> v_cups or jsonb_array_length(p->'flavours') > 20 then
    raise exception 'flavour count does not match pack' using errcode = '22023';
  end if;
  -- Each flavour needs a name and 1-5 cups (MAX_QTY_PER_FLAVOUR in shared/order.ts).
  if exists (
    select 1 from jsonb_array_elements(p->'flavours') f
    where coalesce(f->>'name', '') = '' or coalesce((f->>'qty')::int, 0) not between 1 and 5
  ) then
    raise exception 'invalid flavours' using errcode = '22023';
  end if;

  if v_date is null or v_date < v_today + 1 or v_date > v_today + 30 then
    raise exception 'invalid delivery date' using errcode = '22023';
  end if;

  if coalesce(p->>'paymentMethod', '') not in ('etransfer', 'cash') then
    raise exception 'invalid payment method' using errcode = '22023';
  end if;

  if length(coalesce(p->>'name', '')) not between 2 and 100
     or length(coalesce(p->>'email', '')) not between 3 and 200
     or coalesce(p->>'email', '') !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
     or length(coalesce(p->>'phone', '')) not between 9 and 20
     or length(coalesce(p->>'address', '')) not between 5 and 200
     or length(coalesce(p->>'city', '')) not between 2 and 80
     or length(coalesce(p->>'postalCode', '')) not between 6 and 7
     or length(coalesce(p->>'notes', '')) > 500 then
    raise exception 'invalid customer details' using errcode = '22023';
  end if;

  -- Delivery area: Brampton, Etobicoke, North York, Scarborough, Vaughan
  -- (keep in sync with shared/delivery.ts).
  if not (
    left(upper(p->>'postalCode'), 3) = any (array[
      -- Brampton
      'L6P','L6R','L6S','L6T','L6V','L6W','L6X','L6Y','L6Z','L7A',
      -- Etobicoke
      'M8V','M8W','M8X','M8Y','M8Z','M9A','M9B','M9C','M9P','M9R','M9V','M9W',
      -- North York
      'M2H','M2J','M2K','M2L','M2M','M2N','M2P','M2R','M3A','M3B','M3C','M3H','M3J','M3K','M3L','M3M','M3N','M4A','M5M','M6A','M6B','M6L','M9L','M9M',
      -- Scarborough
      'M1B','M1C','M1E','M1G','M1H','M1J','M1K','M1L','M1M','M1N','M1P','M1R','M1S','M1T','M1V','M1W','M1X',
      -- Vaughan
      'L4H','L4J','L4K','L4L','L6A'
    ])
  ) then
    raise exception 'outside delivery area' using errcode = '22023';
  end if;

  v_number := 'NB-' || to_char(v_today, 'YYMMDD') || '-'
              || upper(substr(md5(gen_random_uuid()::text), 1, 5));

  insert into public.orders (
    order_number, pack, pack_name, cups, flavours, customer_name, email, phone,
    address, city, postal_code, delivery_date, payment_method, notes,
    subtotal_cents, delivery_cents, total_cents
  ) values (
    v_number, v_pack, v_pack_name, v_cups, p->'flavours', p->>'name', p->>'email', p->>'phone',
    p->>'address', p->>'city', upper(p->>'postalCode'), v_date, p->>'paymentMethod',
    nullif(p->>'notes', ''),
    v_price, v_delivery, v_price + v_delivery
  );

  return query select v_number, v_price + v_delivery;
end;
$$;

create or replace function public.subscribe(p_email text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_email is null or length(p_email) > 200 or p_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'invalid email' using errcode = '22023';
  end if;
  insert into public.subscribers (email) values (lower(trim(p_email)))
  on conflict (email) do nothing;
end;
$$;

revoke all on function public.place_order(jsonb) from public;
revoke all on function public.subscribe(text) from public;
grant execute on function public.place_order(jsonb) to anon, authenticated;
grant execute on function public.subscribe(text) to anon, authenticated;
