# 点名系统新版界面：hadir/baru/_src/lama.html（功能程序，不改）→ 换 CSS、标题列、配色 → hadir/baru/index.html（预览）
# 用户确认后，加 --live 同时产生正式页 hadir/index.html
import re, sys
R = '/home/claude/kokurikulum-2027/'
s = open(R + 'hadir/baru/_src/lama.html').read()
def rep(a, b, n=1):
    global s
    assert a in s, a[:70]
    s = s.replace(a, b) if n == 0 else s.replace(a, b, n)

# ---- 新 CSS（同样的 class 名称，换颜色、字体、圆角）----
css_new = open(R + 'hadir/baru/_src/style.css').read()
i, j = s.index('<style>') + 7, s.index('</style>')
s = s[:i] + '\n' + css_new + s[j:]
rep('<meta name="theme-color" content="#123a5e">', '<meta name="theme-color" content="#F2C230">\n<link rel="preconnect" href="https://fonts.googleapis.com">\n<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">')
# ---- 标题列：金黄，左边回到 Semak Tugas「Pengurusan Murid」----
rep('''<header>
  <div class="in">
    <img src="../img/logo.png" alt="">''', '''<header>
  <div class="in">
    <a class="home" href="../tugas/#/murid" aria-label="Kembali ke Pengurusan Murid 返回学生管理"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2A1D00" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg></a>
    <img src="../img/logo.png" alt="">''')
# ---- 程序里写死的颜色（只改颜色字串）----
for a, b in [("background:#2e8b57", "background:#B51F2B"), ("'#2e8b57'", "'#B51F2B'"),
             ("background:#eaf6ee", "background:#FDF3D3"), ("background:#e8f1fb;color:#1d4f7a", "background:#FDF3D3;color:#3D2A00")]:
    s = s.replace(a, b)
out = s.replace('../', '../../')        # 预览页多一层
open(R + 'hadir/baru/index.html', 'w').write(out)
if '--live' in sys.argv:
    open(R + 'hadir/index.html', 'w').write(s)
print('ok', len(out))
