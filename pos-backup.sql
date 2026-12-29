-- settings: next numbers, full export, full import
create or replace function pos.next_numbers(p_token text)
returns jsonb language plpgsql security definer set search_path = pos, public as $$
declare v_u pos.users; v_inv bigint; v_del bigint; v_pur bigint; v_ret bigint;
begin
  v_u := pos.who(p_token);
  if v_u.id is null then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  select case when is_called then last_value + 1 else last_value end into v_inv from pos.invoice_seq;
  select case when is_called then last_value + 1 else last_value end into v_del from pos.delivery_seq;
  select case when is_called then last_value + 1 else last_value end into v_pur from pos.purchase_seq;
  select case when is_called then last_value + 1 else last_value end into v_ret from pos.return_seq;
  return jsonb_build_object('ok', true, 'invoice', v_inv, 'delivery', v_del, 'purchase', v_pur, 'return', v_ret);
end $$;

create or replace function pos.export_all(p_token text)
returns jsonb language plpgsql security definer set search_path = pos, public as $$
declare v_u pos.users;
begin
  v_u := pos.who(p_token);
  if v_u.id is null then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  return jsonb_build_object('ok', true,
    'exported_at', now(),
    'customers', coalesce((select jsonb_agg(jsonb_build_object('name', name, 'phone', phone, 'balance', balance, 'created_at', created_at)) from pos.customers), '[]'::jsonb),
    'customer_payments', coalesce((select jsonb_agg(jsonb_build_object('customer_name', customer_name, 'amount', amount, 'note', note, 'created_by', created_by, 'created_at', created_at)) from pos.customer_payments), '[]'::jsonb),
    'suppliers', coalesce((select jsonb_agg(jsonb_build_object('name', name, 'phone', phone, 'balance', balance, 'created_at', created_at)) from pos.suppliers), '[]'::jsonb),
    'supplier_payments', coalesce((select jsonb_agg(jsonb_build_object('supplier_name', supplier_name, 'amount', amount, 'note', note, 'created_by', created_by, 'created_at', created_at)) from pos.supplier_payments), '[]'::jsonb),
    'sales', coalesce((select jsonb_agg(jsonb_build_object('invoice_no', invoice_no, 'payment', payment, 'customer_name', customer_name,
        'subtotal', subtotal, 'discount', discount, 'total', total, 'created_by', created_by, 'created_at', created_at,
        'items', coalesce((select jsonb_agg(jsonb_build_object('item_code', item_code, 'item_name', item_name, 'qty', qty, 'price', price,
                 'total', total, 'expiry', expiry, 'units_per_strip', units_per_strip)) from pos.sale_items i where i.sale_id = s.id), '[]'::jsonb))
        order by invoice_no) from pos.sales s), '[]'::jsonb),
    'purchases', coalesce((select jsonb_agg(jsonb_build_object('ref', ref, 'supplier_name', supplier_name, 'subtotal', subtotal,
        'discount', discount, 'total', total, 'paid', paid, 'created_by', created_by, 'created_at', created_at,
        'items', coalesce((select jsonb_agg(jsonb_build_object('item_code', item_code, 'item_name', item_name, 'qty', qty, 'cost', cost,
                 'total', total, 'expiry', expiry, 'units_per_strip', units_per_strip)) from pos.purchase_items i where i.purchase_id = p.id), '[]'::jsonb))
        order by ref) from pos.purchases p), '[]'::jsonb),
    'stock', coalesce((select jsonb_agg(jsonb_build_object('item_code', item_code, 'item_name', item_name, 'qty', qty, 'expiry', expiry, 'units_per_strip', units_per_strip)) from pos.stock), '[]'::jsonb),
    'returns', coalesce((select jsonb_agg(jsonb_build_object('ref', ref, 'kind', kind, 'invoice_no', invoice_no, 'party', party,
        'total', total, 'refund_cash', refund_cash, 'created_by', created_by, 'created_at', created_at,
        'items', coalesce((select jsonb_agg(jsonb_build_object('item_code', item_code, 'item_name', item_name, 'qty', qty, 'price', price, 'total', total)) from pos.return_items i where i.return_id = r.id), '[]'::jsonb))
        order by ref) from pos.returns r), '[]'::jsonb),
    'deliveries', coalesce((select jsonb_agg(jsonb_build_object('ref', ref, 'customer_name', customer_name, 'address', address,
        'total', total, 'status', status, 'items', items, 'created_by', created_by, 'created_at', created_at, 'collected_at', collected_at)) from pos.deliveries), '[]'::jsonb),
    'cash_moves', coalesce((select jsonb_agg(jsonb_build_object('kind', kind, 'amount', amount, 'note', note, 'ref', ref,
        'drawer', drawer, 'created_by', created_by, 'created_at', created_at)) from pos.cash_moves), '[]'::jsonb),
    'shifts', coalesce((select jsonb_agg(jsonb_build_object('day', day, 'closed_at', closed_at, 'sales_total', sales_total,
        'cash_total', cash_total, 'credit_total', credit_total, 'delivery_total', delivery_total, 'expenses', expenses,
        'counted', counted, 'diff', diff, 'created_by', created_by)) from pos.shifts), '[]'::jsonb));
