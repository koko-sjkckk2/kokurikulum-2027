# 2026-12-22：老师队伍页 —— 系统里没有 IC 的队员要提示（家长用 IC 找不到）；说明改成输入孩子 IC
import sys, os, json; sys.path.insert(0, os.path.dirname(__file__))
from mock import *
srv, BASE = serve()
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = br.new_context(); pg = ctx.new_page(); pg.set_default_timeout(5000); Mock().attach(pg)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE + '/pasukan/'); pg.wait_for_timeout(800)
    def t1():
        pg.evaluate("""() => { document.body.insertAdjacentHTML('beforeend', '<span id=st-bil></span><div id=st></div>');
          T = {id: 1, ahli: [{no: 'A', nama: 'ADA IC', kelas: '4B', ic: true}, {no: 'B', nama: 'TIADA IC', kelas: '3C', ic: false}]};
          guruApi = function () { return Promise.resolve({murid: []}); }; return status(); }""")
        pg.wait_for_timeout(200)
        h = pg.inner_html('#st')
        assert h.count('Tiada No. KP') == 1, h[:400]
        assert 'TIADA IC' in h
    test('没有 IC 的队员有提示，有 IC 的没有', t1)
    def t2():
        src = open(os.path.join(ROOT, 'pasukan/index.html'), encoding='utf-8').read()
        assert '学号（或全名）' not in src and '身份证号码' in src
    test('说明改成输入孩子身份证号码', t2)
    br.close()
done()
