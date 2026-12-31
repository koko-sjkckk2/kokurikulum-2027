-- =====================================================================
--  KK 2027 点名系统（Kehadiran）
--  可重复运行，不删资料。学生和老师名单另外用 SQL 载入（不放进 repo）。
--  老师用 Google（moe-dl）登入；第一次登入选自己的名字，之后 email ↔ 名字 固定。
-- =====================================================================

create table if not exists kk_unit (
  id text primary key,              -- 和 activities.id 一样：U1…U5、C1…C10、S1…S7
  kat text not null,                -- 制服团体 / 学会 / 运动与球类
  zh text not null,
  bm text not null,
  ketua text,                       -- 主任名字
  tanpa_kumpulan boolean not null default false,   -- 合唱团、管乐团：不分组，单位老师都可点名
  susunan int not null default 0
);

create table if not exists kk_guru (
  nama text primary key,
  email text unique,                -- 第一次 Google 登入后填上
  petang boolean not null default false,
  dituntut_pada timestamptz
);

create table if not exists kk_guru_unit (
  nama text not null references kk_guru(nama) on update cascade on delete cascade,
  unit_id text not null references kk_unit(id) on delete cascade,
  peranan text not null default 'guru',   -- ketua / penolong / guru
  primary key (nama, unit_id)
);

create table if not exists kk_kumpulan (
  id serial primary key,
  unit_id text not null references kk_unit(id) on delete cascade,
  no int not null,                  -- 0 = 不分组（全单位）
  guru text references kk_guru(nama) on update cascade on delete set null,
  label text not null default '',   -- 例如「Tahun 3」「Tahun 3–4」
  unique (unit_id, no)
);

create table if not exists kk_ahli (
  no text not null,                 -- 学号
  unit_id text not null references kk_unit(id) on delete cascade,
  kumpulan_id int not null references kk_kumpulan(id) on delete cascade,
  nama text not null,
  zh text not null default '',
  kelas text not null default '',   -- 2027 班级
  tahun int,
  j text not null default '',       -- L / P
  primary key (no, unit_id)
);
create index if not exists kk_ahli_kumpulan on kk_ahli (kumpulan_id);

create table if not exists kk_sesi (
  id serial primary key,
  kumpulan_id int not null references kk_kumpulan(id) on delete cascade,
  tarikh date not null,
  tiada_aktiviti boolean not null default false,  -- 公共假期 / 活动取消：不算进出席率
  jumlah int not null default 0,
  hadir int not null default 0,
  oleh_email text,
  oleh_nama text,
  dihantar timestamptz not null default now(),
  unique (kumpulan_id, tarikh)
);

create table if not exists kk_hadir (
  sesi_id int not null references kk_sesi(id) on delete cascade,
  no text not null,
  sebab text not null,
  primary key (sesi_id, no)
);

-- 点名 / 报告系统的管理员（Penyelaras、SU）：只管 KK 2027 点名和报告，**不能**动选填系统（admin.html）
create table if not exists kk_pentadbir (
  email text primary key,
  catatan text
);
alter table kk_pentadbir enable row level security;
revoke all on kk_pentadbir from anon, authenticated;

