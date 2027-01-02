# 2027 课外活动选填系统（国光二校 SJK(C) Kuo Kuang 2）

给接手的 Claude 看的交接说明。用户是学校的课外活动负责老师，说中文，偏好一步一步的指示和截图确认。

## ▶ 最新状态（2026-12-20 下午，开新对话前）
- 今天完成：**PASUKAN SEKOLAH 学校代表队 · 家长同意书**（见下方专节，已上线）；Merentas Desa：LOO YONG QUAN 由 Penyemak Stesen 改为 **Pengurus Teknik**（Sheet DATA KOKURIKULUM 2027 › Tugasan Aktiviti 第 62 行 + Drive「AJK MERENTAS DESA 2027.docx」都已改；Penyemak Stesen 剩 38 位，用户说没关系）
- Apps Script「KK 2027 Laporan」目前 **Version 41**（2026-12-31 会议记录 minitSimpan_；编辑器 = repo `apps-script/Laporan.gs` 最新版）；「Semak Tugas Kokurikulum 2027」已部署登入版（编辑器 = repo `apps-script/SemakTugas.gs`）；备份钥匙已设好（kk_rahsia）、星期日 22:00 触发器已建
- 还在等用户：看过测试队伍后再删（队伍 #1 UJIAN SISTEM… + 用户自己建的「MSSX CUBAAN」+ #3「DSDSD」也是测试）；24457 班级待定；圣约翰自愿名单待补；通告不要发
- 开学 2027-01-04 前：先用 QA Bug Hunter 一次过检查整个系统（用户说全部做好才跑），再清测试资料（清之前列出来给用户确认）
- 本机暂存（/home/claude/kk 的 gen_kehadiran.py、rendah SQL 等）**已经不在了**：要重新产生学生名单 SQL 时从 Drive 原始名单重做
- 改 Drive 里的 .docx 而保留同一链接：本地用 python-docx 改 → Apps Script 编辑器临时函数（base64 + MD5 核对）PATCH `upload/drive/v3/files/<id>?uploadType=media` → 跑完删临时函数（2026-12-20 Merentas Desa 就是这样改的）。长 base64 手抄容易错一个字，**一定先核对 SHA/MD5**
- 本对话里接上了 Supabase 连接器（mcp__Supabase__*），之前一直是在内置浏览器的 SQL Editor 跑 SQL；要直接改线上资料库仍先问用户

## 🧪 开学前检查 + 清测试资料（2026-12-31）
- 修正：① 家长查询加「新插班生」按钮（学号 + 全名；kk_semak_atas 也查得到不在 `students` 的三、四年级）② `kk_baru_ic(no, ic)`：插班生名单可补身份证（还没有 → 任何老师；更正 → 加的老师 / 管理员），30/12 加的 27 位等老师补 ③ `kk_hari_kk()`：kk_takwim 有活动的日期老师才可点名 / 交报告，其他日期只限管理员（hadir 显示下一次活动；kk_rumah.seterus）④ TELE_HURUF = 70 班（没有 3J、5N）
- **测试资料已全部清掉**（2026-12-31 用户确认）：点名 1、报告 3、AJK 48、代表队 3、FB 待发文 2、比赛记录 2（WANG KOK YI 太极、学校 Khatam Al-Quran；记在 Log Padam）；「测试 1A」已停用（Sah = Tidak）。备份 Drive 11 SANDARAN「sandaran_sebelum_padam_ujian_2026-12-31.json」。Drive 的测试文件夹和 2 张证书要用户自己移垃圾桶（连接器没权限，链接已给）
- 学号 25010 = 7/9/2026 已转校（来源「2026 转出」），`students` 里 17 位已转出的没删
- 转进 / 转出名单（Drive，g-38010116）：「2027 转进 MURID TUKAR MASUK」19eNoCcfxFtWuWARQsiX6KUr1fNIakvx3w3rsxtLkGZE、「2027 转出 MURID TUKAR KELUAR」1ZQMiOpa7zo9GZTkxmuowXAQ1m0J3JfTtryq6EZykpwo、「2026 转出」1-zUFhDHfxhL57_eUI2XBgA_p_qsZbPQyl-xk1tCEJF8（里面有 IC、电话：只读需要的栏）
- 网页测试档最后一定要有 `done()`，不然失败也当通过

## 📅 2027 活动日期定案（2026-12-31，用户定）
- 全年 **31 次（M1–M31）**：运动 31、学会 16、制服团体 15；线上 kk_takwim = `supabase/laporan.sql` = Drive「RANCANGAN TAHUNAN KOKURIKULUM 2027」（22 个团体分页 + Takwim 2027）。三个地方要一起改（`?api=rt` 用 M 编号去表里找活动，编号不同会带错）
- 没有活动：3/2 新春典礼（用户说；学校 Takwim 写 4/2 星期四）、10/2 新年假、24/2 TOV、9/6、16/6、20/10 + 原本的假期 / 运动会
- 第一次 27/1 运动 + 学会；第二次 **17/2** 运动 + 制服团体。AJK：运动、学会 27/1 选，制服团体 17/2 选。PAJSK 目标截止仍是 27/1

## 📝 会议记录 Minit Mesyuarat · PK07（2026-12-31，用户定）
- **2026-12-31 已上线**（SQL 已跑、Version 41、页面在 main）。线上「存 PDF 到 Drive」还没有真的存过一份 → 第一个团体完成时看一下 Drive「13 MINIT MESYUARAT 2027 (SISTEM)」
- 每个团体一份，**由 Ketua 填**；管理员（kk_admin）全部看得到、可改；一般老师只看到自己团体的、只签自己的名（看得到内容，看不到别人的签名）
- 页面 `minit/`（Semak Tugas › 教师管理 › 会议记录 + 侧边菜单）：① 开会前（PK07/1）→ ② 手机签名（签了 = 出席；第一次画，之后按一下）→ ③ 内容（国文，一行一点）→ ④ PDF → 打勾 → 完成（锁住；可「重新打开」）。可选「印出来，用笔签名」（PPD 收不收手机签名，用户去问）
- `minit/reka.js` = PK07/1–5 排版，预览 SVG 和 PDF 同一份 mnSusun()；改了把 index.html 的 reka.js?v= 加 1。PK07/4 只有派印刷资料才有；PK07/5 最后一栏留空（老师手写后拍照）
- `supabase/minit.sql`：kk_minit、kk_minit_hadir（每次会议各存一份签名）、kk_minit_tt（老师自己的签名）、kk_minit_unit（**Ruj. Kami 号码，等用户给最新的**；没有 → PDF 留空线）。开会当天才能签；完成前每位老师要签名或有原因。主席默认 GPK（kk_minit_gpk()），可改 Ketua
- **不进每周备份**（有签名；备份文件夹全校老师打得开）。完成的 PDF → Apps Script `minitSimpan_` 存脚本帐号自己的 Drive「13 MINIT MESYUARAT 2027 (SISTEM)」（ROOT_MINIT），**不分享**（用户：只给管理员看）
- 测试：tests/sql/t_minit.sql、tests/web/t_minit.py、tests/gs/t_minit.js

## 🎓 学校证书 Sijil Sekolah（2026-12-31，用户定）
- 只给**校内比赛**；证书**只有国文**；边框 = 左上、右下红黄金弧线（用户从三款里选 2 号；**不要中国风，不要黄梨、书、人等图案**）+ 校徽水印；**A4 直向**（用户 2026-12-31 改，不要横的）；标题 SIJIL PENCAPAIAN 金色、SIJIL PENYERTAAN 红色（用户定）；**校长亲手签**（印出来留签名位）；**不用批准**（用户 2026-12-31 试过后改）：老师填 → 看预览 → 打勾「已检查」→「生成和打印」（kk_sijil_jana 给编号 + 自动出 PDF）；可再修改，改了要重新生成，编号不变。行政 / Penyelaras 看得到已生成的；有编号的只有 admins 可删
- 页面 `sijil/`（Semak Tugas › 学生管理 › Sijil 图标 + 侧边菜单）
- `sijil/reka.js` = 排版（mm），预览 SVG 和 PDF 同一份 sjSusun()；校长名字在 SJ_GB；改了把 index.html 的 reka.js?v= 加 1。`sijil/huruf.js` = Lora / Montserrat 字形路径（不用外挂字体）；PDF 用 pdf-lib（jsdelivr）
- `supabase/sijil.sql`：kk_sijil、kk_sijil_murid（名字班级从名单拿，不收网页传的）、kk_sijil_kira；编号 KK2-年份-0001 生成时给、永不重用；生成要核对 versi（生成的就是看到的那版）；kk_sijil_semak 用编号查真假
- PENYERTAAN → SIJIL PENYERTAAN，其他 → SIJIL PENCAPAIAN。测试：tests/sql/t_sijil.sql、tests/web/t_sijil.py

## 📘 老师指南（2026-12-31 更新，给 6/1/2027 老师会议）
- Canva「Kokurikulum KK2 Guide」DAHepKJSgMc（https://canva.link/avyhhnj6fyc818e），27 页（第 10 页 = 会议记录，2026-12-31 加）：全部功能 + 真截图（假资料，用 tests/web 的 mock 拍 390×735）；颜色 = 教师红、学生金、家长绿。功能改了要改对应那一页
- Word 版（Drive 01 BUKU PENGURUSAN，17vb8R86kGEmCRptClDsfGd3RGTc_J3HG）还是 24/12 的旧版，用户这次只要 Canva

## 🌐 换语言 中文 / BM（2026-12-31，用户看过预览后说「直接做」→ **全部老师页面已上线**）
- 右上角按钮，按一下换；**只有中文和国文，没有英文**；打开先显示中文；手机记住（localStorage kk_bahasa，所有页面共用）
- 页面：tugas/、hadir/（点名、报告、AJK、PAJSK、总览、帐号）、pasukan/、segak/。家长页、izin/、admin 不做
- `bahasa.js`（把写在一起的「BM 中文」只显示一种；国文模式会留住中文后面的名字 / 时间）+ `bahasa-kamus.js`（对照表 kata / unit / corak）。**改字改 bahasa-kamus.js**，再把各页的 `bahasa*.js?v=` 加 1（tugas 在 build.py，hadir 在 lama.html，pasukan、segak 在 index.html），tugas / hadir 要重跑 build
- **新功能写字照旧「BM 中文」一起写**（句子里有名字 / 数字夹在中间就用 `dwi(bm, zh)`；confirm / prompt 用 `dwiT(bm, zh)`）；重复的小字加 `data-dua`；不要碰的内容加 `data-asal`。segak 是「中文<small>BM</small>」（KK_BHS zhDulu / pasang）
- 选单会先补 value → 存进资料库的值不变。不翻译：人名、地点、通告内容、FB 文案、打印（#print、#cetak）、报告 / 委任信、PIKeBM 和公民价值名称
- `tugas/baru/_src/build.py` 要加 `--live` 才写正式页（同 hadir）
- 测试：t_bahasa.py、t_bahasa2.py（每个画面两种语言各看一次，漏翻译会失败）。旧测试用 kk_bahasa = 'dua'（两种一起显示，只给测试用；mock.py 自动设）

