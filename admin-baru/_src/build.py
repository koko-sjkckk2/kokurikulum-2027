# admin 新版界面：admin-baru/_src/lama.html（功能程序，改功能改这里）+ style.css → admin-baru/index.html（预览）
# 用户确认后加 --live 同时写正式页 admin.html
import sys
R = '/home/claude/kokurikulum-2027/'
s = open(R + 'admin-baru/_src/lama.html').read()
def rep(a, b):
    global s
    assert a in s, a[:70]
    s = s.replace(a, b, 1)
i, j = s.index('<style>') + 7, s.index('</style>')
s = s[:i] + '\n' + open(R + 'admin-baru/_src/style.css').read() + s[j:]
rep('<link rel="icon" type="image/png" href="img/favicon.png">', '<link rel="icon" type="image/png" href="img/favicon.png">\n<meta name="theme-color" content="#B51F2B">\n<link rel="preconnect" href="https://fonts.googleapis.com">\n<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">')
rep('''    <span class="who" id="who"></span>
    <div class="who" id="ident" style="clear:right;font-size:12px"></div>
    <h1><img src="img/logo.png" alt="" width="36" height="36" style="vertical-align:-9px;margin-right:8px">2027 课外活动管理 <small style="font-size:12px;opacity:.7">v9</small></h1>''',
'''    <div class="top">
      <h1><img src="img/logo.png" alt="" width="36" height="36"><span>2027 课外活动管理 <small>Pemilihan Kokurikulum · v9</small></span></h1>
      <div class="ids"><span class="who" id="who"></span><span class="who" id="ident" style="font-size:12px"></span></div>
    </div>''')
open(R + 'admin-baru/index.html', 'w').write(s.replace('href="img/', 'href="../img/').replace('src="img/', 'src="../img/').replace('src="config.js', 'src="../config.js'))
if '--live' in sys.argv:
    open(R + 'admin.html', 'w').write(s)
print('ok')
