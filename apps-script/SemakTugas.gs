/**
 * Semak Tugas Kokurikulum 2027 – SJK (C) Kuo Kuang 2
 * Data dibaca terus daripada Google Sheet ini:
 *   - "Tugasan Guru" : tugasan setiap guru
 *   - "Tempat"       : masa & tempat setiap unit
 *   - "Pengumuman"   : pengumuman untuk guru
 * Tukar data dalam Sheet -> laman web dikemas kini serta-merta (tiada kod perlu diubah).
 */

var SHEET_ID = '1yOs5zg1ydE7GdFMo-0pROhdQPUQFo7YrFORGnom3qLI'; // DATA KOKURIKULUM 2027
var SHEET_TUGAS = 'Tugasan Guru';
var SHEET_TEMPAT = 'Tempat';
var SHEET_INFO = 'Pengumuman';
var SHEET_AKT = 'Aktiviti';           // senarai aktiviti (tarikh, masa, tempat, dokumen)
var SHEET_TUGAS_AKT = 'Tugasan Aktiviti'; // tugas guru bagi setiap aktiviti

// Gambar untuk muka depan: muat naik ke Google Drive dengan nama yang MENGANDUNGI perkataan ini
var NAMA_FOTO = 'FOTO KOKURIKULUM WEB';    // gambar ~370 KB (1600px) supaya jelas
var NAMA_LOGO = 'LOGO KUO KUANG 2';        // contoh: LOGO KUO KUANG 2.png (pilihan)

// Bahan mesyuarat (slaid Canva). Tambah / buang baris di sini untuk tukar senarai.
// Pastikan setiap slaid dikongsi "Sesiapa yang ada pautan boleh lihat" dalam Canva.
var BAHAN = [
  { tajuk: 'Mesyuarat Kokurikulum 2027 (Pertama)', zh: '2027 第一次课外活动会议', url: 'https://canva.link/7rtd5gkxyr7yi8f' },
  { tajuk: 'Mesyuarat Penutup Kokurikulum 2026', zh: '2026 课外活动结束会议', url: 'https://canva.link/tgbpsttsrkqk99k' },
  { tajuk: 'Mesyuarat Kejohanan Merentas Desa 2027', zh: '2027 越野赛跑会议', url: 'https://www.canva.com/d/gD4LT_7EODoFmm5' },
  { tajuk: 'AJK Kejohanan Merentas Desa 2027', zh: '2027 越野赛跑工委名单', url: 'https://drive.google.com/file/d/1FGpfW4gTufJ3CMXU71QrokpsvnekY2u1/view' },
  { tajuk: 'AJK & Tentatif Sukantara 2027', zh: '2027 田径初赛工委与流程', url: 'https://docs.google.com/document/d/1kUqhQAmyu_8aSpTDb6OhjYVPEi6P_1Q77jVniFBlcbs/view' },
  { tajuk: 'Tugasan Guru Kokurikulum 2027', zh: '2027 老师课外活动岗位表', url: 'https://docs.google.com/spreadsheets/d/1whQMP3sWW3jSjLxbBXzjhj7gfppUzrjF3Htkxa9iyVU/edit?usp=sharing' },
  { tajuk: 'Senarai Guru Unit Kokurikulum 2027', zh: '2027 各单位老师名单', url: 'https://docs.google.com/spreadsheets/d/1PAJ2pbkUt_xE85QJ0I9HjXMxpRfRhpaCC0nSN3D4Vh0/edit?usp=sharing' },
  { tajuk: 'Jadual Guru Ganti Hari Rabu 2027', zh: '2027 星期三代课表（没有课外活动时）', url: 'https://drive.google.com/file/d/18G54dahZGEp2D80ft9E5almXm4AenMI8/view' },
  { tajuk: 'Ahli Rumah Sukan 2027', zh: '2027 老师色队名单', url: 'https://docs.google.com/document/d/178zU7T5axHffqlCR3gZDK0RptuNf8nxM4OPGsqPM0As/view' }
];

// 2026-12-20（用户定）：Semak Tugas 只给登入的老师 / 校长 / 副校长（moe-dl 帐号且已在点名系统认领名字；
// admins 表例外）。规则在 Supabase kk_saya_tugas()；网页用 POST {api:'data', token}。
// 旧的 HtmlService 网页（Index.html）已停用：它用 google.script.run 叫 getData，等于不用登入就能拿资料。
var SB_URL = 'https://hqldgeijhocmizqwvmwd.supabase.co';
var SB_KEY = 'sb_publishable_vUvkGr1Z6E1ub3kNBpS90g_hd5n39hs';
var LAMAN = 'https://koko-sjkckk2.github.io/kokurikulum-2027/tugas/';
var TUGAS_LOGIN = 'Sila log masuk dengan akaun MOE (moe-dl.edu.my). 请用 MOE 帐号登入。';

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function doGet(e) {
  if (e && e.parameter && e.parameter.api === 'data') return json_({ ok: false, login: true, ralat: TUGAS_LOGIN });
  return HtmlService.createHtmlOutput('<p style="font-family:sans-serif">Sila guna laman baharu 请使用新网页：<a href="' + LAMAN + '">' + LAMAN + '</a></p>')
    .setTitle('Semak Tugas Kokurikulum 2027');
}

