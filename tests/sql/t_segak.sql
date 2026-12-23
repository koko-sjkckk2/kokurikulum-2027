-- 2026-12-23：SEGAK / BMI 记录：权限、保存、两部手机同时填
insert into kk_unit (id, kat, zh, bm, susunan) values ('C2', '学会', '国文学会', 'PBM', 11), ('S1', '运动与球类', '篮球', 'BK', 1) on conflict (id) do nothing;
insert into kk_guru (nama, email) values ('PJ SATU', 'g-pj1@moe-dl.edu.my'), ('PJ DUA', 'g-pj2@moe-dl.edu.my'), ('PANITIA', 'g-pan@moe-dl.edu.my'), ('BIASA', 'g-bia@moe-dl.edu.my') on conflict do nothing;
insert into kk_kumpulan (id, unit_id, no, label) values (99701, 'C2', 71, 'T'), (99702, 'S1', 72, 'T') on conflict (id) do nothing;
insert into kk_ahli (no, unit_id, kumpulan_id, nama, zh, kelas, tahun, j) values
  ('97001', 'C2', 99701, 'MURID A', '甲', '4X', 4, 'L'), ('97001', 'S1', 99702, 'MURID A', '甲', '4X', 4, 'L'),
  ('97002', 'C2', 99701, 'MURID B', '乙', '4X', 4, 'P'), ('97003', 'C2', 99701, 'MURID C', '丙', '5X', 5, 'P');
insert into kk_murid_rendah (no, nama, zh, kelas, tahun, j) values ('97004', 'MURID D', '丁', '2X', 2, 'L') on conflict do nothing;
insert into kk_segak_kelas values ('4X', 'PJ SATU'), ('2X', 'PJ SATU'), ('5X', 'PJ DUA');
insert into kk_segak_panitia values ('PANITIA');
do $$
declare r jsonb; ok boolean;
begin
  perform tt_as('g-pj1@moe-dl.edu.my');
  r := kk_segak_mula();
  assert (select string_agg(x->>'kelas', ',') from jsonb_array_elements(r->'kelas') x) = '2X,4X', '只看到自己的班: ' || r::text;
  assert (r->>'semua')::boolean = false and r->'guru' = 'null'::jsonb, '普通老师拿不到全校老师名单';
  assert jsonb_array_length(kk_segak_buka('{4X}', 1)) = 2, '同一学生两个团体只出现一次';
  begin perform kk_segak_buka('{4X,5X}', 1); ok := true; exception when others then ok := false; end;
  assert not ok, '不能打开别班';
  r := kk_segak_simpan(1, '[{"no":"97001","u":"tubi","v":14},{"no":"97001","u":"bmi","v":[135.5,30.2]},{"no":"97003","u":"tubi","v":9},{"no":"97004","u":"tubi","v":9},{"no":"97002","u":"ringkuk","v":26},{"no":"97002","u":"bmi","v":[13.5,30]},{"no":"xx","u":"tubi","v":1},{"no":"97002","u":"nama","v":1},{"no":"97002","u":"tubi","v":"abc"}]');
  assert (r->>'bil')::int = 2 and jsonb_array_length(r->'tolak') = 7, r::text;
  assert not exists (select 1 from kk_segak where no in ('97002', '97003', '97004')), '被拒绝的不留空行';
  perform kk_segak_simpan(1, '[{"no":"97001","u":"bangku","v":118}]');
  assert (select tubi = 14 and bangku = 118 and tinggi = 135.5 and oleh = 'PJ SATU' and tarikh is not null from kk_segak where no = '97001' and ujian = 1), '分开填会合在一起';
  perform kk_segak_simpan(1, '[{"no":"97001","u":"ringkuk","v":15},{"no":"97001","u":"jangkau","v":0},{"no":"97002","u":"status","v":"TH"},{"no":"97004","u":"bmi","v":[120,22]}]');
  r := kk_segak_mula();
  assert (select (x->>'siap1')::int = 2 and (x->>'siap2')::int = 0 from jsonb_array_elements(r->'kelas') x where x->>'kelas' = '4X'), '进度（0 cm 也算有填）';
  assert (select (x->>'siap1')::int = 1 from jsonb_array_elements(r->'kelas') x where x->>'kelas' = '2X'), '二年级只要 BMI';
  perform kk_segak_simpan(1, '[{"no":"97002","u":"tubi","v":20}]');
  assert (select status is null from kk_segak where no = '97002'), '补测后不再算缺席';
  perform kk_segak_simpan(1, '[{"no":"97002","u":"bangku","v":"XH"}]');
  assert (select bangku_xh and bangku is null from kk_segak where no = '97002');
  perform kk_segak_simpan(1, '[{"no":"97002","u":"bangku","v":null},{"no":"97002","u":"tubi","v":null}]');
  assert not exists (select 1 from kk_segak where no = '97002'), '全部清掉 = 删除';
  begin perform kk_segak_guru('4X', 'PJ DUA'); ok := true; exception when others then ok := false; end;
  assert not ok, '普通老师不能换老师';
  perform tt_as('g-bia@moe-dl.edu.my');
  assert jsonb_array_length(kk_segak_mula()->'kelas') = 0, '不教 PJ 的老师看不到';
  begin perform kk_segak_buka('{4X}', 1); ok := true; exception when others then ok := false; end;
  assert not ok;
  perform tt_as('g-pan@moe-dl.edu.my');
  assert (kk_segak_mula()->>'semua')::boolean and jsonb_array_length(kk_segak_buka('{4X,5X}', 1)) = 3, '科主任看全部';
  perform kk_segak_guru('4X', 'PJ DUA');
  perform tt_as('g-pj1@moe-dl.edu.my');
  begin perform kk_segak_buka('{4X}', 1); ok := true; exception when others then ok := false; end;
  assert not ok, '换老师后旧老师看不到';
  perform tt_as('orang@gmail.com');
  begin perform kk_segak_mula(); ok := true; exception when others then ok := false; end;
  assert not ok, '私人 Gmail 不行';
  assert not has_function_privilege('anon', 'kk_segak_mula()', 'execute') and not has_function_privilege('authenticated', 'kk_segak_murid()', 'execute');
  assert not has_table_privilege('authenticated', 'kk_segak', 'select');
end $$;
