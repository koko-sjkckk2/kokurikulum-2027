-- =====================================================================
--  KK 2027 Laporan Aktiviti + OPR（模块四）
--  可重复运行。先运行 kehadiran.sql。
--  一份报告 = 同一单位、同一「lapor」（同年级的各组合一份；圣约翰、乒乓、管乐、合唱整个单位一份）、同一天
--  PDF / 照片 / OPR 由 Apps Script（apps-script/Laporan.gs）产生，存进 Drive，再把档案编号写回来
-- =====================================================================

-- ---------------------------------------------------------------------
--  Takwim 2027（星期三）：来源 Google Sheet「RANCANGAN TAHUNAN KOKURIKULUM 2027」→ Takwim 2027
-- ---------------------------------------------------------------------
create table if not exists kk_takwim (
  tarikh date primary key,
  minggu text,               -- M1…M31；空白 = 没有活动
  minggu_sekolah int,
  slot1 text,                -- 7.10–8.10：运动与球类
  slot2 text,                -- 8.10–9.10：学会 / 制服团体 轮流
  aktif boolean not null default true,
  catatan text
);
alter table kk_takwim enable row level security;
revoke all on kk_takwim from anon, authenticated;
grant select on kk_takwim to authenticated;
drop policy if exists baca on kk_takwim;
create policy baca on kk_takwim for select to authenticated using (true);
drop policy if exists admin_all on kk_takwim;
create policy admin_all on kk_takwim for all to authenticated using (kk_admin()) with check (kk_admin());

insert into kk_takwim (tarikh, minggu, minggu_sekolah, slot1, slot2, aktif, catatan) values
('2027-01-27','M1',4,'运动与球类','学会',true,'Aktiviti kokurikulum bermula'),
('2027-02-03',null,5,null,null,false,'Sambutan Tahun Baharu Cina'),
('2027-02-10',null,6,null,null,false,'CUTI TAHUN BAHARU CINA (CUTI TAMBAHAN KPM)'),
('2027-02-17','M2',7,'运动与球类','制服团体',true,null),
('2027-02-24',null,8,null,null,false,'TOV Tahun 4 (BC)'),
('2027-03-03','M3',9,'运动与球类','学会',true,null),
('2027-03-10',null,null,null,null,false,'CUTI PENGGAL 1 (6.3–14.3.2027)'),
('2027-03-17','M4',10,'运动与球类','制服团体',true,null),
('2027-03-24','M5',11,'运动与球类','学会',true,null),
('2027-03-31','M6',12,'运动与球类','制服团体',true,null),
('2027-04-07','M7',13,'运动与球类','学会',true,null),
('2027-04-14',null,14,null,null,false,'Acara Padang Sukan Tahunan'),
('2027-04-21',null,15,null,null,false,'Raptai Hari Sukan'),
('2027-04-28','M8',16,'运动与球类','制服团体',true,null),
('2027-05-05','M9',17,'运动与球类','学会',true,'Pentaksiran Sumatif 1'),
('2027-05-12','M10',18,'运动与球类','制服团体',true,null),
('2027-05-19',null,19,null,null,false,'CUTI HARI RAYA HAJI (CUTI TAMBAHAN KPM)'),
('2027-05-26',null,null,null,null,false,'CUTI PERTENGAHAN TAHUN'),
('2027-06-02',null,null,null,null,false,'CUTI PERTENGAHAN TAHUN'),
('2027-06-09',null,20,null,null,false,'Sambutan Hari Ibu Bapa & Mesyuarat Kokurikulum 2'),
('2027-06-16',null,21,null,null,false,'Minggu Bahasa Melayu'),
('2027-06-23','M11',22,'运动与球类','学会',true,null),
('2027-06-30','M12',23,'运动与球类','制服团体',true,null),
('2027-07-07','M13',24,'运动与球类','学会',true,null),
('2027-07-14','M14',25,'运动与球类','制服团体',true,null),
('2027-07-21','M15',26,'运动与球类','学会',true,null),
('2027-07-28','M16',27,'运动与球类','制服团体',true,null),
('2027-08-04','M17',28,'运动与球类','学会',true,null),
('2027-08-11','M18',29,'运动与球类','制服团体',true,null),
('2027-08-18','M19',30,'运动与球类','学会',true,'Percubaan MPT4'),
('2027-08-25','M20',31,'运动与球类','制服团体',true,null),
('2027-09-01',null,null,null,null,false,'CUTI PENGGAL 2'),
('2027-09-08','M21',32,'运动与球类','学会',true,null),
('2027-09-15','M22',33,'运动与球类','制服团体',true,null),
('2027-09-22','M23',34,'运动与球类','学会',true,null),
('2027-09-29','M24',35,'运动与球类','制服团体',true,null),
('2027-10-06','M25',36,'运动与球类','学会',true,'MPT4'),
('2027-10-13','M26',37,'运动与球类','制服团体',true,'Pentaksiran Sumatif 2'),
('2027-10-20',null,38,null,null,false,'Hari Sukan Negara'),
('2027-10-27',null,39,null,null,false,'CUTI DEEPAVALI'),
('2027-11-03','M27',40,'运动与球类','学会',true,null),
('2027-11-10','M28',41,'运动与球类','制服团体',true,null),
('2027-11-17','M29',42,'运动与球类','学会',true,null),
('2027-11-24','M30',43,'运动与球类','制服团体',true,null),
('2027-12-01','M31',44,'运动与球类','学会',true,null)
on conflict (tarikh) do update set minggu=excluded.minggu, minggu_sekolah=excluded.minggu_sekolah, slot1=excluded.slot1, slot2=excluded.slot2, aktif=excluded.aktif, catatan=excluded.catatan;

