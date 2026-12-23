// 2026-12-23：学校 FB 发文 —— 老师上载活动照片（原图、不限张数）；FB 老师（CHEONG JIA YEE、SHERRI TEE SHI EN）+ GPK KK 看待发列表、改文案、按已发布
const { load, test, done } = require('./harness');
const { Sheet, supa } = require('./fake');
const assert = require('assert');
const J = x => JSON.parse(JSON.stringify(x));
const ORANG = {
  TOK_A: { boleh: true, nama: 'GURU A', email: 'g-1@moe-dl.edu.my', admin: false },
  TOK_B: { boleh: true, nama: 'GURU B', email: 'g-2@moe-dl.edu.my', admin: false },
  TOK_FB: { boleh: true, nama: 'CHEONG JIA YEE', email: 'g-5@moe-dl.edu.my', admin: false },
  TOK_PK: { boleh: true, nama: 'PK HEM', email: 'g-7@moe-dl.edu.my', admin: true },
  TOK_GPK: { boleh: true, nama: 'CHING ZHI HANG', email: 'g-01010802@moe-dl.edu.my', admin: true }
};
let nid = 0;
function Fol(name) {
  const f = { name, id: 'DIR' + (++nid), files: [], folders: [] };
  f.getId = () => f.id; f.getName = () => name; f.getUrl = () => 'https://drive.google.com/drive/folders/' + f.id;
  f.createFolder = n => { const x = Fol(n); f.folders.push(x); ALL[x.id] = x; return x; };
  f.getFoldersByName = n => { const l = f.folders.filter(x => x.name === n); return { hasNext: () => l.length > 0, next: () => l.shift() }; };
  f.createFile = blob => { const id = 'FILE' + (++nid); const o = { id, blob, getId: () => id, getName: () => blob.name, getUrl: () => 'https://drive.google.com/file/d/' + id + '/view', getMimeType: () => blob.mime }; f.files.push(o); return o; };
  f.getFiles = () => { const l = f.files.slice(); return { hasNext: () => l.length > 0, next: () => l.shift() }; };
  f.setSharing = () => {};
  return f;
}
let ALL = {};
const g0HEAD = () => load('Laporan.gs', {}).FB_HEAD.slice();
const PT_HEAD = ['ID', 'Dihantar', 'Pertandingan', 'Peringkat', 'Tarikh', 'Penganjur', 'Tempat', 'Jenis', 'Acara', 'Nama', 'Kelas', 'Pencapaian', 'Mata', 'KPM/BJSK', 'Guru pengiring'];
function baru() {
  ALL = {}; const s = supa(ORANG), root = Fol('ROOT'); ALL[root.id] = root;
  const MEL = []; const g = load('Laporan.gs', { MailApp: { sendEmail: o => MEL.push(o) }, UrlFetchApp: s.UrlFetchApp, DriveApp: { getFolderById: id => { if (!ALL[id]) throw new Error('no ' + id); return ALL[id]; }, Access: {}, Permission: {} } });
  const fb = Sheet('FB', [g0HEAD()]), pt = Sheet('Pertandingan', [PT_HEAD,
    ['261223090000-111', '2026-12-23 09:00', 'KEJOHANAN CATUR MSSD', 'Daerah 县级赛', '2027-01-10', 'PPD JOHOR BAHRU', '', 'Individu', 'CATUR KILAT', 'MURID SATU', '4A', 'Johan 冠军', 8, 'Ya', 'CIKGU LIM'],
    ['261223090000-111', '2026-12-23 09:00', 'KEJOHANAN CATUR MSSD', 'Daerah 县级赛', '2027-01-10', 'PPD JOHOR BAHRU', '', 'Individu', '', 'MURID DUA', '5B', 'Penyertaan 参与', 0, 'Ya', 'CIKGU LIM']]);
  g.fbRoot_ = () => root; g.fbSheet_ = () => fb; g.ptSheet_ = () => pt;
  g.__root = root; g.__fb = fb; g.__mel = MEL;
  return g;
}
const post = (g, b) => JSON.parse(g.doPost({ postData: { contents: JSON.stringify(b) } }).s);
const foto = (n, mime) => 'data:' + (mime || 'image/jpeg') + ';base64,' + Buffer.alloc(n, 7).toString('base64');
const AKT = { jenis: 'fbmula', token: 'TOK_A', jenisA: 'aktiviti', tajuk: 'Hari Sukan Tahunan 运动会', tarikh: '2027-03-20', tempat: 'Padang sekolah', isi: '全校学生参加。', isiBm: 'Semua murid menyertai.' };

