/**
 * CÂU CHỮ TRANG NGƯỜI DÂN ĐÚNG ĐỊA BÀN HIỆN HÀNH (ND-106, P132)
 *
 * Hệ thống từng chạy ở thị xã Tân Châu; nay là Công an phường Chánh Hiệp (khu phố, không có
 * ấp/khóm). Ví dụ nhắc địa danh tỉnh khác làm bà con nghi trang không phải của phường mình,
 * và lọt vào video hướng dẫn. Test quét các câu người dân thấy, cả bản tiếng Anh.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const goc = (p) => new URL(`../../${p}`, import.meta.url);
const CU = /t[âa]n ch[âa]u|ấp\/khóm|ấp 3|thị xã|hamlet|district police/i;

test('chữ người dân thấy (bản Việt + Anh) không còn địa danh, đơn vị hành chính cũ', async () => {
  const chu = await readFile(goc('src/i18n/chu.ts'), 'utf8');
  const sai = chu.split('\n').filter((d) => /^\s*'[a-z0-9.]+'\s*:/i.test(d) && CU.test(d));
  assert.deepEqual(sai, [], 'còn câu chữ của địa bàn cũ:\n' + sai.join('\n'));
});

test('khung minh hoạ phân loại ở trang chủ dùng ví dụ trong phường', async () => {
  const ma = await readFile(goc('src/components/Features/FeaturesSection.tsx'), 'utf8');
  const vao = ma.match(/const DEMO_INPUT = '([^']+)'/);
  assert.ok(vao, 'thiếu DEMO_INPUT');
  assert.doesNotMatch(vao[1], CU);
  assert.match(ma, /const DEMO_OUTPUT = '[^']*Tương Bình Hiệp/, 'câu vào và câu ra phải cùng một nơi');
  assert.match(vao[1], /tuong binh hiep/);
});
