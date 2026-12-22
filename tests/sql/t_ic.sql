-- IC 指纹：kk_ic 只存 sha256(盐 + 正规化 IC)，没有人能直接读
insert into kk_rahsia (nama, hash) values ('ic_garam', 'GARAM-UJI') on conflict (nama) do update set hash = excluded.hash;
do $$ begin
  assert kk_ic_norm(' 190411-10-0023 ') = '190411100023', '去掉 - 和空格';
  assert kk_ic_norm('k395 1234a') = 'K3951234A', '护照转大写';
  assert kk_ic_hash('190411-10-0023') = left(encode(sha256(convert_to('GARAM-UJI:190411100023', 'UTF8')), 'hex'), 16), '指纹 = sha256(盐:IC) 前 16 字';
  assert kk_ic_hash('190411100023') = kk_ic_hash('190411-10-0023'), '有没有 - 一样';
  assert kk_ic_hash('') is null and kk_ic_hash(null) is null, '空的没有指纹';
  assert not has_table_privilege('anon', 'kk_ic', 'select'), 'anon 不能读 kk_ic';
  assert not has_table_privilege('authenticated', 'kk_ic', 'select'), 'authenticated 不能读 kk_ic';
  assert not has_function_privilege('anon', 'kk_ic_hash(text)', 'execute'), 'anon 不能直接算指纹';
  assert not has_function_privilege('authenticated', 'kk_ic_hash(text)', 'execute'), 'authenticated 不能直接算指纹';
end $$;

-- 家长同意书：用孩子 IC 找（只回这支队伍里的这一位）；错 5 次锁 10 分钟（另一个计数，不影响选填系统的 20 次）
insert into kk_ic (no, hash) values ('91001', kk_ic_hash('150101-01-1111')), ('91002', kk_ic_hash('150202-02-2222')), ('91003', kk_ic_hash('K3951234A'));
insert into kk_pasukan (id, kod, nama) values (9901, 'KODUJI-IC-12345', 'UJI IC');
insert into kk_pasukan_ahli (pasukan_id, no, nama, zh, kelas, j) values
  (9901, '91001', 'ANAK SATU', '一号', '4B', 'L'), (9901, '91003', 'ANAK LUAR', '', '5C', 'P');
do $$
declare r jsonb; i int;
begin
  perform tt_as(null);
  perform set_config('request.headers', '{"x-forwarded-for":"9.9.9.1"}', false);
  r := kk_pasukan_cari_ic('KODUJI-IC-12345', '150101-01-1111');
  assert (r->>'ok')::boolean and r->'murid'->>'no' = '91001' and r->'murid'->>'nama' = 'ANAK SATU' and r->'murid'->>'kelas' = '4B', 'IC 对就找到: ' || r::text;
  r := kk_pasukan_cari_ic('KODUJI-IC-12345', ' 150101011111 ');
  assert (r->>'ok')::boolean, '没有 - 也可以';
  r := kk_pasukan_cari_ic('KODUJI-IC-12345', 'k3951234a');
  assert (r->>'ok')::boolean and r->'murid'->>'no' = '91003', '护照小写也可以';
  r := kk_pasukan_cari_ic('KODUJI-IC-12345', '150202-02-2222');
  assert not (r->>'ok')::boolean, '本校学生但不在这支队伍 → 找不到';
  r := kk_pasukan_cari_ic('SALAH-KOD-123456', '150101-01-1111');
  assert not (r->>'ok')::boolean, '链接错';
  r := kk_pasukan_cari_ic('KODUJI-IC-12345', '');
  assert not (r->>'ok')::boolean, '空的不行';
  assert (select count(*) from kk_ic_gagal where ip = '9.9.9.1') = 2, '空的不算错；不在队伍、链接错各算 1 次，现在 = ' || (select count(*) from kk_ic_gagal where ip = '9.9.9.1');
  for i in 1..3 loop perform kk_pasukan_cari_ic('KODUJI-IC-12345', '999999-99-9999'); end loop;
  r := kk_pasukan_cari_ic('KODUJI-IC-12345', '150101-01-1111');
  assert not (r->>'ok')::boolean and r->>'msg' like '%10%', '错 5 次后连对的也锁: ' || r::text;
  assert not too_many_failures(), '选填系统的计数不受影响';
  perform set_config('request.headers', '{"x-forwarded-for":"9.9.9.2"}', false);
  r := kk_pasukan_cari_ic('KODUJI-IC-12345', '150101-01-1111');
  assert (r->>'ok')::boolean, '别的 IP 不受影响';
  -- 结果不带 IC / 指纹
  assert not (r->'murid' ? 'hash') and not (r->'murid' ? 'ic'), '不回传 IC 或指纹';
end $$;
do $$ begin
  assert has_function_privilege('anon', 'kk_pasukan_cari_ic(text, text)', 'execute'), '家长（anon）可以用';
  assert not has_function_privilege('anon', 'kk_pasukan_cari(text, text, text)', 'execute'), '旧的学号/名字查找不再开放';
  assert not has_table_privilege('anon', 'kk_ic_gagal', 'select'), 'anon 不能读错误记录';
