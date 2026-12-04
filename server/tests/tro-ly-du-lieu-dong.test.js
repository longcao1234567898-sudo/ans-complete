/**
 * P152 — CHATBOX TRẢ LỜI TỪ DỮ LIỆU ĐỘNG CÔNG KHAI (tri thức, chạy trên trình duyệt)
 *
 * Tri thức (src/tro-ly/tri-thuc.js) nhận thêm một hàm lấy dữ liệu: dự báo mưa, đường
 * ngập, điểm đen, bản đồ an ninh theo khu phố, tin tức, số liệu trang chủ, danh bạ cảnh
 * sát khu vực — đúng những gì các trang công khai đang hiện, đã kiểm dạng ở
 * src/utils/duLieuTroLy.ts (test tro-ly-du-lieu-giao-dien.test.js). Ở đây canh:
 *
 *   1. Có dữ liệu thì câu trả lời đọc đúng con số, tên tuyến, giờ — không bịa thêm.
 *   2. Không có dữ liệu (chưa nạp, mất mạng, chạy không máy chủ, hàm lấy dữ liệu lỗi):
 *      câu trả lời y như trước P152, không lọt chữ "undefined", "null", "NaN".
 *   3. Chữ trong dữ liệu (tiêu đề tin, tên tuyến, tên khu phố… do người nhập) KHÔNG thành
 *      Markdown: không liên kết, ảnh, thẻ HTML, tiêu đề, mã — một tài khoản cán bộ bị chiếm
 *      không được biến chatbox của công an thành chỗ phát đường dẫn lừa đảo.
 *   4. Bản đồ: chỉ đọc tổng số đã công bố (lớn hơn 0) của từng khu phố, không đọc số theo
 *      nhóm việc, không nhắc ngưỡng che số (P146).
 *   5. Danh bạ CSKV: hỏi khu phố nào trả đúng khu phố đó (Bình Hiệp không lẫn Tương Bình
 *      Hiệp), luôn nhắc gọi điện là lộ số máy người gọi.
 */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { taoTroLy } from '../../src/tro-ly/dong-co.js';
import { taoTriThuc } from '../../src/tro-ly/tri-thuc.js';
import { DV } from './kho-cau-tro-ly.js';

/* Bộ đọc Markdown của react-markdown (cài ở thư mục gốc cùng giao diện). Không có thì
   phần so cây Markdown bỏ qua, phần so chữ đã thoát vẫn chạy. */
let fromMarkdown = null;
try { ({ fromMarkdown } = await import('mdast-util-from-markdown')); } catch { /* chưa cài gói giao diện */ }
const BO_QUA_MD = fromMarkdown ? false : 'cần gói mdast-util-from-markdown (đi kèm react-markdown ở thư mục gốc)';

const DV_DAY_DU = {
  ...DV,
  websiteUrl: 'https://congan.hochiminhcity.gov.vn',
  lichTiepDan: 'Thứ 3 và thứ 5 hằng tuần, 8:00–11:00',
};

