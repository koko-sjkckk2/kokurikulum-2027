# 2027 课外活动选填 · Pemilihan Aktiviti Kokurikulum 2027

国光二校 SJK(C) Kuo Kuang 2。家长为孩子填课外活动志愿，截止后由老师按志愿分配名额。

- `index.html`：家长页（选填、活动一览、查询结果）
- `admin.html`：老师管理页（概况、报名记录、分配名额、活动与名额、设置、学生名单）
- `config.js`：Supabase 网址和公开的 anon key
- `supabase/schema.sql`：数据库结构。在 Supabase SQL Editor 运行，可以重复运行。

网页放在 GitHub Pages，资料放在 Supabase（PostgreSQL）。学生名单不在这个 repository 里，由老师在管理页导入。

## 安全

- 所有资料表都开启 Row Level Security，匿名访客不能直接读任何表。
- 家长只能用三个数据库函数：`get_state`、`lookup_student`（要同时输入学号和班级）、`submit_choice`。
- 老师用 Supabase Auth 登录，email 要在 `admins` 表里才能读写资料、分配名额。

## 分配规则

每一类分开处理：
1. 先看全部第一志愿。人数不超过名额就全部录取，超额就抽签。
2. 没分到的学生，再按第二、第三志愿处理。
3. 三个志愿都满的学生，安排到剩余名额最多、而且学生可以参加的项目。

抽签按 `md5(抽签编号|类别|轮次|学号)` 排序，所以同一个抽签编号重跑，结果一样。
