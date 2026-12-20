// Task 4：Semak Tugas Kokurikulum 2027（Apps Script）?api=data 要登入
const { load, test, done } = require('./harness');
const { supa } = require('./fake');
const assert = require('assert');
const ORANG = { TOK_MOE: { boleh: true, nama: 'GURU A', email: 'g-1@moe-dl.edu.my' }, TOK_GMAIL: { boleh: false, sebab: 'bukan_moe' } };
function baru() {
  const s = supa(ORANG);
  const g = load('SemakTugas.gs', { UrlFetchApp: s.UrlFetchApp,
    HtmlService: { createHtmlOutput: h => ({ h, setTitle() { return this; }, addMetaTag() { return this; } }), createHtmlOutputFromFile: () => ({ OLD: 1, setTitle() { return this; }, addMetaTag() { return this; }, setXFrameOptionsMode() { return this; } }), XFrameOptionsMode: {} } });
  g.getData_ = () => ({ guru: [{ nama: 'GURU A' }] });
  return g;
}
const out = r => JSON.parse(r.s);
test('GET ?api=data 没登入 → 要登入', () => { const r = out(baru().doGet({ parameter: { api: 'data' } })); assert.strictEqual(r.ok, false); assert.strictEqual(r.login, true); });
test('GET 没参数不再给旧网页（旧网页可用 google.script.run 读资料）', () => { const r = baru().doGet({ parameter: {} }); assert.ok(!r.OLD); });
test('getData 不再是公开函数（google.script.run 叫不到）', () => { assert.strictEqual(typeof baru().getData, 'undefined'); assert.strictEqual(typeof baru().getGambar, 'undefined'); });
test('POST data 没 token → 要登入', () => { const r = out(baru().doPost({ postData: { contents: JSON.stringify({ api: 'data' }) } })); assert.strictEqual(r.login, true); });
test('POST data 个人 Gmail → 拒绝', () => { const r = out(baru().doPost({ postData: { contents: JSON.stringify({ api: 'data', token: 'TOK_GMAIL' }) } })); assert.strictEqual(r.ok, false); assert.match(r.ralat, /MOE/); });
test('POST data moe-dl 老师 → 资料', () => { const r = out(baru().doPost({ postData: { contents: JSON.stringify({ api: 'data', token: 'TOK_MOE' }) } })); assert.strictEqual(r.guru[0].nama, 'GURU A'); });
test('审查 4：Supabase 503 → 一般错误，不是「要登入」', () => { const r = out(baru().doPost({ postData: { contents: JSON.stringify({ api: 'data', token: 'TOK_500' }) } })); assert.strictEqual(r.ok, false); assert.ok(!r.login, JSON.stringify(r)); });
done();
