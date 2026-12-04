/**
 * P150 — LÃNH ĐẠO SỬA THÔNG TIN LIÊN HỆ CỦA ĐƠN VỊ TRÊN TRANG CÁN BỘ
 *
 * Người vận hành yêu cầu: "bên phần cán bộ thêm chỗ chỉnh sửa link zalo, web công an
 * thành phố, sđt trực ban, giờ trực hay toàn bộ thông tin liên quan"; chọn: chỉ Trưởng,
 * Phó được sửa.
 *
 * Rủi ro phải chặn: tài khoản lãnh đạo bị chiếm (hoặc cán bộ tha hoá) đổi số trực ban
 * sang số lừa đảo, đổi đường dẫn Facebook / Zalo / web sang trang giả — người dân gọi,
 * nhắn, gửi tố giác vào đó tưởng là công an. Điều phải giữ:
 *   1. Chỉ lãnh đạo xem / sửa; mỗi ô đổi ghi một dòng nhật ký (ai, cũ -> mới) TRƯỚC khi
 *      lưu — không ghi được nhật ký thì không đổi gì.
 *   2. Allow-list chặt ở MÁY CHỦ (luật 2, 5): số điện thoại Việt Nam; email và web chỉ
 *      đuôi .gov.vn; Facebook / Zalo chỉ đúng tên miền của họ; chỉ https; ô chữ không
 *      chứa đường dẫn, số điện thoại, ký hiệu Markdown (chatbox hiện chữ bằng Markdown).
 *   3. Một ô sai là cả lượt không lưu gì.
 *   4. Endpoint công khai chỉ trả các ô đã đặt và còn hợp lệ — giá trị sửa tay trong
 *      CSDL bị bỏ qua, không lộ ai sửa. Lỗi CSDL: giữ bản đang có; chưa có bảng: trả rỗng
 *      để giao diện dùng thông tin gốc của bản build.
 */
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { datBienMoiTruongHopLe } from './helpers-test.js';
import { BO_QUA, dungCsdl, goi as goiGoc, TRUONG, PHO, CAN_BO } from './khung-sqlite.js';

datBienMoiTruongHopLe();

const { pool } = await import('../src/db.js');
const { signAccessToken } = await import('../src/lib/token.js');
const dv = await import('../src/lib/thong-tin-don-vi.js');
const { default: adminRouter } = await import('../src/routes/admin/index.js');
const { default: donViRouter } = await import('../src/routes/don-vi.js');

const BANG = `CREATE TABLE cau_hinh (khoa TEXT PRIMARY KEY, gia_tri TEXT NOT NULL, sua_boi INT, sua_luc TEXT NOT NULL)`;
const goc = (p) => new URL(`../../${p}`, import.meta.url);

let ctl;
beforeEach(() => {
  dv._datLaiChoTest();
  if (!BO_QUA) ctl = dungCsdl(pool, { themCau: [BANG] });
});

const canBo = (staff, method, body) => goiGoc({ duongGoc: '/api/admin', router: adminRouter, staff, signAccessToken, method, duong: '/thong-tin-don-vi', body });
const congKhai = () => goiGoc({ duongGoc: '/api/don-vi', router: donViRouter, staff: null, method: 'GET', duong: '/' });
const dongCauHinh = () => ctl.db.prepare("SELECT khoa, gia_tri, sua_boi FROM cau_hinh WHERE khoa LIKE 'don_vi.%' ORDER BY khoa").all().map((r) => ({ ...r }));
const nhatKy = () => ctl.db.prepare("SELECT staff_id, details FROM staff_activity_logs WHERE action = 'doi_thong_tin_don_vi' ORDER BY id").all()
  .map((r) => ({ staff_id: r.staff_id, ...JSON.parse(r.details) }));

/* ---------------------------------------------------------------------------
   1. KIỂM GIÁ TRỊ — allow-list ở máy chủ
   --------------------------------------------------------------------------- */

