/**
 * P151 — DANH BẠ CẢNH SÁT KHU VỰC PHÍA TRÌNH DUYỆT
 *
 * Máy chủ là lớp chặn thật (canh-sat-khu-vuc.test.js). Ở đây canh:
 *   1. locDanhBa chỉ nhận đúng dạng, CÙNG LUẬT với máy chủ (so từng mẫu với kiemCanhSat):
 *      mục sai bị bỏ hẳn, không đoán, không sửa. Không phải lớp bảo vệ (luật 2) — để một
 *      lỗi phía máy chủ không thành số lạ trong liên kết tel: trên trang công an.
 *   2. Trang Giới thiệu chỉ hiện mục khi có danh bạ; số đi qua soGoi trước khi vào tel:.
 *   3. Service chỉ GET /api/canh-sat-khu-vuc không tham số, có hạn chờ, lỗi thì rỗng.
 *   4. Trang lãnh đạo có trong menu, route bọc CanTrang (quyền trang: canh-trang-chi-lanh-dao).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { datBienMoiTruongHopLe } from './helpers-test.js';

datBienMoiTruongHopLe();

const goc = (p) => new URL(`../../${p}`, import.meta.url);
const BO_QUA = process.features?.typescript ? false : 'cần Node đọc được TypeScript (≥ 22.18)';
const gd = BO_QUA ? {} : await import(goc('src/utils/canhSatKhuVucSong.ts').href);
const mc = await import('../src/lib/canh-sat-khu-vuc.js');

const AN = { khuPho: 'Khu phố Chánh Lộc', hoTen: 'Nguyễn Văn An', capBac: 'Đại úy', soDienThoai: '0909 111 222' };

test('locDanhBa: mục đúng dạng giữ nguyên, chỉ bốn trường (bỏ mọi thứ khác máy chủ lỡ gửi)', { skip: BO_QUA }, () => {
  const kq = gd.locDanhBa([{ ...AN, wardId: 3, suaBoi: 'Trưởng Công an', ghiChu: 'x' }, { ...AN, khuPho: 'Khu phố 3A', hoTen: "Điểu K'Lơi" }]);
  assert.deepEqual(kq, [AN, { ...AN, khuPho: 'Khu phố 3A', hoTen: "Điểu K'Lơi" }]);
});

test('locDanhBa: dạng lạ bị bỏ — không phải mảng, thiếu ô, sai kiểu, tên / cấp bậc / số sai, tên khu phố lạ', { skip: BO_QUA }, () => {
  for (const xau of [null, undefined, {}, 'chuỗi', 42, { 0: AN, length: 1 }]) {
    assert.deepEqual(gd.locDanhBa(xau), [], JSON.stringify(xau));
  }
  const SAI = [
    { ...AN, hoTen: 'Nguyễn Văn 0909111222' },
    { ...AN, hoTen: '[Bấm vào đây](https://lua-dao.vn)' },
    { ...AN, hoTen: 'An' },
    { ...AN, capBac: 'Đại tướng' },
    { ...AN, capBac: 'đại úy' },                   // máy chủ đã chuẩn hoá — dạng khác là lạ
    { ...AN, soDienThoai: '+84 0909 111 222' },
    { ...AN, soDienThoai: 'tel:0909111222' },
    { ...AN, soDienThoai: 'javascript:alert(1)' },
    { ...AN, soDienThoai: 909111222 },
    { ...AN, khuPho: '<img src=x onerror=alert(1)>' },
    { ...AN, khuPho: '[Khu phố](https://lua-dao.vn)' },
    { ...AN, khuPho: '' },
    { khuPho: AN.khuPho, hoTen: AN.hoTen, capBac: AN.capBac },
    null, 'x', [AN],
  ];
  for (const m of SAI) assert.deepEqual(gd.locDanhBa([m]), [], JSON.stringify(m));
  /* Mục sai không kéo mục đúng đi theo */
  assert.deepEqual(gd.locDanhBa([SAI[0], AN]), [AN]);
});

test('cùng luật với máy chủ: máy chủ nhận thì giao diện nhận giá trị đã chuẩn hoá; máy chủ từ chối thì giao diện cũng bỏ', { skip: BO_QUA }, () => {
  assert.deepEqual([...gd.CAP_BAC], [...mc.CAP_BAC], 'danh sách cấp bậc hai phía phải trùng');
  const MAU = [
    { hoTen: 'Nguyễn Văn An', capBac: 'Đại úy', soDienThoai: '0909 111 222' },
    { hoTen: '  Lê   Thị Ánh Tuyết ', capBac: 'thiếu uý', soDienThoai: ' 0274.3827.132 ' },
    { hoTen: 'Y Bih Niê', capBac: 'Trung tá', soDienThoai: '+84 909 111 222' },
    { hoTen: 'Trần-Văn Bình', capBac: 'Thượng úy', soDienThoai: '1900 1234' },
    { hoTen: 'Nguyễn', capBac: 'Đại úy', soDienThoai: '0909 111 222' },
    { hoTen: 'Nguyễn Văn An.', capBac: 'Đại úy', soDienThoai: '0909 111 222' },
    { hoTen: 'Nguyễn *Văn* An', capBac: 'Đại úy', soDienThoai: '0909 111 222' },
    { hoTen: 'Nguyễn Văn An', capBac: 'Hạ sĩ', soDienThoai: '0909 111 222' },
    { hoTen: 'Nguyễn Văn An', capBac: 'Đại úy', soDienThoai: '0012 345 678' },
    { hoTen: 'Nguyễn Văn An', capBac: 'Đại úy', soDienThoai: '113' },
    { hoTen: 'Nguyễn Văn An', capBac: 'Đại úy', soDienThoai: '0909 abc 222' },
    { hoTen: `${'a'.repeat(30)} ${'b'.repeat(31)}`, capBac: 'Đại úy', soDienThoai: '0909 111 222' },
  ];
  for (const m of MAU) {
    const kq = mc.kiemCanhSat(m);
    const giaoDien = gd.locDanhBa([{ khuPho: 'Khu phố 1', ...(kq.ok ? kq.giaTri : m) }]);
    assert.equal(giaoDien.length, kq.ok ? 1 : 0, `${JSON.stringify(m)}: máy chủ ${kq.ok ? 'nhận' : 'từ chối'}`);
  }
});

