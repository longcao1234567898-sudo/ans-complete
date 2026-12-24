/**
 * BUG-073 — KÊNH HIỆN TÊN ĐƠN VỊ CHỈ LÀ DỰ PHÒNG CỦA KÊNH TRUNG TÍNH
 *
 * Hướng người vận hành chọn ("Kênh tên đơn vị để dự phòng"): máy chủ chỉ gửi tin qua kênh mang
 * tên đơn vị (Zalo OA, SMS brandname) tới một số khi kênh trung tính (SpeedSMS "Verify") ĐÃ gửi
 * tới chính số đó và nhà cung cấp BÁO LỖI. Ngoài trường hợp đó thì từ chối — kể cả khi yêu cầu kèm
 * xacNhanHienTen:true (cờ đó là lời đồng ý của người dùng, không chặn người ngoài). Đơn vị chỉ
 * khai kênh mang tên thì máy chủ báo đỏ lúc khởi động (rủi ro đơn vị chấp nhận, cấu hình vẫn chạy).
 *
 * Mọi ca nhóm A đóng vai KẺ GỌI THẲNG API: tự khai mọi trường (kenh, xacNhanHienTen, huaTrungTinh).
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
const { dangKyKenh } = await import('../src/lib/kenh-gui-ma.js');

/* Kênh giả ghi lại tin đã gửi. speedsms: 'ok' | 'tu_choi' (nhà cung cấp báo lỗi rõ, vd hết tiền)
   | 'nem' (hết giờ chờ / đứt mạng — mập mờ, có thể đã gửi) */
