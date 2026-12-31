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
    def t3():
        pg.evaluate("window.LAST = null; rpc = function (fn, a) { if (fn === 'kk_baru_tambah') window.LAST = [fn, a]; return Promise.resolve(fn === 'kk_baru_tambah' ? {no: 'X1', unit: 0} : []); }")
        assert pg.query_selector('#bic') is not None, '要有 IC 格'
        pg.evaluate("['bnama','bkelas','bj','bic'].forEach(function(i){document.getElementById(i).value='';}); document.getElementById('bnama').value='ALI'; document.getElementById('bkelas').value='1A'; document.getElementById('bj').value='L'; baruSimpan()")
        pg.wait_for_timeout(100)
        assert pg.evaluate('window.LAST') is None, '没 IC 不送出: ' + json.dumps(pg.evaluate('window.LAST')) + ' msg=' + pg.inner_text('#bmsg')
        assert 'KP' in pg.inner_text('#bmsg') or '身份证' in pg.inner_text('#bmsg'), pg.inner_text('#bmsg')
        pg.evaluate("document.getElementById('bic').value='190505-05-5555'; baruSimpan()"); pg.wait_for_timeout(200)
        last = pg.evaluate('window.LAST')
        assert last and last[0] == 'kk_baru_tambah' and last[1]['p']['ic'] == '190505-05-5555', last
        assert pg.input_value('#bic') == '', '保存后清空 IC 格'
    test('插班生一定要填 IC，并送出', t3)
    def t4():
        pg.evaluate("""window.LAST=null; rpc=function(fn,a){ if(fn==='kk_baru_ic') window.LAST=a; return Promise.resolve([]); };
          baruPapar([{no:'A1',nama:'SUDAH',kelas:'1A',masa:'',aktiviti:[],padam:false,ic:true},{no:'A2',nama:'BELUM',kelas:'1A',masa:'',aktiviti:[],padam:false,ic:false}])""")
        t = pg.inner_text('#bsen') or pg.text_content('#bsen')
        assert '1 位学生还没有身份证' in t and t.index('BELUM') < t.index('SUDAH'), t
        assert pg.locator('#bsen .bicb').count() == 1, '别人加的、已经有的不能改'
        pg.evaluate("baruIc(document.querySelector('#bsen .bicb button'))"); assert pg.evaluate('window.LAST') is None, '空的不送'
        pg.evaluate("document.querySelector('#bsen .bicb input').value='200101-01-0001'; baruIc(document.querySelector('#bsen .bicb button'))"); pg.wait_for_timeout(200)
        assert pg.evaluate('window.LAST') == {'p_no': 'A2', 'p_ic': '200101-01-0001'}, pg.evaluate('window.LAST')
    test('补插班生身份证', t4)
    br.close()
done()
