# 2026-12-23 QA 修正：家长页 6、7；点名系统 1（认领 / 设定）、3（照片）；代表队 4
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from mock import serve, sync_playwright, test, done
s, base = serve(); now = int(time.time() * 1000)
def state(**k):
    d = dict(school='S', title='', notice='', declaration='', resultDate='', published=True, needCode=False, codeLabel='MyKid', openAt=now - 9e8, closeAt=now - 8e8, now=now, classes=['2A'], activities=[]); d.update(k); return d
SB = """window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:{access_token:'T',user:{email:'g-1@moe-dl.edu.my'}}}}),onAuthStateChange(){return{data:{subscription:{unsubscribe(){}}}}}},
 rpc:(f,a)=>fetch('https://x.test/'+f,{method:'POST',body:JSON.stringify(a||{})}).then(async r=>r.ok?{data:await r.json()}:{error:await r.json()})})}"""
p = sync_playwright().start(); br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
def buka(url, rpc, gs=None):
    pg = br.new_page(viewport={'width': 390, 'height': 800}); pg.calls = []; pg.errs = []; pg.add_init_script("localStorage.setItem('kk_bahasa', 'dua')"); pg.on('pageerror', lambda e: pg.errs.append(str(e)))
    def r1(r):
        f = r.request.url.split('/')[-1]; b = json.loads(r.request.post_data or '{}'); pg.calls.append((f, b)); d = rpc(f, b)
        r.fulfill(status=200, headers={'access-control-allow-origin': '*'}, content_type='application/json', body=json.dumps(d))
    def r2(r):
        b = json.loads(r.request.post_data or '{}'); pg.calls.append(('gs', b))
        r.fulfill(status=200, headers={'access-control-allow-origin': '*'}, content_type='application/json', body=json.dumps((gs and gs(b)) or {'ok': False}))
    for k in ('googleapis', 'gstatic'): pg.route('https://fonts.%s.com/**' % k, lambda r: r.abort())
    pg.route('https://cdn.jsdelivr.net/**', lambda r: r.fulfill(content_type='text/javascript', body=SB))
    pg.route('https://x.test/**', r1); pg.route('https://script.google.com/**', r2)
    pg.goto(base + url); pg.wait_for_timeout(900); return pg
def t6():
    pg = buka('/index.html#pilih', lambda f, b: state()); pg.click('#status button'); pg.wait_for_timeout(200)
    assert pg.locator('#view-check').is_visible() and not pg.errs, pg.errs
def t7():
    pg = buka('/index.html#pilih', lambda f, b: state(needCode=True, closeAt=now + 9e8)); pg.fill('#f-no', '1'); pg.select_option('#f-class', '2A'); pg.click('#b-find')
    assert pg.locator('#b-find').is_enabled() and '核对' not in pg.locator('#b-find').inner_text() and pg.locator('#e-find').inner_text()
ME = {'login': True, 'nama': 'GURU A', 'email': 'g-1@moe-dl.edu.my', 'admin': True, 'lihat': False, 'ketua': [], 'kumpulan': [{'id': 1, 'unit': 'U1', 'kat': '制服团体', 'zh': 'Z', 'bm': 'B', 'no': 1, 'label': 'Tahun 3', 'lapor': 'Tahun 3', 'guru': 'GURU A', 'jumlah': 2, 'sendiri': True}]}
LAP = {'unit': 'U1', 'kat': '制服团体', 'zh': 'Z', 'bm': 'B', 'lapor': 'Tahun 3', 'minggu': 'M1', 'aktif': True, 'masa': '', 'tahun': '3', 'guru': [], 'kumpulan': [], 'hadir': 2, 'jumlah': 2, 'kunci': False, 'lihat': False,
       'laporan': {'tajuk': 'T', 'objektif': 'O', 'langkah': ['A'], 'foto': ['L1', 'L2', '', 'L4'], 'status': 'dihantar'}}