const daGui = [];
let speedKieu = 'ok';
for (const ten of ['zalo', 'sms']) dangKyKenh(ten, { guiMa: async () => { daGui.push(ten); return { ok: true }; } });
dangKyKenh('speedsms', {
  guiMa: async () => {
    if (speedKieu === 'tu_choi') return { ok: false, lyDo: 'speedsms_300' };
    if (speedKieu === 'nem') throw new Error('het gio');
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
const ipMoi = () => `10.73.${(++soIp >> 8) & 255}.${soIp & 255}`;
let soSdt = 0;
const sdtMoi = () => `09${String(7300000 + 7919 * ++soSdt).padStart(8, '0').slice(-8)}`;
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
/* Mỗi lượt: IP mới, máy mới, phiếu mới (trừ khi truyền phiếu) — kẻ gọi thẳng API đổi được hết */
const guiMa = (soDienThoai, them = {}, phieu = phieuCu()) =>
  goi('/gui-ma', { soDienThoai, phieuMoForm: phieu, deviceId: crypto.randomUUID(), ...them });
/* Kẻ tấn công khai đủ mọi cờ "đồng ý" */
const DU_CO = { xacNhanHienTen: true, huaTrungTinh: false };

/** Bị từ chối vì chưa có lỗi kênh trung tính, và KHÔNG tin hiện tên nào đi */
function biTuChoi(r, nhan) {
  assert.equal(r.status, 403, `${nhan}: ${r.status} ${JSON.stringify(r.body)}`);
  assert.equal(r.body.code, 'HIEN_TEN_CHI_DU_PHONG', nhan);
  assert.equal(daGui.filter((k) => k !== 'speedsms').length, 0, `${nhan}: đã gửi tin hiện tên đơn vị: ${daGui}`);
}

/** Người dân thật: kênh trung tính báo lỗi cho số này (dùng cùng phiếu), rồi chờ qua giới hạn 1 phút/số */
async function trungTinhBaoLoi(so, phieu, them = {}) {
  const truoc = speedKieu;
  speedKieu = 'tu_choi';
  const r = await guiMa(so, { huaTrungTinh: true, ...them }, phieu);
  speedKieu = truoc;
  ctl.troiQua(2);
  return r;
}

/* ============================ NHÓM A — phải hết hỏng ============================ */

test('A1 (RS1-a): hứa Verify, kẻ gọi thẳng API khai kenh sms + mọi cờ -> từ chối, không gửi', { skip: BO_QUA }, async () => {
  biTuChoi(await guiMa(sdtMoi(), { kenh: 'sms', ...DU_CO }), 'huaTrungTinh:false');
  biTuChoi(await guiMa(sdtMoi(), { kenh: 'sms', xacNhanHienTen: true, huaTrungTinh: true }), 'huaTrungTinh:true');
  biTuChoi(await guiMa(sdtMoi(), { kenh: 'sms', xacNhanHienTen: true }), 'thiếu huaTrungTinh (đúng nguyên văn RS1-a)');
});

test('A1: kênh trung tính GỬI ĐƯỢC tới số đó (không lỗi) -> vẫn không mở kênh hiện tên', { skip: BO_QUA }, async () => {
  const so = sdtMoi();
  const phieu = phieuCu();
  assert.equal((await guiMa(so, { huaTrungTinh: true }, phieu)).status, 200);
  ctl.troiQua(2);
  daGui.length = 0;
  biTuChoi(await guiMa(so, { kenh: 'sms', ...DU_CO }, phieu), 'sau lần Verify thành công');
});

test('A2: mở speedsms + zalo, kẻ gọi khai kenh zalo + mọi cờ -> từ chối', { skip: BO_QUA }, async () => {
  process.env.KENH_XAC_MINH_SDT = 'speedsms,zalo';
  biTuChoi(await guiMa(sdtMoi(), { kenh: 'zalo', ...DU_CO }), 'zalo');
});

test('A2/A3/A4/A5: chỉ khai kênh hiện tên đơn vị -> máy chủ BÁO ĐỎ lúc khởi động (rủi ro đơn vị chấp nhận)', () => {
  const coBaoDo = (env) => /🔴[^\n]*hiện tên đơn vị/.test(xm.moTaXacMinhSdt({ ...process.env, ...env }));
  for (const env of [
    { KENH_XAC_MINH_SDT: 'zalo' },                                     // A2 RS1-b
    { KENH_XAC_MINH_SDT: 'zalo,sms' },                                 // A3
    { KENH_XAC_MINH_SDT: 'sms' },                                      // A4
    { KENH_XAC_MINH_SDT: 'speedsms', SPEEDSMS_SENDER: 'CAPHUONG' },    // A5
    { KENH_XAC_MINH_SDT: 'speedsms,sms', SPEEDSMS_SENDER: 'CAPHUONG' },
  ]) assert.ok(coBaoDo({ SPEEDSMS_SENDER: '', ...env }), `không báo đỏ: ${JSON.stringify(env)}`);
  /* Có kênh trung tính thì không báo đỏ (kênh hiện tên chỉ còn là dự phòng) */
  for (const env of [{ KENH_XAC_MINH_SDT: 'speedsms' }, { KENH_XAC_MINH_SDT: 'speedsms,sms' }, { KENH_XAC_MINH_SDT: 'zalo,speedsms' }]) {
    assert.ok(!coBaoDo({ SPEEDSMS_SENDER: '', ...env }), `báo đỏ oan: ${JSON.stringify(env)}`);
  }
});

test('A3: kenh bỏ trống, kênh hiện tên đứng đầu (zalo,speedsms) -> chỉ thử kênh trung tính, không rơi sang zalo', { skip: BO_QUA }, async () => {
  process.env.KENH_XAC_MINH_SDT = 'zalo,speedsms';
  const r = await guiMa(sdtMoi(), DU_CO);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(daGui, ['speedsms'], 'kênh hiện tên đứng đầu vẫn đi khi kenh bỏ trống');
  /* SpeedSMS báo lỗi -> vẫn KHÔNG tự rơi sang zalo trong cùng lượt */
  speedKieu = 'tu_choi';
  daGui.length = 0;
  const loi = await guiMa(sdtMoi(), DU_CO);
  assert.equal(loi.status, 502, JSON.stringify(loi.body));
  assert.deepEqual(daGui, []);
});

test('A4: brandname eSMS "sms" đứng đầu (sms,speedsms) -> kenh trống đi speedsms; kenh sms bị từ chối', { skip: BO_QUA }, async () => {
  process.env.KENH_XAC_MINH_SDT = 'sms,speedsms';
  assert.equal((await guiMa(sdtMoi(), DU_CO)).status, 200);
  assert.deepEqual(daGui, ['speedsms']);
  daGui.length = 0;
  biTuChoi(await guiMa(sdtMoi(), { kenh: 'sms', ...DU_CO }), 'kenh sms');
});

test('A6: lãnh đạo chọn kênh hiện tên trên trang cán bộ (máy chủ có kênh trung tính) -> không mở được đường gửi tin hiện tên', { skip: BO_QUA }, async () => {
  for (const [dsMayChu, kenh] of [['speedsms,zalo', 'zalo'], ['speedsms,sms', 'sms']]) {
    process.env.KENH_XAC_MINH_SDT = dsMayChu;
    ch._datLaiChoTest();
    await ch.luuCauHinhGuiMa(pool, { kenh }, 1);
    biTuChoi(await guiMa(sdtMoi(), { kenh, ...DU_CO }), `${kenh}: có kenh`);
    biTuChoi(await guiMa(sdtMoi(), DU_CO), `${kenh}: kenh trống`);
  }
});

test('A7: cùng số nạn nhân, đổi IP/máy/phiếu mỗi lượt, SpeedSMS chạy bình thường -> 0 tin hiện tên', { skip: BO_QUA }, async () => {
  const so = sdtMoi();
  for (let i = 0; i < 6; i++) {
    biTuChoi(await guiMa(so, { kenh: 'sms', ...DU_CO }), `lượt ${i + 1}`);
    ctl.troiQua(2);
  }
});

test('A7: lúc SpeedSMS hỏng — kẻ gọi tự gây "báo lỗi" cho số nạn nhân: mỗi lỗi chỉ mở MỘT tin hiện tên, ≤ 2 tin/số/ngày', { skip: BO_QUA }, async () => {
  const so = sdtMoi();
  const phieu = phieuCu();
  let hienTen = 0;
  for (let i = 0; i < 6; i++) {
    await trungTinhBaoLoi(so, phieu);
    for (let j = 0; j < 2; j++) {
      const r = await guiMa(so, { kenh: 'sms', ...DU_CO }, phieu);
      if (r.status === 200) hienTen++;
      ctl.troiQua(2);
    }
  }
  assert.ok(hienTen <= 2, `số nạn nhân nhận ${hienTen} tin hiện tên trong một ngày`);
  assert.equal(daGui.filter((k) => k === 'sms').length, hienTen);
});

test('A7: "báo lỗi" gắn với phiếu đã gặp lỗi — phiếu khác không dùng được', { skip: BO_QUA }, async () => {
  const so = sdtMoi();
  await trungTinhBaoLoi(so, phieuCu());
  biTuChoi(await guiMa(so, { kenh: 'sms', ...DU_CO }), 'phiếu khác');
});

test('A7: kênh trung tính hết giờ chờ / đứt mạng (mập mờ, có thể đã gửi) KHÔNG tính là báo lỗi', { skip: BO_QUA }, async () => {
  const so = sdtMoi();
  const phieu = phieuCu();
  speedKieu = 'nem';
  assert.equal((await guiMa(so, { huaTrungTinh: true }, phieu)).status, 502);
  speedKieu = 'ok';
  ctl.troiQua(2);
  biTuChoi(await guiMa(so, { kenh: 'sms', ...DU_CO }, phieu), 'sau lỗi mập mờ');
});

test('A7: "báo lỗi" chỉ sống 30 phút', { skip: BO_QUA }, async () => {
  const so = sdtMoi();
  const phieu = phieuCu();
  await trungTinhBaoLoi(so, phieu);
  ctl.troiQua(31);
  biTuChoi(await guiMa(so, { kenh: 'sms', ...DU_CO }, phieu), 'quá 30 phút');
});

test('A7: trần riêng cả hệ thống cho tin dự phòng mỗi ngày — lúc SpeedSMS hỏng, nhiều số cũng không vượt', { skip: BO_QUA }, async () => {
  const TRAN = xm.TRAN_DU_PHONG_NGAY;
  assert.ok(Number.isInteger(TRAN) && TRAN > 0 && TRAN <= 100, `TRAN_DU_PHONG_NGAY=${TRAN}`);
  process.env.XAC_MINH_TRAN_NGAY = '100000';
  let duoc = 0;
  let loiTran = 0;
  for (let i = 0; i < TRAN + 3; i++) {
    const so = sdtMoi();
    const phieu = phieuCu();
    await trungTinhBaoLoi(so, phieu);
    const r = await guiMa(so, { kenh: 'sms', ...DU_CO }, phieu);
    if (r.status === 200) duoc++;
    else if (r.status === 503) loiTran++;
  }
  assert.equal(duoc, TRAN, `gửi ${duoc} tin dự phòng, trần ${TRAN}`);
  assert.equal(loiTran, 3);
});

/* Giao diện: tệp mã nguồn React đọc tĩnh (kiểu dự án đang dùng); kiểm trên trình duyệt ghi ở Bug Log */
const goc = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const doc = (p) => fs.readFileSync(path.join(goc, p), 'utf8');

test('A8: giao diện — chỉ mời kênh hiện tên sau khi máy chủ báo kênh trung tính lỗi; "Gửi lại" đi kênh trung tính', () => {
  const o = doc('src/components/FeedbackForm/XacMinhSoDienThoai.tsx');
  assert.match(o, /KENH_TRUNG_TINH_LOI/, 'ô xác minh không biết máy chủ báo kênh trung tính lỗi');
  assert.match(o, /HIEN_TEN_CHI_DU_PHONG/, 'ô xác minh không xử lý lời từ chối kênh hiện tên');
  assert.match(o, /hienTenChiDuPhong/, 'ô xác minh không đọc chế độ dự phòng của máy chủ');
  assert.match(o, /kenhDuPhong/, 'không có nút gửi dự phòng');
  assert.match(doc('src/services/feedbackService.ts'), /hienTenChiDuPhong/, 'dịch vụ không đọc chế độ dự phòng');
});

/* ======================== NHÓM B — không được làm hỏng ======================== */

test('B1: người dân hứa Verify nhận SpeedSMS bình thường; trang-thai báo chế độ dự phòng', { skip: BO_QUA }, async () => {
  const tt = await trangThai();
  assert.equal(tt.tenGuiTrungTinh, true);
  assert.equal(tt.hienTenChiDuPhong, true);
  assert.equal((await guiMa(sdtMoi(), { huaTrungTinh: true })).status, 200);
  assert.equal((await guiMa(sdtMoi())).status, 200, 'giao diện cũ');
  assert.deepEqual(daGui, ['speedsms', 'speedsms']);
});

test('B2: SpeedSMS báo lỗi cho số của bà con -> lời báo có mã KENH_TRUNG_TINH_LOI; bấm nút hiện tên (đã cảnh báo) -> nhận được', { skip: BO_QUA }, async () => {
  const so = sdtMoi();
  const phieu = phieuCu();
  const loi = await trungTinhBaoLoi(so, phieu);
  assert.equal(loi.status, 502, JSON.stringify(loi.body));
  assert.equal(loi.body.code, 'KENH_TRUNG_TINH_LOI');
  const r = await guiMa(so, { kenh: 'sms', xacNhanHienTen: true, huaTrungTinh: true }, phieu);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.kenh, 'sms');
  assert.deepEqual(daGui, ['sms']);
});

test('B2 (canh chốt BUG-064): có lỗi kênh trung tính, máy chủ hứa Verify, kenh sms + huaTrungTinh:false + KHÔNG xác nhận -> 409', { skip: BO_QUA }, async () => {
  const so = sdtMoi();
  const phieu = phieuCu();
  await trungTinhBaoLoi(so, phieu);
  const r = await guiMa(so, { kenh: 'sms', huaTrungTinh: false }, phieu);
  assert.equal(r.status, 409, JSON.stringify(r.body));
  assert.equal(r.body.code, 'CAN_XAC_NHAN_HIEN_TEN');
  assert.deepEqual(daGui, []);
  /* Lượt bị hỏi lại không tiêu "báo lỗi": xác nhận rồi gửi được */
  assert.equal((await guiMa(so, { kenh: 'sms', xacNhanHienTen: true, huaTrungTinh: false }, phieu)).status, 200);
});

test('B2: tiêu "báo lỗi" một lần — gửi lại qua kênh hiện tên phải qua kênh trung tính trước', { skip: BO_QUA }, async () => {
  const so = sdtMoi();
  const phieu = phieuCu();
  await trungTinhBaoLoi(so, phieu);
  assert.equal((await guiMa(so, { kenh: 'sms', xacNhanHienTen: true, huaTrungTinh: true }, phieu)).status, 200);
  ctl.troiQua(2);
  daGui.length = 0;
  biTuChoi(await guiMa(so, { kenh: 'sms', xacNhanHienTen: true, huaTrungTinh: true }, phieu), 'gửi lại không qua trung tính');
  /* "Gửi lại" kênh mặc định (trung tính) vẫn được */
  assert.equal((await guiMa(so, { huaTrungTinh: true }, phieu)).status, 200);
});

test('B3/B6: lượt bị từ chối không ăn hạn mức của số nạn nhân (chốt đặt trước bộ đếm theo số)', { skip: BO_QUA }, async () => {
  const so = sdtMoi();
  for (let i = 0; i < 6; i++) biTuChoi(await guiMa(so, { kenh: 'sms', ...DU_CO }), `lượt ${i + 1}`);
  const r = await guiMa(so, { huaTrungTinh: true });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(daGui, ['speedsms']);
});

test('B3: giới hạn theo số vẫn áp cho tin dự phòng (1 tin/phút/số)', { skip: BO_QUA }, async () => {
  const so = sdtMoi();
  const phieu = phieuCu();
  speedKieu = 'tu_choi';
  assert.equal((await guiMa(so, { huaTrungTinh: true }, phieu)).status, 502);
  speedKieu = 'ok';
  /* Chưa qua 1 phút: bị giới hạn theo số, "báo lỗi" vẫn còn cho lượt sau */
  const som = await guiMa(so, { kenh: 'sms', xacNhanHienTen: true, huaTrungTinh: true }, phieu);
  assert.equal(som.status, 429, JSON.stringify(som.body));
  ctl.troiQua(2);
  assert.equal((await guiMa(so, { kenh: 'sms', xacNhanHienTen: true, huaTrungTinh: true }, phieu)).status, 200);
});

test('B3: chỉ khai kênh hiện tên (zalo,sms) — cấu hình đơn vị chấp nhận rủi ro vẫn chạy như cũ', { skip: BO_QUA }, async () => {
  process.env.KENH_XAC_MINH_SDT = 'zalo,sms';
  assert.equal((await trangThai()).hienTenChiDuPhong, undefined);
  assert.equal((await guiMa(sdtMoi(), { kenh: 'zalo', huaTrungTinh: false })).status, 200);
  assert.equal((await guiMa(sdtMoi(), { kenh: 'sms', huaTrungTinh: false })).status, 200);
  assert.deepEqual(daGui, ['zalo', 'sms']);
});

test('B4: tin ẩn danh không bao giờ bị đòi xác minh số', () => {
  const env = { ...process.env, KENH_XAC_MINH_SDT: 'speedsms,sms', XAC_MINH_SDT_BAT_BUOC: '1' };
  assert.equal(xm.chanTinChuaXacMinh({ isAnonymous: true }, env), null);
});

test('B5: XAC_MINH_SDT_BAT_BUOC=1 vẫn chặn tin có tên chưa xác minh khi kênh tắt', () => {
  const env = { ...process.env, KENH_XAC_MINH_SDT: '', XAC_MINH_SDT_BAT_BUOC: '1' };
  const chan = xm.chanTinChuaXacMinh({ isAnonymous: false, phone: '0912345678' }, env);
  assert.equal(chan?.status, 503);
});
