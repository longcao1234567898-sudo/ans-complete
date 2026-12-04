/**
 * P150 — GIAO DIỆN DÙNG THÔNG TIN ĐƠN VỊ LÃNH ĐẠO ĐÃ SỬA (phía trình duyệt)
 *
 * Máy chủ là lớp chặn thật (thong-tin-don-vi.test.js). Ở đây canh hai điều:
 *   1. Mọi chỗ người dân thấy số trực ban / email / địa chỉ / Facebook / Zalo / web
 *      đọc CÙNG MỘT nguồn (useDonVi / donViHienTai) — không chỗ nào còn đọc thẳng UNIT.
 *      Sửa số mà chân trang hiện số mới, nút SOS còn số cũ là "bấm một đằng gọi một nẻo".
 *   2. hopNhatDonVi chỉ nhận đúng dạng: đường dẫn https đúng tên miền, số điện thoại
 *      Việt Nam, email .gov.vn — thứ khác giữ nguyên thông tin gốc của bản build. Không
 *      phải lớp bảo vệ (luật 2); để một lỗi máy chủ không biến thành href lạ trên trang.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const goc = (p) => new URL(`../../${p}`, import.meta.url);
const BO_QUA = process.features?.typescript ? false : 'cần Node đọc được TypeScript (≥ 22.18)';
const ds = BO_QUA ? {} : await import(goc('src/utils/donViSong.ts').href);

const GOC = {
  name: 'Công an phường Thử', shortName: 'Công an phường Thử', communeName: 'phường Thử', province: 'Tỉnh Thử',
  address: 'Trụ sở gốc', hotline: '0274 3827 132', emergency: '113', email: 'goc@tphcm.gov.vn',
  facebookUrl: 'https://www.facebook.com/goc', websiteUrl: 'https://congan.tphcm.gov.vn',
  zaloQrImage: '/media/zalo-qr.png', zaloGroupName: 'Nhóm gốc', zaloJoinUrl: 'https://zaloapp.com/qr/p/goc',
};

test('hopNhatDonVi: giá trị đúng dạng thay thông tin gốc, đúng tên trường giao diện', { skip: BO_QUA }, () => {
  const kq = ds.hopNhatDonVi(GOC, {
    trucBan: '0909 123 456', diaChi: 'Trụ sở mới', email: 'moi@tphcm.gov.vn',
    facebook: 'https://facebook.com/moi', webThanhPho: 'https://bocongan.gov.vn/',
    zaloTen: 'Nhóm mới', zaloLienKet: 'https://zalo.me/g/moi',
    gioLamViec: 'Thứ 2 – Thứ 7', gioLamViecEn: 'Mon–Sat', lichTiepDan: 'Thứ Năm hằng tuần',
  });
  assert.equal(kq.hotline, '0909 123 456');
  assert.equal(kq.address, 'Trụ sở mới');
  assert.equal(kq.email, 'moi@tphcm.gov.vn');
  assert.equal(kq.facebookUrl, 'https://facebook.com/moi');
  assert.equal(kq.websiteUrl, 'https://bocongan.gov.vn/');
  assert.equal(kq.zaloGroupName, 'Nhóm mới');
  assert.equal(kq.zaloJoinUrl, 'https://zalo.me/g/moi');
  assert.equal(kq.gioLamViec, 'Thứ 2 – Thứ 7');
  assert.equal(kq.gioLamViecEn, 'Mon–Sat');
  assert.equal(kq.lichTiepDan, 'Thứ Năm hằng tuần');
  assert.equal(kq.name, GOC.name, 'tên đơn vị không đổi qua đường này');
  assert.equal(kq.emergency, '113', 'số khẩn cấp không đổi qua đường này');
  assert.equal(GOC.hotline, '0274 3827 132', 'không sửa vào đối tượng gốc');
});

test('hopNhatDonVi: dạng lạ giữ nguyên thông tin gốc', { skip: BO_QUA }, () => {
  const kq = ds.hopNhatDonVi(GOC, {
    trucBan: 'gọi 113', email: 'a@gmail.com', facebook: 'javascript:alert(1)',
    webThanhPho: 'https://congan.tphcm.gov.vn.lua-dao.com', zaloLienKet: 'http://zalo.me/g/x',
    diaChi: '[bấm](https://lua-dao.vn)', zaloTen: 123, gioLamViec: { a: 1 },
    name: 'Mạo danh', emergency: '0909 999 999', khongCo: 'x',
  });
  for (const k of ['hotline', 'email', 'facebookUrl', 'websiteUrl', 'zaloJoinUrl', 'address', 'zaloGroupName', 'name', 'emergency']) {
    assert.equal(kq[k], GOC[k], k);
  }
  assert.equal(kq.gioLamViec, undefined);
  assert.equal(kq.khongCo, undefined);
  for (const so of ['+84 0909 123 456', '0012 345 678']) {
    assert.equal(ds.hopNhatDonVi(GOC, { trucBan: so }).hotline, GOC.hotline, so);
  }
  for (const chu of ['&lbrack;Bấm&rbrack;&lpar;https&colon;&sol;&sol;lua-dao&period;vn&rpar;', 'Gọi ０９０９ １２３ ４５６']) {
    assert.equal(ds.hopNhatDonVi(GOC, { diaChi: chu }).address, GOC.address, chu);
  }
  assert.equal(ds.hopNhatDonVi(GOC, { diaChi: 'Đội QLHC & TTXH, số 12 đường 30/4' }).address, 'Đội QLHC & TTXH, số 12 đường 30/4');
  for (const xau of [null, undefined, 'chuỗi', 42, []]) {
    assert.deepEqual(ds.hopNhatDonVi(GOC, xau), { ...GOC, zaloQrTuLienKet: false }, `máy chủ trả ${JSON.stringify(xau)}`);
  }
});

test('hopNhatDonVi: đổi đường dẫn nhóm Zalo thì đánh dấu để vẽ mã QR mới từ đường dẫn', { skip: BO_QUA }, () => {
  assert.equal(ds.hopNhatDonVi(GOC, {}).zaloQrTuLienKet, false);
  assert.equal(ds.hopNhatDonVi(GOC, { zaloLienKet: GOC.zaloJoinUrl }).zaloQrTuLienKet, false);
  assert.equal(ds.hopNhatDonVi(GOC, { zaloLienKet: 'https://zalo.me/g/moi' }).zaloQrTuLienKet, true);
});

/* --------------------------------------------------------------------------- */

