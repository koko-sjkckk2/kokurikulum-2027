-- =====================================================================
--  2027 课外活动选填 · Pemilihan Aktiviti Kokurikulum 2027
--  Supabase (PostgreSQL) 数据库结构
--
--  用法：Supabase Dashboard → SQL Editor → 贴上整份 → Run。
--  可以重复运行（不会删除已有资料）。
--
--  安全设计：
--    * 所有资料表都开启 RLS；匿名访客（家长）不能直接读任何表。
--    * 家长只能通过三个函数：get_state / lookup_student / submit_choice。
--      必须同时知道「学号＋班级」才能看到那位学生。
--    * 老师登录后（email 在 admins 表里）才可以读写全部资料、分配名额。
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
--  资料表
-- ---------------------------------------------------------------------

create table if not exists settings (
  key   text primary key,
  value text not null default '',
  note  text not null default ''
);

create table if not exists activities (
  id       text primary key,                       -- U1 / C1 / S1 …（不要改）
  cat      text not null check (cat in ('制服团体', '学会', '运动与球类')),
  zh       text not null,
  bm       text not null default '',
  grades   int[] not null default '{2,3}',          -- 开放给 2026 年级
  quota    int not null default 0 check (quota >= 0),
  gender   text not null default '' check (gender in ('', '男', '女')),
  descr    text not null default '',
  teacher  text not null default '',
  schedule text not null default '',
  is_open  boolean not null default true,
  sort     int not null default 0
);

create table if not exists students (
  no         text primary key,                      -- 学号
  zh         text not null default '',
  bm         text not null default '',
  klass      text not null,                         -- 2026 班级，例如 2A
  gender     text not null default '' check (gender in ('', '男', '女')),
  uniform    text not null default '',              -- 三年级现有制服团体
  fixed_club text not null default ''               -- 固定学会（留空 = 照常选）
);
create index if not exists students_klass_idx on students (klass);
-- 第三核对项（例如 MyKid 末 4 码）只存哈希，不存原本的号码
alter table students add column if not exists check_hash text;
-- 2027 新班级（2026-12-15 加入；klass 保留 2026 班级，家长登入仍用 2026 班级）
alter table students add column if not exists klass2027 text;

