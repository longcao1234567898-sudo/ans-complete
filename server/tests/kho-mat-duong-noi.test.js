/**
 * BUG-065 — MẤT ĐƯỜNG NỐI TỚI KHO: YÊU CẦU PHẢI BÁO 503 NHANH, KHÔNG TREO
 *
 * Kịch bản: đường mạng giữa máy chủ và kho bị NUỐT gói tin (không RST — đứt mạng VPC,
 * tường lửa DROP). Kết nối TCP còn "mở" nên không ai báo lỗi; trước đây mọi yêu cầu
 * cần CSDL treo tới khi đường thông, người dân thấy vòng xoay 60–120 s.
 *
 * Test đi qua đúng `pool` của src/db.js (không pool giả) tới một kho MySQL giả nói
 * đúng giao thức, đứng sau một chặng chuyển tiếp bật được chế độ nuốt
 * (tests/gia-lap/kho-qua-mang.js). App dựng bằng taoApp — chung cho máy chủ công khai
 * và máy chủ cán bộ; index.js kiểm ở tệp kho-han-cho-khong-pha.test.js.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { datBienMoiTruongHopLe } from './helpers-test.js';
import { dungKhoGia } from './gia-lap/kho-qua-mang.js';

datBienMoiTruongHopLe();
const g = await dungKhoGia();
process.env.DB_HOST = '127.0.0.1';
process.env.DB_PORT = String(g.cong);
process.env.DB_USER = 'kho_gia_nguoi_dung';
process.env.DB_NAME = 'kho_gia_ten_kho';

const { pool } = await import('../src/db.js');
const { taoApp, ganDuoi } = await import('../src/nen-tang.js');
const { errorHandler } = await import('../src/middleware/errorHandler.js');
const { default: newsRouter } = await import('../src/routes/news.js');

/* Hạn chờ chấp nhận được theo Bug Log (A1: đề xuất ≤ 15 s) */
const TRAN_MS = 15_000;

const app = taoApp({ ten: 'thu' });
app.use('/api/news', newsRouter);
/* Route KHÔNG bọc try/catch — kiểu route có thật trong mã (vd /api/thong-ke): lỗi kho
   phải thành 503, không treo, không làm sập tiến trình */
app.get('/api/thu/khong-bat-loi', async (_req, res) => {
  const [r] = await pool.query('SELECT 1 AS kq');
  res.json(r);
});
ganDuoi(app, errorHandler);

let sv;
let goc;
before(async () => {
  sv = app.listen(0, '127.0.0.1');
  await new Promise((ok) => sv.once('listening', ok));
  goc = `http://127.0.0.1:${sv.address().port}`;
});
after(async () => {
  sv.closeAllConnections?.();
  sv.close();
  await g.dong();
  await Promise.race([pool.end().catch(() => {}), new Promise((ok) => setTimeout(ok, 500))]);
});

async function goi(duong) {
  const t0 = Date.now();
  try {
    const r = await fetch(goc + duong, { signal: AbortSignal.timeout(TRAN_MS + 5_000) });
    const than = await r.text();
    return { status: r.status, than, ms: Date.now() - t0 };
  } catch (e) {
    return { status: 0, than: String(e.name), ms: Date.now() - t0 };
  }
}

function kiem503(kq, nhan) {
  assert.equal(kq.status, 503, `${nhan}: phải 503, nhận ${kq.status} sau ${kq.ms} ms (${kq.than.slice(0, 120)})`);
  assert.ok(kq.ms <= TRAN_MS, `${nhan}: trả lời sau ${kq.ms} ms, quá ${TRAN_MS} ms`);
  const j = JSON.parse(kq.than);
  /* Câu tiếng Việt rõ ràng, có lối thoát việc gấp */
  assert.match(j.error, /thử lại/i, nhan);
  assert.match(j.error, /113/, nhan);
  /* B4: không lộ chi tiết kết nối — địa chỉ, cổng, tên kho, tài khoản, câu SQL */
  for (const lo of ['127.0.0.1', String(g.cong), 'kho_gia', 'SELECT', 'ECONN', 'PROTOCOL', 'timeout']) {
    assert.ok(!kq.than.includes(lo), `${nhan}: câu lỗi lộ "${lo}": ${kq.than}`);
  }
}

