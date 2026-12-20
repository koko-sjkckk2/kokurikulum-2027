-- =====================================================================
--  Semak Tugas「Pengurusan Murid」：查询学生课外活动 + 全校名单（班级 / 团体）打印（2026-12-16）
--  资料来自 kk_ahli（2027 全校三至六年级，含小组老师）。可重复运行。
--  谁可以看（2026-12-20 用户定）：只有登入的老师 / 校长 / 副校长 —— kk_tugas_boleh()。
--  「公布结果」不再决定 Semak Tugas 能不能看（家长页另外用 public_record）。
-- =====================================================================

-- Semak Tugas 登入规则：moe-dl 帐号且已在点名系统认领名字（或是点名 / 报告管理员）；
-- admins 表里的帐号（含 GPK KK 两个个人 Gmail）例外。
create or replace function kk_tugas_boleh() returns boolean
language sql stable security definer set search_path = public as $$
  select is_admin()
      or (kk_email() like '%@moe-dl.edu.my'
          and coalesce(auth.jwt() -> 'app_metadata' ->> 'provider', '') = 'google'   -- 只认 Google 登入（不收自己注册的 email/密码帐号）
          and (kk_nama_saya() is not null or kk_admin()));
$$;

-- 网页用：能不能进 + 原因（bukan_moe 不是 moe-dl 帐号 / belum_tuntut 还没认领名字）
create or replace function kk_saya_tugas() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('boleh', kk_tugas_boleh(), 'nama', kk_nama_saya(), 'email', kk_email(), 'admin', kk_admin(),
    'sebab', case when kk_tugas_boleh() then null
                  when kk_email() = '' then 'log_masuk'
                  when kk_email() not like '%@moe-dl.edu.my' then 'bukan_moe'
                  else 'belum_tuntut' end);
$$;

create or replace function kk_boleh_senarai() returns boolean
language sql stable security definer set search_path = public as $$
  select kk_tugas_boleh();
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

revoke execute on function kk_boleh_senarai(), kk_murid_cari(text), kk_senarai_penuh(), kk_tugas_boleh(), kk_saya_tugas() from public, anon;
grant execute on function kk_boleh_senarai(), kk_murid_cari(text), kk_senarai_penuh(), kk_tugas_boleh(), kk_saya_tugas() to authenticated;

select kk_murid_cari('3A') is not null as ok;
