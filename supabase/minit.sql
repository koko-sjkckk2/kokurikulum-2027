-- =====================================================================
--  会议记录 Minit Mesyuarat · PK07（2026-12-31 用户定）。可重复运行，不删资料。
--  · 每个团体一份，由 Ketua 填；管理员（kk_admin）全部看得到、可以改
--  · 一般老师：只看到自己团体的会议，自己签名（签了 = 出席）；看得到内容，看不到别人的签名
--  · 签名：第一次用手指画，之后按一下就用回同一个（kk_minit_tt）；每次会议另存一份，之后改签名不影响旧会议
--  · Ruj. Kami：kk_minit_unit.ruj（用户会给最新号码；还没有 → PDF 留空线）
--  · 不进每周备份（签名；备份文件夹全校老师都打得开）→ sandaran.sql。完成的 PDF 存在脚本帐号自己的 Drive，不分享
-- =====================================================================
create table if not exists kk_minit (
  id bigint generated always as identity primary key,
  unit_id text not null references kk_unit (id) on delete cascade,
  tahun int not null, bil int not null,
  tarikh date not null, mula time not null, tamat time not null, tempat text not null,
  pengerusi text not null default 'gpk' check (pengerusi in ('gpk', 'ketua')),
  kertas boolean not null default false,       -- true = 印出来手签（签名格留空）
  fokus jsonb not null default '[]'::jsonb,    -- [{t: 题目, i: 内容（一行一点）, a: Tindakan|Makluman, o: 给谁}]
  lalu text not null default '', bangkit text not null default '', lain text not null default '',
  edar boolean not null default false,         -- 有派印刷资料 → PK07/4
  status text not null default 'buka' check (status in ('buka', 'siap')),
  versi int not null default 1, fail text,     -- fail = Drive 的 PDF
  cipta date not null default (now() at time zone 'Asia/Kuala_Lumpur')::date,   -- 开会通知的日期
  oleh text not null default '', dikemas timestamptz not null default now(), siap_masa timestamptz,
  unique (unit_id, tahun, bil)
);
create table if not exists kk_minit_hadir (
  minit_id bigint not null references kk_minit (id) on delete cascade,
  nama text not null references kk_guru (nama) on update cascade on delete cascade,
  peranan text not null default 'guru', susunan int not null default 0,
  tt text, masa timestamptz, sebab text not null default '',
  primary key (minit_id, nama)
);
create table if not exists kk_minit_tt (nama text primary key references kk_guru (nama) on update cascade on delete cascade, tt text not null, masa timestamptz not null default now());
create table if not exists kk_minit_unit (unit_id text primary key references kk_unit (id) on delete cascade, ruj text not null);
alter table kk_minit enable row level security; alter table kk_minit_hadir enable row level security;
alter table kk_minit_tt enable row level security; alter table kk_minit_unit enable row level security;
revoke all on kk_minit, kk_minit_hadir, kk_minit_tt, kk_minit_unit from public, anon, authenticated;

create or replace function kk_minit_gpk() returns text language sql immutable as $$ select 'CHING ZHI HANG'::text $$;
create or replace function kk_minit_hari() returns date language sql stable as $$ select (now() at time zone 'Asia/Kuala_Lumpur')::date $$;

create or replace function kk_minit_ketua(p_unit text) returns boolean
language sql stable security definer set search_path = public as $$
  select kk_admin() or exists (select 1 from kk_guru_unit g where g.unit_id = p_unit and g.nama = kk_nama_saya() and g.peranan = 'ketua');
$$;

create or replace function kk_minit_ambil(p_id bigint, p_ketua boolean) returns kk_minit
language plpgsql stable security definer set search_path = public as $$
declare m kk_minit;
begin
  if not kk_tugas_boleh() then raise exception 'Sila log masuk dengan akaun MOE. 请用 MOE 帐号登入。'; end if;
  select * into m from kk_minit where id = p_id;
  if m.id is null or not (kk_minit_ketua(m.unit_id) or exists (select 1 from kk_minit_hadir h where h.minit_id = p_id and h.nama = kk_nama_saya())) then
    raise exception 'Tidak dijumpai. 找不到这个会议。'; end if;
  if p_ketua and not kk_minit_ketua(m.unit_id) then raise exception 'Hanya Ketua unit boleh mengubah. 只有 Ketua 可以改。'; end if;
  return m;