function doPost(e) {
  try {
    var b = JSON.parse(e.postData.contents);
    if (b.api !== 'data') throw new Error('api tidak sah');
    semakLogin_(b.token);
    return json_(getData_());
  } catch (err) {
    var o = { ok: false, ralat: String(err && err.message || err) };
    if (err && err.login) o.login = true;
    return json_(o);
  }
}

function ralatLogin_(msg) { var x = new Error(msg || TUGAS_LOGIN); x.login = true; return x; }
function semakLogin_(token) {   // 同一个 token 5 分钟内只问 Supabase 一次
  if (!token) throw ralatLogin_();
  var cache = CacheService.getScriptCache();
  var key = 'tb_' + Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(token))
    .map(function (x) { return ('0' + (x & 255).toString(16)).slice(-2); }).join('');
  if (cache.get(key)) return;
  var r = UrlFetchApp.fetch(SB_URL + '/rest/v1/rpc/kk_saya_tugas', {
    method: 'post', contentType: 'application/json', payload: '{}', muteHttpExceptions: true,
    headers: { apikey: SB_KEY, Authorization: 'Bearer ' + token }
  });
  var kod = r.getResponseCode();
  if (kod === 401 || kod === 403) throw ralatLogin_('Sesi log masuk tamat. Sila log masuk semula. 登入已过期，请重新登入。');
  if (kod >= 300) throw new Error('Sistem sibuk, sila cuba sebentar lagi. 系统忙，请稍后再试。(HTTP ' + kod + ')');   // 不是登入问题
  var d = JSON.parse(r.getContentText() || 'null');
  if (!d || !d.boleh) throw ralatLogin_(d && d.sebab === 'bukan_moe' ? 'Hanya akaun MOE (moe-dl.edu.my). 只限 MOE 帐号，请用 moe-dl 帐号登入。'
    : d && d.sebab === 'belum_tuntut' ? 'Sila pilih nama anda di Kehadiran dahulu. 请先在点名系统认领您的名字。' : TUGAS_LOGIN);
  cache.put(key, '1', 300);
}

/** Semua data untuk laman Semak Tugas (hanya melalui doPost selepas log masuk). */
function getData_() {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var tz = 'Asia/Kuala_Lumpur'; // waktu Malaysia (GMT+8)
  return {
    guru: readGuru_(ss),
    tempat: readTempat_(ss),
    info: readInfo_(ss, tz),
    bahan: BAHAN,
    aktiviti: readAktiviti_(ss),
    tugasAkt: readTugasAkt_(ss),
    dikemaskini: Utilities.formatDate(new Date(), tz, 'dd/MM/yyyy HH:mm')
  };
}

function readGuru_(ss) {
  var sh = ss.getSheetByName(SHEET_TUGAS);
  var v = sh.getDataRange().getDisplayValues();
  var h = v[0].map(function (x) { return String(x).trim(); });
  function col(name) { return h.indexOf(name); }
  var c = {
    nama: col('Nama Guru'), sesi: col('Sesi 2027'), jwt: col('JWT'), catatan: col('Catatan'),
    ps1: col('Pasukan Sekolah 1'), ps2: col('Pasukan Sekolah 2'),
    kb1: col('Kelas Bakat 1'), kb2: col('Kelas Bakat 2'),
    bb: col('Badan Beruniform'), bbJ: col('Jawatan BB'),
    kp: col('Kelab & Persatuan'), kpJ: col('Jawatan Kelab'),
    sp: col('Sukan & Permainan'), spJ: col('Jawatan Sukan'),
    mata: col('Mata'), status: col('Status')
  };
  function g(row, k) { return c[k] >= 0 ? String(row[c[k]] || '').trim() : ''; }
  var out = [];
  for (var i = 1; i < v.length; i++) {
    var r = v[i];
    var nama = g(r, 'nama');
    if (!nama) continue;
    out.push({
      nama: nama, sesi: g(r, 'sesi'), jwt: g(r, 'jwt'), catatan: g(r, 'catatan'),
      ps: [g(r, 'ps1'), g(r, 'ps2')].filter(String),
      kb: [g(r, 'kb1'), g(r, 'kb2')].filter(String),
      bb: g(r, 'bb'), bbJ: g(r, 'bbJ'),
      kp: g(r, 'kp'), kpJ: g(r, 'kpJ'),
      sp: g(r, 'sp'), spJ: g(r, 'spJ'),
      mata: g(r, 'mata'), status: g(r, 'status')
    });
  }
  return out;
}

