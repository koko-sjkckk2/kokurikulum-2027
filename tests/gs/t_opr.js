// 2026-12-22：家长页「本周活动 OPR」—— Apps Script 公开列出 Drive「11 OPR / M? / 领域 / 团体 /」里的 OPR 图片
const { load, test, done } = require('./harness');
const assert = require('assert');
const J = x => JSON.parse(JSON.stringify(x));
// 假 Drive：树 = { 名字: 子树 } ；文件 = { f: [名字, mime] }
function folder(name, tree, idmap) {
  const subs = Object.keys(tree).filter(k => k !== '_f').map(k => folder(k, tree[k], idmap));
  const files = (tree._f || []).map(([n, mime]) => { const id = 'F:' + n; idmap[id] = 1; return { getId: () => id, getName: () => n, getMimeType: () => mime || 'image/png', getLastUpdated: () => new Date(5) }; });
  const it = l => { l = l.slice(); return { hasNext: () => l.length > 0, next: () => l.shift() }; };
  return { getName: () => name, getId: () => 'D:' + name, isTrashed: () => false, getFolders: () => it(subs), getFiles: () => it(files),
           getFoldersByName: n => it(subs.filter(s => s.getName() === n)) };
}
function baru(tree, opt) {
  const idmap = {}, root = folder('ROOT', tree, idmap); let walked = 0;
  const g = load('Laporan.gs', { DriveApp: { getFolderById: id => { walked++; assert.strictEqual(id, 'ROOTID'); return root; },
    getRootFolder: () => { throw new Error('jangan cipta folder'); } } });
  if (!(opt && opt.tiadaRoot)) g.__props.ROOT = 'ROOTID';
  g.__walked = () => walked;
  return g;
}
const get = (g, q) => JSON.parse(g.doGet({ parameter: q }).s);
const png = n => [n + '.png', 'image/png'];
const TREE = { '11 OPR': {
  M2: { 'BADAN BERUNIFORM': { 'BULAN SABIT MERAH': { _f: [png('OPR_M2_2027-01-13_BULAN SABIT MERAH_TAHUN 3'), ['OPR_M2_2027-01-13_BULAN SABIT MERAH_TAHUN 3.pdf', 'application/pdf']] } } },
  M3: { 'BADAN BERUNIFORM': { 'PENGAKAP': { _f: [png('OPR_M3_2027-01-20_PENGAKAP_TAHUN 4')] } },
        'SUKAN & PERMAINAN': { 'BOLA KERANJANG': { _f: [png('OPR_M3_2027-01-20_BOLA KERANJANG_TAHUN 3-4')] } },
        'KELAB & PERSATUAN': { 'STEM': { _f: [png('OPR_M3_2027-01-20_STEM_TAHUN 5')] } } },
  'TANPA MINGGU': { 'BADAN BERUNIFORM': { 'PENGAKAP': { _f: [png('OPR_M-_2026-12-16_PENGAKAP_TAHUN 4')] } } },
  M10: {}
} };

test('?api=opr 公开：默认最新一个有 OPR 的星期，只给 PNG，不算 TANPA MINGGU', () => {
  const r = get(baru(TREE), { api: 'opr' });
  assert.strictEqual(r.ok, true);
  assert.deepStrictEqual(J(r.minggu), [{ m: 'M3', tarikh: '2027-01-20', n: 3 }, { m: 'M2', tarikh: '2027-01-13', n: 1 }], '新到旧；空的 M10 不列');
  assert.strictEqual(r.pilih, 'M3');
  assert.deepStrictEqual(J(r.opr.map(o => [o.kat, o.unit, o.tahun])),
    [['制服团体', 'PENGAKAP', '4'], ['学会', 'STEM', '5'], ['运动与球类', 'BOLA KERANJANG', '3-4']], '按领域排（制服 → 学会 → 运动）');
  assert.ok(r.opr[0].id && !('url' in r.opr[0]), '只给 id，不给 Drive 链接');
});
test('?api=opr&m=M2 看以前的星期；乱写的 m 回最新', () => {
  const g = baru(TREE);
  let r = get(g, { api: 'opr', m: 'M2' });
  assert.strictEqual(r.pilih, 'M2'); assert.deepStrictEqual(J(r.opr.map(o => o.unit)), ['BULAN SABIT MERAH']);
  r = get(g, { api: 'opr', m: '../x' });
  assert.strictEqual(r.pilih, 'M3');
});
test('还没有任何 OPR → minggu 空', () => {
  const r = get(baru({ '11 OPR': {} }), { api: 'opr' });
  assert.strictEqual(r.ok, true); assert.deepStrictEqual(J(r.minggu), []); assert.deepStrictEqual(J(r.opr), []);
  const r2 = get(baru({}, { tiadaRoot: true }), { api: 'opr' });
  assert.strictEqual(r2.ok, true); assert.deepStrictEqual(J(r2.minggu), [], '没有系统文件夹也不建');
});
test('缓存：两分钟内第二次不再走 Drive', () => {
  const g = baru(TREE); get(g, { api: 'opr' }); const n = g.__walked(); get(g, { api: 'opr', m: 'M2' });
  assert.strictEqual(g.__walked(), n);
});
test('?api=oprimg 只给 11 OPR 里的图片', () => {
  const g = baru(TREE); let called = null;
  g.thumb_ = (id, v) => { called = id; return { ok: true, data: 'data:image/png;base64,AA' }; };
  let r = get(g, { api: 'oprimg', id: 'F:lain.png' });
  assert.strictEqual(r.ok, false); assert.strictEqual(called, null);
  r = get(g, { api: 'oprimg', id: 'F:OPR_M-_2026-12-16_PENGAKAP_TAHUN 4.png' });
  assert.strictEqual(r.ok, false, 'TANPA MINGGU 的不给');
  r = get(g, { api: 'oprimg', id: 'F:OPR_M2_2027-01-13_BULAN SABIT MERAH_TAHUN 3.png' });
  assert.strictEqual(r.ok, true); assert.strictEqual(called, 'F:OPR_M2_2027-01-13_BULAN SABIT MERAH_TAHUN 3.png');
});
done();
