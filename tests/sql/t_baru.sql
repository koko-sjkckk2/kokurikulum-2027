-- Task 6：插班生学号 / 名字检查（S4）
insert into kk_guru (nama, email) values ('GURU BARU', 'g-7@moe-dl.edu.my') on conflict do nothing;
do $$
declare ok boolean;
begin
  perform tt_as('g-7@moe-dl.edu.my');
  -- 不合格学号
  begin perform kk_baru_tambah('{"no":"X'');ALERT(1)//","nama":"ALI","kelas":"1A","j":"L"}'); ok := true; exception when others then ok := false; end;
  assert not ok, '学号含引号应拒绝';
  -- 名字含危险字元
  begin perform kk_baru_tambah('{"nama":"ALI <B>","kelas":"1A","j":"L"}'); ok := true; exception when others then ok := false; end;
  assert not ok, '名字含 < > 应拒绝';
  begin perform kk_baru_tambah('{"nama":"ALI \"X","kelas":"1A","j":"L"}'); ok := true; exception when others then ok := false; end;
  assert not ok, '名字含双引号应拒绝';
  begin perform kk_baru_tambah('{"nama":"ALI","zh":"<img>","kelas":"1A","j":"L"}'); ok := true; exception when others then ok := false; end;
  assert not ok, '中文名含 < > 应拒绝';
  -- 合格
  perform kk_baru_tambah('{"no":"T1-1A-099","nama":"NUR''AIN A/L ABU","kelas":"1A","j":"P"}');
  perform kk_baru_tambah('{"no":"26999","nama":"TAN AH KOW","kelas":"2B","j":"L"}');
  perform kk_baru_tambah('{"nama":"LIM @ LEE","kelas":"1C","j":"L"}');
  assert (select count(*) from kk_murid_rendah where baru is not null) = 3, '三位合格的插班生要加进去';
end $$;
