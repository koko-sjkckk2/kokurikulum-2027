/* 来源：Panduan SEGAK (BPK KPM 2016) Jadual 1–8, 19；Panduan BMI 5-9T (KPM 2021) Jadual 1–2。照原版 PDF 逐格抄。 */
var NORMA = {   // [5 分界, 4, 3, 2]：bangku = 脉搏上限；其他 = 次数/厘米下限；其余 = 1 分
  L10:{bangku:[79,101,125,148],tubi:[15,13,9,7], ringkuk:[18,15,11,8],jangkau:[37,32,25,19]},
  P10:{bangku:[84,108,133,158],tubi:[21,17,13,9],ringkuk:[18,15,11,8],jangkau:[35,30,24,18]},
  L11:{bangku:[78,101,124,147],tubi:[16,13,9,7], ringkuk:[19,16,12,8],jangkau:[39,32,25,18]},
  P11:{bangku:[86,111,136,161],tubi:[21,17,13,9],ringkuk:[18,15,11,8],jangkau:[36,31,25,19]},
  L12:{bangku:[77,100,123,146],tubi:[18,15,11,8],ringkuk:[20,16,12,8],jangkau:[39,32,25,19]},
  P12:{bangku:[83,107,132,156],tubi:[21,18,13,9],ringkuk:[18,15,11,8],jangkau:[38,32,25,20]}
};
var NORMA_BMI = {   // [kurus ≤, normal ≤, berlebihan ≤]，超过 = obes
  L7:[13.0,17.0,19.0],L8:[13.2,17.4,19.7],L9:[13.4,17.9,20.5],L10:[13.6,18.5,21.4],L11:[14.0,19.2,22.5],L12:[14.4,19.9,23.6],
  P7:[12.6,17.3,19.8],P8:[12.8,17.7,20.6],P9:[13.0,18.3,21.5],P10:[13.4,19.0,22.6],P11:[13.8,19.9,23.7],P12:[14.3,20.8,25.0]
};
function skor(j, umur, ujian, v) {
  var n = NORMA[j + umur][ujian];
  for (var i = 0; i < 4; i++) if (ujian === 'bangku' ? v <= n[i] : v >= n[i]) return 5 - i;
  return 1;
}
function kiraBmi(cm, kg) { var m = cm / 100; return Math.round(kg / (m * m) * 10 + 1e-9) / 10; }
function statusBmi(j, umur, b) { var n = NORMA_BMI[j + umur]; return b <= n[0] ? 0 : b <= n[1] ? 1 : b <= n[2] ? 2 : 3; }
function gred(jumlah) { return jumlah == null ? 'F' : jumlah >= 18 ? 'A' : jumlah >= 15 ? 'B' : jumlah >= 12 ? 'C' : jumlah >= 8 ? 'D' : 'E'; }
