-- 2026-12-23：Sasaran PAJSK 2027
insert into kk_unit (id, kat, zh, bm, susunan) values ('C2', '学会', '国文学会', 'Persatuan Bahasa Melayu', 11) on conflict (id) do nothing;
insert into kk_guru (nama, email) values ('CIKGU SASARAN', 'g-sas@moe-dl.edu.my'), ('CIKGU LAIN', 'g-lain@moe-dl.edu.my') on conflict do nothing;
update kk_guru set email = 'g-sas@moe-dl.edu.my' where nama = 'CIKGU SASARAN';
update kk_guru set email = 'g-lain@moe-dl.edu.my' where nama = 'CIKGU LAIN';
insert into kk_kumpulan (id, unit_id, no, guru, label) values (99601, 'C2', 1, 'CIKGU SASARAN', 'Tahun 5–6'), (99602, 'C2', 2, 'CIKGU LAIN', 'Tahun 3')
  on conflict (id) do nothing;
insert into kk_ahli (no, unit_id, kumpulan_id, nama, zh, kelas, tahun, j) values
  ('96001', 'C2', 99601, 'MURID HIJAU', '绿', '6A', 6, 'L'),
  ('96002', 'C2', 99601, 'MURID KUNING', '黄', '6B', 6, 'P'),
  ('96003', 'C2', 99601, 'MURID EMPAT', '四', '4C', 4, 'L'),
  ('96004', 'C2', 99602, 'MURID TIGA', '三', '3A', 3, 'L');
insert into kk_pajsk_tov (no, tanda) values ('96001', 'hijau'), ('96002', 'kuning'), ('96003', 'merah') on conflict (no) do nothing;
insert into kk_ajk (kumpulan_id, jawatan, susunan, no) values (99601, 'N. PENGERUSI', 2, '96002') on conflict do nothing;
do $$
declare r jsonb; ok boolean; a jsonb;
begin
  perform tt_as('g-sas@moe-dl.edu.my');
  r := kk_sasaran_buka(99601);
  assert r->>'tarikh' = '2027-01-27', '截止 = 27/1/2027（同 AJK）';
  assert jsonb_array_length(r->'ahli') = 3, '4–6 年级三位';
  select x into a from jsonb_array_elements(r->'ahli') x where x->>'no' = '96002';
  assert a->>'jawatan' = 'NAIB PENGERUSI', 'AJK 职位带入: ' || a::text;
  assert a->>'tanda' = 'kuning', '五、六年级有标记';
  select x into a from jsonb_array_elements(r->'ahli') x where x->>'no' = '96001';
  assert a->>'jawatan' = 'AHLI AKTIF', '没有职位 = AHLI AKTIF';
  select x into a from jsonb_array_elements(r->'ahli') x where x->>'no' = '96003';
  assert a->'tanda' = 'null'::jsonb, '四年级没有标记（就算资料库有）';
  assert not (a::text like '%cgpa%' or a::text like '%gpa%'), '不传分数';

  r := kk_sasaran_simpan(99601, '[{"no":"96001","p":"  Kuiz   Bahasa Melayu ","pr":"daerah","pc":"Johan"},{"no":"96002","p":"Pidato","pr":"ZON","pc":"SAGUHATI"}]');
  assert (select pertandingan from kk_sasaran where no = '96001' and unit_id = 'C2') = 'Kuiz Bahasa Melayu', '去掉多余空格';
  assert (select peringkat || '/' || pencapaian from kk_sasaran where no = '96001') = 'DAERAH/JOHAN', '大写';
  assert (select oleh from kk_sasaran where no = '96002') = 'CIKGU SASARAN';

  begin perform kk_sasaran_simpan(99601, '[{"no":"96003","p":"X","pr":"SEKOLAH","pc":""}]'); ok := true; exception when others then ok := false; end;
  assert not ok, '三项要齐';
  begin perform kk_sasaran_simpan(99601, '[{"no":"96003","p":"X","pr":"BANDAR","pc":"JOHAN"}]'); ok := true; exception when others then ok := false; end;
  assert not ok, '级别要在名单里';
  begin perform kk_sasaran_simpan(99601, '[{"no":"96003","p":"X","pr":"SEKOLAH","pc":"PENYERTAAN"}]'); ok := true; exception when others then ok := false; end;
  assert not ok, '至少 Saguhati';
  begin perform kk_sasaran_simpan(99601, '[{"no":"96003","p":"<b>x</b>","pr":"SEKOLAH","pc":"JOHAN"}]'); ok := true; exception when others then ok := false; end;
  assert not ok, '比赛名称不收 < >';
  begin perform kk_sasaran_simpan(99601, '[{"no":"96004","p":"X","pr":"SEKOLAH","pc":"JOHAN"}]'); ok := true; exception when others then ok := false; end;
  assert not ok, '别组 / 三年级学生不行';

  r := kk_sasaran_simpan(99601, '[{"no":"96002","p":"","pr":"","pc":""}]');
  assert not exists (select 1 from kk_sasaran where no = '96002'), '三项都空 = 删除';

  r := kk_sasaran_ringkasan();
  assert jsonb_array_length(r->'kumpulan') = 1, '只看到自己的组、三年级组不列: ' || r::text;
  assert (r->'kumpulan'->0->>'jumlah')::int = 3 and (r->'kumpulan'->0->>'isi')::int = 1;
  assert r->'sekolah' = 'null'::jsonb, '老师没有全校统计';
  begin perform kk_sasaran_eksport(); ok := true; exception when others then ok := false; end;
  assert not ok, '老师不能下载全校';

  perform tt_as('g-lain@moe-dl.edu.my');
  begin perform kk_sasaran_simpan(99601, '[{"no":"96003","p":"X","pr":"SEKOLAH","pc":"JOHAN"}]'); ok := true; exception when others then ok := false; end;
  assert not ok, '别的老师不能改';
  begin perform kk_sasaran_buka(99601); ok := true; exception when others then ok := false; end;
  assert not ok, '别的老师不能看';

  perform tt_as(null);
  assert not has_function_privilege('anon', 'kk_sasaran_buka(int)', 'execute'), 'anon 不能用';
end $$;
insert into admins (email) values ('adm-sas@gmail.com') on conflict do nothing;
do $$
declare r jsonb; e jsonb;
begin
  perform tt_as('adm-sas@gmail.com');
  r := kk_sasaran_ringkasan();
  assert (r->'sekolah'->>'hijau')::int >= 1 and (r->'sekolah'->>'kuning')::int >= 1, '管理员有全校统计: ' || (r->'sekolah')::text;
  assert (r->'sekolah'->>'t6')::int >= 2;
  perform kk_sasaran_simpan(99601, '[{"no":"96002","p":"Pidato","pr":"ZON","pc":"KELIMA"}]');
  r := kk_sasaran_ringkasan();
  assert (r->'sekolah'->>'kuning_naik')::int >= 1, '黄标记目标高过校级';
  e := kk_sasaran_eksport();
  assert (select count(*) from jsonb_array_elements(e) x where x->>4 = 'MURID KUNING' and x->>7 = 'NAIB PENGERUSI' and x->>9 = 'ZON') = 1, '下载有职位和目标: ' || e::text;
  assert (select count(*) from jsonb_array_elements(e) x where x->>4 = 'MURID TIGA') = 0, '三年级不下载';
  assert (select count(*) from jsonb_array_elements(e) x where x->>4 = 'MURID EMPAT' and x->8 = 'null'::jsonb) = 1, '没填的也列出';
end $$;
