/**
 * P151 — DANH BẠ CẢNH SÁT KHU VỰC TỪNG KHU PHỐ
 *
 * Người vận hành chọn thêm (P150): "Danh bạ CSKV từng khu phố" — họ tên, cấp bậc, số
 * điện thoại cảnh sát khu vực phụ trách từng khu phố; lãnh đạo nhập trên trang cán bộ,
 * trang Giới thiệu và chatbox đọc ra.
 *
 * Rủi ro phải chặn (giống số trực ban, ADR-011): tài khoản lãnh đạo bị chiếm đổi số CSKV
 * sang số lừa đảo — bà con gọi, kể việc kèm danh tính vào đó. Điều phải giữ:
 *   1. Chỉ lãnh đạo xem / sửa / xoá; mỗi lần đổi một khu phố ghi một dòng nhật ký
 *      (ai, khu phố nào, cũ -> mới) TRƯỚC khi lưu — không ghi được thì không đổi.
 *   2. Allow-list ở MÁY CHỦ: họ tên chỉ chữ (ít nhất hai tiếng), cấp bậc trong danh sách,
 *      số điện thoại Việt Nam — không đường dẫn, không Markdown (chatbox đọc danh bạ).
 *   3. Công khai chỉ trả khu phố đã nhập và còn hợp lệ; không mã khu phố, không ai sửa.
 *      Chưa có bảng: []. Lỗi CSDL tạm: giữ bản đọc được gần nhất.
 */
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { datBienMoiTruongHopLe } from './helpers-test.js';
import { BO_QUA, dungCsdl, goi as goiGoc, TRUONG, PHO, CAN_BO } from './khung-sqlite.js';

datBienMoiTruongHopLe();

const { pool } = await import('../src/db.js');
const { signAccessToken } = await import('../src/lib/token.js');
const cs = await import('../src/lib/canh-sat-khu-vuc.js');
const { default: adminRouter } = await import('../src/routes/admin/index.js');
const { default: congKhaiRouter } = await import('../src/routes/canh-sat-khu-vuc.js');

const BANG = `CREATE TABLE canh_sat_khu_vuc (ward_id INT PRIMARY KEY, ho_ten TEXT NOT NULL, cap_bac TEXT NOT NULL,
  so_dien_thoai TEXT NOT NULL, sua_boi INT, sua_luc TEXT NOT NULL)`;
const goc = (p) => new URL(`../../${p}`, import.meta.url);

let ctl;
beforeEach(() => {
  cs._datLaiChoTest();
  if (!BO_QUA) ctl = dungCsdl(pool, { themCau: [BANG] });
});

const canBo = (staff, method, duong = '', body) => goiGoc({
  duongGoc: '/api/admin', router: adminRouter, staff, signAccessToken, method, duong: `/canh-sat-khu-vuc${duong}`, body,
});
const congKhai = () => goiGoc({ duongGoc: '/api/canh-sat-khu-vuc', router: congKhaiRouter, staff: null, method: 'GET', duong: '/' });
/* goiGoc không trả header — tự dựng để đọc Cache-Control (như thong-tin-don-vi.test.js) */
async function cacheCongKhai() {
  const app = (await import('express')).default();
  app.use('/api/canh-sat-khu-vuc', congKhaiRouter);
  const sv = app.listen(0);
  try {
    const res = await fetch(`http://127.0.0.1:${sv.address().port}/api/canh-sat-khu-vuc`);
    return res.headers.get('cache-control') || '';
  } finally { sv.close(); }
}
const dong = () => ctl.db.prepare('SELECT ward_id, ho_ten, cap_bac, so_dien_thoai, sua_boi FROM canh_sat_khu_vuc ORDER BY ward_id').all()
  .map((r) => ({ ...r }));
