-- drawer choice, shortages, shift close
alter table pos.cash_moves add column if not exists drawer text not null default 'main';
create table if not exists pos.shifts (
  id uuid primary key default gen_random_uuid(),
  day date not null,
  opened_at timestamptz not null default now(),
  closed_at timestamptz,
  sales_total numeric not null default 0,
  cash_total numeric not null default 0,
  credit_total numeric not null default 0,
  delivery_total numeric not null default 0,
  expenses numeric not null default 0,
  counted numeric,
  diff numeric,
  created_by text
);
revoke all on pos.shifts from anon, authenticated;

create or replace function pos.pay_supplier(p_token text, p_name text, p_amount numeric, p_note text, p_drawer text default 'main')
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
  insert into pos.cash_moves(kind, amount, note, ref, created_by, drawer)
  values ('supplier_pay', -p_amount, nullif(trim(coalesce(p_note, '')), ''), v_s.name, v_u.username,
          case when p_drawer = 'ext' then 'ext' else 'main' end);
  return jsonb_build_object('ok', true, 'balance', v_s.balance);
end $$;

create or replace function public.pos_pay_supplier(p_token text, p_name text, p_amount numeric, p_note text, p_drawer text default 'main')
returns jsonb language sql security definer set search_path = pos, public as $$
  select pos.pay_supplier(p_token, p_name, p_amount, p_note, p_drawer);
$$;
grant execute on function public.pos_pay_supplier(text, text, numeric, text, text) to anon;

create or replace function pos.cash_summary(p_token text)
returns jsonb language plpgsql security definer set search_path = pos, public as $$
declare v_u pos.users; v_day date := (now() at time zone 'Africa/Cairo')::date;
begin
  v_u := pos.who(p_token);
  if v_u.id is null then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  return jsonb_build_object('ok', true,
    'today', coalesce((select sum(amount) from pos.cash_moves where drawer = 'main' and (created_at at time zone 'Africa/Cairo')::date = v_day), 0),
    'all_time', coalesce((select sum(amount) from pos.cash_moves where drawer = 'main'), 0),
    'external', coalesce((select sum(amount) from pos.cash_moves where drawer = 'ext'), 0),
    'moves', coalesce((
      select jsonb_agg(jsonb_build_object('kind', m.kind, 'amount', m.amount, 'note', m.note, 'drawer', m.drawer,
               'ref', m.ref, 'at', m.created_at, 'by', m.created_by) order by m.created_at desc)
      from (select * from pos.cash_moves order by created_at desc limit 100) m), '[]'::jsonb),
    'customer_debt', coalesce((select sum(balance) from pos.customers where balance > 0), 0),
    'supplier_debt', coalesce((select sum(balance) from pos.suppliers where balance > 0), 0));
end $$;

create or replace function pos.list_shortages(p_token text)
returns jsonb language plpgsql security definer set search_path = pos, public as $$
declare v_u pos.users;
begin
  v_u := pos.who(p_token);
  if v_u.id is null then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  return jsonb_build_object('ok', true, 'items', coalesce((
    select jsonb_agg(jsonb_build_object('code', s.item_code, 'name', coalesce(s.item_name, s.item_code),
             'qty', s.qty, 'expiry', s.expiry) order by s.qty, s.item_name)
    from pos.stock s where s.qty <= 5), '[]'::jsonb));
end $$;
create or replace function public.pos_list_shortages(p_token text)
returns jsonb language sql security definer set search_path = pos, public as $$ select pos.list_shortages(p_token); $$;
grant execute on function public.pos_list_shortages(text) to anon;

create or replace function pos.close_shift(p_token text, p_counted numeric)
returns jsonb language plpgsql security definer set search_path = pos, public as $$
declare v_u pos.users; v_day date := (now() at time zone 'Africa/Cairo')::date;
  v_sales numeric; v_cash numeric; v_credit numeric; v_deliv numeric; v_exp numeric; v_cash_in numeric; v_diff numeric;
begin
  v_u := pos.who(p_token);
  if v_u.id is null then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  select coalesce(sum(total),0), coalesce(sum(total) filter (where payment = 'cash'),0),
         coalesce(sum(total) filter (where payment = 'credit'),0), coalesce(sum(total) filter (where payment = 'delivery'),0)
    into v_sales, v_cash, v_credit, v_deliv
    from pos.sales where (created_at at time zone 'Africa/Cairo')::date = v_day;
  select coalesce(-sum(amount),0) into v_exp from pos.cash_moves
    where kind = 'expense' and drawer = 'main' and (created_at at time zone 'Africa/Cairo')::date = v_day;
  select coalesce(sum(amount),0) into v_cash_in from pos.cash_moves
    where drawer = 'main' and (created_at at time zone 'Africa/Cairo')::date = v_day;
  v_diff := coalesce(p_counted, 0) - v_cash_in;
  insert into pos.shifts(day, closed_at, sales_total, cash_total, credit_total, delivery_total, expenses, counted, diff, created_by)
  values (v_day, now(), v_sales, v_cash, v_credit, v_deliv, v_exp, p_counted, v_diff, v_u.username);
  return jsonb_build_object('ok', true, 'sales', v_sales, 'cash', v_cash, 'credit', v_credit, 'delivery', v_deliv,
    'drawer_in', v_cash_in, 'counted', p_counted, 'diff', v_diff);
end $$;
create or replace function public.pos_close_shift(p_token text, p_counted numeric)
returns jsonb language sql security definer set search_path = pos, public as $$ select pos.close_shift(p_token, p_counted); $$;
grant execute on function public.pos_close_shift(text, numeric) to anon;

create or replace function pos.list_shifts(p_token text)
returns jsonb language plpgsql security definer set search_path = pos, public as $$
declare v_u pos.users;
begin
  v_u := pos.who(p_token);
  if v_u.id is null then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  return jsonb_build_object('ok', true, 'shifts', coalesce((
    select jsonb_agg(jsonb_build_object('day', s.day, 'closed_at', s.closed_at, 'sales', s.sales_total,
             'counted', s.counted, 'diff', s.diff, 'by', s.created_by) order by s.closed_at desc)
    from (select * from pos.shifts order by closed_at desc limit 30) s), '[]'::jsonb));
end $$;
create or replace function public.pos_list_shifts(p_token text)
returns jsonb language sql security definer set search_path = pos, public as $$ select pos.list_shifts(p_token); $$;
grant execute on function public.pos_list_shifts(text) to anon;
