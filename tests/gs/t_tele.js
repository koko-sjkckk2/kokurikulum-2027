// 2026-12-23：Telegram 班群通告（假 Telegram，不连线）
const { load, test, done } = require('./harness');
const { Book, Sheet, supa } = require('./fake');
const assert = require('assert');
const ORANG = { TOK_A: { boleh: true, nama: 'GURU A', email: 'g-1@moe-dl.edu.my', admin: false }, TOK_PK: { boleh: true, nama: 'PK HEM', email: 'g-7@moe-dl.edu.my', admin: true },
  TOK_GPK: { boleh: true, nama: 'CHING ZHI HANG', email: 'g-01010802@moe-dl.edu.my', admin: true } };
const TK = '123456789:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
let uid = 100;
const up = (id, title, status, type) => ({ update_id: ++uid, my_chat_member: { chat: { id, title, type: type || 'supergroup' }, new_chat_member: { status } } });
function baru(tg) {
  const s = supa(ORANG), T = { updates: [], sent: [], del: [], reply: () => null, throwOn: null };
  const jawab = (fn, p) => {
    if (fn === 'getUpdates') return { ok: true, result: T.updates.filter(u => u.update_id >= p.offset).slice(0, 100) };
    const x = T.reply(fn, p, T); if (x) return x;
    if (fn === 'sendMessage') { T.sent.push(p); return { ok: true, result: { message_id: T.sent.length } }; }
    if (fn === 'deleteMessage') { T.del.push(p); return { ok: true, result: true }; }
  };
  const book = Book([Sheet('Kumpulan'), Sheet('Hantar')]);
  const g = load('Laporan.gs', { UrlFetchApp: { fetch: s.UrlFetchApp.fetch, fetchAll: l => { if (T.throwOn && T.throwOn(l)) throw new Error('DNS error: ' + l[0].url);
    return l.map(q => { const d = jawab(q.url.split('/').pop(), JSON.parse(q.payload)); return { getResponseCode: () => 200, getContentText: () => JSON.stringify(d) }; }); } },
    SpreadsheetApp: { openById: () => book } });
  g.__props.TELE_TOKEN = TK; g.__props.TELE_SHEET = 'BOOK';
  book.sheets[0].d = [Array.from(g.TELE_KH)]; book.sheets[1].d = [Array.from(g.TELE_HH)];
  g.T = T; g.book = book; return g;
}
const post = (g, b) => JSON.parse(g.doPost({ postData: { contents: JSON.stringify({ token: 'TOK_GPK', ...b }) } }).s);
const baca = g => post(g, { jenis: 'baca', api: 'tele' });
function siap(g, kelas) {
  kelas.forEach((k, i) => g.T.updates.push(up(-1000 - i, '2027 ' + k + ' 家长群', 'administrator')));
  const d = baca(g); post(g, { jenis: 'telekump', senarai: d.kump.map(k => ({ id: k.id, kelas: k.kelas, sah: true })) }); return d;
}
const N = (id, kelas, bil) => ({ jenis: 'telehantar', id, tajuk: '标题 <b>', isi: '内容 & <i>', url: '', kelas, bil, sasaran: 'x' });

