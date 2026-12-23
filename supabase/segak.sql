-- =====================================================================
--  SEGAK（四至六年级）+ BMI 5-9T（一至三年级）记录 2027
--  可重复运行。只存原始数字；分数 / BMI / 等级由网页照 segak/norma.js 计算。
--  权限（用户 2026-12-23 定）：教那班的 PJ 老师、科主任（kk_segak_panitia）、行政（kk_admin）。
--  每班 PJ 老师名单直接写进资料库（管理员也可在网页换），不放 repo。
-- =====================================================================
create table if not exists kk_segak_kelas (
  kelas text primary key,
  guru text references kk_guru(nama) on update cascade on delete set null
);
create table if not exists kk_segak_panitia (nama text primary key references kk_guru(nama) on update cascade on delete cascade);
create table if not exists kk_segak (
  no text not null,
  ujian smallint not null check (ujian in (1, 2)),
  kelas text not null,              -- 测试时的班级（之后换班也查得到）
  tinggi numeric(5,1), berat numeric(5,1),        -- cm、kg
  bangku int, bangku_xh boolean not null default false,   -- 脉搏 / 没做完 3 分钟（无分数）
  tubi int, ringkuk int, jangkau int,
  status text check (status in ('TH', 'KC')),     -- 缺席 / 免测
  tarikh date, oleh text, dikemas timestamptz not null default now(),
  primary key (no, ujian)
);
do $$ declare t text; begin
  foreach t in array array['kk_segak_kelas', 'kk_segak_panitia', 'kk_segak'] loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on %I from anon, authenticated', t);
  end loop;
end $$;

-- 全校学生（一至六年级，每位一行）
create or replace function kk_segak_murid() returns table (no text, nama text, zh text, kelas text, tahun int, j text)
language sql stable security definer set search_path = public as $$
  select * from (
    select distinct on (a.no) a.no, a.nama, a.zh, a.kelas, coalesce(a.tahun, substring(a.kelas from '^\d')::int), a.j from kk_ahli a order by a.no, a.unit_id) x
  union all
  select r.no, r.nama, r.zh, r.kelas, coalesce(r.tahun, substring(r.kelas from '^\d')::int), r.j from kk_murid_rendah r
    where not exists (select 1 from kk_ahli a where a.no = r.no);
$$;

create or replace function kk_segak_semua() returns boolean   -- 看全部班：行政 + 科主任
language sql stable security definer set search_path = public as $$
  select kk_tugas_boleh() and (kk_admin() or exists (select 1 from kk_segak_panitia p where p.nama = kk_nama_saya()));
$$;
create or replace function kk_segak_boleh(p_kelas text) returns boolean
language sql stable security definer set search_path = public as $$
  select kk_segak_semua() or (kk_tugas_boleh() and kk_nama_saya() is not null
    and exists (select 1 from kk_segak_kelas k where k.kelas = p_kelas and k.guru = kk_nama_saya()));
$$;

-- 第一页：我看得到的班 + 进度
create or replace function kk_segak_mula() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s boolean := kk_segak_semua();
begin
  if not kk_tugas_boleh() then raise exception 'Sila log masuk dengan akaun MOE. 请用 MOE 帐号登入。'; end if;
  return jsonb_build_object('nama', kk_nama_saya(), 'semua', s,
    'kelas', (select coalesce(jsonb_agg(jsonb_build_object('kelas', m.kelas, 'tahun', m.tahun, 'guru', k.guru, 'jumlah', m.n,
          'siap1', m.s1, 'siap2', m.s2) order by m.kelas), '[]'::jsonb)
      from (select x.kelas, min(x.tahun) tahun, count(*) n,
              count(*) filter (where g1.lengkap) s1, count(*) filter (where g2.lengkap) s2
            from kk_segak_murid() x
            left join lateral (select g.status is not null or (g.tinggi is not null and (x.tahun <= 3 or ((g.bangku is not null or g.bangku_xh) and g.tubi is not null and g.ringkuk is not null and g.jangkau is not null))) lengkap
                               from kk_segak g where g.no = x.no and g.ujian = 1) g1 on true
            left join lateral (select g.status is not null or (g.tinggi is not null and (x.tahun <= 3 or ((g.bangku is not null or g.bangku_xh) and g.tubi is not null and g.ringkuk is not null and g.jangkau is not null))) lengkap
                               from kk_segak g where g.no = x.no and g.ujian = 2) g2 on true
            where x.kelas ~ '^[1-6]' group by x.kelas) m
      left join kk_segak_kelas k on k.kelas = m.kelas
      where s or (k.guru = kk_nama_saya())),
    'guru', case when s then (select jsonb_agg(nama order by nama) from kk_guru) end);
