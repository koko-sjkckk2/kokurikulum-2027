/**
 * KK 2027 · Laporan Aktiviti + OPR（模块四）
 * ------------------------------------------------------------
 * 放在 GPK KK 的 moe-dl 帐号的 Apps Script 项目「KK 2027 Laporan」里，
 * 部署为 Web app：Execute as = Me，Who has access = Anyone。
 *
 * 老师在 KK 2027 网站（hadir/）写好报告、选 4 张照片 → 网站把老师自己的 Supabase 登入凭证 + 照片 POST 到这里 →
 *   1. 用老师的凭证向 Supabase 读报告（Supabase 会检查他是否有权限）
 *   2. 照片存进 10 DOKUMENTASI DAN GAMBAR / M? / 单位 年级
 *   3. 产生 Laporan PDF → 08 LAPORAN AKTIVITI / M? / 领域
 *   4. 用单位的 OPR 模板产生 OPR（PDF + PNG）→ 11 OPR / M?
 *   5. 把档案编号写回 Supabase（同样用老师的凭证）
 * 这里不存任何密钥：Supabase 的 publishable key 本来就是公开的。
 */

var SB_URL = 'https://hqldgeijhocmizqwvmwd.supabase.co';
var SB_KEY = 'sb_publishable_vUvkGr1Z6E1ub3kNBpS90g_hd5n39hs';
var ROOT_NAME = 'KOKURIKULUM 2027 · LAPORAN & OPR (SISTEM)';
var RT_SHEET = '1a0OvvosKZjQZevqalqKL80GFFWnUk_y715JftDL1BAA';   // RANCANGAN TAHUNAN KOKURIKULUM 2027

// 各单位的 OPR 模板（Drive「OPR TEMPLATE 2027」）
var OPR_TPL = {
  U1: '1NYKzCfgO9DCpWzzBccgrfb2374kJZ7Vd6UfRSz7nxzc', U2: '1zKS8vGChe0rHz5zk59VXGqfbfclcGXbQRY4A2cXEDms',
  U3: '10Eh0YZigDC6MDy3BswkBmbdTokLRLGb4D5THwMpfXps', U4: '1M6Jy_FBnmlKOO06Wnj_bnCP9PvqCz8RA-eCoLyUdK00',
  U5: '1QzpYLc1Lty1yzDDsR06y0qKRKcLcPcygUZghZyG8kYk',
  C1: '1BCNJ33QJ0Yg90Gc14UggNRz9r72J7bk_eN6oKbKvhgA', C2: '1DkHnKCeLp93ha3UeeLbzHhR0tXTiw4v2uQoR_Ai0mXk',
  C3: '1LdQHlKEpwSA8G46cb0TgS123RogrUQli6GEfye2C5KQ', C4: '1vJXC4XKfokq4cfIx2u04hrPKlR6rHwGaAcaGsa1kPro',
  C5: '1B2gGSJYQNZ0IjMIGvXBbcHFd3cwqnPNHkpnP7mxjmwk', C6: '1dbbS7eEEf0I7xJ7VU_dLG3HdQsGu3LjalzhWOO1fSkA',
  C7: '1eg6LBswRLZdcq5ApOYbNEbinxfjFatF7lkhhJdlNDmY', C8: '11scEC7CZd_9qJRhlXUv_xG0Lqf66cpg3dCVcbCdsIM8',
  C9: '1T7e2tpKwTVEdY7_gur-fXWWQ6NWMxHRuGqquuXWCrX8', C10: '1FoZG66WxaCofwCX1l_BtY6b8WCV2bPP6goPlILFl79w',
  S1: '1h5Qlwyu2m2D9AbqgBTBhn_qgUho1rIm96dyl6ZUv2Tk', S2: '1x3twk-Iz_U81zcQn-HWGyRKVUeYbfEoWcB-uIvx9dQo',
  S3: '1Odsq3DPi20k9qrf5-95GduOh8SYRoTW4HLz0Z-FpWO4', S4: '1ABX_r02MVM64eZvm9wgILO_KeB5z-tPDNZrgs-q-6Kg',
  S5: '1Qtq7jlB31GdO2vqsJi-07ofjZuBPUtp4E-yCmxsTaSw', S6: '1vWv6HcWXx8JKjGcntEA0h3o_hfZXIbqFeDxHObZbYu0',
  S7: '1oviEcBJHSKZ6EzAGJG129qzWzDE4nr7oACCmFz-E0IM'
};
// Rancangan Tahunan：每个单位一个分页
var RT_TAB = {
  U1: 'BSMM', U2: 'Pengakap', U3: 'Tunas Kadet Remaja Sekolah', U4: 'St. John', U5: 'Pancaragam',
  C1: 'P. Bahasa Cina', C2: 'P. Bahasa Melayu', C3: 'P. Bahasa Inggeris', C4: 'STEM', C5: 'Kelab Seni Kreatif',
  C6: 'Kelab Pembimbing Rakan Sebaya', C7: 'Kelab SPBT', C8: 'Kelab Komputer', C9: 'Kelab Rukun Negara & Pencegah J',
  C10: 'Kelab Koir', S1: 'Bola Keranjang', S2: 'Ping Pong', S3: 'Bola Tampar', S4: 'Badminton', S5: 'Bola Sepak',
  S6: 'Bola Jaring', S7: 'Olahraga'
};
var KAT_BM = { '制服团体': 'BADAN BERUNIFORM', '学会': 'KELAB & PERSATUAN', '运动与球类': 'SUKAN & PERMAINAN' };
var BULAN = ['JANUARI', 'FEBRUARI', 'MAC', 'APRIL', 'MEI', 'JUN', 'JULAI', 'OGOS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DISEMBER'];

// ------------------------------------------------------------------
//  入口
// ------------------------------------------------------------------
function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.api === 'rt') return json_(rancangan_(p.unit, p.minggu));
  // 2026-12-20（用户定）：Semak Tugas 的资料只给登入的老师 → 改用 POST {jenis:'baca', api, token}
  if (TUGAS_API.indexOf(p.api) >= 0) return json_({ ok: false, login: true, ralat: TUGAS_LOGIN });
  if (p.api === 'izin') return json_(izinStatus_(p.kod, p.no));
  if (p.api === 'kb') return json_(kbAwam_());                 // 家长页「才艺班」分页（公开）
  if (p.api === 'kbposter') return json_(kbPoster_(p.id));
  if (p.api === 'opr') return json_(oprAwam_(p.m));               // 家长页「本周活动 OPR」（公开）
  if (p.api === 'oprimg') return json_(oprImg_(p.id));
  if (p.api === 'notis') return json_(notisAwam_());             // 家长页首页「通告」（公开）
  if (p.api === 'capai') return json_(capaiAwam_());             // 家长页首页「课外活动成就」照片（公开）
  if (p.api === 'capaiimg') return json_(capaiImg_(p.id));
  return json_({ ok: true, app: 'KK 2027 Laporan', masa: new Date().toISOString() });
}

// ------------------------------------------------------------------
//  才艺班 2027：教练是否交了学生名单 / 回馈金收据（Semak Tugas「Kelas Bakat」分页）
//  资料 = Google 表格「2027 才艺班学生名单 & 回馈金收据」的回复 Sheet。
//  2026-12-17（用户要求）：不用登入，但不一次公开全部。
//    ?api=bakat            → 只有班名清单（老师找自己负责的班）
//    ?api=bakat&kelas=班名 → 只有这一班的资料
//  只传回教练名字、日期、人数、月份、金额、文件数量；不传电话和文件链接。
// ------------------------------------------------------------------
var BAKAT_SHEET = '1FPrxRATjGTsipeuOymn_RHO6CJIyiAjAT6npa99OFxc';
var BAKAT_BORANG = 'https://docs.google.com/forms/d/e/1FAIpQLSfAUZd96CTUgISNzXMGis8Y2T6sAsDYmWbOKrPTZZ8pNDAjuw/viewform';
// 和表格下拉选单一样（改表格选项时这里也要改）；回复里出现的其他班名也会自动显示
var BAKAT_KELAS = ['龙狮团 Tarian Singa & Naga', '二十四节令鼓 Gendang 24 Musim', '武术 Wushu', '散打 Sanda', '跆拳道 Taekwondo',
  '国标舞 Tarian Ballroom', '拉丁舞 Tarian Latin', '舞蹈班 Kelas Tarian', '街舞 Hip Hop', '啦啦队 Sorak',
  '大鱼口才与戏剧班 Pidato & Drama', '古筝 Guzheng', '乌克丽丽 Ukulele', '书法 Kaligrafi', '中国象棋 Catur Cina',
  '国际象棋 Catur', '奥数班 Matematik Olimpiad', '开脑班 Kelas Minda', '魔术科学 Sains Silap Mata', 'ROBOTIC 机械人班',
  'STEM & CODING', '无人机 Dron', 'CPS 羽球 Badminton', '扯铃 Diabolo', '竞技叠杯 Sport Stacking', '和撒那基督教学会 Hosanna', '三好'];

function bakatKelas_(kelas) {
  var d = bakat_();
  if (!kelas) return { ok: true, borang: d.borang, kelas: d.kelas.map(function (k) { return k.kelas; }) };
  var k = d.kelas.filter(function (x) { return x.kelas === kelas; })[0];
  if (!k) return { ok: false, ralat: 'Kelas tidak dijumpai. 找不到这个才艺班。' };
  return { ok: true, borang: d.borang, dikemaskini: d.dikemaskini, data: k };
}

function bakat_() {
  var cache = CacheService.getScriptCache(), c = cache.get('bakat');
  if (c) return JSON.parse(c);
  var sh = SpreadsheetApp.openById(BAKAT_SHEET).getSheets()[0];
  var v = sh.getDataRange().getValues(), hd = v[0].map(String);
  function col(re) { for (var i = 0; i < hd.length; i++) if (re.test(hd[i])) return i; return -1; }
  var C = { t: col(/^Timestamp|时间戳记|Cap masa/i), zh: col(/教练姓名（中）/), en: col(/教练姓名（英）/), k: col(/才艺班 Kelas Bakat/),
            sn: col(/学生名单/), bil: col(/学生人数/), rs: col(/回馈金收据/), bl: col(/回馈金月份/), rm: col(/回馈金额/) };
  var tz = Session.getScriptTimeZone(), by = {};
  BAKAT_KELAS.forEach(function (k) { by[k] = { kelas: k, jurulatih: [], senarai: [], resit: [] }; });
  function n(x) { return String(x || '').split(',').filter(function (s) { return s.trim(); }).length; }
  for (var r = 1; r < v.length; r++) {
    var row = v[r], k = C.k >= 0 ? String(row[C.k] || '').trim() : '';
    if (!k) continue;
    var o = by[k] || (by[k] = { kelas: k, jurulatih: [], senarai: [], resit: [], lain: true });
    var t = row[C.t] instanceof Date ? Utilities.formatDate(row[C.t], tz, 'dd/MM/yyyy') : String(row[C.t] || '');
    var nama = [C.zh >= 0 ? row[C.zh] : '', C.en >= 0 ? row[C.en] : ''].map(String).filter(function (s) { return s.trim(); }).join(' ');
    if (nama && o.jurulatih.indexOf(nama) < 0) o.jurulatih.push(nama);
    var fs = C.sn >= 0 ? n(row[C.sn]) : 0, fr = C.rs >= 0 ? n(row[C.rs]) : 0;
    if (fs) o.senarai.push({ t: t, bil: C.bil >= 0 ? String(row[C.bil] || '') : '', fail: fs });
    if (fr) o.resit.push({ t: t, bulan: C.bl >= 0 ? String(row[C.bl] || '') : '', rm: C.rm >= 0 ? String(row[C.rm] || '') : '', fail: fr });
  }
  var out = { ok: true, borang: BAKAT_BORANG, dikemaskini: Utilities.formatDate(new Date(), tz, 'dd/MM/yyyy HH:mm'),
              kelas: Object.keys(by).map(function (k) { return by[k]; }) };
  cache.put('bakat', JSON.stringify(out), 120);   // 2 分钟缓存
  return out;
}

function doPost(e) {
  // 2026-12-17：不再整份排队。只有「建文件夹」那一两秒排队，产生 PDF / OPR 大家可以同时做。
  try {
    var body = JSON.parse(e.postData.contents);
    if (body.jenis === 'baca') return json_(tugasBaca_(body));
    if (body.jenis === 'ptsaya') return json_(ptSaya_(body));
    if (body.jenis === 'ajk') return json_(janaAjk_(body));
    if (body.jenis === 'minit') return json_(minitSimpan_(body));
    if (body.jenis === 'pt') return json_(ptHantar_(body));
    if (body.jenis === 'ptocr') return json_(ptOcr_(body));
    if (body.jenis === 'ptpadam') return json_(ptPadam_(body));
    if (body.jenis === 'surat') return json_(janaSurat_(body));
    if (body.jenis === 'izin') return json_(izinHantar_(body));
    if (body.jenis === 'izinguru') return json_(izinGuru_(body));
    if (body.jenis === 'fbmula') return json_(fbMula_(body));
    if (body.jenis === 'fbfoto') return json_(fbFoto_(body));
    if (body.jenis === 'fbsiap') return json_(fbSiap_(body));
    if (body.jenis === 'fbstatus') return json_(fbStatus_(body));
    if (body.jenis === 'telekump') return json_(teleKump_(body));
    if (body.jenis === 'telehantar') return json_(teleHantar_(body));
    if (body.jenis === 'teleulang') return json_(teleUlang_(body));
    if (body.jenis === 'teletarik') return json_(teleTarik_(body));
    return json_(jana_(body));
  } catch (err) {
    var o = { ok: false, ralat: String(err && err.message || err) };
    if (err && err.login) o.login = true;
    return json_(o);
  }
}

// ------------------------------------------------------------------
//  Semak Tugas 只限登入（2026-12-20 用户定）：moe-dl 帐号且已认领名字的老师 / 校长 / 副校长；
//  admins 表（含 GPK KK 个人 Gmail）例外。规则在 Supabase kk_saya_tugas()，这里只是问它。
// ------------------------------------------------------------------
var TUGAS_API = ['bakat', 'pt', 'surat', 'gambar'];
var TUGAS_LOGIN = 'Sila log masuk dengan akaun MOE (moe-dl.edu.my). 请用 MOE 帐号登入。';
function ralatLogin_(msg) { var e = new Error(msg || TUGAS_LOGIN); e.login = true; return e; }
function tugasBoleh_(token) {   // → {nama, email, admin}；不合格 throw（login = true）
  if (!token) throw ralatLogin_();
  var cache = CacheService.getScriptCache(), key = 'tb_' + ptHash_(token), c = cache.get(key);
  if (c) return JSON.parse(c);
  var r;
  try { r = rpc_('kk_saya_tugas', {}, token); }
  catch (x) {   // 只有 401/403 才算「要重新登入」；其他（Supabase 暂停、503、超时）是一般错误，不把老师踢回登入画面
    if (x && (x.kod === 401 || x.kod === 403)) throw ralatLogin_(String(x.message));
    throw new Error('Sistem sibuk, sila cuba sebentar lagi. 系统忙，请稍后再试。(' + String(x && x.message || x).slice(0, 80) + ')');
  }
  if (!r || !r.boleh) {
    throw ralatLogin_(r && r.sebab === 'bukan_moe' ? 'Hanya akaun MOE (moe-dl.edu.my). 只限 MOE 帐号，请用 moe-dl 帐号登入。'
      : r && r.sebab === 'belum_tuntut' ? 'Sila pilih nama anda di Kehadiran dahulu. 请先在点名系统认领您的名字。' : TUGAS_LOGIN);
  }
  var o = { nama: r.nama || '', email: String(r.email || '').toLowerCase(), admin: !!r.admin };
  cache.put(key, JSON.stringify(o), 300);
  return o;
}
function tugasBaca_(b) {   // POST {jenis:'baca', api, token, …原本 GET 的参数}
  var saya = tugasBoleh_(b.token);
  if (b.api === 'fbboleh') return { ok: true, boleh: fbBoleh_(saya), tele: teleBoleh_(saya) };
  if (b.api === 'tele') return teleBaca_(b);
  if (b.api === 'fb' || b.api === 'fbfoto' || b.api === 'fbthumb') return fbBaca_(b, saya);
  if (b.api === 'bakat') return bakatKelas_(b.kelas);
  if (b.api === 'pt') return ptBaca_(b);
  if (b.api === 'surat') return suratSenarai_();
  if (b.api === 'gambar') return b.id ? gambarSatu_(b.id) : { ok: true, gambar: gambarSenarai_() };
  throw new Error('api tidak sah');
}
// 写完 Sheet 才放锁（2026-12-23 QA 8）：Google 会延迟写入，没先 flush 就放锁，下一位可能写到同一行
function lepasSheet_(lock) { try { SpreadsheetApp.flush(); } finally { lock.releaseLock(); } }
// 次数限制（整个脚本共用，以 saat 秒为一格）
function hadKadar_(kunci, maks, saat) {
  var cache = CacheService.getScriptCache(), k = 'kadar_' + kunci + '_' + Math.floor(Date.now() / 1000 / saat);
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var n = (+cache.get(k) || 0) + 1;
    if (n > maks) throw new Error('Terlalu banyak permintaan, sila cuba sebentar lagi. 请求太多，请稍后再试。');
    cache.put(k, String(n), saat);
  } finally { lock.releaseLock(); }
}
// 证书文件：只收 JPG / PNG / PDF，每个 ≤ 5 MB，最多 30 个 → [{mime, bytes}]
var PT_MIME = ['image/jpeg', 'image/png', 'application/pdf'];
function ptSemakFail_(fail) {
  fail = fail || [];
  if (!fail.length) throw new Error('Sila muat naik sijil. 请上载证书。');
  if (fail.length > 30) throw new Error('Maksimum 30 sijil. 最多 30 张证书。');
  return fail.map(function (f, i) {
    var m = String(f && f.data || '').match(/^data:([^;]+);base64,(.+)$/);
    if (!m) throw new Error('Fail sijil rosak. 证书文件有问题。');
    if (PT_MIME.indexOf(m[1]) < 0) throw new Error('Sijil ' + (i + 1) + ': hanya JPG, PNG atau PDF. 只收 JPG、PNG 或 PDF。');
    var bytes = Utilities.base64Decode(m[2]);
    if (bytes.length > 5 * 1024 * 1024) throw new Error('Sijil ' + (i + 1) + ' melebihi 5 MB. 证书超过 5 MB。');
    return { mime: m[1], bytes: bytes };
  });
}

