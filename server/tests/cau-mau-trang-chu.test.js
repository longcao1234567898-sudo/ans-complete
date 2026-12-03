/**
 * Câu mẫu ở thẻ "Đọc hiểu nội dung" trên trang chủ phải KHỚP bộ phân loại thật.
 * Bản cũ ghi "Phản ánh" cho câu "đánh nhau" trong khi hệ thống xếp vào Tố giác,
 * mức khẩn — bà con gõ thử y câu đó sẽ thấy khác trang chủ nói.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { phanLoaiNoiDung, danhGiaMucKhan } from '../src/lib/phan-loai.js';

const tep = fs.readFileSync(new URL('../../src/components/Features/FeaturesSection.tsx', import.meta.url), 'utf8');
const hang = (ten) => tep.match(new RegExp(`const ${ten} = '([^']+)'`))?.[1];

test('thẻ trang chủ: nhóm, chủ đề và mức khẩn ghi trong câu mẫu đúng như bộ phân loại trả ra', () => {
  const vao = hang('DEMO_INPUT');
  const ra = hang('DEMO_OUTPUT');
  const nhom = hang('DEMO_CATEGORY');
  assert.ok(vao && ra && nhom, 'không đọc được hằng câu mẫu');
  const kq = phanLoaiNoiDung(vao);
  assert.equal(kq.suggestedCategory, nhom);
  assert.ok(ra.includes(kq.topicLabel), `"${ra}" phải nêu chủ đề "${kq.topicLabel}"`);
  const khan = danhGiaMucKhan(vao).muc === 'urgent';
  assert.equal(/khẩn/i.test(ra), khan, 'chữ "khẩn" trên thẻ phải khớp mức khẩn thật');
});
