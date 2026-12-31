# 换语言：hadir/（点名、报告、AJK、PAJSK、总览、帐号）、pasukan/、segak/ —— 每个画面两种语言各看一次（假资料）
import sys, os, json, re; sys.path.insert(0, os.path.dirname(__file__))
from mock import *
srv, BASE = serve(); SHOT = os.environ.get('SHOT')
SB = """window.supabase = { createClient: function () { return { auth: { getSession: async function () { return { data: { session: window.TIADA ? null : { access_token: 'T', user: { email: 'g-1@moe-dl.edu.my' } } } }; }, signOut: async function () {} },
  rpc: async function (fn, a) { window.CALLS = (window.CALLS || []).concat([[fn, a]]); try { return { data: JSON.parse(JSON.stringify(window.FAKE(fn, a || {}) ?? null)), error: null }; } catch (e) { return { data: null, error: { message: e.message } }; } } }; } };"""
FAKE = r"""
const K = [{id: 1, unit: 'S3', kat: '运动与球类', zh: '排球', bm: 'BOLA TAMPAR', no: 2, label: 'Tahun 4', lapor: 'Tahun 4', guru: 'GURU A', sendiri: true, jumlah: 3},
  {id: 2, unit: 'C1', kat: '学会', zh: '华文学会', bm: 'PERSATUAN BAHASA CINA', no: 0, label: '', lapor: 'Semua', guru: 'GURU A', sendiri: true, jumlah: 30}];
const T = {tarikh: '2027-01-13', minggu: 'M1', slot1: '运动与球类', slot2: '制服团体', aktif: true};
const A = [{no: '1', nama: 'TAN AH KOW', zh: '陈亚九', kelas: '4B', j: 'L', tahun: 4, jawatan: 'PENGERUSI', tanda: 'kuning', p: 'Kuiz Sains', pr: 'ZON', pc: 'JOHAN'}, {no: '2', nama: 'LIM MEI', zh: '林美', kelas: '5A', tahun: 5, j: 'P', jawatan: 'AHLI AKTIF', tanda: 'hijau', p: null, pr: null, pc: null}];
const J = ['PENGERUSI', 'N. PENGERUSI', 'SETIAUSAHA', 'P. SETIAUSAHA', 'BENDAHARI', 'P. BENDAHARI', 'AJK 1', 'AJK 2'];
const KL = [['2A', 2], ['4A', 4], ['6B', 6]], DB = {}; let n = 0;
const P1 = {id: 1, nama: 'KEJOHANAN X', peringkat: 'Daerah', mula: '2027-03-01', akhir: '', tempat: 'JB', anjuran: 'PPD', kelolaan: 'KK2', insurans: '1', guru: ['GURU A'], kod: 'abc', padam: true, tutup: true, bil: 2, oleh: 'GURU A', ahli: [{no: '1', nama: 'TAN AH KOW', zh: '陈亚九', kelas: '4B', ic: false}, {no: '2', nama: 'LIM MEI', zh: '林美', kelas: '5A', ic: true}]};
window.FAKE = (fn, a) => ({
  kk_saya: () => window.TUNTUT ? {login: true, nama: null, email: 'x@gmail.com', admin: false, kumpulan: []} : {login: true, nama: 'GURU A', email: 'g', admin: true, ketua: [], kumpulan: window.KOSONG ? [] : K},
  kk_guru_belum: () => ['GURU B'],
  kk_rumah: () => ({takwim: window.LUAR ? null : T, sesi: {1: {hadir: 2, jumlah: 3}}, laporan: {1: {saya: true, status: 'dihantar', masa: '13/1 09:00'}, 2: {saya: false, giliran: 'GURU B', status: 'draf'}}}),
  kk_senarai: () => ({ahli: A, kunci: false, sesi: a.p_kumpulan === 1 ? {oleh: 'GURU A', masa: '13/1 09:00', tiada: false, tidak_hadir: {1: 'Sakit / MC', 2: 'Wakil sekolah'}} : null}),
  kk_hantar: () => ({ahli: A, sesi: {oleh: 'GURU A', masa: '13/1 09:10', tidak_hadir: {}}}),
  kk_giliran_saya: () => [{tarikh: '2027-01-13', minggu: 'M1', zh: '排球', lapor: 'Tahun 4', status: 'dihantar'}, {tarikh: '2026-12-01', minggu: 'M2', zh: '排球', lapor: 'Tahun 4', status: null}],
  kk_laporan_buka2: () => ({unit: 'S3', kat: '运动与球类', zh: '排球', bm: 'BOLA TAMPAR', tahun: '4', minggu: 'M1', masa: '7.10 – 8.10', aktif: true, hadir: 2, jumlah: 3, kumpulan: [{dihantar: true}, {dihantar: false}], guru: ['GURU A'], giliran: 'GURU B', giliran_saya: false, kunci: false,
     laporan: {tajuk: 'x', status: 'dihantar', oleh_nama: 'GURU A', fail: {pdf: 'a', opr_pdf: 'b', opr_png: 'c'}, foto: ['a', '', '', ''], langkah: []}}),
  kk_ajk_ringkasan: () => K.map((k, i) => ({...k, isi: i ? 0 : 6, teras: i ? 0 : 6, pdf: 'x', masa: '1/1'})),
  kk_ajk_simpan: () => window.FAKE('kk_ajk_buka', a),
  kk_ajk_buka: () => ({...K[0], tahun: '4', boleh: true, ahli: A, penasihat: ['GURU A'], jawatan: J, ajk: {PENGERUSI: '1'}, oleh: 'GURU A', masa: '1/1', pdf: 'x', surat: 'y'}),
  kk_sasaran_ringkasan: () => ({tarikh: '2027-01-27', kumpulan: K.map(k => ({...k, isi: 1})), sekolah: {hijau: 5, kuning: 3, merah: 1, t4: 4, kuning_naik: 1, jumlah: 13}}),
  kk_sasaran_buka: () => ({...K[0], tarikh: '2027-01-27', peringkat: ['SEKOLAH', 'ZON', 'DAERAH'], pencapaian: ['JOHAN', 'NAIB JOHAN', 'SAGUHATI'], boleh: true, ahli: A}),
  kk_ringkasan: () => K.map((k, i) => ({...k, dihantar: !i, hadir: 2, tiada: false})), kk_ringkasan_laporan: () => K.map((k, i) => ({...k, kid: k.id, jadual: true, status: i ? null : 'dihantar', masa: '1/1', giliran: 'GURU B'})),
  kk_guru_senarai: () => [{nama: 'GURU A', email: 'a@moe-dl.edu.my', masa: '1/1'}, {nama: 'GURU B'}],
  kk_pasukan_murid: () => ({saya: 'GURU A', guru: ['GURU A', 'GURU B'], murid: A.map(x => ({no: x.no, n: x.nama, z: x.zh, k: x.kelas, j: x.j}))}), kk_pasukan_senarai: () => [P1], kk_pasukan_buka: () => P1,
  kk_segak_mula: () => ({nama: 'GURU A', semua: true, guru: ['GURU A'], kelas: KL.map(x => ({kelas: x[0], tahun: x[1], guru: x[1] === 4 ? null : 'GURU A', jumlah: 12, siap1: 3, siap2: 0}))}),
  kk_segak_buka: () => a.p_kelas.flatMap(k => Array.from({length: 12}, (_, i) => ({no: k + i, nama: 'MURID ' + i, zh: '张小明', kelas: k, tahun: +k[0], j: i % 2 ? 'L' : 'P', r: +k[0] < 4 ? (i < 3 ? {cm: 120, kg: 20 + i * 9, tarikh: '2027-03-01'} : null) : i < 3 ? {cm: 135, kg: 30 + i * 9, bangku: i === 1 ? null : 118, xh: i === 1, tubi: 10, ringkuk: 12, jangkau: 25, status: null, tarikh: '2027-03-01'} : i === 3 ? {status: 'TH'} : i === 4 ? {status: 'KC'} : null}))),
  kk_segak_simpan: () => ({bil: 1, tolak: []})
}[fn] || (() => null))();
"""
NAMPAK = """() => { const w = document.createTreeWalker(document.body, 4), l = []; let n;
  while ((n = w.nextNode())) { const p = n.parentElement, t = n.data.trim(); if (!t || p.closest('.kkbhs,script,style,textarea,#cetak,svg')) continue;
    if (p.tagName === 'OPTION' ? !p.closest('select').checkVisibility() : !p.checkVisibility()) continue; l.push(t); }
  document.querySelectorAll('[placeholder],[aria-label]').forEach(e => { if (e.checkVisibility() && !e.matches('.kkbhs')) l.push(e.placeholder || e.getAttribute('aria-label')); }); return [...new Set(l)]; }"""
