/**
 * P134 — XÁC MINH SỐ ĐIỆN THOẠI BẮT BUỘC VỚI TIN CÓ TÊN, CÓ CÔNG TẮC
 *
 * Người vận hành yêu cầu: tin thường (không ẩn danh) phải xác minh số; đang thử
 * nghiệm nên có công tắc XAC_MINH_SDT_BAT_BUOC — nhà cung cấp SMS hết tiền / lỗi
 * thì người vận hành tắt công tắc cho tin đi qua.
 *
 * Điều phải giữ:
 *   1. Công tắc tắt (mặc định) -> y như P89: không xác minh vẫn gửi được.
 *   2. Bật -> tin có tên phải kèm vé đúng của SỐ GHI TRONG TIN; thiếu / sai / hết hạn
 *      -> 403, KHÔNG lưu gì.
 *   3. Tin ẩn danh KHÔNG BAO GIỜ bị đòi xác minh (xin mã là để lại số ở nhà mạng).
 *   4. Bật mà kênh gửi mã không chạy -> TỪ CHỐI tin có tên (luật 1: không âm thầm
 *      chạy chế độ yếu), báo rõ: tố giác gửi ẩn danh được, khẩn cấp gọi 113.
 *      Không tự cho qua — người vận hành gạt công tắc.
 *   5. Giá trị công tắc lạ ("true", "co"...) -> coi như BẬT (an toàn), báo lúc khởi động.
 *   6. Bật thì mọi lời báo của bước gửi mã không còn nói "gửi không cần xác minh".
 */
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { datBienMoiTruongHopLe, TEST_JWT_SECRET } from './helpers-test.js';
import { BO_QUA, dungCsdl, donCoTen } from './khung-sqlite.js';

datBienMoiTruongHopLe();

const { pool } = await import('../src/db.js');
const { default: submissionsRouter } = await import('../src/routes/submissions.js');
const xm = await import('../src/routes/xac-minh-sdt.js');
const { dangKyKenh } = await import('../src/lib/kenh-gui-ma.js');

const maDaGui = new Map();
let zaloTuChoi = false;
dangKyKenh('zalo', {
  guiMa: async ({ soDienThoai, ma }) => (zaloTuChoi ? { ok: false, lyDo: 'esms_103' } : (maDaGui.set(soDienThoai, ma), { ok: true })),
});

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));
app.use('/api/submissions', submissionsRouter);
app.use('/api/xac-minh-sdt', xm.default);
const server = app.listen(0);
test.after(() => server.close());

let ctl;
beforeEach(() => {
  process.env.KENH_XAC_MINH_SDT = 'zalo';
  process.env.XAC_MINH_SDT_BAT_BUOC = '1';
  zaloTuChoi = false;
  maDaGui.clear();
  if (!BO_QUA) ctl = dungCsdl(pool);
});
afterEach(() => {
  delete process.env.XAC_MINH_SDT_BAT_BUOC;
  delete process.env.XAC_MINH_TRAN_NGAY;
});

let soIp = 0;
const ipMoi = () => `10.134.${(++soIp >> 8) & 255}.${soIp & 255}`;
async function goi(duong, body, { method = 'POST', ip = ipMoi() } = {}) {
  const r = await fetch(`http://127.0.0.1:${server.address().port}/api${duong}`, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip },
    body: method === 'GET' ? undefined : JSON.stringify(body),
  });
  return { status: r.status, body: await r.json().catch(() => null) };
}
const phieuCu = () => jwt.sign({ purpose: 'mo_form', iat: Math.floor(Date.now() / 1000) - 60 }, TEST_JWT_SECRET, { expiresIn: '2h', jwtid: crypto.randomUUID() });

async function layVeSdt(soDienThoai) {
  const g = await goi('/xac-minh-sdt/gui-ma', { soDienThoai, phieuMoForm: phieuCu(), deviceId: crypto.randomUUID(), huaTrungTinh: false });
  assert.equal(g.status, 200, JSON.stringify(g.body));
  const x = await goi('/xac-minh-sdt/xac-nhan', { soDienThoai, ma: maDaGui.get(soDienThoai), phien: g.body.phien });
  assert.equal(x.status, 200, JSON.stringify(x.body));
  return x.body.veSdt;
}
const soTin = () => ctl.db.prepare('SELECT COUNT(*) AS n FROM submissions').get().n;
const TO_GIAC_AN_DANH = {
  isAnonymous: true, category: 'to_giac',
  content: 'Khoảng 22 giờ tối qua tại bãi đất trống cuối hẻm 41 khu phố 3 có nhóm khoảng năm người tụ tập trao đổi gói nhỏ nghi là ma tuý, đi xe máy không biển số.',
};