create or replace function kk_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select is_admin() or exists (select 1 from kk_pentadbir p where lower(p.email) = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;
revoke execute on function kk_admin() from public, anon;
grant execute on function kk_admin() to authenticated;

-- 资料只经由下面的函数读写；表本身不开放
do $$
declare t text;
begin
  foreach t in array array['kk_unit','kk_guru','kk_guru_unit','kk_kumpulan','kk_ahli','kk_sesi','kk_hadir'] loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on %I from anon, authenticated', t);
    execute format('drop policy if exists admin_all on %I', t);
    execute format('create policy admin_all on %I for all to authenticated using (kk_admin()) with check (kk_admin())', t);
    execute format('grant select, insert, update, delete on %I to authenticated', t);
  end loop;
end $$;
grant usage, select on sequence kk_kumpulan_id_seq, kk_sesi_id_seq to authenticated;

-- ---------------------------------------------------------------------
--  小工具
-- ---------------------------------------------------------------------
create or replace function kk_email() returns text
language sql stable as $$ select lower(coalesce(auth.jwt() ->> 'email', '')) $$;

create or replace function kk_nama_saya() returns text
language sql stable security definer set search_path = public as $$
  select nama from kk_guru where lower(email) = kk_email() and kk_email() <> '' limit 1;
$$;

-- ---------------------------------------------------------------------
--  行政 / 协调老师（2026-12-16）：全部老师都可登入；校长、副校长（kk_pemerhati）权限和 Penyelaras 一样（kk_admin）
-- ---------------------------------------------------------------------
insert into kk_guru (nama, petang) values
  ('CHING ZHI HANG', false), ('LOW CHIN YEE', false), ('WONG SIEW JING', false), ('HO SUET LIAN', false),
  ('SOH SHI PING', false), ('CHIONG SIE LEE', false),
  ('PHANG OI MEI', false), ('TEO HUEY YUAN', false), ('ANG CHIN YEE', false), ('CHUNG LEI HUI', false),
  ('DEE KA SIEW', true), ('NYAN LEE LING', true)
on conflict (nama) do nothing;

create table if not exists kk_pemerhati (
  nama text primary key references kk_guru(nama) on update cascade on delete cascade,
  jawatan text
);
alter table kk_pemerhati enable row level security;
revoke all on kk_pemerhati from anon, authenticated;
insert into kk_pemerhati (nama, jawatan) values
  ('PHANG OI MEI', 'GB'), ('TEO HUEY YUAN', 'PK 1'), ('ANG CHIN YEE', 'PK HEM'), ('CHUNG LEI HUI', 'P.PAGI'), ('DEE KA SIEW', 'PK PETANG'), ('NYAN LEE LING', 'P.PETANG')
on conflict (nama) do update set jawatan = excluded.jawatan;

-- 校长、副校长：认领名字后 = KK 管理员（和 Penyelaras、SU 一样，不能动选填系统）
create or replace function kk_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select is_admin()
    or exists (select 1 from kk_pentadbir p where lower(p.email) = lower(coalesce(auth.jwt() ->> 'email', '')))
    or exists (select 1 from kk_pemerhati m join kk_guru g on g.nama = m.nama
               where lower(g.email) = lower(coalesce(auth.jwt() ->> 'email', '')) and coalesce(auth.jwt() ->> 'email', '') <> '');
$$;

create or replace function kk_pemerhati_saya() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from kk_pemerhati p where p.nama = kk_nama_saya());
$$;
create or replace function kk_lihat() returns boolean
language sql stable security definer set search_path = public as $$
  select kk_admin() or kk_pemerhati_saya();
$$;

-- 可以点这个组吗？自己那组 / 该单位主任 / 不分组单位的老师 / 管理员
create or replace function kk_boleh(p_kumpulan int) returns boolean
language sql stable security definer set search_path = public as $$
  select kk_admin() or exists (
    select 1 from kk_kumpulan k
    where k.id = p_kumpulan and kk_nama_saya() is not null and (
      k.guru = kk_nama_saya()
      or exists (select 1 from kk_guru_unit gu where gu.unit_id = k.unit_id and gu.nama = kk_nama_saya()
                 and (gu.peranan = 'ketua' or k.guru is null))
    ));
$$;

-- 当周星期五 23:59（马来西亚时间）之后锁定
create or replace function kk_terkunci(p_tarikh date) returns boolean
language sql stable as $$
  select (now() at time zone 'Asia/Kuala_Lumpur')::date > (date_trunc('week', p_tarikh)::date + 4);
$$;

