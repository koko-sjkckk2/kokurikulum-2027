-- =====================================================================
--  一、二年级名单（证书自动读取对名字用）+ 插班生（2026-12-19）
--  可重复运行。名单资料（学生姓名）不放 repo，另外用 SQL 直接写进资料库。
-- =====================================================================

-- 1、2 年级学生（没有课外活动，只用来对证书上的名字；插班生也放这里）
create table if not exists kk_murid_rendah (
  no text primary key,              -- 学号（一年级没有学号：T1-班-序号）
  nama text not null,
  zh text not null default '',
  kelas text not null,              -- 2027 班级
  tahun int,
  j text not null default '',
  baru timestamptz                  -- 插班生加入时间（名单导入的 = null）
);
alter table kk_murid_rendah enable row level security;
revoke all on kk_murid_rendah from anon, authenticated;

-- kk_ahli：插班生加入时间（原本名单 = null）
alter table kk_ahli add column if not exists baru timestamptz;
-- 谁加的（登入 email）：全部老师可加，填错由加的老师自己或管理员删除（2026-12-19 用户定）
alter table kk_ahli add column if not exists baru_oleh text;
alter table kk_murid_rendah add column if not exists baru_oleh text;

-- 2026-12-23（QA 5）：没有学号的插班生编号 BARU001…；用序列，删除后也不会给下一位学生用回同一个编号
create sequence if not exists kk_baru_seq;
revoke all on sequence kk_baru_seq from public, anon, authenticated;
do $$
declare m bigint;
begin
  select max(substring(x from 5)::bigint) into m from (select no x from kk_ahli union select no from kk_murid_rendah) z where x ~ '^BARU\d+$';
  if m > (select case when is_called then last_value else 0 end from kk_baru_seq) then perform setval('kk_baru_seq', m); end if;
end $$;

-- 已登入点名系统、已认领名字的老师（或管理员）
create or replace function kk_guru_masuk() returns boolean
language sql stable security definer set search_path = public as $$
  select kk_admin() or exists (select 1 from kk_guru g where lower(g.email) = lower(coalesce(auth.jwt() ->> 'email', '')) and coalesce(g.email, '') <> '');
$$;
revoke execute on function kk_guru_masuk() from public, anon;
grant execute on function kk_guru_masuk() to authenticated;

