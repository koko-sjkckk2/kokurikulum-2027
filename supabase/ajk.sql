-- =====================================================================
--  Mesyuarat Agung 2027（27/01/2027）：每组选出学生职位（AJK），老师记录 → PDF 存 Drive（2026-12-17）
--  格式依 2026「02 SENARAI NAMA AHLI JAWATANKUASA」：PENGERUSI … P. BENDAHARI + AJK 1–10。可重复运行。
-- =====================================================================

create table if not exists kk_ajk (
  kumpulan_id int not null references kk_kumpulan(id) on delete cascade,
  jawatan text not null,
  susunan int not null,
  no text not null,                 -- 学号（kk_ahli，同一组的学生）
  primary key (kumpulan_id, jawatan)
);
create table if not exists kk_ajk_rekod (
  kumpulan_id int primary key references kk_kumpulan(id) on delete cascade,
  oleh_email text, oleh_nama text, dikemas timestamptz,
  pdf text, dijana timestamptz
);
alter table kk_ajk_rekod add column if not exists surat text;   -- 2026-12-19：AJK 学生委任信 PDF
alter table kk_ajk enable row level security;
alter table kk_ajk_rekod enable row level security;
revoke all on kk_ajk, kk_ajk_rekod from anon, authenticated;
grant select, insert, update, delete on kk_ajk, kk_ajk_rekod to authenticated;
drop policy if exists admin_all on kk_ajk;
create policy admin_all on kk_ajk for all to authenticated using (kk_admin()) with check (kk_admin());
drop policy if exists admin_all on kk_ajk_rekod;
create policy admin_all on kk_ajk_rekod for all to authenticated using (kk_admin()) with check (kk_admin());

create or replace function kk_ajk_jawatan() returns text[]
language sql immutable as $$
  select array['PENGERUSI', 'N. PENGERUSI', 'SETIAUSAHA', 'P. SETIAUSAHA', 'BENDAHARI', 'P. BENDAHARI',
               'AJK 1', 'AJK 2', 'AJK 3', 'AJK 4', 'AJK 5', 'AJK 6', 'AJK 7', 'AJK 8', 'AJK 9', 'AJK 10'];
$$;

-- 打开一组：单位、组、老师、学生、已选职位
create or replace function kk_ajk_buka(p_kumpulan int) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare k kk_kumpulan; u kk_unit; r kk_ajk_rekod;
begin
  if not (kk_boleh(p_kumpulan) or kk_lihat()) then raise exception 'Tiada akses. 没有权限。'; end if;
  select * into k from kk_kumpulan where id = p_kumpulan;
  select * into u from kk_unit where id = k.unit_id;
  select * into r from kk_ajk_rekod where kumpulan_id = p_kumpulan;
  return jsonb_build_object(
    'id', k.id, 'unit', u.id, 'kat', u.kat, 'zh', u.zh, 'bm', u.bm, 'no', k.no, 'label', k.label, 'guru', k.guru,
    'tahun', (select string_agg(distinct a.tahun::text, ' & ' order by a.tahun::text) from kk_ahli a where a.kumpulan_id = k.id),
    'penasihat', case when u.tanpa_kumpulan or k.guru is null
                   then coalesce((select jsonb_agg(gu.nama order by case gu.peranan when 'ketua' then 0 when 'penolong' then 1 else 2 end, gu.nama)
                                  from kk_guru_unit gu where gu.unit_id = u.id), '[]'::jsonb)
                   else jsonb_build_array(k.guru) end,
    'jawatan', to_jsonb(kk_ajk_jawatan()),
    'ahli', coalesce((select jsonb_agg(jsonb_build_object('no', a.no, 'nama', a.nama, 'zh', a.zh, 'kelas', a.kelas, 'j', a.j)
                       order by a.kelas, a.nama) from kk_ahli a where a.kumpulan_id = k.id), '[]'::jsonb),
    'ajk', coalesce((select jsonb_object_agg(j.jawatan, j.no) from kk_ajk j where j.kumpulan_id = k.id), '{}'::jsonb),
    'oleh', r.oleh_nama, 'masa', to_char(r.dikemas at time zone 'Asia/Kuala_Lumpur', 'DD/MM HH24:MI'),
    'pdf', r.pdf, 'surat', r.surat, 'boleh', kk_boleh(p_kumpulan));
end $$;

