-- Task 8：每周备份 kk_sandaran(p_kunci)
insert into students (no, zh, bm, klass, check_hash) values ('99001', '测试', 'UJI', '2A', 'HASHRAHSIA') on conflict do nothing;
insert into lookup_failures (ip) values ('1.2.3.4');
do $$
declare ok boolean; r jsonb;
begin
  perform tt_as(null);
  -- 没设钥匙
  begin perform kk_sandaran('apa-apa'); ok := true; exception when others then ok := false; end;
  assert not ok, '没设钥匙要拒绝';
  insert into kk_rahsia (nama, hash) values ('sandaran', encode(sha256(convert_to('KUNCI-BETUL', 'UTF8')), 'hex'));
  begin perform kk_sandaran('salah'); ok := true; exception when others then ok := false; end;
  assert not ok, '错钥匙要拒绝';
  r := kk_sandaran('KUNCI-BETUL');
  assert r ? 'masa' and r->'jadual' ? 'students' and r->'jadual' ? 'kk_ahli' and r->'jadual' ? 'kk_hadir' and r->'jadual' ? 'kk_laporan' and r->'jadual' ? 'allocations', '要有主要资料表';
  assert not (r->'jadual' ? 'lookup_failures'), '不备份 lookup_failures';
  assert not (r->'jadual' ? 'kk_rahsia'), '不备份钥匙表';
  assert not (r->'jadual'->'students' -> 0 ? 'check_hash'), 'students 不带 check_hash';
  assert (select count(*) from jsonb_array_elements(r->'jadual'->'students') x where x->>'no' = '99001') = 1, '学生资料在里面';
end $$;
do $$ begin
  assert not has_table_privilege('anon', 'kk_rahsia', 'select'), 'anon 不能读钥匙表';
  assert not has_table_privilege('authenticated', 'kk_rahsia', 'select'), 'authenticated 不能读钥匙表';
end $$;
