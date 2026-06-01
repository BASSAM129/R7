create or replace function public.place_free_order(p_product_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_product record;
  v_order_id uuid;
  v_stock_ok boolean;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'not_authenticated';
  end if;

  select id, title, price_sar, inventory_enabled, stock, is_active
  into v_product
  from public.products
  where id = p_product_id;

  if v_product.id is null or v_product.is_active is distinct from true then
    raise exception 'product_not_found';
  end if;

  if v_product.inventory_enabled then
    update public.products
    set stock = stock - 1
    where id = p_product_id and stock is not null and stock > 0
    returning true into v_stock_ok;

    if v_stock_ok is distinct from true then
      raise exception 'sold_out';
    end if;
  end if;

  insert into public.orders (user_id, status, total_sar)
  values (v_user_id, 'completed', v_product.price_sar)
  returning id into v_order_id;

  insert into public.order_items (order_id, product_id, quantity, unit_price_sar)
  values (v_order_id, p_product_id, 1, v_product.price_sar);

  return v_order_id;
end;
$$;

grant execute on function public.place_free_order(uuid) to authenticated;