create table if not exists submissions (
  no           text primary key references students(no) on delete cascade,
  choices      jsonb not null default '{}'::jsonb,  -- {"学会":["C1","C3","C2"], …}
  submitted_at timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table if not exists allocations (
  no      text not null references students(no) on delete cascade,
  cat     text not null check (cat in ('制服团体', '学会', '运动与球类')),
  act_id  text references activities(id),           -- null = 沿用 / 固定 / 待安排
  label   text not null default '',
  round   int,                                      -- 1-3 = 第几志愿；0 = 系统安排；null = 老师改/固定
  note    text not null default '',
  primary key (no, cat)
);

-- 固定名单（巡察员、校队等）：分配时先放进去、占用名额、不参加抽签。学生资料只在资料库，不放进 repo
create table if not exists fixed_members (
  no      text not null references students(no) on delete cascade,
  act_id  text not null references activities(id),
  note    text not null default '',
  primary key (no, act_id)
);

create table if not exists admins (
  email text primary key
);

-- ---------------------------------------------------------------------
--  权限：开 RLS，只有老师（admins）能直接读写
-- ---------------------------------------------------------------------

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from admins where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

do $$
declare t text;
begin
  foreach t in array array['settings','activities','students','submissions','allocations','admins','fixed_members'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists admin_all on %I', t);
    execute format('create policy admin_all on %I for all to authenticated using (is_admin()) with check (is_admin())', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
--  小工具
-- ---------------------------------------------------------------------

create or replace function setting(k text) returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select value from settings where key = k), '');
$$;

-- 设置里的时间是马来西亚时间文字，例如 2026-12-02 20:00
create or replace function setting_time(k text) returns timestamptz
language plpgsql stable security definer set search_path = public as $$
declare v text := trim(setting(k));
begin
  if v = '' then return null; end if;
  return (v || ' Asia/Kuala_Lumpur')::timestamptz;
exception when others then
  return null;
end $$;

create or replace function student_grade(s students) returns int
language sql immutable as $$
  select nullif(regexp_replace(s.klass, '\D.*$', ''), '')::int;
$$;

-- 2026 二年级：三类都选；三年级：制服团体沿用；有固定学会者不选学会
create or replace function required_cats(s students) returns text[]
language sql immutable as $$
  select array_remove(array[
    case when student_grade(s) = 2 then '制服团体' end,
    case when coalesce(s.fixed_club, '') = '' then '学会' end,
    '运动与球类'
  ], null);
$$;

create or replace function eligible(a activities, s students) returns boolean
language sql immutable as $$
  select a.is_open
     and student_grade(s) = any(a.grades)
     and (a.gender = '' or s.gender = '' or a.gender = s.gender);
$$;

create or replace function act_label(a activities) returns text
language sql immutable as $$
  select a.zh || case when a.bm <> '' then ' ' || a.bm else '' end;
$$;

create or replace function window_status() returns text
language sql stable security definer set search_path = public as $$
  select case
    when setting_time('开放时间') is not null and now() < setting_time('开放时间') then 'before'
    when setting_time('截止时间') is not null and now() > setting_time('截止时间') then 'after'
    else 'open' end;
$$;

create or replace function code_hash(p_no text, p_code text) returns text
language sql immutable as $$
  select case when coalesce(regexp_replace(p_code, '\s', '', 'g'), '') = '' then null
    else encode(sha256(convert_to(upper(regexp_replace(p_no, '\s', '', 'g')) || ':kk2027:' || upper(regexp_replace(p_code, '\s', '', 'g')), 'UTF8')), 'hex') end;
$$;

-- 需要核对码时：回传 null 表示通过，否则回传给家长看的错误讯息
create or replace function check_code(st students, p_code text) returns text
language plpgsql volatile security definer set search_path = public as $$
begin
  if lower(setting('需要核对码')) not in ('是', 'yes', 'ya', 'true') then return null; end if;
  if st.check_hash is null then
    return '这位学生的核对资料还没登记，请联络班主任。Maklumat pengesahan belum didaftarkan, sila hubungi guru kelas.';
  end if;
  if code_hash(st.no, p_code) is distinct from st.check_hash then
    perform note_failure();
    return '资料不符，请检查学号、班级和' || setting('核对码名称') || '。Maklumat tidak sepadan.';
  end if;
  return null;
end $$;

create or replace function find_student(p_no text, p_class text) returns students
language sql stable security definer set search_path = public as $$
  select * from students
  where upper(regexp_replace(no, '\s', '', 'g')) = upper(regexp_replace(coalesce(p_no, ''), '\s', '', 'g'))
    and upper(trim(klass)) = upper(trim(coalesce(p_class, '')))
  limit 1;
$$;

-- 家长页只显示部分名字（例如 陈*宇、CHAN J** Y*），够家长确认是自己的孩子，又不会泄露全名
create or replace function mask_zh(t text) returns text
language sql immutable as $$
  select case
    when coalesce(t, '') = '' then ''
    when char_length(t) <= 2 then left(t, 1) || '*'
    else left(t, 1) || repeat('*', char_length(t) - 2) || right(t, 1) end;
$$;

create or replace function mask_bm(t text) returns text
language sql immutable as $$
  select coalesce(string_agg(case when i = 1 then w else left(w, 1) || repeat('*', greatest(char_length(w) - 1, 0)) end, ' ' order by i), '')
  from unnest(regexp_split_to_array(trim(coalesce(t, '')), '\s+')) with ordinality as x(w, i)
  where w <> '';
$$;

create or replace function public_student(s students) returns jsonb
language sql stable as $$
  select jsonb_build_object(
    'zh', mask_zh(s.zh), 'bm', mask_bm(s.bm), 'klass', s.klass, 'klass2027', s.klass2027, 'grade', student_grade(s), 'gender', s.gender,
    'uniform', s.uniform, 'fixedClub', s.fixed_club, 'need', to_jsonb(required_cats(s)));
$$;

create or replace function public_record(p_no text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  sub submissions;
  names jsonb := '{}'::jsonb;
  res jsonb := null;
  c text;
begin
  select * into sub from submissions where no = p_no;
  if not found then
    -- 没提交：公布后仍然显示老师安排的结果
    if lower(setting('公布结果')) in ('是', 'yes', 'ya', 'true') or is_admin() then  -- 公布前管理员可预览
      select jsonb_object_agg(cat, label) into res from allocations where no = p_no;
      if res is not null then
        return jsonb_build_object('time', '', 'choices', '{}'::jsonb, 'ids', '{}'::jsonb, 'result', res, 'missing', true);
      end if;
    end if;
    return null;
  end if;
  foreach c in array array['制服团体','学会','运动与球类'] loop
    names := names || jsonb_build_object(c, coalesce((
      select jsonb_agg(act_label(a) order by e.ord)
      from jsonb_array_elements_text(coalesce(sub.choices -> c, '[]'::jsonb)) with ordinality e(id, ord)
      join activities a on a.id = e.id), '[]'::jsonb));
  end loop;
  if lower(setting('公布结果')) in ('是', 'yes', 'ya', 'true') or is_admin() then  -- 公布前管理员可预览
    select jsonb_object_agg(cat, label) into res from allocations where no = p_no;
  end if;
  return jsonb_build_object(
    'time', to_char(sub.updated_at at time zone 'Asia/Kuala_Lumpur', 'YYYY-MM-DD HH24:MI'),
    'choices', names, 'ids', sub.choices, 'result', res);
end $$;

-- ---------------------------------------------------------------------
--  防止乱猜学号：同一个 IP 10 分钟内猜错 7 次（2026-12-23 用户定，原本 20），就暂停 10 分钟
-- ---------------------------------------------------------------------

create table if not exists lookup_failures (
  ip text not null,
  at timestamptz not null default now()
);
create index if not exists lookup_failures_ip_at_idx on lookup_failures (ip, at);
alter table lookup_failures enable row level security;
revoke all on lookup_failures from anon, authenticated;

-- 2026-12-23（QA 9）：先用 Cloudflare 加上的 cf-connecting-ip（访客不能伪造）；x-forwarded-for 第一个地址可以被伪造，只当后备
create or replace function client_ip() returns text
language sql stable as $$
  with h as (select coalesce(nullif(current_setting('request.headers', true), ''), '{}')::json j)
  select coalesce(nullif(trim(j ->> 'cf-connecting-ip'), ''), nullif(trim(split_part(j ->> 'x-forwarded-for', ',', 1)), ''), 'unknown') from h;
$$;

create or replace function too_many_failures() returns boolean
language sql stable security definer set search_path = public as $$
  select count(*) >= 7 from lookup_failures where ip = client_ip() and at > now() - interval '10 minutes';
$$;

create or replace function note_failure() returns void
language sql volatile security definer set search_path = public as $$
  delete from lookup_failures where at < now() - interval '1 day';
  insert into lookup_failures (ip) values (client_ip());
$$;

-- ---------------------------------------------------------------------
--  家长用的三个函数
-- ---------------------------------------------------------------------

create or replace function get_state() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'school',      setting('学校名称'),
    'title',       setting('网页标题'),
    'notice',      setting('公告'),
    'declaration', setting('声明'),
    'resultDate',  setting('公布结果日期'),
    'published',   lower(setting('公布结果')) in ('是', 'yes', 'ya', 'true'),
    'needCode',    lower(setting('需要核对码')) in ('是', 'yes', 'ya', 'true'),
    'codeLabel',   setting('核对码名称'),
    'openAt',      (extract(epoch from setting_time('开放时间')) * 1000)::bigint,
    'closeAt',     (extract(epoch from setting_time('截止时间')) * 1000)::bigint,
    'now',         (extract(epoch from now()) * 1000)::bigint,
    'classes',     coalesce((select jsonb_agg(k order by k) from (select distinct klass k from students) x), '[]'::jsonb),
    'activities',  coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', a.id, 'cat', a.cat, 'zh', a.zh, 'bm', a.bm, 'grades', to_jsonb(a.grades), 'quota', a.quota,
        'gender', a.gender, 'desc', a.descr, 'teacher', a.teacher, 'time', a.schedule,
        'first', case when lower(setting('显示第一志愿人数')) in ('是', 'yes', 'ya', 'true')
                      then (select count(*) from submissions s where s.choices -> a.cat ->> 0 = a.id) end)
        order by a.sort, a.id)
      from activities a where a.is_open and a.quota > 0), '[]'::jsonb));
