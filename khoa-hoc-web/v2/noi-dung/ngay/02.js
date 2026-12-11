'use strict';
const { ma } = require('../../cong-cu');
module.exports = {
  n: 2,
  muc_tieu: [
    'Hiểu bit và byte: máy tính chỉ cất các con số 0 và 1',
    'Biết mỗi chữ được đổi thành một con số (Unicode) rồi thành vài byte (UTF-8)',
    'Giải thích được vì sao chữ “ệ” tốn 3 byte, biểu tượng 🚨 tốn 4 byte, và điều đó ảnh hưởng gì tới dự án',
    'Dùng JavaScript để đếm ký tự và đếm byte của một đoạn chữ'
  ],
  hoc: [
    { k: 'p', t: 'Hôm qua bạn đã in chữ “Xin chào” ra màn hình. Hôm nay ta mở nắp máy ra xem: chữ đó **thật ra** được cất trong máy dưới dạng gì? Câu trả lời ngắn: chỉ toàn số. Hiểu điều này giúp bạn tránh một loại lỗi rất hay gặp với tiếng Việt: chữ bị vỡ thành ký hiệu lạ, hoặc nội dung bị cắt cụt khi lưu.' },
    { k: 'h', t: 'Bit: công tắc bật hoặc tắt' },
    { k: 'p', t: 'Bên trong máy tính là hàng tỉ công tắc điện rất nhỏ. Mỗi công tắc chỉ có hai trạng thái: tắt (ta gọi là **0**) hoặc bật (**1**). Một công tắc như vậy là một **bit**. Một bit chỉ nói được hai điều, như “có / không”. Muốn nói nhiều hơn, ta ghép nhiều bit lại.' },
    { k: 'p', t: 'Hai bit có 4 cách sắp: 00, 01, 10, 11. Ba bit có 8 cách. Mỗi bit thêm vào làm số cách **gấp đôi**. Tám bit ghép lại gọi là một **byte**, có 2 × 2 × 2 × 2 × 2 × 2 × 2 × 2 = **256** cách sắp, đủ để ghi một số từ 0 tới 255.' },
    { k: 'bang', dau: ['Số thường', 'Viết bằng bit (hệ nhị phân)', 'Giải thích'],
      dong: [
        ['0', '`00000000`', 'tất cả tắt'],
        ['1', '`00000001`', 'bật công tắc cuối'],
        ['2', '`00000010`', 'giống “10” ở hệ thập phân: sang hàng mới'],
        ['65', '`01000001`', '64 + 1: chính là mã của chữ **A**'],
        ['255', '`11111111`', 'tất cả bật: số lớn nhất một byte chứa được']
      ] },
    { k: 'p', t: 'Bạn không cần đổi số sang nhị phân bằng tay. Chỉ cần nhớ ý chính: **mọi thứ trong máy, từ chữ, ảnh tới video, đều là các dãy byte**. Ảnh chụp từ điện thoại vài **megabyte** (MB), tức vài triệu byte. Ổ cứng vài trăm **gigabyte** (GB), tức vài trăm tỉ byte.' },
    { k: 'h', t: 'Chữ thành số: Unicode' },
    { k: 'p', t: 'Để cất chữ, người ta lập một bảng: mỗi ký tự trên thế giới được gán một con số riêng. Bảng chung của cả thế giới tên là **Unicode**. Trong đó chữ `A` là số 65, chữ `a` là 97, chữ `ă` là 259, chữ `ệ` là 7879, còn biểu tượng 🚨 là 128680. Con số này gọi là **mã ký tự** (code point).' },
    { k: 'p', t: 'Nhưng các con số lớn như 7879 không vừa một byte (tối đa 255). Vậy phải có quy tắc chia một con số lớn ra nhiều byte. Quy tắc phổ biến nhất trên web là **UTF-8**:' },
    { k: 'bang', dau: ['Ký tự', 'Mã Unicode', 'Số byte theo UTF-8', 'Vì sao'],
      dong: [
        ['`A`, `a`, `0`, dấu cách', '0–127', '**1**', 'Chữ tiếng Anh, số: nhỏ, vừa một byte'],
        ['`ă`, `đ`, `á`, `ơ`', '128–2047', '**2**', 'Chữ có dấu thường gặp'],
        ['`ệ`, `ả`, `ố`, `ỹ`', '2048–65535', '**3**', 'Chữ có hai dấu chồng nhau của tiếng Việt'],
        ['🚨, 😀', 'trên 65535', '**4**', 'Biểu tượng cảm xúc (emoji)']
      ] },
    { k: 'p', t: 'Vậy chữ “Phản ánh” có 8 ký tự nhưng chiếm **11 byte**: chữ `ả` tốn 3 byte, chữ `á` tốn 2 byte, còn lại mỗi ký tự 1 byte. Thử ngay trong bản thử bên dưới: gõ vài chữ, xem mỗi chữ tốn bao nhiêu byte.' },
    { k: 'widget', ten: 'byte-chu', mau: 'Phản ánh 🚨' },
    { k: 'h', t: 'Vì sao điều này quan trọng với dự án của bạn' },
    { k: 'ds', t: [
      '**Trang phải nói rõ bảng mã.** Tệp `index.html` của dự án có dòng `<meta charset="UTF-8" />`. Thiếu dòng này, trình duyệt có thể đoán sai bảng mã và chữ “Phản ánh” hiện thành “Pháº£n Ã¡nh”: đúng byte, sai cách đọc.',
      '**Cơ sở dữ liệu phải đủ chỗ cho 4 byte.** Trong MySQL, kiểu chữ tên `utf8` cũ chỉ chứa tối đa 3 byte mỗi ký tự, nên lưu 🚨 sẽ lỗi. Các tệp trong `database/` của dự án dùng `utf8mb4` (“mb4” = tối đa 4 byte) để người dân gõ biểu tượng gì cũng lưu được.',
      '**“Dài bao nhiêu” phải nói rõ đếm gì.** Giới hạn “nội dung tối đa 5000” là 5000 ký tự hay 5000 byte? Với tiếng Việt, hai con số này khác nhau gần gấp đôi. Máy chủ của bạn đếm ký tự; cột trong cơ sở dữ liệu thì tính theo byte hoặc ký tự tuỳ kiểu cột. Ngày 62 và 67 sẽ quay lại chuyện này.'
    ] },
    { k: 'p', t: 'Một chi tiết nữa của riêng tiếng Việt: chữ `ế` có thể được cất theo **hai cách**. Cách gọn là một mã duy nhất (7871). Cách rời là chữ `e` cộng dấu mũ cộng dấu sắc, ba mã nối nhau. Mắt người thấy giống hệt, nhưng máy so sánh thì thấy **khác**. Vì vậy chương trình xử lý tiếng Việt cẩn thận thường “chuẩn hoá” chữ về một cách trước khi so sánh hay tìm kiếm. Trong JavaScript, việc này là `chu.normalize(\'NFC\')`.' },
    { k: 'h', t: 'Đếm bằng JavaScript' },
    { k: 'p', t: 'Trong JavaScript, một đoạn chữ (gọi là **chuỗi**) có thuộc tính `.length` cho biết độ dài. Muốn đếm byte theo UTF-8, ta dùng một công cụ có sẵn của trình duyệt tên `TextEncoder`:' },
    { k: 'ma', ngon: 'js', t: ma`
      console.log('Phản ánh'.length);                              // 8
      console.log(new TextEncoder().encode('Phản ánh').length);    // 11
    ` },
    { k: 'p', t: 'Dòng thứ hai đọc là: tạo một bộ mã hoá UTF-8 (`new TextEncoder()`), mã hoá chữ “Phản ánh” thành dãy byte (`.encode(...)`), rồi lấy độ dài của dãy byte đó (`.length`). Phần sau hai dấu `//` là chú thích, máy bỏ qua.' },
    { k: 'canh', t: 'Biểu tượng như 🚨 có `.length` bằng **2** trong JavaScript, dù mắt ta thấy một ký tự. Lý do: bên trong, JavaScript cất chữ theo từng khối 16 bit, và emoji cần hai khối. Đây là lý do một số ô nhập trên web đếm emoji thành hai ký tự. Bạn chưa cần sửa gì, chỉ cần biết để không ngạc nhiên.' }
  ],
  lam: [
    { k: 'thu', id: '2t', loai: 'js',
      de: 'Viết hai dòng `console.log`: dòng đầu in **số ký tự** của chuỗi `\'Tố giác\'`, dòng sau in **số byte UTF-8** của chính chuỗi đó. Trước khi chạy, hãy đoán con số bằng bảng ở phần Học, rồi chạy để kiểm tra.',
      mau: ma`
        // Dòng 1: số ký tự của 'Tố giác'
        // Dòng 2: số byte UTF-8 của 'Tố giác'
      `,
      giai: ma`
        console.log('Tố giác'.length);
        console.log(new TextEncoder().encode('Tố giác').length);
      `,
      giai_thich: '“Tố giác” có 7 ký tự (kể cả dấu cách). Chữ `ố` tốn 3 byte, chữ `á` tốn 2 byte, năm ký tự còn lại mỗi ký tự 1 byte: 3 + 2 + 5 = 10 byte.',
      goi_y: ['Số ký tự: `\'Tố giác\'.length`', 'Số byte: `new TextEncoder().encode(\'Tố giác\').length`', 'Nhớ bọc mỗi thứ trong `console.log(...)` để thấy kết quả.'],
      kiem: [{ log: '7', bao: 'Chưa thấy số ký tự đúng (7).' }, { log: '10', bao: 'Chưa thấy số byte đúng (10).' }, { log_so: 2 }] },
    { k: 'thu', id: '2t2', loai: 'js',
      de: 'Mỗi ký tự có một mã số. `\'A\'.codePointAt(0)` cho mã của ký tự đầu tiên trong chuỗi. Ngược lại, `String.fromCodePoint(65)` biến mã số thành ký tự.\n\nHãy in ra ba dòng: mã của chữ `đ`, mã của chữ `ệ`, và ký tự có mã **128680**.',
      mau: ma`
        console.log('A'.codePointAt(0));       // 65: thử chạy dòng này trước
        // dòng của bạn ở dưới
      `,
      giai: ma`
        console.log('đ'.codePointAt(0));
        console.log('ệ'.codePointAt(0));
        console.log(String.fromCodePoint(128680));
      `,
      goi_y: ['Thay chữ `A` trong dòng mẫu bằng `đ`, rồi bằng `ệ`.', 'Dòng thứ ba: `console.log(String.fromCodePoint(128680));`', 'Xoá hoặc giữ dòng mẫu đều được, nhưng bài cần thấy đủ ba kết quả 273, 7879 và 🚨.'],
      kiem: [{ log: '273' }, { log: '7879' }, { log: '🚨' }] },
    { k: 'tu-luan', id: '2-dem', de: 'Một người dân dán vào ô nội dung đoạn chữ 3000 ký tự toàn tiếng Việt có dấu. Ô có giới hạn “tối đa 5000”. Theo bạn, giới hạn này nên đếm theo ký tự hay theo byte? Nếu cột trong cơ sở dữ liệu lại giới hạn 5000 **byte** thì chuyện gì có thể xảy ra?',
      goi_y: 'Ý đúng cần có: tiếng Việt có dấu tốn 2–3 byte mỗi ký tự nên 3000 ký tự có thể vượt 5000 byte; nếu cột giới hạn theo byte thì nội dung bị cắt hoặc bị từ chối dù người dân thấy chưa quá 5000 ký tự; giới hạn hiển thị cho người dùng nên đếm theo ký tự và cột lưu phải đủ chỗ (utf8mb4, kiểu cột phù hợp). Không cần thuật ngữ chính xác, chấm ý.' }
  ],
  kiem: [
    { id: '2a', hoi: 'Một byte gồm bao nhiêu bit, và ghi được bao nhiêu giá trị khác nhau?', chon: ['8 bit, 256 giá trị', '8 bit, 8 giá trị', '10 bit, 1024 giá trị', '2 bit, 4 giá trị'], dung: 0, giai: 'Mỗi bit thêm vào làm số cách sắp gấp đôi: 2 mũ 8 = 256 giá trị, từ 0 tới 255.' },
    { id: '2b', hoi: 'Theo UTF-8, chuỗi “ệ” chiếm bao nhiêu byte?', chon: ['1', '2', '3', '4'], dung: 2, giai: 'Mã của “ệ” là 7879, nằm trong khoảng 2048–65535 nên UTF-8 dùng 3 byte.' },
    { id: '2c', hoi: 'Vì sao các bảng trong cơ sở dữ liệu của dự án dùng `utf8mb4` thay vì `utf8`?', chon: ['Vì `utf8mb4` nhanh hơn gấp 4 lần', 'Vì `utf8` cũ của MySQL chỉ chứa tối đa 3 byte mỗi ký tự, không lưu được emoji', 'Vì `utf8` không hỗ trợ tiếng Việt có dấu', 'Vì `utf8mb4` tự mã hoá dữ liệu cho an toàn'], dung: 1, giai: '“mb4” nghĩa là tối đa 4 byte. Emoji cần 4 byte; `utf8` cũ của MySQL chỉ có 3. Tiếng Việt có dấu thì cả hai đều chứa được (tối đa 3 byte).' },
    { id: '2d', hoi: 'Trang thiếu dòng `<meta charset="UTF-8">` và chữ “Phản ánh” hiện thành ký hiệu lạ. Chuyện gì đã xảy ra?', chon: ['Dữ liệu bị hacker sửa trên đường truyền', 'Máy chủ đã xoá mất dấu tiếng Việt', 'Phông chữ trên máy người xem bị hỏng', 'Byte vẫn đúng, nhưng trình duyệt đọc chúng theo một bảng mã khác'], dung: 3, giai: 'Các byte không đổi. Trình duyệt không biết bảng mã nên đoán sai, và đọc cùng dãy byte thành ký tự khác. Khai báo `charset` rõ ràng là đủ.' }
  ],
  them: [
    { k: 'thu', id: '2u', loai: 'js', cao: true,
      de: 'Thử thách: hai chuỗi dưới đây nhìn giống hệt nhau, nhưng máy so sánh `===` lại cho kết quả `false` (sai). In ra kết quả so sánh **sau khi** chuẩn hoá cả hai về dạng gọn NFC, để được `true`.',
      mau: ma`
        const a = 'Tiếp nhận';
        const b = 'Tiếp nhận'.normalize('NFD'); // cùng chữ, nhưng cất theo cách "rời"
        console.log(a === b);   // false
        // dòng của bạn: so sánh sau khi chuẩn hoá
      `,
      giai: ma`
        const a = 'Tiếp nhận';
        const b = 'Tiếp nhận'.normalize('NFD');
        console.log(a.normalize('NFC') === b.normalize('NFC'));
      `,
      giai_thich: '`normalize(\'NFC\')` gộp “e + dấu mũ + dấu sắc” về một mã duy nhất. Sau khi cả hai chuỗi cùng dạng, phép so sánh mới đúng như mắt người thấy.',
      goi_y: ['Gọi `.normalize(\'NFC\')` trên cả `a` và `b`.', 'Chỉ in một dòng: kết quả của phép so sánh `===`.'],
      kiem: [{ log: 'true' }, { log_so: 1, bao: 'Chỉ in một dòng (bỏ dòng in false của mã mẫu).' }, { ma_co: 'NFC' }] },
    { k: 'lien-ket', t: [
      { ten: 'MDN: UTF-8 (thuật ngữ, tiếng Anh)', url: 'https://developer.mozilla.org/en-US/docs/Glossary/UTF-8', loai: 'doc' },
      { ten: 'MDN: TextEncoder', url: 'https://developer.mozilla.org/en-US/docs/Web/API/TextEncoder', loai: 'doc' },
      { ten: 'Tìm video: “bit và byte là gì”', url: 'https://www.youtube.com/results?search_query=bit+v%C3%A0+byte+l%C3%A0+g%C3%AC', loai: 'video' }
    ] }
  ]
};
