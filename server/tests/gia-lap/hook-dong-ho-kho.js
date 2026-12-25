/**
 * Nạp trước (node --import) để chỉnh ĐỒNG HỒ CỦA KHO trong một tiến trình test (BUG-068).
 * Chỉ dùng trong tests/ — mã chạy thật không đọc các biến này.
 *
 *   KHO_GIA_GIO=<giây unix>  mọi kết nối mới của pool thấy NOW() đứng yên ở mốc này
 *                            (SET TIMESTAMP), và đồng hồ của tiến trình Node chạy từ mốc
 *                            này (Date.now, new Date()) — hai đồng hồ khớp nhau như máy thật
 *                            có NTP, để đi qua nửa đêm Việt Nam mà không chờ.
 *   KHO_LECH_GIAY=<số giây>  đồng hồ kho lệch so với đồng hồ thật (cũng đứng yên từ lúc nối).
 *   KHO_GO_GHIM=1            bỏ mọi việc db.js gắn vào sự kiện 'connection' của pool — giả
 *                            lập bản mã không ghim múi giờ cho phiên kết nối.
 *
 * Vá thẳng hàm createPool trên đối tượng mặc định của mysql2/promise (db.js gọi
 * mysql.createPool), nên lớp hạn chờ BUG-065 và mọi tuỳ chọn khác của db.js giữ nguyên.
 */
import mysql from 'mysql2/promise';

const giaGio = process.env.KHO_GIA_GIO;
const lech = process.env.KHO_LECH_GIAY;
const goGhim = process.env.KHO_GO_GHIM === '1';

if (giaGio) {
  const DateThat = Date;
  const lechNode = Number(giaGio) * 1000 - DateThat.now();
  class DateGia extends DateThat {
    constructor(...a) { if (a.length === 0) super(DateThat.now() + lechNode); else super(...a); }
    static now() { return DateThat.now() + lechNode; }
  }
  globalThis.Date = DateGia;
}

const goc = mysql.createPool;
mysql.createPool = function createPoolThu(cauHinh) {
  const p = goc.call(this, cauHinh);
  const onGoc = p.on.bind(p);
  if (giaGio || lech) {
    const bieuThuc = giaGio ? String(Number(giaGio)) : `UNIX_TIMESTAMP(NOW(6)) + ${Number(lech)}`;
    onGoc('connection', (c) => { c.query(`SET TIMESTAMP = ${bieuThuc}`); });
  }
  if (goGhim) {
    p.on = (ten, ...con) => (ten === 'connection' ? p : onGoc(ten, ...con));
  }
  return p;
};
