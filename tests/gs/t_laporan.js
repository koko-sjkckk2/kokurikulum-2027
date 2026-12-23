// Task 3：KK 2027 Laporan — Semak Tugas 读取 / 提交要登入 + 文件检查
const { load, test, done } = require('./harness');
const { Sheet, Book, Folder, supa } = require('./fake');
const assert = require('assert');

const ORANG = {
  TOK_MOE: { boleh: true, nama: 'GURU A', email: 'g-1@moe-dl.edu.my', admin: false },
  TOK_B: { boleh: true, nama: 'GURU B', email: 'g-2@moe-dl.edu.my', admin: false },
  TOK_ADM: { boleh: true, nama: 'GPK', email: 'g-9@moe-dl.edu.my', admin: true },
  TOK_GMAIL: { boleh: false, nama: 'GURU C', email: 'c@gmail.com', admin: false, sebab: 'bukan_moe' }
};
function baru() {
  const s = supa(ORANG);
  const g = load('Laporan.gs', { UrlFetchApp: s.UrlFetchApp,
    DriveApp: { getFileById: () => ({ setTrashed() {}, getParents: () => ({ hasNext: () => false }) }) } });
  const sh = Sheet('Pertandingan'), book = Book([sh]), root = Folder('ROOT');
  g.ptSheet_ = () => sh; g.ptRoot_ = () => root; g.sub_ = (p, n) => p.createFolder(n);
  g.bakatKelas_ = k => ({ ok: true, bakat: k || 'senarai' });
  g.izinStatus_ = () => ({ ok: true, izin: 1 });
  g.__sh = sh; g.__book = book; g.__supa = s;
  return g;
}
const post = (g, b) => JSON.parse(g.doPost({ postData: { contents: JSON.stringify(b) } }).s);
const get = (g, p) => JSON.parse(g.doGet({ parameter: p }).s);
const img = (n, mime) => ({ data: 'data:' + (mime || 'image/jpeg') + ';base64,' + Buffer.alloc(n).toString('base64') });
const ptBody = (tok, sijil) => ({ jenis: 'pt', token: tok, pertandingan: 'KEJOHANAN UJI', tarikh: '2027-01-05', peringkat: 'Daerah 县级赛',
  jenisP: 'Individu', diiktiraf: 'Ya', murid: [{ nama: 'MURID SATU', kelas: '4A', pencapaian: 'Johan 冠军' }], sijil: sijil || [img(1000)] });

