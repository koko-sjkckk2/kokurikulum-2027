# 学校证书 sijil/（假资料，不碰线上）：填写 → 检查 → 生成 → PDF；两种语言
import sys, os, json, re, subprocess; sys.path.insert(0, os.path.dirname(__file__))
from mock import *
srv, BASE = serve()
SB = """window.supabase = { createClient: function () { return { auth: { getSession: async function () { return { data: { session: window.TIADA ? null : { access_token: 'T', user: { email: 'g-1@moe-dl.edu.my' } } } }; } },
  rpc: async function (fn, a) { try { return { data: JSON.parse(JSON.stringify(window.FAKE(fn, a || {}))), error: null }; } catch (e) { return { data: null, error: { message: e.message } }; } } }; } };"""
FAKE = """window.LOG = []; window.S = window.S0 || null;
 const L = [['1','TAN AH KOW','陈亚九','4B'],['2','LIM MEI','林美','4B'],['3',"NAURA HAJRAA BINTI MUHAMMAD NABIL HASHRIQ A/P O'BRIEN",'','4C']];
 const buka = () => ({...S, ubah: !window.LIHAT, padam: S.status !== 'lulus', lulus_masa: null});
 window.FAKE = (fn, a) => { LOG.push([fn, a]);
  if (fn === 'kk_pasukan_murid') return {saya: 'GURU A', guru: [], murid: L.map(m => ({no: m[0], n: m[1], z: m[2], k: m[3], j: 'L'}))};
  if (fn === 'kk_sijil_senarai') return {senarai: S ? [{id: 7, nama: S.nama, tarikh: S.tarikh, status: S.status, catatan: S.catatan, oleh: 'GURU A', bil: S.murid.length}] : []};
  if (fn === 'kk_sijil_buka') return buka();
  if (fn === 'kk_sijil_simpan') { S = {id: 7, nama: a.p.nama.trim().toUpperCase(), tarikh: a.p.tarikh, status: 'draf', catatan: '', versi: 1, oleh: 'GURU A', murid: a.p.murid.map((m, i) => { const q = L.find(x => x[0] === m.no); return {id: i + 1, no: m.no, nama: q[1], kelas: q[3], acara: m.acara, pencapaian: m.pencapaian, siri: null}; })}; return buka(); }
  if (fn === 'kk_sijil_jana') { if (a.p_versi !== S.versi) throw new Error('versi'); S.versi++; S.status = 'lulus'; S.murid.forEach((m, i) => m.siri = 'KK2-2027-000' + (i + 1)); return buka(); }
  if (fn === 'kk_sijil_semak') return a.p_siri === 'KK2-2027-0001' ? {siri: a.p_siri, nama: '<b>X</b>', kelas: '4B', acara: '', pencapaian: 'JOHAN', program: 'UJI', tarikh: '2027-01-20'} : null;
  return null; };"""
S0 = {'id': 7, 'nama': 'SARINGAN SUKANTARA 2027', 'tarikh': '2027-01-20', 'status': 'draf', 'catatan': '', 'versi': 3, 'oleh': 'GURU A', 'murid': [
  {'id': 1, 'no': '1', 'nama': 'TAN AH KOW', 'kelas': '4B', 'acara': '100 METER', 'pencapaian': 'JOHAN', 'siri': None}, {'id': 2, 'no': '2', 'nama': 'LIM MEI', 'kelas': '4B', 'acara': '', 'pencapaian': 'PENYERTAAN', 'siri': None},
  {'id': 3, 'no': '3', 'nama': "NAURA HAJRAA BINTI MUHAMMAD NABIL HASHRIQ A/P O'BRIEN", 'kelas': '4C', 'acara': 'LONTAR PELURU PEREMPUAN TAHUN 4', 'pencapaian': 'TEMPAT KETIGA', 'siri': None}]}
