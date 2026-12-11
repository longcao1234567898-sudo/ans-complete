'use strict';
/* Công cụ viết nội dung bằng JS (dễ hơn JSON khi có nhiều mã nguồn).
   ma`...`  : khối mã, giữ nguyên dấu \ ; viết \` cho dấu huyền ` và \${ cho ${ ; tự bỏ thụt lề chung. */
function boThut(s) {
  s = s.replace(/^[ \t]*\n/, '').replace(/\n[ \t]*$/, '');
  const dong = s.split('\n');
  const thut = Math.min(...dong.filter((d) => d.trim()).map((d) => d.match(/^[ \t]*/)[0].length));
  return dong.map((d) => d.slice(Number.isFinite(thut) ? thut : 0)).join('\n') + '\n';
}
function ma(chuoi, ...gt) {
  return boThut(String.raw(chuoi, ...gt).replace(/\\`/g, '`').replace(/\\\$\{/g, '${'));
}
module.exports = { ma, boThut };
