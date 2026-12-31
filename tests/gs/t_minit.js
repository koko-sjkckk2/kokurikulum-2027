// 会议记录：存 PDF（权限由 Supabase 检查；失败不留文件；旧版移垃圾桶）
const { load, test, done } = require('./harness');
const assert = require('assert');
function baru(o) {
  const log = [], fail = {}; let n = 0;
  const g = load('Laporan.gs', { DriveApp: { getFileById: id => ({ setTrashed: () => log.push('buang ' + id) }), createFolder: () => ({ getId: () => 'ROOT' }), getFolderById: () => ({ isTrashed: () => false }) } });
  g.sub_ = (p, nama) => ({ createFile: b => { log.push('cipta ' + nama + '/' + b.name); return { getId: () => 'BARU', setTrashed: () => log.push('buang BARU') }; } });
  g.kongsi_ = () => log.push('KONGSI');
  g.rpc_ = (fn, a, t) => { assert.strictEqual(fn, 'kk_minit_fail'); assert.strictEqual(t, 'TOK'); if (o.gagal === ++n) throw new Error('Tiada akses'); log.push(a.p_fail ? 'tulis ' + a.p_fail : 'tanya'); return { nama: 'MINIT BADMINTON BIL 1-2027', unit: 'BADMINTON', fail: o.lama || null }; };
  return { g, log };
}
const post = (g, b) => JSON.parse(g.doPost({ postData: { contents: JSON.stringify(Object.assign({ jenis: 'minit', token: 'TOK', id: 1, versi: 2, pdf: Buffer.from('%PDF-1.7 x').toString('base64') }, b)) } }).s);
test('存好 → 写回 → 旧版移垃圾桶；不分享', () => { const { g, log } = baru({ lama: 'LAMA' }); assert.strictEqual(post(g).ok, true); assert.deepStrictEqual(log, ['tanya', 'cipta BADMINTON/MINIT BADMINTON BIL 1-2027.pdf', 'tulis BARU', 'buang LAMA']); });
test('没有权限 → 什么都不存', () => { const { g, log } = baru({ gagal: 1 }); assert.strictEqual(post(g).ok, false); assert.deepStrictEqual(log, []); });
test('中途被重新打开 → 新文件不留', () => { const { g, log } = baru({ gagal: 2, lama: 'LAMA' }); assert.strictEqual(post(g).ok, false); assert.strictEqual(log[log.length - 1], 'buang BARU'); });
test('不是 PDF / 没登入 → 拒绝', () => { const { g, log } = baru({}); assert.strictEqual(post(g, { pdf: 'PHNjcmlwdD4=' }).ok, false); assert.strictEqual(post(g, { token: '' }).ok, false); assert.deepStrictEqual(log, []); });
done();
