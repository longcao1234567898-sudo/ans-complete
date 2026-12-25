/**
 * BUG-068 — MÁY CHỦ VÀ KHO KHÁC MÚI GIỜ: HẠN XỬ LÝ LỆCH 7 GIỜ, "HÔM NAY" ĐỔI NGÀY LÚC 7 GIỜ SÁNG
 *
 * Chạy trên MySQL 8 THẬT dựng tạm (gia-lap/mysql-that.js): lỗi nằm ở chỗ Node và kho mỗi
 * bên hiểu "bây giờ" theo múi giờ của mình, kho giả không tái hiện được. Mỗi kịch bản chạy
 * trong tiến trình con với TZ riêng (gia-lap/kich-ban-mui-gio.js), đi qua đúng pool của
 * src/db.js và router thật. Không phụ thuộc múi giờ của máy chạy test (B4): chạy được và
 * cùng kết quả với TZ=UTC và TZ=Asia/Ho_Chi_Minh.
 *
 * Máy không có mysqld -> các test cần kho BỎ QUA, in rõ lý do. Phép soát tĩnh vẫn chạy.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dungMysqlThat } from './gia-lap/mysql-that.js';
import { TEST_JWT_SECRET, TEST_PEPPER, TEST_ENCRYPTION_KEY } from './helpers-test.js';

const THU_MUC_SERVER = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOOK = path.join(THU_MUC_SERVER, 'tests/gia-lap/hook-dong-ho-kho.js');
const KICH_BAN = path.join(THU_MUC_SERVER, 'tests/gia-lap/kich-ban-mui-gio.js');
const TEN_KHO = 'bug068';
const VN = 'Asia/Ho_Chi_Minh';

let kho = null;
let lyDoBoQua = false;
before(async () => {
  kho = await dungMysqlThat();
  if (!kho) {
    lyDoBoQua = 'máy không có mysqld (apt-get install mysql-server-8.0) — BỎ QUA test cần kho thật của BUG-068';
    console.warn(`⚠️  ${lyDoBoQua}`);
    return;
  }
  const c = await kho.ketNoi();
  await c.query(`CREATE DATABASE ${TEN_KHO} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await c.query(`USE ${TEN_KHO}`);
  /* Bảng tối giản: đủ cột cho trang tổng quan, báo cáo, nhật ký, đếm lượt xem. Kiểu cột
     thời gian giống hệt database/ (DATETIME DEFAULT CURRENT_TIMESTAMP, DATE). */
  await c.query(`
    CREATE TABLE staff (id INT PRIMARY KEY, username VARCHAR(50), full_name VARCHAR(100),
      role VARCHAR(20), is_active BOOLEAN DEFAULT TRUE,
      sessions_valid_from TIMESTAMP NULL DEFAULT NULL);
    CREATE TABLE categories (id INT PRIMARY KEY, code VARCHAR(20), name VARCHAR(100),
      display_order INT DEFAULT 0, sla_days INT DEFAULT 15);
    CREATE TABLE wards (id INT PRIMARY KEY, name VARCHAR(100), lat DECIMAL(10,7), lng DECIMAL(10,7));
    CREATE TABLE submissions (id INT PRIMARY KEY AUTO_INCREMENT, tracking_code VARCHAR(20),
      status VARCHAR(20), sender_name TEXT, is_anonymous BOOLEAN DEFAULT TRUE,
      original_content TEXT, ai_processed_content TEXT, urgency VARCHAR(20) DEFAULT 'normal',
      category_id INT NULL, ward_id INT NULL, assigned_to INT NULL,
      is_flagged BOOLEAN DEFAULT FALSE, is_spam BOOLEAN DEFAULT FALSE,
      to_giac_mat TINYINT DEFAULT 0, ngoai_tham_quyen TINYINT DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP, deadline_at DATETIME NULL,
      resolved_at DATETIME NULL, deleted_at DATETIME NULL);
    CREATE TABLE site_visits (ngay DATE NOT NULL PRIMARY KEY, luot_xem INT NOT NULL DEFAULT 0,
      luot_khach INT NOT NULL DEFAULT 0, luot_gui INT NOT NULL DEFAULT 0);
    CREATE TABLE staff_activity_logs (id BIGINT PRIMARY KEY AUTO_INCREMENT, staff_id INT NOT NULL,
      action VARCHAR(50) NOT NULL, target_type VARCHAR(50), target_id BIGINT, details JSON,
      ip_address VARCHAR(45), created_at DATETIME DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE ghi_chu_noi_bo (id BIGINT PRIMARY KEY AUTO_INCREMENT, submission_id BIGINT NOT NULL,
      staff_id INT NOT NULL, noi_dung TEXT NOT NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP);
    INSERT INTO staff (id, username, full_name, role, is_active) VALUES (1, 'lanhdao', 'Lãnh đạo thử', 'admin', TRUE);
    INSERT INTO categories (id, code, name) VALUES (1, 'an_ninh', 'An ninh');
  `);
  await c.end();
});
after(async () => { await kho?.dong(); });

