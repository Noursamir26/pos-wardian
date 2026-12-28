-- shift, daily sales, delivery closing, expiry + strips
alter table pos.stock add column if not exists expiry date;
alter table pos.stock add column if not exists units_per_strip numeric not null default 1;
alter table pos.purchase_items add column if not exists expiry date;
alter table pos.purchase_items add column if not exists units_per_strip numeric not null default 1;
alter table pos.deliveries add column if not exists status text not null default 'out';
alter table pos.sale_items add column if not exists expiry date;
alter table pos.sale_items add column if not exists units_per_strip numeric not null default 1;

create or replace function pos.stock_add2(p_code text, p_name text, p_qty numeric, p_expiry date, p_units numeric)
returns void language plpgsql security definer set search_path = pos, public as $$
begin
  if coalesce(trim(p_code), '') = '' then return; end if;
  insert into pos.stock(item_code, item_name, qty, expiry, units_per_strip)
  values (p_code, p_name, p_qty, p_expiry, coalesce(nullif(p_units, 0), 1))
  on conflict (item_code) do update
    set qty = pos.stock.qty + p_qty,
        item_name = coalesce(nullif(excluded.item_name, ''), pos.stock.item_name),
        expiry = coalesce(p_expiry, pos.stock.expiry),
        units_per_strip = coalesce(nullif(p_units, 0), pos.stock.units_per_strip),
        updated_at = now();
end $$;

create or replace function pos.save_purchase(p_token text, p_supplier text, p_discount numeric, p_paid numeric, p_items jsonb)
returns jsonb language plpgsql security definer set search_path = pos, public as $$
declare v_u pos.users; v_sub numeric := 0; v_total numeric; v_no bigint; v_id uuid; it jsonb; v_paid numeric;
begin
  v_u := pos.who(p_token);
  if v_u.id is null then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  if p_items is null or jsonb_array_length(p_items) = 0 then return jsonb_build_object('ok', false, 'error', 'empty'); end if;
  for it in select * from jsonb_array_elements(p_items) loop
    v_sub := v_sub + coalesce((it->>'qty')::numeric, 0) * coalesce((it->>'cost')::numeric, 0);
  end loop;
  v_total := greatest(0, v_sub - coalesce(p_discount, 0));
  v_paid := least(greatest(coalesce(p_paid, 0), 0), v_total);
  v_no := nextval('pos.purchase_seq');
  insert into pos.purchases(ref, supplier_name, subtotal, discount, total, paid, created_by)
  values (v_no, nullif(trim(p_supplier), ''), v_sub, coalesce(p_discount, 0), v_total, v_paid, v_u.username)
  returning id into v_id;
  for it in select * from jsonb_array_elements(p_items) loop
    insert into pos.purchase_items(purchase_id, item_code, item_name, qty, cost, total, expiry, units_per_strip)
    values (v_id, it->>'code', it->>'name', coalesce((it->>'qty')::numeric, 0),
            coalesce((it->>'cost')::numeric, 0),
            coalesce((it->>'qty')::numeric, 0) * coalesce((it->>'cost')::numeric, 0),
            nullif(it->>'expiry', '')::date, coalesce(nullif((it->>'units')::numeric, 0), 1));
    perform pos.stock_add2(it->>'code', it->>'name', coalesce((it->>'qty')::numeric, 0),
            nullif(it->>'expiry', '')::date, nullif((it->>'units')::numeric, 0));
  end loop;
  if coalesce(trim(p_supplier), '') <> '' then
    insert into pos.suppliers(name, balance) values (trim(p_supplier), v_total - v_paid)
    on conflict (name) do update set balance = pos.suppliers.balance + (v_total - v_paid);
  end if;
  if v_paid > 0 then
    insert into pos.cash_moves(kind, amount, note, ref, created_by)
    values ('purchase_cash', -v_paid, nullif(trim(p_supplier), ''), 'P' || v_no, v_u.username);
  end if;
  return jsonb_build_object('ok', true, 'ref', v_no, 'total', v_total);
end $$;

create or replace function pos.list_stock(p_token text, p_q text default null)
returns jsonb language plpgsql security definer set search_path = pos, public as $$
declare v_u pos.users;
begin
  v_u := pos.who(p_token);
  if v_u.id is null then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  return jsonb_build_object('ok', true, 'items', coalesce((
    select jsonb_agg(x order by (x->>'qty')::numeric desc, x->>'name')
    from (
      select jsonb_build_object('code', s.item_code, 'name', coalesce(s.item_name, s.item_code),
                                'qty', s.qty, 'expiry', s.expiry, 'units', s.units_per_strip) as x
      from pos.stock s
      where s.qty > 0
        and (coalesce(trim(p_q), '') = '' or s.item_name ilike '%' || trim(p_q) || '%' or s.item_code = trim(p_q))
      limit 300
    ) t), '[]'::jsonb));