// 建文件夹时短暂排队，避免两个人同时建出两个同名文件夹
function folders_(c, unitPendek, tahun) {
  var lock = LockService.getScriptLock();
  lock.waitLock(60000);
  try {
    var root = root_();
    var mg = c.minggu || 'TANPA MINGGU';
    // 2026-12-17：按「周次 M? → 三大领域 → 团体」分类
    var kat = KAT_BM[c.kat] || c.kat;
    return {
      lap: sub_(sub_(sub_(sub_(root, '08 LAPORAN AKTIVITI'), mg), kat), unitPendek),
      foto: sub_(sub_(sub_(sub_(root, '10 DOKUMENTASI DAN GAMBAR'), mg), kat), unitPendek),
      opr: sub_(sub_(sub_(sub_(root, '11 OPR'), mg), kat), unitPendek)
    };
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

// 同一份报告（同单位同年级同日期）同时被按两次：第二次请稍等
function sedang_(key, mula) {
  var cache = CacheService.getScriptCache();
  if (mula) {
    var lock = LockService.getScriptLock();
    lock.waitLock(30000);
    try {
      if (cache.get(key)) throw new Error('Laporan ini sedang dijana oleh pengguna lain. Sila tunggu 1 minit. 这份报告正在产生中，请等 1 分钟再看。');
      cache.put(key, '1', 300);
    } finally { try { lock.releaseLock(); } catch (x) {} }
  } else {
    cache.remove(key);
  }
}

// ------------------------------------------------------------------
//  产生报告
// ------------------------------------------------------------------
function jana_(b) {
  if (!b.token || !b.kumpulan || !b.tarikh) throw new Error('Data tidak lengkap.');
  var c = rpc_('kk_laporan_buka', { p_kumpulan: b.kumpulan, p_tarikh: b.tarikh }, b.token);
  var l = c.laporan;
  if (!l) throw new Error('Sila simpan laporan dahulu. 请先保存报告。');
  var mg = (c.minggu || '').replace(/^M/, '') || '-';
  var tahun = c.tahun || '';
  var unitPendek = c.bm.replace(/\s*\(.*\)\s*/, '').trim();
  var asas = (c.minggu || 'M-') + '_' + c.tarikh + '_' + unitPendek + '_TAHUN ' + tahun.replace(/ & /g, '-');

  var kunci = 'jana_' + c.unit + '_' + c.lapor + '_' + c.tarikh;
  sedang_(kunci, true);
  try {
    return janaIsi_(b, c, l, asas, unitPendek, tahun);
  } finally {
    sedang_(kunci, false);
  }
}

function janaIsi_(b, c, l, asas, unitPendek, tahun) {
  var F = folders_(c, unitPendek, tahun);
  var fLap = F.lap, fFoto = F.foto, fOpr = F.opr;

  // 1) 照片：4 格固定位置；这次有选的才换，其他保留之前存的（2026-12-23 QA 3：以前换 1 张会丢掉另外 3 张）
  var lama = l.foto || [], hantar = b.foto || [], fotoIds = ['', '', '', ''], blobs = [null, null, null, null];
  var tetap = hantar.length === 4 || !hantar.length;   // 旧网页（还在缓存）只送有选的照片、不足 4 格 → 照旧整组取代
  for (var i = 0; i < 4; i++) {
    var m = String(hantar[i] || '').match(/^data:(image\/\w+);base64,(.+)$/);
    if (m) {
      var f = fFoto.createFile(Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], asas + '_FOTO' + (i + 1) + '.jpg'));
      kongsi_(f); fotoIds[i] = f.getId(); blobs[i] = f.getBlob();
    } else if (tetap && lama[i]) {
      try { blobs[i] = DriveApp.getFileById(lama[i]).getBlob(); fotoIds[i] = lama[i]; }
      catch (x) { throw new Error('Gambar ' + (i + 1) + ' yang lama tidak dapat dibaca, sila pilih semula. 读不到之前的第 ' + (i + 1) + ' 张照片，请重新选那一张。'); }
    }
  }
  if (!blobs.some(Boolean)) throw new Error('Sila pilih sekurang-kurangnya 1 gambar. 请至少选 1 张照片。');

  // 2) Laporan PDF
  buang_(fLap, asas + '.pdf');
  var pdf = fLap.createFile(laporanPdf_(c, l, blobs).setName(asas + '.pdf'));
  kongsi_(pdf);

  // 3) OPR
  buang_(fOpr, 'OPR_' + asas + '.pdf');
  buang_(fOpr, 'OPR_' + asas + '.png');
  var opr = oprJana_(c, l, blobs, fOpr, 'OPR_' + asas);

  var fail = { pdf: pdf.getId(), opr_pdf: opr.pdf.getId(), opr_png: opr.png.getId(),
               folder_laporan: fLap.getId(), folder_foto: fFoto.getId(), folder_opr: fOpr.getId() };
  rpc_('kk_laporan_fail', { p_kumpulan: b.kumpulan, p_tarikh: b.tarikh, p_foto: fotoIds, p_fail: fail }, b.token);

  return {
    ok: true,
    pdf: pdf.getUrl(), opr_pdf: opr.pdf.getUrl(), opr_png: opr.png.getUrl(),
    folder_laporan: fLap.getUrl(), folder_foto: fFoto.getUrl(),
    png_data: 'data:image/png;base64,' + Utilities.base64Encode(opr.png.getBlob().getBytes()),
    nama: asas
  };
}

// ------------------------------------------------------------------
//  Senarai AJK（Mesyuarat Agung）→ PDF，格式依 2026「02 SENARAI NAMA AHLI JAWATANKUASA」
// ------------------------------------------------------------------
function janaAjk_(b) {
  if (!b.token || !b.kumpulan) throw new Error('Data tidak lengkap.');
  var c = rpc_('kk_ajk_buka', { p_kumpulan: b.kumpulan }, b.token);
  var unitPendek = c.bm.replace(/\s*\(.*\)\s*/, '').trim();
  var tajuk = c.bm + (c.tahun ? ' (TAHUN ' + c.tahun + ')' : '') + (c.no ? ' KUMPULAN ' + c.no : '');
  var nama = 'AJK 2027_' + unitPendek + (c.tahun ? '_TAHUN ' + c.tahun.replace(/ & /g, '-') : '') + (c.no ? '_KUMPULAN ' + c.no : '');

  var lock = LockService.getScriptLock();
  lock.waitLock(60000);
  var folder;
  try {
    folder = sub_(sub_(ajkRoot_(), KAT_BM[c.kat] || c.kat), unitPendek);
  } finally { try { lock.releaseLock(); } catch (x) {} }

  var byNo = {};
  (c.ahli || []).forEach(function (a) { byNo[a.no] = a; });
  var doc = DocumentApp.create('tmp ajk ' + Date.now());
  var body = doc.getBody();
  body.setMarginTop(36).setMarginBottom(36).setMarginLeft(42).setMarginRight(42);
  [['国光第二华文小学', 12], ['SJK ( C ) KUO KUANG 2', 12], ['SENARAI AHLI JAWATANKUASA 2027', 13], [tajuk, 12]].forEach(function (x, i) {
    var p = i === 0 ? body.getChild(0).asParagraph() : body.appendParagraph(x[0]);
    if (i === 0) p.setText(x[0]);   // setText 不传回段落（2026-12-18 修正）
    p.setAlignment(DocumentApp.HorizontalAlignment.CENTER).editAsText().setBold(true).setFontSize(x[1]).setFontFamily('Arial');
  });
  body.appendParagraph('');
  var g = c.penasihat || [];
  var tg = body.appendTable([['NAMA GURU PENASIHAT', g.map(function (n, i) { return (i + 1) + '. ' + n; }).join('\n')]]);
  tg.setBorderWidth(0.75);
  tg.getCell(0, 0).setWidth(150).editAsText().setBold(true).setFontSize(10).setFontFamily('Arial');
  tg.getCell(0, 1).setWidth(360).editAsText().setFontSize(10).setFontFamily('Arial');
  body.appendParagraph('');
  var rows = [['JAWATAN', 'NAMA', '姓名', 'DARJAH', 'CATATAN']];
  (c.jawatan || []).forEach(function (j) {
    var no = c.ajk[j], a = no ? byNo[no] : null;
    if (!a && /^AJK /.test(j)) return;            // 没填的 AJK 不印
    rows.push([/^AJK /.test(j) ? 'AJK ' + j.replace('AJK ', '') : j, a ? a.nama : '', a ? (a.zh || '') : '', a ? a.kelas : '', '']);
  });
  var t = body.appendTable(rows);
  t.setBorderWidth(0.75);
  var w = [100, 190, 80, 60, 80];
  for (var r = 0; r < t.getNumRows(); r++) for (var k = 0; k < 5; k++) {
    var cell = t.getCell(r, k);
    cell.setWidth(w[k]).setPaddingTop(4).setPaddingBottom(4);
    cell.editAsText().setFontSize(10).setFontFamily('Arial').setBold(r === 0 || k === 0);
  }
  body.appendParagraph('');
  body.appendParagraph('Disediakan oleh: ' + (c.oleh || '') + (c.masa ? '   (' + c.masa + ')' : '')).editAsText().setFontSize(9).setFontFamily('Arial');
  doc.saveAndClose();
  var f = DriveApp.getFileById(doc.getId());
  buang_(folder, nama + '.pdf');
  var pdf = folder.createFile(f.getAs('application/pdf').setName(nama + '.pdf'));
  kongsi_(pdf);
  f.setTrashed(true);
  rpc_('kk_ajk_pdf', { p_kumpulan: b.kumpulan, p_pdf: pdf.getId() }, b.token);
  // 2026-12-18：同时产生每位 AJK 的 Surat Penurunan Kuasa（一组一份 PDF，每人一页），放同一个文件夹
  var surat = null, senarai = [];
  (c.jawatan || []).forEach(function (j) {
    var no = c.ajk[j], a = no ? byNo[no] : null;
    if (!a) return;
    senarai.push({ 'NAMA MURID': a.nama, KELAS: a.kelas, JAWATAN: /^AJK /.test(j) ? 'AHLI JAWATANKUASA' : (SURAT_JAWATAN[j] || j),
                   UNIT: String(c.bm).toUpperCase(), KATEGORI: KAT_BM[c.kat] || '' });
  });
  var namaS = nama.replace(/^AJK 2027_/, 'SURAT AJK 2027_');
  buang_(folder, namaS + '.pdf');
  if (senarai.length) { surat = folder.createFile(suratPdf_('ajk', senarai, namaS, c.kat)); kongsi_(surat); }
  rpc_('kk_ajk_surat', { p_kumpulan: b.kumpulan, p_surat: surat ? surat.getId() : null }, b.token);
  return { ok: true, pdf: pdf.getUrl(), surat: surat ? surat.getUrl() : null, folder: folder.getUrl(), nama: nama };
}

// ------------------------------------------------------------------
//  Laporan（照旧格式）→ PDF
// ------------------------------------------------------------------
function laporanPdf_(c, l, blobs) {
  var doc = DocumentApp.create('tmp ' + Date.now());
  var body = doc.getBody();
  body.setMarginTop(36).setMarginBottom(36).setMarginLeft(42).setMarginRight(42);
  var mg = (c.minggu || '').replace(/^M/, '');
  var t = body.appendParagraph('LAPORAN AKTIVITI PERJUMPAAN MINGGU ' + mg);
  t.setHeading(DocumentApp.ParagraphHeading.NORMAL).setAlignment(DocumentApp.HorizontalAlignment.CENTER);
  t.editAsText().setBold(true).setFontSize(13).setFontFamily('Arial');
  body.appendParagraph('SJK (C) KUO KUANG 2 · UNIT KOKURIKULUM 2027').setAlignment(DocumentApp.HorizontalAlignment.CENTER)
    .editAsText().setFontSize(9).setFontFamily('Arial');

  var lg = l.langkah || [];
  var guru = (c.guru || []).slice(0, 8);
  var rows = [
    ['TARIKH', tarikhPanjang_(c.tarikh) + ' (RABU)          MASA: ' + (c.masa || '')],
    ['NAMA UNIT', c.bm],
    ['DARJAH', 'TAHUN ' + (c.tahun || '') + '          KEHADIRAN: ' + c.hadir + ' / ' + c.jumlah],
    ['GURU PETUGAS', guru.map(function (g, i) { return (i + 1) + '. ' + g; }).join('\n')],
    ['TAJUK AKTIVITI', l.tajuk],
    ['OBJEKTIF AKTIVITI', l.objektif],
    ['LANGKAH AKTIVITI', [0, 1, 2, 3].map(function (i) { return (i + 1) + '. ' + (lg[i] || ''); }).join('\n')],
    ['JENIS PIKeBM DITERAP', l.pikebm],
    ['AMALAN SIVIK DITERAP', [l.sivik_nilai, l.sivik_elemen].filter(String).join(' – ')],
    ['GAMBAR AKTIVITI', ''],
    ['GAMBAR HASIL MURID', ''],
    ['REFLEKSI / IMPAK', (l.refleksi || '') + (l.impak != null ? '\n' + l.impak + ' / ' + c.hadir + ' ahli mencapai objektif aktiviti.' : '')]
  ];
  var table = body.appendTable(rows.map(function (r) { return [r[0], String(r[1] == null ? '' : r[1])]; }));
  table.setBorderWidth(0.75);
  for (var r = 0; r < table.getNumRows(); r++) {
    var row = table.getRow(r);
    for (var k = 0; k < 2; k++) {
      var cell = row.getCell(k);
      cell.setWidth(k === 0 ? 120 : 390).setPaddingTop(4).setPaddingBottom(4).setPaddingLeft(6).setPaddingRight(6);
      cell.editAsText().setFontSize(10).setFontFamily('Arial').setBold(k === 0);
    }
  }
  // 照片：每行两张并排
  function fotoRow(r, pair) {
    var p = table.getCell(r, 1).getChild(0).asParagraph();
    pair.forEach(function (b, i) {
      if (!b) return;
      if (i) p.appendText('  ');
      var img = p.appendInlineImage(b.copyBlob());
      var w = 180, h = Math.round(img.getHeight() * w / img.getWidth());
      if (h > 150) { w = Math.round(w * 150 / h); h = 150; }
      img.setWidth(w).setHeight(h);
    });
  }
  fotoRow(9, [blobs[0], blobs[1]]);
  fotoRow(10, [blobs[2] || blobs[0], blobs[3] || blobs[1]]);

  body.appendParagraph('');
  body.appendParagraph('DISEDIAKAN OLEH').editAsText().setBold(true).setFontSize(10);
  body.appendParagraph('\n\n____________________').editAsText().setFontSize(10);
  body.appendParagraph('(' + (l.oleh_nama || c.saya || '') + ')').editAsText().setFontSize(10);
  body.appendParagraph('GURU PENASIHAT').editAsText().setFontSize(10);
  body.appendParagraph(c.bm).editAsText().setFontSize(10);
  var first = body.getChild(0);
  if (first.getType() === DocumentApp.ElementType.PARAGRAPH && first.asParagraph().getText() === '') body.removeChild(first);
  doc.saveAndClose();
  var f = DriveApp.getFileById(doc.getId());
  var pdf = f.getAs('application/pdf');
  f.setTrashed(true);
  return pdf;
}

// ------------------------------------------------------------------
//  OPR：复制单位模板 → 换文字和照片 → PDF + PNG
// ------------------------------------------------------------------
function oprJana_(c, l, blobs, folder, nama) {
  var tpl = OPR_TPL[c.unit];
  if (!tpl) throw new Error('Tiada templat OPR untuk ' + c.unit);
  var copy = DriveApp.getFileById(tpl).makeCopy('tmp ' + nama, folder);
  var pres = SlidesApp.openById(copy.getId());
  pres.replaceAllText('{{MINGGU}}', (c.minggu || '').replace(/^M/, ''));
  pres.replaceAllText('{{TARIKH}}', tarikhPanjang_(c.tarikh));
  pres.replaceAllText('{{TAHUN}}', c.tahun || '');
  pres.replaceAllText('{{TAJUK}}', (l.tajuk || '').toUpperCase());
  var slide = pres.getSlides()[0];
  slide.getImages().forEach(function (img) {
    var m = String(img.getDescription() || '').match(/^FOTO(\d)$/);
    if (!m) return;
    var ada = blobs.filter(Boolean), b = blobs[+m[1] - 1] || ada[(+m[1] - 1) % ada.length];
    img.replace(b.copyBlob(), true);   // true = 裁切填满原本的框
  });
  pres.saveAndClose();
  var pdf = folder.createFile(copy.getAs('application/pdf').setName(nama + '.pdf'));
  var png = UrlFetchApp.fetch('https://docs.google.com/presentation/d/' + copy.getId() + '/export/png',
    { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } }).getBlob().setName(nama + '.png');
  var pngF = folder.createFile(png);
  kongsi_(pdf); kongsi_(pngF);
  copy.setTrashed(true);
  return { pdf: pdf, png: pngF };
}

// ------------------------------------------------------------------
//  Rancangan Tahunan：某单位某周的活动和 PIKeBM（不用登入，内容不敏感）
// ------------------------------------------------------------------
function rancangan_(unit, minggu) {
  var tab = RT_TAB[unit];
  if (!tab || !minggu) return { ok: false };
  var sh = SpreadsheetApp.openById(RT_SHEET).getSheetByName(tab);
  if (!sh) return { ok: false };
  var v = sh.getRange(5, 1, Math.max(sh.getLastRow() - 4, 1), 5).getDisplayValues();
  for (var i = 0; i < v.length; i++) {
    if (String(v[i][0]).trim() === minggu) return { ok: true, aktiviti: v[i][2], pikebm: v[i][3], catatan: v[i][4] };
  }
  return { ok: true, aktiviti: '', pikebm: '', catatan: '' };
}

// ------------------------------------------------------------------
//  小工具
// ------------------------------------------------------------------
function rpc_(fn, args, token) {
  var r = UrlFetchApp.fetch(SB_URL + '/rest/v1/rpc/' + fn, {
    method: 'post', contentType: 'application/json', payload: JSON.stringify(args), muteHttpExceptions: true,
    headers: { apikey: SB_KEY, Authorization: 'Bearer ' + token }
  });
  var txt = r.getContentText();
  if (r.getResponseCode() >= 300) {
    var msg = txt; try { msg = JSON.parse(txt).message || txt; } catch (x) {}
    if (r.getResponseCode() === 401) msg = 'Sesi log masuk tamat. Sila log masuk semula. 登入已过期，请重新登入。';
    var err = new Error(msg); err.kod = r.getResponseCode(); throw err;
  }
  return txt ? JSON.parse(txt) : null;   // 回传 void 的函数（如 kk_ajk_pdf）是空白内容
}

function root_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('ROOT');
  if (id) { try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (x) {} }
  var it = DriveApp.getRootFolder().getFoldersByName(ROOT_NAME);
  var root = it.hasNext() ? it.next() : DriveApp.getRootFolder().createFolder(ROOT_NAME);
  kongsi_(root);
  props.setProperty('ROOT', root.getId());
  return root;
}

