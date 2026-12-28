-- pos ERP: suppliers, purchases, stock, returns, cash, reports
create table if not exists pos.suppliers (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  phone text,
  balance numeric not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists pos.supplier_payments (
  id uuid primary key default gen_random_uuid(),
  supplier_name text not null,
  amount numeric not null check (amount > 0),
  note text, created_by text,
  created_at timestamptz not null default now()
);
create sequence if not exists pos.purchase_seq start 1;
create table if not exists pos.purchases (
  id uuid primary key default gen_random_uuid(),
  ref bigint not null,
  supplier_name text,
  subtotal numeric not null default 0,
  discount numeric not null default 0,
  total numeric not null default 0,
  paid numeric not null default 0,
  created_by text,
  created_at timestamptz not null default now()
);
create table if not exists pos.purchase_items (
  id bigserial primary key,
  purchase_id uuid not null references pos.purchases(id) on delete cascade,
  item_code text, item_name text,
  qty numeric not null default 0, cost numeric not null default 0, total numeric not null default 0
);
create table if not exists pos.stock (
  item_code text primary key,
  item_name text,
  qty numeric not null default 0,
  updated_at timestamptz not null default now()
);
create sequence if not exists pos.return_seq start 1;
create table if not exists pos.returns (
  id uuid primary key default gen_random_uuid(),
  ref bigint not null,
  kind text not null default 'sale',
  invoice_no bigint,
  party text,
  total numeric not null default 0,
  refund_cash boolean not null default true,
  created_by text,
  created_at timestamptz not null default now()
);
create table if not exists pos.return_items (
  id bigserial primary key,
  return_id uuid not null references pos.returns(id) on delete cascade,
  item_code text, item_name text,
  qty numeric not null default 0, price numeric not null default 0, total numeric not null default 0
);
create table if not exists pos.cash_moves (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  amount numeric not null default 0,
  note text, ref text, created_by text,
  created_at timestamptz not null default now()
);

revoke all on pos.suppliers, pos.supplier_payments, pos.purchases, pos.purchase_items,
  pos.stock, pos.returns, pos.return_items, pos.cash_moves from anon, authenticated;

create or replace function pos.stock_add(p_code text, p_name text, p_qty numeric)
returns void language plpgsql security definer set search_path = pos, public as $$
begin
  if coalesce(trim(p_code), '') = '' then return; end if;
  insert into pos.stock(item_code, item_name, qty) values (p_code, p_name, p_qty)
  on conflict (item_code) do update
    set qty = pos.stock.qty + p_qty,
        item_name = coalesce(nullif(excluded.item_name, ''), pos.stock.item_name),
        updated_at = now();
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
                                'qty', s.qty, 'at', s.updated_at) as x
      from pos.stock s
      where s.qty > 0
        and (coalesce(trim(p_q), '') = '' or s.item_name ilike '%' || trim(p_q) || '%' or s.item_code = trim(p_q))
      order by s.qty desc
      limit 200
    ) t), '[]'::jsonb));
end $$;

create or replace function pos.stock_check(p_token text, p_items jsonb)
returns jsonb language plpgsql security definer set search_path = pos, public as $$
declare v_u pos.users; v_out jsonb := '[]'::jsonb; it jsonb; v_have numeric;
begin
  v_u := pos.who(p_token);
  if v_u.id is null then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  for it in select * from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) loop
    select coalesce(qty, 0) into v_have from pos.stock where item_code = it->>'code';
    if coalesce(v_have, 0) < coalesce((it->>'qty')::numeric, 0) then
      v_out := v_out || jsonb_build_array(jsonb_build_object(
        'code', it->>'code', 'name', it->>'name',
        'want', (it->>'qty')::numeric, 'have', coalesce(v_have, 0)));
    end if;
    v_have := null;
  end loop;
  return jsonb_build_object('ok', true, 'short', v_out);
end $$;

-- suppliers
create or replace function pos.list_suppliers(p_token text)
returns jsonb language plpgsql security definer set search_path = pos, public as $$
declare v_u pos.users;
begin
  v_u := pos.who(p_token);
  if v_u.id is null then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  return jsonb_build_object('ok', true, 'suppliers', coalesce((
    select jsonb_agg(jsonb_build_object('name', s.name, 'phone', s.phone, 'balance', s.balance,
             'bought', coalesce((select sum(p.total) from pos.purchases p where p.supplier_name = s.name), 0),
             'paid', coalesce((select sum(sp.amount) from pos.supplier_payments sp where sp.supplier_name = s.name), 0))
           order by s.balance desc, s.name)
    from pos.suppliers s), '[]'::jsonb));
