/**
 * TRI THỨC TRỢ LÝ PHẢI KHỚP VỚI HỆ THỐNG THẬT
 *
 * Đây là chỗ dễ mục ruỗng nhất trong cả dự án. Sửa mã nguồn sai thì kiểm thử
 * hoặc trình biên dịch báo ngay; sửa luồng nghiệp vụ mà quên sửa tri thức trợ
 * lý thì KHÔNG AI NHẮC — trợ lý cứ tiếp tục dặn bà con làm một việc không còn
 * tồn tại, mà lại dặn rất tự tin nên bà con không nghi ngờ gì.
 *
 * Đã xảy ra thật: xác thực email tắt từ lâu mà tri thức vẫn dặn "chờ mã 6 số
 * về email", bà con ngồi đợi một cái thư không bao giờ tới.
 *
 * Từ P148 (ADR-010) tri thức là src/tro-ly/tri-thuc.js — câu trả lời soạn sẵn,
 * chạy trên trình duyệt, không còn khối lời dặn gửi cho Gemini. Mỗi con số trong
 * câu trả lời (số ảnh, số tệp, phút hết hạn mã…) được đối chiếu với hằng số ở
 * mã nguồn thật: ai đổi giới hạn mà quên sửa trợ lý thì test này đỏ.
 */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { taoTriThuc } from '../../src/tro-ly/tri-thuc.js';
import { taoTroLy } from '../../src/tro-ly/dong-co.js';
import { DV } from './kho-cau-tro-ly.js';

const doc = (p) => readFile(new URL(p, import.meta.url), 'utf8');
const NGUON_TRI_THUC = '../../src/tro-ly/tri-thuc.js';

/** Đơn vị bịa — dựng tri thức bằng nó để thấy thông tin đơn vị KHÔNG gõ thẳng trong tri thức */
const DV_GIA = {
  name: 'Công an xã Thử Nghiệm', shortName: 'CA xã Thử Nghiệm', communeName: 'xã Thử Nghiệm',
  province: 'tỉnh Mẫu Thử', address: 'Số 9 đường Kiểm Thử, xã Thử Nghiệm, tỉnh Mẫu Thử',
  hotline: '0299 8765 432', emergency: '113', email: 'tiepdan@thu-nghiem.vn',
  facebookUrl: 'https://www.facebook.com/thunghiem', zaloGroupName: 'Nhóm Zalo xã Thử Nghiệm',
  zaloJoinUrl: 'https://zalo.me/g/thunghiem', khuPho: ['Thôn Đông Thử'], diaDanhCu: [],
  lichSuDiaBan: 'Xã lập năm 2025 từ hai xã cũ.', gioLamViec: 'Thứ 2 – Thứ 6: 7:00–11:30, 13:00–16:30',
};

/** Mọi chữ trợ lý có thể nói ra với một đơn vị: câu trả lời từng chủ đề (cả bản tiếng Anh), câu mở đầu, câu ngoài phạm vi */
function moiCauTraLoi(dv) {
  const tt = taoTriThuc(dv);
  const tl = taoTroLy(tt);
  const ra = [];
  for (const c of tt.chuDe) {
    for (const truong of ['dap', 'dapEn']) if (typeof c[truong] === 'string') ra.push([c.id, c[truong]]);
    ra.push([c.id, tl.hoi(c.hoi).noiDung]);              // dap dạng hàm: lấy chữ thật nó dựng ra
    if (c.hoiEn) ra.push([c.id, tl.hoi(c.hoiEn).noiDung]);
  }
  for (const k of ['ngoaiPhamVi', 'ngoaiPhamViEn', 'hoiLaiMoDau', 'hoiLaiMoDauEn']) ra.push([k, String(tt[k])]);
  return ra;
}
const TRA_LOI = moiCauTraLoi(DV);
const dapCua = (id) => {
  const c = taoTriThuc(DV).chuDe.find((x) => x.id === id);
  assert.ok(c, `không còn chủ đề ${id}`);
  return typeof c.dap === 'function' ? taoTroLy(taoTriThuc(DV)).hoi(c.hoi).noiDung : c.dap;
};
const khongCo = (re, loi) => {
  const sai = TRA_LOI.filter(([, chu]) => re.test(chu)).map(([id, chu]) => `${id}: ${chu.match(re)[0]}`);
  assert.deepEqual(sai, [], `${loi}\n${sai.join('\n')}`);
};
/** Đọc một hằng số dạng `const TEN = 5;` (có thể có export, có thể là 5 * 60_000) từ mã nguồn */
async function hangSo(tep, ten) {
  const m = (await doc(tep)).match(new RegExp(`const ${ten}\\s*=\\s*([0-9_ *]+);`));
  assert.ok(m, `không tìm thấy hằng ${ten} trong ${tep} — đổi tên thì sửa test này`);
  return m[1].split('*').map((x) => Number(x.trim().replaceAll('_', ''))).reduce((a, b) => a * b, 1);
}

