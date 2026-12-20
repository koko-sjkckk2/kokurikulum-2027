# Task 7：审计 2 的小修正（T01 T06 T07 T08 T13 T19 T20）
import sys, os, json; sys.path.insert(0, os.path.dirname(__file__))
from mock import *
srv, BASE = serve()
KEY = 'sb-%s-auth-token' % REF
def pdf(teks): return {'name': 'sijil.pdf', 'mimeType': 'application/pdf', 'buffer': ('%PDF-1.4\n' + teks).encode('latin-1')}
JS_FILES = """([names]) => { const dt = new DataTransfer(); names.forEach(n => dt.items.add(new File(['%PDF-1.4\\n' + n], n + '.pdf', {type: 'application/pdf'})));
  document.getElementById('f-sijil').files = dt.files; }"""
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    def buka(m=None, data=None, hash=''):
        ctx = br.new_context(viewport={'width': 1280, 'height': 900}); pg = ctx.new_page(); m = m or Mock(); m.attach(pg)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(BASE + '/tugas/manifest.webmanifest'); pg.evaluate('s => { localStorage.clear(); localStorage.setItem(s[0], s[1]); }', [KEY, sesi('TOK_MOE')])
        pg.goto(BASE + '/tugas/' + hash); pg.wait_for_timeout(1300)
        return ctx, pg, m, errs

    def t01():
        ctx, pg, m, errs = buka()
        pg.evaluate("window.print = () => {}; ptCetak('<section><h1>SENARAI 3A</h1><table><tr><td>MURID SATU</td></tr><tr><td>MURID DUA</td></tr></table></section>')")
        pg.emulate_media(media='print')
        assert pg.evaluate("getComputedStyle(document.getElementById('print')).display") != 'none', '#print 在打印时被藏起来'
        assert pg.is_visible('#print'), '#print 要看得见'
        assert not pg.is_visible('#app'), '网页其他部分不印'
        ctx.close()
    test('T01 打印：#print 在打印时显示，其他部分不显示', t01)

    def t06():
        m = Mock(); m.murid += [{'k': '3A', 'n': 'TAN AH KOW', 'z': '', 'j': 'L', 'a': []}, {'k': '3B', 'n': 'TAN AH KOW', 'z': '', 'j': 'L', 'a': []}]
        m.ocr = lambda raw: 'SIJIL PENGHARGAAN\nTAN AH KOW\nJOHAN\nPERTANDINGAN CATUR PERINGKAT DAERAH'
        ctx, pg, m, errs = buka(m, hash='#/murid/pt')
        pg.evaluate(JS_FILES, [['a']]); pg.evaluate('ptBacaSijil()'); pg.wait_for_timeout(1500)
        kelas = pg.evaluate("[...document.querySelectorAll('#f-murid .ptm')].map(r => ptBaris(r)).filter(b => b.n.value).map(b => b.k.value)")
        assert sorted(kelas) == ['3A', '3B'], '同名不同班两位都要加：%s' % kelas
        ctx.close()
    test('T06 同名不同班的学生都加进来', t06)

    def t07():
        ctx, pg, m, errs = buka(hash='#/murid/pt')
        pg.evaluate(JS_FILES, [['f%d' % i for i in range(31)]]); pg.evaluate('ptPratonton(); ptBacaSijil()'); pg.wait_for_timeout(800)
        assert not [c for c in m.calls if c[0] == 'ocr'], '超过 30 张不应读取'
        assert '30' in pg.inner_text('#f-ocr'), pg.inner_text('#f-ocr')
        ctx.close()
    test('T07 超过 30 张证书：一开始就提示、不读取', t07)

    def t08():
        ctx, pg, m, errs = buka(hash='#/murid/pt')
        pg.evaluate("""document.getElementById('f-tarikh').value = '2027-01-05'; document.getElementById('f-per').selectedIndex = 1;
          document.getElementById('f-iktiraf').selectedIndex = 1; ptLepasHantar();""")
        v = pg.evaluate("['f-tarikh','f-per','f-iktiraf'].map(i => document.getElementById(i).value)")
        assert v == ['', '', ''], '提交成功后要清空：%s' % v
        ctx.close()
    test('T08 提交成功后清空日期、级别、受认可', t08)

    def t13():
        m = Mock(); m.ocr = lambda raw: ('PERTANDINGAN ' + ('AAA' if 'A1' in raw else 'BBB') + ' PERINGKAT DAERAH')
        ctx, pg, m, errs = buka(m, hash='#/murid/pt')
        pg.evaluate(JS_FILES, [['A1']]); pg.evaluate('ptBacaSijil()')
        pg.evaluate(JS_FILES, [['B1']]); pg.evaluate('ptBacaSijil()'); pg.wait_for_timeout(1500)
        nama = pg.input_value('#f-nama'); assert 'BBB' in nama, '只用最新一批：%r' % nama
        ctx.close()
    test('T13 换证书后，旧的读取结果不再填入', t13)

    def t13b():
        ctx, pg, m, errs = buka(hash='#/murid/pt')
        pg.evaluate("document.getElementById('f-semak').checked = true; var e = document.getElementById('f-nama'); e.value = 'X'; e.dispatchEvent(new Event('input', {bubbles: true}))")
        assert pg.evaluate("document.getElementById('f-semak').checked") is False, '改资料后要取消已检查'
        ctx.close()
    test('T13 改了资料，「已检查」勾要取消', t13b)

    def t19():
        ctx, pg, m, errs = buka(hash='#/guru/info')
        n = pg.evaluate("document.querySelectorAll('#info .it').length"); badge = pg.inner_text('#infoN')
        assert n == 7 and badge == '7', '通告 7 则都要看得到：%s / %s' % (n, badge)
        ctx.close()
    test('T19 通告数字和看得到的一样', t19)

    def t20():
        ctx, pg, m, errs = buka(hash='#/guru/bahan')
        t = pg.inner_text('#bahan'); assert 'Tiada' in t, '没有资料要说明：%r' % t
        ctx.close()
    test('T20 会议资料空：显示「Tiada bahan」', t20)
    br.close()
done()
