-- =====================================================================
--  2027 Surat Penubuhan / Lantikan Guru Penasihat（2026-12-18）
--  Apps Script「KK 2027 Laporan」用管理员登入 token 调用，产生每个团体的成立信、每位老师的委任信。
--  可重复运行。
-- =====================================================================
create or replace function kk_surat_data() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not kk_admin() then raise exception 'Hanya pentadbir. 只限管理员。'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object(
      'id', u.id, 'kat', u.kat, 'zh', u.zh, 'bm', u.bm,
      'ketua', coalesce((select gu.nama from kk_guru_unit gu where gu.unit_id = u.id and gu.peranan = 'ketua' order by gu.nama limit 1), u.ketua),
      'guru', coalesce((select jsonb_agg(jsonb_build_object('nama', gu.nama, 'peranan', gu.peranan)
                         order by case gu.peranan when 'ketua' then 0 when 'penolong' then 1 else 2 end, gu.nama)
                        from kk_guru_unit gu where gu.unit_id = u.id), '[]'::jsonb))
    order by u.susunan, u.id), '[]'::jsonb) from kk_unit u);
end $$;

revoke execute on function kk_surat_data() from public, anon;
grant execute on function kk_surat_data() to authenticated;

-- 检查：每个单位的老师人数
select u.id, u.bm, count(gu.nama) as guru from kk_unit u left join kk_guru_unit gu on gu.unit_id = u.id group by u.id, u.bm, u.susunan order by u.susunan, u.id;