describe('K1 — không dặn bà con chờ mã xác thực qua email', () => {
  test('cờ BAT_XAC_THUC_EMAIL đang tắt', async () => {
    const fe = await doc('../../src/utils/constants.ts');
    assert.match(fe, /BAT_XAC_THUC_EMAIL\s*=\s*false/,
      'nếu bật lại xác thực email thì phải sửa lại tri thức trợ lý cho khớp');
  });

  test('không câu nào hứa gửi mã về email', () => {
    khongCo(/(?<!không )gửi mã\s*(6\s*số\s*)?về email|mã sống 10 phút|email chứa mã/i, 'tri thức còn hứa gửi mã về email');
  });

  test('câu hỏi về mã email được trả lời là KHÔNG cần chờ', () => {
    assert.match(dapCua('xac-thuc-email'), /KHÔNG cần chờ mã xác thực qua email/);
  });
});

describe('K2 — không mô tả việc phân loại là do AI làm', () => {
  /* Phân loại chạy bằng bộ từ khoá ngay trong máy chủ. Nói "AI đọc và gợi ý
     nhóm" là mô tả sai chính kiến trúc của hệ thống, và bà con hiểu nhầm rằng
     nội dung tố giác được gửi ra dịch vụ bên ngoài. */
  test('bước 2 nói là bộ từ khoá trong hệ thống, không phải AI', () => {
    const b2 = dapCua('buoc-phan-tich');
    assert.doesNotMatch(b2, /\bAI\b|trí tuệ nhân tạo/i, 'bước 2 vẫn mô tả phân loại là do AI làm');
    assert.match(b2, /bộ từ khoá/);
  });

  test('nói rõ nội dung không gửi ra dịch vụ AI bên ngoài — kể cả trợ lý này', () => {
    const d = dapCua('phan-loai-khong-dung-ai');
    assert.match(d, /KHÔNG gửi sang dịch vụ AI bên ngoài/);
    assert.match(d, /Chatbox hỗ trợ này cũng \*\*không dùng dịch vụ AI bên ngoài/);
  });

  test('không câu nào nhắc Gemini hay nói trợ lý là AI', () => {
    khongCo(/gemini|google ai|(trợ lý|chatbox) (AI|trí tuệ nhân tạo)/i, 'trợ lý không còn dùng dịch vụ AI nào');
  });
});

describe('K3 — không nói ẩn danh là mất liên lạc', () => {
  /* Hệ thống CÓ phòng trao đổi ẩn danh hai chiều bằng mã PIN. Nói "gửi ẩn danh
     thì không liên hệ lại được" vừa sai vừa có hại: người đang phân vân sẽ chọn
     gửi có tên, tức là chọn cách rủi ro hơn cho chính họ. */
  test('không câu nào khẳng định ẩn danh thì không liên hệ lại được', () => {
    khongCo(/không (thể )?liên (hệ|lạc) lại được|không liên hệ được với (bà con|người gửi)/i,
      'câu khẳng định ẩn danh là mất liên lạc');
  });

  test('có mô tả phòng trao đổi bằng mã PIN 6 số, dùng được khi ẩn danh', () => {
    const d = dapCua('phong-trao-doi');
    assert.match(d, /mã PIN 6 số/);
    assert.match(d, /gửi ẩn danh vẫn dùng được/);
  });

  test('nói rõ PIN không cấp lại được', () => {
    assert.match(dapCua('mat-ma-pin'), /không cấp lại được/);
    assert.match(dapCua('ma-pin'), /không cấp lại được/);
  });
});

describe('K4 — thông tin đơn vị lấy từ tham số, không gõ thẳng', () => {
  /* Gõ thẳng số điện thoại hay tên đơn vị vào tri thức thì đổi đơn vị xong trợ
     lý vẫn đọc thông tin cũ cho bà con — nói rất tự tin nên bà con gọi nhầm. */
  test('mã nguồn tri thức không có số điện thoại nào gõ thẳng', async () => {
    const ma = await doc(NGUON_TRI_THUC);
    const so = ma.match(/\b0\d{2,3}[\s.]?\d{3,4}[\s.]?\d{3,4}\b/g) || [];
    assert.deepEqual(so, [], `số điện thoại gõ thẳng: ${so.join(', ')}`);
  });

  test('mã nguồn tri thức không gõ thẳng tên đơn vị đang dùng', async () => {
    const ma = await doc(NGUON_TRI_THUC);
    assert.doesNotMatch(ma, /Chánh Hiệp|Tân Châu|An Giang/);
  });

  test('dựng bằng đơn vị khác thì trợ lý nói thông tin của đơn vị đó, không sót thông tin cũ', () => {
    const tl = moiCauTraLoi(DV_GIA);
    const tat = tl.map(([, chu]) => chu).join('\n');
    for (const x of [DV_GIA.hotline, DV_GIA.address, DV_GIA.communeName, DV_GIA.gioLamViec, DV_GIA.lichSuDiaBan]) {
      assert.ok(tat.includes(x), `không thấy "${x}" trong câu trả lời`);
    }
    for (const x of [DV.hotline, DV.address, DV.communeName, DV.email, ...(DV.khuPho ?? [])]) {
      const o = tl.find(([, chu]) => chu.includes(x));
      assert.ok(!o, `còn thông tin đơn vị cũ "${x}" ở ${o?.[0]}`);
    }
  });
});