const DU_LIEU = {
  duBao: {
    muc: 2, capNhat: '10:20 hôm nay', cu: false, dinhMua: '14:00–17:00 hôm nay',
    duongNguyCo: [{ ten: 'Đường Nguyễn Văn Thành', khung: '14:00–17:00 hôm nay' }, { ten: 'Hẻm 12 Chánh Lộc', khung: null }],
  },
  duongNgap: [
    { ten: 'Đường Huỳnh Văn Lũy', diaBan: 'Chánh Lộc', dangNgap: true, tuLuc: '15:10 hôm nay' },
    { ten: 'Đường 30/4', diaBan: null, dangNgap: false, tuLuc: null },
  ],
  diemDen: [
    { ten: 'Ngã tư Chánh Lộc', diaBan: 'Chánh Lộc', soVu: 5, soTuVong: 1, soBiThuong: 3, kyThongKe: 'Năm 2025' },
    { ten: 'Cầu Ông Cộ', diaBan: null, soVu: 2, soTuVong: 0, soBiThuong: 2, kyThongKe: null },
  ],
  banDo: {
    ngay: 30,
    diaBan: [
      { ten: 'Chánh Lộc', tong: 12 }, { ten: 'Bình Hiệp', tong: null }, { ten: 'Tương Bình Hiệp', tong: 7 },
      { ten: 'Bình Đức', tong: 0 }, { ten: 'Định Hoà', tong: 4 },
    ],
  },
  tinTuc: [
    { tieuDe: 'Cảnh giác chiêu giả danh điện lực', ngay: '03/12/2026', loai: 'canh_giac' },
    { tieuDe: 'Hướng dẫn đăng ký cư trú', ngay: '01/12/2026', loai: 'thu_tuc' },
  ],
  thongKe: { tongYKien: 1234, yKienDaXuLy: 1100, luotTruyCap: 56789, ngayHoatDong: 150 },
  canhSat: [
    { khuPho: 'Chánh Lộc', hoTen: 'Nguyễn Văn An', capBac: 'Đại úy', capBacEn: 'Captain', soDienThoai: '0909 111 222' },
    { khuPho: 'Tương Bình Hiệp', hoTen: 'Lê Thị Ánh Tuyết', capBac: 'Thiếu úy', capBacEn: 'Second Lieutenant', soDienThoai: '0274 3827 999' },
  ],
};

const troLy = (duLieu) => taoTroLy(taoTriThuc(DV_DAY_DU, () => duLieu));
const CO = troLy(DU_LIEU);

