# 2026-12-23：家长页「查询」加 2027 五、六年级：学号 + 孩子全名 → 三个活动 + 组别 + 老师
import sys, os, json; sys.path.insert(0, os.path.dirname(__file__))
from mock import *
srv, BASE = serve()
ST = {'school': 'SJK(C) KUO KUANG 2', 'classes': ['2A', '3B'], 'activities': [], 'openAt': 0, 'closeAt': 1, 'published': True, 'now': 2000000000000}
OK = {'ok': True, 'murid': {'nama': 'TAN AH KOW', 'zh': '陈亚九', 'kelas': '5B', 'tahun': 5}, 'aktiviti': [
  {'kat': '制服团体', 'zh': '红新月会', 'bm': 'Bulan Sabit Merah', 'kumpulan': 3, 'label': 'Tahun 5', 'guru': 'CIKGU A'},
  {'kat': '学会', 'zh': '合唱团', 'bm': 'Kelab Koir', 'kumpulan': None, 'label': '', 'guru': None},
  {'kat': '运动与球类', 'zh': '篮球', 'bm': 'Bola Keranjang', 'kumpulan': 2, 'label': 'Tahun 5', 'guru': 'CIKGU <b>B</b>'}]}
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    def buka(jawab):
        ctx = br.new_context(viewport={'width': 400, 'height': 860}); pg = ctx.new_page(); pg.set_default_timeout(5000)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.route('**/script.google.com/**', lambda r: r.fulfill(status=200, content_type='application/json', body='{"ok":false}'))
        stub = ('window.__rpc=[];window.supabase={createClient:function(){return{rpc:function(n,a){window.__rpc.push([n,a]);'
                'if(n==="kk_semak_atas")return Promise.resolve({data:' + json.dumps(jawab) + '});'
                'return Promise.resolve(' + json.dumps({'data': ST}) + ');}}}};')
        pg.route('https://cdn.jsdelivr.net/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body=stub))
        pg.route('https://fonts.googleapis.com/**', lambda r: r.abort())
        pg.goto(BASE + '/#semak'); pg.wait_for_timeout(800)
        return ctx, pg, errs

    def t1():
        ctx, pg, errs = buka(OK)
        assert pg.is_visible('#c-jenis'), '先选年级'
        b34 = pg.locator('#c-jenis button[data-t="34"]'); b56 = pg.locator('#c-jenis button[data-t="56"]')
        assert b34.bounding_box()['height'] >= 70 and b56.bounding_box()['height'] >= 70, '大按钮'
        bg = lambda l: l.evaluate('e => getComputedStyle(e).backgroundColor')
        pg.click('#c-jenis button[data-t="34"]'); c34 = bg(b34)
        pg.click('#c-jenis button[data-t="56"]'); c56 = bg(b56)
        assert c34 != c56, '两个年级用不同颜色：' + c34 + ' / ' + c56
        assert pg.evaluate("getComputedStyle(document.getElementById('b-check')).backgroundColor") == c56, '查询按钮跟着变颜色'
        pg.click('#c-jenis button[data-t="34"]')
        assert pg.is_visible('#c-class') and not pg.is_visible('#c-nama'), '默认三、四年级：学号 + 2026 班级'
        pg.click('#c-jenis button[data-t="56"]')
        assert pg.is_visible('#c-nama') and not pg.is_visible('#c-class'), '五、六年级：学号 + 全名'
        pg.fill('#c-no', '95001'); pg.fill('#c-nama', 'Tan Ah Kow'); pg.click('#b-check'); pg.wait_for_timeout(300)
        rpc = pg.evaluate('window.__rpc.filter(x=>x[0]==="kk_semak_atas")')
        assert rpc and rpc[-1][1] == {'p_no': '95001', 'p_nama': 'Tan Ah Kow'}, rpc
        t = pg.inner_text('#check-out')
        for w in ['陈亚九', 'TAN AH KOW', '5B', '红新月会', '第 3 组', 'CIKGU A', '合唱团', '篮球', '第 2 组']: assert w in t, w + ' / ' + t
        assert '<b>' not in pg.inner_html('#check-out').replace('<b>B</b>', 'X') or 'CIKGU &lt;b&gt;' in pg.inner_html('#check-out'), '资料当文字'
        assert not errs, errs
        ctx.close()
    test('五、六年级：学号 + 全名 → 活动 + 组别 + 老师', t1)

    def t2():
        ctx, pg, errs = buka({'ok': False, 'msg': '找不到这位学生'})
        pg.click('#c-jenis button[data-t="56"]')
        pg.click('#b-check'); assert '学号' in pg.inner_text('#e-check'), '空的先提醒'
        pg.fill('#c-no', '95001'); pg.fill('#c-nama', 'X'); pg.click('#b-check'); pg.wait_for_timeout(300)
        assert '找不到' in pg.inner_text('#e-check')
        pg.click('#c-jenis button[data-t="34"]')
        assert pg.inner_text('#e-check') == '' and pg.inner_text('#check-out') == '', '换年级清掉旧结果'
        ctx.close()
    test('找不到 / 没填 / 换年级', t2)
    def t3():
        ctx, pg, errs = buka(OK)
        pg.click('#c-jenis button[data-t="baru"]')
        assert pg.is_visible('#c-nama') and not pg.is_visible('#c-class'), '新插班生：学号 + 全名'
        pg.fill('#c-no', '25999'); pg.fill('#c-nama', 'X Y'); pg.click('#b-check'); pg.wait_for_timeout(300)
        assert pg.evaluate('window.__rpc.filter(x=>x[0]==="kk_semak_atas").length') == 1 and '红新月会' in pg.inner_text('#check-out')
        ctx.set_default_timeout(3000); pg.set_viewport_size({'width': 360, 'height': 800}); assert pg.evaluate('document.documentElement.scrollWidth') <= 360
        pg.screenshot(path='/tmp/atas.png'); ctx.close()
    test('新插班生按钮', t3)
    br.close()
done()
