/**
 * P133 — BÁO NGƯỜI DÂN KHI CÁN BỘ NHẮN: WEB PUSH TỰ CHỌN BẬT (ADR-009)
 *
 * Điều phải giữ, theo thứ tự nặng nhẹ:
 *   1. Địa chỉ nhận thông báo là một MÃ ĐỊNH DANH THIẾT BỊ gắn với tin tố giác:
 *      chỉ người cầm vé PIN mới lưu/xoá được, lưu MÃ HOÁ, không route cán bộ nào
 *      đọc ra, và tự xoá khi hồ sơ khép lại / bị xoá / đã xoá danh tính / quá hạn.
 *   2. Máy chủ chỉ gọi tới máy chủ thông báo của hãng trình duyệt (allow-list) —
 *      không thành công cụ gửi yêu cầu tới địa chỉ tuỳ ý (SSRF).
 *   3. Thông báo KHÔNG mang nội dung: gửi rỗng, máy người dân tự hiện câu trung tính.
 *   4. Cấu hình thiếu hoặc sai thì TẮT tính năng, không chạy nửa vời (luật 1).
 *   5. Gửi thông báo lỗi không làm hỏng việc cán bộ nhắn tin.
 */
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import jwt from 'jsonwebtoken';
import { datBienMoiTruongHopLe } from './helpers-test.js';
import { BO_QUA, dungCsdl, goi as goiGoc, TRUONG } from './khung-sqlite.js';

datBienMoiTruongHopLe();

/* Cặp khoá VAPID dựng mới mỗi lần chạy — không có khoá thật nào trong kho mã */
function taoCapKhoa() {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  const jwkRieng = privateKey.export({ format: 'jwk' });
  const jwkCong = publicKey.export({ format: 'jwk' });
  const cong = Buffer.concat([Buffer.from([4]), Buffer.from(jwkCong.x, 'base64url'), Buffer.from(jwkCong.y, 'base64url')]);
  return { cong: cong.toString('base64url'), rieng: jwkRieng.d, publicKey };
}
const KHOA = taoCapKhoa();
const KHOA_KHAC = taoCapKhoa();
const CHU_THE = 'mailto:truc-ban@example.org';

function batVapid(khoa = KHOA, them = {}) {
  process.env.VAPID_PUBLIC_KEY = khoa.cong;
  process.env.VAPID_PRIVATE_KEY = khoa.rieng;
  process.env.VAPID_SUBJECT = CHU_THE;
  Object.assign(process.env, them);
}
function tatVapid() {
  delete process.env.VAPID_PUBLIC_KEY;
  delete process.env.VAPID_PRIVATE_KEY;
  delete process.env.VAPID_SUBJECT;
}

const { pool } = await import('../src/db.js');
const { signAccessToken } = await import('../src/lib/token.js');
const day = await import('../src/lib/thong-bao-day.js');
const { default: chatRouter } = await import('../src/routes/chat.js');
const { default: adminRouter } = await import('../src/routes/admin/index.js');

const ve = (id, purpose = 'chat_reporter') => jwt.sign({ sub: id, purpose }, process.env.JWT_SECRET, { expiresIn: '2h' });

const FCM = 'https://fcm.googleapis.com/fcm/send/dQw4w9WgXcQ:APA91b-dia-chi-gia-lap-cho-test-khong-phai-ma-that';
const MOZILLA = 'https://updates.push.services.mozilla.com/wpush/v2/gAAAAABhY2xpZW50LW1heS1uYXk';
const APPLE = 'https://web.push.apple.com/QGuQyavXutnMei9HuVPC-may-iphone';
const EDGE = 'https://wns2-par02p.notify.windows.com/w/?token=BQYAAABm4R-may-edge';

