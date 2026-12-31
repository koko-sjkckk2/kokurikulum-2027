/* 会议记录 PK07 排版（单位 pt，A4）。预览 SVG 和 PDF 用同一份 mnSusun()；字宽用 pdf-lib 的 Helvetica。
   mnSusun(m, F) → [{kod, ops, draf}]；m = kk_minit_buka() 的资料；F = {N,B,O,X}（普通、粗、斜、粗斜） */
var MN_L = 595.28, MN_T = 841.89, MN_K = 54, MN_W = MN_L - 2 * MN_K, MN_BAWAH = 768;
var MN_BLN = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'], MN_HARI = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
function mnTk(iso) { var p = String(iso).split('-').map(Number); return p[2] + ' ' + MN_BLN[p[1] - 1] + ' ' + p[0]; }
function mnHari(iso) { var p = String(iso).split('-').map(Number); return MN_HARI[new Date(p[0], p[1] - 1, p[2]).getDay()]; }
function mnJam(s) { var p = String(s).split(':').map(Number); return (p[0] % 12 || 12) + '.' + String(p[1]).padStart(2, '0') + (p[0] < 12 ? ' a.m.' : ' p.m.'); }
function mnBersih(s) { return String(s == null ? '' : s).replace(/，/g, ', ').replace(/。/g, '.').replace(/：/g, ': ').replace(/[^\n\x20-\x7e\xa0-\xff–—‘’“”•…]/g, ''); }
function mnBaris(s) { return mnBersih(s).split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
function mnUnit(m) {   // UNIT BADMINTON / KELAB STEM / PERSATUAN BAHASA CINA
  var u = mnBersih(m.bm).replace(/\s*\(.*\)\s*/, '').trim().toUpperCase(), n = /^(KELAB|PERSATUAN)\b/.test(u) ? u : 'UNIT ' + u;
  return { besar: n, biasa: n.toLowerCase().replace(/(^|[\s.&])([a-z])/g, function (_, a, b) { return a + b.toUpperCase(); }).replace(/\b(Stem|Spbt)\b/g, function (x) { return x.toUpperCase(); }) };
}
function mnPecah(s, f, z, w) {   // 自动换行；太长的字硬切
  var out = [], l = '';
  s.split(/ +/).forEach(function (k) {
    while (f.widthOfTextAtSize(k, z) > w) { var n = k.length; while (n > 1 && f.widthOfTextAtSize(k.slice(0, n), z) > w) n--; if (l) { out.push(l); l = ''; } out.push(k.slice(0, n)); k = k.slice(n); }
    var c = l ? l + ' ' + k : k;
    if (f.widthOfTextAtSize(c, z) > w) { out.push(l); l = k; } else l = c;
  });
  if (l) out.push(l); return out.length ? out : [''];
}
function mnSusun(m, F) {
  var hal = [], P, Y, U = mnUnit(m), nm = 'MESYUARAT ' + U.besar + ' BIL. ' + m.bil + '/' + m.tahun, nb = 'Mesyuarat ' + U.biasa + ' Bil. ' + m.bil + '/' + m.tahun;
  var ketua = m.hadir.filter(function (h) { return h.peranan === 'ketua'; })[0] || { nama: '' }, gpk = m.hadir.filter(function (h) { return h.peranan === 'pengerusi'; })[0];
  var png = m.pengerusi === 'gpk' ? 'EN. ' + (gpk ? gpk.nama : 'CHING ZHI HANG') + ' (GPK KOKURIKULUM)' : ketua.nama + ' (KETUA ' + U.besar + ')';
  var tarikh = mnTk(m.tarikh) + ' (' + mnHari(m.tarikh) + ')', masa = mnJam(m.mula) + ' - ' + mnJam(m.tamat), tempat = mnBersih(m.tempat);
  var ada = m.hadir.filter(function (h) { return !h.sebab; }), tak = m.hadir.filter(function (h) { return h.sebab; });
  function teks(s, x, y, z, f, a, w) { s = mnBersih(s); if (!s) return; var l = F[f || 'N'].widthOfTextAtSize(s, z); P.ops.push({ t: 't', s: s, x: a === 'c' ? x + ((w || 0) - l) / 2 : a === 'r' ? x - l : x, y: y, z: z, f: f || 'N', l: l }); }
  function garis(x1, y1, x2, y2, w) { P.ops.push({ t: 'l', x1: x1, y1: y1, x2: x2, y2: y2, w: w || .8 }); }
  function gambar(src, x, y, w, h) { P.ops.push({ t: 'i', src: src, x: x, y: y, w: w, h: h }); }
  function baru(kod, label) {
    P = { kod: kod, label: label, ops: [], draf: kod !== 'PK07/1' && m.status !== 'siap' }; hal.push(P); Y = 50;
    if (kod !== 'PK07/1') { teks('PK07 – Pengurusan Mesyuarat', MN_L - MN_K, 46, 9.5, 'N', 'r'); garis(MN_K, 51, MN_L - MN_K, 51); teks(kod, MN_L - MN_K, 65, 10, 'B', 'r'); Y = 82; }
    garis(MN_K, 786, MN_L - MN_K, 786); teks('Hak Cipta Terpelihara © Sektor Jaminan Kualiti, Jabatan Pendidikan Negeri Johor', MN_K, 799, 8.5); teks('01 Januari 2018  -  Keluaran 05  |  Pindaan 00', MN_K, 810, 8.5);
  }
  function tengah(s, z) { mnPecah(mnBersih(s), F.B, z || 11, MN_W).forEach(function (l) { teks(l, MN_K, Y, z || 11, 'B', 'c', MN_W); Y += 15; }); }
  function para(s, x, w, f, z, jarak) { mnPecah(mnBersih(s), F[f || 'N'], z || 10.5, w).forEach(function (l) { teks(l, x, Y, z || 10.5, f); Y += 14; }); Y += jarak == null ? 6 : jarak; }
  function maklumat(a, x, lebar) { a.forEach(function (r) { teks(r[0], x, Y, 10.5); teks(':', x + lebar, Y, 10.5); para(r[1], x + lebar + 10, MN_L - MN_K - x - lebar - 10, 'N', 10.5, 3); }); }
  function sah(h) { return h && !m.kertas ? h.tt : null; }
  function tandatangan(label, h, jawatan, lagi) {   // 签名 + 名字
    teks(label, MN_K, Y, 10.5); Y += 6; if (sah(h)) gambar(h.tt, MN_K + 6, Y, 130, 40); Y += 46;
    teks('............................................', MN_K, Y, 10.5); Y += 14; [['( ' + h.nama + ' )', 'B'], [jawatan, 'B']].concat(lagi || []).forEach(function (r) { teks(r[0], MN_K, Y, 10.5, r[1]); Y += 14; });
  }
  // 表格：lebar [栏宽], baris [[格]]；格 = 文字 | {s, f, a, img}；tinggi 最少高度
  function jadual(lebar, kepala, baris, tinggi, z) {
    z = z || 9.5; var W = lebar.reduce(function (a, b) { return a + b; }, 0);
    [kepala].concat(baris).forEach(function (r, i) {
      if (!r) return;
      var sel = r.map(function (c, k) { c = c && c.s !== undefined || c && c.img ? c : { s: c }; var f = i === 0 ? 'B' : c.f || 'N'; return { c: c, f: f, l: [].concat.apply([], String(c.s == null ? '' : c.s).split('\n').map(function (s) { return mnPecah(mnBersih(s), F[f], z, lebar[k] - 8); })) }; });
      var h = Math.max(i === 0 ? 18 : tinggi, Math.max.apply(null, sel.map(function (s) { return s.l.length * 12 + 7; })));
      if (i > 0 && Y + h > MN_BAWAH) { baru(P.kod, P.label); jadual(lebar, kepala, [], tinggi, z); }
      var x = MN_K; garis(x, Y, x + W, Y); garis(x, Y + h, x + W, Y + h); garis(x, Y, x, Y + h);
      sel.forEach(function (s, k) {
        var atas = tinggi > 40 && i > 0 ? Y + 13 : Y + (h - s.l.length * 12) / 2 + 9.3;
        if (s.c.img) gambar(s.c.img, x + 3, Y + 2, lebar[k] - 6, h - 4);
        s.l.forEach(function (t, n) { teks(t, i === 0 || s.c.a === 'c' ? x : x + 4, atas + n * 12, z, s.f, i === 0 || s.c.a === 'c' ? 'c' : '', lebar[k]); });
        x += lebar[k]; garis(x, Y, x, Y + h);
      });
      Y += h;
    });
  }

  /* ---------- PK07/1 开会通知 ---------- */
  baru('PK07/1', 'Surat Panggilan');
  gambar('jata.png', MN_K - 2, 36, 76, 57);
  ['SJK ( C ) KUO KUANG 2', 'JALAN PERSISIRAN SUTERA UTAMA,', 'TAMAN SUTERA UTAMA,', '81300 SKUDAI, JOHOR BAHRU.'].forEach(function (s, i) { teks(s, MN_K + 84, 46 + i * 13, 10, 'B'); });
  teks('http://www.facebook.com/JBC1037', MN_K + 84, 98, 9.5, 'O');
  ['Tel : 07-5591310', 'Tel : 07-5591320', 'Fax : 07-5591304'].forEach(function (s, i) { teks(s, 415, 46 + i * 13, 10, 'B'); }); teks('sjkckk2@gmail.com', 415, 98, 9.5, 'O');
  garis(MN_K, 106, MN_L - MN_K, 106, 1.1);
  teks('Ruj. Kami', 350, 122, 10.5); teks(': ' + (m.ruj || '..................................'), 404, 122, 10.5); teks('Tarikh', 350, 136, 10.5); teks(': ' + mnTk(m.cipta || m.tarikh), 404, 136, 10.5);
  Y = 160; ['Kepada:', 'Semua guru penasihat ' + U.biasa + ',', 'SJK (C) KUO KUANG 2,', 'JOHOR BAHRU.'].forEach(function (s) { teks(s, MN_K, Y, 10.5); Y += 14; });
  Y += 12; teks('Tuan/Puan,', MN_K, Y, 10.5); Y += 22; para(nm, MN_K, MN_W, 'B', 11); Y += 2; teks('Perkara di atas adalah dirujuk.', MN_K, Y, 10.5); Y += 20;
  teks('2.', MN_K, Y, 10.5); para('Sukacita dimaklumkan bahawa mesyuarat tersebut akan diadakan seperti ketentuan berikut :', MN_K + 30, MN_W - 30);
  maklumat([['Tarikh', tarikh], ['Masa', masa], ['Tempat', tempat], ['Pengerusi', png]], MN_K + 52, 62); Y += 6;
  teks('3.', MN_K, Y, 10.5); para('Agenda mesyuarat adalah seperti berikut:', MN_K + 30, MN_W - 30);
  var rapat = m.fokus.length > 9 ? 0 : 1;
  ['3.1  Kata Alu-aluan Pengerusi', '3.2  Pengesahan Minit Mesyuarat', '3.3  Perkara Berbangkit', '3.4  Fokus Mesyuarat'].forEach(function (s) { para(s, MN_K + 34, MN_W - 34, 'N', 10.5, rapat); });
  m.fokus.forEach(function (f, i) { para('3.4.' + (i + 1) + '  ' + f.t, MN_K + 58, MN_W - 58, 'N', 10.5, rapat); });
  ['3.5  Hal-hal Lain', '3.6  Penutup'].forEach(function (s) { para(s, MN_K + 34, MN_W - 34, 'N', 10.5, rapat); });
  Y += 8; if (Y > 590) baru('PK07/1', 'Surat Panggilan');
  para('Kehadiran dan kerjasama daripada pihak tuan didahului dengan ucapan terima kasih.', MN_K, MN_W); teks('Sekian.', MN_K, Y, 10.5); Y += 20;
  teks('“MALAYSIA MADANI”', MN_K, Y, 10.5, 'B'); Y += 14; teks('“BERKHIDMAT UNTUK NEGARA”', MN_K, Y, 10.5, 'B'); Y += 20;
  tandatangan('Saya yang menjalankan amanah,', gpk || { nama: 'CHING ZHI HANG' }, 'GPK KOKURIKULUM,', [['SJK(C) KUO KUANG 2.', 'B']]);

  /* ---------- PK07/2 出席表 ---------- */
  baru('PK07/2', 'Senarai Kehadiran'); ['SENARAI KEHADIRAN', nm, 'SJK ( C ) KUO KUANG 2'].forEach(function (s) { tengah(s); }); Y += 6;
  maklumat([['Tarikh', tarikh], ['Masa', masa], ['Tempat', tempat], ['Pengerusi', png]], MN_K, 62); Y += 2;
  var LB = [24, 157.6, 62, 24, 157.6, 62], c = function (s) { return { s: s, a: 'c' }; };
  function dua(kep, n, isi, tinggi) {   // 左右两排
    var b = []; for (var i = 0; i < n; i++) b.push([].concat.apply([], [i, i + n].map(function (k) { var x = isi[k]; return [c(k + 1), x ? x[0] : '', x && x[1] && x[1].img ? x[1] : c(x ? x[1] : '')]; }))); jadual(LB, ['Bil', 'Nama', kep, 'Bil', 'Nama', kep], b, tinggi || 20, 9); }
  dua('T/tangan', Math.max(8, Math.ceil(ada.length / 2)), ada.map(function (h) { return [h.nama, sah(h) ? { img: h.tt } : '']; }), 22);
  Y += 11; teks('(Gunakan helaian tambahan jika perlu)', MN_K, Y, 8.5); Y += 16;
  [['TURUT HADIR', 'T/tangan', 1, []], ['TIDAK HADIR', 'Catatan', Math.max(1, Math.ceil(tak.length / 2)), tak.map(function (h) { return [h.nama, h.sebab]; })], ['URUS SETIA', 'Catatan', 1, [[ketua.nama, '']]]].forEach(function (r) {
    if (Y + 50 > MN_BAWAH) baru('PK07/2', 'Senarai Kehadiran'); teks(r[0], MN_K, Y, 10, 'B'); Y += 5; dua(r[1], r[2], r[3], 18); Y += 17; });
  if (Y + 95 > MN_BAWAH) baru('PK07/2', 'Senarai Kehadiran'); tandatangan('Disediakan oleh:', ketua, '(KETUA ' + U.besar + ')');

  /* ---------- PK07/3 会议记录 ---------- */
  var ms = 0, tindakan = [];
  function halMinit() { baru('PK07/3', 'Minit Mesyuarat'); ms++; teks('Muka surat ' + ms, MN_L - MN_K, 810, 8.5, 'N', 'r'); }
  function muat(h) { if (Y + h > MN_BAWAH) halMinit(); }
  function no(n, s, x, lebar, f) { mnPecah(mnBersih(s), F[f || 'N'], 10.5, MN_L - MN_K - x - lebar).forEach(function (l, i) { muat(12); if (!i) teks(n, x, Y, 10.5, f); teks(l, x + lebar, Y, 10.5, f); Y += 14; }); Y += 3; }
  function tajuk(n, s) { muat(48); Y += 6; no(n, s, MN_K, 24, 'B'); }
  function siapa(s) { muat(12); teks(s, MN_L - MN_K, Y + 2, 10.5, 'X', 'r'); Y += 18; }
  halMinit(); ['SEKOLAH JENIS KEBANGSAAN CINA KUO KUANG 2', 'MINIT ' + nm].forEach(function (s) { tengah(s); }); Y += 6;
  maklumat([['Tarikh', tarikh], ['Masa', masa], ['Tempat', tempat], ['Pengerusi', png], ['Kehadiran (Bilangan)', ada.length + ' orang (rujuk PK07/2)'], ['Turut Hadir (Jika ada)', '-']], MN_K, 122);
  tajuk('1', 'KATA ALU-ALUAN PENGERUSI'); no('1.1', 'Pengerusi mengalu-alukan kehadiran semua guru penasihat ' + U.biasa + ' ke mesyuarat ini.', MN_K + 24, 30);
  no('1.2', 'Pengerusi merakamkan ucapan terima kasih atas kerjasama semua guru dalam menjalankan aktiviti kokurikulum.', MN_K + 24, 30);
  [['2', 'PENGESAHAN MINIT MESYUARAT YANG LALU', m.lalu], ['3', 'PERKARA-PERKARA BERBANGKIT', m.bangkit]].forEach(function (r) {
    tajuk(r[0], r[1]); var b = mnBaris(r[2] || 'Tidak berkaitan.'); b.forEach(function (s, i) { no(b.length > 1 ? r[0] + '.' + (i + 1) : '', s, MN_K + 24, b.length > 1 ? 30 : 0); }); });
  tajuk('4', 'FOKUS MESYUARAT');
  m.fokus.forEach(function (f, i) {
    muat(44); var mula = ms; no('4.' + (i + 1), f.t.toUpperCase(), MN_K + 24, 30, 'B'); mnBaris(f.i).forEach(function (s, k) { no('4.' + (i + 1) + '.' + (k + 1), s, MN_K + 54, 36); }); siapa(f.a + ': ' + f.o);
    if (f.a === 'Tindakan') tindakan.push([mula === ms ? String(ms) : mula + ' - ' + ms, '4.' + (i + 1), f]); });
  tajuk('5', 'HAL-HAL LAIN'); mnBaris(m.lain || 'Tiada.').forEach(function (s, i) { no('5.' + (i + 1), s, MN_K + 24, 30); }); siapa('Makluman: Semua guru penasihat');
  tajuk('6', 'PENUTUP'); no('6.1', 'Pengerusi membuat ucapan penangguhan dan mesyuarat ditangguhkan pada pukul ' + mnJam(m.tamat), MN_K + 24, 30);
  muat(128); Y += 10; tandatangan('Disediakan oleh,', ketua, '(KETUA ' + U.besar + ')', [[nb], ['Tarikh : ' + mnTk(m.tarikh)]]);

  /* ---------- PK07/4 分发记录 ---------- */
  if (m.edar) {
    baru('PK07/4', 'Rekod Edaran'); tengah('REKOD EDARAN'); Y += 6; maklumat([['Nama Dokumen', 'Minit ' + nb], ['Tarikh Edaran Dibuat', mnTk(m.tarikh)]], MN_K, 122); Y += 4;
    jadual([34, 243.3, 110, 100], ['Bil', 'Nama Guru', 'Tandatangan', 'Catatan'], ada.map(function (h, i) { return [c(i + 1), h.nama, '', '']; }), 24); Y += 20; if (Y + 95 > MN_BAWAH) baru('PK07/4', 'Rekod Edaran');
    tandatangan('Disediakan oleh:', ketua, '(KETUA ' + U.besar + ')');
  }
  /* ---------- PK07/5 回馈（手写后拍照） ---------- */
  baru('PK07/5', 'Maklum Balas'); tengah('MAKLUM BALAS MINIT MESYUARAT BIL. ' + m.bil + '/' + m.tahun); Y += 6; maklumat([['Nama Mesyuarat', nb], ['Tarikh', tarikh], ['Tempat', tempat]], MN_K, 92); Y += 4;
  jadual([46, 36, 175, 82, 148.2], ['MUKA SURAT', 'PARA', 'PERKARA', 'TINDAKAN', 'MAKLUM BALAS'], tindakan.length ? tindakan.map(function (r) { return [c(r[0]), c(r[1]), mnBaris(r[2].i || r[2].t).join('\n'), r[2].o, '']; }) : [[c('-'), c('-'), 'Tiada tindakan.', '-', '']], 84, 9);
  Y += 20; if (Y + 110 > MN_BAWAH) baru('PK07/5', 'Maklum Balas'); tandatangan('Disediakan oleh :', ketua, '(KETUA ' + U.besar + ')', [[nb]]);
  return hal;
}
function mnSvg(h) {
  var e = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  return '<svg viewBox="0 0 ' + MN_L + ' ' + MN_T + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + e(h.kod) + '" font-family="Arial,Helvetica,\'Liberation Sans\',sans-serif">' +
    (h.draf ? '<text x="298" y="470" text-anchor="middle" font-size="130" font-weight="700" fill="#B51F2B" opacity=".09" transform="rotate(-35 298 430)">DRAF</text>' : '') + h.ops.map(function (o) {
      if (o.t === 'l') return '<line x1="' + o.x1 + '" y1="' + o.y1 + '" x2="' + o.x2 + '" y2="' + o.y2 + '" stroke="#000" stroke-width="' + o.w + '"/>';
      if (o.t === 'i') return '<image href="' + e(o.src) + '" x="' + o.x + '" y="' + o.y + '" width="' + o.w + '" height="' + o.h + '"/>';
      return '<text x="' + o.x.toFixed(2) + '" y="' + o.y + '" font-size="' + o.z + '"' + (/[BX]/.test(o.f) ? ' font-weight="700"' : '') + (/[OX]/.test(o.f) ? ' font-style="italic"' : '') + ' textLength="' + o.l.toFixed(2) + '" lengthAdjust="spacingAndGlyphs" xml:space="preserve">' + e(o.s) + '</text>';
    }).join('') + '</svg>';
}
async function mnFon(d) { var S = PDFLib.StandardFonts; return { N: await d.embedFont(S.Helvetica), B: await d.embedFont(S.HelveticaBold), O: await d.embedFont(S.HelveticaOblique), X: await d.embedFont(S.HelveticaBoldOblique) }; }
async function mnPdf(m, pilih) {   // pilih(hal) = 只要这些页
  var d = await PDFLib.PDFDocument.create(), F = await mnFon(d), img = {}, L = mnSusun(m, F).filter(pilih || function () { return true; }), hitam = PDFLib.rgb(0, 0, 0);
  for (var i = 0; i < L.length; i++) {
    var pg = d.addPage([MN_L, MN_T]);
    if (L[i].draf) pg.drawText('DRAF', { x: 150, y: 250, size: 130, font: F.B, color: PDFLib.rgb(.71, .12, .17), opacity: .09, rotate: PDFLib.degrees(35) });
    for (var k = 0; k < L[i].ops.length; k++) {
      var o = L[i].ops[k];
      if (o.t === 'l') pg.drawLine({ start: { x: o.x1, y: MN_T - o.y1 }, end: { x: o.x2, y: MN_T - o.y2 }, thickness: o.w, color: hitam });
      else if (o.t === 't') pg.drawText(o.s, { x: o.x, y: MN_T - o.y, size: o.z, font: F[o.f], color: hitam });
      else {
        var g = img[o.src] || (img[o.src] = await d.embedPng(o.src.slice(0, 5) === 'data:' ? o.src : await (await fetch(o.src)).arrayBuffer()));
        var s = Math.min(o.w / g.width, o.h / g.height), w = g.width * s, h = g.height * s; pg.drawImage(g, { x: o.x + (o.w - w) / 2, y: MN_T - o.y - (o.h + h) / 2, width: w, height: h });
      }
    }
  }
  d.setTitle('MINIT MESYUARAT'); return d;
}