-- ---------------------------------------------------------------------
--  报告分组：同单位同年级的组合一份
-- ---------------------------------------------------------------------
alter table kk_kumpulan add column if not exists lapor text;
update kk_kumpulan k set lapor = case
    when k.unit_id in ('U4', 'S2') or u.tanpa_kumpulan then 'Semua'   -- 圣约翰、乒乓（平均分）、管乐、合唱
    else k.label end
  from kk_unit u where u.id = k.unit_id and k.lapor is distinct from case
    when k.unit_id in ('U4', 'S2') or u.tanpa_kumpulan then 'Semua' else k.label end;

create table if not exists kk_laporan (
  id serial primary key,
  unit_id text not null references kk_unit(id) on delete cascade,
  lapor text not null,
  tarikh date not null,
  minggu text,
  tajuk text not null default '',
  objektif text not null default '',
  langkah jsonb not null default '[]'::jsonb,      -- [set induksi, langkah 1, langkah 2, penutup]
  pikebm text not null default '',
  sivik_nilai text not null default '',
  sivik_elemen text not null default '',
  refleksi text not null default '',
  impak int,                                       -- x / y ahli mencapai objektif
  foto jsonb not null default '[]'::jsonb,         -- Drive file id × 4
  fail jsonb not null default '{}'::jsonb,         -- {pdf, opr_pdf, opr_png, folder_laporan, folder_foto, folder_opr}
  status text not null default 'draf',             -- draf / dihantar
  oleh_email text,
  oleh_nama text,
  dikemas timestamptz not null default now(),
  dihantar timestamptz,
  unique (unit_id, lapor, tarikh)
);
alter table kk_laporan enable row level security;
revoke all on kk_laporan from anon, authenticated;
grant select, insert, update, delete on kk_laporan to authenticated;
drop policy if exists admin_all on kk_laporan;
create policy admin_all on kk_laporan for all to authenticated using (kk_admin()) with check (kk_admin());
grant usage, select on sequence kk_laporan_id_seq to authenticated;

-- 某天某单位在哪个时段（null = 这天没有安排）
create or replace function kk_masa(p_kat text, p_tarikh date) returns text
language sql stable security definer set search_path = public as $$
  select case when t.slot1 = p_kat then '7.10 – 8.10 pagi'
              when t.slot2 = p_kat then '8.10 – 9.10 pagi' end
  from kk_takwim t where t.tarikh = p_tarikh and t.aktif;
$$;

