// 本机测试 Apps Script：用 vm 载入 .gs，提供假 Utilities / CacheService / UrlFetchApp 等。
const fs = require('fs'), vm = require('vm'), crypto = require('crypto'), path = require('path');
function bytes(b) { return Array.from(b).map(x => (x > 127 ? x - 256 : x)); }
function makeCache() {
  const m = new Map();
  return { get: k => (m.has(k) ? m.get(k) : null), put: (k, v) => m.set(k, String(v)), remove: k => m.delete(k),
           removeAll: ks => ks.forEach(k => m.delete(k)), getAll: ks => Object.fromEntries(ks.filter(k => m.has(k)).map(k => [k, m.get(k)])),
           putAll: o => Object.entries(o).forEach(([k, v]) => m.set(k, String(v))), _m: m };
}
function load(file, extra) {
  const cache = makeCache(), props = {};
  const ctx = {
    console, JSON, Math, Date, String, Number, Array, Object, RegExp, Error, parseInt, parseFloat, isNaN,
    Utilities: {
      base64Decode: s => bytes(Buffer.from(s, 'base64')),
      base64Encode: b => Buffer.from(Array.isArray(b) ? b.map(x => x & 255) : b).toString('base64'),
      computeDigest: (alg, s) => bytes(crypto.createHash('sha256').update(String(s)).digest()),
      DigestAlgorithm: { SHA_256: 'sha256', MD5: 'md5' },
      getUuid: () => crypto.randomUUID(),
      formatDate: (d, tz, f) => require('./fmt').fmt(d, f),
      newBlob: (data, mime, name) => ({ data, mime, name, getName: () => name, getBytes: () => data }),
      sleep: () => {}
    },
    CacheService: { getScriptCache: () => cache },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    LockService: { getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} }) },
    ContentService: { createTextOutput: s => ({ s, setMimeType() { return this; } }), MimeType: { JSON: 'json' } },
    Logger: { log: () => {} },
    ...(extra || {})
  };
  ctx.SpreadsheetApp = ctx.SpreadsheetApp || {};
  if (!ctx.SpreadsheetApp.flush) ctx.SpreadsheetApp.flush = () => {};
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../../apps-script', file), 'utf8'), ctx, { filename: file });
  ctx.__cache = cache; ctx.__props = props;
  return ctx;
}
let pass = 0, fail = 0;
function test(name, fn) {
  try { fn(); pass++; console.log('ok   ' + name); }
  catch (e) { fail++; console.log('FAIL ' + name + '\n     ' + (e && e.message)); }
}
function done() { console.log(`GS tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1); }
module.exports = { load, test, done, bytes };
