# 本机浏览器测试：开 http 服务器 + 拦截 Supabase / Apps Script（假资料，不碰线上）
import json, threading, http.server, functools, os, time
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
REF = 'hqldgeijhocmizqwvmwd'
ORANG = {
  'TOK_MOE': {'boleh': True, 'nama': 'GURU A', 'email': 'g-1@moe-dl.edu.my', 'admin': False, 'sebab': None},
  'TOK_ADM': {'boleh': True, 'nama': 'GPK', 'email': 'g-9@moe-dl.edu.my', 'admin': True, 'sebab': None},
  'TOK_GMAIL': {'boleh': False, 'nama': 'GURU C', 'email': 'c@gmail.com', 'admin': False, 'sebab': 'bukan_moe'},
  'TOK_FB': {'boleh': True, 'nama': 'CHEONG JIA YEE', 'email': 'g-6@moe-dl.edu.my', 'admin': False, 'sebab': None},
  'TOK_BELUM': {'boleh': False, 'nama': None, 'email': 'g-5@moe-dl.edu.my', 'admin': False, 'sebab': 'belum_tuntut'},
}
DATA = {'guru': [{'nama': 'GURU A', 'sesi': 'Pagi', 'jwt': '', 'catatan': '', 'ps': [], 'kb': [], 'bb': 'Pengakap', 'bbJ': 'Ketua', 'kp': '', 'kpJ': '', 'sp': '', 'spJ': '', 'mata': '', 'status': ''},
                  {'nama': 'GURU B', 'sesi': 'Petang', 'jwt': '', 'catatan': '', 'ps': [], 'kb': [], 'bb': '', 'bbJ': '', 'kp': 'STEM', 'kpJ': '', 'sp': '', 'spJ': '', 'mata': '', 'status': ''}],
        'tempat': {}, 'info': [{'tarikh': '01/01/2027', 'tajuk': 'T%d' % i, 'butiran': ''} for i in range(7)], 'bahan': [], 'aktiviti': [], 'tugasAkt': [], 'dikemaskini': '20/12/2026 15:00'}

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
def serve():
    h = functools.partial(Q, directory=ROOT)
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), h)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s, 'http://127.0.0.1:%d' % s.server_address[1]

