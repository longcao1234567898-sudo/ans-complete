/**
 * BUG-082 — LỜI HỨA VỀ NGƯỜI GỬI PHẢI NÓI ĐÚNG TIN VỪA GỬI
 *
 * Bản vá BUG-073 cho "Gửi lại" luôn đi kênh trung tính, và dùng chính biến "lần gửi lại có cần xác
 * nhận không" để quyết lời hứa ở đầu ô. Hệ quả: tin dự phòng (hiện tên đơn vị công an) vừa đi, ô
 * vẫn nói "người gửi Verify, không ghi tên công an".
 *
 * Đây là TEST HÀNH VI, không kiểm tĩnh tên biến: đi đúng chuỗi người dân bấm, với router thật và
 * nhà cung cấp giả — trang-thai thật → nút đầu (SpeedSMS báo lỗi) → nút dự phòng → "Gửi lại" —
 * mỗi bước lấy kênh từ đúng phần mã giao diện dùng để vẽ nút (src/utils/nutXacMinhSdt.ts), lấy
 * kênh của tin vừa gửi từ câu trả lời thật của máy chủ, rồi đọc CÂU CHỮ ô sẽ hiện (src/i18n/chu.ts).
 * Kiểm trên trình duyệt thật ghi ở Bug Log (Phần 2).
 *
 * Biến thể (Bug Log Phần 1): (1) sau tin dự phòng: ô nói tin mang tên đơn vị; (2) rồi "Gửi lại"
 * (trung tính) thành công: quay về lời hứa "Verify"; (3) chỉ kênh trung tính: giữ "Verify";
 * (4) giao diện cũ + máy chủ mới: máy chủ không đổi — xem Bug Log; (5) thanh tin chờ đi đúng luồng.
 */
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { datBienMoiTruongHopLe, TEST_JWT_SECRET } from './helpers-test.js';
import { BO_QUA as BO_QUA_CSDL, dungCsdl } from './khung-sqlite.js';

datBienMoiTruongHopLe();

const goc = (p) => new URL(`../../${p}`, import.meta.url);
const BO_QUA = BO_QUA_CSDL || (process.features?.typescript ? false : 'cần Node đọc được TypeScript (≥ 22.18)');
const gd = BO_QUA ? {} : await import(goc('src/utils/nutXacMinhSdt.ts').href);
const { layChu } = BO_QUA ? {} : await import(goc('src/i18n/chu.ts').href);

const { pool } = await import('../src/db.js');
const xm = await import('../src/routes/xac-minh-sdt.js');
const ch = await import('../src/lib/cau-hinh-gui-ma.js');
const { dangKyKenh } = await import('../src/lib/kenh-gui-ma.js');

/* Nhà cung cấp giả. SpeedSMS 'tu_choi' = nhà cung cấp báo lỗi rõ cho số đó (như mã 105) */
const daGui = [];
let speedKieu = 'ok';
for (const ten of ['zalo', 'sms']) dangKyKenh(ten, { guiMa: async () => { daGui.push(ten); return { ok: true }; } });
dangKyKenh('speedsms', {
  guiMa: async () => {
    if (speedKieu === 'tu_choi') return { ok: false, lyDo: 'speedsms_105' };
    daGui.push('speedsms');
    return { ok: true };
  },
});

const BANG = `CREATE TABLE cau_hinh (khoa TEXT PRIMARY KEY, gia_tri TEXT NOT NULL, sua_boi INT, sua_luc TEXT NOT NULL)`;
let ctl = null;

