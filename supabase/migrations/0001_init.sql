create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  role text not null default 'customer',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, role)
  values (
    new.id,
    new.email,
    case
      when not exists(select 1 from public.profiles where role = 'admin') then 'admin'
      else 'customer'
    end
  )
  on conflict (id)
  do update set email = excluded.email;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
for select to authenticated
using (id = auth.uid());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
for update to authenticated
using (id = auth.uid())
with check (id = auth.uid());

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  price_sar numeric(10,2) not null default 0,
  inventory_enabled boolean not null default false,
  stock integer,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
before update on public.products
for each row execute procedure public.set_updated_at();

alter table public.products enable row level security;

drop policy if exists products_select_public on public.products;
create policy products_select_public on public.products
for select to anon, authenticated
using (is_active = true);

drop policy if exists products_write_admin on public.products;
create policy products_write_admin on public.products
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'completed',
  total_sar numeric(10,2) not null default 0,
  created_at timestamptz not null default now()
);

alter table public.orders enable row level security;

drop policy if exists orders_select_own_or_admin on public.orders;
create policy orders_select_own_or_admin on public.orders
for select to authenticated
using (user_id = auth.uid() or public.is_admin());

drop policy if exists orders_insert_own on public.orders;
create policy orders_insert_own on public.orders
for insert to authenticated
with check (user_id = auth.uid());

drop policy if exists orders_update_admin on public.orders;
create policy orders_update_admin on public.orders
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id),
  quantity integer not null default 1,
  unit_price_sar numeric(10,2) not null default 0,
  created_at timestamptz not null default now()
);

alter table public.order_items enable row level security;

drop policy if exists order_items_select_own_or_admin on public.order_items;
create policy order_items_select_own_or_admin on public.order_items
for select to authenticated
using (
  exists(
    select 1
    from public.orders o
    where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())
  )
);

drop policy if exists order_items_insert_own on public.order_items;
create policy order_items_insert_own on public.order_items
for insert to authenticated
with check (
  exists(
    select 1
    from public.orders o
    where o.id = order_id and o.user_id = auth.uid()
  )
);

drop policy if exists order_items_update_admin on public.order_items;
create policy order_items_update_admin on public.order_items
for update to authenticated
using (public.is_admin())
with check (public.is_admin());