$$;

drop function if exists lookup_student(text, text);
create or replace function lookup_student(p_no text, p_class text, p_code text default null) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare st students; bad text;
begin
  if too_many_failures() then
    return jsonb_build_object('ok', false, 'msg', '输入错误太多次，请 10 分钟后再试。Terlalu banyak cubaan, sila cuba lagi selepas 10 minit.');
  end if;
  st := find_student(p_no, p_class);
  if st.no is null then
    perform note_failure();
    return jsonb_build_object('ok', false, 'msg', '找不到这位学生，请检查学号和班级。2027 年才转来的学生请选「新插班生」。Murid tidak dijumpai. Sila semak nombor murid dan kelas. Murid yang baru berpindah masuk: pilih "Murid baru".');
  end if;
  bad := check_code(st, p_code);
  if bad is not null then return jsonb_build_object('ok', false, 'msg', bad); end if;
  return jsonb_build_object('ok', true, 'student', public_student(st), 'record', public_record(st.no));
end $$;

drop function if exists submit_choice(text, text, jsonb, boolean);
create or replace function submit_choice(p_no text, p_class text, p_choices jsonb, p_agreed boolean, p_code text default null) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  st students;
  bad text;
  c text;
  ids text[];
  want int;
  clean jsonb := '{}'::jsonb;
  existed boolean;
