-- =====================================================================
--  PASUKAN SEKOLAH 学校代表队 · 家长同意书（2026-12-20）
--  老师（已登入点名系统）建立队伍 → 选学生 → 家长用全队共用链接填同意书 + 签名
--  家长的个人资料（IC、地址、电话、健康申报、签名）不放这里：
--    由 Apps Script「KK 2027 Laporan」存进学校 Drive「10 PASUKAN SEKOLAH 2027 (SISTEM)」
--  这里只存：比赛资料 + 队员名单（学号、名字、班级）。可重复运行。
-- =====================================================================

create table if not exists kk_pasukan (
  id bigserial primary key,
  kod text not null unique,                 -- 家长链接用（随机）
  nama text not null,                       -- Nama program / pertandingan
  peringkat text not null default '',       -- Peringkat aktiviti
  mula date,
  akhir date,
  tempat text not null default '',
  anjuran text not null default '',
  kelolaan text not null default '',
  insurans text not null default '',        -- No. insurans takaful（学校给）
  guru jsonb not null default '[]'::jsonb,  -- 带队老师（kk_guru.nama）
  tutup boolean not null default false,     -- 停止接受家长提交
  oleh text not null default '',            -- 建立的老师 email
  dibuat timestamptz not null default now(),
  dikemaskini timestamptz not null default now()
);

create table if not exists kk_pasukan_ahli (
  pasukan_id bigint not null references kk_pasukan(id) on delete cascade,
  no text not null,
  nama text not null,
  zh text not null default '',
  kelas text not null default '',
  j text not null default '',
  susunan int not null default 0,
  primary key (pasukan_id, no)
);

alter table kk_pasukan enable row level security;
alter table kk_pasukan_ahli enable row level security;
revoke all on kk_pasukan, kk_pasukan_ahli from anon, authenticated;

-- 谁可以看 / 改这支队伍：建立的老师、名单里的带队老师、管理员
create or replace function kk_pasukan_boleh(p_id bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select kk_admin() or exists (
    select 1 from kk_pasukan p where p.id = p_id and (
      lower(p.oleh) = lower(coalesce(auth.jwt() ->> 'email', ''))
      or (kk_nama_saya() is not null and p.guru ? kk_nama_saya())));
$$;

-- 选学生用：全校 1–6 年级（学号、名字、中文名、班级、性别）+ 老师名单
create or replace function kk_pasukan_murid() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not kk_guru_masuk() then raise exception 'Sila log masuk Kehadiran. 请先登入点名系统。'; end if;
  return jsonb_build_object(
    'saya', kk_nama_saya(),
    'guru', (select coalesce(jsonb_agg(nama order by nama), '[]'::jsonb) from kk_guru),
    'murid', (select coalesce(jsonb_agg(jsonb_build_object('no', no, 'n', nama, 'z', zh, 'k', kelas, 'j', j) order by kelas, nama), '[]'::jsonb) from (
       select no, min(nama) as nama, min(zh) as zh, min(kelas) as kelas, min(j) as j from kk_ahli group by no
       union all
       select no, nama, zh, kelas, j from kk_murid_rendah) s));
end $$;

-- 我的队伍（管理员看全部），最新在前
create or replace function kk_pasukan_senarai() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not kk_guru_masuk() then raise exception 'Sila log masuk Kehadiran. 请先登入点名系统。'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id', p.id, 'kod', p.kod, 'nama', p.nama, 'peringkat', p.peringkat, 'mula', p.mula, 'akhir', p.akhir,
      'tempat', p.tempat, 'guru', p.guru, 'tutup', p.tutup,
      'oleh', coalesce((select g.nama from kk_guru g where lower(g.email) = lower(p.oleh) limit 1), p.oleh),
      'bil', (select count(*) from kk_pasukan_ahli a where a.pasukan_id = p.id)) order by p.mula desc nulls last, p.id desc)
    from kk_pasukan p where kk_pasukan_boleh(p.id)), '[]'::jsonb);
end $$;