/** Đặt múi giờ CHUNG của kho — kết nối mới của tiến trình con sẽ nhận */
async function datMuiGioKho(mg) {
  const c = await kho.ketNoi();
  await c.query(`SET GLOBAL time_zone = '${mg}'`);
  await c.end();
}
async function chayLenh(sql) {
  const c = await kho.ketNoi();
  await c.query(`USE ${TEN_KHO}`);
  const [r] = await c.query(sql);
  await c.end();
  return r;
}

function moiTruong(tz, them = {}) {
  return {
    PATH: process.env.PATH, HOME: process.env.HOME, TZ: tz,
    DB_HOST: '127.0.0.1', DB_PORT: String(kho.cong), DB_USER: 'root', DB_PASSWORD: '', DB_NAME: TEN_KHO,
    ...them,
  };
}

function chayKichBan(ten, tz, them = {}) {
  const r = spawnSync(process.execPath, ['--import', HOOK, KICH_BAN, ten], {
    cwd: THU_MUC_SERVER, env: moiTruong(tz, them), encoding: 'utf8', timeout: 60_000,
  });
  const dong = String(r.stdout).trim().split('\n').pop();
  let kq;
  try { kq = JSON.parse(dong); } catch {
    throw new Error(`kịch bản ${ten} không trả JSON (mã ${r.status}):\n${r.stdout}\n${r.stderr}`);
  }
  if (kq.loi) throw new Error(`kịch bản ${ten} lỗi: ${kq.loi}\n${r.stderr}`);
  return kq;
}

/* ---------------------------------------------------------------------------
   A1, A2 (+ B2, B4): hạn xử lý đúng với MỌI cặp múi giờ Node / kho
   --------------------------------------------------------------------------- */
const CAP_MUI_GIO = [
  { ten: 'A1 — Node UTC, kho +07:00', node: 'UTC', kho: '+07:00' },
  { ten: 'A2 — Node +07:00, kho UTC', node: VN, kho: '+00:00' },
  { ten: 'cùng UTC', node: 'UTC', kho: '+00:00' },
  { ten: 'cùng +07:00', node: VN, kho: '+07:00' },
];

