-- =====================================================================
--  学校证书 Sijil Sekolah（2026-12-31，用户定：只给校内比赛、只有国文、A 款 + 校徽水印、校长亲手签）
--  流程：老师填 → 提交 → 课外活动副校长（admins 表）批准 → 才有编号、才能打印。可重复运行。
--  编号 KK2-年份-0001：批准时才给，永不重用；退回修改再批准，同一行保留原编号。
-- =====================================================================
create table if not exists kk_sijil (
  id bigint generated always as identity primary key,
  nama text not null,                       -- 比赛名称
  tarikh date not null,
  status text not null default 'draf' check (status in ('draf', 'hantar', 'lulus', 'tolak')),
  catatan text not null default '',         -- 退回原因
  versi int not null default 1,             -- 批准时核对：批准的就是看到的那一版
  oleh_email text not null, oleh_nama text not null default '',
  dikemas timestamptz not null default now(),
  lulus_oleh text, lulus_masa timestamptz
);
create table if not exists kk_sijil_murid (
  id bigint generated always as identity primary key,
  sijil_id bigint not null references kk_sijil (id) on delete cascade,
  susunan int not null default 0,
  no text not null, nama text not null, kelas text not null,   -- 批准时定下来，之后换班也不影响
  acara text not null default '', pencapaian text not null,
  siri text unique
);
create index if not exists kk_sijil_murid_sijil_idx on kk_sijil_murid (sijil_id);
create table if not exists kk_sijil_kira (tahun int primary key, n int not null);
alter table kk_sijil enable row level security;
alter table kk_sijil_murid enable row level security;
alter table kk_sijil_kira enable row level security;
revoke all on kk_sijil, kk_sijil_murid, kk_sijil_kira from public, anon, authenticated;

create or replace function kk_sijil_senarai() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not kk_tugas_boleh() then raise exception 'Sila log masuk dengan akaun MOE. 请用 MOE 帐号登入。'; end if;
  return jsonb_build_object('pelulus', is_admin(), 'senarai', coalesce((
    select jsonb_agg(jsonb_build_object('id', s.id, 'nama', s.nama, 'tarikh', s.tarikh, 'status', s.status, 'catatan', s.catatan, 'oleh', s.oleh_nama,
             'bil', (select count(*) from kk_sijil_murid m where m.sijil_id = s.id)) order by (s.status = 'hantar') desc, s.dikemas desc)
      from kk_sijil s where s.oleh_email = kk_email() or (kk_admin() and s.status <> 'draf')), '[]'::jsonb));
end $$;

create or replace function kk_sijil_buka(p_id bigint) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s kk_sijil;
begin
  if not kk_tugas_boleh() then raise exception 'Sila log masuk dengan akaun MOE. 请用 MOE 帐号登入。'; end if;
  select * into s from kk_sijil where id = p_id;
  if s.id is null or not (s.oleh_email = kk_email() or kk_admin()) then raise exception 'Tidak dijumpai. 找不到这份证书。'; end if;
  return jsonb_build_object('id', s.id, 'nama', s.nama, 'tarikh', s.tarikh, 'status', s.status, 'catatan', s.catatan, 'versi', s.versi, 'oleh', s.oleh_nama,
    'lulus_masa', to_char(s.lulus_masa at time zone 'Asia/Kuala_Lumpur', 'DD/MM/YYYY HH24:MI'),
    'ubah', s.status <> 'lulus' and (s.oleh_email = kk_email() or is_admin()), 'pelulus', is_admin(),
    'padam', (s.oleh_email = kk_email() or is_admin()) and not exists (select 1 from kk_sijil_murid m where m.sijil_id = s.id and m.siri is not null),
    'murid', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'no', m.no, 'nama', m.nama, 'kelas', m.kelas, 'acara', m.acara, 'pencapaian', m.pencapaian,
                 'siri', case when s.status = 'lulus' then m.siri end) order by m.susunan, m.id) from kk_sijil_murid m where m.sijil_id = s.id), '[]'::jsonb));
end $$;

