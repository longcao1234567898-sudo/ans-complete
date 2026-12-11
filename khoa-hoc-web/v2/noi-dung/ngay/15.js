'use strict';
const { ma } = require('../../cong-cu');
module.exports = {
  n: 15,
  muc_tieu: [
    'Phân biệt thẻ, phần tử và thuộc tính; đọc được các phần tử lồng nhau thành một cây',
    'Tự viết bộ khung đầy đủ của một trang: doctype, html lang, head, meta charset, title, body',
    'Hiểu vì sao trình duyệt “tha lỗi” lại là cái bẫy, và vì sao chú thích HTML ai cũng đọc được',
    'Đọc được tệp index.html và trang dự phòng khi sập của dự án thật'
  ],
  hoc: [
    { k: 'p', t: 'Phần 3 bắt đầu. Ở [[7]] bạn đã biết một trang web có ba lớp: HTML là bộ khung, CSS là áo, JavaScript là cơ bắp. Bảy ngày tới đi sâu vào lớp đầu tiên. Đến [[21]] bạn sẽ tự viết được trang gửi phản ánh 5 bước chỉ bằng HTML.' },
    { k: 'p', t: '**HTML** là viết tắt của HyperText Markup Language, nghĩa là ngôn ngữ **đánh dấu** siêu văn bản. Nó không phải ngôn ngữ lập trình: không có phép tính, không có vòng lặp. Việc của nó là dán nhãn cho từng mẩu nội dung: đây là tiêu đề, đây là đoạn văn, đây là liên kết, đây là ô nhập. Trình duyệt đọc nhãn rồi quyết định trình bày. Máy đọc màn hình của người khiếm thị cũng đọc chính những nhãn đó để biết nói gì.' },

    { k: 'h', t: 'Thẻ, phần tử, thuộc tính' },
    { k: 'ma', ngon: 'html', t: ma`
      <a href="https://example.com/tra-cuu" title="Tra cứu tình trạng tin đã gửi">Tra cứu</a>
    ` },
    { k: 'bang', dau: ['Mảnh', 'Trong ví dụ', 'Ý nghĩa'],
      dong: [
        ['**Thẻ mở**', '`<a …>`', 'Tên phần tử nằm giữa hai dấu ngoặc nhọn. `a` là viết tắt của anchor (mỏ neo), tức liên kết.'],
        ['**Thuộc tính**', '`href="https://example.com/tra-cuu"`', 'Thông tin thêm, luôn nằm trong thẻ mở, dạng `tên="giá trị"`. Một thẻ có thể có nhiều thuộc tính, cách nhau bằng dấu cách.'],
        ['**Nội dung**', '`Tra cứu`', 'Phần người dùng nhìn thấy và bấm vào.'],
        ['**Thẻ đóng**', '`</a>`', 'Giống thẻ mở nhưng có dấu `/` và không có thuộc tính.'],
        ['**Phần tử**', 'Cả dòng', 'Thẻ mở + nội dung + thẻ đóng. Khi nói “phần tử a”, ta nói về cả cụm.']
      ] },
    { k: 'p', t: 'Tên thẻ không phân biệt hoa thường (`<A>` cũng chạy), nhưng ai cũng viết chữ thường. Giá trị thuộc tính **luôn đặt trong dấu nháy kép**. HTML cho phép bỏ nháy nếu giá trị không có dấu cách, và đó chính là chỗ người mới hay vấp:' },
    { k: 'ma', ngon: 'html', t: ma`
      <!-- Thiếu nháy: trình duyệt hiểu title="Tra", còn "cứu" thành một thuộc tính lạ -->
      <a href="/tra-cuu" title=Tra cứu>Tra cứu</a>

      <!-- Đúng -->
      <a href="/tra-cuu" title="Tra cứu">Tra cứu</a>
    ` },
    { k: 'p', t: 'Một số phần tử **không có nội dung**, nên cũng không có thẻ đóng: `<meta>`, `<link>`, `<img>`, `<input>`, `<br>` (xuống dòng), `<hr>` (đường kẻ ngang). Gọi là **phần tử rỗng**. Bạn sẽ thấy dự án viết `<meta charset="UTF-8" />` có dấu `/` ở cuối; trong HTML dấu đó không bắt buộc, viết hay không đều đúng. Thói quen này đến từ JSX của React ([[48]]), nơi dấu `/` là bắt buộc.' },

    { k: 'h', t: 'Lồng nhau thành một cây' },
    { k: 'p', t: 'Phần tử có thể chứa phần tử khác. Phần tử bao ngoài là **cha**, phần tử bên trong là **con**, các con cùng một cha là **anh em**. Cả trang là một cây lộn ngược với gốc là `html`:' },
    { k: 'ma', ngon: 'html', t: ma`
      <body>
        <h1>Hệ thống đang tạm gián đoạn</h1>
        <p>Việc khẩn cấp, <strong>gọi ngay 113</strong>.</p>
      </body>
    ` },
    { k: 'ma', ngon: 'text', ten: 'Cây tương ứng', t: ma`
      html
      ├── head
      └── body
          ├── h1 ── "Hệ thống đang tạm gián đoạn"
          └── p
              ├── "Việc khẩn cấp, "
              ├── strong ── "gọi ngay 113"
              └── "."
    ` },
    { k: 'p', t: 'Luật lồng duy nhất cần nhớ: **mở sau thì đóng trước**, như hộp trong hộp. Viết `<p><strong>…</p></strong>` là sai vì `strong` mở bên trong `p` mà lại đóng bên ngoài. Cây này có tên riêng là **DOM** (Document Object Model). Ở [[38]] JavaScript sẽ đi trên chính cái cây này để tìm và đổi phần tử.' },

    { k: 'h', t: 'Bộ khung mà trang nào cũng phải có' },
    { k: 'ma', ngon: 'html', ten: 'khung.html', t: ma`
      <!doctype html>
      <html lang="vi">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>Hộp thư góp ý khu phố 3</title>
        </head>
        <body>
          <h1>Hộp thư góp ý khu phố 3</h1>
          <p>Bà con gửi ý kiến tại đây, không cần để lại tên.</p>
        </body>
      </html>
    ` },
    { k: 'bang', dau: ['Dòng', 'Để làm gì', 'Thiếu thì sao'],
      dong: [
        ['`<!doctype html>`', 'Báo đây là HTML hiện đại. Không phải thẻ, chỉ là lời khai đầu tệp.', 'Trình duyệt chuyển sang **chế độ tương thích cũ** (quirks mode), bắt chước lỗi của trình duyệt những năm 1990. Kích thước, khoảng cách lệch đi mà không báo gì.'],
        ['`<html lang="vi">`', 'Gốc của cây. `lang` khai ngôn ngữ của trang.', 'Máy đọc màn hình có thể đọc tiếng Việt bằng giọng tiếng Anh; Chrome đề nghị “dịch trang này”; bộ kiểm chính tả gạch đỏ khắp nơi.'],
        ['`<head>`', 'Thông tin **về** trang, không hiện trên trang.', 'Trình duyệt tự tạo, nhưng các thẻ bên trong sẽ lạc chỗ.'],
        ['`<meta charset="utf-8">`', 'Báo bảng mã là UTF-8 (đã học ở [[2]]). Phải nằm trong 1024 byte đầu tệp.', 'Chữ tiếng Việt có thể biến thành `PhÃ¡n Ã¡nh`. Trang chữ Việt mà sai bảng mã là trang hỏng.'],
        ['`<meta name="viewport" …>`', 'Bảo điện thoại hiển thị đúng bề ngang màn hình thay vì thu nhỏ trang máy tính.', 'Trên điện thoại chữ bé tí, phải phóng to mới đọc được. Học kỹ ở [[20]] và [[24]].'],
        ['`<title>`', 'Chữ trên tab, trong dấu trang, lịch sử và kết quả tìm kiếm.', 'Tab hiện địa chỉ tệp. Bắt buộc phải có theo chuẩn.'],
        ['`<body>`', 'Mọi thứ người dùng nhìn thấy.', 'Trình duyệt tự tạo; nhưng hãy luôn viết rõ.']
      ] },
    { k: 'canh', t: 'Tiêu đề tab đi xa hơn bạn tưởng: nó nằm trong **lịch sử trình duyệt**, trong danh sách tab khi chia sẻ màn hình, trong ô chuyển ứng dụng của điện thoại. Nếu trang tra cứu đặt tiêu đề kiểu “Tố giác về … ở khu phố 3”, thì người cầm chung chiếc điện thoại đó mở lịch sử ra là đọc được. Dự án thật giữ **một tiêu đề chung** cho cả trang. Khi cán bộ nhắn tin, ô trò chuyện chỉ chèn thêm một con số vào đầu, kiểu `(2) Điểm Chạm An Ninh | …`, không bao giờ chèn nội dung tin.' },

    { k: 'h', t: 'Trình duyệt “dễ tính”, và vì sao đó là cái bẫy' },
    { k: 'p', t: 'Trình duyệt gần như không bao giờ báo lỗi HTML. Quên thẻ đóng `</p>`? Nó tự đóng. Đặt thẻ sai chỗ? Nó tự dời đi. Nghe thì tiện, nhưng hệ quả là **lỗi im lặng**: trang trông gần đúng, rồi hỏng ở chỗ bạn không ngờ.' },
    { k: 'du-an', t: 'Tệp `index.html` của dự án có một khối `<style>` chặn hiện tượng “nháy chữ thô” lúc trang đang tải. Chú thích bên cạnh ghi lại một lỗi đã gặp: “Trước đây nó đặt ở khoảng giữa phần đầu và phần thân — vị trí không hợp lệ, trình duyệt tự dời đi nên áp dụng trễ.” Hậu quả thấy được: mở web trên điện thoại, chữ trong khung trợ lý hiện ra to đùng, đè lên trang chủ vài giây. Không có thông báo lỗi nào cả. Chỉ cần đặt khối đó đúng chỗ, bên trong `<head>`, là hết.' },
    { k: 'meo', t: 'Có hai cách xem HTML của một trang và chúng **khác nhau**. **Ctrl+U** (Xem nguồn) cho thấy đúng thứ máy chủ gửi về. **F12 → Elements** cho thấy cây sau khi trình duyệt đã tự sửa lỗi và JavaScript đã thêm thắt. Muốn biết trình duyệt đã sửa gì sau lưng bạn, hãy so hai bên. Muốn có người báo lỗi thật, dán mã vào trình kiểm tra của W3C (link ở cuối bài).' },

    { k: 'h', t: 'Chú thích: không hiện, nhưng ai cũng đọc được' },
    { k: 'p', t: 'Chú thích viết giữa `<!--` và `-->`. Trình duyệt bỏ qua khi vẽ trang, nên nó dùng để ghi chú cho người đọc mã. Nhưng chú thích **vẫn được gửi xuống máy người dùng** cùng với trang. Ai bấm Ctrl+U cũng thấy.' },
    { k: 'luat', t: 'Không đặt secret vào biến `VITE_*`. Vite nhúng thẳng vào bundle JS, ai mở DevTools cũng đọc được.' },
    { k: 'p', t: 'Luật trên nói về biến môi trường ([[25]] và [[65]] nói kỹ), nhưng ý gốc áp dụng cho mọi thứ gửi xuống trình duyệt, kể cả chú thích HTML: **thứ gì đã tới máy người dùng thì coi như công khai**. Không bao giờ ghi vào chú thích địa chỉ máy chủ nội bộ, tài khoản thử, tên cán bộ, hay ghi chú kiểu “chỗ này chưa kiểm quyền”. Kẻ xấu (mối đe doạ số 1 trong mô hình của dự án) đọc chú thích đầu tiên.' },
    { k: 'du-an', t: 'Một chú thích khác trong `index.html` dặn: “KHÔNG viết tên thẻ HTML kèm dấu ngoặc trong chú thích này.” Lý do: công cụ build quét chuỗi để tìm chỗ chèn thẻ script; gặp một thẻ đóng viết trong chú thích là nó chèn ngay vào đó. Script nằm lọt trong chú thích, không bao giờ chạy, cả trang trắng trơn mà không báo lỗi. Bài học: chú thích cũng là chữ, và có những công cụ đọc nó theo cách bạn không ngờ.' },

    { k: 'h', t: 'Ký tự đặc biệt: muốn hiện dấu < thì viết thế nào?' },
    { k: 'p', t: 'Dấu `<` báo cho trình duyệt “sắp có thẻ”. Muốn hiện đúng chữ `<b>` trên trang thay vì in đậm, phải viết bằng **thực thể** (entity):' },
    { k: 'bang', dau: ['Muốn hiện', 'Viết', 'Ghi nhớ'],
      dong: [
        ['`<`', '`&lt;`', 'less than, nhỏ hơn'],
        ['`>`', '`&gt;`', 'greater than, lớn hơn'],
        ['`&`', '`&amp;`', 'ampersand; vì dấu & mở đầu mọi thực thể'],
        ['`"`', '`&quot;`', 'cần khi nằm trong giá trị thuộc tính'],
        ['dấu cách không ngắt dòng', '`&nbsp;`', 'giữ `0938&nbsp;271&nbsp;645` trên một dòng']
      ] },
    { k: 'canh', t: 'Đây là hạt giống của một lỗ hổng lớn. Giả sử trang cán bộ lấy nội dung tin người dân gửi rồi chèn thẳng vào HTML. Một người gửi nội dung có chứa `<script>…</script>`; trình duyệt của cán bộ coi đó là mã và chạy luôn. Lỗi này tên là **XSS** (cross-site scripting). Cách chặn là đổi `<` thành `&lt;` trước khi chèn, hoặc đưa chữ vào bằng `textContent`. [[38]] dạy kỹ, kèm cách dự án làm.' },

    { k: 'h', t: 'Hai tệp HTML của dự án thật' },
    { k: 'du-an', t: 'Mở `index.html` ở thư mục gốc dự án, kéo xuống cuối, bạn sẽ thấy phần thân gần như trống: chỉ một `<div id="root"></div>` và một thẻ script trỏ tới `/src/main.tsx`. Cả giao diện, từ biểu mẫu gửi tin tới trang cán bộ, do React vẽ vào cái hộp `root` đó sau khi tải ([[48]]). Vì vậy bấm Ctrl+U trên web thật gần như không thấy gì, còn F12 → Elements thì thấy cả trang.' },
    { k: 'du-an', t: 'Tệp `public/du-phong.html` thì ngược lại: **HTML và CSS thuần, không một dòng script, không gọi máy chủ**. Khi máy chủ chính không trả lời, giao diện tự chuyển sang trang này; service worker ([[43]]) còn giữ sẵn một bản cho người đã từng vào. Trên đó có nút `<a href="tel:113">` để gọi 113, số trực ban, và nút “Thử lại trang chính”. Ý tưởng: lớp càng đơn giản càng khó sập. Khi mọi thứ phía sau đã hỏng, một tệp HTML tĩnh vẫn đưa được người dân tới số điện thoại khẩn cấp.' },
    { k: 'p', t: 'Liên kết `tel:` mở trình quay số trên điện thoại. Tương tự có `mailto:` (mở thư) và `sms:`. Trên máy tính chúng có thể không làm gì, nên trang dự phòng luôn **ghi số ra thành chữ** bên cạnh.' }
  ],
  lam: [
    { k: 'thu', id: '15t', loai: 'html',
      de: 'Mã mẫu chỉ có hai dòng nội dung, chưa có bộ khung. Hãy bọc chúng thành một trang đầy đủ:\n\n1. `<!doctype html>` ở dòng đầu.\n2. Phần tử `html` có `lang="vi"`.\n3. Trong `head`: `<meta charset="utf-8">` và `<title>Hộp thư góp ý</title>`.\n4. Hai dòng nội dung nằm trong `body`.\n\nNhìn dòng chữ phía trên khung xem: tiêu đề tab hiện ở đó.',
      mau: ma`
        <h1>Hộp thư góp ý khu phố 3</h1>
        <p>Bà con gửi ý kiến tại đây, không cần để lại tên.</p>
      `,
      giai: ma`
        <!doctype html>
        <html lang="vi">
          <head>
            <meta charset="utf-8">
            <title>Hộp thư góp ý</title>
          </head>
          <body>
            <h1>Hộp thư góp ý khu phố 3</h1>
            <p>Bà con gửi ý kiến tại đây, không cần để lại tên.</p>
          </body>
        </html>
      `,
      giai_thich: 'Thứ tự từ ngoài vào trong: doctype, `html`, rồi `head` và `body` là hai anh em. `meta` là phần tử rỗng nên không có thẻ đóng. Nếu bạn quên `head` hay `body`, khung xem có khi vẫn hiện đúng vì trình duyệt tự thêm, nhưng bộ chấm đọc mã của bạn nên vẫn đòi viết rõ.',
      goi_y: ['Viết dòng `<!doctype html>` trước, rồi `<html lang="vi">`, và nhớ đóng `</html>` ở cuối cùng.', '`head` đứng trước `body`. `title` nằm trong `head`.', 'Kéo hai dòng mẫu vào giữa `<body>` và `</body>`.'],
      kiem: [{ ma_co_i: '<!doctype html>' }, { thuoc_tinh: 'html', ten_tt: 'lang', la: 'vi' }, { ma_co_i: 'charset="utf-8"', ten: 'Có meta charset="utf-8"' }, { tieu_de: 'Hộp thư góp ý' }, { ma_co: '<head>' }, { ma_co: '<body>' }, { chu: 'h1', co_chu: 'khu phố 3' }, { chu: 'p', co_chu: 'không cần để lại tên' }] },
    { k: 'thu', id: '15t2', loai: 'html',
      de: 'Đây là bản nháp thẻ báo sự cố, giống trang dự phòng của dự án. Nó có ba lỗi. Sửa cả ba:\n\n1. Thuộc tính `title` của liên kết 113 thiếu dấu nháy, nên trình duyệt chỉ hiểu được chữ đầu. Giá trị đúng phải là `Gọi tổng đài khẩn cấp`.\n2. Thẻ `strong` mở trong `p` nhưng lại đóng sau `</p>`. Sửa để đóng đúng thứ tự.\n3. Thêm một liên kết `<a href="/">Thử lại trang chính</a>` ở cuối, trước `</main>`.',
      mau: ma`
        <main>
          <h1>Hệ thống đang tạm gián đoạn</h1>
          <p>Việc khẩn cấp, <strong>gọi ngay 113</p></strong>
          <a href="tel:113" title=Gọi tổng đài khẩn cấp>Gọi 113</a>
          <p>Việc không gấp, bà con thử lại sau ít phút.</p>
        </main>
      `,
      giai: ma`
        <main>
          <h1>Hệ thống đang tạm gián đoạn</h1>
          <p>Việc khẩn cấp, <strong>gọi ngay 113</strong></p>
          <a href="tel:113" title="Gọi tổng đài khẩn cấp">Gọi 113</a>
          <p>Việc không gấp, bà con thử lại sau ít phút.</p>
          <a href="/">Thử lại trang chính</a>
        </main>
      `,
      giai_thich: 'Lỗi 1 là lỗi có hậu quả thấy được: trước khi sửa, đưa chuột lên nút “Gọi 113” trong khung xem sẽ chỉ hiện chữ “Gọi”. Lỗi 2 thì trình duyệt tự sửa giúp, nên trang trông vẫn đúng; đó là lý do phải đọc mã, không chỉ nhìn trang. Bấm vào liên kết trong khung xem không đi đâu cả: bản thử chặn lại cho an toàn.',
      goi_y: ['Bọc cả cụm `Gọi tổng đài khẩn cấp` trong dấu nháy kép.', 'Đổi chỗ hai thẻ đóng: `</strong>` phải đứng trước `</p>`.', 'Liên kết mới viết ngay trên dòng `</main>`.'],
      kiem: [{ thuoc_tinh: 'a[href="tel:113"]', ten_tt: 'title', la: 'Gọi tổng đài khẩn cấp' }, { ma_khong: '</p></strong>', bao: 'Thẻ đóng vẫn sai thứ tự: </strong> phải đứng trước </p>.' }, { chu: 'p strong', co_chu: 'gọi ngay 113' }, { co: 'main a[href="/"]' }, { chu: 'a[href="/"]', co_chu: 'Thử lại trang chính' }, { co: 'main a', it_nhat: 2 }] },
    { k: 'thu', id: '15t3', loai: 'html',
      de: 'Trang hướng dẫn muốn cảnh báo bà con về tin nhắn lừa đảo, và cần hiện **đúng nguyên văn** câu:\n\n`Tin nhắn có chữ <script> hay đường link lạ: đừng bấm.`\n\nNếu gõ thẳng `<script>` vào HTML, trình duyệt coi đó là thẻ thật, và chữ biến mất khỏi trang (khung xem này còn gỡ hẳn thẻ script ra cho an toàn). Hãy dùng thực thể để chữ hiện đúng.',
      mau: ma`
        <h2>Cảnh giác lừa đảo</h2>
        <p>Tin nhắn có chữ <script> hay đường link lạ: đừng bấm.</p>
      `,
      giai: ma`
        <h2>Cảnh giác lừa đảo</h2>
        <p>Tin nhắn có chữ &lt;script&gt; hay đường link lạ: đừng bấm.</p>
      `,
      giai_thich: 'Trình duyệt đọc `&lt;` và hiện ra dấu `<`, nhưng không coi nó là chỗ bắt đầu thẻ. Đây chính là cách chặn XSS khi chèn chữ người dùng vào HTML: mọi `<` đều phải thành `&lt;`. Bạn sẽ gặp lại ở [[38]], nơi `textContent` làm việc này tự động.',
      goi_y: ['Thay dấu `<` bằng `&lt;` và dấu `>` bằng `&gt;`.', 'Chỉ đổi hai dấu ngoặc quanh chữ script; phần còn lại giữ nguyên.'],
      kiem: [{ chu: 'p', co_chu: 'Tin nhắn có chữ <script> hay đường link lạ: đừng bấm.' }, { ma_co: '&lt;script&gt;' }, { khong_co: 'p script' }] },
    { k: 'may', tieu: 'Trang HTML đầu tiên trên máy bạn', buoc: [
      'Trong thư mục `hoc-web` (tạo ở [[9]]), tạo thư mục con `trang-dau`, mở nó bằng VS Code: `code trang-dau`.',
      'Tạo tệp `index.html`. Gõ dấu `!` rồi bấm **Tab**: VS Code tự sinh bộ khung (tính năng tên là Emmet). Đổi `lang="en"` thành `lang="vi"`, đổi tiêu đề, thêm một `h1` và một `p` có chữ tiếng Việt. Lưu lại.',
      'Kéo tệp `index.html` vào cửa sổ trình duyệt. Bấm **Ctrl+U** xem nguồn, rồi **F12 → Elements** xem cây. Thử xoá `</p>` rồi lưu, tải lại: trang vẫn hiện, nhưng ở Elements bạn thấy trình duyệt đã tự thêm thẻ đóng.',
      'Thử xoá dòng `<meta charset="utf-8">`, lưu, tải lại. Có máy sẽ hiện chữ lỗi, có máy đoán đúng. Đừng phó mặc cho may rủi: đặt lại dòng đó.',
      'Mở trình kiểm tra của W3C (link cuối bài), chọn **Check by direct input**, dán mã của bạn vào và bấm Check. Thử cố ý viết một thẻ đóng sai thứ tự để xem nó báo thế nào.',
      'Nếu đã có mã dự án trên máy: mở `index.html` ở thư mục gốc và `public/du-phong.html`, tìm `<div id="root">` trong tệp đầu và `tel:` trong tệp sau. Chỉ đọc, không sửa.'
    ] },
    { k: 'tu-luan', id: '15-chu-thich', de: 'Một bạn trong nhóm đề xuất ghi vào `index.html` một chú thích cho tiện: `<!-- máy chủ cán bộ ở 10.0.0.5, tài khoản thử canbo01, mật khẩu ở tệp .env -->`. Bạn trả lời thế nào? Nêu ít nhất hai lý do và đề xuất chỗ ghi khác.',
      goi_y: 'Ý đúng: chú thích HTML được gửi xuống trình duyệt, ai bấm Ctrl+U cũng đọc được, coi như công khai; lộ địa chỉ máy chủ nội bộ, tên tài khoản giúp kẻ ngoài (mối đe doạ 1) dò đăng nhập; gợi ý vị trí tệp .env; đi ngược ý của luật "không đặt secret vào VITE_*" (thứ gì tới máy người dùng là công khai). Đề xuất: ghi vào tài liệu nội bộ, hướng dẫn triển khai, hoặc biến môi trường phía máy chủ; tài khoản thử không dùng trên máy thật. Thêm điểm nếu nhắc chú thích còn có thể bị công cụ build xử lý bất ngờ.' }
  ],
  kiem: [
    { id: '15a', hoi: 'Trong `<a href="/tra-cuu">Tra cứu</a>`, `href="/tra-cuu"` là gì?', chon: ['Nội dung', 'Thuộc tính', 'Thẻ đóng', 'Phần tử'], dung: 1, giai: 'Thuộc tính luôn nằm trong thẻ mở, dạng tên="giá trị". Phần tử là cả cụm từ thẻ mở tới thẻ đóng.' },
    { id: '15b', hoi: 'Viết `<a title=Gọi khẩn cấp>` thì trình duyệt hiểu `title` là gì?', chon: ['“Gọi”', '“Gọi khẩn cấp”', 'Báo lỗi và không hiện liên kết', 'Bỏ qua thuộc tính title'], dung: 0, giai: 'Không có dấu nháy, giá trị dừng ở dấu cách đầu tiên. “khẩn” và “cấp” thành hai thuộc tính lạ không có tác dụng. Trình duyệt không báo lỗi gì.' },
    { id: '15c', hoi: 'Trang thiếu `<meta charset="utf-8">`. Hậu quả có thể là gì?', chon: ['Trang không tải được', 'Trang chạy chậm hơn', 'Chữ tiếng Việt hiện thành ký tự lạ như PhÃ¡n', 'Tiêu đề tab biến mất'], dung: 2, giai: 'Trình duyệt phải đoán bảng mã; đoán sai thì các byte UTF-8 của chữ có dấu bị đọc thành ký tự khác. Dòng này phải nằm sớm trong head.' },
    { id: '15d', hoi: 'Vì sao dự án không bao giờ đưa nội dung tin vào tiêu đề tab?', chon: ['Vì tiêu đề tab không hỗ trợ tiếng Việt', 'Vì tiêu đề dài làm trang chậm', 'Vì máy chủ không cho đổi tiêu đề', 'Vì tiêu đề nằm trong lịch sử trình duyệt, danh sách tab, màn hình chia sẻ: người cầm chung máy đọc được'], dung: 3, giai: 'Tiêu đề lan ra nhiều nơi ngoài trang. Dự án giữ một tiêu đề chung, chỉ chèn thêm con số tin chưa đọc.' },
    { id: '15e', hoi: 'Ctrl+U (Xem nguồn) và F12 → Elements khác nhau thế nào?', chon: ['Ctrl+U là thứ máy chủ gửi về; Elements là cây sau khi trình duyệt tự sửa và JavaScript đã thêm', 'Hai cái giống hệt nhau', 'Ctrl+U chỉ xem được CSS', 'Elements chỉ có trên điện thoại'], dung: 0, giai: 'Với dự án thật, Ctrl+U gần như chỉ thấy `<div id="root">` trống, còn Elements thấy cả giao diện React vẽ vào.' },
    { id: '15f', hoi: 'Một chú thích `<!-- tài khoản thử: canbo01 -->` trong HTML thì ai đọc được?', chon: ['Không ai, vì trình duyệt bỏ qua chú thích', 'Chỉ lập trình viên có mã nguồn', 'Bất kỳ ai mở trang và bấm Ctrl+U', 'Chỉ quản trị máy chủ'], dung: 2, giai: 'Trình duyệt không vẽ chú thích, nhưng nó vẫn được gửi xuống cùng trang. Thứ gì đã tới máy người dùng thì coi như công khai.' },
    { id: '15g', hoi: 'Vì sao trang dự phòng `du-phong.html` không có một dòng script nào và không gọi máy chủ?', chon: ['Vì script bị cấm trong thư mục public', 'Vì nó phải hiện được cả khi máy chủ và phần JavaScript đã hỏng; lớp càng đơn giản càng khó sập', 'Vì HTML thuần tải nhanh hơn 10 lần', 'Vì người dân không dùng JavaScript'], dung: 1, giai: 'Đây là trang của lúc mọi thứ phía sau đã sập. Mục đích duy nhất là đưa người dân tới số 113 và số trực ban, nên càng ít thứ có thể hỏng càng tốt.' },
    { id: '15h', hoi: 'Muốn trang hiện đúng chữ `<b>` thay vì in đậm, viết thế nào?', chon: ['`<<b>>`', '`\\<b\\>`', '`"<b>"`', '`&lt;b&gt;`'], dung: 3, giai: '`&lt;` và `&gt;` là thực thể của dấu nhỏ hơn và lớn hơn. Đổi `<` thành `&lt;` cũng là cách chặn XSS khi chèn chữ người dùng vào HTML.' }
  ],
  them: [
    { k: 'thu', id: '15u', loai: 'html', cao: true,
      de: 'Thử thách: tự viết từ trang trắng một **trang liên hệ khẩn** nhỏ, theo tinh thần `du-phong.html`:\n\n1. Bộ khung đủ: doctype, `html lang="vi"`, `meta charset`, tiêu đề tab có chữ `Liên hệ khẩn`.\n2. Một `main` chứa một `h1`.\n3. Ít nhất **hai** liên kết `tel:`: một tới `tel:113`, một tới số trực ban mẫu `tel:0938271645` (ghi số ra thành chữ trong nội dung liên kết).\n4. Một liên kết về `/`.\n5. Không có thẻ `script` nào: trang phải sống được khi mọi thứ khác đã hỏng.',
      mau: ma`
        <!-- viết cả trang ở đây -->
      `,
      giai: ma`
        <!doctype html>
        <html lang="vi">
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1">
            <title>Liên hệ khẩn</title>
          </head>
          <body>
            <main>
              <h1>Hệ thống đang tạm gián đoạn</h1>
              <p>Việc khẩn cấp, <strong>gọi ngay</strong>:</p>
              <a href="tel:113">Gọi 113</a>
              <a href="tel:0938271645">Trực ban 0938 271 645</a>
              <p>Việc không gấp, bà con thử lại sau ít phút.</p>
              <a href="/">Thử lại trang chính</a>
            </main>
          </body>
        </html>
      `,
      giai_thich: 'Trong `href` số điện thoại viết liền, không dấu cách; trong nội dung liên kết thì tách nhóm cho dễ đọc. Ở [[22]] bạn sẽ tô các liên kết này thành nút to, dễ bấm bằng ngón cái.',
      goi_y: ['Bắt đầu bằng bộ khung ở bài 15t, rồi thêm `main` vào trong `body`.', '`<a href="tel:113">Gọi 113</a>` là một liên kết gọi điện.', 'Bộ chọn `a[href^="tel:"]` của bộ chấm tìm mọi liên kết có href bắt đầu bằng `tel:`.'],
      kiem: [{ ma_co_i: '<!doctype html>' }, { thuoc_tinh: 'html', ten_tt: 'lang', la: 'vi' }, { tieu_de: 'Liên hệ khẩn' }, { co: 'main h1' }, { co: 'a[href="tel:113"]' }, { co: 'a[href^="tel:"]', it_nhat: 2 }, { co: 'a[href="/"]' }, { ma_khong: '<script', bao: 'Trang dự phòng không được có script.' }] },
    { k: 'lien-ket', t: [
      { ten: 'MDN: Cú pháp HTML cơ bản', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content/Basic_HTML_syntax', loai: 'bai' },
      { ten: 'MDN: Phần head, metadata trong HTML', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content/Webpage_metadata', loai: 'bai' },
      { ten: 'W3C: trình kiểm tra HTML (Nu Html Checker)', url: 'https://validator.w3.org/nu/', loai: 'cong-cu' },
      { ten: 'MDN: danh sách thực thể ký tự', url: 'https://developer.mozilla.org/en-US/docs/Glossary/Character_reference', loai: 'doc' },
      { ten: 'Tìm video: “HTML cơ bản cho người mới bắt đầu”', url: 'https://www.youtube.com/results?search_query=HTML+c%C6%A1+b%E1%BA%A3n+cho+ng%C6%B0%E1%BB%9Di+m%E1%BB%9Bi+b%E1%BA%AFt+%C4%91%E1%BA%A7u', loai: 'video' }
    ] }
  ]
};