function kiemHan(kqGhi, kqDoc, nhan) {
  assert.equal(kqDoc.status, 200, `${nhan}: trang tổng quan trả ${kqDoc.status}`);
  /* Chỉ hồ sơ quá hạn 1 giờ là quá hạn — còn 2 giờ, 6 giờ KHÔNG bị tính quá hạn */
  assert.equal(Number(kqDoc.dieuHanh.qua_han), 1, `${nhan}: số quá hạn (thẻ điều hành) — ${JSON.stringify(kqDoc.dieuHanh)}`);
  assert.equal(Number(kqDoc.sla.overdue_count), 1, `${nhan}: số quá hạn (SLA) — ${JSON.stringify(kqDoc.sla)}`);
  /* Sắp hạn trong 3 ngày: còn 2 giờ, 6 giờ, 2 ngày */
  assert.equal(Number(kqDoc.dieuHanh.sap_han), 3, `${nhan}: số sắp hạn — ${JSON.stringify(kqDoc.dieuHanh)}`);
  /* Danh sách việc gấp: hồ sơ CÒN hạn không được gắn nhãn quá hạn. (Nhãn tính theo số
     NGÀY lịch quá hạn — quá hạn 1 giờ trong cùng ngày vẫn là 0 ngày: cách hiện có, ngoài
     phạm vi BUG-068.) */
  const quaHan = kqDoc.canGap.filter((x) => x.quaHan).map((x) => x.ma);
  assert.deepEqual(quaHan.filter((m) => m !== 'qua-han-1-gio'), [],
    `${nhan}: danh sách việc gấp gắn nhãn quá hạn cho hồ sơ còn hạn — ${JSON.stringify(kqDoc.canGap)}`);
  for (const [ma, han] of Object.entries(kqGhi.han)) {
    /* DATETIME không giữ phần lẻ giây -> lệch tối đa 1 s do làm tròn */
    assert.ok(Math.abs(kqDoc.dong[ma].han - han) <= 1000,
      `${nhan}: hạn của ${ma} đọc ra lệch ${(kqDoc.dong[ma].han - han) / 3600_000} giờ so với lúc ghi`);
    /* Giờ tạo (kho tự điền) đọc ra đúng lúc ghi */
    const lechTao = kqDoc.dong[ma].taoLuc - kqGhi.batDau;
    assert.ok(lechTao > -2000 && lechTao < 120_000,
      `${nhan}: giờ tạo của ${ma} đọc ra lệch ${(lechTao / 3600_000).toFixed(2)} giờ`);
  }
  /* B2: hạn = lúc tạo + đúng số ngày xử lý */
  const d = kqDoc.dong['con-15-ngay'];
  assert.ok(Math.abs(d.han - d.taoLuc - 15 * 86_400_000) < 120_000,
    `${nhan}: hạn 15 ngày đọc ra cách giờ tạo ${((d.han - d.taoLuc) / 86_400_000).toFixed(3)} ngày`);
}

for (const cap of CAP_MUI_GIO) {
  test(`BUG-068 ${cap.ten}: hồ sơ còn 2 giờ / 6 giờ không bị tính quá hạn, giờ tạo đúng`, async (t) => {
    if (lyDoBoQua) return t.skip(lyDoBoQua);
    await chayLenh('DELETE FROM submissions');
    await datMuiGioKho(cap.kho);
    const ghi = chayKichBan('ghi-han', cap.node);
    const doc = chayKichBan('doc-han', cap.node);
    kiemHan(ghi, doc, cap.ten);
    /* Ghi ở múi giờ này, đọc ở múi giờ kia của Node: vẫn đúng (hai máy chủ khác TZ) */
    const docKhac = chayKichBan('doc-han', cap.node === 'UTC' ? VN : 'UTC');
    kiemHan(ghi, docKhac, `${cap.ten} (đọc ở TZ khác)`);
  });
}

/* ---------------------------------------------------------------------------
   B1: dữ liệu đã ghi theo cách CŨ không bị lệch thêm.
   Kho đang chạy thật (Render + Aiven) là Node UTC + kho UTC: hàng cũ là giờ UTC thô.
   --------------------------------------------------------------------------- */
test('BUG-068 B1: hàng ghi bằng mã cũ (Node UTC, kho UTC — Render + Aiven) đọc ra đúng sau bản vá', async (t) => {
  if (lyDoBoQua) return t.skip(lyDoBoQua);
  await chayLenh('DELETE FROM submissions');
  await datMuiGioKho('+00:00');
  const ghi = chayKichBan('ghi-han-cu', 'UTC');
  for (const tz of ['UTC', VN]) kiemHan(ghi, chayKichBan('doc-han', tz), `dữ liệu cũ, đọc với Node ${tz}`);
  /* Kho mới (vDBS) đặt +07:00 sau khi chép dữ liệu cũ sang: hàng cũ vẫn đọc đúng */
  await datMuiGioKho('+07:00');
  for (const tz of ['UTC', VN]) kiemHan(ghi, chayKichBan('doc-han', tz), `dữ liệu cũ chép sang kho +07:00, Node ${tz}`);
});