## 👩‍🏫 老师调走 · 重新分配（2026-12-23，用户确认后已改线上 + Sheet）
- 五位调走：LOH FONG YEE、TEO BOON LEE、CHANG AI LENG、TON MEE LAN、LEE CHEOW YIN（没有新老师进来）→ kk_guru 已删，DATA KOKURIKULUM 2027 的 Tugasan Guru / Tugasan Aktiviti 已改
- 篮球：Ketua LEE CHEW HUAN（秋芳）、副 KEK PEI SHI、三年级组 NGOI FEE MIN（慧敏，从足球调来）；足球五年级组 → Ketua LIAW YIEN WEA。女篮：Ketua TEOH WOON CHYI、副 CHONG ERN PING
- Ketua 接组：排球第 6 组 DIVIONNE、英文第 10 组 JOAN LIM、STEM 第 14 组 LIM CHYE KOON、少年军第 17 组 RANNI。STEM 第 9 组、少年军第 15 组取消，56 位学生分到同年级其他组（组号跳号是正常的，不要重编）
- 用户定：LIM WEE PU 不动、SHERRI 留在田径、Penyelaras / SU（SOH SHI PING、WONG SIEW JING、HO SUET LIAN）不带组；Buddhi → TIEW EE HUI；**古筝（星期二）还没有人**
- 蓝队 Ketua CHEOH SIOW WEI、副 KOH PEI WEN；田径初赛补 UMI、DIVIONNE（100 米）、HO WOEI LUN（标枪）；越野赛跑不补
- 三份活动文件（Sukantara、Rumah Sukan Google 文档；Merentas Desa docx 原链接）旧名字已改；重做 PENUBUHAN 篮球 / 女篮、LANTIKAN NGOI FEE MIN 篮球，旧的 10 份委任信已移垃圾桶。委任信不写职位，所以换主任不用重做委任信，只重做成立信。Drive「PENGAGIHAN TUGAS GURU PENASIHAT 2027」是 11 月旧版（SOH SHI PING 2026-12-23 改过），不碰

- 2026-12-23 田径初赛 / 色队 / 越野三份文件的副主席统一为 Ching Zhi Hang、Teo Huey Yuan、Ang Chin Yee、Dee Ka Siew、Chung Lei Hui；越野「Hari Khamis」→「Hari Rabu」

## 🔁 星期三代课表 Jadual Guru Ganti（2026-12-23，用户已定案）
- 碰到考试等没有课外活动的星期三用：47 班 × 第一节（运动）+ 第二节（学会星期 / 制服团体星期）
- 用户定：只排上午班；主任也排；**协调老师（Penyelaras）/ SU 不排**；本来就带两节的老师看两节没问题，尽量不让人比平时多看；UMI、SOFIAH 只当后备
- Drive「TAKWIM & RANCANGAN TAHUNAN KOKURIKULUM 2027」/ 星期三代课表 2027 JADUAL GURU GANTI.pdf（id 18G54dahZGEp2D80ft9E5almXm4AenMI8）；Semak Tugas 只放在 Bahan（BAHAN，「Semak Tugas Kokurikulum 2027」Version 19），用户说很少用到
- 按上午班分配表 23/12 分页的 47 班排（没有 3J、5N）；班级或班主任改了要重排（程序 /home/claude/kb/ganti/ganti_muktamad.py，不在 repo），用原文件更新，链接不变

## 🏃 SEGAK & BMI 记录（2026-12-23 已上线；70 班体育老师已写进 kk_segak_kelas）
- 页面 `segak/`（Semak Tugas › 学生管理 › SEGAK 图标 + 侧边菜单）；`segak/norma.js` = 评分表，照 KPM 原版 PDF 逐格抄（Panduan SEGAK 2016 Jadual 1–8、19；BMI 5-9T 2021 Jadual 1–2），tests/gs/t_segak.js 核对。**网上自动读出来的表年龄会配错，不要用**
- 指南自己不一致：11 岁女生踏台 3 分，Jadual 6 = 136、Jadual 21 = 132；目前用 136，等科主任 LIAW YIEN WEA 确认
- 用户定：一至三年级只量 BMI；四至六年级 SEGAK 5 项；中文大字 + 国文小字；全班或 10 人一组（可改人数），**单双号不要**；一起计时、做完才逐个点数字；打印每班一张 A4；**Borang BSSR / BMI 每位学生一张不做**
- 首页年级按钮（2026-12-24 用户嫌要滑太久）：看得到全部班的人先选年级（记在 localStorage segak_tahun），一般老师班少不显示；每个年级一种颜色（.w1–.w6，用户要求）
- 权限：教那班的 PJ 老师（kk_segak_kelas）、科主任（kk_segak_panitia）、行政（kk_admin）；管理员可在网页换体育老师
- PJ 老师名单来源（Drive）：三至六年级「2027 final上午班分配表」分页 23122026（47 班）；一、二年级「2027下午班配课表(ALAM & MANUSIA OPSYEN SN)」22/12。下午班另有 PLAN B NEW（1E 1F 1K 2B 2C 2D 2I 2J 不同），等 DEE KA SIEW 确认；系统学生仍是 49 班（3J、5N 没有 PJ 老师）
- `supabase/segak.sql`：只存原始数字，网页算分；kk_segak_simpan 只动那一项 → 两部手机可同填一班；没网络先存 localStorage segak_q_<email>，自动补送
- kk_segak **不进每周备份**（备份文件夹全校老师都打得开）；留底用管理员的 Excel
- 还没做：照 idMe 的次序（等用户给截图）。测试：tests/sql/t_segak.sql、tests/web/t_segak.py

## 🔎 QA 检查 + 修正（2026-12-23，用户「马上全部问题都修复」）
- 用 QA Bug Hunter 全系统检查，9 项全部修正；测试 tests/sql/t_qa.sql、tests/gs/t_qa.js、tests/web/t_qa.py
- 认领名字（kk_tuntut / kk_guru_belum）只收 moe-dl Google 帐号（admins 例外）；**GB、PK 1、PK HEM、P.PAGI 不能自己认领**，由 GPK 在 hadir/「Akaun guru」按「Tetapkan 设定」填 moe-dl 电邮
- 2026-12-23 用户给电邮，6 位行政已在线上设定好（GB、PK 1、PK HEM、P.PAGI + 新加 **DEE KA SIEW = PK Petang 下午班副校长**、**NYAN LEE LING = P.Petang 下午班主任**（不带课外活动；不是 NG YEAN LING，她是普通老师））；电邮只在资料库，不写进 repo
- **2026-12-23 全部 121 位老师的 MOE 电邮已预先配对**（用户同意；来源：学校 Google Sites ERPH 页的「Pautan Folder Guru Sesi Pagi / Petang」分页 2027）→ 老师登入直接进来，不用认领名字。新老师 / 换老师：在 hadir/「Akaun guru」设定电邮
- 旧函数 pengurusan_murid 已收回全部权限（会传回学生全名）——不要再开放
- 报告照片固定 4 格：网页传 4 格（没换 = ''），Laporan.gs 逐格合并旧照片；kk_laporan.foto 可能有 ''
- 同意书「重新产生全部」分批：izinguru semula 传 dari，回 seterus，网页自动接着做
- 写 Sheet 的函数放锁一律用 lepasSheet_(lock)（先 flush）
- 插班生编号用序列 kk_baru_seq，永不重用；删除时清缺席、PAJSK、代表队名单并更正点名人数
- client_ip() 用 cf-connecting-ip（线上已确认有这个标头）

## 📱 手机图标（2026-12-23）
- tugas/icon-512/192、apple-touch-icon.png = 朱红底 + 白圆校徽 + 金黄带「KOKURIKULUM」（用户定）；主画面名称 meta apple-mobile-web-app-title / manifest short_name = Kokurikulum KK2（用户定）；hadir/ 也用同一图标。换图要改 head.html / hadir lama.html 的 ?v= 版本号

## 📨 Telegram 发通告给家长（2026-12-23，已上线 Version 38；token 已放好，15:39 用户在自己的群「测试 1A」试发成功）
- 机器人 @sjkckk2_bot（用户自己在 BotFather 建）；token 在 Apps Script「KK 2027 Laporan」脚本属性 TELE_TOKEN（用户自己放）——**绝不要读出来、写进 repo 或对话**
- 用户定：**只有他自己能发**（TELE_EMEL 两个帐号）；写 → 预览 → 确认；家长班群只有管理员能发言 → 机器人要设成群管理员；不做测试群，第一次先发一个班
- 入口 Semak Tugas › 教师管理 › 发通告给家长（#/guru/tele，extra.js tele*）。后端 Laporan.gs tele*
- 机器人加进群 → getUpdates（只要 my_chat_member，不收聊天）→ 群名认班级 → GPK 按确认才会收通告；每小时触发器 teleJadual（编辑器运行一次 `teleSediakan()`）
- Sheet「DATA TELEGRAM 2027」（属性 TELE_SHEET）在脚本帐号自己的 Drive，不分享。同一 ID 不重复发；网络中断记「不确定」不自动重发；48 小时内可收回
- **2027 班级还没分配好**（用户 2026-12-23）：定案后才改 extra.js TELE_HURUF（现在暂写 72 班）、更新学生班级，再把机器人加进真的班群；开始前把「测试 1A」停用
- 测试：tests/gs/t_tele.js、tests/web/t_tele.py

## 🖼 通告图片（2027-01-02，用户看效果图后同意上线）
- Semak Tugas 通告（Sheet DATA KOKURIKULUM 2027 › Pengumuman）内容写 `[gambar: 名字]` → 小图并排，按了全屏放大（extra.js notisIsi / notisMula / notisBuka）；内容里的 https 链接变「打开 PDF / 链接」按钮
- 图片放 Drive「GURU 教师管理」1BI85ZwZeYEPqzxvX03ioa_KnU0E0Fho9，文件名「NOTIS 名字 01 标题.png」；走原有 `?api=gambar`（要登入，列表缓存 5 分钟），照片轮播会跳过 NOTIS 开头的。有老师名字的图片**不要放 repo**
- 测试：tests/web/t_notis_gambar.py

## 📅 通告页「接下来的活动」（2026-12-23）
- Semak Tugas › 教师管理 › 通告 最上面 #datang（extra.js datangMuat）：Sheet「Aktiviti」有日期的行 + TAKWIM_KK（extra.js 写死：才艺班表演 8/1 + 每月课外活动周会日）+ kk_takwim 星期三；先列 3 项、每项写短（用户嫌太长），过了自动消失
- 用户定：会议不放；**家长页不显示**。周会日来源 Drive「TAKWIM 2027」；17/5、16/8、20/12 碰到假期没列，等用户定
- **首页动态卡**（2026-12-24 用户要「一直提醒这个月有什么活动」）：Semak Tugas 首页 #bulan（extra.js bulanMuat / bulanPapar）：这个月 + 30 天内的活动（同上来源，含星期三），最多 8 项，每 3 秒换一项（减少动态效果不转），按卡进通告页；takwim 从 isninIni() 读再滤掉过去的（t_ui 测试要求同一起点）
- **首页排版**（2026-12-24 用户要）：三个入口 .ent 放进 #phome .hhero 的 .hmenu（照片中间），照片 blur(1px) brightness(.85)、min-height 62vh；红色欢迎栏缩约 1/3（登出放名字右边，grid）；登入画面的 hhero 不动
- 测试：tests/web/t_datang.py（含首页卡 / 排版）