end $$;

-- 打开一班或多班（打印全年级）
create or replace function kk_segak_buka(p_kelas text[], p_ujian int) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare k text;
begin
  if p_ujian not in (1, 2) or coalesce(array_length(p_kelas, 1), 0) = 0 then raise exception 'Data tidak sah. 资料不对。'; end if;
  foreach k in array p_kelas loop
    if not kk_segak_boleh(k) then raise exception 'Tiada akses kelas %. 没有这班的权限。', k; end if;
  end loop;
  return (select coalesce(jsonb_agg(jsonb_build_object('no', x.no, 'nama', x.nama, 'zh', x.zh, 'kelas', x.kelas, 'tahun', x.tahun, 'j', x.j,
      'r', case when g.no is null then null else jsonb_build_object('cm', g.tinggi, 'kg', g.berat, 'bangku', g.bangku, 'xh', g.bangku_xh,
             'tubi', g.tubi, 'ringkuk', g.ringkuk, 'jangkau', g.jangkau, 'status', g.status, 'tarikh', g.tarikh) end) order by x.kelas, case when x.no ~ '^T1-.*-\d+$' then substring(x.no from '\d+$')::int end, x.j, x.nama), '[]'::jsonb)   -- 号码：一年级照原名单，其他男生先、再照名字
    from kk_segak_murid() x left join kk_segak g on g.no = x.no and g.ujian = p_ujian where x.kelas = any (p_kelas));
end $$;