/* ---- 1. Công tắc tắt: như P89 ------------------------------------------- */
for (const giaTri of [undefined, '', '0', ' 0 ']) {
  test(`công tắc ${JSON.stringify(giaTri)} -> không bắt buộc, tin có tên không vé vẫn nhận`, { skip: BO_QUA }, async () => {
    if (giaTri === undefined) delete process.env.XAC_MINH_SDT_BAT_BUOC;
    else process.env.XAC_MINH_SDT_BAT_BUOC = giaTri;
    const r = await goi('/submissions', donCoTen(1));
    assert.equal(r.status, 201, JSON.stringify(r.body));
    assert.equal((await goi('/xac-minh-sdt/trang-thai', null, { method: 'GET' })).body.batBuoc, false);
  });
}

/* ---- 2. Bật: tin có tên phải có vé đúng số -------------------------------- */
test('bật: tin có tên KHÔNG vé -> 403 CAN_XAC_MINH_SDT, không lưu gì', { skip: BO_QUA }, async () => {
  const r = await goi('/submissions', donCoTen(1));
  assert.equal(r.status, 403, JSON.stringify(r.body));
  assert.equal(r.body.code, 'CAN_XAC_MINH_SDT');
  assert.match(r.body.error, /xác minh số điện thoại/i);
  assert.equal(soTin(), 0);
});

test('bật: vé đúng của số ghi trong tin -> nhận, mang nhãn đã xác minh', { skip: BO_QUA }, async () => {
  const don = donCoTen(0);
  const r = await goi('/submissions', { ...don, veSdt: await layVeSdt(don.phone) });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  assert.equal(ctl.db.prepare('SELECT sdt_xac_minh FROM submissions WHERE tracking_code = ?').get(r.body.trackingCode).sdt_xac_minh, 1);
});

test('bật: vé của số KHÁC, vé bịa, vé hết hạn, vé sai mục đích, vé kiểu lạ -> 403, không lưu', { skip: BO_QUA }, async () => {
  const veSoKhac = await layVeSdt(donCoTen(7).phone);
  const veHetHan = jwt.sign({ purpose: 'sdt_xac_minh', sdt: 'x', exp: Math.floor(Date.now() / 1000) - 10 }, TEST_JWT_SECRET);
  const veChat = jwt.sign({ sub: 1, purpose: 'chat_reporter' }, TEST_JWT_SECRET, { expiresIn: '2h' });
  for (const [i, veSdt] of [veSoKhac, 'vé-bịa', veHetHan, veChat, phieuCu(), ['mảng'], { a: 1 }].entries()) {
    const r = await goi('/submissions', { ...donCoTen(2 + i), veSdt });
    assert.equal(r.status, 403, `#${i} ${JSON.stringify(r.body)}`);
    assert.equal(r.body.code, 'CAN_XAC_MINH_SDT', `#${i}`);
  }
  assert.equal(soTin(), 0);
});

test('bật: đổi số sau khi xác minh (vé của số cũ) -> 403', { skip: BO_QUA }, async () => {
  const veSdt = await layVeSdt(donCoTen(0).phone);
  const r = await goi('/submissions', { ...donCoTen(0), phone: '0916284799', veSdt });
  assert.equal(r.status, 403, JSON.stringify(r.body));
});

/* ---- 3. Ẩn danh không bao giờ bị đòi -------------------------------------- */
test('bật: tố giác ẩn danh không vé -> vẫn nhận, không đọc gì về số', { skip: BO_QUA }, async () => {
  const r = await goi('/submissions', TO_GIAC_AN_DANH);
  assert.equal(r.status, 201, JSON.stringify(r.body));
  assert.equal(ctl.db.prepare('SELECT sdt_xac_minh FROM submissions WHERE tracking_code = ?').get(r.body.trackingCode).sdt_xac_minh, null);
});

/* ---- 4. Bật mà kênh không chạy -> từ chối tin có tên ---------------------- */
for (const [ten, datKenh] of [
  ['chưa khai kênh', () => { delete process.env.KENH_XAC_MINH_SDT; }],
  ['kênh không có bộ kết nối', () => { process.env.KENH_XAC_MINH_SDT = 'khong_co'; }],
  ['trần tin/ngày khai sai', () => { process.env.XAC_MINH_TRAN_NGAY = 'abc'; }],
]) {
  test(`bật mà ${ten} -> tin có tên 503 XAC_MINH_SDT_TAM_DUNG (nói ẩn danh + 113), ẩn danh vẫn nhận`, { skip: BO_QUA }, async () => {
    datKenh();
    const r = await goi('/submissions', donCoTen(1));
    assert.equal(r.status, 503, JSON.stringify(r.body));
    assert.equal(r.body.code, 'XAC_MINH_SDT_TAM_DUNG');
    assert.match(r.body.error, /113/);
    assert.match(r.body.error, /ẩn danh/);
    assert.equal(soTin(), 0);
    assert.equal((await goi('/submissions', TO_GIAC_AN_DANH)).status, 201);
    const tt = (await goi('/xac-minh-sdt/trang-thai', null, { method: 'GET' })).body;
    assert.equal(tt.batBuoc, true);
    assert.equal(tt.bat, false);
  });
}

