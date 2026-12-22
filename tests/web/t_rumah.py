# 2026-12-22：家长页改成 app 式首页：先看到「查询孩子的课外活动」大按钮，才艺班 / 活动一览在下面；按进去才显示内容，有返回
import sys, os, json; sys.path.insert(0, os.path.dirname(__file__))
from mock import *
srv, BASE = serve()
KB = {'ok': True, 'tunjuk': False, 'notis': [], 'kelas': [{'sesi': 'pagi', 'hari': '星期一', 'masa': '1pm', 'zh': '武术', 'bm': '', 'guru': '', 'tel': '',
      'yuran': '', 'pautan': 'https://forms.gle/a', 'wa': '', 'lain': '', 'nota': '', 'status': '开放', 'poster': []}]}
TUTUP = {'school': 'SJK(C) KUO KUANG 2', 'title': '2027 课外活动选填', 'classes': ['2A'], 'activities': [], 'openAt': 0, 'closeAt': 1,
         'published': False, 'resultDate': '2027-01-01', 'now': 2000000000000}
BUKA = dict(TUTUP, closeAt=9000000000000)
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
    def buka(path, kb=KB, state=TUTUP, capai=None):
        ctx = br.new_context(viewport={'width': 400, 'height': 860}); pg = ctx.new_page(); pg.set_default_timeout(5000)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        def gs(r):
            u = r.request.url
            if 'api=capaiimg' in u: d = {'ok': True, 'data': PNG}
            elif 'api=capai' in u: d = capai if capai is not None else {'ok': False}
            else: d = kb
            r.fulfill(status=200, content_type='application/json', body=json.dumps(d))
        pg.route('**/script.google.com/**', gs)
        stub = 'window.supabase={createClient:function(){return{rpc:function(n){return Promise.resolve(' + json.dumps({'data': state}) + ');}}}};'
        pg.route('https://cdn.jsdelivr.net/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body=stub))
        pg.route('https://fonts.googleapis.com/**', lambda r: r.abort())
        pg.goto(BASE + path); pg.wait_for_timeout(900)
        return ctx, pg, errs
    VIEWS = ['#view-pick', '#view-list', '#view-check', '#view-kb']

    def t1():
        ctx, pg, errs = buka('/')
        assert pg.is_visible('#view-home'), '一打开是首页'
        assert not [v for v in VIEWS if pg.is_visible(v)], '首页不显示其他内容'
        assert pg.is_visible('#go-check') and 'big' in pg.get_attribute('#go-check', 'class'), '查询是大按钮'
        assert not pg.is_visible('#go-pick'), '截止后没有选填按钮'
        assert not pg.is_visible('#go-list'), '截止后不显示活动一览'
        assert not pg.is_visible('#go-kb'), '才艺班「显示」= 否 → 不出现'
        assert '2027-01-01' in pg.inner_text('#go-check'), '查询按钮写公布日期'
        assert not errs, errs
        ctx.close()
    test('截止后：首页只有查询大按钮（没有活动一览）', t1)

    def t2():
        ctx, pg, errs = buka('/')
        pg.click('#go-check'); pg.wait_for_timeout(150)
        assert pg.is_visible('#view-check') and not pg.is_visible('#view-home')
        assert pg.evaluate('location.hash') == '#semak'
        assert pg.is_visible('#b-home'), '里面有返回按钮'
        pg.click('#b-home'); pg.wait_for_timeout(150)
        assert pg.is_visible('#view-home') and not pg.is_visible('#view-check')
        pg.click('#go-check'); pg.wait_for_timeout(150)
        assert pg.is_visible('#view-check')
        pg.go_back(); pg.wait_for_timeout(200)
        assert pg.is_visible('#view-home') and not pg.is_visible('#view-list'), '手机返回键回首页'
        ctx.close()
    test('按进去显示内容；返回按钮 / 手机返回键回首页', t2)

    def t3():
        ctx, pg, errs = buka('/', state=BUKA)
        assert pg.is_visible('#go-pick') and 'big' in pg.get_attribute('#go-pick', 'class'), '开放期间选填是大按钮'
        y = lambda s: pg.locator(s).bounding_box()['y']
        assert y('#go-pick') < y('#go-check')
        assert pg.is_visible('#go-list'), '开放期间才有活动一览'
        pg.click('#go-pick'); pg.wait_for_timeout(150)
        assert pg.is_visible('#view-pick') and pg.is_visible('#f-find')
        ctx.close()
    test('开放期间：选填大按钮在最上面', t3)

    def t4():
        kb = dict(KB, tunjuk=True)
        ctx, pg, errs = buka('/', kb=kb)
        assert pg.is_visible('#go-kb'), '「显示」= 是 → 首页有才艺班'
        y = lambda s: pg.locator(s).bounding_box()['y']
        assert y('#go-check') < y('#go-kb'), '才艺班在查询下面'
        pg.click('#go-kb'); pg.wait_for_timeout(150)
        assert pg.is_visible('#view-kb') and pg.evaluate('location.hash') == '#bakat'
        ctx.close()
    test('才艺班开放后：首页出现才艺班按钮（查询下面）', t4)

    def t5():
        ctx, pg, errs = buka('/#semak')
        assert pg.is_visible('#view-check') and not pg.is_visible('#view-home'), '#semak 直接打开查询'
        ctx.close()
        ctx, pg, errs = buka('/#bakat')
        assert pg.is_visible('#view-kb'), '#bakat 直接打开才艺班'
        pg.click('#b-home'); pg.wait_for_timeout(150)
        assert pg.is_visible('#go-kb'), '从 #bakat 回首页也看得到才艺班按钮'
        ctx.close()
    test('直接链接 #semak / #bakat', t5)

    def t6():
        ctx, pg, errs = buka('/')
        assert pg.locator('#view-home .gallery').count() == 1, '成就照片在首页'
        ctx.close()
    test('2026 成就照片放首页', t6)

    CAP = {'ok': True, 'gambar': [{'id': 'G1', 'tajuk': '乒乓 Ping Pong', 'isi': 'MSSD 冠军', 'v': 1}, {'id': 'G2', 'tajuk': '武术 Wushu', 'isi': '州赛', 'v': 1}]}
    def t8():
        ctx, pg, errs = buka('/', capai=CAP)
        pg.wait_for_timeout(300)
        assert '乒乓 Ping Pong' in pg.inner_text('#capai-cap') and 'MSSD 冠军' in pg.inner_text('#capai-cap')
        assert pg.locator('#capai-show img.on').get_attribute('src').startswith('data:image/'), '照片读进来'
        pg.wait_for_timeout(3300)
        assert '武术 Wushu' in pg.inner_text('#capai-cap'), '3 秒换下一张'
        pg.click('#capai-show img.on'); pg.wait_for_timeout(200)
        assert pg.is_visible('#opr-full'), '按照片放大'
        assert not errs, errs
        ctx.close()
    test('成就照片读 Drive 文件夹，3 秒自动换，按了放大', t8)

    def t9():
        ctx, pg, errs = buka('/')
        assert '合唱团' in pg.inner_text('#capai-cap'), '读不到就用原本 4 张'
        assert 'img/koir.jpg' in pg.locator('#capai-show img.on').get_attribute('src')
        ctx.close()
    test('Drive 读不到 / 没照片 → 显示原本 4 张', t9)

    def t10():
        ctx, pg, errs = buka('/', capai=CAP)
        pg.click('#go-check'); pg.wait_for_timeout(3400)
        assert '乒乓' in pg.inner_text('#capai-cap'), '不在首页就不跑'
        ctx.close()
    test('离开首页时成就照片不跑', t10)

    def t7():
        ctx, pg, errs = buka('/')
        assert pg.inner_text('#title') == '课外活动资讯站' and pg.title() == '课外活动资讯站', pg.inner_text('#title')
        assert 'Info Kokurikulum 2027' in pg.inner_text('header'), '副标题'
        assert '选填' not in pg.inner_text('header'), '标题不再写选填（资料库的 title 设置不覆盖）'
        ctx.close()
    test('标题 = 课外活动资讯站', t7)

    def t11():
        ctx, pg, errs = buka('/')
        assert not pg.is_visible('#appbar'), '首页没有返回顶栏'
        pg.click('#go-check'); pg.wait_for_timeout(150)
        assert pg.is_visible('#appbar') and '查询' in pg.inner_text('#appbar-t'), '里面的页面有顶栏 + 页名'
        assert not pg.is_visible('header.top'), '大标题收起来'
        bb = pg.locator('#b-home').bounding_box()
        assert bb['height'] >= 44 and bb['width'] >= 44, '返回键够大'
        pg.evaluate('document.body.style.minHeight="3000px"'); pg.mouse.wheel(0, 1500); pg.wait_for_timeout(200)
        assert pg.locator('#b-home').bounding_box()['y'] < 60, '往下滑返回键还在顶上'
        pg.click('#b-home'); pg.wait_for_timeout(150)
        assert pg.is_visible('#view-home') and pg.is_visible('header.top')
        ctx.close()
    test('里面的页面：固定在顶上的返回键 + 页名', t11)
    br.close()
done()
