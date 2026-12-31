# 会议记录 minit/（假资料，不碰线上）：Ketua 开 → 签名 → 内容 → 完成 → PDF；老师；两种语言
import sys, os, json, re, subprocess; sys.path.insert(0, os.path.dirname(__file__))
from mock import *
srv, BASE = serve()
SB = """window.supabase = { createClient: function () { return { auth: { getSession: async function () { return { data: { session: window.TIADA ? null : { access_token: 'T', user: { email: 'g-1@moe-dl.edu.my' } } } }; } },
  rpc: async function (fn, a) { try { return { data: JSON.parse(JSON.stringify(window.FAKE(fn, a || {}))), error: null }; } catch (e) { return { data: null, error: { message: e.message } }; } } }; } };"""
FAKE = r"""window.LOG = []; window.S = null; const HARI = '2027-01-20', SAYA = window.SAYA || 'GURU KETUA', KET = window.KET !== 0;
 const G = [['CHING ZHI HANG','pengerusi'],['GURU KETUA','ketua'],['GURU DUA','penolong'],["NAURA HAJRAA BINTI MUHAMMAD NABIL HASHRIQ A/P O'BRIEN",'guru'],['AMIRUL HAZIM BIN MD NORAZNI @ MD YASIN','guru']].concat(Array.from({length: window.RAMAI || 0}, (_, i) => ['GURU TAMBAHAN ' + (i + 1), 'guru']));
 const TT = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
 const buka = () => ({...S, ketua: KET, saya: SAYA, hari_ini: HARI, padam: true, ingat: window.INGAT || null, hadir: S.hadir.map(h => ({...h, sah: !!h.tt, tt: KET || h.nama === SAYA ? h.tt : null}))});
 window.TTX = TT;
 window.FAKE = (fn, a) => { LOG.push([fn, a]); const p = a.p;
  if (fn === 'kk_minit_senarai') return {saya: SAYA, admin: !!window.ADMIN, hari_ini: HARI, unit: KET ? [{id:'S4', bm:'BADMINTON', zh:'羽球', kat:'运动与球类', ketua:'GURU KETUA', bil: S ? 1 : 0}].concat(window.ADMIN ? [{id:'U1', bm:'BULAN SABIT MERAH MALAYSIA (BSMM)', zh:'红新月会', kat:'制服团体', ketua:'X', bil: 0}] : []) : [],
    senarai: S ? [{id: 5, unit: 'S4', bm: 'BADMINTON', zh: '羽球', bil: 1, tahun: 2027, tarikh: S.tarikh, mula: S.mula, tempat: S.tempat, status: S.status, kertas: S.kertas, ketua: KET, sah: S.hadir.filter(h => h.tt).length, jumlah: S.hadir.length, saya: (S.hadir.find(h => h.nama === SAYA) || {}).tt ? 'sah' : 'belum'}] : []};
  if (fn === 'kk_minit_simpan') { if (!p.tarikh) throw new Error('Sila isi tarikh, masa dan tempat. 请填日期、时间和地点。'); if (S && p.versi !== S.versi) throw new Error('versi');
    S = {...(S || {id: 5, bm: 'BADMINTON', zh: '羽球', kat: '运动与球类', bil: 1, tahun: 2027, status: 'buka', versi: 0, cipta: '2027-01-12', ruj: null, ada_fail: false, hadir: G.map(g => ({nama: g[0], peranan: g[1], tt: null, sebab: ''}))}), ...p, id: 5}; S.versi++; return buka(); }
  if (fn === 'kk_minit_buka') return buka();
  if (fn === 'kk_minit_tanda') { const t = a.p_tt || window.INGAT; if (!t) throw new Error('Sila tandatangan dahulu. 请先签名。'); window.INGAT = t; const h = S.hadir.find(h => h.nama === SAYA); h.tt = t; h.sebab = ''; return buka(); }
  if (fn === 'kk_minit_sebab') { S.hadir.find(h => h.nama === a.p_nama).sebab = a.p_sebab; return buka(); }
  if (fn === 'kk_minit_siap') { if (a.p_versi !== S.versi) throw new Error('versi'); const x = S.hadir.filter(h => !h.tt && !h.sebab); if (a.p_siap && x.length && !S.kertas) throw new Error('Belum tandatangan / tiada sebab: ' + x[0].nama + '. 还没签名，也没写原因：' + x[0].nama); S.status = a.p_siap ? 'siap' : 'buka'; S.versi++; return buka(); }
  if (fn === 'kk_minit_padam') { S = null; return null; } return null; };
 if (window.S0) { S = window.S0; S.hadir = G.map((g, i) => ({nama: g[0], peranan: g[1], tt: i === 3 ? null : i % 2 ? null : TT, sebab: i === 3 ? 'CRK' : ''})); }"""
