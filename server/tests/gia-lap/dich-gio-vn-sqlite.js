/**
 * Bộ dịch MySQL -> SQLite cho các biểu thức "giờ Việt Nam" của src/lib/gio-vn.js (BUG-068).
 *
 * Nhiều test chạy câu SQL của route NGUYÊN VĂN trên node:sqlite, mỗi tệp một bộ dịch nhỏ
 * cho các hàm MySQL mà SQLite không có. Từ BUG-068 kho lưu giờ UTC và câu SQL gom theo
 * ngày / giờ Việt Nam bằng DATE_ADD(cột, INTERVAL 7 HOUR) — một dạng duy nhất, dịch ở
 * đây một lần rồi các bộ dịch gọi trước mọi phép thay khác.
 */
const DIEM = String.raw`([\w.]+|NOW\(\))`;
const DOI = String.raw`DATE_ADD\(${DIEM},\s*INTERVAL\s+7\s+HOUR\)`;

export function dichGioVN(sql) {
  return String(sql)
    .replace(new RegExp(String.raw`DATEDIFF\(${DOI},\s*${DOI}\)`, 'g'),
      (_m, a, b) => `CAST(julianday(date(${a}, '+7 hours')) - julianday(date(${b}, '+7 hours')) AS INT)`)
    .replace(new RegExp(String.raw`\bDATE\(${DOI}\)`, 'g'), (_m, a) => `date(${a}, '+7 hours')`)
    .replace(new RegExp(String.raw`\bHOUR\(${DOI}\)`, 'g'), (_m, a) => `CAST(strftime('%H', ${a}, '+7 hours') AS INT)`)
    .replace(new RegExp(String.raw`\bDAYOFWEEK\(${DOI}\)`, 'g'), (_m, a) => `(CAST(strftime('%w', ${a}, '+7 hours') AS INT) + 1)`)
    .replace(new RegExp(DOI, 'g'), (_m, a) => `datetime(${a}, '+7 hours')`);
}
