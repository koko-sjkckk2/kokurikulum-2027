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
    def buka(jam, tk=TK, w=390):
        ctx = br.new_context(viewport={'width': w, 'height': 900}, device_scale_factor=2)
        ctx.add_init_script('(() => { const N = Date.parse("%s"); Date.now = () => N; })()' % jam)
        pg = ctx.new_page(); m = Mock(); m.takwim = [t for t in tk if t['tarikh'] >= jam[:10]]; m.attach(pg)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(BASE + '/tugas/manifest.webmanifest')
        pg.evaluate('s => { localStorage.clear(); localStorage.setItem(s[0], s[1]); }', [KEY, sesi('TOK_MOE')])
        pg.goto(BASE + '/tugas/#/guru/info'); pg.wait_for_timeout(1600); return ctx, pg, errs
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
