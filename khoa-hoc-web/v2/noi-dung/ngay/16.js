'use strict';
const { ma } = require('../../cong-cu');
module.exports = {
  n: 16,
  muc_tieu: [
    'Dùng đúng tiêu đề, đoạn văn, chữ nhấn mạnh theo nghĩa, không theo hình dạng',
    'Viết liên kết an toàn: chữ có nghĩa, mở tab mới có rel="noopener noreferrer", biết chữ hiển thị có thể nói dối',
    'Chèn ảnh có alt, kích thước; hiểu ảnh chụp mang toạ độ GPS và cách dự án xoá nó',
    'Dựng danh sách và bảng đúng cấu trúc để máy đọc màn hình đọc được'
  ],
  hoc: [
    { k: 'p', t: 'Hôm qua bạn dựng bộ khung. Hôm nay đổ nội dung vào: chữ, liên kết, ảnh, danh sách, bảng. Mỗi thứ có một phần tử riêng, và mỗi phần tử có một hai điều cần làm đúng, vì sai thì người khiếm thị, người dùng điện thoại cũ, hoặc chính người tố giác chịu thiệt.' },

    { k: 'h', t: 'Tiêu đề và đoạn văn' },
    { k: 'p', t: 'Có sáu cấp tiêu đề, từ `<h1>` (lớn nhất) tới `<h6>`. Đoạn văn là `<p>`. Ba quy tắc:' },
    { k: 'so', t: [
      'Mỗi trang **một** `h1`, nói trang này là gì.',
      '**Không nhảy cấp**: sau `h2` là `h3`, không nhảy thẳng xuống `h4` chỉ vì thích chữ nhỏ hơn. Cỡ chữ là việc của CSS.',
      'Không dùng tiêu đề để làm chữ to cho đẹp. Người dùng máy đọc màn hình hay **nhảy từ tiêu đề này sang tiêu đề khác** để lướt trang, nên tiêu đề phải là mục lục thật.'
    ] },
    { k: 'p', t: 'Nhấn mạnh cũng theo nghĩa: `<strong>` là **quan trọng** (máy đọc có thể đọc nhấn giọng), `<em>` là *nhấn ý*. Còn `<b>` và `<i>` chỉ là in đậm, in nghiêng cho đẹp, không mang nghĩa. Câu “<strong>Việc khẩn cấp, gọi 113</strong>” phải dùng `strong`. `<br>` chỉ dùng cho chỗ xuống dòng thật sự thuộc về nội dung, như địa chỉ hay bài thơ; muốn cách đoạn thì dùng hai `p`.' },

    { k: 'h', t: 'Liên kết' },
    { k: 'bang', dau: ['Kiểu href', 'Ví dụ', 'Đi đâu'],
      dong: [
        ['Tuyệt đối', '`https://dichvucong.gov.vn`', 'Trang ở tên miền khác, ghi đủ giao thức.'],
        ['Tương đối', '`/tra-cuu`, `huong-dan.html`', 'Trang trong cùng web. Có `/` đầu là tính từ gốc tên miền.'],
        ['Neo trong trang', '`#cau-hoi-3`', 'Cuộn tới phần tử có `id="cau-hoi-3"` trên chính trang này.'],
        ['Gọi, nhắn, thư', '`tel:113`, `sms:…`, `mailto:…`', 'Mở ứng dụng tương ứng trên máy.']
      ] },
    { k: 'p', t: '**Chữ của liên kết phải tự nói nó dẫn đi đâu.** “Bấm vào đây” là chữ tệ: người dùng máy đọc màn hình hay mở danh sách mọi liên kết trên trang, và họ sẽ nghe mười lần “bấm vào đây”. Viết “Tra cứu tin đã gửi” thì ai cũng hiểu.' },
    { k: 'h', t: 'Mở tab mới: target và rel' },
    { k: 'ma', ngon: 'html', t: ma`
      <a href="https://example.com/bai-viet" target="_blank" rel="noopener noreferrer">Đọc bài gốc</a>
    ` },
    { k: 'ds', t: [
      '`target="_blank"`: mở ở tab mới, trang của mình vẫn còn.',
      '`noopener`: tab mới **không được điều khiển** tab cũ. Thiếu nó (ở trình duyệt cũ), trang lạ có thể dùng `window.opener` để lặng lẽ đổi tab của bạn sang một trang đăng nhập giả. Trình duyệt mới đã tự bật, nhưng ghi rõ vẫn là thói quen tốt.',
      '`noreferrer`: không gửi kèm tiêu đề `Referer`, tức **địa chỉ trang bạn vừa đứng**, cho trang kia biết.'
    ] },
    { k: 'du-an', t: 'Thẻ tin tức của dự án (`src/components/News/NewsCard.tsx`) mở bài gốc đúng như trên: `target="_blank"` kèm `rel="noopener noreferrer"`. Ngoài ra tệp `public/_headers` đặt cho cả web `Referrer-Policy: strict-origin-when-cross-origin`: khi đi sang trang khác, trình duyệt chỉ báo **tên miền** của web, không báo đường dẫn đầy đủ. Đường dẫn có thể mang thông tin, ví dụ trang tra cứu một hồ sơ cụ thể; tên miền thì không.' },
    { k: 'canh', t: 'Chữ hiển thị của liên kết **có thể nói dối**. `<a href="https://dichvucong-gov.example.net">https://dichvucong.gov.vn</a>` hiện ra chữ trông chính chủ, nhưng bấm vào lại sang trang khác hẳn. Đây là mánh lừa đảo phổ biến trong tin nhắn và thư. Trên máy tính, rê chuột lên liên kết và nhìn góc dưới bên trái trình duyệt để thấy địa chỉ thật; trên điện thoại, nhấn giữ. Đọc tên miền gốc như đã học ở [[4]].' },
    { k: 'du-an', t: 'Liên kết ra ngoài cũng **mục đi theo thời gian**. Dự án từng có liên kết tới một trang thời tiết của cơ quan nhà nước; một ngày, địa chỉ đó bị chuyển hướng sang trang cờ bạc. Phiên P153 đã gỡ liên kết. Bài học: liên kết ra ngoài là lời giới thiệu của đơn vị với bà con, nên phải được kiểm lại định kỳ, không phải viết một lần là xong.' },

    { k: 'h', t: 'Ảnh' },
    { k: 'ma', ngon: 'html', t: ma`
      <img src="hinh/khu-pho.svg" alt="Biển tên khu phố 3 bên đường" width="320" height="180" loading="lazy">
    ` },
    { k: 'bang', dau: ['Thuộc tính', 'Vì sao cần'],
      dong: [
        ['`src`', 'Đường dẫn tới tệp ảnh.'],
        ['`alt`', 'Chữ thay thế: máy đọc màn hình đọc nó, và nó hiện ra khi ảnh không tải được (mạng yếu, sai đường dẫn). Ảnh chỉ để trang trí thì viết `alt=""` (rỗng, không bỏ hẳn) để máy đọc bỏ qua.'],
        ['`width`, `height`', 'Trình duyệt giữ sẵn chỗ trước khi ảnh tải xong, nên chữ bên dưới **không bị nhảy** khi ảnh hiện ra. Người đang định bấm nút sẽ không bấm nhầm.'],
        ['`loading="lazy"`', 'Ảnh ở xa phía dưới chỉ tải khi người dùng cuộn gần tới: tiết kiệm dung lượng 3G/4G.']
      ] },
    { k: 'p', t: 'Định dạng thường gặp: **JPEG** cho ảnh chụp, **PNG** cho hình có nền trong suốt, **SVG** cho hình vẽ bằng nét (phóng to bao nhiêu cũng nét, như ảnh trên), **WebP** gọn hơn JPEG khoảng một phần tư tới một phần ba. Ảnh nền trang dự phòng của dự án là tệp `.webp`.' },
    { k: 'canh', t: 'Ảnh chụp bằng điện thoại thường mang theo **siêu dữ liệu EXIF**: giờ chụp, tên máy, và nếu bật định vị thì cả **toạ độ GPS** nơi chụp. Người tố giác chụp ảnh từ cửa sổ nhà mình rồi gửi đi nguyên tệp, là gửi kèm luôn vị trí nhà mình.' },
    { k: 'du-an', t: 'Dự án xử lý chuyện này **ngay trên điện thoại người gửi**, trước khi ảnh rời máy. Hàm `compressImageFile` trong `src/utils/helpers.ts` vẽ lại ảnh lên một tấm canvas rồi xuất ra tệp JPEG mới; tệp mới chỉ có điểm ảnh, mọi EXIF cũ bị bỏ lại. Hàm còn từ chối ảnh có số điểm ảnh bất thường (lúc viết bài là quá 40 triệu điểm, hoặc cạnh dài quá 10.000) vì loại ảnh đó có thể làm treo trình duyệt. Biểu mẫu ghi một dòng cho bà con yên tâm: “Ảnh tự động xoá vị trí GPS trước khi gửi.” Chú thích trong mã giải thích vì sao phải nói ra: “vì sợ lộ mà không dám gửi thì mất chứng cứ quan trọng.”' },
    { k: 'du-an', t: 'Một chuyện riêng tư khác ẩn trong thẻ `img`: mỗi ảnh lấy từ **web khác** là một yêu cầu gửi tới máy chủ của người khác, kèm địa chỉ IP và giờ mở trang. Cùng lý do đó, dự án **không tải phông chữ từ Google Fonts** (ND-053) mà đóng gói phông đi cùng bản build: “tải từ Google thì Google biết IP và giờ người mở trang gửi tố giác.”' },

    { k: 'h', t: 'Danh sách' },
    { k: 'bang', dau: ['Phần tử', 'Dùng khi', 'Ví dụ'],
      dong: [
        ['`<ol>` + `<li>`', 'Thứ tự **có ý nghĩa**', 'Các bước gửi phản ánh'],
        ['`<ul>` + `<li>`', 'Thứ tự không quan trọng', 'Những điều không cần mang theo'],
        ['`<dl>` + `<dt>` + `<dd>`', 'Cặp **thuật ngữ và giải thích**', 'Hỏi đáp, từ điển']
      ] },
    { k: 'ma', ngon: 'html', t: ma`
      <ol>
        <li>Chọn nhóm việc</li>
        <li>Viết nội dung
          <ul>
            <li>Ở đâu, khi nào</li>
            <li>Chuyện gì đã xảy ra</li>
          </ul>
        </li>
        <li>Gửi và ghi lại mã tra cứu</li>
      </ol>
    ` },
    { k: 'p', t: 'Danh sách con phải nằm **bên trong** một `li`, không nằm thẳng trong `ol`. Máy đọc màn hình báo trước “danh sách 3 mục”, nên người nghe biết còn bao nhiêu bước; một chuỗi `p` đánh số tay thì không làm được việc đó.' },

    { k: 'h', t: 'Bảng: chỉ cho dữ liệu có hàng và cột' },
    { k: 'ma', ngon: 'html', t: ma`
      <table>
        <caption>Tin mới nhận hôm nay</caption>
        <thead>
          <tr>
            <th scope="col">Mã hồ sơ</th>
            <th scope="col">Loại</th>
            <th scope="col">Khu phố</th>
            <th scope="col">Trạng thái</th>
          </tr>
        </thead>
        <tbody>
          <tr><td>HS-0412</td><td>Phản ánh</td><td>2</td><td>Mới</td></tr>
          <tr><td>HS-0413</td><td>Góp ý</td><td>3</td><td>Đang xử lý</td></tr>
        </tbody>
      </table>
    ` },
    { k: 'ds', t: [
      '`caption`: tên bảng, máy đọc đọc đầu tiên.',
      '`thead` / `tbody`: phần đầu và phần thân, giúp trình duyệt và CSS phân biệt.',
      '`th scope="col"`: ô tiêu đề **của cột**. Khi người khiếm thị đi tới ô “Đang xử lý”, máy đọc biết đọc kèm “Trạng thái”. `scope="row"` dùng cho tiêu đề của hàng.',
      '`tr` là một hàng, `td` là một ô dữ liệu.'
    ] },
    { k: 'meo', t: 'Bảng ví dụ trên cố ý **không có cột họ tên hay số điện thoại**. Một bảng danh sách chỉ nên hiện điều cần cho việc đang làm: phân loại, chia việc, theo dõi trạng thái. Nguyên tắc này sẽ quay lại nhiều lần: phân quyền ở [[64]], ẩn danh ở [[83]]. Ngày xưa người ta dùng bảng để chia bố cục trang; ngày nay bố cục là việc của CSS ([[23]]), bảng chỉ dành cho dữ liệu.' }
  ],
  lam: [
    { k: 'thu', id: '16t', loai: 'html',
      de: 'Hoàn thiện thẻ tin tức này:\n\n1. Thêm thuộc tính `alt` mô tả ảnh (ví dụ `Biển tên khu phố 3 bên đường`), cùng `width="320"` và `height="180"`.\n2. Liên kết “Đọc bài gốc” phải mở ở tab mới **và** có `rel="noopener noreferrer"`.\n3. Đổi chữ liên kết thứ hai từ “bấm vào đây” thành chữ có nghĩa: `Xem lịch tiếp công dân`.\n\nThử gõ sai đường dẫn ảnh (ví dụ `hinh/khu-pho2.svg`) để thấy alt hiện ra thay ảnh, rồi sửa lại.',
      mau: ma`
        <article>
          <img src="hinh/khu-pho.svg">
          <h2>Khu phố 3 lắp thêm đèn đường</h2>
          <p>Sau phản ánh của bà con, tuyến hẻm tối đã có đèn.</p>
          <a href="https://example.com/den-duong">Đọc bài gốc</a>
          <p>Muốn gặp trực tiếp cán bộ? <a href="/lich-tiep">bấm vào đây</a></p>
        </article>
      `,
      giai: ma`
        <article>
          <img src="hinh/khu-pho.svg" alt="Biển tên khu phố 3 bên đường" width="320" height="180">
          <h2>Khu phố 3 lắp thêm đèn đường</h2>
          <p>Sau phản ánh của bà con, tuyến hẻm tối đã có đèn.</p>
          <a href="https://example.com/den-duong" target="_blank" rel="noopener noreferrer">Đọc bài gốc</a>
          <p>Muốn gặp trực tiếp cán bộ? <a href="/lich-tiep">Xem lịch tiếp công dân</a></p>
        </article>
      `,
      giai_thich: 'Thứ tự các thuộc tính trong một thẻ không quan trọng. `rel` có hai từ cách nhau bằng dấu cách, nên bắt buộc có nháy. Liên kết `/lich-tiep` ở cùng web nên không cần mở tab mới.',
      goi_y: ['Ảnh: `<img src="hinh/khu-pho.svg" alt="…" width="320" height="180">`.', 'Liên kết ngoài cần thêm hai thuộc tính: `target="_blank"` và `rel="noopener noreferrer"`.', 'Chữ “bấm vào đây” nằm giữa `<a href="/lich-tiep">` và `</a>`.'],
      kiem: [{ thuoc_tinh: 'img', ten_tt: 'alt' }, { thuoc_tinh: 'img', ten_tt: 'width', la: '320' }, { thuoc_tinh: 'img', ten_tt: 'height', la: '180' }, { thuoc_tinh: 'a[href^="https://"]', ten_tt: 'target', la: '_blank' }, { thuoc_tinh: 'a[href^="https://"]', ten_tt: 'rel', la: 'noopener noreferrer' }, { chu: 'a[href="/lich-tiep"]', co_chu: 'Xem lịch tiếp công dân' }, { ma_khong: 'bấm vào đây', bao: 'Vẫn còn chữ “bấm vào đây”.' }] },
    { k: 'thu', id: '16t2', loai: 'html',
      de: 'Trang hướng dẫn đang đánh số bước bằng tay trong từng đoạn `p`. Hãy viết lại cho đúng cấu trúc:\n\n1. Năm bước thành một `ol`, mỗi bước một `li` (bỏ số tay ở đầu).\n2. Bước 3 có danh sách con `ul` gồm hai mục: `Ở đâu, khi nào` và `Chuyện gì đã xảy ra`.\n3. Phần “Hỏi nhanh” thành một `dl`: hai cặp `dt`/`dd`.',
      mau: ma`
        <h2>Gửi phản ánh trong 5 bước</h2>
        <p>1. Mở trang Gửi ý kiến</p>
        <p>2. Chọn nhóm việc</p>
        <p>3. Viết nội dung: ở đâu, khi nào, chuyện gì đã xảy ra</p>
        <p>4. Chọn gửi ẩn danh hay để lại số điện thoại</p>
        <p>5. Gửi và ghi lại mã tra cứu</p>

        <h2>Hỏi nhanh</h2>
        <p>Có phải để lại tên không? Không bắt buộc.</p>
        <p>Mất mã tra cứu thì sao? Gửi tin mới và ghi rõ là bổ sung cho tin trước.</p>
      `,
      giai: ma`
        <h2>Gửi phản ánh trong 5 bước</h2>
        <ol>
          <li>Mở trang Gửi ý kiến</li>
          <li>Chọn nhóm việc</li>
          <li>Viết nội dung
            <ul>
              <li>Ở đâu, khi nào</li>
              <li>Chuyện gì đã xảy ra</li>
            </ul>
          </li>
          <li>Chọn gửi ẩn danh hay để lại số điện thoại</li>
          <li>Gửi và ghi lại mã tra cứu</li>
        </ol>

        <h2>Hỏi nhanh</h2>
        <dl>
          <dt>Có phải để lại tên không?</dt>
          <dd>Không bắt buộc.</dd>
          <dt>Mất mã tra cứu thì sao?</dt>
          <dd>Gửi tin mới và ghi rõ là bổ sung cho tin trước.</dd>
        </dl>
      `,
      giai_thich: 'Bộ chọn `ol > li` của bộ chấm chỉ đếm các `li` là con trực tiếp của `ol`, nên hai mục trong `ul` không bị tính nhầm thành bước. Trình duyệt tự đánh số 1–5; bạn chèn thêm một bước ở giữa thì số tự dồn, không phải sửa tay.',
      goi_y: ['Mở `<ol>` trước bước đầu, đóng `</ol>` sau bước cuối; mỗi dòng thành `<li>…</li>` và bỏ chữ số đầu.', '`ul` con phải nằm bên trong `<li>` của bước 3, trước `</li>`.', '`dl` chứa xen kẽ `<dt>câu hỏi</dt>` và `<dd>trả lời</dd>`.'],
      kiem: [{ co: 'ol > li', it_nhat: 5 }, { co: 'ol > li > ul > li', it_nhat: 2 }, { chu: 'ol li ul li', co_chu: 'Chuyện gì đã xảy ra' }, { co: 'dl > dt', it_nhat: 2 }, { co: 'dl > dd', it_nhat: 2 }, { khong_co: 'ol > p' }, { ma_khong: '>1.', bao: 'Còn số đánh tay ở đầu bước 1: ol tự đánh số rồi.' }] },
    { k: 'thu', id: '16t3', loai: 'html',
      de: 'Dựng bảng thống kê tuần cho trang cán bộ, đủ để máy đọc màn hình đọc được:\n\n1. `caption`: `Tin nhận trong tuần`.\n2. `thead` có một hàng gồm 3 ô tiêu đề cột (`th` có `scope="col"`): `Loại`, `Số tin`, `Đã xử lý`.\n3. `tbody` có 3 hàng: Phản ánh 6 / 4, Tố giác 4 / 2, Góp ý 2 / 2.',
      mau: ma`
        <table>
          <!-- caption, thead, tbody -->
        </table>
      `,
      giai: ma`
        <table>
          <caption>Tin nhận trong tuần</caption>
          <thead>
            <tr>
              <th scope="col">Loại</th>
              <th scope="col">Số tin</th>
              <th scope="col">Đã xử lý</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>Phản ánh</td><td>6</td><td>4</td></tr>
            <tr><td>Tố giác</td><td>4</td><td>2</td></tr>
            <tr><td>Góp ý</td><td>2</td><td>2</td></tr>
          </tbody>
        </table>
      `,
      giai_thich: 'Muốn chặt hơn nữa, ô đầu mỗi hàng (Phản ánh, Tố giác, Góp ý) có thể là `<th scope="row">` vì nó là tiêu đề của hàng. Bảng chưa có đường kẻ: đó là việc của CSS ở [[22]].',
      goi_y: ['`caption` phải là con đầu tiên của `table`.', 'Mỗi hàng là `<tr>…</tr>`; trong `thead` dùng `th`, trong `tbody` dùng `td`.', 'Đếm lại: 1 hàng tiêu đề × 3 ô, 3 hàng dữ liệu × 3 ô.'],
      kiem: [{ chu: 'table > caption', co_chu: 'Tin nhận trong tuần' }, { co: 'thead th[scope="col"]', it_nhat: 3 }, { chu: 'thead', co_chu: 'Đã xử lý' }, { co: 'tbody tr', it_nhat: 3 }, { chu: 'tbody', co_chu: 'Tố giác' }, { khong_co: 'thead td' }] },
    { k: 'may', tieu: 'Ảnh của bạn đang mang theo những gì?', buoc: [
      'Mở một ảnh bạn tự chụp bằng điện thoại. Android: mở ảnh trong Thư viện / Google Photos, bấm dấu ba chấm hoặc vuốt lên để xem **Chi tiết**. iPhone: mở ảnh trong Ảnh rồi vuốt lên. Xem có giờ chụp, tên máy, và có bản đồ vị trí không.',
      'Nếu thấy bản đồ: đó là toạ độ GPS nằm ngay trong tệp ảnh. Ai nhận được **nguyên tệp** (qua Zalo gửi dạng tệp, qua thư) đều đọc được.',
      'Vào cài đặt của ứng dụng Máy ảnh, tìm mục kiểu “Lưu vị trí” hoặc “Thẻ vị trí” và tắt đi nếu bạn không cần. Hãy chỉ cho người nhà lớn tuổi cách làm.',
      'Trên máy tính: mở một trang tin bất kỳ, nhấn chuột phải vào một ảnh → **Inspect** (Kiểm tra). Xem thẻ `img` có `alt` không, có `width`, `height`, `loading` không.',
      'Rê chuột lên vài liên kết trên trang đó và nhìn góc dưới bên trái: đó là địa chỉ thật mà liên kết dẫn tới.'
    ] },
    { k: 'tu-luan', id: '16-gps', de: 'Dự án xoá toạ độ GPS **ngay trên điện thoại người gửi**, trước khi ảnh rời máy, chứ không đợi máy chủ nhận ảnh rồi mới xoá. Vì sao làm ở phía người gửi lại tốt hơn cho người tố giác? Nhưng luật dự án lại nói “Kiểm ở backend, luôn luôn”: hai điều này có mâu thuẫn không?',
      goi_y: 'Ý đúng: dữ liệu không bao giờ rời máy thì không thể lộ trên đường truyền, trong nhật ký máy chủ, bản sao lưu, hay vào tay cán bộ tha hoá; nguyên tắc thu ít nhất có thể. Không mâu thuẫn: luật 2 nói về **lớp bảo vệ chống kẻ tấn công**, kẻ xấu có thể bỏ qua giao diện và gửi thẳng tệp độc, nên máy chủ vẫn phải tự kiểm tệp (ngày 85: chữ ký tệp, ảnh bất thường); còn xoá GPS là bảo vệ **chính người gửi trung thực**, họ dùng giao diện chính thức nên làm ở máy họ là đúng chỗ. Thêm điểm nếu nêu: có thể làm thêm ở máy chủ như lớp dự phòng, và nhắc việc nói rõ cho bà con biết để họ dám gửi chứng cứ.' }
  ],
  kiem: [
    { id: '16a', hoi: 'Vì sao không nên dùng `<h4>` chỉ vì muốn chữ nhỏ hơn `<h2>`?', chon: ['Vì h4 không hiện trên điện thoại', 'Vì tiêu đề là mục lục thật cho máy đọc màn hình; cỡ chữ là việc của CSS', 'Vì mỗi trang chỉ được có một h4', 'Vì h4 làm trang tải chậm'], dung: 1, giai: 'Người dùng máy đọc màn hình nhảy theo tiêu đề để lướt trang. Nhảy cấp lung tung làm mục lục đó rối. Muốn nhỏ thì dùng đúng cấp rồi chỉnh CSS.' },
    { id: '16b', hoi: '`rel="noreferrer"` trên một liên kết ra ngoài có tác dụng gì?', chon: ['Làm liên kết mở nhanh hơn', 'Chặn trang kia đặt cookie', 'Không gửi địa chỉ trang hiện tại cho trang được mở', 'Bắt buộc mở ở tab mới'], dung: 2, giai: 'Tiêu đề Referer cho trang đích biết bạn đến từ đâu, kể cả đường dẫn đầy đủ. noreferrer bỏ nó đi. Dự án còn đặt Referrer-Policy cho cả web để chỉ lộ tên miền.' },
    { id: '16c', hoi: 'Một tin nhắn có liên kết hiện chữ `https://dichvucong.gov.vn`. Làm sao biết nó thật sự dẫn đi đâu?', chon: ['Tin vào chữ hiển thị vì nó có gov.vn', 'Bấm thử rồi xem', 'Hỏi người gửi', 'Rê chuột (hoặc nhấn giữ trên điện thoại) để xem địa chỉ thật trong href, rồi đọc tên miền gốc'], dung: 3, giai: 'Chữ hiển thị và địa chỉ thật là hai thứ khác nhau trong thẻ a. Kẻ lừa đảo chỉ cần đặt chữ thật, địa chỉ giả.' },
    { id: '16d', hoi: 'Ảnh chỉ để trang trí (một đường viền hoa văn) thì alt nên thế nào?', chon: ['`alt=""` (rỗng), để máy đọc màn hình bỏ qua', 'Bỏ hẳn thuộc tính alt', '`alt="ảnh"`', '`alt="hoa văn trang trí màu xanh rất đẹp"`'], dung: 0, giai: 'Thiếu hẳn alt thì máy đọc có thể đọc tên tệp. alt rỗng nói rõ: ảnh này không mang thông tin, bỏ qua.' },
    { id: '16e', hoi: 'Vì sao nên ghi `width` và `height` cho thẻ img?', chon: ['Để ảnh nét hơn', 'Để trình duyệt giữ sẵn chỗ, chữ bên dưới không bị nhảy khi ảnh tải xong', 'Để chặn tải ảnh từ web khác', 'Để ảnh không bị lưu vào bộ nhớ đệm'], dung: 1, giai: 'Không biết trước kích thước, trình duyệt vẽ chữ trước rồi đẩy xuống khi ảnh về. Người đang định bấm một nút có thể bấm nhầm thứ khác.' },
    { id: '16f', hoi: 'Hàm `compressImageFile` của dự án xoá được EXIF (có GPS) bằng cách nào?', chon: ['Gửi ảnh lên máy chủ để xoá', 'Đổi tên tệp ảnh', 'Vẽ lại ảnh lên canvas rồi xuất tệp JPEG mới chỉ có điểm ảnh', 'Nén ảnh thành tệp zip'], dung: 2, giai: 'Tệp mới được tạo từ điểm ảnh trên canvas nên không mang theo siêu dữ liệu cũ. Việc này xảy ra trên máy người gửi, trước khi ảnh rời máy.' },
    { id: '16g', hoi: 'Vì sao dự án không tải phông chữ từ Google Fonts?', chon: ['Vì Google Fonts không có chữ tiếng Việt', 'Vì phông Google bị lỗi dấu', 'Vì tải từ máy khác chậm hơn 10 lần', 'Vì mỗi lần tải, Google biết IP và giờ người mở trang gửi tố giác'], dung: 3, giai: 'Mỗi tài nguyên lấy từ web khác (phông, ảnh, script) là một yêu cầu kèm IP gửi tới bên thứ ba. Dự án đóng gói phông đi cùng bản build (ND-053).' },
    { id: '16h', hoi: 'Trong bảng, `<th scope="col">Trạng thái</th>` giúp gì cho người khiếm thị?', chon: ['Khi tới một ô trong cột đó, máy đọc biết đọc kèm “Trạng thái”', 'Làm cột đó in đậm', 'Cho phép sắp xếp cột', 'Ẩn cột trên điện thoại'], dung: 0, giai: 'scope nối ô tiêu đề với các ô dữ liệu cùng cột. Thiếu nó, người nghe chỉ nghe “Đang xử lý” mà không biết đó là giá trị của cột nào.' }
  ],
  them: [
    { k: 'thu', id: '16u', loai: 'html', cao: true,
      de: 'Thử thách: trang “Câu hỏi thường gặp” có **mục lục nhảy trong trang**.\n\n1. Một `nav` chứa `ul` với ít nhất 3 liên kết neo (`href` bắt đầu bằng `#`).\n2. Ba phần `section`, mỗi phần có `id` khớp với một liên kết, và một `h2`.\n3. Các id dùng chữ thường không dấu, nối bằng gạch ngang: `gui-an-danh`, `ma-tra-cuu`, `anh-dinh-kem`.\n4. Phần `anh-dinh-kem` phải có một câu chứa chữ `GPS`.\n\nBấm thử liên kết trong khung xem: khung cuộn tới đúng phần.',
      mau: ma`
        <h1>Câu hỏi thường gặp</h1>
        <!-- nav + 3 section -->
      `,
      giai: ma`
        <h1>Câu hỏi thường gặp</h1>
        <nav>
          <ul>
            <li><a href="#gui-an-danh">Gửi ẩn danh được không?</a></li>
            <li><a href="#ma-tra-cuu">Mã tra cứu dùng để làm gì?</a></li>
            <li><a href="#anh-dinh-kem">Ảnh đính kèm có lộ vị trí không?</a></li>
          </ul>
        </nav>
        <section id="gui-an-danh">
          <h2>Gửi ẩn danh được không?</h2>
          <p>Được. Không cần để lại tên hay số điện thoại.</p>
        </section>
        <section id="ma-tra-cuu">
          <h2>Mã tra cứu dùng để làm gì?</h2>
          <p>Để xem tin của bạn đang được xử lý tới đâu.</p>
        </section>
        <section id="anh-dinh-kem">
          <h2>Ảnh đính kèm có lộ vị trí không?</h2>
          <p>Không. Trang tự xoá toạ độ GPS trong ảnh trước khi gửi.</p>
        </section>
      `,
      giai_thich: 'id phải là duy nhất trên trang. Liên kết `#gui-an-danh` còn chia sẻ được: dán `https://…/hoi-dap#gui-an-danh` cho người khác là họ mở đúng chỗ.',
      goi_y: ['Liên kết neo: `<a href="#ma-tra-cuu">…</a>`; phần đích: `<section id="ma-tra-cuu">`.', 'Trong href có dấu `#`, trong id thì không.', 'Mỗi section có một `h2` riêng.'],
      kiem: [{ co: 'nav ul li a[href^="#"]', it_nhat: 3 }, { co: 'section#gui-an-danh h2' }, { co: 'section#ma-tra-cuu h2' }, { co: 'section#anh-dinh-kem h2' }, { co: 'a[href="#anh-dinh-kem"]' }, { chu: '#anh-dinh-kem', co_chu: 'GPS' }] },
    { k: 'lien-ket', t: [
      { ten: 'MDN: Tạo liên kết', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content/Creating_links', loai: 'bai' },
      { ten: 'MDN: Ảnh trong HTML', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content/HTML_images', loai: 'bai' },
      { ten: 'MDN: Danh sách', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content/Lists', loai: 'bai' },
      { ten: 'MDN: Bảng HTML cơ bản', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content/HTML_table_basics', loai: 'bai' },
      { ten: 'MDN: rel="noopener"', url: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/rel/noopener', loai: 'doc' },
      { ten: 'web.dev: chữ thay thế cho ảnh', url: 'https://web.dev/learn/accessibility/images', loai: 'bai' },
      { ten: 'Tìm video: “thẻ a img ul ol table HTML”', url: 'https://www.youtube.com/results?search_query=th%E1%BA%BB+a+img+ul+ol+table+HTML', loai: 'video' }
    ] }
  ]
};