/* ---------------------------------------------------------------------------
   A3: "hôm nay" và mọi thống kê theo ngày đổi ngày lúc NỬA ĐÊM GIỜ VIỆT NAM, khớp với
   trần SMS (ngayVN). Kho và Node cùng UTC — lỗi xảy ra cả khi hai bên cùng múi giờ.
   --------------------------------------------------------------------------- */
test('BUG-068 A3: cả hai UTC — 00:30 sáng giờ VN đã là ngày mới ở mọi chỗ đếm theo ngày', async (t) => {
  if (lyDoBoQua) return t.skip(lyDoBoQua);
  const moc = Date.UTC(2026, 11, 22, 17, 30) / 1000;   // 2026-12-23 00:30 giờ VN
  const ngaySms = new Intl.DateTimeFormat('en-CA', { timeZone: VN }).format(new Date(moc * 1000));
  assert.equal(ngaySms, '2026-12-23');
  for (const tzNode of ['UTC', VN]) {
    await datMuiGioKho('+00:00');
    await chayLenh('DELETE FROM submissions');
    await chayLenh('DELETE FROM site_visits');
    await chayLenh('DELETE FROM staff_activity_logs');
    /* Giá trị thô trong kho là giờ UTC (cách mã ghi khi phiên kết nối ở UTC — Render + Aiven) */
    await chayLenh(`INSERT INTO submissions (tracking_code, status, created_at) VALUES
      ('hom-truoc-23h', 'received', '2026-12-22 16:00:00'),
      ('hom-nay-0h20', 'received', '2026-12-22 17:20:00')`);
    await chayLenh(`INSERT INTO staff_activity_logs (staff_id, action, created_at) VALUES
      (1, 'login', '2026-12-22 16:00:00'), (1, 'login', '2026-12-22 17:20:00')`);
    const kq = chayKichBan('ngay-vn', tzNode, { KHO_GIA_GIO: String(moc) });
    const nhan = `Node ${tzNode}`;
    assert.equal(kq.ghiNhan, 200, nhan);
    assert.deepEqual(kq.ngayLuotXem, [ngaySms], `${nhan}: lượt xem trang ghi vào ngày nào (trần SMS: ${ngaySms})`);
    assert.equal(kq.khachHomNay, 1, `${nhan}: khách hôm nay ở trang chủ`);
    assert.equal(kq.ngayHoatDong, 2, `${nhan}: số ngày hoạt động (22 và 23/12 giờ VN)`);
    assert.equal(kq.homNayTongQuan, 1, `${nhan}: "hôm nay" ở trang tổng quan chỉ đếm tin 00:20`);
    assert.equal(kq.baoCaoStatus, 200, nhan);
    assert.equal(kq.tongBaoCao, 2, `${nhan}: báo cáo 22–23/12 có đủ hai tin`);
    assert.deepEqual(kq.theoNgay, [['2026-12-22', 1], ['2026-12-23', 1]], `${nhan}: báo cáo theo ngày`);
    assert.deepEqual(kq.theoGio, [[0, 1], [23, 1]], `${nhan}: báo cáo theo khung giờ (giờ VN)`);
    assert.deepEqual(kq.theoThu, [[3, 1], [4, 1]], `${nhan}: báo cáo theo thứ (22/12 thứ Ba, 23/12 thứ Tư)`);
    assert.equal(kq.tongBaoCaoNgay23, 1, `${nhan}: lọc báo cáo đúng một ngày 23/12`);
    assert.equal(kq.chiTietNgay23, 1, `${nhan}: xuất chi tiết đúng một ngày 23/12`);
    assert.equal(kq.nhatKyStatus, 200, nhan);
    assert.deepEqual(kq.nhatKyTheoNgay, [['2026-12-22', 1], ['2026-12-23', 1]], `${nhan}: nhật ký theo ngày`);
  }
});

/* ---------------------------------------------------------------------------
   A4 + B3 + B5: phát hiện lúc khởi động, ở CẢ BA điểm khởi động
   --------------------------------------------------------------------------- */
const DIEM_KHOI_DONG = [
  { tep: 'src/index.js', tuChoi: true },
  { tep: 'src/may-chu-can-bo.js', tuChoi: true },
  { tep: 'src/may-chu-cong-khai.js', tuChoi: false },
];
const DONG_DO_GIO = (s) => s.split('\n').some((d) => d.includes('🔴') && /(đồng hồ|múi giờ)/i.test(d));

