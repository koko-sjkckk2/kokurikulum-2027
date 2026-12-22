# 2026-12-23：家长页首页「通告」（资料来自 Apps Script ?api=notis）
import sys, os, json; sys.path.insert(0, os.path.dirname(__file__))
from mock import *
srv, BASE = serve()
ST = {'school': 'SJK(C) KUO KUANG 2', 'classes': ['2A'], 'activities': [], 'openAt': 0, 'closeAt': 1, 'published': True, 'now': 2000000000000}
N = [{'tarikh': '2027-01-01', 'tajuk': '置顶：开学须知', 'isi': '第一行\n第二行\n第三行', 'pautan': '', 'label': '', 'pin': True},
     {'tarikh': '2027-01-10', 'tajuk': '周会日', 'isi': '星期一周会', 'pautan': 'https://forms.gle/x', 'label': '填表格', 'pin': False},
     {'tarikh': '2027-01-08', 'tajuk': '<b>比赛</b>', 'isi': '<img src=x onerror=alert(1)>', 'pautan': '', 'label': '', 'pin': False},
     {'tarikh': '2027-01-05', 'tajuk': '第四则', 'isi': 'D', 'pautan': '', 'label': '', 'pin': False}]
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    def buka(notis, path='/'):
        ctx = br.new_context(viewport={'width': 400, 'height': 860}); pg = ctx.new_page(); pg.set_default_timeout(5000)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        def gs(r):
            u = r.request.url
            d = {'ok': True, 'notis': notis} if 'api=notis' in u else {'ok': False}
            r.fulfill(status=200, content_type='application/json', body=json.dumps(d))
        pg.route('**/script.google.com/**', gs)
        stub = 'window.supabase={createClient:function(){return{rpc:function(n){return Promise.resolve(' + json.dumps({'data': ST}) + ');}}}};'
        pg.route('https://cdn.jsdelivr.net/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body=stub))
        pg.route('https://fonts.googleapis.com/**', lambda r: r.abort())
        pg.goto(BASE + path); pg.wait_for_timeout(900)
        return ctx, pg, errs

    def t1():
        ctx, pg, errs = buka(N)
        assert pg.is_visible('#notis-home'), '首页有通告'
        items = pg.locator('#notis-home .ntem')
        assert items.count() == 3, '首页最多 3 则'
        assert '置顶' in items.nth(0).inner_text() and '📌' in items.nth(0).inner_text()
        y = lambda s: pg.locator(s).bounding_box()['y']
        assert y('#go-check') < y('#notis-home') < y('#view-home .gallery'), '查询下面、成就上面'
        assert pg.is_visible('#notis-semua') and '4' in pg.inner_text('#notis-semua'), '看全部（4 则）'
        assert '<img' not in pg.inner_html('#notis-home') and '&lt;b&gt;' in pg.inner_html('#notis-home'), '资料当文字'
        assert not errs, errs; ctx.close()
    test('首页：通告最多 3 则，置顶在前，查询下面', t1)

    def t2():
        ctx, pg, errs = buka(N)
        pg.locator('#notis-home .ntem').nth(1).click(); pg.wait_for_timeout(200)
        assert pg.is_visible('#view-notis') and pg.evaluate('location.hash') == '#notis'
        assert '通告' in pg.inner_text('#appbar-t')
        t = pg.inner_text('#notis-list')
        assert '第二行' in t and '第三行' in t and '第四则' in t, '里面显示全部内容'
        a = pg.locator('#notis-list a.btn')
        assert a.count() == 1 and a.get_attribute('href') == 'https://forms.gle/x' and '填表格' in a.inner_text() and a.get_attribute('target') == '_blank'
        assert '10/1/2027' in t, '日期写成日/月/年'
        ctx.close()
    test('按通告进入全部通告页：全文 + 链接按钮', t2)

    def t3():
        ctx, pg, errs = buka([])
        assert not pg.is_visible('#notis-home'), '没通告就不显示'
        ctx.close()
        ctx, pg, errs = buka(N, '/#notis')
        assert pg.is_visible('#view-notis') and '周会日' in pg.inner_text('#notis-list'), '#notis 直接打开'
        ctx.close()
    test('没有通告不显示；#notis 直接打开', t3)
    br.close()
done()