end $$;

create or replace function pos.save_sale(p_token text, p_payment text, p_customer text, p_address text,
                                         p_discount numeric, p_items jsonb, p_allow_negative boolean default false)
returns jsonb language plpgsql security definer set search_path = pos, public as $$
declare
  v_user pos.users := pos.who(p_token);
  v_sub numeric := 0; v_total numeric := 0; v_no bigint; v_id uuid; it jsonb; v_have numeric; v_short jsonb := '[]'::jsonb;
begin
  if v_user.id is null then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  if p_items is null or jsonb_array_length(p_items) = 0 then return jsonb_build_object('ok', false, 'error', 'empty'); end if;
  if p_payment not in ('cash', 'credit', 'delivery') then return jsonb_build_object('ok', false, 'error', 'payment'); end if;
  if p_payment = 'credit' and coalesce(trim(p_customer), '') = '' then
    return jsonb_build_object('ok', false, 'error', 'customer');
  end if;
  if not coalesce(p_allow_negative, false) then
    for it in select * from jsonb_array_elements(p_items) loop
      select qty into v_have from pos.stock where item_code = it->>'code';
      if coalesce(v_have, 0) < coalesce((it->>'qty')::numeric, 0) then
        v_short := v_short || jsonb_build_array(jsonb_build_object('code', it->>'code', 'name', it->>'name',
                     'want', (it->>'qty')::numeric, 'have', coalesce(v_have, 0)));
      end if;
      v_have := null;
    end loop;
    if jsonb_array_length(v_short) > 0 then
      return jsonb_build_object('ok', false, 'error', 'short', 'short', v_short);
    end if;
  end if;
  for it in select * from jsonb_array_elements(p_items) loop
    v_sub := v_sub + coalesce((it->>'qty')::numeric, 0) * coalesce((it->>'price')::numeric, 0);
  end loop;
  v_total := greatest(0, v_sub - coalesce(p_discount, 0));
  if p_payment = 'delivery' then
    v_no := nextval('pos.delivery_seq');
    insert into pos.deliveries(ref, customer_name, address, total, items, created_by, status)
      values (v_no, nullif(trim(p_customer), ''), nullif(trim(p_address), ''), v_total, p_items, v_user.username, 'out');
    return jsonb_build_object('ok', true, 'kind', 'delivery', 'ref', v_no, 'total', v_total);
  end if;
  v_no := nextval('pos.invoice_seq');
  insert into pos.sales(invoice_no, payment, customer_name, subtotal, discount, total, created_by)
    values (v_no, p_payment, nullif(trim(p_customer), ''), v_sub, coalesce(p_discount, 0), v_total, v_user.username)
    returning id into v_id;
  for it in select * from jsonb_array_elements(p_items) loop
    insert into pos.sale_items(sale_id, item_code, item_name, qty, price, total, expiry, units_per_strip)
      values (v_id, it->>'code', it->>'name', coalesce((it->>'qty')::numeric, 1), coalesce((it->>'price')::numeric, 0),
              coalesce((it->>'qty')::numeric, 1) * coalesce((it->>'price')::numeric, 0),
              nullif(it->>'expiry', '')::date, coalesce(nullif((it->>'units')::numeric, 0), 1));
    perform pos.stock_add(it->>'code', it->>'name', -coalesce((it->>'qty')::numeric, 1));
  end loop;
  if p_payment = 'credit' and coalesce(trim(p_customer), '') <> '' then
    insert into pos.customers(name, balance) values (trim(p_customer), v_total)
      on conflict (name) do update set balance = pos.customers.balance + excluded.balance;
  end if;
  if p_payment = 'cash' then
    insert into pos.cash_moves(kind, amount, note, ref, created_by)
    values ('sale_cash', v_total, nullif(trim(p_customer), ''), '#' || v_no, v_user.username);
  end if;
  return jsonb_build_object('ok', true, 'kind', p_payment, 'invoice_no', v_no, 'total', v_total);
end $$;

create or replace function public.pos_save_sale(p_token text, p_payment text, p_customer text, p_address text,
                                                p_discount numeric, p_items jsonb, p_allow_negative boolean default false)
returns jsonb language sql security definer set search_path = pos, public as $$
  select pos.save_sale(p_token, p_payment, p_customer, p_address, p_discount, p_items, p_allow_negative);
$$;

-- deliveries: list + collect (turns an out order into a saved cash sale)
create or replace function pos.list_deliveries(p_token text)
returns jsonb language plpgsql security definer set search_path = pos, public as $$
declare v_u pos.users;
begin
  v_u := pos.who(p_token);
  if v_u.id is null then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  return jsonb_build_object('ok', true, 'out', coalesce((
    select jsonb_agg(jsonb_build_object('ref', d.ref, 'customer', d.customer_name, 'address', d.address,
             'total', d.total, 'at', d.created_at, 'by', d.created_by, 'items', d.items) order by d.ref)
    from pos.deliveries d where d.status = 'out'), '[]'::jsonb));
