alter table public.products
add column if not exists category text,
add column if not exists delivery_type text not null default 'download_and_code',
add column if not exists instructions text not null default '';

create table if not exists public.product_assets (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  bucket text not null default 'digital-products',
  path text not null,
  filename text,
  created_at timestamptz not null default now()
);

alter table public.product_assets enable row level security;

drop policy if exists product_assets_select_admin on public.product_assets;
create policy product_assets_select_admin on public.product_assets
for select to authenticated
using (public.is_admin());

drop policy if exists product_assets_write_admin on public.product_assets;
create policy product_assets_write_admin on public.product_assets
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

create table if not exists public.product_codes (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  code text not null,
  is_used boolean not null default false,
  used_order_id uuid references public.orders(id) on delete set null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index if not exists product_codes_product_code_uniq on public.product_codes(product_id, code);
create index if not exists product_codes_product_unused_idx on public.product_codes(product_id, is_used) where is_used = false;

alter table public.product_codes enable row level security;

drop policy if exists product_codes_select_admin on public.product_codes;
create policy product_codes_select_admin on public.product_codes
for select to authenticated
using (public.is_admin());

drop policy if exists product_codes_write_admin on public.product_codes;
create policy product_codes_write_admin on public.product_codes
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  discount_type text not null,
  amount numeric(10,2) not null default 0,
  is_active boolean not null default true,
  starts_at timestamptz,
  ends_at timestamptz,
  max_redemptions integer,
  per_user_limit integer,
  created_at timestamptz not null default now()
);

create unique index if not exists coupons_code_uniq on public.coupons (upper(code));

alter table public.coupons enable row level security;

drop policy if exists coupons_select_public on public.coupons;
create policy coupons_select_public on public.coupons
for select to anon, authenticated
using (
  is_active = true
  and (starts_at is null or starts_at <= now())
  and (ends_at is null or ends_at >= now())
);

drop policy if exists coupons_write_admin on public.coupons;
create policy coupons_write_admin on public.coupons
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

create table if not exists public.coupon_redemptions (
  id uuid primary key default gen_random_uuid(),
  coupon_id uuid not null references public.coupons(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists coupon_redemptions_coupon_idx on public.coupon_redemptions(coupon_id);
create index if not exists coupon_redemptions_user_idx on public.coupon_redemptions(user_id);

alter table public.coupon_redemptions enable row level security;

drop policy if exists coupon_redemptions_select_own_or_admin on public.coupon_redemptions;
create policy coupon_redemptions_select_own_or_admin on public.coupon_redemptions
for select to authenticated
using (user_id = auth.uid() or public.is_admin());

drop policy if exists coupon_redemptions_insert_own on public.coupon_redemptions;
create policy coupon_redemptions_insert_own on public.coupon_redemptions
for insert to authenticated
with check (user_id = auth.uid());

alter table public.orders
add column if not exists subtotal_sar numeric(10,2) not null default 0,
add column if not exists discount_sar numeric(10,2) not null default 0,
add column if not exists coupon_id uuid references public.coupons(id);

create table if not exists public.order_deliveries (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id),
  delivered_code text,
  asset_bucket text,
  asset_path text,
  created_at timestamptz not null default now()
);

create index if not exists order_deliveries_order_idx on public.order_deliveries(order_id);

alter table public.order_deliveries enable row level security;

drop policy if exists order_deliveries_select_own_or_admin on public.order_deliveries;
create policy order_deliveries_select_own_or_admin on public.order_deliveries
for select to authenticated
using (
  exists(
    select 1 from public.orders o
    where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())
  )
);

drop policy if exists order_deliveries_write_admin on public.order_deliveries;
create policy order_deliveries_write_admin on public.order_deliveries
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

create table if not exists public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  actor_user_id uuid references auth.users(id) on delete set null,
  event_type text not null,
  message text,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists order_events_order_idx on public.order_events(order_id);

alter table public.order_events enable row level security;

drop policy if exists order_events_select_own_or_admin on public.order_events;
create policy order_events_select_own_or_admin on public.order_events
for select to authenticated
using (
  exists(
    select 1 from public.orders o
    where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())
  )
);

drop policy if exists order_events_write_admin on public.order_events;
create policy order_events_write_admin on public.order_events
for all to authenticated
using (public.is_admin())
with check (public.is_admin());
