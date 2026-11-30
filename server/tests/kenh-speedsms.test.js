/**
 * P135 — BỘ KẾT NỐI SpeedSMS (SMS, brandname mặc định "Verify")
 *
 * Theo tài liệu chính thức speedsms.vn/sms-api-service (mã mẫu NodeJS của SpeedSMS,
 * đọc 2026-11-30): POST https://api.speedsms.vn/index.php/sms/send, Basic
 * base64(token + ':x'), JSON { to: [...], content, sms_type, sender }; sms_type 4 =
 * brandname mặc định Verify/Notify, 3 = brandname riêng; trả { status, code, data }.
 *
 * Không gọi SpeedSMS thật: thay `fetch` bằng bản giả. Chứng minh:
 *   1. Thiếu khoá thì KHÔNG đăng ký kênh (cấu hình khai kênh đó -> tắt cả tính năng).
 *   2. Token đi trong header, KHÔNG nằm trên địa chỉ (ví dụ curl của SpeedSMS để token
 *      trên query — lọt vào nhật ký proxy).
 *   3. Chỉ status=success + code=00 là nhận lệnh; mã lỗi "chắc chắn chưa gửi" -> ok:false;
 *      còn lại (500, mã lạ, HTTP lỗi, đứt mạng) -> NÉM (mập mờ, có thể đã tính tiền).
 *   4. Nhật ký không chứa số điện thoại, mã, token.
 */
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

const { dangKySpeedSms, DUONG_SPEEDSMS } = await import('../src/lib/kenh/speedsms.js');
const { cauHinhKenh, guiQuaKenh } = await import('../src/lib/kenh-gui-ma.js');

const TOKEN = 'token-speedsms-bi-mat-0123456789';
const SO = '0912345678';
const MA = '482913';
const NOI_DUNG = `Ma xac nhan cua ban: ${MA}. Het han sau 5 phut. Khong chia se ma nay cho bat ky ai.`;

const fetchGoc = globalThis.fetch;
const errorGoc = console.error;
let lenh; let traLoi; let nhatKy;
const json = (o, status = 200) => async () => new Response(JSON.stringify(o), { status });
beforeEach(() => {
  lenh = [];
  nhatKy = [];
  traLoi = json({ status: 'success', code: '00', data: { tranId: 1, totalSMS: 1, totalPrice: 450, invalidPhone: [] } });
  globalThis.fetch = async (url, opt) => { lenh.push({ url: String(url), than: JSON.parse(opt.body), opt }); return traLoi(); };
  console.error = (...a) => nhatKy.push(a.map(String).join(' '));
});
afterEach(() => {
  globalThis.fetch = fetchGoc;
  console.error = errorGoc;
});

const gui = () => guiQuaKenh(['speedsms'], { soDienThoai: SO, noiDung: NOI_DUNG, ma: MA });

test('thiếu token: không đăng ký kênh; cấu hình khai "speedsms" thì TẮT, không âm thầm bỏ', () => {
  assert.deepEqual(dangKySpeedSms({}), []);
  assert.deepEqual(dangKySpeedSms({ SPEEDSMS_ACCESS_TOKEN: '   ' }), []);
  const kq = cauHinhKenh({ KENH_XAC_MINH_SDT: 'speedsms' });
  assert.equal(kq.bat, false);
  assert.match(kq.lyDo, /speedsms/);
});

test('có token: kênh speedsms bật; gửi đúng địa chỉ HTTPS, Basic token:x trong header, KHÔNG để token trên địa chỉ', async () => {
  assert.deepEqual(dangKySpeedSms({ SPEEDSMS_ACCESS_TOKEN: TOKEN }), ['speedsms']);
  assert.equal(cauHinhKenh({ KENH_XAC_MINH_SDT: 'speedsms' }).bat, true);
  assert.deepEqual(await gui(), { ok: true, kenh: 'speedsms' });
  assert.equal(lenh.length, 1);
  assert.equal(lenh[0].url, DUONG_SPEEDSMS);
  assert.equal(lenh[0].url, 'https://api.speedsms.vn/index.php/sms/send');
  assert.ok(!lenh[0].url.includes(TOKEN) && !lenh[0].url.includes('access-token'), 'token nằm trên địa chỉ');
  assert.equal(lenh[0].opt.method, 'POST');
  assert.equal(lenh[0].opt.headers.Authorization, `Basic ${Buffer.from(`${TOKEN}:x`).toString('base64')}`);
  assert.equal(lenh[0].opt.headers['Content-Type'], 'application/json');
  assert.equal(lenh[0].opt.redirect, 'error');
  assert.ok(lenh[0].opt.signal, 'không có hạn chờ');
});