begin
  if not coalesce(p_agreed, false) then
    return jsonb_build_object('ok', false, 'msg', '请先勾选声明。Sila tandakan akuan.');
  end if;
  if window_status() = 'before' then
    return jsonb_build_object('ok', false, 'msg', '选填还没开始。Pemilihan belum dibuka.');
  elsif window_status() = 'after' then
    return jsonb_build_object('ok', false, 'msg', '选填已经截止。Pemilihan sudah ditutup.');
  end if;

  if too_many_failures() then
    return jsonb_build_object('ok', false, 'msg', '输入错误太多次，请 10 分钟后再试。Terlalu banyak cubaan, sila cuba lagi selepas 10 minit.');
  end if;
  st := find_student(p_no, p_class);
  if st.no is null then
    perform note_failure();
    return jsonb_build_object('ok', false, 'msg', '找不到这位学生。Murid tidak dijumpai.');
  end if;
  bad := check_code(st, p_code);
  if bad is not null then return jsonb_build_object('ok', false, 'msg', bad); end if;

  foreach c in array required_cats(st) loop
    select least(3, count(*)) into want from activities a where a.cat = c and eligible(a, st);
    ids := array(select jsonb_array_elements_text(coalesce(p_choices -> c, '[]'::jsonb)));
    if coalesce(array_length(ids, 1), 0) <> want
       or (select count(distinct x) from unnest(ids) x) <> want
       or (select count(*) from activities a where a.id = any(ids) and a.cat = c and eligible(a, st)) <> want then
      return jsonb_build_object('ok', false, 'msg', '「' || c || '」请选满 ' || want || ' 个不同的志愿。Sila lengkapkan ' || want || ' pilihan.');
    end if;
    clean := clean || jsonb_build_object(c, to_jsonb(ids));
  end loop;

  existed := exists (select 1 from submissions where no = st.no);
  insert into submissions (no, choices) values (st.no, clean)
  on conflict (no) do update set choices = excluded.choices, updated_at = now();

  return jsonb_build_object('ok', true, 'updated', existed, 'record', public_record(st.no));
end $$;

-- ---------------------------------------------------------------------
--  老师用：分配名额
--  每一类分开：第一轮看第一志愿，没超额全录取，超额抽签；第二、三轮同样。
--  三个志愿都满 → 安排到剩余名额最多、学生可以参加的项目。
--  抽签 = md5(抽签编号 + 类别 + 轮次 + 学号) 排序；同一个编号重跑结果一样。
-- ---------------------------------------------------------------------

create or replace function allocate(p_seed int default null) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  seed text := coalesce(p_seed::text, nullif(trim(setting('抽签编号')), ''));
  c text;
  k int;
  a activities;
  rem int;
  r students;
  best activities;
  summary jsonb := '[]'::jsonb;
  counts int[];
  auto_n int; none_n int; need_n int; cap int; miss_n int; mauto_n int;
  auto_grades int[] := (select coalesce(array_agg(x::int), '{}') from regexp_split_to_table(setting('未提交自动安排年级'), '\D+') x where x <> '');
