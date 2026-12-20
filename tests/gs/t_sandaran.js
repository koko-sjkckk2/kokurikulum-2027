// Task 8：每周备份（Apps Script 部分）
const { load, test, done } = require('./harness');
const { Folder } = require('./fake');
const assert = require('assert'), crypto = require('crypto');
function baru(jawab) {
  const panggil = [], pencetus = [];
  const g = load('Laporan.gs', {
    UrlFetchApp: { fetch: (url, o) => { panggil.push({ url, o }); return jawab(url, o); } },
    ScriptApp: { getProjectTriggers: () => pencetus.map(h => ({ getHandlerFunction: () => h })),
      newTrigger: h => { const b = { timeBased: () => b, everyWeeks: () => b, onWeekDay: () => b, atHour: () => b, create: () => pencetus.push(h) }; return b; },
      WeekDay: { SUNDAY: 'SUNDAY' } }
  });
  const f = Folder('SANDARAN'); g.sandaranFolder_ = () => f;
  return { g, f, panggil, pencetus };
}
const ok = body => () => ({ getResponseCode: () => 200, getContentText: () => JSON.stringify(body) });
test('sandaranSediakan：建钥匙 + 星期日触发器，传回 SHA-256', () => {
  const x = baru(ok({})); const h = x.g.sandaranSediakan();
  const k = x.g.__props.SANDARAN_KUNCI; assert.ok(k && k.length >= 32, 'kunci');
  assert.strictEqual(h, crypto.createHash('sha256').update(k).digest('hex'));
  assert.deepStrictEqual(x.pencetus, ['sandaranMingguan']);
});
test('sandaranSediakan 再跑：不换钥匙、不重复触发器', () => {
  const x = baru(ok({})); x.g.sandaranSediakan(); const k = x.g.__props.SANDARAN_KUNCI; x.g.sandaranSediakan();
  assert.strictEqual(x.g.__props.SANDARAN_KUNCI, k); assert.strictEqual(x.pencetus.length, 1);
});
test('sandaranMingguan：用钥匙取资料，存成 sandaran_日期.json', () => {
  const x = baru(ok({ masa: '2027-01-03 22:00', jadual: { students: [{ no: '1' }] } }));
  x.g.__props.SANDARAN_KUNCI = 'K1'; x.g.sandaranMingguan();
  assert.strictEqual(JSON.parse(x.panggil[0].o.payload).p_kunci, 'K1'); assert.ok(x.panggil[0].url.endsWith('/rpc/kk_sandaran'));
  assert.strictEqual(x.f.files.length, 1); assert.match(x.f.files[0].blob.name, /^sandaran_\d{4}-\d{2}-\d{2}\.json$/);
  assert.match(String(x.f.files[0].blob.data), /"students"/);
});
test('sandaranMingguan 没钥匙 → 报错', () => { assert.throws(() => baru(ok({})).g.sandaranMingguan(), /SANDARAN_KUNCI|sandaranSediakan/); });
done();
