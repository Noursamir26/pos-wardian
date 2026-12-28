-- pos schema: users, attempts, sessions, login with lockout
create schema if not exists pos;

create table if not exists pos.users (
  id uuid primary key default gen_random_uuid(),
  username text unique not null,
  display_name text not null,
  role text not null default 'admin',
  password_hash text not null,
  failed_count int not null default 0,
  locked_until timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists pos.attempts (
  id bigserial primary key,
  username text,
  ip text,
  ok boolean,
  at timestamptz not null default now()
);
create index if not exists attempts_ip_idx on pos.attempts (ip, at desc);
create index if not exists attempts_user_idx on pos.attempts (username, at desc);

create table if not exists pos.sessions (
  token text primary key,
  user_id uuid not null references pos.users(id) on delete cascade,
  ip text,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '12 hours'
);

create or replace function pos.client_ip() returns text
language sql stable as $$
  select coalesce(nullif(split_part(coalesce(current_setting('request.headers', true)::json->>'x-forwarded-for', ''), ',', 1), ''), 'unknown');
$$;

create or replace function pos.login(p_username text, p_password text)
returns jsonb
language plpgsql
security definer
set search_path = pos, extensions, public
as $$
declare
  v_ip text := pos.client_ip();
  v_user pos.users;
  v_ip_fails int;
  v_wait int;
  v_token text;
begin
  select count(*) into v_ip_fails from pos.attempts
   where ip = v_ip and ok = false and at > now() - interval '15 minutes';
  if v_ip_fails >= 12 then
    return jsonb_build_object('ok', false, 'error', 'try_later');
  end if;

  select * into v_user from pos.users
   where lower(username) = lower(trim(p_username)) and is_active;

  if v_user.id is null then
    insert into pos.attempts(username, ip, ok) values (lower(trim(p_username)), v_ip, false);
    return jsonb_build_object('ok', false, 'error', 'bad_credentials');
  end if;

  if v_user.locked_until is not null and v_user.locked_until > now() then
    v_wait := ceil(extract(epoch from (v_user.locked_until - now())));
    return jsonb_build_object('ok', false, 'error', 'locked', 'retry_after', v_wait);
  end if;

  if v_user.password_hash = extensions.crypt(p_password, v_user.password_hash) then
    update pos.users set failed_count = 0, locked_until = null where id = v_user.id;
    insert into pos.attempts(username, ip, ok) values (v_user.username, v_ip, true);
    v_token := encode(extensions.gen_random_bytes(32), 'hex');
    insert into pos.sessions(token, user_id, ip) values (v_token, v_user.id, v_ip);
    return jsonb_build_object('ok', true, 'token', v_token, 'name', v_user.display_name, 'role', v_user.role);
  end if;

  insert into pos.attempts(username, ip, ok) values (v_user.username, v_ip, false);
  update pos.users
     set failed_count = failed_count + 1,
         locked_until = case when failed_count + 1 >= 5 then now() + interval '10 minutes' else locked_until end
   where id = v_user.id;

  return jsonb_build_object('ok', false, 'error', 'bad_credentials');
end $$;

create or replace function pos.me(p_token text)
returns jsonb
language sql
security definer
set search_path = pos, public
as $$
  select jsonb_build_object('ok', true, 'name', u.display_name, 'role', u.role, 'username', u.username)
    from pos.sessions s join pos.users u on u.id = s.user_id
   where s.token = p_token and s.expires_at > now() and u.is_active;
$$;

create or replace function pos.unlock(p_token text, p_username text)
returns jsonb
language plpgsql
security definer
set search_path = pos, public
as $$
declare v_role text;
begin
  select u.role into v_role from pos.sessions s join pos.users u on u.id = s.user_id
   where s.token = p_token and s.expires_at > now();
  if v_role is null or v_role <> 'admin' then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;
  update pos.users set failed_count = 0, locked_until = null where lower(username) = lower(trim(p_username));
  delete from pos.attempts where ip = pos.client_ip() and ok = false;
  return jsonb_build_object('ok', true);
end $$;

revoke all on schema pos from anon, authenticated;
grant usage on schema pos to anon, authenticated;
grant execute on function pos.login(text, text) to anon, authenticated;
grant execute on function pos.me(text) to anon, authenticated;
grant execute on function pos.unlock(text, text) to authenticated;

revoke all on all tables in schema pos from anon, authenticated;