// AJK 名单另开文件夹（不放在 Laporan 里）：放在 KK2 › 03 兼修课程 KOKURIKULUM › 2027
var AJK_PARENT = '1FVJz7EtYVFKIpB05m87YGUaArMCy7JTv';
var AJK_NAME = '02 SENARAI NAMA AHLI JAWATANKUASA 2027 (SISTEM)';
function ajkRoot_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('ROOT_AJK');
  if (id) { try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (x) {} }
  var parent;
  try { parent = DriveApp.getFolderById(AJK_PARENT); } catch (x) { parent = DriveApp.getRootFolder(); }
  var it = parent.getFoldersByName(AJK_NAME);
  var root = it.hasNext() ? it.next() : parent.createFolder(AJK_NAME);
  kongsi_(root);
  props.setProperty('ROOT_AJK', root.getId());
  return root;
}

function sub_(parent, name) {
  var it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

function buang_(folder, name) {   // 重新提交时，旧的同名档案移到垃圾桶
  var it = folder.getFilesByName(name);
  while (it.hasNext()) it.next().setTrashed(true);
}

function kongsi_(f) {   // 同一个 moe-dl 网域的老师有连结就能看
  try { f.setSharing(DriveApp.Access.DOMAIN_WITH_LINK, DriveApp.Permission.VIEW); } catch (x) {}
}

function tarikhPanjang_(iso) {
  var p = String(iso).split('-');
  return (+p[2]) + ' ' + BULAN[+p[1] - 1] + ' ' + p[0];
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// 部署前先在编辑器运行一次这个，让 Google 要求授权（Drive、Docs、Slides、Sheets、外部连线）
function uji() {
  Logger.log(root_().getUrl());
  Logger.log(JSON.stringify(rancangan_('U1', 'M2')));
  Logger.log(DriveApp.getFileById(OPR_TPL.U1).getName());
}

// ==================================================================
//  校外比赛 2027（2026-12-18）：任何人都可以填（不用登入），要上载证书
//  → Drive「07 PERTANDINGAN LUAR 2027 (SISTEM)」/ 资料 Sheet + SIJIL/月份/
//  周会颁奖名单：?api=pt&dari=YYYY-MM-DD&hingga=YYYY-MM-DD（按提交日期）
//  每月课外活动组杰出学生：?api=pt&bulan=YYYY-MM（按比赛日期；只算 KPM/BJSK 认可的比赛；分数照 2027《国光二校课外活动卓越奖评分制度》比赛成绩(60)+参与程度(20)）
// ==================================================================
var PT_NAME = '07 PERTANDINGAN LUAR 2027 (SISTEM)';
var PT_PERINGKAT = ['Antarabangsa 国际赛', 'Kebangsaan 全国赛', 'Negeri 州级赛', 'Daerah 县级赛', 'Zon 区级赛', 'Sekolah 校级'];
var PT_PENCAPAIAN = ['Johan 冠军', 'Naib Johan 亚军', 'Ketiga 季军', 'Keempat 第四', 'Kelima 第五', 'Cemerlang / Saguhati 特优/安慰',
                     'Pingat Emas 金奖', 'Pingat Perak 银奖', 'Pingat Gangsa 铜奖', 'Penyertaan 参与'];
// 2027《国光二校课外活动卓越奖评分制度》比赛成绩（列：冠 亚 季 四 五 特优/安慰 金 银 铜）；区级 2027 新增；校级没有成绩分
var PT_CAPAI = [[35, 30, 25, 15, 10, 8, 15, 10, 5], [25, 22, 18, 10, 7, 6, 10, 7, 4], [15, 12, 10, 7, 5, 4, 7, 5, 3], [8, 6, 4, 3, 2, 1, 4, 3, 2], [5, 4, 3, 2, 1, 1, 3, 2, 1], []];
// 参与程度：每项参与 国际 5、全国 4、州 3、县 2、区 1.5、校 1
var PT_SERTAI = [5, 4, 3, 2, 1.5, 1];
var PT_HEAD = ['ID', 'Dihantar', 'Pertandingan', 'Peringkat', 'Tarikh', 'Penganjur', 'Tempat', 'Jenis', 'Acara', 'Nama', 'Kelas',
               'Pencapaian', 'Mata', 'KPM/BJSK', 'Guru pengiring', 'Diisi oleh', 'Sijil', 'Anugerah Khas', 'Kunci (hash)'];
var PT_EMEL = 'Emel pengisi';   // 2026-12-20：登入老师的 email（加在最后一栏；旧栏位置不变）

function ptMata_(peringkat, pencapaian) {   // 成绩分（个人/团体相同）
  var a = PT_PERINGKAT.indexOf(peringkat), b = PT_PENCAPAIAN.indexOf(pencapaian);
  return a < 0 || b < 0 ? 0 : (PT_CAPAI[a][b] || 0);
}
function ptSertai_(peringkat) { var a = PT_PERINGKAT.indexOf(peringkat); return a < 0 ? 0 : PT_SERTAI[a]; }

function ptRoot_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('ROOT_PT');
  if (id) { try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (x) {} }
  var parent;
  try { parent = DriveApp.getFolderById(AJK_PARENT); } catch (x) { parent = DriveApp.getRootFolder(); }
  var it = parent.getFoldersByName(PT_NAME);
  var root = it.hasNext() ? it.next() : parent.createFolder(PT_NAME);
  kongsi_(root);
  props.setProperty('ROOT_PT', root.getId());
  return root;
}

function ptSheet_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('PT_SHEET');
  if (id) { try { var ss = SpreadsheetApp.openById(id); return ss.getSheets()[0]; } catch (x) {} }
  var ss = SpreadsheetApp.create('DATA PERTANDINGAN LUAR 2027');
  DriveApp.getFileById(ss.getId()).moveTo(ptRoot_());
  var sh = ss.getSheets()[0];
  sh.setName('Pertandingan');
  sh.getRange(1, 1, 1, PT_HEAD.length).setValues([PT_HEAD]).setFontWeight('bold');
  sh.setFrozenRows(1);
  props.setProperty('PT_SHEET', ss.getId());
  return sh;
}

function ptHantar_(b) {
  var saya = tugasBoleh_(b.token);   // 提交者 = 登入的老师（不用再打名字）
  b.saya = saya;
  b.oleh = saya.nama || saya.email; b.emel = saya.email;
  if (b.rekod === 'guru' || b.rekod === 'sekolah') return ptHantarLain_(b);
  function t(x, n) { return String(x == null ? '' : x).trim().slice(0, n || 200); }
  var nama = t(b.pertandingan), tarikh = t(b.tarikh, 10), per = t(b.peringkat), jenis = b.jenisP === 'Berpasukan' ? 'Berpasukan' : 'Individu';
  var murid = (b.murid || []).map(function (m) { return { nama: t(m.nama, 120).toUpperCase(), kelas: t(m.kelas, 10).toUpperCase(), pen: t(m.pencapaian), aw: t(m.anugerah, 120), ac: t(m.acara, 150), sj: parseInt(m.sijil, 10) || 0 }; })
    .filter(function (m) { return m.nama && m.kelas; }).slice(0, 60);
  if (!nama) throw new Error('Sila isi nama pertandingan. 请填写比赛名称。');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tarikh)) throw new Error('Tarikh tidak sah. 日期不正确。');
  if (PT_PERINGKAT.indexOf(per) < 0) throw new Error('Sila pilih peringkat. 请选择比赛级别。');
  if (!murid.length) throw new Error('Sila isi sekurang-kurangnya seorang murid. 请至少填一位学生。');
  murid.forEach(function (m) { if (PT_PENCAPAIAN.indexOf(m.pen) < 0) throw new Error('Sila pilih pencapaian untuk ' + m.nama + '. 请选择名次。'); });
  var fail = ptSemakFail_(b.sijil);
  hadKadar_('pt_' + b.saya.email, 30, 600);   // 每位老师 10 分钟 30 次；资料检查通过才算

  var id = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyMMddHHmmss') + '-' + Math.floor(Math.random() * 900 + 100);
  var folder = sub_(sub_(ptRoot_(), jenis === 'Berpasukan' ? 'SIJIL SEKOLAH' : 'SIJIL MURID'), tarikh.slice(0, 7));   // 团体成绩 = 学校成绩（S@KS）
  if (jenis === 'Berpasukan')   // 团体赛：每次提交另开一个文件夹「PASUKAN 比赛 · 项目」（2026-12-18 用户要求）
    folder = folder.createFolder(('PASUKAN ' + nama + (t(b.acara) ? ' · ' + t(b.acara) : '') + ' (' + tarikh + ')').replace(/[\\/:*?"<>|]/g, ' ').slice(0, 120));
  var kunci = Utilities.getUuid();
  var dipakai = {};
  var pautan = fail.map(function (f, i) {
    var ext = f.mime === 'application/pdf' ? '.pdf' : f.mime === 'image/png' ? '.png' : '.jpg';
    var milik = murid.filter(function (x) { return x.sj === i + 1; });   // 这张证书是哪几位学生的
    if (!milik.length) milik = fail.length === 1 ? murid : murid.filter(function (x) { return !x.sj; });
    var siapa = ptSenaraiNama_((milik.length ? milik : murid).map(function (x) { return x.nama; }));
    var file = folder.createFile(Utilities.newBlob(f.bytes, f.mime, ptNamaFail_(nama, siapa, tarikh, dipakai) + ext));
    return file.getUrl();
  });

  var masa = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');
  var rows = murid.map(function (m) {
    return [id, masa, nama, per, tarikh, t(b.penganjur), t(b.tempat), jenis, m.ac || t(b.acara, 150), m.nama, m.kelas, m.pen,
            ptMata_(per, m.pen), b.diiktiraf === 'Ya' ? 'Ya' : (b.diiktiraf === 'Tidak' ? 'Tidak' : 'Tidak pasti'),
            t(b.guru), t(b.oleh), (m.sj && pautan[m.sj - 1]) ? pautan[m.sj - 1] : pautan.join('\n'), m.aw, ptHash_(kunci), t(b.emel)];   // 每人一张证书时只放他的那一张
  });
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = ptSheet_();
    if (!sh.getRange(1, PT_HEAD.length + 1).getValue()) sh.getRange(1, 1, 1, PT_HEAD.length + 1).setValues([PT_HEAD.concat(PT_EMEL)]).setFontWeight('bold');
    sh.getRange(sh.getLastRow() + 1, 1, rows.length, PT_HEAD.length + 1).setNumberFormat('@').setValues(rows);
  } finally { lepasSheet_(lock); }
  CacheService.getScriptCache().remove('pt');
  return { ok: true, id: id, bil: rows.length, kunci: kunci, perhimpunan: ptPerhimpunanUntuk_(new Date()), tutup: ptTutup_(new Date()) };
}

// 这份成绩在哪一次周会颁发：星期五（含）前提交 → 下一个星期一；星期六、日提交 → 再下一个星期一
function ptPerhimpunanUntuk_(d) {
  var tz = 'Asia/Kuala_Lumpur', dow = +Utilities.formatDate(d, tz, 'u') % 7;   // 0 = 星期日
  var tambah = dow === 6 ? 9 : dow === 0 ? 8 : (8 - dow);
  return Utilities.formatDate(new Date(d.getTime() + tambah * 864e5), tz, 'yyyy-MM-dd');
}

// ---------- 证书文字识别（Google Drive OCR，资料留在学校帐号，不用 AI、不收费）----------
// 上载证书照片/PDF → 暂存成 Google 文档（Drive 自动识别文字）→ 读出文字 → 立刻永久删除暂存文件。
// 只传回文字；网页再用文字对照学生名单、找名次/级别/日期，老师检查后才提交。
function ptOcr_(b) {
  var saya = tugasBoleh_(b.token);
  hadKadar_('ptocr_' + saya.email, 300, 600);   // 每位老师
  var m = String(b.data || '').match(/^data:([^;]+);base64,(.+)$/);
  if (!m || !/^(image\/(jpeg|png)|application\/pdf)$/.test(m[1])) throw new Error('Fail tidak disokong. 只能读取图片或 PDF。');
  var bytes = Utilities.base64Decode(m[2]);
  if (bytes.length > 4.5 * 1024 * 1024) throw new Error('Fail terlalu besar. 文件太大。');
  var token = ScriptApp.getOAuthToken(), bd = 'kkocr' + Date.now();
  var meta = JSON.stringify({ name: 'tmp OCR ' + Date.now(), mimeType: 'application/vnd.google-apps.document' });
  var payload = Utilities.newBlob('--' + bd + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + meta + '\r\n--' + bd + '\r\nContent-Type: ' + m[1] + '\r\n\r\n').getBytes()
    .concat(bytes).concat(Utilities.newBlob('\r\n--' + bd + '--').getBytes());
  var r = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', {
    method: 'post', contentType: 'multipart/related; boundary=' + bd, payload: payload, muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + token }
  });
  if (r.getResponseCode() >= 300) throw new Error('OCR gagal 识别失败：' + r.getContentText().slice(0, 200));
  var id = JSON.parse(r.getContentText()).id, teks = '';
  try { teks = DocumentApp.openById(id).getBody().getText(); }
  finally {
    UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + id, { method: 'delete', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + token } });
  }
  return { ok: true, teks: teks.slice(0, 20000) };
}

// ---------- 教师成绩 / 学校成绩（S@KS 年尾用）----------
var PT_LAIN_HEAD = ['ID', 'Dihantar', 'Jenis', 'Kategori', 'Program / Pertandingan', 'Peringkat', 'Tarikh', 'Penganjur',
                    'Nama Guru / Unit', 'Pencapaian / Peranan', 'Diiktiraf', 'Diisi oleh', 'Sijil', 'Kunci (hash)'];
var PT_KAT_GURU = ['Pertandingan 参赛得奖', 'Hakim / Penilai / Pengacara / Penceramah 裁判·评审·主持·讲师', 'Kursus / Kejurulatihan 教练·领导课程'];
function ptSheetLain_() {
  var ss = ptSheet_().getParent(), sh = ss.getSheetByName('Guru & Sekolah');
  if (!sh) {
    sh = ss.insertSheet('Guru & Sekolah');
    sh.getRange(1, 1, 1, PT_LAIN_HEAD.length).setValues([PT_LAIN_HEAD]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}
function ptHantarLain_(b) {
  function t(x, n) { return String(x == null ? '' : x).trim().slice(0, n || 200); }
  var guru = b.rekod === 'guru', nama = t(b.pertandingan), tarikh = t(b.tarikh, 10), per = t(b.peringkat);
  var siapa = t(b.siapa, 300), capai = t(b.pencapaian, 200), kat = guru ? t(b.kategori) : 'Pencapaian Sekolah';
  if (!nama) throw new Error('Sila isi nama program / pertandingan. 请填写活动或比赛名称。');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tarikh)) throw new Error('Tarikh tidak sah. 日期不正确。');
  if (PT_PERINGKAT.indexOf(per) < 0) throw new Error('Sila pilih peringkat. 请选择级别。');
  if (guru && PT_KAT_GURU.indexOf(kat) < 0) throw new Error('Sila pilih kategori. 请选择类别。');
  if (!siapa) throw new Error(guru ? 'Sila isi nama guru. 请填写老师姓名。' : 'Sila isi unit / pasukan. 请填写单位或队伍。');
  if (!capai) throw new Error('Sila isi pencapaian / peranan. 请填写成绩或职务。');
  var fail = ptSemakFail_(b.sijil);
  hadKadar_('pt_' + b.saya.email, 30, 600);
  var id = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyMMddHHmmss') + '-' + Math.floor(Math.random() * 900 + 100);
  var folder = sub_(sub_(ptRoot_(), guru ? 'SIJIL GURU' : 'SIJIL SEKOLAH'), tarikh.slice(0, 7));
  var kunci = Utilities.getUuid();
  var dipakai = {}, siapaFail = ptSenaraiNama_(siapa.split(/\s*[,，、\n]\s*/).filter(String));
  var pautan = fail.map(function (f) {
    var ext = f.mime === 'application/pdf' ? '.pdf' : f.mime === 'image/png' ? '.png' : '.jpg';
    return folder.createFile(Utilities.newBlob(f.bytes, f.mime, ptNamaFail_(nama, siapaFail, tarikh, dipakai) + ext)).getUrl();
  }).join('\n');
  var row = [id, Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), guru ? 'Guru' : 'Sekolah', kat, nama, per, tarikh,
             t(b.penganjur), siapa, capai, b.diiktiraf === 'Ya' ? 'Ya' : (b.diiktiraf === 'Tidak' ? 'Tidak' : 'Tidak pasti'), t(b.oleh), pautan, ptHash_(kunci), t(b.emel)];
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = ptSheetLain_();
    if (!sh.getRange(1, PT_LAIN_HEAD.length + 1).getValue()) sh.getRange(1, 1, 1, PT_LAIN_HEAD.length + 1).setValues([PT_LAIN_HEAD.concat(PT_EMEL)]).setFontWeight('bold');
    sh.getRange(sh.getLastRow() + 1, 1, 1, row.length).setNumberFormat('@').setValues([row]);
  } finally { lepasSheet_(lock); }
  CacheService.getScriptCache().remove('ptl');
  return { ok: true, id: id, bil: 1, kunci: kunci, tutup: ptTutup_(new Date()) };
}

