-- 2026-12-23：家长页「查询」加 2027 五、六年级：学号 + 孩子名字（英文或中文全名），显示三个活动 + 组别 + 负责老师
insert into settings (key, value) values ('公布结果', '是') on conflict (key) do update set value = '是';
insert into kk_unit (id, kat, zh, bm, susunan) values ('U1', '制服团体', '红新月会', 'Bulan Sabit Merah', 1), ('C1', '学会', '华文学会', 'Persatuan Bahasa Cina', 10), ('S1', '运动与球类', '篮球', 'Bola Keranjang', 20) on conflict (id) do nothing;
insert into kk_guru (nama) values ('CIKGU UJI ATAS') on conflict do nothing;
insert into kk_kumpulan (id, unit_id, no, guru, label) values (99501, 'U1', 3, 'CIKGU UJI ATAS', 'Tahun 5'), (99502, 'C1', 1, null, 'Tahun 5–6'), (99503, 'S1', 2, 'CIKGU UJI ATAS', 'Tahun 5')
  on conflict (id) do nothing;
insert into kk_ahli (no, unit_id, kumpulan_id, nama, zh, kelas, tahun, j) values
  ('95001', 'U1', 99501, 'TAN AH KOW', '陈亚九', '5B', 5, 'L'), ('95001', 'C1', 99502, 'TAN AH KOW', '陈亚九', '5B', 5, 'L'), ('95001', 'S1', 99503, 'TAN AH KOW', '陈亚九', '5B', 5, 'L'),
  ('94001', 'U1', 99501, 'ANAK TAHUN EMPAT', '四年级', '4A', 4, 'P'),
  ('94002', 'U1', 99501, 'MURID BARU EMPAT', '新生', '4B', 4, 'P');
insert into students (no, bm, klass) values ('94001', 'ANAK TAHUN EMPAT', '3A');
do $$
declare r jsonb; i int;
begin
  perform tt_as(null);
  perform set_config('request.headers', '{"x-forwarded-for":"9.9.8.1"}', false);
  r := kk_semak_atas('95001', 'tan  ah-kow');
  assert (r->>'ok')::boolean, '英文名（大小写、空格、- 不管）: ' || r::text;
  assert r->'murid'->>'nama' = 'TAN AH KOW' and r->'murid'->>'kelas' = '5B' and (r->'murid'->>'tahun')::int = 5;
  assert jsonb_array_length(r->'aktiviti') = 3, '三个活动';
  assert (select count(*) from jsonb_array_elements(r->'aktiviti') a where a->>'kat' = '制服团体' and (a->>'kumpulan')::int = 3 and a->>'guru' = 'CIKGU UJI ATAS' and a->>'label' = 'Tahun 5') = 1, '组别 + 老师: ' || (r->'aktiviti')::text;
  assert (r->'aktiviti'->0->>'kat') = '制服团体', '按领域排';
  r := kk_semak_atas('95001', ' 陈亚九 ');
  assert (r->>'ok')::boolean, '中文名也可以';
  r := kk_semak_atas('95001', 'TAN AH');
  assert not (r->>'ok')::boolean, '名字要完整';
  r := kk_semak_atas('94001', 'ANAK TAHUN EMPAT');
  assert not (r->>'ok')::boolean and r->>'msg' like '%三%四年级%', '三、四年级用原本的查询: ' || r::text;
  assert (select count(*) from lookup_failures where ip = '9.9.8.1') = 1, '名字不对算一次错；四年级那次不算';
  r := kk_semak_atas('94002', '新生');
  assert (r->>'ok')::boolean and jsonb_array_length(r->'aktiviti') = 1 and r->'murid'->>'kelas' = '4B', '三、四年级新插班生查得到: ' || r::text;
  for i in 1..5 loop perform kk_semak_atas('95001', 'SALAH'); end loop;
  r := kk_semak_atas('95001', 'TAN AH KOW');
  assert (r->>'ok')::boolean, '错 6 次还可以查';
  perform kk_semak_atas('95001', 'SALAH');
  r := kk_semak_atas('95001', 'TAN AH KOW');
  assert not (r->>'ok')::boolean and r->>'msg' like '%10%', '错 7 次锁 10 分钟（和原本查询同一个计数）';
  delete from lookup_failures where ip = '9.9.8.1';
  update settings set value = '否' where key = '公布结果';
  r := kk_semak_atas('95001', 'TAN AH KOW');
  assert not (r->>'ok')::boolean and r->>'msg' like '%公布%', '还没公布就不显示: ' || r::text;
  assert has_function_privilege('anon', 'kk_semak_atas(text, text)', 'execute'), '家长不用登入';
end $$;
update settings set value = '是' where key = '公布结果';
delete from kk_ahli where no in ('95001', '94001', '94002'); delete from students where no = '94001'; delete from kk_kumpulan where id in (99501, 99502, 99503); delete from lookup_failures where ip = '9.9.8.1';
