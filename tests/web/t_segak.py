# 2026-12-23：SEGAK / BMI 记录 segak/（假资料，不碰线上）
import sys, os, json; sys.path.insert(0, os.path.dirname(__file__))
from mock import *
import openpyxl
srv, BASE = serve()
SB = """window.supabase = { createClient: function () { return { auth: { getSession: async function () { return { data: { session: window.TIADA ? null : { access_token: 'T', user: { email: 'g-1@moe-dl.edu.my' } } } }; } },
  rpc: async function (fn, a) { try { if (window.OFF) throw new Error('Failed to fetch'); return { data: JSON.parse(JSON.stringify(window.FAKE(fn, a || {}))), error: null }; } catch (e) { return { data: null, error: { message: e.message } }; } } }; } };"""
FAKE = """window.DB = JSON.parse(sessionStorage.DB || '{}'); window.LOG = [];
 const KL = [['2A', 2, 'GURU A'], ['4A', 4, 'GURU A'], ['4B', 4, null]];
 const MU = k => Array.from({length: 12}, (_, i) => ({no: k + (i + 1), nama: 'MURID ' + k + (i + 1) + (i === 0 ? ' <b>X</b>' : ''), zh: '学生' + (i + 1), kelas: k, tahun: +k[0], j: i < 6 ? 'L' : 'P'}));
 window.FAKE = (fn, a) => { LOG.push([fn, a]);
  if (fn === 'kk_segak_mula') { const s = !!window.ADMIN; return {nama: 'GURU A', semua: s, guru: s ? ['GURU A', 'GURU B'] : null, kelas: window.KOSONG ? [] : KL.filter(x => s || x[2] === 'GURU A').map(x => ({kelas: x[0], tahun: x[1], guru: x[2], jumlah: 12, siap1: 0, siap2: 0}))}; }
  if (fn === 'kk_segak_buka') return a.p_kelas.flatMap(MU).map(m => ({...m, r: DB[a.p_ujian + m.no] || null}));
  if (fn === 'kk_segak_guru') { window.TUKAR = a; return null; }
  if (fn === 'kk_segak_simpan') { a.p.forEach(q => { const r = DB[a.p_ujian + q.no] = DB[a.p_ujian + q.no] || {cm: null, kg: null, bangku: null, xh: false, tubi: null, ringkuk: null, jangkau: null, status: null, tarikh: '2027-03-15'};
     if (q.u === 'bmi') { r.cm = q.v && q.v[0]; r.kg = q.v && q.v[1]; } else if (q.v === 'XH') { r.xh = true; r.bangku = null; } else { r[q.u] = q.v; if (q.v !== null && q.u !== 'status') r.status = null; } }); sessionStorage.DB = JSON.stringify(DB); return {bil: a.p.length, tolak: window.TOLAK || []}; } };"""
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
    def buka(pre=''):
        c = br.new_context(viewport={'width': 375, 'height': 800}, accept_downloads=True); q = c.new_page(); q.set_default_timeout(4000); Mock().attach(q)
        q.route('https://cdn.jsdelivr.net/npm/@supabase/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body=SB))
        e = []; q.on('pageerror', lambda x: e.append(str(x))); q.add_init_script(pre + FAKE + 'window.print=()=>{window.PRN=(window.PRN||0)+1}')
        q.goto(BASE + '/segak/'); q.wait_for_timeout(300); return q, e
    q, e = buka()
    def t1():
        assert [x.get_attribute('data-k') for x in q.query_selector_all('[data-k]')] == ['2A', '4A'], '只看到自己的班'
        assert q.query_selector('[data-xl]') is None and q.query_selector('[data-v="guru"]') is None, '普通老师没有管理功能'; assert q.query_selector('[data-t]') is None, '班少不用选年级'
        q.click('[data-k="4A"]'); assert q.locator('[data-u]').count() == 5
        q.click('[data-u="tubi"]'); assert q.locator('[data-c]').count() == 2 and '单' not in q.inner_text('#v')
        q.click('text=直接记录'); assert '<b>X</b>' in q.inner_text('.nama') and q.query_selector('.nama b b') is None, 'esc'
        q.click('[data-n="14"]'); assert '14 · 4 分' in q.inner_text('#ucap'); q.wait_for_timeout(100)
        assert q.evaluate("DB['14A1'].tubi") == 14 and q.is_hidden('#simpan'), '马上存到资料库'
    test('自己的班 → 俯卧撑 → 点一下就存', t1)
    def t2():
        q.evaluate('window.OFF=true'); q.click('[data-n="9"]'); q.click('[data-s="th"]'); q.wait_for_timeout(100)
        assert '没有网络' in q.inner_text('#simpan') and '2' in q.inner_text('#simpan')
        q.evaluate("window.dispatchEvent(new Event('beforeunload'))")
        assert len(q.evaluate("JSON.parse(localStorage.getItem('segak_q_g-1@moe-dl.edu.my'))")) == 2, '存在手机'
        q.evaluate("window.OFF=false;window.dispatchEvent(new Event('online'))"); q.wait_for_timeout(200)
        assert q.is_hidden('#simpan') and q.evaluate("DB['14A2'].tubi") == 9 and q.evaluate("DB['14A3'].status") == 'TH'
        assert q.evaluate("localStorage.getItem('segak_q_g-1@moe-dl.edu.my')") is None, '送完就清掉'
    test('没有网络先存手机，有网络自动送', t2)
    def t3():
        q.evaluate("DB['14A1'].jangkau = 33"); q.click('#balik'); q.click('#balik'); q.wait_for_timeout(200)
        assert '1 / 12' not in q.inner_text('[data-u="tubi"]') and '3 / 12' in q.inner_text('[data-u="tubi"]')
        assert '2 / 12' in q.inner_text('[data-u="jangkau"]'), '另一部手机填的会出现（33 cm + 缺席）: ' + q.inner_text('[data-u="jangkau"]')
        for u, ks in (('bangku', ['1', '1', '8']), ('ringkuk', None)):
            q.click(f'[data-u="{u}"]'); q.click('text=直接记录')
            if ks: [q.click(f'[data-d="{k}"]') for k in ks]; q.click('[data-s="xh"]')
            else: q.click('[data-n="15"]')
            q.click('#balik'); q.click('#balik')
        q.click('[data-u="bmi"]'); q.click('[data-v="rekod"]')
        for t in ('135.5', '30.2'): [q.click(f'[data-d="{k}"]') for k in t]; q.click('#okbmi')
        q.wait_for_timeout(100); q.click('#balik'); q.click('#balik'); q.click('[data-v="hasil"]'); q.wait_for_timeout(200)
        r = q.inner_text('tbody tr:first-child').split(); assert r[-2:] == ['15', 'B'], r
        assert 'B' not in q.inner_text('tbody tr:nth-child(2)').split(), '没做完没有等级'
    test('两部手机的资料合在一起，总分和等级正确', t3)
    def t4():
        q.click('[data-cetak]'); q.wait_for_timeout(300); assert q.evaluate('PRN') == 1
        q.pdf(path='/tmp/segak.pdf', prefer_css_page_size=True, print_background=True)
        import subprocess; t = subprocess.run(['pdftotext', '-layout', '/tmp/segak.pdf', '-'], capture_output=True, text=True).stdout
        assert 'REKOD UJIAN SEGAK' in t and '15/03/2027' in t and '1 / 1 (100.0%)' in t and '看成绩' not in t, t[:900]
        assert t.count('\f') == 1, '一班一页'
    test('打印：每班一张 A4', t4)
    def t5():
        a, ea = buka('window.ADMIN=1;'); assert a.locator('[data-t]').count() == 2 and a.locator('[data-k]').count() == 1, '先显示一个年级'
        a.click('[data-t="4"]'); a.reload(); a.wait_for_timeout(300); assert a.get_attribute('[data-t="4"]', 'aria-pressed') == 'true', '记得上次的年级'
        assert a.locator('[data-k]').count() == 2 and '还没有老师' in a.inner_text('[data-k="4B"]'); assert a.evaluate('document.documentElement.scrollWidth') <= 375 and a.locator('[data-k="4A"]').bounding_box()['width'] > 150
        with a.expect_download() as d: a.click('[data-xl="4"]')
        d.value.save_as('/tmp/s.xlsx'); w = openpyxl.load_workbook('/tmp/s.xlsx'); assert w.sheetnames == ['4A', '4B'] and w['4A'].max_row == 13 and w['4A']['A1'].value == 'Bil'
        a.click('[data-cetakt="4"]'); a.wait_for_timeout(300); assert a.locator('#cetak section').count() == 2
        a.click('[data-v="guru"]'); a.select_option('[data-tk="4B"]', 'GURU B'); a.wait_for_timeout(100); assert a.evaluate('TUKAR') == {'p_kelas': '4B', 'p_guru': 'GURU B'}
        a.click('#balik'); a.click('[data-t="2"]'); a.click('[data-k="2A"]'); a.wait_for_timeout(100); assert a.locator('[data-u]').count() == 1, '二年级只有 BMI'
        assert not ea, ea
    test('管理员：全年级打印、Excel、换体育老师', t5)
    def t6():
        k, _ = buka('window.KOSONG=1;'); assert '没有负责的体育班级' in k.inner_text('#v')
        n, _ = buka('window.TIADA=1;'); assert '请先登入' in n.inner_text('#v')
        x, _ = buka("window.TOLAK=[{ralat:'没有这班的权限'}];"); x.click('[data-k="4A"]'); x.click('[data-u="tubi"]'); x.click('text=直接记录'); x.click('[data-n="5"]'); x.wait_for_timeout(100); assert '没有这班的权限' in x.inner_text('#simpan')
        q.set_viewport_size({'width': 360, 'height': 700}); assert q.evaluate('document.documentElement.scrollWidth') <= 360 and not e, e
    test('不教 PJ、没登入、被拒绝都有说明；不会超出手机画面', t6)
    br.close()
done()
