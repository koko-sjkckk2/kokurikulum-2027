# 审查修正：Important 1 / 3 / 4
import sys, os, json; sys.path.insert(0, os.path.dirname(__file__))
from mock import *
srv, BASE = serve()
KEY = 'sb-%s-auth-token' % REF
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    def buka(tok='TOK_MOE', m=None):
        ctx = br.new_context(); pg = ctx.new_page(); m = m or Mock(); m.attach(pg)
        pg.goto(BASE + '/tugas/manifest.webmanifest'); pg.evaluate('s => { localStorage.clear(); localStorage.setItem(s[0], s[1]); }', [KEY, sesi(tok)])
        pg.goto(BASE + '/tugas/'); pg.wait_for_timeout(1200); return ctx, pg, m
    def i1():
        ctx, pg, m = buka()
        pg.evaluate('s => localStorage.setItem(s[0], s[1])', [KEY, sesi('OLD', expires_in=-10, refresh='R1')])
        pg.evaluate("rpc('kk_senarai_penuh')"); pg.wait_for_timeout(600)
        last = [c for c in m.calls if c[0] == 'rpc' and c[1] == 'kk_senarai_penuh'][-1]
        assert last[2] == 'TOK_MOE', 'rpc 要先续期再用新 token：%s' % (last,)
        ctx.close()
    test('Important 1：token 过期时 rpc() 先续期', i1)
    def i1b():
        ctx, pg, m = buka()
        pg.evaluate('s => localStorage.setItem(s[0], s[1])', [KEY, sesi('MATI', expires_in=3600)])
        pg.evaluate("rpc('kk_saya_tugas').catch(function(){})"); pg.wait_for_timeout(600)
        assert pg.is_visible('#login'), '401 → 回登入画面'
        ctx.close()
    test('Important 1：rpc 遇到 401 → 回登入画面', i1b)
    def i3():
        ctx, pg, m = buka('TOK_BELUM')
        assert 'GPK KK' in pg.inner_text('#login'), '未认领也要说明：可能以前用 Gmail 认领，请 GPK KK 清除'
        ctx.close()
    test('Important 3：belum_tuntut 也说明 Gmail 配对的情况', i3)
    def i4():
        ctx, pg, m = buka()
        pg.evaluate("lapor({jenis:'baca', api:'gambar'}, true).catch(function(){})")
        pg.route('https://script.google.com/**', lambda r: r.fulfill(status=200, content_type='application/json', body='{"ok":false,"login":true,"ralat":"x"}'))
        pg.evaluate("lapor({jenis:'baca', api:'gambar'}, true).catch(function(){})"); pg.wait_for_timeout(500)
        assert pg.is_visible('#app') and not pg.is_visible('#login'), '照片读取失败不应把老师踢回登入画面'
        ctx.close()
    test('Important 4：照片轮播（senyap）出错不回登入画面', i4)
    br.close()
done()
