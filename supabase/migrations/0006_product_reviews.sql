create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rating integer not null check (rating >= 1 and rating <= 5),
  comment text not null default '',
  created_at timestamptz not null default now()
);

create unique index if not exists product_reviews_unique on public.product_reviews(product_id, user_id);
create index if not exists product_reviews_product_created_at_idx on public.product_reviews(product_id, created_at desc);

alter table public.product_reviews enable row level security;

drop policy if exists product_reviews_select_public on public.product_reviews;
create policy product_reviews_select_public on public.product_reviews
for select to anon, authenticated
using (true);

drop policy if exists product_reviews_insert_only_buyers on public.product_reviews;
create policy product_reviews_insert_only_buyers on public.product_reviews
for insert to authenticated
with check (
  user_id = auth.uid()
  and exists (
    select 1
    from public.orders o
    join public.order_items oi on oi.order_id = o.id
    where o.user_id = auth.uid()
      and o.status = 'completed'
      and oi.product_id = product_id
  )
);

drop policy if exists product_reviews_update_own on public.product_reviews;
create policy product_reviews_update_own on public.product_reviews
for update to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists product_reviews_delete_own on public.product_reviews;
create policy product_reviews_delete_own on public.product_reviews
for delete to authenticated
using (user_id = auth.uid());
