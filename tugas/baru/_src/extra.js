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
  if (!GB) GB = fetch(CFG.laporanUrl + '?api=gambar', { credentials: 'omit' }).then(function (r) { return r.json(); })
    .then(function (d) { return d && d.gambar ? d.gambar : null; }).catch(function () { return null; });
  return GB;
}
function gbImej(id) {
  if (!GBI[id]) GBI[id] = fetch(CFG.laporanUrl + '?api=gambar&id=' + encodeURIComponent(id), { credentials: 'omit' })
    .then(function (r) { return r.json(); }).then(function (d) { return d && d.ok ? d.data : null; }).catch(function () { return null; });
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