end $$;

create or replace function pos.add_supplier(p_token text, p_name text, p_phone text)
returns jsonb language plpgsql security definer set search_path = pos, public as $$
declare v_u pos.users; v_name text := trim(coalesce(p_name, ''));
begin
  v_u := pos.who(p_token);
  if v_u.id is null then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  if v_name = '' then return jsonb_build_object('ok', false, 'error', 'no_name'); end if;
  insert into pos.suppliers(name, phone) values (v_name, nullif(trim(coalesce(p_phone, '')), ''))
  on conflict (name) do nothing;
  if not found then return jsonb_build_object('ok', false, 'error', 'exists'); end if;
  return jsonb_build_object('ok', true, 'name', v_name);
end $$;

create or replace function pos.pay_supplier(p_token text, p_name text, p_amount numeric, p_note text)
returns jsonb language plpgsql security definer set search_path = pos, public as $$
declare v_u pos.users; v_s pos.suppliers;
begin
  v_u := pos.who(p_token);
  if v_u.id is null then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  if p_amount is null or p_amount <= 0 then return jsonb_build_object('ok', false, 'error', 'bad_amount'); end if;
  select * into v_s from pos.suppliers where name = p_name for update;
  if v_s.id is null then return jsonb_build_object('ok', false, 'error', 'no_supplier'); end if;
  insert into pos.supplier_payments(supplier_name, amount, note, created_by)
  values (v_s.name, p_amount, nullif(trim(coalesce(p_note, '')), ''), v_u.username);
  update pos.suppliers set balance = balance - p_amount where id = v_s.id returning * into v_s;
  insert into pos.cash_moves(kind, amount, note, ref, created_by)
  values ('supplier_pay', -p_amount, nullif(trim(coalesce(p_note, '')), ''), v_s.name, v_u.username);
  return jsonb_build_object('ok', true, 'balance', v_s.balance);
end $$;

-- purchases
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
    insert into pos.purchase_items(purchase_id, item_code, item_name, qty, cost, total)
    values (v_id, it->>'code', it->>'name', coalesce((it->>'qty')::numeric, 0),
            coalesce((it->>'cost')::numeric, 0),
            coalesce((it->>'qty')::numeric, 0) * coalesce((it->>'cost')::numeric, 0));
    perform pos.stock_add(it->>'code', it->>'name', coalesce((it->>'qty')::numeric, 0));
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

create or replace function pos.list_purchases(p_token text, p_limit int default 60)
returns jsonb language plpgsql security definer set search_path = pos, public as $$
declare v_u pos.users;
begin
  v_u := pos.who(p_token);
  if v_u.id is null then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  return jsonb_build_object('ok', true, 'purchases', coalesce((
    select jsonb_agg(jsonb_build_object('ref', p.ref, 'supplier', p.supplier_name, 'total', p.total,
             'paid', p.paid, 'at', p.created_at, 'by', p.created_by,
             'items', coalesce((select jsonb_agg(jsonb_build_object('name', i.item_name, 'qty', i.qty, 'cost', i.cost))
                                from pos.purchase_items i where i.purchase_id = p.id), '[]'::jsonb))
           order by p.ref desc)
    from (select * from pos.purchases order by ref desc limit coalesce(p_limit, 60)) p), '[]'::jsonb));
end $$;