PIK = re.compile(r'^\d+\. [A-Z]')
SAH = ['TAN AH KOW', '陈亚九', 'LIM MEI', '林美', '张小明', 'Kuiz Sains', 'KASIH SAYANG', 'HORMAT-MENGHORMATI', 'TANGGUNGJAWAB', 'KEGEMBIRAAN']
def tapis(b, L, ):
    out = []
    for x in L:
        if PIK.match(x): continue
        y = x
        for n in SAH: y = y.replace(n, '')
        bad = re.search('[\u4e00-\u9fff]', y) if b == 'bm' else re.search(r'[a-z]{4,}|\b[A-Z][a-z]{2,}', re.sub(r'https?\S*|\S*moe-dl\S*|\S*gmail\S*|Telegram|WhatsApp|Drive|DELIMa|Google|Excel|Word|Mailings.*|Nama Murid.*|PIKeBM|Kuo Kuang|Semak Tugas|Times.*|Arial.*|Merge|Select|Finish|Insert', '', y))
        if bad: out.append(x)
    return out
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    def buka(url, b, pre=''):
        c = br.new_context(viewport={'width': 390, 'height': 844}); q = c.new_page(); q.set_default_timeout(4000); m = Mock(); m.dua = False
        m.gs_extra = lambda body, who: None; m.attach(q)
        q.route('https://cdn.jsdelivr.net/npm/@supabase/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body=SB))
        q.route('https://script.google.com/**', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'murid': [{'no': '1'}, {'no': '2', 'masa': '1/1', 'penjaga': 'X', 'tel': '01', 'amaran': True, 'sakit': 'ASMA', 'darah': 'O', 'pdf': 'z'}]})))
        q.add_init_script("try{localStorage.setItem('kk_bahasa','%s')}catch(e){};%s{%s}" % (b, pre, FAKE)); e = []; q.on('pageerror', lambda x: e.append((x.stack or str(x))[:600]))
        q.goto(BASE + url); q.wait_for_timeout(600); return q, e
    bil = [0]
    def lihat(q, b, nama, sisa):
        q.wait_for_timeout(200); x = tapis(b, q.evaluate(NAMPAK))
        if x: sisa[nama] = x
        w = q.evaluate('document.documentElement.scrollWidth'); assert w <= 390, '%s 太宽 %s' % (nama, w)
        assert q.locator('.kkbhs:visible').count() == 1, nama
        if SHOT: q.screenshot(path='%s/%s_%s.png' % (SHOT, nama, b), full_page=True)
    def jalan(b):
        S = {}; E = []
        def h(nama, url, langkah=(), pre=''):
            q, e = buka(url, b, pre)
            for s in langkah: q.evaluate(s) if s.startswith('js:') is False and s.startswith('(') else q.click(s); q.wait_for_timeout(250)
            lihat(q, b, nama, S); E.extend(e); return q
        q = h('hadir', '/hadir/'); q.context.close()
        h('hadir-luar', '/hadir/', pre='window.LUAR=1;').context.close()
        h('hadir-kosong', '/hadir/?m=laporan', pre='window.KOSONG=1;').context.close()
        h('hadir-login', '/hadir/', pre='window.TIADA=1;').context.close()
        h('hadir-tuntut', '/hadir/', pre='window.TUNTUT=1;').context.close()
        q = h('hadir-kumpulan', '/hadir/', ['.card[data-id="1"]', '.tg']); q.click('#f-send'); lihat(q, b, 'hadir-hantar', S); q.context.close()
        h('hadir-baru', '/hadir/', ['summary', '.card[data-id="2"]']).context.close()
        h('laporan', '/hadir/?m=laporan').context.close(); q = h('laporan-tulis', '/hadir/?m=laporan', ['.card[data-id="1"]']); q.click('#l-send'); lihat(q, b, 'laporan-ralat', S); q.context.close()
        h('ajk', '/hadir/?m=ajk').context.close(); h('ajk-isi', '/hadir/?m=ajk', ['.card[data-id="1"]', '#a-save']).context.close()
        h('sasaran', '/hadir/?m=sasaran').context.close(); h('sasaran-isi', '/hadir/?m=sasaran', ['.card[data-id="1"]', '#s-save']).context.close()
        q = h('ringkasan', '/hadir/', ['[data-v="ringkasan"]']); q.evaluate("document.querySelectorAll('details').forEach(d => d.open = true)"); lihat(q, b, 'ringkasan-buka', S)
        q.click('[data-s="lapor"]'); q.evaluate("document.querySelectorAll('details').forEach(d => d.open = true)"); lihat(q, b, 'ringkasan-lapor', S); q.context.close()
        h('guru', '/hadir/', ['[data-v="guru"]']).context.close()
        h('pasukan-login', '/pasukan/', pre='window.TIADA=1;').context.close()
        q = h('pasukan', '/pasukan/'); q.click('.card'); lihat(q, b, 'pasukan-satu', S)
        q.evaluate('sijil()'); q.wait_for_timeout(200); q.evaluate("document.getElementById('sj-kerja').hidden=false;document.getElementById('sj-teksbox').hidden=false"); lihat(q, b, 'pasukan-sijil', S)
        q.evaluate('edit(T)'); q.fill('#e-q', '4B'); lihat(q, b, 'pasukan-ubah', S); q.context.close()
        h('segak-login', '/segak/', pre='window.TIADA=1;').context.close()
        q = h('segak', '/segak/'); q.click('[data-v="guru"]'); lihat(q, b, 'segak-guru', S); q.context.close()
        q = h('segak-kelas', '/segak/', ['[data-t="6"]', '[data-k="6B"]'])
        for u in ['bmi', 'bangku', 'tubi', 'ringkuk', 'jangkau']:
            q.click('[data-u="%s"]' % u); lihat(q, b, 'segak-%s-sedia' % u, S)
            if u in ('bangku', 'tubi', 'ringkuk'): q.click('#mula'); lihat(q, b, 'segak-%s-jam' % u, S)
            q.click('[data-v="rekod"]'); lihat(q, b, 'segak-%s-rekod' % u, S)
            if u == 'bangku': [q.click('[data-d="%s"]' % d) for d in '39']; q.click('[data-s="xh"]'); lihat(q, b, 'segak-bangku-xh', S)
            q.click('#balik'); q.click('#balik')
        q.click('[data-v="hasil"]'); lihat(q, b, 'segak-hasil', S); q.click('.kkbhs'); q.click('.kkbhs'); lihat(q, b, 'segak-hasil2', S); q.context.close()
        q = h('segak-2a', '/segak/', ['[data-k="2A"]', '[data-v="hasil"]']); q.context.close()
        assert not E, E; assert not S, json.dumps(S, ensure_ascii=False, indent=1)
    test('中文：点名、报告、AJK、PAJSK、代表队、SEGAK 没有漏掉的国文', lambda: jalan('zh'))
    test('国文：同样的页面没有漏掉的中文', lambda: jalan('bm'))
    def data():
        q, e = buka('/hadir/', 'bm')
        for a, bm, zh in [('Jurulatih 教练：陈老师', 'Jurulatih: 陈老师', '教练：陈老师'), ('Dikemas kini 更新： GURU A (1/1)', 'Dikemas kini: GURU A (1/1)', '更新： GURU A (1/1)'), ('Dihantar 已提交 13/1 09:00', 'Dihantar 13/1 09:00', '已提交 13/1 09:00'),
                          ('Tiada kelas. 请联络 GPK KK。', 'Tiada kelas.', '请联络 GPK KK。'), ('TAN AH KOW 陈亚九', 'TAN AH KOW 陈亚九', 'TAN AH KOW 陈亚九'), ('boleh padam hingga 可删除至 5/1', 'boleh padam hingga 5/1', '可删除至 5/1')]:
            r = q.evaluate("a => [KKBahasa.tukar(a, 'bm'), KKBahasa.tukar(a, 'zh')]", a); assert r[1] == zh and (r[0] == bm or 'GPK' in a and r[0] in (bm, bm + ' GPK KK.')), (a, r)
        q.evaluate("() => { document.body.insertAdjacentHTML('beforeend', '<button id=ub>Cetak semua borang 打印全部同意书</button>') }"); q.wait_for_timeout(50)
        q.evaluate("() => { const b = document.getElementById('ub'), t = b.textContent; b.textContent = 'x'; b.textContent = t; }"); q.wait_for_timeout(50)
        q.evaluate("KKBahasa.guna('zh')"); assert q.inner_text('#ub') == '打印全部同意书', q.inner_text('#ub'); q.evaluate("KKBahasa.guna('bm')")
        q.goto(BASE + '/hadir/?m=ajk'); q.click('.card[data-id="1"]'); q.wait_for_timeout(300); assert 'GURU A (1/1)' in q.inner_text('#main'); q.context.close()
    test('国文模式：后面的名字、时间、数字不会不见', data)
    br.close()
done()
