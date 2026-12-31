-- =====================================================================
--  每周备份（2026-12-20 用户定：放 2027 文件夹）。可重复运行，不删资料。
--  Supabase 免费版没有可下载的备份 → Apps Script「KK 2027 Laporan」每星期日 22:00
--  调 kk_sandaran(钥匙) 取全部资料表，存成 JSON 到 Drive「11 SANDARAN DATA 2027 (SISTEM)」。
--  钥匙：Apps Script 脚本属性 SANDARAN_KUNCI；这里只存它的 SHA-256（kk_rahsia，任何人都读不到）。
--  不备份：lookup_failures（家长查询失败记录）、kk_rahsia 本身、students.check_hash、
--    kk_segak（学生 BMI = 健康资料；备份文件夹全校老师都打得开。要留底请在 SEGAK 页下载 Excel）、
--    kk_minit / kk_minit_hadir / kk_minit_tt（会议记录只给管理员和 Ketua 看，里面有老师签名）。
-- =====================================================================

create table if not exists kk_rahsia (
  nama text primary key,
  hash text not null
);
alter table kk_rahsia enable row level security;
revoke all on kk_rahsia from public, anon, authenticated;

create or replace function kk_sandaran(p_kunci text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare t text; res jsonb := '{}'::jsonb; rows jsonb;
begin
  if coalesce(p_kunci, '') = '' or not exists (
       select 1 from kk_rahsia where nama = 'sandaran' and hash = encode(sha256(convert_to(p_kunci, 'UTF8')), 'hex')) then
    raise exception 'Tiada kebenaran. 没有权限。';
  end if;
  for t in select tablename from pg_tables where schemaname = 'public'
             and tablename not in ('lookup_failures', 'kk_rahsia', 'kk_segak', 'kk_minit', 'kk_minit_hadir', 'kk_minit_tt') order by tablename loop
    execute format('select coalesce(jsonb_agg(to_jsonb(x) - ''check_hash''), ''[]''::jsonb) from %I x', t) into rows;
    res := res || jsonb_build_object(t, rows);
  end loop;
  return jsonb_build_object('masa', to_char(now() at time zone 'Asia/Kuala_Lumpur', 'YYYY-MM-DD HH24:MI'), 'jadual', res);
end $$;

revoke execute on function kk_sandaran(text) from public;
grant execute on function kk_sandaran(text) to anon, authenticated;   -- 没有正确钥匙什么都拿不到
