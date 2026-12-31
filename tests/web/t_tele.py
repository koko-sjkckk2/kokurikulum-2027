# 2026-12-23：发通告给家长（Telegram）—— 只有 GPK KK
import sys, os, json, time; sys.path.insert(0, os.path.dirname(__file__))
from mock import *
srv, BASE = serve(); KEY = 'sb-%s-auth-token' % REF; SHOT = os.environ.get('SHOT')
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    def buka(tok='TOK_ADM', hash='#/guru/tele', putus=False):
        ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2); pg = ctx.new_page(); m = Mock(); log = []
        K = [{'id': '-%d' % i, 'nama': '2027 %s 家长群' % k, 'kelas': k, 'status': 'admin', 'sah': k not in ('4A', '4B')} for i, k in enumerate(['3A', '3B', '3C', '4A', '4B'])] + [{'id': '-9', 'nama': '<img src=x onerror=alert(1)>', 'kelas': '', 'status': 'ahli', 'sah': False}]
        R = [{'id': 'r1', 'masa': '2026-12-23 10:00', 'tajuk': '才艺班招生', 'kelas': '全校', 'bil': 3, 'status': 'siap', 'ms': int(time.time() * 1000), 'ok': 2, 'padam': 0, 'gagal': [{'k': '3C', 'e': 'Bad Request: not enough rights'}], 'takPasti': []}]
        def ex(b, who):
            j = b.get('jenis')
            if b.get('api') == 'fbboleh': return {'ok': True, 'boleh': False, 'tele': who['nama'] == 'GPK'}
            if b.get('api') == 'tele': return {'ok': True, 'ralatTele': '', 'kump': K, 'rekod': R}
            if j and j.startswith('tele'): log.append(b)
            if j == 'telekump':
                for y in b['senarai']:
                    for k in K:
                        if k['id'] == y['id']: k.update(kelas=y['kelas'], sah=y['sah'])
                return {'ok': True, 'kump': K}
            if j == 'telehantar':
                if putus: return {}   # 回来的东西看不懂 = 不确定
                return {'ok': True, 'rekod': {'id': b['id'], 'masa': '2026-12-23 15:00', 'tajuk': b['tajuk'], 'kelas': b['sasaran'], 'bil': b['bil'], 'status': 'siap', 'ms': int(time.time() * 1000) + 5, 'ok': b['bil'], 'padam': 0, 'gagal': [], 'takPasti': []}}
            if j == 'teletarik': return {'ok': True, 'rekod': dict(R[0], status='ditarik', padam=2)}
        m.gs_extra = ex; m.attach(pg); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: errs.append('dialog'))
        pg.goto(BASE + '/tugas/manifest.webmanifest'); pg.evaluate('s => { localStorage.clear(); localStorage.setItem(s[0], s[1]); }', [KEY, sesi(tok)])
        pg.goto(BASE + '/tugas/' + hash); pg.wait_for_timeout(1600); return ctx, pg, log, errs
    def t1():
        ctx, pg, log, e = buka('TOK_MOE', '#/guru'); assert not pg.is_visible('#tele-link'); ctx.close()
        ctx, pg, log, e = buka('TOK_ADM', '#/guru'); assert pg.is_visible('#tele-link') and not e, e; ctx.close()
    test('入口只有 GPK 看得到', t1)
    def t2():
        ctx, pg, log, e = buka()
        assert '3 / 70 班' in pg.inner_text('#tl-kump'), pg.inner_text('#tl-kump')
        pg.click('#tl-next'); assert '标题' in pg.inner_text('#tl-msg')
        pg.fill('#tl-tajuk', '2027 课外活动第一次集会'); pg.fill('#tl-isi', '日期：27/1（星期三）\n<b>不要变粗</b>'); pg.fill('#tl-url', 'https://koko.my/x')
        pg.click('#tl-tahun button[data-t="3"]'); assert '3 个班群' in pg.inner_text('#tl-kira') and '3D' in pg.inner_text('#tl-kira')
        if SHOT: pg.screenshot(path=SHOT + '1.png', full_page=True)
        pg.click('#tl-next'); assert pg.inner_text('#tl-hantar') == '确认发送到 3 个班群' and '<b>不要变粗' in pg.inner_text('#tl-bub') and '三年级' in pg.inner_text('#tl-siapa')
        assert not log, '还没确认不可以发'
        if SHOT: pg.screenshot(path=SHOT + '2.png', full_page=True)
        pg.dblclick('#tl-hantar'); pg.wait_for_timeout(500)
        assert len(log) == 1 and log[0]['bil'] == 3 and len(log[0]['kelas']) == 9, log
        assert '已发到 3' in pg.inner_text('#tl-msg') and pg.input_value('#tl-isi') == '' and not e, e
        assert pg.evaluate('document.documentElement.scrollWidth <= innerWidth'); ctx.close()
    test('写 → 预览 → 确认；连按两次只发一次', t2)
    def t3():
        ctx, pg, log, e = buka(); pg.click('button[data-sah="-9"]'); assert not log and '先选班级' in pg.inner_text('#tl-kmsg')
        pg.click('#tl-sahsemua'); pg.wait_for_timeout(300); assert '5 / 70 班' in pg.inner_text('#tl-kump') and len(log[0]['senarai']) == 2 and not e, e; ctx.close()
    test('确认新班群', t3)
    def t4():
        ctx, pg, log, e = buka(); assert '管理员' in pg.inner_text('#tl-rekod')
        pg.click('button[data-tarik]'); assert not log; pg.click('button[data-tarik]'); pg.wait_for_timeout(300)
        assert log[0]['jenis'] == 'teletarik' and '已收回' in pg.inner_text('#tl-rekod'); ctx.close()
    test('收回要按两次', t4)
    def t5():
        ctx, pg, log, e = buka(putus=True); pg.fill('#tl-tajuk', 'x'); pg.fill('#tl-isi', 'y'); pg.click('#tl-tahun button[data-t="0"]'); pg.click('#tl-next'); pg.click('#tl-hantar'); pg.wait_for_timeout(400)
        assert '⚠️' in pg.inner_text('#tl-hmsg') and pg.input_value('#tl-isi') == 'y'; ctx.close()
    test('出错：内容还在、有说明', t5)
done()
