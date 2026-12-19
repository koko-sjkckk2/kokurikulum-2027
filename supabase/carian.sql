-- =====================================================================
--  Semak Tugas「Pengurusan Murid」：查询学生课外活动 + 全校名单（班级 / 团体）打印（2026-12-16）
--  资料来自 kk_ahli（2027 全校三至六年级，含小组老师）。可重复运行。
--  谁可以看：「公布结果」= 是 之后任何人；之前只有已登入点名系统的老师 / 管理员。
-- =====================================================================

create or replace function kk_boleh_senarai() returns boolean
language sql stable security definer set search_path = public as $$
  select lower(setting('公布结果')) in ('是', 'yes', 'ya', 'true')
      or kk_admin()
      or kk_nama_saya() is not null;
$$;

-- 查询学生：姓名（国文 / 中文）或 2027 班级
create or replace function kk_murid_cari(p_q text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare q text := upper(trim(coalesce(p_q, ''))); res jsonb;
begin
  if not kk_boleh_senarai() then
    return jsonb_build_object('boleh', false, 'tarikh', setting('公布结果日期'));
  end if;
  if length(q) < 2 then return jsonb_build_object('boleh', true, 'murid', '[]'::jsonb); end if;
  select coalesce(jsonb_agg(m order by m->>'kelas', m->>'nama'), '[]'::jsonb) into res from (
    select jsonb_build_object('kelas', min(a.kelas), 'nama', min(a.nama), 'zh', min(a.zh), 'j', min(a.j),
             'aktiviti', jsonb_agg(jsonb_build_object('kat', u.kat, 'zh', u.zh, 'bm', u.bm,
                           'kumpulan', k.no, 'guru', k.guru) order by case u.kat when '制服团体' then 1 when '学会' then 2 else 3 end)) m
    from kk_ahli a join kk_unit u on u.id = a.unit_id join kk_kumpulan k on k.id = a.kumpulan_id
    where a.no in (select distinct a2.no from kk_ahli a2
                   where upper(a2.nama) like '%' || q || '%' or a2.zh like '%' || trim(p_q) || '%' or upper(a2.kelas) = q
                   limit 80)
    group by a.no
  ) s;
  return jsonb_build_object('boleh', true, 'murid', res);
end $$;

-- 全校名单（打印用）：单位 + 每个学生的活动 [单位, 组别, 老师]
-- 2026-12-17：加上 AJK 职位（kk_ajk 表在 ajk.sql）
create or replace function kk_senarai_penuh() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not kk_boleh_senarai() then
    return jsonb_build_object('boleh', false, 'tarikh', setting('公布结果日期'));
  end if;
  return jsonb_build_object('boleh', true,
    'jawatan', to_jsonb(kk_ajk_jawatan()),
    'unit', (select jsonb_agg(jsonb_build_object('id', u.id, 'kat', u.kat, 'zh', u.zh, 'bm', u.bm, 'ketua', u.ketua,
               'kumpulan', (select jsonb_agg(jsonb_build_object('no', k.no, 'guru', k.guru, 'label', k.label) order by k.no)
                            from kk_kumpulan k where k.unit_id = u.id)) order by u.susunan) from kk_unit u),
    'murid', (select jsonb_agg(m order by m->>'k', m->>'n') from (
               select jsonb_build_object('k', min(a.kelas), 'n', min(a.nama), 'z', min(a.zh), 'j', min(a.j),
                        'a', jsonb_agg(jsonb_build_array(a.unit_id, k.no, k.guru, j.jawatan))) m
               from kk_ahli a join kk_kumpulan k on k.id = a.kumpulan_id
               left join kk_ajk j on j.kumpulan_id = a.kumpulan_id and j.no = a.no
               group by a.no) s),
    -- 2026-12-19：一、二年级名单（只给证书读取对名字用）
    'rendah', coalesce((select jsonb_agg(jsonb_build_object('k', r.kelas, 'n', r.nama, 'z', r.zh, 'j', r.j, 'a', '[]'::jsonb) order by r.kelas, r.nama)
               from kk_murid_rendah r), '[]'::jsonb));
end $$;

revoke execute on function kk_boleh_senarai(), kk_murid_cari(text), kk_senarai_penuh() from public;
grant execute on function kk_boleh_senarai(), kk_murid_cari(text), kk_senarai_penuh() to anon, authenticated;

select kk_murid_cari('3A') is not null as ok;
