-- =====================================================================
--  家长页「查询」：2027 五、六年级（2026-12-23，用户定：学号 + 孩子名字，显示活动 + 组别）
--  五、六年级没有参加选填，活动和组别在点名系统 kk_ahli（全校 3–6 年级）。
--  三、四年级照旧用 lookup_student（学号 + 2026 班级）。
--  错误次数和原本查询共用 lookup_failures（7 次 / 10 分钟）。可重复运行。
-- =====================================================================
create or replace function kk_nama_norm(p text) returns text
language sql immutable set search_path = public as $$
  select nullif(regexp_replace(upper(coalesce(p, '')), '[[:space:][:punct:]]', '', 'g'), '');
$$;

create or replace function kk_semak_atas(p_no text, p_nama text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare m record; n text := kk_nama_norm(p_nama); akt jsonb;
begin
  if too_many_failures() then
    return jsonb_build_object('ok', false, 'msg', '输入错误太多次，请 10 分钟后再试。Terlalu banyak cubaan, sila cuba lagi selepas 10 minit.');
  end if;
  if coalesce(trim(p_no), '') = '' or n is null then
    return jsonb_build_object('ok', false, 'msg', '请填学号和孩子的全名。Sila isi nombor murid dan nama penuh.');
  end if;
  select a.no, a.nama, a.zh, a.kelas, a.tahun into m from kk_ahli a
   where upper(a.no) = upper(trim(p_no)) and (kk_nama_norm(a.nama) = n or kk_nama_norm(a.zh) = n) limit 1;
  if m.no is null then
    perform note_failure();
    return jsonb_build_object('ok', false, 'msg', '找不到这位学生，请检查学号和全名（要和学校记录一样）。Murid tidak dijumpai. Sila semak nombor murid dan nama penuh.');
  end if;
  -- 2026-12-31：三、四年级的新插班生不在 students（没参加选填）→ 在这里查；其他三、四年级照旧用学号 + 2026 班级
  if coalesce(m.tahun, 0) not in (5, 6) and exists (select 1 from students s where upper(s.no) = upper(m.no)) then
    return jsonb_build_object('ok', false, 'msg', '2027 年三、四年级请选「三、四年级」，用学号和 2026 班级查询。Tahun 3 dan 4: sila guna nombor murid dan kelas 2026.');
  end if;
  if lower(setting('公布结果')) not in ('是', 'yes', 'ya', 'true') then
    return jsonb_build_object('ok', false, 'msg', '结果还没公布。Keputusan belum diumumkan.');
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('kat', u.kat, 'zh', u.zh, 'bm', u.bm,
           'kumpulan', nullif(k.no, 0), 'label', k.label, 'guru', k.guru) order by u.susunan, u.id), '[]'::jsonb)
    into akt
    from kk_ahli a join kk_unit u on u.id = a.unit_id join kk_kumpulan k on k.id = a.kumpulan_id
   where a.no = m.no;
  return jsonb_build_object('ok', true,
    'murid', jsonb_build_object('nama', m.nama, 'zh', m.zh, 'kelas', m.kelas, 'tahun', m.tahun),
    'aktiviti', akt);
end $$;

revoke execute on function kk_nama_norm(text), kk_semak_atas(text, text) from public;
grant execute on function kk_semak_atas(text, text) to anon, authenticated;