/* BUG-069: máy chủ cán bộ từ chối chạy nếu kho thiếu bốn trigger nhật ký chỉ ghi thêm. Kho
   tối giản của tệp này không giữ trigger thường trực (test A3 ở trên xoá staff_activity_logs
   giữa các kịch bản) — gắn đúng bốn câu của database/ ngay trước mỗi lần khởi động. */
async function datTriggerNhatKy() {
  for (const tep of ['nang_cap_v27.sql', 'nang_cap_v28.sql']) {
    const sql = fs.readFileSync(path.join(THU_MUC_SERVER, '..', 'database', tep), 'utf8');
    for (const m of sql.matchAll(/CREATE TRIGGER (trg_(?:nhat_ky|ghi_chu)_khong_(?:sua|xoa))\b[^;]*;/g)) {
      await chayLenh(`DROP TRIGGER IF EXISTS ${m[1]}`);
      await chayLenh(m[0]);
    }
  }
}

/** Chạy một điểm khởi động; trả { thoat, ra } khi tiến trình tự thoát hoặc sau khi đã nghe cổng + chờ thêm */
async function khoiDong(tep, tz, them = {}, { choThemMs = 2500, hanMs = 30_000 } = {}) {
  await datTriggerNhatKy();
  return new Promise((ok) => {
    const p = spawn(process.execPath, ['--import', HOOK, tep], {
      cwd: THU_MUC_SERVER,
      env: moiTruong(tz, {
        NODE_ENV: 'development', JWT_SECRET: TEST_JWT_SECRET, HASH_PEPPER: TEST_PEPPER,
        ENCRYPTION_KEY: TEST_ENCRYPTION_KEY, HOST: '127.0.0.1', PORT: '0', ADMIN_PORT: '0', ...them,
      }),
    });
    let ra = '';
    let xong = false;
    const ket = (thoat) => { if (xong) return; xong = true; clearTimeout(h); p.kill('SIGKILL'); ok({ thoat, ra }); };
    const h = setTimeout(() => ket('het-han'), hanMs);
    const nghe = (b) => {
      ra += b;
      if (/chạy (ở cổng|tại)/.test(ra) && !nghe.daHen) { nghe.daHen = true; setTimeout(() => ket('dang-chay'), choThemMs); }
    };
    p.stdout.on('data', nghe);
    p.stderr.on('data', nghe);
    p.on('exit', (code) => ket(code));
  });
}

for (const d of DIEM_KHOI_DONG) {
  test(`BUG-068 A4 ${d.tep}: đồng hồ kho lệch 2 giờ -> ${d.tuChoi ? 'TỪ CHỐI khởi động' : 'báo đỏ'}`, async (t) => {
    if (lyDoBoQua) return t.skip(lyDoBoQua);
    await datMuiGioKho('+00:00');
    const kq = await khoiDong(d.tep, 'UTC', { KHO_LECH_GIAY: '7200' });
    assert.ok(DONG_DO_GIO(kq.ra), `phải có dòng đỏ nói về đồng hồ/múi giờ kho:\n${kq.ra}`);
    if (d.tuChoi) assert.equal(kq.thoat, 1, `phải thoát mã 1, thực tế: ${kq.thoat}\n${kq.ra}`);
    else assert.equal(kq.thoat, 'dang-chay', `máy chủ công khai vẫn nhận tin (thực tế: ${kq.thoat})\n${kq.ra}`);
  });

  test(`BUG-068 A4 ${d.tep}: phiên kết nối không được ghim múi giờ (kho +07:00) -> ${d.tuChoi ? 'TỪ CHỐI' : 'báo đỏ'}`, async (t) => {
    if (lyDoBoQua) return t.skip(lyDoBoQua);
    await datMuiGioKho('+07:00');
    const kq = await khoiDong(d.tep, 'UTC', { KHO_GO_GHIM: '1' });
    assert.ok(DONG_DO_GIO(kq.ra), `phải có dòng đỏ nói về múi giờ:\n${kq.ra}`);
    if (d.tuChoi) assert.equal(kq.thoat, 1, `phải thoát mã 1, thực tế: ${kq.thoat}\n${kq.ra}`);
    else assert.equal(kq.thoat, 'dang-chay', `thực tế: ${kq.thoat}\n${kq.ra}`);
  });

  test(`BUG-068 A4 ${d.tep}: Node UTC + kho +07:00 (cấu hình thật trên Viettel) vẫn khởi động, không báo đỏ`, async (t) => {
    if (lyDoBoQua) return t.skip(lyDoBoQua);
    await datMuiGioKho('+07:00');
    const kq = await khoiDong(d.tep, 'UTC');
    assert.equal(kq.thoat, 'dang-chay', `phải chạy, thực tế: ${kq.thoat}\n${kq.ra}`);
    assert.ok(!DONG_DO_GIO(kq.ra), `không được báo đỏ:\n${kq.ra}`);
  });
}

