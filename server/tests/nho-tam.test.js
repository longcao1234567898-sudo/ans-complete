/**
 * P145 — NHỚ TẠM CÓ GỘP YÊU CẦU (lib/nho-tam.js) + SỐ LIỆU TRANG CHỦ (ND-128)
 *
 * Đo tải P141 ngày 3: bộ nhớ đệm 60 giây của GET /api/thong-ke vừa hết hạn là
 * mọi yêu cầu đến cùng lúc đều tự đếm lại toàn bảng tin (~480 ms/lần), MySQL
 * bão hoà. Test dưới đây gọi route thật qua HTTP với CSDL giả CHẬM, đếm số câu
 * đếm thật sự chạy.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { datBienMoiTruongHopLe } from './helpers-test.js';

datBienMoiTruongHopLe();

const { taoNhoTam } = await import('../src/lib/nho-tam.js');
const { pool } = await import('../src/db.js');
const { default: routerThongKe } = await import('../src/routes/thong-ke.js');

const ngu = (ms) => new Promise((r) => setTimeout(r, ms));

test('nhớ tạm: 20 lượt gọi cùng lúc lúc chưa có gì — chỉ MỘT lần tính, ai cũng nhận cùng kết quả', async () => {
  const nho = taoNhoTam({ hanMs: 60_000 });
  let soLanTinh = 0;
  const tinh = async () => { soLanTinh++; await ngu(30); return { so: 42 }; };
  const kq = await Promise.all(Array.from({ length: 20 }, () => nho.lay('k', tinh)));
  assert.equal(soLanTinh, 1);
  assert.ok(kq.every((x) => x.so === 42));
});

test('nhớ tạm: trong hạn trả bản đã nhớ, hết hạn thì tính lại đúng một lần', async () => {
  let gio = 1_000_000;
  const nho = taoNhoTam({ hanMs: 60_000, bayGio: () => gio });
  let soLanTinh = 0;
  const tinh = async () => { soLanTinh++; await ngu(5); return soLanTinh; };
  assert.equal(await nho.lay('k', tinh), 1);
  gio += 59_999;
  assert.equal(await nho.lay('k', tinh), 1, 'còn hạn: không tính lại');
  gio += 1;
  const sau = await Promise.all([nho.lay('k', tinh), nho.lay('k', tinh), nho.lay('k', tinh)]);
  assert.deepEqual(sau, [2, 2, 2], 'hết hạn: ba lượt cùng lúc chỉ tính một lần');
});

test('nhớ tạm: lần tính lỗi thì người đang chờ cùng nhận lỗi, KHÔNG nhớ lỗi — lượt sau tính lại', async () => {
  const nho = taoNhoTam({ hanMs: 60_000 });
  let lan = 0;
  const tinh = async () => { lan++; await ngu(5); if (lan === 1) throw new Error('CSDL tạm hỏng'); return 'ok'; };
  const ra = await Promise.allSettled([nho.lay('k', tinh), nho.lay('k', tinh)]);
  assert.deepEqual(ra.map((r) => r.status), ['rejected', 'rejected']);
  assert.equal(lan, 1);
  assert.equal(await nho.lay('k', tinh), 'ok');
  assert.equal(lan, 2);
});

test('nhớ tạm: khoá khác nhau tính riêng; quá toiDa khoá thì bỏ khoá cũ nhất (không phình bộ nhớ)', async () => {
  const nho = taoNhoTam({ hanMs: 60_000, toiDa: 2 });
  const dem = {};
  const tinh = (k) => async () => { dem[k] = (dem[k] || 0) + 1; return k; };
  assert.equal(await nho.lay('a', tinh('a')), 'a');
  assert.equal(await nho.lay('b', tinh('b')), 'b');
  assert.equal(await nho.lay('c', tinh('c')), 'c');   // đẩy 'a' ra
  await nho.lay('b', tinh('b'));
  await nho.lay('a', tinh('a'));
  assert.deepEqual(dem, { a: 2, b: 1, c: 1 });
  assert.throws(() => taoNhoTam({ hanMs: 0 }), /hanMs/);
});

test('ND-128: 30 người mở trang chủ cùng lúc khi số liệu chưa nhớ — CSDL chỉ đếm MỘT lần', async () => {
  const cau = [];
  pool.query = async (sql) => {
    cau.push(String(sql));
    await ngu(40);   // như bảng tin lớn: mỗi lần đếm tốn thời gian
    if (/FROM submissions/.test(sql)) return [[{ tong: 120, da_xu_ly: 80, so_ngay: 9 }], []];
    return [[{ tong_xem: 5000, khach_hom_nay: 70 }], []];
  };
  const app = express();
  app.use('/api/thong-ke', routerThongKe);
  const server = app.listen(0);
  try {
    const { port } = server.address();
    const ra = await Promise.all(Array.from({ length: 30 }, () =>
      fetch(`http://127.0.0.1:${port}/api/thong-ke`).then((r) => r.json())));
    const demBangTin = cau.filter((s) => /FROM submissions/.test(s)).length;
    const demLuotXem = cau.filter((s) => /FROM site_visits/.test(s)).length;
    assert.equal(demBangTin, 1, `đếm bảng tin ${demBangTin} lần cho 30 yêu cầu cùng lúc`);
    assert.equal(demLuotXem, 1, `đếm lượt xem ${demLuotXem} lần cho 30 yêu cầu cùng lúc`);
    assert.ok(ra.every((x) => x.tongYKien === 120 && x.yKienDaXuLy === 80 && x.luotTruyCap === 5000 && x.ngayHoatDong === 10));

    /* Lượt sau trong hạn: không hỏi CSDL nữa (hành vi cũ, giữ nguyên) */
    await fetch(`http://127.0.0.1:${port}/api/thong-ke`).then((r) => r.json());
    assert.equal(cau.length, 2);
  } finally {
    server.close();
  }
});