end $$;

create or replace function pos.import_all(p_token text, p_data jsonb)
returns jsonb language plpgsql security definer set search_path = pos, public as $$
declare v_u pos.users; it jsonb; v_id uuid; v_no bigint;
begin
  v_u := pos.who(p_token);
  if v_u.id is null then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  if v_u.role <> 'admin' then return jsonb_build_object('ok', false, 'error', 'admin'); end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' then return jsonb_build_object('ok', false, 'error', 'bad_data'); end if;

  delete from pos.sale_items where true; delete from pos.sales where true;
  delete from pos.purchase_items where true; delete from pos.purchases where true;
  delete from pos.return_items where true; delete from pos.returns where true;
  delete from pos.deliveries where true; delete from pos.customer_payments where true; delete from pos.customers where true;
  delete from pos.supplier_payments where true; delete from pos.suppliers where true;
  delete from pos.cash_moves where true; delete from pos.shifts where true; delete from pos.stock where true;

  for it in select * from jsonb_array_elements(coalesce(p_data->'customers', '[]'::jsonb)) loop
    insert into pos.customers(name, phone, balance, created_at)
    values (it->>'name', it->>'phone', coalesce((it->>'balance')::numeric, 0), coalesce((it->>'created_at')::timestamptz, now()))
    on conflict (name) do update set balance = excluded.balance, phone = excluded.phone;
  end loop;
  for it in select * from jsonb_array_elements(coalesce(p_data->'customer_payments', '[]'::jsonb)) loop
    insert into pos.customer_payments(customer_name, amount, note, created_by, created_at)
    values (it->>'customer_name', (it->>'amount')::numeric, it->>'note', it->>'created_by', coalesce((it->>'created_at')::timestamptz, now()));
  end loop;
  for it in select * from jsonb_array_elements(coalesce(p_data->'suppliers', '[]'::jsonb)) loop
    insert into pos.suppliers(name, phone, balance, created_at)
    values (it->>'name', it->>'phone', coalesce((it->>'balance')::numeric, 0), coalesce((it->>'created_at')::timestamptz, now()))
    on conflict (name) do update set balance = excluded.balance, phone = excluded.phone;
  end loop;
  for it in select * from jsonb_array_elements(coalesce(p_data->'supplier_payments', '[]'::jsonb)) loop
    insert into pos.supplier_payments(supplier_name, amount, note, created_by, created_at)
    values (it->>'supplier_name', (it->>'amount')::numeric, it->>'note', it->>'created_by', coalesce((it->>'created_at')::timestamptz, now()));
  end loop;
  for it in select * from jsonb_array_elements(coalesce(p_data->'sales', '[]'::jsonb)) loop
    insert into pos.sales(invoice_no, payment, customer_name, subtotal, discount, total, created_by, created_at)
    values ((it->>'invoice_no')::bigint, it->>'payment', it->>'customer_name', coalesce((it->>'subtotal')::numeric, 0),
            coalesce((it->>'discount')::numeric, 0), coalesce((it->>'total')::numeric, 0), it->>'created_by',
            coalesce((it->>'created_at')::timestamptz, now()))
    returning id into v_id;
    for it in select * from jsonb_array_elements(coalesce(it->'items', '[]'::jsonb)) loop
      insert into pos.sale_items(sale_id, item_code, item_name, qty, price, total, expiry, units_per_strip)
      values (v_id, it->>'item_code', it->>'item_name', coalesce((it->>'qty')::numeric, 1), coalesce((it->>'price')::numeric, 0),
              coalesce((it->>'total')::numeric, 0), nullif(it->>'expiry', '')::date, coalesce((it->>'units_per_strip')::numeric, 1));
    end loop;
  end loop;
  for it in select * from jsonb_array_elements(coalesce(p_data->'purchases', '[]'::jsonb)) loop
    insert into pos.purchases(ref, supplier_name, subtotal, discount, total, paid, created_by, created_at)
    values ((it->>'ref')::bigint, it->>'supplier_name', coalesce((it->>'subtotal')::numeric, 0), coalesce((it->>'discount')::numeric, 0),
            coalesce((it->>'total')::numeric, 0), coalesce((it->>'paid')::numeric, 0), it->>'created_by',
            coalesce((it->>'created_at')::timestamptz, now()))
    returning id into v_id;
    for it in select * from jsonb_array_elements(coalesce(it->'items', '[]'::jsonb)) loop
      insert into pos.purchase_items(purchase_id, item_code, item_name, qty, cost, total, expiry, units_per_strip)
      values (v_id, it->>'item_code', it->>'item_name', coalesce((it->>'qty')::numeric, 0), coalesce((it->>'cost')::numeric, 0),
              coalesce((it->>'total')::numeric, 0), nullif(it->>'expiry', '')::date, coalesce((it->>'units_per_strip')::numeric, 1));
    end loop;
  end loop;
  for it in select * from jsonb_array_elements(coalesce(p_data->'returns', '[]'::jsonb)) loop
    insert into pos.returns(ref, kind, invoice_no, party, total, refund_cash, created_by, created_at)
    values ((it->>'ref')::bigint, coalesce(it->>'kind', 'sale'), nullif(it->>'invoice_no', '')::bigint, it->>'party',
            coalesce((it->>'total')::numeric, 0), coalesce((it->>'refund_cash')::boolean, true), it->>'created_by',
            coalesce((it->>'created_at')::timestamptz, now()))
    returning id into v_id;
    for it in select * from jsonb_array_elements(coalesce(it->'items', '[]'::jsonb)) loop
      insert into pos.return_items(return_id, item_code, item_name, qty, price, total)
      values (v_id, it->>'item_code', it->>'item_name', coalesce((it->>'qty')::numeric, 0), coalesce((it->>'price')::numeric, 0),
              coalesce((it->>'total')::numeric, 0));
    end loop;
  end loop;
  for it in select * from jsonb_array_elements(coalesce(p_data->'deliveries', '[]'::jsonb)) loop
    insert into pos.deliveries(ref, customer_name, address, total, status, items, created_by, created_at, collected_at)
    values ((it->>'ref')::bigint, it->>'customer_name', it->>'address', coalesce((it->>'total')::numeric, 0),
            coalesce(it->>'status', 'out'), coalesce(it->'items', '[]'::jsonb), it->>'created_by',
            coalesce((it->>'created_at')::timestamptz, now()), nullif(it->>'collected_at', '')::timestamptz);
  end loop;
  for it in select * from jsonb_array_elements(coalesce(p_data->'cash_moves', '[]'::jsonb)) loop
    insert into pos.cash_moves(kind, amount, note, ref, drawer, created_by, created_at)
    values (it->>'kind', coalesce((it->>'amount')::numeric, 0), it->>'note', it->>'ref', coalesce(it->>'drawer', 'main'),
            it->>'created_by', coalesce((it->>'created_at')::timestamptz, now()));
  end loop;
  for it in select * from jsonb_array_elements(coalesce(p_data->'shifts', '[]'::jsonb)) loop
    insert into pos.shifts(day, closed_at, sales_total, cash_total, credit_total, delivery_total, expenses, counted, diff, created_by)
    values ((it->>'day')::date, coalesce((it->>'closed_at')::timestamptz, now()), coalesce((it->>'sales_total')::numeric, 0),
            coalesce((it->>'cash_total')::numeric, 0), coalesce((it->>'credit_total')::numeric, 0),
            coalesce((it->>'delivery_total')::numeric, 0), coalesce((it->>'expenses')::numeric, 0),
            coalesce((it->>'counted')::numeric, 0), coalesce((it->>'diff')::numeric, 0), it->>'created_by');
  end loop;
  for it in select * from jsonb_array_elements(coalesce(p_data->'stock', '[]'::jsonb)) loop
    insert into pos.stock(item_code, item_name, qty, expiry, units_per_strip)
    values (it->>'item_code', it->>'item_name', coalesce((it->>'qty')::numeric, 0),
            nullif(it->>'expiry', '')::date, coalesce((it->>'units_per_strip')::numeric, 1))
    on conflict (item_code) do update set qty = excluded.qty, item_name = excluded.item_name,
      expiry = excluded.expiry, units_per_strip = excluded.units_per_strip;
  end loop;

  perform setval('pos.invoice_seq', greatest(coalesce((select max(invoice_no) from pos.sales), 0), 1), true);
  perform setval('pos.purchase_seq', greatest(coalesce((select max(ref) from pos.purchases), 0), 1), true);
  perform setval('pos.return_seq', greatest(coalesce((select max(ref) from pos.returns), 0), 1), true);
  perform setval('pos.delivery_seq', greatest(coalesce((select max(ref) from pos.deliveries), 0), 1), true);

  return jsonb_build_object('ok', true,
    'sales', (select count(*) from pos.sales), 'purchases', (select count(*) from pos.purchases),
    'stock', (select count(*) from pos.stock), 'customers', (select count(*) from pos.customers),
    'suppliers', (select count(*) from pos.suppliers));
end $$;

create or replace function public.pos_next_numbers(p_token text)
returns jsonb language sql security definer set search_path = pos, public as $$ select pos.next_numbers(p_token); $$;
create or replace function public.pos_export_all(p_token text)
returns jsonb language sql security definer set search_path = pos, public as $$ select pos.export_all(p_token); $$;
create or replace function public.pos_import_all(p_token text, p_data jsonb)
returns jsonb language sql security definer set search_path = pos, public as $$ select pos.import_all(p_token, p_data); $$;
grant execute on function public.pos_next_numbers(text) to anon;
grant execute on function public.pos_export_all(text) to anon;
grant execute on function public.pos_import_all(text, jsonb) to anon;
