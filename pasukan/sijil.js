/* ================= 打印证书 Sijil（2026-12-20） =================
   方法 A：Excel → Word 合并列印（Mail Merge）
   方法 B：上载主办单位的空白 sijil（PDF / 照片）→ 在画面上拖名字等栏位 → 产生全队 PDF 直接打印
           可选「只印文字」：印在主办单位给的实体 sijil 纸上
   位置存在浏览器（每支队伍各自记住）。 */
var SJ = null;
var SJ_MEDAN = [
  ['nama', 'Nama murid 学生名字'], ['ic', 'No. KP 身份证'], ['kelas', 'Kelas 班级'], ['sekolah', 'Sekolah 学校'],
  ['program', 'Pertandingan 比赛名称'], ['tarikh', 'Tarikh 日期'], ['teks', 'Teks sendiri 自订文字']
];
function sjNilai(k, m, s) {
  return { nama: m.nama, ic: (s && s.mic) || '', kelas: m.kelas, sekolah: 'SJK (C) KUO KUANG 2', program: T.nama, tarikh: julat(T), teks: SJ.teks || '' }[k] || '';
}
function sjSimpanTetapan() { try { localStorage.setItem('sijil_' + T.id, JSON.stringify({ f: SJ.f, font: SJ.font, teks: SJ.teks, tanpa: SJ.tanpa })); } catch (e) {} }
function sijil() {
  var lama = null; try { lama = JSON.parse(localStorage.getItem('sijil_' + T.id) || 'null'); } catch (e) {}
  SJ = { f: (lama && lama.f) || [], font: (lama && lama.font) || 'TimesRomanBold', teks: (lama && lama.teks) || '', tanpa: !!(lama && lama.tanpa),
         bg: null, W: 0, H: 0, jenis: null, bytes: null, pilih: -1, siapa: 'semua' };
  main('<button class="back" onclick="buka(' + T.id + ')">‹ Kembali 返回</button>' +
    '<div class="box"><h2>🎓 Cetak sijil · 打印证书</h2><p class="mut">' + esc(T.nama) + ' · ' + T.ahli.length + ' murid 位学生</p>' +
    '<h3>Cara A 方法 A： Excel + Word (Mail Merge)</h3>' +
    '<p class="mut" style="margin:0 0 8px">' + dwi('Muat turun Excel → buka templat sijil dalam Word → <b>Mailings › Select Recipients › Use an Existing List</b> (pilih Excel ini) → <b>Insert Merge Field</b> (Nama Murid, No. KP Murid…) → <b>Finish &amp; Merge › Print Documents</b>.', '下载 Excel → 在 Word 打开证书模板 → 邮件 › 选择收件人 › 使用现有列表（选这个 Excel）→ 插入合并域（Nama Murid、No. KP Murid…）→ 完成并合并 › 打印。', '<br data-dua>') + '</p>' +
    '<button class="btn sm ghost" id="b-xlsx" onclick="xlsx()">📊 Muat turun Excel 下载 Excel</button>' +
    '<h3 style="margin-top:18px">Cara B: cetak terus 方法 B：直接产生 PDF</h3>' +
    '<p class="mut" style="margin:0 0 8px">Muat naik sijil kosong (PDF atau gambar) daripada penganjur, letakkan nama di tempat yang betul, kemudian jana PDF untuk semua murid. 上载主办单位给的空白证书（PDF 或照片），把名字拖到正确位置，再产生全队 PDF。</p>' +
    '<input type="file" id="sj-fail" accept="application/pdf,image/*" onchange="sjMuat(this.files[0])" aria-label="Sijil kosong 空白证书"></div>' +
    '<div id="sj-kerja" hidden>' +
    '<div class="box"><div class="stage" id="sj-stage"><canvas id="sj-cv"></canvas></div>' +
    '<p class="mut" style="margin:6px 0 0">Seret kotak untuk ubah kedudukan. Pratonton guna murid pertama. 拖动方框调整位置；预览用第一位学生。</p></div>' +
    '<div class="box"><h3 style="margin-top:0">Medan 栏位</h3><div class="chips" id="sj-tambah"></div><div id="sj-alat" style="margin-top:8px"></div>' +
    '<div id="sj-teksbox" hidden><label class="f" for="sj-teks">Teks sendiri (sama untuk semua) 自订文字（全部一样）</label><input type="text" id="sj-teks" oninput="SJ.teks=this.value;sjLukis();sjSimpanTetapan()"></div>' +
    '<div class="two" style="margin-top:10px"><div><label class="f" for="sj-font">Huruf 字体</label><select id="sj-font" onchange="SJ.font=this.value;sjLukis();sjSimpanTetapan()">' +
    [['TimesRomanBold', 'Times Bold'], ['TimesRoman', 'Times'], ['HelveticaBold', 'Arial/Helvetica Bold'], ['Helvetica', 'Arial/Helvetica']].map(function (x) { return '<option value="' + x[0] + '">' + x[1] + '</option>'; }).join('') + '</select></div>' +
    '<div><label class="f" for="sj-siapa">Murid 学生</label><select id="sj-siapa" onchange="SJ.siapa=this.value"><option value="semua">Semua murid 全部 (' + T.ahli.length + ')</option><option value="isi">Hanya yang sudah isi borang 只限已填同意书</option></select></div></div>' +
    '<label style="display:flex;gap:8px;align-items:flex-start;margin-top:12px;font-size:14px"><input type="checkbox" id="sj-tanpa" style="width:20px;height:20px;flex:none" onchange="SJ.tanpa=this.checked;sjSimpanTetapan()"> <span>' + dwi('<b>Cetak teks sahaja</b> (atas kertas sijil sebenar daripada penganjur)', '<b>只印文字</b>（印在主办单位给的实体证书纸上）') + '</span></label>' +
    '<div id="sj-msg" style="margin-top:10px"></div><button class="btn full" id="sj-jana" onclick="sjJana()">🖨 Jana PDF sijil 产生证书 PDF</button></div></div>');
  $('sj-font').value = SJ.font; $('sj-tanpa').checked = SJ.tanpa; $('sj-teks').value = SJ.teks;
  if (!ST) status();
}
async function sjMuat(file) {
  if (!file) return;
  $('sj-kerja').hidden = false;
  var cv = $('sj-cv'), cx = cv.getContext('2d');
  try {
    SJ.bytes = new Uint8Array(await file.arrayBuffer());
    if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
      await skrip('https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js');
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
      var doc = await pdfjsLib.getDocument({ data: SJ.bytes.slice() }).promise, pg = await doc.getPage(1);
      var v1 = pg.getViewport({ scale: 1 }); SJ.W = v1.width; SJ.H = v1.height; SJ.jenis = 'pdf';
      var vp = pg.getViewport({ scale: Math.min(2, 1600 / v1.width) });
      cv.width = vp.width; cv.height = vp.height;
      await pg.render({ canvasContext: cx, viewport: vp }).promise;
    } else {
      var img = await new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = URL.createObjectURL(file); });
      var s = Math.min(1, 1600 / img.naturalWidth);
      cv.width = Math.round(img.naturalWidth * s); cv.height = Math.round(img.naturalHeight * s);
      cx.drawImage(img, 0, 0, cv.width, cv.height);
      // 照片 → A4（按方向），整张铺满
      var land = img.naturalWidth > img.naturalHeight; SJ.W = land ? 841.89 : 595.28; SJ.H = land ? 595.28 : 841.89; SJ.jenis = 'img';
      SJ.img = cv.toDataURL('image/jpeg', 0.92);
    }
  } catch (e) { $('sj-msg').innerHTML = '<div class="msg err">Fail tidak dapat dibaca 读不到这个文件：' + esc(errT(e)) + '</div>'; return; }
  if (!SJ.f.length) SJ.f = [{ k: 'nama', x: 0.5, y: 0.5, pt: 20, al: 'c' }];
  sjAlat(); sjLukis();
  $('sj-stage').scrollIntoView({ block: 'start' });
}
function sjAlat() {
  $('sj-tambah').innerHTML = SJ_MEDAN.map(function (m) {
    var on = SJ.f.some(function (f) { return f.k === m[0]; });
    return '<button type="button" class="' + (on ? 'on' : '') + '" onclick="sjTogol(\'' + m[0] + '\')">' + (on ? '✓ ' : '＋ ') + m[1] + '</button>';
  }).join('');
  $('sj-teksbox').hidden = !SJ.f.some(function (f) { return f.k === 'teks'; });
  $('sj-alat').innerHTML = SJ.f.map(function (f, i) {
    var nm = SJ_MEDAN.filter(function (m) { return m[0] === f.k; })[0][1];
    return '<div class="tool"><span><b>' + esc(nm) + '</b></span>' +
      '<label class="mut">pt <input type="number" min="6" max="72" value="' + f.pt + '" style="width:64px" oninput="SJ.f[' + i + '].pt=+this.value||12;sjLukis();sjSimpanTetapan()" aria-label="Saiz huruf 字号"></label>' +
      '<select onchange="SJ.f[' + i + '].al=this.value;sjLukis();sjSimpanTetapan()" aria-label="Jajaran 对齐"><option value="c"' + (f.al === 'c' ? ' selected' : '') + '>Tengah 置中</option><option value="l"' + (f.al === 'l' ? ' selected' : '') + '>Kiri 靠左</option></select>' +
      '<button class="btn sm ghost" type="button" onclick="SJ.f.splice(' + i + ',1);sjAlat();sjLukis();sjSimpanTetapan()" aria-label="Buang">×</button></div>';
  }).join('');
}
function sjTogol(k) {
  var i = SJ.f.findIndex(function (f) { return f.k === k; });
  if (i >= 0) SJ.f.splice(i, 1);
  else SJ.f.push({ k: k, x: 0.5, y: Math.min(0.9, 0.5 + 0.07 * SJ.f.length), pt: k === 'nama' ? 20 : 14, al: 'c' });
  sjAlat(); sjLukis(); sjSimpanTetapan();
}
function sjLukis() {   // 画面上的可拖动方框（大小按真实 pt 换算）
  var st = $('sj-stage'); if (!st || !SJ.W) return;
  Array.prototype.forEach.call(st.querySelectorAll('.fld'), function (e) { e.remove(); });
  var m = T.ahli[0], s = (ST || []).filter(function (x) { return x.no === m.no; })[0], skala = st.clientWidth / SJ.W;
  var serif = /Times/.test(SJ.font), tebal = /Bold/.test(SJ.font);
  SJ.f.forEach(function (f, i) {
    var d = document.createElement('div');
    d.className = 'fld' + (f.al === 'l' ? ' l' : '') + (SJ.pilih === i ? ' on' : '');
    d.textContent = sjNilai(f.k, m, s) || ('[' + f.k + ']');
    d.style.left = (f.x * 100) + '%'; d.style.top = (f.y * 100) + '%';
    d.style.fontSize = (f.pt * skala) + 'px'; d.style.fontFamily = serif ? '"Times New Roman",Times,serif' : 'Arial,Helvetica,sans-serif'; d.style.fontWeight = tebal ? '700' : '400';
    d.onpointerdown = function (e) {
      e.preventDefault(); d.setPointerCapture(e.pointerId); SJ.pilih = i;
      Array.prototype.forEach.call(st.querySelectorAll('.fld'), function (x) { x.classList.remove('on'); }); d.classList.add('on');
      var b = st.getBoundingClientRect(), ox = e.clientX - (b.left + f.x * b.width), oy = e.clientY - (b.top + f.y * b.height);
      d.onpointermove = function (ev) {
        f.x = Math.max(0, Math.min(1, (ev.clientX - ox - b.left) / b.width)); f.y = Math.max(0, Math.min(1, (ev.clientY - oy - b.top) / b.height));
        d.style.left = (f.x * 100) + '%'; d.style.top = (f.y * 100) + '%';
      };
      d.onpointerup = d.onpointercancel = function () { d.onpointermove = null; sjSimpanTetapan(); };
    };
    st.appendChild(d);
  });
}
window.addEventListener('resize', function () { if (SJ && SJ.W && $('sj-stage')) sjLukis(); });
function sjBersih(t, font) {   // 标准字体只支持拉丁字母：其他字去掉
  var o = ''; for (var i = 0; i < t.length; i++) { try { font.encodeText(t[i]); o += t[i]; } catch (e) {} }
  return o.replace(/\s+/g, ' ').trim();
}
async function sjJana() {
  var b = $('sj-jana'), t = b.textContent; b.disabled = true; b.textContent = 'Menjana… 产生中…'; $('sj-msg').innerHTML = '';
  try {
    if (!SJ.f.length) throw new Error('Sila tambah sekurang-kurangnya satu medan. 请至少加一个栏位。');
    await pdfLib();
    var by = {}; (ST || []).forEach(function (s) { by[s.no] = s; });
    var murid = T.ahli.filter(function (m) { return SJ.siapa === 'semua' || (by[m.no] || {}).masa; });
    if (!murid.length) throw new Error('Tiada murid. 没有学生。');
    if (SJ.f.some(function (f) { return f.k === 'ic'; }) && murid.some(function (m) { return !(by[m.no] || {}).mic; }))
      $('sj-msg').innerHTML = '<div class="msg warn">Sebahagian murid belum isi borang — No. KP kosong pada sijil mereka. 部分学生还没填同意书，证书上的身份证号码会是空的。</div>';
    var out = await PDFLib.PDFDocument.create(), font = await out.embedFont(PDFLib.StandardFonts[SJ.font]);
    var asal = null, bg = null;
    if (!SJ.tanpa) {
      if (SJ.jenis === 'pdf') asal = await PDFLib.PDFDocument.load(SJ.bytes, { ignoreEncryption: true });
      else bg = await out.embedJpg(Uint8Array.from(atob(SJ.img.split(',')[1]), function (c) { return c.charCodeAt(0); }));
    }
    for (var i = 0; i < murid.length; i++) {
      var m = murid[i], pg;
      if (asal) { pg = (await out.copyPages(asal, [0]))[0]; out.addPage(pg); }
      else { pg = out.addPage([SJ.W, SJ.H]); if (bg) pg.drawImage(bg, { x: 0, y: 0, width: SJ.W, height: SJ.H }); }
      var W = pg.getWidth(), H = pg.getHeight();
      SJ.f.forEach(function (f) {
        var tx = sjBersih(sjNilai(f.k, m, by[m.no]), font); if (!tx) return;
        var w = font.widthOfTextAtSize(tx, f.pt), x = f.x * W - (f.al === 'c' ? w / 2 : 0), y = (1 - f.y) * H - f.pt * 0.33;
        pg.drawText(tx, { x: x, y: y, size: f.pt, font: font, color: PDFLib.rgb(0, 0, 0) });
      });
    }
    bukaBlob(new Blob([await out.save()], { type: 'application/pdf' }), namaFail('SIJIL ' + T.nama) + '.pdf');
    $('sj-msg').innerHTML += '<div class="msg ok">✓ ' + murid.length + ' ' + dwi('sijil. Semasa cetak, pilih saiz kertas yang sama dan skala 100% (Actual size).', '张证书。打印时选同样纸张大小、缩放 100%（实际大小）。') + '</div>';
  } catch (e) { $('sj-msg').innerHTML = '<div class="msg err">' + esc(errT(e)) + '</div>'; }
  b.disabled = false; b.textContent = t;
}
