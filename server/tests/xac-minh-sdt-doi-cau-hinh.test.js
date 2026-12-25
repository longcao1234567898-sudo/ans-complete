/**
 * BUG-074 — TRANG ĐÃ HỨA "NGƯỜI GỬI LÀ VERIFY", CẤU HÌNH ĐỔI KHI TRANG ĐANG MỞ
 *
 * Trang tải /trang-thai lúc mở rồi giữ (tới 5 phút hoặc lâu hơn). Trong lúc đó người vận hành
 * khai brandname riêng / đổi danh sách kênh rồi khởi động lại, hoặc lãnh đạo chọn kênh khác trên
 * trang cán bộ (hiệu lực ngay). Máy chủ không được xét lời hứa theo cấu hình LÚC GỬI — phải xét
 * theo điều TRANG ĐÃ HIỆN. Trang đã hứa trung tính mà tin sắp đi qua kênh hiện tên đơn vị thì
 * hỏi lại (409 CAN_XAC_NHAN_HIEN_TEN, cùng chốt với BUG-064). Không biết trang đã hiện gì (giao
 * diện cũ không gửi trường mới) thì coi như ĐÃ HỨA trung tính — không coi là đồng ý (A7).
 *
 * Nhóm A: đường đã hỏng phải hết hỏng. Nhóm B: những gì không được làm hỏng.
 * Kịch bản gốc: RA-SOAT P178, ca RS2-a (A1) và RS2-b (A2).
 */
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { datBienMoiTruongHopLe, TEST_JWT_SECRET } from './helpers-test.js';
import { BO_QUA, dungCsdl } from './khung-sqlite.js';

datBienMoiTruongHopLe();

const { pool } = await import('../src/db.js');
const xm = await import('../src/routes/xac-minh-sdt.js');
const ch = await import('../src/lib/cau-hinh-gui-ma.js');
const { dangKyKenh } = await import('../src/lib/kenh-gui-ma.js');

/* Kênh giả ghi lại tin đã gửi */
const daGui = [];
for (const ten of ['zalo', 'sms', 'speedsms']) dangKyKenh(ten, { guiMa: async () => { daGui.push(ten); return { ok: true }; } });

const BANG = `CREATE TABLE cau_hinh (khoa TEXT PRIMARY KEY, gia_tri TEXT NOT NULL, sua_boi INT, sua_luc TEXT NOT NULL)`;

beforeEach(() => {
  process.env.KENH_XAC_MINH_SDT = 'speedsms,sms';
  delete process.env.SPEEDSMS_SENDER;
  delete process.env.XAC_MINH_TRAN_NGAY;
  delete process.env.XAC_MINH_SDT_BAT_BUOC;
  daGui.length = 0;
  ch._datLaiChoTest();
  if (!BO_QUA) dungCsdl(pool, { themCau: [BANG] });
});

const app = express();
app.set('trust proxy', 1);
app.use(express.json());
app.use('/api/xac-minh-sdt', xm.default);
const server = app.listen(0);
test.after(() => server.close());

let soIp = 0;
const ipMoi = () => `10.74.${(++soIp >> 8) & 255}.${soIp & 255}`;
let soSdt = 0;
const sdtMoi = () => `09${String(7400000 + 7919 * ++soSdt).padStart(8, '0').slice(-8)}`;
const phieuCu = () => jwt.sign({ purpose: 'mo_form', iat: Math.floor(Date.now() / 1000) - 60 }, TEST_JWT_SECRET, { expiresIn: '2h', jwtid: crypto.randomUUID() });