test('fbmula：登入老师建活动 → 文件夹 AKTIVITI/日期 名称 + Sheet 一行', () => {
  const g = baru(); const r = post(g, AKT);
  assert.strictEqual(r.ok, true, JSON.stringify(r)); assert.ok(r.id);
  const akt = g.__root.folders.find(f => f.name === 'AKTIVITI');
  assert.ok(akt && akt.folders[0].name === '2027-03-20 Hari Sukan Tahunan 运动会', akt && akt.folders.map(f => f.name));
  const row = g.__fb.d[1];
  assert.strictEqual(row[0], r.id); assert.strictEqual(row[2], 'aktiviti'); assert.strictEqual(row[4], 'Hari Sukan Tahunan 运动会'); assert.strictEqual(row[10], 'g-1@moe-dl.edu.my');
  assert.strictEqual(post(g, { ...AKT, token: undefined }).login, true, '要登入');
});
test('fbmula：没名称 / 日期错 → 报错', () => {
  const g = baru();
  assert.match(post(g, { ...AKT, tajuk: ' ' }).ralat, /名称/);
  assert.match(post(g, { ...AKT, tarikh: '20/3/2027' }).ralat, /日期/);
});
test('fbfoto：原图照存（不压缩、不限张数），只有上载的老师 / FB 老师可以加', () => {
  const g = baru(); const id = post(g, AKT).id;
  for (let i = 0; i < 40; i++) assert.strictEqual(post(g, { jenis: 'fbfoto', token: 'TOK_A', id, nama: 'IMG_' + i + '.JPG', data: foto(2000) }).ok, true);
  const f = g.__root.folders[0].folders[0];
  assert.strictEqual(f.files.length, 40, '40 张都在'); assert.strictEqual(f.files[0].blob.data.length, 2000, '原档大小不变');
  assert.strictEqual(f.files[0].blob.name, 'IMG_0.JPG');
  assert.strictEqual(g.__fb.d[1][8], '40', 'Bil foto');
  assert.strictEqual(post(g, { jenis: 'fbfoto', token: 'TOK_B', id, nama: 'x.jpg', data: foto(10) }).ok, false, '别的老师不能加');
  assert.strictEqual(post(g, { jenis: 'fbfoto', token: 'TOK_FB', id, nama: 'x.jpg', data: foto(10) }).ok, true, 'FB 老师可以');
  assert.match(post(g, { jenis: 'fbfoto', token: 'TOK_A', id, nama: 'a.pdf', data: foto(10, 'application/pdf') }).ralat, /图片/);
  assert.strictEqual(post(g, { jenis: 'fbfoto', token: 'TOK_A', id, nama: 'h.heic', data: foto(10, 'image/heic') }).ok, true, 'HEIC 也收');
  assert.strictEqual(post(g, { jenis: 'fbfoto', token: 'TOK_A', id: 'TIADA', nama: 'x.jpg', data: foto(10) }).ok, false);
  assert.match(post(g, { jenis: 'fbfoto', token: 'TOK_A', id, nama: '../x.jpg', data: foto(10) }).ok ? 'ok' : 'x', /ok/);
  assert.ok(!f.files.some(x => /[\\/]/.test(x.blob.name)), '文件名不能有 / \\');
});
test('fbmula 比赛：要有这笔比赛记录；名称日期照比赛；再按一次用同一笔', () => {
  const g = baru();
  assert.strictEqual(post(g, { jenis: 'fbmula', token: 'TOK_A', jenisA: 'pertandingan', ptId: '999999999999-999' }).ok, false);
  const a = post(g, { jenis: 'fbmula', token: 'TOK_A', jenisA: 'pertandingan', ptId: '261223090000-111' });
  assert.strictEqual(a.ok, true, JSON.stringify(a));
  const b = post(g, { jenis: 'fbmula', token: 'TOK_B', jenisA: 'pertandingan', ptId: '261223090000-111' });
  assert.strictEqual(b.id, a.id, '同一个比赛同一笔');
  assert.ok(g.__root.folders.find(f => f.name === 'PERTANDINGAN').folders[0].name.indexOf('KEJOHANAN CATUR MSSD') >= 0);
  assert.strictEqual(post(g, { jenis: 'fbfoto', token: 'TOK_B', id: a.id, nama: 'p.jpg', data: foto(10) }).ok, true, '比赛照片任何登入老师都可以补');
});
test('FB 待发列表：只有 FB 老师 + GPK KK；其他老师、其他管理员看不到', () => {
  const g = baru(); post(g, AKT);
  assert.strictEqual(post(g, { jenis: 'baca', api: 'fbboleh', token: 'TOK_A' }).boleh, false);
  assert.strictEqual(post(g, { jenis: 'baca', api: 'fbboleh', token: 'TOK_FB' }).boleh, true);
  assert.strictEqual(post(g, { jenis: 'baca', api: 'fbboleh', token: 'TOK_GPK' }).boleh, true);
  assert.strictEqual(post(g, { jenis: 'baca', api: 'fbboleh', token: 'TOK_PK' }).boleh, false, 'kk_admin 不等于 FB');
  assert.strictEqual(post(g, { jenis: 'baca', api: 'fb', token: 'TOK_A' }).ok, false);
  const r = post(g, { jenis: 'baca', api: 'fb', token: 'TOK_FB' });
  assert.strictEqual(r.ok, true, JSON.stringify(r));
  const pt = r.senarai.find(x => x.jenis === 'pertandingan'), ak = r.senarai.find(x => x.jenis === 'aktiviti');
  assert.ok(pt && ak);
  assert.deepStrictEqual(J(pt.murid), [{ nama: 'MURID SATU', kelas: '4A', pen: 'Johan 冠军', acara: 'CATUR KILAT' }, { nama: 'MURID DUA', kelas: '5B', pen: 'Penyertaan 参与', acara: '' }], '参与的也列；每人自己的项目');
  assert.strictEqual(pt.guru, 'CIKGU LIM', '带队 / 指导老师');
  assert.strictEqual(pt.tajuk, 'KEJOHANAN CATUR MSSD'); assert.strictEqual(pt.peringkat, 'Daerah 县级赛'); assert.strictEqual(pt.bil, 0, '比赛还没照片');
  assert.strictEqual(ak.isi, '全校学生参加。'); assert.strictEqual(ak.isiBm, 'Semua murid menyertai.'); assert.strictEqual(ak.status, 'baru'); assert.ok(ak.folder);
});
test('照片列表 / 缩图只给那一则的文件', () => {
  const g = baru(); const id = post(g, AKT).id;
  post(g, { jenis: 'fbfoto', token: 'TOK_A', id, nama: 'a.jpg', data: foto(10) });
  const l = post(g, { jenis: 'baca', api: 'fbfoto', token: 'TOK_FB', id });
  assert.strictEqual(l.ok, true); assert.strictEqual(l.foto.length, 1); assert.ok(l.foto[0].url, '原图链接');
  let dipanggil = null; g.thumb_ = (fid) => { dipanggil = fid; return { ok: true, data: 'data:image/jpeg;base64,AA' }; };
  assert.strictEqual(post(g, { jenis: 'baca', api: 'fbthumb', token: 'TOK_FB', id, fid: 'FILE_LAIN' }).ok, false);
  assert.strictEqual(dipanggil, null);
  assert.strictEqual(post(g, { jenis: 'baca', api: 'fbthumb', token: 'TOK_FB', id, fid: l.foto[0].id }).ok, true);
  assert.strictEqual(post(g, { jenis: 'baca', api: 'fbfoto', token: 'TOK_A', id }).ok, false, '一般老师不能看列表');
});
test('fbstatus：FB 老师按已发布 / 不发，存文案；比赛没有 FB 行也可以', () => {
  const g = baru(); const id = post(g, AKT).id;
  assert.strictEqual(post(g, { jenis: 'fbstatus', token: 'TOK_A', kunci: id, status: 'siap' }).ok, false, '一般老师不行');
  assert.strictEqual(post(g, { jenis: 'fbstatus', token: 'TOK_FB', kunci: id, status: 'siap', teks: '文案 A' }).ok, true);
  assert.strictEqual(post(g, { jenis: 'fbstatus', token: 'TOK_FB', kunci: 'pt:261223090000-111', status: 'tidak' }).ok, true);
  assert.strictEqual(post(g, { jenis: 'fbstatus', token: 'TOK_FB', kunci: id, status: 'lain' }).ok, false);
  const r = post(g, { jenis: 'baca', api: 'fb', token: 'TOK_FB' });
  const ak = r.senarai.find(x => x.jenis === 'aktiviti'), pt = r.senarai.find(x => x.jenis === 'pertandingan');
  assert.strictEqual(ak.status, 'siap'); assert.strictEqual(ak.teks, '文案 A'); assert.strictEqual(ak.statusOleh, 'CHEONG JIA YEE');
  assert.strictEqual(pt.status, 'tidak');
  assert.strictEqual(r.senarai.filter(x => x.jenis === 'pertandingan').length, 1, '比赛不重复');
});
test('fbsiap：上载完寄电邮给 FB_NOTIS；没设就不寄', () => {
  const g = baru(); const id = post(g, AKT).id;
  post(g, { jenis: 'fbfoto', token: 'TOK_A', id, nama: 'a.jpg', data: foto(10) });
  assert.strictEqual(post(g, { jenis: 'fbsiap', token: 'TOK_A', id }).dihantar, 0);
  g.__props.FB_NOTIS = 'g-5@moe-dl.edu.my, g-6@moe-dl.edu.my';
  assert.strictEqual(post(g, { jenis: 'fbsiap', token: 'TOK_A', id }).dihantar, 2);
  const m = g.__mel[0];
  assert.strictEqual(m.to, 'g-5@moe-dl.edu.my,g-6@moe-dl.edu.my');
  assert.ok(m.subject.indexOf('Hari Sukan') >= 0 && m.body.indexOf('#/guru/fb') >= 0 && m.body.indexOf('GURU A') >= 0, m.body);
});
done();
