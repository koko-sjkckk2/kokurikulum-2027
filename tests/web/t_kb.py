# 2026-12-22：家长页（index.html）加「才艺班」分页：一个链接看到全部才艺班 + 报名方式（资料来自 Apps Script ?api=kb）
import sys, os, json; sys.path.insert(0, os.path.dirname(__file__))
from mock import *
srv, BASE = serve()
def K(sesi, hari, zh, **o):
    d = {'sesi': sesi, 'hari': hari, 'masa': '1.15pm – 3.00pm', 'zh': zh, 'bm': 'BM ' + zh, 'guru': '陈教练', 'tel': '012-3456789',
         'yuran': 'RM80', 'pautan': '', 'wa': '', 'lain': '', 'nota': '', 'status': '开放', 'poster': []}
    d.update(o); return d
DATA = {'ok': True, 'tunjuk': False, 'notis': [{'tajuk': '费用缴交说明', 'isi': '开课当天交给教练。'}], 'kelas': [
    K('pagi', '星期三', '武术', pautan='https://forms.gle/abc'),
    K('pagi', '星期一', '叠杯班', pautan='https://docs.google.com/forms/d/e/X/viewform', poster=['P1']),
    K('pagi', '星期五', '羽球班', wa='013-9607768', nota='只限 WhatsApp 报名'),
    K('pagi', '星期二', '无人机', pautan='https://forms.gle/d', lain='https://t.me/+abc'),
    K('pagi', '星期四', '扯铃', pautan='https://forms.gle/e', status='满额'),
    K('pagi', '星期三', '三好学社', tel='', nota='请联络校内负责老师'),
    K('pagi', '星期三', '<img src=x onerror=alert(1)>', pautan='javascript:alert(1)'),
    K('petang', '星期一', '叠杯班（下午）', masa='10.15am – 12.00pm', pautan='https://forms.gle/p'),
]}
STATE = {'school': 'SJK(C) KUO KUANG 2', 'title': '2027 课外活动选填', 'classes': ['2A'], 'activities': [], 'openAt': 0, 'closeAt': 1, 'published': False, 'now': 2000000000000}
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    def buka(path, data=DATA, state=STATE):
        ctx = br.new_context(viewport={'width': 400, 'height': 860}); pg = ctx.new_page(); pg.set_default_timeout(5000)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); calls = []
        def gs(route):
            u = route.request.url; calls.append(u)
            if 'api=kbposter' in u: return route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'data': 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='}))
            route.fulfill(status=200, content_type='application/json', body=json.dumps(data))
        pg.route('**/script.google.com/**', gs)
        stub = 'window.supabase={createClient:function(){return{rpc:function(n){return Promise.resolve(' + (json.dumps({'data': state}) if state is not None else '{error:{message:"x"}}') + ');}}}};'
        pg.route('https://cdn.jsdelivr.net/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body=stub))
        pg.route('https://fonts.googleapis.com/**', lambda r: r.abort())
        pg.goto(BASE + path); pg.wait_for_timeout(900)
        return ctx, pg, errs, calls

    def t1():
        ctx, pg, errs, calls = buka('/')
        assert pg.locator('#tab-kb').count() == 1, '有才艺班分页按钮'
        assert not pg.is_visible('#tab-kb'), '「显示在家长页」= 否 → 平时不显示'
        ctx.close()
    test('平时（未开放）不显示才艺班分页', t1)

    def t2():
        ctx, pg, errs, calls = buka('/#bakat')
        assert pg.is_visible('#tab-kb') and pg.is_visible('#view-kb'), '网址 #bakat 直接打开才艺班'
        assert pg.get_attribute('#tab-kb', 'aria-selected') == 'true'
        assert not pg.is_visible('#view-pick')
        t = pg.inner_text('#view-kb')
        assert '费用缴交说明' in t and '开课当天交给教练' in t, '最上面有通知'
        assert not [e for e in errs if 'kb' in e.lower()], errs
        ctx.close()
    test('#bakat 直接打开才艺班分页，显示通知', t2)

    def t3():
        ctx, pg, errs, calls = buka('/#bakat')
        pg.click('#kb-sesi button[data-s="pagi"]'); pg.wait_for_timeout(100)
        heads = pg.locator('#kb-list h3').all_inner_texts()
        assert [x[:3] for x in heads] == ['星期一', '星期二', '星期三', '星期四', '星期五'], heads
        t = pg.inner_text('#kb-list')
        assert '叠杯班（下午）' not in t, '上午班不显示下午班的'
        pg.click('#kb-sesi button[data-s="petang"]'); pg.wait_for_timeout(100)
        t = pg.inner_text('#kb-list')
        assert '叠杯班（下午）' in t and '武术' not in t, '切到下午班'
        ctx.close()
    test('按上午班 / 下午班筛选，按星期排好', t3)

    def card(pg, zh):
        return pg.locator('#kb-list .kb').filter(has_text=zh).first

    def t4():
        ctx, pg, errs, calls = buka('/#bakat')
        pg.click('#kb-sesi button[data-s="pagi"]'); pg.wait_for_timeout(100)
        a = card(pg, '武术').locator('a.btn').first
        assert '报名表格' in a.inner_text() and a.get_attribute('href') == 'https://forms.gle/abc' and a.get_attribute('target') == '_blank'
        a = card(pg, '羽球班').locator('a.btn').first
        assert 'WhatsApp' in a.inner_text() and a.get_attribute('href') == 'https://wa.me/60139607768', a.get_attribute('href')
        b = card(pg, '无人机').locator('a.btn')
        assert b.count() == 2 and 'Telegram' in b.nth(1).inner_text() and b.nth(1).get_attribute('href') == 'https://t.me/+abc'
        c = card(pg, '扯铃')
        assert c.locator('a.btn').count() == 0 and '满额' in c.inner_text(), '满额没有报名按钮'
        s = card(pg, '三好学社')
        assert s.locator('a.btn').count() == 0 and '校内负责老师' in s.inner_text()
        tel = card(pg, '武术').locator('a[href^="tel:"]')
        assert tel.count() == 1 and tel.get_attribute('href') == 'tel:0123456789'
        ctx.close()
    test('报名按钮照每班方式：表格 / WhatsApp / Telegram；满额没有按钮；电话可点', t4)

    def t5():
        ctx, pg, errs, calls = buka('/#bakat')
        pg.click('#kb-sesi button[data-s="pagi"]'); pg.wait_for_timeout(100)
        assert not errs, errs
        h = pg.inner_html('#kb-list')
        assert '<img src=x' not in h and 'javascript:' not in h, '名字当文字显示、不接受 javascript: 链接'
        ctx.close()
    test('资料当文字显示（不执行），不接受 javascript: 链接', t5)

    def t6():
        ctx, pg, errs, calls = buka('/#bakat')
        pg.click('#kb-sesi button[data-s="pagi"]'); pg.wait_for_timeout(100)
        c = card(pg, '叠杯班')
        assert not [u for u in calls if 'kbposter' in u], '海报按了才读'
        c.locator('button', has_text='海报').click(); pg.wait_for_timeout(300)
        assert [u for u in calls if 'kbposter' in u and 'id=P1' in u]
        assert c.locator('img').count() == 1
        assert card(pg, '武术').locator('button', has_text='海报').count() == 0, '没海报就没按钮'
        ctx.close()
    test('海报按「看海报」才读取', t6)

    def t7():
        ctx, pg, errs, calls = buka('/#bakat', state=None)
        assert pg.is_visible('#view-kb') and '武术' in pg.inner_text('#view-kb') or pg.is_visible('#kb-sesi'), '选填系统读不到也能看才艺班'
        ctx.close()
    test('选填系统资料读不到时，才艺班分页照样能用', t7)

    def t8():
        d = dict(DATA); d['tunjuk'] = True
        ctx, pg, errs, calls = buka('/', data=d)
        assert pg.is_visible('#tab-kb'), '「显示在家长页」= 是 → 显示分页按钮'
        assert pg.is_visible('#view-pick'), '但一般网址照旧打开选填'
        ctx.close()
    test('显示 = 是 → 出现分页按钮（不改原本开哪一页）', t8)
    br.close()
done()