def fok(n): return [{'t': 'Perkara %d' % (i + 1), 'i': '\n'.join(['Semua aktiviti hendaklah dijalankan mengikut Rancangan Tahunan Kokurikulum 2027 dan dimaklumkan kepada ibu bapa.'] * 3), 'a': 'Tindakan', 'o': 'Semua guru penasihat'} for i in range(n)]
S0 = dict(id=5, unit='S4', bm='BADMINTON', zh='羽球', kat='运动与球类', bil=1, tahun=2027, tarikh='2027-01-20', mula='13:15', tamat='14:15', tempat='Bilik Mesyuarat SJKC Kuo Kuang 2', pengerusi='gpk', kertas=False, edar=False, fokus=fok(4), lalu='Tidak berkaitan.', bangkit='', lain='Hal satu.\nHal dua.', status='buka', versi=3, cipta='2027-01-12', ruj=None, ada_fail=False)
SHOT = os.environ.get('SHOT'); LIB = '/opt/npm-tools/node_modules/pdf-lib/dist/pdf-lib.min.js'
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    def buka(pre='', bhs='zh', drive='{"ok":true}'):
        c = br.new_context(viewport={'width': 390, 'height': 844}, accept_downloads=True); q = c.new_page(); q.set_default_timeout(4000); m = Mock(); m.dua = False; m.attach(q); q.hantar = []
        q.route('https://cdn.jsdelivr.net/npm/@supabase/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body=SB))
        q.route('https://cdn.jsdelivr.net/npm/pdf-lib**', lambda r: r.fulfill(status=200, content_type='application/javascript', path=LIB))
        q.route('https://script.google.com/**', lambda r: (q.hantar.append(json.loads(r.request.post_data)), r.fulfill(status=200, content_type='application/json', body=drive)))
        e = []; q.on('pageerror', lambda x: e.append(str(x))); q.on('dialog', lambda d: d.accept())
        q.add_init_script("try{localStorage.setItem('kk_bahasa','%s')}catch(e){};%s{%s}" % (bhs, pre, FAKE)); q.goto(BASE + '/minit/'); q.wait_for_timeout(500); return q, e
    def gbr(q, n):
        assert q.evaluate('document.documentElement.scrollWidth') <= 390, n + ' 太宽'
        if SHOT: q.screenshot(path='%s/minit_%s.png' % (SHOT, n), full_page=True)
    def lukis(q):
        b = q.locator('#pad').bounding_box(); x, y = b['x'], b['y']; q.mouse.move(x + 60, y + 110); q.mouse.down()
        for a, d in [(90, 40), (110, 130), (140, 60), (170, 120), (210, 50), (240, 100), (300, 80)]: q.mouse.move(x + a, y + d, steps=6)
        q.mouse.up()
    def pdf(d, f):
        d.value.save_as(f); return subprocess.check_output(['pdftotext', '-layout', f, '-']).decode(), int(re.search(r'Pages:\s+(\d+)', subprocess.check_output(['pdfinfo', f]).decode())[1])
    s0 = lambda **k: 'window.S0=%s;' % json.dumps(dict(S0, **k))
    def t1():
        q, e = buka(); assert '还没有会议记录' in q.inner_text('#main'); q.click('text=开会议记录 >> nth=-1'); gbr(q, 'sebelum')
        q.click('#b-simpan'); q.wait_for_timeout(150); assert '请填日期' in q.inner_text('#g-msg'); q.click('#t1'); q.wait_for_timeout(150); assert '请填日期' in q.inner_text('#g-msg'), '没日期不能去下一步'
        q.fill('#m-tarikh', '2027-01-20'); q.fill('#fb', 'Pembelian Alatan'); q.click('text=加 >> nth=-1'); q.click('.x >> nth=3'); assert q.locator('#fk .r').count() == 4
        q.click('#b-simpan'); q.wait_for_selector('#kertas svg'); gbr(q, 'pdf_draf')
        with q.expect_download() as d: q.click('#b-surat')
        t, n = pdf(d, '/tmp/mn_surat.pdf'); assert n == 1 and 'MESYUARAT UNIT BADMINTON BIL. 1/2027' in t and '3.4.4 Pembelian Alatan' in re.sub(' +', ' ', t) and 'DRAF' not in t and '12 Januari 2027' in t and d.value.suggested_filename == 'SURAT PANGGILAN BADMINTON BIL 1-2027.pdf', t
        q.click('#t1'); q.wait_for_timeout(100); lukis(q); gbr(q, 'tanda'); q.click('#b-tt'); q.wait_for_timeout(200); assert '已签名' in q.inner_text('#sy') and q.inner_text('#hb') == '1 / 5'
        tt = [x for x in q.evaluate('LOG') if x[0] == 'kk_minit_tanda'][0][1]['p_tt']; assert tt.startswith('data:image/png;base64,') and len(tt) < 30000, len(tt)
        q.select_option('#hd select >> nth=1', 'CRK'); q.wait_for_timeout(150); gbr(q, 'tanda2')
        q.click('#t2'); gbr(q, 'isi'); q.fill('textarea >> nth=3', 'Baris satu.\nBaris dua.'); q.click('#t3'); q.wait_for_selector('#kertas svg'); a = [x for x in q.evaluate('LOG') if x[0] == 'kk_minit_simpan'][-1][1]['p']; assert a['fokus'][1]['i'] == 'Baris satu.\nBaris dua.' and a['id'] == 5, '换分页自动保存'
        assert q.is_disabled('#b-siap'); q.check('#c-semak'); q.click('#b-siap'); q.wait_for_timeout(150); assert '还没签名' in q.inner_text('#k-msg'); assert not e, e; q.context.close()
    test('Ketua：开会前 → 签名 → 内容', t1)
    def t2():
        q, e = buka(s0() + "window.INGAT='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';")
        assert '等您签名' in q.inner_text('#main'); gbr(q, 'senarai'); q.click('.card.gold'); q.wait_for_timeout(150); q.click('#b-guna'); q.wait_for_timeout(150); assert '已签名' in q.inner_text('#sy'), '按一下就签'
        q.click('#t3'); q.check('#c-semak'); q.click('#b-siap'); q.wait_for_selector('text=已存进副校长的 Drive'); gbr(q, 'siap')
        h = q.hantar[-1]; assert h['jenis'] == 'minit' and h['token'] == 'T' and h['versi'] == 4 and h['pdf'].startswith('JVBERi'), {k: str(v)[:20] for k, v in h.items()}
        with q.expect_download() as d: q.click('#b-pdf')
        t, n = pdf(d, '/tmp/mn_penuh.pdf'); assert 'DRAF' not in t and 'PK07/5' in t and 'PK07/4' not in t and 'TIDAK HADIR' in t and 'CRK' in t and n >= 5 and "O'BRIEN" in t, t; assert os.path.getsize('/tmp/mn_penuh.pdf') < 300000
        q.click('#t0'); assert '不能改' in q.inner_text('#main') and q.is_disabled('#m-tarikh'); q.click('text=重新打开来改'); q.wait_for_timeout(150); assert q.is_enabled('#m-tarikh'); assert not e, e; q.context.close()
        q, e = buka(s0(status='siap'), drive='{"ok":false,"ralat":"X"}'); q.click('.card >> nth=-1'); q.click('text=保存 >> nth=-1'); q.wait_for_selector('text=存 Drive 失败'); q.context.close()
    test('按一下签名 → 完成 → 存 Drive → PDF', t2)
    def t3():
        # 很多题目、19 位老师、有派资料、纸张签名、名字最长：不超出页面
        for k, n in ((dict(fokus=fok(12), edar=True, kertas=True, ruj='SJKCKK2.600-3/1/3(1)'), 8), (dict(bm='KELAB RUKUN NEGARA & PENCEGAH JENAYAH', pengerusi='ketua', fokus=[dict(fok(1)[0], a='Makluman')]), 4), (dict(bm='BULAN SABIT MERAH MALAYSIA (BSMM)', tempat='X' * 118, fokus=[dict(t='T' * 110, i='W' * 900, a='Tindakan', o='Ketua unit')]), 5)):
            q, e = buka(s0(**k) + 'window.RAMAI=14;'); q.click('.card >> nth=-1'); q.click('#t3'); q.wait_for_selector('#kertas svg')
            H = q.evaluate("() => mnSusun(M, FON).map(h => ({k: h.kod, b: Math.max(...h.ops.filter(o => o.t === 't' && o.y < 780).map(o => o.y)), r: Math.max(...h.ops.map(o => o.t === 't' ? o.x + o.l : o.t === 'l' ? Math.max(o.x1, o.x2) : o.x + o.w)), l: Math.min(...h.ops.filter(o => o.t === 't').map(o => o.x))}))")
            assert len(H) >= n and all(h['b'] <= 782 and h['r'] <= 545 and h['l'] >= 53 for h in H), H; assert ('PK07/4' in [h['k'] for h in H]) == bool(k.get('edar')); assert not e, e; q.context.close()
    test('长内容、多老师：排版不超出', t3)
    def t4():
        q, e = buka("window.KET=0;window.SAYA='GURU DUA';" + s0()); assert q.locator('text=开会议记录').count() == 0; q.evaluate("S.hadir[2].tt = null; S.tarikh = '2027-01-20'"); q.evaluate('senarai()'); q.wait_for_timeout(150); q.click('.card >> nth=-1'); q.wait_for_timeout(150); gbr(q, 'guru')
        assert q.locator('.tab').count() == 0 and 'Perkara 1' in q.inner_text('#main') and q.locator('textarea').count() == 0; lukis(q); q.click('#b-tt'); q.wait_for_timeout(150); assert '已签名' in q.inner_text('#sy'); assert not e, e; q.context.close()
        q, e = buka("window.KET=0;window.SAYA='GURU DUA';" + s0(tarikh='2027-01-25')); q.evaluate('S.hadir[2].tt=null'); q.click('.card'); q.wait_for_timeout(100); assert '开会当天' in q.inner_text('#sy') and q.locator('#pad').count() == 0; q.context.close()
        q, e = buka('window.TIADA=1;'); assert '老师登入' in q.inner_text('#main'); q.context.close()
        q, e = buka('window.ADMIN=1;'); assert q.locator('#s-unit option').all_inner_texts() == ['羽球', '红新月会']; q.select_option('#s-unit', 'U1'); q.click('text=开会议记录 >> nth=-1'); assert q.evaluate("M.unit + M.fokus[1].i").startswith('U1Perjumpaan pertama unit ini diadakan pada 17 Februari'); q.context.close()
    test('一般老师；没登入；管理员选团体', t4)
    def t5():
        LI = "() => { const w = document.createTreeWalker(document.body, 4), l = []; let n; while ((n = w.nextNode())) { const p = n.parentElement; if (/[\\u4e00-\\u9fff]/.test(n.data) && !p.closest('script,style,.kkbhs,[data-asal]') && p.getClientRects().length) l.push(n.data); } return l; }"
        ZH = "() => { const w = document.createTreeWalker(document.body, 4), l = []; let n; while ((n = w.nextNode())) { const p = n.parentElement; if (/[A-Za-z]{4,}/.test(n.data) && !p.closest('script,style,.kkbhs,[data-asal],textarea,#who') && p.getClientRects().length && !/^(\\W|MOE|PIKeBM|Drive|PDF|KK|PK07|CRK|CS|\\d|Bil)*$/.test(n.data.replace(/[\\u3400-\\u9fff]/g, ''))) l.push(n.data); } return l; }"
        for b, L in (('bm', LI), ('zh', ZH)):
            for st in ('buka', 'siap'):
                q, e = buka(s0(status=st), b); cek = lambda n: (q.wait_for_timeout(200), (_ for _ in ()).throw(AssertionError('%s %s %s' % (b, n, q.evaluate(L)))) if q.evaluate(L) else None)
                cek('senarai'); q.click('.card >> nth=-1')
                for i in range(4): q.click('#t%d' % i); cek('t%d %s' % (i, st))
                assert not e, e; q.context.close()
            q, e = buka("window.KET=0;window.SAYA='GURU DUA';" + s0(), b); q.click('.card >> nth=-1'); cek('guru'); q.context.close()
            q, e = buka('', b); cek('kosong'); q.click('.btn.full'); cek('baharu'); q.click('#b-simpan'); cek('ralat'); q.context.close()
    test('两种语言没有漏翻译', t5)
    br.close()
done()