/* Kho chưa lên lúc khởi động -> phép kiểm KHÔNG được bỏ qua: chạy lại tới khi kho trả lời */
test('BUG-068 A4: kho chưa lên lúc khởi động máy chủ cán bộ — kho lên sau, đồng hồ lệch -> vẫn tự dừng', async (t) => {
  if (lyDoBoQua) return t.skip(lyDoBoQua);
  await datMuiGioKho('+00:00');
  const cong = await new Promise((ok) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const c = s.address().port; s.close(() => ok(c)); }); });
  let chuyen = null;
  const hen = setTimeout(() => {
    chuyen = net.createServer((vao) => {
      const ra = net.connect(kho.cong, '127.0.0.1');
      vao.pipe(ra).pipe(vao);
      vao.on('error', () => ra.destroy()); ra.on('error', () => vao.destroy());
    }).listen(cong, '127.0.0.1');
  }, 3000);
  try {
    const kq = await khoiDong('src/may-chu-can-bo.js', 'UTC', { DB_PORT: String(cong), KHO_LECH_GIAY: '7200' },
      { choThemMs: 40_000, hanMs: 45_000 });
    assert.equal(kq.thoat, 1, `phải tự dừng khi kho lên và phép kiểm thấy lệch, thực tế: ${kq.thoat}\n${kq.ra}`);
    assert.ok(DONG_DO_GIO(kq.ra), kq.ra);
  } finally {
    clearTimeout(hen);
    chuyen?.close();
  }
});

/* B5: phép kiểm múi giờ không có công tắc tắt nào qua biến môi trường */
test('BUG-068 B5: phép kiểm và phần ghim múi giờ không đọc biến môi trường nào', () => {
  const ma = fs.readFileSync(path.join(THU_MUC_SERVER, 'src/lib/gio-vn.js'), 'utf8');
  assert.doesNotMatch(ma, /process\.env/);
  const db = fs.readFileSync(path.join(THU_MUC_SERVER, 'src/db.js'), 'utf8');
  const bien = [...db.matchAll(/process\.env\.([A-Z_]+)/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(bien)].filter((b) => !/^DB_/.test(b)), [], 'db.js chỉ đọc biến DB_*');
});

/* ---------------------------------------------------------------------------
   B6 + B1: bản sao lưu ghi lại đúng giá trị thô trong kho, máy chạy ở múi giờ nào cũng vậy
   (systemd ghim TZ=Asia/Ho_Chi_Minh — bản sao lưu nạp lại không được lệch 7 giờ)
   --------------------------------------------------------------------------- */