begin
  if not is_admin() then raise exception '只有老师可以分配名额'; end if;

  -- 抽签编号留空 → 第一次分配时随机产生并记下来，之后重跑结果一样
  if seed is null then
    seed := substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);
    insert into settings (key, value, note) values ('抽签编号', seed, '第一次分配时随机产生。同一个编号重新分配，结果一样')
    on conflict (key) do update set value = excluded.value;
  end if;

  -- 锁：已经有分配结果时，要先把设置「允许重新分配」改成「是」才可以重新分配（2026-12-15，负责老师要求）
  if exists (select 1 from allocations) and lower(coalesce(setting('允许重新分配'), '')) not in ('是', 'yes', 'ya', 'true') then
    raise exception '重新分配已锁定：要经课外活动负责老师同意，并先把设置「允许重新分配」改成「是」。Agihan semula dikunci.';
  end if;
  delete from allocations where true;  -- Supabase 要求 delete 一定要有 where

  -- 不用选的（全部学生，不管有没有提交）：三年级制服团体沿用、固定学会
  insert into allocations (no, cat, label, note)
  select s.no, '制服团体', coalesce(nullif(s.uniform, ''), '2026 的制服团体') || '（沿用）', ''
  from students s where student_grade(s) <> 2
    -- 固定名单里有制服团体（例如管乐团）的三年级学生不沿用 2026 制服团体
    and not exists (select 1 from fixed_members f join activities fa on fa.id = f.act_id where f.no = s.no and fa.cat = '制服团体');
  insert into allocations (no, cat, label, note)
  select s.no, '学会', s.fixed_club || '（固定）', ''
  from students s where s.fixed_club <> '';

  -- 固定名单：先放进去，占用名额，不参加抽签（同一类别已有安排的不重复）
  insert into allocations (no, cat, act_id, label, round, note)
  select distinct on (f.no, fa.cat) f.no, fa.cat, fa.id, act_label(fa), null,
         '固定名单' || case when f.note <> '' then '：' || f.note else '' end
  from fixed_members f join activities fa on fa.id = f.act_id join students fs on fs.no = f.no
  where not exists (select 1 from allocations x where x.no = f.no and x.cat = fa.cat)
  order by f.no, fa.cat, fa.sort;

  foreach c in array array['制服团体','学会','运动与球类'] loop
    counts := array[0, 0, 0]; auto_n := 0; none_n := 0;
    select count(*) into need_n from submissions sub join students s using (no) where c = any(required_cats(s));
    select coalesce(sum(quota), 0) into cap from activities where cat = c and is_open;

    for k in 0..2 loop
      for a in select * from activities where cat = c and is_open order by sort, id loop
        rem := a.quota - (select count(*) from allocations x where x.cat = c and x.act_id = a.id);
        continue when rem <= 0;
        with picked as (
          select sub.no from submissions sub join students s using (no)
          where c = any(required_cats(s))
            and eligible(a, s)
            and sub.choices -> c ->> k = a.id
            and not exists (select 1 from allocations x where x.no = sub.no and x.cat = c)
          order by md5(seed || '|' || c || '|' || k || '|' || sub.no)
          limit rem
        )
        insert into allocations (no, cat, act_id, label, round, note)
        select no, c, a.id, act_label(a), k + 1,
               case when k = 0 then '' else c || '：第' || substr('一二三', k + 1, 1) || '志愿' end
        from picked;
        get diagnostics rem = row_count;
        counts[k + 1] := counts[k + 1] + rem;
      end loop;
    end loop;

    for r in
      select s.* from submissions sub join students s using (no)
      where c = any(required_cats(s))
        and not exists (select 1 from allocations x where x.no = sub.no and x.cat = c)
      order by md5(seed || '|' || c || '|x|' || sub.no)
    loop
      select a2.* into best from activities a2
      where a2.cat = c and eligible(a2, r)
        and a2.quota > (select count(*) from allocations x where x.cat = c and x.act_id = a2.id)
      order by a2.quota - (select count(*) from allocations x where x.cat = c and x.act_id = a2.id) desc, a2.sort
      limit 1;
      if best.id is not null then
        insert into allocations (no, cat, act_id, label, round, note)
        values (r.no, c, best.id, act_label(best), 0, c || '：三个志愿都满，系统安排');
        auto_n := auto_n + 1;
      else
        insert into allocations (no, cat, label, note) values (r.no, c, '', c || '：没有名额，请老师安排');
        none_n := none_n + 1;
      end if;
      best := null;
    end loop;

    -- 没提交的学生：设置「未提交自动安排年级」里的年级 → 系统安排到剩余名额最多的活动
    mauto_n := 0;
    for r in
      select s.* from students s
      where c = any(required_cats(s))
        and student_grade(s) = any(auto_grades)
        and not exists (select 1 from submissions sub where sub.no = s.no)
        and not exists (select 1 from allocations x where x.no = s.no and x.cat = c)
      order by md5(seed || '|' || c || '|m|' || s.no)
    loop
      select a2.* into best from activities a2
      where a2.cat = c and eligible(a2, r)
        and a2.quota > (select count(*) from allocations x where x.cat = c and x.act_id = a2.id)
      order by a2.quota - (select count(*) from allocations x where x.cat = c and x.act_id = a2.id) desc, a2.sort
      limit 1;
      if best.id is not null then
        insert into allocations (no, cat, act_id, label, round, note)
        values (r.no, c, best.id, act_label(best), 0, c || '：未提交，系统安排');
        mauto_n := mauto_n + 1;
      end if;
      best := null;
    end loop;

    -- 其余没提交的学生：留给老师安排
    insert into allocations (no, cat, label, note)
    select s.no, c, '', c || '：未提交，请老师安排'
    from students s
    where c = any(required_cats(s))
      and not exists (select 1 from submissions sub where sub.no = s.no)
      and not exists (select 1 from allocations x where x.no = s.no and x.cat = c);
    get diagnostics miss_n = row_count;

    summary := summary || jsonb_build_object('cat', c, 'need', need_n, 'capacity', cap,
      'round1', counts[1], 'round2', counts[2], 'round3', counts[3], 'auto', auto_n, 'unplaced', none_n, 'missing', miss_n, 'missingAuto', mauto_n);
  end loop;

  return jsonb_build_object('seed', seed, 'summary', summary);