const HOP_LE = [
  ['trucBan', '0274 3827 132', '0274 3827 132'],
  ['trucBan', '  0909.123.456 ', '0909.123.456'],
  ['trucBan', '0909-123-456', '0909-123-456'],
  ['trucBan', '+84 909 123 456', '+84 909 123 456'],
  ['trucBan', '1900 1234', '1900 1234'],
  ['gioLamViec', 'Thứ 2 – Thứ 6: 7:30–12:00, 13:30–17:00 (trực ban 24/24)', 'Thứ 2 – Thứ 6: 7:30–12:00, 13:30–17:00 (trực ban 24/24)'],
  ['gioLamViec', 'Thứ 2 – Thứ 6:\n7:30–12:00', 'Thứ 2 – Thứ 6: 7:30–12:00'],
  ['gioLamViecEn', 'Mon–Fri: 7:30–12:00, 13:30–17:00 (duty officer 24/7)', 'Mon–Fri: 7:30–12:00, 13:30–17:00 (duty officer 24/7)'],
  ['lichTiepDan', 'Thứ Năm hằng tuần, lãnh đạo tiếp công dân tại trụ sở', 'Thứ Năm hằng tuần, lãnh đạo tiếp công dân tại trụ sở'],
  ['diaChi', 'Số 1, đường 30/4, khu phố Chánh Lộc, phường Chánh Hiệp', 'Số 1, đường 30/4, khu phố Chánh Lộc, phường Chánh Hiệp'],
  ['zaloTen', 'Nhóm Zalo An ninh trật tự', 'Nhóm Zalo An ninh trật tự'],
  ['diaChi', 'Đội QLHC & TTXH, số 12 đường 30/4', 'Đội QLHC & TTXH, số 12 đường 30/4'],   // & thường vẫn dùng được
  ['email', 'conganphuongchanhhiep@tphcm.gov.vn', 'conganphuongchanhhiep@tphcm.gov.vn'],
  ['email', 'CAP.ChanhHiep@TPHCM.GOV.VN', 'cap.chanhhiep@tphcm.gov.vn'],
  ['facebook', 'https://www.facebook.com/profile.php?id=61569502381565', 'https://www.facebook.com/profile.php?id=61569502381565'],
  ['facebook', 'https://facebook.com/conganchanhhiep', 'https://facebook.com/conganchanhhiep'],
  ['zaloLienKet', 'https://zaloapp.com/qr/p/61u8420l88fk', 'https://zaloapp.com/qr/p/61u8420l88fk'],
  ['zaloLienKet', 'https://zalo.me/g/abcdef123', 'https://zalo.me/g/abcdef123'],
  ['webThanhPho', 'https://congan.tphcm.gov.vn', 'https://congan.tphcm.gov.vn/'],
  ['webThanhPho', 'https://bocongan.gov.vn/tin-tuc', 'https://bocongan.gov.vn/tin-tuc'],
];