class Mock:
    def __init__(self, data_ok=True):
        self.data_ok = data_ok; self.calls = []; self.refresh_ok = True
        self.ocr = lambda raw: raw; self.murid = []
        self.saya = {}; self.rumah = {}; self.takwim = []; self.ringkasan = []; self.ringkasan_lap = []
        self.gagal = {}
        self.gs_extra = None   # 函数 (body, who) → dict（FB 测试用）   # 例：{'kk_rumah': 1} → 前 1 次回 500
    def attach(self, page):
        if getattr(self, 'dua', True): page.add_init_script("try { if (!localStorage.getItem('kk_bahasa')) localStorage.setItem('kk_bahasa', 'dua'); } catch (e) {}")   # 旧测试看两种语言一起
        def supa(route):
            req = route.request; tok = (req.headers.get('authorization') or '').replace('Bearer ', '')
            fn = req.url.split('/rpc/')[-1].split('?')[0]; self.calls.append(('rpc', fn, tok))
            who = ORANG.get(tok)
            if self.gagal.get(fn):
                self.gagal[fn] -= 1
                return route.fulfill(status=500, body='{"message":"boom"}', content_type='application/json')
            if fn == 'kk_saya_tugas':
                if not who: return route.fulfill(status=401, body='{"message":"JWT expired"}', content_type='application/json')
                return route.fulfill(status=200, body=json.dumps(who), content_type='application/json')
            if fn == 'kk_saya':
                return route.fulfill(status=200, content_type='application/json', body=json.dumps(self.saya.get(tok, {'login': True, 'nama': who and who['nama'], 'admin': bool(who and who['admin']), 'kumpulan': []})))
            if fn == 'kk_rumah':
                return route.fulfill(status=200, content_type='application/json', body=json.dumps(self.rumah or {'takwim': None, 'sesi': {}, 'laporan': {}}))
            if fn == 'kk_ringkasan':
                return route.fulfill(status=200, content_type='application/json', body=json.dumps(self.ringkasan))
            if fn == 'kk_ringkasan_laporan':
                return route.fulfill(status=200, content_type='application/json', body=json.dumps(self.ringkasan_lap))
            if fn == 'kk_senarai_penuh':
                return route.fulfill(status=200, body=json.dumps({'boleh': bool(who and who['boleh']), 'unit': [], 'murid': self.murid, 'rendah': [], 'jawatan': []}), content_type='application/json')
            return route.fulfill(status=200, body='null', content_type='application/json')
        def auth(route):
            self.calls.append(('auth', route.request.url, route.request.post_data))
            if not self.refresh_ok: return route.fulfill(status=400, body='{"error":"invalid_grant"}', content_type='application/json')
            return route.fulfill(status=200, content_type='application/json', body=json.dumps({'access_token': 'TOK_MOE', 'refresh_token': 'R2', 'expires_in': 3600, 'expires_at': int(time.time()) + 3600, 'token_type': 'bearer', 'user': {'email': 'g-1@moe-dl.edu.my'}}))
        def gs(route):
            req = route.request; body = {}
            try: body = json.loads(req.post_data or '{}')
            except Exception: pass
            self.calls.append(('gs', req.method, req.url, body.get('jenis') or body.get('api')))
            if req.method == 'GET': return route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': False, 'login': True, 'ralat': 'Sila log masuk'}))
            who = ORANG.get(body.get('token'))
            if not who or not who['boleh']: return route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': False, 'login': True, 'ralat': 'MOE'}))
            if self.gs_extra:
                x = self.gs_extra(body, who)
                if x is not None: return route.fulfill(status=200, content_type='application/json', body=json.dumps(x))
            if body.get('api') == 'data':
                if not self.data_ok: return route.abort()
                return route.fulfill(status=200, content_type='application/json', body=json.dumps(DATA))
            if body.get('jenis') == 'ptocr':
                import base64
                raw = base64.b64decode(body['data'].split(',', 1)[1]).decode('latin-1')
                self.calls.append(('ocr', raw[:40]))
                return route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'teks': self.ocr(raw)}))
            if body.get('jenis') == 'ptsaya': return route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'senarai': []}))
            if body.get('jenis') == 'baca' and body.get('api') == 'gambar': return route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'gambar': {}}))
            return route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'senarai': [], 'kelas': [], 'surat': []}))
        page.route('**/rest/v1/rpc/**', supa)
        page.route('**/auth/v1/**', auth)
        def takwim(route):
            self.calls.append(('takwim', route.request.url))
            return route.fulfill(status=200, content_type='application/json', body=json.dumps(self.takwim))
        page.route('**/rest/v1/kk_takwim**', takwim)
        page.route('https://script.google.com/**', gs)
        page.route('https://fonts.googleapis.com/**', lambda r: r.abort())
        page.route('https://fonts.gstatic.com/**', lambda r: r.abort())
        page.route('https://cdn.jsdelivr.net/**', lambda r: r.abort())

def sesi(token, expires_in=3600, refresh='R1'):
    return json.dumps({'access_token': token, 'refresh_token': refresh, 'expires_at': int(time.time()) + expires_in, 'token_type': 'bearer', 'user': {'email': 'x'}})

PASS = [0]; FAIL = [0]
def test(name, fn):
    try: fn(); PASS[0] += 1; print('ok   ' + name)
    except Exception as e: FAIL[0] += 1; print('FAIL ' + name + '\n     ' + str(e)[:int(os.environ.get("PANJANG", 1500))])
def done():
    print('WEB tests: %d passed, %d failed' % (PASS[0], FAIL[0]))
    if FAIL[0]: raise SystemExit(1)