end $$;

-- ---------------------------------------------------------------------
--  老师用：导入学生名单（经函数写入，不依赖资料表权限）
-- ---------------------------------------------------------------------

create or replace function norm_gender(t text) returns text
language sql immutable as $$
  select case
    when upper(regexp_replace(coalesce(t, ''), '[\s()（）]', '', 'g')) in ('男', '男生', 'L', 'M', 'LELAKI', 'MALE') then '男'
    when upper(regexp_replace(coalesce(t, ''), '[\s()（）]', '', 'g')) in ('女', '女生', 'P', 'F', 'PEREMPUAN', 'FEMALE') then '女'
    else '' end;
$$;

create or replace function import_students(p_rows jsonb) returns int
language plpgsql volatile security definer set search_path = public as $$
declare n int;
begin
  if not is_admin() then raise exception '只有老师可以导入名单（目前身份：%）', coalesce(auth.jwt() ->> 'email', auth.jwt() ->> 'role', '未登录'); end if;
  insert into students (no, zh, bm, klass, gender, uniform, fixed_club, check_hash)
  select distinct on (r ->> 'no')
         r ->> 'no', coalesce(r ->> 'zh', ''), coalesce(r ->> 'bm', ''), upper(r ->> 'klass'),
         norm_gender(r ->> 'gender'),
         coalesce(r ->> 'uniform', ''), coalesce(r ->> 'fixed_club', ''),
         code_hash(r ->> 'no', r ->> 'code')
  from jsonb_array_elements(p_rows) with ordinality as x(r, i)
  where coalesce(r ->> 'no', '') <> '' and coalesce(r ->> 'klass', '') <> ''
  order by r ->> 'no', i desc
  on conflict (no) do update set zh = excluded.zh, bm = excluded.bm, klass = excluded.klass,
    gender = excluded.gender, uniform = excluded.uniform, fixed_club = excluded.fixed_club,
    check_hash = coalesce(excluded.check_hash, students.check_hash);
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function import_students(jsonb) from public, anon;
grant execute on function import_students(jsonb) to authenticated;

create or replace function whoami() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('role', coalesce(auth.jwt() ->> 'role', '(none)'), 'email', coalesce(auth.jwt() ->> 'email', ''), 'admin', is_admin());
$$;
grant execute on function whoami() to anon, authenticated;

-- ---------------------------------------------------------------------
--  Semak Tugas「Pengurusan Murid」：各活动学生名单（公布结果后才显示，不用登入）
-- ---------------------------------------------------------------------
create or replace function pengurusan_murid(p_act text default null) returns jsonb
language sql stable security definer set search_path = public as $$
  with p as (select lower(setting('公布结果')) in ('是', 'yes', 'ya', 'true') as pub)
  select jsonb_build_object(
    'published',  p.pub,
    'resultDate', setting('公布结果日期'),
    'activities', case when p.pub then coalesce((
      select jsonb_agg(jsonb_build_object('id', a.id, 'cat', a.cat, 'zh', a.zh, 'bm', a.bm,
               'n', (select count(*) from allocations x where x.act_id = a.id)) order by a.sort, a.id)
      from activities a
      where a.is_open or exists (select 1 from allocations x where x.act_id = a.id)
    ), '[]'::jsonb) else '[]'::jsonb end,
    'members', case when p.pub and p_act is not null then coalesce((
      select jsonb_agg(jsonb_build_object('klass', s.klass, 'zh', s.zh, 'bm', s.bm, 'gender', s.gender,
               'fixed', case when x.note like '固定名单：%' then substr(x.note, 6) else '' end) order by s.klass, s.bm, s.no)
      from allocations x join students s using (no)
      where x.act_id = p_act
    ), '[]'::jsonb) end
  )
  from p;
$$;
revoke execute on function pengurusan_murid(text) from public, anon, authenticated;   -- 2026-12-23（QA 2）：旧函数会传回学生全名，页面已不用 → 不开放给任何人

-- ---------------------------------------------------------------------
--  函数权限
-- ---------------------------------------------------------------------

