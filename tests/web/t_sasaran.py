# 2026-12-23：Sasaran PAJSK 2027 —— hadir/?m=sasaran（老师填目标、管理员总览 + 下载 Excel）
import sys, os, json, io, base64, re; sys.path.insert(0, os.path.dirname(__file__))
from mock import *
import openpyxl
srv, BASE = serve()

# 假 supabase-js：rpc 交给 window.FAKE（每个测试自己设）
SB = """window.supabase = { createClient: function () { return {
  auth: { getSession: async function () { return { data: { session: { access_token: 'T' } } }; }, signOut: async function () {}, signInWithOAuth: function () {} },
  rpc: async function (fn, a) { window.CALLS = (window.CALLS || []).concat([[fn, a]]);
    try { return { data: await window.FAKE(fn, a), error: null }; } catch (e) { return { data: null, error: { message: e.message } }; } } }; } };"""

AHLI = [{'no': '1', 'nama': 'MURID HIJAU', 'zh': '绿', 'kelas': '6A', 'tahun': 6, 'jawatan': 'AHLI AKTIF', 'tanda': 'hijau', 'p': None, 'pr': None, 'pc': None},
        {'no': '2', 'nama': 'MURID KUNING', 'zh': '黄', 'kelas': '6B', 'tahun': 6, 'jawatan': 'NAIB PENGERUSI', 'tanda': 'kuning', 'p': None, 'pr': None, 'pc': None},
        {'no': '3', 'nama': 'MURID <b>X</b>', 'zh': '', 'kelas': '4C', 'tahun': 4, 'jawatan': 'AHLI AKTIF', 'tanda': None, 'p': 'Kuiz Sains', 'pr': 'SEKOLAH', 'pc': 'JOHAN'}]
KUMP = {'id': 7, 'unit': 'C2', 'kat': '学会', 'zh': '国文学会', 'bm': 'Persatuan Bahasa Melayu', 'no': 1, 'label': 'Tahun 4–6', 'guru': 'GURU A',
        'tarikh': '2027-01-27', 'peringkat': ['SEKOLAH', 'ZON', 'DAERAH', 'NEGERI', 'KEBANGSAAN', 'ANTARABANGSA'],
        'pencapaian': ['JOHAN', 'NAIB JOHAN', 'KETIGA', 'KEEMPAT', 'KELIMA', 'SAGUHATI'], 'boleh': True, 'ahli': AHLI}
RING = {'tarikh': '2027-01-27', 'kumpulan': [{'id': 7, 'unit': 'C2', 'kat': '学会', 'zh': '国文学会', 'bm': 'Persatuan Bahasa Melayu', 'no': 1, 'label': 'Tahun 4–6', 'guru': 'GURU A', 'jumlah': 3, 'isi': 1}],
        'sekolah': None}

