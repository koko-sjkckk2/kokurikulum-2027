# Semak Tugas 登入 + 审计修正（2026-12-20，第 2 版）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Semak Tugas（tugas/）整个改成只有登入的老师 / 校长 / 副校长才能用（moe-dl 帐号；管理员两个个人 Gmail 例外），同时修好两份审计中已核实的问题。不删除任何资料。

**Architecture:** 真正的保护在服务器：Supabase 新函数 `kk_tugas_boleh()` 决定谁能看；两个 Apps Script（KK 2027 Laporan、Semak Tugas Kokurikulum 2027）凡是 tugas/ 用到的读取 / 提交都要带登入 token，并在服务器检查。网页只是显示登入画面。登入沿用 hadir/ 的 Google 登入（登入后转回 tugas/）。

**Tech Stack:** Supabase Postgres（本机 PostgreSQL 16 测试）、Google Apps Script（node vm + 假物件测试）、原生 JS。

**Spec（用户 2026-12-20 决定）:**
- 必须登入：Semak Tugas 整个（查任务、才艺班、校外比赛、周会颁奖、每月之星、学生查询 / 打印、Surat）。
- 不改：hadir/、pasukan/（照旧任何 Google 帐号登入 + 认领名字）；家长页 index.html、izin/ 保持公开。
- 谁能进：email 是 `@moe-dl.edu.my` **且**已在 hadir/ 认领名字（kk_guru，含校长、副校长）；或 email 在 `admins` 表（含 zhihangching95@gmail.com、nyihsheng@gmail.com）。
- 校外比赛：登入老师提交，**不用**管理员核实；提交者 = 登入的老师（不用再打名字）。
- 照旧要做：S4 插班生按钮、S2a 服务器端文件检查、D1 每周备份到 2027 文件夹、审计 2 的 T01 T02 T06 T07 T08 T13 T19 T20。

## Global Constraints
- 不删除、不覆盖任何资料表资料或 Drive 文件；Sheet 只「加栏」不改旧栏位置（ptPadam_ 用的 hash 栏仍是第 19 栏）。
- 学生名单、名字不进 repo；测试只用假名字。
- 不改 `allocate()`、不碰「允许重新分配」。
- 改 Semak Tugas 只改 `tugas/baru/_src/lama.html`（+ head/body/extra）再跑 build.py；改 hadir/ 只改 `hadir/baru/_src/lama.html` 再跑 `build.py --live`。
- 写进线上资料库、部署 Apps Script、推送 main 之前先给用户确认。文字一律 BM + 中文。

## Review Focus
1. 老师以前用个人 Gmail 认领名字 → 进不了 Semak Tugas：画面要说清楚原因和做法（请 GPK KK 在 Akaun guru 清除配对，再用 moe-dl 登入）。
2. 登入过期（Supabase token 1 小时）→ 自动续期或回到登入画面，不能空白。
3. 共用电脑：按「Log keluar 登出」后，下一位看不到上一位的任务、缓存资料、提交记录。
4. 同名不同班的学生（3A、3B 各一位）读证书时两位都加进来。
5. 一次 30 张证书（现有功能）仍可提交；第 31 张一开始就挡下。

---

### Task 1: 本机测试环境
**Files:** Create `tests/sql/setup.sh`、`tests/sql/stub.sql`（anon/authenticated 角色、`auth.jwt()` 可用 `set_config('request.jwt.claims', …)` 控制）、`tests/gs/harness.js`（vm 载入 .gs，假 Utilities / CacheService / UrlFetchApp / SpreadsheetApp）
- [ ] setup.sh 依序载入 schema、kehadiran、laporan、ajk、baru、carian、pasukan、surat，全部无错误
- [ ] Commit