test('mặc định brandname "Verify" (sms_type 4, không cần đăng ký); số đổi sang 84..., nội dung đúng câu trung tính', async () => {
  dangKySpeedSms({ SPEEDSMS_ACCESS_TOKEN: TOKEN });
  await gui();
  assert.deepEqual(lenh[0].than, { to: ['84912345678'], content: NOI_DUNG, sms_type: 4, sender: '' });
});

test('khai SPEEDSMS_SENDER (brandname riêng đã đăng ký): sms_type 3 kèm tên đó', async () => {
  dangKySpeedSms({ SPEEDSMS_ACCESS_TOKEN: TOKEN, SPEEDSMS_SENDER: 'CA PHUONG' });
  await gui();
  assert.equal(lenh[0].than.sms_type, 3);
  assert.equal(lenh[0].than.sender, 'CA PHUONG');
  dangKySpeedSms({ SPEEDSMS_ACCESS_TOKEN: TOKEN });   // trả về mặc định cho các test sau
});

for (const [ma, y] of [['300', 'hết tiền'], ['105', 'số sai'], ['101', 'thiếu tham số'], ['007', 'IP bị khoá'],
  ['008', 'tài khoản bị khoá'], ['009', 'không được gọi API'], ['110', 'mã hoá nội dung'], ['113', 'nội dung quá dài']]) {
  test(`mã ${ma} (${y}) là CHẮC CHẮN chưa gửi -> ok:false, nhật ký có mã lỗi nhưng không lộ số / mã / token`, async () => {
    dangKySpeedSms({ SPEEDSMS_ACCESS_TOKEN: TOKEN });
    traLoi = json({ status: 'error', code: ma, message: `loi ${SO} ${MA}`, invalidPhone: [SO] });
    assert.deepEqual(await gui(), { ok: false, lyDo: 'tu_choi' });
    const log = nhatKy.join('\n');
    assert.match(log, new RegExp(`SpeedSMS.*mã ${ma}`), 'nhật ký không ghi mã lỗi để người vận hành tra');
    assert.ok(!log.includes(SO) && !log.includes('912345678') && !log.includes(MA) && !log.includes(TOKEN), log);
  });
}

for (const [ten, tl] of [
  ['mã 500 (lỗi nội bộ, có thể đã nhận)', json({ status: 'error', code: '500', message: 'Internal error' })],
  ['mã lạ', json({ status: 'error', code: '999' })],
  ['success mà code khác 00', json({ status: 'success', code: '01' })],
  ['HTTP 502', json({ status: 'success', code: '00' }, 502)],
  ['không phải JSON', async () => new Response('<html>loi</html>', { status: 200 })],
  ['đứt mạng', async () => { throw new TypeError('fetch failed'); }],
]) {
  test(`${ten} -> mập mờ: NÉM lỗi (không gửi thêm kênh khác), lỗi không lộ số / mã / token`, async () => {
    dangKySpeedSms({ SPEEDSMS_ACCESS_TOKEN: TOKEN });
    traLoi = tl;
    const kq = await gui();
    assert.equal(kq.ok, false);
    assert.equal(kq.lyDo, 'map_mo');
    const log = nhatKy.join('\n');
    assert.ok(!log.includes(SO) && !log.includes(MA) && !log.includes(TOKEN), log);
  });
}

test('số không phải di động VN 10 số -> không gọi SpeedSMS', async () => {
  dangKySpeedSms({ SPEEDSMS_ACCESS_TOKEN: TOKEN });
  const kq = await guiQuaKenh(['speedsms'], { soDienThoai: '+1 415 555 0100', noiDung: NOI_DUNG, ma: MA });
  assert.equal(kq.ok, false);
  assert.equal(lenh.length, 0);
});
