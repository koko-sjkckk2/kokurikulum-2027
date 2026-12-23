-- =====================================================================
--  Sasaran PAJSK 2027（2026-12-23）：每位 4–6 年级学生在每个团体的目标
--  老师在 hadir/?m=sasaran 填：目标比赛、级别、名次；职位直接用 AJK 页（kk_ajk），没有 = AHLI AKTIF
--  截止：第一次课外活动 / Mesyuarat Agung 27/01/2027（和选 AJK 同一天）
--  kk_pajsk_tov：只存 2026 年 TOV 的标记（hijau 已稳拿 A / kuning 差 0–5 分 / merah 差 5 分以上），不存分数
--  可重复运行。
-- =====================================================================

create table if not exists kk_pajsk_tov (
  no text primary key,
  tanda text not null check (tanda in ('hijau', 'kuning', 'merah'))
);
create table if not exists kk_sasaran (
  no text not null,
  unit_id text not null,
  pertandingan text not null check (char_length(pertandingan) between 1 and 120),
  peringkat text not null,
  pencapaian text not null,
  oleh text, masa timestamptz not null default now(),
  primary key (no, unit_id)
);
alter table kk_pajsk_tov enable row level security;
alter table kk_sasaran enable row level security;
revoke all on kk_pajsk_tov, kk_sasaran from anon, authenticated;

create or replace function kk_sasaran_tarikh() returns date language sql immutable as $$ select date '2027-01-27' $$;
create or replace function kk_sasaran_peringkat() returns text[] language sql immutable as $$
  select array['SEKOLAH', 'ZON', 'DAERAH', 'NEGERI', 'KEBANGSAAN', 'ANTARABANGSA'] $$;
create or replace function kk_sasaran_pencapaian() returns text[] language sql immutable as $$
  select array['JOHAN', 'NAIB JOHAN', 'KETIGA', 'KEEMPAT', 'KELIMA', 'SAGUHATI'] $$;

-- AJK 职位 → PAJSK 格式（2026 Excel 的选项）
create or replace function kk_sasaran_jawatan(p_jawatan text) returns text language sql immutable as $$
  select case p_jawatan
    when 'PENGERUSI' then 'PENGERUSI' when 'N. PENGERUSI' then 'NAIB PENGERUSI'
    when 'SETIAUSAHA' then 'SETIAUSAHA' when 'P. SETIAUSAHA' then 'PENOLONG SETIAUSAHA'
    when 'BENDAHARI' then 'BENDAHARI' when 'P. BENDAHARI' then 'PENOLONG BENDAHARI'
    else case when p_jawatan like 'AJK %' then 'AHLI JAWATANKUASA' else 'AHLI AKTIF' end end $$;

-- 打开一组
create or replace function kk_sasaran_buka(p_kumpulan int) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare k kk_kumpulan; u kk_unit;
begin
  if not (kk_boleh(p_kumpulan) or kk_lihat()) then raise exception 'Tiada akses. 没有权限。'; end if;
  select * into k from kk_kumpulan where id = p_kumpulan;
  select * into u from kk_unit where id = k.unit_id;
  return jsonb_build_object(
    'id', k.id, 'unit', u.id, 'kat', u.kat, 'zh', u.zh, 'bm', u.bm, 'no', k.no, 'label', k.label, 'guru', k.guru,
    'tarikh', kk_sasaran_tarikh(), 'peringkat', to_jsonb(kk_sasaran_peringkat()), 'pencapaian', to_jsonb(kk_sasaran_pencapaian()),
    'boleh', kk_boleh(p_kumpulan),
    'ahli', coalesce((select jsonb_agg(jsonb_build_object('no', a.no, 'nama', a.nama, 'zh', a.zh, 'kelas', a.kelas, 'tahun', a.tahun,
                        'jawatan', kk_sasaran_jawatan(j.jawatan),
                        'tanda', case when a.tahun >= 5 then t.tanda end,
                        'p', s.pertandingan, 'pr', s.peringkat, 'pc', s.pencapaian) order by a.kelas, a.nama)
                      from kk_ahli a
                      left join kk_ajk j on j.kumpulan_id = a.kumpulan_id and j.no = a.no
                      left join kk_pajsk_tov t on t.no = a.no
                      left join kk_sasaran s on s.no = a.no and s.unit_id = k.unit_id
                      where a.kumpulan_id = k.id and a.tahun >= 4), '[]'::jsonb));
end $$;

