-- Task 2：Semak Tugas 登入规则（假资料）
insert into kk_guru (nama, email) values ('GURU GMAIL', 'a@gmail.com'), ('GURU MOE', 'g-1@moe-dl.edu.my'), ('GURU BELUM', null)
  on conflict do nothing;
insert into admins (email) values ('zhihangching95@gmail.com') on conflict do nothing;
insert into settings (key, value) values ('公布结果', '是') on conflict (key) do update set value = '是';

do $$
declare r jsonb;
begin
  perform tt_as(null);
  assert kk_tugas_boleh() = false, '匿名不能进';
  perform tt_as('a@gmail.com');
  r := kk_saya_tugas();
  assert (r->>'boleh')::boolean = false and r->>'sebab' = 'bukan_moe', 'gmail 已认领 → bukan_moe: ' || r::text;
  perform tt_as('g-2@moe-dl.edu.my');
  r := kk_saya_tugas();
  assert (r->>'boleh')::boolean = false and r->>'sebab' = 'belum_tuntut', 'moe 未认领 → belum_tuntut: ' || r::text;
  perform tt_as('G-1@MOE-DL.EDU.MY');
  r := kk_saya_tugas();
  assert (r->>'boleh')::boolean and r->>'nama' = 'GURU MOE', 'moe 已认领 → 可以: ' || r::text;
  assert kk_tugas_boleh(), 'kk_tugas_boleh moe';
  perform tt_as('zhihangching95@gmail.com');
  assert kk_tugas_boleh(), '管理员个人 gmail 例外';
  -- 「公布结果」=是 也不能匿名拿全名单
  perform tt_as(null);
  assert (kk_senarai_penuh()->>'boleh')::boolean = false, '匿名 kk_senarai_penuh 必须 boleh=false';
  assert (kk_murid_cari('AB')->>'boleh')::boolean = false, '匿名 kk_murid_cari 必须 boleh=false';
  perform tt_as('a@gmail.com');
  assert (kk_senarai_penuh()->>'boleh')::boolean = false, 'gmail 老师也不行';
  perform tt_as('g-1@moe-dl.edu.my');
  assert (kk_senarai_penuh()->>'boleh')::boolean, 'moe 老师可以';
end $$;

-- 权限：anon 不能执行名单函数
do $$ begin
  assert not has_function_privilege('anon', 'kk_senarai_penuh()', 'execute'), 'anon 不应有 kk_senarai_penuh';
  assert not has_function_privilege('anon', 'kk_murid_cari(text)', 'execute'), 'anon 不应有 kk_murid_cari';
  assert has_function_privilege('authenticated', 'kk_saya_tugas()', 'execute'), 'authenticated 要有 kk_saya_tugas';
  assert has_function_privilege('authenticated', 'kk_tugas_boleh()', 'execute'), 'authenticated 要有 kk_tugas_boleh';
end $$;

-- 审查修正（Important 7）：moe-dl 的 email/密码帐号（非 Google 登入）不能进；管理员（admins）照旧可用 email/密码
do $$ begin
  perform tt_as('g-1@moe-dl.edu.my', 'email');
  assert kk_tugas_boleh() = false, '用 email/密码注册的 moe-dl 帐号不能进';
  perform tt_as('zhihangching95@gmail.com', 'email');
  assert kk_tugas_boleh(), 'admins 用 email/密码照旧可以';
end $$;

-- 审查修正（Important 2）：插班生函数也只限 Semak Tugas 登入规则
do $$
declare ok boolean;
begin
  perform tt_as('a@gmail.com');
  begin perform kk_baru_senarai(); ok := true; exception when others then ok := false; end;
  assert not ok, '个人 Gmail 不能用 kk_baru_senarai';
  begin perform kk_baru_pilihan('3A'); ok := true; exception when others then ok := false; end;
  assert not ok, '个人 Gmail 不能用 kk_baru_pilihan';
  begin perform kk_baru_tambah('{"nama":"X","kelas":"1A","j":"L"}'); ok := true; exception when others then ok := false; end;
  assert not ok, '个人 Gmail 不能用 kk_baru_tambah';
  perform tt_as('g-1@moe-dl.edu.my');
  perform kk_baru_senarai();
end $$;
