/**
 * BỘ LỌC NỘI DUNG NHẢM (lib/noi-dung-nham.js) — P143.
 *
 * Nguyên tắc của bộ lọc: thà bỏ lọt còn hơn chặn nhầm một tố giác thật.
 * P143: người vận hành gửi một tin tố giác cướp giật viết rõ ràng, chi tiết (ảnh chụp trên máy
 * thật) mà bị chặn ở bước gửi cuối — "Nội dung chưa đọc được thành câu tiếng Việt". Hai dấu hiệu
 * sai cộng lại 90 điểm (ngưỡng 60):
 *   · "đối tượng" xuất hiện 3 lần -> coi là "cụm lặp" (+60): tin càng chi tiết càng hay nhắc lại
 *     "đối tượng", "xe máy", "màu đen" — quy tắc không xét độ dài và cách lặp.
 *   · đếm phụ âm liền nhau trên chữ cái đã GHÉP LIỀN cả câu (+30): "482.xx (không" -> "xxxkh".
 *
 * Hai phần: tin thật phải QUA (đỏ trước khi sửa) và spam cũ vẫn phải BỊ CHẶN (lan can giữ nguyên).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kiemTraNoiDungNham } from '../src/lib/noi-dung-nham.js';

const qua = (nd) => {
  const kq = kiemTraNoiDungNham(nd);
  assert.equal(kq.nham, false, `bị chặn nhầm (${kq.diem} điểm: ${kq.chiTiet.join('; ')}) — ${nd.slice(0, 80)}…`);
};
const chan = (nd) => {
  const kq = kiemTraNoiDungNham(nd);
  assert.equal(kq.nham, true, `spam lọt (${kq.diem} điểm: ${kq.chiTiet.join('; ')}) — ${nd.slice(0, 80)}`);
};

/* Tin người vận hành gửi thử (P143) — nguyên văn */
const TIN_CUOP_GIAT = 'Vào khoảng 20 giờ 15 phút ngày 01/12/2026, tại khu vực trước số nhà 145 đường Võ Văn Ngân, khu phố 2, phường Bình Thọ, TP. Thủ Đức (gần ngã tư giao với đường Bác Ái, sát một tiệm trà sữa), đã xảy ra một vụ cướp giật tài sản. Vào thời điểm trên, khi chị Nguyễn Thị A đang dừng xe máy sát lề đường để nghe điện thoại thì bị hai nam thanh niên đi trên một chiếc xe máy hiệu Honda Winner màu đỏ đen áp sát từ phía sau. Đối tượng ngồi sau bất ngờ giật lấy chiếc điện thoại iPhone 14 màu đen trên tay chị A, sau đó cả hai lập tức tăng ga tẩu thoát về hướng ngã tư Thủ Đức; dù chị A đã tri hô nhưng do đường đông nên không kịp đuổi theo. Theo đặc điểm nhận dạng ban đầu, đối tượng cầm lái khoảng 25–30 tuổi, dáng người gầy, mặc áo khoác gió màu đen, đội mũ bảo hiểm nửa đầu màu trắng và đeo khẩu trang y tế; đối tượng ngồi sau trực tiếp gây án khoảng 20–25 tuổi, tóc cắt ngắn, không đội mũ bảo hiểm, mặc áo thun xám và quần jeans tối màu. Biển số kiểm soát của chiếc xe gây án chỉ nhớ mang máng là 59X3 - 482.xx (không rõ hai số cuối).';

test('P143 — tin tố giác cướp giật chi tiết của người vận hành phải qua', () => {
  qua(TIN_CUOP_GIAT);
});

test('P143 — cùng tin đó viết KHÔNG DẤU vẫn phải qua', () => {
  const khongDau = TIN_CUOP_GIAT.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
  qua(khongDau);
});

test('P143 — tin dài nhắc lại "đối tượng", "xe máy" nhiều lần (cách kể bình thường) phải qua', () => {
  qua('Tối qua khoảng 22 giờ ở hẻm 31 khu phố Chánh Lộc có ba đối tượng đi hai xe máy tới quán nước. '
    + 'Đối tượng thứ nhất mặc áo đen, đối tượng thứ hai đội mũ đỏ, đối tượng thứ ba cầm theo cây gậy. '
    + 'Hai xe máy đều không có biển số, một xe máy màu đen và một xe máy màu xanh. '
    + 'Các đối tượng chửi bới, đập bàn ghế rồi bỏ đi về hướng chợ. Đề nghị công an kiểm tra camera ở đầu hẻm.');
});

test('P143 — câu kể ngắn có "đối tượng" ba lần xen giữa các chi tiết phải qua', () => {
  qua('Đối tượng A đánh đối tượng B ở hẻm 12, đối tượng C đứng cổ vũ rồi bỏ chạy.');
});