/* ---- Gửi giả: ghi lại mọi lần gọi tới máy chủ thông báo -------------------- */
let daGoi = [];
let traLoi = () => new Response(null, { status: 201 });
function hamGuiGia(url, opts) {
  daGoi.push({ url, opts });
  return Promise.resolve(traLoi(url, opts));
}
/* Thông báo gửi KHÔNG chờ (route cán bộ trả lời ngay) — test đợi tới khi điều kiện đúng */
async function doi(dieuKien, ms = 1500) {
  const het = Date.now() + ms;
  while (Date.now() < het) {
    if (await dieuKien()) return true;
    await new Promise((r) => setTimeout(r, 10));
  }
  return false;
}

let ctl;
beforeEach(() => {
  batVapid();
  day._datLaiChoTest();
  day._datHamGuiChoTest(hamGuiGia);
  daGoi = [];
  traLoi = () => new Response(null, { status: 201 });
  if (BO_QUA) return;
  ctl = dungCsdl(pool, {
    themCau: [`CREATE TABLE dang_ky_thong_bao (submission_id INT PRIMARY KEY, dia_chi_ma_hoa TEXT NOT NULL,
                 tao_luc TEXT NOT NULL, het_han TEXT NOT NULL)`],
  });
  const them = ctl.db.prepare(`INSERT INTO submissions (id, tracking_code, original_content, category_id, status,
      is_anonymous, chat_pin_hash, identity_erased, created_at, deleted_at) VALUES (?,?,?,3,?,1,'x',?,?,?)`);
  them.run(10, 'ABC123', 'Tố giác đang xử lý', 'processing', 0, ctl.luc(60), null);
  them.run(11, 'ABC124', 'Tố giác chờ duyệt', 'pending_review', 0, ctl.luc(60), null);
  them.run(13, 'ABC126', 'Đã xử lý xong', 'resolved', 0, ctl.luc(60), null);
  them.run(14, 'ABC127', 'Trong thùng rác', 'processing', 0, ctl.luc(60), ctl.luc(30));
  them.run(15, 'ABC128', 'Đã xoá danh tính', 'processing', 1, ctl.luc(60), null);
});
afterEach(() => {
  tatVapid();
  day._datLaiChoTest();
  day._datHamGuiChoTest(null);
});

const dangKy = (id) => ctl.db.prepare('SELECT * FROM dang_ky_thong_bao WHERE submission_id = ?').get(id);
const demDangKy = () => ctl.db.prepare('SELECT COUNT(*) AS n FROM dang_ky_thong_bao').get().n;
const ghiTay = (id, diaChi, hetHan) => ctl.db.prepare(
  'INSERT INTO dang_ky_thong_bao (submission_id, dia_chi_ma_hoa, tao_luc, het_han) VALUES (?,?,?,?)'
).run(id, day._maHoaChoTest(diaChi), ctl.luc(0), hetHan ?? ctl.luc(-60 * 24));

