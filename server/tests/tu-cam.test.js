/**
 * BỘ LỌC TỪ CẤM (lib/security.js containsProfanity) — làm mạnh theo cách nói hiện hành (P144).
 * Chặn ở đây là chặn cả tin gửi (400), nên mỗi từ thêm vào phải đi kèm câu HỢP LỆ không bị chặn.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  containsProfanity, sanitizeText,
  DEFAULT_BAD_PHRASES, DEFAULT_BAD_TOKENS, CUM_HOP_LE, CUM_HOP_LE_KHONG_DAU,
} from '../src/lib/security.js';

const chan = (s) => assert.equal(containsProfanity(sanitizeText(s)), true, `lọt: ${s}`);
const qua = (s) => assert.equal(containsProfanity(sanitizeText(s)), false, `chặn nhầm: ${s}`);

test('cách nói hiện hành bị chặn', () => {
  for (const s of [
    'Thằng đó nói dkm cả xóm', 'ngu cmn luôn', 'bị đánh sml', 'đẹp vl', 'vloz thật sự',
    'Địt mẹ mày', 'đụ má nó', 'mẹ kiếp cái bọn này', 'khốn kiếp thật', 'tiên sư bố nhà nó',
    'đồ chó má', 'cái đầu buồi', 'ăn cứt đi', 'thằng ngu', 'đĩ điếm', 'motherfucker', 'bullshit',
  ]) chan(s);
});

test('các kiểu né bị bắt: chữ lặp, cách rời, toàn khổ, chữ Kirin, số thay chữ, chấm gạch', () => {
  for (const s of [
    'vclllllll', 'đmmmmmm', 'v c l', 'đ m', 'v.c.l', 'd-m-m', 'ｖｃｌ', 'vсl' /* с Kirin */, 'l0z', 'đ.m', 'lồnnnnn',
  ]) chan(s);
});

test('câu hợp lệ có chứa chữ trùng từ cấm KHÔNG bị chặn', () => {
  for (const s of [
    'Đối tượng có nốt ruồi ở dái tai bên trái.',
    'Tôi tố giác một ổ điếm hoạt động trá hình trong hẻm 12, gái điếm đứng mời khách.',
    'Xin hướng dẫn làm cc gắn chip cho con tôi, cấp lại cc bị mất.',
    'Xe máy 50cc và xe 110 cc chạy ẩu trước cổng trường.',
    'Kho VL xây dựng lấn chiếm vỉa hè.',
    'Hai đối tượng D, M thường tụ tập ở quán nước.',
    'Cháu bé bị thiểu năng trí tuệ bị người lạ dụ dỗ.',
    'Nhà tôi mất con chó cái màu vàng tối qua.',
    'Quán cháo óc lợn mở loa quá to.',
    'Buổi sáng có xe tải chở vật liệu đổ trước nhà, đi du lịch về thì thấy.',
    'Chị C và anh M chứng kiến sự việc.',
  ]) qua(s);
});

test('bản chép ở giao diện (src/utils/security.ts) GIỐNG HỆT bốn danh sách của máy chủ', () => {
  const goc = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
  const ts = fs.readFileSync(path.join(goc, 'src', 'utils', 'security.ts'), 'utf8');
  const layMang = (mo) => {
    const i = ts.indexOf(mo);
    assert.ok(i >= 0, `không thấy ${mo}`);
    const dau = ts.indexOf('[', ts.indexOf('=', i));   // bỏ qua '[]' của kiểu string[]
    const cuoi = ts.indexOf(']', dau);
    return [...ts.slice(dau, cuoi).matchAll(/'([^']*)'/g)].map((m) => m[1]);
  };
  assert.deepEqual(layMang('const BAD_PHRASES'), DEFAULT_BAD_PHRASES);
  assert.deepEqual(layMang('const BAD_TOKENS'), DEFAULT_BAD_TOKENS);
  assert.deepEqual(layMang('const CUM_HOP_LE:'), CUM_HOP_LE);
  assert.deepEqual(layMang('const CUM_HOP_LE_KHONG_DAU'), CUM_HOP_LE_KHONG_DAU);
});