test('P143 — chữ viết tắt (TP.HCM, TPHCM, UBND, CSGT, CCCD) và biển số mờ không tính là "phụ âm không đọc được"', () => {
  for (const nd of [
    'Xe tải biển 51C-123.xx (không rõ hai số cuối) chạy ẩu ở TPHCM, đề nghị CSGT kiểm tra.',
    'Tôi ở TP. Thủ Đức, mất CCCD và giấy tờ xe trước UBND phường lúc 9 giờ sáng nay.',
    'Đối tượng lái xe ôm công nghệ thường đón khách trái phép ở cổng KCN Sóng Thần, TP.HCM.',
  ]) {
    const kq = kiemTraNoiDungNham(nd);
    assert.ok(!kq.chiTiet.some((c) => c.includes('phụ âm liên tiếp')), `${nd} -> ${kq.chiTiet.join('; ')}`);
    assert.equal(kq.nham, false, `${nd} -> ${kq.diem}`);
  }
});

test('P143 — tin rất dài (gần 2.000 ký tự) kể chi tiết phải qua', () => {
  const doan = [
    'Tôi xin tố giác việc một nhóm người cho vay nặng lãi đang hoạt động ở khu phố Bình Đức.',
    'Nhóm này dán quảng cáo vay tiền nhanh trên cột điện, gọi điện mời chào người lao động nghèo.',
    'Người vay phải trả lãi mỗi ngày, chậm một ngày là nhóm này nhắn tin đe doạ và gọi cho người thân.',
    'Tuần trước nhóm này đến nhà một hộ dân ở hẻm 45, ném mắm tôm và chất bẩn vào cửa nhà lúc rạng sáng.',
    'Gia đình đó có hai cháu nhỏ, các cháu rất sợ hãi, không dám đi học một mình.',
    'Nhóm này thường đi xe máy, có một người xăm hình con rồng trên tay, khoảng 30 tuổi, nói giọng miền Bắc.',
    'Một người khác cao gầy, hay mặc áo khoác màu xám, thường đứng canh ở đầu hẻm khi nhóm vào đòi nợ.',
    'Họ nói nếu không trả đủ thì sẽ đăng ảnh người vay lên mạng và đến chỗ làm để bêu riếu.',
    'Tôi biết thêm hai hộ khác trong khu phố cũng vay của nhóm này và đang bị đe doạ tương tự.',
    'Tôi có lưu lại tin nhắn đe doạ và số điện thoại nhóm này dùng, có thể cung cấp khi cán bộ cần.',
    'Kính đề nghị công an phường xác minh, xử lý để bà con trong khu phố yên tâm làm ăn.',
    'Tôi đề nghị được giữ kín thông tin người báo vì sợ bị nhóm này trả thù.',
  ].join(' ');
  assert.ok(doan.length > 1000);
  qua(doan);
});

test('P143 — số tiền viết liền, số điện thoại che bớt bằng x, số có dãy liền nhau không bị coi là gõ bừa', () => {
  /* Tố giác lừa đảo / tín dụng đen hay ghi số tiền, số tài khoản, số điện thoại của kẻ gian */
  for (const nd of [
    'Tôi vay 5000000 đồng của nhóm cho vay nặng lãi, mỗi ngày phải trả 150000 đồng tiền lãi, chậm là bị đe doạ.',
    'Kẻ gian gọi từ số 0901234567 tự xưng công an, bắt tôi chuyển 20000000 đồng vào tài khoản 123456789 để xác minh.',
    'Người lạ nhắn tin từ số 0909xxxx12 đòi nợ, tôi không quen biết người này, đề nghị công an kiểm tra giúp.',
  ]) {
    const kq = kiemTraNoiDungNham(nd);
    assert.equal(kq.nham, false, `${nd} -> ${kq.diem}: ${kq.chiTiet.join('; ')}`);
    assert.ok(!kq.chiTiet.some((c) => c.includes('lặp ký tự') || c.includes('dãy phím')), `${nd} -> ${kq.chiTiet.join('; ')}`);
  }
});

/* ------------------------------------------------------------------------
   LAN CAN: spam vẫn phải bị chặn sau khi sửa
   ------------------------------------------------------------------------ */
test('lan can — các kiểu gõ bừa trong chú thích đầu tệp vẫn bị chặn', () => {
  for (const nd of ['Aaaabdjiwma', 'aaaaaaaaaaaaaaaaaaaa', 'asdfghjkl qwerty', 'test test test test',
    '111111111111', 'ádfjk ;lasdjf ;lkasjd']) chan(nd);
});

test('lan can — cụm tiếng Việt thật lặp liền nhau vẫn bị chặn', () => {
  chan('xin chào xin chào xin chào xin chào');
  chan('không có gì không có gì không có gì không có gì');
  chan('alo alo alo alo alo alo alo alo alo alo');
  chan(Array(30).fill('gửi cho đủ chữ').join(' '));
});

test('lan can — chuỗi phụ âm vô nghĩa TRONG một cụm chữ thường vẫn bị bắt', () => {
  const kq = kiemTraNoiDungNham('tôi muốn báo bdfkjhrt xqwplmn ở đây');
  assert.ok(kq.chiTiet.some((c) => c.includes('phụ âm liên tiếp')), kq.chiTiet.join('; '));
});