-- sale with stock movement and short-stock guard
drop function if exists public.pos_save_sale(text, text, text, text, numeric, jsonb);
drop function if exists pos.save_sale(text, text, text, text, numeric, jsonb);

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
    insert into pos.deliveries(ref, customer_name, address, total, items, created_by)
      values (v_no, nullif(trim(p_customer), ''), nullif(trim(p_address), ''), v_total, p_items, v_user.username);
    return jsonb_build_object('ok', true, 'kind', 'delivery', 'ref', v_no, 'total', v_total);
  end if;

  v_no := nextval('pos.invoice_seq');
  insert into pos.sales(invoice_no, payment, customer_name, subtotal, discount, total, created_by)
    values (v_no, p_payment, nullif(trim(p_customer), ''), v_sub, coalesce(p_discount, 0), v_total, v_user.username)
    returning id into v_id;

  for it in select * from jsonb_array_elements(p_items) loop
    insert into pos.sale_items(sale_id, item_code, item_name, qty, price, total)
      values (v_id, it->>'code', it->>'name', coalesce((it->>'qty')::numeric, 1), coalesce((it->>'price')::numeric, 0),
              coalesce((it->>'qty')::numeric, 1) * coalesce((it->>'price')::numeric, 0));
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

-- returns
create or replace function pos.invoice_for_return(p_token text, p_invoice bigint)
returns jsonb language plpgsql security definer set search_path = pos, public as $$
declare v_u pos.users; v_s pos.sales;
begin
  v_u := pos.who(p_token);
  if v_u.id is null then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  select * into v_s from pos.sales where invoice_no = p_invoice;
  if v_s.id is null then return jsonb_build_object('ok', false, 'error', 'no_invoice'); end if;
  return jsonb_build_object('ok', true, 'invoice_no', v_s.invoice_no, 'payment', v_s.payment,
    'customer', v_s.customer_name, 'total', v_s.total, 'at', v_s.created_at,
    'items', coalesce((select jsonb_agg(jsonb_build_object('code', i.item_code, 'name', i.item_name,
                       'qty', i.qty, 'price', i.price)) from pos.sale_items i where i.sale_id = v_s.id), '[]'::jsonb));
end $$;

create or replace function pos.save_return(p_token text, p_kind text, p_invoice bigint, p_party text, p_items jsonb, p_refund boolean)
returns jsonb language plpgsql security definer set search_path = pos, public as $$
declare v_u pos.users; v_no bigint; v_id uuid; v_total numeric := 0; it jsonb;
begin
  v_u := pos.who(p_token);
  if v_u.id is null then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  if p_items is null or jsonb_array_length(p_items) = 0 then return jsonb_build_object('ok', false, 'error', 'empty'); end if;
  for it in select * from jsonb_array_elements(p_items) loop
    v_total := v_total + coalesce((it->>'qty')::numeric, 0) * coalesce((it->>'price')::numeric, 0);
  end loop;
  v_no := nextval('pos.return_seq');
  insert into pos.returns(ref, kind, invoice_no, party, total, refund_cash, created_by)
  values (v_no, coalesce(p_kind, 'sale'), p_invoice, nullif(trim(p_party), ''), v_total, coalesce(p_refund, true), v_u.username)
  returning id into v_id;
  for it in select * from jsonb_array_elements(p_items) loop
    insert into pos.return_items(return_id, item_code, item_name, qty, price, total)
    values (v_id, it->>'code', it->>'name', coalesce((it->>'qty')::numeric, 0), coalesce((it->>'price')::numeric, 0),
            coalesce((it->>'qty')::numeric, 0) * coalesce((it->>'price')::numeric, 0));
    if coalesce(p_kind, 'sale') = 'sale' then
      perform pos.stock_add(it->>'code', it->>'name', coalesce((it->>'qty')::numeric, 0));
    else
      perform pos.stock_add(it->>'code', it->>'name', -coalesce((it->>'qty')::numeric, 0));
    end if;
  end loop;
  if coalesce(p_kind, 'sale') = 'sale' and coalesce(trim(p_party), '') <> '' then
    update pos.customers set balance = balance - v_total where name = trim(p_party);
  end if;
  if coalesce(p_kind, 'sale') = 'sale' and coalesce(p_refund, true) then
    insert into pos.cash_moves(kind, amount, note, ref, created_by)
    values ('return_cash', -v_total, nullif(trim(p_party), ''), 'R' || v_no, v_u.username);
  end if;
  return jsonb_build_object('ok', true, 'ref', v_no, 'total', v_total);
end $$;

