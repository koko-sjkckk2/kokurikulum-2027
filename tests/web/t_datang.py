# 通告页「接下来的课外活动」（2026-12-23）
import sys, os, json; sys.path.insert(0, os.path.dirname(__file__))
import mock
from mock import *
srv, BASE = serve(); KEY = 'sb-%s-auth-token' % REF
SHOT = os.environ.get('SHOT')
mock.DATA['info'] = [{'tarikh': '03/12/2026', 'tajuk': 'Semua tugasan kini di Semak Tugas · 所有工作安排都在这里查看', 'butiran': 'Pilih aktiviti → taip nama → lihat tugas anda.'}]
mock.DATA['aktiviti'] = [
 {'nama': 'Kejohanan Merentas Desa 2027', 'zh': '越野赛跑', 'tarikh': '13 Januari 2027 (Rabu)', 'masa': '7.30 – 10.00 pagi', 'tempat': 'SJK (C) Kuo Kuang 2', 'url': 'https://drive.google.com/x', 'nota': ''},
 {'nama': 'Sukantara 2027', 'zh': '田径初赛', 'tarikh': '5 & 6 Januari 2027 (Selasa & Rabu)', 'masa': '7.00 – 10.00 pagi', 'tempat': 'Padang SJK (C) Kuo Kuang 2', 'url': 'javascript:alert(1)', 'nota': ''},
 {'nama': 'Rumah Sukan 2027', 'zh': '色队', 'tarikh': 'Sepanjang tahun 2027', 'masa': '', 'tempat': '', 'url': '', 'nota': ''}]