const TRUONG_LIEN_HE = /\bUNIT\.(hotline|email|address|facebookUrl|websiteUrl|zaloJoinUrl|zaloGroupName|zaloQrImage)\b/;
/* Chỗ được đọc thẳng: nơi định nghĩa, nơi hợp nhất, dữ liệu mẫu chế độ không máy chủ, và
   trang lãnh đạo sửa — trang đó hiện thông tin gốc để lãnh đạo so với giá trị đang đặt */
const DUOC_DOC_THANG = new Set(['src/utils/constants.ts', 'src/services/donViService.ts', 'src/utils/mockData.ts',
  'src/pages/admin/AdminThongTinDonViPage.tsx']);

async function moiTep(thuMuc) {
  const kq = [];
  for (const e of await readdir(fileURLToPath(goc(thuMuc)), { withFileTypes: true })) {
    const p = path.posix.join(thuMuc, e.name);
    if (e.isDirectory()) kq.push(...await moiTep(p));
    else if (/\.(ts|tsx|js)$/.test(e.name) && !e.name.endsWith('.d.ts')) kq.push(p);
  }
  return kq;
}

test('không chỗ nào ngoài nơi hợp nhất còn đọc thẳng thông tin liên hệ từ UNIT', async () => {
  const sai = [];
  for (const tep of await moiTep('src')) {
    if (DUOC_DOC_THANG.has(tep)) continue;
    const dong = (await readFile(goc(tep), 'utf8')).split('\n');
    dong.forEach((d, i) => { if (TRUONG_LIEN_HE.test(d)) sai.push(`${tep}:${i + 1}: ${d.trim()}`); });
  }
  assert.deepEqual(sai, [], 'dùng useDonVi() (component) hoặc donViHienTai() (hàm thường)');
});

test('các chỗ hiện số trực ban / liên hệ cho người dân đọc nguồn sống', async () => {
  const CAN = {
    'src/components/Layout/Footer.tsx': /useDonVi\(\)/,
    'src/components/common/EmergencyButton.tsx': /useDonVi\(\)/,
    'src/pages/AboutPage.tsx': /useDonVi\(\)/,
    'src/components/FeedbackForm/ManHinhBiKhoa.tsx': /useDonVi\(\)/,
    'src/components/FeedbackForm/OXacMinhNguoiMay.tsx': /useDonVi\(\)/,
    'src/components/common/CongVao.tsx': /useDonVi\(\)/,
    'src/components/Layout/Sidebar.tsx': /useDonVi\(\)/,
    'src/hooks/useChat.ts': /donViHienTai\(\)/,
    'src/utils/receipt.ts': /donViHienTai\(\)/,
    'src/services/aiService.ts': /donViHienTai\(\)/,
    'src/pages/admin/AdminKioskPage.tsx': /donViHienTai\(\)|useDonVi\(\)/,
    'src/pages/admin/AdminQrPosterPage.tsx': /donViHienTai\(\)|useDonVi\(\)/,
  };
  for (const [tep, mau] of Object.entries(CAN)) {
    assert.match(await readFile(goc(tep), 'utf8'), mau, tep);
  }
});

test('donViService: chỉ GET /api/don-vi không tham số, có hạn chờ, lỗi thì giữ thông tin gốc', async () => {
  const ma = await readFile(goc('src/services/donViService.ts'), 'utf8');
  assert.match(ma, /apiFetch<[^>]*>\('\/api\/don-vi',/);
  assert.doesNotMatch(ma, /\/api\/don-vi\?/);
  assert.match(ma, /hanCho\(/);
  assert.match(ma, /hopNhatDonVi\(/);
  assert.match(ma, /if \(!hasBackend\)/, 'chế độ không máy chủ: dùng thông tin gốc, không gọi mạng');
  assert.match(ma, /\.catch\(/);
});

test('trang cán bộ "Thông tin đơn vị": chỉ lãnh đạo, có trong menu, route bọc CanTrang', async () => {
  const quyen = await readFile(goc('src/utils/quyenTrang.ts'), 'utf8');
  assert.match(quyen, /'\/quan-tri\/thong-tin-don-vi'/);
  const menu = await readFile(goc('src/components/admin/AdminLayout.tsx'), 'utf8');
  assert.match(menu, /to: '\/quan-tri\/thong-tin-don-vi'/);
  const app = await readFile(goc('src/App.tsx'), 'utf8');
  assert.match(app, /<Route path="\/quan-tri\/thong-tin-don-vi" element=\{can\(<AdminThongTinDonViPage \/>\)\} \/>/);
});
