/**
 * BUG-064 — ĐÃ BÁO "NGƯỜI GỬI LÀ VERIFY" THÌ KÊNH HIỆN TÊN ĐƠN VỊ PHẢI CÓ XÁC NHẬN
 *
 * Hướng người vận hành chọn: GIỮ nút gửi qua kênh hiện tên đơn vị (SMS brandname, Zalo OA),
 * cảnh báo NGAY TẠI NÚT, và MÁY CHỦ chỉ gửi qua kênh đó khi yêu cầu kèm xác nhận đã thấy
 * cảnh báo. Lớp chặn ở máy chủ (luật 2) — giao diện cũ trong bộ nhớ đệm không gửi xác nhận
 * thì bị từ chối với mã lỗi rõ.
 *
 * Nhóm A: các đường đã hỏng phải hết hỏng. Nhóm B: những gì không được làm hỏng.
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
const { dangKyKenh, cauHinhKenh } = await import('../src/lib/kenh-gui-ma.js');

/* Kênh giả ghi lại tin đã gửi; speedsms có thể bị bắt từ chối (hết tiền) */
const daGui = [];
let speedTuChoi = false;
for (const ten of ['zalo', 'sms']) dangKyKenh(ten, { guiMa: async () => { daGui.push(ten); return { ok: true }; } });
dangKyKenh('speedsms', { guiMa: async () => (speedTuChoi ? { ok: false, lyDo: 'het_tien' } : (daGui.push('speedsms'), { ok: true })) });

const BANG = `CREATE TABLE cau_hinh (khoa TEXT PRIMARY KEY, gia_tri TEXT NOT NULL, sua_boi INT, sua_luc TEXT NOT NULL)`;
let ctl = null;

beforeEach(() => {
  process.env.KENH_XAC_MINH_SDT = 'speedsms,sms';
  delete process.env.SPEEDSMS_SENDER;
  delete process.env.XAC_MINH_TRAN_NGAY;
  delete process.env.XAC_MINH_SDT_BAT_BUOC;
  daGui.length = 0;
  speedTuChoi = false;
  ch._datLaiChoTest();
  if (!BO_QUA) ctl = dungCsdl(pool, { themCau: [BANG] });
});

const app = express();
app.set('trust proxy', 1);
app.use(express.json());
app.use('/api/xac-minh-sdt', xm.default);
const server = app.listen(0);
test.after(() => server.close());

let soIp = 0;
const ipMoi = () => `10.64.${(++soIp >> 8) & 255}.${soIp & 255}`;
let soSdt = 0;
const sdtMoi = () => `09${String(6400000 + 7919 * ++soSdt).padStart(8, '0').slice(-8)}`;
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
const guiMa = (soDienThoai, them = {}, phieu = phieuCu()) => goi('/gui-ma', { soDienThoai, phieuMoForm: phieu, deviceId: crypto.randomUUID(), ...them });
/* BUG-073: máy chủ có kênh trung tính thì kênh hiện tên chỉ là dự phòng — người dân thật chỉ thấy
   nút đó sau khi SpeedSMS báo lỗi cho chính số đó (cùng phiếu). Dựng điều kiện đó, chờ qua 1 phút/số */
async function trungTinhBaoLoi(so, phieu) {
  speedTuChoi = true;
  assert.equal((await guiMa(so, { huaTrungTinh: true }, phieu)).status, 502);
  speedTuChoi = false;
  ctl.troiQua(2);
}
const MA_CAN_XAC_NHAN = 'CAN_XAC_NHAN_HIEN_TEN';

/* ============================ NHÓM A — phải hết hỏng ============================ */

test('A1/A3: hứa "Verify" — máy chủ báo TỪNG kênh có hiện tên đơn vị hay không (sms có, speedsms không)', async () => {
  const tt = await trangThai();
  assert.equal(tt.tenGuiTrungTinh, true);
  assert.deepEqual(tt.kenh, ['speedsms', 'sms']);
  assert.deepEqual(tt.kenhHienTen, ['sms'], `máy chủ phải báo kênh nào hiện tên đơn vị: ${JSON.stringify(tt)}`);
});

test('A1/B6: kenh "sms" KHÔNG kèm xác nhận (giao diện cũ) -> 409 mã lỗi rõ, bảo tải lại trang, KHÔNG gửi', { skip: BO_QUA }, async () => {
  const r = await guiMa(sdtMoi(), { kenh: 'sms' });
  assert.equal(r.status, 409, JSON.stringify(r.body));
  assert.equal(r.body.code, MA_CAN_XAC_NHAN);
  assert.match(r.body.error, /tên đơn vị công an/);
  assert.match(r.body.error, /tải lại trang/);
  assert.deepEqual(daGui, [], 'đã gửi tin hiện tên đơn vị mà chưa có xác nhận');
});

