/**
 * P137 — GIỌNG THẬT CHO VÒNG HƯỚNG DẪN LẦN ĐẦU
 *
 * Trang tự quay về giọng máy khi câu chữ hướng dẫn khác câu lúc thu (đúng, không phát
 * lời lệch chữ). Nhưng quay về LẶNG LẼ thì không ai biết bản ghi đã hết dùng — test này
 * đỏ để người sửa câu nhớ thu lại. Kèm: tệp phải có thật, và không mang siêu dữ liệu
 * (ứng dụng ghi âm điện thoại tự ghi giờ và tên nơi thu).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const goc = (p) => new URL(`../../${p}`, import.meta.url);
const BO_QUA = process.features?.typescript ? false : 'cần Node đọc được TypeScript (≥ 22.18)';
const g = BO_QUA ? {} : await import(goc('src/utils/giongHuongDan.ts').href);

async function chuTiengViet() {
  const s = await readFile(goc('src/i18n/chu.ts'), 'utf8');
  const vi = s.slice(0, s.indexOf("'hd.b1t': 'Welcome"));
  return (k) => (vi.match(new RegExp(`'${k}': '([^']*)'`)) || [])[1];
}

test('mọi bước hướng dẫn (hd.b1 … hd.b16) có giọng thu, đúng câu chữ đang dùng', { skip: BO_QUA }, async () => {
  const lay = await chuTiengViet();
  for (let b = 1; b <= 16; b++) {
    const tep = g.ghiAmCho(`hd.b${b}n`, lay(`hd.b${b}t`), lay(`hd.b${b}n`), 'vi');
    assert.ok(tep, `hd.b${b}: câu chữ đã khác lúc thu — thu lại rồi cập nhật src/utils/giongHuongDan.ts (hoặc bỏ mục đó)`);
    const du = await readFile(goc(`public${tep}`));
    assert.ok(du.length > 10_000, `${tep} rỗng hoặc hỏng`);
    assert.notEqual(du.subarray(0, 3).toString('latin1'), 'ID3', `${tep} còn thẻ siêu dữ liệu ID3`);
  }
});

test('tiếng Anh và câu khác lúc thu -> không phát giọng thu (về giọng máy)', { skip: BO_QUA }, async () => {
  const lay = await chuTiengViet();
  assert.equal(g.ghiAmCho('hd.b1n', lay('hd.b1t'), lay('hd.b1n'), 'en'), null);
  assert.equal(g.ghiAmCho('hd.b1n', lay('hd.b1t'), `${lay('hd.b1n')} Thêm một câu.`, 'vi'), null);
  assert.equal(g.ghiAmCho('hd.b1n', 'Tiêu đề khác', lay('hd.b1n'), 'vi'), null);
});