-- ---------------------------------------------------------------------
--  插班生：每个团体的组别 + 系统建议（同年级、同班优先，再选人数最少的组）
-- ---------------------------------------------------------------------
create or replace function kk_baru_pilihan(p_kelas text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare t int := nullif(substring(p_kelas from '^\d'), '')::int; k text := upper(trim(p_kelas));
begin
  if not kk_tugas_boleh() then raise exception 'Sila log masuk dengan akaun MOE. 请用 MOE 帐号登入。'; end if;   -- 2026-12-20：同 Semak Tugas 规则
  return (select jsonb_agg(jsonb_build_object('id', u.id, 'kat', u.kat, 'zh', u.zh, 'bm', u.bm,
      'kumpulan', (select jsonb_agg(g order by (g->>'cadang')::boolean desc, (g->>'no')::int) from (
          select jsonb_build_object('id', q.id, 'no', q.no, 'guru', coalesce(q.guru, ''), 'label', coalesce(q.label, ''),
                   'jumlah', q.jumlah, 'tahun', q.tahun, 'kelas', q.kelas,
                   'cadang', q.id = (select q2.id from (
                       select kk.id, count(a.no) as n,
                              bool_or(a.tahun = t) as ada_t, bool_or(upper(a.kelas) = k) as ada_k
                       from kk_kumpulan kk left join kk_ahli a on a.kumpulan_id = kk.id
                       where kk.unit_id = u.id group by kk.id) q2
                     order by q2.ada_k is true desc, q2.ada_t is true desc, q2.n, q2.id limit 1)) g
          from (select kk.id, kk.no, kk.guru, kk.label, count(a.no) as jumlah,
                       string_agg(distinct a.tahun::text, '&' order by a.tahun::text) as tahun,
                       string_agg(distinct a.kelas, ' ' order by a.kelas) as kelas
                from kk_kumpulan kk left join kk_ahli a on a.kumpulan_id = kk.id
                where kk.unit_id = u.id group by kk.id, kk.no, kk.guru, kk.label) q) s))
    order by u.susunan, u.id) from kk_unit u);
end $$;

-- p = {no, nama, zh, kelas, j, kumpulan: [id, ...]}；一、二年级只加进 kk_murid_rendah
create or replace function kk_baru_tambah(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_no text := upper(trim(coalesce(p->>'no', ''))); v_nama text := upper(trim(coalesce(p->>'nama', '')));
  v_kelas text := upper(trim(coalesce(p->>'kelas', ''))); v_t int; kid int; u text; n int := 0;
  v_ic text := kk_ic_hash(p->>'ic');
  v_oleh text := lower(coalesce(auth.jwt() ->> 'email', ''));
begin
  if not kk_tugas_boleh() then raise exception 'Sila log masuk dengan akaun MOE. 请用 MOE 帐号登入。'; end if;   -- 2026-12-20：同 Semak Tugas 规则
  if v_nama = '' then raise exception 'Sila isi nama. 请填名字。'; end if;
  -- 2026-12-20（审计 S4）：学号只收字母、数字、-；名字不收 < > " ` \（会被放进网页）
  if v_no <> '' and v_no !~ '^[A-Z0-9-]{1,15}$' then raise exception 'No. murid hanya huruf, nombor dan - . 学号只能有字母、数字和 -。'; end if;
  if v_nama ~ '[<>"`\\]' or coalesce(p->>'zh', '') ~ '[<>"`\\]' then raise exception 'Nama tidak boleh ada < > " ` \\ . 名字不能有 < > " ` \\ 。'; end if;
  if v_kelas !~ '^[1-6][A-Z]$' then raise exception 'Kelas tidak sah (contoh 3B). 班级不正确（例：3B）。'; end if;
  v_t := substring(v_kelas from 1 for 1)::int;
  -- 2026-12-22：一定要填 IC（PASUKAN 家长同意书用 IC 找孩子）；只存指纹（ic.sql）
  if length(coalesce(kk_ic_norm(p->>'ic'), '')) < 6 or v_ic is null then raise exception 'Sila isi No. KP / MyKid murid. 请填学生的身份证号码。'; end if;
  if exists (select 1 from kk_ic where hash = v_ic) then raise exception 'No. KP ini sudah didaftarkan untuk murid lain. 这个身份证号码已经属于另一位学生。'; end if;
  if v_no = '' then
    v_no := nextval('kk_baru_seq')::text; v_no := 'BARU' || lpad(v_no, greatest(3, length(v_no)), '0');   -- 2026-12-23（QA 5）：编号永远不重用
  end if;
  if exists (select 1 from kk_ahli where no = v_no) or exists (select 1 from kk_murid_rendah where no = v_no) then
    raise exception 'No. murid % sudah ada. 学号 % 已经存在。', v_no, v_no;
  end if;
  if v_t <= 2 then
    insert into kk_murid_rendah (no, nama, zh, kelas, tahun, j, baru, baru_oleh)
    values (v_no, v_nama, coalesce(p->>'zh', ''), v_kelas, v_t, coalesce(p->>'j', ''), now(), v_oleh);
    insert into kk_ic (no, hash) values (v_no, v_ic) on conflict (no) do update set hash = excluded.hash, dikemaskini = now();
    return jsonb_build_object('ok', true, 'no', v_no, 'unit', 0);
  end if;
  for kid in select (jsonb_array_elements_text(coalesce(p->'kumpulan', '[]'::jsonb)))::int loop
    select unit_id into u from kk_kumpulan where id = kid;
    if u is null then raise exception 'Kumpulan % tidak dijumpai.', kid; end if;
    insert into kk_ahli (no, unit_id, kumpulan_id, nama, zh, kelas, tahun, j, baru, baru_oleh)
    values (v_no, u, kid, v_nama, coalesce(p->>'zh', ''), v_kelas, v_t, coalesce(p->>'j', ''), now(), v_oleh);
    n := n + 1;
  end loop;
  if n = 0 then raise exception 'Sila pilih sekurang-kurangnya satu aktiviti. 请至少选一个活动。'; end if;
  insert into kk_ic (no, hash) values (v_no, v_ic) on conflict (no) do update set hash = excluded.hash, dikemaskini = now();
  return jsonb_build_object('ok', true, 'no', v_no, 'unit', n);
end $$;

-- 已加入的插班生（最新在前）
create or replace function kk_baru_senarai() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare saya text := lower(coalesce(auth.jwt() ->> 'email', '')); adm boolean := kk_admin();
begin
  if not kk_tugas_boleh() then raise exception 'Sila log masuk dengan akaun MOE. 请用 MOE 帐号登入。'; end if;   -- 2026-12-20：同 Semak Tugas 规则
  return coalesce((select jsonb_agg(x order by x->>'masa' desc) from (
      select jsonb_build_object('no', a.no, 'nama', min(a.nama), 'zh', min(a.zh), 'kelas', min(a.kelas), 'j', min(a.j),
               'masa', to_char(max(a.baru) at time zone 'Asia/Kuala_Lumpur', 'YYYY-MM-DD HH24:MI'),
               'oleh', coalesce((select g.nama from kk_guru g where lower(g.email) = min(a.baru_oleh) limit 1), min(a.baru_oleh), ''),
               'padam', adm or min(a.baru_oleh) = saya, 'ic', exists (select 1 from kk_ic i where i.no = a.no),
               'aktiviti', jsonb_agg(jsonb_build_object('unit', a.unit_id, 'zh', u.zh, 'no', k.no, 'guru', coalesce(k.guru, '')) order by u.susunan)) x
      from kk_ahli a join kk_kumpulan k on k.id = a.kumpulan_id join kk_unit u on u.id = a.unit_id
      where a.baru is not null group by a.no
      union all
      select jsonb_build_object('no', r.no, 'nama', r.nama, 'zh', r.zh, 'kelas', r.kelas, 'j', r.j,
               'masa', to_char(r.baru at time zone 'Asia/Kuala_Lumpur', 'YYYY-MM-DD HH24:MI'), 'aktiviti', '[]'::jsonb,
               'oleh', coalesce((select g.nama from kk_guru g where lower(g.email) = r.baru_oleh limit 1), r.baru_oleh, ''),
               'padam', adm or r.baru_oleh = saya, 'ic', exists (select 1 from kk_ic i where i.no = r.no))
      from kk_murid_rendah r where r.baru is not null) s), '[]'::jsonb);
end $$;

-- 删除填错的插班生（只限插班生，原本名单删不到）
create or replace function kk_baru_padam(p_no text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare n int; m int; adm boolean := kk_admin(); saya text := lower(coalesce(auth.jwt() ->> 'email', ''));
begin
  if not kk_tugas_boleh() then raise exception 'Sila log masuk dengan akaun MOE. 请用 MOE 帐号登入。'; end if;   -- 2026-12-20：同 Semak Tugas 规则
  if not adm and (exists (select 1 from kk_ahli where no = p_no and baru is not null and coalesce(baru_oleh, '') <> saya)
               or exists (select 1 from kk_murid_rendah where no = p_no and baru is not null and coalesce(baru_oleh, '') <> saya)) then
    raise exception 'Hanya guru yang menambah atau pentadbir boleh padam. 只有加的老师或管理员可以删除。';
  end if;
  if exists (select 1 from kk_ahli where no = p_no and baru is not null) then
    -- 2026-12-23（QA 5）：点名人数减去这一位，并清掉缺席、PAJSK 目标
    update kk_sesi s set jumlah = greatest(s.jumlah - 1, 0),
        hadir = case when s.tiada_aktiviti or exists (select 1 from kk_hadir h where h.sesi_id = s.id and h.no = p_no
                       and h.sebab not in ('Wakil sekolah', 'Tugasan rasmi', 'Latihan pasukan sekolah')) then s.hadir else greatest(s.hadir - 1, 0) end
      from kk_ahli a where a.no = p_no and a.baru is not null and a.kumpulan_id = s.kumpulan_id and s.dihantar >= a.baru;
    delete from kk_hadir where no = p_no;
    delete from kk_sasaran where no = p_no;
  end if;
  delete from kk_ajk where no = p_no and kumpulan_id in (select kumpulan_id from kk_ahli where no = p_no and baru is not null);
  delete from kk_ahli where no = p_no and baru is not null; get diagnostics n = row_count;
  delete from kk_murid_rendah where no = p_no and baru is not null; get diagnostics m = row_count;
  if n + m = 0 then raise exception 'Bukan murid baru / tidak dijumpai. 找不到这位插班生。'; end if;
  delete from kk_ic where no = p_no;
  delete from kk_pasukan_ahli where no = p_no;
  return jsonb_build_object('ok', true);
end $$;

-- 2026-12-31：补插班生的身份证（代表队同意书用 IC 找孩子）。只存指纹。
--  还没有 → 任何老师都可以补；已经有 → 只有加的老师自己或管理员可以更正
create or replace function kk_baru_ic(p_no text, p_ic text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_ic text := kk_ic_hash(p_ic); saya text := lower(coalesce(auth.jwt() ->> 'email', '')); oleh text;
begin
  if not kk_tugas_boleh() then raise exception 'Sila log masuk dengan akaun MOE. 请用 MOE 帐号登入。'; end if;
  select coalesce(q.baru_oleh, '') into oleh from (
    select baru_oleh from kk_ahli where no = p_no and baru is not null
    union all select baru_oleh from kk_murid_rendah where no = p_no and baru is not null) q limit 1;
  if not found then raise exception 'Bukan murid baru / tidak dijumpai. 找不到这位插班生。'; end if;
  if length(coalesce(kk_ic_norm(p_ic), '')) < 6 or v_ic is null then raise exception 'Sila isi No. KP / MyKid murid. 请填学生的身份证号码。'; end if;
  if exists (select 1 from kk_ic where no = p_no) and not kk_admin() and oleh <> saya then
    raise exception 'No. KP sudah ada. Hanya guru yang menambah atau pentadbir boleh ubah. 已经有身份证号码，只有加的老师或管理员可以更正。';
  end if;
  if exists (select 1 from kk_ic where hash = v_ic and no <> p_no) then raise exception 'No. KP ini sudah didaftarkan untuk murid lain. 这个身份证号码已经属于另一位学生。'; end if;
  insert into kk_ic (no, hash) values (p_no, v_ic) on conflict (no) do update set hash = excluded.hash, dikemaskini = now();
  return jsonb_build_object('ok', true);
end $$;

revoke execute on function kk_baru_pilihan(text), kk_baru_tambah(jsonb), kk_baru_senarai(), kk_baru_padam(text), kk_baru_ic(text, text) from public, anon;
grant execute on function kk_baru_pilihan(text), kk_baru_tambah(jsonb), kk_baru_senarai(), kk_baru_padam(text), kk_baru_ic(text, text) to authenticated;