def hadir(me):
    def f(fn, b):
        return {'kk_saya': me, 'kk_guru_belum': [], 'kk_rumah': {'takwim': None, 'sesi': {}, 'laporan': {}}, 'kk_giliran_saya': [], 'kk_laporan_buka2': LAP, 'kk_laporan_simpan': LAP,
                'kk_guru_senarai': [{'nama': 'PHANG OI MEI', 'email': None, 'petang': False}]}.get(fn)
    return f
def t3():
    pg = buka('/hadir/index.html?m=laporan', hadir(ME)); pg.locator('.card').first.click(); pg.wait_for_timeout(500)
    assert '已有' in pg.locator('#fl0').inner_text() and '已有' not in pg.locator('#fl2').inner_text()
    pg.set_input_files('.foto input[data-i="1"]', os.path.join(os.path.dirname(__file__), '../../img/logo.png')); pg.wait_for_timeout(500)
    pg.check('#l-semak'); pg.click('#l-send'); pg.wait_for_timeout(800)
    f = [b for n, b in pg.calls if n == 'gs' and 'foto' in b][-1]['foto']
    assert len(f) == 4 and f[0] == f[2] == f[3] == '' and f[1].startswith('data:image/jpeg'), [x[:20] for x in f]
def t1a():
    pg = buka('/hadir/index.html', hadir(dict(ME, nama=None, admin=False, email='x@gmail.com', kumpulan=[])))
    t = pg.locator('#main').inner_text(); assert 'bukan akaun MOE' in t and '校长' in t, t
def t1b():
    pg = buka('/hadir/index.html', hadir(ME)); jawab = ['salah@gmail.com']; mesej = []
    def dlg(d): mesej.append(d.message); d.accept(jawab[0]) if d.type == 'prompt' else d.accept()
    pg.on('dialog', dlg); pg.click('.tabs button[data-v="guru"]'); pg.wait_for_timeout(300)
    pg.click('[data-set]'); pg.wait_for_timeout(200); assert not [c for c in pg.calls if c[0] == 'kk_set_email'], 'Gmail 不收'
    jawab[0] = ' G-GB@moe-dl.edu.my '; pg.click('[data-set]'); pg.wait_for_timeout(300)
    assert [c for c in pg.calls if c[0] == 'kk_set_email'][0][1] == {'p_nama': 'PHANG OI MEI', 'p_email': 'g-gb@moe-dl.edu.my'}
def t4():
    T = {'id': 1, 'kod': 'abc', 'nama': 'UJI', 'mula': '2027-01-01', 'akhir': '2027-01-01', 'guru': [], 'ahli': [], 'tutup': False}
    kali = []
    def gs(b):
        if b.get('buat') == 'semula':
            kali.append(b['dari']); return {'ok': True, 'n': 40, 'siap': len(kali) == 2, 'seterus': 40 if len(kali) == 1 else None}
        return {'ok': True, 'murid': []}
    pg = buka('/pasukan/index.html', lambda f, b: {'kk_pasukan_murid': {'murid': [], 'guru': [], 'saya': 'A'}, 'kk_pasukan_senarai': [], 'kk_pasukan_buka': T}.get(f), gs)
    pg.evaluate('buka(1, true)'); pg.wait_for_timeout(400); pg.click('#semulaMsg button'); pg.wait_for_timeout(600)
    assert kali == [0, 40] and '80 PDF' in pg.locator('#semulaMsg').inner_text(), (kali, pg.locator('#semulaMsg').inner_text())
test('QA6 截止后「查询结果」按钮打开查询页', t6); test('QA7 漏填核对码不会卡住', t7); test('QA3 只送换掉的那一格', t3)
test('QA1 Gmail 看到「不是 MOE 帐号」', t1a); test('QA1 GPK 可设定校长电邮（只收 moe-dl）', t1b); test('QA4 自动接着做到完', t4)
br.close(); p.stop(); done()
