# Task 5：Semak Tugas 登入画面 + 启动（含 T02）
import sys, os, json; sys.path.insert(0, os.path.dirname(__file__))
from mock import *
srv, BASE = serve()
URL = BASE + '/tugas/'
KEY = 'sb-%s-auth-token' % REF

with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    def buka(storage=None, data_ok=True, hash=''):
        ctx = br.new_context(viewport={'width': 390, 'height': 844}); pg = ctx.new_page(); m = Mock(data_ok); m.attach(pg)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(BASE + '/tugas/manifest.webmanifest')
        pg.evaluate('s => { localStorage.clear(); for (const k in s) localStorage.setItem(k, s[k]); }', storage or {})
        pg.goto(URL + hash); pg.wait_for_timeout(1200)
        return ctx, pg, m, errs
    def vis(pg, sel): return pg.is_visible(sel)

    def t1():
        ctx, pg, m, errs = buka()
        assert vis(pg, '#login'), '要显示登入画面'
        assert not vis(pg, '#app'), 'app 不应显示'
        assert 'hadir/' in pg.get_attribute('#login a.masuk', 'href'), '登入按钮链接到 hadir'
        assert not [c for c in m.calls if c[0] == 'gs'], '没登入不应读资料: %s' % m.calls
        assert not errs, errs; ctx.close()
    test('没登入 → 登入画面，不读任何资料', t1)

    def t2():
        ctx, pg, m, errs = buka({KEY: sesi('TOK_GMAIL')})
        assert vis(pg, '#login'); t = pg.inner_text('#login')
        assert 'MOE' in t and 'moe-dl' in t, t
        assert vis(pg, '#login .keluar'), '要有登出按钮'
        assert not [c for c in m.calls if c[0] == 'gs']; ctx.close()
    test('个人 Gmail 老师 → 说明只限 MOE + 登出', t2)

    def t3():
        ctx, pg, m, errs = buka({KEY: sesi('TOK_BELUM')})
        assert vis(pg, '#login'); assert '认领' in pg.inner_text('#login'); ctx.close()
    test('moe-dl 未认领名字 → 请先认领', t3)

    def t4():
        ctx, pg, m, errs = buka({KEY: sesi('TOK_MOE')})
        assert vis(pg, '#app') and not vis(pg, '#login')
        assert '2 guru' in pg.inner_text('#chips'), pg.inner_text('#chips')
        gs = [c for c in m.calls if c[0] == 'gs']
        assert gs and all(c[1] == 'POST' for c in gs), '全部用 POST: %s' % gs
        assert not errs, errs; ctx.close()
    test('moe-dl 已认领 → 进入系统，资料用 POST + token', t4)

    def t5():
        ctx, pg, m, errs = buka({KEY: sesi('TOK_MOE')}, data_ok=False)
        assert vis(pg, '#loading'), '要看得到错误'
        t = pg.inner_text('#loading'); assert 'Cuba lagi' in t, t
        assert vis(pg, '#loading button'); ctx.close()
    test('T02：没缓存 + 读取失败 → 显示错误 + 重试', t5)

    def t6():
        cache = json.dumps({'email': 'g-1@moe-dl.edu.my', 'masa': '19/12/2026 10:00', 'd': DATA})
        ctx, pg, m, errs = buka({KEY: sesi('TOK_MOE'), 'kk_data': cache}, data_ok=False)
        assert vis(pg, '#app'), '用缓存显示'
        assert '19/12/2026 10:00' in pg.inner_text('body'), '要标明缓存时间'
        assert not errs, errs; ctx.close()
    test('T02：有缓存 + 读取失败 → 显示缓存并标明时间', t6)

    def t7():
        cache = json.dumps({'email': 'orang-lain@moe-dl.edu.my', 'masa': 'x', 'd': DATA})
        ctx, pg, m, errs = buka({KEY: sesi('TOK_MOE'), 'kk_data': cache}, data_ok=False)
        assert not vis(pg, '#app'), '别人的缓存不能显示'; ctx.close()
    test('别人的缓存不显示', t7)

    def t8():
        ctx, pg, m, errs = buka({KEY: sesi('OLD', expires_in=-10, refresh='R1')})
        assert any(c[0] == 'auth' and 'refresh_token' in c[1] for c in m.calls), '要用 refresh_token 续期: %s' % m.calls
        assert vis(pg, '#app'); assert json.loads(pg.evaluate('k => localStorage.getItem(k)', KEY))['access_token'] == 'TOK_MOE'; ctx.close()
    test('token 过期 → 自动续期', t8)

    def t9():
        ctx, pg, m, errs = buka({KEY: sesi('TOK_MOE'), 'kk_nama': 'GURU A', 'pt_saya': '[]'})
        pg.evaluate('logKeluar()'); pg.wait_for_timeout(800)
        left = pg.evaluate('k => [localStorage.getItem(k), localStorage.getItem("kk_data"), localStorage.getItem("kk_nama"), localStorage.getItem("pt_saya")]', KEY)
        assert left == [None, None, None, None], left
        assert vis(pg, '#login'); ctx.close()
    test('登出 → 清掉登入、缓存、名字、记录', t9)

    def t10():
        ctx, pg, m, errs = buka({KEY: sesi('TOK_ADM')}, hash='#/murid/pt')
        pg.wait_for_timeout(800)
        assert not pg.query_selector('#f-oleh') or not vis(pg, '#f-oleh'), '不用再打填写者名字'
        assert 'GPK' in pg.text_content('#f-oleh-n'), '显示登入老师名字'
        assert not errs, errs; ctx.close()
    test('校外比赛：填写者 = 登入老师', t10)
    br.close()
done()
