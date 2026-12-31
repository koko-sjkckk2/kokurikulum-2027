import re, sys
src = open('/home/claude/kokurikulum-2027/tugas/baru/_src/lama.html').read()   # 旧版功能程序（原本的 tugas/index.html）

# ---- pieces from the old page (kept verbatim) ----
mview = src[src.index('      <div id="mview" style="display:none">'):src.index('\n      <div id="print"></div>')]
assert mview.count('<div') == mview.count('</div>')
mview = mview.replace('<button class="dl" style="margin:0 0 10px" onclick="kembali()">‹ Kembali 返回</button>', '')   # 2026-12-21：只留顶上返回箭头
mview = mview.replace('<div id="vmurid" style="display:none">', '<div id="vmurid" style="display:none">', 1)
script = src[src.index('<script>\nvar D = null;'):]
script = script[:script.index('</script>') + len('</script>')]
oldstyle = src[src.index('<style>') + 7:src.index('</style>')]
# keep the functional CSS rules of the old page that the JS markup relies on (print, tables, pt form, cards…)
keep_lines = []
allow = ('.two2', '.mut2', '.mr', '.mn', '.ma', '#print', 'table.m', 'table.u', '.bkst', '.ptm', '@media(max-width:600px){.ptm', '.ptm .')
blk = oldstyle[oldstyle.index('  .two2'):]
# @media print { ... } block kept whole
mp = blk[blk.index('  @media print{'):]
depth = 0; end = 0
for i, ch in enumerate(mp):
    if ch == '{': depth += 1
    elif ch == '}':
        depth -= 1
        if depth == 0: end = i + 1; break
rest = blk.replace(mp[:end], '')
for ln in rest.split('\n'):
    t = ln.strip()
    if t.startswith(allow) or (t.startswith('@media(max-width:600px){.ptm')) or t.startswith('.ptm'):
        keep_lines.append(ln)
    elif t.startswith('.ptm') is False and t.startswith('.ptm .'):
        keep_lines.append(ln)
keep_lines.append(mp[:end])   # @media print 放最后，才不会被后面的 #print{display:none} 盖掉（审计 T01：打印空白）
keep = '\n'.join(keep_lines) + '\n'

# ---- script patches ----
def rep(a, b, cnt=1):
    global script
    assert a in script, a[:60]
    script = script.replace(a, b, cnt)
rep("  window.scrollTo(0, document.querySelector('.tabs').offsetTop - 8);\n", "  window.scrollTo(0, 0);\n")
rep("""function tab(n) {
  [1, 2].forEach(function (i) {
    document.getElementById('p' + i).style.display = n === i ? 'block' : 'none';
    document.getElementById('t' + i).className = n === i ? 'on' : '';
  });
  if (n === 2) kembali();
}""", "function tab(n) { location.hash = n === 2 ? '#/murid' : '#/guru'; }")
rep("""function renderInfo() {
  if (!D.info || !D.info.length) { document.getElementById('info').innerHTML = ''; return; }
  var h = '<details class="box info"><summary>📢 Pengumuman 通告<span class="n">' + D.info.length + '</span>' +
          '<span class="lt">' + esc(D.info[0].tajuk) + ' · tekan untuk baca 点击查看</span></summary>';
  D.info.slice(0, 5).forEach(function (i) {
    h += '<div class="it"><div class="d">' + esc(i.tarikh) + '</div><b>' + esc(i.tajuk) + '</b>' +
         (i.butiran ? '<div>' + esc(i.butiran) + '</div>' : '') + '</div>';
  });
  document.getElementById('info').innerHTML = h + '</details>';
}""", """function renderInfo() {   // 新版：Pengumuman 是独立页面（#/guru/info），菜单显示数量和最新一则
  var l = D.info || [], n = document.getElementById('infoN'), s = document.getElementById('infoS');
  n.textContent = l.length || ''; n.hidden = !l.length;
  s.textContent = l.length ? l[0].tajuk : 'Tiada pengumuman 目前没有通告';
  document.getElementById('info').innerHTML = l.length ? l.map(function (i) {   // 全部显示（审计 T19：数字和看得到的要一样）
    return '<div class="it"><div class="d">' + esc(i.tarikh) + '</div><b>' + esc(i.tajuk) + '</b>' +
      (i.butiran ? '<div class="bt">' + esc(i.butiran) + '</div>' : '') + '</div>';
  }).join('') : '<div class="none">Tiada pengumuman. 目前没有通告。</div>';
}""")
rep("""  document.getElementById('bahan').innerHTML = '<div class="box bhn"><h3>📂 Bahan Mesyuarat 会议资料</h3>' +""",
    """  document.getElementById('bahanS').textContent = b.length + ' fail 份文件';
  document.getElementById('bahan').innerHTML = '<div class="box bhn"><h3>📂 Bahan Mesyuarat 会议资料</h3>' +""")