// 证书文件名：比赛名称_学生名字_日期（2026-12-18 用户要求）。多位学生：最多列 3 个名字 + 「dll (N orang)」
function ptNamaFail_(pertandingan, nama, tarikh, dipakai) {
  var b = (pertandingan.slice(0, 80) + '_' + nama + '_' + tarikh).replace(/[\\/:*?"<>|\n]/g, ' ').replace(/\s+/g, ' ').trim(), n = b, i = 2;
  while (dipakai[n]) n = b + ' (' + (i++) + ')';
  dipakai[n] = 1; return n;
}
function ptSenaraiNama_(l) { return l.length <= 3 ? l.join(', ') : l.slice(0, 3).join(', ') + ' dll (' + l.length + ' orang)'; }

// ---------- 删除填错的记录（2026-12-18 用户定）----------
// 填写人：同一浏览器（提交时拿到的 kunci），在「这份成绩的周会前星期五 23:59」前可删除。
// 管理员（点名系统 kk_admin()：GPK KK、Penyelaras、SU、行政）：随时可删除，用 Supabase 登入 token。
// 整笔记录（同一 ID 的所有学生）删除；证书文件移到 Drive 垃圾桶（30 天内可还原）；记在分页「Log Padam」。
function ptHash_(k) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(k)).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}
function ptTutup_(d) {   // 填写人可自己删除的期限：周会前的星期五 23:59
  return ptPerhimpunanUntuk_(d).replace(/^(\d+)-(\d+)-(\d+)$/, function (a, y, m, dd) {
    var x = new Date(+y, +m - 1, +dd - 3, 12); return Utilities.formatDate(x, 'Asia/Kuala_Lumpur', 'yyyy-MM-dd'); }) + ' 23:59';
}
function ptPadam_(b) {
  var id = String(b.id || '').trim();
  if (!/^\d{12}-\d{3}$/.test(id)) throw new Error('ID tidak sah. 记录编号不正确。');
  var saya = tugasBoleh_(b.token), admin = saya.admin && b.admin !== false;   // 2026-12-20：要登入；管理员随时可删
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var ss = ptSheet_().getParent(), cari = [[ptSheet_(), PT_HEAD, 16, 2], [ptSheetLain_(), PT_LAIN_HEAD, 12, 4]], jumpa = null;   // hash 栏 = HEAD 最后一栏，email = 再下一栏
    cari.forEach(function (c) {
      if (jumpa) return;
      var v = c[0].getDataRange().getDisplayValues(), baris = [];
      for (var r = 1; r < v.length; r++) if (v[r][0] === id) baris.push(r + 1);
      if (baris.length) jumpa = { sh: c[0], v: v, baris: baris, kol: c[1].length - 1, sijil: c[2], tajuk: c[3] };
    });
    if (!jumpa) throw new Error('Rekod tidak dijumpai (mungkin sudah dipadam). 找不到这笔记录（可能已删除）。');
    var r0 = jumpa.v[jumpa.baris[0] - 1];
    if (!admin) {
      var milikSaya = (r0[jumpa.kol + 1] && String(r0[jumpa.kol + 1]).toLowerCase() === saya.email) || (b.kunci && r0[jumpa.kol] === ptHash_(b.kunci));
      if (!milikSaya) throw new Error('Tiada kebenaran. 只能删除自己提交的记录。');
      var dh = String(r0[1]).match(/^(\d+)-(\d+)-(\d+)/), tutup = ptTutup_(new Date(+dh[1], +dh[2] - 1, +dh[3], 12));
      if (Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm') > tutup)
        throw new Error('Tempoh padam sudah tamat (' + tutup + '). 已过截止时间，请联络 GPK KK / Penyelaras 删除。');
    }
    var fail = {};
    jumpa.baris.forEach(function (r) { String(jumpa.v[r - 1][jumpa.sijil] || '').replace(/\/d\/([\w-]{20,})/g, function (a, x) { fail[x] = 1; }); });
    var bil = 0;
    Object.keys(fail).forEach(function (x) {
      try { var f = DriveApp.getFileById(x), par = f.getParents(); f.setTrashed(true); bil++;
        if (par.hasNext()) { var p = par.next(); if (/^PASUKAN /.test(p.getName()) && !p.searchFiles('trashed = false').hasNext()) p.setTrashed(true); } } catch (e) {}
    });
    var nama = jumpa.baris.map(function (r) { return jumpa.v[r - 1][jumpa.sh === cari[0][0] ? 9 : 8]; }).join(', ');
    jumpa.baris.slice().reverse().forEach(function (r) { jumpa.sh.deleteRow(r); });
    var log = ss.getSheetByName('Log Padam') || ss.insertSheet('Log Padam');
    if (!log.getRange(1, 1).getValue()) log.getRange(1, 1, 1, 7).setValues([['Masa', 'ID', 'Pertandingan', 'Nama', 'Diisi oleh', 'Dipadam oleh', 'Sijil ke tong sampah']]).setFontWeight('bold');
    log.appendRow([Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), id, r0[jumpa.tajuk], nama,
                   r0[jumpa.sh === cari[0][0] ? 15 : 11], (admin ? 'Pentadbir 管理员 · ' : 'Pengisi 填写人 · ') + saya.email, bil]);
  } finally { lepasSheet_(lock); }
  CacheService.getScriptCache().removeAll(['pt', 'ptl']);
  return { ok: true, id: id };
}
// 我提交的记录（2026-12-20）：登入老师在截止前还可以删除的记录（取代浏览器里的 kunci 清单）
function ptSaya_(b) {
  var saya = tugasBoleh_(b.token), kini = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), by = {}, ord = [];
  [[ptSheet_(), PT_HEAD.length, 2, 9], [ptSheetLain_(), PT_LAIN_HEAD.length, 4, 8]].forEach(function (c) {
    var v = c[0].getDataRange().getDisplayValues();
    for (var r = 1; r < v.length; r++) {
      if (!v[r][0] || String(v[r][c[1]] || '').toLowerCase() !== saya.email) continue;
      var dh = String(v[r][1]).match(/^(\d+)-(\d+)-(\d+)/); if (!dh) continue;
      var tutup = ptTutup_(new Date(+dh[1], +dh[2] - 1, +dh[3], 12));
      if (kini > tutup) continue;
      var o = by[v[r][0]];
      if (!o) { o = by[v[r][0]] = { id: v[r][0], masa: v[r][1], tajuk: v[r][c[2]], siapa: [], tutup: tutup }; ord.push(v[r][0]); }
      o.siapa.push(v[r][c[3]]);
    }
  });
  return { ok: true, senarai: ord.map(function (k) { var o = by[k]; o.siapa = ptSenaraiNama_(o.siapa); return o; }).reverse() };
}
function ptLain_() {
  var c = CacheService.getScriptCache().get('ptl');
  if (c) return JSON.parse(c);
  var v = ptSheetLain_().getDataRange().getDisplayValues();
  var out = v.slice(1).filter(function (r) { return r[0]; }).map(function (r) {
    return { id: r[0], dihantar: r[1], jenis: r[2], kategori: r[3], pertandingan: r[4], peringkat: r[5], tarikh: r[6], penganjur: r[7],
             siapa: r[8], pencapaian: r[9], iktiraf: r[10] };
  });
  try { CacheService.getScriptCache().put('ptl', JSON.stringify(out), 120); } catch (x) {}
  return out;
}

function ptSemua_() {
  var c = CacheService.getScriptCache().get('pt');
  if (c) return JSON.parse(c);
  var v = ptSheet_().getDataRange().getDisplayValues();
  var out = v.slice(1).filter(function (r) { return r[0]; }).map(function (r) {
    return { id: r[0], dihantar: r[1], pertandingan: r[2], peringkat: r[3], tarikh: r[4], penganjur: r[5], tempat: r[6], jenis: r[7],
             acara: r[8], nama: r[9], kelas: r[10], pencapaian: r[11], mata: +r[12] || 0, iktiraf: r[13], guru: r[14], anugerah: r[17] || '' };
  });
  try { CacheService.getScriptCache().put('pt', JSON.stringify(out), 120); } catch (x) {}
  return out;
}

// 公开读取：不传回证书链接和「填写者」
function ptBaca_(p) {
  var all = ptSemua_();
  if (p.saks) {   // S@KS 年尾：某年全部学生 / 教师 / 学校成绩（不传证书链接）
    var th = String(p.saks).slice(0, 4), lain = ptLain_();
    return { ok: true, tahun: th, murid: all.filter(function (r) { return r.tarikh.slice(0, 4) === th; }),
             lain: lain.filter(function (r) { return r.tarikh.slice(0, 4) === th; }),
             pautan: { sheet: ptSheet_().getParent().getUrl(), folder: ptRoot_().getUrl() } };
  }
  if (p.bulan) {
    var bl = String(p.bulan).slice(0, 7), by = {};
    all.filter(function (r) { return r.tarikh.slice(0, 7) === bl; }).forEach(function (r) {
      var k = r.nama + '|' + r.kelas, o = by[k] || (by[k] = { nama: r.nama, kelas: r.kelas, capai: 0, sertai: 0, mata: 0, tertinggi: 0, anugerah: [], rekod: [] });
      var kira = r.iktiraf === 'Ya', c = ptMata_(r.peringkat, r.pencapaian), s = ptSertai_(r.peringkat);
      if (kira) { o.capai += c; o.sertai += s; o.tertinggi = Math.max(o.tertinggi, c); if (r.anugerah) o.anugerah.push(r.anugerah); }
      o.rekod.push({ pertandingan: r.pertandingan, peringkat: r.peringkat, pencapaian: r.pencapaian, jenis: r.jenis, capai: c, sertai: s, kira: kira, tarikh: r.tarikh, anugerah: r.anugerah });
    });
    var l = Object.keys(by).map(function (k) {   // 成绩最高 60、参与最高 20
      var o = by[k]; o.capai = Math.min(60, o.capai); o.sertai = Math.min(20, o.sertai); o.mata = o.capai + o.sertai; return o;
    // 同分：① 单项成绩最高者 ② 特别奖（Anugerah Khas）较多者 ③ 仍同分 → 评审委员会决定
    }).sort(function (a, b) { return b.mata - a.mata || b.tertinggi - a.tertinggi || b.anugerah.length - a.anugerah.length || a.nama.localeCompare(b.nama); });
    return { ok: true, bulan: bl, senarai: l };
  }
  var dari = String(p.dari || '0000'), hingga = String(p.hingga || '9999');
  return { ok: true, senarai: all.filter(function (r) { var d = r.dihantar.slice(0, 10); return d >= dari && d <= hingga; }) };
}

// 部署前在编辑器运行一次：建好文件夹和 Sheet
function ujiPt() { Logger.log(ptSheet_().getParent().getUrl()); }

// ==================================================================
//  2027 Surat Penurunan Kuasa（2026-12-18 用户要求）
//  模板在用户 Drive 文件夹 1uxLamQcIzrEVF0lWMozmkA1ncCiY8uFI（拥有者 g-64010786）
//  · 成立信 Permohonan Penubuhan：每个团体一份（申请人 = 主任）
//  · 委任信 Lantikan Guru Penasihat：每位老师 × 团体一份
//    → 2027 ›「08 SURAT PENUBUHAN & LANTIKAN GURU 2027 (SISTEM)」/01 PERMOHONAN PENUBUHAN | 02 LANTIKAN GURU PENASIHAT/单位/
//    管理员用 POST jenis 'surat'（token + unit）一个团体一个团体产生；Semak Tugas「Pengurusan Guru」GET ?api=surat 列出下载
//  · AJK 学生信：janaAjk_ 产生 AJK 名单 PDF 时一起产生（一组一份，多页），放在同一个文件夹
//  日期（用户定）：委任信 4/1/2027（生效 4/1–31/12/2027）；成立信 4/1/2027、13/1/2027 成立、编号 SJKCKK2.600-3/1/1(2)；
//                  AJK 信 27/1/2027（生效 27/1–31/12/2027）；制服团体 17/2/2027（生效 17/2–31/12/2027，用户 2026-12-31）
// ==================================================================
var SURAT_NAME = '08 SURAT PENUBUHAN & LANTIKAN GURU 2027 (SISTEM)';
var SURAT_T = { penubuhan: '1j22o0dz7gS5133H5AO4BfO-xqKOfi2_MJeLMi0Qkjzs', guru: '1V9oXaJPf829NcUa2ASoC3pjW6_VwTToD5oNbBw7QZyE',
                ajk: '11L87ERVZMqCxKo4A0h5JCBnLLw0FDe8vcZ_5G_4YP2c' };
var SURAT_GANTI = {   // 模板里写死的旧日期 → 2027（正则）
  penubuhan: [['17\\s+FEB\\s+2025', '4 JANUARI 2027'], ['20\\s+Februari\\s+2025', '13 Januari 2027'], ['<<NO RUJUKAN>>\\s+', '<<NO RUJUKAN>>'],
              ['^\\s+Rujukan Kami:', '\t\t\t\t\tRujukan Kami:']],   // 编号较长：少一个 tab 才不会断行
  guru: [['19\\s+JANUARI\\s+2026', '4 JANUARI 2027'], ['20\\s+JANUARI\\s+2026', '4 JANUARI 2027'], ['31\\s+DISEMBER\\s+2026', '31 DISEMBER 2027']],
  ajk: [['28\\s+JANUARI\\s+2026', '27 JANUARI 2027'], ['1\\s+Februari\\s+2026', '27 Januari 2027'], ['31\\s+Disember\\s+2026', '31 Disember 2027'],
        ['BADAN BERUNIFORM/\\s*KELAB PERSATUAN/\\s*SUKAN PERMAINAN', '<<KATEGORI>>']]
};
// 制服团体第一次活动是 17/2/2027，那天才选 AJK → 信和生效日期都用 17/2
var SURAT_TARIKH_AJK = { '制服团体': { '27 JANUARI 2027': '17 FEBRUARI 2027', '27 Januari 2027': '17 Februari 2027' } };
function suratGanti_(jenis, kat) {
  var t = (jenis === 'ajk' && SURAT_TARIKH_AJK[kat]) || {};
  return SURAT_GANTI[jenis].map(function (g) { return [g[0], t[g[1]] || g[1]]; });
}
var SURAT_SENARAI_MULA = { ajk: 3 };   // AJK 模板第 3 段是自动编号（从 3 开始）
var SURAT_JAWATAN = { 'N. PENGERUSI': 'NAIB PENGERUSI', 'P. SETIAUSAHA': 'PENOLONG SETIAUSAHA', 'P. BENDAHARI': 'PENOLONG BENDAHARI' };

function suratRoot_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('ROOT_SURAT');
  if (id) { try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (x) {} }
  var parent;
  try { parent = DriveApp.getFolderById(AJK_PARENT); } catch (x) { parent = DriveApp.getRootFolder(); }
  var it = parent.getFoldersByName(SURAT_NAME);
  var root = it.hasNext() ? it.next() : parent.createFolder(SURAT_NAME);
  kongsi_(root);
  props.setProperty('ROOT_SURAT', root.getId());
  return root;
}

// 用模板产生 PDF：senarai 每一项 = 一页信（{占位名: 值}），多项接在同一份 PDF
function suratPdf_(jenis, senarai, nama, kat) {
  var tmp = DriveApp.getFileById(SURAT_T[jenis]).makeCopy('tmp surat ' + Date.now());
  try {
    var doc = DocumentApp.openById(tmp.getId()), body = doc.getBody();
    suratGanti_(jenis, kat).forEach(function (g) { body.replaceText(g[0], g[1]); });
    var asal = [];
    for (var i = 0; i < body.getNumChildren(); i++) asal.push(body.getChild(i).copy());
    var T = DocumentApp.ElementType;
    senarai.forEach(function (m, n) {
      if (n) {
        body.appendPageBreak();
        var noSenarai = SURAT_SENARAI_MULA[jenis] || 1;
        asal.forEach(function (e) {
          var c = e.copy(), t = c.getType();
          if (t === T.PARAGRAPH) body.appendParagraph(c); else if (t === T.TABLE) body.appendTable(c);
          else if (t === T.LIST_ITEM) {   // 自动编号会接着上一页数（3 → 4），所以后面几页改成普通段落、自己写编号
            var p = body.appendParagraph((noSenarai++) + '.\t' + c.getText());
            p.setAlignment(c.getAlignment()).setLineSpacing(c.getLineSpacing()).setSpacingBefore(c.getSpacingBefore()).setSpacingAfter(c.getSpacingAfter());
            p.editAsText().setFontFamily('Arial').setFontSize(11).setBold(false);
          }
        });
      }
      Object.keys(m).forEach(function (k) { body.replaceText('<<' + k + '>>', String(m[k] == null ? '' : m[k]).replace(/[\\$]/g, '\\$&')); });
    });
    doc.saveAndClose();
    return tmp.getAs('application/pdf').setName(nama + '.pdf');
  } finally { tmp.setTrashed(true); }
}

function suratUnit_(bm) { return String(bm).replace(/\s*\(.*\)\s*/, '').trim(); }

function janaSurat_(b) {
  if (!b.token) throw new Error('Sila log masuk. 请先登入。');
  var data = rpc_('kk_surat_data', {}, b.token);   // 资料库检查 kk_admin()
  if (!b.unit) return { ok: true, unit: data.map(function (u) { return { id: u.id, bm: u.bm, zh: u.zh, ketua: u.ketua, guru: u.guru.length }; }) };
  var u = data.filter(function (x) { return x.id === b.unit; })[0];
  if (!u) throw new Error('Unit tidak dijumpai. 找不到这个团体。');
  return { ok: true, unit: u.id, fail: suratJanaUnit_(u, b.penubuhan !== false) };
}

// 一个团体：成立信 + 每位老师的委任信（u = {bm, ketua, guru:[{nama}] 或 ['名字']}）
function suratJanaUnit_(u, penubuhan) {
  var root = suratRoot_(), pendek = suratUnit_(u.bm), unit = String(u.bm).toUpperCase(), hasil = [];
  var fP = sub_(root, '01 PERMOHONAN PENUBUHAN'), fG = sub_(sub_(root, '02 LANTIKAN GURU PENASIHAT'), pendek);
  if (penubuhan) {
    var n1 = 'PENUBUHAN 2027_' + pendek;
    buang_(fP, n1 + '.pdf');
    var p1 = fP.createFile(suratPdf_('penubuhan', [{ 'NO RUJUKAN': 'SJKCKK2.600-3/1/1(2)', UNIT: unit, 'NAMA PEMOHON': u.ketua || '', JAWATAN: 'Ketua Guru Penasihat' }], n1));
    kongsi_(p1); hasil.push(n1);
  }
  (u.guru || []).forEach(function (g) {
    var nm = typeof g === 'string' ? g : g.nama, n2 = 'LANTIKAN 2027_' + nm + '_' + pendek;
    buang_(fG, n2 + '.pdf');
    kongsi_(fG.createFile(suratPdf_('guru', [{ 'NAMA GURU': nm, UNIT: unit }], n2)));
    hasil.push(n2);
  });
  CacheService.getScriptCache().remove('surat');
  return hasil;
}

// Semak Tugas「Pengurusan Guru」：列出全部信（不用登入；只有老师名字和团体）
function suratSenarai_() {
  var c = CacheService.getScriptCache().get('surat');
  if (c) return JSON.parse(c);
  var root = suratRoot_(), out = { ok: true, penubuhan: [], guru: [] };
  function fail_(f, fn) { var it = f.getFiles(); while (it.hasNext()) { var x = it.next(); if (/\.pdf$/i.test(x.getName())) fn(x); } }
  var iP = root.getFoldersByName('01 PERMOHONAN PENUBUHAN');
  if (iP.hasNext()) fail_(iP.next(), function (x) { out.penubuhan.push({ unit: x.getName().replace(/^PENUBUHAN 2027_|\.pdf$/g, ''), url: x.getUrl() }); });
  var iG = root.getFoldersByName('02 LANTIKAN GURU PENASIHAT');
  if (iG.hasNext()) {
    var fs = iG.next().getFolders();
    while (fs.hasNext()) {
      var f = fs.next();
      fail_(f, function (x) { var p = x.getName().replace(/\.pdf$/i, '').split('_'); out.guru.push({ nama: p[1] || '', unit: f.getName(), url: x.getUrl() }); });
    }
  }
  out.penubuhan.sort(function (a, b) { return a.unit.localeCompare(b.unit); });
  out.guru.sort(function (a, b) { return a.nama.localeCompare(b.nama) || a.unit.localeCompare(b.unit); });
  try { CacheService.getScriptCache().put('surat', JSON.stringify(out), 300); } catch (x) {}
  return out;
}