const SAI = [
  ['trucBan', '113'],
  ['trucBan', '0909'],
  ['trucBan', '0909 123 456 789 012'],
  ['trucBan', '0909 abc 456'],
  ['trucBan', 'tel:0909123456'],
  ['trucBan', '<b>0909123456</b>'],
  ['trucBan', '+1 202 555 0143'],
  ['trucBan', '+84 0909 123 456'],   // gõ nhầm hay gặp: liên kết gọi điện hỏng
  ['trucBan', '0012 345 678'],       // 00 là đầu số gọi quốc tế
  ['gioLamViec', '[Bấm vào đây](https://lua-dao.vn)'],
  ['gioLamViec', 'Ngoài giờ gọi 0909 123 456'],
  ['gioLamViec', 'Ngoài giờ gọi 0909.123.456'],
  ['gioLamViec', 'Xem lịch ở www.lua-dao.com'],
  ['gioLamViec', 'Xem lịch ở https://congan.tphcm.gov.vn'],
  ['gioLamViec', '**Thứ 2**'],
  /* Rà soát bảo mật P150: chatbox (Markdown) giải mã mã ký tự HTML thành chữ — "&colon;&sol;&sol;"
     lách được luật "không ://"; chữ số toàn khổ lách được luật "7 chữ số" (\d chỉ khớp 0-9) */
  ['gioLamViec', '&lbrack;Bấm vào đây&rbrack;&lpar;https&colon;&sol;&sol;lua-dao&period;vn&rpar;'],
  ['diaChi', 'Xem tại https&#58;//lua-dao.vn'],
  ['gioLamViec', 'Ngoài giờ gọi ０９０９ １２３ ４５６'],
  ['lichTiepDan', 'Gọi ٠٩٠٩١٢٣٤٥٦ để hẹn'],
  ['gioLamViec', 'Thứ 2 <script>'],
  ['gioLamViec', 'x'],
  ['gioLamViec', 'a'.repeat(161)],
  ['diaChi', 'Trụ sở # 1'],
  ['diaChi', 'Liên hệ qua lien.he@tphcm.gov.vn'],
  ['zaloTen', 'Nhóm `An ninh`'],
  ['zaloTen', 'a'.repeat(81)],
  ['email', 'congan@gmail.com'],
  ['email', 'a@gov.vn.lua-dao.com'],
  ['email', 'a b@tphcm.gov.vn'],
  ['email', 'a@tphcm.gov.vn>'],
  ['email', 'a@evilgov.vn'],
  ['facebook', 'http://facebook.com/conganchanhhiep'],
  ['facebook', 'https://facebook.com.lua-dao.vn/x'],
  ['facebook', 'https://lua-dao.vn/facebook.com'],
  ['facebook', 'https://user@facebook.com/x'],
  ['facebook', 'https://facebook.com:8443/x'],
  ['facebook', 'javascript:alert(1)'],
  ['facebook', 'https://www.facebook.com/'],
  ['facebook', 'https://www.facebook.com/x)(y'],
  ['facebook', 'https://www.facebook.com/a b'],
  ['facebook', `https://www.facebook.com/${'a'.repeat(200)}`],
  ['zaloLienKet', 'https://zalo.me.lua-dao.vn/g/x'],
  ['zaloLienKet', 'https://lua-dao.vn/zalo.me'],
  ['zaloLienKet', 'https://zalo.me/'],
  ['webThanhPho', 'https://congan.tphcm.gov.vn.lua-dao.com'],
  ['webThanhPho', 'https://gov.vn.lua-dao.com'],
  ['webThanhPho', 'http://congan.tphcm.gov.vn'],
  ['webThanhPho', 'https://evilgov.vn'],
  ['webThanhPho', 'https://congan.tphcm.gov.vn\\@lua-dao.com'],
  ['tenDonVi', 'Công an phường X'],
];

test('kiểm giá trị: giá trị đúng được nhận và chuẩn hoá', () => {
  for (const [ten, vao, ra] of HOP_LE) {
    const kq = dv.kiemGiaTriDonVi(ten, vao);
    assert.equal(kq.ok, true, `${ten} = ${JSON.stringify(vao)} phải hợp lệ: ${kq.loi}`);
    assert.equal(kq.giaTri, ra, `${ten} = ${JSON.stringify(vao)}`);
  }
});

test('kiểm giá trị: số lạ, đường dẫn lạ, chữ mang đường dẫn / số điện thoại / Markdown bị từ chối', () => {
  for (const [ten, vao] of SAI) {
    const kq = dv.kiemGiaTriDonVi(ten, vao);
    assert.equal(kq.ok, false, `${ten} = ${JSON.stringify(vao)} phải bị từ chối`);
    assert.ok(typeof kq.loi === 'string' && kq.loi.length > 5, 'có câu báo lỗi cho người sửa');
  }
  for (const vao of [123, null, undefined, {}, ['0909123456'], true]) {
    assert.equal(dv.kiemGiaTriDonVi('trucBan', vao).ok, false, `không phải chuỗi: ${JSON.stringify(vao)}`);
  }
});

test('danh sách ô sửa được là allow-list cố định — tên, tỉnh, số khẩn cấp 113 không sửa được', () => {
  const ten = dv.TRUONG_DON_VI.map((t) => t.ten).sort();
  assert.deepEqual(ten, ['diaChi', 'email', 'facebook', 'gioLamViec', 'gioLamViecEn', 'lichTiepDan', 'trucBan', 'webThanhPho', 'zaloLienKet', 'zaloTen']);
  assert.ok(Object.isFrozen(dv.TRUONG_DON_VI));
  for (const t of dv.TRUONG_DON_VI) assert.match(t.khoa, /^don_vi\.[a-z_]+$/);
});

