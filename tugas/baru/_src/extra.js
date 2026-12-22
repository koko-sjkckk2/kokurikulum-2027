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
    var ok = ['info', 'surat', 'bahan'].indexOf(sub) >= 0;
    document.getElementById('gmenu').hidden = ok;
    document.getElementById('gsub').hidden = !ok;
    ['info', 'surat', 'bahan'].forEach(function (k) { document.getElementById('gs-' + k).hidden = k !== sub; });
    if (sub === 'surat') suratBuka();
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
    return fetch(CFG.url + '/rest/v1/kk_takwim?select=tarikh,minggu,slot1,slot2&aktif=is.true&tarikh=gte.' + dari + '&order=tarikh&limit=40',
      { credentials: 'omit', headers: { apikey: CFG.anonKey, Authorization: 'Bearer ' + t } });
  }).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; });
}
var SLOT_MASA = { 1: '7.10 – 8.10', 2: '8.10 – 9.10' };
function homeSaya() {
  if (HOME_SUDAH || !SAYA) return; HOME_SUDAH = true;
  document.getElementById('hnama').textContent = SAYA.nama || String(SAYA.email || '').split('@')[0].toUpperCase();
  kadMuat('minggu', mingguSaya);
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

// 查别的老师后，一键回到自己的任务（审查 2026-12-21）
var _showAsal = show;
show = function (n) {
  _showAsal(n);
  var b = document.getElementById('saya-btn');
  if (b) b.hidden = !SAYA || !SAYA.nama || String(n).toUpperCase() === String(SAYA.nama).toUpperCase();
};
function showSaya() { document.getElementById('q').value = ''; show(SAYA.nama); }
