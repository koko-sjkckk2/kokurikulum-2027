-- 2026-12-31 开学前修正：补插班生 IC；没有活动的日期只限管理员
insert into kk_guru (nama, email) values ('GURU PB SATU', 'g-pb1@moe-dl.edu.my'), ('GURU PB DUA', 'g-pb2@moe-dl.edu.my') on conflict do nothing;
insert into kk_rahsia (nama, hash) values ('ic_garam', 'x') on conflict (nama) do nothing;
insert into kk_pentadbir (email) values ('g-pba@moe-dl.edu.my') on conflict do nothing;
insert into kk_unit (id, kat, zh, bm) values ('UPB', '制服团体', 'PB', 'PB') on conflict do nothing;
insert into kk_guru_unit (nama, unit_id, peranan) select 'GURU PB SATU', 'UPB', 'ketua';
insert into kk_kumpulan (id, unit_id, no, guru, label, lapor) values (97001, 'UPB', 1, 'GURU PB SATU', 'Tahun 4', 'Tahun 4');
insert into kk_ahli (no, unit_id, kumpulan_id, nama, kelas, tahun, j) values ('PB1', 'UPB', 97001, 'MURID PB', '4A', 4, 'L');
insert into kk_murid_rendah (no, nama, kelas, tahun, j, baru, baru_oleh) values ('PBR1', 'BARU PB', '1A', 1, 'L', now(), 'g-pb1@moe-dl.edu.my');
create or replace function tt_gagal(q text) returns text language plpgsql as $$ begin execute q; return null; exception when others then return sqlerrm; end $$;
do $$
declare h date := (now() at time zone 'Asia/Kuala_Lumpur')::date; r jsonb; s text;
begin
  perform tt_as('g-pb2@moe-dl.edu.my');
  assert (select not (x->>'ic')::boolean from jsonb_array_elements(kk_baru_senarai()) x where x->>'no' = 'PBR1'), '列表说还没有 IC';
  assert tt_gagal($q$select kk_baru_ic('PBR1', '12')$q$) like '%身份证%', '太短';
  assert tt_gagal($q$select kk_baru_ic('PB1', '200101-01-0001')$q$) like '%找不到%', '不是插班生';
  perform kk_baru_ic('PBR1', '200101-01-0001');
  assert (select (x->>'ic')::boolean from jsonb_array_elements(kk_baru_senarai()) x where x->>'no' = 'PBR1');
  assert (select hash from kk_ic where no = 'PBR1') = kk_ic_hash('200101010001'), '只存指纹';
  assert tt_gagal($q$select kk_baru_ic('PBR1', '200101-01-0002')$q$) like '%更正%', '别的老师不能改';
  perform tt_as('g-pb1@moe-dl.edu.my'); perform kk_baru_ic('PBR1', '200101-01-0003');
  assert not has_function_privilege('anon', 'kk_baru_ic(text, text)', 'execute') and not has_function_privilege('anon', 'kk_hari_kk(date)', 'execute');
  -- 日期
  delete from kk_takwim where tarikh = h;
  s := tt_gagal(format($q$select kk_hantar(97001, %L, false, '{}')$q$, h)); assert s like '%没有课外活动%', '老师不能点名: ' || coalesce(s, 'OK');
  s := tt_gagal(format($q$select kk_laporan_simpan(97001, %L, '{}')$q$, h)); assert s like '%没有课外活动%', '老师不能交报告: ' || coalesce(s, 'OK');
  r := kk_senarai(97001, h); assert (r->>'kunci')::boolean and (r->>'bukan_hari')::boolean;
  r := kk_laporan_buka(97001, h); assert (r->>'kunci')::boolean and (r->>'bukan_hari')::boolean;
  insert into kk_takwim (tarikh, aktif) values (h, false);
  assert tt_gagal(format($q$select kk_hantar(97001, %L, false, '{}')$q$, h)) like '%没有课外活动%', '停办的星期三也不行';
  insert into kk_takwim (tarikh, aktif) values ('2099-01-01', true);
  assert (kk_rumah(h)->>'seterus')::date > h, '下一次活动';
  perform tt_as('g-pba@moe-dl.edu.my'); perform kk_hantar(97001, h, false, '{}'); perform kk_laporan_simpan(97001, h, '{}');
  assert not (kk_senarai(97001, h)->>'kunci')::boolean, '管理员可以';
  update kk_takwim set aktif = true where tarikh = h;
  perform tt_as('g-pb1@moe-dl.edu.my'); perform kk_hantar(97001, h, false, '{}'); perform kk_laporan_simpan(97001, h, '{}');
  r := kk_senarai(97001, h); assert not (r->>'kunci')::boolean and not (r->>'bukan_hari')::boolean, '有活动那天照旧';
  delete from kk_takwim where tarikh in (h, '2099-01-01');
end $$;
delete from kk_laporan where unit_id = 'UPB'; delete from kk_sesi where kumpulan_id = 97001; delete from kk_ahli where no = 'PB1'; delete from kk_murid_rendah where no = 'PBR1'; delete from kk_ic where no = 'PBR1';
delete from kk_kumpulan where id = 97001; delete from kk_guru_unit where unit_id = 'UPB'; delete from kk_unit where id = 'UPB'; delete from kk_guru where nama like 'GURU PB%'; delete from kk_pentadbir where email = 'g-pba@moe-dl.edu.my';