## 🏠 家长页 app 式首页（2026-12-22，已上线）
- index.html 一打开 = 首页 #view-home：大按钮（截止后「查询」#go-check，开放期间「选填」#go-pick）+ 才艺班 #go-kb（显示=是 才出现）+ 活动一览 #go-list + 2026 成就照片；按进去才显示，「‹ 首页」#b-home / 手机返回键回首页
- 网址：#semak 查询、#bakat 才艺班、#opr 本周 OPR、#senarai 活动一览、#pilih 选填（顶上分页已拿掉）
- 标题「课外活动资讯站 · Info Kokurikulum 2027」（用户定；不再用资料库 title 设置覆盖）；「活动一览」截止后不显示（用户说没用）
- **本周活动 OPR**（用户定：公开给所有人看、3 秒自动轮播）：Apps Script `?api=opr[&m=M3]`（列 Drive LAPORAN & OPR (SISTEM)/11 OPR/M?/领域/团体/ 的 OPR_*.png，不算 TANPA MINGGU，缓存 2 分钟）、`?api=oprimg&id=`（只限列出的文件，thumb_）。首页 #go-opr 有 OPR 才出现；轮播可滑/箭头、按过停 8 秒、减少动态效果不自动跑、按图全屏、选星期/领域。开学前清测试 OPR 时家长页也会跟着消失
- **首页自动轮播（2026-12-23，Version 34）**：OPR 预览卡（#go-opr 里的 #go-opr-show，按卡进 OPR 页）+「🏆 课外活动成就」（#capai-show）都 3 秒换一张，只在首页显示时跑（`Pusing()`）。成就照片 = Drive 09 GAMBAR LAMAN WEB 2027 ›「PENCAPAIAN 课外活动成就（家长页）」1dx_BoyDZydwjKDvmDdLMHy2K9GtECaHM（文件名「标题 · 内容」，新放的在前；Apps Script `?api=capai` / `?api=capaiimg&id=`，缓存 2 分钟）；读不到就用 img/ 原本 4 张
- 里面的页面：固定绿色顶栏 #appbar（大返回键 #b-home + 页名 JUDUL[view]），大标题 header.top 只在首页显示（2026-12-23）
- **查询加 2027 五、六年级**（2026-12-23，用户定：学号 + 孩子全名，组别一起显示）：查询页先选「三、四年级 / 五、六年级」(#c-jenis)；五六年级 → `kk_semak_atas(p_no, p_nama)`（supabase/atas.sql，已在线上跑；读 kk_ahli，英文或中文全名，大小写/空格/标点不管；错误共用 lookup_failures **7 次**/10 分钟（2026-12-23 用户把原本 20 次改成 7 次，选填 / 三四年级查询一起）；要「公布结果」=是）→ 活动 + 第几组 + 负责老师
- 测试：tests/web/t_rumah.py、t_opr.py、t_atas.py、tests/gs/t_opr.js、t_capai.js、tests/sql/t_atas.sql
- **通告**（2026-12-23，Version 35）：Sheet「通告 PENGUMUMAN（家长页）」153w9e5EmSo_zUBbrEn7_57HbPUFSYOQ8lu21XOmGHaY（09 GAMBAR LAMAN WEB 2027，分页「通告」：显示在家长页 是/否 | 日期 | 标题 | 内容 | 链接 | 按钮文字 | 截止日期 | 置顶）；Apps Script `?api=notis`（缓存 2 分钟，只收 http(s) 链接）；首页 #notis-home 在查询下面，最多 3 则（置顶在前），按进去 #notis 看全部。第 2 行是例子（显示=否）
- **下一步（用户 2026-12-23 定，明天继续）**：Telegram 机器人发 73 班群（用户要在 Telegram 建 bot、把它加进班群）
- 用户想以后建自己的 skill（例：每周检查谁没交报告、开学前清测试资料）—— 等他想好

## 🎯 Sasaran PAJSK 2027（2026-12-23，已上线）
- 用户要：全部 4–6 年级学生都要有 PAJSK 目标（PPD「Multifungsi Sasaran PAJSK」）；**截止 = 第一次课外活动，和选 AJK 同一天（27/01/2027）**；系统填写 + 可下载 Excel（2026 格式：9 个文件 年级×领域，每个团体一页）
- 全校 ETR 用户改成 **1.30**（原本公布 1.46）。只有 A/B 时 GPS = 2 − A/N → 要 70% 拿 A；照 2026 年表现预估 1.36，还差约 79 人
- 老师：hadir/?m=sasaran（**独立一页「PAJSK 2027」，不和点名 / AJK 分页放一起**（用户 2026-12-23）；Semak Tugas 学生管理有自己的「PAJSK」一区 #pajsk + 侧边菜单 PAJSK）；每位学生填 目标比赛 / 级别（至少 SEKOLAH）/ 名次（至少 SAGUHATI），三项要齐。**比赛不给建议**（用户 2026-12-23）：老师在最上面「① 这组的目标比赛」自己加（标签，存浏览器 localStorage sas_p_<组id> + 已保存学生的比赛），加了就出现在每位学生的选单；② 全组套用；③ 每位学生两行（名字 + 三个选单），电脑版一行一位；保存按钮固定在下面。页面最上面 dashboard（所有人可看）：红色大卡 GPS 2026 1.56 → ETR 1.30、2023–2027 折线图（hadir/sasaran.js SEJARAH / graf()）、2026 分析（各年级 A%）、填写进度；管理员多预估 + Excel。sasaran.js 里 SARANAN / SARANAN_UNIT 现在没用到；职位直接用 AJK（没有 = AHLI AKTIF）；「全组套用」只填空的；三年级不填
- 标记（用户定只显示标记、不显示分数）：kk_pajsk_tov(no, tanda) hijau/kuning/merah = 2026 CGPA 推算 2027 要拿 A 的 GPA（160 − CGPA2026）vs 2026 GPA：已够 / 差 0–5 / 差 >5；只五、六年级显示；🟡🔴 定校级会提醒建议至少区级
- 2026-12-23 已导入 948 位（🟢557 🟡366 🔴25）；TEW YEE HON 6D 没有 2026 资料；同名 TAN YI XUAN、LEE YU XUAN 按旧班→新班推断（4K→5K、4N→5N、5G→6G、5I→6I）。来源 Drive「ANALISIS PAJSK 2026」（本机分析 /home/claude/pajsk26，不放 repo）
- 管理员（kk_lihat）：全校预估 + 🟡 目标区级以上人数 + 9 个 Excel 下载按钮（hadir/sasaran.js 自己写 xlsx，不用外部程式库）
- supabase/sasaran.sql（已在线上跑）：kk_sasaran(no, unit_id) + RPC kk_sasaran_buka / simpan / ringkasan / eksport；权限同 AJK（kk_boleh / kk_lihat）
- 测试：tests/sql/t_sasaran.sql、tests/web/t_sasaran.py（假 supabase-js）
- 开学前清测试资料时：kk_sasaran 也要清（如果有人测试）

## 📣 学校 FB 发文（2026-12-23，已上线 Version 37；ujiFb 已运行成功 2026-12-23 13:09，Sheet DATA FB SEKOLAH 2027 = 1KxsAtem_wSFsehOtuOOUMBXiKjNZE4-2thSdaca2v9c）
- 用户要：一切学校活动都可上载照片（**原图、不压缩、不限张数**，一张一张传）；比赛只用比赛 / 领奖照片（不用证书），全部比赛含参与都列；文案中文 + 国文；FB 发布只限 **CHEONG JIA YEE、SHERRI TEE SHI EN** + GPK KK（FB_GURU / FB_EMEL，**不是** kk_admin）；有老师上载就通知两位 FB 老师
- Semak Tugas › Pengurusan Guru：#/guru/foto「上载活动照片」（全部登入老师；学校活动 / 补比赛照片）、#/guru/fb「FB 待发文」（#fb-link 只给 FB 老师；待发 / 已处理；自动文案 fbTeks 可改、复制；📂 打开 Drive 文件夹下载原图；已发布 / 不发 / 移回）；FB 老师首页红卡 #fbkad「N 则待发」。校外比赛表格第 3 步多「比赛 / 领奖照片」#f-fbfoto（可不填，提交后自动上载）
- Apps Script：POST fbmula / fbfoto（≤30 MB，JPG/PNG/HEIC/WEBP）/ fbsiap（MailApp 寄给脚本属性 FB_NOTIS，逗号分隔）/ fbstatus；POST baca api fbboleh / fb / fbfoto / fbthumb。Drive「12 FB SEKOLAH 2027 (SISTEM)」（ROOT_FB）/AKTIVITI|PERTANDINGAN/日期 名称/ + Sheet「DATA FB SEKOLAH 2027」（FB_SHEET）。部署后编辑器运行 `ujiFb()` 一次（授权寄信 + 建文件夹）
- 文案模板 fbTeks 照学校 FB 页（facebook.com/JBC1037）2026 写法：标题行 + 短句断行 + 按名次分组（🥇🥈🥉🏅，参与 👏 放最后）+ 感谢带队老师/教练/家长 +「为国光二校争光」+ #国二荣耀；分隔线 ——— 下面国文版（TAHNIAH! … Syabas dan tahniah!）。活动：「标题｜圆满落幕！」
- 2026-12-23 改进（用户给的 FB 资料清单）：学生行加「得奖项目」.pe（每人一项，存 Acara 栏 r[8]，没填用比赛项目）；「带队 / 指导老师」#f-guru（Guru pengiring 第 15 栏）进文案「👩‍🏫 指导老师」；照片说明＝比赛照、得奖照、全体合影都可以
- 待办：两位 FB 老师认领名字后，把她们 email 设进 FB_NOTIS
- 测试：tests/gs/t_fb.js、tests/web/t_fb.py

## 🎨 家长页「才艺班」分页（2026-12-22，已上线、默认隐藏）
- 用户要：招生时家长一个链接看到全部才艺班 + 报名方式（取代 31 页 PDF）；教练不会填表，资料由 GPK KK 改 Sheet
- 资料：Drive 06 KELAS BAKAT 2027 › Sheet「才艺班招生资料 2027（家长页）」1GHW1Qs4qdRTFXWk-VP_RgGGfjIoGAxYdDo0TkRQ7Zqk（分页「才艺班」一班一时段一行，已填 2026 年资料；「通知」分页 = 最上面说明 +「显示在家长页」是/否）；海报文件夹 1vdpkdmQRSMlJMNhMt5Zy7STKXvu3Hk8U（文件名 = 海报文件名或班名，多张「名字 2」）
- Apps Script `?api=kb`（公开，缓存 2 分钟，停办不传）/ `?api=kbposter&id=`（只限海报文件夹，`thumb_` 与 gambar 共用）
- index.html：分页 #tab-kb / #view-kb；「显示在家长页」=是 才出现按钮；网址 `#bakat` 一律直接打开（给家长的链接）；报名按钮按链接类型（表格 / WhatsApp wa.me / Telegram），满额无按钮；「其他链接」放 Drive / YouTube 链接 → 按钮「看课程影片 Video」（2026-12-30）。用户 2026-12-30：先不开放给家长，「显示」保持否，等他说
- 待用户：改成 2027 资料（开课日期、编程班星期一/五、羽球 WhatsApp 号码、国标舞教练）、放海报、7/1 前改「显示」=是；Telegram 机器人发 73 班群还没做
- 测试：tests/gs/t_kb.js、tests/web/t_kb.py

## 🪪 学生 IC · PASUKAN 同意书用 IC 找孩子（2026-12-22，已上线）
- 用户定：**只有 PASUKAN 用 IC**（选填家长页、点名、学生名单照旧用学号）；插班生表格要填 IC（必填）
- `supabase/ic.sql`：`kk_ic(no, hash)` 只存 sha256(盐:正规化 IC) 前 16 字，不存 IC 原文；盐在 `kk_rahsia`（nama = ic_garam）。IC 资料**绝不放 repo**
- 2026-12-22 已导入 2027 年 1–6 年级的指纹（来源：学校总表 Sheet「Senarai Nama Murid 2026」+ 一年级名单 xlsx）。2 位临时学号学生的 IC 已于同日补上（共 2525 笔）；以后补 IC 可在 SQL 用 `kk_ic_hash()` 算（要用户同意）
- 1 位二年级学生的学号已按学校总表更正；3 位 2026 名单有但系统没有：用户说应该已离校，不加
- 家长页 izin/：只输入孩子 IC → `kk_pasukan_cari_ic(kod, ic)`；**错 5 次锁 10 分钟**（表 kk_ic_gagal，和选填系统的 20 次分开）；找到回凭证 `tanda`；「孩子身份证」格自动填、不能改（证书印这个）
- Apps Script `izinHantar_` 改用 `kk_pasukan_sah(kod, no, tanda, mic)`（不计错误次数）；旧 `kk_pasukan_cari` 已 revoke，函数留着
- 插班生 `kk_baru_tambah` 要 `ic`（已属别人 → 拒绝）；`kk_baru_padam` 一起删 kk_ic
- 老师 Pasukan 页：队员带 `ic`（系统有没有 IC），没有就显示 ⚠️；家长说明 / WhatsApp 文字改成输入孩子身份证号码
- 测试：tests/sql/t_ic.sql、tests/gs/t_izin.js、tests/web/t_izin.py、t_pasukan_ic.py、t_baru.py

## 🎨 界面优化（2026-12-21，已上线）
- 用户看效果图后确认（设计 docs/superpowers/specs/2026-12-21-ui-design.md）：只改 Semak Tugas 界面，功能/资料/权限不变
- 首页：「Selamat datang + 名字」（#hnama）+ 登出；「我这星期」卡（#minggu，extra.js mingguSaya：kk_saya 自己的组 + kk_takwim 从这星期一起第一个有我 kat 的星期三 + kk_rumah 状态；地点 = D.tempat[单位 bm/zh]）；管理员（SAYA.admin）多「全校这星期」卡（#semua，semuaSekolah：kk_ringkasan / kk_ringkasan_laporan 只算当天有活动的 kat）
- 教师管理：一进来显示自己的任务（#out 在搜索框上面，搜索框 = 查别的老师，不预填）；查别人后有「‹ 回到我的任务」（#saya-btn，extra.js 包了 show()）
- 学生管理：.big2 两大按钮（点名、报告）+「其他功能」圆形图标 .ikon（2026-12-23 用户要：开学常用的 Cari Murid、Cetak Nama 打印名单放最前、金色实心；其余 PAJSK #pajsk、AJK、比赛、代表队、才艺班；手机 4 个一排）（原 .lst 列表 6 项）；拿掉锁图示和登入提示；分页拿掉「Kembali 返回」，顶上箭头在分页回上一层（route() 改 .home href）
- 校外比赛填成绩分 3 步（#pts1 证书 / #pts2 检查资料 / #pts3 摘要 #ptring + 打勾 + 提交；ptLangkah(n)；提交缺资料 ptSalah() 回对应步骤）；#f-msg 在步骤外面
- 底部：说明一行（Pertanyaan 问题：GPK KK）、照片 120px（电脑 160px）
- 测试：tests/web/t_ui.py（16 项）
- 2026-12-23 小问题已修：证书出错（ptGagal：讯息含 Sijil/证书）回第 1 步；箭头 aria-label 跟着「返回上一层 / 首页」；星期六、日 isninIni 看下星期（老师卡、管理员卡同起点）；登出、步骤按钮 ≥ 44px；首页卡读取失败显示「重试」（kadMuat）。首页 + 电脑版侧边菜单加「课外活动资讯站」入口（新分页开家长页）

## 🔒 Semak Tugas 只限登入 + 审计修正（2026-12-20，已上线）
- 用户定：**Semak Tugas（tugas/）整个要登入**：moe-dl 帐号且已在 hadir/ 认领名字（含校长、副校长；kk_admin 的 moe-dl 帐号也可）；`admins` 表（含 zhihangching95@gmail.com、nyihsheng@gmail.com）例外。hadir/、pasukan/ 照旧（任何 Google 帐号）；家长页、izin/ 照旧公开
- 规则在 Supabase `kk_tugas_boleh()` / `kk_saya_tugas()`（carian.sql；sebab = log_masuk | bukan_moe | belum_tuntut）。`kk_senarai_penuh`、`kk_murid_cari` 不再给 anon；「公布结果」不再决定 Semak Tugas 能不能看
- Apps Script「KK 2027 Laporan」：`?api=bakat|pt|surat|gambar` 的 GET 一律回「要登入」；改用 POST `{jenis:'baca', api, token, …}`（`tugasBoleh_` 问 kk_saya_tugas，按 token 缓存 5 分钟）。`pt`、`ptocr`、`ptpadam` 也要 token；提交者 = 登入老师（Sheet 最后加一栏「Emel pengisi」：murid 第 20 栏、Guru & Sekolah 第 15 栏；hash 栏位置不变）。新 POST `ptsaya`（我在截止前可删的记录，取代浏览器 kunci）。**不用**管理员核实（用户定）。`?api=rt`、`?api=izin` 照旧公开
- 证书服务器检查：只收 JPG/PNG/PDF、每个 ≤ 5 MB、最多 30 张；次数限制 pt 30 次 / 10 分钟、ptocr 300 次 / 10 分钟（全脚本共用）
- Apps Script「Semak Tugas Kokurikulum 2027」代码现在在 repo `apps-script/SemakTugas.gs`（2026-12-20 从编辑器原样复制后修改）：GET ?api=data → 要登入；POST `{api:'data', token}`；旧 HtmlService 网页（Index.html）停用，getData/getGambar 改私有
- tugas/ 前端：登入画面（#login，按钮 → `../hadir/?kembali=tugas`，hadir 认领名字后自动转回）；启动改成 DOMContentLoaded 后 `mulaApp()`；缓存 kk_data 存 `{email, masa, d}`，只给同一 email，读取失败显示「离线资料（更新于…）」或「重试」；token 过期用 refresh_token 续期；「Log keluar 登出」清 Supabase token、kk_data、kk_nama、pt_saya
- 插班生：学号只收 `^[A-Z0-9-]{1,15}$`，名字不收 `< > " \` \\`；删除按钮用 data-
- 审计 2 小修正：打印空白（build.py 把 @media print 放最后）、同名不同班学生都加、超过 30 张证书先挡、提交后清空日期/级别/认可、换证书后旧 OCR 结果不填、改资料取消「已检查」、通告全显示、会议资料空有说明
- 每周备份：`supabase/sandaran.sql`（kk_rahsia 存钥匙 SHA-256；`kk_sandaran(钥匙)` 回全部 public 表，排除 lookup_failures、kk_rahsia、check_hash）；Apps Script `sandaranSediakan()`（编辑器运行一次：建钥匙 + 星期日 22:00 触发器 + Logger 印出 insert SQL）、`sandaranMingguan()` 存 `sandaran_YYYY-MM-DD.json` 到 2027 ›「11 SANDARAN DATA 2027 (SISTEM)」，不删旧档
- 测试：`bash tests/run.sh`（本机 PostgreSQL 16 载入全部 SQL + node 测 .gs + Chrome/playwright 假资料测 tugas/），不碰线上
- 审查后加强（2026-12-20）：kk_tugas_boleh 只认 **Google 登入**（jwt app_metadata.provider = google；admins 例外可用 email/密码）；插班生 kk_baru_* 改用 kk_tugas_boleh；rpc() 先续期、401 回登入；Supabase 503/暂停不再当成「要登入」；限次按老师 email、资料检查通过才算；hadir 从 Semak Tugas 来又不是 moe-dl 帐号 → 认领前警告
- 仍存在（用户知道）：pasukan/ 的 kk_pasukan_murid（全校 1–6 年级含学号）照旧给任何已认领名字的 Google 帐号；任何 moe-dl 帐号（含全国学生）都能认领还没被认领的老师名字
- 2026-12-20 只读查询：kk_guru 已认领 4 位（全是 moe-dl），120 位还没认领 → 上线后老师第一次要先在 hadir/ 认领名字

## 网址
- 家长页：https://koko-sjkckk2.github.io/kokurikulum-2027/
- 老师管理页：https://koko-sjkckk2.github.io/kokurikulum-2027/admin.html
- Repo：`koko-sjkckk2/kokurikulum-2027`（公开，GitHub Pages 从 `main` 根目录发布）
- Supabase 项目：`hqldgeijhocmizqwvmwd`（Singapore）。SQL Editor：https://supabase.com/dashboard/project/hqldgeijhocmizqwvmwd/sql/new

## 架构
- `index.html`：家长页（选填 / 活动一览 / 查询结果），只调用 3 个 RPC：`get_state`、`lookup_student`、`submit_choice`
- `admin.html`：老师管理页（Supabase Auth 登录；`admins` 表 = 管理员，`reviewers` 表 = 只能看的审查老师）
- `config.js`：Supabase URL + publishable key（公开 key，本来就放网页上）
- `supabase/schema.sql`：完整结构，可重复运行，不删资料；预设资料用 `on conflict do nothing`，所以**改名额要另外写 update**
- `img/`：校徽和 2026 年成就团体照（已去 EXIF）

## 重要限制
- Claude **不能直接改线上数据库**：只有公开 key。改资料要写 SQL 让用户在 SQL Editor 运行，或请用户在管理页改。可以用公开 key 调 `get_state` 从家长端核对结果。
- 学生名单（780 人，含姓名）只在 Supabase，**绝不放进 repo**（repo 是公开的）。
- 函数权限：最后一段 `revoke execute on all functions ... from public, anon, authenticated` 再只开放需要的。新增函数要记得 grant。

## 规则
- 2026 二年级（2027 升三年级）：制服团体 + 学会 + 运动，各填 3 个志愿
- 2026 三年级（2027 升四年级）：学会 + 运动（制服团体沿用，`students.uniform` 有 321 人的资料）
- 不是先到先得；截止后老师按「分配名额」：每类逐轮（第一→第三志愿），超额按 `md5(抽签编号|类别|轮次|学号)` 抽签；抽签编号留空，第一次分配时随机产生
- 英式女篮只限女生；管乐团（只开放二年级）、合唱团标明「只限已入选学生」，截止后老师核对名单手动调整
- 可选的第三核对码（MyKid 末 4 码，存哈希）：目前「需要核对码」= 否
- 家长页不显示第一志愿人数（设置「显示第一志愿人数」= 否）

## 目前设定（2026-12-01 已在线上确认）
- 开放 2026-12-02 20:00，截止 2026-12-04 22:00，公布**延到 2027-01-01**（设置「公布结果日期」）
- 名额：红新月会 121、童子军 121、少年军 121（2026-12-13 管乐团 48 名额平均分给这三个）、圣约翰 50（其余由老师从四至六年级补）；管乐团已关闭（2027 三年级没有）；
  华文 140、国文 135、英文 140、STEM 200、美术 50、同侪 35、贷书室 40、电脑 45、国家原则 40、合唱团 40；
  篮球 130、乒乓 35、排球 150、羽球 115、足球 135、英式女篮 135、田径 85
- 名额依据：2026 年 3–5 年级实际人数（Drive「E FOLDER KOKO / 03 SENARAI AHLI」）与《TUGASAN_GURU_PENASIHAT_2027_MATA_v4》的预计人数

## 之后要做的
1. 开放期间：看管理页「概况」各班提交情况，「报名记录 → 未提交」催班主任
2. 截止后：放固定名单 → 分配名额 → 下载活动名单 → 手动调整 → 2027-01-01 公布

## 固定名单（2026-12-13 加入）
- `fixed_members (no, act_id, note)`：`allocate()` 在抽签前先把这些学生放进活动（占名额、round = null、说明「固定名单：…」），重新分配不会洗掉
- 名单资料（学号）只在资料库，SQL 直接给用户执行，不放进 repo
- 国家原则与防范罪案学会（C9）`is_open = false`：只收固定名单，不抽签；管乐团（U5）关闭；合唱团（C10）只开放给 2026 三年级
- 来源：Drive 文件夹 KK 2027（各活动子文件夹：RUKUN NEGARA、KOIR、PANCARAGAM、BOLA KERANJANG、KELAB PING PONG）
- 已加入：二年级巡察员 15、篮球校队 2。三年级的（巡察员 14、篮球 12、合唱、乒乓）还没加入；乒乓和合唱名单多数没有学号
- 学会、运动名额二、三年级共用：全部固定名单放好后才做最后一次分配
- 未提交的学生：设置「未提交自动安排年级」（目前 2）里的年级由系统安排到剩余名额最多的活动（round 0，说明「未提交，系统安排」）；其他年级留给老师安排
- Supabase 开了 safeupdate：`delete` 一定要有 `where`
3. 若要启用核对码：名单 CSV 第 8 栏放 MyKid 末 4 码，管理页导入，再把设置「需要核对码」改「是」

## Semak Tugas guru（`tugas/`）
- 网址：https://koko-sjkckk2.github.io/kokurikulum-2027/tugas/ （2026-12-20 起**要登入**：见上方「Semak Tugas 只限登入」）
- 资料不在 repo：页面用 fetch 读 Apps Script「Semak Tugas Kokurikulum 2027」的 `exec?api=data`（JSON，资料来自 Google Sheet DATA KOKURIKULUM 2027）
- 加活动 / 改工作：只改 Google Sheet（Aktiviti、Tugasan Aktiviti 等分页）。会议资料清单（BAHAN）在 Apps Script 的 Code.gs，改完要部署新版本
- 改版面才需要改 `tugas/index.html`
- 两个分页（2026-12-13）：**Pengurusan Guru 教师管理**（老师工作，之后老师相关的都放这里）、**Pengurusan Murid 学生管理**（原「Ikut Unit」已移除）
- **Pengurusan Murid 外面只放大标题按钮**（2026-12-17 用户要求，不要在外面放其他内容）：Kehadiran、AJK、Laporan & OPR（链接到 hadir/）+ Kelas Bakat、Cari Murid、Cetak Senarai（按进去 `masuk(v)` 才显示内容，有「‹ Kembali 返回」）。新增功能也照这样做成按钮
- Pengurusan Murid（2026-12-16 改版）：原「选择活动」下拉已移除。现在 = 🔍 查询学生（姓名/中文名/2027 班级）+ 🖨 打印名单（按班级 50 页 / 按团体每组一页 177 页，浏览器打印 → 存 PDF）。资料来自点名系统 kk_ahli（全校 3–6 年级），RPC `kk_senarai_penuh()`、`kk_murid_cari()`（supabase/carian.sql）；「公布结果」=是（目前已是）任何人可看，否则只限在同浏览器登入 hadir/ 的老师（读 localStorage 的 Supabase token）。旧 `pengurusan_murid` 函数还在但页面不再用

## 2027 新班级（2026-12-15）
- `students.klass2027`：2027 新班级（来源 Drive「SENARAI NAM MURID (KELAS)」升班名单）。`klass` 仍是 2026 班级，家长登入照旧用 2026 班级
- `public_student` 多传回 `klass2027`；家长页 `class27()` 有新班级就显示「2B → 2027 · 3B」，没有就照旧显示年级
- 许豪天 24457 = 「待定」；TEMP01、TEMP02 = 3C；25010、25114 = 3D
- 2026 班级备份：Drive「SENARAI NAM MURID (KELAS)」里的 Google Sheet「备份 2026班级 学生名单」

## 三年级分配（2026-12-14 晚）
- 三年级制服团体按 2026 分组名单更正 121 人；管乐团 45 人、巡察员 14、篮球 12、乒乓 12、合唱 32 是在 `allocations` 直接手动写入（说明「固定名单：…」），**没有放进 `fixed_members`**
- 2026-12-15 已把这些三年级固定名单补进 `fixed_members`（管乐团 U5 45、巡察员 C9 13、篮球 S1 12、乒乓 S2 12、合唱 C10 32）；`allocate()` 也改成：固定名单里有制服团体的三年级学生不再「沿用」2026 制服团体
- **重新分配已上锁**：设置「允许重新分配」=「否」时 `allocate()` 拒绝执行。负责老师（CHING ZHI HANG）明确说「没有我的允许不能重新分配」——**任何情况都不要自己改这个设置或重新分配，一定先问他**。重新分配仍会重抽乒乓（404b6925 那次）和三年级未提交学生的安排
- 乒乓名额 35 不变（重新抽签移出 8 人，抽签编号 404b6925），篮球名额改 135；三年级未提交 80 人已手动按「剩余名额最多」安排

## 老师预览（2026-12-15）
- 家长页加 `?preview=1`：用同一浏览器里老师管理页的登入身份查询；`public_record` 在「公布结果 = 是」**或 `is_admin()`** 时才传回结果，所以公布前只有管理员看得到，一般家长照旧看不到
- 预览网址：https://koko-sjkckk2.github.io/kokurikulum-2027/?preview=1 （要先在同一浏览器登入 admin.html）

## 点名系统 hadir/（2026-12-16）
- 网址：https://koko-sjkckk2.github.io/kokurikulum-2027/hadir/ （Semak Tugas「Pengurusan Murid」有入口按钮）
- 登入：Supabase Google provider（Google Cloud 项目「KK 2027」，用个人 Gmail 建；OAuth client「KK 2027网站」，已 In production）。老师第一次登入选自己的名字 → `kk_guru.email` 固定；GPK KK 可在页面「Akaun guru」清除配对
- 管理员 `admins`（也管选填系统）：zhihangching95@gmail.com、nyihsheng@gmail.com、g-01010802@moe-dl.edu.my
- 点名/报告专用管理员 `kk_pentadbir`（Penyelaras、SU，**不能**动 admin.html 选填系统）：g-64010786、g-48010652、g-90010750 @moe-dl.edu.my、lowchinyee@moe-dl.edu.my（SU LOW CHIN YEE）、g-57027963@moe-dl.edu.my（2026-12-17）；kk_ 函数一律用 `kk_admin()`
- 结构在 `supabase/kehadiran.sql`（可重复运行）：kk_unit、kk_guru、kk_guru_unit（ketua/penolong/guru）、kk_kumpulan（每位老师一组；管乐 U5、合唱 C10 是 no=0 不分组）、kk_ahli（学生×单位×组）、kk_sesi、kk_hadir（只存缺席）
- kk_saya 修正（2026-12-18）：不分组的组（guru 为空：管乐 U5、合唱 C10）以前会出现在**所有管理员**的点名/报告页（因为 kk_boleh 对管理员全真）；现在只给这团 kk_guru_unit 里的老师。管理员看全校请用「Ringkasan 总览」
- RPC：kk_saya、kk_guru_belum、kk_tuntut、kk_senarai、kk_hantar（当周星期五后锁定，管理员除外）、kk_status、kk_ringkasan（管理员全部 / 主任自己单位）、kk_guru_senarai、kk_set_email
- 名单资料（学生姓名）由本机 /home/claude/kk/gen_kehadiran.py 产生 SQL，交给用户自己贴进 SQL Editor；**不放 repo、不放公开地方**（试过加密放 repo 被拦）
- 分组规则（groups.py）：每组单一年级、同年级前后班配对（A+N、B+M…）；下午班（†）从低年级带起；副主任带最小组；圣约翰、乒乓平均分不分年级；同侪/SPBT/国家原则/电脑/美术/圣约翰/乒乓的 Ketua 也带组；国文 UMI↔DIYANAH、美术 TEOH↔LAM 手动对调
- 2026-12-16 有一笔测试点名（红新月会第 1 组 28/30），用户说先留着
- 下一步：模块四 Laporan + OPR（点名后当天交，出席人数自动带入）

## Laporan + OPR（2026-12-16）
- 入口：https://koko-sjkckk2.github.io/kokurikulum-2027/hadir/?m=laporan （和点名分开；Semak Tugas「Pengurusan Murid」有两个按钮）
- `supabase/laporan.sql`：kk_takwim（2027 Takwim，45 个星期三）、kk_kumpulan.lapor（同单位同年级合一份；U4、S2、U5、C10 = Semua）、kk_laporan、kk_laporan_buka/buka2/simpan/fail、kk_rumah、kk_ringkasan_laporan
- **轮值**：kk_giliran(unit, lapor, tarikh) 按「这单位第几次活动」轮流（分组单位按组别老师）；kk_giliran_saya、kk_giliran_jadual
- **管乐团 U5、合唱团 C10 不轮值**（2026-12-18 用户要求：这两团老师自己分工写报告）：kk_giliran 传回全部老师名字（含主任，用「 · 」隔开），`kk_giliran_ok()` = 名单里任何一位都算「轮到你」
- 产生 PDF/OPR：Apps Script「KK 2027 Laporan」（g-01010802 moe-dl 帐号，代码在 `apps-script/Laporan.gs`），Web app Anyone；网址在 config.js `laporanUrl`。用老师自己的 Supabase token 调 RPC（权限由数据库检查）。存进 Drive「KOKURIKULUM 2027 · LAPORAN & OPR (SISTEM)」/08 LAPORAN AKTIVITI|10 DOKUMENTASI DAN GAMBAR|11 OPR / M?；OPR 模板在「OPR TEMPLATE 2027」（图片 alt = FOTO1–4）
- 改 Apps Script 后要在编辑器 Deploy → Manage deployments → 编辑 → New version，网址不变（2026-12-17 Version 2：只有建文件夹时排队，PDF/OPR 可同时产生；同一份报告同时按两次会请第二个人等）
- ⚠️ SQL Editor 一次运行是一个交易：测试时**不要**写 begin … rollback，会把同一次运行的建表一起撤销

## 行政登入（2026-12-16）
- kk_guru 加了协调老师 6 位 + 行政 4 位（共 124）；认领名单不再只显示 60 个
- `kk_pemerhati`（GB PHANG OI MEI、PK1 TEO HUEY YUAN、PK HEM ANG CHIN YEE、P.PAGI CHUNG LEI HUI）：认领名字后 `kk_admin()` = 真（和 Penyelaras 一样，不能动 admin.html 选填系统）
- 测试：任何不是未来的日期都可以点名/写报告（不在 Takwim 的日期报告放 Drive「TANPA MINGGU」）
- 管理员预览未来日期（2026-12-18）：hadir/ 日期框管理员可选到 2027-12-31，选未来日期会显示「预览：只能看，不能提交」；资料库 kk_hantar / laporan 保存本来就拒绝未来日期

## AJK 学生职位 · Mesyuarat Agung（2026-12-17）
- 27/01/2027 Mesyuarat Agung：每组（kk_kumpulan，177 组）选出 PENGERUSI、N. PENGERUSI、SETIAUSAHA、P. SETIAUSAHA、BENDAHARI、P. BENDAHARI + AJK 1–10（格式依 2026 Drive「02 SENARAI NAMA AHLI JAWATANKUASA」）
- `supabase/ajk.sql`：kk_ajk（kumpulan_id, jawatan, susunan, no）、kk_ajk_rekod（谁更新、pdf）；RPC kk_ajk_buka / kk_ajk_simpan / kk_ajk_pdf / kk_ajk_ringkasan；kk_senarai_penuh 的每个活动多带职位（第 4 个值）
- 老师入口：hadir/?m=ajk（分页「AJK 学生职位」）；Semak Tugas「Pengurusan Murid」有绿色按钮。Pengurusan Murid 查询会显示职位，打印多了「Senarai AJK」
- PDF：Apps Script `janaAjk_`（body.jenis = 'ajk'）→ **另开的文件夹** KK2 › 03 兼修课程 KOKURIKULUM › 2027 › 「02 SENARAI NAMA AHLI JAWATANKUASA 2027 (SISTEM)」/领域/单位/（脚本属性 ROOT_AJK；第一份 PDF 产生时才建立）
- Laporan 文件分类（Version 5）：08 LAPORAN AKTIVITI | 10 DOKUMENTASI DAN GAMBAR | 11 OPR / M? / 三大领域（BADAN BERUNIFORM、KELAB & PERSATUAN、SUKAN & PERMAINAN）/ 团体（文件名带年级）
- 2026-12-17 测试资料已清除（kk_sesi/kk_hadir/kk_laporan 全空；Drive 08/10/11 测试文件夹已移到垃圾桶，系统会自动重建）；「Laporan + OPR」的系统文件夹已移进 KK2 › 03 兼修课程 KOKURIKULUM › 2027

## Drive 整理（2026-12-17）
- 2027 根文件夹 KK2 › 03 兼修课程 KOKURIKULUM › 2027（id 1FVJz7EtYVFKIpB05m87YGUaArMCy7JTv，拥有者 g-64010786 WONG SIEW JING）只放文件夹：
  00 MESYUARAT KOKURIKULUM 2027（会议 pptx/pdf）、01 BUKU PENGURUSAN SEKOLAH 2027（子：01 DOKUMEN & DATA〔DATA KOKURIKULUM 2027 = Semak Tugas 资料源〕、02 POSTER, QR & GAMBAR、99 ARKIB (KOD LAMA)）、
  02 SENARAI NAMA AHLI JAWATANKUASA 2027 (SISTEM)（id 1lczDJZ-nAFRCKzDtGJX_E4ZrG87k1li3，AJK PDF）、KOKURIKULUM 2027 · LAPORAN & OPR (SISTEM)（id 1iHY6O7MBC3DPJeFLbqS6sTdOPJA7NKVY）、
  SENARAI NAMA MURID KOKURIKULUM、TAKWIM & RANCANGAN TAHUNAN、OPR TEMPLATE 2027、PERANCANGAN STRATEGIK 2027、SUKAN TAHUNAN 2027、KEJOHANAN MERENTAS DESA 2027、VIDEO PEMBUKAAN SEKOLAH 2027
- Drive 连接器常拒绝移动/删除非它建立的文件：改用内置浏览器 Drive 网页（视窗设 1280×900 比较好点）
- 内置浏览器 Supabase 分页可直接跑 SQL（Monaco setValue → Run → 确认对话框）；Apps Script 编辑器可贴码 → Ctrl+S → Deploy › Manage deployments › 铅笔 › New version（目前 Version 29；编辑器网址要加 ?authuser=g-01010802@moe-dl.edu.my，否则 Access denied）

## 待办（2026-12-17）
- AJK、Laporan 用户说不用测试
- 用户**不要**：总览「已检查 ✓ / 退回」按钮、PWA「加到主屏幕」——不要再提
- Supabase 是免费版：长假一星期没人用会暂停，要到 Dashboard 按 Restore；没有可下载备份，建议定期导出
- 通告仍然**不要发**（还要继续开发）；24457 班级待定；圣约翰自愿名单待补

## 才艺班 2027（2026-12-17）
- 7/1、8/1/2027 才艺班招生，之后才有名单。目前**不在网站/Supabase 里**，只用 Google 表格收集
- Drive：KK2 › 03 兼修课程 KOKURIKULUM › 2027 › 「06 KELAS BAKAT 2027」（id 1W9S-kjc2HZinc-sOXUxidpEWyAwZo9Ua）
  - 表格「2027 才艺班学生名单 & 回馈金收据 …」（编辑 id 1fSyjqubr40m1oHpA38Cxp34yQkfN1X2zwL6bz01Zys0，由 2026 教练准证表复制改成）已发布，知道链接的人可填（教练要登入任何 Google 帐号才能上载）
  - 填写链接：https://docs.google.com/forms/d/e/1FAIpQLSfAUZd96CTUgISNzXMGis8Y2T6sAsDYmWbOKrPTZZ8pNDAjuw/viewform （用户发进才艺班 Telegram 群）
  - 回复 Sheet「…(Responses)」id 1FPrxRATjGTsipeuOymn_RHO6CJIyiAjAT6npa99OFxc；上载文件在「上载文件 Fail Muat Naik (学生名单 & 回馈金收据)」（里面有一个空的重复「① 学生名单」文件夹，无影响）
- 题目：教练姓名中/英、电话、才艺班（下拉 28 项：2026 准证表名单 + 散打 + 大鱼口才与戏剧班 + 三好 + 其他；**小树合唱团 2027 已不算才艺班，不要再加回**）、① 学生名单上载、② 回馈金收据上载（各最多 5 个）、学生人数、回馈金月份/期数、回馈金额 RM、备注、声明
- 收据 = 教练缴给学校的**回馈金**收据
- 改下拉班级：直接在表格编辑页改（Forms 选项框贴多行文字会自动拆成多项）
- **才艺班检查（2026-12-17 定案，用户要求）：不用登入，但外面不显示资料**。Semak Tugas「Pengurusan Murid」金色按钮「🎨 Kelas Bakat · 才艺班」→ 展开只列班名按钮（可搜索）→ 老师按自己负责的班才读那一班：名单是否已交（日期、人数）、每次回馈金收据（日期、月份、金额）、教练名字、表格链接。Apps Script「KK 2027 Laporan」GET `?api=bakat` 只回班名；`?api=bakat&kelas=班名` 只回那一班（`bakatKelas_` → `bakat_()` 读回复 Sheet，缓存 2 分钟；Version 8）。不显示电话和文件链接。hadir/ **没有**才艺班分页（试过要登入的版本，用户不要）
- ⚠️ 改表格的才艺班下拉时，`apps-script/Laporan.gs` 的 `BAKAT_KELAS` 也要改，再部署新版本（回复里出现的新班名会自动多显示一张卡，标 lain-lain）

## 校外比赛 · 周会颁奖 · 每月杰出学生（2026-12-18 完成）
- 入口：Semak Tugas「Pengurusan Murid」红色按钮「🏆 Pertandingan Luar · 校外比赛」（`masuk('pt')`），里面三个分页：✏️ 填成绩 / 📣 周会颁奖 / ⭐ 每月杰出
- **任何人都可以填，不用登入**；必须上载证书（图片自动压到 1600px JPEG；PDF ≤ 4 MB；最多 5 个）。一个比赛可填多位学生，每位学生各自名次
- 后端：Apps Script「KK 2027 Laporan」`doPost` jenis 'pt' → `ptHantar_`（类别个人/团体用 `jenisP`，因为 `jenis` 已用来分流）；GET `?api=pt&dari=&hingga=`（周会：按**提交日期**）/ `?api=pt&bulan=YYYY-MM`（每月：按**比赛日期**）。Version 11
- Drive：KK2 › 03 兼修课程 KOKURIKULUM › 2027 ›「07 PERTANDINGAN LUAR 2027 (SISTEM)」（脚本属性 ROOT_PT）里有 Sheet「DATA PERTANDINGAN LUAR 2027」（id 1gGj6zHXoxYHDn4tYakj6VHyuhlLbSYEqDlr4qnIATPY，属性 PT_SHEET）+ SIJIL/YYYY-MM/ 证书。**改错或删除：直接改 Sheet**（缓存 2 分钟）
- **分数照《2027 国光二校课外活动卓越奖评分制度》**（Google Doc 1_zSFigzZ1eN82viqAWEOoCdHtnIq-CGDzZ20x9JgADI，放在 07 PERTANDINGAN LUAR 2027 (SISTEM)；由 2026 制度 1M4Td5p-yH5lU3Oj6s1LTlCjk7ui4qqYk 改成；**不要再用 2025 遴选表**）。只算受 KPM / JPN / PPD、PAJSK、MSSD/MSSJ/MSSM、Majlis Sukan Negeri Johor / Negara 认可（表格选「Ya」）的比赛。每月杰出 = 比赛成绩（最高 60）+ 参与程度（最高 20）。成绩：国际 35/30/25/15/10/8/金15/银10/铜5、全国 25/22/18/10/7/6/10/7/4、州 15/12/10/7/5/4/7/5/3、县 8/6/4/3/2/1/4/3/2、**区级 Zon（用户要保留，2027 新增）5/4/3/2/1/1/3/2/1**（冠/亚/季/四/五/特优·安慰/金/银/铜），校级、参与 = 0；参与分每项 国际5 全国4 州3 县2 区1.5 校1。个人/团体同分
- **同分规则（用户定）**：① 单项成绩最高 ② 特别奖（Anugerah Khas，每位学生可填，Sheet 第 18 栏）较多 ③ 评审委员会决定。Version 11
- 周会每个**星期一**，**星期五晚上 11:59 截止**（用户定，2026-12-18）：名单 = 上一次周会后的星期六 ~ 这次周会前的星期五提交的学生成绩；「上一次周会」可改（停办时）。提交成功会显示「将在 X 月 X 日周会颁奖」（`ptPerhimpunanUntuk_`）。规则「没填进系统，周会不颁奖」写在表格顶上。可打印/存 PDF（✓ 栏）
- **每月之星分上午班（4–6 年级）/ 下午班（1–3 年级）**（按班级第一个数字 `ptSesi`），各显示前十名横条图，每分钟自动更新（条会从旧长度动到新长度）
- **教师成绩 / 学校成绩**（用户要收集，年尾填 S@KS）：填成绩页顶上选「学生 / 教师 / 学校」。教师类别：参赛得奖、裁判·评审·主持·讲师、教练·领导课程（用户选的）。存在同一 Sheet 的分页「Guru & Sekolah」；证书 SIJIL GURU / SIJIL SEKOLAH /YYYY-MM。学生个人赛证书 → SIJIL MURID，**团体赛证书 → SIJIL SEKOLAH 并算学校成绩**（用户说团体成绩 = 学校成绩）。第 4 分页「📁 S@KS 年尾汇总」GET `?api=pt&saks=年份`（不传证书链接，只给 Sheet / 文件夹链接）。Version 12
- **证书自动读取（2026-12-18，用户选方法 C）**：选证书后 `ptBacaSijil()` → POST jenis 'ptocr' → `ptOcr_`（Drive v3 multipart 上载成 Google 文档 = Drive OCR，读文字后立刻永久删除暂存文件；**不用 Gemini/AI**：免费版条款不准传学生个人资料，用户同意不用）。网页解析：比赛名称、日期、级别、主办单位、名次（正则），学生姓名对照点名系统名单 `P.murid`（目前只有 3–6 年级；**用户之后会给 1、2 年级名单**，要加进对照）。只填空格，自动填的格子变黄色；**换证书时先清掉上一张自动填的黄色格子**（用户测试时旧资料残留，2026-12-18 修好）。颁发单位 KPM/JPN/PPD/MSSD/MSSJ/MSSM → 自动填主办单位（优先最具体的）+「受认可=是」+ 级别；颁给学校又没学生名字 → 提示改「学校成绩」。下面有「查看系统读到的文字」方便调关键字。用户测试证书：Khatam Al-Quran（JPN 学校证书）、VEGRUN 路跑（参与证书，非 KPM 认可）
- **2026-12-18 用 44 张真实证书调规则**（用户 Drive 文件夹 1ntUG4gmE0jpeGqCGqZO-hCQqqCCIWidc，200+ 张 2026 证书，可再拿来测试）：解析抽成纯函数 `ptUrai(teks, murid)`（可用 node 测：从 index.html 取 `var PT_PER` + `var PT_PEN_CARI`…`function ptBacaSijil` 之间）。结果：学生名 23/23、名次约 38/39、比赛名称约 35/39；4 张扫描 PDF 读不到字（Drive OCR 限制）。规则要点：DIPERAKUI / Negeri Perak 不是银奖（只认 PINGAT/ANUGERAH EMAS·PERAK·GANGSA 或 GOLD/SILVER/BRONZE）；2ND RUNNER-UP = 季军；「PERINGKAT X / X LEVEL」优先，SEKOLAH KEBANGSAAN、PLATFORM ANTARABANGSA 不算级别；比赛名称打分（EVENT NAME 下一行 > 「」里 > in the … Competition > PERTANDINGAN 行 …）。批量测试方法：Apps Script 编辑器临时加函数用 Drive v3 copy→Google Doc 取文字写进临时 Sheet，测完删函数、Sheet 移垃圾桶
- **证书先上载、一边看一边填**（2026-12-18 用户的点子）：表格最上面是「① 先上载证书」，上载后 `ptPratonton()` 把证书（图片或 PDF iframe）显示在 `#f-lihat`，`position:sticky` 固定在画面顶部，可放大/缩小、多张可切换；自动读取照样进行。手机上学生那一行（`.ptm`）改成多行
- **一次多张证书（2026-12-18，Version 14）**：最多 30 张；`ptBacaSijil` 每张都读（同时 3 张），比赛资料取第一张读得到的，每张证书对到的学生各加一行（名次照那一张；最多 60 人）。学生行多了「证书编号」选单 `.ps`（`ptSijilPilih`），选了会切换上方显示；提交时 murid.sijil = 编号，后端每人 Sijil 栏只放自己那张的链接（没选编号就放全部）。读不到字 / 没对到名字的证书编号会列出来提醒。学生行改用 class（pn/pk/pp/pa/ps/px，`ptBaris()`）
- **提交前必须打勾**「我已检查所有资料，与证书相符」（`f-semak`，三种记录都要）。「地点」栏已拿掉（用户说不重要）。Version 13
- 公开读取不传回证书链接、「填写者」
- 待问用户：用户提过参考某个 link（语音不清楚）
- **照片转 PDF · 团体文件夹 · 删除（2026-12-18，Version 15）**：提交时照片在网页上各包成一页 A4 PDF（`ptPdf`，横/直照图片方向；OCR 仍用 JPEG），Drive 只存 PDF。只有学生团体赛（Berpasukan）的证书放 SIJIL SEKOLAH/YYYY-MM/「PASUKAN 比赛 · 项目 (日期)」，一次提交一个文件夹（「学校成绩」不开文件夹，用户 2026-12-18 说不用）。删除：资料表最后一栏「Kunci (hash)」；提交成功传回 kunci（存在浏览器 localStorage `pt_saya`），表格下方「🗂 我提交的记录」可在**这份成绩周会前的星期五 23:59** 前自己删除；管理员（同浏览器已登入 hadir/、`kk_admin()`）在周会颁奖 / S@KS 分页有 🗑 随时可删。POST jenis 'ptpadam' → `ptPadam_`：整笔（同 ID 全部学生）删掉、证书移到垃圾桶（PASUKAN 文件夹空了也一起）、记在分页「Log Padam」
- ⚠️ 部署小技巧：Apps Script 编辑器页面可以 `fetch('https://raw.githubusercontent.com/koko-sjkckk2/kokurikulum-2027/<commit>/apps-script/Laporan.gs')` 再 `setValue`，不用贴长字串
- **证书文件名（2026-12-18 用户要求，Version 18）**：「比赛名称_学生名字_日期.pdf」（`ptNamaFail_`；每张证书用对应编号的学生，多人最多列 3 个名字 +「dll (N orang)」；同名加 (2)）。教师/学校成绩用老师名或单位名

## 点名 · 报告小改（2026-12-18 晚）
- 点名「Wakil sekolah / Tugasan rasmi / Latihan pasukan sekolah」**算出席**（用户要求）：网页青色 ✓（`SAH_HADIR`），出席人数不扣；资料库 `kk_hantar` 的 nab 不算这三种（kehadiran.sql 已改、线上已跑，并重新计算已提交的 kk_sesi.hadir）。kk_hadir 仍记录原因
- Laporan：每个单位（同年级合一份 lapor）每次活动一份，星期五前可以重复修改再提交（PDF/OPR 会覆盖旧的）；提交前必须打勾 `l-semak`

## Surat Penurunan Kuasa 2027（2026-12-18 晚）
- 模板（用户 Drive 1uxLamQcIzrEVF0lWMozmkA1ncCiY8uFI，拥有者 g-64010786）：成立信 1j22o0dz…、老师委任信 1V9oXaJP…、AJK 学生信 11L87ERV…（`SURAT_T`）；占位 <<UNIT>> 等，旧日期用 `SURAT_GANTI` 正则换掉
- **用户定的日期**：委任信 4/1/2027（生效 4/1–31/12/2027）；成立信 4/1/2027、13/1/2027 成立、编号 SJKCKK2.600-3/1/1(2)、申请人 = 主任（Ketua Guru Penasihat）；AJK 信 27/1/2027（生效 27/1–31/12/2027），**制服团体 17/2/2027（生效 17/2–31/12/2027，用户 2026-12-31；SURAT_TARIKH_AJK）**
- 成立信 + 委任信 → 2027 ›「08 SURAT PENUBUHAN & LANTIKAN GURU 2027 (SISTEM)」（脚本属性 ROOT_SURAT）/01 PERMOHONAN PENUBUHAN（22 份）| 02 LANTIKAN GURU PENASIHAT/单位/（每位老师 × 团体一份，共 199）；文件夹 id 1VWkcu9OZsNBWK0JIBDBJCy6n4gFCoNLm。资料 = supabase/surat.sql `kk_surat_data()`（只限管理员）
- 产生方式：POST jenis 'surat'（管理员 token + unit）→ `suratJanaUnit_`；或在 Apps Script 编辑器临时函数跑（2026-12-18 第一次就是用编辑器临时函数 + SQL 导出的名单分批产生，约 12 秒一份，一次最多 6 分钟）。老师名单改了要重新产生那个单位
- Semak Tugas「Pengurusan Guru」最下面「📄 Surat Lantikan & Penubuhan 2027」：输入名字列出 PDF（GET ?api=surat，缓存 5 分钟；PDF 分享 = moe-dl 网域有链接可看）
- AJK 学生信：`janaAjk_` 产生 AJK 名单 PDF 时同时产生「SURAT AJK 2027_单位_TAHUN x_KUMPULAN n.pdf」（一组一份，每位 AJK 一页），放同一个文件夹（02 SENARAI NAMA AHLI JAWATANKUASA 2027 (SISTEM)/领域/单位/）
- 成立信模板「Rujukan Kami」那行原本 6 个 tab，编号较长会断行 → 程序改成 5 个 tab（2026-12-18 已重新产生 22 份）
- AJK 信多页：模板第 3 段是自动编号（startNumber 3），复制到第 2 页起会变 4、5… → 第 2 页起改成普通段落写「3.」（`SURAT_SENARAI_MULA`）。已用 2 个假名字测试，PDF 已删
- 2026-12-18 修正：`rpc_` 遇到回传 void 的 RPC（kk_ajk_pdf）是空白内容，以前 JSON.parse('') 出错 →「Unexpected end of JSON input」，AJK 名单 PDF 已存但学生信没产生。Version 23 修好
- AJK 学生信链接保存（2026-12-19）：kk_ajk_rekod 加 `surat` 栏；Apps Script 产生后调 `kk_ajk_surat`；AJK 页下面一直显示「Senarai AJK 名单」+「Surat AJK 学生委任信」两个链接（以前只有名单，返回后学生信链接就不见）

## ⚠️ 开学前清理（用户 2026-12-19 定）
- 用户已加 QA Bug Hunter plugin（2026-12-20）：**等全部功能做好后才一次过检查整个系统**，现在不要跑
- 2027-01-04 开学前一定要全部完整。现在老师 / Penyelaras 可以继续测试（红新月会 Tahun 3 的 AJK 是 Penyelaras 测试的，先留着）
- 开学前要清掉所有测试资料：AJK（kk_ajk、kk_ajk_rekod + Drive 02 SENARAI…(SISTEM) 里的测试 PDF）、点名（kk_sesi / kk_hadir）、报告（kk_laporan + Drive 08/10/11）、校外比赛测试记录（Sheet + 证书）。清之前先列出来给用户确认

## 一、二年级名单 · 插班生（2026-12-19）
- `supabase/baru.sql`：`kk_murid_rendah`（2027 一、二年级 792 人：一年级 372 没有学号，用 `T1-班-序号`；二年级 420 用学号 26xxx）。来源：Drive 一年级名单 xlsx 1rHpNoe4KAQZ1vqYcTqIjxHFfBG5FZCrj（只看「1A (2)」这种分页，有 IC/地址，只取名字/班/性别）、二年级 PDF 19blhn2AbBPzijFqpezWsEOuw-9gC7NqD。资料 SQL 在本机 /home/claude/kk/rendah/，**不放 repo**
- `kk_senarai_penuh` 多传 `rendah`；Semak Tugas 查询学生会显示一、二年级（标明没有课外活动）；证书对名字 `ptNamaSedia()` = murid + rendah
- **插班生**：Pengurusan Murid › Cari Murid 下面「➕ Murid Baru (Pertukaran) · 插班生」，**全部老师**（同浏览器已登入 hadir/、已认领名字，`kk_guru_masuk()`）都可以填（用户 2026-12-19 定）；记录谁加的（`baru_oleh`），只有加的老师自己或管理员可以删除。填名字/中文名/2027 班级/性别/学号（可空 → BARU001…）→ 三年级以上每类选活动，组别自动建议（同班 > 同年级 > 人数最少，⭐），可改 → `kk_baru_tambah` 直接写进 `kk_ahli`（`baru` = 时间）。一、二年级只加进 `kk_murid_rendah`。下面列出已加的插班生，可 🗑 删除（`kk_baru_padam` 只删得到插班生，AJK 职位一起删）
- 2026-12-19 用 SQL（set_config request.jwt.claims 当管理员）测试过新增/列出/删除，测试资料已删

## 界面改版 2026-12-19（进行中）
- 用户要全面 UI/UX 改版（需求：只改界面，不改功能/资料/权限）：朱红 #B51F2B（教师管理）、金黄 #F2C230（学生管理，上面只用深色字）、白色工作区；手机为主；首页（校舍照片 + 两个入口）→ Pengurusan Guru / Murid → 按进去才显示功能；电脑版左侧菜单。用回**校徽**（KK2 logo 用户不要了）
- 设计稿（Design canvas，只有用户看得到）：https://claude.ai/artifact/QcyQBGeFuuz9T4N5YhnhQ6 （slug bf47fa86-e7f8-40b8-9a37-d31262a53943），5 个画面：首页、教师管理、查任务结果、学生管理、电脑版。用户说「很好」
- 页面底部照片 = 自动轮播（4 秒淡入淡出、小圆点、减少动态效果时停住）。照片来源 Drive「09 GAMBAR LAMAN WEB 2027」（id 1GgLrrFq9yGXN5xwOlLXGQfVF-uDS7f0P）：子文件夹 LAMAN UTAMA 首页 1siB6F6SeWJ1J5BxjeuO_lyAxfnkqmfed、GURU 教师管理 1BI85ZwZeYEPqzxvX03ioa_KnU0E0Fho9、MURID 学生管理 1zxUWYg9r3baPAT8zXvDYqNODTYJrXTb1。用户放照片进去网页就自动更新（要做：Apps Script `?api=gambar` 列出 + 用 Drive thumbnail 缩小后传回，不用公开分享）
- 顺序（用户同意）：Semak Tugas → 点名系统 → 家长页（1/1/2027 前）→ admin。先放在预览网址，用户确认后才换掉正式页
- **家长页（index.html）不改版**（用户 2026-12-20：家长的不要和老师系统一样颜色），保持原样，查询结果也不加资料
- **新版 Semak Tugas 已上线（2026-12-19 用户确认）**：正式页 tugas/ 和预览 tugas/baru/ 都由 build.py 产生（同一份，只差路径）。**改功能：改 `tugas/baru/_src/lama.html`（旧版功能程序）再跑 `python3 tugas/baru/_src/build.py`，不要直接改 tugas/index.html**。活动按钮红黄轮流（用户要求）。由 `tugas/baru/_src/build.py` 组合：head.html（新 CSS）+ body.html（首页/教师/学生页、电脑版侧边菜单）+ 旧 tugas/index.html 的功能程序（原封不动，只改配色字串）+ extra.js（网址路由 #/、#/guru/info|surat|bahan、#/murid/bakat|pt|cari|cetak，手机返回键可用；照片轮播）。**改旧 tugas/index.html 的功能后要重新跑 build.py**
- Apps Script Version 25：`?api=gambar`（列出三个照片文件夹）/ `?api=gambar&id=`（Drive 缩图 w1400 → base64，只限这三个文件夹；HEIC 会转 JPEG；CacheService 分块缓存 6 小时）
- img/kampus.jpg = 首页预设照片（用户给的校舍照，无 EXIF）；轮播读好第一张前先显示预设照
- **点名系统新版预览**：https://koko-sjkckk2.github.io/kokurikulum-2027/hadir/baru/ 。`hadir/baru/_src/build.py`：lama.html（功能程序，**改功能改这里**）+ style.css（新 CSS，同 class 名）+ 金黄标题列（左边返回 ../tugas/#/murid）+ 写死颜色字串替换。**2026-12-19 用户确认，已上线**：改功能改 lama.html 后跑 `python3 hadir/baru/_src/build.py --live`（同时产生预览页和正式页 hadir/index.html），不要直接改 hadir/index.html。预览页 Google 登入会转回 hadir/baru/（可能不在 Supabase redirect 名单）→ 先在正式 hadir/ 登入，同一浏览器再开预览
- **admin 新版预览**：https://koko-sjkckk2.github.io/kokurikulum-2027/admin-baru/ 。`admin-baru/_src/build.py`：lama.html（功能程序，改功能改这里）+ style.css（朱红标题、金黄重点；拿掉深色模式）。**2026-12-20 用户确认，已上线**：改功能改 lama.html 后跑 `python3 admin-baru/_src/build.py --live`（同时写预览页和正式 admin.html），不要直接改 admin.html。admin 用 email + 密码登入（预览页可直接登入）

## PASUKAN SEKOLAH 学校代表队 · 家长同意书（2026-12-20）
- 用户要求：带队每次都要家长同意书。老师建队伍 → 选学生 → 家长用链接填资料 + 手机签名 → 自动产生已签名同意书 PDF；比赛回来印 sijil
- 用户定（2026-12-20）：自建网页手机签名（不用 Google Form）、Lampiran 2 健康申报也在网上填、**全队共用一个链接**（家长自己选孩子名字）、sijil 两种都要（Excel mail merge + 上载空白 sijil 拖位置产生 PDF）、模板改小学用词（Tingkatan → Tahun / Kelas、Pengetua → Guru Besar），其他字照原文
- 老师页：`pasukan/`（Semak Tugas「Pengurusan Murid」金色按钮 Pasukan Sekolah，有锁；要先在同浏览器登入 hadir/）。`pasukan/sijil.js` = 打印证书工具（pdf.js 3.11.174 + pdf-lib 1.17.1 从 jsdelivr 载入；位置存 localStorage `sijil_<id>`；标准字体只支持拉丁字母，中文名不印）
- 家长页：`izin/?k=<kod>`（绿色，同家长选填页风格，不用登入）。**2026-12-20 改：不列队员名单**，家长输入 2027 班级 + 学号或全名（或中文名）→ `kk_pasukan_cari(kod, q, kelas)` 完全符合才进入（错 20 次/10 分钟锁，同选填系统 lookup_failures）；`kk_pasukan_awam` 不再传 ahli；状态 `?api=izin&kod=&no=` 只问这一位。表格要全部回答 11 题健康问题；同一位学生再提交会取代旧的；「为另一个孩子填写」保留家长资料
- 资料库 `supabase/pasukan.sql`：kk_pasukan（比赛资料、kod、guru = 带队老师 kk_guru 名字、tutup）、kk_pasukan_ahli（学号/名字/班级快照）；RPC kk_pasukan_murid（全校 1–6 年级含学号 + 老师名单）、kk_pasukan_senarai / buka / simpan / padam、kk_pasukan_awam(kod)（anon，只有比赛资料 + 人数，不传名单）、kk_pasukan_cari(kod, q, kelas)（anon，班级 + 学号/全名完全符合才回这一位）。权限：建立者、名单里的带队老师、kk_admin()；删除只限建立者或管理员
- **家长个人资料不进 Supabase、不进 repo**：Apps Script「KK 2027 Laporan」POST jenis 'izin' → Drive 2027 ›「10 PASUKAN SEKOLAH 2027 (SISTEM)」（脚本属性 ROOT_IZIN；文件夹 id 15kV0homOWPNurHYNzZjes4LGMpgpKMRo）/「日期 比赛 (#id)」/ Sheet「DATA …」（全部栏位文字格式，也是 mail merge Excel）+「班级 名字.pdf」+ _TANDATANGAN/TT 学号.png。GET ?api=izin&kod=&no= 只回这一位学生的提交时间。老师 POST jenis 'izinguru'（token；buat = senarai | pdf | gabung | xlsx | semula），PDF/Excel 以 base64 传回网页，老师不用 Drive 权限
- 模板：repo `apps-script/templat/izin.docx`（由 buat_templat.py 从 borang-asal.docx 产生，占位 <<P_NAMA>> 等）；Apps Script 第一次用时转成 Google 文档「TEMPLAT SURAT KEBENARAN IBU BAPA (SISTEM)」（属性 IZIN_TPL），之后要改字直接改那份 Google 文档
- 比赛资料改了 → 老师页会提示「重新产生全部 PDF」（用存起来的签名）
- 上线（2026-12-20）：pasukan.sql 已在线上跑；Apps Script Version 28→29（29 = 家长页查找版；IZIN_TPL_VER = 3：改 izin.docx 后把它加 1 再部署，下次使用时自动重建模板；raw.githubusercontent 的 main 有约 5 分钟缓存，推送后等几分钟再触发）
- Google 文档会丢掉浮动文字框里的图片 → buat_templat.py 把校徽改成置中的普通图片，并删掉空行（Google 文档行距比 Word 大，要保持两页）
- Sheet 写入一律在值前加 `'`（不然 RH「+」变公式 #ERROR!、日期自动转 Date）
- **测试资料（要删）**：队伍 #1「UJIAN SISTEM (PADAM) KEJOHANAN CONTOH」（AGNES CHEW、AIDRIC CHEN HAO MIN；AGNES 有一份假家长资料）+ Drive「10 PASUKAN SEKOLAH 2027 (SISTEM)/2027-03-10 UJIAN SISTEM (PADAM) KEJOHANAN CONTOH (#1)」整个文件夹。留给用户看过再删
- ⚠️ Drive 权限（2026-12-20 查过）：2027 文件夹（拥有者 g-64010786）分享给约 140 个 moe-dl 帐号（编辑者），「10 PASUKAN SEKOLAH 2027 (SISTEM)」继承这个分享 → 全校老师在 Drive 都能打开家长 IC/地址/健康资料。已告诉用户；**用户决定留在 2027 文件夹里，也不要设「限制访问」**——不要再提议搬走或限制。隐私页已改成「只有本校老师打得开」
