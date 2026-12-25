/**
 * Một kịch bản múi giờ của BUG-068, chạy trong TIẾN TRÌNH RIÊNG để đặt được múi giờ của
 * Node (biến TZ) và đồng hồ kho (hook-dong-ho-kho.js) khác với tiến trình test cha.
 *
 *   node --import ./tests/gia-lap/hook-dong-ho-kho.js tests/gia-lap/kich-ban-mui-gio.js <kịch bản>
 *
 * Đi qua đúng `pool` của src/db.js và đúng các router thật (trang tổng quan, báo cáo, nhật
 * ký, đếm lượt xem trang) trên một kho MySQL thật. In một dòng JSON kết quả ở cuối.
 * Kho, bảng, dữ liệu do tiến trình cha dựng sẵn (tests/mui-gio-kho.test.js).
 */
import { datBienMoiTruongHopLe } from '../helpers-test.js';

datBienMoiTruongHopLe();
const kichBan = process.argv[2];

const express = (await import('express')).default;
const { pool } = await import('../../src/db.js');
const { signAccessToken } = await import('../../src/lib/token.js');
const { default: adminRouter } = await import('../../src/routes/admin/index.js');
const { default: thongKeRouter } = await import('../../src/routes/thong-ke.js');
const { errorHandler } = await import('../../src/middleware/errorHandler.js');

const app = express();
app.use(express.json());
app.use('/api/thong-ke', thongKeRouter);
app.use('/api/admin', adminRouter);
app.use(errorHandler);
const sv = app.listen(0, '127.0.0.1');
await new Promise((ok) => sv.once('listening', ok));
const goc = `http://127.0.0.1:${sv.address().port}`;
const ve = signAccessToken({ id: 1, username: 'lanhdao', role: 'admin', full_name: 'Lãnh đạo thử' });

async function goi(duong, { method = 'GET', body } = {}) {
  const r = await fetch(goc + duong, {
    method,
    headers: { authorization: `Bearer ${ve}`, 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const t = await r.text();
  let j; try { j = JSON.parse(t); } catch { j = t; }
  return { status: r.status, body: j };
}

const kq = {};
try {
  if (kichBan === 'ghi-han' || kichBan === 'ghi-han-cu') {
    /* ghi-han-cu (B1): ghi bằng pool cấu hình y như db.js TRƯỚC bản vá BUG-068 — không
       timezone, không đặt time_zone cho phiên — tức là cách dữ liệu đang có trong kho. */
    const ghiBang = kichBan === 'ghi-han' ? pool : (await import('mysql2/promise')).default.createPool({
      host: process.env.DB_HOST, port: Number(process.env.DB_PORT), user: process.env.DB_USER,
      password: '', database: process.env.DB_NAME, charset: 'utf8mb4_unicode_ci',
    });
    /* Ghi như routes/submissions.js: hạn = Date.now() + số giờ, Date đi qua pool.
       created_at để kho tự điền (DEFAULT CURRENT_TIMESTAMP) như mọi bảng của hệ thống. */
    const GIO = [['con-2-gio', 2], ['con-6-gio', 6], ['qua-han-1-gio', -1], ['con-2-ngay', 48], ['con-15-ngay', 15 * 24]];
    kq.batDau = Date.now();
    kq.han = {};
    for (const [ma, gio] of GIO) {
      const han = new Date(Date.now() + gio * 3600_000);
      await ghiBang.query(
        `INSERT INTO submissions (tracking_code, status, deadline_at, original_content, urgency)
         VALUES (?, 'received', ?, ?, 'normal')`, [ma, han, ma]);
      kq.han[ma] = han.getTime();
    }
    if (ghiBang !== pool) await ghiBang.end();
  } else if (kichBan === 'doc-han') {
    /* Đọc bằng trang tổng quan thật + đọc lại cột thô qua pool */
    const r = await goi('/api/admin/dashboard/stats');
    kq.status = r.status;
    kq.dieuHanh = r.body?.dieuHanh;
    kq.sla = r.body?.sla;
    kq.canGap = (r.body?.canGap || []).map((x) => ({ ma: x.tracking_code, quaHan: x.quaHan, soNgay: x.soNgay }));
    kq.bayGio = Date.now();
    const [dong] = await pool.query('SELECT tracking_code, created_at, deadline_at FROM submissions');
    kq.dong = Object.fromEntries(dong.map((d) => [d.tracking_code, {
      taoLuc: d.created_at instanceof Date ? d.created_at.getTime() : null,
      han: d.deadline_at instanceof Date ? d.deadline_at.getTime() : null,
    }]));
  } else if (kichBan === 'ngay-vn') {
    /* Kho đứng ở KHO_GIA_GIO. Hai mốc ghi sẵn ở tiến trình cha (giá trị thô UTC): một tin
       23:00 hôm trước theo giờ VN, một tin 00:20 hôm nay theo giờ VN. */
    /* Nhật ký trước: các đường xuất báo cáo bên dưới tự ghi thêm dòng nhật ký */
    const nk = await goi('/api/admin/logs/thong-ke?tu=2026-12-22&den=2026-12-23');
    kq.nhatKyStatus = nk.status;
    kq.nhatKyTheoNgay = (nk.body?.theoNgay || nk.body?.ngay || []).map((x) => [x.ngay, x.tong]);
    kq.ghiNhan = (await goi('/api/thong-ke/ghi-nhan', { method: 'POST', body: { laKhachMoi: true } })).status;
    const [sv2] = await pool.query("SELECT DATE_FORMAT(ngay, '%Y-%m-%d') AS ngay, luot_khach FROM site_visits");
    kq.ngayLuotXem = sv2.map((x) => x.ngay);
    const tk = await goi('/api/thong-ke');
    kq.khachHomNay = tk.body?.khachHomNay;
    kq.ngayHoatDong = tk.body?.ngayHoatDong;
    const st = await goi('/api/admin/dashboard/stats');
    kq.homNayTongQuan = st.status === 200 ? Number(st.body.overview?.today_count) : `loi ${st.status}`;
    const bc = await goi('/api/admin/reports/summary?from=2026-12-22&to=2026-12-23');
    kq.baoCaoStatus = bc.status;
    kq.theoNgay = (bc.body?.byDay || []).map((x) => [new Date(x.day).toISOString().slice(0, 10), Number(x.total)]);
    kq.theoGio = (bc.body?.byHour || []).map((x) => [Number(x.hour), Number(x.total)]);
    kq.theoThu = (bc.body?.byWeekday || []).map((x) => [Number(x.weekday), Number(x.total)]);
    kq.tongBaoCao = Number(bc.body?.overview?.total);
    const bcMotNgay = await goi('/api/admin/reports/summary?from=2026-12-23&to=2026-12-23');
    kq.tongBaoCaoNgay23 = Number(bcMotNgay.body?.overview?.total);
    const ct = await goi('/api/admin/reports/details?from=2026-12-23&to=2026-12-23');
    kq.chiTietNgay23 = Array.isArray(ct.body) ? ct.body.length : `loi ${ct.status}`;
  } else {
    throw new Error(`không có kịch bản ${kichBan}`);
  }
} catch (e) {
  kq.loi = String(e?.stack || e);
}
sv.close();
await pool.end().catch(() => {});
console.log(JSON.stringify(kq));
