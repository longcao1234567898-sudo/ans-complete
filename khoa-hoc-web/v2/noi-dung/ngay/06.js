'use strict';
const { ma } = require('../../cong-cu');
module.exports = {
  n: 6,
  muc_tieu: [
    'Hiểu vì sao HTTP thường là “bưu thiếp” ai trên đường cũng đọc được',
    'Biết HTTPS cho ba thứ: giữ kín, chống sửa, và chứng minh đúng máy chủ (chứng chỉ)',
    'Biết HTTPS **không** che được gì: tên miền, thời điểm, dung lượng',
    'Đọc được tiêu đề HSTS của dự án và hiểu vì sao nó cần'
  ],
  hoc: [
    { k: 'p', t: 'Hôm qua bạn đã thấy một yêu cầu HTTP là chữ thường: `POST /api/submissions`, rồi nguyên văn nội dung phản ánh. Giờ hãy tưởng tượng lá thư đó đi qua Wi-Fi quán cà phê, qua bộ định tuyến của toà nhà, qua nhà mạng, qua vài trạm trung chuyển. **Ở mỗi chặng, ai điều khiển thiết bị đều đọc được**, và còn sửa được. HTTP thường giống một tấm **bưu thiếp**: không có phong bì.' },
    { k: 'p', t: 'Với một hệ thống nhận tố giác, điều này không chấp nhận được. Nội dung tố giác, số điện thoại, ảnh bằng chứng phải được niêm phong từ lúc rời điện thoại người dân tới lúc vào máy chủ. **HTTPS** làm việc đó: nó là HTTP đi bên trong một đường hầm mã hoá tên **TLS**.' },
    { k: 'h', t: 'HTTPS cho ba thứ' },
    { k: 'bang', dau: ['Thứ', 'Nghĩa là', 'Nếu thiếu thì'],
      dong: [
        ['**Giữ kín** (mã hoá)', 'Người ở giữa chỉ thấy các byte vô nghĩa', 'Chủ Wi-Fi đọc được nội dung tố giác'],
        ['**Toàn vẹn**', 'Sửa một byte trên đường là bên nhận phát hiện ngay', 'Kẻ ở giữa chèn mã độc vào trang, đổi số điện thoại đường dây nóng'],
        ['**Xác thực**', 'Chứng minh bạn đang nói chuyện với đúng `example.com`', 'Kẻ gian dựng máy giả, nhận hết thư thay máy thật']
      ] },
    { k: 'p', t: 'Cái thứ ba hay bị quên nhưng quan trọng nhất. Mã hoá kỹ tới đâu cũng vô ích nếu bạn mã hoá rồi gửi thẳng cho kẻ giả mạo. Vì vậy máy chủ phải trình ra một **chứng chỉ** (certificate), giống một tấm căn cước điện tử.' },
    { k: 'h', t: 'Chứng chỉ: căn cước của máy chủ' },
    { k: 'p', t: 'Chứng chỉ ghi: tên miền nó dành cho, ngày bắt đầu và ngày hết hạn, và chữ ký của một **tổ chức cấp chứng chỉ** (CA, certificate authority). Trình duyệt và hệ điều hành có sẵn danh sách các CA đáng tin. Khi kết nối, trình duyệt kiểm ba điều: chứng chỉ có đúng tên miền đang mở không, còn hạn không, có chữ ký của một CA đáng tin không. Sai một điều là trình duyệt hiện trang cảnh báo đỏ.' },
    { k: 'p', t: 'Ngày nay chứng chỉ **miễn phí** nhờ tổ chức Let’s Encrypt. Chứng chỉ của họ chỉ có hạn ngắn, khoảng 90 ngày, nên phải được **gia hạn tự động**. Công cụ tên **certbot** làm việc đó: lấy chứng chỉ, gắn vào máy chủ web Nginx, và tự gia hạn trước khi hết hạn. Hạn ngắn là cố ý: nếu khoá bị lộ thì thiệt hại cũng ngắn.' },
    { k: 'du-an', t: 'Tệp `deploy/nginx/hop-thu-giao-dien.conf` của dự án hướng dẫn chạy `certbot --nginx -d …` để lấy chứng chỉ, và dặn không chép đè tệp đó nữa, vì certbot đã tự thêm phần HTTPS vào. Ở [[88]] bạn sẽ đi trọn quy trình này.' },
    { k: 'h', t: 'Mã hoá hoạt động ra sao (đủ để hiểu)' },
    { k: 'p', t: 'Có hai kiểu khoá. **Khoá đối xứng**: một khoá dùng cho cả khoá và mở, như chìa khoá nhà. Nhanh, nhưng làm sao đưa chìa cho bên kia mà không ai chép được? **Khoá bất đối xứng**: một cặp gồm khoá **công khai** (ai cũng có, chỉ dùng để khoá) và khoá **bí mật** (chỉ chủ giữ, dùng để mở). Giống một ổ khoá bấm: ai cũng bấm khoá được, chỉ người có chìa mới mở được.' },
    { k: 'p', t: 'TLS dùng cả hai. Lúc bắt đầu, hai bên dùng kiểu bất đối xứng để thống nhất một khoá đối xứng mới mà người ở giữa không đoán được. Sau đó toàn bộ dữ liệu được mã hoá bằng khoá đối xứng đó cho nhanh. Bạn không phải tự viết phần này: trình duyệt và Nginx đã làm sẵn. Việc của bạn là **bật nó đúng và không bao giờ tắt**.' },
    { k: 'h', t: 'HTTPS che được gì, không che được gì' },
    { k: 'ds', t: [
      '**Che được**: đường dẫn, tham số, tiêu đề, thân, cookie. Người ở giữa không biết bạn gửi gì, gửi tới trang nào của máy chủ.',
      '**Không che được**: **tên miền** đang kết nối, địa chỉ IP, **thời điểm** và **dung lượng** dữ liệu. Người quản trị mạng của một cơ quan vẫn thấy “máy này vừa kết nối tới `api.example.com` lúc 21:04 và gửi khoảng 2 MB”.'
    ] },
    { k: 'canh', t: 'Biểu tượng **ổ khoá** trên thanh địa chỉ chỉ có nghĩa là đường truyền tới **tên miền đó** được mã hoá. Nó **không** nói trang đó tử tế. Trang lừa đảo cũng lấy được chứng chỉ miễn phí cho tên miền của chúng. Luôn đọc tên miền gốc (Ngày 4) trước khi tin.' },
    { k: 'h', t: 'Không cho quay lại HTTP: HSTS' },
    { k: 'p', t: 'Nếu người dân gõ `example.com` không kèm `https://`, lần đầu trình duyệt có thể thử HTTP trước. Kẻ ở giữa có thể chen vào đúng khoảnh khắc đó. Để chặn, máy chủ gửi kèm một tiêu đề tên **HSTS** (`Strict-Transport-Security`): “trong thời gian này, với tên miền này, chỉ được dùng HTTPS”. Từ lần sau, trình duyệt tự đổi mọi liên kết sang HTTPS mà không thử HTTP nữa.' },
    { k: 'ma', ngon: 'text', ten: 'deploy/nginx/hop-thu-header.conf (trích)', t: ma`
      add_header Strict-Transport-Security "max-age=63072000; includeSubDomains; preload" always;
    ` },
    { k: 'p', t: '`max-age` tính bằng giây: 63.072.000 giây là 2 năm. `includeSubDomains` áp luôn cho mọi tên miền con (`api.`, `canbo-api.`). `preload` cho phép đưa tên miền vào danh sách cài sẵn trong trình duyệt. Máy chủ Express của dự án cũng đặt đúng giá trị này qua thư viện **helmet** (`server/src/index.js`), để dù đi đường nào tiêu đề vẫn có.' },
    { k: 'luat', t: 'Tài liệu triển khai của dự án ghi: trang giao diện chạy HTTPS thì **không được** gọi máy chủ bằng HTTP thường, trình duyệt sẽ chặn (gọi là “mixed content”, nội dung trộn). Vì vậy cả giao diện lẫn hai máy chủ đều cần tên miền và chứng chỉ, không có ngoại lệ.' }
  ],
  lam: [
    { k: 'thu', id: '6t', loai: 'js',
      de: 'Trước khi đưa lên mạng, một kỹ thuật viên liệt kê các địa chỉ mà giao diện sẽ gọi. Dùng `new URL(...)` và thuộc tính `.protocol` để in ra, với **từng** địa chỉ, `true` nếu nó dùng HTTPS và `false` nếu không. `.protocol` của một địa chỉ HTTPS là chuỗi `\'https:\'` (có dấu hai chấm).',
      mau: ma`
        const api = 'https://api.example.com/api/submissions';
        const canBo = 'https://canbo-api.example.com/api/admin';
        const anh = 'http://example.com/anh/bang-chung.jpg';
        console.log(new URL(api).protocol);   // thử chạy để xem .protocol trông thế nào
        // in true/false cho từng địa chỉ
      `,
      giai: ma`
        const api = 'https://api.example.com/api/submissions';
        const canBo = 'https://canbo-api.example.com/api/admin';
        const anh = 'http://example.com/anh/bang-chung.jpg';
        console.log(new URL(api).protocol === 'https:');
        console.log(new URL(canBo).protocol === 'https:');
        console.log(new URL(anh).protocol === 'https:');
      `,
      giai_thich: 'Dấu `===` so sánh hai giá trị và cho `true` hoặc `false`. Địa chỉ thứ ba dùng `http:` nên một trang HTTPS sẽ không được tải nó: đó là nội dung trộn.',
      goi_y: ['So sánh: `new URL(api).protocol === \'https:\'`', 'Ba dòng `console.log`, mỗi dòng cho một địa chỉ. Bỏ dòng in `.protocol` mẫu đi.'],
      kiem: [{ log: 'true' }, { log: 'false' }, { log_so: 3 }, { ma_co: '===' }] },
    { k: 'thu', id: '6t2', loai: 'js',
      de: 'Chứng chỉ Let’s Encrypt có hạn khoảng 90 ngày. Hãy tính số ngày giữa ngày cấp và ngày hết hạn. Hai ngày trừ nhau trong JavaScript cho ra số **mili giây**; một ngày có `24 * 60 * 60 * 1000` mili giây.\n\nIn ra số ngày của chứng chỉ trong mã mẫu, rồi in ra số **giây** của HSTS `max-age` đổi sang **ngày** (63072000 giây).',
      mau: ma`
        const capNgay = new Date('2026-12-01');
        const hetHan = new Date('2027-03-01');
        const motNgay = 24 * 60 * 60 * 1000;
        console.log(hetHan - capNgay);   // số mili giây: thử chạy
        // in số ngày của chứng chỉ
        // in 63072000 giây là bao nhiêu ngày
      `,
      giai: ma`
        const capNgay = new Date('2026-12-01');
        const hetHan = new Date('2027-03-01');
        const motNgay = 24 * 60 * 60 * 1000;
        console.log((hetHan - capNgay) / motNgay);
        console.log(63072000 / (24 * 60 * 60));
      `,
      giai_thich: 'Từ 1/12/2026 tới 1/3/2027 là 90 ngày. 63.072.000 giây là 730 ngày, đúng 2 năm. Certbot thường gia hạn khi chứng chỉ còn khoảng 30 ngày, nên nếu tự động gia hạn hỏng, bạn còn vài tuần để phát hiện.',
      goi_y: ['Ngoặc tròn quan trọng: `(hetHan - capNgay) / motNgay`.', 'Đổi giây ra ngày: chia cho `24 * 60 * 60` (không có `* 1000`, vì đây là giây chứ không phải mili giây).'],
      kiem: [{ log: '90' }, { log: '730' }] },
    { k: 'may', tieu: 'Xem chứng chỉ của một trang thật', buoc: [
      'Mở một trang HTTPS bất kỳ, ví dụ trang ngân hàng hoặc cổng dịch vụ công bạn hay dùng.',
      'Bấm biểu tượng bên trái thanh địa chỉ (ổ khoá hoặc nút cài đặt trang), chọn mục kiểu “Kết nối an toàn” → “Chứng chỉ hợp lệ”.',
      'Đọc ba thông tin: chứng chỉ **cấp cho** tên miền nào, **do ai cấp** (CA), **hiệu lực** tới ngày nào.',
      'Gõ địa chỉ trang đó với `http://` ở đầu (không có s). Quan sát: trình duyệt tự chuyển sang `https://`. Đó là chuyển hướng 301 hoặc HSTS đang làm việc.'
    ] },
    { k: 'tu-luan', id: '6-o-khoa', de: 'Một người dân nói: “Trang này có ổ khoá xanh nên chắc chắn là trang của công an.” Bạn sẽ giải thích lại thế nào, bằng 3–4 câu dễ hiểu? Nên khuyên họ kiểm tra thêm điều gì?',
      goi_y: 'Ý đúng: ổ khoá chỉ nói đường truyền tới tên miền đó được mã hoá, không nói chủ trang là ai hay có tử tế không; trang lừa đảo cũng có chứng chỉ miễn phí; cần đọc tên miền gốc (ví dụ đuôi gov.vn của cơ quan nhà nước, tên miền đơn vị công bố chính thức); gõ trực tiếp địa chỉ quen thay vì bấm liên kết lạ.' }
  ],
  kiem: [
    { id: '6a', hoi: 'Một trang chỉ dùng HTTP (không có S). Người quản lý Wi-Fi quán cà phê làm được gì?', chon: ['Không làm được gì vì Wi-Fi có mật khẩu', 'Chỉ biết tên trang, không biết nội dung', 'Đọc và sửa được nội dung gửi đi, nhận về', 'Chỉ đọc được nếu có mật khẩu của trang'], dung: 2, giai: 'HTTP là chữ thường, không mã hoá. Ai điều khiển thiết bị trên đường đều đọc và sửa được.' },
    { id: '6b', hoi: 'Chứng chỉ HTTPS dùng để làm gì là chính?', chon: ['Tăng tốc độ tải trang', 'Chặn virus trên máy người dùng', 'Lưu mật khẩu của người dùng', 'Chứng minh máy chủ đúng là chủ của tên miền đang mở'], dung: 3, giai: 'Chứng chỉ được một CA đáng tin ký, chứng minh máy chủ đúng là của tên miền đó, để ta không mã hoá rồi gửi nhầm cho kẻ giả mạo.' },
    { id: '6c', hoi: 'Khi người dân gửi tố giác qua HTTPS, người ở giữa đường truyền **vẫn** thấy được gì?', chon: ['Tên miền đang kết nối, thời điểm và dung lượng dữ liệu', 'Nội dung tố giác', 'Số điện thoại trong thân yêu cầu', 'Đường dẫn `/api/submissions` và tham số'], dung: 0, giai: 'HTTPS che nội dung, đường dẫn, tiêu đề; nhưng tên miền, IP, thời điểm và dung lượng vẫn lộ ra.' },
    { id: '6d', hoi: 'Tiêu đề `Strict-Transport-Security: max-age=63072000; includeSubDomains` nói với trình duyệt điều gì?', chon: ['Lưu trang vào bộ nhớ đệm trong 2 năm', 'Trong 2 năm, với tên miền này và mọi tên miền con, chỉ được dùng HTTPS', 'Chỉ cho phép người dùng trong nước truy cập', 'Mã hoá dữ liệu lưu trên ổ cứng của máy chủ'], dung: 1, giai: 'HSTS buộc trình duyệt luôn dùng HTTPS, kể cả khi người dùng gõ `http://`; `includeSubDomains` áp cho cả `api.`, `canbo-api.`.' }
  ],
  them: [
    { k: 'thu', id: '6u', loai: 'js', cao: true,
      de: 'Thử thách: viết mã **tự đọc** giá trị `max-age` từ chuỗi tiêu đề HSTS rồi đổi ra số ngày. Gợi ý các bước: cắt chuỗi theo `\';\'` để lấy phần đầu `\'max-age=63072000\'`, cắt tiếp theo `\'=\'` để lấy `\'63072000\'`, đổi chuỗi thành số bằng `Number(...)`, rồi chia ra ngày. In ra một dòng duy nhất: số ngày.',
      mau: ma`
        const hsts = 'max-age=63072000; includeSubDomains; preload';
        // các bước của bạn
      `,
      giai: ma`
        const hsts = 'max-age=63072000; includeSubDomains; preload';
        const phanDau = hsts.split(';')[0];
        const giay = Number(phanDau.split('=')[1]);
        console.log(giay / 86400);
      `,
      giai_thich: '`split` trả về danh sách; `[0]` lấy phần đầu, `[1]` lấy phần sau dấu bằng. `Number(\'63072000\')` biến chữ thành số để chia được. 86400 là số giây trong một ngày.',
      goi_y: ['`hsts.split(\';\')[0]` cho `\'max-age=63072000\'`.', 'Tiếp tục `.split(\'=\')[1]` cho `\'63072000\'` (vẫn là chữ).', 'Một ngày có 86400 giây.'],
      kiem: [{ log: '730' }, { log_so: 1 }, { ma_co: 'split' }, { ma_khong: '730', bao: 'Đừng gõ sẵn 730: hãy để mã tự tính.' }] },
    { k: 'lien-ket', t: [
      { ten: 'Let’s Encrypt: cách hoạt động (tiếng Việt có sẵn trên trang)', url: 'https://letsencrypt.org/how-it-works/', loai: 'doc' },
      { ten: 'MDN: Strict-Transport-Security', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Strict-Transport-Security', loai: 'doc' },
      { ten: 'MDN: Nội dung trộn (mixed content)', url: 'https://developer.mozilla.org/en-US/docs/Web/Security/Mixed_content', loai: 'doc' },
      { ten: 'Tìm video: “HTTPS hoạt động như thế nào”', url: 'https://www.youtube.com/results?search_query=HTTPS+ho%E1%BA%A1t+%C4%91%E1%BB%99ng+nh%C6%B0+th%E1%BA%BF+n%C3%A0o', loai: 'video' }
    ] }
  ]
};
