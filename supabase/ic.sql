-- =====================================================================
--  学生 IC 指纹（2026-12-22）。可重复运行，不删资料。
--  用途：PASUKAN SEKOLAH 家长同意书，家长输入孩子 IC 找到孩子。
--  不存 IC 本身：kk_ic.hash = sha256(盐 + ':' + 正规化 IC) 的前 16 个字符；盐在 kk_rahsia（nama = 'ic_garam'），任何人都读不到。
--  IC 资料从学校总表算好指纹后另外导入，不放 repo。
-- =====================================================================

create table if not exists kk_ic (
  no   text primary key,            -- 学号（一年级 T1-班-序号）
  hash text not null,
  dikemaskini timestamptz not null default now()
);
create index if not exists kk_ic_hash_idx on kk_ic (hash);
alter table kk_ic enable row level security;
revoke all on kk_ic from public, anon, authenticated;

-- 正规化：只留英文字母和数字，转大写（190411-10-0023 → 190411100023；护照照样）
create or replace function kk_ic_norm(p text) returns text
language sql immutable as $$
  select nullif(upper(regexp_replace(coalesce(p, ''), '[^0-9A-Za-z]', '', 'g')), '');
$$;

create or replace function kk_ic_hash(p text) returns text
language sql stable security definer set search_path = public as $$
  select case when kk_ic_norm(p) is null then null else
    left(encode(sha256(convert_to((select hash from kk_rahsia where nama = 'ic_garam') || ':' || kk_ic_norm(p), 'UTF8')), 'hex'), 16) end;
$$;

revoke execute on function kk_ic_hash(text) from public, anon, authenticated;

select 'ic ok' as status;
