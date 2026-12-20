// Task 5：hadir/ 登入 + 认领名字后，若是从 Semak Tugas 来的（?kembali=tugas）就转回 tugas/
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const { test, done } = require('./harness');
const src = fs.readFileSync(__dirname + '/../../hadir/index.html', 'utf8');
const m = src.match(/function kembaliTugas\(\) \{[\s\S]*?\n  \}/);
function jalan(store) {
  const ls = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } };
  const ctx = { localStorage: ls, location: { replace: u => { ctx.ke = u; } } };
  vm.createContext(ctx); vm.runInContext(m[0] + '; hasil = kembaliTugas();', ctx); return ctx;
}
test('hadir/index.html 有 kembaliTugas()', () => assert.ok(m, 'tiada fungsi'));
test('有 kk_kembali=tugas → 转回 ../tugas/ 并清掉', () => { const st = { kk_kembali: 'tugas' }, c = jalan(st); assert.strictEqual(c.hasil, true); assert.strictEqual(c.ke, '../tugas/'); assert.ok(!('kk_kembali' in st)); });
test('没有 → 不转', () => { const c = jalan({}); assert.strictEqual(c.hasil, false); assert.strictEqual(c.ke, undefined); });
test('route() 认领名字之后才转回', () => { const r = src.slice(src.indexOf('async function route()')); const a = r.indexOf('showClaim()'), b = r.indexOf('kembaliTugas()'); assert.ok(a > 0 && b > a, 'urutan'); });
test('网址 ?kembali=tugas 会记下来', () => assert.ok(/qs\.get\('kembali'\) === 'tugas'/.test(src)));
test('审查 3：从 Semak Tugas 来、帐号不是 moe-dl → 认领名字前警告', () => {
  const c = src.slice(src.indexOf('async function showClaim()'), src.indexOf('async function showClaim()') + 3000);
  assert.ok(/dariTugas\(\)/.test(c) && /function dariTugas\(\) \{[^\n]*kk_kembali/.test(src) && /moe-dl\\?\.edu\\?\.my/.test(c), 'showClaim 要检查');
});
done();
