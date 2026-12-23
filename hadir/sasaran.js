// Sasaran PAJSK 2027（2026-12-23）：建议比赛、检查、全校预估、Excel（不用外部程式库）
(function () {
  var SARANAN = {
    '制服团体': ['Kawad Kaki', 'Pertolongan Cemas', 'Ikatan & Simpulan', 'Masakan Rimba', 'Public Speaking', 'Kuiz Badan Beruniform',
      'Pertandingan Video Kreatif', 'Perkhemahan / Jambori', 'Explorace Uniform', 'Kemahiran Ikhtiar Hidup'],
    '学会': ['Kuiz Matematik', 'Kuiz Sains', 'STEM Challenge', 'Pidato / Syarahan', 'Bercerita', 'Scrabble', 'Choral Speaking',
      'Rekacipta / Inovasi', 'Pertandingan Melukis Poster', 'E-Sports Pendidikan', 'Robotik', 'Coding / Pengaturcaraan'],
    '运动与球类': ['Bola Sepak', 'Bola Jaring', 'Bola Tampar', 'Bola Keranjang', 'Ping Pong', 'Olahraga', 'Merentas Desa', 'Bola Baling']
  };
  var KAT_BM = { '制服团体': 'BADAN BERUNIFORM', '学会': 'KELAB & PERSATUAN', '运动与球类': 'SUKAN & PERMAINAN' };
  var JAWATAN = ['PENGERUSI', 'NAIB PENGERUSI', 'SETIAUSAHA', 'PENOLONG SETIAUSAHA', 'BENDAHARI', 'PENOLONG BENDAHARI', 'AHLI JAWATANKUASA', 'AHLI AKTIF'];
  var PERINGKAT = ['SEKOLAH', 'ZON', 'DAERAH', 'NEGERI', 'KEBANGSAAN', 'ANTARABANGSA'];
  var PENCAPAIAN = ['JOHAN', 'NAIB JOHAN', 'KETIGA', 'KEEMPAT', 'KELIMA', 'SAGUHATI'];
  var ETR = 1.30, A_T4 = 0.767;   // 用户定 ETR 1.30；2026 年四年级 76.7% 拿 A

  // 行：{p, pr, pc} → 'kosong' | 'lengkap' | 'separuh'
  function keadaan(r) {
    var n = [r.p, r.pr, r.pc].filter(function (x) { return x && String(x).trim(); }).length;
    return n === 0 ? 'kosong' : n === 3 ? 'lengkap' : 'separuh';
  }
  // 黄 / 红标记却只定校级
  function perluNaik(r) { return (r.tanda === 'kuning' || r.tanda === 'merah') && r.pr === 'SEKOLAH'; }

  // 全校预估：只有 A、B 两级 → GPS = 2 − A/N
  function ramal(s) {
    var N = s.t4 + s.t5 + s.t6; if (!N) return null;
    var A = Math.round(A_T4 * s.t4) + s.hijau;
    return { N: N, A: A, gps: 2 - A / N, etr: ETR, kurang: Math.max(0, Math.ceil((2 - ETR) * N - 1e-9) - A) };
  }

  // ---------- Excel（xlsx = zip，不压缩）----------
  var CRC = (function () { var t = [], c, n, k; for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {   // files: [{name, data: Uint8Array}]
    var enc = new TextEncoder(), parts = [], cen = [], off = 0;
    function u16(v) { return [v & 255, (v >>> 8) & 255]; }
    function u32(v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; }
    files.forEach(function (f) {
      var nm = enc.encode(f.name), c = crc32(f.data), sz = f.data.length;
      var h = [].concat(u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(c), u32(sz), u32(sz), u16(nm.length), u16(0));
      parts.push(new Uint8Array(h), nm, f.data);
      cen.push(new Uint8Array([].concat(u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(c), u32(sz), u32(sz),
        u16(nm.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off))), nm);
      off += h.length + nm.length + sz;
    });
    var cs = cen.reduce(function (a, b) { return a + b.length; }, 0);
    var end = new Uint8Array([].concat(u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(cs), u32(off), u16(0)));
    var all = parts.concat(cen, [end]), len = all.reduce(function (a, b) { return a + b.length; }, 0), out = new Uint8Array(len), p = 0;
    all.forEach(function (b) { out.set(b, p); p += b.length; });
    return out;
  }
  function x(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ''); }
  function kol(i) { var s = ''; i++; while (i) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = (i - m - 1) / 26; } return s; }
  // sheets: [{nama, baris: [[...]], tebal: [行号 0-based], lebar: [..], dv: [{sqref, senarai}]}]
  function xlsx(sheets) {
    var enc = new TextEncoder(), f = [];
    function add(n, s) { f.push({ name: n, data: enc.encode(s) }); }
    var ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      sheets.map(function (s, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>';
    add('[Content_Types].xml', ct);
    add('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
    add('xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
      sheets.map(function (s, i) { return '<sheet name="' + x(s.nama) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>');
    add('xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      sheets.map(function (s, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') +
      '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
    add('xl/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<fonts count="2"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="11"/><name val="Arial"/></font></fonts>' +
      '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
      '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>' +
      '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>');
    sheets.forEach(function (s, i) {
      var tebal = {}; (s.tebal || []).forEach(function (r) { tebal[r] = 1; });
      var rows = s.baris.map(function (r, ri) {
        return '<row r="' + (ri + 1) + '">' + r.map(function (v, ci) {
          if (v == null || v === '') return '';
          var ref = kol(ci) + (ri + 1), st = tebal[ri] ? ' s="1"' : '';
          return typeof v === 'number' ? '<c r="' + ref + '"' + st + '><v>' + v + '</v></c>'
            : '<c r="' + ref + '"' + st + ' t="inlineStr"><is><t xml:space="preserve">' + x(v) + '</t></is></c>';
        }).join('') + '</row>';
      }).join('');
      var cols = s.lebar ? '<cols>' + s.lebar.map(function (w, ci) { return '<col min="' + (ci + 1) + '" max="' + (ci + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols>' : '';
      var dv = (s.dv || []).length ? '<dataValidations count="' + s.dv.length + '">' + s.dv.map(function (d) {
        return '<dataValidation type="list" allowBlank="1" showErrorMessage="1" sqref="' + d.sqref + '"><formula1>"' + x(d.senarai.join(',')) + '"</formula1></dataValidation>';
      }).join('') + '</dataValidations>' : '';
      add('xl/worksheets/sheet' + (i + 1) + '.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
        cols + '<sheetData>' + rows + '</sheetData>' + dv + '</worksheet>');
    });
    return zip(f);
  }

  // 下载资料（kk_sasaran_eksport 的行）→ 一个年级 × 领域的文件（照 2026 格式：每个团体一页）
  // 行：[tahun, kat, unit_bm, kelas, nama, zh, j, jawatan, pertandingan, peringkat, pencapaian]
  function fail(data, tahun, kat) {
    var per = {}, urut = [];
    data.forEach(function (r) {
      if (r[0] !== tahun || r[1] !== kat) return;
      if (!per[r[2]]) { per[r[2]] = []; urut.push(r[2]); }
      per[r[2]].push(r);
    });
    var dipakai = {};
    var sheets = urut.map(function (u) {
      var nm = u.replace(/[\[\]:*?\/\\]/g, ' ').slice(0, 31).trim() || 'UNIT', n = nm, k = 2;
      while (dipakai[n.toUpperCase()]) n = nm.slice(0, 28) + ' ' + (k++);
      dipakai[n.toUpperCase()] = 1;
      var rs = per[u].slice().sort(function (a, b) { return a[3] < b[3] ? -1 : a[3] > b[3] ? 1 : a[4] < b[4] ? -1 : 1; });
      var baris = [['SASARAN PAJSK 2027 · ' + u + ' · TAHUN ' + tahun + ' · SJK (C) KUO KUANG 2'], [],
        ['NO', 'KELAS', 'NAMA MURID', '姓名', 'J', 'JAWATAN', 'PERTANDINGAN SASARAN', 'PERINGKAT', 'PENCAPAIAN']]
        .concat(rs.map(function (r, i) { return [i + 1, r[3], r[4], r[5] || null, r[6] || null, r[7], r[8], r[9], r[10]]; }));
      var akhir = Math.max(4, baris.length);
      return { nama: n, baris: baris, tebal: [0, 2], lebar: [5, 7, 38, 10, 4, 24, 40, 14, 14],
        dv: [{ sqref: 'F4:F' + akhir, senarai: JAWATAN }, { sqref: 'H4:H' + akhir, senarai: PERINGKAT }, { sqref: 'I4:I' + akhir, senarai: PENCAPAIAN }] };
    });
    return { nama: 'TAHUN ' + tahun + '- ' + KAT_BM[kat] + '.xlsx', sheets: sheets };
  }
  function muatTurun(nama, bytes) {
    var blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  window.KKSAS = { SARANAN: SARANAN, KAT_BM: KAT_BM, PERINGKAT: PERINGKAT, PENCAPAIAN: PENCAPAIAN, keadaan: keadaan, perluNaik: perluNaik,
    ramal: ramal, xlsx: xlsx, fail: fail, muatTurun: muatTurun };
})();
