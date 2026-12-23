# 2026-12-23：学校 FB 发文 —— 上载活动照片（原图、一张一张）、FB 待发文（只限 FB 老师）
import sys, os, json, base64; sys.path.insert(0, os.path.dirname(__file__))
from mock import *
srv, BASE = serve()
KEY = 'sb-%s-auth-token' % REF
SEN = [{'kunci': 'pt:261223090000-111', 'ptId': '261223090000-111', 'fbid': '', 'jenis': 'pertandingan', 'masa': '2026-12-23 09:00', 'tarikh': '2027-01-10',
        'tajuk': 'KEJOHANAN CATUR MSSD', 'peringkat': 'Daerah 县级赛', 'penganjur': 'PPD JOHOR BAHRU', 'acara': '', 'bil': 0, 'status': 'baru', 'teks': '', 'folder': '',
        'guru': 'CIKGU LIM, CIKGU LOO', 'murid': [{'nama': 'MURID SATU', 'kelas': '4A', 'pen': 'Johan 冠军', 'acara': 'CATUR KILAT'}, {'nama': 'MURID DUA', 'kelas': '5B', 'pen': 'Penyertaan 参与', 'acara': ''}]},
       {'kunci': 'F1', 'fbid': 'F1', 'jenis': 'aktiviti', 'masa': '2026-12-23 08:00', 'tarikh': '2027-03-20', 'tajuk': 'Hari Sukan 运动会', 'tempat': 'Padang',
        'isi': '全校参加', 'isiBm': 'Semua murid', 'bil': 2, 'status': 'baru', 'teks': '', 'folder': 'https://drive.google.com/drive/folders/D1', 'oleh': 'GURU A'},
       {'kunci': 'F0', 'fbid': 'F0', 'jenis': 'aktiviti', 'masa': '2026-12-20 08:00', 'tarikh': '2026-12-20', 'tajuk': 'Lama', 'bil': 1, 'status': 'siap', 'teks': 'X', 'folder': 'u'}]
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    def buka(tok, hash='', gagal_sekali=None):
        ctx = br.new_context(viewport={'width': 390, 'height': 844})
        ctx.grant_permissions(['clipboard-read', 'clipboard-write'], origin=BASE)
        pg = ctx.new_page(); m = Mock(); log = []; m.gagal_foto = set(gagal_sekali or [])
        def ex(body, who):
            j, a = body.get('jenis'), body.get('api')
            fb = who['nama'] in ('CHEONG JIA YEE',)
            if j == 'baca' and a == 'fbboleh': return {'ok': True, 'boleh': fb}
            if j == 'baca' and a == 'fb': return {'ok': True, 'senarai': SEN} if fb else {'ok': False, 'ralat': 'Hanya guru FB'}
            if j == 'baca' and a == 'fbfoto': return {'ok': True, 'foto': [{'id': 'P1', 'nama': 'a.jpg', 'url': 'https://drive/a'}, {'id': 'P2', 'nama': 'b.jpg', 'url': 'https://drive/b'}]}
            if j == 'baca' and a == 'fbthumb': return {'ok': True, 'data': 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='}
            if j == 'baca' and a == 'pt': return {'ok': True, 'senarai': [{'id': '261223090000-111', 'dihantar': '2026-12-23 09:00', 'tarikh': '2027-01-10', 'pertandingan': 'KEJOHANAN CATUR MSSD', 'peringkat': 'Daerah 县级赛'}]}
            if j == 'fbmula': log.append(('mula', body)); return {'ok': True, 'id': 'NEW1', 'folder': 'u'}
            if j == 'fbfoto':
                n = body['nama']
                if n in m.gagal_foto: m.gagal_foto.discard(n); log.append(('gagal', n)); return {'ok': False, 'ralat': 'boom'}
                log.append(('foto', n, len(base64.b64decode(body['data'].split(',', 1)[1])), body['data'][:20])); return {'ok': True}
            if j == 'fbsiap': log.append(('siap', body['id'])); return {'ok': True, 'dihantar': 2}
            if j == 'fbstatus': log.append(('status', body['kunci'], body['status'], body.get('teks', '')[:20])); return {'ok': True}
            return None
        m.gs_extra = ex; m.attach(pg)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(BASE + '/tugas/manifest.webmanifest'); pg.evaluate('s => { localStorage.clear(); localStorage.setItem(s[0], s[1]); }', [KEY, sesi(tok)])
        pg.goto(BASE + '/tugas/' + hash); pg.wait_for_timeout(1600)
        return ctx, pg, log, errs
    def fail(n, size):
        return [{'name': 'IMG_%d.JPG' % i, 'mimeType': 'image/jpeg', 'buffer': bytes([i % 250]) * size} for i in range(n)]

    def t1():
        ctx, pg, log, errs = buka('TOK_MOE', '#/guru')
        assert pg.is_visible('#gmenu a[href="#/guru/foto"]') and not pg.is_visible('#fb-link'), '一般老师：有上载、没有 FB 待发文'
        assert not pg.is_visible('#fbkad')
        pg.goto(BASE + '/tugas/#/guru/foto'); pg.wait_for_timeout(300)
        pg.click('#fb-hantar'); assert '活动名称' in pg.inner_text('#fb-msg')
        pg.fill('#fb-tajuk', 'Hari Sukan 运动会'); pg.fill('#fb-tarikh', '2027-03-20'); pg.fill('#fb-isi', '全校参加'); pg.fill('#fb-isibm', 'Semua murid')
        pg.click('#fb-hantar'); assert '照片' in pg.inner_text('#fb-msg'), '没照片不给传'
        pg.set_input_files('#fb-fail', fail(35, 3000))
        assert '35' in pg.inner_text('#fb-ringkas')
        pg.click('#fb-hantar'); pg.wait_for_timeout(2500)
        mula = [x for x in log if x[0] == 'mula']; foto = [x for x in log if x[0] == 'foto']
        assert mula and mula[0][1]['jenisA'] == 'aktiviti' and mula[0][1]['tajuk'] == 'Hari Sukan 运动会' and mula[0][1]['isiBm'] == 'Semua murid'
        assert len(foto) == 35, '35 张都传（不限 30）：%d' % len(foto)
        assert all(x[2] == 3000 for x in foto), '原档大小不变（不压缩）'
        assert [x[1] for x in foto] == ['IMG_%d.JPG' % i for i in range(35)], '一张一张照顺序'
        assert ('siap', 'NEW1') in log, '传完通知 FB 老师'
        assert '35' in pg.inner_text('#fb-msg') and '已上载' in pg.inner_text('#fb-msg')
        assert not errs, errs; ctx.close()
    test('上载活动照片：35 张原图一张一张传，传完通知', t1)

    def t2():
        ctx, pg, log, errs = buka('TOK_MOE', '#/guru/foto', gagal_sekali=['IMG_1.JPG'])
        pg.fill('#fb-tajuk', 'X'); pg.fill('#fb-tarikh', '2027-03-20'); pg.set_input_files('#fb-fail', fail(3, 100))
        pg.click('#fb-hantar'); pg.wait_for_timeout(1500)
        assert ('gagal', 'IMG_1.JPG') in log and len([x for x in log if x[0] == 'foto']) == 3, '失败的自动再试一次'
        ctx.close()
    test('网络失败的照片自动再试', t2)

    def t3():
        ctx, pg, log, errs = buka('TOK_MOE', '#/guru/foto')
        pg.click('#fbj button[data-j="pertandingan"]'); pg.wait_for_timeout(500)
        assert pg.is_visible('#fb-pt') and 'KEJOHANAN CATUR MSSD' in pg.inner_text('#fb-pt')
        pg.select_option('#fb-pt', '261223090000-111'); pg.set_input_files('#fb-fail', fail(2, 50)); pg.click('#fb-hantar'); pg.wait_for_timeout(1200)
        mula = [x for x in log if x[0] == 'mula']
        assert mula and mula[0][1]['jenisA'] == 'pertandingan' and mula[0][1]['ptId'] == '261223090000-111'
        ctx.close()
    test('补比赛照片：选比赛再上载', t3)

    def t4():
        ctx, pg, log, errs = buka('TOK_FB')
        assert pg.is_visible('#fbkad') and '2' in pg.inner_text('#fbkad'), 'FB 老师首页有待发提醒：' + pg.inner_text('#fbkad')
        pg.goto(BASE + '/tugas/#/guru/fb'); pg.wait_for_timeout(1000)
        cards = pg.locator('#fb-senarai .fbi'); assert cards.count() == 2, '待发 2 则'
        t0 = cards.nth(0).locator('textarea').input_value()
        zh, bm = t0.split('————', 1)   # 学校 FB 风格：中文在上，分隔线，国文在下
        assert zh.startswith('🏆') and '恭喜国光二校' in zh and '县级赛' in zh and '为国光二校争光' in zh, zh
        assert zh.index('🥇 冠军') < zh.index('• MURID SATU（4A）') < zh.index('👏 参赛') < zh.index('• MURID DUA（5B）'), '按名次分组，参与放最后'
        assert 'TAHNIAH' in bm and '🥇 Johan' in bm and '• MURID SATU (4A)' in bm and 'Syabas dan tahniah' in bm and '#SJKCKuoKuang2' in bm, bm
        assert '#国二荣耀' in t0
        assert '• MURID SATU（4A）— CATUR KILAT' in zh and '• MURID SATU (4A) — CATUR KILAT' in bm, '每位学生的得奖项目'
        assert '👩‍🏫 指导老师\nCIKGU LIM, CIKGU LOO' in zh and 'Guru pembimbing: CIKGU LIM, CIKGU LOO' in bm, '指导老师'
        assert '还没有照片' in cards.nth(0).inner_text()
        t1 = cards.nth(1).locator('textarea').input_value()
        assert 'Hari Sukan' in t1 and '圆满落幕' in t1 and '全校参加' in t1 and '————' in t1 and 'Semua murid' in t1 and 'Terima kasih' in t1
        assert cards.nth(1).locator('a[href="https://drive.google.com/drive/folders/D1"]').count() == 1, '打开原图文件夹'
        pg.wait_for_timeout(600)
        assert cards.nth(1).locator('.fbth img').count() == 2
        cards.nth(1).locator('textarea').fill('我改过的文案')
        cards.nth(1).locator('[data-a="salin"]').click(); pg.wait_for_timeout(200)
        assert pg.evaluate('navigator.clipboard.readText()') == '我改过的文案'
        cards.nth(1).locator('[data-a="siap"]').click(); pg.wait_for_timeout(400)
        assert ('status', 'F1', 'siap', '我改过的文案') in log
        assert pg.locator('#fb-senarai .fbi').count() == 1, '移到已处理'
        pg.click('#fbtab button[data-t="lain"]'); assert pg.locator('#fb-senarai .fbi').count() == 2
        assert not errs, errs; ctx.close()
    test('FB 老师：首页提醒、自动文案、复制、已发布', t4)

    def t5():
        ctx, pg, log, errs = buka('TOK_MOE', '#/guru/fb'); pg.wait_for_timeout(500)
        assert '只有负责学校 FB' in pg.inner_text('#gs-fb') or 'Hanya' in pg.inner_text('#gs-fb')
        ctx.close()
    test('一般老师直接打开 FB 页：看不到', t5)
    br.close()
done()