-- 资料表权限：老师（authenticated）可读写，但 RLS 只放行 admins 里的 email；家长（anon）完全不能直接读写
grant select, insert, update, delete on settings, activities, students, submissions, allocations, admins, fixed_members to authenticated;
revoke all on settings, activities, students, submissions, allocations, admins, fixed_members from anon;

revoke all on function allocate(int) from public, anon;
grant execute on function allocate(int) to authenticated;
grant execute on function get_state() to anon, authenticated;
grant execute on function lookup_student(text, text, text) to anon, authenticated;
grant execute on function submit_choice(text, text, jsonb, boolean, text) to anon, authenticated;
revoke execute on function setting(text), setting_time(text), find_student(text, text), public_record(text) from anon;

-- ---------------------------------------------------------------------
--  预设资料（已存在就不覆盖）
-- ---------------------------------------------------------------------

insert into settings (key, value, note) values
  ('学校名称', '国光二校 SJK(C) KUO KUANG 2', '显示在网页最上方'),
  ('网页标题', '2027 课外活动选填', ''),
  ('开放时间', '2026-12-02 20:00', '马来西亚时间'),
  ('截止时间', '2026-12-04 22:00', '截止前家长可以修改志愿'),
  ('公告', '每类活动请填第一、第二、第三志愿。不是先到先得，截止后按志愿分配，额满时抽签。', ''),
  ('声明', '我确认已经认真地选出我要参与的课外活动（制服团体、学会和运动）。课外活动的最终安排由学校全权决定，并保证严格遵守相关规定。Saya telah membuat pilihan aktiviti kokurikulum dengan baik. Segala keputusan akhir kokurikulum adalah ditentukan oleh pihak sekolah.', '提交前家长要勾选'),
  ('公布结果日期', '2026-12-12', '显示给家长看'),
  ('公布结果', '否', '分配并检查后改成「是」'),
  ('抽签编号', '', '留空：第一次分配时随机产生。截止前不要填'),
  ('需要核对码', '否', '名单导入核对码后改成「是」，家长就要多填一项'),
  ('核对码名称', 'MyKid / 出生证号码最后 4 位', '显示给家长看，例如「MyKid 最后 4 位」'),
  ('未提交自动安排年级', '2', '没提交的学生由系统安排到剩余名额最多的活动。填 2、3 或 2,3（2026 年级）；留空 = 全部留给老师安排'),
  ('显示第一志愿人数', '否', '「是」= 家长页显示每个活动有几人填第一志愿'),
  ('允许重新分配', '否', '「否」= 锁住「重新分配」，避免洗掉手动调整。要重新分配须经课外活动负责老师同意，用完改回「否」')
on conflict (key) do nothing;

