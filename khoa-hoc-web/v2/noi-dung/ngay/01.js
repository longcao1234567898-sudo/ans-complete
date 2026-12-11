'use strict';
const { ma } = require('../../cong-cu');
module.exports = {
  n: 1,
  muc_tieu: [
    'Hiểu lập trình là gì: viết chỉ dẫn **chính xác** để máy làm theo',
    'Biết một trang web có ba phần: giao diện, máy chủ, cơ sở dữ liệu, và tìm thấy ba phần đó trong dự án Hộp Thư An Ninh Số',
    'Chạy dòng mã JavaScript đầu tiên ngay trên trang này',
    'Nắm cách học mỗi ngày trong 90 ngày để không bỏ cuộc giữa chừng'
  ],
  hoc: [
    { k: 'p', t: 'Chào bạn. Trong 90 ngày tới, mỗi ngày khoảng một tiếng, bạn sẽ đi từ chỗ chưa biết gì tới chỗ **đọc hiểu được** và **tự sửa nhỏ được** dự án Hộp Thư An Ninh Số của chính bạn. Hôm nay chưa có gì khó. Hôm nay chỉ cần hiểu ba điều: lập trình là gì, một trang web gồm những gì, và học thế nào cho đều.' },
    { k: 'h', t: 'Lập trình là viết chỉ dẫn cho máy' },
    { k: 'p', t: 'Máy tính rất nhanh nhưng không tự nghĩ. Nó làm **đúng từng chữ** bạn viết, không đoán ý bạn. Lập trình là viết ra những chỉ dẫn đủ chính xác để máy làm theo mà không cần hỏi lại.' },
    { k: 'p', t: 'Hãy nghĩ tới một công thức nấu ăn. Người nấu giỏi đọc “nêm vừa ăn” là hiểu. Máy thì không: nó cần “cho 5 gam muối, khuấy 30 giây”. Nếu bạn viết thiếu một bước, máy không bỏ qua cho bạn, nó dừng lại và báo **lỗi**. Lỗi không có nghĩa là bạn kém. Lỗi là máy đang nói: “chỗ này tôi không hiểu”. Người lập trình lâu năm vẫn gặp lỗi mỗi ngày; khác biệt là họ đã quen **đọc** thông báo lỗi thay vì sợ nó.' },
    { k: 'p', t: 'Chỉ dẫn được viết bằng một **ngôn ngữ lập trình**. Trong khoá này bạn chủ yếu dùng **JavaScript** (đọc là “gia-va-xờ-críp”), vì nó chạy được ở cả trình duyệt lẫn máy chủ, và dự án của bạn viết bằng nó. Đây là một dòng JavaScript:' },
    { k: 'ma', ngon: 'js', t: ma`
      console.log('Xin chào, Hộp Thư An Ninh Số!');
    ` },
    { k: 'p', t: 'Đọc từ trái sang phải: `console` là “bảng điều khiển”, nơi chương trình in chữ ra cho người lập trình xem. `.log` nghĩa là “ghi ra”. Phần trong ngoặc tròn là thứ cần ghi, ở đây là một đoạn chữ đặt trong dấu nháy đơn. Dấu chấm phẩy ở cuối báo hết một câu lệnh. Bạn sẽ chạy chính dòng này ở phần Làm bên dưới.' },
    { k: 'h', t: 'Một trang web gồm ba phần' },
    { k: 'p', t: 'Khi người dân mở trang Hộp Thư An Ninh Số trên điện thoại và gửi một phản ánh, có ba phần cùng làm việc:' },
    { k: 'bang', dau: ['Phần', 'Chạy ở đâu', 'Việc của nó', 'Trong dự án của bạn', 'Học ở'],
      dong: [
        ['**Giao diện** (frontend)', 'Trình duyệt trên máy người dân', 'Vẽ trang, nhận chữ người dân gõ, gửi đi', 'Thư mục `src/`: React + TypeScript', 'Phần 3–7'],
        ['**Máy chủ** (backend)', 'Máy chủ của đơn vị', 'Nhận yêu cầu, **kiểm tra**, quyết định cho hay không', 'Thư mục `server/src/`: Node.js + Express', 'Phần 8'],
        ['**Cơ sở dữ liệu**', 'Cũng trên máy chủ', 'Cất giữ phản ánh lâu dài, có trật tự', 'MySQL, các tệp trong `database/`', 'Phần 9']
      ] },
    { k: 'p', t: 'Ba phần này nói chuyện với nhau qua **mạng**. Giao diện gửi một “lá thư” tới máy chủ, máy chủ đọc, kiểm, cất vào cơ sở dữ liệu rồi gửi thư trả lời có mã tra cứu. Cả Phần 1 sẽ đi theo đúng lá thư đó: nó được viết bằng gì, đi qua đường nào, ai niêm phong nó.' },
    { k: 'du-an', t: 'Tệp hướng dẫn của dự án bạn (`CLAUDE.md`) mở đầu bằng câu: “Tài sản cần bảo vệ nhất: danh tính người tố giác. Không phải tiền, không phải uptime.” Uptime là thời gian trang chạy không gián đoạn. Câu này sẽ quay lại suốt 90 ngày: mỗi khi học một kỹ thuật mới, ta sẽ hỏi “nó giúp hay hại việc giữ kín người tố giác?”' },
    { k: 'h', t: 'Lộ trình 90 ngày' },
    { k: 'so', t: [
      '**Ngày 1–8 · Web chạy thế nào.** Máy tính lưu chữ ra sao, Internet, tên miền, HTTP, HTTPS.',
      '**Ngày 9–14 · Bộ đồ nghề.** Cài công cụ, dòng lệnh, VS Code, Git để lưu lịch sử mã.',
      '**Ngày 15–26 · HTML và CSS.** Dựng và tô điểm trang Gửi phản ánh.',
      '**Ngày 27–45 · JavaScript.** Từ biến, hàm, mảng tới bắt sự kiện, gọi máy chủ, mã hoá ngay trên trình duyệt, gửi được cả khi mất mạng.',
      '**Ngày 46–55 · TypeScript và React.** Đúng bộ công cụ giao diện của dự án.',
      '**Ngày 56–74 · Máy chủ và cơ sở dữ liệu.** Express, IP thật, giới hạn tần suất, kiểm đầu vào, mật khẩu, JWT, MySQL, đếm an toàn khi nhiều người cùng gửi.',
      '**Ngày 75–90 · Hệ thống thật.** Từng lớp bảo vệ người tố giác trong dự án của bạn: băm, mã hoá, chống người máy và tin rác, mã xác minh SMS, ẩn danh, nhật ký cán bộ, kiểm thử, triển khai. Và đọc trọn dự án.'
    ] },
    { k: 'p', t: 'Mỗi phần mở đầu bằng một video ngắn có phụ đề. Xem video trước để có bức tranh chung, rồi mới vào bài từng ngày.' },
    { k: 'h', t: 'Học thế nào cho đều' },
    { k: 'p', t: 'Mỗi ngày có cùng một nhịp, khoảng 60 đến 75 phút: **Ôn nhanh** vài câu của ngày trước, **Học** phần chữ, **Làm** bài thực hành ngay trên trang, **Kiểm tra** bốn câu, rồi viết **Ghi chú** bằng lời của bạn. Tiến độ được lưu lại; hôm sau mở trang là thấy ngày cần học tiếp.' },
    { k: 'ds', t: [
      '**Đều quan trọng hơn nhiều.** Một tiếng mỗi ngày tốt hơn bảy tiếng ngày Chủ nhật. Não cần ngủ để ghi nhớ.',
      '**Gõ lại, đừng dán.** Gõ từng ký tự giúp tay và mắt quen với dấu ngoặc, dấu chấm phẩy.',
      '**Đọc lỗi từ dòng đầu tiên.** Thông báo lỗi thường nói đúng dòng và đúng lý do. Trang này còn giải nghĩa lỗi sang tiếng Việt.',
      '**Viết ghi chú bằng lời của mình.** Giải thích được cho người khác là đã hiểu.'
    ] },
    { k: 'meo', ten: 'Quy tắc 15 phút', t: 'Kẹt một chỗ thì tự thử 15 phút: đọc lại đề, đọc lỗi, thử thu nhỏ vấn đề. Quá 15 phút vẫn kẹt thì bấm **Gợi ý**, hoặc **Hỏi Claude** (ô bên phải mỗi ngày). Đừng ngồi kẹt cả buổi: đó là cách nhanh nhất để chán.' },
    { k: 'canh', t: 'Trang này chạy mã của bạn trong một “bản thử” an toàn: không có gì gửi đi đâu thật, không đụng tới dự án thật. Bạn cứ thử sai thoải mái.' }
  ],
  lam: [
    { k: 'thu', id: '1t', loai: 'js',
      de: 'Chạy dòng mã đầu tiên của bạn. Ở ô bên trái, gõ (đừng dán) đúng dòng này rồi bấm **▶ Chạy**:\n\n`console.log(\'Xin chào, Hộp Thư An Ninh Số!\');`\n\nChữ in ra sẽ hiện ở “Bảng điều khiển” bên phải. Xong thì bấm **Chấm bài**.',
      mau: ma`
        // Dòng bắt đầu bằng hai dấu gạch chéo là "chú thích": máy bỏ qua, chỉ để người đọc.
        // Gõ lệnh của bạn ở dòng dưới:

      `,
      giai: ma`
        console.log('Xin chào, Hộp Thư An Ninh Số!');
      `,
      goi_y: ['Bắt đầu bằng chữ `console`, rồi dấu chấm, rồi `log`.', 'Chữ cần in phải nằm trong dấu nháy: `\'Xin chào…\'`. Nháy mở và nháy đóng phải cùng loại.', 'Nếu thấy lỗi “Invalid or unexpected token”, kiểm tra xem bàn phím có tự đổi nháy thẳng `\'` thành nháy cong `’` không.'],
      kiem: [{ log_co: 'Xin chào', bao: 'Chưa thấy dòng nào có chữ “Xin chào”.' }, { ma_co: 'console.log' }, { khong_loi: true }] },
    { k: 'thu', id: '1t2', loai: 'js',
      de: 'Máy tính rất giỏi tính toán. Viết **ba** dòng `console.log`:\n\n1. In ra tên của bạn (chữ, nằm trong nháy).\n2. In ra kết quả của `90 * 60`: số phút nếu bạn học mỗi ngày một tiếng trong 90 ngày. Viết phép tính **không có nháy**, máy sẽ tự tính.\n3. In ra kết quả của `90 * 60 / 60`: đổi số phút đó ra giờ.',
      mau: ma`
        console.log('Tên tôi là ...');
        // dòng 2: in kết quả 90 * 60
        // dòng 3: in kết quả 90 * 60 / 60
      `,
      giai: ma`
        console.log('Tên tôi là Minh');
        console.log(90 * 60);
        console.log(90 * 60 / 60);
      `,
      giai_thich: 'Chữ đặt trong nháy được in nguyên văn. Phép tính không có nháy thì máy tính ra kết quả trước rồi mới in. Thử đặt `90 * 60` vào trong nháy xem: máy sẽ in đúng mấy ký tự đó, không tính gì cả.',
      goi_y: ['Mỗi `console.log(...)` in ra một dòng. Bạn cần ba dòng.', 'Dấu nhân trong lập trình là `*`, dấu chia là `/`.', 'Dòng 2 là `console.log(90 * 60);`'],
      kiem: [{ log: '5400', bao: 'Chưa thấy dòng 5400. Phép tính phải nằm ngoài dấu nháy.' }, { log: '90' }, { log_so: 3 }] },
    { k: 'may', tieu: 'Chuẩn bị cho 90 ngày', buoc: [
      'Chọn **một giờ cố định** mỗi ngày (ví dụ 20:00–21:00) và đặt nhắc trên điện thoại.',
      'Lưu trang này vào dấu trang (bookmark) của trình duyệt trên máy tính.',
      'Chuẩn bị một cuốn sổ tay hoặc một tệp ghi chú: ghi các từ mới, mỗi từ một dòng.',
      'Trên máy tính, tạo một thư mục tên `hoc-web` ở chỗ dễ tìm (ví dụ trong Documents). Ngày 9 ta sẽ cài công cụ và làm việc trong thư mục này.'
    ] },
    { k: 'tu-luan', id: '1-vi-sao', de: 'Viết 3–5 câu: Vì sao bạn học lập trình? Sau 90 ngày, bạn muốn **tự làm được** việc gì với dự án Hộp Thư An Ninh Số (ví dụ: tự sửa một dòng chữ trên trang, tự đọc hiểu một lỗi, tự kiểm một bản vá)?',
      goi_y: 'Một câu trả lời tốt có mục tiêu cụ thể, đo được (ví dụ “tự sửa được câu chữ trên trang Gửi phản ánh”), có lý do thật của người học, và thực tế với 90 giờ học. Khen điểm cụ thể; nếu mục tiêu quá rộng thì gợi ý chia nhỏ.' }
  ],
  kiem: [
    { id: '1a', hoi: 'Câu nào mô tả đúng nhất “lập trình”?', chon: ['Làm cho máy tính tự đoán ý người dùng', 'Viết chỉ dẫn đủ chính xác để máy làm theo từng bước', 'Thiết kế hình ảnh đẹp cho trang web', 'Sửa phần cứng máy tính khi bị hỏng'], dung: 1, giai: 'Máy làm đúng từng chữ ta viết và không tự đoán. Lập trình là viết chỉ dẫn đủ chính xác để không cần đoán.' },
    { id: '1b', hoi: 'Trong dự án Hộp Thư An Ninh Số, phần nào chạy trên trình duyệt của người dân?', chon: ['Thư mục `server/src/` (Express)', 'Cơ sở dữ liệu MySQL', 'Thư mục `src/` (React + TypeScript)', 'Thư mục `database/`'], dung: 2, giai: '`src/` là giao diện (frontend), được tải về và chạy trong trình duyệt. `server/src/` chạy trên máy chủ của đơn vị; MySQL cất dữ liệu.' },
    { id: '1c', hoi: 'Chạy `console.log(90 * 60)` thì bảng điều khiển hiện gì?', chon: ['5400', '90 * 60', 'console.log(90 * 60)', 'Báo lỗi vì thiếu dấu nháy'], dung: 0, giai: 'Phép tính không nằm trong nháy nên máy tính ra 5400 rồi mới in. Nếu viết `\'90 * 60\'` (có nháy) thì mới in nguyên văn.' },
    { id: '1d', hoi: 'Theo tệp hướng dẫn của dự án, tài sản cần bảo vệ nhất là gì?', chon: ['Tiền của đơn vị', 'Thời gian trang chạy không gián đoạn (uptime)', 'Giao diện đẹp', 'Danh tính người tố giác'], dung: 3, giai: 'CLAUDE.md viết: “Tài sản cần bảo vệ nhất: danh tính người tố giác. Không phải tiền, không phải uptime.” Lộ danh tính là hậu quả không hoàn tác được.' }
  ],
  them: [
    { k: 'thu', id: '1u', loai: 'js', cao: true,
      de: 'Thử thách: dùng `console.log` in ra **tổng số phút** của cả khoá nếu bạn học 60 phút trong 50 ngày đầu và 75 phút trong 40 ngày sau. Chỉ in một dòng, là kết quả của một phép tính (đừng tự tính nhẩm rồi gõ số).',
      mau: ma`
        // một dòng console.log với một phép tính
      `,
      giai: ma`
        console.log(60 * 50 + 75 * 40);
      `,
      giai_thich: 'Máy nhân trước, cộng sau, giống quy tắc toán ở trường: 3000 + 3000 = 6000 phút, tức 100 giờ.',
      goi_y: ['Hai phép nhân, nối với nhau bằng dấu `+`.', 'Máy tự nhân trước cộng sau, không cần ngoặc.'],
      kiem: [{ log: '6000' }, { log_so: 1 }, { ma_co: '*' }] },
    { k: 'lien-ket', t: [
      { ten: 'MDN: JavaScript là gì? (tiếng Anh, có thể bật dịch tự động của trình duyệt)', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/What_is_JavaScript', loai: 'doc' },
      { ten: 'Tìm video: “lập trình là gì cho người mới bắt đầu”', url: 'https://www.youtube.com/results?search_query=l%E1%BA%ADp+tr%C3%ACnh+l%C3%A0+g%C3%AC+cho+ng%C6%B0%E1%BB%9Di+m%E1%BB%9Bi+b%E1%BA%AFt+%C4%91%E1%BA%A7u', loai: 'video', ghi: 'Xem một video 10–15 phút bất kỳ, rồi so với phần Học hôm nay.' }
    ] }
  ]
};