test('BUG-068 B6: sao lưu (scripts-sao-luu.js) ghi đúng giá trị thô, TZ nào cũng vậy', async (t) => {
  if (lyDoBoQua) return t.skip(lyDoBoQua);
  await datMuiGioKho('+07:00');
  await chayLenh('DELETE FROM submissions');
  await chayLenh(`INSERT INTO submissions (tracking_code, status, created_at, deadline_at) VALUES
    ('sao-luu', 'received', '2026-12-22 16:05:09', '2027-01-06 16:05:09')`);
  for (const tz of ['UTC', VN]) {
    const tam = fs.mkdtempSync(path.join(os.tmpdir(), 'sao-luu-bug068-'));
    try {
      const r = spawnSync(process.execPath, ['--import', path.join(THU_MUC_SERVER, 'tests/gia-lap/dich-sao-luu-tam.js'), 'scripts-sao-luu.js'], {
        cwd: THU_MUC_SERVER, env: moiTruong(tz, { SAO_LUU_TAM: tam }), encoding: 'utf8', timeout: 60_000,
      });
      assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
      const tep = fs.readdirSync(tam).filter((f) => f.endsWith('.sql'));
      assert.equal(tep.length, 1);
      const noiDung = fs.readFileSync(path.join(tam, tep[0]), 'utf8');
      assert.match(noiDung, /'sao-luu'[^\n]*'2026-12-22 16:05:09'[^\n]*'2027-01-06 16:05:09'/,
        `Node ${tz}: bản sao lưu phải giữ nguyên giá trị thô`);
    } finally {
      fs.rmSync(tam, { recursive: true, force: true });
    }
  }
});

/* ---------------------------------------------------------------------------
   Soát tĩnh: không còn chỗ nào lấy NGÀY/GIỜ theo đồng hồ của phiên kết nối kho
   (từ bản vá, phiên kho ở UTC — ngày Việt Nam phải đi qua src/lib/gio-vn.js)
   --------------------------------------------------------------------------- */