describe('K5 — không hứa hạn xử lý theo từng nhóm', () => {
  /* Hạn xử lý nằm ở bảng categories, đơn vị sửa được, còn trang công khai thì
     không đọc được bảng đó. Ghi cứng "tố giác 20 ngày" vào tri thức là sớm muộn
     trợ lý hứa một đằng, hệ thống tính một nẻo — lỗi làm mất niềm tin nhanh nhất. */
  test('không câu nào gắn một nhóm với số ngày', () => {
    khongCo(/(tố giác|khiếu nại|phản ánh|đề xuất|kiến nghị)[^\n]{0,60}\b\d+\s*ngày/i, 'hứa hạn xử lý theo nhóm');
  });

  test('câu "bao lâu" không hứa con số', () => {
    assert.doesNotMatch(dapCua('bao-lau'), /\b\d+\s*(ngày|tuần|tháng)\b/);
  });
});

describe('K6 — con số trong câu trả lời khớp hằng số của hệ thống', () => {
  test('số ảnh đính kèm', async () => {
    const n = await hangSo('../../src/utils/constants.ts', 'MAX_FEEDBACK_IMAGES');
    assert.match(dapCua('dinh-kem-anh'), new RegExp(`tối đa ${n} ảnh`));
  });

  test('số tệp tài liệu và dung lượng mỗi tệp — trang và máy chủ cùng một số', async () => {
    const tep = await hangSo('../src/lib/tai-lieu-an-toan.js', 'MAX_SO_TAI_LIEU');
    const mb = await hangSo('../src/lib/tai-lieu-an-toan.js', 'MAX_TAI_LIEU_MB');
    assert.equal(await hangSo('../../src/components/FeedbackForm/ContentInput.tsx', 'MAX_SO_TAI_LIEU'), tep);
    assert.equal(await hangSo('../../src/components/FeedbackForm/ContentInput.tsx', 'MAX_TAI_LIEU_MB'), mb);
    const d = dapCua('dinh-kem-tai-lieu');
    assert.match(d, new RegExp(`tối đa ${tep} tệp`));
    assert.match(d, new RegExp(`${mb}MB`));
  });

  test('mã xác minh số điện thoại hết hạn sau đúng số phút máy chủ đặt', async () => {
    const phut = await hangSo('../src/routes/xac-minh-sdt.js', 'MA_SONG_PHUT');
    assert.match(dapCua('xac-minh-so-dien-thoai'), new RegExp(`hết hạn sau ${phut} phút`));
    assert.match(dapCua('khong-nhan-ma-xac-minh'), new RegExp(`${phut} phút`));
  });

  test('điều kiện gửi ẩn danh: số ký tự tối thiểu, số tin mỗi 24 giờ', async () => {
    const kyTu = await hangSo('../src/routes/submissions.js', 'ANON_MIN_LENGTH');
    const tin = await hangSo('../src/routes/submissions.js', 'ANON_MAX_PER_DAY');
    const d = dapCua('gui-an-danh');
    assert.match(d, new RegExp(`ít nhất ${kyTu} ký tự`));
    assert.match(d, new RegExp(`${tin} tin ẩn danh trong 24 giờ`));
  });
});

describe('K7 — loại tệp được gửi kèm khớp ô chọn tệp thật', () => {
  /* Đã sai một lần lúc soạn: một câu mẫu dạy trợ lý trả lời "Được…" cho câu hỏi
     gửi file ghi âm, trong khi trang chỉ nhận ảnh và PDF/Word. */
  test('ô chọn tệp chỉ nhận ảnh và PDF/Word — mở thêm loại khác thì sửa chủ đề gui-video', async () => {
    const ma = await doc('../../src/components/FeedbackForm/ContentInput.tsx');
    const accept = [...ma.matchAll(/accept="([^"]+)"/g)].map((m) => m[1]);
    assert.ok(accept.length > 0);
    for (const a of accept) assert.doesNotMatch(a, /video|audio|mp3|mp4|\*\/\*/, `ô chọn tệp nhận thêm loại: ${a}`);
  });

  test('trợ lý nói rõ chưa nhận video và file ghi âm', () => {
    assert.match(dapCua('gui-video'), /chưa nhận video và file ghi âm/);
  });
});

describe('K8 — không còn địa danh, đơn vị hành chính cũ', () => {
  /* Cùng quy tắc với chu-dia-ban-hien-hanh.test.js */
  test('không câu trả lời nào nhắc địa danh cũ', () => {
    khongCo(/t[âa]n ch[âa]u|ấp\/khóm|ấp 3|thị xã|hamlet|district police/i, 'còn địa danh, đơn vị hành chính cũ');
  });
});
