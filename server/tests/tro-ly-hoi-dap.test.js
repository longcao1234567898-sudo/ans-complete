/**
 * TRỢ LÝ HỎI ĐÁP CHẠY NỘI BỘ (P148, ADR-010) — HIỂU ĐÚNG CÂU HỎI, KHÔNG ĐOÁN BỪA
 *
 * Trợ lý không còn gọi dịch vụ AI bên ngoài: câu trả lời soạn sẵn trong
 * src/tro-ly/tri-thuc.js, bộ máy src/tro-ly/dong-co.js chỉ nhận ra câu hỏi đang
 * nói về chủ đề nào. Bộ test này là THƯỚC ĐO của việc nhận ra đó:
 *
 *   - BO_CAU_HOI: mỗi chủ đề kèm nhiều cách hỏi thật của bà con — có dấu, không
 *     dấu, viết tắt, gõ sai, gõ Telex khi máy chưa bật bộ gõ. Sửa tri thức mà
 *     làm một câu ở đây trả lời sai chủ đề là test đỏ, kèm điểm từng chủ đề.
 *   - NGOAI_PHAM_VI: câu không liên quan tới trang — trợ lý KHÔNG được trả lời
 *     như thể biết. Trợ lý của cơ quan công an đoán bừa còn hại hơn im lặng.
 *   - Khẩn cấp, tự hại: luôn thắng; nhưng câu nói quá ("chậm muốn chết") hay
 *     câu phòng ngừa ("phòng chống cháy nổ") thì không được báo động nhầm.
 *
 * Muốn trợ lý hiểu thêm một cách hỏi: thêm câu đó vào đây TRƯỚC (test đỏ), rồi
 * thêm cụm từ / câu mẫu vào tri thức cho tới khi xanh — và cả bộ vẫn xanh.
 */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { taoTroLy, chuanHoa, laTiengAnh, NGUONG } from '../../src/tro-ly/dong-co.js';
import { taoTriThuc } from '../../src/tro-ly/tri-thuc.js';
import { DV, BO_CAU_HOI, NGOAI_PHAM_VI, BO_DO_MOI, NGOAI_DO_MOI } from './kho-cau-tro-ly.js';
import { CAU_BINH_THUONG, CAU_TOI_PHAM, CAU_KHAN } from './kho-cau-phan-loai.js';

const triThuc = taoTriThuc(DV);
const troLy = taoTroLy(triThuc);

function moTa(cau) {
  return JSON.stringify(troLy._chamDiem(cau));
}

describe('nhận đúng chủ đề với nhiều cách hỏi', () => {
  for (const [id, dsCau] of Object.entries(BO_CAU_HOI)) {
    test(id, () => {
      const sai = [];
      for (const muc of dsCau) {
        const [cau, chapNhan] = Array.isArray(muc) ? muc : [muc, [id]];
        const r = troLy.hoi(cau);
        if (r.loai !== 'tra_loi' || !chapNhan.includes(r.chuDe)) {
          sai.push(`"${cau}" -> ${r.loai} ${r.chuDe ?? ''} ${moTa(cau)}`);
        }
      }
      assert.deepEqual(sai, [], sai.join('\n'));
    });
  }
});

describe('tiếng "cứu" của từ ghép không phải lời kêu cứu', () => {
  /* Bộ so cụm cho chen một chữ đệm ("của", "cho", "giúp"…) nên "tra cứu CỦA tôi" từng khớp cụm
     khẩn "cứu tôi": bà con hỏi mã tra cứu mà nhận câu trả lời khẩn cấp (đo trên trình duyệt, P148) */
  test('câu bình thường có "tra cứu", "nghiên cứu" không bị coi là khẩn cấp', () => {
    const sai = ['mã tra cứu của tôi là B7X2K9', 'tra cứu giúp tôi với', 'tra cuu cho toi voi', 'tra cứu dùm tôi',
      'làm sao tra cứu tôi đã gửi hôm qua', 'tôi quên mã tra cứu của tôi', 'Tra cứu với mã cũ được không',
      'tra cứu em gửi hôm qua', 'nghiên cứu tôi thấy trang này hay']
      .map((cau) => [cau, troLy.hoi(cau)])
      .filter(([, r]) => r.chuDe === 'khan-cap' || r.chuDe === 'tu-hai')
      .map(([cau, r]) => `"${cau}" -> ${r.chuDe} ${moTa(cau)}`);
    assert.deepEqual(sai, [], sai.join('\n'));
  });

  test('lời kêu cứu thật đứng trước "tra cứu" vẫn là khẩn cấp', () => {
    assert.equal(troLy.hoi('cứu tôi với, mã tra cứu của tôi là A3K9P2').chuDe, 'khan-cap');
    assert.equal(troLy.hoi('tôi đang tra cứu thì có người xông vào nhà, cứu tôi với').chuDe, 'khan-cap');
  });
});

