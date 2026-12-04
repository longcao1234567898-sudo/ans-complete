/**
 * P152 — DỮ LIỆU ĐỘNG CỦA CHATBOX: KIỂM DẠNG, NẠP, NỐI (phía trình duyệt)
 *
 * tro-ly-du-lieu-dong.test.js canh câu trả lời. Tệp này canh đường dữ liệu đi tới đó:
 *   1. src/utils/duLieuTroLy.ts kiểm dạng từng nguồn (allow-list): chỉ giữ đúng ô chatbox
 *      đọc; mục lạ bị bỏ hẳn, không đoán, không sửa. Bản đồ: không giữ ngưỡng che số, số
 *      theo nhóm việc, toạ độ; khu chưa đủ dữ liệu hay 0 tin đều thành "không có số".
 *   2. Dựng dữ liệu cho tri thức lúc hỏi: giờ viết theo giờ Việt Nam bằng đúng hàm trang
 *      Điểm đen đang dùng; nguồn quá cũ bị bỏ (thà trả lời chung còn hơn đọc "đang ngập"
 *      của mấy tiếng trước).
 *   3. Service chỉ gọi GET cố định — câu hỏi không rời trình duyệt (ADR-010); aiService
 *      truyền hàm lấy dữ liệu cho tri thức và nạp service động.
 * Không phải lớp bảo vệ (luật 2): máy chủ vẫn là nơi kiểm thật; ở đây để một lỗi phía máy
 * chủ không thành chữ lạ trong câu trả lời của chatbox công an.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const goc = (p) => new URL(`../../${p}`, import.meta.url);
const doc = (p) => readFile(goc(p), 'utf8');
const BO_QUA = process.features?.typescript ? false : 'cần Node đọc được TypeScript (≥ 22.18)';
const dl = BO_QUA ? {} : await import(goc('src/utils/duLieuTroLy.ts').href);
const mua = BO_QUA ? {} : await import(goc('src/utils/duBaoMua.ts').href);

const DIEM = {
  id: 7, ten: 'Ngã tư Chánh Lộc', moTa: 'Giao cắt đông xe', lat: 11.02, lng: 106.65, soVu: 5, soTuVong: 1, soBiThuong: 3,
  kyThongKe: 'Năm 2025', mucDo: 'cao', khuyenCao: 'Giảm tốc', diaBan: 'Chánh Lộc', loai: 'tai_nan', dangNgap: false, ngapLuc: null,
};
const NGAP = { ...DIEM, id: 8, ten: 'Đường Huỳnh Văn Lũy', loai: 'ngap', dangNgap: true, ngapLuc: '2026-12-04T08:10:00.000Z', soVu: 0, soTuVong: 0, soBiThuong: 0 };

test('locDiemDen: chỉ giữ ô chatbox đọc; mục lạ bị bỏ hẳn', { skip: BO_QUA }, () => {
  const kq = dl.locDiemDen([DIEM, NGAP]);
  assert.deepEqual(Object.keys(kq[0]).sort(), ['dangNgap', 'diaBan', 'kyThongKe', 'loai', 'ngapLuc', 'soBiThuong', 'soTuVong', 'soVu', 'ten']);
  assert.equal(kq.length, 2);
  assert.equal(kq[1].ngapLuc, NGAP.ngapLuc);
  for (const xau of [null, 'x', {}, 42]) assert.equal(dl.locDiemDen(xau), null, JSON.stringify(xau));
  const SAI = [
    { ...DIEM, ten: 42 }, { ...DIEM, ten: '' }, { ...DIEM, ten: '   ' }, { ...DIEM, ten: 'Ngã tư ‮ĐỘC' }, { ...DIEM, ten: 'a\u0000b' },
    { ...DIEM, ten: 'x'.repeat(201) }, { ...DIEM, soVu: -1 }, { ...DIEM, soTuVong: 1.5 }, { ...DIEM, soBiThuong: '3' },
    { ...DIEM, loai: 'khac' }, { ...DIEM, dangNgap: 'true' }, null, 'x', [DIEM],
  ];
  for (const m of SAI) assert.deepEqual(dl.locDiemDen([m]), [], JSON.stringify(m));
  /* Giờ ngập lạ, hoặc không đang ngập: không giữ giờ */
  assert.equal(dl.locDiemDen([{ ...NGAP, ngapLuc: 'hôm qua' }])[0].ngapLuc, null);
  assert.equal(dl.locDiemDen([{ ...NGAP, dangNgap: false }])[0].ngapLuc, null);
  /* Xuống dòng trong tên gộp thành dấu cách */
  assert.equal(dl.locDiemDen([{ ...DIEM, ten: 'Ngã tư\nChánh Lộc' }])[0].ten, 'Ngã tư Chánh Lộc');
  assert.ok(dl.locDiemDen(Array.from({ length: 500 }, () => DIEM)).length <= 50, 'máy chủ lỗi trả cả nghìn dòng cũng không giữ hết');
});