-- 保存：p = {"PENGERUSI":"学号", …}（空白 = 不填）
create or replace function kk_ajk_simpan(p_kumpulan int, p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare j text; n text; i int; dup text; jw text[] := kk_ajk_jawatan();
begin
  if not kk_boleh(p_kumpulan) then raise exception 'Tiada akses. 没有权限。'; end if;
  select x.value #>> '{}' into dup from jsonb_each(coalesce(p, '{}'::jsonb)) x
    where coalesce(x.value #>> '{}', '') <> '' group by x.value #>> '{}' having count(*) > 1 limit 1;
  if dup is not null then raise exception 'Seorang murid hanya satu jawatan. 一个学生只能担任一个职位。'; end if;
  delete from kk_ajk where kumpulan_id = p_kumpulan;
  for i in 1 .. array_length(jw, 1) loop
    j := jw[i];
    n := nullif(trim(coalesce(p ->> j, '')), '');
    if n is null then continue; end if;
    if not exists (select 1 from kk_ahli where kumpulan_id = p_kumpulan and no = n) then
      raise exception 'Murid bukan ahli kumpulan ini. 学生不在这一组。';
    end if;
    insert into kk_ajk (kumpulan_id, jawatan, susunan, no) values (p_kumpulan, j, i, n);
  end loop;
  insert into kk_ajk_rekod as r (kumpulan_id, oleh_email, oleh_nama, dikemas)
  values (p_kumpulan, kk_email(), coalesce(kk_nama_saya(), (select guru from kk_kumpulan where id = p_kumpulan), kk_email()), now())
  on conflict (kumpulan_id) do update set oleh_email = excluded.oleh_email,
    oleh_nama = case when kk_nama_saya() is null and r.oleh_nama not like '%@%' then r.oleh_nama else excluded.oleh_nama end,
    dikemas = now();
  return kk_ajk_buka(p_kumpulan);
end $$;

-- Apps Script 产生 PDF 后写回
create or replace function kk_ajk_pdf(p_kumpulan int, p_pdf text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not kk_boleh(p_kumpulan) then raise exception 'Tiada akses. 没有权限。'; end if;
  insert into kk_ajk_rekod (kumpulan_id, pdf, dijana) values (p_kumpulan, p_pdf, now())
  on conflict (kumpulan_id) do update set pdf = excluded.pdf, dijana = now();
end $$;

-- AJK 学生委任信 PDF 编号（Apps Script 产生后写回）
create or replace function kk_ajk_surat(p_kumpulan int, p_surat text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not kk_boleh(p_kumpulan) then raise exception 'Tiada akses. 没有权限。'; end if;
  update kk_ajk_rekod set surat = p_surat where kumpulan_id = p_kumpulan;
end $$;
revoke execute on function kk_ajk_surat(int, text) from public, anon;
grant execute on function kk_ajk_surat(int, text) to authenticated;

-- 总览：每组填了几个职位
create or replace function kk_ajk_ringkasan() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', k.id, 'unit', u.id, 'kat', u.kat, 'zh', u.zh, 'bm', u.bm, 'no', k.no,
      'label', k.label, 'guru', k.guru,
      'isi', (select count(*) from kk_ajk j where j.kumpulan_id = k.id),
      'teras', (select count(*) from kk_ajk j where j.kumpulan_id = k.id and j.susunan <= 6),
      'pdf', r.pdf, 'masa', to_char(r.dikemas at time zone 'Asia/Kuala_Lumpur', 'DD/MM HH24:MI'))
    order by u.susunan, k.no), '[]'::jsonb)
  from kk_kumpulan k join kk_unit u on u.id = k.unit_id
  left join kk_ajk_rekod r on r.kumpulan_id = k.id
  where kk_lihat() or exists (select 1 from kk_guru_unit gu where gu.unit_id = k.unit_id
                              and gu.nama = kk_nama_saya() and gu.peranan = 'ketua')
     or k.guru = kk_nama_saya()
     or (k.guru is null and exists (select 1 from kk_guru_unit gu where gu.unit_id = k.unit_id and gu.nama = kk_nama_saya()));
$$;

revoke execute on function kk_ajk_jawatan(), kk_ajk_buka(int), kk_ajk_simpan(int, jsonb), kk_ajk_pdf(int, text), kk_ajk_ringkasan() from public, anon;
grant execute on function kk_ajk_jawatan(), kk_ajk_buka(int), kk_ajk_simpan(int, jsonb), kk_ajk_pdf(int, text), kk_ajk_ringkasan() to authenticated;

-- 公开查询 / 打印（Pengurusan Murid）：每个学生的活动多带「职位」
create or replace function kk_senarai_penuh() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not kk_boleh_senarai() then
    return jsonb_build_object('boleh', false, 'tarikh', setting('公布结果日期'));
  end if;
  return jsonb_build_object('boleh', true,
    'jawatan', to_jsonb(kk_ajk_jawatan()),
    'unit', (select jsonb_agg(jsonb_build_object('id', u.id, 'kat', u.kat, 'zh', u.zh, 'bm', u.bm, 'ketua', u.ketua,
               'kumpulan', (select jsonb_agg(jsonb_build_object('no', k.no, 'guru', k.guru, 'label', k.label) order by k.no)
                            from kk_kumpulan k where k.unit_id = u.id)) order by u.susunan) from kk_unit u),
    'murid', (select jsonb_agg(m order by m->>'k', m->>'n') from (
               select jsonb_build_object('k', min(a.kelas), 'n', min(a.nama), 'z', min(a.zh), 'j', min(a.j),
                        'a', jsonb_agg(jsonb_build_array(a.unit_id, k.no, k.guru, j.jawatan))) m
               from kk_ahli a join kk_kumpulan k on k.id = a.kumpulan_id
               left join kk_ajk j on j.kumpulan_id = a.kumpulan_id and j.no = a.no
               group by a.no) s));
end $$;
revoke execute on function kk_senarai_penuh() from public, anon;
grant execute on function kk_senarai_penuh() to authenticated;   -- 2026-12-20：只限登入（kk_tugas_boleh）

select count(*) as kumpulan from kk_kumpulan;