end $$;

-- 找到后给一张凭证（tanda）；提交时 Apps Script 用 kk_pasukan_sah(kod, no, tanda) 核对，不计错误次数
do $$
declare r jsonb; s jsonb; t text; i int;
begin
  perform tt_as(null);
  perform set_config('request.headers', '{"x-forwarded-for":"9.9.9.3"}', false);
  r := kk_pasukan_cari_ic('KODUJI-IC-12345', '150101-01-1111');
  t := r->>'tanda';
  assert length(t) = 32, '有 32 字的凭证: ' || coalesce(t, 'null');
  s := kk_pasukan_sah('KODUJI-IC-12345', '91001', t, '150101-01-1111');
  assert not (kk_pasukan_sah('KODUJI-IC-12345', '91001', t, '150202-02-2222')->>'ok')::boolean, '表格里的孩子 IC 要和这位学生一样';
  assert (s->>'ok')::boolean and s->'murid'->>'nama' = 'ANAK SATU' and s->'murid'->>'kelas' = '4B', '凭证对 → 回学生: ' || s::text;
  assert not (kk_pasukan_sah('KODUJI-IC-12345', '91003', t, '150101011111')->>'ok')::boolean, '凭证只对这位学生';
  assert not (kk_pasukan_sah('SALAH-KOD-123456', '91001', t, '150101011111')->>'ok')::boolean, '凭证只对这支队伍';
  assert not (kk_pasukan_sah('KODUJI-IC-12345', '91001', 'x', '150101011111')->>'ok')::boolean, '乱填不行';
  assert not (kk_pasukan_sah('KODUJI-IC-12345', '91001', null, '150101011111')->>'ok')::boolean, '空的不行';
  delete from kk_pasukan_ahli where pasukan_id = 9901 and no = '91001';
  assert not (kk_pasukan_sah('KODUJI-IC-12345', '91001', t, '150101011111')->>'ok')::boolean, '被移出队伍后凭证失效';
  perform set_config('request.headers', '{"x-forwarded-for":"9.9.9.4"}', false);
  for i in 1..10 loop perform kk_pasukan_sah('KODUJI-IC-12345', '91001', 'salah', '150101011111'); end loop;
  assert (select count(*) from kk_ic_gagal where ip = '9.9.9.4') = 0, 'kk_pasukan_sah 不计错误（不会把大家锁住）';
end $$;
do $$ begin
  assert has_function_privilege('anon', 'kk_pasukan_sah(text, text, text, text)', 'execute'), 'Apps Script（anon）可以用';
end $$;

-- 插班生：一定要填 IC（只存指纹）；IC 已属于别的学生 → 拒绝；删除插班生连指纹一起删
insert into kk_guru (nama, email) values ('GURU IC', 'g-8@moe-dl.edu.my') on conflict do nothing;
do $$
declare ok boolean; r jsonb;
begin
  perform tt_as('g-8@moe-dl.edu.my');
  begin perform kk_baru_tambah('{"nama":"TANPA IC","kelas":"1A","j":"L"}'); ok := true; exception when others then ok := false; end;
  assert not ok, '没有 IC 要拒绝';
  begin perform kk_baru_tambah('{"nama":"IC PENDEK","kelas":"1A","j":"L","ic":"12-3"}'); ok := true; exception when others then ok := false; end;
  assert not ok, 'IC 太短要拒绝';
  begin perform kk_baru_tambah('{"nama":"IC SAMA","kelas":"1A","j":"L","ic":"150101-01-1111"}'); ok := true; exception when others then ok := false; end;
  assert not ok, 'IC 已经是别的学生（91001）要拒绝';
  r := kk_baru_tambah('{"no":"BARUIC1","nama":"MURID IC","kelas":"2A","j":"P","ic":"190505-05-5555"}');
  assert (select hash from kk_ic where no = 'BARUIC1') = kk_ic_hash('190505055555'), '存了指纹';
  assert length((select hash from kk_ic where no = 'BARUIC1')) = 16, '只存 16 字指纹';
  perform kk_baru_padam('BARUIC1');
  assert not exists (select 1 from kk_ic where no = 'BARUIC1'), '删除插班生连指纹一起删';
end $$;

-- 老师打开队伍：每位队员带 ic = 系统里有没有 IC（没有的话家长找不到）
update kk_pasukan set oleh = 'g-8@moe-dl.edu.my' where id = 9901;
insert into kk_pasukan_ahli (pasukan_id, no, nama, kelas) values (9901, 'TEMPX', 'TANPA IC', '3C') on conflict do nothing;
do $$
declare r jsonb;
begin
  perform tt_as('g-8@moe-dl.edu.my');
  r := kk_pasukan_buka(9901);
  assert (select (x->>'ic')::boolean from jsonb_array_elements(r->'ahli') x where x->>'no' = '91003'), '有 IC → true';
  assert not (select (x->>'ic')::boolean from jsonb_array_elements(r->'ahli') x where x->>'no' = 'TEMPX'), '没有 IC → false';
  assert not exists (select 1 from jsonb_array_elements(r->'ahli') x where x ? 'hash'), '不传指纹';
end $$;