-- ---------------------------------------------------------------------
--  打开报告：自动带出单位、日期、周次、时间、年级、老师、出席人数
-- ---------------------------------------------------------------------
create or replace function kk_laporan_buka(p_kumpulan int, p_tarikh date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare k kk_kumpulan; u kk_unit; t kk_takwim; l kk_laporan; ids int[];
begin
  if not (kk_boleh(p_kumpulan) or kk_lihat()) then raise exception 'Tiada akses. 没有权限。'; end if;
  select * into k from kk_kumpulan where id = p_kumpulan;
  select * into u from kk_unit where id = k.unit_id;
  select * into t from kk_takwim where tarikh = p_tarikh;
  select * into l from kk_laporan where unit_id = k.unit_id and lapor = k.lapor and tarikh = p_tarikh;
  select array_agg(id order by no) into ids from kk_kumpulan where unit_id = k.unit_id and lapor = k.lapor;
  return jsonb_build_object(
    'id', l.id, 'unit', u.id, 'kat', u.kat, 'zh', u.zh, 'bm', u.bm, 'lapor', k.lapor, 'tarikh', p_tarikh,
    'minggu', t.minggu, 'aktif', coalesce(t.aktif, false), 'catatan', t.catatan, 'masa', kk_masa(u.kat, p_tarikh),
    'tahun', (select string_agg(distinct a.tahun::text, ' & ' order by a.tahun::text) from kk_ahli a where a.kumpulan_id = any(ids)),
    'guru', coalesce((select jsonb_agg(g order by o) from (
               select k2.guru g, k2.no o from kk_kumpulan k2 where k2.id = any(ids) and k2.guru is not null
               union all
               select gu.nama, 100 + case gu.peranan when 'ketua' then 0 when 'penolong' then 1 else 2 end
                 from kk_guru_unit gu where gu.unit_id = u.id and u.tanpa_kumpulan) s), '[]'::jsonb),
    'kumpulan', (select jsonb_agg(jsonb_build_object('id', k2.id, 'no', k2.no, 'guru', k2.guru,
                   'jumlah', (select count(*) from kk_ahli a where a.kumpulan_id = k2.id),
                   'dihantar', s.id is not null, 'tiada', s.tiada_aktiviti, 'hadir', s.hadir) order by k2.no)
                 from kk_kumpulan k2 left join kk_sesi s on s.kumpulan_id = k2.id and s.tarikh = p_tarikh
                 where k2.id = any(ids)),
    'hadir', (select coalesce(sum(s.hadir), 0) from kk_sesi s where s.kumpulan_id = any(ids) and s.tarikh = p_tarikh and not s.tiada_aktiviti),
    'jumlah', (select count(*) from kk_ahli a where a.kumpulan_id = any(ids)),
    'laporan', case when l.id is null then null else to_jsonb(l) - 'oleh_email' end,
    'bukan_hari', not kk_hari_kk(p_tarikh) and not kk_admin(),
    'kunci', ((kk_terkunci(p_tarikh) or not kk_hari_kk(p_tarikh)) and not kk_admin()) or not kk_boleh(p_kumpulan),
    'lihat', not kk_boleh(p_kumpulan),
    'saya', coalesce(kk_nama_saya(), kk_email()));
end $$;

-- 保存文字（草稿）。p = {tajuk, objektif, langkah[4], pikebm, sivik_nilai, sivik_elemen, refleksi, impak}
create or replace function kk_laporan_simpan(p_kumpulan int, p_tarikh date, p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare k kk_kumpulan;
begin
  if not kk_boleh(p_kumpulan) then raise exception 'Tiada akses. 没有权限。'; end if;
  if p_tarikh > (now() at time zone 'Asia/Kuala_Lumpur')::date then raise exception 'Tarikh belum tiba. 日期还没到。'; end if;
  if kk_terkunci(p_tarikh) and not kk_admin() then
    raise exception 'Sudah dikunci (selepas Jumaat). Sila hubungi GPK KK. 已过星期五，已锁定，请联络 GPK KK。';
  end if;
  if not kk_hari_kk(p_tarikh) and not kk_admin() then
    raise exception 'Tiada aktiviti kokurikulum pada tarikh ini. Sila hubungi GPK KK. 这天没有课外活动，不能提交，请联络 GPK KK。';
  end if;
  select * into k from kk_kumpulan where id = p_kumpulan;
  insert into kk_laporan as l (unit_id, lapor, tarikh, minggu, tajuk, objektif, langkah, pikebm, sivik_nilai, sivik_elemen, refleksi, impak,
                          oleh_email, oleh_nama, dikemas)
  values (k.unit_id, k.lapor, p_tarikh, (select minggu from kk_takwim where tarikh = p_tarikh),
          coalesce(p->>'tajuk', ''), coalesce(p->>'objektif', ''), coalesce(p->'langkah', '[]'::jsonb), coalesce(p->>'pikebm', ''),
          coalesce(p->>'sivik_nilai', ''), coalesce(p->>'sivik_elemen', ''), coalesce(p->>'refleksi', ''), nullif(p->>'impak', '')::int,
          kk_email(), coalesce(kk_nama_saya(), kk_giliran(k.unit_id, k.lapor, p_tarikh), kk_email()), now())
  on conflict (unit_id, lapor, tarikh) do update set
    tajuk = excluded.tajuk, objektif = excluded.objektif, langkah = excluded.langkah, pikebm = excluded.pikebm,
    sivik_nilai = excluded.sivik_nilai, sivik_elemen = excluded.sivik_elemen, refleksi = excluded.refleksi, impak = excluded.impak,
    oleh_email = excluded.oleh_email,
    -- 管理员（没有老师名字）代改：保留原本写的老师名字，PDF「Disediakan oleh」不出现电邮
    oleh_nama = case when kk_nama_saya() is null and l.oleh_nama not like '%@%' then l.oleh_nama else excluded.oleh_nama end,
    dikemas = now();
  return kk_laporan_buka(p_kumpulan, p_tarikh);
end $$;

-- Apps Script 产生档案后（用老师自己的登入身份）写回档案编号
create or replace function kk_laporan_fail(p_kumpulan int, p_tarikh date, p_foto jsonb, p_fail jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare k kk_kumpulan;
begin
  if not kk_boleh(p_kumpulan) then raise exception 'Tiada akses. 没有权限。'; end if;
  select * into k from kk_kumpulan where id = p_kumpulan;
  update kk_laporan set foto = coalesce(p_foto, foto), fail = coalesce(p_fail, fail), status = 'dihantar',
    dihantar = now(), oleh_email = kk_email(),
    oleh_nama = coalesce(kk_nama_saya(), case when oleh_nama not like '%@%' then oleh_nama end, kk_giliran(k.unit_id, k.lapor, p_tarikh), kk_email())
  where unit_id = k.unit_id and lapor = k.lapor and tarikh = p_tarikh;
  if not found then raise exception 'Laporan belum disimpan. 报告还没保存。'; end if;
  return kk_laporan_buka(p_kumpulan, p_tarikh);
end $$;

-- 首页：这天的 Takwim + 我的各组点名 / 报告状态
create or replace function kk_rumah(p_tarikh date) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'takwim', (select to_jsonb(t) from kk_takwim t where t.tarikh = p_tarikh),
    'seterus', (select min(t.tarikh) from kk_takwim t where t.aktif and t.tarikh > p_tarikh),
    'sesi', coalesce((select jsonb_object_agg(s.kumpulan_id, jsonb_build_object('hadir', s.hadir, 'jumlah', s.jumlah, 'tiada', s.tiada_aktiviti,
               'oleh', s.oleh_nama, 'masa', to_char(s.dihantar at time zone 'Asia/Kuala_Lumpur', 'DD/MM HH24:MI')))
             from kk_sesi s where s.tarikh = p_tarikh and kk_boleh(s.kumpulan_id)), '{}'::jsonb),
    'laporan', coalesce((select jsonb_object_agg(k.id, jsonb_build_object('status', l.status, 'oleh', l.oleh_nama,
               'masa', to_char(coalesce(l.dihantar, l.dikemas) at time zone 'Asia/Kuala_Lumpur', 'DD/MM HH24:MI')))
             from kk_kumpulan k join kk_laporan l on l.unit_id = k.unit_id and l.lapor = k.lapor and l.tarikh = p_tarikh
             where kk_boleh(k.id)), '{}'::jsonb));
$$;

-- GPK KK / 主任：这天各单位各年级的报告状态
create or replace function kk_ringkasan_laporan(p_tarikh date) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('unit', x.unit_id, 'kat', u.kat, 'zh', u.zh, 'bm', u.bm, 'lapor', x.lapor,
      'jadual', kk_masa(u.kat, p_tarikh) is not null, 'status', l.status, 'oleh', l.oleh_nama, 'fail', l.fail,
      'masa', to_char(coalesce(l.dihantar, l.dikemas) at time zone 'Asia/Kuala_Lumpur', 'DD/MM HH24:MI'))
    order by u.susunan, x.lapor), '[]'::jsonb)
  from (select distinct unit_id, lapor from kk_kumpulan) x
  join kk_unit u on u.id = x.unit_id
  left join kk_laporan l on l.unit_id = x.unit_id and l.lapor = x.lapor and l.tarikh = p_tarikh
  where kk_lihat() or exists (select 1 from kk_guru_unit gu where gu.unit_id = x.unit_id
                              and gu.nama = kk_nama_saya() and gu.peranan = 'ketua');