end $$;

create or replace function pos.collect_delivery(p_token text, p_ref bigint)
returns jsonb language plpgsql security definer set search_path = pos, public as $$
declare v_u pos.users; v_d pos.deliveries; v_no bigint; v_id uuid; it jsonb;
begin
  v_u := pos.who(p_token);
  if v_u.id is null then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  select * into v_d from pos.deliveries where ref = p_ref and status = 'out' for update;
  if v_d.id is null then return jsonb_build_object('ok', false, 'error', 'no_delivery'); end if;
  v_no := nextval('pos.invoice_seq');
  insert into pos.sales(invoice_no, payment, customer_name, subtotal, discount, total, created_by)
  values (v_no, 'delivery', v_d.customer_name, v_d.total, 0, v_d.total, v_u.username)
  returning id into v_id;
  for it in select * from jsonb_array_elements(coalesce(v_d.items, '[]'::jsonb)) loop
    insert into pos.sale_items(sale_id, item_code, item_name, qty, price, total, expiry, units_per_strip)
    values (v_id, it->>'code', it->>'name', coalesce((it->>'qty')::numeric, 1), coalesce((it->>'price')::numeric, 0),
            coalesce((it->>'qty')::numeric, 1) * coalesce((it->>'price')::numeric, 0),
            nullif(it->>'expiry', '')::date, coalesce(nullif((it->>'units')::numeric, 0), 1));
    perform pos.stock_add(it->>'code', it->>'name', -coalesce((it->>'qty')::numeric, 1));
  end loop;
  update pos.deliveries set status = 'collected', collected_at = now() where id = v_d.id;
  insert into pos.cash_moves(kind, amount, note, ref, created_by)
  values ('sale_cash', v_d.total, coalesce(v_d.customer_name, 'توصيل'), '#' || v_no, v_u.username);
  return jsonb_build_object('ok', true, 'invoice_no', v_no, 'total', v_d.total);
end $$;

create or replace function pos.day_sales(p_token text)
returns jsonb language plpgsql security definer set search_path = pos, public as $$
declare v_u pos.users; v_day date := (now() at time zone 'Africa/Cairo')::date;
begin
  v_u := pos.who(p_token);
  if v_u.id is null then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  return jsonb_build_object('ok', true, 'day', v_day,
    'shift_total', coalesce((select sum(total) from pos.sales where (created_at at time zone 'Africa/Cairo')::date = v_day), 0),
    'shift_cash', coalesce((select sum(total) from pos.sales where payment = 'cash' and (created_at at time zone 'Africa/Cairo')::date = v_day), 0),
    'shift_credit', coalesce((select sum(total) from pos.sales where payment = 'credit' and (created_at at time zone 'Africa/Cairo')::date = v_day), 0),
    'shift_delivery', coalesce((select sum(total) from pos.sales where payment = 'delivery' and (created_at at time zone 'Africa/Cairo')::date = v_day), 0),
    'count', coalesce((select count(*) from pos.sales where (created_at at time zone 'Africa/Cairo')::date = v_day), 0),
    'invoices', coalesce((
      select jsonb_agg(jsonb_build_object('no', s.invoice_no, 'payment', s.payment, 'customer', s.customer_name,
               'total', s.total, 'discount', s.discount, 'at', s.created_at, 'by', s.created_by,
               'items', coalesce((select jsonb_agg(jsonb_build_object('code', i.item_code, 'name', i.item_name,
                                  'qty', i.qty, 'price', i.price, 'expiry', i.expiry, 'units', i.units_per_strip))
                                  from pos.sale_items i where i.sale_id = s.id), '[]'::jsonb)) order by s.invoice_no desc)
      from pos.sales s where (s.created_at at time zone 'Africa/Cairo')::date = v_day), '[]'::jsonb));
end $$;

create or replace function public.pos_list_deliveries(p_token text)
returns jsonb language sql security definer set search_path = pos, public as $$ select pos.list_deliveries(p_token); $$;
create or replace function public.pos_collect_delivery(p_token text, p_ref bigint)
returns jsonb language sql security definer set search_path = pos, public as $$ select pos.collect_delivery(p_token, p_ref); $$;
create or replace function public.pos_day_sales(p_token text)
returns jsonb language sql security definer set search_path = pos, public as $$ select pos.day_sales(p_token); $$;
grant execute on function public.pos_list_deliveries(text) to anon;
grant execute on function public.pos_collect_delivery(text, bigint) to anon;
grant execute on function public.pos_day_sales(text) to anon;
