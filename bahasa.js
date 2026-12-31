/* 换语言 中文 / BM（2026-12-31）：原本文字多是「BM 中文」写在一起 → 只显示一种。
   先查 KAMUS（bahasa-kamus.js），没有才自动拆；拆不出来就照原样显示（不会丢资料）。
   老师自己打的内容、名字、正式打印：放在 [data-asal] / #print / textarea 里，不碰。
   选择存 localStorage kk_bahasa（zh | bm），预设 zh。 */
(function () {
  // 每页可设 window.KK_BHS = {zhDulu: 1（字是「中文 BM」）, pasang: 1（中文<small>BM</small> 是一对）}
  var O = window.KK_BHS || {};
  window.dwi = window.dwi || function (bm, zh, br) { return '<span data-l="bm">' + bm + '</span>' + (br || ' ') + '<span data-l="zh">' + zh + '</span>'; };
  window.dwiT = window.dwiT || function (bm, zh) { return localStorage.getItem('kk_bahasa') === 'dua' ? bm + '\n' + zh : window.KKBahasa.kini() === 'bm' ? bm : zh; };
  var K = window.KK_KAMUS || { kata: {}, corak: [], unit: {} }, HAN = /[\u3400-\u9fff]/, LAT = /[A-Za-zÀ-ɏ]{2,}/;
  var kata = {}; Object.keys(K.kata).forEach(function (k) { kata[kunci(k)] = K.kata[k]; });
  var unit = {}; Object.keys(K.unit).forEach(function (bm) { var z = K.unit[bm]; unit[kunci(bm)] = [z, bm]; if (!unit[kunci(z)]) unit[kunci(z)] = [z, bm]; kata[kunci(bm + ' ' + z)] = [z, bm]; });
  function kunci(s) { return String(s).replace(/\s+/g, ' ').trim().toLowerCase(); }
  function cari(s) { var k = kunci(s); return Object.prototype.hasOwnProperty.call(kata, k) ? kata[k] : Object.prototype.hasOwnProperty.call(unit, k) ? unit[k] : null; }
  function corak(s, i) { for (var n = 0; n < K.corak.length; n++) if (K.corak[n][0].test(s)) return s.replace(K.corak[n][0], K.corak[n][i + 1]); return null; }
  function data(bm, zh) {   // 「BM 中文：资料」→ 国文也要留住后面的资料（名字、时间、数字）
    var t = '', q = zh.match(/^[\u3400-\u9fff]{1,10}[：:]\s*(.+)$/);
    if (q && bm.indexOf(':') < 0 && bm.length < 40 && !/[.!?]$/.test(bm)) return ': ' + q[1];
    q = zh.match(/[\u3400-\u9fff]([^\u3400-\u9fff]*)$/); t = q ? q[1].replace(/^[\s。，、！？）)」…]+/, '') : '';
    if (/[.!?]$/.test(bm) && !/^[（(]/.test(t)) return '';   // 国文是完整句子 → 不接
    return /[A-Za-z0-9]/.test(t) && bm.toLowerCase().indexOf(t.replace(/^[\s：:（(]+|[\s。）)]+$/g, '').toLowerCase()) < 0 ? (/^[：:]/.test(t) ? '' : ' ') + t : '';
  }
  function rapi(s) { return HAN.test(s) ? s : s.replace(/\s*：\s*/g, ': ').replace(/\s*（/g, ' (').replace(/）/g, ')').replace(/，/g, ', ').replace(/。/g, '.'); }   // 国文用半角标点
  function satu(s, i) {   // 一段（没有 · 分隔）
    if (i && !HAN.test(s) && cari(s)) return s;   // 本来就是国文 → 照原本大小写
    var c = cari(s); if (c) return c[i];
    var q = corak(s, i); if (q !== null) return q;
    var m = s.match(/^([^A-Za-z\u3400-\u9fff]*)([\s\S]*?)([\s*›…:：?？！!]*)$/), isi = m[2];
    if (m[1] || m[3]) { c = cari(isi); if (c) return m[1] + c[i] + m[3]; }
    if (!HAN.test(isi) || !LAT.test(isi)) return null;
    var p = isi.search(/[「《【（(]*[\u3400-\u9fff]/), bm = isi.slice(0, p).trim(), zh = isi.slice(p).trim();
    if (O.zhDulu && !LAT.test(bm)) { var u = isi.match(/^([^A-Za-z]*[\u3400-\u9fff][^A-Za-z]*?)\s+([A-Z][A-Za-z][^\u3400-\u9fff]*)$/); return u ? m[1] + (i ? u[2] : u[1]) + m[3] : null; }
    if (!LAT.test(bm)) return null;                                  // 中文在前面、夹英文 → 不拆
    if (bm === bm.toUpperCase() && !unit[kunci(bm)]) return null;    // 大写 = 人名 / 代号，两个都留
    return m[1] + (i ? bm + data(bm, zh) : zh) + m[3];
  }
  function jenis(s) { return HAN.test(s) ? (LAT.test(s) ? 'x' : 'z') : LAT.test(s) ? 'b' : 'n'; }
  function tukar(asal, bhs) {
    var i = bhs === 'bm' ? 1 : 0, h = asal.match(/^\s*(?:· )?/)[0], e = asal.length > h.length ? asal.match(/\s*$/)[0] : '', s = asal.slice(h.length, asal.length - e.length);
    if (!s || !(HAN.test(s) || LAT.test(s))) return asal;
    var r = satu(s, i);
    if (s.indexOf(' · ') >= 0 && !cari(s) && corak(s, i) === null) {   // 「BM · 中文」→ 选一边；其他分段各自换
      var b = s.split(' · '), out = [];
      for (var n = 0; n < b.length; n++) {
        var a = jenis(b[n]), d = n + 1 < b.length ? jenis(b[n + 1]) : '', t = satu(b[n], i);
        if (a === 'b' && d === 'z' && (t === null ? b[n] !== b[n].toUpperCase() : satu(b[n + 1], i) === null)) { out.push(i ? b[n] : b[n + 1]); n++; }
        else if (O.zhDulu && a === 'z' && d === 'b' && b[n + 1] !== b[n + 1].toUpperCase()) { out.push(i ? b[n + 1] : b[n]); n++; }
        else { t = t === null ? b[n] : t; if (t && out[out.length - 1] !== t) out.push(t); }
      }
      return h + (i ? rapi(out.join(' · ')) : out.join(' · ')) + e;
    }
    return r === null ? asal : h + (i ? rapi(r).replace(/\s+$/, '') : r) + e;
  }

  var B = 'zh'; try { if (localStorage.getItem('kk_bahasa') === 'bm') B = 'bm'; } catch (x) {}
  try { if (localStorage.getItem('kk_bahasa') === 'dua') { window.KKBahasa = { tukar: tukar, kini: function () { return 'zh'; } }; return; } } catch (x) {}   // 测试用：照旧两种一起
  var BALIK = Object.create(null), INGAT = new WeakMap(), ATR = ['placeholder', 'title', 'aria-label', 'label'], JANGAN = '[data-asal],#print,#cetak,.contoh-mesej,#info .it,#ptring b,.fbi h3,.tlbub,#hnama,textarea,script,style,pre,svg';
  function teks(n) {
    var p = n.parentElement; if (!p || p.closest(JANGAN)) return;
    var g = INGAT.get(n); if (!g || g.kini !== n.data) g = { asal: p.closest('button') && BALIK[n.data] || n.data };   // 按钮：程序把显示的字存起来再放回去 → 找回原文
    if (p.tagName === 'OPTION' && !p.hasAttribute('value')) p.setAttribute('value', p.text);   // 选单的值不能跟着变
    g.kini = g.bm && B === 'bm' ? g.asal.match(/^\s*/)[0] + g.bm + g.asal.match(/\s*$/)[0] : tukar(g.asal, B); if (g.kini !== g.asal && !g.bm && HAN.test(g.asal) && LAT.test(g.asal)) BALIK[g.kini] = g.asal; INGAT.set(n, g); if (n.data !== g.kini) n.data = g.kini;
  }
  function atribut(el) {
    if (el.closest('[data-asal],#print,svg')) return;
    var g = INGAT.get(el) || {};
    ATR.forEach(function (a) { var v = el.getAttribute(a); if (v === null) return;
      var x = g[a]; if (!x || x.kini !== v) x = { asal: v }; x.kini = tukar(x.asal, B); g[a] = x; if (v !== x.kini) el.setAttribute(a, x.kini); });
    INGAT.set(el, g);
  }
  function pasang(el) {   // 中文<small>BM</small>：国文时把 BM 放到中文的位置，小字不显示
    if (!O.pasang || el.tagName !== 'SMALL' || el.classList.contains('kk-pas') || el.hasAttribute('data-tetap') || el.closest(JANGAN) || el.children.length) return;
    var p = el.previousSibling; while (p && p.nodeType === 3 && !p.data.trim()) p = p.previousSibling;
    if (!p || p.nodeType !== 3) return; teks(p);
    var g = INGAT.get(p), t = el.textContent.trim(); if (!g || !HAN.test(g.asal) || HAN.test(t) || !LAT.test(t)) return;
    g.bm = t; el.classList.add('kk-pas'); teks(p);
  }
  function semua(akar) {
    if (akar.nodeType === 3) return teks(akar);
    if (akar.nodeType !== 1) return;
    atribut(akar); pasang(akar);
    var w = document.createTreeWalker(akar, 5), n; while ((n = w.nextNode())) { if (n.nodeType === 3) teks(n); else { atribut(n); pasang(n); } }
  }
  function butang() {
    [].forEach.call(document.querySelectorAll('.kkbhs'), function (b) {
      b.innerHTML = '<span data-asal' + (B === 'zh' ? ' class="on"' : '') + '>中文</span><span data-asal' + (B === 'bm' ? ' class="on"' : '') + '>BM</span>';
      b.setAttribute('aria-label', B === 'zh' ? '换成国文 Tukar ke Bahasa Melayu' : 'Tukar ke bahasa Cina 换成中文');
    });
  }
  function guna(b) {
    B = b; try { localStorage.setItem('kk_bahasa', b); } catch (x) {}
    document.documentElement.setAttribute('data-bahasa', b); document.documentElement.lang = b === 'bm' ? 'ms' : 'zh';
    butang(); semua(document.body);
  }
  window.KKBahasa = { guna: guna, tukar: tukar, kini: function () { return B; } };
  ['alert', 'confirm'].forEach(function (f) { var a = window[f]; window[f] = function (m) { return a.call(window, String(m).split('\n').map(function (l) { return tukar(l, B); }).filter(function (l, i, s) { return !l || s.indexOf(l) === i; }).join('\n')); }; });
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.kkbhs'); if (b) { e.preventDefault(); guna(B === 'zh' ? 'bm' : 'zh'); } });
  var css = document.createElement('style');
  css.textContent = 'html[data-bahasa] .kk-pas,html[data-bahasa] [data-dua],html[data-bahasa="zh"] [data-l="bm"],html[data-bahasa="bm"] [data-l="zh"]{display:none!important}' +
    '.kkbhs{display:inline-flex;align-items:center;min-height:44px;padding:0;border:0;background:none;font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '.kkbhs span{padding:6px 11px;font-size:13px;font-weight:700;line-height:1.3;background:#fff;color:#6b4a45;border:1px solid #D9D1C8}' +
    '.kkbhs span:first-child{border-radius:999px 0 0 999px;border-right:0}.kkbhs span:last-child{border-radius:0 999px 999px 0}' +
    '.kkbhs span.on{background:#3D2A00;color:#fff;border-color:#3D2A00}.kkbhs:focus-visible{outline:3px solid #F2C230;outline-offset:2px;border-radius:999px}' +
    '.hhero .kkbhs{position:absolute;top:8px;right:16px;z-index:3}.ph .top .kkbhs{margin-left:auto}.kkw{margin-left:auto;text-align:right;flex:none}.kkw .who{margin:0}.kkw .kkbhs{min-height:38px}header .kkbhs{flex:none}html[data-bahasa] .akt button .z[data-l="zh"]{font-size:14px;font-weight:700;margin-top:0}';
  document.head.appendChild(css);
  guna(B);
  new MutationObserver(function (l) {
    l.forEach(function (m) {
      if (m.type === 'characterData') teks(m.target);
      else if (m.type === 'attributes') atribut(m.target);
      else [].forEach.call(m.addedNodes, semua);
    });
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATR });
})();
