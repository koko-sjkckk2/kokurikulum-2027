# 2026-12-22：家长页「本周活动 OPR」：公开，3 秒自动轮播，可滑、可选星期 / 领域、按图全屏
import sys, os, json; sys.path.insert(0, os.path.dirname(__file__))
from mock import *
srv, BASE = serve()
PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
M3 = [{'id': 'A', 'kat': '制服团体', 'unit': 'PENGAKAP', 'tahun': '4', 'v': 1},
      {'id': 'B', 'kat': '学会', 'unit': 'STEM', 'tahun': '5', 'v': 1},
      {'id': 'C', 'kat': '运动与球类', 'unit': 'BOLA KERANJANG', 'tahun': '3-4', 'v': 1}]
M2 = [{'id': 'D', 'kat': '制服团体', 'unit': 'BULAN SABIT MERAH', 'tahun': '3', 'v': 1}]
MG = [{'m': 'M3', 'tarikh': '2027-01-20', 'n': 3}, {'m': 'M2', 'tarikh': '2027-01-13', 'n': 1}]
ST = {'school': 'SJK(C) KUO KUANG 2', 'classes': ['2A'], 'activities': [], 'openAt': 0, 'closeAt': 1, 'published': True, 'now': 2000000000000}
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    def buka(path='/', kosong=False, kurang=False):
        ctx = br.new_context(viewport={'width': 400, 'height': 860}, reduced_motion='reduce' if kurang else 'no-preference')
        pg = ctx.new_page(); pg.set_default_timeout(5000)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); calls = []
        def gs(route):
            u = route.request.url; calls.append(u)
            if 'api=oprimg' in u: return route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'data': PNG}))
            if 'api=opr' in u:
                if kosong: d = {'ok': True, 'minggu': [], 'pilih': None, 'opr': []}
                elif 'm=M2' in u: d = {'ok': True, 'minggu': MG, 'pilih': 'M2', 'opr': M2}
                else: d = {'ok': True, 'minggu': MG, 'pilih': 'M3', 'opr': M3}
                return route.fulfill(status=200, content_type='application/json', body=json.dumps(d))
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'tunjuk': False, 'notis': [], 'kelas': []}))
        pg.route('**/script.google.com/**', gs)
        stub = 'window.supabase={createClient:function(){return{rpc:function(n){return Promise.resolve(' + json.dumps({'data': ST}) + ');}}}};'
        pg.route('https://cdn.jsdelivr.net/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body=stub))
        pg.route('https://fonts.googleapis.com/**', lambda r: r.abort())
        pg.goto(BASE + path); pg.wait_for_timeout(900)
        return ctx, pg, errs, calls
    no = lambda pg: pg.inner_text('#opr-no').replace(' ', '')

    def t1():
        ctx, pg, errs, calls = buka()
        assert pg.is_visible('#go-opr') and 'M3' in pg.inner_text('#go-opr'), '首页有本周 OPR 按钮'
        y = lambda s: pg.locator(s).bounding_box()['y']
        assert y('#go-check') < y('#go-opr'), '在查询下面'
        pg.wait_for_timeout(300)
        assert pg.locator('#go-opr img.on').count() == 1, '首页直接看到 OPR 图片'
        assert pg.locator('#go-opr img').count() <= 2, '首页只先读一两张'
        pg.wait_for_timeout(3300)
        assert pg.locator('#go-opr img').count() >= 2, '3 秒换下一张'
        ctx.close()
        ctx, pg, errs, calls = buka(kosong=True)
        assert not pg.is_visible('#go-opr'), '还没有 OPR → 不出现'
        ctx.close()
    test('首页：有 OPR 才出现按钮（写星期）', t1)

    def t2():
        ctx, pg, errs, calls = buka()
        pg.click('#go-opr'); pg.wait_for_timeout(400)
        assert pg.is_visible('#view-opr') and pg.evaluate('location.hash') == '#opr'
        assert no(pg) == '1/3' and 'PENGAKAP' in pg.inner_text('#opr-cap'), pg.inner_text('#opr-cap')
        assert [u for u in calls if 'api=oprimg' in u and 'id=A' in u], '读第一张'
        assert not [u for u in calls if 'api=oprimg' in u and 'id=C' in u], '不一次读全部'
        pg.wait_for_timeout(3300)
        assert no(pg) == '2/3', '3 秒自动换下一张：' + no(pg)
        assert not errs, errs
        ctx.close()
    test('按进去：显示第一张，3 秒自动跑下一张，图片慢慢读', t2)

    def t3():
        ctx, pg, errs, calls = buka('/#opr')
        assert pg.is_visible('#view-opr')
        pg.click('#opr-next'); assert no(pg) == '2/3'
        pg.click('#opr-prev'); pg.click('#opr-prev'); assert no(pg) == '3/3', '前一张会绕回最后'
        pg.click('#opr-kat button[data-k="运动与球类"]'); pg.wait_for_timeout(100)
        assert no(pg) == '1/1' and 'BOLA KERANJANG' in pg.inner_text('#opr-cap')
        ctx.close()
    test('前 / 后按钮，按领域筛选', t3)

    def t4():
        ctx, pg, errs, calls = buka('/#opr')
        pg.select_option('#opr-m', 'M2'); pg.wait_for_timeout(400)
        assert [u for u in calls if 'api=opr' in u and 'm=M2' in u]
        assert no(pg) == '1/1' and 'BULAN SABIT MERAH' in pg.inner_text('#opr-cap')
        ctx.close()
    test('选以前的星期', t4)

    def t5():
        ctx, pg, errs, calls = buka('/#opr', kurang=True)
        pg.wait_for_timeout(3500)
        assert no(pg) == '1/3', '减少动态效果：不自动跑'
        ctx.close()
    test('减少动态效果时不自动跑', t5)

    def t6():
        ctx, pg, errs, calls = buka('/#opr')
        pg.click('#opr-next'); pg.wait_for_timeout(3300)
        assert no(pg) == '2/3', '家长按了之后停一下，不马上跳'
        pg.click('#opr-show img.on'); pg.wait_for_timeout(200)
        assert pg.is_visible('#opr-full'), '按图全屏'
        pg.click('#opr-tutup'); assert not pg.is_visible('#opr-full')
        ctx.close()
    test('按过就暂停；按图全屏，可关', t6)
    br.close()
done()