// ------------------------------------------------------------------
//  页面照片轮播（2026-12-19）：Drive「09 GAMBAR LAMAN WEB 2027」三个子文件夹
//  用户放照片进去就自动更新。照片不用公开分享：用 Drive 缩图（HEIC 也会转成 JPEG）。
//    ?api=gambar        → { utama:[{id,t}], guru:[…], murid:[…] }（缓存 5 分钟）
//    ?api=gambar&id=…   → { data: 'data:image/jpeg;base64,…' }，只限这三个文件夹里的照片
// ------------------------------------------------------------------
var GAMBAR_FOLDER = { utama: '1siB6F6SeWJ1J5BxjeuO_lyAxfnkqmfed', guru: '1BI85ZwZeYEPqzxvX03ioa_KnU0E0Fho9', murid: '1zxUWYg9r3baPAT8zXvDYqNODTYJrXTb1' };

function gambarSenarai_() {
  var cache = CacheService.getScriptCache(), c = cache.get('gambar_senarai');
  if (c) return JSON.parse(c);
  var out = {};
  Object.keys(GAMBAR_FOLDER).forEach(function (k) {
    var l = [], it = DriveApp.getFolderById(GAMBAR_FOLDER[k]).getFiles();
    while (it.hasNext()) {
      var f = it.next();
      if (!/^image\//.test(f.getMimeType())) continue;
      l.push({ id: f.getId(), t: f.getName(), v: f.getLastUpdated().getTime() });
    }
    l.sort(function (a, b) { return a.t < b.t ? -1 : a.t > b.t ? 1 : 0; });
    out[k] = l;
  });
  cache.put('gambar_senarai', JSON.stringify(out), 300);
  return out;
}

function gambarSatu_(id) {
  var s = gambarSenarai_(), ada = null;
  Object.keys(s).forEach(function (k) { s[k].forEach(function (x) { if (x.id === id) ada = x; }); });
  if (!ada) return { ok: false, ralat: 'Gambar tidak dijumpai. 找不到这张照片。' };
  return thumb_(id, ada.v);
}

// Drive 缩图 → base64（CacheService 分块缓存 6 小时）。照片/海报都用这个，不用公开分享。
function thumb_(id, v) {
  var cache = CacheService.getScriptCache(), key = 'gb_' + id + '_' + v;
  var n = cache.get(key + '_n');
  if (n) {
    var keys = []; for (var i = 0; i < +n; i++) keys.push(key + '_' + i);
    var got = cache.getAll(keys), parts = [];
    for (var j = 0; j < keys.length; j++) { if (got[keys[j]] == null) { parts = null; break; } parts.push(got[keys[j]]); }
    if (parts) return { ok: true, data: parts.join('') };
  }
  var token = ScriptApp.getOAuthToken();
  var meta = JSON.parse(UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + id + '?fields=thumbnailLink&supportsAllDrives=true',
    { headers: { Authorization: 'Bearer ' + token } }).getContentText());
  if (!meta.thumbnailLink) return { ok: false, ralat: 'Tiada pratonton lagi. 照片还在处理，请稍后再试。' };
  var url = meta.thumbnailLink.replace(/=s\d+(-[a-z]+)?$/, '=w1400');
  var r = UrlFetchApp.fetch(url, { headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return { ok: false, ralat: 'HTTP ' + r.getResponseCode() };
  var blob = r.getBlob(), data = 'data:' + (blob.getContentType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(blob.getBytes());
  try {
    var put = {}, k2 = 0;
    for (var a = 0; a < data.length; a += 90000) put[key + '_' + (k2++)] = data.substr(a, 90000);
    put[key + '_n'] = String(k2);
    cache.putAll(put, 21600);
  } catch (e) {}
  return { ok: true, data: data };
}

// ------------------------------------------------------------------
//  家长页「才艺班」分页（2026-12-22）：一个链接看到全部才艺班的招生资料和报名方式（取代 31 页 PDF）
//  资料 = Sheet「才艺班招生资料 2027（家长页）」（06 KELAS BAKAT 2027）：分页「才艺班」一班一行、「通知」最上面的说明
//  海报 = 文件夹「海报 POSTER（家长页才艺班）」：文件名 = 海报文件名（空白就用才艺班名字），可「名字 2」多张
//    ?api=kb               → { tunjuk, notis:[{tajuk,isi}], kelas:[…] }（公开，缓存 2 分钟；「停办」不传回）
//    ?api=kbposter&id=…    → 海报缩图，只限这个文件夹
// ------------------------------------------------------------------
var KB_SHEET = '1GHW1Qs4qdRTFXWk-VP_RgGGfjIoGAxYdDo0TkRQ7Zqk';
var KB_POSTER = '1vdpkdmQRSMlJMNhMt5Zy7STKXvu3Hk8U';

function kbPosterSenarai_() {
  var cache = CacheService.getScriptCache(), c = cache.get('kb_poster');
  if (c) return JSON.parse(c);
  var l = [], it = DriveApp.getFolderById(KB_POSTER).getFiles();
  while (it.hasNext()) {
    var f = it.next();
    if (!/^image\//.test(f.getMimeType())) continue;
    l.push({ id: f.getId(), t: f.getName().replace(/\.[a-z0-9]+$/i, '').trim(), v: f.getLastUpdated().getTime() });
  }
  l.sort(function (a, b) { return a.t < b.t ? -1 : a.t > b.t ? 1 : 0; });
  cache.put('kb_poster', JSON.stringify(l), 120);
  return l;
}

function kbAwam_() {
  var cache = CacheService.getScriptCache(), c = cache.get('kb_awam');
  if (c) return JSON.parse(c);
  var book = SpreadsheetApp.openById(KB_SHEET);
  var v = book.getSheetByName('才艺班').getDataRange().getDisplayValues();
  var poster = kbPosterSenarai_(), kelas = [];
  function t(x) { return String(x == null ? '' : x).trim(); }
  for (var r = 1; r < v.length; r++) {
    var w = v[r].map(t);
    if (!w[3] || w[12] === '停办') continue;
    var kunci = w[13] || w[3];
    kelas.push({
      sesi: /上午/.test(w[0]) ? 'pagi' : 'petang', hari: w[1], masa: w[2], zh: w[3], bm: w[4], guru: w[5], tel: w[6], yuran: w[7],
      pautan: w[8], wa: w[9], lain: w[10], nota: w[11], status: w[12] || '开放',
      poster: poster.filter(function (p) { return p.t === kunci || (p.t.indexOf(kunci + ' ') === 0 && /^\d+$/.test(p.t.slice(kunci.length + 1))); })
                    .map(function (p) { return p.id; })
    });
  }
  var tunjuk = false, notis = [], sn = book.getSheetByName('通知');
  if (sn) sn.getDataRange().getDisplayValues().slice(1).forEach(function (x) {
    var a = t(x[0]), b = t(x[1]);
    if (a === '显示在家长页') tunjuk = b === '是';
    else if (a || b) notis.push({ tajuk: a, isi: b });
  });
  var out = { ok: true, tunjuk: tunjuk, notis: notis, kelas: kelas };
  cache.put('kb_awam', JSON.stringify(out), 120);
  return out;
}

function kbPoster_(id) {
  var ada = kbPosterSenarai_().filter(function (p) { return p.id === id; })[0];
  if (!ada) return { ok: false, ralat: 'Poster tidak dijumpai. 找不到这张海报。' };
  return thumb_(id, ada.v);
}

// ==================================================================
//  PASUKAN SEKOLAH 学校代表队 · 家长同意书（2026-12-20）
//  队伍和名单在 Supabase（kk_pasukan / kk_pasukan_ahli，supabase/pasukan.sql）。
//  家长资料（IC、地址、电话、健康申报、签名）只存在这里的 Drive：
//    2027 ›「10 PASUKAN SEKOLAH 2027 (SISTEM)」（继承 2027 文件夹的分享 = 全校老师；用户 2026-12-20 决定留在这里）/ 每个比赛一个文件夹：
//      DATA … (Sheet，也是 sijil mail merge 的 Excel) + 每位学生一份已签名同意书 PDF + _TANDATANGAN/（签名图）
//  家长：POST jenis 'izin'（不用登入，凭链接 kod）；状态 GET ?api=izin&kod=（只传回谁已填）
//  老师：POST jenis 'izinguru' + 自己的 Supabase token（kk_pasukan_buka 检查权限）
//  模板：Google 文档「TEMPLAT SURAT KEBENARAN IBU BAPA (SISTEM)」（第一次用时由 repo 的 apps-script/templat/izin.docx 建立，之后可直接在 Drive 改字）
// ==================================================================
var IZIN_NAME = '10 PASUKAN SEKOLAH 2027 (SISTEM)';
var IZIN_TPL_URL = 'https://raw.githubusercontent.com/koko-sjkckk2/kokurikulum-2027/main/apps-script/templat/izin.docx';
var IZIN_SEKOLAH = 'SJK (C) KUO KUANG 2';
var IZIN_TPL_VER = '3';   // 改了 repo 的 izin.docx 就加 1：下次使用时自动重建 Google 文档模板（旧的移到垃圾桶）
var IZIN_SOALAN = ['Pening / sakit kepala teruk', 'Pembedahan pada tubuh', 'Masalah pernafasan / asma', 'Sawan (epilepsi)',
  'Alahan bisa, ubatan, air laut', 'Diabetes / tekanan darah tinggi', 'Kecederaan tulang', 'Mabuk laut / pergerakan',
  'Sakit jantung', 'Masalah buah pinggang', 'Penyakit berjangkit / cirit-birit (1 bulan lalu)'];
var IZIN_HEAD = ['No. Murid', 'Nama Murid', 'Nama Cina', 'Kelas', 'Jantina', 'No. KP Murid', 'Sekolah',
  'Pertandingan', 'Peringkat', 'Tarikh', 'Tempat', 'Anjuran',
  'Nama Penjaga', 'No. KP Penjaga', 'Alamat 1', 'Alamat 2', 'No. Telefon', 'No. Telefon Rumah',
  'Penyakit Kronik', 'Nyatakan', 'Tetanus', 'Tarikh Tetanus'].concat(IZIN_SOALAN).concat(
  ['Kumpulan Darah', 'Rhesus', 'Maklumat Kesihatan', 'Dihantar', 'PDF (ID)']);
function izinCol_(n) { return IZIN_HEAD.indexOf(n); }

function rpcAnon_(fn, args) {   // 不用登入的 RPC（只送 apikey）
  var r = UrlFetchApp.fetch(SB_URL + '/rest/v1/rpc/' + fn, {
    method: 'post', contentType: 'application/json', payload: JSON.stringify(args), muteHttpExceptions: true, headers: { apikey: SB_KEY }
  });
  if (r.getResponseCode() >= 300) throw new Error(r.getContentText().slice(0, 200));
  var t = r.getContentText(); return t ? JSON.parse(t) : null;
}

function izinRoot_() {   // 放在 2027 文件夹里（继承它的分享）；不另外加 kongsi_
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('ROOT_IZIN');
  if (id) { try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (x) {} }
  var parent;
  try { parent = DriveApp.getFolderById(AJK_PARENT); } catch (x) { parent = DriveApp.getRootFolder(); }
  var it = parent.getFoldersByName(IZIN_NAME);
  var root = it.hasNext() ? it.next() : parent.createFolder(IZIN_NAME);
  props.setProperty('ROOT_IZIN', root.getId());
  return root;
}

function izinTpl_() {   // Google 文档模板（第一次由 repo 的 docx 转换）
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('IZIN_TPL');
  if (id && props.getProperty('IZIN_TPL_V') !== IZIN_TPL_VER) { try { DriveApp.getFileById(id).setTrashed(true); } catch (x) {} id = null; }
  if (id) { try { var f = DriveApp.getFileById(id); if (!f.isTrashed()) return id; } catch (x) {} }
  var docx = UrlFetchApp.fetch(IZIN_TPL_URL).getBlob().getBytes();
  var token = ScriptApp.getOAuthToken(), bd = 'kkizin' + Date.now();
  var meta = JSON.stringify({ name: 'TEMPLAT SURAT KEBENARAN IBU BAPA (SISTEM)', mimeType: 'application/vnd.google-apps.document', parents: [izinRoot_().getId()] });
  var payload = Utilities.newBlob('--' + bd + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + meta + '\r\n--' + bd +
    '\r\nContent-Type: application/vnd.openxmlformats-officedocument.wordprocessingml.document\r\n\r\n').getBytes()
    .concat(docx).concat(Utilities.newBlob('\r\n--' + bd + '--').getBytes());
  var r = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id&supportsAllDrives=true', {
    method: 'post', contentType: 'multipart/related; boundary=' + bd, payload: payload, muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + token }
  });
  if (r.getResponseCode() >= 300) throw new Error('Templat gagal 模板建立失败：' + r.getContentText().slice(0, 200));
  id = JSON.parse(r.getContentText()).id;
  props.setProperty('IZIN_TPL', id); props.setProperty('IZIN_TPL_V', IZIN_TPL_VER);
  return id;
}

function izinFolder_(p) {   // 每个比赛一个文件夹 + 资料 Sheet（建立时排队）
  var props = PropertiesService.getScriptProperties(), key = 'IZIN_F_' + p.id;
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    var fid = props.getProperty(key), folder = null;
    if (fid) { try { folder = DriveApp.getFolderById(fid); if (folder.isTrashed()) folder = null; } catch (x) { folder = null; } }
    if (!folder) {
      folder = izinRoot_().createFolder(((p.mula || '') + ' ' + p.nama + ' (#' + p.id + ')').replace(/[\\/:*?"<>|]/g, ' ').trim().slice(0, 120));
      props.setProperty(key, folder.getId());
    }
    var sid = props.getProperty(key + '_S'), ss = null;
    if (sid) { try { ss = SpreadsheetApp.openById(sid); if (DriveApp.getFileById(sid).isTrashed()) ss = null; } catch (x) { ss = null; } }
    if (!ss) {
      ss = SpreadsheetApp.create(('DATA ' + p.nama + ' (#' + p.id + ')').slice(0, 120));
      DriveApp.getFileById(ss.getId()).moveTo(folder);
      var sh = ss.getSheets()[0]; sh.setName('Data');
      sh.getRange(1, 1, 1, IZIN_HEAD.length).setValues([IZIN_HEAD]).setFontWeight('bold');
      sh.setFrozenRows(1);
      sh.getRange(1, 1, sh.getMaxRows(), IZIN_HEAD.length).setNumberFormat('@');   // 全部当文字：KP、电话保留前面的 0，日期不自动转换
      props.setProperty(key + '_S', ss.getId());
    }
    return { folder: folder, sheet: ss.getSheets()[0], ssId: ss.getId() };
  } finally { lepasSheet_(lock); }
}

function izinTarikh_(iso) { var p = String(iso || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : ''; }
function izinTarikhJulat_(p) {
  var a = izinTarikh_(p.mula), b = izinTarikh_(p.akhir);
  return !b || a === b ? a : a + ' – ' + b;
}

// 家长资料 → 一列（顺序 = IZIN_HEAD）
function izinBaris_(p, m, d, masa, pdfId) {
  var o = {
    'No. Murid': m.no, 'Nama Murid': m.nama, 'Nama Cina': m.zh || '', 'Kelas': m.kelas, 'Jantina': m.j === 'P' ? 'PEREMPUAN' : m.j === 'L' ? 'LELAKI' : '',
    'No. KP Murid': d.mic, 'Sekolah': IZIN_SEKOLAH, 'Pertandingan': p.nama, 'Peringkat': p.peringkat || '', 'Tarikh': izinTarikhJulat_(p),
    'Tempat': p.tempat || '', 'Anjuran': p.anjuran || '', 'Nama Penjaga': d.nama, 'No. KP Penjaga': d.ic, 'Alamat 1': d.alamat1, 'Alamat 2': d.alamat2,
    'No. Telefon': d.tel, 'No. Telefon Rumah': d.telRumah, 'Penyakit Kronik': d.ada ? 'ADA' : 'TIDAK ADA', 'Nyatakan': d.penyakit,
    'Tetanus': d.tetanus, 'Tarikh Tetanus': d.tetTarikh, 'Kumpulan Darah': d.darah, 'Rhesus': d.rh, 'Maklumat Kesihatan': d.terperinci,
    'Dihantar': masa, 'PDF (ID)': pdfId || ''
  };
  IZIN_SOALAN.forEach(function (q, i) { o[q] = d.k[i] ? 'Ya' : 'Tidak'; });
  return IZIN_HEAD.map(function (h) { var v = o[h] == null ? '' : String(o[h]); return v === '' ? '' : "'" + v; });
}
function izinDariBaris_(row) {   // Sheet 一列 → 家长资料（重新产生 PDF 用）
  function g(h) {
    var v = row[izinCol_(h)];
    if (v instanceof Date) return Utilities.formatDate(v, 'Asia/Kuala_Lumpur', h === 'Dihantar' ? 'dd/MM/yyyy HH:mm' : 'dd/MM/yyyy');
    return String(v == null ? '' : v);
  }
  return {
    mic: g('No. KP Murid'), nama: g('Nama Penjaga'), ic: g('No. KP Penjaga'), alamat1: g('Alamat 1'), alamat2: g('Alamat 2'),
    tel: g('No. Telefon'), telRumah: g('No. Telefon Rumah'), ada: g('Penyakit Kronik') === 'ADA', penyakit: g('Nyatakan'),
    tetanus: g('Tetanus'), tetTarikh: g('Tarikh Tetanus'), darah: g('Kumpulan Darah'), rh: g('Rhesus'), terperinci: g('Maklumat Kesihatan'),
    k: IZIN_SOALAN.map(function (q) { return g(q) === 'Ya'; }), masa: g('Dihantar')
  };
}

// 用模板产生一位学生的同意书 PDF（签名图放进 <<TT>>）
function izinPdf_(p, m, d, ttBlob, masa) {
  var tmp = DriveApp.getFileById(izinTpl_()).makeCopy('tmp izin ' + Date.now());
  try {
    var doc = DocumentApp.openById(tmp.getId()), body = doc.getBody();
    var Y = '✓', X = '✗';
    var v = {
      P_NAMA: d.nama, P_IC: d.ic, ALAMAT1: d.alamat1, ALAMAT2: d.alamat2, TEL: d.tel, TEL_RUMAH: d.telRumah || '-',
      M_NAMA: m.nama, KELAS: m.kelas, M_IC: d.mic, SEKOLAH: IZIN_SEKOLAH, JANTINA: m.j === 'P' ? 'PEREMPUAN' : m.j === 'L' ? 'LELAKI' : '',
      PROGRAM: p.nama, TARIKH: izinTarikhJulat_(p), TEMPAT: p.tempat || '', ANJURAN: p.anjuran || '', KELOLAAN: p.kelolaan || '',
      PERINGKAT: p.peringkat || '', MULA: izinTarikh_(p.mula), AKHIR: izinTarikh_(p.akhir || p.mula), INSURANS: p.insurans || '',
      ADA: d.ada ? 'ADA' : 'TIDAK ADA', PENYAKIT: d.ada ? d.penyakit : '-', T_HANTAR: String(masa).slice(0, 10),
      TY: d.tetanus === 'Ya' ? Y : '', TN: d.tetanus === 'Tidak' ? Y : '', TET_TARIKH: d.tetTarikh || '',
      DA: d.darah === 'A' ? Y : '', DB: d.darah === 'B' ? Y : '', DAB: d.darah === 'AB' ? Y : '', DO: d.darah === 'O' ? Y : '',
      RHP: d.rh === '+' ? Y : '', RHN: d.rh === '-' ? Y : '', TERPERINCI: d.terperinci || 'TIADA'
    };
    d.k.forEach(function (x, i) { v['K' + (i + 1)] = x ? Y : X; });
    Object.keys(v).forEach(function (k) { if (k !== 'TT') body.replaceText('<<' + k + '>>', String(v[k] == null ? '' : v[k]).replace(/[\\$]/g, '\\$&')); });
    // 签名
    var f = body.findText('<<TT>>');
    while (f) {
      var t = f.getElement().asText(), para = t.getParent(), s = f.getStartOffset();
      t.deleteText(s, f.getEndOffsetInclusive());
      if (ttBlob) {
        var img = para.asParagraph().insertInlineImage(para.getChildIndex(t) + 1, ttBlob.copyBlob());
        var w = 150, h = Math.round(img.getHeight() * w / img.getWidth()); img.setWidth(w).setHeight(Math.min(h, 60));
      }
      f = body.findText('<<TT>>');
    }
    doc.saveAndClose();
    return tmp.getAs('application/pdf').setName((m.kelas + ' ' + m.nama).replace(/[\\/:*?"<>|]/g, ' ') + '.pdf');
  } finally { tmp.setTrashed(true); }
}

// 家长提交（不用登入）
function izinHantar_(b) {
  function t(x, n) { return String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, n || 200); }
  var p = rpcAnon_('kk_pasukan_awam', { p_kod: String(b.kod || '') });
  if (!p || !p.ok) throw new Error('Pautan tidak sah. 链接不正确。');
  if (p.tutup) throw new Error('Borang sudah ditutup. 这份同意书已停止填写，请联络带队老师。');
  // 2026-12-22：家长用孩子 IC 找到孩子时拿到凭证（tanda）；这里核对凭证 + 表格里的孩子 IC（证书印的就是这个）
  if (!/^[0-9a-f]{32}$/i.test(String(b.tanda || ''))) throw new Error('Sila cari anak semula. 请重新用身份证号码查找孩子。');
  var c = rpcAnon_('kk_pasukan_sah', { p_kod: String(b.kod || ''), p_no: String(b.no || ''), p_tanda: String(b.tanda || ''), p_mic: String(b.mic || '') });
  var m = c && c.ok ? c.murid : null;
  if (!m || m.no !== String(b.no || '')) throw new Error('Murid tidak dijumpai. 找不到这位学生。');
  var d = {
    nama: t(b.nama, 120).toUpperCase(), ic: t(b.ic, 20), alamat1: t(b.alamat1, 150).toUpperCase(), alamat2: t(b.alamat2, 150).toUpperCase(),
    tel: t(b.tel, 20), telRumah: t(b.telRumah, 20), mic: t(b.mic, 20).toUpperCase(),
    ada: b.ada === true, penyakit: t(b.penyakit, 200), tetanus: b.tetanus === 'Ya' ? 'Ya' : b.tetanus === 'Tidak' ? 'Tidak' : '',
    tetTarikh: t(b.tetTarikh, 40), darah: ['A', 'B', 'AB', 'O'].indexOf(b.darah) >= 0 ? b.darah : '', rh: b.rh === '+' || b.rh === '-' ? b.rh : '',
    terperinci: t(b.terperinci, 500), k: IZIN_SOALAN.map(function (q, i) { return !!(b.k && b.k[i]); })
  };
  if (!d.nama) throw new Error('Sila isi nama ibu bapa/penjaga. 请填家长姓名。');
  if (!/^\d{6}-?\d{2}-?\d{4}$/.test(d.ic) && !/^[A-Z0-9]{6,12}$/i.test(d.ic)) throw new Error('No. KP penjaga tidak sah. 家长身份证号码不正确。');
  if (!d.alamat1) throw new Error('Sila isi alamat. 请填地址。');
  if (!/^\+?[\d\- ]{9,15}$/.test(d.tel)) throw new Error('No. telefon tidak sah. 电话号码不正确。');
  if (!d.mic) throw new Error('Sila isi No. KP / Sijil Lahir murid. 请填孩子的身份证/报生纸号码。');
  if (d.ada && !d.penyakit) throw new Error('Sila nyatakan penyakit. 请注明什么疾病。');
  if (!d.tetanus) throw new Error('Sila jawab soalan tetanus. 请回答破伤风疫苗问题。');
  if (b.akuan !== true) throw new Error('Sila tandakan akuan. 请勾选声明。');
  var mt = String(b.tt || '').match(/^data:image\/png;base64,(.+)$/);
  if (!mt) throw new Error('Sila tandatangan. 请签名。');
  var bytes = Utilities.base64Decode(mt[1]);
  if (bytes.length > 400 * 1024) throw new Error('Tandatangan terlalu besar. 签名图太大，请重签。');

  var masa = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'dd/MM/yyyy HH:mm');
  var F = izinFolder_(p), tt = Utilities.newBlob(bytes, 'image/png', 'TT ' + m.no + '.png');
  var ttF = sub_(F.folder, '_TANDATANGAN');
  buang_(ttF, tt.getName()); ttF.createFile(tt);
  var pdf = izinPdf_(p, m, d, tt, masa);
  buang_(F.folder, pdf.getName());   // 重新提交：旧的移到垃圾桶（以最新一份为准）
  var file = F.folder.createFile(pdf);
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    var sh = F.sheet, last = sh.getLastRow(), row = izinBaris_(p, m, d, masa, file.getId()), at = 0;
    if (last > 1) {
      var nos = sh.getRange(2, 1, last - 1, 1).getValues();
      for (var i = 0; i < nos.length; i++) if (String(nos[i][0]) === m.no) { at = i + 2; break; }
    }
    sh.getRange(at || Math.max(last, 1) + 1, 1, 1, row.length).setValues([row]);
  } finally { lepasSheet_(lock); }
  return { ok: true, nama: m.nama, masa: masa };
}

function izinData_(p) {   // {no: {row, d}}
  var F = izinFolder_(p), sh = F.sheet, last = sh.getLastRow(), o = {};
  if (last > 1) sh.getRange(2, 1, last - 1, IZIN_HEAD.length).getValues().forEach(function (r) {
    if (r[0] !== '') o[String(r[0])] = { row: r, d: izinDariBaris_(r), pdf: String(r[izinCol_('PDF (ID)')] || '') };
  });
  return { F: F, o: o };
}

// 家长页：只问一位学生（家长已用班级 + 学号/名字找到的那一位）有没有填过，只回提交时间
function izinStatus_(kod, no) {
  var p = rpcAnon_('kk_pasukan_awam', { p_kod: String(kod || '') });
  if (!p || !p.ok) return { ok: false, ralat: 'Pautan tidak sah. 链接不正确。' };
  var props = PropertiesService.getScriptProperties();
  if (!no || !props.getProperty('IZIN_F_' + p.id + '_S')) return { ok: true, masa: '' };
  var x = izinData_(p).o[String(no)];
  return { ok: true, masa: x ? x.d.masa : '' };
}

function izinFail_(F, id) {   // 只限这个比赛文件夹里的 PDF
  var f = DriveApp.getFileById(id), it = f.getParents();
  while (it.hasNext()) if (it.next().getId() === F.folder.getId()) return f;
  throw new Error('Fail tidak dijumpai. 找不到文件。');
}

// 老师：b = {token, id, buat: 'senarai' | 'pdf' (fail) | 'gabung' | 'xlsx' | 'semula'}
function izinGuru_(b) {
  if (!b.token) throw new Error('Sila log masuk. 请先登入。');
  var p = rpc_('kk_pasukan_buka', { p_id: +b.id }, b.token);   // 资料库检查权限（建立者 / 带队老师 / 管理员）
  var D = izinData_(p);
  if (b.buat === 'senarai') {
    return { ok: true, murid: p.ahli.map(function (m) {
      var x = D.o[m.no]; if (!x) return { no: m.no };
      var amaran = x.d.ada || x.d.k.some(function (k) { return k; });
      return { no: m.no, masa: x.d.masa, penjaga: x.d.nama, tel: x.d.tel, telRumah: x.d.telRumah, mic: x.d.mic,
               amaran: amaran, sakit: (x.d.ada ? x.d.penyakit + '; ' : '') + IZIN_SOALAN.filter(function (q, i) { return x.d.k[i]; }).join('; ') +
               (x.d.terperinci ? ' — ' + x.d.terperinci : ''), darah: x.d.darah + (x.d.rh ? ' ' + x.d.rh : ''), pdf: x.pdf };
    }) };
  }
  if (b.buat === 'pdf') {
    var f = izinFail_(D.F, String(b.fail || ''));
    return { ok: true, nama: f.getName(), data: Utilities.base64Encode(f.getBlob().getBytes()) };
  }
  if (b.buat === 'gabung') {
    var l = [];
    p.ahli.forEach(function (m) { var x = D.o[m.no]; if (x && x.pdf) { try { l.push(Utilities.base64Encode(izinFail_(D.F, x.pdf).getBlob().getBytes())); } catch (e) {} } });
    return { ok: true, data: l };
  }
  if (b.buat === 'xlsx') {
    var r = UrlFetchApp.fetch('https://docs.google.com/spreadsheets/d/' + D.F.ssId + '/export?format=xlsx',
      { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) throw new Error('Excel gagal 下载失败 (HTTP ' + r.getResponseCode() + ')');
    return { ok: true, data: Utilities.base64Encode(r.getBlob().getBytes()) };
  }
  if (b.buat === 'semula') {   // 比赛资料改了：全部 PDF 和 Sheet 比赛栏位重新产生（签名用存起来的）
    var ttF = sub_(D.F.folder, '_TANDATANGAN'), n = 0, sh = D.F.sheet, mula = Date.now(), dari = Math.max(0, parseInt(b.dari, 10) || 0), seterus = null;   // 2026-12-23 QA 4：从 dari 接着做
    var nos = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(function (r) { return String(r[0]); }) : [];
    p.ahli.forEach(function (m, i) {
      var x = D.o[m.no]; if (!x || i < dari || seterus != null) return;
      if (n && Date.now() - mula > 200000) { seterus = i; return; }
      var it = ttF.getFilesByName('TT ' + m.no + '.png'), tt = it.hasNext() ? it.next().getBlob() : null;
      var pdf = izinPdf_(p, m, x.d, tt, x.d.masa);
      if (x.pdf) { try { izinFail_(D.F, x.pdf).setTrashed(true); } catch (e) {} }
      buang_(D.F.folder, pdf.getName());
      var file = D.F.folder.createFile(pdf), at = nos.indexOf(m.no);
      if (at >= 0) sh.getRange(at + 2, 1, 1, IZIN_HEAD.length).setValues([izinBaris_(p, m, x.d, x.d.masa, file.getId())]);
      n++;
    });
    return { ok: true, n: n, siap: seterus == null, seterus: seterus };
  }
  throw new Error('?');
}

// 部署前在编辑器运行一次（建立模板、要求授权）
function ujiIzin() { Logger.log(DriveApp.getFileById(izinTpl_()).getUrl()); }

// ==================================================================
//  每周备份（2026-12-20 用户定）：Supabase 免费版没有可下载备份。
//  每星期日 22:00 → kk_sandaran(钥匙) → 2027 ›「11 SANDARAN DATA 2027 (SISTEM)」/sandaran_YYYY-MM-DD.json
//  旧备份不删。第一次：在编辑器运行 sandaranSediakan()，把印出的 hash 写进 Supabase kk_rahsia。
// ==================================================================
var SANDARAN_NAME = '11 SANDARAN DATA 2027 (SISTEM)';
function sandaranFolder_() {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty('ROOT_SANDARAN');
  if (id) { try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (x) {} }
  var parent = DriveApp.getFolderById(AJK_PARENT), it = parent.getFoldersByName(SANDARAN_NAME);
  var root = it.hasNext() ? it.next() : parent.createFolder(SANDARAN_NAME);   // 在 2027 文件夹里，继承它的分享
  props.setProperty('ROOT_SANDARAN', root.getId());
  return root;
}
function sandaranSediakan() {   // 编辑器运行一次；可重复运行（不换钥匙、不重复触发器）
  var props = PropertiesService.getScriptProperties(), k = props.getProperty('SANDARAN_KUNCI');
  if (!k) { k = Utilities.getUuid() + Utilities.getUuid(); props.setProperty('SANDARAN_KUNCI', k); }
  var ada = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'sandaranMingguan'; });
  if (!ada) ScriptApp.newTrigger('sandaranMingguan').timeBased().everyWeeks(1).onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(22).create();
  var h = ptHash_(k);
  Logger.log("Supabase SQL: insert into kk_rahsia (nama, hash) values ('sandaran', '" + h + "') on conflict (nama) do update set hash = excluded.hash;");
  return h;
}
function sandaranMingguan() {
  var k = PropertiesService.getScriptProperties().getProperty('SANDARAN_KUNCI');
  if (!k) throw new Error('Tiada SANDARAN_KUNCI — jalankan sandaranSediakan() dahulu. 请先运行 sandaranSediakan()。');
  var d = rpcAnon_('kk_sandaran', { p_kunci: k });
  var nama = 'sandaran_' + Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd') + '.json';
  sandaranFolder_().createFile(Utilities.newBlob(JSON.stringify(d), 'application/json', nama));
  return nama;
}

// ------------------------------------------------------------------
//  家长页「本周活动 OPR」（2026-12-22，用户定：公开给所有人看，3 秒自动轮播）
//  读 Drive「KOKURIKULUM 2027 · LAPORAN & OPR (SISTEM) / 11 OPR / M? / 领域 / 团体 /」里的 OPR_*.png
//    ?api=opr[&m=M3] → { minggu:[{m,tarikh,n}]（新到旧）, pilih, opr:[{id,kat,unit,tahun,v}] }（缓存 2 分钟；不算 TANPA MINGGU）
//    ?api=oprimg&id= → 缩图（只限上面列出的文件）
var OPR_KAT = { 'BADAN BERUNIFORM': '制服团体', 'KELAB & PERSATUAN': '学会', 'SUKAN & PERMAINAN': '运动与球类' };
var OPR_SUSUN = ['制服团体', '学会', '运动与球类'];
function oprIndeks_() {
  var cache = CacheService.getScriptCache(), c = cache.get('opr_idx');
  if (c) return JSON.parse(c);
  var idx = {}, id = PropertiesService.getScriptProperties().getProperty('ROOT');
  var root = null;
  if (id) { try { root = DriveApp.getFolderById(id); if (root.isTrashed()) root = null; } catch (x) { root = null; } }
  var it0 = root ? root.getFoldersByName('11 OPR') : null;
  if (it0 && it0.hasNext()) {
    var mi = it0.next().getFolders();
    while (mi.hasNext()) {
      var mf = mi.next(), m = mf.getName();
      if (!/^M\d{1,2}$/.test(m)) continue;
      var l = [], ki = mf.getFolders();
      while (ki.hasNext()) {
        var kf = ki.next(), kat = OPR_KAT[kf.getName()] || kf.getName(), ui = kf.getFolders();
        while (ui.hasNext()) {
          var uf = ui.next(), fi = uf.getFiles();
          while (fi.hasNext()) {
            var f = fi.next(), n = f.getName();
            if (f.getMimeType() !== 'image/png' || !/^OPR_/.test(n)) continue;
            var t = n.match(/_(\d{4}-\d{2}-\d{2})_/), th = n.match(/_TAHUN ([^.]+)\.png$/i);
            l.push({ id: f.getId(), kat: kat, unit: uf.getName(), tahun: th ? th[1] : '', tarikh: t ? t[1] : '', v: f.getLastUpdated().getTime() });
          }
        }
      }
      if (!l.length) continue;
      l.sort(function (a, b) {
        var x = OPR_SUSUN.indexOf(a.kat) - OPR_SUSUN.indexOf(b.kat); if (x) return x;
        return a.unit < b.unit ? -1 : a.unit > b.unit ? 1 : (a.tahun < b.tahun ? -1 : a.tahun > b.tahun ? 1 : 0);
      });
      idx[m] = l;
    }
  }
  try { cache.put('opr_idx', JSON.stringify(idx), 120); } catch (x) {}
  return idx;
}
function oprAwam_(m) {
  var idx = oprIndeks_();
  var minggu = Object.keys(idx).map(function (k) {
    var t = idx[k].map(function (o) { return o.tarikh; }).filter(String).sort();
    return { m: k, tarikh: t.length ? t[t.length - 1] : '', n: idx[k].length };
  }).sort(function (a, b) { return +b.m.slice(1) - +a.m.slice(1); });
  var pilih = idx[m] ? m : (minggu.length ? minggu[0].m : null);
  var opr = (pilih ? idx[pilih] : []).map(function (o) { return { id: o.id, kat: o.kat, unit: o.unit, tahun: o.tahun, v: o.v }; });
  return { ok: true, minggu: minggu, pilih: pilih, opr: opr };
}
function oprImg_(id) {
  var idx = oprIndeks_(), ada = false;
  Object.keys(idx).forEach(function (k) { idx[k].forEach(function (o) { if (o.id === id) ada = true; }); });
  if (!ada) return { ok: false, ralat: 'Tiada. 没有这张 OPR。' };
  return thumb_(id, 'opr');
}

// ------------------------------------------------------------------
//  家长页首页「课外活动成就」（2026-12-23，用户定：放进 Drive 文件夹就更新，3 秒自动轮播）
//  文件夹 09 GAMBAR LAMAN WEB 2027 ›「PENCAPAIAN 课外活动成就（家长页）」；文件名 = 「标题 · 内容」；新放的排前面
var CAPAI_FOLDER = '1dx_BoyDZydwjKDvmDdLMHy2K9GtECaHM';
function capaiSenarai_() {
  var cache = CacheService.getScriptCache(), c = cache.get('capai');
  if (c) return JSON.parse(c);
  var l = [], it = DriveApp.getFolderById(CAPAI_FOLDER).getFiles();
  while (it.hasNext()) {
    var f = it.next();
    if (!/^image\//.test(f.getMimeType())) continue;
    var t = f.getName().replace(/\.[a-z0-9]+$/i, '').trim(), i = t.indexOf(' · ');
    l.push({ id: f.getId(), tajuk: i < 0 ? t : t.slice(0, i).trim(), isi: i < 0 ? '' : t.slice(i + 3).trim(),
             t: f.getDateCreated().getTime(), v: f.getLastUpdated().getTime() });
  }
  l.sort(function (a, b) { return b.t - a.t; });
  try { cache.put('capai', JSON.stringify(l), 120); } catch (x) {}
  return l;
}
function capaiAwam_() {
  return { ok: true, gambar: capaiSenarai_().map(function (g) { return { id: g.id, tajuk: g.tajuk, isi: g.isi, v: g.v }; }) };
}
function capaiImg_(id) {
  var ada = capaiSenarai_().some(function (g) { return g.id === id; });
  if (!ada) return { ok: false, ralat: 'Tiada. 没有这张照片。' };
  return thumb_(id, 'capai');
}

// ------------------------------------------------------------------
//  家长页首页「通告」（2026-12-23）：Sheet「通告 PENGUMUMAN（家长页）」（09 GAMBAR LAMAN WEB 2027）
//  栏：显示在家长页（是/否）| 日期 | 标题 | 内容 | 链接 | 按钮文字 | 截止日期（过了不显示）| 置顶（是/否）
//  ?api=notis → { notis:[{tarikh,tajuk,isi,pautan,label,pin}] }（置顶在前，其他新到旧；缓存 2 分钟）
var NOTIS_SHEET = '153w9e5EmSo_zUBbrEn7_57HbPUFSYOQ8lu21XOmGHaY';
function notisTarikh_(x) {
  x = String(x == null ? '' : x).trim();
  var m = x.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
  m = x.match(/^(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})$/);
  if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  return '';
}
function notisAwam_() {
  var cache = CacheService.getScriptCache(), c = cache.get('notis_awam');
  if (c) return JSON.parse(c);
  var sh = SpreadsheetApp.openById(NOTIS_SHEET).getSheetByName('通告');
  var v = sh ? sh.getDataRange().getDisplayValues() : [], l = [];
  var kini = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd');
  function t(x) { return String(x == null ? '' : x).trim(); }
  for (var i = 1; i < v.length; i++) {
    var r = v[i];
    if (t(r[0]) !== '是' || !t(r[2])) continue;
    var tamat = notisTarikh_(r[6]);
    if (tamat && tamat < kini) continue;
    var u = t(r[4]);
    l.push({ tarikh: notisTarikh_(r[1]), tajuk: t(r[2]), isi: t(r[3]), pautan: /^https?:\/\/\S+$/i.test(u) ? u : '', label: t(r[5]), pin: t(r[7]) === '是' });
  }
  l.sort(function (a, b) { return (b.pin - a.pin) || (a.tarikh < b.tarikh ? 1 : a.tarikh > b.tarikh ? -1 : 0); });
  var o = { ok: true, notis: l };
  try { cache.put('notis_awam', JSON.stringify(o), 120); } catch (x) {}
  return o;
}

// ------------------------------------------------------------------
//  学校 FB 发文（2026-12-23 用户要求）
//  ① 任何登入老师：上载学校活动照片（原图、不压缩、不限张数，一张一张传）→ Drive「12 FB SEKOLAH 2027 (SISTEM)」/AKTIVITI|PERTANDINGAN/日期 名称/
//  ② 比赛：校外比赛记录自动列出（全部，含参与）；比赛 / 领奖照片可以填成绩时加，或之后补
//  ③ FB 待发列表：只限 FB_GURU（名字）/ FB_EMEL（GPK KK 帐号）；改文案、已发布 / 不发
//  ④ 上载完成通知：寄电邮给脚本属性 FB_NOTIS（逗号分隔，FB 老师认领名字后再设）
var FB_NAME = '12 FB SEKOLAH 2027 (SISTEM)';
var FB_GURU = ['CHEONG JIA YEE', 'SHERRI TEE SHI EN', 'CHING ZHI HANG'];
var FB_EMEL = ['zhihangching95@gmail.com', 'g-01010802@moe-dl.edu.my'];
var FB_HEAD = ['ID', 'Dihantar', 'Jenis', 'Tarikh', 'Tajuk', 'Tempat', 'Penerangan (中文)', 'Penerangan (BM)', 'Bil foto', 'Folder', 'Emel pengisi', 'Pengisi',
               'PT ID', 'Status', 'Teks FB', 'Status oleh', 'Status masa'];
var FB_C = { id: 0, masa: 1, jenis: 2, tarikh: 3, tajuk: 4, tempat: 5, isi: 6, isiBm: 7, bil: 8, folder: 9, emel: 10, oleh: 11, pt: 12, status: 13, teks: 14, sOleh: 15, sMasa: 16 };
var FB_MIME = /^image\/(jpeg|png|heic|heif|webp)$/;
function fbBoleh_(saya) {
  return FB_EMEL.indexOf(String(saya.email || '').toLowerCase()) >= 0 || FB_GURU.indexOf(String(saya.nama || '').toUpperCase()) >= 0;
}
function fbRoot_() {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty('ROOT_FB');
  if (id) { try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (x) {} }
  var parent;
  try { parent = DriveApp.getFolderById(AJK_PARENT); } catch (x) { parent = DriveApp.getRootFolder(); }
  var it = parent.getFoldersByName(FB_NAME), root = it.hasNext() ? it.next() : parent.createFolder(FB_NAME);
  kongsi_(root); props.setProperty('ROOT_FB', root.getId());
  return root;
}
function fbSheet_() {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty('FB_SHEET');
  if (id) { try { return SpreadsheetApp.openById(id).getSheets()[0]; } catch (x) {} }
  var ss = SpreadsheetApp.create('DATA FB SEKOLAH 2027');
  DriveApp.getFileById(ss.getId()).moveTo(fbRoot_());
  var sh = ss.getSheets()[0]; sh.setName('FB');
  sh.getRange(1, 1, 1, FB_HEAD.length).setValues([FB_HEAD]).setFontWeight('bold'); sh.setFrozenRows(1);
  props.setProperty('FB_SHEET', ss.getId());
  return sh;
}
function fbBaris_(sh) {   // → [{r (行号), v (值)}]
  var d = sh.getDataRange().getValues(), o = [];
  for (var i = 1; i < d.length; i++) if (d[i] && d[i][0]) o.push({ r: i + 1, v: d[i].map(function (x) { return x == null ? '' : String(x); }) });
  return o;
}
function fbNamaFail_(n) { return String(n || 'foto').replace(/[\\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/^\.+/, '').slice(0, 120) || 'foto'; }
function fbPt_(ptId) {   // 比赛记录（同 ID 全部学生）
  var d = ptSheet_().getDataRange().getValues(), o = null;
  for (var i = 1; i < d.length; i++) {
    var r = d[i]; if (String(r[0]) !== ptId) continue;
    if (!o) o = { id: ptId, masa: String(r[1]), tajuk: String(r[2]), peringkat: String(r[3]), tarikh: String(r[4]).slice(0, 10), penganjur: String(r[5] || ''),
                  jenisP: String(r[7] || ''), acara: String(r[8] || ''), guru: String(r[14] || ''), murid: [] };
    o.murid.push({ nama: String(r[9]), kelas: String(r[10]), pen: String(r[11]), acara: String(r[8] || '') });
  }
  return o;
}
function fbMula_(b) {
  var saya = tugasBoleh_(b.token);
  function t(x, n) { return String(x == null ? '' : x).trim().slice(0, n || 200); }
  var jenis = b.jenisA === 'pertandingan' ? 'pertandingan' : 'aktiviti', tajuk, tarikh, ptId = '';
  if (jenis === 'pertandingan') {
    ptId = t(b.ptId, 20);
    var pt = /^\d{12}-\d{3}$/.test(ptId) ? fbPt_(ptId) : null;
    if (!pt) throw new Error('Rekod pertandingan tidak dijumpai. 找不到这个比赛记录。');
    tajuk = pt.tajuk; tarikh = pt.tarikh;
  } else {
    tajuk = t(b.tajuk, 150); tarikh = t(b.tarikh, 10);
    if (!tajuk) throw new Error('Sila isi nama aktiviti. 请填活动名称。');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tarikh)) throw new Error('Tarikh tidak sah. 日期不正确。');
  }
  hadKadar_('fbmula_' + saya.email, 60, 600);
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = fbSheet_();
    if (ptId) {   // 同一个比赛只有一笔
      var ada = fbBaris_(sh).filter(function (x) { return x.v[FB_C.pt] === ptId; })[0];
      if (ada && ada.v[FB_C.folder]) return { ok: true, id: ada.v[FB_C.id], folder: 'https://drive.google.com/drive/folders/' + ada.v[FB_C.folder] };
    }
    var f = sub_(fbRoot_(), jenis === 'pertandingan' ? 'PERTANDINGAN' : 'AKTIVITI').createFolder(fbNamaFail_(tarikh + ' ' + tajuk));
    var id = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyMMddHHmmss') + '-' + Math.floor(Math.random() * 900 + 100);
    var masa = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');
    var row = [id, masa, jenis, tarikh, tajuk, t(b.tempat), t(b.isi, 2000), t(b.isiBm, 2000), '0', f.getId(), saya.email, saya.nama || saya.email, ptId, 'baru', '', '', ''];
    if (ptId && ada) { row[FB_C.status] = ada.v[FB_C.status]; row[FB_C.teks] = ada.v[FB_C.teks]; sh.getRange(ada.r, 1, 1, FB_HEAD.length).setNumberFormat('@').setValues([row]); }
    else sh.getRange(sh.getLastRow() + 1, 1, 1, FB_HEAD.length).setNumberFormat('@').setValues([row]);
    return { ok: true, id: id, folder: f.getUrl() };
  } finally { lepasSheet_(lock); }
}
function fbCari_(id) {
  var sh = fbSheet_(), x = fbBaris_(sh).filter(function (b) { return b.v[FB_C.id] === String(id || ''); })[0];
  if (!x) throw new Error('Rekod tidak dijumpai. 找不到这笔记录。');
  x.sh = sh; return x;
}
function fbFoto_(b) {
  var saya = tugasBoleh_(b.token), x = fbCari_(b.id);
  if (x.v[FB_C.jenis] !== 'pertandingan' && x.v[FB_C.emel] !== saya.email && !fbBoleh_(saya)) throw new Error('Bukan rekod anda. 这不是你上载的活动。');
  var m = String(b.data || '').match(/^data:([^;]+);base64,(.+)$/);
  if (!m || !FB_MIME.test(m[1])) throw new Error('Hanya gambar (JPG / PNG / HEIC). 只收图片。');
  var bytes = Utilities.base64Decode(m[2]);
  if (bytes.length > 30 * 1024 * 1024) throw new Error('Gambar melebihi 30 MB. 照片超过 30 MB。');
  hadKadar_('fbfoto_' + saya.email, 2000, 600);
  DriveApp.getFolderById(x.v[FB_C.folder]).createFile(Utilities.newBlob(bytes, m[1], fbNamaFail_(b.nama)));
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var y = fbCari_(b.id), n = (parseInt(y.v[FB_C.bil], 10) || 0) + 1;
    y.sh.getRange(y.r, FB_C.bil + 1).setNumberFormat('@').setValue(String(n));
  } finally { lepasSheet_(lock); }
  CacheService.getScriptCache().remove('fb_senarai');
  return { ok: true, bil: n };
}
function fbSiap_(b) {   // 老师上载完成 → 寄电邮通知 FB 老师
  var saya = tugasBoleh_(b.token), x = fbCari_(b.id);
  var ke = String(PropertiesService.getScriptProperties().getProperty('FB_NOTIS') || '').split(',').map(function (e) { return e.trim(); }).filter(Boolean);
  if (!ke.length) return { ok: true, dihantar: 0 };
  var tajuk = x.v[FB_C.tajuk], bil = x.v[FB_C.bil];
  try { MailApp.sendEmail({ to: ke.join(','), subject: '📣 FB Sekolah: ' + tajuk + '（' + bil + ' 张照片）',
    body: (saya.nama || saya.email) + ' 上载了「' + tajuk + '」' + bil + ' 张照片，等待发 FB。\n' + saya.nama + ' memuat naik ' + bil + ' gambar untuk "' + tajuk + '".\n\n' +
          '打开 FB 待发文 Buka: https://koko-sjkckk2.github.io/kokurikulum-2027/tugas/#/guru/fb\n照片 Gambar: https://drive.google.com/drive/folders/' + x.v[FB_C.folder] }); }
  catch (e) { return { ok: true, dihantar: 0, ralat: String(e && e.message || e) }; }   // 还没授权寄信时，照片照样上载成功
  return { ok: true, dihantar: ke.length };
}
// 部署后在编辑器运行一次：授权寄电邮 + 建好 FB 文件夹和 Sheet
function ujiFb() { Logger.log(fbSheet_().getParent().getUrl()); MailApp.getRemainingDailyQuota();
}
function fbBaca_(b, saya) {
  if (!fbBoleh_(saya)) throw new Error('Hanya guru FB sekolah. 只有负责学校 FB 的老师可以看。');
  if (b.api === 'fb') return fbSenarai_();
  var x = fbCari_(b.id), f = DriveApp.getFolderById(x.v[FB_C.folder]), it = f.getFiles(), l = [];
  while (it.hasNext()) { var fl = it.next(); l.push({ id: fl.getId(), nama: fl.getName(), url: fl.getUrl() }); }
  if (b.api === 'fbfoto') return { ok: true, foto: l, folder: f.getUrl() };
  if (!l.some(function (y) { return y.id === b.fid; })) return { ok: false, ralat: 'Tiada. 没有这张照片。' };
  return thumb_(b.fid, 'fb');
}
function fbSenarai_() {
  var fb = fbBaris_(fbSheet_()), byPt = {}, o = [];
  fb.forEach(function (x) { if (x.v[FB_C.pt]) byPt[x.v[FB_C.pt]] = x.v; });
  function item(v) {
    return { kunci: v[FB_C.id], fbid: v[FB_C.id], jenis: v[FB_C.jenis], masa: v[FB_C.masa], tarikh: v[FB_C.tarikh], tajuk: v[FB_C.tajuk], tempat: v[FB_C.tempat],
             isi: v[FB_C.isi], isiBm: v[FB_C.isiBm], bil: parseInt(v[FB_C.bil], 10) || 0, folder: v[FB_C.folder] ? 'https://drive.google.com/drive/folders/' + v[FB_C.folder] : '',
             oleh: v[FB_C.oleh], status: v[FB_C.status] || 'baru', teks: v[FB_C.teks], statusOleh: v[FB_C.sOleh], statusMasa: v[FB_C.sMasa] };
  }
  fb.forEach(function (x) { if (x.v[FB_C.jenis] === 'aktiviti') o.push(item(x.v)); });
  var d = ptSheet_().getDataRange().getValues(), kump = {}, susun = [];
  for (var i = 1; i < d.length; i++) {
    var r = d[i], id = String(r[0] || ''); if (!id) continue;
    if (!kump[id]) {
      kump[id] = { kunci: 'pt:' + id, ptId: id, jenis: 'pertandingan', masa: String(r[1]), tarikh: String(r[4]).slice(0, 10), tajuk: String(r[2]), peringkat: String(r[3]),
                   penganjur: String(r[5] || ''), jenisP: String(r[7] || ''), acara: String(r[8] || ''), guru: String(r[14] || ''), murid: [], bil: 0, status: 'baru', teks: '', folder: '', fbid: '' };
      susun.push(id);
    }
    kump[id].murid.push({ nama: String(r[9]), kelas: String(r[10]), pen: String(r[11]), acara: String(r[8] || '') });
  }
  susun.forEach(function (id) {
    var k = kump[id], v = byPt[id];
    if (v) { var it2 = item(v); k.fbid = it2.fbid; k.kunci = v[FB_C.folder] ? it2.fbid : 'pt:' + id; k.bil = it2.bil; k.folder = it2.folder; k.status = it2.status; k.teks = it2.teks; k.statusOleh = it2.statusOleh; k.statusMasa = it2.statusMasa; }
    o.push(k);
  });
  o.sort(function (a, b) { return a.masa < b.masa ? 1 : a.masa > b.masa ? -1 : 0; });
  return { ok: true, senarai: o.slice(0, 300) };
}
function fbStatus_(b) {
  var saya = tugasBoleh_(b.token);
  if (!fbBoleh_(saya)) throw new Error('Hanya guru FB sekolah. 只有负责学校 FB 的老师可以改。');
  var st = String(b.status || '');
  if (['baru', 'siap', 'tidak'].indexOf(st) < 0) throw new Error('Status tidak sah.');
  var kunci = String(b.kunci || ''), masa = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = fbSheet_(), l = fbBaris_(sh), x;
    if (/^pt:/.test(kunci)) {
      var ptId = kunci.slice(3); x = l.filter(function (y) { return y.v[FB_C.pt] === ptId; })[0];
      if (!x) {
        var pt = fbPt_(ptId); if (!pt) throw new Error('Rekod pertandingan tidak dijumpai. 找不到这个比赛记录。');
        var row = [Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyMMddHHmmss') + '-' + Math.floor(Math.random() * 900 + 100), masa, 'pertandingan', pt.tarikh, pt.tajuk, '', '', '', '0', '', '', '', ptId, st, String(b.teks || '').slice(0, 5000), saya.nama || saya.email, masa];
        sh.getRange(sh.getLastRow() + 1, 1, 1, FB_HEAD.length).setNumberFormat('@').setValues([row]);
        return { ok: true };
      }
    } else x = l.filter(function (y) { return y.v[FB_C.id] === kunci; })[0];
    if (!x) throw new Error('Rekod tidak dijumpai. 找不到这笔记录。');
    sh.getRange(x.r, FB_C.status + 1, 1, 4).setNumberFormat('@').setValues([[st, b.teks == null ? x.v[FB_C.teks] : String(b.teks).slice(0, 5000), saya.nama || saya.email, masa]]);
    return { ok: true };
  } finally { lepasSheet_(lock); }
}