with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    def buka(saya, fake_js, url='/hadir/baru/?m=sasaran'):
        ctx = br.new_context(accept_downloads=True); pg = ctx.new_page(); pg.set_default_timeout(5000); Mock().attach(pg)
        pg.route('https://cdn.jsdelivr.net/npm/@supabase/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body=SB))
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script('window.SAYA = %s; window.KUMP = %s; window.RING = %s; %s' % (json.dumps(saya), json.dumps(KUMP), json.dumps(RING), fake_js))
        pg.goto(BASE + url); pg.wait_for_timeout(900)
        return pg, errs
    FAKE = """window.FAKE = async function (fn, a) {
      if (fn === 'kk_saya') return window.SAYA;
      if (fn === 'kk_sasaran_ringkasan') return window.RING;
      if (fn === 'kk_sasaran_buka') return window.KUMP;
      if (fn === 'kk_sasaran_simpan') { window.SIMPAN = a; return window.KUMP; }
      if (fn === 'kk_sasaran_eksport') return window.EKS || [];
      return null; };"""
    GURU = {'login': True, 'nama': 'GURU A', 'email': 'g-1@moe-dl.edu.my', 'admin': False, 'kumpulan': [{'id': 7}]}

    pg, errs = buka(GURU, FAKE)
    def t1():
        assert 'PAJSK 2027' in pg.inner_text('header'), pg.inner_text('header')
        assert pg.query_selector('.tabs') is None, 'PAJSK 独立一页，没有点名 / AJK 分页'
        t = pg.inner_text('#main')
        assert '27/01/2027' in t and '1 / 3' in t, t[:400]
        assert pg.query_selector('#main svg') and '1.56' in t and 'ETR 2027' in t, '老师也看到历年图表和目标'
        assert 'Muat turun' not in t and 'Ramalan 2027' not in t, '老师没有下载、预估'
    test('?m=sasaran 打开总览：截止日期 + 已填几位', t1)
    def t2():
        pg.click('.card[data-id="7"]'); pg.wait_for_timeout(300)
        rows = pg.query_selector_all('.sas')
        assert len(rows) == 3, len(rows)
        h = pg.inner_html('#main')
        assert '&lt;b&gt;X' in h and pg.query_selector('.sas b b') is None, 'esc 名字'
        assert pg.query_selector('.sas[data-no="2"] .td.kuning') and pg.query_selector('.sas[data-no="1"] .td.hijau'), '有标记'
        assert pg.query_selector('.sas[data-no="3"] .td') is None, '四年级没有标记'
        assert 'NAIB PENGERUSI' in pg.inner_text('.sas[data-no="2"]'), 'AJK 职位显示'
        assert 'GPA' not in h and 'CGPA' not in h, '不显示分数'
        o = pg.eval_on_selector_all('.sas[data-no="1"] .ips option', 'l => l.map(x => x.value)')
        assert o == ['', 'Kuiz Sains'], '不给建议；选项只有这组已经用的比赛: %s' % o
        assert pg.eval_on_selector('.sas[data-no="3"] .ips', 's => s.value') == 'Kuiz Sains'
        assert 'Kuiz Sains' in pg.inner_text('#pt-chips')
        assert 'GPS PAJSK' not in pg.inner_text('#main'), '组别页不放图表'
    test('打开一组：每位学生一行、标记、职位、建议比赛', t2)
    def t3():
        pg.fill('#pt-baru', '  Pertandingan   Pidato BM '); pg.press('#pt-baru', 'Enter')
        pg.fill('#pt-baru', 'Kuiz BM'); pg.click('#pt-tambah'); pg.wait_for_timeout(100)
        o = pg.eval_on_selector_all('.sas[data-no="1"] .ips option', 'l => l.map(x => x.value)')
        assert 'Pertandingan Pidato BM' in o and 'Kuiz BM' in o, '最上面加的比赛自动出现在每位学生: %s' % o
        assert pg.eval_on_selector_all('#sm-p option', 'l => l.length') == 4
        pg.select_option('#sm-p', 'Pertandingan Pidato BM'); pg.select_option('#sm-pr', 'SEKOLAH'); pg.select_option('#sm-pc', 'SAGUHATI')
        pg.click('#sm-go'); pg.wait_for_timeout(100)
        assert pg.eval_on_selector('.sas[data-no="1"] .ips', 's => s.value') == 'Pertandingan Pidato BM'
        assert pg.eval_on_selector('.sas[data-no="3"] .ips', 's => s.value') == 'Kuiz Sains', '已填的不覆盖'
        assert 'ZON' in pg.inner_text('.sas[data-no="2"]'), '黄色 + 校级 → 提醒至少区级'
        pg.on('dialog', lambda d: d.accept())
        pg.click('#pt-chips button[data-x="Kuiz Sains"]'); pg.wait_for_timeout(100)
        assert 'Kuiz Sains' in pg.inner_text('#pt-chips'), '有学生在用的比赛不能删'
    test('全组套用只填空的；黄色学生定校级有提醒', t3)
    def t4():
        pg.select_option('.sas[data-no="1"] .ips', '')
        pg.click('#s-save'); pg.wait_for_timeout(200)
        assert pg.evaluate('window.SIMPAN') is None, '三项不齐不送出'
        assert '三项' in pg.inner_text('#s-msg'), pg.inner_text('#s-msg')
        pg.select_option('.sas[data-no="1"] .ips', 'Kuiz BM'); pg.select_option('.sas[data-no="2"] .ipr', 'ZON')
        pg.click('#s-save'); pg.wait_for_timeout(300)
        s = pg.evaluate('window.SIMPAN')
        assert s and s['p_kumpulan'] == 7 and len(s['p']) == 3, s
        x = {r['no']: r for r in s['p']}
        assert x['1'] == {'no': '1', 'p': 'Kuiz BM', 'pr': 'SEKOLAH', 'pc': 'SAGUHATI'}, x['1']
        assert x['2']['pr'] == 'ZON'
        assert '已保存' in pg.inner_text('#s-msg')
    test('保存：三项不齐会挡；送出全部学生', t4)
    assert not errs, errs

    ADM = {'login': True, 'nama': 'GPK', 'email': 'g-9@moe-dl.edu.my', 'admin': True, 'kumpulan': []}
    RING2 = dict(RING, sekolah={'t4': 421, 't5': 476, 't6': 473, 'hijau': 557, 'kuning': 366, 'merah': 25, 'kuning_naik': 40})
    pg, errs = buka(ADM, FAKE.replace('return window.RING;', 'return %s;' % json.dumps(RING2)) +
        "window.EKS = [[4,'学会','Persatuan Bahasa Melayu','4C','ALI','阿里','L','PENGERUSI','Kuiz','DAERAH','JOHAN'],[4,'学会','Persatuan Bahasa Melayu','4A','ABU','','L','AHLI AKTIF',null,null,null],[4,'学会','STEM','4B','SITI','','P','AHLI AKTIF','Robotik','ZON','KETIGA'],[5,'学会','STEM','5B','X','','L','AHLI AKTIF',null,null,null]];")
    def t5():
        t = pg.inner_text('#main')
        assert '1.30' in t and pg.query_selector('#main svg'), t[:500]
        assert all(x in t for x in ['1.97', '1.92', '1.86', '1.56', '76.7%']), '历年 GPS + 2026 分析'
        # 预估：A = round(0.767*421) + 557 = 323 + 557 = 880；N = 1370；GPS = 2 - 880/1370 = 1.36；1.30 要 A ≥ ceil(0.7*1370)=959 → 还差 79
        assert '1.36' in t and '79' in t, t[:600]
        assert re.search(r'40\s*/ 366', t), '黄色学生里目标高过校级的'
    test('管理员：全校预估 GPS 1.36、离 ETR 1.30 还差 79 人', t5)
    def t6():
        with pg.expect_download() as d: pg.click('button[data-x="4|学会"]')
        dl = d.value
        assert dl.suggested_filename == 'TAHUN 4- KELAB & PERSATUAN.xlsx', dl.suggested_filename
        wb = openpyxl.load_workbook(io.BytesIO(open(dl.path(), 'rb').read()))
        assert sorted(wb.sheetnames) == ['Persatuan Bahasa Melayu', 'STEM'], wb.sheetnames
        ws = wb['Persatuan Bahasa Melayu']
        hdr = [c.value for c in ws[3]]
        assert hdr[:9] == ['NO', 'KELAS', 'NAMA MURID', '姓名', 'J', 'JAWATAN', 'PERTANDINGAN SASARAN', 'PERINGKAT', 'PENCAPAIAN'], hdr
        assert [c.value for c in ws[4]][:9] == [1, '4A', 'ABU', None, 'L', 'AHLI AKTIF', None, None, None], [c.value for c in ws[4]]
        assert [c.value for c in ws[5]][1:9] == ['4C', 'ALI', '阿里', 'L', 'PENGERUSI', 'Kuiz', 'DAERAH', 'JOHAN']
        dv = [(str(v.sqref), v.formula1) for v in ws.data_validations.dataValidation]
        assert any('H4' in a and 'ZON' in b for a, b in dv), dv
        assert ws['A1'].value.startswith('SASARAN PAJSK 2027')
    test('下载 Excel：照 2026 格式（每个团体一页、选单）', t6)
    assert not errs, errs
    br.close()
done()
