// 2026-12-23：家长页首页「课外活动成就」照片改读 Drive 文件夹（放进去就更新；文件名 = 说明「标题 · 内容」）
const { load, test, done } = require('./harness');
const assert = require('assert');
const J = x => JSON.parse(JSON.stringify(x));
function baru(files) {
  let n = 0;
  const g = load('Laporan.gs', { DriveApp: { getFolderById: id => {
    n++; assert.strictEqual(id, '1dx_BoyDZydwjKDvmDdLMHy2K9GtECaHM');
    const l = files.slice();
    return { getFiles: () => ({ hasNext: () => l.length > 0, next: () => { const f = l.shift();
      return { getId: () => f.id, getName: () => f.name, getMimeType: () => f.mime || 'image/jpeg', getDateCreated: () => new Date(f.t || 1), getLastUpdated: () => new Date(9) }; } }) };
  } } });
  g.__n = () => n; return g;
}
const get = (g, q) => JSON.parse(g.doGet({ parameter: q }).s);
const F = [{ id: 'A', name: '篮球 Bola Keranjang · MSSM 全国篮球赛.jpg', t: 1 }, { id: 'B', name: '合唱团 Koir · Genta Suara 第 4 名.JPG', t: 3 },
           { id: 'C', name: '只有标题.png', t: 2 }, { id: 'X', name: '说明.pdf', mime: 'application/pdf', t: 9 }];
test('?api=capai 公开：新放的在前，只算图片，文件名拆成标题 / 内容', () => {
  const r = get(baru(F), { api: 'capai' });
  assert.strictEqual(r.ok, true);
  assert.deepStrictEqual(J(r.gambar.map(x => [x.id, x.tajuk, x.isi])),
    [['B', '合唱团 Koir', 'Genta Suara 第 4 名'], ['C', '只有标题', ''], ['A', '篮球 Bola Keranjang', 'MSSM 全国篮球赛']]);
});
test('缓存：第二次不再开文件夹', () => {
  const g = baru(F); get(g, { api: 'capai' }); get(g, { api: 'capai' }); assert.strictEqual(g.__n(), 1);
});
test('?api=capaiimg 只给文件夹里的图片', () => {
  const g = baru(F); let c = null;
  g.thumb_ = id => { c = id; return { ok: true, data: 'data:image/jpeg;base64,AA' }; };
  assert.strictEqual(get(g, { api: 'capaiimg', id: 'X' }).ok, false);
  assert.strictEqual(get(g, { api: 'capaiimg', id: 'ZZ' }).ok, false); assert.strictEqual(c, null);
  assert.strictEqual(get(g, { api: 'capaiimg', id: 'B' }).ok, true); assert.strictEqual(c, 'B');
});
done();
