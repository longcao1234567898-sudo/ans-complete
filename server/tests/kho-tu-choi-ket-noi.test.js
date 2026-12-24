/**
 * BUG-065 biến thể A2 — KHO DỪNG HẲN (ECONNREFUSED): vẫn lỗi NHANH như trước, nay là
 * 503 kèm câu tiếng Việt (hàng chờ gửi lại coi là "thử lại sau"), không làm sập tiến
 * trình ở route không bọc try/catch, không lộ địa chỉ kho.
 *
 * Tệp riêng vì src/db.js đọc DB_PORT một lần lúc nạp — mỗi tệp test chạy ở tiến trình riêng.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { datBienMoiTruongHopLe } from './helpers-test.js';
import { congDong } from './gia-lap/kho-qua-mang.js';

datBienMoiTruongHopLe();
const cong = await congDong();
process.env.DB_HOST = '127.0.0.1';
process.env.DB_PORT = String(cong);

const { pool } = await import('../src/db.js');
const { taoApp, ganDuoi } = await import('../src/nen-tang.js');
const { errorHandler } = await import('../src/middleware/errorHandler.js');
const { default: newsRouter } = await import('../src/routes/news.js');

const app = taoApp({ ten: 'thu' });
app.use('/api/news', newsRouter);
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
  await pool.end().catch(() => {});
});

test('A2: kho từ chối kết nối -> 503 nhanh (< 3 s), câu tiếng Việt, không lộ địa chỉ kho', { timeout: 20_000 }, async () => {
  for (const duong of ['/api/news', '/api/thu/khong-bat-loi']) {
    const t0 = Date.now();
    const r = await fetch(goc + duong, { signal: AbortSignal.timeout(10_000) }).catch((e) => ({ status: 0, text: async () => String(e) }));
    const than = await r.text();
    const ms = Date.now() - t0;
    assert.equal(r.status, 503, `${duong}: phải 503, nhận ${r.status} (${than.slice(0, 120)})`);
    assert.ok(ms < 3_000, `${duong}: ${ms} ms`);
    const j = JSON.parse(than);
    assert.match(j.error, /thử lại/i);
    assert.match(j.error, /113/);
    for (const lo of ['127.0.0.1', String(cong), 'ECONNREFUSED', 'connect']) {
      assert.ok(!than.includes(lo), `${duong}: lộ "${lo}"`);
    }
  }
});