end $$;

-- 这个团体开会的人（GPK 主持时排第一）
create or replace function kk_minit_guru(p_unit text, p_pengerusi text) returns table (nama text, peranan text, susunan int)
language sql stable security definer set search_path = public as $$
  select k.nama, 'pengerusi', 0 from kk_guru k where p_pengerusi = 'gpk' and k.nama = kk_minit_gpk()
  union all
  select g.nama, g.peranan, (row_number() over (order by case g.peranan when 'ketua' then 1 when 'penolong' then 2 else 3 end, g.nama))::int
    from kk_guru_unit g where g.unit_id = p_unit and not (p_pengerusi = 'gpk' and g.nama = kk_minit_gpk());
$$;
-- 老师名单跟着团体更新（已签 / 已写原因的不动）
create or replace function kk_minit_segerak(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare m kk_minit;
begin
  select * into m from kk_minit where id = p_id;
  delete from kk_minit_hadir h where h.minit_id = p_id and h.nama not in (select g.nama from kk_minit_guru(m.unit_id, m.pengerusi) g)
    and (h.peranan = 'pengerusi' or (h.tt is null and h.sebab = ''));
  insert into kk_minit_hadir (minit_id, nama, peranan, susunan) select p_id, g.nama, g.peranan, g.susunan from kk_minit_guru(m.unit_id, m.pengerusi) g
    on conflict (minit_id, nama) do update set peranan = excluded.peranan, susunan = excluded.susunan;
end $$;

create or replace function kk_minit_buka(p_id bigint) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare m kk_minit := kk_minit_ambil(p_id, false); k boolean := kk_minit_ketua(m.unit_id); me text := kk_nama_saya(); u kk_unit;
begin
  select * into u from kk_unit where id = m.unit_id;
  return jsonb_build_object('id', m.id, 'unit', u.id, 'bm', u.bm, 'zh', u.zh, 'kat', u.kat, 'bil', m.bil, 'tahun', m.tahun, 'tarikh', m.tarikh, 'mula', to_char(m.mula, 'HH24:MI'), 'tamat', to_char(m.tamat, 'HH24:MI'),
    'tempat', m.tempat, 'pengerusi', m.pengerusi, 'kertas', m.kertas, 'fokus', m.fokus, 'lalu', m.lalu, 'bangkit', m.bangkit, 'lain', m.lain, 'edar', m.edar, 'status', m.status, 'versi', m.versi, 'cipta', m.cipta,
    'ruj', (select ruj from kk_minit_unit where unit_id = m.unit_id), 'ketua', k, 'saya', me, 'ada_fail', m.fail is not null, 'hari_ini', kk_minit_hari(),
    'padam', k and (is_admin() or (m.status = 'buka' and not exists (select 1 from kk_minit_hadir h where h.minit_id = p_id and h.tt is not null))),
    'ingat', (select tt from kk_minit_tt where nama = me),
    'hadir', coalesce((select jsonb_agg(jsonb_build_object('nama', h.nama, 'peranan', h.peranan, 'sah', h.tt is not null, 'sebab', h.sebab, 'tt', case when k or h.nama = me then h.tt end) order by h.susunan, h.nama)
                         from kk_minit_hadir h where h.minit_id = p_id), '[]'::jsonb));
end $$;

create or replace function kk_minit_senarai() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare me text := kk_nama_saya();
begin
  if not kk_tugas_boleh() then raise exception 'Sila log masuk dengan akaun MOE. 请用 MOE 帐号登入。'; end if;
  return jsonb_build_object('saya', me, 'admin', kk_admin(), 'hari_ini', kk_minit_hari(),
    'unit', coalesce((select jsonb_agg(jsonb_build_object('id', u.id, 'bm', u.bm, 'zh', u.zh, 'kat', u.kat, 'ketua', u.ketua,
               'bil', (select coalesce(max(bil), 0) from kk_minit m where m.unit_id = u.id and m.tahun = extract(year from kk_minit_hari())::int)) order by u.susunan)
               from kk_unit u where kk_minit_ketua(u.id)), '[]'::jsonb),
    'senarai', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'unit', m.unit_id, 'bm', u.bm, 'zh', u.zh, 'bil', m.bil, 'tahun', m.tahun, 'tarikh', m.tarikh, 'mula', to_char(m.mula, 'HH24:MI'),
               'tempat', m.tempat, 'status', m.status, 'kertas', m.kertas, 'ketua', kk_minit_ketua(m.unit_id),
               'sah', (select count(*) from kk_minit_hadir h where h.minit_id = m.id and h.tt is not null), 'jumlah', (select count(*) from kk_minit_hadir h where h.minit_id = m.id),
               'saya', (select case when h.tt is not null then 'sah' when h.sebab <> '' then 'tak' else 'belum' end from kk_minit_hadir h where h.minit_id = m.id and h.nama = me)) order by m.tarikh desc, m.mula desc, m.id desc)
               from kk_minit m join kk_unit u on u.id = m.unit_id
               where kk_minit_ketua(m.unit_id) or exists (select 1 from kk_minit_hadir h where h.minit_id = m.id and h.nama = me)), '[]'::jsonb));
