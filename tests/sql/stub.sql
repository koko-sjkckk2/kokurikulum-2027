-- 本机测试用：模拟 Supabase 的角色与 auth.jwt()（不放进线上）
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin; end if;
end $$;
create schema if not exists auth;
create or replace function auth.jwt() returns jsonb language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(auth.jwt() ->> 'sub', '')::uuid $$;
create or replace function auth.role() returns text language sql stable as $$ select auth.jwt() ->> 'role' $$;
grant usage on schema auth to anon, authenticated;
grant execute on all functions in schema auth to anon, authenticated;
-- 测试身份：select tt_as('email') / tt_as(null) = 匿名
create or replace function tt_as(p_email text, p_provider text default 'google') returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', case when p_email is null then '{"role":"anon"}'
    else json_build_object('role', 'authenticated', 'email', p_email, 'app_metadata', json_build_object('provider', p_provider))::text end, false);
end $$;
