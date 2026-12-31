-- 学校证书：老师填 → 提交 → GPK 批准才有编号
insert into kk_guru (nama, email) values ('GURU SJ SATU', 'g-sj1@moe-dl.edu.my'), ('GURU SJ DUA', 'g-sj2@moe-dl.edu.my') on conflict do nothing;
insert into admins (email) values ('gpk.sj@moe-dl.edu.my') on conflict do nothing;
insert into kk_pentadbir (email) values ('peny.sj@moe-dl.edu.my') on conflict do nothing;
insert into kk_murid_rendah (no, nama, kelas, tahun, j) values ('SJ1', 'MURID SJ SATU', '2A', 2, 'L'), ('SJ2', 'MURID SJ DUA', '2B', 2, 'P');
create or replace function tt_gagal(q text) returns text language plpgsql as $$ begin execute q; return null; exception when others then return sqlerrm; end $$;
do $$
declare r jsonb; i bigint; v int; a jsonb; s1 text; s2 text;
begin
  perform tt_as('g-sj1@moe-dl.edu.my');
  a := '[{"no":"SJ1","acara":"100 meter","pencapaian":"JOHAN","nama":"NAMA PALSU"},{"no":"SJ1","acara":"200 METER","pencapaian":"PENYERTAAN"},{"no":"SJ2","acara":"100 METER","pencapaian":"NAIB JOHAN"}]';
  assert tt_gagal($q$select kk_sijil_simpan('{"nama":"X","tarikh":"2027-01-20","murid":[{"no":"TIADA","pencapaian":"JOHAN"}]}')$q$) like '%TIADA%', '不在名单';
  assert tt_gagal($q$select kk_sijil_simpan('{"nama":"X","tarikh":"2027-01-20","murid":[{"no":"SJ1","pencapaian":"RAJA"}]}')$q$) like '%名次%', '名次乱填';
  assert tt_gagal($q$select kk_sijil_simpan('{"nama":"X","tarikh":"","murid":[{"no":"SJ1","pencapaian":"JOHAN"}]}')$q$) like '%日期%';
  r := kk_sijil_simpan(jsonb_build_object('nama', ' saringan  sukantara 2027', 'tarikh', '2027-01-20', 'hantar', false, 'murid', a)); i := (r->>'id')::bigint;
  assert r->>'nama' = 'SARINGAN SUKANTARA 2027' and r->>'status' = 'draf' and jsonb_array_length(r->'murid') = 3;
  assert r->'murid'->0->>'nama' = 'MURID SJ SATU' and r->'murid'->0->>'acara' = '100 METER', '名字从名单拿';
  -- 别的老师看不到、改不到
  perform tt_as('g-sj2@moe-dl.edu.my');
  assert kk_sijil_senarai()->'senarai' = '[]'::jsonb and tt_gagal(format('select kk_sijil_buka(%s)', i)) is not null;
  assert tt_gagal(format($q$select kk_sijil_simpan('{"id":%s,"nama":"X","tarikh":"2027-01-20","murid":[{"no":"SJ1","pencapaian":"JOHAN"}]}')$q$, i)) like '%权限%' and tt_gagal(format('select kk_sijil_padam(%s)', i)) like '%权限%';
  assert tt_gagal(format('select kk_sijil_lulus(%s, 1, true)', i)) like '%GPK%', '老师不能自己批准';
  perform tt_as('gpk.sj@moe-dl.edu.my');
  assert kk_sijil_tunggu() = 0 and tt_gagal(format('select kk_sijil_lulus(%s, 1, true)', i)) like '%提交%', '草稿不能批准';
  perform tt_as('g-sj1@moe-dl.edu.my');
  r := kk_sijil_simpan(jsonb_build_object('id', i, 'nama', 'SARINGAN SUKANTARA 2027', 'tarikh', '2027-01-20', 'hantar', true, 'murid', r->'murid')); v := (r->>'versi')::int;
  assert kk_sijil_tunggu() = 0, '不是批准人不提醒'; assert r->'murid'->0->>'siri' is null, '批准前没有编号';
  -- Penyelaras 看得到，但不能批准
  perform tt_as('peny.sj@moe-dl.edu.my'); assert jsonb_array_length(kk_sijil_senarai()->'senarai') = 1 and not (kk_sijil_senarai()->>'pelulus')::boolean;
  assert tt_gagal(format('select kk_sijil_lulus(%s, %s, true)', i, v)) like '%GPK%';
  perform tt_as('gpk.sj@moe-dl.edu.my');
  assert kk_sijil_tunggu() = 1 and tt_gagal(format('select kk_sijil_lulus(%s, %s, true)', i, v - 1)) like '%重新打开%', '老师改过 → 要重看';
  r := kk_sijil_lulus(i, v, true); s1 := r->'murid'->0->>'siri';
  assert r->>'status' = 'lulus' and s1 ~ '^KK2-\d{4}-0001$' and r->'murid'->2->>'siri' ~ '-0003$', r::text;
  assert not (r->>'ubah')::boolean and not (r->>'padam')::boolean and tt_gagal(format('select kk_sijil_padam(%s)', i)) like '%编号%';
  perform tt_as('g-sj2@moe-dl.edu.my'); assert kk_sijil_semak(lower(s1))->>'nama' = 'MURID SJ SATU' and kk_sijil_semak('KK2-2027-9999') is null, '用编号查';
  perform tt_as('g-sj1@moe-dl.edu.my');
  assert tt_gagal(format($q$select kk_sijil_simpan('{"id":%s,"nama":"X","tarikh":"2027-01-20","murid":[{"no":"SJ1","pencapaian":"JOHAN"}]}')$q$, i)) like '%已经批准%';
  -- 退回 → 改 → 再批准：同一行编号不变，新的往后排，删掉的不重用
  perform tt_as('gpk.sj@moe-dl.edu.my'); r := kk_sijil_lulus(i, (r->>'versi')::int, false, '名次错'); assert r->>'status' = 'tolak' and r->>'catatan' = '名次错' and kk_sijil_semak(s1) is null;
  perform tt_as('g-sj1@moe-dl.edu.my');
  r := kk_sijil_simpan(jsonb_build_object('id', i, 'nama', 'SARINGAN SUKANTARA 2027', 'tarikh', '2027-01-20', 'hantar', true, 'murid', jsonb_build_array(r->'murid'->0, '{"no":"SJ2","acara":"200 METER","pencapaian":"JOHAN"}'::jsonb)));
  perform tt_as('gpk.sj@moe-dl.edu.my'); r := kk_sijil_lulus(i, (r->>'versi')::int, true);
  assert r->'murid'->0->>'siri' = s1 and r->'murid'->1->>'siri' ~ '-0004$' and jsonb_array_length(r->'murid') = 2, r::text;
  perform tt_as('g-sj1@moe-dl.edu.my'); r := kk_sijil_simpan('{"nama":"BUANG","tarikh":"2027-01-20","murid":[{"no":"SJ1","pencapaian":"PENYERTAAN"}]}'); perform kk_sijil_padam((r->>'id')::bigint);
  assert not has_function_privilege('anon', 'kk_sijil_senarai()', 'execute') and not has_function_privilege('anon', 'kk_sijil_semak(text)', 'execute') and not has_table_privilege('authenticated', 'kk_sijil', 'select');
end $$;
delete from kk_sijil where true; delete from kk_sijil_kira where true; delete from kk_murid_rendah where no in ('SJ1', 'SJ2'); delete from kk_guru where nama like 'GURU SJ%'; delete from admins where email = 'gpk.sj@moe-dl.edu.my'; delete from kk_pentadbir where email = 'peny.sj@moe-dl.edu.my';
