alter table public.orders
add column if not exists order_number text,
add column if not exists invoice_number text,
add column if not exists payment_provider text,
add column if not exists payment_reference text,
add column if not exists email_sent_at timestamptz,
add column if not exists discord_sent_at timestamptz;

create unique index if not exists orders_order_number_uniq on public.orders(order_number);
create unique index if not exists orders_invoice_number_uniq on public.orders(invoice_number);

create or replace function public.set_order_numbers()
returns trigger
language plpgsql
as $$
begin
  if new.order_number is null then
    new.order_number := 'R7-' || upper(substr(new.id::text, 1, 8));
  end if;

  if new.invoice_number is null then
    new.invoice_number := 'INV-' || to_char(now(), 'YYMM') || '-' || upper(substr(new.id::text, 1, 8));
  end if;

  return new;
end;
$$;

drop trigger if exists orders_set_numbers on public.orders;
create trigger orders_set_numbers
before insert on public.orders
for each row execute procedure public.set_order_numbers();

update public.orders
set order_number = coalesce(order_number, 'R7-' || upper(substr(id::text, 1, 8))),
    invoice_number = coalesce(invoice_number, 'INV-' || to_char(created_at, 'YYMM') || '-' || upper(substr(id::text, 1, 8)))
where order_number is null or invoice_number is null;

drop policy if exists orders_update_own_pending on public.orders;
create policy orders_update_own_pending on public.orders
for update to authenticated
using (user_id = auth.uid() and status = 'pending')
with check (user_id = auth.uid() and status = 'pending');