-- 保存：一次一批 [{no, u, v}]。只动那一项，所以两部手机可以同时填同一班的不同测试。
-- u = bmi（v = [cm, kg]）/ bangku（数字，或 "XH" 没做完）/ tubi / ringkuk / jangkau / status（TH / KC / null）；v = null 清掉那一项
create or replace function kk_segak_simpan(p_ujian int, p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare x jsonb; m record; u text; v jsonb; n numeric; h numeric; w numeric; tolak jsonb := '[]'; bil int := 0; hari date := (now() at time zone 'Asia/Kuala_Lumpur')::date; bmi numeric;
begin
  if not kk_tugas_boleh() then raise exception 'Sila log masuk dengan akaun MOE. 请用 MOE 帐号登入。'; end if;
  if p_ujian not in (1, 2) or jsonb_typeof(p) is distinct from 'array' or jsonb_array_length(p) > 300 then raise exception 'Data tidak sah. 资料不对。'; end if;
  for x in select * from jsonb_array_elements(p) loop
    begin
      u := x->>'u'; v := coalesce(x->'v', 'null'::jsonb);
      select * into m from kk_segak_murid() s where s.no = x->>'no';
      if not found then raise exception 'Murid tidak dijumpai. 找不到学生。'; end if;
      if not kk_segak_boleh(m.kelas) then raise exception 'Tiada akses kelas %. 没有这班的权限。', m.kelas; end if;
      if u not in ('bmi', 'status') and m.tahun <= 3 then raise exception 'Tahun 1–3 BMI sahaja. 一到三年级只量 BMI。'; end if;
      insert into kk_segak (no, ujian, kelas, tarikh, oleh) values (m.no, p_ujian, m.kelas, hari, kk_nama_saya()) on conflict (no, ujian) do nothing;
      if u = 'bmi' then
        h := null; w := null;
        if v <> 'null'::jsonb then
          h := round((v->>0)::numeric, 1); w := round((v->>1)::numeric, 1);
          if h is null or w is null or h not between 85 and 195 or w not between 10 and 130 then raise exception 'Tinggi / berat tidak sah. 身高体重不对。'; end if;
          bmi := w / ((h / 100) * (h / 100));
          if bmi not between 8.9 and 45.1 then raise exception 'Tinggi / berat tidak sah. 身高体重不对。'; end if;
        end if;
        update kk_segak set tinggi = h, berat = w, status = case when h is not null and status = 'TH' then null else status end where no = m.no and ujian = p_ujian;
      elsif u = 'status' then
        if v <> 'null'::jsonb and v #>> '{}' not in ('TH', 'KC') then raise exception 'Data tidak sah. 资料不对。'; end if;
        update kk_segak set status = v #>> '{}' where no = m.no and ujian = p_ujian;
      elsif u = 'bangku' and v = '"XH"'::jsonb then
        update kk_segak set bangku = null, bangku_xh = true, status = null where no = m.no and ujian = p_ujian;
      elsif u in ('bangku', 'tubi', 'ringkuk', 'jangkau') then
        n := null;
        if v <> 'null'::jsonb then
          n := (v #>> '{}')::numeric;
          if n <> trunc(n) or (u = 'bangku' and n not between 40 and 220) or (u = 'tubi' and n not between 0 and 99)
             or (u = 'ringkuk' and n not between 0 and 25) or (u = 'jangkau' and n not between 0 and 75) then raise exception 'Nombor tidak sah. 数字不对。'; end if;
        end if;
        if u = 'bangku' then update kk_segak set bangku_xh = false where no = m.no and ujian = p_ujian; end if;
        execute format('update kk_segak set %I = $1, status = case when $1 is not null then null else status end where no = $2 and ujian = $3', u) using n::int, m.no, p_ujian;
      else raise exception 'Data tidak sah. 资料不对。'; end if;
      update kk_segak set kelas = m.kelas, oleh = coalesce(kk_nama_saya(), kk_email()), dikemas = now(), tarikh = coalesce(tarikh, hari) where no = m.no and ujian = p_ujian;
      delete from kk_segak where no = m.no and ujian = p_ujian and tinggi is null and bangku is null and not bangku_xh and tubi is null and ringkuk is null and jangkau is null and status is null;
      bil := bil + 1;
    exception when others then
      tolak := tolak || jsonb_build_array(jsonb_build_object('no', x->>'no', 'u', x->>'u', 'ralat', sqlerrm));
    end;
  end loop;
  return jsonb_build_object('bil', bil, 'tolak', tolak);
end $$;

-- 换某班的 PJ 老师（行政、科主任）
create or replace function kk_segak_guru(p_kelas text, p_guru text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not kk_segak_semua() then raise exception 'Hanya pentadbir. 只限管理员。'; end if;
  if not exists (select 1 from kk_segak_murid() s where s.kelas = p_kelas) then raise exception 'Kelas tidak sah. 班级不对。'; end if;
  if nullif(p_guru, '') is not null and not exists (select 1 from kk_guru where nama = p_guru) then raise exception 'Guru tidak dijumpai. 找不到老师。'; end if;
  insert into kk_segak_kelas (kelas, guru) values (p_kelas, nullif(p_guru, '')) on conflict (kelas) do update set guru = excluded.guru;
end $$;

revoke execute on function kk_segak_murid(), kk_segak_semua(), kk_segak_boleh(text), kk_segak_mula(), kk_segak_buka(text[], int),
  kk_segak_simpan(int, jsonb), kk_segak_guru(text, text) from public, anon, authenticated;
grant execute on function kk_segak_mula(), kk_segak_buka(text[], int), kk_segak_simpan(int, jsonb), kk_segak_guru(text, text) to authenticated;