beforeEach(() => {
  process.env.KENH_XAC_MINH_SDT = 'speedsms,sms';
  delete process.env.SPEEDSMS_SENDER;
  delete process.env.XAC_MINH_TRAN_NGAY;
  delete process.env.XAC_MINH_SDT_BAT_BUOC;
  daGui.length = 0;
  speedKieu = 'ok';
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
const ipMoi = () => `10.82.${(++soIp >> 8) & 255}.${soIp & 255}`;
let soSdt = 0;
const sdtMoi = () => `09${String(8200000 + 7919 * ++soSdt).padStart(8, '0').slice(-8)}`;
const phieuCu = () => jwt.sign({ purpose: 'mo_form', iat: Math.floor(Date.now() / 1000) - 60 }, TEST_JWT_SECRET, { expiresIn: '2h', jwtid: crypto.randomUUID() });

async function goi(duong, body) {
  const r = await fetch(`http://127.0.0.1:${server.address().port}/api/xac-minh-sdt${duong}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ipMoi() },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: r.status, body: await r.json().catch(() => null) };
}

/**
 * Một ô xác minh mở trên trang: giữ hai trạng thái mà ô giữ (kênh đã gửi, đã được mời dự phòng),
 * và bấm nút y như ô — kênh và cờ xác nhận lấy từ nutXacMinhSdt, kênh tin vừa gửi lấy từ máy chủ.
 */
async function moO({ trongTinCho = false } = {}) {
  const tt = (await goi('/trang-thai')).body;
  const so = sdtMoi();
  const phieu = phieuCu();
  const o = { kenhDaGui: '', duPhong: false };
  const huaDaHien = trongTinCho || !!tt.tenGuiTrungTinh;
  const nut = () => gd.tinhNutXacMinh(tt, { ...o, huaDaHien });
  /* Câu ô hiện ở đầu (chọn khoá đúng như ô), đọc ra chữ thật */
  const cau = () => layChu('vi', gd.khoaCauNguoiGui(nut(), { trongTinCho, batBuoc: !!tt.batBuoc }));
  async function bam(kenh, xacNhan) {
    const r = await goi('/gui-ma', { soDienThoai: so, phieuMoForm: phieu, deviceId: crypto.randomUUID(), kenh, xacNhanHienTen: xacNhan, huaTrungTinh: huaDaHien });
    if (r.status === 200) { o.kenhDaGui = r.body.kenh; o.duPhong = false; }
    else if (r.body?.code === 'KENH_TRUNG_TINH_LOI') o.duPhong = true;
    ctl.troiQua(2); /* hết đếm ngược 60 giây (và giới hạn 1 phút/số của máy chủ) */
    return r;
  }
  return {
    tt, o, nut, cau,
    bamNutDau: () => bam(nut().kenhMacDinh, nut().canXacNhan(nut().kenhMacDinh)),
    bamDuPhong: () => bam(nut().kenhDuPhong, true),
    bamGuiLai: () => bam(nut().kenhGuiLai, nut().guiLaiCanXacNhan),
  };
}

const VERIFY = /"Verify"/;
const TEN_DON_VI = /tài khoản chính thức của đơn vị công an/;

test('BUG-082 (1): SpeedSMS báo lỗi → bấm nút dự phòng → tin hiện tên đi → ô KHÔNG còn hứa "Verify", nói rõ tên đơn vị', { skip: BO_QUA }, async () => {
  const o = await moO();
  assert.equal(o.tt.hienTenChiDuPhong, true);
  assert.match(o.cau(), VERIFY, 'trước khi gửi: chỉ kênh trung tính → hứa Verify');

  speedKieu = 'tu_choi';
  const loi = await o.bamNutDau();
  speedKieu = 'ok';
  assert.equal(loi.body?.code, 'KENH_TRUNG_TINH_LOI', JSON.stringify(loi.body));
  assert.equal(o.nut().kenhDuPhong, 'sms', 'không mời nút dự phòng');

  const r = await o.bamDuPhong();
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(daGui, ['sms'], 'tin dự phòng phải là tin hiện tên đơn vị');
  assert.equal(o.o.kenhDaGui, 'sms');

  const cau = o.cau();
  assert.doesNotMatch(cau, VERIFY, `tin vừa tới máy mang tên đơn vị mà ô vẫn hứa: «${cau}»`);
  assert.match(cau, TEN_DON_VI, `ô phải nói tin mang tên đơn vị công an: «${cau}»`);
});

test('BUG-082 (2): sau tin dự phòng, "Gửi lại" đi kênh trung tính, KHÔNG cảnh báo; thành công → ô quay về lời hứa "Verify"', { skip: BO_QUA }, async () => {
  const o = await moO();
  speedKieu = 'tu_choi';
  await o.bamNutDau();
  speedKieu = 'ok';
  assert.equal((await o.bamDuPhong()).status, 200);
  assert.doesNotMatch(o.cau(), VERIFY);

  const n = o.nut();
  assert.equal(n.kenhGuiLai, 'speedsms', '"Gửi lại" phải đi kênh trung tính');
  assert.equal(n.guiLaiCanXacNhan, false, '"Gửi lại" đi kênh trung tính thì không mang cảnh báo hiện tên');
  daGui.length = 0;
  const r = await o.bamGuiLai();
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(daGui, ['speedsms']);
  assert.match(o.cau(), VERIFY, 'tin vừa gửi là "Verify" → ô phải quay về lời hứa Verify');
});

test('BUG-082 (2b): "Gửi lại" trung tính lại báo lỗi → được mời dự phòng lần nữa; tin cuối là tin hiện tên → không hứa "Verify"', { skip: BO_QUA }, async () => {
  const o = await moO();
  speedKieu = 'tu_choi';
  await o.bamNutDau();
  speedKieu = 'ok';
  await o.bamDuPhong();
  speedKieu = 'tu_choi';
  const loi = await o.bamGuiLai();
  speedKieu = 'ok';
  assert.equal(loi.body?.code, 'KENH_TRUNG_TINH_LOI');
  /* Tin cuối tới máy vẫn là tin hiện tên — lỗi lần gửi lại không đổi điều đó */
  assert.doesNotMatch(o.cau(), VERIFY);
  assert.equal(o.nut().kenhDuPhong, 'sms');
  /* (Lượt thứ tư cho cùng số chạm giới hạn 3 mã/giờ/số của máy chủ — không gửi nữa) */
});

test('BUG-082 (3): chỉ gửi qua kênh trung tính (gửi rồi gửi lại) → giữ lời hứa "Verify", không cảnh báo, không tin hiện tên', { skip: BO_QUA }, async () => {
  const o = await moO();
  assert.equal((await o.bamNutDau()).status, 200);
  assert.match(o.cau(), VERIFY);
  assert.equal(o.nut().guiLaiCanXacNhan, false);
  assert.equal((await o.bamGuiLai()).status, 200);
  assert.match(o.cau(), VERIFY);
  assert.deepEqual(daGui, ['speedsms', 'speedsms']);
});

test('BUG-082 (5): thanh tin chờ — trung tính lỗi → dự phòng → ô dùng câu của tin chờ (tên đơn vị), không hứa "Verify"', { skip: BO_QUA }, async () => {
  const o = await moO({ trongTinCho: true });
  speedKieu = 'tu_choi';
  await o.bamNutDau();
  speedKieu = 'ok';
  assert.equal(o.nut().kenhDuPhong, 'sms');
  assert.equal((await o.bamDuPhong()).status, 200);
  assert.deepEqual(daGui, ['sms']);
  assert.equal(gd.khoaCauNguoiGui(o.nut(), { trongTinCho: true, batBuoc: false }), 'xms.tenNguoiGuiTinCho');
  assert.doesNotMatch(o.cau(), VERIFY);
  /* Gửi lại trung tính thành công → lời hứa Verify (tin vừa gửi đúng là Verify) */
  assert.equal((await o.bamGuiLai()).status, 200);
  assert.match(o.cau(), VERIFY);
});

test('BUG-082: máy chủ không có kênh trung tính (zalo,sms) — mọi tin mang tên đơn vị → không bao giờ hứa "Verify" (giữ như cũ)', { skip: BO_QUA }, async () => {
  process.env.KENH_XAC_MINH_SDT = 'zalo,sms';
  const o = await moO();
  assert.doesNotMatch(o.cau(), VERIFY);
  assert.equal((await o.bamNutDau()).status, 200);
  assert.doesNotMatch(o.cau(), VERIFY);
});