$$;

revoke execute on function kk_masa(text, date), kk_laporan_buka(int, date), kk_laporan_simpan(int, date, jsonb),
  kk_laporan_fail(int, date, jsonb, jsonb), kk_rumah(date), kk_ringkasan_laporan(date) from public, anon;
grant execute on function kk_masa(text, date), kk_laporan_buka(int, date), kk_laporan_simpan(int, date, jsonb),
  kk_laporan_fail(int, date, jsonb, jsonb), kk_rumah(date), kk_ringkasan_laporan(date) to authenticated;

select (select count(*) from kk_takwim) takwim, (select count(distinct (unit_id, lapor)) from kk_kumpulan) laporan_per_minggu;

-- =====================================================================
--  轮值：同单位同年级的老师按「这单位的第几次活动」轮流写报告（2026-12-16）
-- =====================================================================
-- 轮值名单：分组单位 = 各组老师（按组别）；不分组单位（管乐、合唱）= 全部老师（含主任）
create or replace function kk_giliran_senarai(p_unit text, p_lapor text) returns text[]
language sql stable security definer set search_path = public as $$
  select case when u.tanpa_kumpulan then
      (select array_agg(gu.nama order by case gu.peranan when 'ketua' then 0 when 'penolong' then 1 else 2 end, gu.nama)
         from kk_guru_unit gu where gu.unit_id = u.id)
    else
      (select array_agg(k.guru order by k.no) from kk_kumpulan k
         where k.unit_id = u.id and k.lapor = p_lapor and k.guru is not null)
    end
  from kk_unit u where u.id = p_unit;
