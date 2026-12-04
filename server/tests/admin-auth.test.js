/**
 * C1 — MỌI router dưới /api/admin phải chặn request không kèm token.
 *
 * Lỗ hổng đã vá: `app.use('/api/admin', adminRouter)` không gắn middleware nào,
 * mỗi sub-router tự gọi requireAuth — và kiosk.js với trash.js QUÊN gọi.
 * Khai thác được ngay, không cần credential:
 *     curl https://<backend>/api/admin/trash          -> đọc toàn bộ thùng rác
 *     curl -X POST .../api/admin/kiosk/submit         -> chèn tin "đã xác minh"
 *
 * Test này dựng app Express THẬT (không cần MySQL vì request bị chặn ở tầng
 * middleware, chưa kịp chạm tới pool).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import express from 'express';
import { datBienMoiTruongHopLe, resGia } from './helpers-test.js';

datBienMoiTruongHopLe();

const { default: adminRouter } = await import('../src/routes/admin/index.js');
const { requireAuth } = await import('../src/middleware/auth.js');

/** Gọi thẳng vào app bằng http, không cần thư viện supertest */
async function goi(app, duongDan, method = 'GET') {
  const server = app.listen(0);
  try {
    const { port } = server.address();
    const res = await fetch(`http://127.0.0.1:${port}${duongDan}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: method === 'GET' ? undefined : '{}',
    });
    return { status: res.status, body: await res.json().catch(() => ({})) };
  } finally {
    server.close();
  }
}

/* Danh sách phải liệt kê ĐỦ mọi router con. Test đếm file bên dưới sẽ đỏ nếu
   ai đó thêm router mới mà quên thêm vào đây — nếu không, test này thành vô dụng
   đúng vào lúc cần nhất. */
const CAC_DUONG_DAN = [
  ['/api/admin/submissions', 'GET'],
  ['/api/admin/dashboard/stats', 'GET'],
  ['/api/admin/banned-words', 'GET'],
  ['/api/admin/staff', 'GET'],
  ['/api/admin/reports/summary', 'GET'],
  ['/api/admin/logs', 'GET'],
  ['/api/admin/kiosk/submit', 'POST'],
  ['/api/admin/trash', 'GET'],
  // V10 — mã QR định vị; V11 — nhóm sự kiện trùng lặp
  ['/api/admin/qr-points', 'GET'],
  ['/api/admin/incident-groups', 'GET'],
  // V12 — chat với người tố giác + danh sách khoá thiết bị
  ['/api/admin/chat/blacklist', 'GET'],
  // Quản lý tin tức — cán bộ tự đăng, sửa, ẩn tin ngay trên web
  ['/api/admin/news', 'GET'],
  // Điểm đen giao thông — cán bộ cập nhật số liệu tai nạn
  ['/api/admin/diem-den', 'GET'],
  // ADR-003 — sàng lọc, ngoài thẩm quyền, ghi chú nội bộ (routes/admin/sang-loc.js)
  ['/api/admin/submissions/1/sang-loc', 'POST'],
  // ADR-003 việc 26 — ghi nhật ký phím chụp màn hình, lệnh in
  ['/api/admin/su-kien-man-hinh', 'POST'],
  // ADR-005 — trích chữ tệp đính kèm (OCR nội bộ) (routes/admin/trich-chu.js)
  ['/api/admin/submissions/1/trich-chu', 'GET'],
  // BUG-029 — tệp của hồ sơ đã xoá danh tính (routes/admin/tep-sau-xoa-danh-tinh.js)
  ['/api/admin/submissions/1/tep-sau-xoa-danh-tinh', 'POST'],
  // P136 — kênh gửi mã xác minh số + trần tin/ngày (chỉ lãnh đạo)
  ['/api/admin/gui-ma', 'GET'],
  /* P150 — thông tin liên hệ của đơn vị, chỉ lãnh đạo */
  ['/api/admin/thong-tin-don-vi', 'GET'],
  /* P151 — danh bạ cảnh sát khu vực, chỉ lãnh đạo */
  ['/api/admin/canh-sat-khu-vuc/1', 'PUT'],
];

for (const [duongDan, method] of CAC_DUONG_DAN) {
  test(`${method} ${duongDan} không token -> 401`, async () => {
    const app = express();
    app.use(express.json());
    app.use('/api/admin', adminRouter);

    const { status, body } = await goi(app, duongDan, method);
    assert.equal(status, 401, `${duongDan} phải bị chặn TRƯỚC khi chạm database`);
    assert.match(String(body.error), /đăng nhập/i);
  });
}

test('danh sách trên phủ ĐỦ số router con trong routes/admin/', async () => {
  const files = (await readdir(new URL('../src/routes/admin/', import.meta.url)))
    .filter((f) => f.endsWith('.js') && f !== 'index.js');

  assert.equal(
    files.length, CAC_DUONG_DAN.length,
    `routes/admin/ có ${files.length} router con nhưng test chỉ kiểm ${CAC_DUONG_DAN.length}. `
    + `Thêm đường dẫn của router mới (${files.join(', ')}) vào CAC_DUONG_DAN.`
  );
});

test('routes/admin/index.js gắn requireAuth ở TẦNG CHA', async () => {
  const { readFile } = await import('node:fs/promises');
  const nguon = await readFile(new URL('../src/routes/admin/index.js', import.meta.url), 'utf8');
  assert.match(
    nguon, /router\.use\(requireAuth\)/,
    'Bảo vệ phải nằm ở nơi không thể quên, không giao cho từng router con tự nhớ'
  );
});

test('requireAuth: không có header Authorization -> 401 và KHÔNG gọi next', async () => {
  const res = resGia();
  let daGoiNext = false;

  await requireAuth({ headers: {} }, res, () => { daGoiNext = true; });

  assert.equal(res.statusCode, 401);
  assert.equal(daGoiNext, false, 'next() bị gọi nghĩa là request đi tiếp tới database');
});

test('requireAuth: token rác -> 401 và KHÔNG gọi next', async () => {
  const res = resGia();
  let daGoiNext = false;

  await requireAuth({ headers: { authorization: 'Bearer khong-phai-token' } }, res, () => { daGoiNext = true; });

  assert.equal(res.statusCode, 401);
  assert.equal(daGoiNext, false);
});

test('requireAuth: token hợp lệ -> gắn req.staff và gọi next', async () => {
  const { signAccessToken } = await import('../src/lib/token.js');
  const token = signAccessToken({ id: 3, username: 'ql', role: 'manager', full_name: 'Lê C' });

  const req = { headers: { authorization: `Bearer ${token}` } };
  const res = resGia();
  let daGoiNext = false;

  /* requireAuth giờ là hàm bất đồng bộ vì hỏi cơ sở dữ liệu tài khoản còn
     hoạt động không — phải chờ. Giả lập tài khoản đang hoạt động. */
  const { pool } = await import('../src/db.js');
  const queryCu = pool.query;
  pool.query = async () => [[{ is_active: 1 }]];
  const { xoaDemTrangThai } = await import('../src/middleware/auth.js');
  xoaDemTrangThai();
  try {
    await requireAuth(req, res, () => { daGoiNext = true; });
  } finally {
    pool.query = queryCu;
  }

  assert.equal(daGoiNext, true);
  assert.deepEqual(req.staff, { id: 3, username: 'ql', role: 'manager', name: 'Lê C' });
});

test('requireAuth: tài khoản ĐÃ BỊ KHOÁ -> 401 dù phiên còn hạn', async () => {
  /* Bài kiểm thử cho lỗ hổng đã vá: trước đây khoá tài khoản xong, người đó
     vẫn dùng tiếp được tới 8 tiếng bằng phiên đang cầm, vì lớp này chỉ kiểm
     chữ ký phiên chứ không hỏi cơ sở dữ liệu. Bài này canh để lỗ hổng đó
     không quay lại. */
  const { signAccessToken } = await import('../src/lib/token.js');
  const token = signAccessToken({ id: 7, username: 'bikhoa', role: 'admin', full_name: 'Đã khoá' });

  const req = { headers: { authorization: `Bearer ${token}` } };
  const res = resGia();
  let daGoiNext = false;

  const { pool } = await import('../src/db.js');
  const queryCu = pool.query;
  pool.query = async () => [[{ is_active: 0 }]];
  const { xoaDemTrangThai } = await import('../src/middleware/auth.js');
  xoaDemTrangThai();
  try {
    await requireAuth(req, res, () => { daGoiNext = true; });
  } finally {
    pool.query = queryCu;
  }

  assert.equal(res.statusCode, 401, 'tài khoản bị khoá phải bị chặn ngay');
  assert.equal(daGoiNext, false);
});