-- 2027 活动（依 TUGASAN_GURU_PENASIHAT_2027_MATA v4）
-- 名额依 2026 年 3–5 年级实际人数和《Tugasan Guru 2027 v4》预计人数调整（二、三年级共用）
insert into activities (id, cat, zh, bm, grades, quota, gender, teacher, is_open, sort) values
  ('U1', '制服团体', '红新月会', 'BULAN SABIT MERAH MALAYSIA (BSMM)', '{2}', 105, '', 'KEK PEI SHI', true, 1),
  ('U2', '制服团体', '童子军', 'PENGAKAP', '{2}', 105, '', 'ADRIAN LING HING LEONG', true, 2),
  ('U3', '制服团体', '少年军', 'TUNAS KADET REMAJA SEKOLAH', '{2}', 105, '', 'RANNI GABRIEAL YAMIN', true, 3),
  ('U4', '制服团体', '圣约翰救伤队', 'ST. JOHN AMBULANS', '{2}', 50, '', 'IVAN YEO ZHI WUI', true, 4),
  ('U5', '制服团体', '管乐团（只限已入选学生）', 'PANCARAGAM (murid terpilih sahaja)', '{2}', 48, '', 'TEE YONG FATT', true, 5),
  ('C1', '学会', '华文学会', 'PERSATUAN BAHASA CINA', '{2,3}', 140, '', 'ONG LI CHUEN', true, 11),
  ('C2', '学会', '国文学会', 'PERSATUAN BAHASA MELAYU', '{2,3}', 135, '', 'ASLAN BIN MUKHSAM', true, 12),
  ('C3', '学会', '英文学会', 'PERSATUAN BAHASA INGGERIS', '{2,3}', 140, '', 'JOAN LIM SHI CHING', true, 13),
  ('C4', '学会', 'STEM 学会', 'KELAB STEM', '{2,3}', 200, '', 'LIM CHYE KOON', true, 14),
  ('C5', '学会', '美术学会', 'KELAB SENI KREATIF', '{2,3}', 50, '', 'LAM YING YIN', true, 15),
  ('C6', '学会', '同侪学会', 'KELAB PEMBIMBING RAKAN SEBAYA', '{2,3}', 35, '', 'LIM LEI SUAN', true, 16),
  ('C7', '学会', '贷书室学会', 'KELAB SPBT', '{2,3}', 40, '', 'ANG HOOI LING', true, 17),
  ('C8', '学会', '电脑学会', 'KELAB KOMPUTER', '{2,3}', 45, '', 'LOK SEE EE', true, 18),
  ('C9', '学会', '国家原则与防范罪案学会', 'KELAB RUKUN NEGARA & PENCEGAH JENAYAH', '{2,3}', 40, '', 'LIM KHANG WEE', true, 19),
  ('C10', '学会', '合唱团（只限已入选学生）', 'KELAB KOIR (murid terpilih sahaja)', '{2,3}', 40, '', 'LOCK AI LENG', true, 20),
  ('S1', '运动与球类', '篮球', 'BOLA KERANJANG', '{2,3}', 130, '', 'LOH FONG YEE', true, 31),
  ('S2', '运动与球类', '乒乓', 'PING PONG', '{2,3}', 35, '', 'FONG CHIA WEN', true, 32),
  ('S3', '运动与球类', '排球', 'BOLA TAMPAR', '{2,3}', 150, '', 'DIVIONNE FOWLER JAMES', true, 33),
  ('S4', '运动与球类', '羽球', 'BADMINTON', '{2,3}', 115, '', 'HO WOEI LUN', true, 34),
  ('S5', '运动与球类', '足球', 'BOLA SEPAK', '{2,3}', 135, '', 'LIAW YIEN WEA', true, 35),
  ('S6', '运动与球类', '英式女篮', 'BOLA JARING', '{2,3}', 135, '女', 'TON MEE LAN', true, 36),
  ('S7', '运动与球类', '田径', 'OLAHRAGA', '{2,3}', 85, '', 'MUHAMMAD AIZAT SHAKIMI BIN MAZUKI', true, 37)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
--  审查老师：可以登录管理页查看全部资料，但不能修改
-- ---------------------------------------------------------------------

create table if not exists reviewers (email text primary key);
alter table reviewers enable row level security;
drop policy if exists admin_all on reviewers;
create policy admin_all on reviewers for all to authenticated using (is_admin()) with check (is_admin());
grant select, insert, update, delete on reviewers to authenticated;
revoke all on reviewers from anon;

create or replace function is_reviewer() returns boolean
language sql stable security definer set search_path = public as $$
  select is_admin() or exists (
    select 1 from reviewers where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

do $$
declare t text;
begin
  foreach t in array array['settings','activities','students','submissions','allocations'] loop
    execute format('drop policy if exists reviewer_read on %I', t);
    execute format('create policy reviewer_read on %I for select to authenticated using (is_reviewer())', t);
  end loop;
end $$;

create or replace function whoami() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('role', coalesce(auth.jwt() ->> 'role', '(none)'), 'email', coalesce(auth.jwt() ->> 'email', ''),
                            'admin', is_admin(), 'reviewer', is_reviewer());
$$;
grant execute on function whoami() to anon, authenticated;

-- ---------------------------------------------------------------------
--  一次性修正：把旧的预设抽签编号 2027 清掉（截止后分配时会随机产生）
-- ---------------------------------------------------------------------
update settings set value = '', note = '留空：第一次分配时随机产生。截止前不要填'
where key = '抽签编号' and value = '2027' and not exists (select 1 from allocations);

-- ---------------------------------------------------------------------
--  函数权限（放在最后）：先全部收回，再只开放需要的
--  PostgreSQL 预设把函数开放给 PUBLIC，所以要从 PUBLIC 收回
-- ---------------------------------------------------------------------
revoke execute on all functions in schema public from public, anon, authenticated;

grant execute on function get_state(), lookup_student(text, text, text),
  submit_choice(text, text, jsonb, boolean, text) to anon, authenticated;
revoke execute on function pengurusan_murid(text) from public, anon, authenticated;   -- 2026-12-23（QA 2）：旧函数会传回学生全名，页面已不用 → 不开放给任何人
grant execute on function whoami(), allocate(int), import_students(jsonb) to authenticated;
-- RLS policy 里用到，登录的老师必须能执行
grant execute on function is_admin(), is_reviewer() to authenticated;

-- 以后新建的函数也默认不开放
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