$$;

-- 这一天轮到谁（不在 Takwim 的日子，例如测试，就当第一次）
-- 2026-12-18：不分组单位（管乐 U5、合唱 C10）老师自己安排谁写 → 不轮值，传回全部名字（用 ' · ' 隔开），谁写都算
create or replace function kk_giliran(p_unit text, p_lapor text, p_tarikh date) returns text
language sql stable security definer set search_path = public as $$
  with s as (select kk_giliran_senarai(p_unit, p_lapor) a),
       n as (select count(*) c from kk_takwim t, kk_unit u
             where u.id = p_unit and t.aktif and t.tarikh < p_tarikh and u.kat in (t.slot1, t.slot2))
  select case when (select tanpa_kumpulan from kk_unit where id = p_unit) then array_to_string(s.a, ' · ')
              else s.a[(n.c % greatest(cardinality(s.a), 1)) + 1] end
  from s, n where cardinality(s.a) > 0;
$$;

-- 我是不是这一天的轮值（不分组单位：名单里任何一位都是）
create or replace function kk_giliran_ok(p_unit text, p_lapor text, p_tarikh date) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(kk_nama_saya() = any(string_to_array(kk_giliran(p_unit, p_lapor, p_tarikh), ' · ')), false);
$$;

-- 我整年的轮值
create or replace function kk_giliran_saya() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('tarikh', t.tarikh, 'minggu', t.minggu, 'unit', x.unit_id, 'zh', u.zh, 'bm', u.bm, 'lapor', x.lapor,
           'status', l.status) order by t.tarikh, u.susunan), '[]'::jsonb)
  from (select distinct k.unit_id, k.lapor from kk_kumpulan k
        where kk_nama_saya() = any(kk_giliran_senarai(k.unit_id, k.lapor))) x
  join kk_unit u on u.id = x.unit_id
  join kk_takwim t on t.aktif and u.kat in (t.slot1, t.slot2)
  left join kk_laporan l on l.unit_id = x.unit_id and l.lapor = x.lapor and l.tarikh = t.tarikh
  where kk_giliran_ok(x.unit_id, x.lapor, t.tarikh);
$$;