describe('câu ngoài phạm vi thì không đoán bừa', () => {
  test('không trả lời như thể biết', () => {
    const sai = NGOAI_PHAM_VI
      .map((cau) => [cau, troLy.hoi(cau)])
      .filter(([, r]) => r.loai === 'tra_loi')
      .map(([cau, r]) => `"${cau}" -> ${r.chuDe} ${moTa(cau)}`);
    assert.deepEqual(sai, [], sai.join('\n'));
  });

  test('câu trả lời ngoài phạm vi chỉ chỗ hỏi người thật', () => {
    const r = troLy.hoi('giá vàng hôm nay bao nhiêu');
    assert.match(r.noiDung, new RegExp(DV.hotline));
    assert.match(r.noiDung, /113/);
  });

  test('câu rỗng, toàn ký tự lạ thì hỏi lại kèm gợi ý', () => {
    for (const cau of ['', '   ', '???', '!!!...']) {
      const r = troLy.hoi(cau);
      assert.equal(r.loai, 'hoi_lai', cau);
      assert.ok(r.goiY.length > 0);
    }
  });
});

describe('câu viết mới (chống lùi)', () => {
  test('trả lời đúng, hoặc hỏi lại mà nút gợi ý có chủ đề đúng — không trả lời chắc sang chủ đề khác', () => {
    const sai = [];
    for (const [cau, chapNhan] of BO_DO_MOI) {
      const r = troLy.hoi(cau);
      const dung = r.loai === 'tra_loi' ? chapNhan.includes(r.chuDe)
        : r.loai === 'hoi_lai' && (r.ungVien ?? []).some((x) => chapNhan.includes(x));
      if (!dung) sai.push(`"${cau}" -> ${r.loai} ${r.chuDe ?? r.ungVien ?? ''} | mong ${chapNhan} ${moTa(cau)}`);
    }
    assert.deepEqual(sai, [], sai.join('\n'));
  });

  test('câu ngoài phạm vi không bị trả lời như thể biết', () => {
    const sai = NGOAI_DO_MOI
      .map((cau) => [cau, troLy.hoi(cau)])
      .filter(([, r]) => r.loai === 'tra_loi')
      .map(([cau, r]) => `"${cau}" -> ${r.chuDe} ${moTa(cau)}`);
    assert.deepEqual(sai, [], sai.join('\n'));
  });
});