const nhatKy = () => ctl.db.prepare("SELECT staff_id, target_id, details FROM staff_activity_logs WHERE action = 'doi_canh_sat_khu_vuc' ORDER BY id").all()
  /* target_id: BIGINT trên MySQL; khung SQLite để TEXT nên đổi lại số (như nhat-ky-phu-kin.test.js) */
  .map((r) => ({ staff_id: r.staff_id, target_id: Number(r.target_id), ...JSON.parse(r.details) }));

const AN = { hoTen: 'Nguyễn Văn An', capBac: 'Đại úy', soDienThoai: '0909 111 222' };
const BINH = { hoTen: 'Trần Thị Bình', capBac: 'Thượng úy', soDienThoai: '0908 333 444' };

/* ---------------------------------------------------------------------------
   1. KIỂM GIÁ TRỊ — allow-list ở máy chủ
   --------------------------------------------------------------------------- */

test('kiểm: họ tên, cấp bậc, số điện thoại đúng dạng được nhận và chuẩn hoá', () => {
  assert.deepEqual(
    cs.kiemCanhSat({ hoTen: '  Nguyễn   Văn  An ', capBac: 'đại uý', soDienThoai: ' 0909.111.222 ' }),
    { ok: true, giaTri: { hoTen: 'Nguyễn Văn An', capBac: 'Đại úy', soDienThoai: '0909.111.222' } },
  );
  for (const ten of ["Điểu K'Lơi", 'Lê Thị Ánh Tuyết', 'Y Bih Niê', 'Nguyễn Văn An']) {
    assert.equal(cs.kiemHoTen(ten).ok, true, ten);
  }
  for (const cb of cs.CAP_BAC) assert.equal(cs.kiemCapBac(cb).giaTri, cb);
});

test('kiểm: tên mang số / đường dẫn / Markdown / thẻ, cấp bậc ngoài danh sách, số lạ đều bị từ chối', () => {
  const TEN_SAI = [
    'An', 'Nguyễn', 'Nguyễn Văn 0909111222', 'Gọi 0909 111 222', '[Bấm](https://lua-dao.vn)', 'Nguyễn <b>An</b>',
    'https://lua-dao.vn', 'www.lua-dao.vn', 'Nguyễn_Văn An', 'Nguyễn *Văn* An', 'Nguyễn Văn An.', `${'a'.repeat(30)} ${'b'.repeat(31)}`,
    42, null, undefined, ['Nguyễn Văn An'],
  ];
  for (const v of TEN_SAI) assert.equal(cs.kiemHoTen(v).ok, false, `họ tên: ${JSON.stringify(v)}`);
  for (const v of ['Đại tướng', 'Hạ sĩ', 'Trung sĩ', '', 'Đại úy; DROP TABLE staff', 'Dai uy', 1, null]) {
    assert.equal(cs.kiemCapBac(v).ok, false, `cấp bậc: ${JSON.stringify(v)}`);
  }
  for (const v of ['113', '+1 202 555 0143', '+84 0909 111 222', 'tel:0909111222', '0909 abc 222', 909111222]) {
    assert.equal(cs.kiemCanhSat({ ...AN, soDienThoai: v }).ok, false, `số: ${JSON.stringify(v)}`);
  }
  const thieu = cs.kiemCanhSat({ hoTen: AN.hoTen });
  assert.equal(thieu.ok, false);
  assert.deepEqual(Object.keys(thieu.loi).sort(), ['capBac', 'soDienThoai']);
});

/* ---------------------------------------------------------------------------
   2. TRANG CÁN BỘ — chỉ lãnh đạo, nhật ký trước khi lưu
   --------------------------------------------------------------------------- */

test('cán bộ thường không xem, không sửa, không xoá được (403); chưa đăng nhập 401; không lưu, không ghi gì', { skip: BO_QUA }, async () => {
  assert.equal((await canBo(CAN_BO, 'GET')).status, 403);
  assert.equal((await canBo(CAN_BO, 'PUT', '/1', AN)).status, 403);
  assert.equal((await canBo(CAN_BO, 'DELETE', '/1')).status, 403);
  assert.equal((await canBo(null, 'PUT', '/1', AN)).status, 401);
  assert.deepEqual(dong(), []);
  assert.deepEqual(nhatKy(), []);
});