rep("""  document.getElementById('chips').innerHTML =
    '<span class="chip">👩‍🏫 ' + D.guru.length + ' guru</span>' +
    '<span class="chip">🏅 ' + Object.keys(u).length + ' unit</span>' +
    '<span class="chip">🗓 Rabu 7.10 – 9.10 pagi</span>';""",
    """  document.getElementById('chips').innerHTML =
    '<span class="chip">' + D.guru.length + ' guru</span>' +
    '<span class="chip">' + Object.keys(u).length + ' unit</span>' +
    '<span class="chip">Rabu 7.10 – 9.10 pagi</span>';""")
rep("""function gambar(g) {
  if (!g) return;
  if (g.foto) {
    var f = document.getElementById('foto'); f.src = g.foto; f.hidden = false;
    document.getElementById('hero').className = 'hero';
  }
  if (g.logo) { var l = document.getElementById('logo'); l.src = g.logo; l.hidden = false; }
}
""", "")
rep("gambar({foto: 'foto.jpg', logo: '../img/logo.png'});\n", "")
rep("function start(data) {\n  D = data;\n  document.getElementById('loading').style.display = 'none';\n  document.getElementById('app').style.display = 'block';",
    "function start(data) {\n  D = data;\n  document.getElementById('loading').style.display = 'none';\n  document.getElementById('app').style.display = 'block';\n  route();")

# 新版配色：旧的深蓝/红按钮改成朱红·金黄
rep("b.style.background = i === n ? '#c0392b' : '#fff'; b.style.color = i === n ? '#fff' : '#1f3b57';",
    "b.style.background = i === n ? '#F2C230' : '#fff'; b.style.color = '#3D2A00'; b.style.borderColor = i === n ? '#F2C230' : '#D9D1C8';")
rep("b.style.background = x === r ? '#1f3b57' : '#fff'; b.style.color = x === r ? '#fff' : '#1f3b57';",
    "b.style.background = x === r ? '#3D2A00' : '#fff'; b.style.color = x === r ? '#fff' : '#3D2A00'; b.style.borderColor = x === r ? '#3D2A00' : '#D9D1C8';")
script = script.replace('#c0392b', '#B51F2B').replace('#1f3b57', '#3D2A00').replace('#2e86c1', '#C9A227').replace('#e8f4fd', '#FFF8E1')
mview = mview.replace('#c0392b', '#B51F2B').replace('#1f3b57', '#3D2A00').replace('#2e86c1', '#C9A227').replace('#e8f4fd', '#FFF8E1').replace('#eef6fc', '#FFF8E1')
script = script.replace('"../hadir/"', '"../../hadir/"').replace("'../hadir/'", "'../../hadir/'").replace('href="../hadir/"', 'href="../../hadir/"')
head = open('/home/claude/kokurikulum-2027/tugas/baru/_src/head.html').read()
body = open('/home/claude/kokurikulum-2027/tugas/baru/_src/body.html').read().replace('<!--MVIEW-->', mview)
extra = open('/home/claude/kokurikulum-2027/tugas/baru/_src/extra.js').read()
out = head.replace('/*KEEP*/', keep) + body + '<script src="../../config.js"></script>\n' + script + '\n<script>\n' + extra + '</script>\n</body>\n</html>\n'
# 2026-12-31 换语言 中文 / BM：先只放预览页；用户确认后把 BAHASA_LIVE 改成 True
BAHASA_LIVE = True
def bahasa(h, ada):
    h = h.replace('<!--BAHASA-->', '<button type="button" class="kkbhs"></button>' if ada else '')
    return h.replace('<script src="../../config.js"></script>\n', '<script src="../../config.js"></script>\n<script src="../../bahasa-kamus.js?v=11"></script>\n<script src="../../bahasa.js?v=11"></script>\n') if ada else h
open('/home/claude/kokurikulum-2027/tugas/baru/index.html', 'w').write(bahasa(out, True))
# 正式页 tugas/index.html：同一份，只改路径（tugas/ 比 tugas/baru/ 高一层）
live = bahasa(out, BAHASA_LIVE)
for a, b in [('../foto.jpg', 'foto.jpg'), ('../manifest.webmanifest', 'manifest.webmanifest'), ('../icon-192.png', 'icon-192.png'), ('../apple-touch-icon.png', 'apple-touch-icon.png'), ('../../', '../')]:
    live = live.replace(a, b)
if '--live' in sys.argv: open('/home/claude/kokurikulum-2027/tugas/index.html', 'w').write(live)   # 2026-12-31 起：没加 --live 只写预览页
print('ok', len(out))