async function goi(duong, body) {
  const r = await fetch(`http://127.0.0.1:${server.address().port}/api/xac-minh-sdt${duong}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ipMoi() },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: r.status, body: await r.json().catch(() => null) };
}
const trangThai = async () => (await goi('/trang-thai')).body;
const guiMa = (soDienThoai, them = {}) => goi('/gui-ma', { soDienThoai, phieuMoForm: phieuCu(), deviceId: crypto.randomUUID(), ...them });
const MA = 'CAN_XAC_NHAN_HIEN_TEN';

/** Bị hỏi lại đúng mã, và KHÔNG tin nào đi */
function biHoiLai(r, nhan) {
  assert.equal(r.status, 409, `${nhan}: ${r.status} ${JSON.stringify(r.body)}`);
  assert.equal(r.body.code, MA, nhan);
  assert.deepEqual(daGui, [], `${nhan}: đã gửi tin hiện tên đơn vị trái lời hứa`);
}

/* ============================ NHÓM A — phải hết hỏng ============================ */

test('A1 (RS2-a): hứa Verify -> khai SPEEDSMS_SENDER + khởi động lại -> gửi không xác nhận bị hỏi lại', { skip: BO_QUA }, async () => {
  process.env.KENH_XAC_MINH_SDT = 'speedsms';
  assert.equal((await trangThai()).tenGuiTrungTinh, true);
  process.env.SPEEDSMS_SENDER = 'CAPHUONG';
  biHoiLai(await guiMa(sdtMoi()), 'giao diện cũ, không kênh, không trường');
  biHoiLai(await guiMa(sdtMoi(), { kenh: 'speedsms', huaTrungTinh: true }), 'giao diện mới, đúng kênh trang hiện');
  biHoiLai(await guiMa(sdtMoi(), { huaTrungTinh: true }), 'giao diện mới, không kênh');
  /* Đã thấy cảnh báo tại nút -> gửi được */
  const r = await guiMa(sdtMoi(), { kenh: 'speedsms', huaTrungTinh: true, xacNhanHienTen: true });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(daGui, ['speedsms']);
});

test('A2 (RS2-b): hứa Verify -> lãnh đạo chọn zalo trên trang cán bộ (không khởi động lại) -> bị hỏi lại', { skip: BO_QUA }, async () => {
  process.env.KENH_XAC_MINH_SDT = 'speedsms,zalo';
  assert.equal((await trangThai()).tenGuiTrungTinh, true);
  await ch.luuCauHinhGuiMa(pool, { kenh: 'zalo' }, 1);
  biHoiLai(await guiMa(sdtMoi()), 'giao diện cũ, không trường');
  biHoiLai(await guiMa(sdtMoi(), { huaTrungTinh: true }), 'giao diện mới, không kênh');
  biHoiLai(await guiMa(sdtMoi(), { kenh: 'zalo', huaTrungTinh: true }), 'giao diện mới, kênh zalo (sau khi tải lại danh sách kênh)');
  /* Kênh trang đã hiện không còn mở: vẫn như cũ, không gửi */
  const cu = await guiMa(sdtMoi(), { kenh: 'speedsms', huaTrungTinh: true });
  assert.equal(cu.status, 400); assert.equal(cu.body.code, 'KENH_CHUA_MO');
  assert.deepEqual(daGui, []);
  /* BUG-073: máy chủ có kênh trung tính -> zalo chỉ là dự phòng, lãnh đạo chọn cũng không mở (xác nhận cũng vậy) */
  const r = await guiMa(sdtMoi(), { kenh: 'zalo', huaTrungTinh: true, xacNhanHienTen: true });
  assert.equal(r.status, 403, JSON.stringify(r.body));
  assert.equal(r.body.code, 'HIEN_TEN_CHI_DU_PHONG');
  assert.deepEqual(daGui, []);
});

test('A3: như A2 nhưng lãnh đạo chọn sms (eSMS brandname)', { skip: BO_QUA }, async () => {
  assert.equal((await trangThai()).tenGuiTrungTinh, true);
  await ch.luuCauHinhGuiMa(pool, { kenh: 'sms' }, 1);
  biHoiLai(await guiMa(sdtMoi()), 'giao diện cũ, không trường');
  biHoiLai(await guiMa(sdtMoi(), { kenh: 'sms', huaTrungTinh: true }), 'giao diện mới, kênh sms');
});

test('A4: hứa Verify -> người vận hành đổi KENH_XAC_MINH_SDT=zalo,speedsms + khởi động lại', { skip: BO_QUA }, async () => {
  process.env.KENH_XAC_MINH_SDT = 'speedsms,zalo';
  assert.equal((await trangThai()).tenGuiTrungTinh, true);
  process.env.KENH_XAC_MINH_SDT = 'zalo,speedsms';
  biHoiLai(await guiMa(sdtMoi()), 'giao diện cũ, không kênh -> kênh đầu là zalo');
  biHoiLai(await guiMa(sdtMoi(), { huaTrungTinh: true }), 'giao diện mới, không kênh');
  /* Kênh trang đã hiện (speedsms "Verify") vẫn mở, vẫn trung tính -> gửi được, đúng lời hứa */
  const r = await guiMa(sdtMoi(), { kenh: 'speedsms', huaTrungTinh: true });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(daGui, ['speedsms']);
});

test('A5: "Gửi lại" sau khi cấu hình đổi giữa hai lượt -> lượt hai bị hỏi lại', { skip: BO_QUA }, async () => {
  process.env.KENH_XAC_MINH_SDT = 'speedsms';
  const so = sdtMoi();
  assert.equal((await guiMa(so, { kenh: 'speedsms', huaTrungTinh: true })).status, 200);
  process.env.SPEEDSMS_SENDER = 'CAPHUONG';
  daGui.length = 0;
  biHoiLai(await guiMa(so, { kenh: 'speedsms', huaTrungTinh: true }), 'gửi lại cùng kênh, giờ hiện tên');
  biHoiLai(await guiMa(so, { kenh: 'speedsms' }), 'gửi lại từ giao diện cũ');
});

test('A6: tin chờ xác minh lại số (phiếu của tin chờ) sau khi cấu hình đổi -> bị hỏi lại', { skip: BO_QUA }, async () => {
  process.env.KENH_XAC_MINH_SDT = 'speedsms,zalo';
  assert.equal((await trangThai()).tenGuiTrungTinh, true);
  const phieuTinCho = phieuCu();
  await ch.luuCauHinhGuiMa(pool, { kenh: 'zalo' }, 1);
  biHoiLai(await goi('/gui-ma', { soDienThoai: sdtMoi(), phieuMoForm: phieuTinCho, deviceId: crypto.randomUUID(), kenh: 'zalo', huaTrungTinh: true }), 'tin chờ');
});

test('A7: thiếu trường / sai kiểu -> coi như ĐÃ HỨA trung tính, không coi là đồng ý', { skip: BO_QUA }, async () => {
  /* Máy chủ bây giờ không hứa gì (chỉ zalo) — nhưng không biết trang cũ đã hiện gì */
  process.env.KENH_XAC_MINH_SDT = 'zalo';
  biHoiLai(await guiMa(sdtMoi()), 'không trường');
  for (const v of ['false', 0, null, '', [false], { a: false }]) {
    biHoiLai(await guiMa(sdtMoi(), { huaTrungTinh: v }), `huaTrungTinh=${JSON.stringify(v)}`);
  }
  /* Xác nhận sai kiểu vẫn không phải xác nhận */
  for (const v of ['true', 1, [true]]) biHoiLai(await guiMa(sdtMoi(), { xacNhanHienTen: v }), `xacNhanHienTen=${JSON.stringify(v)}`);
});

const goc = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const doc = (p) => fs.readFileSync(path.join(goc, p), 'utf8');

test('A8: hai điểm khởi động công khai gắn CÙNG router đã vá; máy chủ cán bộ không gắn', () => {
  for (const t of ['server/src/index.js', 'server/src/may-chu-cong-khai.js']) {
    const m = doc(t);
    assert.match(m, /import xacMinhSdtRouter[^;]*from '\.\/routes\/xac-minh-sdt\.js'/, t);
    assert.match(m, /app\.use\('\/api\/xac-minh-sdt', xacMinhSdtRouter\)/, t);
  }
  assert.doesNotMatch(doc('server/src/may-chu-can-bo.js'), /xac-minh-sdt/);
});

test('A1/A5/A6 giao diện: mọi lượt gửi mã kèm lời hứa trang đã hiện; lời hứa không mất khi tải lại trạng thái', () => {
  const dv = doc('src/services/feedbackService.ts');
  assert.match(dv, /huaTrungTinh/, 'dịch vụ không gửi lời hứa trang đã hiện');
  const o = doc('src/components/FeedbackForm/XacMinhSoDienThoai.tsx');
  assert.match(o, /guiMaSdt\(.*huaDaHien\)/, 'ô xác minh không gửi lời hứa đã hiện');
  assert.match(o, /setDaHuaTrungTinh\(true\)/, 'lời hứa đã hiện phải được nhớ khi trạng thái tải lại');
  /* Nút đầu tiên (kênh mặc định) cũng phải mang cảnh báo khi cần xác nhận */
  assert.match(o, /nutDauCanXacNhan/, 'nút gửi đầu tiên không có cảnh báo tại nút');
});

test('A1/A2/A6 giao diện (trọng tài): lời hứa không mất khi ô bị gỡ rồi gắn lại; tin chờ không biết trang đã hứa gì -> coi như đã hứa', () => {
  const o = doc('src/components/FeedbackForm/XacMinhSoDienThoai.tsx');
  /* Bật/tắt ẩn danh, đổi bước rồi quay lại: ô gắn lại với state mới, bộ đệm truy vấn có thể đã
     dọn -> lời hứa phải nằm ngoài state của ô (cả tab) */
  assert.match(o, /sessionStorage\.setItem\(KHOA_DA_HUA/, 'lời hứa chỉ nằm trong state của ô — gỡ/gắn lại là mất');
  assert.match(o, /useState\(docDaHua\)/, 'ô gắn lại không đọc lời hứa đã hiện trong tab');
  /* Tin chờ (ADR-008) có thể tạo ở lượt mở trang trước — không biết trang khi đó đã hứa gì */
  assert.match(o, /huaDaHien = !!trongTinCho \|\|/, 'tin chờ phải coi như đã hứa trung tính');
});

/* ======================== NHÓM B — không được làm hỏng ======================== */

test('B1: trang tải SAU khi đổi cấu hình (không hứa trung tính) -> gửi được, không thêm bước', { skip: BO_QUA }, async () => {
  process.env.KENH_XAC_MINH_SDT = 'speedsms,zalo';
  await ch.luuCauHinhGuiMa(pool, { kenh: 'zalo' }, 1);
  const tt = await trangThai();
  assert.equal(tt.tenGuiTrungTinh, undefined);
  assert.deepEqual(tt.kenhHienTen, ['zalo']);
  /* BUG-073: không còn hỏi lại (đúng BUG-074), nhưng máy chủ có kênh trung tính nên zalo chỉ là dự
     phòng — trước đây 200 ở đây; nay từ chối rõ, không gửi */
  const r = await guiMa(sdtMoi(), { kenh: 'zalo', huaTrungTinh: false });
  assert.equal(r.status, 403, JSON.stringify(r.body));
  assert.equal(r.body.code, 'HIEN_TEN_CHI_DU_PHONG');
  assert.deepEqual(daGui, []);
});

test('B2: đổi chiều ngược (hiện tên -> Verify) không chặn oan', { skip: BO_QUA }, async () => {
  process.env.KENH_XAC_MINH_SDT = 'zalo,speedsms';
  assert.equal((await trangThai()).tenGuiTrungTinh, undefined);
  await ch.luuCauHinhGuiMa(pool, { kenh: 'speedsms' }, 1);
  assert.equal((await guiMa(sdtMoi(), { huaTrungTinh: false })).status, 200);
  assert.equal((await guiMa(sdtMoi())).status, 200, 'giao diện cũ, kênh trung tính');
  assert.deepEqual(daGui, ['speedsms', 'speedsms']);
});

test('B3: không đổi cấu hình -> luồng Verify không thêm bước', { skip: BO_QUA }, async () => {
  assert.equal((await trangThai()).tenGuiTrungTinh, true);
  assert.equal((await guiMa(sdtMoi(), { kenh: 'speedsms', huaTrungTinh: true })).status, 200);
  assert.equal((await guiMa(sdtMoi(), { huaTrungTinh: true })).status, 200);
  assert.equal((await guiMa(sdtMoi())).status, 200);
  assert.deepEqual(daGui, ['speedsms', 'speedsms', 'speedsms']);
});

test('B5: lượt bị hỏi lại không ăn hạn mức của số (chốt đặt trước bộ đếm)', { skip: BO_QUA }, async () => {
  process.env.KENH_XAC_MINH_SDT = 'speedsms';
  process.env.SPEEDSMS_SENDER = 'CAPHUONG';
  const so = sdtMoi();
  for (let i = 0; i < 6; i++) assert.equal((await guiMa(so, { huaTrungTinh: true })).status, 409);
  const r = await guiMa(so, { huaTrungTinh: true, xacNhanHienTen: true });
  assert.equal(r.status, 200, JSON.stringify(r.body));
});
