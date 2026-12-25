/**
 * BUG-071 — DƯỚI CGNAT, TRẦN THEO MẠNG KHÔNG CÒN CHẶN HẲN NGƯỜI THẬT
 * ============================================================================
 *
 * Trước bản vá: chạm trần theo mạng (20 tin / giờ, 6 tin ẩn danh / ngày — "mạng" là bản băm
 * IP) thì 429 KHÔNG mã, không có đường nào khác. Dưới CGNAT của 4G, một IP công cộng chung cho
 * rất nhiều thuê bao: sau 6 tố giác ẩn danh trong ngày từ một IP nhà mạng, mọi người dùng IP đó
 * bị từ chối tố giác ẩn danh tới hết 24 giờ.
 *
 * Hướng người vận hành chọn: chạm trần thì đòi THÊM một lần xác minh mới (như ngưỡng mềm)
 * thay vì chặn; giữ trần theo thiết bị/số; đếm và báo số lượt chạm trần.
 *
 *   Nhóm A — phải hết hỏng: A1 trần ẩn danh/ngày · A2 trần giờ (+ trần lũ tuyệt đối xa trên
 *            CGNAT) · A3 mã tươi, một lần, atomic khi song song · A4 đếm lượt chạm trần không
 *            lưu IP · A5 lối dự phòng khi máy chủ không tới được Cloudflare.
 *   Nhóm B — không được hỏng: B1 trần theo số/thiết bị vẫn cứng · B2 không xác minh / mã đã
 *            dùng / mã giả bị từ chối · B3 không lưu thêm dữ liệu nhận diện · B4 chưa bật
 *            Turnstile giữ nguyên chặn cứng · B5 điểm khởi động · B6 câu báo nhắc 113.
 *   (A6 — hành vi giao diện: tran-mang-giao-dien-hanh-vi.test.js)
 *
 * CSDL: khung SQLite thật (tests/khung-sqlite.js). Cloudflare: fetch giả, chỉ thay đúng địa chỉ
 * challenges.cloudflare.com.
 */
import { test, describe, beforeEach, afterEach, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFile } from 'node:fs/promises';
import express from 'express';
import { datBienMoiTruongHopLe } from './helpers-test.js';
import { BO_QUA, dungCsdl, donCoTen, MAY_B } from './khung-sqlite.js';

datBienMoiTruongHopLe();

const { pool } = await import('../src/db.js');
const { default: submissionsRouter } = await import('../src/routes/submissions.js');
const { capVe } = await import('../src/lib/cong-vao.js');
const { hashIdentifier, hashPhone } = await import('../src/lib/crypto.js');
const duPhong = await import('../src/lib/cong-du-phong.js');

/* Con số bản vá chọn cho trần lũ tuyệt đối (A2) — ghi ở Bug Log Phần 2, RETEST kiểm */
const LU_GIO = 120;
const LU_AN_DANH_NGAY = 200;

/* ---------------- Cloudflare giả ----------------
 * 'that': mỗi mã do test cấp dùng MỘT lần (như thật).
 * 'long': Cloudflare nhận lại cùng một mã nhiều lần — để chứng minh máy chủ KHÔNG dựa vào
 *         phía Cloudflare cho tính "một lần" (A3, luật 6).
 * 'sap':  không tới được Cloudflare (kịch bản BUG-063/BUG-066). */
const fetchGoc = globalThis.fetch;
const maHopLe = new Set();
let cheDoCf = 'that';
let soLanHoiCf = 0;
globalThis.fetch = async (url, opt) => {
  if (String(url).includes('challenges.cloudflare.com')) {
    soLanHoiCf++;
    if (cheDoCf === 'sap') throw Object.assign(new TypeError('fetch failed'), { cause: { code: 'ECONNREFUSED' } });
    const token = new URLSearchParams(String(opt?.body)).get('response');
    const ok = cheDoCf === 'long' ? maHopLe.has(token) : maHopLe.delete(token);
    return new Response(JSON.stringify({ success: ok }), { headers: { 'content-type': 'application/json' } });
  }
  return fetchGoc(url, opt);
};
let soMa = 0;
const capMa = () => { const m = `ma-tuoi-${++soMa}-${crypto.randomBytes(4).toString('hex')}`; maHopLe.add(m); return m; };

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));
app.use('/api/submissions', submissionsRouter);
const server = app.listen(0);
after(() => { server.close(); globalThis.fetch = fetchGoc; });

