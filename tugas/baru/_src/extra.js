/* ===== 2027 新版：页面切换（#/、#/guru、#/guru/info、#/murid/cari…，手机返回键也能用） ===== */
var RUTE = '';
function route() {
  if (!D) return;
  var h = location.hash.replace(/^#\/?/, ''), p = h.split('/'), pg = p[0] || '', sub = p[1] || '';
  if (pg !== 'guru' && pg !== 'murid') { pg = ''; sub = ''; }
  var baru = pg + '/' + sub;
  ['phome', 'pguru', 'pmurid'].forEach(function (id) {
    document.getElementById(id).classList.toggle('on', id === (pg ? 'p' + pg : 'phome'));
  });
  if (pg === 'guru') {
    var ok = ['info', 'surat', 'bahan', 'foto', 'fb'].indexOf(sub) >= 0;
    document.getElementById('gmenu').hidden = ok;
    document.getElementById('gsub').hidden = !ok;
    ['info', 'surat', 'bahan', 'foto', 'fb'].forEach(function (k) { document.getElementById('gs-' + k).hidden = k !== sub; });
    if (sub === 'surat') suratBuka();
    if (sub === 'foto') fotoBuka();
    if (sub === 'fb') fbBuka();
  }
  if (pg === 'murid') {
    if (['bakat', 'pt', 'cari', 'cetak'].indexOf(sub) >= 0) { if (MV !== sub) masuk(sub); }
    else kembali();
  }
  // 2026-12-21：只留顶上返回箭头 → 分页里回上一层（教师 / 学生管理），菜单页回首页
  ['guru', 'murid'].forEach(function (k) {
    var h = document.querySelector('#p' + k + ' .home');
    if (h) { var naik = pg === k && sub; h.setAttribute('href', naik ? '#/' + k : '#/'); h.setAttribute('aria-label', naik ? 'Kembali 返回上一层' : 'Laman Utama 首页'); }
  });
  var r = '#/' + (pg ? pg + (sub ? '/' + sub : '') : '');
  Array.prototype.forEach.call(document.querySelectorAll('.side a.n'), function (a) {
    var d = a.getAttribute('data-r');
    a.classList.toggle('on', d === (r === '#/' ? '' : r));
    if (d === (r === '#/' ? '' : r)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  if (baru !== RUTE) { RUTE = baru; window.scrollTo(0, 0); }
  slidesMula(pg || 'utama');
}
window.addEventListener('hashchange', route);
// 旧的 kembali()（返回 Pengurusan Murid 菜单）也走网址，返回键才一致
var _kembali = kembali;
kembali = function () { _kembali(); if (/^#\/murid\/./.test(location.hash)) location.hash = '#/murid'; };

/* ===== 照片轮播：照片来自 Drive「09 GAMBAR LAMAN WEB 2027」（Apps Script ?api=gambar）===== */
var GB = null, GBI = {}, SL = {};
var RM = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
function gbSenarai() {
  if (!GB) GB = lapor({ jenis: 'baca', api: 'gambar' }, true)   // 2026-12-20：要登入
    .then(function (d) { return d && d.gambar ? d.gambar : null; }).catch(function () { return null; });
  return GB;
}
function gbImej(id) {
  if (!GBI[id]) GBI[id] = lapor({ jenis: 'baca', api: 'gambar', id: id }, true)
    .then(function (d) { return d && d.ok ? d.data : null; }).catch(function () { return null; });
  return GBI[id];
}
function slidesMula(k) {
  var el = document.getElementById('sl-' + k);
  if (!el || SL[k]) return;
  var s = SL[k] = { el: el, l: [], i: 0, t: null };
  gbSenarai().then(function (g) {
    var l = g && g[k] ? g[k] : [];
    if (!l.length) return;
    s.l = l;
    // 第一张照片读好才换掉原本的预设照片
    gbImej(l[0].id).then(function (src) {
      if (!src) return;
      el.innerHTML = '';
      s.img = l.map(function (x, n) {
        var im = document.createElement('img'); im.alt = x.t.replace(/\.[a-z]+$/i, ''); if (n === 0) { im.src = src; im.className = 'on'; }
        el.appendChild(im); return im;
      });
      if (l.length > 1) {
        var dots = document.createElement('div'); dots.className = 'dots';
        s.dots = l.map(function (x, n) {
          var b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Gambar ' + (n + 1) + ' / ' + l.length);
          b.innerHTML = '<span></span>'; b.onclick = function () { slidesKe(k, n); slidesJalan(k); };
          if (n === 0) b.className = 'on';
          dots.appendChild(b); return b;
        });
        el.appendChild(dots);
        gbImej(l[1].id);
        slidesJalan(k);
      }
    });
  });
}
function slidesKe(k, n) {
  var s = SL[k]; if (!s || !s.img) return;
  gbImej(s.l[n].id).then(function (src) {
    if (!src) return;
    if (!s.img[n].src) s.img[n].src = src;
    s.img.forEach(function (im, j) { im.className = j === n ? 'on' : ''; });
    s.dots.forEach(function (b, j) { b.className = j === n ? 'on' : ''; });
    s.i = n;
    gbImej(s.l[(n + 1) % s.l.length].id);   // 先读下一张
  });
}
function slidesJalan(k) {
  var s = SL[k]; clearInterval(s.t);
  if (RM.matches || s.l.length < 2) return;
  s.t = setInterval(function () { if (s.el.offsetParent) slidesKe(k, (s.i + 1) % s.l.length); }, 5000);
}
if (RM.addEventListener) RM.addEventListener('change', function () { Object.keys(SL).forEach(slidesJalan); });

/* ===== 2026-12-21 首页：欢迎、我这星期（老师）、全校这星期（管理员）=====
   只读现成资料：kk_saya()、kk_rumah(日期)、kk_ringkasan(日期)、kk_ringkasan_laporan(日期)、表 kk_takwim */
var HOME_SUDAH = false;
function tglIni() { var d = new Date(Date.now() + 8 * 3600e3); return d.toISOString().slice(0, 10); }   // 马来西亚日期
function tglPendek(s) { var p = String(s).split('-'); return (+p[2]) + '/' + (+p[1]); }
// 星期六、日 → 看下星期（老师卡、管理员卡用同一个起点，2026-12-23）
function isninIni() { var d = new Date(tglIni() + 'T00:00:00Z'), w = d.getUTCDay() || 7; d.setUTCDate(d.getUTCDate() - w + 1 + (w >= 6 ? 7 : 0)); return d.toISOString().slice(0, 10); }
function takwimDari(dari) {
  return tokenSah().then(function (t) {
    return fetch(CFG.url + '/rest/v1/kk_takwim?select=tarikh,minggu,slot1,slot2,catatan&aktif=is.true&tarikh=gte.' + dari + '&order=tarikh&limit=40',
      { credentials: 'omit', headers: { apikey: CFG.anonKey, Authorization: 'Bearer ' + t } });
  }).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; });
}
var SLOT_MASA = { 1: '7.10 – 8.10', 2: '8.10 – 9.10' };
function homeSaya() {
  if (HOME_SUDAH || !SAYA) return; HOME_SUDAH = true;
  document.getElementById('hnama').textContent = SAYA.nama || String(SAYA.email || '').split('@')[0].toUpperCase();
  kadMuat('minggu', mingguSaya);
  fbSemak();
  if (SAYA.admin) kadMuat('semua', semuaSekolah);
}
// 首页卡读取失败：显示「重试」，不用重新整理整页（2026-12-23）
function kadMuat(id, fn) {
  fn().catch(function () {
    var el = document.getElementById(id);
    el.innerHTML = '<h3>Gagal dimuatkan · 读取失败</h3><button type="button" class="ulang">Cuba lagi 重试</button>';
    el.hidden = false;
    el.querySelector('.ulang').onclick = function (e) { e.preventDefault(); e.stopPropagation(); el.innerHTML = '<p class="sm">Memuatkan… 读取中…</p>'; kadMuat(id, fn); };
  });
}
function mingguSaya() {
  var el = document.getElementById('minggu');
  return Promise.all([rpc('kk_saya'), takwimDari(isninIni())]).then(function (h) {   // 从这星期一找：星期四、五还看得到这星期（点名到星期五）
    var kump = ((h[0] && h[0].kumpulan) || []).filter(function (k) { return k.sendiri; });
    if (!kump.length) return;
    var t = (h[1] || []).filter(function (t) { return kump.some(function (k) { return k.kat === t.slot1 || k.kat === t.slot2; }); })[0];
    if (!t) return;
    var mine = kump.filter(function (k) { return k.kat === t.slot1 || k.kat === t.slot2; })
      .sort(function (a, b) { return (a.kat === t.slot1 ? 0 : 1) - (b.kat === t.slot1 ? 0 : 1); });
    return rpc('kk_rumah', { p_tarikh: t.tarikh }).then(function (r) {
      r = r || {}; var sesi = r.sesi || {}, lap = r.laporan || {}, lalu = t.tarikh <= tglIni();
      var tempat = (typeof D !== 'undefined' && D && D.tempat) || {};
      el.innerHTML = '<h3>TUGAS SAYA MINGGU INI · 我这星期</h3>' + mine.map(function (k) {
        var tp = tempat[k.bm] || tempat[k.zh] || {}, s = sesi[k.id], l = lap[k.id] || {};
        var pl = '';
        if (l.saya && l.status !== 'dihantar') pl += '<span class="pl">✍️ Giliran anda tulis Laporan 轮到你写报告</span>';
        if (lalu) pl += s ? '<span class="pl ok">✓ Kehadiran ' + esc(s.hadir) + ' / ' + esc(s.jumlah) + ' 已点名</span>' : '<span class="pl">⏳ Kehadiran belum diambil 还没点名</span>';
        return '<div class="it"><div class="big">Rabu ' + tglPendek(t.tarikh) + ' · ' + esc(k.bm) + ' ' + esc(k.zh) + '</div>' +
          '<div class="sm">' + SLOT_MASA[k.kat === t.slot1 ? 1 : 2] + ' pagi' + (tp.tempat ? ' · ' + esc(tp.tempat) : '') +
          (k.no ? ' · Kumpulan ' + esc(k.no) + (k.label ? ' (' + esc(k.label) + ')' : '') : '') + '</div>' + pl + '</div>';
      }).join('');
      el.hidden = false;
    });
  });
}
function semuaSekolah() {
  var el = document.getElementById('semua');
  return takwimDari(isninIni()).then(function (l) {
    var t = (l || []).filter(function (x) { return x.slot1 || x.slot2; })[0];
    if (!t) return;
    return Promise.all([rpc('kk_ringkasan', { p_tarikh: t.tarikh }), rpc('kk_ringkasan_laporan', { p_tarikh: t.tarikh })]).then(function (h) {
      var kum = (h[0] || []).filter(function (k) { return k.kat === t.slot1 || k.kat === t.slot2; });
      var lap = (h[1] || []).filter(function (x) { return x.jadual; });
      var hadir = kum.filter(function (k) { return k.dihantar; }).length, siap = lap.filter(function (x) { return x.status === 'dihantar'; }).length;
      el.innerHTML = '<h3>SEMUA SEKOLAH · 全校这星期</h3><div class="big">Rabu ' + tglPendek(t.tarikh) + '</div>' +
        '<div class="row"><span>✅ Kehadiran 点名</span><b>' + hadir + ' / ' + kum.length + '</b></div>' +
        '<div class="row"><span>📝 Laporan 报告</span><b>' + siap + ' / ' + lap.length + '</b></div>' +
        '<span class="lagi">Lihat Ringkasan di Kehadiran 进点名系统看总览 ›</span>';
      el.hidden = false;
    });
  });
}

/* ===== 通告页「接下来的课外活动」（2026-12-23）=====
   Sheet「Aktiviti」有日期的活动 + kk_takwim 每星期三；过了自动消失，不用另外填 */
var BLN = { jan: 1, feb: 2, mac: 3, mar: 3, apr: 4, mei: 5, may: 5, jun: 6, jul: 7, ogo: 8, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, dis: 12, dec: 12 };
var KAT_BM = { '运动与球类': 'Sukan & Permainan', '学会': 'Kelab & Persatuan', '制服团体': 'Badan Beruniform' };
// 「5 & 6 Januari 2027 (…)」「30 Januari – 2 Februari 2027」→ {mula, tamat}；没有日期（Sepanjang tahun）→ null
function julatTarikh(s) {
  s = String(s || ''); var th = s.match(/20\d\d/), re = /(\d{1,2}(?:\s*(?:&|,|-|–|hingga|dan)\s*\d{1,2})*)\s+([A-Za-z]{3,})/g, m, l = [];
  if (!th) return null;
  while ((m = re.exec(s))) {
    var b = BLN[m[2].slice(0, 3).toLowerCase()]; if (!b) continue;
    m[1].match(/\d+/g).forEach(function (h) { l.push(th[0] + '-' + ('0' + b).slice(-2) + '-' + ('0' + h).slice(-2)); });
  }
  l.sort(); return l.length ? { mula: l[0], tamat: l[l.length - 1] } : null;
}
function lagiHari(a) {
  var ini = tglIni(); if (a.mula <= ini) return 'Hari ini 今天';
  var n = Math.round((Date.parse(a.mula) - Date.parse(ini)) / 864e5);
  return n === 1 ? 'Esok 明天' : n + ' hari lagi · ' + n + ' 天后';
}
// 学校 TAKWIM 2027 的 KK 活动（用户 2026-12-23 定：才艺班表演 + 课外活动周会日；会议不放；家长页不显示）
// 17/5、16/8 是公共假期 / 补假，20/12 是年终假期，所以不列；日期改了直接改这里再跑 build.py
var TAKWIM_KK = [{ t: '2027-01-08', nama: 'Persembahan Kelas Bakat Berbayar', zh: '才艺班表演', b: 'Jumaat 星期五' }].concat([
  ['01-18', 'TKRS 少年军'], ['02-15', 'Pengakap 童子军'], ['03-15', 'BSMM 红新月会'], ['04-19', 'Pancaragam 管乐团'], ['06-21', 'St. John 圣约翰'],
  ['07-19', 'TKRS 少年军'], ['09-20', 'BSMM 红新月会'], ['10-18', 'Pancaragam 管乐团'], ['11-15', 'St. John 圣约翰']
].map(function (x) { return { t: '2027-' + x[0], nama: 'Perhimpunan Kokurikulum Bulanan', zh: '课外活动周会日', b: 'Isnin 星期一 · ' + x[1] }; }));
var DATANG_SEMUA = false;
function datangPapar(l) {
  var el = document.getElementById('datang'), had = 5;
  if (!l.length) { el.hidden = true; return; }
  el.innerHTML = '<h2>Aktiviti akan datang · 接下来的活动</h2>' + (DATANG_SEMUA ? l : l.slice(0, had)).map(function (a) {
    var h1 = +a.mula.slice(8), h2 = +a.tamat.slice(8), sama = a.mula.slice(0, 7) === a.tamat.slice(0, 7);
    var url = /^https?:\/\//i.test(a.url || '') ? a.url : '';
    return '<div class="ev1' + (a.rutin ? ' rutin' : '') + '"><div class="tk"><b>' + h1 + (h2 !== h1 && sama ? '–' + h2 : '') + '</b><span>' + (+a.mula.slice(5, 7)) + ' 月</span></div>' +
      '<div class="kn"><span class="lg">' + lagiHari(a) + '</span><b>' + esc(a.nama) + (a.zh ? ' ' + esc(a.zh) : '') + '</b>' +
      a.baris.filter(Boolean).map(function (b) { return '<div class="sm">' + esc(b) + '</div>'; }).join('') +
      (url ? '<a href="' + esc(url) + '" target="_blank" rel="noopener">Buka dokumen 打开文件 ›</a>' : '') + '</div></div>';
  }).join('') + (l.length > had ? '<button type="button" class="semua">' + (DATANG_SEMUA ? 'Tutup 收起' : 'Lihat semua ' + l.length + ' 查看全部') + '</button>' : '');
  var b = el.querySelector('.semua'); if (b) b.onclick = function () { DATANG_SEMUA = !DATANG_SEMUA; datangPapar(l); };
  el.hidden = false;
}
function datangMuat() {
  var ini = tglIni(), l = (D.aktiviti || []).map(function (a) {
    var j = julatTarikh(a.tarikh); if (!j || j.tamat < ini) return null;
    return { mula: j.mula, tamat: j.tamat, nama: a.nama, zh: a.zh, url: a.url, baris: [a.tarikh, [a.masa, a.tempat].filter(Boolean).join(' · ')] };
  }).filter(Boolean).concat(TAKWIM_KK.filter(function (x) { return x.t >= ini; }).map(function (x) {
    return { mula: x.t, tamat: x.t, nama: x.nama, zh: x.zh, baris: [x.b] };
  }));
  var susun = function (x) { return x.sort(function (a, b) { return a.mula < b.mula ? -1 : a.mula > b.mula ? 1 : 0; }); };
  datangPapar(susun(l));
  if (location.hash !== '#/guru/info') return;   // 星期三日程：打开通告页才读，首页不多读
  return takwimDari(ini).then(function (t) {
    datangPapar(susun(l.concat((t || []).filter(function (x) { return x.slot1 || x.slot2; }).map(function (x) {
      var s = function (k, i) { return k ? SLOT_MASA[i] + ' · ' + (KAT_BM[k] || '') + ' ' + k : ''; };
      return { mula: x.tarikh, tamat: x.tarikh, rutin: true, nama: 'Aktiviti Kokurikulum ' + (x.minggu || ''), zh: '星期三课外活动', baris: [s(x.slot1, 1), s(x.slot2, 2), x.catatan] };
    }))));
  });
}
var _infoAsal = renderInfo;
renderInfo = function () { _infoAsal(); datangMuat(); };
window.addEventListener('hashchange', function () { if (location.hash === '#/guru/info' && typeof D !== 'undefined' && D) datangMuat(); });

// 查别的老师后，一键回到自己的任务（审查 2026-12-21）
var _showAsal = show;
show = function (n) {
  _showAsal(n);
  var b = document.getElementById('saya-btn');
  if (b) b.hidden = !SAYA || !SAYA.nama || String(n).toUpperCase() === String(SAYA.nama).toUpperCase();
};
function showSaya() { document.getElementById('q').value = ''; show(SAYA.nama); }

/* ===== 学校 FB 发文（2026-12-23）=====
   ① 上载活动照片（任何登入老师；原图、一张一张传、不限张数）→ Apps Script fbmula / fbfoto / fbsiap（寄电邮给 FB 老师）
   ② FB 待发文（只限 FB 老师 + GPK KK）：自动写好中文 + 国文文案，可改、复制；打开 Drive 文件夹下载原图；已发布 / 不发 */
var FB_J = 'aktiviti', FB_SIAP = false, FB_L = null, FB_TAB = 'baru', FB_BOLEH = null;
function fbSemak() {   // 首页：FB 老师看到「待发文」卡 + 菜单
  lapor({ jenis: 'baca', api: 'fbboleh' }, true).then(function (d) {
    FB_BOLEH = !!(d && d.boleh);
    if (!FB_BOLEH) return;
    document.getElementById('fb-link').hidden = false; document.getElementById('fb-side').hidden = false;
    return fbMuat().then(function () {
      var n = FB_L.filter(function (x) { return x.status === 'baru'; }).length, k = document.getElementById('fbkad'), b = document.getElementById('fbN');
      b.textContent = n; b.hidden = !n;
      k.innerHTML = '<h3>📣 FB SEKOLAH · FB 待发文</h3><div class="big">' + n + ' menunggu 则待发</div><span class="lagi">Buka 打开 ›</span>';
      k.hidden = !n;
    });
  }).catch(function () {});
}
function fbMuat() {
  return lapor({ jenis: 'baca', api: 'fb' }, true).then(function (d) { if (!d || !d.ok) throw new Error((d && d.ralat) || 'Gagal'); FB_L = d.senarai || []; return FB_L; });
}
function fotoBuka() {
  if (FB_SIAP) return; FB_SIAP = true;
  [].forEach.call(document.querySelectorAll('#fbj button'), function (b) {
    b.onclick = function () {
      FB_J = b.dataset.j;
      [].forEach.call(document.querySelectorAll('#fbj button'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      document.getElementById('fb-akt').hidden = FB_J !== 'aktiviti'; document.getElementById('fb-ptw').hidden = FB_J !== 'pertandingan';
      if (FB_J === 'pertandingan') fbPtSenarai();
    };
  });
  var f = document.getElementById('fb-fail');
  f.onchange = function () {
    var n = f.files.length, mb = [].reduce.call(f.files, function (a, x) { return a + x.size; }, 0) / 1048576;
    document.getElementById('fb-ringkas').textContent = n ? n + ' gambar 张照片 · ' + mb.toFixed(1) + ' MB' : '';
  };
  document.getElementById('fb-hantar').onclick = fbHantar;
}
var FB_PT_SIAP = false;
function fbPtSenarai() {
  if (FB_PT_SIAP) return; FB_PT_SIAP = true;
  var d = new Date(Date.now() - 60 * 864e5), dari = d.toISOString().slice(0, 10), sel = document.getElementById('fb-pt');
  lapor({ jenis: 'baca', api: 'pt', dari: dari, hingga: '9999' }).then(function (r) {
    var by = {}, l = [];
    ((r && r.senarai) || []).forEach(function (x) { if (!by[x.id]) { by[x.id] = x; l.push(x); } });
    l.sort(function (a, b) { return a.dihantar < b.dihantar ? 1 : -1; });
    sel.innerHTML = '<option value="">— Pilih 选择 —</option>' + l.map(function (x) {
      return '<option value="' + esc(x.id) + '">' + esc(x.tarikh + ' · ' + x.pertandingan + ' (' + String(x.peringkat).split(' ')[0] + ')') + '</option>';
    }).join('');
  }).catch(function () { FB_PT_SIAP = false; sel.innerHTML = '<option value="">Gagal 读取失败，请重新打开</option>'; });
}
function fbBaca(file) {
  return new Promise(function (ok, ng) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = function () { ng(new Error('read')); }; r.readAsDataURL(file); });
}
// 一张一张传原图（不压缩）；失败的再试一次；最后寄通知
function fbMuatNaik(mula, files, msg) {
  var bil = files.length, ok = 0, gagal = [];
  msg.innerHTML = '<div>Memuat naik 上载中… <b id="fbn">0 / ' + bil + '</b></div><div class="fbprog"><i id="fbp" style="width:0"></i></div>';
  return lapor(mula).then(function (d) {
    if (!d || !d.ok) throw new Error((d && d.ralat) || 'Gagal 失败');
    var id = d.id, i = 0;
    function satu(f, cuba) {
      return fbBaca(f).then(function (data) {
        var mime = (data.match(/^data:([^;]+);/) || [])[1] || '';
        if (!/^image\/(jpeg|png|heic|heif|webp)$/.test(mime) && f.type) data = data.replace(/^data:[^;]*;/, 'data:' + f.type + ';');
        return lapor({ jenis: 'fbfoto', id: id, nama: f.name, data: data });
      }).then(function (r) { if (!r || !r.ok) throw new Error((r && r.ralat) || 'Gagal'); })
        .catch(function (e) { if (cuba < 1) return satu(f, cuba + 1); gagal.push(f.name + '：' + (e.message || e)); });
    }
    function lagi() {
      if (i >= bil) return;
      var f = files[i++];
      return satu(f, 0).then(function () {
        ok = i - gagal.length;
        document.getElementById('fbn').textContent = i + ' / ' + bil;
        document.getElementById('fbp').style.width = (i / bil * 100) + '%';
        return lagi();
      });
    }
    return lagi().then(function () {
      if (ok) lapor({ jenis: 'fbsiap', id: id }, true).catch(function () {});
      msg.innerHTML = (ok ? '<span class="pill ok">✓ ' + ok + ' gambar dimuat naik 张照片已上载，已通知 FB 老师。</span>' : '') +
        (gagal.length ? '<div class="pill hi" style="margin-top:6px">✗ ' + gagal.length + ' gagal 张失败：<br>' + gagal.map(esc).join('<br>') + '</div>' : '');
      return { ok: ok, gagal: gagal, id: id };
    });
  }).catch(function (e) { msg.innerHTML = '<span class="pill hi">' + esc(e.message || e) + '</span>'; return { ok: 0, gagal: [] }; });
}
function fbHantar() {
  var g = function (id) { return document.getElementById(id).value.trim(); }, msg = document.getElementById('fb-msg'), f = document.getElementById('fb-fail');
  var mula = FB_J === 'pertandingan' ? { jenis: 'fbmula', jenisA: 'pertandingan', ptId: g('fb-pt') }
    : { jenis: 'fbmula', jenisA: 'aktiviti', tajuk: g('fb-tajuk'), tarikh: g('fb-tarikh'), tempat: g('fb-tempat'), isi: g('fb-isi'), isiBm: g('fb-isibm') };
  var err = FB_J === 'pertandingan' ? (!mula.ptId ? 'pilih pertandingan 选比赛' : '') : (!mula.tajuk ? 'nama aktiviti 活动名称' : !mula.tarikh ? 'tarikh 日期' : '');
  if (!err && !f.files.length) err = 'gambar 照片';
  if (err) { msg.innerHTML = '<span class="pill hi">Sila lengkapkan 请填写：' + err + '</span>'; return; }
  var btn = document.getElementById('fb-hantar'); btn.disabled = true;
  fbMuatNaik(mula, [].slice.call(f.files), msg).then(function (r) {
    btn.disabled = false;
    if (r.ok && !r.gagal.length) { f.value = ''; document.getElementById('fb-ringkas').textContent = ''; ['fb-tajuk', 'fb-tempat', 'fb-isi', 'fb-isibm'].forEach(function (k) { document.getElementById(k).value = ''; }); }
  });
}
/* ---------- FB 待发文 ---------- */
function fbDua(s) { var m = String(s || '').match(/^(.*?)\s*([\u3400-\u9fff].*)$/); return m ? { bm: m[1].trim(), zh: m[2].trim() } : { bm: String(s || ''), zh: String(s || '') }; }
function fbTgl(t) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(t || ''); return m ? (+m[3]) + '/' + (+m[2]) + '/' + m[1] : String(t || ''); }
var FB_GARIS = '——————————————————';
var FB_SUSUN = ['Johan', 'Naib Johan', 'Ketiga', 'Keempat', 'Kelima', 'Emas', 'Perak', 'Gangsa'];
function fbIkon(bm) {
  if (/^Penyertaan/i.test(bm)) return '👏';
  if (/^(Johan|Emas|Pingat Emas)/i.test(bm)) return '🥇';
  if (/^(Naib Johan|Perak|Pingat Perak)/i.test(bm)) return '🥈';
  if (/^(Ketiga|Gangsa|Pingat Gangsa)/i.test(bm)) return '🥉';
  return '🏅';
}
function fbTag(s) { return '#' + String(s || '').replace(/[^0-9A-Za-z\u3400-\u9fff]/g, ''); }
function fbTeks(x) {   // 文案模板：照学校 FB（国光第二华文小学）2026 写法 —— 中文在上，分隔线，国文在下（不用 AI）
  var tg = fbTgl(x.tarikh);
  if (x.jenis === 'pertandingan') {
    var acL = (x.murid || []).map(function (m) { return m.acara || ''; }), sama = acL.length && acL.every(function (a) { return a === acL[0]; });
    var acU = sama ? acL[0] : (x.murid && x.murid.length ? '' : (x.acara || ''));   // 全部同一个项目 → 放标题；不同 → 每位学生后面
    var per = fbDua(x.peringkat), nama = x.tajuk + (acU ? '（' + acU + '）' : ''), namaBm = x.tajuk + (acU ? ' (' + acU + ')' : '');
    var kump = [], ikut = {};   // 按名次分组：冠军在前，参与最后
    (x.murid || []).forEach(function (m) {
      var k = String(m.pen || ''); if (!ikut[k]) { ikut[k] = []; kump.push(k); } ikut[k].push(m);
    });
    var tahap = function (k) { if (/^Penyertaan/i.test(k)) return 99; for (var i = 0; i < FB_SUSUN.length; i++) if (k.toLowerCase().indexOf(FB_SUSUN[i].toLowerCase()) >= 0) return i; return 50; };
    kump.sort(function (p, q) { return tahap(p) - tahap(q); });
    var guruZh = x.guru ? '\n\n👩‍🏫 指导老师\n' + x.guru : '', guruBm = x.guru ? '\n\n👩‍🏫 Guru pembimbing: ' + x.guru : '';
    var menang = kump.some(function (k) { return !/^Penyertaan/i.test(k); });
    var senarai = function (bm) {
      return kump.map(function (k) {
        var p = fbDua(k), tajukK = /^Penyertaan/i.test(k) ? (bm ? 'Peserta' : '参赛') : (bm ? p.bm : p.zh);
        return fbIkon(p.bm) + ' ' + tajukK + '\n' +
          ikut[k].map(function (m) { return '• ' + m.nama + (m.kelas ? (bm ? ' (' + m.kelas + ')' : '（' + m.kelas + '）') : '') + (!acU && m.acara ? (bm || !m.kelas ? ' — ' : '— ') + m.acara : ''); }).join('\n');
      }).join('\n\n');
    };
    var zh = menang
      ? '🏆 恭喜国光二校！【' + nama + '】荣获佳绩！\n\n恭喜本校学生，\n于 ' + tg + '，\n参加' + nama + '（' + per.zh + '），\n全力以赴，表现出色！' + (x.penganjur ? '\n📍 主办单位｜' + x.penganjur : '') +
        '\n\n' + senarai(false) + guruZh +
        '\n\n🎉 恭喜所有参赛同学！\n每一份努力与坚持，\n都值得被看见。\n衷心感谢带队老师、教练及家长们的\n悉心指导与支持！\n愿大家继续努力，再创佳绩，\n为国光二校争光！'
      : '👏 国光二校积极参与【' + nama + '】！\n\n本校学生于 ' + tg + '，\n参加' + nama + '（' + per.zh + '），\n勇于挑战，累积宝贵经验！' + (x.penganjur ? '\n📍 主办单位｜' + x.penganjur : '') +
        '\n\n' + senarai(false) + guruZh +
        '\n\n每一次参赛，\n都是成长的机会！\n感谢带队老师与家长们的支持与陪伴！\n继续加油，为国光二校争光！';
    var bm = menang
      ? '🏆 TAHNIAH! ' + namaBm + '\nTahniah kepada murid-murid SJK(C) Kuo Kuang 2 atas kejayaan dalam ' + namaBm + ' (' + per.bm + ') pada ' + tg + (x.penganjur ? ', anjuran ' + x.penganjur : '') + '.' +
        '\n\n' + senarai(true) + guruBm +
        '\n\nTerima kasih kepada guru pengiring, jurulatih dan ibu bapa atas bimbingan dan sokongan.\nSyabas dan tahniah! Teruskan usaha!'
      : '👏 SYABAS! ' + namaBm + '\nSyabas kepada murid-murid SJK(C) Kuo Kuang 2 atas penyertaan dalam ' + namaBm + ' (' + per.bm + ') pada ' + tg + (x.penganjur ? ', anjuran ' + x.penganjur : '') + '.' +
        '\n\n' + senarai(true) + guruBm +
        '\n\nTerima kasih kepada guru pengiring dan ibu bapa atas sokongan. Teruskan usaha!';
    return zh + '\n\n#国二荣耀 ' + fbTag(x.tajuk) + '\n' + FB_GARIS + '\n' + bm + '\n\n#SJKCKuoKuang2 #国二荣耀 ' + fbTag(x.tajuk);
  }
  var masa = '📅 ' + tg + (x.tempat ? ' · 📍 ' + x.tempat : '');
  return '📸 ' + x.tajuk + '｜圆满落幕！\n' + masa + (x.isi ? '\n\n' + x.isi : '') +
    '\n\n感谢所有老师、家长及同学们的用心付出，\n让活动更加精彩！\n\n' + fbTag(x.tajuk) + ' #国光二校\n' + FB_GARIS + '\n' +
    '📸 ' + x.tajuk + '\n' + masa + (x.isiBm ? '\n\n' + x.isiBm : '') +
    '\n\nTerima kasih kepada semua guru, ibu bapa dan murid atas kerjasama yang diberikan!\n\n#SJKCKuoKuang2 ' + fbTag(x.tajuk);
}
function fbBuka() {
  if (FB_BOLEH === false) { document.getElementById('fb-senarai').innerHTML = '<div class="box mut2">Hanya guru FB sekolah. 只有负责学校 FB 的老师可以看。</div>'; return; }
  [].forEach.call(document.querySelectorAll('#fbtab button'), function (b) {
    b.onclick = function () { FB_TAB = b.dataset.t; [].forEach.call(document.querySelectorAll('#fbtab button'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); fbPapar(); };
  });
  fbMuat().then(fbPapar).catch(function (e) { document.getElementById('fb-senarai').innerHTML = '<div class="box"><span class="pill hi">' + esc(e.message || e) + '</span></div>'; });
}
function fbPapar() {
  var box = document.getElementById('fb-senarai'), l = (FB_L || []).filter(function (x) { return FB_TAB === 'baru' ? x.status === 'baru' : x.status !== 'baru'; });
  document.getElementById('fbtabN').textContent = '(' + (FB_L || []).filter(function (x) { return x.status === 'baru'; }).length + ')';
  if (!l.length) { box.innerHTML = '<div class="box mut2">' + (FB_TAB === 'baru' ? 'Tiada. 没有待发的。🎉' : 'Belum ada. 还没有。') + '</div>'; return; }
  box.innerHTML = '';
  l.forEach(function (x) {
    var el = document.createElement('article'); el.className = 'fbi';
    var st = x.status === 'siap' ? '✓ Sudah dihantar 已发布' : x.status === 'tidak' ? '✕ Tidak dihantar 不发' : '';
    el.innerHTML = '<span class="tg' + (x.jenis === 'pertandingan' ? ' pt' : '') + '">' + (x.jenis === 'pertandingan' ? '🏆 Pertandingan 比赛' : '📸 Aktiviti 活动') + '</span>' +
      '<span class="mut2">' + esc(fbTgl(x.tarikh)) + (x.oleh ? ' · ' + esc(x.oleh) : '') + '</span><h3>' + esc(x.tajuk) + '</h3>' +
      (st ? '<div class="mut2">' + st + (x.statusOleh ? ' · ' + esc(x.statusOleh) + ' ' + esc(x.statusMasa || '') : '') + '</div>' : '') +
      (x.bil ? '<div class="fbth"></div>' : '<div class="pill hi" style="margin:8px 0">⚠️ Belum ada gambar 还没有照片' + (x.jenis === 'pertandingan' ? '（老师可在「上载活动照片 › 补比赛照片」加）' : '') + '</div>') +
      '<label class="lbl">Teks FB 文案（boleh ubah 可以改）</label><textarea></textarea>' +
      '<div class="fbb"><button type="button" class="utama" data-a="salin">📋 Salin 复制文案</button>' +
      (x.folder ? '<a href="' + esc(x.folder) + '" target="_blank" rel="noopener">📂 Gambar asal 原图（Drive 下载）</a>' : '') +
      (x.status === 'baru' ? '<button type="button" class="siap" data-a="siap">✓ Sudah dihantar 已发布</button><button type="button" data-a="tidak">✕ Tidak 不发</button>'
                           : '<button type="button" data-a="baru">↩ Kembali 移回待发</button>') + '</div><div class="mut2 fbm" aria-live="polite"></div>';
    var ta = el.querySelector('textarea'); ta.value = x.teks || fbTeks(x);
    el.querySelector('[data-a="salin"]').onclick = function () {
      var m = el.querySelector('.fbm');
      (navigator.clipboard ? navigator.clipboard.writeText(ta.value) : Promise.reject()).then(function () { m.textContent = '✓ Disalin 已复制，可以贴到 FB'; },
        function () { ta.select(); try { document.execCommand('copy'); m.textContent = '✓ Disalin 已复制'; } catch (e) { m.textContent = 'Sila salin sendiri 请手动复制'; } });
    };
    [].forEach.call(el.querySelectorAll('[data-a="siap"],[data-a="tidak"],[data-a="baru"]'), function (b) {
      b.onclick = function () {
        b.disabled = true;
        lapor({ jenis: 'fbstatus', kunci: x.kunci, status: b.dataset.a, teks: ta.value }).then(function (r) {
          if (!r || !r.ok) throw new Error((r && r.ralat) || 'Gagal');
          x.status = b.dataset.a; x.teks = ta.value; x.statusOleh = (SAYA && SAYA.nama) || ''; fbPapar(); fbSemakLencana();
        }).catch(function (e) { b.disabled = false; el.querySelector('.fbm').textContent = e.message || e; });
      };
    });
    box.appendChild(el);
    if (x.bil && x.fbid) fbGambar(el.querySelector('.fbth'), x);
  });
}
function fbSemakLencana() {
  var n = (FB_L || []).filter(function (x) { return x.status === 'baru'; }).length, b = document.getElementById('fbN'), k = document.getElementById('fbkad');
  b.textContent = n; b.hidden = !n; if (!n) k.hidden = true; else { var big = k.querySelector('.big'); if (big) big.textContent = n + ' menunggu 则待发'; }
}
function fbGambar(box, x) {   // 预览：前 8 张小图（原图在 Drive）
  lapor({ jenis: 'baca', api: 'fbfoto', id: x.fbid }, true).then(function (d) {
    var l = (d && d.foto) || []; box.innerHTML = '';
    l.slice(0, 8).forEach(function (f, i) {
      var a = document.createElement('a'); a.href = f.url; a.target = '_blank'; a.rel = 'noopener'; a.title = f.nama;
      var im = document.createElement('img'); im.alt = f.nama; a.appendChild(im);
      if (i === 7 && l.length > 8) { var s = document.createElement('span'); s.textContent = '+' + (l.length - 7); a.replaceChild(s, im); }
      else lapor({ jenis: 'baca', api: 'fbthumb', id: x.fbid, fid: f.id }, true).then(function (t) { if (t && t.ok) im.src = t.data; }).catch(function () {});
      box.appendChild(a);
    });
  }).catch(function () {});
}