/* ---------------------------------------------------------------------------
   2. TRANG CÁN BỘ — chỉ lãnh đạo, nhật ký trước khi lưu
   --------------------------------------------------------------------------- */

test('cán bộ thường không xem, không sửa được (403); không lưu, không ghi gì', { skip: BO_QUA }, async () => {
  assert.equal((await canBo(CAN_BO, 'GET')).status, 403);
  assert.equal((await canBo(CAN_BO, 'PUT', { trucBan: '0909 123 456' })).status, 403);
  assert.equal((await canBo(null, 'PUT', { trucBan: '0909 123 456' })).status, 401);
  assert.deepEqual(dongCauHinh(), []);
  assert.deepEqual(nhatKy(), []);
});

test('lãnh đạo xem: mọi ô, ô chưa đặt là null (giao diện dùng thông tin gốc)', { skip: BO_QUA }, async () => {
  const r = await canBo(TRUONG, 'GET');
  assert.equal(r.status, 200, r.text);
  assert.equal(r.body.coBang, true);
  assert.equal(r.body.truong.length, dv.TRUONG_DON_VI.length);
  for (const o of r.body.truong) {
    assert.equal(o.giaTri, null, o.ten);
    assert.ok(o.nhan, `${o.ten} có nhãn cho người đọc`);
  }
});

test('Trưởng sửa số trực ban + web thành phố: lưu, mỗi ô một dòng nhật ký ghi cũ -> mới, xem lại thấy ai sửa', { skip: BO_QUA }, async () => {
  const r = await canBo(TRUONG, 'PUT', { trucBan: '0909 123 456', webThanhPho: 'https://congan.tphcm.gov.vn' });
  assert.equal(r.status, 200, r.text);
  assert.deepEqual(dongCauHinh(), [
    { khoa: 'don_vi.truc_ban', gia_tri: '0909 123 456', sua_boi: TRUONG.id },
    { khoa: 'don_vi.web_thanh_pho', gia_tri: 'https://congan.tphcm.gov.vn/', sua_boi: TRUONG.id },
  ]);
  const nk = nhatKy();
  assert.equal(nk.length, 2);
  assert.deepEqual(nk.map((d) => [d.staff_id, d.truong, d.cu, d.moi]), [
    [TRUONG.id, 'trucBan', null, '0909 123 456'],
    [TRUONG.id, 'webThanhPho', null, 'https://congan.tphcm.gov.vn/'],
  ]);

  const xem = await canBo(PHO, 'GET');
  const o = xem.body.truong.find((t) => t.ten === 'trucBan');
  assert.equal(o.giaTri, '0909 123 456');
  assert.equal(o.suaBoi, TRUONG.full_name, 'lãnh đạo khác thấy ai sửa lần cuối');
  assert.ok(o.suaLuc);
});

test('Phó cũng sửa được; đổi lại số cũ -> nhật ký ghi đúng số trước đó', { skip: BO_QUA }, async () => {
  assert.equal((await canBo(TRUONG, 'PUT', { trucBan: '0909 123 456' })).status, 200);
  assert.equal((await canBo(PHO, 'PUT', { trucBan: '0274 3827 132' })).status, 200);
  const nk = nhatKy();
  assert.deepEqual(nk.at(-1), { staff_id: PHO.id, truong: 'trucBan', nhan: nk.at(-1).nhan, cu: '0909 123 456', moi: '0274 3827 132' });
});

test('một ô sai là cả lượt không lưu gì, không ghi nhật ký; báo lỗi theo từng ô', { skip: BO_QUA }, async () => {
  const r = await canBo(TRUONG, 'PUT', { trucBan: '0909 123 456', facebook: 'https://facebook.com.lua-dao.vn/x' });
  assert.equal(r.status, 400);
  assert.ok(r.body.loi?.facebook, 'chỉ ra ô sai');
  assert.equal(r.body.loi?.trucBan, undefined);
  assert.deepEqual(dongCauHinh(), []);
  assert.deepEqual(nhatKy(), []);
});