function tepJs(thuMuc) {
  return fs.readdirSync(thuMuc, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(thuMuc, e.name);
    if (e.isDirectory()) return tepJs(p);
    return e.name.endsWith('.js') ? [p] : [];
  });
}
test('BUG-068 A3: mã nguồn không lấy ngày/giờ lịch thẳng từ kho (CURDATE, DATE(cột), HOUR(cột)...)', () => {
  /* Chữ HOA: câu SQL trong dự án viết hoa; `new Date(` của JS không khớp */
  const CAM = [
    /\b(CURDATE|CURTIME|CURRENT_DATE|CURRENT_TIME|LOCALTIME)\b/,
    /\b(DATE|HOUR|DAYOFWEEK|DAYOFMONTH|DAYOFYEAR|WEEKDAY|WEEK|MONTH|YEAR|DAY|DATE_FORMAT|DATEDIFF)\(\s*(NOW\(|[a-z_]+(\.[a-z_]+)?\s*[),])/,
  ];
  const vi = [];
  for (const f of tepJs(path.join(THU_MUC_SERVER, 'src'))) {
    if (f.endsWith(`${path.sep}gio-vn.js`)) continue;
    fs.readFileSync(f, 'utf8').split('\n').forEach((dong, i) => {
      if (CAM.some((re) => re.test(dong))) vi.push(`${path.relative(THU_MUC_SERVER, f)}:${i + 1}: ${dong.trim()}`);
    });
  }
  assert.deepEqual(vi, [], 'các chỗ này lấy ngày theo đồng hồ phiên kho, không theo giờ VN');
});

/* ---------------------------------------------------------------------------
   Trọng tài phiên FIX (vòng 2): máy chủ hiểu from/to, tu/den là NGÀY VIỆT NAM — giao diện
   cán bộ phải gửi mặc định "hôm nay" theo ngày Việt Nam. toISOString() là ngày UTC: từ
   00:00 tới 07:00 giờ VN nó còn là hôm qua, trang Báo cáo / Nhật ký mặc định bỏ sót mọi
   thứ của hôm nay — kể cả dòng nhật ký tra danh tính vừa xảy ra.
   --------------------------------------------------------------------------- */
test('BUG-068 A3: giao diện Báo cáo và Nhật ký lấy "hôm nay" theo ngày Việt Nam, không theo ngày UTC', () => {
  const GOC = path.resolve(THU_MUC_SERVER, '..');
  for (const tep of ['src/pages/admin/AdminReportsPage.tsx', 'src/pages/admin/AdminLogsPage.tsx']) {
    const ma = fs.readFileSync(path.join(GOC, tep), 'utf8');
    assert.doesNotMatch(ma, /toISOString\(\)\.slice\(0,\s*10\)/, `${tep}: ngày mặc định lấy theo UTC`);
    assert.match(ma, /ngayVN/, `${tep}: phải dùng hàm ngày Việt Nam (src/utils/ngayVN.ts)`);
  }
  const ham = fs.readFileSync(path.join(GOC, 'src/utils/ngayVN.ts'), 'utf8');
  assert.match(ham, /timeZone:\s*'Asia\/Ho_Chi_Minh'/);
});

/* Kho lên SAU máy chủ cán bộ: từ lúc kho trả lời tới lần kiểm lại kế tiếp, phần cán bộ không
   được phục vụ bằng đồng hồ chưa kiểm — trả 503 "thử lại sau" cho tới khi kiểm xong. */
test('BUG-068 A4: kho lên sau, CHƯA kiểm giờ xong -> phần cán bộ trả 503, không phục vụ', async (t) => {
  if (lyDoBoQua) return t.skip(lyDoBoQua);
  await datMuiGioKho('+00:00');
  const congTrong = () => new Promise((ok) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const c = s.address().port; s.close(() => ok(c)); }); });
  const cong = await congTrong();
  const congMayChu = await congTrong();
  const p = spawn(process.execPath, ['--import', HOOK, 'src/may-chu-can-bo.js'], {
    cwd: THU_MUC_SERVER,
    env: moiTruong('UTC', {
      NODE_ENV: 'development', JWT_SECRET: TEST_JWT_SECRET, HASH_PEPPER: TEST_PEPPER,
      ENCRYPTION_KEY: TEST_ENCRYPTION_KEY, HOST: '127.0.0.1', ADMIN_PORT: String(congMayChu), DB_PORT: String(cong),
    }),
  });
  let ra = '';
  p.stdout.on('data', (b) => { ra += b; });
  p.stderr.on('data', (b) => { ra += b; });
  let chuyen = null;
  try {
    const han = Date.now() + 20_000;
    while (!/chạy ở cổng/.test(ra) && Date.now() < han) await new Promise((ok) => setTimeout(ok, 100));
    assert.match(ra, /chạy ở cổng/, `máy chủ cán bộ phải nghe cổng khi kho chưa lên:\n${ra}`);
    /* Kho lên ngay bây giờ — trước lần kiểm lại kế tiếp */
    chuyen = net.createServer((vao) => {
      const ra2 = net.connect(kho.cong, '127.0.0.1');
      vao.pipe(ra2).pipe(vao);
      vao.on('error', () => ra2.destroy()); ra2.on('error', () => vao.destroy());
    }).listen(cong, '127.0.0.1');
    const r = await fetch(`http://127.0.0.1:${congMayChu}/api/admin/dashboard/stats`);
    assert.equal(r.status, 503, `chưa kiểm giờ kho mà phần cán bộ trả ${r.status}\n${ra}`);
    const dn = await fetch(`http://127.0.0.1:${congMayChu}/api/auth/login`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"username":"a","password":"b"}',
    });
    assert.equal(dn.status, 503, `chưa kiểm giờ kho mà đăng nhập trả ${dn.status}`);
  } finally {
    p.kill('SIGKILL');
    chuyen?.close();
  }
});

/* B1 — tài liệu phải cho biết kho đang ở trường hợp nào, đo CẢ HAI nguồn giờ của mã cũ:
   cột kho tự điền (created_at: múi giờ kho) và cột máy chủ Node ghi (deadline_at: múi giờ
   tiến trình Node). Chỉ đo một nguồn thì dữ liệu ghi lúc Node +07, kho UTC lọt qua (trọng tài). */
test('BUG-068 B1: hướng dẫn C3b đo cả giờ kho tự điền lẫn giờ máy chủ ghi', () => {
  const tl = fs.readFileSync(path.resolve(THU_MUC_SERVER, '../docs/HUONG-DAN-TRIEN-KHAI.md'), 'utf8');
  const c3b = tl.slice(tl.indexOf('### C3b.'), tl.indexOf('### C4.'));
  assert.ok(c3b.length > 0, 'thiếu mục C3b');
  assert.match(c3b, /staff_activity_logs/, 'C3b phải đo cột kho tự điền');
  assert.match(c3b, /deadline_at/, 'C3b phải đo cột máy chủ Node ghi (hạn xử lý)');
});