test('locBanDo: không giữ ngưỡng che số, số theo nhóm việc, toạ độ; 0 tin và chưa đủ dữ liệu đều không có số', { skip: BO_QUA }, () => {
  const tho = {
    ngay: 30, nguongChe: 3,
    diaBan: [
      { id: 1, ten: 'Chánh Lộc', lat: 11, lng: 106, duLieuIt: false, tong: 12, nhom: { to_giac: 1, khieu_nai: 2, phan_anh: 8, de_xuat: 1 } },
      { id: 2, ten: 'Bình Hiệp', lat: 11, lng: 106, duLieuIt: true, tong: null, nhom: null },
      { id: 3, ten: 'Bình Đức', lat: 11, lng: 106, duLieuIt: false, tong: 0, nhom: { to_giac: 0, khieu_nai: 0, phan_anh: 0, de_xuat: 0 } },
      { id: 4, ten: 'Định Hoà', duLieuIt: true, tong: 2, nhom: { to_giac: 2, khieu_nai: 0, phan_anh: 0, de_xuat: 0 } },
    ],
  };
  const kq = dl.locBanDo(tho);
  assert.deepEqual(kq, { ngay: 30, diaBan: [{ ten: 'Chánh Lộc', tong: 12 }, { ten: 'Bình Hiệp', tong: null }, { ten: 'Bình Đức', tong: null }, { ten: 'Định Hoà', tong: null }] });
  assert.doesNotMatch(JSON.stringify(kq), /nguong|nhom|to_giac|lat|lng/);
  for (const xau of [null, [], { ngay: 30 }, { ngay: -1, diaBan: [] }, { ngay: 'x', diaBan: [] }]) assert.equal(dl.locBanDo(xau), null, JSON.stringify(xau));
  assert.deepEqual(dl.locBanDo({ ngay: 30, diaBan: [{ ten: 5, tong: 3 }, { ten: 'A', tong: -3 }, { ten: 'B', tong: 2.5 }, null] }).diaBan, []);
});

test('locTinTuc: tiêu đề, ngày, loại — không giữ đường dẫn nguồn, tóm tắt, ảnh; mới nhất trước', { skip: BO_QUA }, () => {
  const tin = (o) => ({ id: '1', title: 'Tin A', summary: 'Tóm tắt', thumbnail: 'https://x/a.png', publishedAt: '2026-12-01T01:00:00.000Z', tag: 'an_ninh', externalUrl: 'https://lua-dao.vn', source: 'X', viewCount: 9, ...o });
  const kq = dl.locTinTuc([tin({}), tin({ title: 'Tin B', publishedAt: '2026-12-03T01:00:00.000Z', tag: 'canh_giac' })]);
  assert.deepEqual(kq.map((t) => t.tieuDe), ['Tin B', 'Tin A']);
  assert.deepEqual(Object.keys(kq[0]).sort(), ['loai', 'luc', 'tieuDe']);
  assert.doesNotMatch(JSON.stringify(kq), /lua-dao|Tóm tắt|png/);
  for (const m of [tin({ tag: 'quang_cao' }), tin({ title: '' }), tin({ title: 3 }), tin({ publishedAt: 'x' }), tin({ title: 'a‮b' }), null]) {
    assert.deepEqual(dl.locTinTuc([m]), [], JSON.stringify(m));
  }
  assert.equal(dl.locTinTuc('x'), null);
  assert.ok(dl.locTinTuc(Array.from({ length: 100 }, (_, i) => tin({ id: String(i) }))).length <= 20);
});

test('locThongKe: đủ bốn số nguyên không âm, không thì bỏ cả khối', { skip: BO_QUA }, () => {
  const tk = { tongYKien: 10, yKienDaXuLy: 8, luotTruyCap: 99, khachHomNay: 3, ngayHoatDong: 4 };
  assert.deepEqual(dl.locThongKe(tk), { tongYKien: 10, yKienDaXuLy: 8, luotTruyCap: 99, ngayHoatDong: 4 });
  for (const xau of [null, [], { ...tk, tongYKien: -1 }, { ...tk, luotTruyCap: 1.5 }, { ...tk, ngayHoatDong: '4' }, { tongYKien: 1 }]) {
    assert.equal(dl.locThongKe(xau), null, JSON.stringify(xau));
  }
});

