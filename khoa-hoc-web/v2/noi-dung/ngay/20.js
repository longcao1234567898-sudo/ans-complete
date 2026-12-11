'use strict';
const { ma } = require('../../cong-cu');
module.exports = {
  n: 20,
  muc_tieu: [
    'Viết phần head đầy đủ: viewport đúng cách, mô tả, thẻ chia sẻ Open Graph, màu giao diện, biểu tượng',
    'Hiểu Content Security Policy là danh sách cho phép mà trình duyệt thi hành, và vì sao dự án không viết script thẳng trong HTML',
    'Biết các tiêu đề bảo mật của trang (HSTS, chống nhúng khung, nosniff, Referrer-Policy, Permissions-Policy) và đọc được chúng',
    'Hiểu robots.txt chỉ là lời nhờ, không phải ổ khoá'
  ],
  hoc: [
    { k: 'p', t: 'Phần `<head>` không hiện ra trên trang, nhưng nó nói chuyện với rất nhiều bên: trình duyệt (vẽ thế nào, chặn gì), điện thoại (vừa màn hình chưa, màu thanh trạng thái), Google (trang nói về gì), Zalo và Facebook (xem trước khi chia sẻ). Hôm nay đi hết từng bên, và dừng lâu ở bên quan trọng nhất với dự án: **chính sách bảo mật** của trang.' },

    { k: 'h', t: 'Viewport: cho điện thoại biết trang này làm cho điện thoại' },
    { k: 'ma', ngon: 'html', t: ma`
      <meta name="viewport" content="width=device-width, initial-scale=1">
    ` },
    { k: 'p', t: 'Thiếu dòng này, điện thoại giả vờ màn hình rộng khoảng 980 px rồi thu nhỏ cả trang lại cho vừa: chữ bé như kiến. `width=device-width` bảo trình duyệt dùng đúng bề ngang thật của máy; `initial-scale=1` là không phóng, không thu lúc mở trang.' },
    { k: 'canh', t: 'Bạn sẽ gặp trên mạng những dòng viewport có thêm `maximum-scale=1, user-scalable=no`. Đừng chép. Chúng **cấm người dùng phóng to**, mà người mắt kém, người lớn tuổi cần chụm hai ngón để đọc. Chuẩn trợ năng WCAG coi đây là lỗi. Trang gửi tố giác phải đọc được với mọi người ([[17]]).' },

    { k: 'h', t: 'Tiêu đề, mô tả và xem trước khi chia sẻ' },
    { k: 'ma', ngon: 'html', t: ma`
      <title>Điểm Chạm An Ninh | Tiếp nhận ý kiến công dân trực tuyến</title>
      <meta name="description" content="Gửi phản ánh, tố giác tới Công an phường. Không cần để lại tên.">

      <meta property="og:title" content="Điểm Chạm An Ninh">
      <meta property="og:description" content="Tiếp nhận ý kiến công dân trực tuyến — gửi trong 1 phút">
      <meta property="og:type" content="website">
      <meta property="og:locale" content="vi_VN">
      <meta property="og:image" content="https://example.com/anh-chia-se.png">
    ` },
    { k: 'p', t: '`description` thường hiện thành dòng chữ nhỏ dưới tiêu đề trong kết quả Google. Các thẻ `og:` (Open Graph, chuẩn do Facebook đặt ra, Zalo cũng đọc) quyết định tấm thẻ xem trước khi ai đó dán đường dẫn vào cuộc trò chuyện: tiêu đề, mô tả, ảnh. Tệp `index.html` của dự án có đủ `og:title`, `og:description`, `og:type`, `og:locale`.' },
    { k: 'meo', t: 'Khi bạn dán một đường dẫn vào Zalo hay Messenger, **máy chủ của ứng dụng đó** tự mở đường dẫn để lấy tiêu đề và ảnh xem trước. Nghĩa là một bên thứ ba vừa ghé trang đó. Với trang công khai như trang chủ, chẳng sao. Với trang có nội dung riêng, đó là lý do tiêu đề và thẻ `og:` phải **chung chung**, không bao giờ mang nội dung riêng của người dùng ([[15]]).' },

    { k: 'h', t: 'Màu, biểu tượng và “cài như ứng dụng”' },
    { k: 'bang', dau: ['Dòng', 'Làm gì', 'Dự án đặt'],
      dong: [
        ['`<meta name="theme-color" content="…">`', 'Màu thanh trạng thái, thanh địa chỉ trên điện thoại', '`#1B5E20` (xanh lá đậm)'],
        ['`<link rel="icon" href="…">`', 'Biểu tượng nhỏ trên tab', '`/icons/icon.svg`'],
        ['`<link rel="apple-touch-icon" …>`', 'Biểu tượng khi lưu ra màn hình chính iPhone', 'cùng tệp SVG'],
        ['`<link rel="manifest" href="/manifest.json">`', 'Tệp mô tả để **cài web như một ứng dụng** (PWA): tên, màu, biểu tượng, mở toàn màn hình', '`"display": "standalone"`, `"lang": "vi"`']
      ] },
    { k: 'p', t: 'Bà con chỉ cần bấm “Thêm vào màn hình chính” là có biểu tượng Hộp thư như một ứng dụng, không qua kho ứng dụng. Phần service worker giúp ứng dụng chạy khi mất mạng sẽ học ở [[43]].' },

    { k: 'h', t: 'Script trong head: chặn vẽ, defer, module' },
    { k: 'p', t: 'Gặp `<script src="…">` thường, trình duyệt **dừng vẽ trang** để tải và chạy xong script đó. Thêm `defer` thì nó tải song song và chỉ chạy khi đã đọc xong HTML. `type="module"` (như `/src/main.tsx` của dự án) mặc định đã giống defer.' },
    { k: 'du-an', t: 'Dự án cố ý để `<script src="/theme-init.js">` **không** có defer. Script này đọc lựa chọn chế độ tối đã lưu và bật nó **trước khi** trang được vẽ; nếu chạy sau, người dùng chế độ tối sẽ thấy trang loé trắng một cái mỗi lần mở. Một đánh đổi có chủ đích: chịu chặn vẽ vài phần nghìn giây để không chói mắt. Chú thích trong `index.html` ghi đúng ý đó: “Không đặt defer/async — phải chạy xong trước khi vẽ.”' },

    { k: 'h', t: 'Content Security Policy: danh sách cho phép do trình duyệt canh' },
    { k: 'p', t: 'Ở [[15]] bạn đã thấy mầm của XSS: kẻ xấu tìm cách chèn mã của họ vào trang của bạn. **CSP** (Content Security Policy, chính sách bảo mật nội dung) là lớp bảo vệ thứ hai, phòng khi lớp thứ nhất có lỗ: trang khai báo trước “tôi chỉ chạy script từ những nguồn này, chỉ kết nối tới những máy này”, và **trình duyệt từ chối mọi thứ khác**.' },
    { k: 'ma', ngon: 'text', ten: 'Rút gọn từ CSP của dự án (public/_headers)', t: ma`
      default-src 'self';
      script-src 'self' https://challenges.cloudflare.com;
      connect-src 'self' https://<máy chủ API>;
      object-src 'none';
      base-uri 'self';
      form-action 'self';
      frame-ancestors 'none'
    ` },
    { k: 'bang', dau: ['Chỉ thị', 'Nghĩa'],
      dong: [
        ['`default-src \'self\'`', 'Mặc định chỉ tải từ chính tên miền của trang'],
        ['`script-src`', 'Script chỉ được từ trang này và từ Cloudflare (ô “không phải người máy”, [[79]]). **Không có `\'unsafe-inline\'`**: script viết thẳng trong HTML bị chặn'],
        ['`connect-src`', 'JavaScript chỉ được gọi tới các máy này. Mã độc lọt vào cũng **không gửi được dữ liệu ra máy của kẻ xấu**'],
        ['`object-src \'none\'`', 'Cấm plugin kiểu Flash, nguồn tấn công cũ'],
        ['`base-uri`, `form-action`', 'Cấm đổi gốc đường dẫn, cấm biểu mẫu gửi sang web lạ'],
        ['`frame-ancestors \'none\'`', 'Không web nào được nhúng trang này vào khung (chống bấm lừa)']
      ] },
    { k: 'p', t: 'Đây là **allow-list**, đúng luật 5 của dự án: liệt kê cái được phép, mọi thứ khác bị từ chối. Với tài sản cần bảo vệ nhất là danh tính người tố giác, dòng `connect-src` đặc biệt đáng giá: giả sử một ngày có kẻ chèn được script vào trang, script đó đọc được tên và số điện thoại đang gõ, nhưng **không có đường gửi chúng đi đâu**.' },
    { k: 'du-an', t: 'Vì CSP cấm script viết thẳng trong HTML, mọi đoạn script nhỏ của dự án phải nằm trong tệp riêng. Chú thích trong `public/theme-init.js` giải thích lựa chọn: có thể khai mã băm của script trong CSP, nhưng “mong manh, đổi một khoảng trắng là hỏng”; tách ra tệp riêng thì “chắc chắn, không phụ thuộc nội dung”. Và có một bài học thật: tệp `public/hien-du-phong.js` (lối thoát 3 giây hiện trang nếu ứng dụng lỗi) ghi rằng “Trước ND-059 đoạn này nằm trong index.html nên bị chặn im lặng — lối thoát chưa từng chạy.” CSP làm đúng việc của nó; chỉ là không ai để ý một tính năng đã chết.' },
    { k: 'du-an', t: 'Hai chú thích khác trong `public/_headers` đáng đọc. Một: tên miền máy chủ API trong `connect-src` phải **khớp tuyệt đối** với biến cấu hình của giao diện; lệch một ký tự là “trình duyệt chặn SẠCH mọi lời gọi API”, web hiện ra mà không gửi được tin. Hai: khi dự án bỏ hẳn dịch vụ AI bên ngoài (ADR-010), tên miền của dịch vụ đó bị xoá khỏi `connect-src` luôn, vì “Giữ lại tên miền đó nghĩa là để ngỏ đúng đường vừa bịt”.' },

    { k: 'h', t: 'Các tiêu đề bảo mật khác' },
    { k: 'p', t: 'CSP và những dòng dưới đây là **tiêu đề HTTP** máy chủ gửi kèm trang (nhớ [[5]]), không phải thẻ HTML. Một số có thể viết bằng `<meta http-equiv>`, nhưng đặt ở tiêu đề HTTP mới đủ mạnh: ví dụ `frame-ancestors` **không có tác dụng** khi viết trong thẻ meta.' },
    { k: 'bang', dau: ['Tiêu đề', 'Chặn gì', 'Dự án đặt'],
      dong: [
        ['`Strict-Transport-Security`', 'Bắt trình duyệt **luôn** dùng HTTPS với tên miền này, không cho hạ xuống HTTP để nghe lén ([[6]])', '2 năm, gồm cả tên miền con'],
        ['`X-Frame-Options: DENY`', 'Web khác nhúng trang mình vào một khung trong suốt rồi lừa người dùng bấm (clickjacking)', 'DENY'],
        ['`X-Content-Type-Options: nosniff`', 'Trình duyệt “đoán” một tệp chữ là script rồi chạy nó', 'nosniff'],
        ['`Referrer-Policy`', 'Lộ địa chỉ đầy đủ của trang khi bấm sang web khác ([[16]])', '`strict-origin-when-cross-origin`'],
        ['`Permissions-Policy`', 'Trang (hay khung nhúng) tự ý dùng máy ảnh, micro, vị trí, thanh toán', 'Chỉ chính trang được dùng máy ảnh (quét QR), micro (nói thay gõ), vị trí; thanh toán, USB thì cấm hẳn']
      ] },
    { k: 'du-an', t: 'Đầu tệp `public/_headers` có một lời dặn in hoa: tệp này chỉ Netlify đọc; cấu hình tương đương cho Vercel nằm ở `vercel.json`, cho máy chủ Nginx nằm ở `deploy/nginx/hop-thu-header.conf`. “SỬA MỘT NƠI THÌ PHẢI SỬA CẢ BA, nếu không một nơi sẽ chạy thiếu header bảo mật mà không ai nhận ra.” Và có bài kiểm thử soi cả ba. Đây lại là chuyện ở [[19]]: chép một thứ ra nhiều nơi thì phải có test giữ chúng khớp nhau. Phần máy chủ API dùng thư viện helmet để gắn tiêu đề tương tự ([[59]]).' },

    { k: 'h', t: 'robots.txt: lời nhờ, không phải ổ khoá' },
    { k: 'ma', ngon: 'text', ten: 'public/robots.txt của dự án (rút gọn)', t: ma`
      User-agent: *
      Disallow: /quan-tri
      Disallow: /dang-nhap
      Disallow: /tra-cuu
      Allow: /
    ` },
    { k: 'p', t: '`robots.txt` nhờ các máy thu thập **lịch sự** như Google đừng đưa những đường dẫn này vào kết quả tìm kiếm. Máy thu thập của kẻ xấu thì **không đọc hoặc cố tình làm ngược lại**. Hơn nữa, tệp này ai cũng mở được, nên nó còn vô tình chỉ đường: “khu quản trị ở `/quan-tri`”. Vậy nên nó chỉ dùng để giữ trang khỏi kết quả tìm kiếm, **không bao giờ** là lớp bảo vệ. Khu cán bộ của dự án được giữ bằng đăng nhập ([[63]]) và bằng một máy chủ riêng chỉ nghe trong mạng nội bộ ([[84]]); robots.txt chỉ là phép lịch sự thêm vào.' }
  ],
  lam: [
    { k: 'thu', id: '20t', loai: 'html',
      de: 'Phần head dưới đây thiếu nhiều thứ và có một dòng gây hại. Sửa cho đủ:\n\n1. Dòng viewport: **bỏ** `maximum-scale=1, user-scalable=no`, chỉ giữ `width=device-width, initial-scale=1`.\n2. Tiêu đề tab: `Hộp thư khu phố 3 | Gửi ý kiến trực tuyến`.\n3. `<meta name="description">` với nội dung tuỳ bạn.\n4. Bốn thẻ chia sẻ: `og:title`, `og:description`, `og:type` là `website`, `og:locale` là `vi_VN`.\n5. `<meta name="theme-color" content="#1B5E20">`.\n\nKhung xem không hiện các thẻ meta (chúng không bao giờ hiện), nên bộ chấm đọc thẳng mã của bạn.',
      mau: ma`
        <!doctype html>
        <html lang="vi">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
          <title>Trang chủ</title>
        </head>
        <body>
          <h1>Hộp thư khu phố 3</h1>
        </body>
        </html>
      `,
      giai: ma`
        <!doctype html>
        <html lang="vi">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>Hộp thư khu phố 3 | Gửi ý kiến trực tuyến</title>
          <meta name="description" content="Gửi phản ánh, tố giác tới Công an khu phố 3. Không cần để lại tên.">
          <meta property="og:title" content="Hộp thư khu phố 3">
          <meta property="og:description" content="Gửi ý kiến trực tuyến trong 1 phút">
          <meta property="og:type" content="website">
          <meta property="og:locale" content="vi_VN">
          <meta name="theme-color" content="#1B5E20">
        </head>
        <body>
          <h1>Hộp thư khu phố 3</h1>
        </body>
        </html>
      `,
      giai_thich: 'Thẻ `og:` dùng `property`, còn `description` và `theme-color` dùng `name`: dễ nhầm, và nhầm thì Zalo hay trình duyệt bỏ qua mà không báo. Muốn xem thẻ xem trước thật trông thế nào, các nền tảng có công cụ gỡ lỗi riêng (link cuối bài), nhưng chỉ dùng được với trang đã lên mạng.',
      goi_y: ['Viewport đúng: `content="width=device-width, initial-scale=1"`.', 'Thẻ chia sẻ: `<meta property="og:type" content="website">`, làm tương tự cho ba thẻ còn lại.', 'Đặt mọi thẻ mới trong head, sau dòng title.'],
      kiem: [{ ma_khong: 'user-scalable', bao: 'Vẫn còn user-scalable: người mắt kém không phóng to được.' }, { ma_khong: 'maximum-scale' }, { ma_co: 'width=device-width, initial-scale=1' }, { tieu_de: 'Hộp thư khu phố 3 | Gửi ý kiến trực tuyến' }, { ma_co: '<meta name="description" content="' }, { ma_co: 'property="og:title"' }, { ma_co: 'property="og:description"' }, { ma_co: '<meta property="og:type" content="website">' }, { ma_co: '<meta property="og:locale" content="vi_VN">' }, { ma_co: '<meta name="theme-color" content="#1B5E20">' }] },
    { k: 'thu', id: '20t2', loai: 'html',
      de: 'Trang này viết script thẳng trong HTML. Hãy làm nó sống được dưới CSP nghiêm như dự án:\n\n1. Thêm thẻ CSP vào head (viết đúng một dòng):\n`<meta http-equiv="Content-Security-Policy" content="default-src \'self\'; script-src \'self\'; object-src \'none\'; base-uri \'self\'; form-action \'self\'">`\n2. Script viết thẳng sẽ bị CSP chặn. Xoá khối `<script>…</script>` trong head, thay bằng `<script src="theme-init.js"></script>` (giả sử đoạn mã đã được chuyển sang tệp đó).\n3. Không được có `unsafe-inline` ở đâu cả.',
      mau: ma`
        <!doctype html>
        <html lang="vi">
        <head>
          <meta charset="utf-8">
          <title>Hộp thư khu phố 3</title>
          <script>
            if (localStorage.getItem('che-do') === 'toi') document.documentElement.classList.add('dark');
          </script>
        </head>
        <body>
          <h1>Hộp thư khu phố 3</h1>
        </body>
        </html>
      `,
      giai: ma`
        <!doctype html>
        <html lang="vi">
        <head>
          <meta charset="utf-8">
          <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'">
          <title>Hộp thư khu phố 3</title>
          <script src="theme-init.js"></script>
        </head>
        <body>
          <h1>Hộp thư khu phố 3</h1>
        </body>
        </html>
      `,
      giai_thich: 'Thẻ CSP nên đặt sớm trong head, trước mọi script. Trên dự án thật, CSP nằm ở tiêu đề HTTP (`public/_headers`) chứ không ở thẻ meta, vì tiêu đề HTTP áp dụng được cả những chỉ thị thẻ meta không làm được, như `frame-ancestors`. Đổi lại, thẻ meta tiện khi bạn không chỉnh được máy chủ.',
      goi_y: ['Dấu nháy đơn quanh `\'self\'` và `\'none\'` là bắt buộc trong CSP: không có nháy thì trình duyệt hiểu là một tên miền tên “self”.', 'Xoá cả ba dòng từ `<script>` tới `</script>`, rồi viết `<script src="theme-init.js"></script>` vào chỗ đó.'],
      kiem: [{ ma_co: 'http-equiv="Content-Security-Policy"' }, { ma_co: "default-src 'self'" }, { ma_co: "script-src 'self'" }, { ma_co: "object-src 'none'" }, { ma_co: '<script src="theme-init.js"></script>' }, { ma_khong: 'classList.add', bao: 'Đoạn script viết thẳng vẫn còn: CSP sẽ chặn nó.' }, { ma_khong: 'unsafe-inline' }] },
    { k: 'may', tieu: 'Đọc tiêu đề bảo mật của một trang thật', buoc: [
      'Mở một trang dịch vụ công bất kỳ. F12 → **Network** → tải lại trang (F5) → bấm dòng đầu tiên (chính trang HTML) → mục **Headers** → **Response Headers**. Tìm năm dòng: `strict-transport-security`, `content-security-policy`, `x-frame-options`, `x-content-type-options`, `referrer-policy`. Trang đó có mấy dòng?',
      'Trong Terminal: `curl -sI https://example.com` (chữ `I` hoa: chỉ lấy tiêu đề). So với trang ở bước 1.',
      'Mở `https://<một trang bất kỳ>/robots.txt`, ví dụ robots.txt của một trang báo lớn. Đọc xem họ nhờ Google tránh những đường dẫn nào. Rồi tự hỏi: danh sách này có giúp kẻ xấu biết chỗ nào đáng dò không?',
      'Trên điện thoại, mở một trang web có biểu tượng đẹp, chọn **Thêm vào màn hình chính**. Biểu tượng và tên lấy từ `manifest.json` và thẻ `apple-touch-icon` của trang đó.',
      'Nếu có mã dự án: mở `public/_headers` và đọc từng dòng chú thích đầu mỗi tiêu đề. Chỉ đọc, không sửa.'
    ] },
    { k: 'tu-luan', id: '20-robots', de: 'Tệp `robots.txt` của dự án có dòng `Disallow: /quan-tri`. Một bạn kết luận: “Vậy là kẻ xấu không tìm ra trang quản trị, khỏi lo.” Bạn trả lời thế nào? Nói rõ robots.txt dùng để làm gì, nó **không** làm được gì, và khu cán bộ thật sự được bảo vệ bằng những lớp nào.',
      goi_y: 'Ý đúng: robots.txt chỉ là lời nhờ cho máy thu thập lịch sự (Google) đừng đưa vào kết quả tìm kiếm; ai cũng đọc được tệp này; máy dò của kẻ xấu không tuân theo, thậm chí dùng nó làm bản đồ; không có tác dụng chặn truy cập. Lớp bảo vệ thật: đăng nhập cán bộ với mật khẩu mạnh, JWT ngắn hạn, khoá tài khoản (ngày 63), phân quyền theo vai trò và phạm vi hồ sơ (ngày 64), máy chủ cán bộ riêng chỉ nghe trong mạng nội bộ (ngày 84), nhật ký ghi lại mọi lần xem danh tính. Thêm điểm nếu nêu nguyên tắc: không dựa vào việc giấu đường dẫn (security through obscurity).' }
  ],
  kiem: [
    { id: '20a', hoi: 'Vì sao không nên thêm `user-scalable=no` vào thẻ viewport?', chon: ['Nó làm trang tải chậm', 'Nó cấm người dùng phóng to, người mắt kém và người lớn tuổi không đọc được', 'Nó làm hỏng chế độ tối', 'Google sẽ không tìm thấy trang'], dung: 1, giai: 'Chuẩn trợ năng coi việc cấm phóng to là lỗi. Trang gửi tố giác phải đọc được với mọi người.' },
    { id: '20b', hoi: 'Thẻ `og:title`, `og:image` dùng để làm gì?', chon: ['Tăng tốc tải trang', 'Bảo mật trang', 'Quyết định tấm thẻ xem trước khi dán đường dẫn vào Zalo, Facebook', 'Đổi chữ trên tab'], dung: 2, giai: 'Open Graph là chuẩn để mô tả trang cho các ứng dụng chia sẻ. Máy chủ của ứng dụng đó sẽ tự mở đường dẫn để đọc các thẻ này.' },
    { id: '20c', hoi: 'CSP không có `\'unsafe-inline\'` trong `script-src`. Hệ quả với dự án?', chon: ['Mọi đoạn script phải nằm trong tệp riêng; script viết thẳng trong HTML bị chặn', 'Trang không chạy được JavaScript', 'Chỉ chạy được script từ Google', 'Không ảnh hưởng gì'], dung: 0, giai: 'Vì thế theme-init.js và hien-du-phong.js là tệp riêng. Và vì thế lối thoát 3 giây trước ND-059 nằm trong index.html đã bị chặn im lặng.' },
    { id: '20d', hoi: 'Dòng `connect-src` trong CSP bảo vệ danh tính người tố giác thế nào?', chon: ['Nó mã hoá tên và số điện thoại', 'Nó chặn người dùng gõ sai', 'Nó ẩn trang khỏi Google', 'Kể cả khi mã độc lọt vào trang, trình duyệt không cho nó gửi dữ liệu tới máy nào ngoài danh sách cho phép'], dung: 3, giai: 'CSP là lớp thứ hai. Lớp thứ nhất (không để XSS lọt) có thể hỏng; khi đó connect-src vẫn chặn đường dữ liệu đi ra.' },
    { id: '20e', hoi: 'Vì sao `<script src="/theme-init.js">` của dự án cố ý **không** có defer?', chon: ['Vì defer không chạy trên điện thoại', 'Vì nó phải bật chế độ tối trước khi trang được vẽ, nếu không trang loé trắng', 'Vì CSP cấm defer', 'Vì tệp đó quá lớn'], dung: 1, giai: 'Một đánh đổi có chủ đích: chịu chặn vẽ một chút để không chói mắt người dùng chế độ tối.' },
    { id: '20f', hoi: '`X-Frame-Options: DENY` chống lại kiểu tấn công nào?', chon: ['Đoán mật khẩu', 'SQL injection', 'Web khác nhúng trang mình vào khung trong suốt rồi lừa người dùng bấm (clickjacking)', 'Nghe lén Wi-Fi'], dung: 2, giai: 'Trang cán bộ bị nhúng vào khung trong suốt, nút “Xoá” nằm ngay dưới một nút vô hại của trang lừa. DENY cấm mọi web nhúng trang này.' },
    { id: '20g', hoi: '`robots.txt` có dòng `Disallow: /quan-tri`. Điều nào đúng?', chon: ['Kẻ xấu không vào được /quan-tri', 'Trình duyệt sẽ chặn đường dẫn đó', 'Chỉ cán bộ đọc được robots.txt', 'Chỉ là lời nhờ máy tìm kiếm lịch sự; ai cũng đọc được tệp này, nên nó không phải lớp bảo vệ'], dung: 3, giai: 'Khu cán bộ được giữ bằng đăng nhập, phân quyền và máy chủ chỉ nghe nội bộ. Giấu đường dẫn không phải bảo mật.' },
    { id: '20h', hoi: 'Đầu tệp `public/_headers` dặn “SỬA MỘT NƠI THÌ PHẢI SỬA CẢ BA”. Ba nơi đó là gì và vì sao?', chon: ['Netlify (_headers), Vercel (vercel.json), Nginx (deploy/nginx/…): mỗi nơi chạy web đọc cấu hình riêng; lệch là một nơi thiếu tiêu đề bảo mật mà không ai hay', 'Ba trình duyệt Chrome, Firefox, Safari', 'Ba ngôn ngữ HTML, CSS, JS', 'Ba máy chủ dự phòng của cùng một nơi'], dung: 0, giai: 'Cùng một chính sách chép ra ba định dạng. Dự án có test soi cả ba để chúng không lệch nhau.' }
  ],
  them: [
    { k: 'thu', id: '20u', loai: 'html', cao: true,
      de: 'Thử thách: viết head cho **trang tra cứu**, nơi người gửi xem tin của mình đang xử lý tới đâu. Trang này không nên lên Google và không nên để lộ gì khi bị chia sẻ:\n\n1. Bộ khung đủ, `lang="vi"`, viewport đúng.\n2. Tiêu đề chung chung: `Tra cứu | Hộp thư khu phố 3` (không bao giờ có mã hay nội dung tin).\n3. `<meta name="robots" content="noindex, nofollow">`: nhờ máy tìm kiếm không lập chỉ mục trang.\n4. `<meta name="referrer" content="no-referrer">`: không gửi địa chỉ trang khi bấm sang nơi khác.\n5. **Không** có thẻ `og:image` (trang riêng không cần ảnh xem trước bắt mắt).',
      mau: ma`
        <!doctype html>
        <html lang="vi">
        <head>
          <!-- viết head ở đây -->
        </head>
        <body>
          <h1>Tra cứu tin đã gửi</h1>
        </body>
        </html>
      `,
      giai: ma`
        <!doctype html>
        <html lang="vi">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>Tra cứu | Hộp thư khu phố 3</title>
          <meta name="robots" content="noindex, nofollow">
          <meta name="referrer" content="no-referrer">
        </head>
        <body>
          <h1>Tra cứu tin đã gửi</h1>
        </body>
        </html>
      `,
      giai_thich: '`noindex` trong thẻ meta mạnh hơn robots.txt ở một điểm: máy tìm kiếm vẫn được vào trang nhưng được dặn đừng đưa vào kết quả, kể cả khi có web khác trỏ link tới. Nhưng cả hai vẫn chỉ là lời nhờ. Thứ bảo vệ thật nằm ở máy chủ: mã tra cứu đủ khó đoán, và phòng trao đổi với cán bộ còn đòi thêm mã PIN, có đếm số lần thử sai theo từng hồ sơ ([[78]]).',
      goi_y: ['Bắt đầu bằng charset, viewport, title như bài 20t.', 'Hai thẻ mới đều dùng `name=`: `name="robots"` và `name="referrer"`.', 'Đừng thêm bất kỳ thẻ `og:` nào có chữ image.'],
      kiem: [{ thuoc_tinh: 'html', ten_tt: 'lang', la: 'vi' }, { ma_co: 'width=device-width, initial-scale=1' }, { tieu_de: 'Tra cứu | Hộp thư khu phố 3' }, { ma_co: '<meta name="robots" content="noindex, nofollow">' }, { ma_co: '<meta name="referrer" content="no-referrer">' }, { ma_khong: 'og:image' }, { ma_khong: 'user-scalable' }] },
    { k: 'lien-ket', t: [
      { ten: 'MDN: thẻ meta viewport', url: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/name/viewport', loai: 'doc' },
      { ten: 'MDN: Content Security Policy (CSP)', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP', loai: 'bai' },
      { ten: 'OWASP: HTTP Security Response Headers Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html', loai: 'doc' },
      { ten: 'Giao thức Open Graph (ogp.me)', url: 'https://ogp.me/', loai: 'doc' },
      { ten: 'web.dev: Web app manifest', url: 'https://web.dev/learn/pwa/web-app-manifest', loai: 'bai' },
      { ten: 'Google: giới thiệu robots.txt', url: 'https://developers.google.com/search/docs/crawling-indexing/robots/intro', loai: 'doc' },
      { ten: 'Tìm video: “Content Security Policy giải thích”', url: 'https://www.youtube.com/results?search_query=Content+Security+Policy+explained', loai: 'video' }
    ] }
  ]
};
