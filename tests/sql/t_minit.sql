-- 会议记录：Ketua 填 → 老师自己签 → 完成；谁看得到、谁改得到
insert into kk_unit (id, kat, zh, bm, ketua, susunan) values ('ZM', '学会', '测试会', 'KELAB UJIAN (KU)', 'GURU MM KETUA', 99), ('ZN', '学会', '测试二', 'KELAB LAIN', null, 98) on conflict do nothing;
insert into kk_guru (nama, email) values ('GURU MM KETUA', 'g-mm1@moe-dl.edu.my'), ('GURU MM DUA', 'g-mm2@moe-dl.edu.my'), ('GURU MM TIGA', 'g-mm3@moe-dl.edu.my'), ('GURU MM LUAR', 'g-mm9@moe-dl.edu.my') on conflict do nothing;
insert into kk_guru_unit (nama, unit_id, peranan) values ('GURU MM KETUA', 'ZM', 'ketua'), ('GURU MM DUA', 'ZM', 'penolong'), ('GURU MM TIGA', 'ZM', 'guru') on conflict do nothing;
insert into kk_guru (nama) values ('CHING ZHI HANG') on conflict do nothing;
update kk_guru set email = 'g-mmgpk@moe-dl.edu.my' where nama = 'CHING ZHI HANG';
insert into admins (email) values ('g-mmgpk@moe-dl.edu.my') on conflict do nothing;
insert into kk_pentadbir (email) values ('peny.mm@moe-dl.edu.my') on conflict do nothing;
create or replace function tt_gagal(q text) returns text language plpgsql as $$ begin execute q; return null; exception when others then return sqlerrm; end $$;
create or replace function kk_minit_hari() returns date language sql stable as $$ select '2027-03-10'::date $$;   -- 测试用固定日期（资料库每次重建）
do $$
declare r jsonb; i bigint; h date := kk_minit_hari(); b jsonb; v int; sg text := 'data:image/png;base64,iVBORw0KGgo='; q text;
begin
  b := jsonb_build_object('unit', 'ZM', 'tarikh', h, 'mula', '13:15', 'tamat', '14:15', 'tempat', 'Bilik Mesyuarat', 'fokus', '[{"t":"Rancangan","i":"Satu.\nDua.","a":"Tindakan","o":"Ketua unit"}]'::jsonb);
  perform tt_as('g-mm2@moe-dl.edu.my'); assert tt_gagal(format('select kk_minit_simpan(%L)', b)) like '%只有 Ketua%', 'Penolong 不能开';
  perform tt_as('g-mm1@moe-dl.edu.my');
  assert tt_gagal(format('select kk_minit_simpan(%L)', b || '{"tempat":"会议室"}')) like '%不要写中文%';
  assert tt_gagal(format('select kk_minit_simpan(%L)', b || '{"tamat":"13:00"}')) like '%结束时间%';
  assert tt_gagal(format('select kk_minit_simpan(%L)', b || '{"fokus":[]}')) like '%1 到 20%';
  assert tt_gagal(format('select kk_minit_simpan(%L)', b || '{"unit":"ZN"}')) like '%只有 Ketua%', '别的团体';
  r := kk_minit_simpan(b); i := (r->>'id')::bigint;
  assert r->>'bil' = '1' and jsonb_array_length(r->'hadir') = 4 and r->'hadir'->0->>'nama' = 'CHING ZHI HANG' and r->'hadir'->1->>'peranan' = 'ketua', r::text;
  -- 改：版本要对
  v := (r->>'versi')::int; r := kk_minit_simpan(b || jsonb_build_object('id', i, 'versi', v, 'lain', 'Hal lain.')); assert r->>'lain' = 'Hal lain.' and r->>'bil' = '1';
  assert tt_gagal(format('select kk_minit_simpan(%L)', b || jsonb_build_object('id', i, 'versi', v))) like '%别人刚改过%';
  -- 不是这个团体：看不到、签不到
  perform tt_as('g-mm9@moe-dl.edu.my');
  assert kk_minit_senarai()->'senarai' = '[]'::jsonb and kk_minit_senarai()->'unit' = '[]'::jsonb;
  assert tt_gagal(format('select kk_minit_buka(%s)', i)) like '%找不到%' and tt_gagal(format('select kk_minit_tanda(%s, %L)', i, sg)) like '%找不到%';
  -- 老师签名：第一次要画，看不到别人的签名，不能改内容
  perform tt_as('g-mm2@moe-dl.edu.my');
  assert tt_gagal(format('select kk_minit_tanda(%s)', i)) like '%请先签名%' and tt_gagal(format('select kk_minit_tanda(%s, %L)', i, 'data:image/svg+xml,<svg>')) like '%不正确%';
  r := kk_minit_tanda(i, sg); assert r->>'ingat' = sg and not (r->>'ketua')::boolean;
  assert tt_gagal(format('select kk_minit_siap(%s, %s, true)', i, r->>'versi')) like '%只有 Ketua%' and tt_gagal(format('select kk_minit_sebab(%s, %L, %L)', i, 'GURU MM TIGA', 'CS')) like '%只有 Ketua%';
  assert tt_gagal(format('select kk_minit_simpan(%L)', b || jsonb_build_object('id', i, 'versi', r->'versi'))) like '%只有 Ketua%' and tt_gagal(format('select kk_minit_padam(%s)', i)) like '%只有 Ketua%';
  perform tt_as('g-mm3@moe-dl.edu.my'); r := kk_minit_buka(i);
  assert (select bool_and(x->>'tt' is null) from jsonb_array_elements(r->'hadir') x) and r->>'ingat' is null and (select count(*) from jsonb_array_elements(r->'hadir') x where (x->>'sah')::boolean) = 1, '看不到别人的签名';
  assert kk_minit_senarai()->'senarai'->0->>'saya' = 'belum';
  -- 完成：没签又没原因 → 挡
  perform tt_as('g-mm1@moe-dl.edu.my'); r := kk_minit_tanda(i, sg); v := (r->>'versi')::int;
  assert (select count(*) from jsonb_array_elements(r->'hadir') x where x->>'tt' is not null) = 2, 'Ketua 看得到';
  assert tt_gagal(format('select kk_minit_siap(%s, %s, true)', i, v)) like '%CHING ZHI HANG, GURU MM TIGA%';
  assert tt_gagal(format('select kk_minit_sebab(%s, %L, %L)', i, 'GURU MM DUA', 'CS')) like '%已经签名%' and tt_gagal(format('select kk_minit_sebab(%s, %L, %L)', i, 'GURU MM TIGA', 'MALAS')) like '%原因%';
  perform kk_minit_sebab(i, 'GURU MM TIGA', 'CRK');
  perform tt_as('g-mmgpk@moe-dl.edu.my'); perform kk_minit_tanda(i, sg); assert jsonb_array_length(kk_minit_senarai()->'unit') >= 2, '管理员看全部';
  perform tt_as('g-mm1@moe-dl.edu.my');
  assert tt_gagal(format('select kk_minit_fail(%s, %s)', i, v)) like '%还没完成%';
  r := kk_minit_siap(i, v, true); v := (r->>'versi')::int; assert r->>'status' = 'siap';
  assert tt_gagal(format('select kk_minit_simpan(%L)', b || jsonb_build_object('id', i, 'versi', v))) like '%重新打开%' and tt_gagal(format('select kk_minit_tanda(%s)', i)) like '%已完成%';
  assert kk_minit_fail(i, v)->>'nama' = 'MINIT KELAB UJIAN BIL 1-' || extract(year from h)::int || ' (' || h || ')', kk_minit_fail(i, v)::text; perform kk_minit_fail(i, v, 'FAILID'); assert (kk_minit_buka(i)->>'ada_fail')::boolean and kk_minit_fail(i, v)->>'fail' = 'FAILID';
  assert tt_gagal(format('select kk_minit_padam(%s)', i)) like '%已经有人签名%';
  -- 下一次会议：自动 Bil. 2，按一下就签；未来日期不能先签；纸张签名不用全部签
  r := kk_minit_simpan(b || jsonb_build_object('tarikh', h + 1)); assert r->>'bil' = '2'; assert tt_gagal(format('select kk_minit_tanda(%s)', r->>'id')) like '%还没到开会那天%';
  r := kk_minit_simpan(b || jsonb_build_object('id', r->'id', 'versi', r->'versi', 'pengerusi', 'ketua')); assert jsonb_array_length(r->'hadir') = 3, 'Ketua 主持 → 没有 GPK 那行';
  assert (kk_minit_tanda((r->>'id')::bigint)->'hadir'->0->>'sah')::boolean, '用回上次的签名';
  assert tt_gagal(format('select kk_minit_simpan(%L)', b || jsonb_build_object('id', r->'id', 'versi', r->'versi', 'tarikh', h + 1))) like '%已经有人签名%';
  r := kk_minit_simpan(b || jsonb_build_object('id', r->'id', 'versi', r->'versi', 'kertas', true)); assert kk_minit_siap((r->>'id')::bigint, (r->>'versi')::int, true)->>'status' = 'siap';
  -- Penyelaras 看得到、改得到
  perform tt_as('peny.mm@moe-dl.edu.my'); assert (kk_minit_buka(i)->>'ketua')::boolean and jsonb_array_length(kk_minit_senarai()->'senarai') = 2;
  -- 没登入 / 表不开放 / 备份没有签名
  foreach q in array array['kk_minit_senarai()', 'kk_minit_buka(bigint)', 'kk_minit_simpan(jsonb)', 'kk_minit_tanda(bigint, text)', 'kk_minit_fail(bigint, int, text)'] loop assert not has_function_privilege('anon', q, 'execute'), q; end loop;
  assert not has_table_privilege('authenticated', 'kk_minit_tt', 'select') and not has_table_privilege('authenticated', 'kk_minit_hadir', 'select') and not has_function_privilege('authenticated', 'kk_minit_segerak(bigint)', 'execute');
  assert pg_get_functiondef('kk_sandaran(text)'::regprocedure) like '%''kk_minit_tt''%';
  perform tt_as('g-mmgpk@moe-dl.edu.my'); perform kk_minit_padam(i); assert tt_gagal(format('select kk_minit_buka(%s)', i)) like '%找不到%';
end $$;
delete from kk_minit where unit_id = 'ZM'; delete from kk_unit where id in ('ZM', 'ZN'); delete from kk_guru where nama like 'GURU MM %'; update kk_guru set email = null where nama = 'CHING ZHI HANG'; delete from kk_minit_tt where true;
delete from admins where email = 'g-mmgpk@moe-dl.edu.my'; delete from kk_pentadbir where email = 'peny.mm@moe-dl.edu.my';