test('GET bakat / pt / surat / gambar 没登入 → 要登入', () => {
  const g = baru();
  ['bakat', 'pt', 'surat', 'gambar'].forEach(a => { const r = get(g, { api: a }); assert.strictEqual(r.ok, false, a); assert.strictEqual(r.login, true, a); });
});
test('GET izin（家长同意书）照旧公开', () => { assert.strictEqual(get(baru(), { api: 'izin', kod: 'x', no: '1' }).izin, 1); });
test('POST baca 没 token → 报错', () => { const r = post(baru(), { jenis: 'baca', api: 'bakat' }); assert.strictEqual(r.ok, false); assert.strictEqual(r.login, true); });
test('POST baca 个人 Gmail 老师 → 报错 bukan_moe', () => { const r = post(baru(), { jenis: 'baca', api: 'bakat', token: 'TOK_GMAIL' }); assert.strictEqual(r.ok, false); assert.match(r.ralat, /MOE/i); });
test('POST baca moe-dl 老师 → 资料', () => { assert.strictEqual(post(baru(), { jenis: 'baca', api: 'bakat', kelas: 'WUSHU', token: 'TOK_MOE' }).bakat, 'WUSHU'); });
test('tugasBoleh_ 同一 token 5 分钟内只问 Supabase 一次', () => {
  const g = baru(); post(g, { jenis: 'baca', api: 'bakat', token: 'TOK_MOE' }); post(g, { jenis: 'baca', api: 'bakat', token: 'TOK_MOE' });
  assert.strictEqual(g.__supa.calls.filter(c => c === 'kk_saya_tugas').length, 1);
});
test('pt 没 token → 报错', () => { assert.strictEqual(post(baru(), ptBody(null)).login, true); });
test('pt 登入老师提交：Diisi oleh = 登入名字，第 20 栏 = email', () => {
  const g = baru(), r = post(g, ptBody('TOK_MOE'));
  assert.strictEqual(r.ok, true, r.ralat); const row = g.__sh.d[1];
  assert.strictEqual(row[15], 'GURU A'); assert.strictEqual(row[19], 'g-1@moe-dl.edu.my'); assert.strictEqual(row[18].length, 64);
});
test('pt 每位学生可填自己的项目（没填用比赛项目）', () => {
  const g = baru(), b = ptBody('TOK_MOE'); b.acara = 'SEMUA';
  b.murid = [{ nama: 'MURID SATU', kelas: '4A', pencapaian: 'Johan 冠军', acara: '100 METER' }, { nama: 'MURID DUA', kelas: '5B', pencapaian: 'Naib Johan 亚军' }];
  assert.strictEqual(post(g, b).ok, true);
  assert.strictEqual(g.__sh.d[1][8], '100 METER'); assert.strictEqual(g.__sh.d[2][8], 'SEMUA');
});
test('pt 拒绝 GIF', () => { const r = post(baru(), ptBody('TOK_MOE', [img(100, 'image/gif')])); assert.strictEqual(r.ok, false); assert.match(r.ralat, /JPG|PDF/); });
test('pt 拒绝超过 5 MB 的文件', () => { const r = post(baru(), ptBody('TOK_MOE', [img(5 * 1024 * 1024 + 1)])); assert.strictEqual(r.ok, false); assert.match(r.ralat, /5 MB/); });
test('pt 30 张证书可以', () => { const a = []; for (let i = 0; i < 30; i++) a.push(img(1000)); assert.strictEqual(post(baru(), ptBody('TOK_MOE', a)).ok, true); });
test('pt 31 张证书拒绝（不建文件）', () => {
  const g = baru(), a = []; for (let i = 0; i < 31; i++) a.push(img(1000));
  const r = post(g, ptBody('TOK_MOE', a)); assert.strictEqual(r.ok, false); assert.strictEqual(g.__sh.d.length, 0);
});
test('pt 教师成绩：Diisi oleh = 登入名字，第 15 栏 = email', () => {
  const g = baru(), r = post(g, { jenis: 'pt', rekod: 'guru', token: 'TOK_MOE', kategori: 'Pertandingan 参赛得奖', pertandingan: 'X', tarikh: '2027-01-05',
    peringkat: 'Daerah 县级赛', siapa: 'GURU A', pencapaian: 'Johan', diiktiraf: 'Ya', sijil: [img(500)] });
  assert.strictEqual(r.ok, true, r.ralat); const row = g.__book.getSheetByName('Guru & Sekolah').d[1];
  assert.strictEqual(row[11], 'GURU A'); assert.strictEqual(row[14], 'g-1@moe-dl.edu.my');
});
test('ptpadam：别的老师不能删', () => {
  const g = baru(), r = post(g, ptBody('TOK_MOE')); const x = post(g, { jenis: 'ptpadam', id: r.id, token: 'TOK_B' });
  assert.strictEqual(x.ok, false); assert.strictEqual(g.__sh.d.length, 2);
});
test('ptpadam：提交者自己可删', () => {
  const g = baru(), r = post(g, ptBody('TOK_MOE')); const x = post(g, { jenis: 'ptpadam', id: r.id, token: 'TOK_MOE' });
  assert.strictEqual(x.ok, true, x.ralat); assert.strictEqual(g.__sh.d.length, 1);
});
test('ptpadam：管理员可删别人的', () => {
  const g = baru(), r = post(g, ptBody('TOK_MOE')); assert.strictEqual(post(g, { jenis: 'ptpadam', id: r.id, token: 'TOK_ADM' }).ok, true);
});
test('ptpadam 没 token → 报错', () => { const g = baru(), r = post(g, ptBody('TOK_MOE')); assert.strictEqual(post(g, { jenis: 'ptpadam', id: r.id }).login, true); });
test('ptsaya：只列自己的记录', () => {
  const g = baru(); post(g, ptBody('TOK_MOE')); post(g, ptBody('TOK_B'));
  const r = post(g, { jenis: 'ptsaya', token: 'TOK_MOE' }); assert.strictEqual(r.ok, true, r.ralat);
  assert.strictEqual(r.senarai.length, 1); assert.strictEqual(r.senarai[0].tajuk, 'KEJOHANAN UJI'); assert.ok(r.senarai[0].tutup);
});
test('ptocr 没 token → 报错', () => { assert.strictEqual(post(baru(), { jenis: 'ptocr', data: img(10).data }).login, true); });
test('ptocr 登入后仍检查文件类型', () => { const r = post(baru(), { jenis: 'ptocr', token: 'TOK_MOE', data: img(10, 'image/gif').data }); assert.match(r.ralat, /disokong/); });
test('hadKadar_：第 4 次超过上限 3 → 报错', () => {
  const g = baru(); g.hadKadar_('x', 3, 600); g.hadKadar_('x', 3, 600); g.hadKadar_('x', 3, 600);
  assert.throws(() => g.hadKadar_('x', 3, 600), /Terlalu banyak|太多/);
});
test('审查 4：Supabase 503 → 一般错误，不是「要登入」', () => { const r = post(baru(), { jenis: 'baca', api: 'bakat', token: 'TOK_500' }); assert.strictEqual(r.ok, false); assert.ok(!r.login, JSON.stringify(r)); });
test('审查 6：限次按老师计算（A 用完 30 次，B 照样可交）', () => {
  const g = baru(); for (let i = 0; i < 30; i++) assert.strictEqual(post(g, ptBody('TOK_MOE')).ok, true);
  assert.strictEqual(post(g, ptBody('TOK_MOE')).ok, false); assert.strictEqual(post(g, ptBody('TOK_B')).ok, true);
});
test('审查 6：资料不完整的提交不算次数', () => {
  const g = baru(), bad = Object.assign(ptBody('TOK_MOE'), { murid: [] });
  for (let i = 0; i < 31; i++) post(g, bad);
  assert.strictEqual(post(g, ptBody('TOK_MOE')).ok, true);
});
done();