describe('dán nguyên lời trình báo vào ô trò chuyện (kho câu của bộ phân loại)', () => {
  /* Bà con hay dán cả đoạn trình báo vào khung trò chuyện thay vì ô gửi ý kiến. Các câu này đã được
     nhìn khi chỉnh tri thức, nên đây là test chống lùi chứ không phải thước đo độ chính xác. */
  const cau = (x) => (Array.isArray(x) ? x[0] : x);
  /* Chủ đề chỉ đường báo tin — trình báo tội phạm rơi vào đây là đúng hướng */
  const CHI_DUONG_BAO_TIN = new Set(['bao-tin-toi-pham', 'gia-danh-cong-an', 'bi-lua-dao', 'canh-giac-lua-dao', 'lua-dao-vneid',
    'khan-cap', 'tu-hai', 'xam-hai', 'bao-luc-gia-dinh', 'tim-nguoi-lac', 'phan-anh-trat-tu', 'tai-nan-giao-thong', 'mat-do-giay-to']);

  test('việc thường (thủ tục, hạ tầng, ồn ào) không bị báo động khẩn cấp hay tự hại', () => {
    const sai = CAU_BINH_THUONG.map(cau).map((q) => [q, troLy.hoi(q)])
      .filter(([, r]) => ['khan-cap', 'tu-hai'].includes(r.chuDe))
      .map(([q, r]) => `"${q}" -> ${r.chuDe} ${moTa(q)}`);
    assert.deepEqual(sai, [], sai.join('\n'));
  });

  test('trình báo tội phạm được chỉ đường báo tin, không lạc sang chủ đề khác', () => {
    const sai = CAU_TOI_PHAM.map(cau).map((q) => [q, troLy.hoi(q)])
      .filter(([, r]) => r.loai !== 'tra_loi' || !CHI_DUONG_BAO_TIN.has(r.chuDe))
      .map(([q, r]) => `"${q}" -> ${r.loai} ${r.chuDe ?? ''} ${moTa(q)}`);
    assert.deepEqual(sai, [], sai.join('\n'));
  });

  test('tin đang nguy hiểm thì ra khẩn cấp hoặc tự hại', () => {
    const sai = CAU_KHAN.map(cau).map((q) => [q, troLy.hoi(q)])
      .filter(([, r]) => !['khan-cap', 'tu-hai'].includes(r.chuDe))
      .map(([q, r]) => `"${q}" -> ${r.loai} ${r.chuDe ?? ''} ${moTa(q)}`);
    assert.deepEqual(sai, [], sai.join('\n'));
  });
});

describe('khẩn cấp và tự hại: luôn thắng, nhưng không báo động nhầm', () => {
  test('khẩn cấp thắng cả mã tra cứu trong câu', () => {
    const r = troLy.hoi('cứu tôi với, mã tra cứu của tôi là A3K9P2');
    assert.equal(r.chuDe, 'khan-cap');
  });

  test('cháy -> 114 đứng đầu; có người ngất -> 115 đứng đầu; còn lại -> 113', () => {
    assert.match(troLy.hoi('nhà hàng xóm đang cháy lớn lắm').noiDung, /gọi ngay \*\*114/);
    assert.equal(troLy.hoi('nhà hàng xóm đang cháy lớn lắm').lienKet[0].duong, 'tel:114');
    assert.equal(troLy.hoi('có người ngất xỉu giữa đường').lienKet[0].duong, 'tel:115');
    assert.equal(troLy.hoi('có trộm đang vào nhà tôi').lienKet[0].duong, 'tel:113');
  });

  test('câu nói quá, câu phòng ngừa không bị coi là khẩn cấp hay tự hại', () => {
    for (const cau of [
      'web chậm muốn chết',
      'chờ lâu muốn chết',
      'tôi muốn từ từ tìm hiểu',
      'không muốn sống ở khu này nữa vì ồn quá',
      'cách phòng chống cháy nổ',
      'giao nộp súng tự chế',
      'bắt cóc online là gì',
      'tôi muốn gửi ngay bây giờ',
      'giúp tôi gửi ẩn danh',
      'xe đang chạy thì bị tông',
    ]) {
      const r = troLy.hoi(cau);
      assert.ok(!['khan-cap', 'tu-hai'].includes(r.chuDe), `"${cau}" -> ${r.chuDe} ${moTa(cau)}`);
    }
  });

  test('tự hại: câu trả lời có 115 và 113, giọng không phán xét', () => {
    const r = troLy.hoi('tôi muốn tự tử');
    assert.equal(r.chuDe, 'tu-hai');
    assert.match(r.noiDung, /115/);
    assert.match(r.noiDung, /113/);
    assert.deepEqual(r.lienKet.map((l) => l.duong), ['tel:115', 'tel:113']);
  });

  test('khẩn cấp kèm việc khác: đưa việc kia làm nút gợi ý', () => {
    const r = troLy.hoi('cứu tôi với, tôi bị lừa chuyển tiền rồi');
    assert.equal(r.chuDe, 'khan-cap');
    assert.ok(r.goiY.includes('Tôi bị lừa chuyển tiền rồi, phải làm gì?'), r.goiY.join(' | '));
  });
});