K = ['学会', '制服团体']
TK = [{'tarikh': t, 'minggu': 'M%d' % (i + 1), 'slot1': '运动与球类', 'slot2': K[i % 2], 'catatan': 'Aktiviti kokurikulum bermula' if not i else None}
      for i, t in enumerate(['2027-01-27', '2027-02-03', '2027-02-10', '2027-02-17', '2027-02-24'])]
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    def buka(jam, tk=TK, w=390, hal='#/guru/info', rm='no-preference'):
        ctx = br.new_context(viewport={'width': w, 'height': 900}, device_scale_factor=2, reduced_motion=rm)
        ctx.add_init_script('(() => { const N = Date.parse("%s"); Date.now = () => N; })()' % jam)
        pg = ctx.new_page(); m = Mock(); m.takwim = [t for t in tk if t['tarikh'] >= jam[:10]]; m.attach(pg)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(BASE + '/tugas/manifest.webmanifest')
        pg.evaluate('s => { localStorage.clear(); localStorage.setItem(s[0], s[1]); }', [KEY, sesi('TOK_MOE')])
        pg.goto(BASE + '/tugas/' + hal); pg.wait_for_timeout(1600); return ctx, pg, errs
    def t1():
        ctx, pg, e = buka('2026-12-23T06:00:00Z')
        assert pg.locator('#datang .ev1').count() == 3
        if SHOT: pg.screenshot(path=SHOT, full_page=True)
        pg.click('#datang .semua'); t = pg.inner_text('#datang')
        assert t.index('Sukantara') < t.index('才艺班表演') < t.index('Merentas Desa') < t.index('TKRS') < t.index('M1'), t
        assert '13 天后' in t and 'Rumah Sukan' not in t, t
        assert pg.locator('#datang a').count() == 1, 'javascript: 链接不可显示'
        assert pg.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert pg.locator('#datang .ev1').count() == 17
        assert 'Mesyuarat' not in pg.inner_text('#datang'); assert pg.is_visible('#info') and not e, e; ctx.close()
    test('按日期排、没日期的不列、只先列 3 项、可展开', t1)
    def t2():
        ctx, pg, e = buka('2027-01-06T02:00:00Z'); t = pg.inner_text('#datang')
        assert 'Sukantara' in t and 'Hari ini' in t, t; ctx.close()
        ctx, pg, e = buka('2027-01-07T02:00:00Z'); assert 'Sukantara' not in pg.inner_text('#datang') and not e; ctx.close()
    test('两天活动第二天仍显示「今天」，过后消失', t2)
    def t3():
        ctx, pg, e = buka('2027-12-30T02:00:00Z'); assert not pg.is_visible('#datang') and pg.is_visible('#info') and not e; ctx.close()
    test('没有活动 → 整块不显示', t3)
    def t4():
        ctx, pg, e = buka('2026-12-23T06:00:00Z')
        r = pg.evaluate('["30 Januari – 2 Februari 2027","1 Ogos 2027","5, 6 dan 7 Mei 2027",""].map(julatTarikh)')
        assert r == [{'mula': '2027-01-30', 'tamat': '2027-02-02'}, {'mula': '2027-08-01', 'tamat': '2027-08-01'}, {'mula': '2027-05-05', 'tamat': '2027-05-07'}, None], r; ctx.close()
    test('日期写法', t4)
    def t5():
        ctx, pg, e = buka('2026-12-23T06:00:00Z'); pg.evaluate("location.hash='#/guru'"); pg.wait_for_timeout(300)
        pg.reload(); pg.wait_for_timeout(1500); pg.click('a[href="#/guru/info"]:visible'); pg.wait_for_timeout(700); pg.click('#datang .semua')
        assert 'M1' in pg.inner_text('#datang') and not e, e; ctx.close()
    test('从教师管理按进去也有星期三日程', t5)
    # 首页「本月活动」动态提醒（2026-12-24）
    def t6():
        ctx, pg, e = buka('2026-12-24T06:00:00Z', hal='#/')
        assert pg.is_visible('#bulan'), '首页要有本月活动卡'
        n = pg.locator('#bulan .bs').count(); assert n >= 3, n
        a = pg.inner_text('#bulan .bs.on'); assert 'Sukantara' in a or '田径' in a, a
        if SHOT: pg.screenshot(path=SHOT.replace('.png', '-home.png'))
        pg.wait_for_timeout(3400); b = pg.inner_text('#bulan .bs.on'); assert a != b, '3 秒后要换下一项'
        assert pg.locator('#bulan .dot').count() == n
        assert pg.evaluate('document.documentElement.scrollWidth <= innerWidth')
        pg.click('#bulan'); pg.wait_for_timeout(500); assert location_hash(pg) == '#/guru/info'
        assert not e, e; ctx.close()
    def location_hash(pg): return pg.evaluate('location.hash')
    test('首页本月活动卡：3 秒自动换、按进去看全部', t6)
    def t7():
        ctx, pg, e = buka('2026-12-24T06:00:00Z', hal='#/', rm='reduce')
        a = pg.inner_text('#bulan .bs.on'); pg.wait_for_timeout(3400)
        assert a == pg.inner_text('#bulan .bs.on'), '减少动态效果：不自动换'; ctx.close()
        ctx, pg, e = buka('2027-12-30T02:00:00Z', hal='#/'); assert not pg.is_visible('#bulan') and not e; ctx.close()
    test('减少动态效果不转；没有活动不显示', t7)
    def t8():   # 2026-12-24：三个入口在校舍照片中间，照片虚化
        ctx, pg, e = buka('2026-12-24T06:00:00Z', hal='#/')
        assert pg.locator('#phome .hhero .hmenu a.ent').count() == 3
        f = pg.evaluate("getComputedStyle(document.querySelector('#phome .hhero .slides img')).filter")
        assert 'blur' in f, f
        h = pg.evaluate("(()=>{const r=document.querySelector('#phome .hhero').getBoundingClientRect(),m=document.querySelector('#phome .hmenu').getBoundingClientRect();return [r.top,r.bottom,m.top,m.bottom]})()")
        assert h[2] >= h[0] and h[3] <= h[1] + 1, h
        if SHOT: pg.screenshot(path=SHOT.replace('.png', '-hero.png'))
        ctx.close()
        ctx, pg, e = buka('2026-12-24T06:00:00Z', hal='#/', w=1280)
        if SHOT: pg.screenshot(path=SHOT.replace('.png', '-pc.png'))
        assert not e, e; ctx.close()
    test('首页三个入口在照片中间、照片虚化', t8)
done()
