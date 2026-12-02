/**
 * BỘ TỪ KHOÁ NHẬN DIỆN CHỦ ĐỀ — khớp theo ranh giới từ và theo dấu (P144).
 *
 * Trước P144 (đo trên kho câu tests/kho-cau-phan-loai.js, cùng bảng từ khoá cũ): 14/39 câu thường
 * ngày bị xếp thành tố giác hoặc báo khẩn cấp ("bổ sung" -> súng, "tư vấn" -> tự vẫn, "từ từ" ->
 * tự tử, "đang chạy" -> đang cháy, "màu/mẫu" -> máu…), 5/21 tố giác hiện hành bị hụt (hack Facebook
 * mượn tiền, bắt cóc online, thuốc lá điện tử…). Sau P144: 0 và 0.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chuanBi, demKhop, coKhop } from '../src/lib/khop-tu-khoa.js';
import { phanLoaiNoiDung, danhGiaMucKhan } from '../src/lib/phan-loai.js';
import { CAU_BINH_THUONG, CAU_TOI_PHAM, CAU_KHAN } from './kho-cau-phan-loai.js';

/* ---------------- Bộ khớp ---------------- */
test('khớp TRỌN TIẾNG: "sung" trong "bổ sung" không phải chuỗi con của từ khoá khác', () => {
  assert.equal(coKhop(chuanBi('Tôi xin bổ sung hồ sơ'), 'bo'), true);
  assert.equal(coKhop(chuanBi('Tôi đã gặp cán bộ'), 'da ga'), false);       // "gặp" ≠ "ga"
  assert.equal(coKhop(chuanBi('nhà ở ngõ hẻm'), 'o ng'), false);             // không cắt giữa tiếng
});

test('từ khoá KHÔNG DẤU khớp mọi cách đánh dấu (như bản cũ)', () => {
  for (const vb of ['Bị TRỘM CẮP xe', 'bi trom cap xe', 'bị trộm cắp xe']) assert.equal(coKhop(chuanBi(vb), 'trom cap'), true, vb);
});

test('từ khoá CÓ DẤU: tiếng gõ có dấu phải đúng dấu, tiếng gõ không dấu vẫn khớp', () => {
  assert.equal(coKhop(chuanBi('Họ đá gà ăn tiền'), 'đá gà'), true);
  assert.equal(coKhop(chuanBi('ho da ga an tien'), 'đá gà'), true);
  assert.equal(coKhop(chuanBi('Món da gà chiên giòn'), 'đá gà'), false);    // "da" gõ đúng dấu khác
});

test("từ khoá '!': chỉ khớp tiếng gõ đúng dấu ('!súng' không khớp \"bổ sung\" hay \"sung\" không dấu)", () => {
  assert.equal(coKhop(chuanBi('Có người cầm súng'), '!súng'), true);
  assert.equal(coKhop(chuanBi('Tôi bổ sung hồ sơ'), '!súng'), false);
  assert.equal(coKhop(chuanBi('co nguoi cam sung'), '!súng'), false);       // bản không dấu đi bằng cụm dài
});

test('dấu thanh đặt kiểu cũ hay kiểu mới đều như nhau (hoà = hòa, tuý = túy)', () => {
  assert.equal(coKhop(chuanBi('buôn bán ma túy'), 'ma tuý'), true);
  assert.equal(coKhop(chuanBi('buôn bán ma tuý'), 'ma túy'), true);
  assert.equal(coKhop(chuanBi('khu phố Định Hòa'), 'định hoà'), true);
});

test("từ khoá '~' (tiếng Anh): tiếng cuối khớp tiền tố", () => {
  assert.equal(coKhop(chuanBi('There was a robbery last night'), '~robber'), true);
  assert.equal(coKhop(chuanBi('I am studying law'), '~dying'), false);      // không còn khớp giữa từ
});

test('đếm không chồng lấn', () => {
  assert.equal(demKhop(chuanBi('ma tuý ma tuý, ma tuý'), 'ma tuy'), 3);
  assert.equal(demKhop(chuanBi('a a a a'), 'a a'), 2);
});

/* ---------------- Kho câu ---------------- */
test('câu thường ngày: KHÔNG thành tố giác, KHÔNG báo khẩn cấp', () => {
  const sai = [];
  for (const c of CAU_BINH_THUONG) {
    const r = phanLoaiNoiDung(c);
    const k = danhGiaMucKhan(c);
    if (r.suggestedCategory === 'to_giac' || k.muc === 'urgent') sai.push(`${r.suggestedCategory}/${k.muc} [${r.keywords.join('|')}|${k.tuKhoa.join('|')}] ${c}`);
  }
  assert.deepEqual(sai, []);
});

test('tố giác thật, gồm thủ đoạn hiện hành: đúng nhóm và đúng chủ đề', () => {
  const hut = [];
  for (const [c, nhom, cd] of CAU_TOI_PHAM) {
    const r = phanLoaiNoiDung(c);
    if (r.suggestedCategory !== nhom || r.detectedTopic !== cd) hut.push(`${r.suggestedCategory}/${r.detectedTopic} (mong ${nhom}/${cd}) ${c}`);
  }
  assert.deepEqual(hut, []);
});

test('tình huống khẩn: vẫn báo khẩn cấp', () => {
  for (const c of CAU_KHAN) assert.equal(danhGiaMucKhan(c).muc, 'urgent', c);
});

test('từ khoá hiện ra cho cán bộ/bà con không lộ ký hiệu nội bộ (!, ~)', () => {
  const r = phanLoaiNoiDung('Có người cầm súng doạ chém người ở đầu hẻm, chảy máu nhiều.');
  assert.ok(r.keywords.every((k) => !/^[!~]/.test(k)), r.keywords.join('|'));
  assert.ok(danhGiaMucKhan('Có người bị đâm chảy máu nhiều').tuKhoa.every((k) => !/^[!~]/.test(k)));
});
