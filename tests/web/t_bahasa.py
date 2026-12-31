# 换语言 中文 / BM（2026-12-31）：tugas/baru/（预览）每一页在两种语言各看一次
import sys, os, json, re; sys.path.insert(0, os.path.dirname(__file__))
import mock
from mock import *
srv, BASE = serve()
KEY = 'sb-%s-auth-token' % REF
SHOT = os.environ.get('SHOT')
mock.DATA.update({
  'guru': [dict(mock.DATA['guru'][0], bb='Pengakap', bbJ='K', sp='Bola Tampar', spJ='', kp='P. Bahasa Cina', kpJ='P', ps=['Olahraga'], kb=['Diabolo (Selasa) [petang]'], jwt='6A'), dict(mock.DATA['guru'][1], sp='Bola Tampar', spJ='K')],
  'tempat': {'Bola Tampar': {'masa': 'Rabu · 7.10 – 8.10 pagi · setiap minggu', 'tempat': 'Dewan'}, 'Pengakap': {'masa': 'Rabu · 8.10 – 9.10 pagi · Minggu 2 (berselang)', 'tempat': 'Kantin 1234'}},
  'info': [{'tarikh': '20/11/2026', 'tajuk': 'Semak tugasan', 'butiran': 'Sila semak. 有问题请询问副校长。'}],
  'bahan': [{'tajuk': 'Ahli Rumah Sukan 2027', 'zh': '2027 老师色队名单', 'url': 'https://x.my/a'}],
  'aktiviti': [{'nama': 'Sukantara 2027', 'zh': '田径初赛', 'tarikh': '5 & 6 Januari 2027 (Selasa & Rabu)', 'masa': '7.00 – 10.00 pagi', 'tempat': 'Padang SJK (C) Kuo Kuang 2', 'url': 'https://x.my/b', 'nota': ''}],
  'tugasAkt': [{'a': 'Sukantara 2027', 'n': 'GURU A', 't': 'Hakim Penamat – Tahun 3', 'c': ''}, {'a': 'Sukantara 2027', 'n': 'GURU B', 't': 'Hakim Penamat – Tahun 3 (Ketua)', 'c': ''}]})
KUMP = [{'id': 11, 'unit': 'U2', 'kat': '制服团体', 'zh': '童子军', 'bm': 'PENGAKAP', 'no': 1, 'label': '3A+3N', 'lapor': '3', 'guru': 'GURU A', 'sendiri': True},
        {'id': 21, 'unit': 'S3', 'kat': '运动与球类', 'zh': '排球', 'bm': 'BOLA TAMPAR', 'no': 2, 'label': '4B', 'lapor': '4', 'guru': 'GURU A', 'sendiri': True}]
TK = [{'tarikh': '2027-01-13', 'minggu': 'M1', 'slot1': '运动与球类', 'slot2': '制服团体', 'aktif': True}]
MURID = {'boleh': True, 'jawatan': [], 'rendah': [], 'unit': [{'id': k['unit'], 'kat': k['kat'], 'bm': k['bm'], 'zh': k['zh'], 'kumpulan': [{'no': k['no'], 'guru': 'GURU A', 'label': ''}]} for k in KUMP],
         'murid': [{'n': 'TAN AH KOW', 'z': '陈亚九', 'k': '4B', 'j': 'L', 'a': [['S3', 2, 'GURU A', 'PENGERUSI'], ['U2', 1, 'GURU A', '']]}]}
HAL = ['', '#/guru', '#/guru/info', '#/guru/surat', '#/guru/bahan', '#/guru/foto', '#/guru/fb', '#/guru/tele', '#/murid', '#/murid/pt', '#/murid/bakat', '#/murid/cari', '#/murid/cetak']
TELE = {'ok': True, 'ralatTele': '', 'kump': [{'id': '-1', 'nama': '4B 班群', 'kelas': '4B', 'sah': True, 'status': 'admin'}, {'id': '-2', 'nama': '5A', 'kelas': '5A', 'sah': False, 'status': 'member'}],
        'rekod': [{'id': 'a', 'tajuk': 'T', 'masa': '1/1 08:00', 'ms': 0, 'kelas': '全校', 'bil': 2, 'ok': 1, 'padam': 0, 'status': 'siap', 'gagal': [{'k': '5A', 'e': 'chat not found'}], 'takPasti': []}]}
