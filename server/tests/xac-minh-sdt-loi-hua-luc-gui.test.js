/**
 * BUG-083 — LỜI HỨA VỀ NGƯỜI GỬI PHẢI SUY TỪ SỰ KIỆN LÚC GỬI, KHÔNG SUY LẠI TỪ CẤU HÌNH HIỆN TẠI
 *
 * Hai đường cùng gốc rễ làm ô xác minh số hứa "người gửi Verify" cho tin đã mang tên đơn vị:
 *   N1 — bấm nút gửi qua kênh hiện tên, máy chủ gửi thật, nhưng câu trả lời không về tới trang
 *        (mạng đứt, cổng mạng 502/504, hết giờ chờ): ô không biết tin đã đi, vẫn hứa "Verify".
 *   N2 — tin hiện tên đã đi, rồi cấu hình kênh đổi (bỏ kênh đó khỏi danh sách; đổi SPEEDSMS_SENDER),
 *        trang hỏi lại /trang-thai: ô xếp loại lại tin CŨ theo cấu hình MỚI và hứa "Verify".
 *
 * TEST HÀNH VI, theo lối của xac-minh-sdt-loi-hua-sau-du-phong.test.js (BUG-082): router thật, nhà
 * cung cấp giả, trạng thái lấy từ /trang-thai thật, nút và câu chữ lấy từ đúng phần mã giao diện
 * dùng (src/utils/nutXacMinhSdt.ts, src/i18n/chu.ts). "Ô" dưới đây giữ đúng những gì
 * XacMinhSoDienThoai.tsx giữ sau mỗi lượt bấm; phần ô ghi nhớ về tin vừa gửi (đã hiện tên hay chưa)
 * đi qua hàm tinHienTenSauLuotGui của nutXacMinhSdt.ts — thiếu hàm đó là ô không nhớ gì (như trước
 * bản vá). Kiểm trên trình duyệt thật ghi ở Bug Log (Phần 2).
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

/* Nhà cung cấp giả. 'tu_choi' = báo lỗi rõ (SpeedSMS 105); 'nem' = hết giờ chờ ở nhà cung cấp (mập mờ) */
const daGui = [];
let speedKieu = 'ok';
let smsKieu = 'ok';
dangKyKenh('zalo', { guiMa: async () => { daGui.push('zalo'); return { ok: true }; } });
dangKyKenh('sms', {
  guiMa: async () => {
    daGui.push('sms');
    if (smsKieu === 'nem') throw new Error('het gio cho');
    return { ok: true };
  },
});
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
  smsKieu = 'ok';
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
const ipMoi = () => `10.83.${(++soIp >> 8) & 255}.${soIp & 255}`;
let soSdt = 0;
const sdtMoi = () => `09${String(8300000 + 7919 * ++soSdt).padStart(8, '0').slice(-8)}`;
const phieuCu = () => jwt.sign({ purpose: 'mo_form', iat: Math.floor(Date.now() / 1000) - 60 }, TEST_JWT_SECRET, { expiresIn: '2h', jwtid: crypto.randomUUID() });

