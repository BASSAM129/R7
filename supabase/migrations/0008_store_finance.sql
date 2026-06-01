create table if not exists public.store_transactions (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('order', 'withdrawal', 'adjustment')),
  amount_sar numeric(10,2) not null,
  order_id uuid references public.orders(id) on delete set null,
  note text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists store_transactions_created_at_idx
on public.store_transactions (created_at desc);

create index if not exists store_transactions_kind_created_at_idx
on public.store_transactions (kind, created_at desc);

create unique index if not exists store_transactions_order_unique
on public.store_transactions (order_id)
where kind = 'order' and order_id is not null;

alter table public.store_transactions enable row level security;

drop policy if exists store_transactions_select_admin on public.store_transactions;
create policy store_transactions_select_admin on public.store_transactions
for select to authenticated
using (public.is_admin());

drop policy if exists store_transactions_write_admin on public.store_transactions;
create policy store_transactions_write_admin on public.store_transactions
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

create or replace function public.get_store_balance()
returns numeric
language sql
stable
as $$
  select coalesce(sum(amount_sar), 0)
  from public.store_transactions;
$$;

