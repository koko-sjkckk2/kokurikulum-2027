// AJK 学生委任信的日期：运动、学会 27/1/2027；制服团体 17/2/2027
const { load, test, done } = require('./harness');
const assert = require('assert');
const g = load('Laporan.gs');
const MODEL = 'TARIKH: 28 JANUARI 2026 ... mulai 1 Februari 2026 hingga 31 Disember 2026';
const isi = (jenis, kat, teks) => g.suratGanti_(jenis, kat).reduce((t, x) => t.replace(new RegExp(x[0], 'g'), x[1]), teks || MODEL);
test('运动、学会：27/1–31/12/2027', () => ['运动与球类', '学会'].forEach(k =>
  assert.strictEqual(isi('ajk', k), 'TARIKH: 27 JANUARI 2027 ... mulai 27 Januari 2027 hingga 31 Disember 2027')));
test('制服团体：17/2–31/12/2027', () =>
  assert.strictEqual(isi('ajk', '制服团体'), 'TARIKH: 17 FEBRUARI 2027 ... mulai 17 Februari 2027 hingga 31 Disember 2027'));
test('KAT_BM 有这个领域名（和资料库一样）', () => assert.strictEqual(g.KAT_BM['制服团体'], 'BADAN BERUNIFORM'));
test('老师委任信、成立信日期不变', () => {
  assert.strictEqual(isi('guru', '制服团体', '19 JANUARI 2026'), '4 JANUARI 2027');
  assert.strictEqual(isi('penubuhan', '制服团体', '20 Februari 2025'), '13 Januari 2027');
});
test('janaAjk_ 把领域传给信', () => assert.match(String(g.janaAjk_), /suratPdf_\('ajk', senarai, namaS, c\.kat\)/));
done();