test('đường thông: yêu cầu chạy bình thường (làm ấm pool — mở đủ 10 kết nối)', async () => {
  /* Kho trả lời chậm một chút để 12 yêu cầu song song cùng giữ kết nối -> pool mở
     đủ 10 kết nối. Bị nuốt sau đó thì CẢ 10 cùng treo (đúng biến thể A4/A5). */
  g.kho.treMs = 300;
  try {
    const ds = await Promise.all(Array.from({ length: 12 }, () => goi('/api/thu/khong-bat-loi')));
    assert.deepEqual(ds.map((d) => d.status), Array(12).fill(200));
  } finally {
    g.kho.treMs = 0;
  }
});

test('A1 + A4 + B4: gói tin bị nuốt, 150 yêu cầu dồn cùng lúc -> tất cả 503 trong hạn, hàng đợi có trần',
  { timeout: TRAN_MS + 20_000 }, async () => {
    g.datNuot(true);
    /* H1: việc nền (vòng nạp 30 s, dọn dẹp — chạy NGOÀI yêu cầu web, hạn dài) cũng đang
       hỏi kho lúc đường mất. Không await: chúng treo tới hạn nền; after() đóng kho giả. */
    for (let i = 0; i < 12; i++) pool.query('SELECT 1 AS nen').catch(() => {});
    const ds = await Promise.all(Array.from({ length: 150 }, (_, i) =>
      goi(i % 2 ? '/api/news' : '/api/thu/khong-bat-loi')));
    ds.forEach((kq, i) => kiem503(kq, `yêu cầu ${i}`));
    /* A4: quá trần hàng đợi thì bị từ chối NGAY, không chờ hết hạn */
    const nhanh = ds.filter((kq) => kq.ms < 2_000).length;
    assert.ok(nhanh > 0, `không yêu cầu nào bị từ chối nhanh — hàng đợi không có trần (chậm nhất ${Math.max(...ds.map((d) => d.ms))} ms)`);
  });

test('A5 (+H1): đường thông lại -> yêu cầu mới chạy bình thường trong ≤ 10 s, kể cả khi việc nền còn treo trên kết nối chết',
  { timeout: 30_000 }, async () => {
    g.datNuot(false);
    const t0 = Date.now();
    let kq;
    do {
      kq = await goi('/api/thu/khong-bat-loi');
    } while (kq.status !== 200 && Date.now() - t0 < 10_000);
    assert.equal(kq.status, 200, `sau ${Date.now() - t0} ms vẫn chưa chạy lại: ${kq.status} ${kq.than.slice(0, 120)}`);
    /* Chạy lại thật: nhiều yêu cầu song song đều 200 (kết nối chết đã bị loại khỏi pool) */
    const ds = await Promise.all(Array.from({ length: 20 }, () => goi('/api/thu/khong-bat-loi')));
    assert.deepEqual(ds.map((d) => d.status), Array(20).fill(200));
  });

test('A3: kho chậm, kết nối còn sống -> truy vấn của yêu cầu web bị cắt sau hạn, 503',
  { timeout: TRAN_MS + 20_000 }, async () => {
    g.kho.treMs = 60_000;
    try {
      const ds = await Promise.all([goi('/api/news'), goi('/api/thu/khong-bat-loi')]);
      ds.forEach((kq, i) => kiem503(kq, `yêu cầu ${i}`));
    } finally {
      g.kho.treMs = 0;
    }
    /* Và hết chậm thì lại chạy */
    const t0 = Date.now();
    let kq;
    do { kq = await goi('/api/thu/khong-bat-loi'); } while (kq.status !== 200 && Date.now() - t0 < 10_000);
    assert.equal(kq.status, 200, kq.than);
  });

test('A6: mã 503 nằm trong nhóm "thử lại sau" của hàng chờ gửi lại trên trình duyệt', () => {
  const nguon = fs.readFileSync(new URL('../../src/services/hangChoGui.ts', import.meta.url), 'utf8');
  /* Quy tắc ở hangChoGui: >= 500 -> henThuLai (thử lại sau); còn lại (4xx) -> lỗi hẳn */
  assert.match(nguon, /res\.status >= 500\)\s*\{\s*return henThuLai\(/);
});
