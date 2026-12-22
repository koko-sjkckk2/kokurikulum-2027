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

-- ---------------------------------------------------------------------
--  PASUKAN SEKOLAH 家长同意书：家长输入孩子 IC → 只回这支队伍里的这一位（2026-12-22 用户定）
--  错 5 次锁 10 分钟（按 IP；自己的计数，不影响选填系统 lookup_failures 的 20 次）
-- ---------------------------------------------------------------------
create table if not exists kk_ic_gagal (
  ip text not null,
  at timestamptz not null default now()
);
create index if not exists kk_ic_gagal_ip_at_idx on kk_ic_gagal (ip, at);
alter table kk_ic_gagal enable row level security;
revoke all on kk_ic_gagal from public, anon, authenticated;

-- 凭证：找到孩子后发给家长页，提交时 Apps Script 用它核对（只对这支队伍 + 这位学生；猜不到）
create or replace function kk_ic_tanda(p_kod text, p_no text) returns text
language sql stable security definer set search_path = public as $$
  select left(encode(sha256(convert_to((select hash from kk_rahsia where nama = 'ic_garam') || '|tanda|' || p_kod || '|' || p_no, 'UTF8')), 'hex'), 32);
$$;
revoke execute on function kk_ic_tanda(text, text) from public, anon, authenticated;

create or replace function kk_pasukan_cari_ic(p_kod text, p_ic text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare v_id bigint; h text := kk_ic_hash(p_ic); m jsonb;
begin
  if (select count(*) from kk_ic_gagal where ip = client_ip() and at > now() - interval '10 minutes') >= 5 then
    return jsonb_build_object('ok', false, 'kunci', true, 'msg', 'Terlalu banyak cubaan, sila cuba lagi selepas 10 minit. 输入错误太多次，请 10 分钟后再试。');
  end if;
  if h is null then
    return jsonb_build_object('ok', false, 'msg', 'Sila isi No. KP / MyKid anak. 请填孩子的身份证号码。');
  end if;
  select id into v_id from kk_pasukan where kod = p_kod and length(p_kod) >= 10;
  if v_id is not null then
    select jsonb_build_object('no', a.no, 'nama', a.nama, 'zh', a.zh, 'kelas', a.kelas, 'j', a.j) into m
    from kk_pasukan_ahli a join kk_ic i on i.no = a.no
    where a.pasukan_id = v_id and i.hash = h
    limit 1;
  end if;
  if m is null then
    delete from kk_ic_gagal where at < now() - interval '1 day';
    insert into kk_ic_gagal (ip) values (client_ip());
    return jsonb_build_object('ok', false, 'msg', 'Tiada dalam senarai pasukan ini. Sila semak No. KP / MyKid anak. 这支队伍没有这位学生，请检查孩子的身份证号码。');
  end if;
  return jsonb_build_object('ok', true, 'murid', m, 'tanda', kk_ic_tanda(p_kod, m->>'no'));
end $$;

-- Apps Script 收同意书时核对凭证 + 表格里的孩子 IC（证书印的就是这个）（不计错误次数：大家的提交都从 Google 同一来源来，不能被乱交的人锁住）
drop function if exists kk_pasukan_sah(text, text, text);
create or replace function kk_pasukan_sah(p_kod text, p_no text, p_tanda text, p_mic text) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((
    select jsonb_build_object('ok', true, 'murid', jsonb_build_object('no', a.no, 'nama', a.nama, 'zh', a.zh, 'kelas', a.kelas, 'j', a.j))
    from kk_pasukan p join kk_pasukan_ahli a on a.pasukan_id = p.id
    where p.kod = p_kod and length(p_kod) >= 10 and a.no = p_no
      and coalesce(p_tanda, '') <> '' and p_tanda = kk_ic_tanda(p_kod, p_no)
      and exists (select 1 from kk_ic i where i.no = a.no and i.hash = kk_ic_hash(p_mic))
    limit 1), jsonb_build_object('ok', false));
$$;

revoke execute on function kk_pasukan_cari_ic(text, text), kk_pasukan_sah(text, text, text, text) from public;
grant execute on function kk_pasukan_cari_ic(text, text), kk_pasukan_sah(text, text, text, text) to anon, authenticated;

select 'ic ok' as status;