test('ô lạ (ngoài allow-list) -> 400; thân rỗng -> 400', { skip: BO_QUA }, async () => {
  assert.equal((await canBo(TRUONG, 'PUT', { tenDonVi: 'Công an phường X' })).status, 400);
  assert.equal((await canBo(TRUONG, 'PUT', { trucBan: '0909 123 456', khanCap: '0909 999 999' })).status, 400);
  assert.equal((await canBo(TRUONG, 'PUT', {})).status, 400);
  assert.deepEqual(dongCauHinh(), []);
  assert.deepEqual(nhatKy(), []);
});

test('lưu lại đúng giá trị đang có -> không ghi thêm nhật ký', { skip: BO_QUA }, async () => {
  assert.equal((await canBo(TRUONG, 'PUT', { zaloTen: 'Nhóm Zalo An ninh trật tự' })).status, 200);
  assert.equal((await canBo(TRUONG, 'PUT', { zaloTen: 'Nhóm Zalo An ninh trật tự' })).status, 200);
  assert.equal(nhatKy().length, 1);
});

test('null hoặc chuỗi rỗng = trả về thông tin gốc: xoá khoá, nhật ký ghi cũ -> null', { skip: BO_QUA }, async () => {
  await canBo(TRUONG, 'PUT', { trucBan: '0909 123 456', lichTiepDan: 'Thứ Năm hằng tuần, lãnh đạo tiếp công dân' });
  const r = await canBo(PHO, 'PUT', { trucBan: null, lichTiepDan: '  ' });
  assert.equal(r.status, 200, r.text);
  assert.deepEqual(dongCauHinh(), []);
  const nk = nhatKy().slice(-2);
  assert.deepEqual(nk.map((d) => [d.truong, d.moi]), [['trucBan', null], ['lichTiepDan', null]]);
  assert.equal(nk[0].cu, '0909 123 456');
});

test('không ghi được nhật ký -> không đổi gì (500)', { skip: BO_QUA }, async () => {
  ctl.db.exec('DROP TABLE staff_activity_logs');
  const r = await canBo(TRUONG, 'PUT', { trucBan: '0909 123 456' });
  assert.equal(r.status, 500);
  assert.deepEqual(dongCauHinh(), []);
});

test('chưa có bảng cau_hinh: xem được (coBang=false), lưu 503, không ghi nhật ký', { skip: BO_QUA }, async () => {
  ctl.db.exec('DROP TABLE cau_hinh');
  const xem = await canBo(TRUONG, 'GET');
  assert.equal(xem.status, 200);
  assert.equal(xem.body.coBang, false);
  const r = await canBo(TRUONG, 'PUT', { trucBan: '0909 123 456' });
  assert.equal(r.status, 503);
  assert.match(r.body.error, /nang_cap_v42\.sql/);
  assert.deepEqual(nhatKy(), []);
});

/* ---------------------------------------------------------------------------
   3. ENDPOINT CÔNG KHAI /api/don-vi
   --------------------------------------------------------------------------- */

test('công khai: chưa đặt gì -> {}; có Cache-Control ngắn', { skip: BO_QUA }, async () => {
  const app = (await import('express')).default();
  app.use('/api/don-vi', donViRouter);
  const sv = app.listen(0);
  try {
    const res = await fetch(`http://127.0.0.1:${sv.address().port}/api/don-vi`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), {});
    assert.match(res.headers.get('cache-control') || '', /max-age=\d+/);
  } finally { sv.close(); }
});

test('công khai: lãnh đạo lưu xong là thấy ngay (cùng tiến trình); không lộ ai sửa', { skip: BO_QUA }, async () => {
  await canBo(TRUONG, 'PUT', { trucBan: '0909 123 456', facebook: 'https://facebook.com/conganchanhhiep' });
  const r = await congKhai();
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, { trucBan: '0909 123 456', facebook: 'https://facebook.com/conganchanhhiep' });
  assert.doesNotMatch(r.text, /sua_boi|suaBoi|Trưởng|staff/i);
});

