# 通告图片：[gambar: 名字] → 小图、按了放大；链接变按钮（2027-01-02）
import sys, os, base64, glob, io; sys.path.insert(0, os.path.dirname(__file__))
import mock
from mock import *
srv, BASE = serve(); KEY = 'sb-%s-auth-token' % REF
SHOT = os.environ.get('SHOT'); ASLI = sorted(glob.glob(os.environ.get('GAMBAR', '/tiada') + '/*0?*.png'))
NAMA = ['提醒', '流程', '轮站表', '工作清单', '站点老师', '色队老师', '合格标准', '场地图']
SVG = 'data:image/svg+xml;base64,' + base64.b64encode(b'<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1900"><rect width="1080" height="1900" fill="#1f4fbf"/></svg>').decode()
def imej(n): return 'data:image/png;base64,' + base64.b64encode(open(ASLI[n], 'rb').read()).decode() if ASLI else SVG
mock.DATA['info'] = [
 {'tarikh': '02/01/2027', 'tajuk': 'Sukantara 2027 · 田径初赛提醒（上午班老师 / Guru sesi pagi）', 'butiran': '5/1（星期二）和 6/1（星期三），早上 7.00 – 10.00。请按图片看流程和自己的工作。\n5 & 6 Jan, 7.00 – 10.00 pagi. Tekan gambar untuk atur cara dan tugas anda.\n[gambar: SUKANTARA 2027]\nhttps://drive.google.com/file/d/abc/view'},
 {'tarikh': '20/11/2026', 'tajuk': 'Semak <b>tugasan</b>', 'butiran': '<img src=x onerror=alert(1)> javascript:alert(1) [gambar: TIADA]'}]
SEN = {'ok': True, 'gambar': {'utama': [], 'murid': [], 'guru': [{'id': 'foto', 't': 'Guru 2026.jpg', 'v': 1}] + [{'id': 'n%d' % i, 't': 'NOTIS SUKANTARA 2027 %02d %s.png' % (i + 1, x), 'v': 1} for i, x in enumerate(NAMA)]}}
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    def buka(w=390, h=844, gagal=(), hal='#/guru/info', bhs='zh'):
        ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2)
        ctx.add_init_script('(() => { const N = Date.parse("2027-01-02T14:00:00Z"); Date.now = () => N; })()')
        pg = ctx.new_page(); m = Mock(); m.minta = []; m.rosak = set(gagal)
        def gx(b, who):
            if b.get('api') != 'gambar': return None
            if not b.get('id'): return SEN
            m.minta.append(b['id'])
            if b['id'] in m.rosak: return {'ok': False}
            return {'ok': True, 'data': imej(int(b['id'][1:])) if b['id'][0] == 'n' else SVG}
        m.gs_extra = gx; m.attach(pg); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(BASE + '/tugas/manifest.webmanifest')
        pg.evaluate('s => { localStorage.clear(); localStorage.setItem(s[0], s[1]); localStorage.setItem("kk_bahasa", s[2]); }', [KEY, sesi('TOK_MOE'), bhs])
        pg.goto(BASE + '/tugas/' + hal); pg.wait_for_timeout(2200); return ctx, pg, m, errs
    def t1():
        ctx, pg, m, e = buka(); pg.locator('#info .ngrid').scroll_into_view_if_needed(); pg.wait_for_timeout(1500)
        assert pg.locator('#info .ngrid button').count() == 8 and pg.locator('#info .nimg img').count() == 8
        assert pg.locator('#info .ngrid').count() == 1, '没有图片的要拿掉'
        assert '[gambar' not in pg.inner_text('#info') and 'https://' not in pg.inner_text('#info')
        assert pg.get_attribute('#info a.nlink', 'href') == 'https://drive.google.com/file/d/abc/view'
        assert pg.locator('#info .bt img').count() == 0 and pg.locator('#info a').count() == 1, 'HTML 要转义'
        assert pg.evaluate('document.documentElement.scrollWidth <= innerWidth')
        if SHOT: pg.locator('#info').evaluate('e => e.parentElement.scrollIntoView()'); pg.wait_for_timeout(300); pg.screenshot(path=SHOT + '1.png')
        u = pg.url; pg.locator('#info .ngrid button').nth(1).click(); pg.wait_for_timeout(500)
        assert pg.inner_text('.nno') == '2 / 8' and pg.is_visible('.nisi img')
        if SHOT: pg.screenshot(path=SHOT + '2.png')
        a = pg.locator('.nisi img').bounding_box()['width']; pg.click('.nz'); b = pg.locator('.nisi img').bounding_box()['width']; assert b > a * 1.9, (a, b)
        pg.click('.nkanan'); pg.wait_for_timeout(300); assert pg.inner_text('.nno') == '3 / 8' and not pg.locator('.nisi.besar').count()
        pg.go_back(); pg.wait_for_timeout(300); assert not pg.locator('.nbox').count() and pg.url == u and pg.is_visible('#info'), '返回键只关图片'
        pg.locator('#info .ngrid button').nth(7).click(); pg.wait_for_timeout(300); assert not pg.is_visible('.nkanan')
        pg.click('.nx'); pg.wait_for_timeout(300); assert not pg.locator('.nbox').count() and pg.url == u and not e, e; ctx.close()
    test('小图 → 放大 → 下一张 → 返回键关掉', t1)
    def t2():
        ctx, pg, m, e = buka(gagal=['n0']); pg.locator('#info .ngrid').scroll_into_view_if_needed(); pg.wait_for_timeout(1000)
        pg.locator('#info .ngrid button').nth(0).click(); pg.wait_for_timeout(400); assert pg.is_visible('.nlagi')
        m.rosak.clear(); pg.click('.nlagi'); pg.wait_for_timeout(400); assert pg.is_visible('.nisi img') and not e, e; ctx.close()
    test('读不到 → 重试', t2)
    def t3():
        ctx, pg, m, e = buka(hal='#/guru'); assert not [x for x in m.minta if x[0] == 'n'], m.minta
        assert pg.locator('#sl-guru img').count() == 1, '照片轮播不可出现通告图片'; assert not e, e; ctx.close()
    test('没打开通告不读图片；轮播没有通告图片', t3)
    def t4():
        ctx, pg, m, e = buka(w=1280, bhs='bm'); pg.locator('#info .ngrid').scroll_into_view_if_needed(); pg.wait_for_timeout(1000)
        assert pg.inner_text('#info a.nlink').strip().startswith('Buka PDF') and '打开' not in pg.inner_text('#info a.nlink')
        pg.locator('#info .ngrid button').nth(0).click(); pg.wait_for_timeout(400); t = pg.inner_text('.nbar'); assert 'Tutup' in t and '关闭' not in t, t
        if SHOT: pg.screenshot(path=SHOT + '3.png')
        assert not e, e; ctx.close()
    test('电脑版 + 国文', t4)
done()
