// 假 Sheet / Drive / Supabase，给 Laporan.gs 测试用
function Sheet(name, rows) {
  const s = { name, d: rows || [] };
  const cell = (r, c) => (s.d[r - 1] || [])[c - 1];
  s.getName = () => name;
  s.getLastRow = () => s.d.length;
  s.getRange = (r, c, nr, nc) => {
    nr = nr || 1; nc = nc || 1;
    const R = {
      getValue: () => cell(r, c) == null ? '' : cell(r, c),
      setValues: v => { v.forEach((row, i) => { s.d[r - 1 + i] = s.d[r - 1 + i] || []; row.forEach((x, j) => { s.d[r - 1 + i][c - 1 + j] = x; }); }); return R; },
      setValue: v => R.setValues([[v]]),
      setNumberFormat: () => R, setFontWeight: () => R
    };
    return R;
  };
  s.getDataRange = () => ({ getDisplayValues: () => s.d.map(r => r.map(x => (x == null ? '' : String(x)))), getValues: () => s.d });
  s.deleteRow = r => s.d.splice(r - 1, 1);
  s.appendRow = row => s.d.push(row);
  s.setFrozenRows = () => {};
  return s;
}
function Book(sheets) {
  const b = { sheets };
  b.getSheetByName = n => sheets.find(x => x.name === n) || null;
  b.insertSheet = n => { const x = Sheet(n); sheets.push(x); return x; };
  b.getUrl = () => 'https://docs.google.com/spreadsheets/d/BOOK';
  sheets.forEach(x => { x.getParent = () => b; });
  const ins = b.insertSheet; b.insertSheet = n => { const x = ins(n); x.getParent = () => b; return x; };
  return b;
}
let fid = 0;
function Folder(name) {
  const f = { name, files: [], folders: [] };
  f.getName = () => name;
  f.createFile = blob => { const id = 'FILE' + String(++fid).padStart(24, '0'); f.files.push({ id, blob }); return { getUrl: () => 'https://drive.google.com/file/d/' + id + '/view', getId: () => id }; };
  f.createFolder = n => { const x = Folder(n); f.folders.push(x); return x; };
  f.getUrl = () => 'https://drive.google.com/drive/folders/' + name;
  return f;
}
// 假 Supabase：token → kk_saya_tugas 结果
function supa(map) {
  const calls = [];
  return { calls, UrlFetchApp: { fetch: (url, o) => {
    const tok = ((o.headers || {}).Authorization || '').replace('Bearer ', ''), fn = url.split('/rpc/')[1];
    calls.push(fn);
    if (tok === 'TOK_500') return { getResponseCode: () => 503, getContentText: () => '{"message":"Service Unavailable"}' };
    const who = map[tok];
    if (!who) return { getResponseCode: () => 401, getContentText: () => '{"message":"JWT expired"}' };
    let out = null;
    if (fn === 'kk_saya_tugas') out = who;
    else if (fn === 'kk_admin') out = !!who.admin;
    return { getResponseCode: () => 200, getContentText: () => JSON.stringify(out) };
  } } };
}
module.exports = { Sheet, Book, Folder, supa };
