/**
 * P136 — LÃNH ĐẠO ĐỔI KÊNH GỬI MÃ XÁC MINH SỐ VÀ TRẦN TIN/NGÀY TRÊN TRANG CÁN BỘ
 *
 * Người vận hành yêu cầu: chỉ dùng MỘT kênh (Zalo hoặc SMS), đổi bằng nút trong trang
 * cán bộ, tự sửa trần tổng số tin mỗi ngày.
 *
 * Điều phải giữ:
 *   1. Chỉ lãnh đạo (Trưởng, Phó) xem / đổi — mỗi lần đổi ghi nhật ký (ai, cũ -> mới).
 *   2. Máy chủ vẫn là trần cứng: chỉ chọn được kênh có trong KENH_XAC_MINH_SDT (khoá
 *      nằm ở máy chủ); trần tin chỉ đặt được 0..XAC_MINH_TRAN_NGAY. Tài khoản cán bộ
 *      bị chiếm không mở được kênh mới, không đốt quá trần máy chủ.
 *   3. Đổi xong là có hiệu lực: chỉ đúng kênh đã chọn được gửi; trần mới chặn đúng.
 *      Máy chủ công khai (tiến trình khác) đọc lại từ CSDL theo chu kỳ.
 *   4. Trần 0 = tạm dừng gửi mã; đang bắt buộc xác minh thì tin có tên bị từ chối
 *      rõ ràng (P134), tố giác ẩn danh vẫn nhận.
 *   5. Chưa chạy nang_cap_v42.sql: máy chủ chạy như cũ theo biến môi trường, lưu thì 503.
 */
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { datBienMoiTruongHopLe, TEST_JWT_SECRET } from './helpers-test.js';
import { BO_QUA, dungCsdl, goi as goiGoc, donCoTen, TRUONG, PHO, CAN_BO } from './khung-sqlite.js';

datBienMoiTruongHopLe();

const { pool } = await import('../src/db.js');
const { signAccessToken } = await import('../src/lib/token.js');
const ch = await import('../src/lib/cau-hinh-gui-ma.js');
const xm = await import('../src/routes/xac-minh-sdt.js');
const { default: submissionsRouter } = await import('../src/routes/submissions.js');
const { default: adminRouter } = await import('../src/routes/admin/index.js');
const { dangKyKenh } = await import('../src/lib/kenh-gui-ma.js');

/* Hai kênh giả ghi lại tin đã gửi */
const daGui = [];
const maDaGui = new Map();
for (const ten of ['zalo', 'sms']) {
  dangKyKenh(ten, { guiMa: async ({ soDienThoai, ma }) => { daGui.push(ten); maDaGui.set(soDienThoai, ma); return { ok: true }; } });
}

const BANG = `CREATE TABLE cau_hinh (khoa TEXT PRIMARY KEY, gia_tri TEXT NOT NULL, sua_boi INT, sua_luc TEXT NOT NULL)`;

const app = express();
app.set('trust proxy', 1);
app.use(express.json());
app.use('/api/xac-minh-sdt', xm.default);
app.use('/api/submissions', submissionsRouter);
const server = app.listen(0);
test.after(() => server.close());

let ctl;
beforeEach(() => {
  process.env.KENH_XAC_MINH_SDT = 'zalo,sms';
  delete process.env.XAC_MINH_TRAN_NGAY;
  delete process.env.XAC_MINH_SDT_BAT_BUOC;
  daGui.length = 0;
  maDaGui.clear();
  ch._datLaiChoTest();
  if (!BO_QUA) ctl = dungCsdl(pool, { themCau: [BANG] });
});
afterEach(() => { delete process.env.XAC_MINH_SDT_BAT_BUOC; });

const canBo = (staff, method, body) => goiGoc({ duongGoc: '/api/admin', router: adminRouter, staff, signAccessToken, method, duong: '/gui-ma', body });