-- 保存：p = [{"no":…, "p":比赛, "pr":级别, "pc":名次}]；三个都空 = 删除那一位
create or replace function kk_sasaran_simpan(p_kumpulan int, p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare x jsonb; v_no text; v_p text; v_pr text; v_pc text; v_unit text; v_oleh text;
begin
  if not kk_boleh(p_kumpulan) then raise exception 'Tiada akses. 没有权限。'; end if;
  if jsonb_typeof(p) <> 'array' then raise exception 'Data tidak sah. 资料不对。'; end if;
  select unit_id into v_unit from kk_kumpulan where id = p_kumpulan;
  v_oleh := coalesce(kk_nama_saya(), kk_email());
  for x in select * from jsonb_array_elements(p) loop
    v_no := x ->> 'no';
    v_p := nullif(regexp_replace(trim(coalesce(x ->> 'p', '')), '\s+', ' ', 'g'), '');
    v_pr := nullif(upper(trim(coalesce(x ->> 'pr', ''))), '');
    v_pc := nullif(upper(trim(coalesce(x ->> 'pc', ''))), '');
    if not exists (select 1 from kk_ahli where kumpulan_id = p_kumpulan and no = v_no and tahun >= 4) then
      raise exception 'Murid bukan ahli kumpulan ini. 学生不在这一组。';
    end if;
    if v_p is null and v_pr is null and v_pc is null then
      delete from kk_sasaran where no = v_no and unit_id = v_unit; continue;
    end if;
    if v_p is null or v_pr is null or v_pc is null then
      raise exception 'Lengkapkan pertandingan, peringkat dan pencapaian. 比赛、级别、名次三项都要填。';
    end if;
    if char_length(v_p) > 120 or v_p ~ '[<>"`\\]' then raise exception 'Nama pertandingan tidak sah. 比赛名称不对。'; end if;
    if not (v_pr = any(kk_sasaran_peringkat())) then raise exception 'Peringkat tidak sah. 级别不对。'; end if;
    if not (v_pc = any(kk_sasaran_pencapaian())) then raise exception 'Pencapaian tidak sah. 名次不对。'; end if;
    insert into kk_sasaran (no, unit_id, pertandingan, peringkat, pencapaian, oleh, masa)
    values (v_no, v_unit, v_p, v_pr, v_pc, v_oleh, now())
    on conflict (no, unit_id) do update set pertandingan = excluded.pertandingan, peringkat = excluded.peringkat,
      pencapaian = excluded.pencapaian, oleh = excluded.oleh, masa = now();
  end loop;
  return kk_sasaran_buka(p_kumpulan);
end $$;

-- 总览：每组几位已填（看得到的组同 AJK）；管理员多「全校」统计
create or replace function kk_sasaran_ringkasan() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'tarikh', kk_sasaran_tarikh(),
    'kumpulan', coalesce((select jsonb_agg(jsonb_build_object('id', k.id, 'unit', u.id, 'kat', u.kat, 'zh', u.zh, 'bm', u.bm, 'no', k.no,
        'label', k.label, 'guru', k.guru,
        'jumlah', (select count(*) from kk_ahli a where a.kumpulan_id = k.id and a.tahun >= 4),
        'isi', (select count(*) from kk_ahli a join kk_sasaran s on s.no = a.no and s.unit_id = k.unit_id where a.kumpulan_id = k.id and a.tahun >= 4))
      order by u.susunan, k.no)
      from kk_kumpulan k join kk_unit u on u.id = k.unit_id
      where exists (select 1 from kk_ahli a where a.kumpulan_id = k.id and a.tahun >= 4)
        and (kk_lihat() or exists (select 1 from kk_guru_unit gu where gu.unit_id = k.unit_id and gu.nama = kk_nama_saya() and gu.peranan = 'ketua')
             or k.guru = kk_nama_saya()
             or (k.guru is null and exists (select 1 from kk_guru_unit gu where gu.unit_id = k.unit_id and gu.nama = kk_nama_saya())))), '[]'::jsonb),
    'sekolah', case when kk_lihat() then (
      select jsonb_build_object(
        't4', count(*) filter (where m.tahun = 4), 't5', count(*) filter (where m.tahun = 5), 't6', count(*) filter (where m.tahun = 6),
        'hijau', count(*) filter (where t.tanda = 'hijau'), 'kuning', count(*) filter (where t.tanda = 'kuning'),
        'merah', count(*) filter (where t.tanda = 'merah'),
        'kuning_naik', count(*) filter (where t.tanda = 'kuning' and exists (
            select 1 from kk_sasaran s where s.no = m.no and s.peringkat <> 'SEKOLAH')))
      from (select no, min(tahun) tahun from kk_ahli where tahun >= 4 group by no) m
      left join kk_pajsk_tov t on t.no = m.no) end);
$$;

-- 管理员下载 Excel：全部 4–6 年级 × 团体（没填的也列出）
create or replace function kk_sasaran_eksport() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not kk_lihat() then raise exception 'Tiada akses. 没有权限。'; end if;
  return coalesce((select jsonb_agg(jsonb_build_array(a.tahun, u.kat, u.bm, a.kelas, a.nama, a.zh, a.j,
           kk_sasaran_jawatan(j.jawatan), s.pertandingan, s.peringkat, s.pencapaian) order by a.tahun, u.susunan, a.kelas, a.nama)
    from kk_ahli a join kk_kumpulan k on k.id = a.kumpulan_id join kk_unit u on u.id = k.unit_id
    left join kk_ajk j on j.kumpulan_id = a.kumpulan_id and j.no = a.no
    left join kk_sasaran s on s.no = a.no and s.unit_id = k.unit_id
    where a.tahun >= 4), '[]'::jsonb);
end $$;

revoke execute on function kk_sasaran_tarikh(), kk_sasaran_peringkat(), kk_sasaran_pencapaian(), kk_sasaran_jawatan(text),
  kk_sasaran_buka(int), kk_sasaran_simpan(int, jsonb), kk_sasaran_ringkasan(), kk_sasaran_eksport() from public, anon;
grant execute on function kk_sasaran_buka(int), kk_sasaran_simpan(int, jsonb), kk_sasaran_ringkasan(), kk_sasaran_eksport() to authenticated;