### Task 2: 资料库登入规则 `kk_tugas_boleh()`
**Interfaces — Produces:** `kk_tugas_boleh() returns boolean`（authenticated）；`kk_saya_tugas() returns jsonb` = `{boleh, nama, email, sebab}`（sebab：`'bukan_moe'` | `'belum_tuntut'` | null）。
**Files:** Modify `supabase/carian.sql`（kk_boleh_senarai 改用 kk_tugas_boleh；revoke anon）、`supabase/ajk.sql` 第 143 行；Create 函数放 carian.sql；Test `tests/sql/t_tugas.sql`
- [ ] 测试：anon → false；`a@gmail.com` 已认领 → false（sebab bukan_moe）；`g-1@moe-dl.edu.my` 未认领 → false（belum_tuntut）；moe-dl 已认领 → true；`zhihangching95@gmail.com`（admins）→ true；「公布结果」=是 时 anon 调 kk_senarai_penuh → boleh false
- [ ] 跑 → 失败 → 实作 → 跑 → 通过
- [ ] Commit

### Task 3: KK 2027 Laporan（Apps Script）读取 / 提交要登入 + 文件检查
**Interfaces — Produces:** POST `{jenis:'baca', api:'bakat'|'pt'|'surat'|'gambar', token, …原本的 GET 参数}` → 同原本 GET 的回传；`tugasBoleh_(token) → {nama, email}`（不合格 throw；结果按 token hash 缓存 5 分钟）；`ptSemakFail_(fail)`；`hadKadar_(kunci, maks, saat)`。
**Files:** Modify `apps-script/Laporan.gs`；Test `tests/gs/t_laporan.js`
- [ ] 测试：GET `?api=bakat|pt|surat|gambar` → `{ok:false, ralat:'Sila log masuk…'}`（`?api=izin` 照旧公开）；POST baca 没 token / token 不合格 → 报错；合格 → 资料；pt / ptocr / ptpadam 没 token → 报错；pt 提交「Diisi oleh」= tugasBoleh_ 的 nama，第 20 栏 = email；ptpadam：同 email 在截止前可删、别人不可、管理员随时可删；`image/gif`、5 MB+1 → 报错；30 个通过；`hadKadar_('pt',30,600)` 第 31 次报错
- [ ] 跑 → 失败 → 实作 → 跑 → 通过（izin / izinguru / ajk / surat 产生 / Laporan 产生不改）
- [ ] 新增 POST `jenis:'ptsaya'`（token）→ 我在截止前可删的记录（取代浏览器里的 kunci 清单）
- [ ] Commit

### Task 4: Semak Tugas Kokurikulum 2027（另一个 Apps Script）`?api=data` 要登入
**Files:** Create `apps-script/SemakTugas.gs`（先用内置浏览器从编辑器复制现有代码进 repo，**原样**一次 commit）；再 Modify 加 token 检查（调 Supabase `kk_tugas_boleh`）；Test `tests/gs/t_semak.js`
- [ ] Commit 原样代码
- [ ] 测试：GET `?api=data` → 要登入；POST `{api:'data', token}` 合格 → 原本资料
- [ ] 实作 → 通过 → Commit

### Task 5: tugas/ 登入画面 + 启动重写（含 T02）
**Files:** Modify `tugas/baru/_src/lama.html`、`body.html`、`extra.js`；`hadir/baru/_src/lama.html`（支持 `?kembali=tugas`：登入并认领名字后转回 `../tugas/`）
- [ ] 登入画面：校舍照 img/kampus.jpg + 「Log masuk (akaun MOE) 用 MOE 帐号登入」→ `../hadir/?kembali=tugas`；`kk_saya_tugas()` 的 sebab 各有双语说明
- [ ] 启动顺序：先确认登入 → 才读缓存 / 资料（路由函数先定义，修 T02）；读取失败显示原因 + 「Cuba lagi 重试」；缓存显示「资料更新于 …」
- [ ] 所有 `fetch(...?api=...)` 改成 POST baca + token；token 快过期时用 refresh_token 续期，失败回登入画面
- [ ] 菜单加「Log keluar 登出」：清 Supabase token、kk_data、kk_nama、pt_saya
- [ ] 校外比赛：拿掉「Diisi oleh」栏（显示登入老师名字）；「我提交的记录」改用 ptsaya；拿掉 kk_padan_nama 的需要（登入后 P 已载入）
- [ ] 本机浏览器测试：未登入 / gmail / 未认领 / moe-dl 已认领 / 管理员 gmail 五种画面截图
- [ ] Commit