-- 首页：加上每组的报告轮值
create or replace function kk_rumah(p_tarikh date) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'takwim', (select to_jsonb(t) from kk_takwim t where t.tarikh = p_tarikh),
    'seterus', (select min(t.tarikh) from kk_takwim t where t.aktif and t.tarikh > p_tarikh),
    'sesi', coalesce((select jsonb_object_agg(s.kumpulan_id, jsonb_build_object('hadir', s.hadir, 'jumlah', s.jumlah, 'tiada', s.tiada_aktiviti,
               'oleh', s.oleh_nama, 'masa', to_char(s.dihantar at time zone 'Asia/Kuala_Lumpur', 'DD/MM HH24:MI')))
             from kk_sesi s where s.tarikh = p_tarikh and kk_boleh(s.kumpulan_id)), '{}'::jsonb),
    'laporan', coalesce((select jsonb_object_agg(k.id, jsonb_build_object('status', l.status, 'oleh', l.oleh_nama,
               'giliran', g.nama, 'saya', kk_giliran_ok(k.unit_id, k.lapor, p_tarikh),
               'masa', to_char(coalesce(l.dihantar, l.dikemas) at time zone 'Asia/Kuala_Lumpur', 'DD/MM HH24:MI')))
             from kk_kumpulan k
             cross join lateral (select kk_giliran(k.unit_id, k.lapor, p_tarikh) nama) g
             left join kk_laporan l on l.unit_id = k.unit_id and l.lapor = k.lapor and l.tarikh = p_tarikh
             where kk_boleh(k.id)), '{}'::jsonb));
$$;

-- 报告页：加上轮值
create or replace function kk_laporan_buka2(p_kumpulan int, p_tarikh date) returns jsonb
language sql stable security definer set search_path = public as $$
  select kk_laporan_buka(p_kumpulan, p_tarikh) || jsonb_build_object(
    'giliran', kk_giliran(k.unit_id, k.lapor, p_tarikh),
    'giliran_saya', kk_giliran_ok(k.unit_id, k.lapor, p_tarikh))
  from kk_kumpulan k where k.id = p_kumpulan;
$$;

-- 总览：加上轮值
create or replace function kk_ringkasan_laporan(p_tarikh date) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('unit', x.unit_id, 'kat', u.kat, 'zh', u.zh, 'bm', u.bm, 'lapor', x.lapor,
      'jadual', kk_masa(u.kat, p_tarikh) is not null, 'status', l.status, 'oleh', l.oleh_nama, 'fail', l.fail,
      'giliran', kk_giliran(x.unit_id, x.lapor, p_tarikh),
      'kid', (select min(k.id) from kk_kumpulan k where k.unit_id = x.unit_id and k.lapor = x.lapor),
      'masa', to_char(coalesce(l.dihantar, l.dikemas) at time zone 'Asia/Kuala_Lumpur', 'DD/MM HH24:MI'))
    order by u.susunan, x.lapor), '[]'::jsonb)
  from (select distinct unit_id, lapor from kk_kumpulan) x
  join kk_unit u on u.id = x.unit_id
  left join kk_laporan l on l.unit_id = x.unit_id and l.lapor = x.lapor and l.tarikh = p_tarikh
  where kk_lihat() or exists (select 1 from kk_guru_unit gu where gu.unit_id = x.unit_id
                              and gu.nama = kk_nama_saya() and gu.peranan = 'ketua');
$$;

-- GPK KK：全年轮值表（导出用）
create or replace function kk_giliran_jadual() returns jsonb
language sql stable security definer set search_path = public as $$
  select case when not kk_admin() then '[]'::jsonb else coalesce(jsonb_agg(jsonb_build_object(
      'tarikh', t.tarikh, 'minggu', t.minggu, 'kat', u.kat, 'zh', u.zh, 'bm', u.bm, 'lapor', x.lapor,
      'giliran', kk_giliran(x.unit_id, x.lapor, t.tarikh)) order by t.tarikh, u.susunan, x.lapor), '[]'::jsonb) end
  from (select distinct unit_id, lapor from kk_kumpulan) x
  join kk_unit u on u.id = x.unit_id
  join kk_takwim t on t.aktif and u.kat in (t.slot1, t.slot2);
$$;

revoke execute on function kk_giliran_senarai(text, text), kk_giliran(text, text, date), kk_giliran_ok(text, text, date), kk_giliran_saya(),
  kk_laporan_buka2(int, date), kk_giliran_jadual() from public, anon;
grant execute on function kk_giliran_senarai(text, text), kk_giliran(text, text, date), kk_giliran_ok(text, text, date), kk_giliran_saya(),
  kk_laporan_buka2(int, date), kk_giliran_jadual() to authenticated;

-- 2026-12-17：以前管理员提交的报告「Disediakan oleh」是电邮 → 改成轮值老师名字
update kk_laporan set oleh_nama = kk_giliran(unit_id, lapor, tarikh)
where oleh_nama like '%@%' and kk_giliran(unit_id, lapor, tarikh) is not null;