test('lãnh đạo xem: đủ các khu phố, chưa nhập là null; kèm danh sách cấp bậc', { skip: BO_QUA }, async () => {
  const r = await canBo(TRUONG, 'GET');
  assert.equal(r.status, 200);
  assert.equal(r.body.coBang, true);
  assert.deepEqual(r.body.khuPho.map((k) => [k.wardId, k.ten, k.cskv]), [[1, 'Khu phố 1', null], [2, 'Khu phố 2', null]]);
  assert.deepEqual(r.body.capBac, [...cs.CAP_BAC]);
});

test('Trưởng nhập CSKV khu phố 1: lưu, nhật ký ghi khu phố và cũ null -> mới; Phó xem thấy ai sửa', { skip: BO_QUA }, async () => {
  const r = await canBo(TRUONG, 'PUT', '/1', AN);
  assert.equal(r.status, 200);
  assert.equal(r.body.daDoi, true);
  assert.deepEqual(dong(), [{ ward_id: 1, ho_ten: 'Nguyễn Văn An', cap_bac: 'Đại úy', so_dien_thoai: '0909 111 222', sua_boi: TRUONG.id }]);
  assert.deepEqual(nhatKy(), [{ staff_id: TRUONG.id, target_id: 1, khuPho: 'Khu phố 1', cu: null, moi: AN }]);
  const k1 = (await canBo(PHO, 'GET')).body.khuPho.find((k) => k.wardId === 1);
  assert.deepEqual(k1.cskv, AN);
  assert.equal(k1.suaBoi, TRUONG.full_name);
  assert.ok(k1.suaLuc);
});

test('Phó đổi số: nhật ký ghi bộ cũ -> bộ mới; lưu lại đúng giá trị đang có thì không ghi thêm', { skip: BO_QUA }, async () => {
  await canBo(TRUONG, 'PUT', '/1', AN);
  const r = await canBo(PHO, 'PUT', '/1', { ...AN, soDienThoai: '0909 555 666' });
  assert.equal(r.status, 200);
  const nk = nhatKy();
  assert.equal(nk.length, 2);
  assert.deepEqual({ staff_id: nk[1].staff_id, cu: nk[1].cu, moi: nk[1].moi },
    { staff_id: PHO.id, cu: AN, moi: { ...AN, soDienThoai: '0909 555 666' } });
  const lai = await canBo(PHO, 'PUT', '/1', { hoTen: ' Nguyễn  Văn An ', capBac: 'Đại úy', soDienThoai: '0909 555 666' });
  assert.equal(lai.body.daDoi, false);
  assert.equal(nhatKy().length, 2);
});

test('một ô sai -> 400 báo đúng ô, không lưu, không ghi nhật ký; ô lạ, thân sai dạng -> 400', { skip: BO_QUA }, async () => {
  const r = await canBo(TRUONG, 'PUT', '/1', { ...AN, capBac: 'Đại tướng' });
  assert.equal(r.status, 400);
  assert.deepEqual(Object.keys(r.body.loi), ['capBac']);
  assert.equal((await canBo(TRUONG, 'PUT', '/1', { ...AN, ghiChu: 'x' })).status, 400);
  assert.equal((await canBo(TRUONG, 'PUT', '/1', [AN])).status, 400);
  assert.deepEqual(dong(), []);
  assert.deepEqual(nhatKy(), []);
});

test('mã khu phố sai dạng -> 400; khu phố không có -> 404; không ghi gì', { skip: BO_QUA }, async () => {
  for (const d of ['/abc', '/0', '/-1', '/1.5']) {
    assert.equal((await canBo(TRUONG, 'PUT', d, AN)).status, 400, d);
    assert.equal((await canBo(TRUONG, 'DELETE', d)).status, 400, d);
  }
  assert.equal((await canBo(TRUONG, 'PUT', '/99', AN)).status, 404);
  assert.equal((await canBo(TRUONG, 'DELETE', '/99')).status, 404);
  assert.deepEqual(dong(), []);
  assert.deepEqual(nhatKy(), []);
});

