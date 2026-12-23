-- 2026-12-23 QA 检查后的修正：1 认领名字、2 旧名单函数、5 插班生编号、9 IP
insert into kk_guru (nama) values ('GURU UJI QA') on conflict do nothing;
insert into kk_unit (id, kat, zh, bm) values ('U9', '制服团体', 'QA', 'QA') on conflict do nothing;
insert into kk_kumpulan (id, unit_id, no, label, lapor) values (98001, 'U9', 1, 'Tahun 4', 'Tahun 4') on conflict do nothing;
insert into kk_rahsia (nama, hash) values ('ic_garam', 'x') on conflict do nothing;
insert into kk_pentadbir (email) values ('penyelaras.qa@moe-dl.edu.my') on conflict do nothing;
insert into kk_ahli (no, unit_id, kumpulan_id, nama, kelas, tahun, j) values ('QA1', 'U9', 98001, 'MURID TETAP', '4A', 4, 'L') on conflict do nothing;
create or replace function tt_gagal(q text) returns text language plpgsql as $$ begin execute q; return null; exception when others then return sqlerrm; end $$;
do $$
declare r jsonb; a text; b text; i int; n int := 0; s record;
begin
  perform tt_as('luar@gmail.com');
  assert kk_guru_belum() = '[]'::jsonb, 'Gmail 看不到名字';
  assert tt_gagal($q$select kk_tuntut('GURU UJI QA')$q$) like '%moe-dl%', 'Gmail 不能认领';
  perform tt_as('g-qa@moe-dl.edu.my', 'email');
  assert tt_gagal($q$select kk_tuntut('GURU UJI QA')$q$) like '%moe-dl%', '自己注册的 email/密码帐号不能认领';
  perform tt_as('g-qa@moe-dl.edu.my');
  assert kk_guru_belum() ? 'GURU UJI QA' and not kk_guru_belum() ? 'PHANG OI MEI', '老师名字有、校长名字没有';
  assert tt_gagal($q$select kk_tuntut('PHANG OI MEI')$q$) like '%GPK KK%', '校长名字不能自己认领';
  assert not kk_admin();
  assert kk_tuntut('GURU UJI QA')->>'nama' = 'GURU UJI QA', 'moe-dl 老师照旧可以认领';
  perform tt_as('penyelaras.qa@moe-dl.edu.my');
  perform kk_set_email('PHANG OI MEI', 'g-gb@moe-dl.edu.my');
  perform tt_as('g-gb@moe-dl.edu.my'); assert kk_admin(), 'GPK 设定后校长 = 管理员';
  update kk_guru set email = null where nama in ('PHANG OI MEI', 'GURU UJI QA');
  assert not has_function_privilege('anon', 'pengurusan_murid(text)', 'execute') and not has_function_privilege('authenticated', 'pengurusan_murid(text)', 'execute'), '旧名单函数关闭';
  -- 5
  perform tt_as('penyelaras.qa@moe-dl.edu.my');
  a := kk_baru_tambah('{"nama":"MURID LAMA","kelas":"4A","j":"L","ic":"170101019999","kumpulan":[98001]}')->>'no';
  assert a ~ '^BARU\d{3,}$', a;
  perform kk_sasaran_simpan(98001, jsonb_build_array(jsonb_build_object('no', a, 'p', 'KAWAD', 'pr', 'ZON', 'pc', 'JOHAN')));
  perform kk_hantar(98001, current_date, false, jsonb_build_object(a, 'Tanpa sebab'));
  perform kk_baru_padam(a);
  select jumlah, hadir into s from kk_sesi where kumpulan_id = 98001 and tarikh = current_date;
  assert s.jumlah = 1 and s.hadir = 1, '删除后点名人数对: ' || s::text;
  assert not exists (select 1 from kk_sasaran where no = a) and not exists (select 1 from kk_hadir where no = a), '旧资料清掉';
  b := kk_baru_tambah('{"nama":"MURID LAIN","kelas":"4A","j":"P","ic":"170202029999","kumpulan":[98001]}')->>'no';
  assert b <> a, '编号不重用: ' || a || ' ' || b;
  perform kk_baru_padam(b);
  -- 9
  perform tt_as(null);
  for i in 1..10 loop
    perform set_config('request.headers', format('{"x-forwarded-for":"10.0.0.%s", "cf-connecting-ip":"203.0.113.77"}', i), false);
    if lookup_student('SALAH', '2A')->>'msg' like '%找不到%' then n := n + 1; end if;
  end loop;
  assert n = 7, '伪造 x-forwarded-for 也在 7 次后锁: ' || n;
  delete from lookup_failures where ip = '203.0.113.77';
end $$;
delete from kk_kumpulan where id = 98001; delete from kk_unit where id = 'U9'; delete from kk_guru where nama = 'GURU UJI QA'; delete from kk_pentadbir where email like 'penyelaras.qa%';
drop function tt_gagal(text);