test('A1: kèm xác nhận -> gửi qua sms; bị từ chối trước đó KHÔNG ăn lượt của số (gửi ngay được)', { skip: BO_QUA }, async () => {
  const so = sdtMoi();
  const phieu = phieuCu();
  await trungTinhBaoLoi(so, phieu);
  assert.equal((await guiMa(so, { kenh: 'sms' }, phieu)).status, 409);
  const r = await guiMa(so, { kenh: 'sms', xacNhanHienTen: true }, phieu);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.kenh, 'sms');
  assert.deepEqual(daGui, ['sms']);
});

test('A2: Zalo OA của đơn vị cùng quy tắc khi đang hứa "Verify"', { skip: BO_QUA }, async () => {
  process.env.KENH_XAC_MINH_SDT = 'speedsms,zalo';
  assert.deepEqual((await trangThai()).kenhHienTen, ['zalo']);
  const r = await guiMa(sdtMoi(), { kenh: 'zalo' });
  assert.equal(r.status, 409, JSON.stringify(r.body));
  assert.equal(r.body.code, MA_CAN_XAC_NHAN);
  assert.deepEqual(daGui, []);
  const so = sdtMoi();
  const phieu = phieuCu();
  await trungTinhBaoLoi(so, phieu);   // BUG-073: kênh hiện tên chỉ là dự phòng
  assert.equal((await guiMa(so, { kenh: 'zalo', xacNhanHienTen: true }, phieu)).status, 200);
  assert.deepEqual(daGui, ['zalo']);
});

test('A2/A3: speedsms có SPEEDSMS_SENDER (brandname riêng) là kênh hiện tên đơn vị — không hứa "Verify"', async () => {
  process.env.SPEEDSMS_SENDER = 'CA PHUONG';
  process.env.KENH_XAC_MINH_SDT = 'speedsms,sms';
  const tt = await trangThai();
  assert.equal(tt.tenGuiTrungTinh, undefined, 'brandname riêng mà vẫn hứa "Verify"');
  assert.deepEqual(tt.kenhHienTen, ['speedsms', 'sms']);
});

test('A3: không suy từ kênh đầu — kênh đầu hiện tên (zalo) thì không hứa "Verify", vẫn báo đúng từng kênh', async () => {
  process.env.KENH_XAC_MINH_SDT = 'zalo,speedsms';
  const tt = await trangThai();
  assert.equal(tt.tenGuiTrungTinh, undefined);
  assert.deepEqual(tt.kenhHienTen, ['zalo']);
});

test('A3: kênh lạ chưa xếp loại (vd "esms_moi") mặc định là HIỆN TÊN — allow-list kênh trung tính', () => {
  assert.equal(xm.kenhHienTenDonVi('speedsms', {}), false);
  assert.equal(xm.kenhHienTenDonVi('speedsms', { SPEEDSMS_SENDER: ' ' }), false);
  assert.equal(xm.kenhHienTenDonVi('speedsms', { SPEEDSMS_SENDER: 'CA PHUONG' }), true);
  for (const k of ['zalo', 'sms', 'esms_moi', '', undefined]) assert.equal(xm.kenhHienTenDonVi(k, {}), true, String(k));
});

test('A4: lãnh đạo chọn "sms" -> chỉ còn sms, không hứa "Verify", báo sms hiện tên', { skip: BO_QUA }, async () => {
  await ch.luuCauHinhGuiMa(pool, { kenh: 'sms' }, 1);
  const tt = await trangThai();
  assert.deepEqual(tt.kenh, ['sms']);
  assert.equal(tt.tenGuiTrungTinh, undefined);
  assert.deepEqual(tt.kenhHienTen, ['sms']);
  /* Không có lời hứa trung tính: trang đã cảnh báo chung "tin từ tài khoản đơn vị" ngay từ đầu.
     BUG-074: giao diện báo lời hứa nó đã hiện (huaTrungTinh:false); thiếu trường = đã hứa -> 409.
     BUG-073: máy chủ có kênh trung tính (speedsms) -> sms chỉ là dự phòng, lãnh đạo chọn cũng vậy */
  const r = await guiMa(sdtMoi(), { kenh: 'sms', huaTrungTinh: false });
  assert.equal(r.status, 403, JSON.stringify(r.body));
  assert.equal(r.body.code, 'HIEN_TEN_CHI_DU_PHONG');
});