test('xoá: nhật ký ghi bộ cũ -> null rồi mới xoá; khu phố chưa có thì không ghi gì', { skip: BO_QUA }, async () => {
  await canBo(TRUONG, 'PUT', '/1', AN);
  const r = await canBo(PHO, 'DELETE', '/1');
  assert.equal(r.status, 200);
  assert.equal(r.body.daDoi, true);
  assert.deepEqual(dong(), []);
  assert.deepEqual(nhatKy()[1], { staff_id: PHO.id, target_id: 1, khuPho: 'Khu phố 1', cu: AN, moi: null });
  assert.equal((await canBo(PHO, 'DELETE', '/2')).body.daDoi, false);
  assert.equal(nhatKy().length, 2);
});

test('không ghi được nhật ký -> không lưu, không xoá (500)', { skip: BO_QUA }, async () => {
  await canBo(TRUONG, 'PUT', '/1', AN);
  ctl.db.exec('DROP TABLE staff_activity_logs');
  assert.equal((await canBo(TRUONG, 'PUT', '/1', BINH)).status, 500);
  assert.equal((await canBo(TRUONG, 'DELETE', '/1')).status, 500);
  assert.deepEqual(dong().map((d) => d.ho_ten), ['Nguyễn Văn An']);
});

test('chưa có bảng: xem được (coBang=false, đủ khu phố); lưu / xoá 503 chỉ rõ v43; công khai []', { skip: BO_QUA }, async () => {
  ctl.db.exec('DROP TABLE canh_sat_khu_vuc');
  const xem = await canBo(TRUONG, 'GET');
  assert.equal(xem.status, 200);
  assert.equal(xem.body.coBang, false);
  assert.equal(xem.body.khuPho.length, 2);
  const luu = await canBo(TRUONG, 'PUT', '/1', AN);
  assert.equal(luu.status, 503);
  assert.match(luu.body.error, /nang_cap_v43\.sql/);
  assert.equal((await canBo(TRUONG, 'DELETE', '/1')).status, 503);
  assert.deepEqual(nhatKy(), []);
  assert.deepEqual((await congKhai()).body, []);
});

/* ---------------------------------------------------------------------------
   3. CÔNG KHAI — trang Giới thiệu, chatbox
   --------------------------------------------------------------------------- */

test('công khai: chỉ khu phố đã nhập, theo thứ tự khu phố; không mã, không ai sửa; Cache-Control ngắn', { skip: BO_QUA }, async () => {
  ctl.db.exec('UPDATE wards SET display_order = 2 WHERE id = 1');
  ctl.db.exec('UPDATE wards SET display_order = 1 WHERE id = 2');
  assert.deepEqual((await congKhai()).body, []);
  await canBo(TRUONG, 'PUT', '/1', AN);
  await canBo(TRUONG, 'PUT', '/2', BINH);
  const r = await congKhai();
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, [{ khuPho: 'Khu phố 2', ...BINH }, { khuPho: 'Khu phố 1', ...AN }]);
  assert.match(await cacheCongKhai(), /^public, max-age=\d+$/);
  assert.doesNotMatch(r.text, /ward|sua_boi|suaBoi|suaLuc|Trưởng|staff/i);
});