-- ---------------------------------------------------------------------
--  老师：我是谁、我的组
-- ---------------------------------------------------------------------
create or replace function kk_saya() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare me text := kk_nama_saya(); res jsonb;
begin
  if kk_email() = '' then
    return jsonb_build_object('login', false);
  end if;
  select coalesce(jsonb_agg(x order by x->>'susunan', (x->>'no')::int), '[]'::jsonb) into res from (
    select jsonb_build_object('id', k.id, 'unit', u.id, 'kat', u.kat, 'zh', u.zh, 'bm', u.bm, 'no', k.no,
             'label', k.label, 'lapor', k.lapor, 'guru', k.guru, 'susunan', lpad(u.susunan::text, 3, '0'),
             'jumlah', (select count(*) from kk_ahli a where a.kumpulan_id = k.id),
             'sendiri', k.guru = me or k.guru is null) as x
    from kk_kumpulan k join kk_unit u on u.id = k.unit_id
    where me is not null and kk_boleh(k.id)
      -- 2026-12-18：不分组的组（guru 为空，管乐/合唱）只给这团名单里的老师；以前管理员也会看到
      and (k.guru = me
           or (k.guru is null and exists (select 1 from kk_guru_unit gu where gu.unit_id = k.unit_id and gu.nama = me))
           or exists (select 1 from kk_guru_unit gu where gu.unit_id = k.unit_id and gu.nama = me and gu.peranan = 'ketua'))
  ) s;
  return jsonb_build_object('login', true, 'email', kk_email(), 'nama', me, 'admin', kk_admin(), 'lihat', kk_pemerhati_saya(), 'kumpulan', res,
    'ketua', (select coalesce(jsonb_agg(unit_id), '[]'::jsonb) from kk_guru_unit where nama = me and peranan = 'ketua'));
end $$;

-- 第一次登入：还没被认领的名字
-- 2026-12-23（QA 1）：只有 moe-dl 的 Google 帐号（或 admins 表）可以认领；校长、副校长（kk_pemerhati）的名字
-- 认领后 = 管理员，所以不能自己认领，由 GPK 在「老师帐号」设定 email（kk_set_email）
create or replace function kk_boleh_tuntut() returns boolean
language sql stable security definer set search_path = public as $$
  select is_admin() or (kk_email() like '%@moe-dl.edu.my' and coalesce(auth.jwt() -> 'app_metadata' ->> 'provider', '') = 'google');
$$;
revoke execute on function kk_boleh_tuntut() from public, anon, authenticated;

create or replace function kk_guru_belum() returns jsonb
language sql stable security definer set search_path = public as $$
  select case when not kk_boleh_tuntut() then '[]'::jsonb else
    coalesce((select jsonb_agg(g.nama order by g.nama) from kk_guru g where g.email is null
              and not exists (select 1 from kk_pemerhati p where p.nama = g.nama)), '[]'::jsonb) end;
$$;

