// 2026-12-23 QA 修正：3 只换一张照片、4 大队伍分批重做、8 放锁前先 flush
const { load, test, done } = require('./harness'), assert = require('assert'), fs = require('fs'), path = require('path');
const J = x => JSON.parse(JSON.stringify(x));
function lapor(foto, lama, gagal) {
  let n = 0, simpan, pakai;
  const g = load('Laporan.gs', { DriveApp: { getFileById: id => { if (gagal) throw new Error('x'); return { getBlob: () => id }; } } });
  const F = { createFile: () => { const id = 'BARU' + (++n); return { getId: () => id, getBlob: () => id, getUrl: () => '' }; }, getId: () => 'f', getUrl: () => '' };
  const x = { getId: () => 'x', getUrl: () => '', getBlob: () => ({ getBytes: () => [] }) };
  Object.assign(g, { folders_: () => ({ lap: F, foto: F, opr: F }), kongsi_: () => {}, buang_: () => {}, laporanPdf_: (c, l, b) => { pakai = b; return { setName: () => ({}) }; }, oprJana_: () => ({ pdf: x, png: x }), rpc_: (f, a) => { simpan = a.p_foto; } });
  g.janaIsi_({ foto, kumpulan: 1, tarikh: '2027-01-27' }, {}, { foto: lama }, 'a', 'u', '3');
  return { simpan: J(simpan), pakai: J(pakai) };
}
const P = 'data:image/jpeg;base64,AAAA', L = ['L1', 'L2', 'L3', 'L4'];
test('QA3 只换第 3 张 → 其他三张保留、位置不变', () => { const r = lapor(['', '', P, ''], L); assert.deepStrictEqual(r.simpan, ['L1', 'L2', 'BARU1', 'L4']); assert.deepStrictEqual(r.pakai, r.simpan); });
test('QA3 不换照片 → 四张照旧', () => assert.deepStrictEqual(lapor([], L).simpan, L));
test('QA3 第一次只选成果照 → 放在成果的位置', () => assert.deepStrictEqual(lapor(['', '', P, P], []).simpan, ['', '', 'BARU1', 'BARU2']));
test('QA3 旧照片读不到 → 说清楚哪一张，不静静少掉', () => assert.throws(() => lapor([P, '', '', ''], L, true), /第 2 张/));
test('QA4 80 人分批重做：全部做完、不重复', () => {
  let T = 0; const g = load('Laporan.gs', { Date: class extends Date { static now() { return T; } } });
  const ahli = Array.from({ length: 80 }, (_, i) => ({ no: 'M' + i })), o = {}, buat = [];
  ahli.forEach(m => { if (m.no !== 'M5') o[m.no] = { row: [], pdf: '', d: { masa: '' } }; });
  const sh = { getLastRow: () => 81, getRange: () => ({ getValues: () => ahli.map(m => [m.no]), setValues() {} }) };
  Object.assign(g, { rpc_: () => ({ ahli }), izinData_: () => ({ o, F: { sheet: sh, folder: { createFile: () => ({ getId: () => 'P' }) } } }), sub_: () => ({ getFilesByName: () => ({ hasNext: () => false }) }), buang_: () => {}, izinBaris_: () => [], izinPdf_: (p, m) => { T += 5000; buat.push(m.no); return { getName: () => 'x' }; } });
  let dari = 0, kali = 0; while (dari != null && kali++ < 9) dari = g.izinGuru_({ token: 't', id: 1, buat: 'semula', dari }).seterus;
  assert.strictEqual(buat.length, 79); assert.strictEqual(new Set(buat).size, 79); assert.ok(kali > 1 && kali < 5);
});
test('QA8 先 flush 才放锁；flush 失败也会放锁', () => {
  const g = load('Laporan.gs', {}), log = []; g.SpreadsheetApp.flush = () => log.push('flush');
  g.lepasSheet_({ releaseLock: () => log.push('lepas') }); assert.deepStrictEqual(log, ['flush', 'lepas']);
  g.SpreadsheetApp.flush = () => { throw new Error('x'); }; assert.throws(() => g.lepasSheet_({ releaseLock: () => log.push('lepas') })); assert.strictEqual(log.length, 3);
});
test('QA8 没有写 Sheet 的函数用普通 releaseLock', () => {
  const s = fs.readFileSync(path.join(__dirname, '../../apps-script/Laporan.gs'), 'utf8');
  s.split(/\n(?=function )/).forEach(f => { if (/finally \{ lock\.releaseLock\(\); \}/.test(f)) assert.ok(!/setValues|setValue\(|appendRow/.test(f), f.slice(0, 40)); });
});
done();