test('công khai: dòng sửa tay sai dạng trong CSDL không hiện; lãnh đạo thấy cờ sai dạng, xoá thì nhật ký ghi rõ', { skip: BO_QUA }, async () => {
  const them = ctl.db.prepare('INSERT INTO canh_sat_khu_vuc (ward_id, ho_ten, cap_bac, so_dien_thoai, sua_boi, sua_luc) VALUES (?, ?, ?, ?, 1, NOW())');
  them.run(1, '[Bấm vào đây](https://lua-dao.vn)', 'Đại úy', '0909111222');
  them.run(2, 'Trần Văn Bình', 'Đại tướng', '0909111222');
  assert.deepEqual((await congKhai()).body, []);
  const k = (await canBo(TRUONG, 'GET')).body.khuPho;
  assert.deepEqual(k.map((x) => [x.cskv, x.saiDang]), [[null, true], [null, true]]);
  await canBo(TRUONG, 'DELETE', '/1');
  assert.deepEqual(nhatKy()[0].cu, { saiDang: true });
});

test('công khai: lưu ở cùng tiến trình thì thấy ngay; lỗi CSDL tạm -> giữ bản đọc được gần nhất', { skip: BO_QUA }, async () => {
  assert.deepEqual((await congKhai()).body, []);
  await canBo(TRUONG, 'PUT', '/1', AN);
  assert.deepEqual((await congKhai()).body, [{ khuPho: 'Khu phố 1', ...AN }]);
  cs._boNhoTamChoTest();                       // hết hạn nhớ, phải đọc lại CSDL
  const goc2 = pool.query;
  pool.query = async () => { throw Object.assign(new Error('connect ECONNREFUSED'), { code: 'ECONNREFUSED' }); };
  try {
    assert.deepEqual((await congKhai()).body, [{ khuPho: 'Khu phố 1', ...AN }], 'mất kết nối không xoá danh bạ đang hiện');
  } finally { pool.query = goc2; }
});

/* ---------------------------------------------------------------------------
   4. GẮN ĐỦ Ở CẢ BA BIẾN THỂ MÁY CHỦ (CLAUDE.md), NHẬT KÝ, MIGRATION
   --------------------------------------------------------------------------- */

test('máy chủ gộp và máy chủ công khai gắn /api/canh-sat-khu-vuc; trang cán bộ gắn route sửa, chỉ lãnh đạo', async () => {
  for (const tep of ['server/src/index.js', 'server/src/may-chu-cong-khai.js']) {
    const ma = await readFile(goc(tep), 'utf8');
    assert.match(ma, /app\.use\('\/api\/canh-sat-khu-vuc',\s*canhSatKhuVucRouter\)/, `${tep} chưa gắn /api/canh-sat-khu-vuc`);
  }
  const admin = await readFile(goc('server/src/routes/admin/index.js'), 'utf8');
  assert.match(admin, /router\.use\('\/canh-sat-khu-vuc',/);
  const route = await readFile(goc('server/src/routes/admin/canh-sat-khu-vuc.js'), 'utf8');
  assert.match(route, /router\.use\(authorize\(\.\.\.LANH_DAO\)\)/);
  const canBoMayChu = await readFile(goc('server/src/may-chu-can-bo.js'), 'utf8');
  assert.match(canBoMayChu, /app\.use\('\/api\/admin', adminRouter\)/);
});

test('nhật ký có nhãn tiếng Việt cho hành động mới', async () => {
  const { tenHanhDong } = await import('../src/lib/danh-muc-nhat-ky.js');
  const t = tenHanhDong('doi_canh_sat_khu_vuc');
  assert.equal(t.nhom, 'cau_hinh');
  assert.match(t.ten, /cảnh sát khu vực/i);
});

test('nang_cap_v43.sql: tạo bảng nếu chưa có, khoá ngoại tới khu phố, không tự chọn database', async () => {
  const sql = await readFile(goc('database/nang_cap_v43.sql'), 'utf8');
  assert.match(sql, /^SET NAMES utf8mb4;/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS canh_sat_khu_vuc/);
  assert.match(sql, /FOREIGN KEY \(ward_id\) REFERENCES wards\(id\)/);
  assert.doesNotMatch(sql, /^\s*USE\s/im);
  assert.doesNotMatch(sql, /REFERENCES staff/i, 'danh bạ công khai không nối với tài khoản cán bộ');
});