test('locDuBao: chỉ nhận dự báo có dữ liệu, qua đúng bộ kiểm trang Điểm đen đang dùng', { skip: BO_QUA }, () => {
  for (const tt of ['khong_co_du_lieu', 'chua_cau_hinh', 'tat', 'cau_hinh_sai']) assert.equal(dl.locDuBao({ trangThai: tt }), null, tt);
  assert.equal(dl.locDuBao({ trangThai: 'co_du_lieu', muc: 7 }), null);
  const tho = { trangThai: 'co_du_lieu', muc: 2, mua24h: 60, mua12hLonNhat: 30, mua3hLonNhat: 20, capNhatLuc: '2026-12-04T03:20:00.000Z', dinhMua: { tu: '2026-12-04T07:00:00.000Z', den: '2026-12-04T10:00:00.000Z' }, duongNguyCo: [{ id: 1, ten: 'Đường A', nguong: 30 }] };
  assert.deepEqual(dl.locDuBao(tho), mua.chuanDuBao(tho));
});

test('xayDuLieuTroLy: giờ Việt Nam bằng hàm của trang Điểm đen; tách đường ngập / điểm tai nạn; cấp bậc có bản tiếng Anh', { skip: BO_QUA }, () => {
  const bayGio = new Date('2026-12-04T05:00:00.000Z');          // 12:00 giờ Việt Nam
  const luc = bayGio.getTime() - 60_000;
  const duBao = mua.chuanDuBao({
    trangThai: 'co_du_lieu', muc: 2, mua24h: 60, mua12hLonNhat: 30, mua3hLonNhat: 20, capNhatLuc: '2026-12-04T03:20:00.000Z',
    dinhMua: { tu: '2026-12-04T07:00:00.000Z', den: '2026-12-04T10:00:00.000Z' }, cu: true,
    duongNguyCo: [{ id: 1, ten: 'Đường A', nguong: 30, khung: { tu: '2026-12-04T07:00:00.000Z', den: '2026-12-04T09:00:00.000Z' } }, { id: 2, ten: 'Đường ‮B', nguong: null }],
  });
  const kq = dl.xayDuLieuTroLy({
    duBao: { gt: duBao, luc },
    diemDen: { gt: dl.locDiemDen([DIEM, NGAP]), luc },
    banDo: { gt: { ngay: 30, diaBan: [{ ten: 'Chánh Lộc', tong: 12 }] }, luc },
    tinTuc: { gt: dl.locTinTuc([{ title: 'Tin B', publishedAt: '2026-12-03T18:30:00.000Z', tag: 'canh_giac' }]), luc },
    thongKe: { gt: { tongYKien: 1, yKienDaXuLy: 1, luotTruyCap: 1, ngayHoatDong: 1 }, luc },
    canhSat: [{ khuPho: 'Chánh Lộc', hoTen: 'Nguyễn Văn An', capBac: 'Đại úy', soDienThoai: '0909 111 222' }],
  }, bayGio);
  assert.deepEqual(kq.duBao, {
    muc: 2, cu: true,
    capNhat: mua.gioCapNhat('2026-12-04T03:20:00.000Z', bayGio),
    dinhMua: mua.khoangGio('2026-12-04T07:00:00.000Z', '2026-12-04T10:00:00.000Z', bayGio),
    duongNguyCo: [{ ten: 'Đường A', khung: mua.khoangGio('2026-12-04T07:00:00.000Z', '2026-12-04T09:00:00.000Z', bayGio) }],
  });
  assert.deepEqual(kq.duongNgap, [{ ten: 'Đường Huỳnh Văn Lũy', diaBan: 'Chánh Lộc', dangNgap: true, tuLuc: mua.gioCapNhat(NGAP.ngapLuc, bayGio) }]);
  assert.deepEqual(kq.diemDen, [{ ten: 'Ngã tư Chánh Lộc', diaBan: 'Chánh Lộc', soVu: 5, soTuVong: 1, soBiThuong: 3, kyThongKe: 'Năm 2025' }]);
  assert.deepEqual(kq.tinTuc, [{ tieuDe: 'Tin B', ngay: '04/12/2026', loai: 'canh_giac' }], '18:30 UTC ngày 3 là 01:30 ngày 4 giờ Việt Nam');
  assert.deepEqual(kq.canhSat, [{ khuPho: 'Chánh Lộc', hoTen: 'Nguyễn Văn An', capBac: 'Đại úy', capBacEn: 'Captain', soDienThoai: '0909 111 222' }]);
  assert.deepEqual(Object.keys(kq).sort(), ['banDo', 'canhSat', 'diemDen', 'duBao', 'duongNgap', 'thongKe', 'tinTuc']);
});

