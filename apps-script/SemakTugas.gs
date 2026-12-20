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
  { tajuk: 'Ahli Rumah Sukan 2027', zh: '2027 老师色队名单', url: 'https://docs.google.com/document/d/178zU7T5axHffqlCR3gZDK0RptuNf8nxM4OPGsqPM0As/view' }
];

function doGet(e) {
  // ?api=data -> data JSON untuk laman GitHub Pages (tidak perlu log masuk Google)
  if (e && e.parameter && e.parameter.api === 'data') {
    return ContentService.createTextOutput(JSON.stringify(getData()))
      .setMimeType(ContentService.MimeType.JSON);
  }
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Semak Tugas Kokurikulum 2027')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/** Dipanggil oleh laman web. Pulangkan semua data yang diperlukan. */
function getData() {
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

/** Dipanggil oleh laman web untuk gambar muka depan (foto guru & logo). */
function getGambar() {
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