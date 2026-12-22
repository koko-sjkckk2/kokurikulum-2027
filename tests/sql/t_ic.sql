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