test('xayDuLieuTroLy: nguồn nạp quá lâu, dự báo lấy quá lâu thì bỏ — không đọc "đang ngập" của mấy tiếng trước', { skip: BO_QUA }, () => {
  const bayGio = new Date('2026-12-04T05:00:00.000Z');
  const cu = bayGio.getTime() - dl.HAN_DU_LIEU_MS - 1;
  const duBao = mua.chuanDuBao({ trangThai: 'co_du_lieu', muc: 1, mua24h: 20, mua12hLonNhat: 10, mua3hLonNhat: 5, capNhatLuc: '2026-12-04T04:50:00.000Z' });
  const kq = dl.xayDuLieuTroLy({ duBao: { gt: duBao, luc: cu }, diemDen: { gt: dl.locDiemDen([NGAP]), luc: cu } }, bayGio);
  assert.equal(kq.duBao, undefined);
  assert.equal(kq.duongNgap, undefined);
  const duBaoCu = mua.chuanDuBao({ trangThai: 'co_du_lieu', muc: 3, mua24h: 120, mua12hLonNhat: 60, mua3hLonNhat: 30, capNhatLuc: '2026-12-03T10:00:00.000Z' });
  assert.equal(dl.xayDuLieuTroLy({ duBao: { gt: duBaoCu, luc: bayGio.getTime() } }, bayGio).duBao, undefined, 'dự báo lấy từ 19 tiếng trước không còn là "24 giờ tới"');
  assert.deepEqual(dl.xayDuLieuTroLy({}, bayGio), {});
});

test('service chỉ gọi GET cố định, có hạn chờ, nguồn hỏng không kéo nguồn khác — câu hỏi không rời trình duyệt', async () => {
  const ma = await doc('src/services/duLieuTroLyService.ts');
  const duong = [...ma.matchAll(/apiFetch<[^>]+>\(\s*([^,)]+)/g)].map((m) => m[1].trim());
  const nguon = [...ma.matchAll(/^\s*\['(\/api\/[^']+)'/gm)].map((m) => m[1]);
  assert.deepEqual(nguon.sort(), ['/api/ban-do?ngay=30', '/api/diem-den', '/api/diem-den/du-bao-mua', '/api/news?limit=10', '/api/thong-ke']);
  assert.ok(duong.length >= 1 && duong.every((d) => /^[a-zA-Z]+$/.test(d)), `apiFetch phải nhận đường dẫn từ bảng nguồn cố định: ${duong}`);
  assert.doesNotMatch(ma, /`\/api\//, 'không ghép đường dẫn bằng chuỗi mẫu');
  assert.doesNotMatch(ma, /cauHoi|noiDung|method:\s*'(POST|PUT|PATCH|DELETE)'/, 'service dữ liệu không được biết câu hỏi, không gửi gì lên');
  assert.match(ma, /hanCho\(\d+\)/);
  assert.match(ma, /\.catch\(/);
  assert.match(ma, /napDanhBaCanhSat\(\)/, 'danh bạ CSKV dùng chung service của trang Giới thiệu (P151)');
});

test('aiService: tri thức nhận hàm lấy dữ liệu; service dữ liệu nạp động; câu hỏi chỉ đi vào troLy.hoi', async () => {
  const ma = await doc('src/services/aiService.ts');
  assert.match(ma, /taoTriThuc\(donViChoTroLy\(\),\s*[\w.]*layDuLieuTroLy\)/);
  assert.match(ma, /import\(\s*'\.\/duLieuTroLyService'\s*\)/);
  assert.doesNotMatch(ma, /^\s*import\s+(?!type\b)[^;]*from\s+'\.\/duLieuTroLyService'/m, 'nhập tĩnh làm nặng lần mở trang đầu');
  const ham = ma.match(/export async function getChatReply\([^)]*\)[^{]*\{([\s\S]*?)\n\}/);
  assert.ok(ham, 'không tìm thấy getChatReply');
  const dungCau = [...ham[1].matchAll(/([\w.]+)\([^()]*\bcauHoi\b/g)].map((m) => m[1]);
  assert.deepEqual(dungCau, ['troLy.hoi'], 'câu hỏi chỉ được đưa vào bộ máy chạy trên máy');
});