function readAktiviti_(ss) {
  var sh = ss.getSheetByName(SHEET_AKT);
  if (!sh) return [];
  var v = sh.getDataRange().getDisplayValues();
  var out = [];
  for (var i = 1; i < v.length; i++) {
    var nama = String(v[i][0] || '').trim();
    var papar = String(v[i][6] || 'Ya').trim().toLowerCase();
    if (!nama || papar === 'tidak') continue;
    out.push({ nama: nama, zh: v[i][1], tarikh: v[i][2], masa: v[i][3], tempat: v[i][4], url: v[i][5], nota: v[i][7] });
  }
  return out;
}

function readTugasAkt_(ss) {
  var sh = ss.getSheetByName(SHEET_TUGAS_AKT);
  if (!sh) return [];
  var v = sh.getDataRange().getDisplayValues();
  var out = [];
  for (var i = 1; i < v.length; i++) {
    var a = String(v[i][0] || '').trim(), n = String(v[i][1] || '').trim();
    if (!a || !n) continue;
    out.push({ a: a, n: n, t: String(v[i][2] || '').trim(), c: String(v[i][3] || '').trim() });
  }
  return out;
}

function readTempat_(ss) {
  var sh = ss.getSheetByName(SHEET_TEMPAT);
  if (!sh) return {};
  var v = sh.getDataRange().getDisplayValues();
  var out = {};
  for (var i = 1; i < v.length; i++) {
    var unit = String(v[i][1] || '').trim();
    if (!unit) continue;
    out[unit] = { kategori: v[i][0], masa: v[i][2], tempat: v[i][3] };
  }
  return out;
}

function readInfo_(ss, tz) {
  var sh = ss.getSheetByName(SHEET_INFO);
  if (!sh) return [];
  var v = sh.getDataRange().getValues();
  var out = [];
  for (var i = 1; i < v.length; i++) {
    var tajuk = String(v[i][1] || '').trim();
    var papar = String(v[i][3] || 'Ya').trim().toLowerCase();
    if (!tajuk || papar === 'tidak') continue;
    var t = v[i][0];
    var ts = (t instanceof Date) ? t.getTime() : 0;
    out.push({
      tarikh: (t instanceof Date) ? Utilities.formatDate(t, tz, 'dd/MM/yyyy') : String(t || ''),
      ts: ts, tajuk: tajuk, butiran: String(v[i][2] || '')
    });
  }
  out.sort(function (a, b) { return b.ts - a.ts; });
  return out;
}

/** (Lama) gambar muka depan untuk Index.html — kini fungsi dalaman sahaja. */
function getGambar_() {
  return { foto: gambarCache_('foto', NAMA_FOTO), logo: gambarCache_('logo', NAMA_LOGO) };
}

/** Simpan gambar dalam cache 6 jam (dipecah kepada beberapa bahagian kerana had 100 KB setiap kunci). */
function gambarCache_(key, nama) {
  var cache = CacheService.getScriptCache();
  var k = 'img3_' + key + '_' + nama;
  var meta = cache.get(k);
  if (meta === 'none') return null;
  if (meta) {
    var n = parseInt(meta, 10), keys = [];
    for (var i = 0; i < n; i++) keys.push(k + '_' + i);
    var parts = cache.getAll(keys), s = '', ok = true;
    for (var j = 0; j < n; j++) { if (!parts[keys[j]]) { ok = false; break; } s += parts[keys[j]]; }
    if (ok) return s;
  }
  var data = cariGambar_(nama);
  try {
    if (!data) { cache.put(k, 'none', 21600); }
    else {
      var size = 90000, obj = {}, cnt = Math.ceil(data.length / size);
      for (var x = 0; x < cnt; x++) obj[k + '_' + x] = data.substr(x * size, size);
      cache.putAll(obj, 21600);
      cache.put(k, String(cnt), 21600);
    }
  } catch (err) {}
  return data;
}

/** Jalankan sekali selepas menukar gambar di Drive, untuk kosongkan cache. */
function kosongkanCache() {
  CacheService.getScriptCache().removeAll(['img3_foto_' + NAMA_FOTO, 'img3_logo_' + NAMA_LOGO]);
}

function cariGambar_(nama) {
  if (!nama) return null;
  var it = DriveApp.searchFiles("title contains '" + nama.replace(/'/g, "\\'") +
    "' and mimeType contains 'image/' and trashed = false");
  if (!it.hasNext()) return null;
  var blob = it.next().getBlob();
  var bytes = blob.getBytes();
  if (bytes.length > 5 * 1024 * 1024) return null; // terlalu besar (> 5 MB)
  return 'data:' + blob.getContentType() + ';base64,' + Utilities.base64Encode(bytes);
}