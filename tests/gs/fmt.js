// Utilities.formatDate 的简化版（固定 UTC+8）
exports.fmt = function (d, f) {
  const x = new Date(d.getTime() + 8 * 3600e3), p = n => String(n).padStart(2, '0');
  const dow = x.getUTCDay() === 0 ? 7 : x.getUTCDay();
  return f.replace(/yyyy|yy|MM|dd|HH|mm|ss|u/g, t => ({ yyyy: x.getUTCFullYear(), yy: p(x.getUTCFullYear() % 100), MM: p(x.getUTCMonth() + 1),
    dd: p(x.getUTCDate()), HH: p(x.getUTCHours()), mm: p(x.getUTCMinutes()), ss: p(x.getUTCSeconds()), u: dow })[t]);
};