create or replace function kk_tuntut(p_nama text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if kk_email() = '' then raise exception 'Sila log masuk dahulu. 请先登入。'; end if;
  if not kk_boleh_tuntut() then raise exception 'Hanya akaun MOE (moe-dl.edu.my). 只限 MOE 帐号，请用 moe-dl 帐号登入。'; end if;
  if exists (select 1 from kk_pemerhati where nama = p_nama) then raise exception 'Akaun pentadbir ditetapkan oleh GPK KK. 校长、副校长的帐号由 GPK KK 设定，请联络 GPK KK。'; end if;
  if kk_nama_saya() is not null then raise exception 'Akaun ini sudah dipadankan dengan %. 这个帐号已配对：%', kk_nama_saya(), kk_nama_saya(); end if;
  update kk_guru set email = kk_email(), dituntut_pada = now() where nama = p_nama and email is null;
  if not found then raise exception 'Nama ini sudah digunakan. Sila hubungi GPK KK. 这个名字已被使用，请联络 GPK KK。'; end if;
  return kk_saya();
end $$;

-- ---------------------------------------------------------------------
--  点名
-- ---------------------------------------------------------------------
create or replace function kk_senarai(p_kumpulan int, p_tarikh date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s kk_sesi; ab jsonb;
begin
  if not (kk_boleh(p_kumpulan) or kk_lihat()) then raise exception 'Tiada akses. 没有权限。'; end if;
  select * into s from kk_sesi where kumpulan_id = p_kumpulan and tarikh = p_tarikh;
  if s.id is not null then
    select coalesce(jsonb_object_agg(no, sebab), '{}'::jsonb) into ab from kk_hadir where sesi_id = s.id;
  end if;
  return jsonb_build_object(
    'ahli', (select coalesce(jsonb_agg(jsonb_build_object('no', no, 'nama', nama, 'zh', zh, 'kelas', kelas, 'j', j)
                                       order by tahun, kelas, j, nama), '[]'::jsonb)
             from kk_ahli where kumpulan_id = p_kumpulan),
    'sesi', case when s.id is null then null else jsonb_build_object(
              'tiada', s.tiada_aktiviti, 'tidak_hadir', ab, 'hadir', s.hadir, 'jumlah', s.jumlah,
              'oleh', s.oleh_nama, 'masa', to_char(s.dihantar at time zone 'Asia/Kuala_Lumpur', 'DD/MM HH24:MI')) end,
    'bukan_hari', not kk_hari_kk(p_tarikh) and not kk_admin(),
    'kunci', ((kk_terkunci(p_tarikh) or not kk_hari_kk(p_tarikh)) and not kk_admin()) or not kk_boleh(p_kumpulan), 'lihat', not kk_boleh(p_kumpulan));
end $$;

-- p_absen = {"学号": "Sakit / MC", ...}
-- 2026-12-31：只有 Takwim 里有活动的日期，老师才可以点名 / 交报告；其他日期只限管理员（kk_takwim 在 laporan.sql）
create or replace function kk_hari_kk(p_tarikh date) returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return exists (select 1 from kk_takwim where tarikh = p_tarikh and aktif);
end $$;
revoke execute on function kk_hari_kk(date) from public, anon;
grant execute on function kk_hari_kk(date) to authenticated;

create or replace function kk_hantar(p_kumpulan int, p_tarikh date, p_tiada boolean, p_absen jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare sid int; n int; nab int := 0; k text; v text;
  sebab_sah text[] := array['Sakit / MC','Cuti','Wakil sekolah','Tugasan rasmi','Latihan pasukan sekolah','Tanpa sebab'];
begin
  if not kk_boleh(p_kumpulan) then raise exception 'Tiada akses. 没有权限。'; end if;
  if p_tarikh > (now() at time zone 'Asia/Kuala_Lumpur')::date then raise exception 'Tarikh belum tiba. 日期还没到。'; end if;
  if kk_terkunci(p_tarikh) and not kk_admin() then
    raise exception 'Sudah dikunci (selepas Jumaat). Sila hubungi GPK KK. 已过星期五，已锁定，请联络 GPK KK。';
  end if;
  if not kk_hari_kk(p_tarikh) and not kk_admin() then
    raise exception 'Tiada aktiviti kokurikulum pada tarikh ini. Sila hubungi GPK KK. 这天没有课外活动，不能提交，请联络 GPK KK。';
  end if;
  select count(*) into n from kk_ahli where kumpulan_id = p_kumpulan;
  insert into kk_sesi (kumpulan_id, tarikh, tiada_aktiviti, jumlah, hadir, oleh_email, oleh_nama, dihantar)
  values (p_kumpulan, p_tarikh, coalesce(p_tiada, false), n, 0, kk_email(), coalesce(kk_nama_saya(), kk_email()), now())
  on conflict (kumpulan_id, tarikh) do update set tiada_aktiviti = excluded.tiada_aktiviti, jumlah = excluded.jumlah,
    oleh_email = excluded.oleh_email, oleh_nama = excluded.oleh_nama, dihantar = now()
  returning id into sid;
  delete from kk_hadir where sesi_id = sid;
  if not coalesce(p_tiada, false) then
    for k, v in select * from jsonb_each_text(coalesce(p_absen, '{}'::jsonb)) loop
      if not (v = any(sebab_sah)) then raise exception 'Sebab tidak sah: %', v; end if;
      if not exists (select 1 from kk_ahli where kumpulan_id = p_kumpulan and no = k) then continue; end if;
      insert into kk_hadir (sesi_id, no, sebab) values (sid, k, v);
      -- 2026-12-18：代表学校 / 公务 / 校队训练 算出席（不扣出席人数）
      if not (v = any(array['Wakil sekolah','Tugasan rasmi','Latihan pasukan sekolah'])) then nab := nab + 1; end if;
    end loop;
  end if;
  update kk_sesi set hadir = case when tiada_aktiviti then 0 else n - nab end where id = sid;
  return kk_senarai(p_kumpulan, p_tarikh);
end $$;

-- ---------------------------------------------------------------------
--  GPK KK：某天各组的点名情况（管理员看全部；主任看自己的单位）
-- ---------------------------------------------------------------------
create or replace function kk_ringkasan(p_tarikh date) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', k.id, 'unit', u.id, 'kat', u.kat, 'zh', u.zh, 'bm', u.bm, 'no', k.no, 'label', k.label, 'guru', k.guru,
      'jumlah', (select count(*) from kk_ahli a where a.kumpulan_id = k.id),
      'dihantar', s.id is not null, 'tiada', s.tiada_aktiviti, 'hadir', s.hadir, 'oleh', s.oleh_nama,
      'masa', to_char(s.dihantar at time zone 'Asia/Kuala_Lumpur', 'DD/MM HH24:MI'))
    order by u.susunan, k.no), '[]'::jsonb)
  from kk_kumpulan k join kk_unit u on u.id = k.unit_id
  left join kk_sesi s on s.kumpulan_id = k.id and s.tarikh = p_tarikh
  where kk_lihat() or exists (select 1 from kk_guru_unit gu where gu.unit_id = k.unit_id
                              and gu.nama = kk_nama_saya() and gu.peranan = 'ketua');
