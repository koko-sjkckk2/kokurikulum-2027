// 2026-12-23：家长页「通告」—— Apps Script 公开读取 Sheet「通告 PENGUMUMAN（家长页）」
const { load, test, done } = require('./harness');
const { Sheet, Book } = require('./fake');
const assert = require('assert');
const J = x => JSON.parse(JSON.stringify(x));
const H = ['显示在家长页', '日期', '标题', '内容', '链接（可空）', '按钮文字（可空）', '截止日期', '置顶'];
function baru(rows) {
  const book = Book([Sheet('通告', [H].concat(rows))]); let n = 0;
  const g = load('Laporan.gs', { SpreadsheetApp: { openById: id => { n++; assert.strictEqual(id, '153w9e5EmSo_zUBbrEn7_57HbPUFSYOQ8lu21XOmGHaY'); return book; } } });
  g.__n = () => n; return g;
}
const get = (g, q) => JSON.parse(g.doGet({ parameter: q }).s);
test('?api=notis 公开：只给「显示=是」、没过截止日期的；置顶在前，其他新到旧', () => {
  const r = get(baru([
    ['是', '2027-01-04', '旧的', 'A', '', '', '', '否'],
    ['否', '2027-01-09', '还没要发', 'B', '', '', '', '否'],
    ['是', '2027-01-10', '新的', 'C\n第二行', 'https://forms.gle/x', '填表格', '2099-12-31', ''],
    ['是', '2020-01-01', '过期', 'D', '', '', '2020-01-02', '否'],
    ['是', '2027-01-01', '置顶的', 'E', '', '', '', '是'],
    ['', '', '', '', '', '', '', ''],
    ['是', '12/1/2027', '斜线日期', 'F', 'javascript:alert(1)', '', '', '否']]), { api: 'notis' });
  assert.strictEqual(r.ok, true);
  assert.deepStrictEqual(J(r.notis.map(n => n.tajuk)), ['置顶的', '斜线日期', '新的', '旧的']);
  const c = r.notis.find(n => n.tajuk === '新的');
  assert.deepStrictEqual(J(c), { tarikh: '2027-01-10', tajuk: '新的', isi: 'C\n第二行', pautan: 'https://forms.gle/x', label: '填表格', pin: false });
  assert.strictEqual(r.notis.find(n => n.tajuk === '斜线日期').tarikh, '2027-01-12', 'D/M/YYYY 转成 YYYY-MM-DD');
  assert.strictEqual(r.notis.find(n => n.tajuk === '斜线日期').pautan, '', '只收 http(s) 链接');
  assert.strictEqual(r.notis[0].pin, true);
});
test('缓存：第二次不再开 Sheet', () => {
  const g = baru([['是', '2027-01-04', 'X', 'Y', '', '', '', '否']]);
  get(g, { api: 'notis' }); get(g, { api: 'notis' }); assert.strictEqual(g.__n(), 1);
});
done();