let soIp = 0;
const ipMoi = () => `10.136.${(++soIp >> 8) & 255}.${soIp & 255}`;
async function nguoiDan(duong, body, method = 'POST') {
  const r = await fetch(`http://127.0.0.1:${server.address().port}/api${duong}`, {
    method, headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ipMoi() },
    body: method === 'GET' ? undefined : JSON.stringify(body),
  });
  return { status: r.status, body: await r.json().catch(() => null) };
}
const phieuCu = () => jwt.sign({ purpose: 'mo_form', iat: Math.floor(Date.now() / 1000) - 60 }, TEST_JWT_SECRET, { expiresIn: '2h', jwtid: crypto.randomUUID() });
const guiMa = (so) => nguoiDan('/xac-minh-sdt/gui-ma', { soDienThoai: so, phieuMoForm: phieuCu(), deviceId: crypto.randomUUID(), huaTrungTinh: false });
const dong = () => Object.fromEntries(ctl.db.prepare('SELECT khoa, gia_tri FROM cau_hinh').all().map((r) => [r.khoa, r.gia_tri]));

/* ---- 1. Quyền -------------------------------------------------------------- */
test('cán bộ thường không xem, không đổi được (403); không ghi gì', { skip: BO_QUA }, async () => {
  assert.equal((await canBo(CAN_BO, 'GET')).status, 403);
  assert.equal((await canBo(CAN_BO, 'PUT', { kenh: 'sms', tranNgay: 5 })).status, 403);
  assert.deepEqual(dong(), {});
});

test('lãnh đạo xem: kênh máy chủ cho phép, kênh đang dùng, trần, trần tối đa, đã gửi hôm nay', { skip: BO_QUA }, async () => {
  const r = await canBo(PHO, 'GET');
  assert.equal(r.status, 200, r.text);
  assert.deepEqual(r.body.kenhChoPhep, ['zalo', 'sms']);
  assert.deepEqual(r.body.kenhDangDung, ['zalo', 'sms']);
  assert.equal(r.body.kenhDaChon, null);
  assert.equal(r.body.tranNgay, 500);
  assert.equal(r.body.tranToiDa, 500);
  assert.equal(r.body.daGuiHomNay, 0);
  assert.equal(r.body.coBang, true);
});

/* ---- 2. Máy chủ là trần cứng ---------------------------------------------- */
for (const [ten, body] of [
  ['kênh không có trong KENH_XAC_MINH_SDT', { kenh: 'speedsms' }],
  ['kênh "thu" (trả mã ra màn hình)', { kenh: 'thu' }],
  ['kênh kiểu lạ', { kenh: ['zalo'] }],
  ['trần âm', { tranNgay: -1 }],
  ['trần quá trần máy chủ', { tranNgay: 501 }],
  ['trần không phải số nguyên', { tranNgay: 2.5 }],
  ['trần dạng chữ', { tranNgay: '20' }],
  ['không có gì để đổi', {}],
]) {
  test(`đổi: ${ten} -> 400, không lưu`, { skip: BO_QUA }, async () => {
    const r = await canBo(TRUONG, 'PUT', body);
    assert.equal(r.status, 400, r.text);
    assert.deepEqual(dong(), {});
  });
}

test('trần máy chủ hạ xuống thấp hơn trần đã lưu -> dùng trần máy chủ', { skip: BO_QUA }, async () => {
  assert.equal((await canBo(TRUONG, 'PUT', { tranNgay: 300 })).status, 200);
  process.env.XAC_MINH_TRAN_NGAY = '50';
  assert.equal((await canBo(TRUONG, 'GET')).body.tranNgay, 50);
});

test('kênh đã chọn bị gỡ khỏi KENH_XAC_MINH_SDT -> dùng lại danh sách máy chủ, báo cho lãnh đạo', { skip: BO_QUA }, async () => {
  assert.equal((await canBo(TRUONG, 'PUT', { kenh: 'sms' })).status, 200);
  process.env.KENH_XAC_MINH_SDT = 'zalo';
  const r = await canBo(TRUONG, 'GET');
  assert.deepEqual(r.body.kenhDangDung, ['zalo']);
  assert.equal(r.body.kenhDaChon, 'sms');
  assert.match(r.body.canhBao, /không còn/);
});

