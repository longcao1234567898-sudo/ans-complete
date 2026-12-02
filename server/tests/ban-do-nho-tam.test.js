/**
 * P145 — BẢN ĐỒ CÔNG KHAI KHÔNG GỘP LẠI CẢ BẢNG TIN Ở MỖI LƯỢT XEM (ND-126)
 *
 * Đo tải P141 ngày 3 (bảng ~25.000 tin): GET /api/ban-do gộp mọi tin 30 ngày ở
 * MỖI lượt xem — 3.918 lần × ~415 ms, phần lớn thời gian CSDL cả ngày. Test gọi
 * route thật qua HTTP với CSDL giả chậm, đếm số câu gộp thật sự chạy; kèm lan can
 * cho nguyên tắc che số nhỏ (không được hỏng vì bộ nhớ tạm).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { datBienMoiTruongHopLe } from './helpers-test.js';

datBienMoiTruongHopLe();

const { pool } = await import('../src/db.js');
const { default: router } = await import('../src/routes/ban-do.js');

const ngu = (ms) => new Promise((r) => setTimeout(r, ms));
const cau = [];
let hong = false;
pool.query = async (sql, p) => {
  cau.push({ sql: String(sql), ngay: p?.[0] });
  await ngu(30);
  if (hong) throw new Error('CSDL tạm hỏng');
  return [[
    { id: 1, name: 'Khu phố 1', lat: '10.86', lng: '106.66', tong: 12, to_giac: 3, khieu_nai: 2, phan_anh: 6, de_xuat: 1 },
    { id: 2, name: 'Khu phố 2', lat: '10.87', lng: '106.67', tong: 2, to_giac: 2, khieu_nai: 0, phan_anh: 0, de_xuat: 0 },
    { id: 3, name: 'Khu phố 3', lat: '10.88', lng: '106.68', tong: 0, to_giac: null, khieu_nai: null, phan_anh: null, de_xuat: null },
  ], []];
};

const app = express();
app.set('trust proxy', 1);
app.use('/api/ban-do', router);
const server = app.listen(0);
test.after(() => server.close());

/* Mỗi lượt một IP riêng: route có giới hạn 20 lượt/phút/IP, test không đo giới hạn đó */
let soIp = 0;
const xem = (q = '') => fetch(`http://127.0.0.1:${server.address().port}/api/ban-do${q}`, {
  headers: { 'X-Forwarded-For': `10.9.${(++soIp >> 8) & 255}.${soIp & 255}` },
}).then(async (r) => ({ status: r.status, body: await r.json() }));
const demGop = (ngay) => cau.filter((c) => /FROM wards/.test(c.sql) && (ngay === undefined || c.ngay === ngay)).length;

test('ND-126: 25 người mở bản đồ cùng lúc rồi thêm vài người sau đó — CSDL gộp MỘT lần', async () => {
  const ra = await Promise.all(Array.from({ length: 25 }, () => xem()));
  assert.ok(ra.every((r) => r.status === 200));
  await xem();
  await xem('?ngay=30');
  await xem('?ngay=abc');   // không hợp lệ -> mặc định 30 ngày, dùng chung kết quả
  assert.equal(demGop(30), 1, `gộp ${demGop(30)} lần cho 28 lượt xem 30 ngày`);
});

test('ND-126: mỗi khoảng ngày nhớ riêng — xem 7 ngày không nhận nhầm số của 30 ngày', async () => {
  const truoc = demGop();
  const r7 = await xem('?ngay=7');
  assert.equal(r7.body.ngay, 7);
  await xem('?ngay=7');
  assert.equal(demGop(7), 1);
  assert.equal(demGop() - truoc, 1);
});

test('ND-126: số ngày lẻ / ngoài khoảng không đẻ thêm khoá — không lách bộ nhớ tạm để bắt CSDL gộp liên tục', async () => {
  const truoc = demGop();
  for (const q of ['?ngay=30.5', '?ngay=30.99', '?ngay=1e1', '?ngay=7.2', '?ngay=1', '?ngay=-5', '?ngay=1000', '?ngay=90.7']) {
    const r = await xem(q);
    assert.equal(r.status, 200, q);
    assert.ok(Number.isInteger(r.body.ngay) && r.body.ngay >= 7 && r.body.ngay <= 90, `${q} -> ${r.body.ngay}`);
  }
  /* 30, 10 (1e1), 7, 90 — 30 và 7 đã nhớ từ các test trên; chỉ 10 và 90 là mới */
  assert.equal(demGop() - truoc, 2);
});

test('che số nhỏ vẫn đúng khi trả từ bộ nhớ tạm: địa bàn 1–2 tin không lộ số', async () => {
  for (const r of [await xem('?ngay=30'), await xem('?ngay=30')]) {
    const kp = Object.fromEntries(r.body.diaBan.map((d) => [d.id, d]));
    assert.equal(kp[1].tong, 12);
    assert.deepEqual(kp[1].nhom, { to_giac: 3, khieu_nai: 2, phan_anh: 6, de_xuat: 1 });
    assert.equal(kp[2].duLieuIt, true);
    assert.equal(kp[2].tong, null, 'khu 2 tin: không trả số');
    assert.equal(kp[2].nhom, null, 'khu 2 tin: không trả phân nhóm');
    assert.equal(kp[3].tong, 0);
    assert.equal(r.body.nguongChe, 3);
  }
});

test('CSDL lỗi: trả 500, KHÔNG nhớ lỗi — lượt sau tính lại được', async () => {
  hong = true;
  const loi = await xem('?ngay=60');
  assert.equal(loi.status, 500);
  assert.match(loi.body.error, /Chưa xem được bản đồ/);
  hong = false;
  const lai = await xem('?ngay=60');
  assert.equal(lai.status, 200);
  assert.equal(demGop(60), 2);
});
