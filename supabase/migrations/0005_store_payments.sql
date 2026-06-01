create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  discount_type text not null check (discount_type in ('percent', 'fixed')),
  amount numeric(10,2) not null default 0,
  is_active boolean not null default true,
  starts_at timestamptz,
  ends_at timestamptz,
  max_redemptions integer,
  per_user_limit integer,
  created_at timestamptz not null default now()
);

create unique index if not exists coupons_code_unique on public.coupons (lower(code));

alter table public.coupons enable row level security;

drop policy if exists coupons_select_admin on public.coupons;
create policy coupons_select_admin on public.coupons
for select to authenticated
using (public.is_admin());

drop policy if exists coupons_write_admin on public.coupons;
create policy coupons_write_admin on public.coupons
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

create table if not exists public.coupon_redemptions (
  id uuid primary key default gen_random_uuid(),
  coupon_id uuid not null references public.coupons(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  created_at timestamptz not null default now()
);

create unique index if not exists coupon_redemptions_order_unique on public.coupon_redemptions(order_id);
create index if not exists coupon_redemptions_coupon_id_idx on public.coupon_redemptions(coupon_id);
create index if not exists coupon_redemptions_user_id_idx on public.coupon_redemptions(user_id);

alter table public.coupon_redemptions enable row level security;

drop policy if exists coupon_redemptions_select_own_or_admin on public.coupon_redemptions;
create policy coupon_redemptions_select_own_or_admin on public.coupon_redemptions
for select to authenticated
using (user_id = auth.uid() or public.is_admin());

drop policy if exists coupon_redemptions_insert_own on public.coupon_redemptions;
create policy coupon_redemptions_insert_own on public.coupon_redemptions
for insert to authenticated
with check (
  user_id = auth.uid()
  and exists (
    select 1
    from public.orders o
    where o.id = order_id and o.user_id = auth.uid()
  )
);

drop policy if exists coupon_redemptions_write_admin on public.coupon_redemptions;
create policy coupon_redemptions_write_admin on public.coupon_redemptions
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

alter table public.products
add column if not exists category text;

alter table public.products
add column if not exists delivery_type text not null default 'download_and_code';

alter table public.products
add column if not exists instructions text not null default '';

alter table public.orders
alter column status set default 'pending';

alter table public.orders
add column if not exists order_number text;

alter table public.orders
add column if not exists invoice_number text;

alter table public.orders
add column if not exists subtotal_sar numeric(10,2) not null default 0;

alter table public.orders
add column if not exists discount_sar numeric(10,2) not null default 0;

alter table public.orders
add column if not exists coupon_id uuid references public.coupons(id);

alter table public.orders
add column if not exists payment_provider text;

alter table public.orders
add column if not exists payment_reference text;

alter table public.orders
add column if not exists email_sent_at timestamptz;

alter table public.orders
add column if not exists discord_sent_at timestamptz;

create or replace function public.set_order_numbers()
returns trigger
language plpgsql
as $$
begin
  if new.order_number is null or new.order_number = '' then
    new.order_number := 'R7-' || upper(substr(replace(new.id::text, '-', ''), 1, 8));
  end if;

  if new.invoice_number is null or new.invoice_number = '' then
    new.invoice_number := 'INV-' || upper(substr(replace(new.id::text, '-', ''), 1, 8));
  end if;

  return new;
end;
$$;

drop trigger if exists orders_set_order_numbers on public.orders;
create trigger orders_set_order_numbers
before insert on public.orders
for each row execute procedure public.set_order_numbers();

create table if not exists public.product_assets (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  bucket text not null,
  path text not null,
  filename text,
  created_at timestamptz not null default now()
);

create unique index if not exists product_assets_unique on public.product_assets(product_id, bucket, path);
create index if not exists product_assets_product_id_idx on public.product_assets(product_id);

alter table public.product_assets enable row level security;

drop policy if exists product_assets_admin on public.product_assets;
create policy product_assets_admin on public.product_assets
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

create unique index if not exists product_codes_unique on public.product_codes(product_id, code);
create index if not exists product_codes_product_id_idx on public.product_codes(product_id);
create index if not exists product_codes_unused_idx on public.product_codes(product_id, is_used, created_at);

alter table public.product_codes enable row level security;

drop policy if exists product_codes_admin on public.product_codes;
create policy product_codes_admin on public.product_codes
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

create table if not exists public.order_deliveries (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id),
  delivered_code text,
  asset_bucket text,
  asset_path text,
  created_at timestamptz not null default now()
);

create unique index if not exists order_deliveries_unique on public.order_deliveries(order_id, product_id);
create index if not exists order_deliveries_order_id_idx on public.order_deliveries(order_id);

alter table public.order_deliveries enable row level security;

drop policy if exists order_deliveries_select_own_or_admin on public.order_deliveries;
create policy order_deliveries_select_own_or_admin on public.order_deliveries
for select to authenticated
using (
  public.is_admin()
  or exists (
    select 1
    from public.orders o
    where o.id = order_id and o.user_id = auth.uid()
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

create index if not exists order_events_order_id_created_at_idx on public.order_events(order_id, created_at desc);

alter table public.order_events enable row level security;

drop policy if exists order_events_select_own_or_admin on public.order_events;
create policy order_events_select_own_or_admin on public.order_events
for select to authenticated
using (
  public.is_admin()
  or exists (
    select 1
    from public.orders o
    where o.id = order_id and o.user_id = auth.uid()
  )
);

drop policy if exists order_events_write_admin on public.order_events;
create policy order_events_write_admin on public.order_events
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