/* Gọi route người dân kèm vé (khung goi() không nhận header riêng) */
async function nguoiDan(method, token, body) {
  const express = (await import('express')).default;
  const app = express();
  app.use(express.json({ limit: '2mb' }));
  app.use('/api/chat', chatRouter);
  const sv = app.listen(0);
  try {
    const r = await fetch(`http://127.0.0.1:${sv.address().port}/api/chat/thong-bao`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await r.text();
    let json = null; try { json = JSON.parse(text); } catch { /* trống */ }
    return { status: r.status, body: json, text };
  } finally { sv.close(); }
}
const canBo = (method, duong, body) => goiGoc({ duongGoc: '/api/admin', router: adminRouter, staff: TRUONG, signAccessToken, method, duong, body });

/* ==========================================================================
   CẤU HÌNH — thiếu thì tắt, sai thì tắt và báo lỗi (luật 1)
   ========================================================================== */
test('không khai VAPID_* -> tính năng tắt, không phải lỗi', () => {
  tatVapid();
  const ch = day.cauHinhDay(process.env);
  assert.equal(ch.bat, false);
  assert.equal(ch.loi, false);
});

for (const [ten, sua] of [
  ['thiếu khoá riêng', { VAPID_PRIVATE_KEY: '' }],
  ['thiếu chủ thể', { VAPID_SUBJECT: '' }],
  ['chủ thể không phải mailto:/https:', { VAPID_SUBJECT: 'http://example.org' }],
  ['khoá công khai sai độ dài', { VAPID_PUBLIC_KEY: Buffer.alloc(33, 4).toString('base64url') }],
  ['khoá riêng sai độ dài', { VAPID_PRIVATE_KEY: Buffer.alloc(31, 1).toString('base64url') }],
  ['hai khoá không cùng một cặp', { VAPID_PUBLIC_KEY: KHOA_KHAC.cong }],
]) {
  test(`cấu hình VAPID ${ten} -> TẮT và đánh dấu lỗi`, () => {
    const ch = day.cauHinhDay({ VAPID_PUBLIC_KEY: KHOA.cong, VAPID_PRIVATE_KEY: KHOA.rieng, VAPID_SUBJECT: CHU_THE, ...sua });
    assert.equal(ch.bat, false);
    assert.equal(ch.loi, true);
    assert.ok(ch.lyDo);
  });
}

test('cấu hình đủ và đúng cặp -> bật', () => {
  const ch = day.cauHinhDay(process.env);
  assert.equal(ch.bat, true, ch.lyDo);
  assert.equal(ch.khoaCongKhai, KHOA.cong);
});

/* ==========================================================================
   ALLOW-LIST MÁY CHỦ THÔNG BÁO — chống SSRF (luật 5)
   ========================================================================== */
test('địa chỉ của máy chủ thông báo các hãng trình duyệt -> nhận', () => {
  for (const d of [FCM, MOZILLA, APPLE, EDGE]) assert.ok(day.kiemDiaChiDay(d), d);
});

for (const [ten, d] of [
  ['http thường', FCM.replace('https:', 'http:')],
  ['máy chủ lạ', 'https://evil.example/fcm/send/abc'],
  ['đuôi giả', 'https://fcm.googleapis.com.evil.example/send/abc'],
  ['tên con của máy chủ chỉ nhận đúng tên', 'https://x.fcm.googleapis.com/send/abc'],
  ['địa chỉ IP', 'https://127.0.0.1/send/abc'],
  ['IP nội bộ', 'https://169.254.169.254/latest/meta-data'],
  ['localhost', 'https://localhost/send/abc'],
  ['có cổng riêng', 'https://fcm.googleapis.com:8443/fcm/send/abc'],
  ['có tài khoản trong địa chỉ', 'https://u:p@fcm.googleapis.com/fcm/send/abc'],
  ['đuôi windows trơn, không có tên con', 'https://notify.windows.com/w/?token=abc'],
  ['không có đường dẫn', 'https://fcm.googleapis.com/'],
  ['quá dài', `https://fcm.googleapis.com/fcm/send/${'a'.repeat(3000)}`],
  ['không phải chuỗi', { url: FCM }],
  ['rỗng', ''],
]) {
  test(`địa chỉ thông báo ${ten} -> từ chối`, () => {
    assert.equal(day.kiemDiaChiDay(d), null);
  });
}

/* ==========================================================================
   VÉ VAPID (RFC 8292) — ký ES256, đúng aud, hạn ≤ 24 giờ
   ========================================================================== */
test('vé VAPID ký đúng bằng khoá riêng, aud là gốc địa chỉ, hạn trong 24 giờ, có chủ thể', () => {
  const ch = day.cauHinhDay(process.env);
  const veVapid = day.taoVeVapid(FCM, ch);
  const [dau, than, ky] = veVapid.split('.');
  assert.deepEqual(JSON.parse(Buffer.from(dau, 'base64url')), { typ: 'JWT', alg: 'ES256' });
  const nd = JSON.parse(Buffer.from(than, 'base64url'));
  assert.equal(nd.aud, 'https://fcm.googleapis.com');
  assert.equal(nd.sub, CHU_THE);
  const conLai = nd.exp - Math.floor(Date.now() / 1000);
  assert.ok(conLai > 0 && conLai <= 24 * 3600, `hạn vé ${conLai}s`);
  const dung = crypto.verify('sha256', Buffer.from(`${dau}.${than}`),
    { key: KHOA.publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(ky, 'base64url'));
  assert.ok(dung, 'chữ ký không khớp khoá công khai');
});

/* ==========================================================================
   NGƯỜI DÂN BẬT / XEM / TẮT — chỉ người cầm vé PIN
   ========================================================================== */
test('không có vé PIN, vé sai mục đích, vé giả -> 401 ở cả ba cửa, không lưu gì', { skip: BO_QUA }, async () => {
  const gia = jwt.sign({ sub: 10, purpose: 'chat_reporter' }, 'khoa-khac-hoan-toan', { expiresIn: '2h' });
  for (const token of [null, ve(10, 'tracking'), gia]) {
    assert.equal((await nguoiDan('GET', token)).status, 401);
    assert.equal((await nguoiDan('POST', token, { endpoint: FCM })).status, 401);
    assert.equal((await nguoiDan('DELETE', token)).status, 401);
  }
  assert.equal(demDangKy(), 0);
});

test('xem trạng thái: trả khoá công khai VAPID và đã bật hay chưa', { skip: BO_QUA }, async () => {
  const truoc = await nguoiDan('GET', ve(10));
  assert.equal(truoc.status, 200, truoc.text);
  assert.equal(truoc.body.coDay, true);
  assert.equal(truoc.body.khoaCongKhai, KHOA.cong);
  assert.equal(truoc.body.daDangKy, false);
  await nguoiDan('POST', ve(10), { endpoint: FCM });
  assert.equal((await nguoiDan('GET', ve(10))).body.daDangKy, true);
  assert.equal((await nguoiDan('GET', ve(11))).body.daDangKy, false, 'lộ trạng thái của hồ sơ khác');
});

test('bật: lưu MÃ HOÁ (không còn chữ nào của địa chỉ thật), hạn 30 ngày', { skip: BO_QUA }, async () => {
  const r = await nguoiDan('POST', ve(10), { endpoint: FCM, keys: { p256dh: 'x', auth: 'y' } });
  assert.equal(r.status, 201, r.text);
  const dong = dangKy(10);
  assert.ok(dong);
  assert.ok(!dong.dia_chi_ma_hoa.includes('googleapis'), 'địa chỉ lưu dạng chữ thường');
  assert.ok(!dong.dia_chi_ma_hoa.includes('APA91b'), 'địa chỉ lưu dạng chữ thường');
  assert.equal(day._giaiMaChoTest(dong.dia_chi_ma_hoa), FCM);
  const ngay = (new Date(dong.het_han) - new Date(dong.tao_luc)) / 86_400_000;
  assert.equal(Math.round(ngay), 30);
});

test('bật lần hai (đổi máy) -> thay địa chỉ cũ, mỗi hồ sơ chỉ một dòng', { skip: BO_QUA }, async () => {
  assert.equal((await nguoiDan('POST', ve(10), { endpoint: FCM })).status, 201);
  assert.equal((await nguoiDan('POST', ve(10), { endpoint: MOZILLA })).status, 201);
  assert.equal(demDangKy(), 1);
  assert.equal(day._giaiMaChoTest(dangKy(10).dia_chi_ma_hoa), MOZILLA);
});

test('bật dồn 6 lần cùng lúc -> vẫn chỉ một dòng (khoá chính theo hồ sơ, atomic)', { skip: BO_QUA }, async () => {
  const kq = await Promise.all([FCM, MOZILLA, APPLE, EDGE, FCM, MOZILLA].map((e) => nguoiDan('POST', ve(10), { endpoint: e })));
  for (const r of kq) assert.equal(r.status, 201, r.text);
  assert.equal(demDangKy(), 1);
});

test('địa chỉ ngoài allow-list -> 400, không lưu', { skip: BO_QUA }, async () => {
  const r = await nguoiDan('POST', ve(10), { endpoint: 'https://169.254.169.254/latest/meta-data' });
  assert.equal(r.status, 400, r.text);
  assert.equal(demDangKy(), 0);
});

test('máy chủ chưa khai VAPID -> 503 khi bật, xem trạng thái báo coDay=false, không lưu', { skip: BO_QUA }, async () => {
  tatVapid(); day._datLaiChoTest();
  assert.equal((await nguoiDan('POST', ve(10), { endpoint: FCM })).status, 503);
  const xem = await nguoiDan('GET', ve(10));
  assert.equal(xem.body.coDay, false);
  assert.equal(xem.body.khoaCongKhai, null);
  assert.equal(demDangKy(), 0);
});

test('VAPID khai sai cặp -> cũng 503, không lưu (không nhận địa chỉ khi không gửi được)', { skip: BO_QUA }, async () => {
  batVapid(KHOA, { VAPID_PUBLIC_KEY: KHOA_KHAC.cong }); day._datLaiChoTest();
  assert.equal((await nguoiDan('POST', ve(10), { endpoint: FCM })).status, 503);
  assert.equal(demDangKy(), 0);
});

test('hồ sơ đã khép lại, trong thùng rác, đã xoá danh tính -> không cho bật', { skip: BO_QUA }, async () => {
  assert.equal((await nguoiDan('POST', ve(13), { endpoint: FCM })).status, 403);
  assert.equal((await nguoiDan('POST', ve(14), { endpoint: FCM })).status, 404);
  assert.equal((await nguoiDan('POST', ve(15), { endpoint: FCM })).status, 403);
  assert.equal(demDangKy(), 0);
});

test('chưa chạy nang_cap_v41.sql -> bật trả 503, xem trạng thái coDay=false (không vỡ trang)', { skip: BO_QUA }, async () => {
  ctl.db.exec('DROP TABLE dang_ky_thong_bao');
  assert.equal((await nguoiDan('POST', ve(10), { endpoint: FCM })).status, 503);
  const xem = await nguoiDan('GET', ve(10));
  assert.equal(xem.status, 200, xem.text);
  assert.equal(xem.body.coDay, false);
  assert.equal((await nguoiDan('DELETE', ve(10))).status, 200);
});

test('tắt: xoá địa chỉ; tắt được cả khi hồ sơ đã khép lại hoặc máy chủ đã tắt tính năng', { skip: BO_QUA }, async () => {
  await nguoiDan('POST', ve(10), { endpoint: FCM });
  assert.equal((await nguoiDan('DELETE', ve(10))).status, 200);
  assert.equal(dangKy(10), undefined);

  ghiTay(13, FCM);
  tatVapid(); day._datLaiChoTest();
  assert.equal((await nguoiDan('DELETE', ve(13))).status, 200);
  assert.equal(dangKy(13), undefined);
});

test('tắt chỉ xoá đúng hồ sơ của vé', { skip: BO_QUA }, async () => {
  ghiTay(10, FCM);
  ghiTay(11, MOZILLA);
  await nguoiDan('DELETE', ve(10));
  assert.equal(dangKy(10), undefined);
  assert.ok(dangKy(11));
});

/* ==========================================================================
   CÁN BỘ NHẮN -> GỬI THÔNG BÁO RỖNG
   ========================================================================== */
test('cán bộ nhắn -> gửi một thông báo RỖNG tới đúng địa chỉ, có vé VAPID và TTL', { skip: BO_QUA }, async () => {
  ghiTay(10, FCM);
  const r = await canBo('POST', '/chat/10/messages', { message: 'Bà con cho hỏi thêm biển số xe?' });
  assert.equal(r.status, 201, r.text);
  assert.ok(await doi(() => daGoi.length === 1), 'không gửi thông báo');
  const { url, opts } = daGoi[0];
  assert.equal(url, FCM);
  assert.equal(opts.method, 'POST');
  assert.ok(opts.body === undefined || opts.body === null, 'thông báo mang nội dung');
  assert.match(opts.headers.Authorization, new RegExp(`^vapid t=[\\w-]+\\.[\\w-]+\\.[\\w-]+, k=${KHOA.cong}$`));
  assert.ok(Number(opts.headers.TTL) > 0);
  assert.ok(!JSON.stringify(opts).includes('biển số'), 'nội dung tin nhắn lọt vào yêu cầu gửi đi');
});

test('hồ sơ chưa bật / đã quá hạn -> cán bộ nhắn không gửi thông báo nào', { skip: BO_QUA }, async () => {
  assert.equal((await canBo('POST', '/chat/10/messages', { message: 'Hỏi thêm lần một' })).status, 201);
  ghiTay(11, FCM, ctl.luc(5));   // hết hạn 5 phút trước
  assert.equal((await canBo('POST', '/chat/11/messages', { message: 'Hỏi thêm lần hai' })).status, 201);
  await new Promise((r) => setTimeout(r, 100));
  assert.equal(daGoi.length, 0);
});

for (const ma of [404, 410]) {
  test(`máy chủ thông báo trả ${ma} (người dân đã gỡ quyền) -> xoá địa chỉ`, { skip: BO_QUA }, async () => {
    ghiTay(10, FCM);
    traLoi = () => new Response(null, { status: ma });
    assert.equal((await canBo('POST', '/chat/10/messages', { message: 'Bà con còn đó không?' })).status, 201);
    assert.ok(await doi(() => dangKy(10) === undefined), 'địa chỉ hỏng vẫn nằm lại');
  });
}

test('máy chủ thông báo lỗi tạm (503) hoặc đứt mạng -> tin cán bộ vẫn lưu, địa chỉ giữ lại', { skip: BO_QUA }, async () => {
  ghiTay(10, FCM);
  traLoi = () => new Response(null, { status: 503 });
  assert.equal((await canBo('POST', '/chat/10/messages', { message: 'Hỏi thêm lần một' })).status, 201);
  assert.ok(await doi(() => daGoi.length === 1));
  traLoi = () => { throw new TypeError('fetch failed'); };
  assert.equal((await canBo('POST', '/chat/10/messages', { message: 'Hỏi thêm lần hai' })).status, 201);
  assert.ok(await doi(() => daGoi.length === 2));
  await new Promise((r) => setTimeout(r, 50));
  assert.ok(dangKy(10), 'lỗi tạm mà đã xoá địa chỉ');
  assert.equal(ctl.db.prepare("SELECT COUNT(*) AS n FROM report_messages WHERE submission_id = 10 AND sender_type = 'staff'").get().n, 2);
});

test('máy chủ thông báo treo -> cán bộ vẫn nhận 201 ngay, không chờ', { skip: BO_QUA }, async () => {
  ghiTay(10, FCM);
  traLoi = () => new Promise(() => {});   // không bao giờ trả lời
  const bd = Date.now();
  const r = await canBo('POST', '/chat/10/messages', { message: 'Bà con cho hỏi thêm' });
  assert.equal(r.status, 201, r.text);
  assert.ok(Date.now() - bd < 1000, `cán bộ phải chờ ${Date.now() - bd}ms`);
});

test('địa chỉ trong CSDL bị sửa thành địa chỉ lạ -> không gửi, xoá dòng (không tin dữ liệu đã lưu)', { skip: BO_QUA }, async () => {
  ghiTay(10, 'https://169.254.169.254/latest/meta-data');
  assert.equal((await canBo('POST', '/chat/10/messages', { message: 'Hỏi thêm' })).status, 201);
  assert.ok(await doi(() => dangKy(10) === undefined));
  assert.equal(daGoi.length, 0);
});

test('máy chủ cán bộ chưa khai VAPID -> không gửi, không xoá địa chỉ', { skip: BO_QUA }, async () => {
  ghiTay(10, FCM);
  tatVapid(); day._datLaiChoTest();
  assert.equal((await canBo('POST', '/chat/10/messages', { message: 'Hỏi thêm' })).status, 201);
  await new Promise((r) => setTimeout(r, 100));
  assert.equal(daGoi.length, 0);
  assert.ok(dangKy(10));
});

/* ==========================================================================
   TỰ DỌN — địa chỉ không sống lâu hơn việc cần nó
   ========================================================================== */
test('tự dọn: xoá địa chỉ của hồ sơ đã khép lại, bị xoá, đã xoá danh tính, quá hạn; giữ hồ sơ còn mở', { skip: BO_QUA }, async () => {
  ghiTay(10, FCM);                 // còn mở, còn hạn -> giữ
  ghiTay(11, MOZILLA, ctl.luc(1)); // quá hạn
  ghiTay(13, APPLE);               // đã xử lý xong
  ghiTay(14, EDGE);                // trong thùng rác
  ghiTay(15, FCM);                 // đã xoá danh tính
  ghiTay(99, FCM);                 // hồ sơ không còn
  const so = await day.donDangKyHet(pool);
  assert.equal(so, 5);
  assert.deepEqual(ctl.db.prepare('SELECT submission_id AS id FROM dang_ky_thong_bao').all().map((r) => r.id), [10]);
});

test('tự dọn khi chưa có bảng -> không ném lỗi làm sập máy chủ', { skip: BO_QUA }, async () => {
  ctl.db.exec('DROP TABLE dang_ky_thong_bao');
  assert.equal(await day.donDangKyHet(pool), 0);
});

test('batThongBaoDay dọn NGAY lúc khởi động và lặp theo chu kỳ, kể cả khi tính năng tắt', { skip: BO_QUA }, async () => {
  tatVapid(); day._datLaiChoTest();
  ghiTay(13, FCM);
  const viec = day.batThongBaoDay(pool, { chuKyMs: 20 });
  try {
    assert.ok(await doi(() => dangKy(13) === undefined), 'không dọn lúc khởi động');
    ghiTay(11, MOZILLA, ctl.luc(1));
    assert.ok(await doi(() => dangKy(11) === undefined), 'không dọn ở chu kỳ sau');
  } finally { viec.dung(); }
});

test('cả ba điểm vào máy chủ đều bật vòng tự dọn (index.js, may-chu-cong-khai.js, may-chu-can-bo.js)', () => {
  const goc = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src');
  for (const t of ['index.js', 'may-chu-cong-khai.js', 'may-chu-can-bo.js']) {
    const ma = fs.readFileSync(path.join(goc, t), 'utf8');
    assert.match(ma, /import\s*\{[^}]*\bbatThongBaoDay\b[^}]*\}\s*from\s*'\.\/lib\/thong-bao-day\.js'/, `${t} thiếu import`);
    assert.match(ma, /^\s*batThongBaoDay\(pool\);/m, `${t} không gọi batThongBaoDay(pool)`);
  }
});

/* ==========================================================================
   KHÔNG ĐƯỜNG NÀO CỦA CÁN BỘ ĐỌC RA ĐỊA CHỈ
   ========================================================================== */
test('không route cán bộ nào chạm bảng dang_ky_thong_bao (chỉ gọi qua lib/thong-bao-day.js)', () => {
  const goc = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/routes/admin');
  const tep = fs.readdirSync(goc).filter((t) => t.endsWith('.js'));
  for (const t of tep) {
    const ma = fs.readFileSync(path.join(goc, t), 'utf8');
    assert.ok(!/dang_ky_thong_bao|dia_chi_ma_hoa|giaiMaTheoMucDich\(\s*['"]thong_bao_day/.test(ma), `${t} đọc thẳng địa chỉ thông báo`);
  }
});

test('xem tin nhắn phía cán bộ không lộ gì về việc người dân bật thông báo', { skip: BO_QUA }, async () => {
  ghiTay(10, FCM);
  const r = await canBo('GET', '/chat/10/messages');
  assert.equal(r.status, 200, r.text);
  assert.ok(!/googleapis|dang_ky|thong_bao|endpoint/i.test(r.text), r.text);
});