NAMPAK = """() => { const w = document.createTreeWalker(document.body, 4), l = []; let n;
  while ((n = w.nextNode())) { const p = n.parentElement, t = n.data.trim(); if (!t || !p.checkVisibility() && p.tagName !== 'OPTION' || p.closest('.kkbhs,script,style,textarea,#info .it,#infoS,.fbi h3')) continue;
    if (p.tagName === 'OPTION' && !p.closest('select').checkVisibility()) continue; l.push(t); }
  document.querySelectorAll('[placeholder]').forEach(e => { if (e.checkVisibility()) l.push(e.placeholder); }); return [...new Set(l)]; }"""
NAMA = ['TAN AH KOW', '陈亚九', 'GURU', 'Dewan', 'Kantin', 'KOKURIKULUM 2027', '4B 班群', 'OPR', 'PAJSK', 'BSMM', 'MSS', 'GPK KK']
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    def buka(w=390, bhs=None, hash='', tok='TOK_ADM'):
        ctx = br.new_context(viewport={'width': w, 'height': 844}, device_scale_factor=2)
        ctx.add_init_script('(() => { const N = Date.parse("2027-01-05T01:00:00Z"); Date.now = () => N; })()')
        pg = ctx.new_page(); m = Mock(); m.dua = False; m.takwim = TK; m.saya = {'TOK_ADM': {'login': True, 'nama': 'GURU A', 'admin': True, 'kumpulan': KUMP}}
        m.rumah = {'takwim': TK[0], 'sesi': {}, 'laporan': {'11': {'saya': True, 'status': None}}}; m.ringkasan = [{'id': 1, 'kat': '运动与球类', 'dihantar': True}]
        def gsx(b, who):
            if b.get('api') == 'tele': return TELE
            if b.get('api') == 'fbboleh': return {'ok': True, 'boleh': True, 'tele': True, 'baru': 1}
            if b.get('api') == 'surat': return {'ok': True, 'guru': [{'nama': 'GURU A', 'unit': 'PENGAKAP', 'url': 'https://x.my/s'}], 'penubuhan': [{'unit': 'PENGAKAP', 'url': 'https://x.my/p'}]}
            if b.get('api') == 'bakat': return {'ok': True, 'kelas': ['羽球 Badminton']}
            if b.get('api') == 'fb': return {'ok': True, 'senarai': [{'kunci': 'k', 'jenis': 'aktiviti', 'tajuk': 'Hari Sukan 运动会', 'tarikh': '2027-01-05', 'status': 'baru', 'bil': 0, 'oleh': 'GURU A', 'folder': 'https://x.my/f'}]}
        m.gs_extra = gsx; m.attach(pg); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.route('**/rpc/kk_senarai_penuh', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps(MURID)))
        pg.goto(BASE + '/tugas/manifest.webmanifest')
        pg.evaluate('s => { localStorage.clear(); if (s[1]) localStorage.setItem(s[0], s[1]); if (s[2]) localStorage.setItem("kk_bahasa", s[2]); }', [KEY, sesi(tok) if tok else None, bhs])
        pg.goto(BASE + '/tugas/' + hash); pg.wait_for_timeout(1500); return ctx, pg, errs
    def btn(pg): return pg.locator('.kkbhs:visible')
    def t1():
        ctx, pg, errs = buka()
        assert pg.evaluate("document.documentElement.getAttribute('data-bahasa')") == 'zh'
        t = pg.inner_text('#phome'); assert '教师管理' in t and 'Pengurusan Guru' not in t, t
        assert btn(pg).count() == 1 and btn(pg).bounding_box()['height'] >= 44
        btn(pg).click(); t = pg.inner_text('#phome')
        assert 'Pengurusan Guru' in t and '教师管理' not in t, t
        pg.reload(); pg.wait_for_timeout(1200); assert 'Pengurusan Guru' in pg.inner_text('#phome'), '重开后要记得'
        btn(pg).click(); assert '教师管理' in pg.inner_text('#phome'), '按回去中文'
        assert not errs, errs; ctx.close()
    test('预设中文、按一下换国文、会记住、按得回来', t1)
    def jalan(b):
        ctx, pg, errs = buka(bhs=b); sisa = {}
        for h in HAL:
            pg.goto(BASE + '/tugas/' + (h or '#/')); pg.wait_for_timeout(700)
            if h == '#/murid/cari': pg.fill('#mq', 'TAN'); pg.wait_for_timeout(500)
            if h == '#/murid/pt': pg.evaluate("['pts2','pts3'].forEach(i => document.getElementById(i).hidden = false)")
            pg.wait_for_timeout(100)
            for x in pg.evaluate(NAMPAK):
                y = x
                for n in NAMA: y = y.replace(n, '')
                bad = re.search('[\u4e00-\u9fff]', y) if b == 'bm' else re.search(r'[a-z]{4,}', re.sub(r'https?\S*|moe-dl\S*|Telegram|Drive|Sheet|Micro|Kuang|BARU', '', y))
                if bad: sisa.setdefault(h, []).append(x)
            if SHOT: pg.evaluate('scrollTo(0,0)'); pg.wait_for_timeout(200); pg.screenshot(path='%s/%s_%s.png' % (SHOT, h.replace('#/', '').replace('/', '-') or 'utama', b), full_page=True)
            wid = pg.evaluate('document.documentElement.scrollWidth'); assert wid <= 390, '%s 太宽 %s' % (h, wid)
        assert not errs, errs; ctx.close(); assert not sisa, json.dumps(sisa, ensure_ascii=False, indent=1)
    test('中文：每一页都没有漏掉的国文', lambda: jalan('zh'))
    test('国文：每一页都没有漏掉的中文', lambda: jalan('bm'))
    def t4():
        ctx, pg, errs = buka(bhs='bm', hash='#/murid/pt')
        v = pg.eval_on_selector_all('#f-per option', 'l => l.map(o => o.value)')
        assert 'Negeri 州级赛' in v, '选单存的值不能变：%s' % v
        assert 'Negeri' in pg.eval_on_selector_all('#f-per option', 'l => l.map(o => o.text)')
        k = pg.eval_on_selector_all('#f-kat option', 'l => l.map(o => o.value)'); assert 'Pertandingan 参赛得奖' in k, k
        pp = pg.eval_on_selector_all('.pp option', 'l => l.map(o => o.value)'); assert 'Johan 冠军' in pp, pp
        assert not errs, errs; ctx.close()
    test('换语言不影响存进资料表的值', t4)
    def t5():
        ctx, pg, errs = buka(w=1200); n = pg.eval_on_selector_all('.side a.n', 'l => l.map(a => a.textContent.trim())'); assert not [x for x in n if ' · ' in x], n; ctx.close()
        for w in (390, 1200):
            ctx, pg, errs = buka(w=w, hash='#/guru'); assert btn(pg).count() == 1; btn(pg).click()
            t = pg.inner_text('#pguru'); assert 'Tugas' in t and 'Ketua' in t, t
            assert pg.evaluate('document.title'); ctx.close()
        ctx, pg, errs = buka(tok=None); assert '老师登入' in pg.inner_text('#login') and btn(pg).count() == 1, pg.inner_text('#login')
        btn(pg).click(); assert not re.search('[\u4e00-\u9fff]', pg.inner_text('#login').replace('中文', '')), pg.inner_text('#login'); ctx.close()
    test('教师页（手机 / 电脑）和登入画面都有按钮', t5)
    br.close()
done()
