/* 学校证书排版（A4 直，单位 mm）。预览（SVG）和 PDF 用同一份 sjSusun()，所以看到的 = 印出来的。
   改校长名字 / 固定字：改这里，再把 index.html 的 reka.js?v= 加 1。 */
var SJ_GB = 'PHANG OI MEI';
var SJ_BULAN = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
var SJ_R = '#A81C28', SJ_G = '#B98A2B', SJ_D = '#2B2420', SJ_E = '#B07D12';   // SJ_E = 标题金色（用户 2026-12-31）
var SJ_K = '#F5C71A';   // 校徽黄
var SJ_NANAS = ['M0 -3.0C2.76 -3.0 5 -0.22 5 3.2C5 6.62 2.76 9.4 0 9.4C-2.76 9.4 -5 6.62 -5 3.2C-5 -0.22 -2.76 -3.0 0 -3.0Z', 'M-0.78 -2.82L4.79 4.14L5.13 3.86L-0.43 -3.09ZM-2.89 -1.86L4.00 6.75L4.34 6.48L-2.55 -2.14ZM-4.34 -0.08L2.55 8.54L2.89 8.26L-4.00 -0.35ZM-5.13 2.54L0.43 9.49L0.78 9.22L-4.79 2.26ZM-4.79 4.14L0.78 -2.82L0.43 -3.09L-5.13 3.86ZM-4.00 6.75L2.89 -1.86L2.55 -2.14L-4.34 6.48ZM-2.55 8.54L4.34 -0.08L4.00 -0.35L-2.89 8.26ZM-0.43 9.49L5.13 2.54L4.79 2.26L-0.78 9.22Z', 'M-.9 -2.6C-1.6 -5 -1.2 -7.6 0 -10C1.2 -7.6 1.6 -5 .9 -2.6ZM-1 -2.7C-2.2 -4.4 -3.4 -6.4 -3.6 -8.6C-1.9 -7.6 -.9 -5.4 -.2 -2.9ZM1 -2.7C2.2 -4.4 3.4 -6.4 3.6 -8.6C1.9 -7.6 .9 -5.4 .2 -2.9ZM-1.3 -2.5C-3 -3.2 -4.8 -4.4 -5.6 -6.2C-3.6 -6 -1.8 -4.6 -.4 -2.9ZM1.3 -2.5C3 -3.2 4.8 -4.4 5.6 -6.2C3.6 -6 1.8 -4.6 .4 -2.9Z'];   // 黄梨：身体、格纹、叶子
var SJ_BUKU = ['M-.35 -4.2C-2.6 -6 -6 -6.2 -9 -5.2L-9 5C-6 4 -2.6 4.2 -.35 6ZM.35 -4.2C2.6 -6 6 -6.2 9 -5.2L9 5C6 4 2.6 4.2 .35 6Z', 'M-2 -3.1C-3.8 -4.10 -5.6 -4.20 -7.4 -3.90L-7.4 -3.40C-5.6 -3.70 -3.8 -3.60 -2 -2.60ZM2 -3.1C3.8 -4.10 5.6 -4.20 7.4 -3.90L7.4 -3.40C5.6 -3.70 3.8 -3.60 2 -2.60ZM-2 -0.7C-3.8 -1.70 -5.6 -1.80 -7.4 -1.50L-7.4 -1.00C-5.6 -1.30 -3.8 -1.20 -2 -0.20ZM2 -0.7C3.8 -1.70 5.6 -1.80 7.4 -1.50L7.4 -1.00C5.6 -1.30 3.8 -1.20 2 -0.20ZM-2 1.7C-3.8 0.70 -5.6 0.60 -7.4 0.90L-7.4 1.40C-5.6 1.10 -3.8 1.20 -2 2.20ZM2 1.7C3.8 0.70 5.6 0.60 7.4 0.90L7.4 1.40C5.6 1.10 3.8 1.20 2 2.20Z'];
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
  // 边框：细金框 + 斜角（校徽红黄）+ 黄梨、书本（用户 2026-12-31：不要中国风；要有国光二校特征）
  function isi(d, warna) { o.push({ t: 'p', d: d, x: 0, y: 0, s: 1, warna: warna }); }
  kotak(0, 0, 210, 297, '#FFFDF7'); kotak(7, 7, 196, 283, null, SJ_G, .9); kotak(10, 10, 190, 277, null, SJ_G, .3);
  isi('M7 7L51 7L7 51Z', SJ_R); isi('M55 7L61.5 7L7 61.5L7 55Z', SJ_K); isi('M64 7L65.5 7L7 65.5L7 64Z', SJ_R);
  isi('M203 290L159 290L203 246Z', SJ_R); isi('M155 290L148.5 290L203 235.5L203 242Z', SJ_K); isi('M146 290L144.5 290L203 231.5L203 233Z', SJ_R);
  // 校徽里的黄梨（左上）、书本（右下）
  function nanas(x, y, s, a, b) { o.push({ t: 'p', d: SJ_NANAS[0], x: x, y: y, s: s, warna: a }, { t: 'p', d: SJ_NANAS[1], x: x, y: y, s: s, warna: b }, { t: 'p', d: SJ_NANAS[2], x: x, y: y, s: s, warna: a }); }
  nanas(20.5, 21.5, 1.05, SJ_K, SJ_R);
  o.push({ t: 'p', d: SJ_BUKU[0], x: 188, y: 276.5, s: .95, warna: SJ_K }, { t: 'p', d: SJ_BUKU[1], x: 188, y: 276.5, s: .95, warna: SJ_R });
  o.push({ t: 'i', x: 30, y: 88, w: 150, h: 150, a: .1 });    // 校徽水印
  o.push({ t: 'i', x: 87, y: 22, w: 36, h: 36, a: 1 });
  teks(67.5, [['MB', 'SEKOLAH JENIS KEBANGSAAN (CINA)']], 5.4, SJ_D, { ls: .25 });
  teks(75.5, [['MB', 'KUO KUANG 2']], 6.6, SJ_D, { ls: .4 });
  teks(82, [['MM', 'JOHOR BAHRU, JOHOR']], 3.9, SJ_D, { ls: .6 });
  var ikut = x.pencapaian === 'PENYERTAAN', ac = up(x.acara), pr = up(x.program);
  teks(105, [['LB', ikut ? 'SIJIL PENYERTAAN' : 'SIJIL PENCAPAIAN']], 15, ikut ? SJ_R : SJ_E, { ls: 1 });
  garis('M64.5 114L97.5 114M112.5 114L145.5 114', SJ_G, .6); nanas(105, 114, .5, SJ_G, '#FFFDF7');
  teks(128, [['LI', 'Dengan ini disahkan bahawa']], 5.6, SJ_D);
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