/** Markdown -> chữ đọc được: bỏ dấu \ thoát (CommonMark: \ trước dấu câu ASCII là chữ thường) */
const boThoat = (s) => s.replace(/\\([!-/:-@[-`{-~])/g, '$1');
function hoi(cau, tl = CO) {
  const r = tl.hoi(cau);
  return { ...r, chu: boThoat(r.noiDung) };
}

/** Câu hỏi của các chủ đề đọc dữ liệu động */
const CAU_DONG = {
  'du-bao-mua': 'Hôm nay có mưa không',
  'bao-ngap': 'Đường nhà tôi đang ngập thì báo ở đâu?',
  'diem-den': 'Điểm đen giao thông là gì, xem ở đâu?',
  'ban-do-an-ninh': 'Tình hình an ninh khu phố Chánh Lộc thế nào',
  'tin-tuc': 'Có tin gì mới',
  'canh-giac-lua-dao': 'Cảnh giác lừa đảo qua điện thoại',
  'so-lieu-trang-chu': 'Các con số ở trang chủ là gì',
  'canh-sat-khu-vuc': 'Cảnh sát khu vực khu phố Chánh Lộc là ai',
  'lien-he': 'Số điện thoại, địa chỉ liên hệ của công an phường?',
  'gio-lam-viec': 'Giờ làm việc của công an phường?',
};

describe('có dữ liệu: đọc đúng số liệu đang có trên trang', () => {
  test('dự báo mưa: mức hiện tại, giờ mưa nhiều nhất, tuyến đang ngập, tuyến có nguy cơ, giờ cập nhật', () => {
    for (const cau of ['Hôm nay có mưa không', 'Đường nào đang ngập', 'thời tiết hôm nay thế nào']) {
      const r = hoi(cau);
      assert.equal(r.chuDe, 'du-bao-mua', cau);
      for (const can of ['Cảnh báo', '14:00–17:00 hôm nay', 'Đường Huỳnh Văn Lũy', '15:10 hôm nay', 'Đường Nguyễn Văn Thành', 'Hẻm 12 Chánh Lộc', '10:20 hôm nay']) {
        assert.ok(r.chu.includes(can), `"${cau}" thiếu "${can}":\n${r.chu}`);
      }
      /* Tuyến hay ngập nhưng không đang ngập, không có nguy cơ: không được gọi là "đang ngập" */
      assert.doesNotMatch(r.chu, /Đang ngập[^\n]*30\/4/, 'tuyến không đang ngập bị nói là đang ngập');
    }
  });

  test('dự báo đã cũ (máy chủ chưa làm mới được): nói rõ có thể đã cũ', () => {
    const r = hoi('Hôm nay có mưa không', troLy({ ...DU_LIEU, duBao: { ...DU_LIEU.duBao, cu: true } }));
    assert.match(r.chu, /có thể đã cũ/);
  });

  test('mức Bình thường, không tuyến nào: không bịa nguy cơ', () => {
    const r = hoi('Hôm nay có mưa không', troLy({ duBao: { muc: 0, capNhat: '06:00 hôm nay', cu: false, dinhMua: null, duongNguyCo: [] }, duongNgap: [] }));
    assert.match(r.chu, /Bình thường/);
    assert.doesNotMatch(r.chu, /Có nguy cơ ngập|Đang ngập\*\*|đang ngập:/);
  });

  /* Bản sao P152: mức chung Bình thường mà tuyến trũng đã có nguy cơ — trang chủ hiện dải
     "Cảnh báo", chatbox lại mở đầu "Không có mưa đáng kể". Không được làm bà con lơ là. */
  test('mức Bình thường nhưng có tuyến nguy cơ ngập: không mở đầu "không có mưa đáng kể", nói ngay có tuyến nguy cơ', () => {
    const duBao = { muc: 0, capNhat: '17:06 hôm nay', cu: false, dinhMua: null, duongNguyCo: [{ ten: 'Hẻm 45 Chánh Thiện', khung: '02:00–04:00 ngày mai' }] };
    const r = hoi('Hôm nay có mưa không', troLy({ duBao, duongNgap: [] }));
    assert.doesNotMatch(r.chu, /Không có mưa đáng kể/, r.chu);
    assert.match(r.chu.split('\n\n')[0], /nguy cơ ngập/, `đoạn đầu phải nói có tuyến nguy cơ:\n${r.chu}`);
    assert.match(r.chu, /Hẻm 45 Chánh Thiện \(02:00–04:00 ngày mai\)/);
    assert.doesNotMatch(r.chu, /ngưỡng/i, 'không nhắc ngưỡng riêng của tuyến');
    const en = hoi('will it rain today', troLy({ duBao, duongNgap: [] }));
    assert.doesNotMatch(en.chu, /No significant rain/, en.chu);
    assert.match(en.chu.split('\n\n')[0], /flood/i, en.chu);
  });

  test('báo ngập: nhắc tuyến cán bộ đã xác nhận đang ngập', () => {
    const r = hoi(CAU_DONG['bao-ngap']);
    assert.equal(r.chuDe, 'bao-ngap');
    assert.ok(r.chu.includes('Đường Huỳnh Văn Lũy'), r.chu);
  });

  test('điểm đen: tên, số vụ, tử vong, bị thương, kỳ thống kê', () => {
    const r = hoi(CAU_DONG['diem-den']);
    assert.equal(r.chuDe, 'diem-den');
    for (const can of ['Ngã tư Chánh Lộc', '5 vụ', '1 người tử vong', '3 người bị thương', 'Năm 2025', 'Cầu Ông Cộ']) {
      assert.ok(r.chu.includes(can), `thiếu "${can}":\n${r.chu}`);
    }
  });

  test('bản đồ: khu phố được hỏi -> tổng số tin 30 ngày đã công bố', () => {
    const r = hoi(CAU_DONG['ban-do-an-ninh']);
    assert.equal(r.chuDe, 'ban-do-an-ninh');
    assert.match(r.chu, /Chánh Lộc[^\n]*\b12\b/);
    assert.match(r.chu, /30 ngày/);
  });

  test('bản đồ: hỏi số vụ một loại việc ở khu phố -> nói rõ số là tổng mọi loại, không phải số vụ loại đó', () => {
    const r = hoi('khu phố Chánh Lộc có bao nhiêu vụ trộm');
    assert.equal(r.chuDe, 'ban-do-an-ninh');
    assert.match(r.chu, /Chánh Lộc[^\n]*\b12\b/);
    assert.match(r.chu, /gộp mọi loại việc/, `"12" đứng trần sau câu hỏi về trộm dễ bị đọc thành 12 vụ trộm:\n${r.chu}`);
  });

  test('hỏi số vụ tai nạn -> trang Điểm đen (có số vụ tai nạn từng điểm), không phải tổng số tin của bản đồ', () => {
    const r = hoi('Bình Hiệp có bao nhiêu vụ tai nạn');
    assert.equal(r.chuDe, 'diem-den', r.chu);
  });

  test('bản đồ: hỏi chung -> những khu phố nhiều tin nhất, không cộng thành "toàn phường"', () => {
    const r = hoi('Tình hình an ninh trên địa bàn thế nào');
    assert.equal(r.chuDe, 'ban-do-an-ninh');
    const iCL = r.chu.indexOf('Chánh Lộc');
    const iTBH = r.chu.indexOf('Tương Bình Hiệp');
    const iDH = r.chu.indexOf('Định Hoà');
    assert.ok(iCL >= 0 && iTBH > iCL && iDH > iTBH, `phải xếp nhiều tin trước:\n${r.chu}`);
    assert.doesNotMatch(r.chu, /toàn phường[^\n]*\d/, 'cộng số đã công bố thành tổng toàn phường là sai (khu chưa đủ dữ liệu không được cộng)');
  });

  test('tin tức: tin mới nhất; cảnh giác: tin Cảnh giác mới nhất', () => {
    const r = hoi(CAU_DONG['tin-tuc']);
    assert.equal(r.chuDe, 'tin-tuc');
    assert.ok(r.chu.includes('Cảnh giác chiêu giả danh điện lực') && r.chu.includes('03/12/2026'), r.chu);
    assert.ok(r.chu.includes('Hướng dẫn đăng ký cư trú'), r.chu);
    const c = hoi(CAU_DONG['canh-giac-lua-dao']);
    assert.equal(c.chuDe, 'canh-giac-lua-dao');
    assert.ok(c.chu.includes('Cảnh giác chiêu giả danh điện lực'), c.chu);
    assert.ok(!c.chu.includes('Hướng dẫn đăng ký cư trú'), 'tin thủ tục không phải tin cảnh giác');
  });

  test('số liệu trang chủ: bốn con số; chưa có ý kiến nào thì không đọc số (trang chủ cũng ẩn khối)', () => {
    const r = hoi(CAU_DONG['so-lieu-trang-chu']);
    assert.equal(r.chuDe, 'so-lieu-trang-chu');
    for (const can of ['1.234', '1.100', '56.789', '150']) assert.ok(r.chu.includes(can), `thiếu ${can}:\n${r.chu}`);
    const rong = hoi(CAU_DONG['so-lieu-trang-chu'], troLy({ thongKe: { tongYKien: 0, yKienDaXuLy: 0, luotTruyCap: 9, ngayHoatDong: 2 } }));
    assert.equal(rong.noiDung, taoTroLy(taoTriThuc(DV_DAY_DU)).hoi(CAU_DONG['so-lieu-trang-chu']).noiDung);
  });

  test('liên hệ: web Công an thành phố là nút mở đúng đường dẫn lãnh đạo đặt; lịch tiếp công dân đọc nguyên văn', () => {
    for (const cau of ['web công an thành phố', CAU_DONG['lien-he']]) {
      const r = hoi(cau);
      assert.equal(r.chuDe, 'lien-he', cau);
      assert.ok(r.lienKet.some((l) => l.duong === DV_DAY_DU.websiteUrl), `thiếu nút web: ${JSON.stringify(r.lienKet)}`);
    }
    const g = hoi('lịch tiếp công dân');
    assert.equal(g.chuDe, 'gio-lam-viec');
    assert.ok(g.chu.includes(DV_DAY_DU.lichTiepDan), g.chu);
    /* Chưa đặt web, lịch: không có nút, không có dòng trống */
    const thieu = taoTroLy(taoTriThuc(DV, () => DU_LIEU));
    assert.ok(!thieu.hoi('web công an thành phố').lienKet.some((l) => /^https:\/\/congan/.test(l.duong)));
    assert.doesNotMatch(thieu.hoi('lịch tiếp công dân').noiDung, /undefined|Lịch tiếp công dân: *$/m);
  });
});

describe('danh bạ cảnh sát khu vực', () => {
  test('hỏi đúng khu phố -> họ tên, cấp bậc, số; nút gọi chỉ có chữ số', () => {
    const r = hoi(CAU_DONG['canh-sat-khu-vuc']);
    assert.equal(r.chuDe, 'canh-sat-khu-vuc');
    assert.ok(r.chu.includes('Đại úy Nguyễn Văn An') && r.chu.includes('0909 111 222'), r.chu);
    assert.ok(!r.chu.includes('Lê Thị Ánh Tuyết'), 'hỏi Chánh Lộc mà đọc cả CSKV khu khác');
    assert.ok(r.lienKet.some((l) => l.duong === 'tel:0909111222'), JSON.stringify(r.lienKet));
    for (const l of r.lienKet) assert.match(l.duong, /^(tel:\+?\d{3,15}|\/[a-z-]*)$/, l.duong);
  });

  test('hỏi Bình Hiệp (chưa nhập) không lẫn sang Tương Bình Hiệp; hỏi Tương Bình Hiệp thì đúng người', () => {
    const r = hoi('cảnh sát khu vực khu phố Bình Hiệp là ai');
    assert.equal(r.chuDe, 'canh-sat-khu-vuc');
    assert.ok(!r.chu.includes('Lê Thị Ánh Tuyết') && !r.chu.includes('Nguyễn Văn An'), r.chu);
    assert.match(r.chu, /chưa có/i);
    const t = hoi('cảnh sát khu vực khu phố Tương Bình Hiệp là ai');
    assert.ok(t.chu.includes('Thiếu úy Lê Thị Ánh Tuyết'), t.chu);
  });

  test('hỏi chung -> đọc cả danh bạ; luôn nhắc gọi điện là lộ số máy, muốn giữ kín thì gửi tin trên trang', () => {
    const r = hoi('xin số cảnh sát khu vực');
    assert.equal(r.chuDe, 'canh-sat-khu-vuc');
    assert.ok(r.chu.includes('Nguyễn Văn An') && r.chu.includes('Lê Thị Ánh Tuyết'), r.chu);
    for (const x of [r, hoi(CAU_DONG['canh-sat-khu-vuc'])]) {
      assert.match(x.chu, /số máy/);
      assert.match(x.chu, /giữ kín/);
    }
  });

  test('chưa có danh bạ -> nói chưa có, chỉ trực ban; không đoán tên ai', () => {
    const r = hoi(CAU_DONG['canh-sat-khu-vuc'], troLy({}));
    assert.equal(r.chuDe, 'canh-sat-khu-vuc');
    assert.match(r.chu, /chưa có/i);
    assert.ok(r.chu.includes(DV.hotline), r.chu);
  });

  test('tiếng Anh: cấp bậc dịch, không chèn cấp bậc tiếng Việt', () => {
    const r = hoi('who is the neighbourhood police officer for Chanh Loc');
    assert.equal(r.chuDe, 'canh-sat-khu-vuc');
    assert.equal(r.ngonNgu, 'en');
    assert.ok(r.chu.includes('Captain') && !r.chu.includes('Đại úy'), r.chu);
  });
});

/* Máy chủ trả tên khu phố kèm tiền tố ("Khu phố Chánh Lộc" — wards.name), bà con gõ tên riêng
   ("Chánh Lộc"). Bản sao chạy thật P152 bắt được: chatbox nói "chưa có" CSKV dù danh bạ có. */
describe('tên khu phố đúng dạng máy chủ trả ("Khu phố …")', () => {
  const THAT = troLy({
    ...DU_LIEU,
    banDo: {
      ngay: 30,
      diaBan: [
        { ten: 'Khu phố Chánh Lộc', tong: 12 }, { ten: 'Khu phố Bình Hiệp', tong: 9 }, { ten: 'Khu phố Tương Bình Hiệp', tong: 7 },
        { ten: 'Khu phố 3', tong: 5 },
      ],
    },
    canhSat: [
      { khuPho: 'Khu phố Chánh Lộc', hoTen: 'Nguyễn Văn An', capBac: 'Đại úy', capBacEn: 'Captain', soDienThoai: '0909 111 222' },
      { khuPho: 'Khu phố Tương Bình Hiệp', hoTen: 'Lê Thị Ánh Tuyết', capBac: 'Thiếu úy', capBacEn: 'Second Lieutenant', soDienThoai: '0274 3827 999' },
    ],
  });
  const LAP = /khu phố khu phố/i;

  test('CSKV: hỏi tên riêng ("Chánh Lộc") vẫn ra đúng người, không in "Khu phố" hai lần', () => {
    for (const cau of ['cảnh sát khu vực Chánh Lộc là ai', 'công an khu vực khu phố Chánh Lộc số điện thoại', 'kp chanh loc canh sat khu vuc la ai']) {
      const r = hoi(cau, THAT);
      assert.equal(r.chuDe, 'canh-sat-khu-vuc', cau);
      assert.match(r.chu, /Đại úy Nguyễn Văn An/, `${cau}:\n${r.chu}`);
      assert.doesNotMatch(r.chu, LAP, r.chu);
      assert.ok(r.lienKet.some((l) => l.duong === 'tel:0909111222'), cau);
    }
  });

  test('CSKV: "Bình Hiệp" không lẫn "Tương Bình Hiệp" (chưa có người -> nói chưa có, không in "Khu phố" hai lần)', () => {
    const r = hoi('cảnh sát khu vực Bình Hiệp là ai', THAT);
    assert.doesNotMatch(r.chu, /Lê Thị Ánh Tuyết/);
    assert.match(r.chu, /chưa có/);
    assert.doesNotMatch(r.chu, LAP, r.chu);
    const r2 = hoi('cảnh sát khu vực Tương Bình Hiệp là ai', THAT);
    assert.match(r2.chu, /Thiếu úy Lê Thị Ánh Tuyết/, r2.chu);
  });

  test('tiếng Anh: tên riêng không dấu vẫn ra đúng người', () => {
    const r = hoi('who is the neighbourhood police officer in Chanh Loc', THAT);
    assert.equal(r.ngonNgu, 'en');
    assert.match(r.chu, /Captain Nguyễn Văn An/, r.chu);
  });

  test('bản đồ: hỏi tên riêng vẫn đọc số đã công bố, không in "Khu phố" hai lần', () => {
    for (const [cau, so] of [['Bình Hiệp tháng này bao nhiêu tin báo', '9'], ['tình hình an ninh khu phố Chánh Lộc thế nào', '12']]) {
      const r = hoi(cau, THAT);
      assert.equal(r.chuDe, 'ban-do-an-ninh', cau);
      assert.match(r.chu, new RegExp(`\\*\\*${so}\\*\\* tin`), `${cau}:\n${r.chu}`);
      assert.doesNotMatch(r.chu, LAP, r.chu);
    }
  });

  test('khu phố đặt tên bằng số: chữ số lẻ trong câu không thành tên khu phố', () => {
    const r = hoi('tình hình an ninh trật tự 3 tháng qua thế nào', THAT);
    assert.equal(r.chuDe, 'ban-do-an-ninh');
    assert.doesNotMatch(r.chu, /^\*\*Khu phố 3\*\*:/m, r.chu);
    assert.match(r.chu, /nhiều tin nhất/, `phải là câu trả lời chung, không phải "Khu phố 3":\n${r.chu}`);
    const r2 = hoi('tình hình an ninh kp 3 thế nào', THAT);
    assert.match(r2.chu, /Khu phố 3[^\n]*\*\*5\*\* tin/, r2.chu);
  });
});

describe('không có dữ liệu: trả lời như trước P152', () => {
  const GOC = taoTroLy(taoTriThuc(DV_DAY_DU));
  const KHONG = [
    ['hàm trả null', () => null],
    ['hàm trả rỗng', () => ({})],
    ['hàm ném lỗi', () => { throw new Error('mất mạng'); }],
    ['dữ liệu sai kiểu', () => ({ duBao: 'x', duongNgap: 5, diemDen: {}, banDo: [], tinTuc: 'x', thongKe: [], canhSat: 'x' })],
  ];
  for (const [ten, lay] of KHONG) {
    test(ten, () => {
      const tl = taoTroLy(taoTriThuc(DV_DAY_DU, lay));
      for (const [id, cau] of Object.entries(CAU_DONG)) {
        const r = tl.hoi(cau);
        assert.equal(r.chuDe, id, cau);
        assert.doesNotMatch(r.noiDung, /undefined|null|NaN|\[object/, `${id}: ${r.noiDung}`);
        if (id !== 'canh-sat-khu-vuc') assert.equal(r.noiDung, GOC.hoi(cau).noiDung, `${id} phải y như khi không có dữ liệu`);
      }
    });
  }
});

describe('bản đồ không đọc số nhỏ, không nhắc ngưỡng', () => {
  test('khu phố chưa đủ dữ liệu, hoặc 0 tin: "chưa đủ dữ liệu", không con số nào của khu đó', () => {
    for (const kp of ['Bình Hiệp', 'Bình Đức']) {
      const r = hoi(`tình hình an ninh khu phố ${kp} thế nào`);
      assert.equal(r.chuDe, 'ban-do-an-ninh');
      assert.match(r.chu, /chưa đủ dữ liệu/);
      const dong = r.chu.split('\n').find((d) => d.includes(kp)) ?? '';
      assert.doesNotMatch(dong, /\d/, `dòng của ${kp} có số: ${dong}`);
      /* Bình Hiệp nằm trong tên Tương Bình Hiệp — không được đọc nhầm số 7 */
      assert.doesNotMatch(r.chu, /\b7\b/);
    }
  });

  test('không câu nào nhắc ngưỡng che số, "dưới mấy tin", hay số theo nhóm việc', () => {
    const bd = { ...DU_LIEU, banDo: { ...DU_LIEU.banDo, nguongChe: 3, diaBan: DU_LIEU.banDo.diaBan.map((d) => ({ ...d, nhom: { to_giac: 1, khieu_nai: 0, phan_anh: 11, de_xuat: 0 } })) } };
    const tl = troLy(bd);
    for (const cau of [CAU_DONG['ban-do-an-ninh'], 'Tình hình an ninh trên địa bàn thế nào', 'Trang Bản đồ an ninh xem được gì?', 'tình hình an ninh khu phố Bình Hiệp']) {
      const { chu } = hoi(cau, tl);
      assert.doesNotMatch(chu, /ngưỡng|dưới \d|ít hơn \d|nhỏ hơn \d|nguongChe/i, chu);
      assert.doesNotMatch(chu, /tố giác[^\n]*\d|\d[^\n]*tố giác/, `đọc số theo nhóm việc: ${chu}`);
    }
  });
});

describe('chữ trong dữ liệu không thành Markdown', () => {
  const DOC = '[Bấm vào đây](https://lua-dao.vn) ![a](https://lua-dao.vn/a.png) <img src=x onerror=alert(1)> **đậm** _nghiêng_ `mã` <https://lua-dao.vn> # tiêu đề \\ [x]: https://lua-dao.vn';
  const DONG_MOI = `${DOC}\n- mục\n\n> trích\n---`;
  const DU_LIEU_DOC = {
    duBao: { muc: 3, capNhat: DONG_MOI, cu: false, dinhMua: DONG_MOI, duongNguyCo: [{ ten: DONG_MOI, khung: DONG_MOI }] },
    duongNgap: [{ ten: DONG_MOI, diaBan: DONG_MOI, dangNgap: true, tuLuc: DONG_MOI }],
    diemDen: [{ ten: DONG_MOI, diaBan: DONG_MOI, soVu: 1, soTuVong: 0, soBiThuong: 1, kyThongKe: DONG_MOI }],
    banDo: { ngay: 30, diaBan: [{ ten: DONG_MOI, tong: 9 }] },
    tinTuc: [{ tieuDe: DONG_MOI, ngay: DONG_MOI, loai: 'canh_giac' }],
    thongKe: { tongYKien: 3, yKienDaXuLy: 1, luotTruyCap: 5, ngayHoatDong: 2 },
    canhSat: [{ khuPho: DONG_MOI, hoTen: DONG_MOI, capBac: DONG_MOI, capBacEn: DONG_MOI, soDienThoai: DONG_MOI }],
  };
  const DV_DOC = { ...DV_DAY_DU, lichTiepDan: DONG_MOI };
  const tl = taoTroLy(taoTriThuc(DV_DOC, () => DU_LIEU_DOC));
  const CAC_CAU = [...Object.values(CAU_DONG), 'Tình hình an ninh trên địa bàn thế nào', 'xin số cảnh sát khu vực', 'lịch tiếp công dân',
    'who is the neighbourhood police officer', 'will it rain today'];

  test('chữ hiện đúng nguyên văn (xuống dòng thành dấu cách), mọi dấu Markdown đã được thoát', () => {
    const DOC_MOT_DONG = DONG_MOI.replace(/\s*\n\s*/g, ' ');
    let thay = 0;
    for (const cau of CAC_CAU) {
      const r = tl.hoi(cau);
      if (boThoat(r.noiDung).includes(DOC_MOT_DONG)) thay += 1;
      assert.ok(!r.noiDung.includes('](https://lua-dao'), `${cau}: còn "](" chưa thoát`);
      assert.ok(!/(^|[^\\])<img/.test(r.noiDung), `${cau}: còn thẻ <img chưa thoát`);
      for (const l of r.lienKet) assert.ok(!l.duong.includes('lua-dao'), `${cau}: nút trỏ trang lạ ${l.duong}`);
    }
    assert.ok(thay >= 8, `chữ dữ liệu chỉ hiện ở ${thay} câu trả lời — tri thức có đọc dữ liệu không?`);
  });

  test('cây Markdown của mọi câu trả lời không có liên kết, ảnh, HTML, tiêu đề, mã, trích dẫn', { skip: BO_QUA_MD }, () => {
    const CAM = new Set(['link', 'image', 'html', 'linkReference', 'imageReference', 'definition', 'heading', 'code', 'inlineCode', 'blockquote', 'thematicBreak']);
    for (const cau of CAC_CAU) {
      const r = tl.hoi(cau);
      const sai = [];
      (function di(n) { if (CAM.has(n.type)) sai.push(n.type); for (const c of n.children ?? []) di(c); })(fromMarkdown(r.noiDung));
      assert.deepEqual(sai, [], `${cau}:\n${r.noiDung}`);
    }
  });
});

/* P153: người vận hành bấm nút "Bản tin thời tiết chính thức" (https://nchmf.gov.vn/) thì bị
   đưa sang một trang cờ bạc — trang ngoài có thể bị chiếm, web không kiểm được. Chatbox không
   dẫn sang trang đó nữa (không nút, không tên miền để gõ), chỉ nói tên cơ quan ra bản tin. */
describe('không dẫn bà con sang trang khí tượng bên ngoài (P153)', () => {
  const GOC = taoTroLy(taoTriThuc(DV_DAY_DU));
  const CAU_MUA = [['Hôm nay có mưa không', 'vi'], ['dự báo mưa xem ở đâu', 'vi'], ['will it rain today', 'en'], ['where is the rain forecast', 'en']];
  for (const [ten, tl] of [['có dữ liệu', CO], ['không có dữ liệu', GOC]]) {
    test(`${ten}: không nút, không tên miền nchmf; vẫn chỉ tới bản tin chính thức bằng tên cơ quan`, () => {
      for (const [cau, ngu] of CAU_MUA) {
        const r = hoi(cau, tl);
        assert.equal(r.chuDe, 'du-bao-mua', cau);
        assert.doesNotMatch(r.noiDung, /nchmf/i, `${cau}:\n${r.noiDung}`);
        assert.deepEqual(r.lienKet.filter((l) => /nchmf/i.test(l.duong)), [], `${cau}: còn nút sang trang khí tượng`);
        assert.match(r.chu, ngu === 'vi' ? /Trung tâm Dự báo khí tượng thuỷ văn quốc gia/ : /National Centre for Hydro-Meteorological Forecasting/, `${cau}:\n${r.chu}`);
      }
    });
  }
});