test('soGoi: liên kết tel: chỉ còn chữ số và dấu +; cấp bậc có bản tiếng Anh', { skip: BO_QUA }, () => {
  assert.equal(gd.soGoi('0909.111.222'), '0909111222');
  assert.equal(gd.soGoi('+84 909 111 222'), '+84909111222');
  assert.equal(gd.capBacTiengAnh('Đại úy'), 'Captain');
  for (const cb of gd.CAP_BAC) assert.ok(gd.capBacTiengAnh(cb) && gd.capBacTiengAnh(cb) !== cb, cb);
});

test('trang Giới thiệu: chỉ hiện khi có danh bạ, số đi qua soGoi, không chèn HTML', async () => {
  const ma = await readFile(goc('src/pages/AboutPage.tsx'), 'utf8');
  assert.match(ma, /useDanhBaCanhSat\(\)/);
  assert.match(ma, /danhBa\.length > 0 &&/, 'chưa nhập ai thì không hiện mục');
  assert.match(ma, /href=\{`tel:\$\{soGoi\(c\.soDienThoai\)\}`\}/);
  assert.doesNotMatch(ma, /dangerouslySetInnerHTML/);
  const chu = await readFile(goc('src/i18n/chu.ts'), 'utf8');
  for (const k of ['ab.canhSatKhuVuc', 'ab.cskvGioiThieu', 'ab.cskvGiuKin']) {
    assert.equal(chu.split(`'${k}':`).length - 1, 2, `${k} cần đủ bản Việt và bản Anh`);
  }
});

test('service: chỉ GET /api/canh-sat-khu-vuc không tham số, có hạn chờ, lọc qua locDanhBa, lỗi thì giữ rỗng', async () => {
  const ma = await readFile(goc('src/services/canhSatKhuVucService.ts'), 'utf8');
  assert.equal((ma.match(/apiFetch</g) || []).length, 1, 'chỉ một lần gọi máy chủ');
  assert.match(ma, /apiFetch<unknown>\('\/api\/canh-sat-khu-vuc', \{ signal: hanCho\(\d+\) \}\)/);
  assert.match(ma, /locDanhBa\(duLieu\)/);
  assert.match(ma, /\.catch\(\(\) => hienTai\)/);
  assert.match(ma, /let hienTai: readonly CanhSatKhuVuc\[\] = \[\];/, 'bắt đầu rỗng — không có danh bạ gốc trong bản build');
});

test('trang lãnh đạo: có trong menu, route bọc CanTrang, gọi đúng ba đường dẫn quản trị', async () => {
  const menu = await readFile(goc('src/components/admin/AdminLayout.tsx'), 'utf8');
  assert.match(menu, /to: '\/quan-tri\/canh-sat-khu-vuc'/);
  const app = await readFile(goc('src/App.tsx'), 'utf8');
  assert.match(app, /<Route path="\/quan-tri\/canh-sat-khu-vuc" element=\{can\(<AdminCanhSatKhuVucPage \/>\)\} \/>/);
  const sv = await readFile(goc('src/services/adminService.ts'), 'utf8');
  assert.match(sv, /layDanhBaCanhSat = \(\) => adminFetch<DanhBaCanhSatQuanTri>\('\/api\/admin\/canh-sat-khu-vuc'\)/);
  assert.match(sv, /`\/api\/admin\/canh-sat-khu-vuc\/\$\{wardId\}`, \{ method: 'PUT'/);
  assert.match(sv, /`\/api\/admin\/canh-sat-khu-vuc\/\$\{wardId\}`, \{ method: 'DELETE'/);
  const trang = await readFile(goc('src/pages/admin/AdminCanhSatKhuVucPage.tsx'), 'utf8');
  assert.match(trang, /moi\.soDienThoai !== \(kp\.cskv\?\.soDienThoai \?\? ''\)\s*&& !window\.confirm\(`Bà con/,
    'số mới hoặc đổi số phải hỏi lại trước khi lưu');
  assert.match(trang, /if \(!window\.confirm\(`Bỏ cảnh sát khu vực/, 'bỏ CSKV phải hỏi lại');
});