$$;

-- 管理员：老师帐号配对（清除 = p_email 留空）
create or replace function kk_set_email(p_nama text, p_email text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not kk_admin() then raise exception 'Hanya GPK KK. 只限管理员。'; end if;
  update kk_guru set email = nullif(lower(trim(p_email)), ''), dituntut_pada = case when nullif(trim(p_email), '') is null then null else now() end
  where nama = p_nama;
end $$;

create or replace function kk_guru_senarai() returns jsonb
language sql stable security definer set search_path = public as $$
  select case when not kk_admin() then '[]'::jsonb else coalesce(jsonb_agg(jsonb_build_object(
    'nama', nama, 'email', email, 'petang', petang,
    'masa', to_char(dituntut_pada at time zone 'Asia/Kuala_Lumpur', 'DD/MM HH24:MI')) order by nama), '[]'::jsonb) end
  from kk_guru;
$$;

-- 权限：先收回，再开放给登入的人（函数内部自己检查身份）
revoke execute on function kk_email(), kk_nama_saya(), kk_boleh(int), kk_terkunci(date), kk_saya(), kk_guru_belum(),
  kk_tuntut(text), kk_senarai(int, date), kk_hantar(int, date, boolean, jsonb), kk_ringkasan(date),
  kk_set_email(text, text), kk_guru_senarai(), kk_pemerhati_saya(), kk_lihat() from public, anon;
grant execute on function kk_saya(), kk_guru_belum(), kk_tuntut(text), kk_senarai(int, date),
  kk_hantar(int, date, boolean, jsonb), kk_ringkasan(date), kk_set_email(text, text), kk_guru_senarai(),
  kk_email(), kk_nama_saya(), kk_boleh(int), kk_terkunci(date), kk_pemerhati_saya(), kk_lihat() to authenticated;

-- 老师首页：我的各组在某天交了没有
create or replace function kk_status(p_tarikh date) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(s.kumpulan_id, jsonb_build_object('hadir', s.hadir, 'jumlah', s.jumlah, 'tiada', s.tiada_aktiviti,
           'oleh', s.oleh_nama, 'masa', to_char(s.dihantar at time zone 'Asia/Kuala_Lumpur', 'DD/MM HH24:MI'))), '{}'::jsonb)
  from kk_sesi s where s.tarikh = p_tarikh and kk_boleh(s.kumpulan_id);
$$;
revoke execute on function kk_status(date) from public, anon;
grant execute on function kk_status(date) to authenticated;
