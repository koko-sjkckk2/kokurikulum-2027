# 2026-12-22：家长同意书改用孩子 IC 查找（错 5 次锁）；找到后孩子 IC 自动填好、不能改；提交带凭证 tanda
import sys, os, json; sys.path.insert(0, os.path.dirname(__file__))
from mock import *
srv, BASE = serve()
KOD = 'abcdef1234567890'
AWAM = {'ok': True, 'id': 1, 'nama': 'KEJOHANAN UJI', 'peringkat': 'Daerah', 'mula': '2027-03-10', 'akhir': '2027-03-10', 'tempat': 'JB', 'anjuran': 'PPD', 'kelolaan': '', 'insurans': '', 'guru': ['GURU A'], 'tutup': False, 'bil': 2}
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    def buka():
        ctx = br.new_context(viewport={'width': 400, 'height': 860}); pg = ctx.new_page(); pg.set_default_timeout(5000); calls = []
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        def supa(route):
            fn = route.request.url.split('/rpc/')[-1].split('?')[0]; a = json.loads(route.request.post_data or '{}'); calls.append((fn, a))
            if fn == 'kk_pasukan_awam': r = AWAM
            elif fn == 'kk_pasukan_cari_ic':
                r = {'ok': True, 'murid': {'no': '24050', 'nama': 'TAN XI YAN', 'zh': '陈希言', 'kelas': '4B', 'j': 'P'}, 'tanda': 'ab' * 16} if a.get('p_ic', '').replace('-', '') == '150101011111' \
                    else {'ok': False, 'msg': 'Tiada dalam senarai pasukan ini. 这支队伍没有这位学生，请检查孩子的身份证号码。'}
            else: r = None
            route.fulfill(status=200, content_type='application/json', body=json.dumps(r))
        def gs(route):
            req = route.request; b = {}
            try: b = json.loads(req.post_data or '{}')
            except Exception: pass
            calls.append(('gs', b))
            if req.method == 'GET': return route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'masa': None}))
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'nama': 'TAN XI YAN', 'masa': '22/12/2026 16:00'}))
        pg.route('**/%s.supabase.co/rest/v1/rpc/**' % REF, supa)
        pg.route('**/script.google.com/**', gs)
        pg.goto(BASE + '/izin/?k=' + KOD); pg.wait_for_timeout(800)
        return ctx, pg, calls, errs

    def t1():
        ctx, pg, calls, errs = buka()
        assert pg.is_visible('#cic'), '要有孩子 IC 输入格'
        assert pg.locator('#ckelas').count() == 0 and pg.locator('#cq').count() == 0, '不再有班级 / 学号姓名格'
        txt = pg.inner_text('#cariBox')
        assert 'No. KP' in txt or 'MyKid' in txt, txt
        assert not errs, errs; ctx.close()
    test('查找只问孩子 IC，没有班级/学号/姓名', t1)

    def t2():
        ctx, pg, calls, errs = buka()
        pg.fill('#cic', '150101-01-1111'); pg.click('#cbtn'); pg.wait_for_timeout(400)
        c = [x for x in calls if x[0] == 'kk_pasukan_cari_ic']
        assert c and c[-1][1] == {'p_kod': KOD, 'p_ic': '150101-01-1111'}, c
        assert pg.is_visible('#anakBox') and 'TAN XI YAN' in pg.inner_text('#anakBox'), '显示孩子名字'
        assert pg.input_value('#mic') == '150101-01-1111', '孩子 IC 自动填好: ' + pg.input_value('#mic')
        assert pg.evaluate("document.getElementById('mic').readOnly"), '孩子 IC 不能改'
        assert not [x for x in calls if x[0] == 'kk_pasukan_cari'], '不再用旧的查找'
        assert not errs, errs; ctx.close()
    test('IC 对 → 显示孩子，孩子 IC 自动填好且不能改', t2)

    def t3():
        ctx, pg, calls, errs = buka()
        pg.fill('#cic', '999999-99-9999'); pg.press('#cic', 'Enter'); pg.wait_for_timeout(400)
        assert pg.is_visible('#cerr') and '身份证' in pg.inner_text('#cerr'), pg.inner_text('#cerr')
        assert not pg.is_visible('#borang'), '找不到就不显示表格'
        pg.fill('#cic', ''); pg.click('#cbtn'); pg.wait_for_timeout(200)
        assert len([x for x in calls if x[0] == 'kk_pasukan_cari_ic']) == 1, '空的不送出（不算错）'
        ctx.close()
    test('IC 错 → 提示，不显示表格；空的不送出', t3)

    def t4():
        ctx, pg, calls, errs = buka()
        pg.fill('#cic', '150101011111'); pg.click('#cbtn'); pg.wait_for_timeout(400)
        pg.fill('#nama', 'IBU UJI'); pg.fill('#ic', '800101-01-1234'); pg.fill('#alamat1', 'JALAN 1'); pg.fill('#tel', '0123456789')
        pg.evaluate("document.querySelector('input[name=ada][value=\"0\"]').checked = true; document.querySelector('input[name=tetanus][value=Ya]').checked = true")
        pg.evaluate("SOALAN.forEach(function(s,i){ document.querySelector('input[name=k'+i+'][value=\"0\"]').checked = true; })")
        pg.evaluate("document.getElementById('akuan').checked = true")
        box = pg.locator('#sig').bounding_box(); pg.mouse.move(box['x'] + 20, box['y'] + 20); pg.mouse.down(); pg.mouse.move(box['x'] + 120, box['y'] + 50); pg.mouse.up()
        pg.evaluate('SG.ada = true')
        pg.click('#btn'); pg.wait_for_timeout(600)
        g = [x[1] for x in calls if x[0] == 'gs' and x[1].get('jenis') == 'izin']
        assert g, '有提交: ' + (pg.inner_text('#ralat2') if pg.is_visible('#ralat2') else 'no ralat')
        assert g[-1]['tanda'] == 'ab' * 16 and g[-1]['no'] == '24050' and g[-1]['mic'] == '150101011111', g[-1]
        assert pg.is_visible('#siap'), '显示已收到'
        # 为另一个孩子填：IC 格清空、孩子 IC 也清空
        pg.evaluate('lagi()'); pg.wait_for_timeout(100)
        assert pg.input_value('#cic') == '' and pg.input_value('#mic') == '', '换孩子要清空'
        assert pg.input_value('#nama') == 'IBU UJI', '家长资料留着'
        assert not errs, errs; ctx.close()
    test('提交带凭证 + 孩子 IC；为另一个孩子填会清空 IC', t4)
    done()
