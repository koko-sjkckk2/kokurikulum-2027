// 2026-12-22：家长同意书提交 —— Apps Script 用凭证 + 孩子 IC 核对（kk_pasukan_sah），不再用学号/名字
const { load, test, done } = require('./harness');
const assert = require('assert');
function baru(sah) {
  const g = load('Laporan.gs', {});
  g.__calls = [];
  g.rpcAnon_ = (fn, a) => {
    g.__calls.push([fn, a]);
    if (fn === 'kk_pasukan_awam') return { ok: true, id: 1, nama: 'UJI', tutup: false };
    if (fn === 'kk_pasukan_sah') return sah(a);
    if (fn === 'kk_pasukan_cari') throw new Error('不应再用旧的 kk_pasukan_cari');
    return null;
  };
  g.izinFolder_ = () => { throw new Error('SAMPAI'); };   // 核对通过后才会走到这里
  return g;
}
const body = x => Object.assign({ jenis: 'izin', kod: 'KODUJI-12345', no: '91001', tanda: 'ab'.repeat(16), mic: '150101-01-1111',
  nama: 'IBU', ic: '800101-01-1234', alamat1: 'JALAN 1', tel: '0123456789', ada: false, tetanus: 'Ya', akuan: true,
  tt: 'data:image/png;base64,' + Buffer.alloc(10).toString('base64'), k: [] }, x || {});
const post = (g, b) => JSON.parse(g.doPost({ postData: { contents: JSON.stringify(b) } }).s);
const OK = () => ({ ok: true, murid: { no: '91001', nama: 'ANAK SATU', zh: '', kelas: '4B', j: 'L' } });

test('凭证 + IC 对 → 通过核对', () => {
  const g = baru(OK); const r = post(g, body());
  assert.match(String(r.ralat), /SAMPAI/);
  const c = g.__calls.find(x => x[0] === 'kk_pasukan_sah');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(c[1])), { p_kod: 'KODUJI-12345', p_no: '91001', p_tanda: 'ab'.repeat(16), p_mic: '150101-01-1111' });
});
test('凭证或 IC 不对 → 找不到学生，不存任何东西', () => {
  const g = baru(() => ({ ok: false })); const r = post(g, body());
  assert.strictEqual(r.ok, false); assert.match(r.ralat, /tidak dijumpai|找不到/i); assert.doesNotMatch(r.ralat, /SAMPAI/);
});
test('回来的学号和提交的不一样 → 拒绝', () => {
  const g = baru(() => ({ ok: true, murid: { no: '99999', nama: 'X', kelas: '1A' } }));
  assert.doesNotMatch(String(post(g, body()).ralat), /SAMPAI/);
});
test('没有凭证 → 拒绝', () => {
  const g = baru(OK); const r = post(g, body({ tanda: '' }));
  assert.strictEqual(r.ok, false); assert.doesNotMatch(String(r.ralat), /SAMPAI/);
});
done();