SHOT = os.environ.get('SHOT')
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    def buka(pre='', bhs='zh', url='/sijil/'):
        c = br.new_context(viewport={'width': 390, 'height': 844}, accept_downloads=True); q = c.new_page(); q.set_default_timeout(4000); m = Mock(); m.dua = False; m.attach(q)
        q.route('https://cdn.jsdelivr.net/npm/@supabase/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body=SB))
        q.route('https://cdn.jsdelivr.net/npm/pdf-lib**', lambda r: r.fulfill(status=200, content_type='application/javascript', path='/opt/npm-tools/node_modules/pdf-lib/dist/pdf-lib.min.js'))
        e = []; q.on('pageerror', lambda x: e.append(str(x))); q.on('dialog', lambda d: d.accept())
        q.add_init_script("try{localStorage.setItem('kk_bahasa','%s')}catch(e){};%s{%s}" % (bhs, pre, FAKE)); q.goto(BASE + url); q.wait_for_timeout(500); return q, e
    def gbr(q, n):
        assert q.evaluate('document.documentElement.scrollWidth') <= 390, n + ' 太宽'
        if SHOT: q.screenshot(path='%s/sijil_%s.png' % (SHOT, n), full_page=True)
    def t1():
        q, e = buka(); assert '还没有证书' in q.inner_text('#main'); gbr(q, 'senarai0')
        q.click('text=做新证书'); q.click('#b-terus'); assert '请填比赛名称' in q.inner_text('#e-msg')
        q.fill('#e-nama', '田径赛'); q.fill('#e-tarikh', '2027-01-20'); q.fill('#e-acara', '100 meter'); q.fill('#e-q', '4B')
        q.click('[data-no="1"]'); q.click('[data-no="2"]')
        assert q.evaluate('ED.murid.map(m => m.pencapaian)') == ['JOHAN', 'NAIB JOHAN'], '名次自动往下'
        assert q.is_disabled('[data-no="1"]'), '同项目不能重复'; q.fill('#e-acara', '200 METER'); assert q.is_enabled('[data-no="1"]'), '另一个项目可以'
        q.click('#b-terus'); assert '不要写中文' in q.inner_text('#e-msg')
        q.fill('#e-nama', 'saringan sukantara 2027'); gbr(q, 'isi'); q.click('#b-terus'); q.wait_for_timeout(200)
        a = [x for x in q.evaluate('LOG') if x[0] == 'kk_sijil_simpan'][0][1]['p']
        assert a['murid'][0] == {'id': None, 'no': '1', 'acara': '100 METER', 'pencapaian': 'JOHAN'}, a
        assert '草稿' in q.inner_text('#main') and q.locator('#b-cetak').count() == 0 and q.is_disabled('#b-jana'), '没打勾不能生成'
        assert not e, e; q.context.close()
    test('老师填写 → 检查', t1)
    def t2():
        q, e = buka('window.S0=%s;' % json.dumps(S0)); gbr(q, 'senarai')
        q.click('.card'); q.wait_for_timeout(200); gbr(q, 'semak'); q.check('#c-semak')
        with q.expect_download() as d: q.click('#b-jana')
        assert q.evaluate("LOG.filter(x => x[0] === 'kk_sijil_jana')[0][1]") == {'p_id': 7, 'p_versi': 3}; q.wait_for_timeout(200); gbr(q, 'cetak')
        f = '/tmp/sijil_uji.pdf'; d.value.save_as(f); assert d.value.suggested_filename == 'SIJIL SARINGAN SUKANTARA 2027.pdf'
        i = subprocess.check_output(['pdfinfo', f]).decode(); assert re.search(r'Pages:\s+3', i) and '595.28 x 841.89' in i, i; assert os.path.getsize(f) < 400000, os.path.getsize(f)
        with q.expect_download() as d: q.click('text=只印这一张')
        d.value.save_as('/tmp/sijil_satu.pdf'); assert re.search(r'Pages:\s+1', subprocess.check_output(['pdfinfo', '/tmp/sijil_satu.pdf']).decode())
        q.click('text=修改'); assert '重新生成' in q.inner_text('#main'); assert not e, e; q.context.close()
        q, e = buka('window.LIHAT=1;window.S0=%s;' % json.dumps(S0)); q.click('.card'); q.wait_for_timeout(200); assert q.locator('#b-jana').count() == 0; q.context.close()
    test('打勾 → 生成 → 三张 PDF', t2)
    def t3():
        q, e = buka('window.S0=%s;' % json.dumps(S0)); q.fill('#sq', 'KK2-2027-0001'); q.click('text=查 >> nth=-1'); q.wait_for_timeout(150)
        assert '<b>X</b>' in q.inner_text('#sqo'), q.inner_text('#sqo'); q.fill('#sq', 'X'); q.evaluate('semak()'); q.wait_for_timeout(100); assert '没有这个编号' in q.inner_text('#sqo'); q.context.close()
        q, e = buka('window.TIADA=1;'); assert '老师登入' in q.inner_text('#main'); q.context.close()
    test('用编号查；没登入', t3)
    def t4():
        S1 = dict(S0, status='lulus')
        for s in (S0, S1):
            q, e = buka('window.S0=%s;' % json.dumps(s), 'bm'); lihat = lambda: q.evaluate("() => { const w = document.createTreeWalker(document.body, 4), l = []; let n; while ((n = w.nextNode())) { const p = n.parentElement; if (/[\\u4e00-\\u9fff]/.test(n.data) && !p.closest('script,style,.kkbhs') && (p.tagName === 'OPTION' || p.checkVisibility())) l.push(n.data); } document.querySelectorAll('[placeholder],[aria-label]').forEach(x => { const v = (x.placeholder || '') + (x.getAttribute('aria-label') || ''); if (/[\\u4e00-\\u9fff]/.test(v) && !x.matches('.kkbhs')) l.push(v); }); return l; }")
            assert lihat() == [], lihat(); q.click('.card'); q.wait_for_timeout(200); assert lihat() == [], lihat()
            q.click('text=Ubah'); q.wait_for_timeout(200); assert lihat() == [], lihat(); q.fill('#e-q', '4C'); q.click('#b-terus'); q.wait_for_timeout(200); assert lihat() == [], lihat()
            assert not e, e; q.context.close()
        q, e = buka('window.S0=%s;' % json.dumps(S0), 'bm'); q.click('.card'); q.check('#c-semak'); q.click('#b-jana'); q.wait_for_timeout(1500); assert lihat() == [], lihat(); q.context.close()
    test('国文模式没有漏翻译', t4)
    br.close()
done()