### Task 6: S4 插班生学号 / 名字检查 + data- 按钮
**Files:** `supabase/baru.sql`、`tugas/baru/_src/lama.html`；Test `tests/sql/t_baru.sql`
- [ ] 测试：学号 `X');ALERT(1)//` 报错；名字含 `< > " \` \\` 报错；`T1-1A-001`、`BARU001`、`26123`、`NUR'AIN A/L ABU` 通过
- [ ] 实作：`^[A-Z0-9-]{1,15}$`；按钮 `data-no`/`data-nama`；baruUnit 选项文字 esc()
- [ ] 通过 → Commit

### Task 7: 审计 2 的小修正
**Files:** `tugas/baru/_src/lama.html`、`head.html`（视 build 顺序）、`build.py`
- [ ] T01 打印空白：`#print{display:none}` 改成 `@media screen{#print{display:none}}`；本机打印成 PDF 测：两人班级、单位、AJK、周会名单都有内容
- [ ] T06 同名：去重用「名字+班级」；同名多人时标黄提醒选对
- [ ] T07 超过 30 张证书：一开始就提示并不读取
- [ ] T08 提交成功后清空日期、级别、受认可（提交失败保留）
- [ ] T13 换证书后旧的读取结果不再填入（批次编号）；改资料后取消「已检查」勾
- [ ] T19 通告：数字 = 显示数，多于 5 则加「Lihat semua 查看全部」
- [ ] T20 会议资料空：显示「Tiada bahan 目前没有资料」
- [ ] Commit

### Task 8: D1 每周备份
**Files:** Create `supabase/sandaran.sql`；Modify `apps-script/Laporan.gs`；Test `tests/sql/t_sandaran.sql`
- [ ] 测试：错钥匙 / 没设钥匙 → 报错；对钥匙 → 有 students（无 check_hash）、kk_ahli、kk_hadir…，无 lookup_failures
- [ ] 实作：`kk_rahsia(nama, hash)`（RLS、revoke all）；`kk_sandaran(p_kunci)` 比对 sha256；Apps Script `sandaranSediakan()`（建钥匙放脚本属性 + 星期日 22:00 触发器 + 印 hash）、`sandaranMingguan()` 存「sandaran_YYYY-MM-DD.json」到 2027 ›「11 SANDARAN DATA 2027 (SISTEM)」，不删旧档
- [ ] 通过 → Commit

### Task 9: 组合、文件、审查
- [ ] 跑 tugas build.py、hadir build.py --live；diff 只含预期改动
- [ ] 线上**只读**查询：kk_guru 已配对 email 不是 moe-dl 的有几位（列给用户，不改）
- [ ] 更新 CLAUDE.md
- [ ] superpowers:requesting-code-review（独立 agent 审整个分支）
- [ ] 给用户：改动摘要 + 上线步骤 + 截图，等确认

### Task 10: 上线（用户确认后，同一时段做完，减少中间不能用的时间）
- [ ] Supabase：carian.sql（先，baru.sql 要用 kk_tugas_boleh）、ajk.sql 的 grant 那两行、baru.sql、sandaran.sql（只换函数 / 新表）
- [ ] 先检查：Supabase Auth「Allow new users to sign up」与 email 确认设定（审查 7）；两个 Apps Script 的 appsscript.json 有没有写死 oauthScopes（要加 script.external_request、script.scriptapp）
- [ ] SemakTugas.gs 贴好后先在编辑器运行任一函数并按「允许」（新用 UrlFetchApp，要重新授权，审查 5），才 New version
- [ ] Laporan.gs → Version 30；运行 sandaranSediakan（会要求授权触发器）→ hash 写进 kk_rahsia
- [ ] 推送 main（tugas/、hadir/）
- [ ] verification-before-completion：anon 调 kk_senarai_penuh = boleh false；GET ?api=data / ?api=pt = 要登入；izin/ 家长页照常；moe-dl 帐号进 tugas/ 正常；截图给用户