test('công khai: máy chủ công khai là tiến trình khác — đọc lại từ CSDL', { skip: BO_QUA }, async () => {
  await canBo(TRUONG, 'PUT', { zaloLienKet: 'https://zalo.me/g/abcdef123' });
  dv._datLaiChoTest();                       // tiến trình khác: bộ nhớ trống
  await dv.napLaiThongTinDonVi(pool);
  assert.deepEqual((await congKhai()).body, { zaloLienKet: 'https://zalo.me/g/abcdef123' });
  assert.equal(typeof dv.batNapThongTinDonVi, 'function');
});

test('công khai: giá trị sửa tay trong CSDL sai allow-list bị bỏ qua; khoá lạ không lộ ra', { skip: BO_QUA }, async () => {
  const them = ctl.db.prepare("INSERT INTO cau_hinh (khoa, gia_tri, sua_boi, sua_luc) VALUES (?, ?, 1, NOW())");
  them.run('don_vi.truc_ban', 'gọi 113 ngay');
  them.run('don_vi.facebook', 'https://lua-dao.vn/x');
  them.run('don_vi.web_thanh_pho', 'https://congan.tphcm.gov.vn');
  them.run('don_vi.bi_mat', 'abc');
  them.run('xac_minh_sdt.kenh', 'sms');
  dv._datLaiChoTest();
  await dv.napLaiThongTinDonVi(pool);
  assert.deepEqual((await congKhai()).body, { webThanhPho: 'https://congan.tphcm.gov.vn/' });
});

test('công khai: chưa có bảng -> {} (giao diện dùng thông tin gốc); lỗi CSDL tạm -> giữ bản đang có', { skip: BO_QUA }, async () => {
  await canBo(TRUONG, 'PUT', { trucBan: '0909 123 456' });
  const goc2 = pool.query;
  pool.query = async () => { throw Object.assign(new Error('connect ECONNREFUSED'), { code: 'ECONNREFUSED' }); };
  try {
    await dv.napLaiThongTinDonVi(pool);
    assert.deepEqual((await congKhai()).body, { trucBan: '0909 123 456' }, 'mất kết nối không xoá số đang hiện');
  } finally { pool.query = goc2; }
  ctl.db.exec('DROP TABLE cau_hinh');
  dv._datLaiChoTest();
  await dv.napLaiThongTinDonVi(pool);
  assert.deepEqual((await congKhai()).body, {});
});

/* ---------------------------------------------------------------------------
   4. GẮN ĐỦ Ở CẢ BA BIẾN THỂ MÁY CHỦ (CLAUDE.md)
   --------------------------------------------------------------------------- */

test('máy chủ gộp và máy chủ công khai đều gắn /api/don-vi và nạp lại định kỳ; trang cán bộ gắn route sửa', async () => {
  for (const tep of ['server/src/index.js', 'server/src/may-chu-cong-khai.js']) {
    const ma = await readFile(goc(tep), 'utf8');
    assert.match(ma, /app\.use\('\/api\/don-vi',\s*donViRouter\)/, `${tep} chưa gắn /api/don-vi`);
    assert.match(ma, /batNapThongTinDonVi\(pool\)/, `${tep} chưa nạp lại thông tin đơn vị định kỳ`);
  }
  const admin = await readFile(goc('server/src/routes/admin/index.js'), 'utf8');
  assert.match(admin, /router\.use\('\/thong-tin-don-vi',/);
  const route = await readFile(goc('server/src/routes/admin/thong-tin-don-vi.js'), 'utf8');
  assert.match(route, /router\.use\(authorize\(\.\.\.LANH_DAO\)\)/);
  /* Máy chủ cán bộ dùng chung routes/admin/index.js — không cần gắn riêng */
  const canBoMayChu = await readFile(goc('server/src/may-chu-can-bo.js'), 'utf8');
  assert.match(canBoMayChu, /app\.use\('\/api\/admin', adminRouter\)/);
});

test('nhật ký có nhãn tiếng Việt cho hành động mới', async () => {
  const { tenHanhDong } = await import('../src/lib/danh-muc-nhat-ky.js');
  const t = tenHanhDong('doi_thong_tin_don_vi');
  assert.equal(t.nhom, 'cau_hinh');
  assert.match(t.ten, /thông tin/i);
});