-- 一支队伍的全部资料（老师页；Apps Script 也用这个检查老师有没有权限）
create or replace function kk_pasukan_buka(p_id bigint) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not kk_guru_masuk() or not kk_pasukan_boleh(p_id) then raise exception 'Tiada akses. 没有权限。'; end if;
  return (select jsonb_build_object(
      'id', p.id, 'kod', p.kod, 'nama', p.nama, 'peringkat', p.peringkat, 'mula', p.mula, 'akhir', p.akhir,
      'tempat', p.tempat, 'anjuran', p.anjuran, 'kelolaan', p.kelolaan, 'insurans', p.insurans,
      'guru', p.guru, 'tutup', p.tutup, 'padam', kk_admin() or lower(p.oleh) = lower(coalesce(auth.jwt() ->> 'email', '')),
      'ahli', coalesce((select jsonb_agg(jsonb_build_object('no', a.no, 'nama', a.nama, 'zh', a.zh, 'kelas', a.kelas, 'j', a.j,
                          'ic', exists (select 1 from kk_ic i where i.no = a.no))   -- 2026-12-22：系统有没有 IC（家长要用 IC 找孩子）
                        order by a.susunan, a.kelas, a.nama) from kk_pasukan_ahli a where a.pasukan_id = p.id), '[]'::jsonb))
    from kk_pasukan p where p.id = p_id);
end $$;