// ------------------------------------------------------------------
//  Telegram 班群通告（2026-12-23 用户定）：GPK KK 写一次 → 机器人 @sjkckk2_bot 发到选的班群
//  · 只有 TELE_EMEL 能用（不是全部管理员）；token 在脚本属性 TELE_TOKEN，绝不写进代码 / 记录 / 错误讯息
//  · 机器人被加进群（my_chat_member）→ 每小时 + 打开页面时用 getUpdates 收；新群要 GPK 确认班级才会收到通告
//  · 只要求 my_chat_member 更新，所以不会收到、也不会保存群里的聊天
//  · 资料 Sheet「DATA TELEGRAM 2027」放在脚本帐号自己的 Drive（不分享给其他老师）
// ------------------------------------------------------------------
var TELE_EMEL = ['zhihangching95@gmail.com', 'g-01010802@moe-dl.edu.my'];
var TELE_KH = ['Chat ID', 'Nama kumpulan', 'Kelas', 'Status', 'Sah', 'Dikemas kini'];
var TELE_HH = ['ID', 'Masa', 'Tajuk', 'Isi', 'Pautan', 'Kelas', 'Bil', 'Keputusan (JSON)', 'Status', 'Oleh', 'ms'];
function teleBoleh_(saya) { return TELE_EMEL.indexOf(String(saya.email || '').toLowerCase()) >= 0; }
function teleSaya_(b) {
  var s = tugasBoleh_(b.token);
  if (!teleBoleh_(s)) throw new Error('Hanya GPK Kokurikulum. 只有课外活动副校长可以用。');
  return s;
}
function teleToken_() {
  var t = String(PropertiesService.getScriptProperties().getProperty('TELE_TOKEN') || '').trim();
  if (!t) throw new Error('TELE_TOKEN belum diisi. 还没放机器人 token（脚本属性 TELE_TOKEN）。');
  if (!/^\d{5,}:[\w-]{30,}$/.test(t)) throw new Error('TELE_TOKEN tidak betul. 机器人 token 格式不对，请重新贴一次。');
  return t;
}
// 一次送多个请求 → [{ok, result} | {ok:false, kod, sebab, tunggu, pindah, takPasti}]
function teleApi_(fn, senarai) {
  var t = teleToken_(), out;
  try {
    out = UrlFetchApp.fetchAll(senarai.map(function (p) {
      return { url: 'https://api.telegram.org/bot' + t + '/' + fn, method: 'post', contentType: 'application/json', payload: JSON.stringify(p), muteHttpExceptions: true };
    }));
  } catch (x) {   // 错误讯息可能带网址（含 token）→ 不传出去
    return senarai.map(function () { return { ok: false, kod: 0, sebab: 'Rangkaian 网络中断', takPasti: true }; });
  }
  return out.map(function (r) {
    var d; try { d = JSON.parse(r.getContentText()); } catch (x) { return { ok: false, kod: r.getResponseCode(), sebab: 'Telegram ' + r.getResponseCode(), takPasti: true }; }
    if (d.ok) return { ok: true, result: d.result };
    var p = d.parameters || {};
    return { ok: false, kod: d.error_code, sebab: String(d.description || '').split(t).join('***').slice(0, 120), tunggu: p.retry_after || 0, pindah: p.migrate_to_chat_id ? String(p.migrate_to_chat_id) : '' };
  });
}
function teleSheet_(nama) {   // nama = Kumpulan | Hantar
  var props = PropertiesService.getScriptProperties(), id = props.getProperty('TELE_SHEET'), ss;
  if (id) { ss = SpreadsheetApp.openById(id); }   // 打不开就报错：不可以静静开新的，不然班群名单会不见
  else {
    ss = SpreadsheetApp.create('DATA TELEGRAM 2027');
    var a = ss.getSheets()[0]; a.setName('Kumpulan'); a.getRange(1, 1, 1, TELE_KH.length).setValues([TELE_KH]).setFontWeight('bold'); a.setFrozenRows(1);
    var h = ss.insertSheet('Hantar'); h.getRange(1, 1, 1, TELE_HH.length).setValues([TELE_HH]).setFontWeight('bold'); h.setFrozenRows(1);
    props.setProperty('TELE_SHEET', ss.getId());
  }
  return ss.getSheetByName(nama);
}
function teleBaris_(sh, n) {
  return sh.getDataRange().getDisplayValues().slice(1).map(function (v, i) { return { r: i + 2, v: v.slice(0, n) }; }).filter(function (x) { return x.v[0]; });
}
function teleTulis_(sh, r, row) { sh.getRange(r, 1, 1, row.length).setNumberFormat('@').setValues([row]); }
function teleKini_() { return Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'); }
function teleTekaKelas_(nama) {   // 「2027 3A 家长群」→ 3A；认不到或有两个不同的班 → ''
  var re = /(^|[^A-Z0-9])([1-6])\s?([A-N])(?![A-Z0-9])/g, m, l = [], s = String(nama || '').toUpperCase();
  while ((m = re.exec(s))) { var k = m[2] + m[3]; if (l.indexOf(k) < 0) l.push(k); re.lastIndex = m.index + m[0].length; }
  return l.length === 1 ? l[0] : '';
}
// 收「机器人被加进 / 移出群」的更新
function teleKemas_() {
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var props = PropertiesService.getScriptProperties(), sh = teleSheet_('Kumpulan'), l = teleBaris_(sh, TELE_KH.length);
    for (var pusingan = 0; pusingan < 5; pusingan++) {
      var r = teleApi_('getUpdates', [{ offset: +(props.getProperty('TELE_OFFSET') || 0), limit: 100, timeout: 0, allowed_updates: ['my_chat_member'] }])[0];
      if (!r.ok) throw new Error('Telegram: ' + r.sebab);
      if (!r.result.length) break;
      r.result.forEach(function (u) {
        var c = u.my_chat_member && u.my_chat_member.chat, s = u.my_chat_member && u.my_chat_member.new_chat_member;
        if (!c || !s || ['group', 'supergroup', 'channel'].indexOf(c.type) < 0) return;
        var id = String(c.id), st = s.status === 'administrator' ? 'admin' : (s.status === 'left' || s.status === 'kicked') ? 'keluar' : 'ahli';
        var x = l.filter(function (y) { return y.v[0] === id; })[0];
        if (!x) {
          if (st === 'keluar') return;
          x = { r: l.length ? l[l.length - 1].r + 1 : 2, v: [id, '', '', '', '', ''] }; l.push(x);
          x.v[2] = teleTekaKelas_(c.title); x.v[4] = 'Tidak';
        } else if (x.v[3] === 'keluar' && st !== 'keluar') x.v[4] = 'Tidak';   // 移出后再加 → 要重新确认
        x.v[1] = String(c.title || '').slice(0, 120); x.v[3] = st; x.v[5] = teleKini_();
        teleTulis_(sh, x.r, x.v);
      });
      props.setProperty('TELE_OFFSET', String(r.result[r.result.length - 1].update_id + 1));
      if (r.result.length < 100) break;
    }
    return l;
  } finally { lepasSheet_(lock); }
}
function teleJadual() { try { teleKemas_(); } catch (x) { Logger.log(String(x && x.message)); } }   // 每小时（Telegram 只保留 24 小时）
function teleSediakan() {   // 编辑器运行一次：建 Sheet + 每小时触发器 + 检查 token
  teleSheet_('Kumpulan');
  if (!ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'teleJadual'; })) ScriptApp.newTrigger('teleJadual').timeBased().everyHours(1).create();
  var r = teleApi_('getMe', [{}])[0];
  Logger.log(r.ok ? 'OK @' + r.result.username : 'GAGAL: ' + r.sebab);
}
function teleKumpAwam_(l) { return l.map(function (x) { return { id: x.v[0], nama: x.v[1], kelas: x.v[2], status: x.v[3], sah: x.v[4] === 'Ya' }; }); }
function teleRekodAwam_(x) {
  var k = []; try { k = JSON.parse(x.v[7] || '[]'); } catch (e) {}
  return { id: x.v[0], masa: x.v[1], tajuk: x.v[2], kelas: x.v[5], bil: +x.v[6] || 0, status: x.v[8], ms: +x.v[10] || 0,
    ok: k.filter(function (y) { return y.s === 'ok' || y.s === 'padam'; }).length,
    padam: k.filter(function (y) { return y.s === 'padam'; }).length,
    gagal: k.filter(function (y) { return y.s === 'gagal'; }).map(function (y) { return { k: y.k, e: y.e }; }),
    takPasti: k.filter(function (y) { return y.s === '?' || y.s === ''; }).map(function (y) { return y.k; }) };
}
function teleBaca_(b) {
  teleSaya_(b);
  var ralat = '', l;
  try { l = teleKemas_(); } catch (x) { ralat = String(x && x.message || x); l = teleBaris_(teleSheet_('Kumpulan'), TELE_KH.length); }
  return { ok: true, ralatTele: ralat, kump: teleKumpAwam_(l), rekod: teleBaris_(teleSheet_('Hantar'), TELE_HH.length).slice(-20).reverse().map(teleRekodAwam_) };
}
function teleKump_(b) {   // 确认 / 改班级 / 停用：senarai [{id, kelas, sah}]
  teleSaya_(b);
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = teleSheet_('Kumpulan'), l = teleBaris_(sh, TELE_KH.length);
    (b.senarai || []).slice(0, 200).forEach(function (y) {
      var x = l.filter(function (z) { return z.v[0] === String(y.id); })[0], k = String(y.kelas || '').toUpperCase();
      if (!x) throw new Error('Kumpulan tidak dijumpai. 找不到这个群。');
      if (k && !/^[1-6][A-N]$/.test(k)) throw new Error('Kelas tidak sah. 班级不对：' + k.slice(0, 5));
      if (y.sah && !k) throw new Error('Pilih kelas dahulu. 请先选班级。');
      x.v[2] = k; x.v[4] = y.sah ? 'Ya' : 'Tidak'; x.v[5] = teleKini_(); teleTulis_(sh, x.r, x.v);
    });
    return { ok: true, kump: teleKumpAwam_(l) };
  } finally { lepasSheet_(lock); }
}
function teleEsc_(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function teleMesej_(tajuk, isi, url) {
  var m = { text: '<b>📢 ' + teleEsc_(tajuk) + '</b>\n\n' + teleEsc_(isi), parse_mode: 'HTML', link_preview_options: { is_disabled: true } };
  if (url) m.reply_markup = { inline_keyboard: [[{ text: '打开链接 Buka pautan', url: url }]] };
  return m;
}
// 发给 kep 里 status = '' 的群；每 20 个写一次记录（中途断了也知道发到哪里）
function teleHantarKe_(sh, r, kep, mesej) {
  var simpan = function (st) { sh.getRange(r, 8, 1, 2).setNumberFormat('@').setValues([[JSON.stringify(kep), st]]); };
  var baki = kep.filter(function (y) { return y.s === ''; }), cuba = 0, pindah = {};
  while (baki.length && cuba < 12) {
    var kump = baki.slice(0, 20); cuba++;
    kump.forEach(function (y) { y.s = '?'; }); simpan('sedang');   // 先记「不确定」：万一中断，不会重复发
    var out = teleApi_('sendMessage', kump.map(function (y) { var m = JSON.parse(JSON.stringify(mesej)); m.chat_id = y.id; return m; })), tunggu = 0;
    out.forEach(function (o, i) {
      var y = kump[i];
      if (o.ok) { y.s = 'ok'; y.m = o.result.message_id; delete y.e; }
      else if (o.takPasti) { y.s = '?'; y.e = o.sebab; }
      else if (o.pindah && !pindah[y.id]) { pindah[o.pindah] = 1; teleTukarId_(y.id, o.pindah); y.id = o.pindah; y.s = ''; }
      else if (o.kod === 429 && cuba < 8) { y.s = ''; tunggu = Math.max(tunggu, Math.min(o.tunggu || 1, 30)); }
      else { y.s = 'gagal'; y.e = o.sebab; }
    });
    simpan('sedang');
    baki = kep.filter(function (y) { return y.s === ''; });
    if (baki.length) Utilities.sleep(tunggu ? tunggu * 1000 + 500 : 1100);
  }
  kep.forEach(function (y) { if (y.s === '') { y.s = 'gagal'; y.e = 'Telegram sibuk 太忙'; } });
  simpan('siap');
}
function teleTukarId_(lama, baru) {   // 普通群升级成超级群 → chat id 会变
  var sh = teleSheet_('Kumpulan'), l = teleBaris_(sh, TELE_KH.length), x = l.filter(function (y) { return y.v[0] === lama; })[0];
  if (!x) return;
  if (l.some(function (y) { return y.v[0] === baru; })) x.v[3] = 'keluar'; else x.v[0] = baru;
  teleTulis_(sh, x.r, x.v);
}
function teleHantar_(b) {
  var saya = teleSaya_(b), id = String(b.id || ''), tajuk = String(b.tajuk || '').trim(), isi = String(b.isi || '').trim(), url = String(b.url || '').trim();
  if (!/^[\w-]{8,40}$/.test(id)) throw new Error('ID tidak sah.');
  if (!tajuk || !isi) throw new Error('Isi tajuk dan kandungan. 请填标题和内容。');
  if (tajuk.length > 150 || isi.length > 3500) throw new Error('Terlalu panjang. 太长了（标题 150 字、内容 3500 字以内）。');
  if (url && !/^https?:\/\/[^\s"<>]+\.[^\s"<>]+$/i.test(url)) throw new Error('Pautan tidak sah. 链接要以 https:// 开头。');
  var kelas = (b.kelas || []).map(String); teleToken_();
  var lock = LockService.getScriptLock(), sh, r, kep; lock.waitLock(20000);
  try {
    sh = teleSheet_('Hantar');
    if (teleBaris_(sh, 1).some(function (x) { return x.v[0] === id; })) throw new Error('Notis ini sudah dihantar. 这则通告已经发送过了，请看发送记录。');
    kep = teleBaris_(teleSheet_('Kumpulan'), TELE_KH.length).filter(function (x) { return x.v[4] === 'Ya' && x.v[3] !== 'keluar' && kelas.indexOf(x.v[2]) >= 0; })
      .map(function (x) { return { k: x.v[2], id: x.v[0], s: '' }; });
    if (!kep.length) throw new Error('Tiada kumpulan. 选的班级还没有连接班群。');
    if (kep.length !== +b.bil) throw new Error('Senarai kumpulan berubah. 班群刚刚有变动，请重新看预览。');
    r = sh.getLastRow() + 1;
    teleTulis_(sh, r, [id, teleKini_(), tajuk, isi, url, String(b.sasaran || '').slice(0, 300), String(kep.length), JSON.stringify(kep), 'sedang', saya.nama || saya.email, String(Date.now())]);
    CacheService.getScriptCache().put('tele_' + id, '1', 420);
  } finally { lepasSheet_(lock); }
  teleHantarKe_(sh, r, kep, teleMesej_(tajuk, isi, url)); teleLepas_(id);
  return { ok: true, rekod: teleRekodAwam_(teleCari_(id).x) };
}
function teleCari_(id) {
  var sh = teleSheet_('Hantar'), x = teleBaris_(sh, TELE_HH.length).filter(function (y) { return y.v[0] === String(id); })[0];
  if (!x) throw new Error('Rekod tidak dijumpai. 找不到这则记录。');
  return { sh: sh, x: x };
}
function teleAmbil_(id, st) {   // 排队拿这一笔，避免同时按两次
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var c = teleCari_(id);
    var cache = CacheService.getScriptCache(), k = 'tele_' + String(id);
    if (cache.get(k)) throw new Error('Sedang dihantar. 还在处理中，请等一下。');
    cache.put(k, '1', 420);
    c.sh.getRange(c.x.r, 9).setNumberFormat('@').setValue(st);
    return c;
  } finally { lepasSheet_(lock); }
}
function teleLepas_(id) { CacheService.getScriptCache().remove('tele_' + String(id)); }
function teleUlang_(b) {   // 只重发「确定失败」的班；不确定的不重发（免得家长收到两次）
  teleSaya_(b);
  var c = teleAmbil_(b.id, 'sedang'), kep = JSON.parse(c.x.v[7] || '[]'), n = 0;
  kep.forEach(function (y) { if (y.s === 'gagal') { y.s = ''; n++; } });
  if (n) teleHantarKe_(c.sh, c.x.r, kep, teleMesej_(c.x.v[2], c.x.v[3], c.x.v[4]));
  else c.sh.getRange(c.x.r, 9).setValue('siap');
  teleLepas_(b.id);
  return { ok: true, rekod: teleRekodAwam_(teleCari_(b.id).x) };
}
function teleTarik_(b) {   // 收回：Telegram 只准删 48 小时内的
  teleSaya_(b);
  var c = teleCari_(b.id);
  if (Date.now() - (+c.x.v[10] || 0) > 47.5 * 3600e3) throw new Error('Melebihi 48 jam. 超过 48 小时，Telegram 不能收回了。');
  c = teleAmbil_(b.id, 'sedang');
  var kep = JSON.parse(c.x.v[7] || '[]'), l = kep.filter(function (y) { return y.s === 'ok'; });
  for (var i = 0; i < l.length; i += 20) {
    var g = l.slice(i, i + 20);
    teleApi_('deleteMessage', g.map(function (y) { return { chat_id: y.id, message_id: y.m }; })).forEach(function (o, j) { if (o.ok || /message to delete not found/i.test(o.sebab || '')) g[j].s = 'padam'; });
    if (i + 20 < l.length) Utilities.sleep(1100);
  }
  c.sh.getRange(c.x.r, 8, 1, 2).setNumberFormat('@').setValues([[JSON.stringify(kep), kep.some(function (y) { return y.s === 'ok'; }) ? 'siap' : 'ditarik']]);
  teleLepas_(b.id);
  return { ok: true, rekod: teleRekodAwam_(teleCari_(b.id).x) };
}