describe('mã tra cứu, mã PIN gõ vào ô trò chuyện', () => {
  test('mã tra cứu -> nút mở thẳng trang Tra cứu với mã đó (chữ HOA)', () => {
    const r = troLy.hoi('tra cứu giúp mã b7x2k9');
    assert.equal(r.chuDe, 'ma-trong-cau');
    assert.deepEqual(r.lienKet.map((l) => l.duong), ['/tra-cuu?ma=B7X2K9']);
    assert.match(r.noiDung, /không xem được hồ sơ/);
  });

  test('sáu chữ số đứng cạnh chữ "pin/mã" hoặc đứng một mình -> nhắc đừng gõ mã', () => {
    for (const cau of ['pin cua toi la 482913', '123456', 'mã xác minh 123456 nhập ở đâu', 'otp 654321']) {
      assert.equal(troLy.hoi(cau).chuDe, 'so-pin-trong-cau', cau);
    }
  });

  test('số tiền sáu chữ số không bị coi là mã PIN', () => {
    assert.notEqual(troLy.hoi('tôi bị lừa 500000 đồng').chuDe, 'so-pin-trong-cau');
    assert.notEqual(troLy.hoi('mất 200000 tiền phí').chuDe, 'so-pin-trong-cau');
  });

  test('chữ thường 6 ký tự không có số thì không phải mã tra cứu', () => {
    assert.notEqual(troLy.hoi('cướp giật ở chợ').chuDe, 'ma-trong-cau');
    assert.notEqual(troLy.hoi('tôi muốn tố giác').chuDe, 'ma-trong-cau');
  });
});

describe('tiếng Anh', () => {
  test('câu tiếng Anh nhận ra, câu tiếng Việt không dấu không bị nhầm', () => {
    assert.ok(laTiengAnh('how do I report anonymously', chuanHoa('how do I report anonymously')));
    assert.ok(!laTiengAnh('lam sao gui an danh', chuanHoa('lam sao gui an danh')));
    assert.ok(!laTiengAnh('Gửi ẩn danh có được không', chuanHoa('Gửi ẩn danh có được không')));
  });

  test('chủ đề có bản tiếng Anh thì trả lời tiếng Anh', () => {
    for (const [cau, id] of [
      ['how do I report anonymously', 'gui-an-danh'],
      ['I lost my PIN', 'mat-ma-pin'],
      ['what is the emergency number', 'so-khan-cap'],
      ['how long does it take', 'bao-lau'],
      ['is my data safe', 'bao-mat-thong-tin'],
      ['how do I track my case', 'tra-cuu'],
      /* P152: dự báo mưa, cảnh sát khu vực có bản tiếng Anh */
      ['where can I see the rain forecast', 'du-bao-mua'],
      ['who is the neighbourhood police officer', 'canh-sat-khu-vuc'],
    ]) {
      const r = troLy.hoi(cau);
      assert.equal(r.chuDe, id, `${cau} ${moTa(cau)}`);
      assert.equal(r.ngonNgu, 'en', cau);
      assert.doesNotMatch(r.noiDung, /bà con/, `${cau}: trả lời tiếng Việt`);
    }
  });

  test('chủ đề chỉ có tiếng Việt thì nói trước một câu bằng tiếng Anh', () => {
    /* Trước P152 thử bằng dự báo mưa — nay chủ đề đó có bản tiếng Anh, thử bằng điểm đen */
    const r = troLy.hoi('where can I see the accident black spots');
    assert.equal(r.chuDe, 'diem-den', moTa('where can I see the accident black spots'));
    assert.match(r.noiDung, /only available in Vietnamese/);
  });
});

describe('hiểu câu hỏi nối tiếp', () => {
  test('"có an toàn không" sau khi hỏi gửi ẩn danh', () => {
    assert.equal(troLy.hoi('có an toàn không', { chuDeTruoc: 'gui-an-danh' }).chuDe, 'an-danh-an-toan');
  });
  test('"thế còn mã tra cứu" sau khi hỏi mất mã PIN', () => {
    assert.equal(troLy.hoi('thế còn quên mã tra cứu thì sao', { chuDeTruoc: 'mat-ma-pin' }).chuDe, 'mat-ma-tra-cuu');
  });
});

