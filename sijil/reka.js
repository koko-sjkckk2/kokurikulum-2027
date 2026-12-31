/* 学校证书排版（A4 直，单位 mm）。预览（SVG）和 PDF 用同一份 sjSusun()，所以看到的 = 印出来的。
   改校长名字 / 固定字：改这里，再把 index.html 的 reka.js?v= 加 1。 */
var SJ_GB = 'PHANG OI MEI';
var SJ_BULAN = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
var SJ_R = '#A81C28', SJ_G = '#B98A2B', SJ_D = '#2B2420', SJ_E = '#B07D12';   // SJ_E = 标题金色（用户 2026-12-31）
function sjTarikh(iso) { var p = String(iso || '').split('-'); return p.length === 3 ? +p[2] + ' ' + SJ_BULAN[+p[1] - 1] + ' ' + p[0] : ''; }
function sjSusun(x, contoh) {   // x = {nama, kelas, acara, pencapaian, program, tarikh, siri}
  var o = [], H = window.SIJIL_HURUF;
  function kotak(x, y, w, h, isi, garis, tebal) { o.push({ t: 'r', x: x, y: y, w: w, h: h, isi: isi, garis: garis, tebal: tebal }); }
  function garis(d, warna, tebal) { o.push({ t: 'g', d: d, warna: warna, tebal: tebal }); }
  function lebar(bhg, sz, ls) { var w = 0, n = 0; bhg.forEach(function (b) { String(b[1]).split('').forEach(function (c) { var g = H[b[0]][c]; if (g) { w += g[0] * sz / 1000; n++; } }); }); return w + ls * Math.max(0, n - 1); }
  function teks(y, bhg, sz, warna, op) {   // bhg = [[字体, 字], …]；太长自动缩小
    op = op || {}; var ls = op.ls || 0, w = lebar(bhg, sz, ls), max = op.max || 168;
    if (w > max) { ls *= max / w; sz *= max / w; w = lebar(bhg, sz, ls); }
    var cx = op.x != null ? op.x : 105 - w / 2;
    bhg.forEach(function (b) { String(b[1]).split('').forEach(function (c) { var g = H[b[0]][c]; if (!g) return; if (g[1]) o.push({ t: 'p', d: g[1], x: cx, y: y, s: sz / 1000, warna: warna, a: op.a }); cx += g[0] * sz / 1000 + ls; }); });
  }
  var up = function (s) { return String(s || '').toUpperCase().replace(/[’‘`]/g, "'").replace(/[–—]/g, '-'); };
  kotak(0, 0, 210, 297, '#FFFDF7'); kotak(7, 7, 196, 283, null, SJ_R, 2.6); kotak(10.6, 10.6, 188.8, 275.8, null, SJ_G, .7);
  [[14, 14, 1, 1], [196, 14, -1, 1], [14, 283, 1, -1], [196, 283, -1, -1]].forEach(function (b) {
    var P = function (l) { return l.map(function (q, i) { return (i ? 'L' : 'M') + (b[0] + b[2] * q[0]) + ' ' + (b[1] + b[3] * q[1]); }).join(''); };
    garis(P([[0, 26], [0, 0], [26, 0]]) + P([[4, 20], [4, 4], [20, 4]]) + P([[4, 12], [12, 12], [12, 4]]) + P([[8, 8], [16, 8], [16, 16], [8, 16], [8, 8]]), SJ_G, .9);
  });
  o.push({ t: 'i', x: 30, y: 88, w: 150, h: 150, a: .1 });    // 校徽水印
  o.push({ t: 'i', x: 87, y: 22, w: 36, h: 36, a: 1 });
  teks(67.5, [['MB', 'SEKOLAH JENIS KEBANGSAAN (CINA)']], 5.4, SJ_D, { ls: .25 });
  teks(75.5, [['MB', 'KUO KUANG 2']], 6.6, SJ_D, { ls: .4 });
  teks(82, [['MM', 'JOHOR BAHRU, JOHOR']], 3.9, SJ_D, { ls: .6 });
  var ikut = x.pencapaian === 'PENYERTAAN', ac = up(x.acara), pr = up(x.program);
  teks(105, [['LB', ikut ? 'SIJIL PENYERTAAN' : 'SIJIL PENCAPAIAN']], 15, ikut ? SJ_R : SJ_E, { ls: 1 });
  garis('M64.5 112L97.5 112M112.5 112L145.5 112', SJ_G, .6); o.push({ t: 'p', d: 'M0 -2.5L2.5 0L0 2.5L-2.5 0Z', x: 105, y: 112, s: 1, warna: SJ_G });
  teks(127, [['LI', 'Dengan ini disahkan bahawa']], 5.6, SJ_D);
  teks(143, [['LB', up(x.nama)]], 11.5, SJ_D);
  teks(152, [['LR', 'Kelas ' + up(x.kelas)]], 5.4, SJ_D);
  teks(168, [['LI', ikut ? 'telah menyertai' : 'telah berjaya mendapat']], 5.6, SJ_D);
  var y;
  if (ikut) {
    teks(183, [['LB', ac || pr]], 9.5, SJ_R, { ls: .4 }); y = 196;
    if (ac) { teks(y, [['LB', pr]], 6, SJ_D); y += 10; }
  } else {
    teks(184, [['LB', up(x.pencapaian)]], 13, SJ_R, { ls: 1.5 }); y = 197;
    if (ac) { teks(y, [['LR', 'dalam acara']], 5.4, SJ_D); teks(y + 9, [['LB', ac]], 6, SJ_D); y += 20; }
    teks(y, [['LB', pr]], 6, SJ_D); y += 10;
  }
  teks(y, [['LR', 'pada ' + sjTarikh(x.tarikh)]], 5.4, SJ_D);
  garis('M65 262L145 262', SJ_D, .35);
  teks(268, [['MB', SJ_GB]], 4.6, SJ_D); teks(273.6, [['MM', 'Guru Besar']], 4, SJ_D);
  if (x.siri) teks(281.5, [['MM', 'No. Siri: ' + x.siri]], 3.3, SJ_D);
  if (contoh) teks(281.5, [['MB', 'CONTOH - BELUM DILULUSKAN']], 3.2, SJ_R);
  return o;
}
function sjSvg(x, contoh) {
  return '<svg viewBox="0 0 210 297" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Sijil">' + sjSusun(x, contoh).map(function (e) {
    if (e.t === 'r') return '<rect x="' + e.x + '" y="' + e.y + '" width="' + e.w + '" height="' + e.h + '" fill="' + (e.isi || 'none') + '"' + (e.garis ? ' stroke="' + e.garis + '" stroke-width="' + e.tebal + '"' : '') + '/>';
    if (e.t === 'g') return '<path d="' + e.d + '" fill="none" stroke="' + e.warna + '" stroke-width="' + e.tebal + '"/>';
    if (e.t === 'i') return '<image href="../img/logo.png" x="' + e.x + '" y="' + e.y + '" width="' + e.w + '" height="' + e.h + '" opacity="' + e.a + '"/>';
    return '<path d="' + e.d + '" fill="' + e.warna + '" transform="translate(' + e.x.toFixed(3) + ' ' + e.y + ') scale(' + e.s.toFixed(5) + ')"/>';
  }).join('') + '</svg>';
}
async function sjPdf(senarai, maju) {   // 一人一页 A4 直
  var K = 595.28 / 210, TG = 841.89, out = await PDFLib.PDFDocument.create();
  var logo = await out.embedPng(await (await fetch('../img/logo.png')).arrayBuffer());
  var w = function (h) { return PDFLib.rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255); };
  for (var i = 0; i < senarai.length; i++) {
    var pg = out.addPage([595.28, TG]);
    sjSusun(senarai[i], false).forEach(function (e) {
      if (e.t === 'r') { var q = { x: e.x * K, y: TG - (e.y + e.h) * K, width: e.w * K, height: e.h * K }; if (e.isi) q.color = w(e.isi); if (e.garis) { q.borderColor = w(e.garis); q.borderWidth = e.tebal * K; } pg.drawRectangle(q); }
      else if (e.t === 'g') pg.drawSvgPath(e.d, { x: 0, y: TG, scale: K, borderColor: w(e.warna), borderWidth: e.tebal });   // 线宽跟着 scale 放大
      else if (e.t === 'i') pg.drawImage(logo, { x: e.x * K, y: TG - (e.y + e.h) * K, width: e.w * K, height: e.h * K, opacity: e.a });
      else pg.drawSvgPath(e.d, { x: e.x * K, y: TG - e.y * K, scale: e.s * K, color: w(e.warna) });
    });
    if (i % 10 === 9) { if (maju) maju(i + 1); await new Promise(function (r) { setTimeout(r, 0); }); }
  }
  out.setTitle('SIJIL SEKOLAH'); return out.save();
}
