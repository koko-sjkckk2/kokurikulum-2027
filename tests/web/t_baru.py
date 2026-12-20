# Task 6：插班生列表的删除按钮不能被学号 / 名字注入程序（S4）
import sys, os, json; sys.path.insert(0, os.path.dirname(__file__))
from mock import *
srv, BASE = serve()
KEY = 'sb-%s-auth-token' % REF
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = br.new_context(); pg = ctx.new_page(); m = Mock(); m.attach(pg)
    pg.goto(BASE + '/tugas/manifest.webmanifest'); pg.evaluate('s => localStorage.setItem(s[0], s[1])', [KEY, sesi('TOK_MOE')])
    pg.goto(BASE + '/tugas/'); pg.wait_for_timeout(1200)
    jahat = "X');window.KENA=1;//"
    def t1():
        pg.evaluate('l => baruPapar(l)', [{'no': jahat, 'nama': "NUR'AIN');window.KENA=2;//", 'kelas': '1A', 'masa': '', 'aktiviti': [], 'padam': True}])
        pg.on('dialog', lambda d: d.dismiss())
        pg.evaluate("window.confirm = () => false; document.querySelector('#bsen button').click()")
        assert pg.evaluate('window.KENA') is None, 'onclick 被注入'
        assert "baruPadam('" not in pg.inner_html('#bsen'), pg.inner_html('#bsen')[:200]
    test('删除按钮用 data-，学号 / 名字不能注入程序', t1)
    def t2():
        pg.evaluate("""() => { BPIL = [{id: 'U1', kumpulan: [{id: 1, no: 1, guru: '<b id=x>X</b>', jumlah: 3, kelas: '<i>'}]}];
          var s = document.createElement('select'); s.id = 'bu9'; s.innerHTML = '<option value=U1>U1</option>'; document.body.appendChild(s);
          var g = document.createElement('select'); g.id = 'bg9'; document.body.appendChild(g); baruUnit(9); }""")
        assert pg.query_selector('#bg9 b') is None and '&lt;b' in pg.inner_html('#bg9'), pg.inner_html('#bg9')
    test('组别选项的老师名 / 班级有 esc()', t2)
    br.close()
done()