async function goi(duong, body) {
  const r = await fetch(`http://127.0.0.1:${server.address().port}/api/xac-minh-sdt${duong}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ipMoi() },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: r.status, body: await r.json().catch(() => null) };
}

/* Lỗi như apiFetch ném ra (src/services/api.ts) — đúng ba trường ô đọc được */
const loiApi = (status, body) => ({ status, tuMayChu: Boolean(body?.error), code: typeof body?.code === 'string' ? body.code : undefined });
/* Cách câu trả lời có thể mất trên đường về (máy chủ đã gửi tin thật) */
const MAT_TRA_LOI = {
  'mạng đứt (Failed to fetch)': () => ({}),
  'hết giờ chờ (AbortError)': () => ({}),
  'cổng mạng 502 (trang HTML)': () => loiApi(502, null),
  'cổng mạng 504 (trang HTML)': () => loiApi(504, null),
};

/**
 * Một ô xác minh mở trên trang, giữ đúng các trạng thái XacMinhSoDienThoai.tsx giữ. `taiLai()` =
 * trang hỏi lại /trang-thai (hết staleTime / quay lại tab). `matTraLoi` = máy chủ xử lý thật nhưng
 * trang nhận về lỗi thay cho câu trả lời.
 */
async function moO({ trongTinCho = false } = {}) {
  let tt = (await goi('/trang-thai')).body;
  const so = sdtMoi();
  const phieu = phieuCu();
  const o = { kenhDaGui: '', duPhong: false, tinHienTen: false };
  let daHua = !!tt.tenGuiTrungTinh;
  const huaDaHien = () => trongTinCho || daHua || !!tt.tenGuiTrungTinh;
  const capNhat = gd.tinHienTenSauLuotGui ?? (() => false);   // trước bản vá: ô không nhớ gì
  const nut = () => gd.tinhNutXacMinh(tt, { ...o, huaDaHien: huaDaHien() });
  const cau = () => layChu('vi', gd.khoaCauNguoiGui(nut(), { trongTinCho, batBuoc: !!tt.batBuoc }));
  async function bam(kenh, xacNhan, matTraLoi) {
    const huaDaHienLucGui = huaDaHien();
    const r = await goi('/gui-ma', { soDienThoai: so, phieuMoForm: phieu, deviceId: crypto.randomUUID(), kenh, xacNhanHienTen: xacNhan, huaTrungTinh: huaDaHienLucGui });
    ctl.troiQua(2); /* hết đếm ngược 60 giây (và giới hạn 1 phút/số của máy chủ) */
    const luot = { kenh, xacNhanHienTen: !!xacNhan, huaDaHien: huaDaHienLucGui };
    if (r.status === 200 && !matTraLoi) {
      o.tinHienTen = capNhat(tt, o.tinHienTen, { ...luot, ketQua: { ok: true, ...r.body } });
      o.kenhDaGui = r.body.kenh; o.duPhong = false;
      return r;
    }
    const loi = matTraLoi ? matTraLoi() : loiApi(r.status, r.body);
    o.tinHienTen = capNhat(tt, o.tinHienTen, { ...luot, ketQua: { ok: false, ...loi } });
    if (loi.code === 'KENH_TRUNG_TINH_LOI') o.duPhong = true;
    if (loi.code === 'HIEN_TEN_CHI_DU_PHONG') o.duPhong = false;
    return r;
  }
  return {
    o, nut, cau,
    get tt() { return tt; },
    taiLai: async () => { tt = (await goi('/trang-thai')).body; if (tt.tenGuiTrungTinh) daHua = true; },
    bamNutDau: (m) => bam(nut().kenhMacDinh, nut().canXacNhan(nut().kenhMacDinh), m),
    bamDuPhong: (m) => bam(nut().kenhDuPhong, true, m),
    bamGuiLai: (m) => bam(nut().kenhGuiLai, nut().guiLaiCanXacNhan, m),
  };
}

const VERIFY = /"Verify"/;
const TEN_DON_VI = /tài khoản chính thức của đơn vị công an/;

/** SpeedSMS báo lỗi rõ cho số này → ô mời nút dự phòng (kênh hiện tên) */
async function denNutDuPhong(o) {
  speedKieu = 'tu_choi';
  const loi = await o.bamNutDau();
  speedKieu = 'ok';
  assert.equal(loi.body?.code, 'KENH_TRUNG_TINH_LOI', JSON.stringify(loi.body));
  assert.equal(o.nut().kenhDuPhong, 'sms', 'không mời nút dự phòng');
  assert.match(o.cau(), VERIFY, 'chưa có tin nào đi: còn hứa Verify');
  daGui.length = 0;
}

/* ----------------------------------------------------------------------------- N1 */

for (const [ten, matTraLoi] of Object.entries(MAT_TRA_LOI)) {
  test(`BUG-083 N1: bấm nút dự phòng, tin hiện tên đi thật, câu trả lời mất (${ten}) → ô KHÔNG còn hứa "Verify"`, { skip: BO_QUA }, async () => {
    const o = await moO();
    await denNutDuPhong(o);
    const r = await o.bamDuPhong(matTraLoi);
    assert.equal(r.status, 200, `máy chủ phải xử lý thật: ${JSON.stringify(r.body)}`);
    assert.deepEqual(daGui, ['sms'], 'tin hiện tên đơn vị đã đi');
    assert.equal(o.o.kenhDaGui, '', 'trang không nhận được câu trả lời');
    const cau = o.cau();
    assert.doesNotMatch(cau, VERIFY, `tin mang tên đơn vị có thể đã tới máy mà ô vẫn hứa: «${cau}»`);
    assert.match(cau, TEN_DON_VI);
  });
}

test('BUG-083 N1: nhà cung cấp hết giờ chờ (máy chủ trả 502 không mã — mập mờ) sau nút dự phòng → ô KHÔNG hứa "Verify"', { skip: BO_QUA }, async () => {
  const o = await moO();
  await denNutDuPhong(o);
  smsKieu = 'nem';
  const r = await o.bamDuPhong();
  assert.equal(r.status, 502, JSON.stringify(r.body));
  assert.equal(r.body?.code, undefined);
  assert.deepEqual(daGui, ['sms'], 'tin có thể đã tới (nhà cung cấp không trả lời kịp)');
  assert.doesNotMatch(o.cau(), VERIFY);
});

test('BUG-083 N1: thanh tin chờ — mất câu trả lời sau nút dự phòng → ô dùng câu tên đơn vị, không "Verify"', { skip: BO_QUA }, async () => {
  const o = await moO({ trongTinCho: true });
  await denNutDuPhong(o);
  await o.bamDuPhong(MAT_TRA_LOI['mạng đứt (Failed to fetch)']);
  assert.deepEqual(daGui, ['sms']);
  assert.equal(gd.khoaCauNguoiGui(o.nut(), { trongTinCho: true, batBuoc: false }), 'xms.tenNguoiGuiTinCho');
});

test('BUG-083 N1 — không hỏng: mất câu trả lời khi gửi qua kênh TRUNG TÍNH → giữ "Verify"; "Gửi lại" vẫn trung tính, không cảnh báo', { skip: BO_QUA }, async () => {
  const o = await moO();
  await o.bamNutDau(MAT_TRA_LOI['mạng đứt (Failed to fetch)']);
  assert.deepEqual(daGui, ['speedsms']);
  assert.match(o.cau(), VERIFY, 'tin đi qua "Verify": lời hứa vẫn đúng');
  /* Tin dự phòng đi rồi thành công → "Gửi lại" trung tính thành công → quay về Verify (BUG-082 (2)) */
  await denNutDuPhong(o);
  assert.equal((await o.bamDuPhong()).status, 200);
  assert.doesNotMatch(o.cau(), VERIFY);
  const n = o.nut();
  assert.equal(n.kenhGuiLai, 'speedsms');
  assert.equal(n.guiLaiCanXacNhan, false);
});

test('BUG-083 N1 — không hỏng: máy chủ TỪ CHỐI RÕ nút dự phòng (chưa gửi gì) → ô không đổi lời hứa', { skip: BO_QUA }, async () => {
  const o = await moO();
  await denNutDuPhong(o);
  /* Lãnh đạo bỏ kênh sms giữa chừng: máy chủ trả KENH_CHUA_MO trước mọi bước gửi */
  await ch.luuCauHinhGuiMa(pool, { kenh: 'speedsms' }, 1);
  const r = await o.bamDuPhong();
  assert.equal(r.body?.code, 'KENH_CHUA_MO', JSON.stringify(r.body));
  assert.deepEqual(daGui, []);
  assert.match(o.cau(), VERIFY, 'không tin nào đi: lời hứa Verify vẫn đúng');
});

/* ----------------------------------------------------------------------------- N2 */

test('BUG-083 N2: tin dự phòng (sms) đã đi → lãnh đạo chỉ còn chọn speedsms → trang hỏi lại trạng thái → ô KHÔNG hứa "Verify"', { skip: BO_QUA }, async () => {
  const o = await moO();
  await denNutDuPhong(o);
  assert.equal((await o.bamDuPhong()).status, 200);
  assert.deepEqual(daGui, ['sms']);
  assert.doesNotMatch(o.cau(), VERIFY);

  await ch.luuCauHinhGuiMa(pool, { kenh: 'speedsms' }, 1);
  await o.taiLai();
  assert.deepEqual(o.tt.kenh, ['speedsms'], 'cấu hình mới đã tới trang');
  assert.equal(o.o.kenhDaGui, 'sms');
  const cau = o.cau();
  assert.doesNotMatch(cau, VERIFY, `tin vừa tới máy mang tên đơn vị mà ô hứa: «${cau}»`);
  assert.match(cau, TEN_DON_VI);
});

test('BUG-083 N2: tin dự phòng (sms) đã đi → máy chủ bỏ sms khỏi KENH_XAC_MINH_SDT → hỏi lại trạng thái → ô KHÔNG hứa "Verify"', { skip: BO_QUA }, async () => {
  const o = await moO();
  await denNutDuPhong(o);
  assert.equal((await o.bamDuPhong()).status, 200);
  process.env.KENH_XAC_MINH_SDT = 'speedsms';
  await o.taiLai();
  assert.deepEqual(o.tt.kenhHienTen, []);
  assert.doesNotMatch(o.cau(), VERIFY);
});

test('BUG-083 N2: tin đi qua SpeedSMS có SPEEDSMS_SENDER (tên đơn vị) → bỏ SPEEDSMS_SENDER → hỏi lại trạng thái → ô KHÔNG hứa "Verify"', { skip: BO_QUA }, async () => {
  process.env.KENH_XAC_MINH_SDT = 'speedsms';
  process.env.SPEEDSMS_SENDER = 'CA PHUONG';
  const o = await moO();
  assert.doesNotMatch(o.cau(), VERIFY);
  assert.equal((await o.bamNutDau()).status, 200);
  assert.deepEqual(daGui, ['speedsms']);
  delete process.env.SPEEDSMS_SENDER;
  await o.taiLai();
  assert.equal(o.tt.tenGuiTrungTinh, true, 'cấu hình mới: speedsms là "Verify"');
  const cau = o.cau();
  assert.doesNotMatch(cau, VERIFY, `tin vừa tới máy mang brandname đơn vị mà ô hứa: «${cau}»`);
});

test('BUG-083 N2 — không hỏng: tin "Verify" đã đi rồi cấu hình đổi qua lại → không có tin hiện tên nào, giữ "Verify"', { skip: BO_QUA }, async () => {
  const o = await moO();
  assert.equal((await o.bamNutDau()).status, 200);
  assert.deepEqual(daGui, ['speedsms']);
  await ch.luuCauHinhGuiMa(pool, { kenh: 'speedsms' }, 1);
  await o.taiLai();
  assert.match(o.cau(), VERIFY);
});

test('BUG-083 N1 (trọng tài): trang giữ trạng thái cũ, chưa hứa gì → máy chủ vừa khai SPEEDSMS_SENDER → bấm nút đầu, tin brandname đi, câu trả lời mất → bỏ brandname, hỏi lại → ô KHÔNG hứa "Verify"', { skip: BO_QUA }, async () => {
  process.env.KENH_XAC_MINH_SDT = 'sms,speedsms';
  const o = await moO();
  assert.equal(o.tt.tenGuiTrungTinh, undefined, 'lúc mở trang chưa hứa "Verify"');
  assert.equal(o.nut().kenhMacDinh, 'speedsms');
  assert.equal(o.nut().nutDauCanXacNhan, false);
  process.env.SPEEDSMS_SENDER = 'CA PHUONG';   // trang chưa hỏi lại
  const r = await o.bamNutDau(MAT_TRA_LOI['mạng đứt (Failed to fetch)']);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.hienTen, true, 'máy chủ gửi tin mang brandname đơn vị');
  delete process.env.SPEEDSMS_SENDER;
  process.env.KENH_XAC_MINH_SDT = 'speedsms,sms';
  await o.taiLai();
  assert.equal(o.tt.tenGuiTrungTinh, true);
  const cau = o.cau();
  assert.doesNotMatch(cau, VERIFY, `tin brandname đơn vị có thể đã tới máy mà ô hứa: «${cau}»`);
});