test('只有 GPK KK 可以用（副校长、老师都不行）', () => {
  const g = baru();
  for (const t of ['TOK_A', 'TOK_PK']) for (const b of [{ jenis: 'baca', api: 'tele' }, { jenis: 'telekump' }, N('abcdefgh1', ['3A'], 1), { jenis: 'teleulang' }, { jenis: 'teletarik' }]) assert.match(post(g, { ...b, token: t }).ralat, /GPK/);
  assert.strictEqual(post(g, { jenis: 'baca', api: 'tele', token: undefined }).login, true);
  assert.strictEqual(post(g, { jenis: 'baca', api: 'fbboleh' }).tele, true); assert.strictEqual(post(g, { jenis: 'baca', api: 'fbboleh', token: 'TOK_PK' }).tele, false);
});
test('认班级', () => {
  const g = baru(), t = g.teleTekaKelas_;
  assert.deepStrictEqual(['2027 3A 家长群', '3a', 'Kelas 5 N 2027', '3A 3A', '3A & 3B', 'KK2 parents', '2027A', '国光二校6K家长'].map(x => t(x)), ['3A', '3A', '5N', '3A', '', '', '', '6K']);
});
test('新群要确认才会收到；私人聊天不算；移出再加要重新确认', () => {
  const g = baru(); g.T.updates.push(up(-1, '3A', 'administrator'), up(55, 'x', 'member', 'private'), up(-2, '3B', 'member'));
  let d = baca(g); assert.deepStrictEqual(d.kump.map(k => [k.kelas, k.status, k.sah]), [['3A', 'admin', false], ['3B', 'ahli', false]]);
  assert.match(post(g, N('abcdefgh1', ['3A', '3B'], 2)).ralat, /没有连接/);
  assert.strictEqual(post(g, { jenis: 'telekump', senarai: [{ id: '-1', kelas: '3A', sah: true }] }).ok, true);
  assert.match(post(g, { jenis: 'telekump', senarai: [{ id: '-2', kelas: '', sah: true }] }).ralat, /班级/);
  g.T.updates.push(up(-1, '3A', 'kicked'), up(-1, '3A', 'member')); d = baca(g);
  assert.strictEqual(d.kump.length, 2); assert.strictEqual(d.kump[0].sah, false);
});
test('发送：只到选的班、HTML 逃逸、链接变按钮、同一 ID 不重复发', () => {
  const g = baru(); siap(g, ['3A', '3B', '4A']);
  const r = post(g, { ...N('abcdefgh1', ['3A', '3B', '5A'], 2), url: 'https://x.my/a?b=1' });
  assert.strictEqual(r.ok, true, r.ralat); assert.strictEqual(r.rekod.ok, 2); assert.strictEqual(r.rekod.status, 'siap');
  assert.deepStrictEqual(g.T.sent.map(m => m.chat_id), ['-1000', '-1001']);
  assert.strictEqual(g.T.sent[0].text, '<b>📢 标题 &lt;b&gt;</b>\n\n内容 &amp; &lt;i&gt;'); assert.strictEqual(g.T.sent[0].reply_markup.inline_keyboard[0][0].url, 'https://x.my/a?b=1');
  assert.match(post(g, N('abcdefgh1', ['3A', '3B'], 2)).ralat, /已经发送/); assert.strictEqual(g.T.sent.length, 2);
  assert.match(post(g, N('abcdefgh2', ['3A'], 5)).ralat, /变动/);
  assert.match(post(g, { ...N('abcdefgh3', ['3A'], 1), url: 'javascript:alert(1)' }).ralat, /链接/);
  assert.match(post(g, { ...N('abcdefgh3', ['3A'], 1), isi: ' ' }).ralat, /标题和内容/);
});
test('72 班全发一次；429 会等一下再发，不会重复', () => {
  const g = baru(), K = []; '123456'.split('').forEach(t => 'ABCDEFGHIJKL'.split('').forEach(h => K.push(t + h)));
  siap(g, K); let n = 0;
  g.T.reply = (fn) => fn === 'sendMessage' && ++n === 25 ? { ok: false, error_code: 429, description: 'Too Many Requests', parameters: { retry_after: 3 } } : null;
  const r = post(g, N('abcdefgh1', K, 72)); assert.strictEqual(r.rekod.ok, 72);
  assert.strictEqual(new Set(g.T.sent.map(m => m.chat_id)).size, 72); assert.strictEqual(g.T.sent.length, 72);
});
test('不是管理员 → 失败有原因；重发只发失败的', () => {
  const g = baru(); siap(g, ['3A', '3B']); let rosak = true;
  g.T.reply = (fn, p) => fn === 'sendMessage' && rosak && p.chat_id === '-1001' ? { ok: false, error_code: 400, description: 'Bad Request: not enough rights to send text messages to the chat' } : null;
  const r = post(g, N('abcdefgh1', ['3A', '3B'], 2)).rekod; assert.strictEqual(r.ok, 1); assert.deepStrictEqual(r.gagal.map(x => x.k), ['3B']);
  rosak = false; const q = post(g, { jenis: 'teleulang', id: 'abcdefgh1' }).rekod; assert.strictEqual(q.ok, 2);
  assert.deepStrictEqual(g.T.sent.map(m => m.chat_id), ['-1000', '-1001']);
});
test('网络中断 → 不确定，不自动重发；token 不外泄', () => {
  const g = baru(); siap(g, ['3A']); g.T.throwOn = l => /sendMessage/.test(l[0].url);
  const r = post(g, N('abcdefgh1', ['3A'], 1)); assert.deepStrictEqual(r.rekod.takPasti, ['3A']);
  g.T.throwOn = null; post(g, { jenis: 'teleulang', id: 'abcdefgh1' }); assert.strictEqual(g.T.sent.length, 0);
  g.T.throwOn = () => true; assert.ok(!(JSON.stringify([r, baca(g), g.book.sheets.map(s => s.d)])).includes('AAAAAAAA'));
});
test('群升级（chat id 改变）→ 自动改 id 再发', () => {
  const g = baru(); siap(g, ['3A']);
  g.T.reply = (fn, p) => fn === 'sendMessage' && p.chat_id === '-1000' ? { ok: false, error_code: 400, description: 'upgraded', parameters: { migrate_to_chat_id: -100999 } } : null;
  assert.strictEqual(post(g, N('abcdefgh1', ['3A'], 1)).rekod.ok, 1); assert.strictEqual(g.T.sent[0].chat_id, '-100999'); assert.strictEqual(g.book.sheets[0].d[1][0], '-100999');
});
test('收回：48 小时内可以；过了不行；处理中不能再按', () => {
  const g = baru(); siap(g, ['3A', '3B']); post(g, N('abcdefgh1', ['3A', '3B'], 2));
  g.__cache.put('tele_abcdefgh1', '1'); assert.match(post(g, { jenis: 'teletarik', id: 'abcdefgh1' }).ralat, /处理中/); g.__cache.remove('tele_abcdefgh1');
  const r = post(g, { jenis: 'teletarik', id: 'abcdefgh1' }).rekod; assert.strictEqual(r.status, 'ditarik'); assert.strictEqual(g.T.del.length, 2); assert.strictEqual(r.ms > 0, true);
  g.book.sheets[1].d[1][10] = String(Date.now() - 49 * 3600e3); assert.match(post(g, { jenis: 'teletarik', id: 'abcdefgh1' }).ralat, /48/);
});
test('没放 token → 清楚说明', () => { const g = baru(); delete g.__props.TELE_TOKEN; assert.match(baca(g).ralatTele, /TELE_TOKEN/); });
done();