create or replace function pos.list_returns(p_token text, p_limit int default 60)
returns jsonb language plpgsql security definer set search_path = pos, public as $$
declare v_u pos.users;
begin
  v_u := pos.who(p_token);
  if v_u.id is null then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  return jsonb_build_object('ok', true, 'returns', coalesce((
    select jsonb_agg(jsonb_build_object('ref', r.ref, 'kind', r.kind, 'invoice', r.invoice_no, 'party', r.party,
             'total', r.total, 'at', r.created_at, 'by', r.created_by,
             'items', coalesce((select jsonb_agg(jsonb_build_object('name', i.item_name, 'qty', i.qty, 'price', i.price))
                                from pos.return_items i where i.return_id = r.id), '[]'::jsonb))
           order by r.ref desc)
    from (select * from pos.returns order by ref desc limit coalesce(p_limit, 60)) r), '[]'::jsonb));
end $$;

-- cash and reports
create or replace function pos.add_expense(p_token text, p_amount numeric, p_note text)
returns jsonb language plpgsql security definer set search_path = pos, public as $$
declare v_u pos.users;
begin
  v_u := pos.who(p_token);
  if v_u.id is null then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  if p_amount is null or p_amount <= 0 then return jsonb_build_object('ok', false, 'error', 'bad_amount'); end if;
  insert into pos.cash_moves(kind, amount, note, created_by)
  values ('expense', -p_amount, nullif(trim(coalesce(p_note, '')), ''), v_u.username);
  return jsonb_build_object('ok', true);
end $$;

create or replace function pos.cash_summary(p_token text)
returns jsonb language plpgsql security definer set search_path = pos, public as $$
declare v_u pos.users; v_day date := (now() at time zone 'Africa/Cairo')::date;
begin
  v_u := pos.who(p_token);
  if v_u.id is null then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  return jsonb_build_object('ok', true,
    'today', coalesce((select sum(amount) from pos.cash_moves where (created_at at time zone 'Africa/Cairo')::date = v_day), 0),
    'all_time', coalesce((select sum(amount) from pos.cash_moves), 0),
    'moves', coalesce((
      select jsonb_agg(jsonb_build_object('kind', m.kind, 'amount', m.amount, 'note', m.note,
               'ref', m.ref, 'at', m.created_at, 'by', m.created_by) order by m.created_at desc)
      from (select * from pos.cash_moves order by created_at desc limit 100) m), '[]'::jsonb),
    'customer_debt', coalesce((select sum(balance) from pos.customers where balance > 0), 0),
    'supplier_debt', coalesce((select sum(balance) from pos.suppliers where balance > 0), 0));
end $$;

create or replace function pos.day_report(p_token text)
returns jsonb language plpgsql security definer set search_path = pos, public as $$
declare v_u pos.users; v_day date := (now() at time zone 'Africa/Cairo')::date;
begin
  v_u := pos.who(p_token);
  if v_u.id is null then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  return jsonb_build_object('ok', true, 'day', v_day,
    'sales_total', coalesce((select sum(total) from pos.sales where (created_at at time zone 'Africa/Cairo')::date = v_day), 0),
    'sales_count', coalesce((select count(*) from pos.sales where (created_at at time zone 'Africa/Cairo')::date = v_day), 0),
    'cash', coalesce((select sum(total) from pos.sales where payment = 'cash' and (created_at at time zone 'Africa/Cairo')::date = v_day), 0),
    'credit', coalesce((select sum(total) from pos.sales where payment = 'credit' and (created_at at time zone 'Africa/Cairo')::date = v_day), 0),
    'delivery', coalesce((select sum(total) from pos.deliveries where (created_at at time zone 'Africa/Cairo')::date = v_day), 0),
    'delivery_out', coalesce((select count(*) from pos.deliveries where status = 'out'), 0),
    'returns_total', coalesce((select sum(total) from pos.returns where (created_at at time zone 'Africa/Cairo')::date = v_day), 0),
    'purchases_total', coalesce((select sum(total) from pos.purchases where (created_at at time zone 'Africa/Cairo')::date = v_day), 0),
    'expenses', coalesce((select -sum(amount) from pos.cash_moves where kind = 'expense' and (created_at at time zone 'Africa/Cairo')::date = v_day), 0),
    'cash_in', coalesce((select sum(amount) from pos.cash_moves where amount > 0 and (created_at at time zone 'Africa/Cairo')::date = v_day), 0),
    'cash_out', coalesce((select -sum(amount) from pos.cash_moves where amount < 0 and (created_at at time zone 'Africa/Cairo')::date = v_day), 0),
    'top', coalesce((
      select jsonb_agg(jsonb_build_object('name', t.item_name, 'qty', t.qty, 'total', t.total))
      from (select i.item_name, sum(i.qty) qty, sum(i.total) total
              from pos.sale_items i join pos.sales s on s.id = i.sale_id
             where (s.created_at at time zone 'Africa/Cairo')::date = v_day
             group by i.item_name order by sum(i.total) desc limit 8) t), '[]'::jsonb),
    'stock_items', coalesce((select count(*) from pos.stock where qty > 0), 0));