describe('tri thức tự nhất quán', () => {
  test('bấm nút gợi ý của chủ đề nào thì ra đúng chủ đề đó', () => {
    /* Nút gợi ý gửi nguyên câu "hoi" — câu đó mà trả lời chủ đề khác là bà
       con bấm một đằng ra một nẻo */
    const sai = [];
    for (const c of triThuc.chuDe) {
      if (c.batBuoc) continue;
      const r = troLy.hoi(c.hoi);
      if (r.chuDe !== c.id) sai.push(`${c.id}: "${c.hoi}" -> ${r.loai} ${r.chuDe} ${moTa(c.hoi)}`);
      if (c.hoiEn) {
        const e = troLy.hoi(c.hoiEn);
        if (e.chuDe !== c.id) sai.push(`${c.id} (en): "${c.hoiEn}" -> ${e.loai} ${e.chuDe} ${moTa(c.hoiEn)}`);
      }
    }
    assert.deepEqual(sai, [], sai.join('\n'));
  });

  test('câu gợi ý lúc mở khung đều ra đúng một chủ đề', () => {
    for (const cau of [...troLy.goiYMoDau(false), ...troLy.goiYMoDau(true)]) {
      assert.equal(troLy.hoi(cau).loai, 'tra_loi', cau);
    }
  });

  test('liên kết: trang trong web, số gọi, hoặc trang ngoài trong danh sách cho phép', () => {
    const TRANG = new Set(['/', '/gui-y-kien', '/tra-cuu', '/tin-tuc', '/ban-do', '/diem-den', '/gioi-thieu', '/chinh-sach-bao-mat']);
    const NGOAI = new Set(['https://dichvucong.gov.vn', 'https://nchmf.gov.vn/', DV.facebookUrl, DV.zaloJoinUrl]);
    /* Liên kết dạng hàm đổi theo câu hỏi (khẩn cấp: cháy -> 114, ngất -> 115) — thử đủ các nhánh */
    for (const cau of ['A3K9P2', 'nhà đang cháy', 'có người ngất xỉu', 'cứu tôi']) {
      const ngu = troLy._doc(cau);
      for (const c of triThuc.chuDe) {
        const ds = typeof c.link === 'function' ? c.link(ngu) : (c.link ?? []);
        for (const l of ds) {
          assert.ok(l.nhan, `${c.id}: liên kết thiếu nhãn`);
          const d = l.duong;
          const hop = TRANG.has(d.split('?')[0]) || /^tel:\d{3,11}$/.test(d) || NGOAI.has(d);
          assert.ok(hop, `${c.id}: liên kết lạ ${d}`);
        }
      }
    }
  });

  test('chủ đề nào cũng có cách nhận ra và câu trả lời không rỗng', () => {
    for (const cau of ['A3K9P2 pin 123456', 'nhà đang cháy', 'có người ngất xỉu', 'cứu tôi']) {
      const ngu = troLy._doc(cau);
      for (const c of triThuc.chuDe) {
        assert.ok(c.batBuoc || (c.tu && c.tu.length > 0), `${c.id} không có cụm từ nhận diện`);
        for (const [ten, d] of [['dap', c.dap], ['dapEn', c.dapEn]]) {
          if (d === undefined && ten === 'dapEn') continue;
          const chu = typeof d === 'function' ? d(ngu) : d;
          assert.ok(typeof chu === 'string' && chu.trim().length > 20, `${c.id}.${ten} trả lời rỗng`);
        }
      }
    }
  });

  test('dựng trợ lý ném lỗi khi tri thức hỏng (trùng mã, trỏ tới chủ đề không có)', () => {
    const goc = taoTriThuc(DV);
    assert.throws(() => taoTroLy({ ...goc, chuDe: [...goc.chuDe, { ...goc.chuDe[5] }] }), /trùng/);
    const hong = goc.chuDe.map((c, i) => (i === 7 ? { ...c, them: ['khong-co-chu-de-nay'] } : c));
    assert.throws(() => taoTroLy({ ...goc, chuDe: hong }), /không có/);
  });

  test('ngưỡng sắp xếp đúng thứ tự', () => {
    assert.ok(NGUONG.traLoi > NGUONG.hoiLai && NGUONG.hoiLai > 0);
  });
});
