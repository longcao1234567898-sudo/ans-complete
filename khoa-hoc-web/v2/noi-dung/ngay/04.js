'use strict';
const { ma } = require('../../cong-cu');
module.exports = {
  n: 4,
  muc_tieu: [
    'Hiểu tên miền là gì và DNS đổi tên miền thành địa chỉ IP thế nào',
    'Đọc được từng phần của một địa chỉ web (URL): giao thức, máy, cổng, đường dẫn, tham số, mảnh',
    'Nhận ra tên miền gốc thật để không bị lừa bởi trang giả',
    'Biết vì sao chữ tiếng Việt trong URL bị đổi thành các ký hiệu `%E1%BA%A3`'
  ],
  hoc: [
    { k: 'p', t: 'Hôm qua ta biết mỗi máy trên Internet có một địa chỉ IP. Nhưng không ai muốn bảo người dân “hãy vào `203.0.113.10`”. Người ta nhớ chữ tốt hơn số. **Tên miền** là cái tên dễ nhớ gắn với một địa chỉ IP, và **DNS** là hệ thống tra cứu tên ra số.' },
    { k: 'h', t: 'Tên miền đọc từ phải sang trái' },
    { k: 'p', t: 'Lấy tên `canbo-api.example.com`. Đọc từ **phải sang trái**: `com` là **đuôi** (tên miền cấp cao nhất; Việt Nam có `vn`, cơ quan nhà nước dùng `gov.vn`). `example` là tên mà chủ sở hữu đã đăng ký; ghép với đuôi thành **tên miền gốc** `example.com`. Phần bên trái nữa, `canbo-api`, là **tên miền con**, do chủ sở hữu tự đặt bao nhiêu cũng được: `www`, `api`, `canbo-api`…' },
    { k: 'p', t: 'Quy tắc quan trọng nhất để không bị lừa: **ai sở hữu tên miền gốc thì người đó điều khiển mọi tên miền con**. `example.com.hopthu-gia.vn` **không** thuộc `example.com`: đọc từ phải sang, tên miền gốc của nó là `hopthu-gia.vn`, còn `example.com` chỉ là tên miền con kẻ gian tự đặt cho giống. Kẻ lừa đảo giả danh cơ quan nhà nước rất hay dùng mẹo này.' },
    { k: 'h', t: 'DNS: danh bạ của Internet' },
    { k: 'p', t: 'Khi bạn gõ `www.example.com`, trình duyệt cần biết IP của nó. Nó hỏi theo thứ tự, gặp câu trả lời ở đâu thì dừng ở đó:' },
    { k: 'so', t: [
      '**Trí nhớ của chính máy bạn**: vừa tra gần đây thì còn nhớ.',
      '**Máy chủ DNS của nhà mạng** (Viettel, VNPT, FPT…), nơi cũng nhớ các tên nhiều người vừa hỏi.',
      'Nếu chưa ai biết, máy chủ DNS của nhà mạng hỏi lần lượt: máy chủ **gốc** (“ai quản đuôi `.com`?”), rồi máy chủ của **đuôi** (“ai quản `example.com`?”), rồi máy chủ của **chủ tên miền**, nơi có câu trả lời thật.',
      'Câu trả lời được nhớ trong một khoảng thời gian gọi là **TTL** (time to live), ví dụ 3600 giây. Hết hạn thì hỏi lại.'
    ] },
    { k: 'p', t: 'Chủ tên miền khai báo câu trả lời bằng các **bản ghi** (record). Hai loại hay gặp nhất: bản ghi **A** trỏ tên tới một địa chỉ IPv4, bản ghi **AAAA** trỏ tới một địa chỉ IPv6. Vì có TTL, khi bạn đổi bản ghi thì có nơi thấy ngay, có nơi phải chờ hết hạn mới thấy. Đó là lý do hướng dẫn triển khai hay dặn “chờ vài phút tới vài giờ”.' },
    { k: 'du-an', t: 'Tài liệu `docs/HUONG-DAN-TRIEN-KHAI.md` của dự án (mục B2) hướng dẫn thêm bản ghi A: `api` cho máy chủ người dân, `canbo-api` cho máy chủ cán bộ, `@` và `www` cho giao diện, **tất cả dưới cùng một tên miền gốc**. Lý do được ghi ngay đó: vé đăng nhập của cán bộ (cookie) chỉ được trình duyệt gửi kèm khi giao diện và máy chủ cùng tên miền gốc. Tài liệu cũng dặn **không bật lớp “proxy” của Cloudflare** cho các bản ghi này: thêm một lớp trung gian thì mọi người dân hiện chung một IP, và chặn spam theo IP (Ngày 3) hỏng hết.' },
    { k: 'h', t: 'Địa chỉ web (URL) có sáu phần' },
    { k: 'p', t: 'Một **URL** cho biết đầy đủ: đi bằng cách nào, tới máy nào, gõ cửa phòng nào, hỏi tài liệu nào, kèm câu hỏi gì. Bấm từng phần trong bản thử dưới đây để xem tên và ý nghĩa của nó, hoặc dán một URL bất kỳ vào.' },
    { k: 'widget', ten: 'tach-url', mau: 'https://api.example.com:8443/api/tra-cuu/K7M2QX?lang=vi#ket-qua' },
    { k: 'bang', dau: ['Phần', 'Trong ví dụ trên', 'Ý nghĩa'],
      dong: [
        ['Giao thức (scheme)', '`https:`', 'Cách nói chuyện. `https` là có mã hoá (Ngày 6).'],
        ['Máy (host)', '`api.example.com`', 'Tên miền, DNS đổi ra IP.'],
        ['Cổng (port)', '`8443`', 'Thường bị bỏ trống: `https` ngầm hiểu là 443, `http` là 80.'],
        ['Đường dẫn (path)', '`/api/tra-cuu/K7M2QX`', 'Tài liệu hay chức năng muốn dùng trên máy đó.'],
        ['Tham số (query)', '`?lang=vi`', 'Các cặp `tên=giá trị`, nối nhau bằng `&`.'],
        ['Mảnh (fragment)', '`#ket-qua`', 'Chỉ trình duyệt dùng, ví dụ để cuộn tới một mục. **Không gửi lên máy chủ.**']
      ] },
    { k: 'p', t: 'Điểm cuối trong bảng rất đáng nhớ: phần sau dấu `#` **không** bao giờ đi tới máy chủ. Trang học này dùng nó để nhớ bạn đang xem ngày nào (`#ngay-4`). Ngược lại, phần tham số sau dấu `?` **có** đi tới máy chủ, và thường được ghi vào nhật ký của máy chủ và proxy. Vì vậy **không bao giờ đặt thông tin nhạy cảm** (số điện thoại, nội dung tố giác) vào tham số của URL.' },
    { k: 'h', t: 'Chữ tiếng Việt trong URL' },
    { k: 'p', t: 'URL chỉ được chứa một nhóm nhỏ ký tự an toàn. Các ký tự khác, kể cả dấu cách và chữ có dấu, phải được **mã hoá phần trăm**: lấy từng byte UTF-8 của ký tự (Ngày 2) viết thành `%` kèm hai chữ số hệ 16. Chữ `ả` có 3 byte nên thành `%E1%BA%A3`; dấu cách thành `%20`. Trong JavaScript:' },
    { k: 'ma', ngon: 'js', t: ma`
      encodeURIComponent('Phản ánh');            // 'Ph%E1%BA%A3n%20%C3%A1nh'
      decodeURIComponent('Ph%E1%BA%A3n');        // 'Phản'
    ` },
    { k: 'canh', t: 'Hàm `encodeURIComponent` còn đổi cả `&`, `=`, `?` thành mã. Đây là điều tốt: nếu người dùng gõ chữ có dấu `&` vào ô tìm kiếm mà không mã hoá, dấu `&` đó sẽ bị hiểu nhầm là dấu nối hai tham số. Khi tự ghép URL từ dữ liệu người dùng, luôn mã hoá từng giá trị.' }
  ],
  lam: [
    { k: 'thu', id: '4t', loai: 'js',
      de: 'JavaScript có sẵn công cụ tách URL: `new URL(\'...\')`. Kết quả có các thuộc tính `.hostname` (máy), `.pathname` (đường dẫn), `.hash` (mảnh), và `.searchParams.get(\'ten\')` để lấy một tham số.\n\nIn ra ba dòng cho URL trong mã mẫu: **tên máy**, **đường dẫn**, và **giá trị của tham số `ma`**.',
      mau: ma`
        const u = new URL('https://www.example.com/tra-cuu?ma=K7M2QX&lang=vi#ket-qua');
        console.log(u.hash);   // '#ket-qua': thử chạy trước
        // in tên máy
        // in đường dẫn
        // in giá trị tham số ma
      `,
      giai: ma`
        const u = new URL('https://www.example.com/tra-cuu?ma=K7M2QX&lang=vi#ket-qua');
        console.log(u.hostname);
        console.log(u.pathname);
        console.log(u.searchParams.get('ma'));
      `,
      goi_y: ['Tên máy: `u.hostname`.', 'Đường dẫn: `u.pathname`, sẽ là `/tra-cuu`.', 'Tham số: `u.searchParams.get(\'ma\')`.'],
      kiem: [{ log: 'www.example.com' }, { log: '/tra-cuu' }, { log: 'K7M2QX' }] },
    { k: 'thu', id: '4t2', loai: 'js',
      de: 'Người dân tìm tin bằng từ khoá “phản ánh & góp ý”. Hãy ghép địa chỉ tìm kiếm **an toàn**: in ra chuỗi `\'/tim?q=\'` nối với từ khoá **đã mã hoá** bằng `encodeURIComponent`. Trong JavaScript, dấu `+` nối hai chuỗi.\n\nSau đó in thêm dòng thứ hai: giải mã ngược chuỗi `\'Ph%E1%BA%A3n%20%C3%A1nh\'` bằng `decodeURIComponent`.',
      mau: ma`
        const tuKhoa = 'phản ánh & góp ý';
        console.log('/tim?q=' + tuKhoa);   // SAI: dấu cách và & chưa được mã hoá
      `,
      giai: ma`
        const tuKhoa = 'phản ánh & góp ý';
        console.log('/tim?q=' + encodeURIComponent(tuKhoa));
        console.log(decodeURIComponent('Ph%E1%BA%A3n%20%C3%A1nh'));
      `,
      giai_thich: 'Kết quả dòng 1 là `/tim?q=ph%E1%BA%A3n%20%C3%A1nh%20%26%20g%C3%B3p%20%C3%BD`. Dấu `&` đã thành `%26`, nên máy chủ hiểu đúng đó là một phần của từ khoá chứ không phải dấu nối tham số.',
      goi_y: ['Bọc biến `tuKhoa` trong `encodeURIComponent(...)` trước khi nối.', 'Dòng 2: `console.log(decodeURIComponent(\'Ph%E1%BA%A3n%20%C3%A1nh\'));`'],
      kiem: [{ log: '/tim?q=ph%E1%BA%A3n%20%C3%A1nh%20%26%20g%C3%B3p%20%C3%BD', bao: 'Dòng 1 chưa đúng: nhớ mã hoá cả dấu cách và dấu &.' }, { log: 'Phản ánh' }, { ma_co: 'encodeURIComponent' }] },
    { k: 'may', tieu: 'Tra DNS bằng tay', buoc: [
      'Mở cửa sổ dòng lệnh như hôm qua. Gõ `nslookup example.com` rồi Enter. Dòng “Address” cuối cùng là IP của example.com (có thể có cả IPv4 và IPv6).',
      'Gõ `nslookup www.google.com`. Thường bạn thấy **nhiều** địa chỉ: các trang lớn có nhiều máy chủ ở nhiều nơi.',
      'Mở một trang bất kỳ, bấm vào thanh địa chỉ và đọc URL đầy đủ. Chỉ ra đâu là tên miền gốc, đâu là đường dẫn, có tham số hay mảnh không.',
      'Nếu đơn vị bạn đã có tên miền cho dự án, `nslookup` thử tên đó và so với IP máy chủ trong tài liệu triển khai.'
    ] },
    { k: 'tu-luan', id: '4-gia', de: 'Một người dân nhận tin nhắn: “Phản ánh của bạn cần bổ sung, vào https://hopthu.example.com.xac-minh-nhanh.vn/bo-sung”. Giải thích cho họ bằng lời dễ hiểu: vì sao đây **không** phải trang của đơn vị, dù có chữ “hopthu.example.com”?',
      goi_y: 'Ý cần có: đọc tên miền từ phải sang trái; tên miền gốc thật là `xac-minh-nhanh.vn`; phần `hopthu.example.com` bên trái chỉ là tên miền con kẻ gian tự đặt; chủ tên miền gốc điều khiển mọi tên miền con. Thêm điểm nếu khuyên kiểm tra tên miền gốc trước khi nhập thông tin và gõ thẳng địa chỉ quen thay vì bấm liên kết lạ.' }
  ],
  kiem: [
    { id: '4a', hoi: 'DNS làm việc gì?', chon: ['Mã hoá dữ liệu giữa trình duyệt và máy chủ', 'Chặn các trang web độc hại', 'Đổi tên miền thành địa chỉ IP', 'Lưu mật khẩu cho trình duyệt'], dung: 2, giai: 'DNS là “danh bạ”: tra tên miền ra địa chỉ IP để trình duyệt biết kết nối tới máy nào.' },
    { id: '4b', hoi: 'Trong URL `https://api.example.com/api/tra-cuu/K7M2QX?lang=vi#kq`, phần nào **không** được gửi lên máy chủ?', chon: ['`/api/tra-cuu/K7M2QX`', '`?lang=vi`', '`api.example.com`', '`#kq`'], dung: 3, giai: 'Mảnh sau dấu `#` chỉ trình duyệt dùng. Đường dẫn và tham số đều đi tới máy chủ, và hay bị ghi vào nhật ký.' },
    { id: '4c', hoi: 'Địa chỉ nào **thật sự** thuộc tên miền gốc `example.com`?', chon: ['`https://example.com.hopthu.vn/tra-cuu`', '`https://canbo-api.example.com/`', '`https://example-com.vn/`', '`https://hopthu-example.com/`'], dung: 1, giai: 'Đọc từ phải sang: chỉ `canbo-api.example.com` có tên miền gốc là `example.com`. Các địa chỉ còn lại thuộc `hopthu.vn`, `example-com.vn`, `hopthu-example.com`.' },
    { id: '4d', hoi: 'Vì sao không nên đặt số điện thoại người dân vào tham số URL như `?sdt=0938271645`?', chon: ['Vì tham số được gửi lên máy chủ và hay bị ghi vào nhật ký, lịch sử trình duyệt', 'Vì URL không chứa được chữ số', 'Vì làm trang tải chậm hơn', 'Vì DNS sẽ chặn URL đó'], dung: 0, giai: 'URL nằm lại ở nhiều nơi: nhật ký máy chủ, proxy, lịch sử trình duyệt. Dữ liệu nhạy cảm phải đi trong thân yêu cầu qua HTTPS (Ngày 5–6).' }
  ],
  them: [
    { k: 'thu', id: '4u', loai: 'js', cao: true,
      de: 'Thử thách: thay vì tự nối chuỗi, dùng `new URLSearchParams({ ... })` để tạo phần tham số. Nó tự mã hoá giúp bạn. In ra kết quả `.toString()` cho hai tham số `ma` là `K7M2QX` và `lang` là `vi`, theo đúng thứ tự đó.',
      mau: ma`
        const thamSo = new URLSearchParams({ });
        console.log(thamSo.toString());
      `,
      giai: ma`
        const thamSo = new URLSearchParams({ ma: 'K7M2QX', lang: 'vi' });
        console.log(thamSo.toString());
      `,
      giai_thich: 'Kết quả là `ma=K7M2QX&lang=vi`. Với chữ có dấu, `URLSearchParams` mã hoá dấu cách thành `+` thay vì `%20`; máy chủ hiểu cả hai.',
      goi_y: ['Bên trong `{ }` viết `ma: \'K7M2QX\', lang: \'vi\'`.'],
      kiem: [{ log: 'ma=K7M2QX&lang=vi' }] },
    { k: 'lien-ket', t: [
      { ten: 'MDN: Tên miền là gì', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics/What_is_a_domain_name', loai: 'doc' },
      { ten: 'MDN: URL là gì', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics/What_is_a_URL', loai: 'doc' },
      { ten: 'Tìm video: “DNS là gì”', url: 'https://www.youtube.com/results?search_query=DNS+l%C3%A0+g%C3%AC', loai: 'video' }
    ] }
  ]
};
