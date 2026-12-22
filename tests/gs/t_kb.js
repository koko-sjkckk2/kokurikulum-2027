// 2026-12-22：家长页「才艺班」分页 —— Apps Script 公开读取 Sheet「才艺班招生资料 2027（家长页）」+ 海报文件夹
const { load, test, done } = require('./harness');
const { Sheet, Book } = require('./fake');
const assert = require('assert');
const J = x => JSON.parse(JSON.stringify(x));
const H = ['时段','星期','时间','才艺班','Kelas Bakat','教练/导师','联络电话','费用','报名链接','WhatsApp 报名','其他链接','备注','状态','海报文件名'];
function baru(rows, notis, files) {
  const book = Book([Sheet('才艺班', [H].concat(rows)), Sheet('通知', [['标题','内容']].concat(notis || []))]);
  let opened = 0;
  const g = load('Laporan.gs', {
    SpreadsheetApp: { openById: id => { opened++; assert.strictEqual(id, '1GHW1Qs4qdRTFXWk-VP_RgGGfjIoGAxYdDo0TkRQ7Zqk'); return book; } },
    DriveApp: { getFolderById: id => {
      assert.strictEqual(id, '1vdpkdmQRSMlJMNhMt5Zy7STKXvu3Hk8U');
      const l = (files || []).slice();
      return { getFiles: () => ({ hasNext: () => l.length > 0, next: () => { const f = l.shift();
        return { getId: () => f.id, getName: () => f.name, getMimeType: () => f.mime || 'image/jpeg', getLastUpdated: () => new Date(1) }; } }) };
    } }
  });
  g.__opened = () => opened;
  return g;
}
const get = (g, q) => JSON.parse(g.doGet({ parameter: q }).s);
const P = '下午班 (1–2年级)', A = '上午班 (3–6年级)';
const ROW = (s, h, zh, o) => Object.assign([s, h, '10.15am – 12.00pm', zh, 'BM ' + zh, '教练', '012-3456789', 'RM50', 'https://forms.gle/x', '', '', '', '开放', zh], o || {});

test('?api=kb 公开，不用登入；回传每一班', () => {
  const g = baru([ROW(P, '星期一', '叠杯班'), ROW(A, '星期三', '武术')]);
  const r = get(g, { api: 'kb' });
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.kelas.length, 2);
  const k = r.kelas[0];
  assert.deepStrictEqual(J({ sesi: k.sesi, hari: k.hari, zh: k.zh, bm: k.bm, guru: k.guru, tel: k.tel, yuran: k.yuran, pautan: k.pautan, status: k.status }),
    { sesi: 'petang', hari: '星期一', zh: '叠杯班', bm: 'BM 叠杯班', guru: '教练', tel: '012-3456789', yuran: 'RM50', pautan: 'https://forms.gle/x', status: '开放' });
  assert.strictEqual(r.kelas[1].sesi, 'pagi');
});
test('状态「停办」的不传回；空行不传回', () => {
  const g = baru([ROW(P, '星期一', '叠杯班', { 12: '停办' }), ['', '', '', '', '', '', '', '', '', '', '', '', '', ''], ROW(P, '星期二', '扯铃', { 12: '满额' })]);
  const r = get(g, { api: 'kb' });
  assert.deepStrictEqual(J(r.kelas.map(k => k.zh + ':' + k.status)), ['扯铃:满额']);
});
test('通知分页：显示在家长页 = 是/否；其他行是通知', () => {
  let r = get(baru([ROW(P, '星期一', '叠杯班')], [['显示在家长页', '否'], ['费用', '开课当天交'], ['', '']]), { api: 'kb' });
  assert.strictEqual(r.tunjuk, false);
  assert.deepStrictEqual(J(r.notis), [{ tajuk: '费用', isi: '开课当天交' }]);
  r = get(baru([ROW(P, '星期一', '叠杯班')], [['显示在家长页', '是']]), { api: 'kb' });
  assert.strictEqual(r.tunjuk, true);
});
test('海报：文件名 = 海报文件名（不管扩展名），也认「名字 2」这种多张；不是图片的不算', () => {
  const g = baru([ROW(P, '星期一', '叠杯班'), ROW(P, '星期二', '扯铃', { 13: '' })],
    [], [{ id: 'A1', name: '叠杯班.jpg' }, { id: 'A2', name: '叠杯班 2.png' }, { id: 'B1', name: '扯铃.JPG' }, { id: 'X', name: '叠杯班.pdf', mime: 'application/pdf' }, { id: 'Y', name: '叠杯班长.jpg' }]);
  const r = get(g, { api: 'kb' });
  assert.deepStrictEqual(J(r.kelas[0].poster), ['A1', 'A2']);
  assert.deepStrictEqual(J(r.kelas[1].poster), ['B1'], '海报文件名空白就用才艺班名字');
});
test('缓存：第二次不再开 Sheet', () => {
  const g = baru([ROW(P, '星期一', '叠杯班')]);
  get(g, { api: 'kb' }); get(g, { api: 'kb' });
  assert.strictEqual(g.__opened(), 1);
});
test('?api=kbposter 只给海报文件夹里的图片', () => {
  const g = baru([ROW(P, '星期一', '叠杯班')], [], [{ id: 'A1', name: '叠杯班.jpg' }]);
  let thumbCalled = null;
  g.thumb_ = (id, v) => { thumbCalled = id; return { ok: true, data: 'data:image/jpeg;base64,AAAA' }; };
  let r = get(g, { api: 'kbposter', id: 'NOTHERE' });
  assert.strictEqual(r.ok, false); assert.strictEqual(thumbCalled, null);
  r = get(g, { api: 'kbposter', id: 'A1' });
  assert.strictEqual(r.ok, true); assert.strictEqual(thumbCalled, 'A1');
});
done();