test('A4: lãnh đạo chọn "speedsms" -> hứa "Verify", sms không còn mở (kể cả kèm xác nhận)', { skip: BO_QUA }, async () => {
  await ch.luuCauHinhGuiMa(pool, { kenh: 'speedsms' }, 1);
  const tt = await trangThai();
  assert.deepEqual(tt.kenh, ['speedsms']);
  assert.equal(tt.tenGuiTrungTinh, true);
  assert.deepEqual(tt.kenhHienTen, []);
  const r = await guiMa(sdtMoi(), { kenh: 'sms', xacNhanHienTen: true });
  assert.equal(r.status, 400);
  assert.equal(r.body.code, 'KENH_CHUA_MO');
  assert.deepEqual(daGui, []);
});

test('A5: gửi lại qua kênh hiện tên — MỖI lần đều phải kèm xác nhận (máy chủ không nhớ lần trước)', { skip: BO_QUA }, async () => {
  const so = sdtMoi();
  const phieu = phieuCu();
  await trungTinhBaoLoi(so, phieu);
  assert.equal((await guiMa(so, { kenh: 'sms', xacNhanHienTen: true }, phieu)).status, 200);
  const lai = await guiMa(so, { kenh: 'sms' }, phieu);
  assert.equal(lai.status, 409, JSON.stringify(lai.body));
  assert.equal(lai.body.code, MA_CAN_XAC_NHAN);
  assert.deepEqual(daGui, ['sms']);
});

/* Giao diện: tệp mã nguồn React đọc tĩnh — không có bộ chạy test giao diện (kiểu dự án đang dùng) */
const goc = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const doc = (p) => fs.readFileSync(path.join(goc, p), 'utf8');

test('A1/A5/A6: giao diện — nút qua kênh hiện tên mang cảnh báo, gửi kèm xác nhận; gửi lại cũng vậy; tin chờ dùng chung ô', () => {
  /* BUG-082: phần tính nút/lời hứa đã tách sang utils/nutXacMinhSdt.ts — đọc cả hai tệp. Các dòng
     dưới chỉ khoá tên; hành vi (gửi lại đi kênh nào, có cảnh báo không, ô hứa gì sau tin dự phòng)
     do xac-minh-sdt-loi-hua-sau-du-phong.test.js kiểm theo chuỗi bấm thật */
  const o = doc('src/components/FeedbackForm/XacMinhSoDienThoai.tsx') + doc('src/utils/nutXacMinhSdt.ts');
  assert.match(o, /kenhHienTen/, 'ô xác minh không đọc kenhHienTen của máy chủ');
  assert.match(o, /xms\.canhBaoHienTen/, 'không có cảnh báo tại nút');
  assert.match(o, /CAN_XAC_NHAN_HIEN_TEN/, 'không xử lý mã lỗi máy chủ đòi xác nhận');
  assert.match(o, /canXacNhan\('sms'\)/, 'nút SMS không xét kênh hiện tên');
  /* BUG-073: "Gửi lại" có thể đi kênh trung tính thay kênh vừa gửi (kenhGuiLai) — vẫn phải xét kênh đó */
  assert.match(o, /canXacNhan\(kenhGuiLai\)/, 'nút gửi lại không xét kênh hiện tên (A5)');
  const dv = doc('src/services/feedbackService.ts');
  assert.match(dv, /xacNhanHienTen/, 'dịch vụ không gửi cờ xác nhận');
  assert.match(dv, /kenhHienTen/, 'dịch vụ không đọc kenhHienTen');
  assert.match(doc('src/components/common/HangChoGuiNgam.tsx'), /<XacMinhSoDienThoai[\s\S]*?trongTinCho/, 'tin chờ không dùng chung ô xác minh');
});

test('A7: câu cảnh báo có cả tiếng Việt và tiếng Anh, nói rõ tên đơn vị công an', () => {
  const chu = doc('src/i18n/chu.ts');
  const vi = [...chu.matchAll(/'xms\.canhBaoHienTen':\s*'([^']+)'/g)].map((m) => m[1]);
  assert.equal(vi.length, 2, 'thiếu bản Việt hoặc bản Anh của xms.canhBaoHienTen');
  assert.match(vi[0], /tên đơn vị công an/);
  assert.match(vi[1], /police/i);
});

/* ======================== NHÓM B — không được làm hỏng ======================== */