// ==================================================================
//  会议记录 Minit Mesyuarat（2026-12-31）：网页做好 PDF → 存进脚本帐号自己的 Drive（不分享：只给管理员看，用户定）
//  权限由 Supabase kk_minit_fail 检查（Ketua / 管理员、已完成、版本对）。脚本属性 ROOT_MINIT
// ==================================================================
function minitRoot_() {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty('ROOT_MINIT');
  if (id) { try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (x) {} }
  var root = DriveApp.createFolder('13 MINIT MESYUARAT 2027 (SISTEM)');
  props.setProperty('ROOT_MINIT', root.getId());
  return root;
}
function minitSimpan_(b) {
  if (!b.token || !b.id) throw new Error('Data tidak lengkap. 资料不完整。');
  var s = String(b.pdf || '');
  if (!/^JVBERi/.test(s) || s.length > 8e6) throw new Error('PDF tidak sah. PDF 不正确。');
  var r = rpc_('kk_minit_fail', { p_id: b.id, p_versi: b.versi }, b.token);
  var lock = LockService.getScriptLock(), folder; lock.waitLock(30000);
  try { folder = sub_(minitRoot_(), r.unit); } finally { try { lock.releaseLock(); } catch (x) {} }
  var f = folder.createFile(Utilities.newBlob(Utilities.base64Decode(s), 'application/pdf', r.nama + '.pdf'));
  try { rpc_('kk_minit_fail', { p_id: b.id, p_versi: b.versi, p_fail: f.getId() }, b.token); }
  catch (e) { f.setTrashed(true); throw e; }   // 刚好被重新打开 → 不留旧版
  if (r.fail) { try { DriveApp.getFileById(r.fail).setTrashed(true); } catch (x) {} }
  return { ok: true, nama: r.nama };
}