end $$;

-- p = {id?, versi?, unit, tarikh, mula, tamat, tempat, pengerusi, kertas, fokus, lalu, bangkit, lain, edar}
create or replace function kk_minit_simpan(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_id bigint := nullif(p->>'id', '')::bigint; m kk_minit; v_unit text; d date; f jsonb := coalesce(p->'fokus', '[]'::jsonb); th int;
begin
  if not kk_tugas_boleh() then raise exception 'Sila log masuk dengan akaun MOE. 请用 MOE 帐号登入。'; end if;
  if v_id is not null then
    m := kk_minit_ambil(v_id, true); select * into m from kk_minit where id = v_id for update; v_unit := m.unit_id;
    if m.status = 'siap' then raise exception 'Minit sudah siap. Buka semula dahulu. 会议记录已完成，请先按「重新打开」。'; end if;
    if m.versi <> coalesce((p->>'versi')::int, -1) then raise exception 'Minit ini baru sahaja diubah oleh orang lain. Sila buka semula. 别人刚改过，请重新打开再改。'; end if;
  else
    v_unit := p->>'unit'; if not exists (select 1 from kk_unit where id = v_unit) or not kk_minit_ketua(v_unit) then raise exception 'Hanya Ketua unit boleh membuat minit. 只有 Ketua 可以开会议记录。'; end if;
  end if;
  if coalesce(p->>'tarikh', '') = '' or coalesce(p->>'mula', '') = '' or coalesce(p->>'tamat', '') = '' or trim(coalesce(p->>'tempat', '')) = '' then raise exception 'Sila isi tarikh, masa dan tempat. 请填日期、时间和地点。'; end if;
  d := (p->>'tarikh')::date; th := extract(year from d)::int;
  if (p->>'tamat')::time <= (p->>'mula')::time then raise exception 'Masa tamat mesti selepas masa mula. 结束时间要在开始时间之后。'; end if;
  if jsonb_typeof(f) <> 'array' or jsonb_array_length(f) not between 1 and 20 then raise exception 'Sila isi 1 hingga 20 fokus mesyuarat. 请填 1 到 20 个讨论题目。'; end if;
  if exists (select 1 from jsonb_array_elements(f) x where trim(coalesce(x->>'t', '')) = '' or length(x->>'t') > 120 or length(coalesce(x->>'i', '')) > 4000
       or coalesce(x->>'a', '') not in ('Tindakan', 'Makluman') or length(coalesce(x->>'o', '')) not between 1 and 80) then raise exception 'Fokus mesyuarat tidak lengkap. 讨论题目不完整。'; end if;
  if length(concat(p->>'lalu', p->>'bangkit', p->>'lain')) > 8000 or length(p->>'tempat') > 120 then raise exception 'Teks terlalu panjang. 文字太长。'; end if;
  if concat(p->>'tempat', p->>'lalu', p->>'bangkit', p->>'lain', f::text) ~ '[\u3400-\u9fff]' then raise exception 'Minit dalam Bahasa Melayu sahaja. 会议记录只写国文，请不要写中文。'; end if;
  f := (select jsonb_agg(jsonb_build_object('t', trim(x.v->>'t'), 'i', trim(coalesce(x.v->>'i', '')), 'a', x.v->>'a', 'o', trim(x.v->>'o')) order by x.n) from jsonb_array_elements(f) with ordinality x(v, n));
  if v_id is null then
    perform pg_advisory_xact_lock(hashtext('kk_minit' || v_unit));
    insert into kk_minit (unit_id, tahun, bil, tarikh, mula, tamat, tempat, fokus, oleh)
      values (v_unit, th, (select coalesce(max(bil), 0) + 1 from kk_minit where unit_id = v_unit and tahun = th), d, (p->>'mula')::time, (p->>'tamat')::time, trim(p->>'tempat'), f, coalesce(kk_nama_saya(), kk_email())) returning id into v_id;
  elsif th <> m.tahun then raise exception 'Tahun tidak boleh diubah. 不能改成另一年。';
  elsif d > kk_minit_hari() and exists (select 1 from kk_minit_hadir where minit_id = v_id and tt is not null) then raise exception 'Sudah ada tandatangan, tarikh tidak boleh ditunda. 已经有人签名，不能改去以后的日期。';
  end if;
  update kk_minit set tarikh = d, mula = (p->>'mula')::time, tamat = (p->>'tamat')::time, tempat = trim(p->>'tempat'), pengerusi = case when p->>'pengerusi' = 'ketua' then 'ketua' else 'gpk' end,
    kertas = coalesce((p->>'kertas')::boolean, false), fokus = f, lalu = trim(coalesce(p->>'lalu', '')), bangkit = trim(coalesce(p->>'bangkit', '')), lain = trim(coalesce(p->>'lain', '')),
    edar = coalesce((p->>'edar')::boolean, false), versi = versi + 1, dikemas = now() where id = v_id;
  perform kk_minit_segerak(v_id);
  return kk_minit_buka(v_id);
end $$;

-- 自己签名（只能签自己的）：p_tt = 新画的；空 = 用回上次的
create or replace function kk_minit_tanda(p_id bigint, p_tt text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare m kk_minit := kk_minit_ambil(p_id, false); me text := kk_nama_saya(); t text := p_tt;
begin
  if me is null or not exists (select 1 from kk_minit_hadir where minit_id = p_id and nama = me) then raise exception 'Nama anda tiada dalam senarai mesyuarat ini. 您不在这个会议的名单里。'; end if;
  perform 1 from kk_minit where id = p_id for update; select * into m from kk_minit where id = p_id;
  if m.status = 'siap' then raise exception 'Minit sudah siap. 会议记录已完成，不能再签。'; end if;
  if m.kertas then raise exception 'Mesyuarat ini guna tandatangan atas kertas. 这个会议用纸张签名。'; end if;
  if m.tarikh > kk_minit_hari() then raise exception 'Belum sampai hari mesyuarat. 还没到开会那天，不能先签。'; end if;
  if t is null then select tt into t from kk_minit_tt where nama = me;
  else
    if t !~ '^data:image/png;base64,[A-Za-z0-9+/]+=*$' or length(t) > 60000 then raise exception 'Tandatangan tidak sah. 签名不正确，请重画。'; end if;
    insert into kk_minit_tt (nama, tt) values (me, t) on conflict (nama) do update set tt = excluded.tt, masa = now();
  end if;
  if t is null then raise exception 'Sila tandatangan dahulu. 请先签名。'; end if;
  update kk_minit_hadir set tt = t, masa = now(), sebab = '' where minit_id = p_id and nama = me;
  return kk_minit_buka(p_id);
end $$;

-- Ketua 写没来的原因（空 = 取消）
create or replace function kk_minit_sebab(p_id bigint, p_nama text, p_sebab text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare m kk_minit := kk_minit_ambil(p_id, true);
begin
  if m.status = 'siap' then raise exception 'Minit sudah siap. Buka semula dahulu. 会议记录已完成，请先按「重新打开」。'; end if;
  if coalesce(p_sebab, '') not in ('', 'CRK', 'CS', 'TUGAS RASMI', 'KURSUS', 'LAIN-LAIN') then raise exception 'Sebab tidak sah. 原因不正确。'; end if;
  update kk_minit_hadir set sebab = coalesce(p_sebab, '') where minit_id = p_id and nama = p_nama and tt is null;
  if not found then raise exception 'Guru ini sudah tandatangan. 这位老师已经签名。'; end if;
  return kk_minit_buka(p_id);
end $$;

create or replace function kk_minit_siap(p_id bigint, p_versi int, p_siap boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare m kk_minit := kk_minit_ambil(p_id, true); x text;
begin
  select * into m from kk_minit where id = p_id for update;
  if m.versi <> p_versi then raise exception 'Minit ini baru sahaja diubah oleh orang lain. Sila buka semula. 别人刚改过，请重新打开再看一次。'; end if;
  if p_siap then
    if m.tarikh > kk_minit_hari() then raise exception 'Belum sampai hari mesyuarat. 还没到开会那天。'; end if;
    select string_agg(nama, ', ' order by susunan) into x from kk_minit_hadir where minit_id = p_id and tt is null and sebab = '';
    if x is not null and not m.kertas then raise exception 'Belum tandatangan / tiada sebab: %. 还没签名，也没写原因：%', x, x; end if;
  end if;
  update kk_minit set status = case when p_siap then 'siap' else 'buka' end, siap_masa = case when p_siap then now() end, versi = versi + 1, dikemas = now() where id = p_id;
  return kk_minit_buka(p_id);
end $$;

create or replace function kk_minit_padam(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare m kk_minit := kk_minit_ambil(p_id, true);
begin
  if not is_admin() and (m.status = 'siap' or exists (select 1 from kk_minit_hadir where minit_id = p_id and tt is not null)) then raise exception 'Sudah ada tandatangan, tidak boleh dipadam. 已经有人签名，不能删除。'; end if;
  delete from kk_minit where id = p_id;
end $$;

-- Apps Script 存 PDF 用：先问（p_fail 空）→ 回文件名和旧文件；存好再写回
create or replace function kk_minit_fail(p_id bigint, p_versi int, p_fail text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare m kk_minit := kk_minit_ambil(p_id, true); u text;
begin
  if m.status <> 'siap' or m.versi <> p_versi then raise exception 'Minit belum siap atau sudah diubah. 会议记录还没完成，或刚改过。'; end if;
  if p_fail is not null then update kk_minit set fail = p_fail where id = p_id; end if;
  select bm into u from kk_unit where id = m.unit_id;
  return jsonb_build_object('nama', 'MINIT ' || trim(regexp_replace(u, '\s*\(.*\)\s*', '')) || ' BIL ' || m.bil || '-' || m.tahun || ' (' || to_char(m.tarikh, 'YYYY-MM-DD') || ')', 'unit', trim(regexp_replace(u, '\s*\(.*\)\s*', '')), 'fail', m.fail);
end $$;

revoke execute on function kk_minit_gpk(), kk_minit_hari(), kk_minit_ketua(text), kk_minit_ambil(bigint, boolean), kk_minit_guru(text, text), kk_minit_segerak(bigint), kk_minit_buka(bigint), kk_minit_senarai(), kk_minit_simpan(jsonb),
  kk_minit_tanda(bigint, text), kk_minit_sebab(bigint, text, text), kk_minit_siap(bigint, int, boolean), kk_minit_padam(bigint), kk_minit_fail(bigint, int, text) from public, anon, authenticated;
grant execute on function kk_minit_buka(bigint), kk_minit_senarai(), kk_minit_simpan(jsonb), kk_minit_tanda(bigint, text), kk_minit_sebab(bigint, text, text),
  kk_minit_siap(bigint, int, boolean), kk_minit_padam(bigint), kk_minit_fail(bigint, int, text) to authenticated;