-- p = {id?, nama, tarikh, hantar, murid: [{id?, no, acara, pencapaian}]}；名字和班级从学校名单拿，不收网页传来的
create or replace function kk_sijil_simpan(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_id bigint := nullif(p->>'id', '')::bigint; s kk_sijil; r record; m record; v_nama text; v_acara text; ids bigint[] := '{}'; rid bigint; v_status text;
begin
  if not kk_tugas_boleh() then raise exception 'Sila log masuk dengan akaun MOE. 请用 MOE 帐号登入。'; end if;
  v_nama := upper(regexp_replace(trim(coalesce(p->>'nama', '')), '\s+', ' ', 'g'));
  v_status := case when coalesce((p->>'hantar')::boolean, false) then 'hantar' else 'draf' end;
  if v_nama = '' or length(v_nama) > 120 then raise exception 'Sila isi nama pertandingan (maks 120 huruf). 请填比赛名称（最多 120 个字母）。'; end if;
  if nullif(p->>'tarikh', '') is null then raise exception 'Sila isi tarikh. 请填日期。'; end if;
  if jsonb_array_length(coalesce(p->'murid', '[]'::jsonb)) not between 1 and 500 then raise exception 'Sila pilih 1 hingga 500 murid. 请选 1 到 500 位学生。'; end if;
  if v_id is null then
    insert into kk_sijil (nama, tarikh, status, oleh_email, oleh_nama) values (v_nama, (p->>'tarikh')::date, v_status, kk_email(), coalesce(kk_nama_saya(), kk_email())) returning id into v_id;
  else
    select * into s from kk_sijil where id = v_id for update;
    if s.id is null or not (s.oleh_email = kk_email() or is_admin()) then raise exception 'Tiada akses. 没有权限。'; end if;
    if s.status = 'lulus' then raise exception 'Sudah diluluskan, tidak boleh diubah. 已经批准，不能修改。'; end if;
    update kk_sijil set nama = v_nama, tarikh = (p->>'tarikh')::date, status = v_status, catatan = case when v_status = 'hantar' then '' else catatan end,
      versi = versi + 1, dikemas = now() where id = v_id;
  end if;
  for r in select x.v, x.n from jsonb_array_elements(p->'murid') with ordinality x(v, n) loop
    if not (coalesce(r.v->>'pencapaian', '') = any (array['JOHAN','NAIB JOHAN','TEMPAT KETIGA','TEMPAT KEEMPAT','TEMPAT KELIMA','SAGUHATI','PINGAT EMAS','PINGAT PERAK','PINGAT GANGSA','PENYERTAAN'])) then
      raise exception 'Pencapaian tidak sah. 名次不正确。'; end if;
    v_acara := upper(regexp_replace(trim(coalesce(r.v->>'acara', '')), '\s+', ' ', 'g'));
    if length(v_acara) > 80 then raise exception 'Nama acara terlalu panjang (maks 80 huruf). 项目名称太长（最多 80 个字母）。'; end if;
    select q.nama, q.kelas into m from (select nama, kelas from kk_ahli where no = r.v->>'no' union all select nama, kelas from kk_murid_rendah where no = r.v->>'no') q limit 1;
    if not found then raise exception 'Murid % tiada dalam senarai. 名单里没有这位学生：%', r.v->>'no', r.v->>'no'; end if;
    update kk_sijil_murid set susunan = r.n, nama = m.nama, kelas = m.kelas, acara = v_acara, pencapaian = r.v->>'pencapaian'
      where id = nullif(r.v->>'id', '')::bigint and sijil_id = v_id and no = r.v->>'no' and id <> all (ids) returning id into rid;
    if not found then
      insert into kk_sijil_murid (sijil_id, susunan, no, nama, kelas, acara, pencapaian) values (v_id, r.n, r.v->>'no', m.nama, m.kelas, v_acara, r.v->>'pencapaian') returning id into rid;
    end if;
    ids := ids || rid;
  end loop;
  delete from kk_sijil_murid where sijil_id = v_id and id <> all (ids);
  return kk_sijil_buka(v_id);
end $$;

-- 批准 / 退回（只限 admins）。已批准的也可以退回修改
create or replace function kk_sijil_lulus(p_id bigint, p_versi int, p_lulus boolean, p_catatan text default '') returns jsonb
language plpgsql security definer set search_path = public as $$
declare s kk_sijil; th int := extract(year from now() at time zone 'Asia/Kuala_Lumpur')::int; k int; akhir int;
begin
  if not is_admin() then raise exception 'Hanya GPK KK boleh meluluskan. 只有 GPK KK 可以批准。'; end if;
  select * into s from kk_sijil where id = p_id for update;
  if s.id is null then raise exception 'Tidak dijumpai. 找不到这份证书。'; end if;
  if s.versi <> p_versi then raise exception 'Guru baru sahaja mengubah maklumat ini. Sila buka semula. 老师刚改过资料，请重新打开再看一次。'; end if;
  if p_lulus then
    if s.status <> 'hantar' then raise exception 'Belum dihantar untuk kelulusan. 还没提交，不能批准。'; end if;
    select count(*) into k from kk_sijil_murid where sijil_id = p_id and siri is null;
    if k > 0 then
      insert into kk_sijil_kira (tahun, n) values (th, k) on conflict (tahun) do update set n = kk_sijil_kira.n + excluded.n returning n into akhir;
      update kk_sijil_murid x set siri = 'KK2-' || th || '-' || lpad((akhir - k + q.i)::text, greatest(4, length((akhir - k + q.i)::text)), '0')
        from (select id, row_number() over (order by susunan, id) i from kk_sijil_murid where sijil_id = p_id and siri is null) q where q.id = x.id;
    end if;
    update kk_sijil set status = 'lulus', catatan = '', versi = versi + 1, lulus_oleh = kk_email(), lulus_masa = now(), dikemas = now() where id = p_id;
  else
    if s.status not in ('hantar', 'lulus') then raise exception 'Belum dihantar. 还没提交。'; end if;
    update kk_sijil set status = 'tolak', catatan = left(trim(coalesce(p_catatan, '')), 300), versi = versi + 1, lulus_oleh = null, lulus_masa = null, dikemas = now() where id = p_id;
  end if;
  return kk_sijil_buka(p_id);
end $$;

create or replace function kk_sijil_padam(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not kk_tugas_boleh() then raise exception 'Sila log masuk dengan akaun MOE. 请用 MOE 帐号登入。'; end if;
  if exists (select 1 from kk_sijil_murid where sijil_id = p_id and siri is not null) then raise exception 'Sijil sudah bernombor siri, tidak boleh dipadam. 已经有编号，不能删除。'; end if;
  delete from kk_sijil where id = p_id and (oleh_email = kk_email() or is_admin());
  if not found then raise exception 'Tiada akses. 没有权限。'; end if;
end $$;

-- 用编号查真假（只认已批准的）
create or replace function kk_sijil_semak(p_siri text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not kk_tugas_boleh() then raise exception 'Sila log masuk dengan akaun MOE. 请用 MOE 帐号登入。'; end if;
  return (select jsonb_build_object('siri', m.siri, 'nama', m.nama, 'kelas', m.kelas, 'acara', m.acara, 'pencapaian', m.pencapaian, 'program', s.nama, 'tarikh', s.tarikh)
    from kk_sijil_murid m join kk_sijil s on s.id = m.sijil_id where s.status = 'lulus' and m.siri = upper(trim(p_siri)));
end $$;

-- 首页提醒：几份等批准（不是批准人 = 0）
create or replace function kk_sijil_tunggu() returns int
language sql stable security definer set search_path = public as $$
  select case when is_admin() then (select count(*)::int from kk_sijil where status = 'hantar') else 0 end;
$$;

revoke execute on function kk_sijil_senarai(), kk_sijil_buka(bigint), kk_sijil_simpan(jsonb), kk_sijil_lulus(bigint, int, boolean, text), kk_sijil_padam(bigint), kk_sijil_semak(text), kk_sijil_tunggu() from public, anon;
grant execute on function kk_sijil_senarai(), kk_sijil_buka(bigint), kk_sijil_simpan(jsonb), kk_sijil_lulus(bigint, int, boolean, text), kk_sijil_padam(bigint), kk_sijil_semak(text), kk_sijil_tunggu() to authenticated;