let ctl;
beforeEach(() => {
  process.env.TURNSTILE_SECRET_KEY = 'khoa-thu-bug-071';
  cheDoCf = 'that';
  soLanHoiCf = 0;
  duPhong.datLaiDoDuong();
  duPhong.datDoKhoChoTest(8);
  if (!BO_QUA) {
    ctl = dungCsdl(pool);
    ctl.dongHo = Math.floor(Date.now() / 1000) * 1000;
  }
});
afterEach(() => { delete process.env.TURNSTILE_SECRET_KEY; });

let soIp = 0;
const ipMoi = () => { soIp++; return `100.71.${(soIp >> 8) & 255}.${soIp & 255}`; };
const bamIp = (ip) => hashIdentifier(ip).slice(0, 32);
const gui = async (ip, don, them = {}) => {
  const r = await fetchGoc(`http://127.0.0.1:${server.address().port}/api/submissions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip },
    body: JSON.stringify({ veVaoCua: capVe(), ...don, ...them }),
  });
  const text = await r.text();
  let body = null;
  try { body = JSON.parse(text); } catch { /* để trống */ }
  return { status: r.status, body, text };
};
const NOI_DUNG_AN = [
  'Khoảng 22 giờ tối qua tại bãi đất trống cuối hẻm 41 khu phố 3 có nhóm khoảng năm người tụ tập trao đổi gói nhỏ nghi là ma tuý, đi xe máy không biển số.',
  'Sáng nay lúc 6 giờ ở đầu chợ khu phố 2 có hai người đàn ông giật túi xách của một chị bán rau rồi chạy về hướng cầu, mặc áo khoác đen, đội mũ lưỡi trai.',
  'Nhiều đêm liền sau 23 giờ, căn nhà cuối hẻm 9 có đông người lạ ra vào, nghe tiếng sát phạt như đánh bạc ăn tiền, xe máy dựng kín cả lối đi chung.',
  'Chiều thứ bảy tuần trước có một xe tải nhỏ màu xanh chở gỗ không rõ nguồn gốc đổ vào xưởng cuối đường đê, làm việc lén lút lúc trời vừa tối.',
  'Gần trường cấp hai có người lạ mặt thường xuyên đứng chờ học sinh tan học để mời chơi điện tử và cho vay tiền, các cháu nói có bị đe doạ đòi nợ.',
  'Tiệm cầm đồ ở ngã ba chợ cho vay nặng lãi, nhiều hộ trong xóm bị nhóm đòi nợ đến tạt sơn, ném mắm tôm vào cửa nhà vào ban đêm suốt tháng qua.',
];
const donAnDanh = (i) => ({ isAnonymous: true, category: 'to_giac', content: NOI_DUNG_AN[i % NOI_DUNG_AN.length] });

/** Chèn sẵn tin cũ của một mạng, cách nhau `cachGiay` giây (lùi từ 3 phút trước) */
function chenTinCu(ip, n, { anDanh = false, cachGiay = 20 } = {}) {
  const st = ctl.db.prepare(`INSERT INTO submissions (tracking_code, original_content, content_hash, category_id, status, ip_address, is_anonymous, created_at)
    VALUES (?, ?, ?, 1, 'received', ?, ?, datetime(NOW(), '-' || ? || ' seconds'))`);
  for (let k = 0; k < n; k++) {
    st.run(`CU${crypto.randomBytes(4).toString('hex')}`, `tin cũ số ${k}`, `bam-cu-${ip}-${k}-${crypto.randomUUID()}`,
      bamIp(ip), anDanh ? 1 : 0, 180 + k * cachGiay);
  }
}
const donMoiNhat = () => ctl.db.prepare('SELECT * FROM submissions ORDER BY id DESC LIMIT 1').get();
const soDon = () => ctl.db.prepare('SELECT COUNT(*) AS n FROM submissions').get().n;

/* ---------------------------------------------------------------- Nhóm A */
describe('BUG-071 nhóm A — chạm trần theo mạng thì xác minh thêm, không chặn hẳn', { skip: BO_QUA }, () => {
  test('A1: IP chung đã có 6 tin ẩn danh trong ngày -> tin ẩn danh thứ 7 nhận CAN_XAC_MINH_THEM, qua xác minh thì 201', async () => {
    const ip = ipMoi();
    chenTinCu(ip, 6, { anDanh: true, cachGiay: 600 });
    const lan1 = await gui(ip, donAnDanh(0));
    assert.equal(lan1.status, 429);
    assert.equal(lan1.body?.code, 'CAN_XAC_MINH_THEM', `trước bản vá: 429 không mã — ${lan1.text.slice(0, 300)}`);
    const lan2 = await gui(ip, donAnDanh(0), { xacMinhThem: capMa() });
    assert.equal(lan2.status, 201, lan2.text.slice(0, 300));
    assert.equal(donMoiNhat().is_anonymous, 1);
  });

  test('A1: vẫn mở được ở tin ẩn danh thứ 8, 9 (mỗi tin một mã mới)', async () => {
    const ip = ipMoi();
    chenTinCu(ip, 7, { anDanh: true, cachGiay: 600 });
    for (const i of [1, 2]) {
      assert.equal((await gui(ip, donAnDanh(i))).body?.code, 'CAN_XAC_MINH_THEM');
      const r = await gui(ip, donAnDanh(i), { xacMinhThem: capMa() });
      assert.equal(r.status, 201, r.text.slice(0, 300));
    }
  });

  test('A2: mạng đã có 20 tin trong giờ -> tin có tên của máy khác nhận CAN_XAC_MINH_THEM, qua xác minh thì 201', async () => {
    const ip = ipMoi();
    chenTinCu(ip, 20);
    const lan1 = await gui(ip, donCoTen(0, { deviceId: MAY_B }));
    assert.equal(lan1.body?.code, 'CAN_XAC_MINH_THEM', lan1.text.slice(0, 300));
    const lan2 = await gui(ip, donCoTen(0, { deviceId: MAY_B }), { xacMinhThem: capMa() });
    assert.equal(lan2.status, 201, lan2.text.slice(0, 300));
  });

  test('A2: tin ẩn danh trên mạng đã có 20 tin trong giờ cũng mở được bằng xác minh thêm', async () => {
    const ip = ipMoi();
    chenTinCu(ip, 20);
    const r = await gui(ip, donAnDanh(3), { xacMinhThem: capMa() });
    assert.equal(r.status, 201, r.text.slice(0, 300));
  });

  test(`A2: mức CGNAT cao (${LU_GIO - 1} tin trong giờ, ${LU_AN_DANH_NGAY - 1} tin ẩn danh trong ngày) vẫn mở được`, async () => {
    const a = ipMoi();
    chenTinCu(a, LU_GIO - 1, { cachGiay: 20 });
    assert.equal((await gui(a, donCoTen(1, { deviceId: MAY_B }), { xacMinhThem: capMa() })).status, 201);
    const b = ipMoi();
    chenTinCu(b, LU_AN_DANH_NGAY - 1, { anDanh: true, cachGiay: 400 });
    assert.equal((await gui(b, donAnDanh(4), { xacMinhThem: capMa() })).status, 201);
  });

  test(`A2: trần lũ tuyệt đối (${LU_GIO} tin / giờ / mạng) — chặn hẳn kể cả có mã, câu báo nhắc 113`, async () => {
    const ip = ipMoi();
    chenTinCu(ip, LU_GIO, { cachGiay: 20 });
    const r = await gui(ip, donCoTen(2, { deviceId: MAY_B }), { xacMinhThem: capMa() });
    assert.equal(r.status, 429);
    assert.equal(r.body?.code, 'MANG_QUA_TAI', r.text.slice(0, 300));
    assert.match(r.body.error, /113/);
  });

  test(`A2: trần lũ tuyệt đối tin ẩn danh (${LU_AN_DANH_NGAY} / ngày / mạng) — chặn hẳn kể cả có mã, câu báo nhắc 113`, async () => {
    const ip = ipMoi();
    chenTinCu(ip, LU_AN_DANH_NGAY, { anDanh: true, cachGiay: 400 });
    const r = await gui(ip, donAnDanh(5), { xacMinhThem: capMa() });
    assert.equal(r.status, 429);
    assert.equal(r.body?.code, 'MANG_QUA_TAI', r.text.slice(0, 300));
    assert.match(r.body.error, /113/);
  });

  test('A3: một mã chỉ mở MỘT tin — kể cả khi Cloudflare (giả) nhận lại mã, máy chủ vẫn tự giữ "một lần"', async () => {
    cheDoCf = 'long';
    const ip = ipMoi();
    chenTinCu(ip, 6, { anDanh: true, cachGiay: 600 });
    const ma = capMa();
    assert.equal((await gui(ip, donAnDanh(0), { xacMinhThem: ma })).status, 201);
    const lai = await gui(ip, donAnDanh(1), { xacMinhThem: ma });
    assert.equal(lai.status, 429);
    assert.equal(lai.body?.code, 'XAC_MINH_THEM_KHONG_QUA', lai.text.slice(0, 300));
  });

  test('A3: gửi SONG SONG 6 tin (6 mạng đã chạm trần) dùng chung một mã -> đúng MỘT tin qua (atomic)', async () => {
    cheDoCf = 'long';
    const ds = Array.from({ length: 6 }, () => ipMoi());
    for (const ip of ds) chenTinCu(ip, 6, { anDanh: true, cachGiay: 600 });
    const ma = capMa();
    const truoc = soDon();
    const kq = await Promise.all(ds.map((ip, i) => gui(ip, donAnDanh(i), { xacMinhThem: ma })));
    const qua = kq.filter((r) => r.status === 201).length;
    assert.equal(qua, 1, `số tin qua: ${qua} — ${kq.map((r) => `${r.status}/${r.body?.code}`).join(', ')}`);
    assert.equal(soDon() - truoc, 1);
    for (const r of kq.filter((x) => x.status !== 201)) assert.equal(r.body?.code, 'XAC_MINH_THEM_KHONG_QUA');
  });

  test('A3: song song cùng một mạng, cùng một mã -> đúng một tin qua', async () => {
    cheDoCf = 'long';
    const ip = ipMoi();
    chenTinCu(ip, 6, { anDanh: true, cachGiay: 600 });
    const ma = capMa();
    const kq = await Promise.all([0, 1, 2, 3].map((i) => gui(ip, donAnDanh(i), { xacMinhThem: ma })));
    assert.equal(kq.filter((r) => r.status === 201).length, 1, kq.map((r) => `${r.status}/${r.body?.code}`).join(', '));
  });

  test('A4: đếm lượt chạm trần theo ngày — có đếm, khoá đếm KHÔNG chứa IP hay bản băm IP, có dòng nhật ký không IP', async () => {
    const ip = ipMoi();
    chenTinCu(ip, 6, { anDanh: true, cachGiay: 600 });
    assert.equal((await gui(ip, donAnDanh(0))).body?.code, 'CAN_XAC_MINH_THEM');
    assert.equal((await gui(ip, donAnDanh(0), { xacMinhThem: capMa() })).status, 201);
    const dem = ctl.db.prepare("SELECT khoa, so FROM dem_gioi_han WHERE khoa LIKE 'cham-tran-mang:%'").all();
    assert.ok(dem.length > 0, 'không có bộ đếm lượt chạm trần');
    const tong = dem.reduce((s, d) => s + Number(d.so), 0);
    assert.ok(tong >= 2, `phải đếm cả lượt bị đòi xác minh và lượt qua: ${JSON.stringify(dem)}`);
    for (const d of dem) {
      assert.ok(!d.khoa.includes(ip) && !d.khoa.includes(bamIp(ip)), `khoá đếm lộ mạng: ${d.khoa}`);
      assert.match(d.khoa, /^cham-tran-mang:\d{4}-\d{2}-\d{2}:(an_danh_ngay|gio):(doi|qua|chan_lu)$/);
    }
    const nk = ctl.db.prepare("SELECT * FROM staff_activity_logs WHERE action = 'cham_tran_mang'").all();
    assert.ok(nk.length >= 1, 'người vận hành phải thấy được ở nhật ký');
    for (const d of nk) {
      assert.ok(!d.ip_address, `nhật ký có IP: ${d.ip_address}`);   // '' hoặc NULL như cảnh báo đột biến
      assert.ok(!String(d.details).includes(ip) && !String(d.details).includes(bamIp(ip)));
    }
    const { docChamTranMang } = await import('../src/lib/cham-tran-mang.js');
    const bc = await docChamTranMang(pool);
    assert.ok(Array.isArray(bc) && bc.some((d) => d.tran === 'an_danh_ngay' && d.doi >= 1 && d.qua >= 1), JSON.stringify(bc));
  });

  test('A5: máy chủ không tới được Cloudflare, mạng đã chạm trần ẩn danh -> xác minh thêm bằng thử thách dự phòng thì 201, đơn mang dấu dự phòng', async () => {
    const ip = ipMoi();
    chenTinCu(ip, 6, { anDanh: true, cachGiay: 600 });
    cheDoCf = 'sap';
    const lan1 = await gui(ip, donAnDanh(0));
    assert.equal(lan1.body?.code, 'CAN_XAC_MINH_THEM', lan1.text.slice(0, 300));
    const tt = duPhong.capThuThach();
    const loiGiai = giai(tt.thuThach, tt.doKho);
    const r = await gui(ip, donAnDanh(0), { xacMinhThem: `du-phong:${loiGiai}:${tt.thuThach}` });
    assert.equal(r.status, 201, r.text.slice(0, 300));
    const don = donMoiNhat();
    assert.equal(don.is_flagged, 1);
    assert.match(String(don.flag_reason), /dự phòng/i);
    /* Lời giải đã dùng không mở tin thứ hai */
    const lai = await gui(ip, donAnDanh(1), { xacMinhThem: `du-phong:${loiGiai}:${tt.thuThach}` });
    assert.equal(lai.body?.code, 'XAC_MINH_THEM_KHONG_QUA');
  });

  test('A5: song song dùng chung một lời giải dự phòng ở trần -> đúng một tin qua', async () => {
    cheDoCf = 'sap';
    const ds = Array.from({ length: 4 }, () => ipMoi());
    for (const ip of ds) chenTinCu(ip, 6, { anDanh: true, cachGiay: 600 });
    const tt = duPhong.capThuThach();
    const ma = `du-phong:${giai(tt.thuThach, tt.doKho)}:${tt.thuThach}`;
    const kq = await Promise.all(ds.map((ip, i) => gui(ip, donAnDanh(i), { xacMinhThem: ma })));
    assert.equal(kq.filter((r) => r.status === 201).length, 1, kq.map((r) => `${r.status}/${r.body?.code}`).join(', '));
  });

  test('A5: Cloudflare trả lời bình thường thì lời giải dự phòng KHÔNG mở trần', async () => {
    const ip = ipMoi();
    chenTinCu(ip, 6, { anDanh: true, cachGiay: 600 });
    const tt = duPhong.capThuThach();
    const r = await gui(ip, donAnDanh(0), { xacMinhThem: `du-phong:${giai(tt.thuThach, tt.doKho)}:${tt.thuThach}` });
    assert.equal(r.status, 429);
    assert.equal(r.body?.code, 'XAC_MINH_THEM_KHONG_QUA');
  });
});

/* ---------------------------------------------------------------- Nhóm B */
describe('BUG-071 nhóm B — không được làm hỏng', { skip: BO_QUA }, () => {
  test('B1: trần theo SỐ ĐIỆN THOẠI vẫn cứng ở mạng đã chạm trần — có mã cũng không mở', async () => {
    const ip = ipMoi();
    const sdt = donCoTen(0).phone;
    const st = ctl.db.prepare(`INSERT INTO submissions (tracking_code, original_content, content_hash, category_id, status, ip_address, sender_phone_hash, is_anonymous, created_at)
      VALUES (?, 'cu', ?, 3, 'received', ?, ?, 0, datetime(NOW(), '-' || ? || ' minutes'))`);
    for (let k = 0; k < 5; k++) st.run(`SD${k}${soIp}`, `bam-sdt-${soIp}-${k}`, bamIp(ipMoi()), hashPhone(sdt), 5 + k);
    chenTinCu(ip, 20);
    const r = await gui(ip, donCoTen(1, { phone: sdt, deviceId: MAY_B }), { xacMinhThem: capMa() });
    assert.equal(r.status, 429);
    assert.equal(r.body?.code, undefined, r.text.slice(0, 300));
    assert.match(r.body.error, /số điện thoại/);
  });

  test('B1: hạn mức đường dự phòng theo mạng (BUG-066) vẫn cứng ở trần', async () => {
    cheDoCf = 'sap';
    const ip = ipMoi();
    chenTinCu(ip, 6, { anDanh: true, cachGiay: 600 });
    /* Mạng này đã dùng hết lượt dự phòng trong giờ (khoá như lib/cong-du-phong.js) */
    ctl.db.prepare("INSERT INTO dem_gioi_han (khoa, so, het_han) VALUES (?, ?, datetime(NOW(), '+3000 seconds'))")
      .run(`du-phong-mang:${hashIdentifier(`cong-du-phong|${ip}`).slice(0, 32)}`, duPhong.LUOT_MOI_MANG_GIO);
    const tt = duPhong.capThuThach();
    const r = await gui(ip, donAnDanh(0), { xacMinhThem: `du-phong:${giai(tt.thuThach, tt.doKho)}:${tt.thuThach}` });
    assert.equal(r.status, 429);
    assert.equal(r.body?.code, 'HET_LUOT_DU_PHONG', r.text.slice(0, 300));
  });

  test('B2: ở trần, không kèm mã thì không ghi gì; mã giả, mã rỗng, mã quá dài đều bị từ chối', async () => {
    const ip = ipMoi();
    chenTinCu(ip, 6, { anDanh: true, cachGiay: 600 });
    const truoc = soDon();
    assert.equal((await gui(ip, donAnDanh(0))).body?.code, 'CAN_XAC_MINH_THEM');
    for (const ma of ['ma-bia', 'x'.repeat(3000), 'du-phong:1:khong-phai-jwt']) {
      const r = await gui(ip, donAnDanh(0), { xacMinhThem: ma });
      assert.equal(r.status, 429);
      assert.equal(r.body?.code, 'XAC_MINH_THEM_KHONG_QUA');
    }
    assert.equal(soDon(), truoc);
  });

  test('B2: mã đã mở một tin ở mạng KHÁC (lần gửi khác) không mở được tin này', async () => {
    const a = ipMoi(); const b = ipMoi();
    chenTinCu(a, 6, { anDanh: true, cachGiay: 600 });
    chenTinCu(b, 6, { anDanh: true, cachGiay: 600 });
    const ma = capMa();
    assert.equal((await gui(a, donAnDanh(0), { xacMinhThem: ma })).status, 201);
    assert.equal((await gui(b, donAnDanh(1), { xacMinhThem: ma })).body?.code, 'XAC_MINH_THEM_KHONG_QUA');
  });

  test('B3: tin qua trần không lưu IP thô, không lưu mã máy của tin ẩn danh; khoá "đã dùng mã" không chứa IP', async () => {
    const ip = ipMoi();
    chenTinCu(ip, 6, { anDanh: true, cachGiay: 600 });
    const ma = capMa();
    assert.equal((await gui(ip, { ...donAnDanh(2), deviceId: MAY_B }, { xacMinhThem: ma })).status, 201);
    const don = donMoiNhat();
    assert.equal(don.ip_address, bamIp(ip));
    assert.equal(don.device_id ?? null, null);
    const tatCa = JSON.stringify(ctl.db.prepare('SELECT * FROM dem_gioi_han').all());
    assert.ok(!tatCa.includes(ip) && !tatCa.includes(bamIp(ip)) && !tatCa.includes(ma), 'bộ đếm lộ IP / mã thô');
  });

  test('B4: chưa bật Turnstile -> trần mạng vẫn chặn cứng như cũ (không có đường mở)', async () => {
    delete process.env.TURNSTILE_SECRET_KEY;
    const ip = ipMoi();
    chenTinCu(ip, 6, { anDanh: true, cachGiay: 600 });
    const r = await gui(ip, donAnDanh(0), { xacMinhThem: capMa() });
    assert.equal(r.status, 429);
    assert.equal(r.body?.code, undefined);
    assert.equal(soLanHoiCf, 0);
  });

  test('B4: dưới ngưỡng mềm vẫn gửi bình thường, không hỏi Cloudflare, không đếm chạm trần', async () => {
    assert.equal((await gui(ipMoi(), donAnDanh(0))).status, 201);
    assert.equal(soLanHoiCf, 0);
    assert.equal(ctl.db.prepare("SELECT COUNT(*) AS n FROM dem_gioi_han WHERE khoa LIKE 'cham-tran-mang:%'").get().n, 0);
  });

  test('B4: ngưỡng mềm (dưới trần) giữ nguyên: CAN_XAC_MINH_THEM rồi qua bằng mã tươi, không tính là chạm trần', async () => {
    const ip = ipMoi();
    chenTinCu(ip, 2, { anDanh: true, cachGiay: 600 });
    assert.equal((await gui(ip, donAnDanh(0))).body?.code, 'CAN_XAC_MINH_THEM');
    assert.equal((await gui(ip, donAnDanh(0), { xacMinhThem: capMa() })).status, 201);
    assert.equal(ctl.db.prepare("SELECT COUNT(*) AS n FROM dem_gioi_han WHERE khoa LIKE 'cham-tran-mang:%'").get().n, 0);
  });

  test('B6: câu báo ở trần rõ ràng và nhắc 113', async () => {
    const ip = ipMoi();
    chenTinCu(ip, 6, { anDanh: true, cachGiay: 600 });
    const r = await gui(ip, donAnDanh(0));
    assert.match(r.body?.error ?? '', /113/);
    assert.match(r.body?.error ?? '', /xác minh/);
    const sai = await gui(ip, donAnDanh(0), { xacMinhThem: 'ma-bia' });
    assert.match(sai.body?.error ?? '', /113/);
  });
});

describe('BUG-071 B5 — điểm khởi động', () => {
  test('hai điểm khởi động có đường gửi tin dùng chung MỘT router (trần ở router, không ở tệp khởi động); máy cán bộ không mở đường gửi', async () => {
    const doc = (p) => readFile(new URL(`../src/${p}`, import.meta.url), 'utf8');
    for (const tep of ['index.js', 'may-chu-cong-khai.js']) {
      const nguon = await doc(tep);
      assert.match(nguon, /import submissionsRouter from '\.\/routes\/submissions\.js'/, tep);
      assert.match(nguon, /app\.use\('\/api\/submissions', submissionsRouter\)/, tep);
    }
    assert.doesNotMatch(await doc('may-chu-can-bo.js'), /routes\/submissions\.js/);
    const r = await doc('routes/submissions.js');
    assert.doesNotMatch(r, /tối đa \$\{(MANG_TRAN_GIO|ANON_MANG_TRAN_NGAY)\}/, 'còn câu chặn hẳn ở trần cũ');
  });
});

/* ---------------- Giải thử thách như trình duyệt ---------------- */
function soBitKhongDau(buf) {
  let n = 0;
  for (const b of buf) {
    if (b === 0) { n += 8; continue; }
    return n + Math.clz32(b) - 24;
  }
  return n;
}
function giai(thuThach, doKho) {
  for (let n = 0; ; n++) {
    if (soBitKhongDau(crypto.createHash('sha256').update(`${thuThach}:${n}`).digest()) >= doKho) return String(n);
  }
}