test('B1: luồng mặc định — lần gửi đầu qua speedsms trung tính, không cần xác nhận', { skip: BO_QUA }, async () => {
  assert.equal((await guiMa(sdtMoi())).status, 200);
  assert.equal((await guiMa(sdtMoi(), { kenh: 'speedsms' })).status, 200);
  assert.deepEqual(daGui, ['speedsms', 'speedsms']);
});

test('B1: không hứa "Verify" (zalo,sms) — luồng cũ không thêm bước nào', { skip: BO_QUA }, async () => {
  process.env.KENH_XAC_MINH_SDT = 'zalo,sms';
  /* BUG-074: giao diện hiện hành gửi kèm lời hứa đã hiện (ở đây: chưa hứa trung tính) */
  assert.equal((await guiMa(sdtMoi(), { kenh: 'zalo', huaTrungTinh: false })).status, 200);
  assert.equal((await guiMa(sdtMoi(), { kenh: 'sms', huaTrungTinh: false })).status, 200);
});

test('B2: SpeedSMS từ chối thì KHÔNG tự rơi sang sms — kể cả khi yêu cầu kèm xác nhận', { skip: BO_QUA }, async () => {
  speedTuChoi = true;
  for (const them of [{}, { kenh: 'speedsms' }, { xacNhanHienTen: true }, { kenh: 'speedsms', xacNhanHienTen: true }]) {
    const r = await guiMa(sdtMoi(), them);
    assert.equal(r.status, 502, `${JSON.stringify(them)} -> ${JSON.stringify(r.body)}`);
  }
  assert.deepEqual(daGui, []);
});

test('B3: cờ xác nhận sai kiểu coi như không có', { skip: BO_QUA }, async () => {
  for (const co of ['true', '1', 1, [true], { a: 1 }, null]) {
    const r = await guiMa(sdtMoi(), { kenh: 'sms', xacNhanHienTen: co });
    assert.equal(r.status, 409, `xacNhanHienTen=${JSON.stringify(co)} -> ${JSON.stringify(r.body)}`);
  }
  assert.deepEqual(daGui, []);
});

test('B3: cờ xác nhận không mở kênh ngoài allow-list, không bỏ giới hạn theo số', { skip: BO_QUA }, async () => {
  for (const k of ['zalo', 'thu', 'SMS', ['sms']]) {
    const r = await guiMa(sdtMoi(), { kenh: k, xacNhanHienTen: true });
    assert.equal(r.status, 400, `kenh=${JSON.stringify(k)}`);
    assert.equal(r.body.code, 'KENH_CHUA_MO');
  }
  const so = sdtMoi();
  const phieu = phieuCu();
  speedTuChoi = true;
  assert.equal((await guiMa(so, { huaTrungTinh: true }, phieu)).status, 502);   // BUG-073: dự phòng
  speedTuChoi = false;
  const lai = await guiMa(so, { kenh: 'sms', xacNhanHienTen: true }, phieu);
  assert.equal(lai.status, 429);
  assert.equal(lai.body.code, 'CHO_GUI_LAI');
  assert.deepEqual(daGui, []);
});

test('B3: kênh "thu" vẫn không bao giờ chạy ở máy thật', () => {
  assert.equal(cauHinhKenh({ KENH_XAC_MINH_SDT: 'speedsms,thu', NODE_ENV: 'production' }).bat, false);
  assert.equal(xm.trangThai({ KENH_XAC_MINH_SDT: 'thu' }).bat, false);
});

test('B4: tin ẩn danh không bao giờ bị đòi xác minh số', () => {
  const env = { ...process.env, KENH_XAC_MINH_SDT: 'speedsms,sms', XAC_MINH_SDT_BAT_BUOC: '1' };
  assert.equal(xm.chanTinChuaXacMinh({ isAnonymous: true }, env), null);
});

test('B5: hai điểm khởi động gắn route gửi mã dùng CHUNG một router (bản vá áp cho cả hai)', () => {
  for (const t of ['server/src/index.js', 'server/src/may-chu-cong-khai.js']) {
    const m = doc(t);
    assert.match(m, /import xacMinhSdtRouter[^;]*from '\.\/routes\/xac-minh-sdt\.js'/, t);
    assert.match(m, /app\.use\('\/api\/xac-minh-sdt', xacMinhSdtRouter\)/, t);
  }
  assert.doesNotMatch(doc('server/src/may-chu-can-bo.js'), /xac-minh-sdt/, 'máy chủ cán bộ không được gắn route gửi mã');
});