end $$;

-- public wrappers
create or replace function public.pos_list_stock(p_token text, p_q text default null)
returns jsonb language sql security definer set search_path = pos, public as $$ select pos.list_stock(p_token, p_q); $$;
create or replace function public.pos_stock_check(p_token text, p_items jsonb)
returns jsonb language sql security definer set search_path = pos, public as $$ select pos.stock_check(p_token, p_items); $$;
create or replace function public.pos_list_suppliers(p_token text)
returns jsonb language sql security definer set search_path = pos, public as $$ select pos.list_suppliers(p_token); $$;
create or replace function public.pos_add_supplier(p_token text, p_name text, p_phone text)
returns jsonb language sql security definer set search_path = pos, public as $$ select pos.add_supplier(p_token, p_name, p_phone); $$;
create or replace function public.pos_pay_supplier(p_token text, p_name text, p_amount numeric, p_note text)
returns jsonb language sql security definer set search_path = pos, public as $$ select pos.pay_supplier(p_token, p_name, p_amount, p_note); $$;
create or replace function public.pos_save_purchase(p_token text, p_supplier text, p_discount numeric, p_paid numeric, p_items jsonb)
returns jsonb language sql security definer set search_path = pos, public as $$ select pos.save_purchase(p_token, p_supplier, p_discount, p_paid, p_items); $$;
create or replace function public.pos_list_purchases(p_token text, p_limit int default 60)
returns jsonb language sql security definer set search_path = pos, public as $$ select pos.list_purchases(p_token, p_limit); $$;
create or replace function public.pos_invoice_for_return(p_token text, p_invoice bigint)
returns jsonb language sql security definer set search_path = pos, public as $$ select pos.invoice_for_return(p_token, p_invoice); $$;
create or replace function public.pos_save_return(p_token text, p_kind text, p_invoice bigint, p_party text, p_items jsonb, p_refund boolean)
returns jsonb language sql security definer set search_path = pos, public as $$ select pos.save_return(p_token, p_kind, p_invoice, p_party, p_items, p_refund); $$;
create or replace function public.pos_list_returns(p_token text, p_limit int default 60)
returns jsonb language sql security definer set search_path = pos, public as $$ select pos.list_returns(p_token, p_limit); $$;
create or replace function public.pos_add_expense(p_token text, p_amount numeric, p_note text)
returns jsonb language sql security definer set search_path = pos, public as $$ select pos.add_expense(p_token, p_amount, p_note); $$;
create or replace function public.pos_cash_summary(p_token text)
returns jsonb language sql security definer set search_path = pos, public as $$ select pos.cash_summary(p_token); $$;
create or replace function public.pos_day_report(p_token text)
returns jsonb language sql security definer set search_path = pos, public as $$ select pos.day_report(p_token); $$;

grant execute on function public.pos_list_stock(text, text) to anon;
grant execute on function public.pos_stock_check(text, jsonb) to anon;
grant execute on function public.pos_list_suppliers(text) to anon;
grant execute on function public.pos_add_supplier(text, text, text) to anon;
grant execute on function public.pos_pay_supplier(text, text, numeric, text) to anon;
grant execute on function public.pos_save_purchase(text, text, numeric, numeric, jsonb) to anon;
grant execute on function public.pos_list_purchases(text, int) to anon;
grant execute on function public.pos_invoice_for_return(text, bigint) to anon;
grant execute on function public.pos_save_return(text, text, bigint, text, jsonb, boolean) to anon;
grant execute on function public.pos_list_returns(text, int) to anon;
grant execute on function public.pos_add_expense(text, numeric, text) to anon;
grant execute on function public.pos_cash_summary(text) to anon;
grant execute on function public.pos_day_report(text) to anon;