/* ---- 5. Giá trị lạ -> coi như bật ----------------------------------------- */
for (const giaTri of ['true', 'co', 'tat', 'yes']) {
  test(`công tắc giá trị lạ ${JSON.stringify(giaTri)} -> coi như BẬT (không âm thầm nới)`, { skip: BO_QUA }, async () => {
    process.env.XAC_MINH_SDT_BAT_BUOC = giaTri;
    assert.equal((await goi('/submissions', donCoTen(1))).status, 403);
    assert.equal(xm.cheDoBatBuoc().batBuoc, true);
    assert.equal(xm.cheDoBatBuoc().giaTriLa, true);
  });
}

/* ---- 6. Lời báo khi đang bắt buộc ------------------------------------------ */
test('bật: trạng thái công khai báo batBuoc=true', { skip: BO_QUA }, async () => {
  const tt = (await goi('/xac-minh-sdt/trang-thai', null, { method: 'GET' })).body;
  assert.deepEqual(tt, { bat: true, kenh: ['zalo'], batBuoc: true, kenhHienTen: ['zalo'] });   // BUG-064: thêm kenhHienTen
});

test('bật: lời báo bước gửi mã KHÔNG còn mời "gửi không cần xác minh"', { skip: BO_QUA }, async () => {
  /* Câu mời CŨ cho tin có tên — "ẩn danh (không cần xác minh)" thì vẫn đúng, không tính */
  const khongMoi = (b) => !/gửi ý kiến không cần xác minh|vẫn gửi ý kiến bình thường/i.test(b?.error || '');
  /* Nhà cung cấp từ chối (hết tiền, số sai...) */
  zaloTuChoi = true;
  const tuChoi = await goi('/xac-minh-sdt/gui-ma', { soDienThoai: donCoTen(0).phone, phieuMoForm: phieuCu(), deviceId: crypto.randomUUID(), huaTrungTinh: false });
  assert.equal(tuChoi.status, 502, JSON.stringify(tuChoi.body));
  assert.ok(khongMoi(tuChoi.body), tuChoi.body.error);
  /* Kênh tắt */
  delete process.env.KENH_XAC_MINH_SDT;
  const tat = await goi('/xac-minh-sdt/gui-ma', { soDienThoai: donCoTen(1).phone, phieuMoForm: phieuCu(), deviceId: crypto.randomUUID(), huaTrungTinh: false });
  assert.equal(tat.status, 503);
  assert.ok(khongMoi(tat.body), tat.body.error);
  assert.match(tat.body.error, /113/);
});

test('tắt: lời báo cũ giữ nguyên (vẫn mời gửi không cần xác minh)', { skip: BO_QUA }, async () => {
  process.env.XAC_MINH_SDT_BAT_BUOC = '0';
  delete process.env.KENH_XAC_MINH_SDT;
  const tat = await goi('/xac-minh-sdt/gui-ma', { soDienThoai: donCoTen(1).phone, phieuMoForm: phieuCu(), deviceId: crypto.randomUUID(), huaTrungTinh: false });
  assert.equal(tat.status, 503);
  assert.match(tat.body.error, /vẫn gửi ý kiến bình thường/);
});

/* ---- Nhật ký khởi động -------------------------------------------------- */
test('nhật ký khởi động: nói rõ BẮT BUỘC; bật mà kênh tắt thì nói TỪ CHỐI tin có tên và cách cho qua', () => {
  assert.match(xm.moTaXacMinhSdt(), /BẮT BUỘC/);
  delete process.env.KENH_XAC_MINH_SDT;
  const moTa = xm.moTaXacMinhSdt();
  assert.match(moTa, /TỪ CHỐI tin có tên/);
  assert.match(moTa, /XAC_MINH_SDT_BAT_BUOC=0/);
  process.env.XAC_MINH_SDT_BAT_BUOC = 'true';
  assert.match(xm.moTaXacMinhSdt(), /giá trị lạ/);
});

/* ---- P135: người gửi trung tính khi dùng SpeedSMS "Verify" ------------------ */
test('P135: kênh SpeedSMS không khai brandname riêng -> trạng thái báo tenGuiTrungTinh; có brandname riêng / Zalo -> không', { skip: BO_QUA }, async () => {
  const { dangKySpeedSms } = await import('../src/lib/kenh/speedsms.js');
  dangKySpeedSms({ SPEEDSMS_ACCESS_TOKEN: 'token-thu' });
  process.env.KENH_XAC_MINH_SDT = 'speedsms';
  try {
    assert.equal((await goi('/xac-minh-sdt/trang-thai', null, { method: 'GET' })).body.tenGuiTrungTinh, true);
    process.env.SPEEDSMS_SENDER = 'CA PHUONG';
    assert.equal((await goi('/xac-minh-sdt/trang-thai', null, { method: 'GET' })).body.tenGuiTrungTinh, undefined);
    delete process.env.SPEEDSMS_SENDER;
    process.env.KENH_XAC_MINH_SDT = 'zalo';
    assert.equal((await goi('/xac-minh-sdt/trang-thai', null, { method: 'GET' })).body.tenGuiTrungTinh, undefined);
  } finally {
    delete process.env.SPEEDSMS_SENDER;
  }
});