/* ---- 3. Có hiệu lực, có nhật ký ------------------------------------------- */
test('chọn SMS: chỉ SMS được gửi, trang người dân chỉ thấy một kênh; nhật ký ghi ai đổi, cũ -> mới', { skip: BO_QUA }, async () => {
  const r = await canBo(TRUONG, 'PUT', { kenh: 'sms', tranNgay: 30 });
  assert.equal(r.status, 200, r.text);
  assert.deepEqual(dong(), { 'xac_minh_sdt.kenh': 'sms', 'xac_minh_sdt.tran_ngay': '30' });
  assert.deepEqual((await nguoiDan('/xac-minh-sdt/trang-thai', null, 'GET')).body.kenh, ['sms']);
  assert.equal((await guiMa(donCoTen(0).phone)).status, 200);
  assert.deepEqual(daGui, ['sms']);
  const nk = ctl.db.prepare("SELECT * FROM staff_activity_logs WHERE action = 'doi_cau_hinh_gui_ma'").all();
  assert.equal(nk.length, 1);
  assert.equal(nk[0].staff_id, TRUONG.id);
  assert.deepEqual(JSON.parse(nk[0].details), { kenh_cu: null, kenh_moi: 'sms', tran_cu: 500, tran_moi: 30 });
});

test('đổi qua lại Zalo <-> SMS', { skip: BO_QUA }, async () => {
  await canBo(TRUONG, 'PUT', { kenh: 'sms' });
  await canBo(TRUONG, 'PUT', { kenh: 'zalo' });
  assert.equal((await guiMa(donCoTen(1).phone)).status, 200);
  assert.deepEqual(daGui, ['zalo']);
  assert.equal(ctl.db.prepare("SELECT COUNT(*) AS n FROM staff_activity_logs WHERE action = 'doi_cau_hinh_gui_ma'").get().n, 2);
});

test('trần 2 tin/ngày: tin thứ 3 trong ngày bị chặn; GET báo đã gửi hôm nay = 2', { skip: BO_QUA }, async () => {
  assert.equal((await canBo(TRUONG, 'PUT', { tranNgay: 2 })).status, 200);
  assert.equal((await guiMa(donCoTen(0).phone)).status, 200);
  assert.equal((await guiMa(donCoTen(1).phone)).status, 200);
  assert.equal((await guiMa(donCoTen(2).phone)).status, 503);
  assert.equal(daGui.length, 2);
  assert.equal((await canBo(TRUONG, 'GET')).body.daGuiHomNay, 2);
});

test('máy chủ công khai là tiến trình khác: đọc lại cấu hình từ CSDL', { skip: BO_QUA }, async () => {
  ctl.db.prepare("INSERT INTO cau_hinh (khoa, gia_tri, sua_luc) VALUES ('xac_minh_sdt.kenh', 'sms', NOW())").run();
  assert.deepEqual(xm.trangThai().danhSach, ['zalo', 'sms'], 'chưa đọc lại mà đã đổi');
  await ch.napLaiCauHinhGuiMa(pool);
  assert.deepEqual(xm.trangThai().danhSach, ['sms']);
});

test('giá trị hỏng trong CSDL (sửa tay) -> bỏ qua, chạy theo máy chủ', { skip: BO_QUA }, async () => {
  ctl.db.prepare("INSERT INTO cau_hinh (khoa, gia_tri, sua_luc) VALUES ('xac_minh_sdt.kenh', 'kenh_la', NOW()), ('xac_minh_sdt.tran_ngay', 'nhieu', NOW())").run();
  await ch.napLaiCauHinhGuiMa(pool);
  assert.deepEqual(xm.trangThai().danhSach, ['zalo', 'sms']);
  assert.equal(ch.tranHieuLuc(500), 500);
});

/* ---- 4. Trần 0 = tạm dừng --------------------------------------------------- */
test('trần 0 -> tạm dừng gửi mã; đang bắt buộc thì tin có tên 503 rõ ràng, tố giác ẩn danh vẫn nhận', { skip: BO_QUA }, async () => {
  assert.equal((await canBo(TRUONG, 'PUT', { tranNgay: 0 })).status, 200);
  const tt = (await nguoiDan('/xac-minh-sdt/trang-thai', null, 'GET')).body;
  assert.equal(tt.bat, false);
  assert.equal((await guiMa(donCoTen(0).phone)).status, 503);
  process.env.XAC_MINH_SDT_BAT_BUOC = '1';
  const r = await nguoiDan('/submissions', donCoTen(1));
  assert.equal(r.status, 503, JSON.stringify(r.body));
  assert.equal(r.body.code, 'XAC_MINH_SDT_TAM_DUNG');
  const an = await nguoiDan('/submissions', {
    isAnonymous: true, category: 'to_giac',
    content: 'Khoảng 22 giờ tối qua tại bãi đất trống cuối hẻm 41 khu phố 3 có nhóm khoảng năm người tụ tập trao đổi gói nhỏ nghi là ma tuý, đi xe máy không biển số.',
  });
  assert.equal(an.status, 201, JSON.stringify(an.body));
});