-- 建立 / 修改：p = {id?, nama, peringkat, mula, akhir, tempat, anjuran, kelolaan, insurans, guru:[], tutup, ahli:[no,...]}
create or replace function kk_pasukan_simpan(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_id bigint := nullif(p->>'id', '')::bigint; v_nama text := upper(trim(coalesce(p->>'nama', ''))); v_no text; i int := 0;
begin
  if not kk_guru_masuk() then raise exception 'Sila log masuk Kehadiran. 请先登入点名系统。'; end if;
  if v_nama = '' then raise exception 'Sila isi nama pertandingan. 请填比赛名称。'; end if;
  if nullif(p->>'mula', '') is null then raise exception 'Sila isi tarikh mula. 请填开始日期。'; end if;
  if jsonb_array_length(coalesce(p->'ahli', '[]'::jsonb)) = 0 then raise exception 'Sila pilih murid. 请选学生。'; end if;
  if v_id is null then
    insert into kk_pasukan (kod, nama, oleh) values (substr(md5(random()::text || clock_timestamp()::text), 1, 12), v_nama, lower(coalesce(auth.jwt() ->> 'email', '')))
    returning id into v_id;
  elsif not kk_pasukan_boleh(v_id) then raise exception 'Tiada akses. 没有权限。';
  end if;
  update kk_pasukan set nama = v_nama,
    peringkat = trim(coalesce(p->>'peringkat', '')),
    mula = nullif(p->>'mula', '')::date,
    akhir = coalesce(nullif(p->>'akhir', '')::date, nullif(p->>'mula', '')::date),
    tempat = upper(trim(coalesce(p->>'tempat', ''))),
    anjuran = upper(trim(coalesce(p->>'anjuran', ''))),
    kelolaan = upper(trim(coalesce(p->>'kelolaan', ''))),
    insurans = trim(coalesce(p->>'insurans', '')),
    guru = coalesce(p->'guru', '[]'::jsonb),
    tutup = coalesce((p->>'tutup')::boolean, false),
    dikemaskini = now()
  where id = v_id;
  -- 名单：照传来的顺序；名字、班级从系统名单拿
  delete from kk_pasukan_ahli where pasukan_id = v_id and no not in (select jsonb_array_elements_text(p->'ahli'));
  for v_no in select jsonb_array_elements_text(p->'ahli') loop
    i := i + 1;
    insert into kk_pasukan_ahli (pasukan_id, no, nama, zh, kelas, j, susunan)
    select v_id, s.no, s.nama, s.zh, s.kelas, s.j, i from (
      select no, min(nama) as nama, min(zh) as zh, min(kelas) as kelas, min(j) as j from kk_ahli where no = v_no group by no
      union all select no, nama, zh, kelas, j from kk_murid_rendah where no = v_no) s limit 1
    on conflict (pasukan_id, no) do update set susunan = excluded.susunan;
  end loop;
  return kk_pasukan_buka(v_id);
end $$;

create or replace function kk_pasukan_padam(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not (kk_admin() or exists (select 1 from kk_pasukan where id = p_id and lower(oleh) = lower(coalesce(auth.jwt() ->> 'email', '')))) then
    raise exception 'Hanya guru yang membina pasukan atau pentadbir boleh padam. 只有建立的老师或管理员可以删除。';
  end if;
  delete from kk_pasukan where id = p_id;
end $$;

-- 家长页（不用登入）：只有比赛资料和人数，不传队员名单（2026-12-20 用户：家长自己输入孩子学号/名字，不列名单）
create or replace function kk_pasukan_awam(p_kod text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('ok', true,
      'id', p.id, 'nama', p.nama, 'peringkat', p.peringkat, 'mula', p.mula, 'akhir', p.akhir,
      'tempat', p.tempat, 'anjuran', p.anjuran, 'kelolaan', p.kelolaan, 'insurans', p.insurans, 'guru', p.guru, 'tutup', p.tutup,
      'bil', (select count(*) from kk_pasukan_ahli a where a.pasukan_id = p.id))
  from kk_pasukan p where p.kod = p_kod and length(p_kod) >= 10;
$$;

-- 旧：家长输入 2027 班级 + 学号或全名（2026-12-22 起不开放，留着函数不删）
create or replace function kk_pasukan_cari(p_kod text, p_q text, p_kelas text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare v_id bigint; q text := upper(regexp_replace(trim(coalesce(p_q, '')), '\s+', ' ', 'g'));
  k text := upper(replace(coalesce(p_kelas, ''), ' ', '')); m jsonb;
begin
  if too_many_failures() then
    return jsonb_build_object('ok', false, 'msg', 'Terlalu banyak cubaan, sila cuba lagi selepas 10 minit. 输入错误太多次，请 10 分钟后再试。');
  end if;
  select id into v_id from kk_pasukan where kod = p_kod and length(p_kod) >= 10;
  if v_id is null then return jsonb_build_object('ok', false, 'msg', 'Pautan tidak sah. 链接不正确。'); end if;
  select jsonb_build_object('no', a.no, 'nama', a.nama, 'zh', a.zh, 'kelas', a.kelas, 'j', a.j) into m
  from kk_pasukan_ahli a
  where a.pasukan_id = v_id and upper(replace(a.kelas, ' ', '')) = k and q <> ''
    and (upper(a.no) = q or upper(regexp_replace(trim(a.nama), '\s+', ' ', 'g')) = q or (a.zh <> '' and a.zh = trim(p_q)))
  limit 1;
  if m is null then
    perform note_failure();
    return jsonb_build_object('ok', false, 'msg', 'Tiada dalam senarai pasukan ini. Sila semak kelas dan nombor murid / nama penuh. 这支队伍没有这位学生，请检查班级和学号/全名。');
  end if;
  return jsonb_build_object('ok', true, 'murid', m);
end $$;

revoke execute on function kk_pasukan_boleh(bigint), kk_pasukan_murid(), kk_pasukan_senarai(), kk_pasukan_buka(bigint),
  kk_pasukan_simpan(jsonb), kk_pasukan_padam(bigint), kk_pasukan_awam(text), kk_pasukan_cari(text, text, text) from public, anon, authenticated;
grant execute on function kk_pasukan_boleh(bigint), kk_pasukan_murid(), kk_pasukan_senarai(), kk_pasukan_buka(bigint),
  kk_pasukan_simpan(jsonb), kk_pasukan_padam(bigint) to authenticated;
grant execute on function kk_pasukan_awam(text) to anon, authenticated;
-- kk_pasukan_cari（班级 + 学号/名字）2026-12-22 起不再开放：家长改用孩子 IC（ic.sql 的 kk_pasukan_cari_ic）

select 'pasukan ok' as status;
