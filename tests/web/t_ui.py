# 界面优化（2026-12-21）
import sys, os, json; sys.path.insert(0, os.path.dirname(__file__))
from mock import *
srv, BASE = serve()
KEY = 'sb-%s-auth-token' % REF
TAKWIM = [{'tarikh': '2027-01-13', 'minggu': 'M0', 'slot1': '运动与球类', 'slot2': '制服团体', 'aktif': True}]
KUMP = [{'id': 11, 'unit': 'U2', 'kat': '制服团体', 'zh': '童子军', 'bm': 'Pengakap', 'no': 1, 'label': '3A+3N', 'lapor': '3', 'guru': 'GURU A', 'sendiri': True},
        {'id': 21, 'unit': 'S3', 'kat': '运动与球类', 'zh': '排球', 'bm': 'Bola Tampar', 'no': 2, 'label': '4B', 'lapor': '4', 'guru': 'GURU A', 'sendiri': True},
        {'id': 31, 'unit': 'C1', 'kat': '学会', 'zh': '华文学会', 'bm': 'P. Bahasa Cina', 'no': 1, 'label': '5A', 'lapor': '5', 'guru': 'GURU A', 'sendiri': True}]
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    def buka(tok='TOK_MOE', m=None, hash='', w=390, jam=None):
        ctx = br.new_context(viewport={'width': w, 'height': 844})
        if jam: ctx.add_init_script('(() => { const N = Date.parse("%s"); Date.now = () => N; })()' % jam)
        pg = ctx.new_page(); m = m or Mock(); m.attach(pg)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(BASE + '/tugas/manifest.webmanifest'); pg.evaluate('s => { localStorage.clear(); localStorage.setItem(s[0], s[1]); }', [KEY, sesi(tok)])
        pg.goto(BASE + '/tugas/' + hash); pg.wait_for_timeout(1600); return ctx, pg, m, errs
    def guru_m():
        m = Mock(); m.takwim = TAKWIM; m.saya = {'TOK_MOE': {'login': True, 'nama': 'GURU A', 'admin': False, 'kumpulan': KUMP}}
        m.rumah = {'takwim': TAKWIM[0], 'sesi': {}, 'laporan': {'11': {'saya': True, 'status': None}, '21': {'saya': False}}}
        return m

    def t1():
        ctx, pg, m, errs = buka(m=guru_m())
        assert pg.inner_text('#hnama') == 'GURU A', pg.inner_text('#hnama')
        t = pg.inner_text('#minggu')
        assert '13/1' in t and 'Pengakap' in t and 'Bola Tampar' in t, t
        assert 'P. Bahasa Cina' not in t and '华文学会' not in t, '学会那天没活动，不显示：' + t
        assert '轮到你写报告' in t, t
        assert not errs, errs; ctx.close()
    test('首页：欢迎 + 我这星期卡（两个单位都列出，轮到写报告）', t1)

    def t2():
        m = Mock(); m.takwim = TAKWIM; m.saya = {'TOK_ADM': {'login': True, 'nama': None, 'admin': True, 'kumpulan': []}}
        ctx, pg, m, errs = buka('TOK_ADM', m)
        assert not pg.is_visible('#minggu'), '没有组别 → 没有我这星期卡'
        assert not errs, errs; ctx.close()
    test('没有组别：不显示我这星期卡、不出错', t2)

    def t3():
        m = Mock(); m.takwim = TAKWIM
        m.saya = {'TOK_ADM': {'login': True, 'nama': 'GPK', 'admin': True, 'kumpulan': []}}
        m.ringkasan = [{'id': 1, 'kat': '运动与球类', 'dihantar': True}, {'id': 2, 'kat': '制服团体', 'dihantar': False}, {'id': 3, 'kat': '学会', 'dihantar': False}]
        m.ringkasan_lap = [{'unit': 'S1', 'jadual': True, 'status': 'dihantar'}, {'unit': 'U2', 'jadual': True, 'status': 'draf'}, {'unit': 'C1', 'jadual': False, 'status': None}]
        ctx, pg, m, errs = buka('TOK_ADM', m)
        assert pg.is_visible('#semua'), '管理员要有全校卡'
        t = pg.inner_text('#semua'); assert t.count('1 / 2') == 2, t
        assert 'hadir/' in pg.get_attribute('#semua', 'href')
        assert not errs, errs; ctx.close()
    test('管理员：全校这星期卡（只算当天有活动的组）', t3)

    def t4():
        ctx, pg, m, errs = buka(m=guru_m())
        assert not pg.is_visible('#semua'), '一般老师没有全校卡'; ctx.close()
    test('一般老师：没有全校卡', t4)
    def t5():
        ctx, pg, m, errs = buka(m=guru_m(), hash='#/guru')
        assert 'GURU A' in pg.inner_text('#out'), '一进来就显示自己的任务'
        pos = pg.evaluate("[document.getElementById('out'), document.getElementById('q')].map(e => e.getBoundingClientRect().top)")
        assert pos[0] < pos[1], '我的任务要在搜索框上面：%s' % pos
        assert 'Cari guru lain' in pg.get_attribute('#q', 'placeholder')
        assert pg.input_value('#q') == '', '搜索框不要预先填自己的名字'
        assert not errs, errs; ctx.close()
    test('教师管理：自己的任务在上，查别的老师在下', t5)
    def t6():
        ctx, pg, m, errs = buka(m=guru_m(), hash='#/murid')
        big = pg.eval_on_selector_all('#pmurid .big2 a', 'l => l.map(a => a.getAttribute("href"))')
        assert len(big) == 2 and 'hadir/' in big[0] and 'm=laporan' in big[1], big
        ik = pg.eval_on_selector_all('#pmurid .ikon a', 'l => l.map(a => a.getAttribute("href"))')
        assert len(ik) == 8 and ik[0] == '#/murid/cari' and ik[1] == '#/murid/cetak', '圆形图标 8 个（2026-12-23 加 SEGAK），查询学生、打印名单在前: %s' % ik
        assert pg.query_selector('#pmurid .ikon a#pajsk[href*="m=sasaran"]'), 'PAJSK 图标'
        assert not pg.query_selector('#pmurid svg.lk'), '不要锁图示'
        assert 'Perlu log masuk' not in pg.inner_text('#pmurid'), '不要登入提示'
        assert pg.get_attribute('#pmurid .home', 'href') == '#/'
        ctx.close()
    test('学生管理：两大按钮 + 6 项列表，没有锁和登入提示', t6)
    def t7():
        ctx, pg, m, errs = buka(m=guru_m(), hash='#/murid/pt')
        assert 'Kembali 返回' not in pg.inner_text('#pmurid'), '只留顶上返回'
        assert pg.get_attribute('#pmurid .home', 'href') == '#/murid', pg.get_attribute('#pmurid .home', 'href')
        pg.goto(BASE + '/tugas/#/guru/info'); pg.wait_for_timeout(800)
        assert 'Kembali 返回' not in pg.inner_text('#pguru')
        assert pg.get_attribute('#pguru .home', 'href') == '#/guru'
        pg.goto(BASE + '/tugas/#/guru'); pg.wait_for_timeout(500)
        assert pg.get_attribute('#pguru .home', 'href') == '#/'
        assert not errs, errs; ctx.close()
    test('分页只留顶上返回，箭头回上一层', t7)
    def vis3(pg): return [pg.is_visible('#pts%d' % i) for i in (1, 2, 3)]
    def t8():
        ctx, pg, m, errs = buka(m=guru_m(), hash='#/murid/pt')
        assert vis3(pg) == [True, False, False], vis3(pg)
        pg.evaluate('ptLangkah(2)'); assert vis3(pg) == [False, True, False], vis3(pg)
        pg.evaluate("""document.getElementById('f-nama').value = 'KEJOHANAN CATUR';
          var b = ptBaris(document.querySelector('#f-murid .ptm')); b.n.value = 'TAN AH KOW'; b.k.value = '4A'; b.e.value = '100 METER';""")
        pg.evaluate('ptLangkah(3)'); assert vis3(pg) == [False, False, True], vis3(pg)
        t = pg.inner_text('#ptring'); assert 'KEJOHANAN CATUR' in t and 'TAN AH KOW' in t and '100 METER' in t, t
        assert '指导老师' in pg.inner_text('#pts2'), '带队 / 指导老师'
        w = pg.inner_text('#f-fbw'); assert '比赛照' in w and '得奖照' in w and '合影' in w, w
        assert not errs, errs; ctx.close()
    test('校外比赛：3 步，第 3 步有摘要', t8)
    def t9():
        ctx, pg, m, errs = buka(m=guru_m(), hash='#/murid/pt')
        pg.on('dialog', lambda d: d.dismiss())
        pg.evaluate("""const dt = new DataTransfer(); dt.items.add(new File(['%PDF-1.4 x'], 'a.pdf', {type: 'application/pdf'}));
          document.getElementById('f-sijil').files = dt.files; ptLangkah(3); document.getElementById('f-semak').checked = true; ptHantar();""")
        pg.wait_for_timeout(300)
        assert vis3(pg) == [False, True, False], '缺资料要回到第 2 步：%s' % vis3(pg)
        pg.evaluate("ptLangkah(3); ptSalah('sijil 证书')"); pg.wait_for_timeout(300)
        assert vis3(pg) == [True, False, False], '没证书要回到第 1 步'
        pg.evaluate("ptLangkah(3); ptSalah('✔ semakan 打勾确认已检查')")
        assert vis3(pg) == [False, False, True], '只差打勾就留在第 3 步'
        ctx.close()
    test('校外比赛：提交时缺资料回到对应步骤', t9)
    def t10():
        ctx, pg, m, errs = buka(m=guru_m())
        h = pg.evaluate("""(() => { const e = document.getElementById('foot'), c = getComputedStyle(e);
          return Math.round((e.getBoundingClientRect().height - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom)) / parseFloat(c.lineHeight)); })()""")
        assert h == 1, '首页底部说明一行就好：%s 行' % h
        pg.goto(BASE + '/tugas/#/guru'); pg.wait_for_timeout(600)
        h2 = pg.evaluate("document.getElementById('sl-guru').getBoundingClientRect().height")
        assert 0 < h2 <= 160, '底部照片变矮：%s px' % h2
        ctx.close()
    test('底部：说明一行、照片变矮', t10)
    def t11():
        ctx, pg, m, errs = buka(m=guru_m(), hash='#/guru')
        assert not pg.is_visible('#sl-murid'), '学生页的照片不能出现在教师页'
        pg.goto(BASE + '/tugas/#/'); pg.wait_for_timeout(500)
        assert not pg.is_visible('#sl-murid') and not pg.is_visible('#sl-guru'), '首页不显示其他页的照片'
        assert pg.evaluate("getComputedStyle(document.querySelector('#phome .hband .hsapa')).backgroundColor") in ('rgba(0, 0, 0, 0)', 'transparent'), '欢迎字不要有底色'
        ctx.close()
    test('版面：各页照片不外漏、欢迎字没有底色', t11)
    def t12():
        ctx, pg, m, errs = buka(m=guru_m(), hash='#/guru')
        pos = pg.evaluate("[document.getElementById('akt'), document.getElementById('out'), document.getElementById('q')].map(e => e.getBoundingClientRect().top)")
        assert pos[0] < pos[1] < pos[2], '活动按钮在我的任务上面、搜索框在下面：%s' % pos
        ctx.close()
    test('教师管理：活动选择在最上面', t12)
    def r1():
        ctx, pg, m, errs = buka(m=guru_m(), hash='#/murid/pt')
        pg.evaluate("document.getElementById('f-msg').innerHTML = '✓ Berjaya dihantar 已提交'; ptLepasHantar();")
        assert pg.is_visible('#f-msg') and 'Berjaya' in pg.inner_text('#f-msg'), '提交成功的讯息要看得到'
        ctx.close()
    test('审查 I1：提交成功后讯息看得到', r1)
    def r2():
        m = guru_m(); m.takwim = []
        ctx, pg, m, errs = buka(m=m, jam='2027-01-14T02:00:00Z')   # 星期四
        q = [c[1] for c in m.calls if c[0] == 'takwim']
        assert pg.evaluate('tglIni()') == '2027-01-14'
        assert q and all('tarikh=gte.2027-01-11' in u for u in q), '我这星期要从这星期一开始找：%s' % q
        ctx.close()
    test('审查 I2：星期四、五还看得到这星期（从星期一找）', r2)
    def r3():
        ctx, pg, m, errs = buka(m=guru_m(), hash='#/murid/pt')
        assert pg.evaluate("document.querySelector('#ptnav button.on') && document.querySelector('#ptnav button.on').textContent").startswith('①')
        ctx.close()
    test('审查：一打开表格第 1 步就标亮', r3)
    def r4():
        ctx, pg, m, errs = buka(m=guru_m(), hash='#/guru')
        pg.evaluate("show('GURU B')"); assert 'GURU B' in pg.inner_text('#out')
        pg.click('#saya-btn'); assert 'GURU A' in pg.inner_text('#out'), '要能回到自己的任务'
        ctx.close()
    test('审查：查别的老师后可以回到自己的任务', r4)
    def u1():
        ctx, pg, m, errs = buka(m=guru_m())
        a = pg.locator('#phome a.ent.info')
        assert a.count() == 1 and '课外活动资讯站' in a.inner_text() and a.get_attribute('href') == '../', a.get_attribute('href') if a.count() else 'tiada'
        ctx.close()
    test('首页：课外活动资讯站入口', u1)
    def u2():
        for jam, isnin in [('2027-01-16T02:00:00Z', '2027-01-18'), ('2027-01-17T02:00:00Z', '2027-01-18'), ('2027-01-15T02:00:00Z', '2027-01-11')]:
            m = guru_m(); m.takwim = []; m.saya['TOK_ADM'] = {'login': True, 'nama': None, 'admin': True, 'kumpulan': []}
            ctx, pg, m, errs = buka(m=m, jam=jam)
            q = [c[1] for c in m.calls if c[0] == 'takwim']
            assert q and all('tarikh=gte.' + isnin in u for u in q), jam + ' → ' + str(q)
            ctx.close()
    test('星期六、日看下星期（老师卡、管理员卡同一个星期三）', u2)
    def u3():
        m = guru_m(); m.gagal = {'kk_rumah': 1}
        ctx, pg, m, errs = buka(m=m)
        assert pg.is_visible('#minggu') and pg.locator('#minggu button.ulang').count() == 1, '读取失败显示重试：' + pg.inner_text('#minggu')
        pg.click('#minggu button.ulang'); pg.wait_for_timeout(800)
        assert 'Pengakap' in pg.inner_text('#minggu'), '重试成功'
        ctx.close()
    test('首页卡读取失败可以重试（不用重新整理）', u3)
    def u4():
        ctx, pg, m, errs = buka(m=guru_m())
        h = pg.locator('#phome .keluar2').bounding_box()['height']
        assert h >= 44, '登出按钮 %s' % h
        ctx.close()
        ctx, pg, m, errs = buka(m=guru_m(), hash='#/murid/pt')
        hs = pg.evaluate("[...document.querySelectorAll('#ptnav button')].map(b => b.getBoundingClientRect().height)")
        assert min(hs) >= 44, '步骤按钮 %s' % hs
        assert pg.get_attribute('#pmurid .home', 'aria-label').startswith('Kembali'), '分页的箭头 = 返回上一层'
        pg.goto(BASE + '/tugas/#/murid'); pg.wait_for_timeout(300)
        assert '首页' in pg.get_attribute('#pmurid .home', 'aria-label')
        ctx.close()
    test('按钮够大；箭头的读屏文字跟着变', u4)
    def u5():
        ctx, pg, m, errs = buka(m=guru_m(), hash='#/murid/pt')
        pg.evaluate("ptLangkah(3); ptGagal(new Error('Sijil 2 melebihi 5 MB. 证书超过 5 MB。'))")
        assert pg.is_visible('#pts1') and '5 MB' in pg.inner_text('#f-msg'), '证书出错回第 1 步'
        pg.evaluate("ptLangkah(3); ptGagal(new Error('Rangkaian 网络'))")
        assert pg.is_visible('#pts3'), '别的错误留在第 3 步'
        ctx.close()
    test('上载证书出错回到第 1 步', u5)
    br.close()
done()