/* ---- 5. Chưa chạy v42 --------------------------------------------------------- */
test('chưa có bảng cau_hinh: xem vẫn được (coBang=false), lưu 503, gửi mã chạy theo máy chủ', { skip: BO_QUA }, async () => {
  ctl.db.exec('DROP TABLE cau_hinh');
  await ch.napLaiCauHinhGuiMa(pool);
  const xem = await canBo(TRUONG, 'GET');
  assert.equal(xem.status, 200, xem.text);
  assert.equal(xem.body.coBang, false);
  assert.equal((await canBo(TRUONG, 'PUT', { kenh: 'sms' })).status, 503);
  assert.equal((await guiMa(donCoTen(3).phone)).status, 200);
  assert.deepEqual(daGui, ['zalo']);
});

/* ---- Lan can --------------------------------------------------------------- */
test('router chỉ lãnh đạo khai ở router.use(authorize(...LANH_DAO)); máy chủ công khai + bản gộp nạp lại cấu hình', () => {
  const goc = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src');
  assert.match(fs.readFileSync(path.join(goc, 'routes/admin/cau-hinh-gui-ma.js'), 'utf8'), /router\.use\(authorize\(\.\.\.LANH_DAO\)\)/);
  for (const t of ['index.js', 'may-chu-cong-khai.js']) {
    assert.match(fs.readFileSync(path.join(goc, t), 'utf8'), /^\s*batNapCauHinhGuiMa\(pool\);/m, `${t} không nạp lại cấu hình gửi mã`);
  }
});

/* ---- /security-review P135+P136: đã hứa người gửi "Verify" thì không rơi sang kênh lộ tên đơn vị ---- */
let speedTuChoi = false;
dangKyKenh('speedsms', {
  guiMa: async ({ soDienThoai, ma }) => {
    if (speedTuChoi) return { ok: false, lyDo: 'speedsms_300' };
    daGui.push('speedsms'); maDaGui.set(soDienThoai, ma); return { ok: true };
  },
});

test('đã báo bà con người gửi là "Verify": SpeedSMS từ chối (hết tiền) thì KHÔNG tự gửi sang Zalo của đơn vị', { skip: BO_QUA }, async () => {
  process.env.KENH_XAC_MINH_SDT = 'speedsms,zalo';
  speedTuChoi = true;
  try {
    assert.equal((await nguoiDan('/xac-minh-sdt/trang-thai', null, 'GET')).body.tenGuiTrungTinh, true);
    const r = await guiMa(donCoTen(0).phone);
    assert.equal(r.status, 502, JSON.stringify(r.body));
    assert.deepEqual(daGui, [], 'đã gửi qua kênh hiện tên đơn vị sau khi hứa "Verify"');
  } finally { speedTuChoi = false; }
});

test('trang còn giữ kênh cũ (speedsms) mà lãnh đạo vừa đổi sang Zalo: xin mã kèm kênh cũ -> 400 KENH_CHUA_MO, không gửi', { skip: BO_QUA }, async () => {
  process.env.KENH_XAC_MINH_SDT = 'speedsms,zalo';
  assert.equal((await canBo(TRUONG, 'PUT', { kenh: 'zalo' })).status, 200);
  const r = await nguoiDan('/xac-minh-sdt/gui-ma', { soDienThoai: donCoTen(1).phone, phieuMoForm: phieuCu(), deviceId: crypto.randomUUID(), huaTrungTinh: false, kenh: 'speedsms' });
  assert.equal(r.status, 400, JSON.stringify(r.body));
  assert.equal(r.body.code, 'KENH_CHUA_MO');
  assert.deepEqual(daGui, []);
});
