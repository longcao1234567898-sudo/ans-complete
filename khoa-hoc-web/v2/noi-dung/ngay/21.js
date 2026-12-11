'use strict';
const { ma } = require('../../cong-cu');

/* bộ khung dùng chung cho ba bài: bài sau bắt đầu từ lời giải bài trước */
const DAU = ma`
  <!doctype html>
  <html lang="vi">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Gửi ý kiến | Hộp thư khu phố 3</title>
  </head>
  <body>
    <a href="#noi-dung-chinh">Bỏ qua điều hướng, vào thẳng nội dung</a>
    <header>
      <a href="/" aria-label="Về trang chủ">Hộp thư khu phố 3</a>
      <nav aria-label="Điều hướng chính">
        <ul>
          <li><a href="/gui-y-kien" aria-current="page">Gửi ý kiến</a></li>
          <li><a href="/tra-cuu">Tra cứu</a></li>
          <li><a href="/hoi-dap">Hỏi đáp</a></li>
        </ul>
      </nav>
    </header>
    <main id="noi-dung-chinh" tabindex="-1">
      <h1>Gửi ý kiến</h1>
      <ol aria-label="Tiến trình gửi ý kiến">
        <li><a href="#buoc-1" aria-current="step">Nội dung</a></li>
        <li><a href="#buoc-2">Phân tích</a></li>
        <li><a href="#buoc-3">Chọn nhóm</a></li>
        <li><a href="#buoc-4">Liên hệ</a></li>
        <li><a href="#buoc-5">Xác nhận</a></li>
      </ol>
`;
const CUOI = ma`
    </main>
    <footer>
      <p>Việc khẩn cấp, gọi ngay <a href="tel:113">113</a>.</p>
    </footer>
  </body>
  </html>
`;
const BUOC_13 = ma`
      <form action="/api/gui-y-kien" method="post">
        <section id="buoc-1">
          <h2>Bước 1: Nội dung</h2>
          <label for="noi-dung">Chuyện gì đã xảy ra? Ở đâu, khi nào?</label>
          <textarea id="noi-dung" name="noi_dung" rows="6" required minlength="20" maxlength="2000"></textarea>
          <label for="anh">Ảnh minh chứng (không bắt buộc)</label>
          <input type="file" id="anh" name="anh" accept="image/jpeg,image/png,image/webp" multiple>
          <a href="#buoc-2">Tiếp: Phân tích</a>
        </section>

        <section id="buoc-2">
          <h2>Bước 2: Phân tích</h2>
          <p>Hệ thống đọc nội dung và gợi ý nhóm xử lý, mức độ khẩn. Bà con vẫn tự chọn lại được ở bước sau.</p>
          <details>
            <summary>Bước này làm gì?</summary>
            <p>Gợi ý chạy bằng quy tắc soạn sẵn ngay trong hệ thống, không gửi nội dung đi đâu khác.</p>
          </details>
          <a href="#buoc-3">Tiếp: Chọn nhóm</a>
        </section>

        <section id="buoc-3">
          <h2>Bước 3: Chọn nhóm</h2>
          <fieldset>
            <legend>Nhóm xử lý</legend>
            <label><input type="radio" name="nhom" value="to_giac" required> Tố giác tội phạm</label>
            <label><input type="radio" name="nhom" value="khieu_nai"> Khiếu nại</label>
            <label><input type="radio" name="nhom" value="phan_anh"> Phản ánh</label>
            <label><input type="radio" name="nhom" value="de_xuat"> Đề xuất</label>
          </fieldset>
          <a href="#buoc-4">Tiếp: Liên hệ</a>
        </section>
`;
const BUOC_45 = ma`
        <section id="buoc-4">
          <h2>Bước 4: Liên hệ</h2>
          <fieldset>
            <legend>Bạn muốn gửi thế nào?</legend>
            <label><input type="radio" name="cach_gui" value="an-danh" checked> Ẩn danh, không để lại tên</label>
            <label><input type="radio" name="cach_gui" value="co-ten"> Để lại tên và số điện thoại</label>
          </fieldset>
          <details>
            <summary>Gửi ẩn danh có an toàn không?</summary>
            <p>Có. Ẩn danh chỉ áp dụng cho nhóm Tố giác tội phạm. Bà con nên tả thật kỹ vì cán bộ không gọi lại hỏi thêm được.</p>
          </details>
          <fieldset>
            <legend>Thông tin liên hệ (khi chọn để lại tên)</legend>
            <label for="ho-ten">Họ và tên</label>
            <input id="ho-ten" name="ho_ten" autocomplete="name">
            <label for="sdt">Số điện thoại</label>
            <input id="sdt" name="so_dien_thoai" type="tel" inputmode="tel" autocomplete="tel" pattern="0[35789][0-9]{8}" placeholder="0938 271 645">
          </fieldset>
          <a href="#buoc-5">Tiếp: Xác nhận</a>
        </section>

        <section id="buoc-5">
          <h2>Bước 5: Xác nhận</h2>
          <label><input type="checkbox" name="dong_y" required> Tôi xác nhận thông tin là đúng sự thật</label>
          <button type="submit">Gửi ý kiến</button>
        </section>
      </form>
`;

module.exports = {
  n: 21,
  muc_tieu: [
    'Ghép mọi thứ của Phần 3 thành một trang gửi phản ánh 5 bước hoàn chỉnh, chỉ bằng HTML',
    'Dùng thêm hai công cụ mới: details/summary để giấu bớt chữ giải thích, accept để lọc loại tệp',
    'Tự kiểm trang của mình bằng danh sách: bộ khung, trợ năng, biểu mẫu, riêng tư',
    'Ôn lại 7 ngày của Phần 3 và nối mỗi ý với một tệp trong dự án thật'
  ],
  hoc: [
    { k: 'p', t: 'Bảy ngày qua bạn học từng mảnh. Hôm nay ghép lại thành **bộ khung của chính trang quan trọng nhất trong dự án**: trang gửi ý kiến. Chưa có màu (Phần 4 sẽ tô ở [[26]]), chưa có JavaScript (Phần 6 và 7 sẽ thổi hồn), nhưng mọi ô, mọi nhãn, mọi vùng đã đúng chỗ, đúng nghĩa. Một bộ khung tốt thì lớp nào đắp lên sau cũng dễ.' },

    { k: 'h', t: 'Trang thật có 5 bước' },
    { k: 'bang', dau: ['Bước', 'Trang thật làm gì', 'Trong bài hôm nay'],
      dong: [
        ['1. Nội dung', 'Ô nội dung, nút nói thay gõ, đính kèm ảnh (ảnh được vẽ lại để xoá GPS, [[16]])', '`textarea` có giới hạn, ô chọn tệp có `accept`'],
        ['2. Phân tích', 'Hệ thống đọc nội dung, gợi ý nhóm và mức khẩn bằng quy tắc soạn sẵn, không gọi dịch vụ AI nào ([[36]])', 'Đoạn giải thích trong `details`'],
        ['3. Chọn nhóm', 'Bốn nhóm: tố giác, khiếu nại, phản ánh, đề xuất; máy chủ chỉ nhận đúng bốn mã này ([[19]])', '`fieldset` radio, `required`'],
        ['4. Liên hệ', 'Ẩn danh hay để lại tên; ẩn danh chỉ cho nhóm tố giác; số điện thoại có thể được xác minh bằng mã ([[82]])', 'Hai nhóm radio và ô liên hệ'],
        ['5. Xác nhận', 'Xem lại, đánh dấu cam kết, gửi; nhận phiếu mã tra cứu', 'Ô đánh dấu `required` và nút gửi']
      ] },
    { k: 'du-an', t: 'Thanh tiến trình của trang thật nằm ở `src/components/FeedbackForm/StepIndicator.tsx`. Nó là một `ol` có `aria-label="Tiến trình gửi ý kiến"`, mỗi bước một `li`, và bước đang làm mang `aria-current="step"`: máy đọc màn hình báo “bước hiện tại”. Hôm nay bạn viết đúng cấu trúc đó, chỉ khác là mỗi bước là một liên kết nhảy tới phần tương ứng trên trang.' },
    { k: 'p', t: 'Vì sao hôm nay là một trang dài có neo `#buoc-1` … `#buoc-5`, còn trang thật hiện từng bước một? Vì muốn “hiện bước này, giấu bước kia” thì cần JavaScript. Trang thật dùng React giữ số bước hiện tại ([[51]]). Nó còn lo một chi tiết nhỏ mà chú thích trong `SendFeedbackPage.tsx` kể lại: đổi bước mà không cuộn lên đầu biểu mẫu thì bà con “rơi thẳng xuống chân trang”, thấy phần liên hệ trong khi đáng lẽ phải thấy bước mới.' },

    { k: 'h', t: 'Hai công cụ mới' },
    { k: 'ma', ngon: 'html', t: ma`
      <details>
        <summary>Gửi ẩn danh có an toàn không?</summary>
        <p>Có. Bà con nên tả thật kỹ vì cán bộ không gọi lại hỏi thêm được.</p>
      </details>
    ` },
    { k: 'p', t: '`details` là một khối **gập mở có sẵn trong HTML**: chỉ dòng `summary` hiện ra, bấm vào thì phần còn lại mở. Không cần một dòng JavaScript nào, bấm được bằng bàn phím, máy đọc báo “đang thu gọn” hay “đang mở”. Rất hợp cho những câu giải thích người cần thì đọc, người không cần thì khỏi rối mắt. Người lớn tuổi đỡ bị ngợp vì một bước có quá nhiều chữ.' },
    { k: 'ma', ngon: 'html', t: ma`
      <input type="file" name="anh" accept="image/jpeg,image/png,image/webp" multiple>
    ` },
    { k: 'p', t: '`accept` là **danh sách loại tệp được phép** (đúng tinh thần allow-list của luật 5): cửa sổ chọn tệp chỉ hiện ảnh JPEG, PNG, WebP. `multiple` cho chọn nhiều tệp một lần. Trên điện thoại, `accept="image/*"` còn cho chọn chụp ảnh luôn.' },
    { k: 'canh', t: '`accept` chỉ là **bộ lọc trong cửa sổ chọn tệp**, giống mọi thứ ở [[19]]: người dùng chọn “Tất cả tệp” là vượt qua, đổi đuôi `.exe` thành `.jpg` là vượt qua, gửi thẳng bằng `curl` là vượt qua. Máy chủ của dự án tự đọc **mấy byte đầu tệp** để biết tệp thật là gì, soi macro trong tệp văn bản, soi mã tự chạy trong PDF ([[85]]). `accept` chỉ để người dùng đỡ chọn nhầm.' },

    { k: 'h', t: 'Ôn tập Phần 3' },
    { k: 'bang', dau: ['Ngày', 'Ý chính', 'Thấy ở dự án thật'],
      dong: [
        ['[[15]]', 'Thẻ, thuộc tính, cây; bộ khung; trình duyệt tự sửa lỗi; chú thích ai cũng đọc được', '`index.html` (div root), `public/du-phong.html` (trang tĩnh khi sập)'],
        ['[[16]]', 'Liên kết an toàn, ảnh có alt, EXIF và GPS, danh sách, bảng', '`NewsCard.tsx` (noopener noreferrer), `compressImageFile` (xoá GPS)'],
        ['[[17]]', 'Vùng có nghĩa, liên kết bỏ qua, button thật, aria-label, role status/alert', '`App.tsx` (bỏ qua điều hướng), `CanhBaoMuaTrangChu.tsx`'],
        ['[[18]]', 'form, label, name, kiểu ô, fieldset, GET hay POST, hỏi ít nhất có thể', '`Input.tsx`, `XacMinhSoDienThoai.tsx` (one-time-code)'],
        ['[[19]]', 'Kiểm trên trình duyệt là tiện ích; kiểm ở máy chủ mới là bảo vệ', '`server/src/lib/security.js`, `routes/submissions.js`'],
        ['[[20]]', 'viewport, thẻ chia sẻ, CSP, tiêu đề bảo mật, robots.txt chỉ là lời nhờ', '`public/_headers`, `public/theme-init.js`, `public/robots.txt`']
      ] },
    { k: 'h', t: 'Danh sách tự kiểm trước khi nộp' },
    { k: 'ds', t: [
      '**Khung**: `<!doctype html>`, `lang="vi"`, `meta charset`, viewport không cấm phóng to, tiêu đề chung chung.',
      '**Vùng**: liên kết bỏ qua đứng đầu, `header`, `nav` có tên, một `main` duy nhất, `footer` có số khẩn cấp.',
      '**Tiêu đề**: một `h1`, mỗi bước một `h2`, không nhảy cấp.',
      '**Biểu mẫu**: `method="post"`; mọi ô có nhãn; mọi ô cần gửi có `name`; radio cùng nhóm cùng `name`; số điện thoại là `tel`.',
      '**Riêng tư**: không ô nào hỏi thứ không cần; tiêu đề tab không mang nội dung riêng; không chú thích nào lộ thông tin nội bộ.',
      '**Thử thật**: dùng trang chỉ bằng bàn phím từ đầu tới nút Gửi; mọi chỗ đều với tới được.'
    ] }
  ],
  lam: [
    { k: 'thu', id: '21t', loai: 'html',
      de: 'Phần 1/3: **bộ khung và thanh tiến trình**. Mã mẫu chỉ có phần thân trống. Hãy viết:\n\n1. Head: `meta charset`, viewport đúng, tiêu đề `Gửi ý kiến | Hộp thư khu phố 3`.\n2. Liên kết bỏ qua đứng đầu `body`, trỏ tới `#noi-dung-chinh`.\n3. `header` có liên kết logo (`aria-label="Về trang chủ"`) và `nav` (`aria-label="Điều hướng chính"`) với ít nhất 3 liên kết.\n4. `main id="noi-dung-chinh" tabindex="-1"` có `h1` `Gửi ý kiến`, rồi một `ol` `aria-label="Tiến trình gửi ý kiến"` gồm 5 `li > a` tới `#buoc-1`…`#buoc-5` (Nội dung, Phân tích, Chọn nhóm, Liên hệ, Xác nhận). Liên kết bước 1 có `aria-current="step"`.\n5. `footer` có liên kết `tel:113`.',
      mau: ma`
        <!doctype html>
        <html lang="vi">
        <head>
          <!-- charset, viewport, title -->
        </head>
        <body>
          <!-- liên kết bỏ qua, header, main, footer -->
        </body>
        </html>
      `,
      giai: DAU + CUOI,
      giai_thich: 'Trang này đã có đủ “xương sống”: máy đọc màn hình thấy bốn vùng, một tiêu đề cấp 1, một danh sách 5 bước có đánh dấu bước hiện tại. Hai phần sau sẽ lấp chỗ trống giữa `ol` và `</main>`.',
      goi_y: ['Chép lại bộ khung ở [[15]] và thanh trên ở bài 17u của [[17]], rồi sửa chữ.', 'Mỗi bước: `<li><a href="#buoc-2">Phân tích</a></li>`. Chỉ bước 1 có thêm `aria-current="step"`.', 'Footer: `<p>Việc khẩn cấp, gọi ngay <a href="tel:113">113</a>.</p>`.'],
      kiem: [{ thuoc_tinh: 'html', ten_tt: 'lang', la: 'vi' }, { ma_co_i: 'charset="utf-8"', ten: 'Có meta charset="utf-8"' }, { ma_co: 'width=device-width, initial-scale=1' }, { ma_khong: 'user-scalable' }, { tieu_de: 'Gửi ý kiến | Hộp thư khu phố 3' }, { co: 'body > a[href="#noi-dung-chinh"]:first-child' }, { co: 'header a[href="/"][aria-label="Về trang chủ"]' }, { co: 'header nav[aria-label] a', it_nhat: 3 }, { co: 'main#noi-dung-chinh[tabindex="-1"] > h1' }, { co: 'ol[aria-label="Tiến trình gửi ý kiến"] > li > a[href^="#buoc-"]', it_nhat: 5 }, { co: 'ol a[href="#buoc-1"][aria-current="step"]' }, { co: 'footer a[href="tel:113"]' }] },
    { k: 'thu', id: '21t2', loai: 'html',
      de: 'Phần 2/3: **bước 1 đến 3**. Mã mẫu là lời giải phần 1 kèm chỗ trống. Thêm vào chỗ đánh dấu một `form` (`action="/api/gui-y-kien"`, `method="post"`) gồm:\n\n1. `section id="buoc-1"`, `h2` `Bước 1: Nội dung`: ô `textarea` `id="noi-dung"` `name="noi_dung"` có nhãn, `required`, `minlength="20"`, `maxlength="2000"`; ô tệp `id="anh"` `name="anh"` có nhãn, `accept="image/jpeg,image/png,image/webp"`, `multiple`.\n2. `section id="buoc-2"`, `h2` `Bước 2: Phân tích`: một đoạn giải thích và một khối `details` có `summary`.\n3. `section id="buoc-3"`, `h2` `Bước 3: Chọn nhóm`: `fieldset` có `legend`, 4 radio `name="nhom"` với value `to_giac`, `khieu_nai`, `phan_anh`, `de_xuat`; ô đầu có `required`.\n4. Cuối mỗi section một liên kết tới bước sau (`#buoc-2`, `#buoc-3`, `#buoc-4`).\n\nChưa cần đóng form: phần 3 sẽ thêm bước 4, 5 rồi đóng.',
      mau: DAU + '      <!-- form, bước 1–3 viết ở đây -->\n' + CUOI,
      giai: DAU + BUOC_13 + '      </form>\n' + CUOI,
      giai_thich: 'Trong lời giải này form được đóng tạm ngay sau bước 3 cho trang hợp lệ. Thử bấm “Bước này làm gì?” trong khung xem: khối mở ra, bấm lại thì đóng. Thử bấm Tab tới nó rồi Enter: bàn phím cũng mở được.',
      goi_y: ['Mỗi bước là `<section id="buoc-N"><h2>…</h2> … <a href="#buoc-N+1">Tiếp: …</a></section>`.', 'Chỉ cần đặt `required` trên **một** ô radio là cả nhóm cùng name bị bắt buộc chọn.', 'Ô tệp: `<input type="file" id="anh" name="anh" accept="image/jpeg,image/png,image/webp" multiple>`, có `<label for="anh">` đứng trước.'],
      kiem: [{ thuoc_tinh: 'form', ten_tt: 'method', la: 'post' }, { co: 'form section#buoc-1 > h2' }, { co: 'label[for="noi-dung"]' }, { co: 'section#buoc-1 textarea#noi-dung[name="noi_dung"][required][minlength="20"][maxlength="2000"]' }, { co: 'label[for="anh"]' }, { co: 'section#buoc-1 input#anh[type="file"][name="anh"][multiple]' }, { thuoc_tinh: '#anh', ten_tt: 'accept', la: 'image/jpeg,image/png,image/webp' }, { co: 'section#buoc-2 > h2' }, { co: 'section#buoc-2 details > summary' }, { co: 'section#buoc-3 fieldset > legend' }, { co: 'section#buoc-3 input[type="radio"][name="nhom"]', it_nhat: 4 }, { co: 'input[name="nhom"][value="de_xuat"]' }, { co: 'input[name="nhom"][required]' }, { co: 'section#buoc-1 a[href="#buoc-2"]' }, { co: 'section#buoc-3 a[href="#buoc-4"]' }] },
    { k: 'thu', id: '21t3', loai: 'html',
      de: 'Phần 3/3: **bước 4, 5 và đóng biểu mẫu**. Thêm vào chỗ đánh dấu:\n\n1. `section id="buoc-4"`, `h2` `Bước 4: Liên hệ`: `fieldset` có `legend` với 2 radio `name="cach_gui"` (`an-danh` chọn sẵn, `co-ten`); một `details` giải thích ẩn danh; `fieldset` thứ hai có ô `ho-ten` (`autocomplete="name"`) và ô `sdt` (`type="tel"`, `autocomplete="tel"`, `pattern="0[35789][0-9]{8}"`), mỗi ô có nhãn. Cuối section có liên kết `#buoc-5`.\n2. `section id="buoc-5"`, `h2` `Bước 5: Xác nhận`: ô `checkbox` `name="dong_y"` `required` **bọc trong label**; nút `button type="submit"` chữ `Gửi ý kiến`.\n3. Đóng `</form>`.\n\nRồi đi lại danh sách tự kiểm ở phần Học.',
      mau: DAU + BUOC_13 + '        <!-- bước 4, 5 và đóng form viết ở đây -->\n' + CUOI,
      giai: DAU + BUOC_13 + BUOC_45 + CUOI,
      giai_thich: 'Xong bộ khung. Đếm thử: trang có 4 vùng, 1 `h1`, 5 `h2`, 1 biểu mẫu POST, mọi ô có nhãn và name, không ô nào bắt buộc nêu tên. Trong trang thật, khối liên hệ bị **khoá và giấu** khi chọn ẩn danh; ở đây chưa có JavaScript nên nó luôn hiện, và [[39]] sẽ làm phần đó. Lưu bài này lại: [[26]] sẽ tô màu chính trang này cho điện thoại.',
      goi_y: ['Radio chọn sẵn: thêm `checked` vào ô `an-danh`.', 'Ô đồng ý: `<label><input type="checkbox" name="dong_y" required> Tôi xác nhận thông tin là đúng sự thật</label>`.', '`</form>` đặt sau `</section>` của bước 5, trước `</main>`.'],
      kiem: [{ co: 'form section#buoc-4 > h2' }, { co: 'section#buoc-4 fieldset input[type="radio"][name="cach_gui"]', it_nhat: 2 }, { thuoc_tinh: 'input[value="an-danh"]', ten_tt: 'checked' }, { co: 'section#buoc-4 details > summary' }, { co: 'label[for="ho-ten"]' }, { co: 'input#ho-ten[name="ho_ten"][autocomplete="name"]' }, { co: 'label[for="sdt"]' }, { co: 'input#sdt[type="tel"][name="so_dien_thoai"][autocomplete="tel"]' }, { thuoc_tinh: '#sdt', ten_tt: 'pattern', la: '0[35789][0-9]{8}' }, { co: 'section#buoc-4 a[href="#buoc-5"]' }, { co: 'form section#buoc-5 > h2' }, { co: 'section#buoc-5 label > input[type="checkbox"][name="dong_y"][required]' }, { chu: 'section#buoc-5 button[type="submit"]', co_chu: 'Gửi ý kiến' }, { co: 'main form', it_nhat: 1 }, { khong_co: 'main > form ~ form' }] },
    { k: 'may', tieu: 'Đưa trang lên máy bạn và lưu bằng Git', buoc: [
      'Trong thư mục `hoc-web` (kho Git riêng bạn tạo ở [[14]]), tạo tệp `gui-phan-anh.html`, dán lời giải phần 3 (hoặc bản của bạn) vào. Mở bằng trình duyệt.',
      'Dùng trang **chỉ bằng bàn phím**: Tab từ liên kết bỏ qua tới nút Gửi. Ghi lại chỗ nào khó.',
      'Dán mã vào trình kiểm tra W3C ([[15]]) và sửa mọi lỗi nó báo.',
      'F12 → Lighthouse → Accessibility. Điểm bao nhiêu? Đọc từng mục nó gợi ý.',
      'Lưu lịch sử: `git add gui-phan-anh.html` rồi `git commit -m "Them trang gui phan anh 5 buoc bang HTML"` (dòng tiêu đề không dấu, như quy ước của dự án). Đẩy lên GitHub: `git push`.'
    ] },
    { k: 'tu-luan', id: '21-rieng-tu', de: 'Đi qua 5 bước của trang bạn vừa dựng. Ở **mỗi bước**, chỉ ra một chỗ mà nếu viết HTML ẩu thì danh tính hoặc dấu vết của người gửi có thể bị lộ, và lựa chọn nào trong bài hôm nay đã chặn chỗ đó. Bước nào **không** thể bảo vệ bằng HTML mà phải nhờ máy chủ?',
      goi_y: 'Gợi ý đáp: B1 ảnh có GPS (trang thật vẽ lại ảnh; HTML chỉ có accept, không xoá được GPS), nội dung không được vào tiêu đề tab; B2 gợi ý nhóm không gửi nội dung ra dịch vụ ngoài (không có thẻ script lạ, CSP connect-src); B3 nhóm lạ phải bị máy chủ từ chối (allow-list); B4 ẩn danh không vẽ ô tên, autocomplete trên máy dùng chung, method post để không vào lịch sử; B5 phiếu xác nhận không in tên và số. Không bảo vệ được bằng HTML: kiểm nhóm, độ dài, số điện thoại, xoá GPS khi kẻ xấu bỏ qua giao diện, mã hoá danh tính (ngày 77), giới hạn gửi (ngày 61). Thêm điểm nếu nhắc luật “Kiểm ở backend, luôn luôn”.' }
  ],
  kiem: [
    { id: '21a', hoi: 'Thanh tiến trình 5 bước nên dựng bằng phần tử nào?', chon: ['Năm thẻ div cạnh nhau', '`ol` có aria-label, bước hiện tại mang aria-current="step"', 'Một bảng 5 cột', 'Năm thẻ h2'], dung: 1, giai: 'Thứ tự các bước có ý nghĩa nên dùng ol. Máy đọc báo “danh sách 5 mục” và “bước hiện tại”. StepIndicator.tsx của dự án làm đúng như vậy.' },
    { id: '21b', hoi: 'Khối `details` / `summary` có lợi gì cho người lớn tuổi?', chon: ['Làm chữ to hơn', 'Tự đọc to nội dung', 'Giấu bớt chữ giải thích, ai cần mới mở; bấm được bằng bàn phím mà không cần JavaScript', 'Chặn người máy'], dung: 2, giai: 'Một bước ít chữ thì đỡ ngợp. details là phần tử có sẵn nên trợ năng đi kèm miễn phí.' },
    { id: '21c', hoi: '`accept="image/jpeg,image/png,image/webp"` trên ô chọn tệp có chặn được kẻ xấu gửi tệp độc không?', chon: ['Không: đó chỉ là bộ lọc trong cửa sổ chọn tệp; máy chủ phải tự đọc byte đầu tệp để biết tệp thật là gì', 'Có, trình duyệt sẽ quét virus', 'Có, nếu thêm required', 'Có, vì máy chủ đọc thuộc tính accept'], dung: 0, giai: 'Đổi đuôi tệp, chọn “Tất cả tệp”, hay gửi bằng curl đều vượt qua. Máy chủ của dự án kiểm chữ ký tệp, macro, mã tự chạy trong PDF (ngày 85).' },
    { id: '21d', hoi: 'Trong nhóm radio `name="nhom"`, muốn bắt buộc phải chọn một nhóm thì làm thế nào?', chon: ['Đặt required trên cả bốn ô, nếu thiếu một ô là không chạy', 'Không làm được với radio', 'Phải dùng select', 'Đặt required trên một ô là đủ: cả nhóm cùng name bị bắt buộc'], dung: 3, giai: 'Trình duyệt coi các ô radio cùng name là một nhóm. Đặt trên mọi ô cũng được, nhưng một ô là đủ.' },
    { id: '21e', hoi: 'Vì sao trang thật hiện **từng bước một** còn trang hôm nay là một trang dài có neo?', chon: ['Vì trang dài bị cấm', 'Vì giấu bước này, hiện bước kia cần JavaScript giữ số bước hiện tại; HTML thuần chỉ nhảy được bằng neo', 'Vì trang thật không có HTML', 'Vì neo không chạy trên điện thoại'], dung: 1, giai: 'Trang thật dùng React (ngày 51). Hôm nay là bộ khung; các lớp sau đắp lên.' },
    { id: '21f', hoi: 'Một bạn muốn tiêu đề tab đổi theo bước, ví dụ “Bước 4: Nguyễn Văn A, 0938 271 645”. Bạn nói sao?', chon: ['Hay, giúp người dùng biết mình ở đâu', 'Được nếu dùng HTTPS', 'Không: tiêu đề tab đi vào lịch sử, danh sách tab, màn hình chia sẻ; chỉ được ghi số bước, không bao giờ ghi thông tin riêng', 'Được nếu dùng thẻ og:title'], dung: 2, giai: 'Tiêu đề tab lan ra nhiều nơi ngoài trang (ngày 15). Ghi “Bước 4 / 5” thì được; tên và số thì không.' },
    { id: '21g', hoi: 'Trang hôm nay có `pattern` cho số điện thoại và `required` cho ô đồng ý. Máy chủ còn phải kiểm lại những gì?', chon: ['Không cần, trình duyệt đã kiểm', 'Chỉ cần kiểm ô đồng ý', 'Chỉ cần kiểm số điện thoại', 'Tất cả: nhóm theo allow-list, nội dung, độ dài, số điện thoại, ẩn danh đúng nhóm, tệp đính kèm'], dung: 3, giai: 'Kiểm ở backend, luôn luôn. Mọi thứ trên trang đều nằm trong tay người dùng.' },
    { id: '21h', hoi: 'Lệnh nào lưu trang vào lịch sử Git đúng quy ước dòng tiêu đề của dự án?', chon: ['`git commit -m "Them trang gui phan anh 5 buoc bang HTML"`', '`git commit -m "Thêm trang gửi phản ánh"`', '`git push -m "trang moi"`', '`git save gui-phan-anh.html`'], dung: 0, giai: 'Dự án viết dòng tiêu đề commit bằng tiếng Việt không dấu (ngày 13). Phải git add trước khi commit.' }
  ],
  them: [
    { k: 'thu', id: '21u', loai: 'html', cao: true,
      de: 'Thử thách: dựng **trang xác nhận đã gửi**, nơi bà con nhận mã tra cứu. Người ta hay chụp màn hình trang này gửi cho người nhà, nên nó phải **không lộ gì** ngoài thứ cần:\n\n1. Bộ khung đủ; tiêu đề chung `Đã nhận ý kiến | Hộp thư khu phố 3`; `meta name="robots" content="noindex, nofollow"`.\n2. `main` có `h1` `Đã nhận ý kiến của bà con` và một đoạn có mã tra cứu trong `strong`: `K7MX4P`.\n3. Một `dl` với ít nhất 3 cặp `dt`/`dd`: Nhóm, Cách gửi, Ngày nhận. **Không** có họ tên, số điện thoại hay nội dung tin.\n4. Đoạn `p role="status"` nhắc: `Bà con ghi lại mã tra cứu để theo dõi.`\n5. Liên kết tới `/tra-cuu`.',
      mau: ma`
        <!doctype html>
        <html lang="vi">
        <head>
          <!-- head -->
        </head>
        <body>
          <!-- main -->
        </body>
        </html>
      `,
      giai: ma`
        <!doctype html>
        <html lang="vi">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>Đã nhận ý kiến | Hộp thư khu phố 3</title>
          <meta name="robots" content="noindex, nofollow">
        </head>
        <body>
          <main>
            <h1>Đã nhận ý kiến của bà con</h1>
            <p>Mã tra cứu: <strong>K7MX4P</strong></p>
            <dl>
              <dt>Nhóm</dt>
              <dd>Tố giác tội phạm</dd>
              <dt>Cách gửi</dt>
              <dd>Ẩn danh</dd>
              <dt>Ngày nhận</dt>
              <dd>07/12/2026</dd>
            </dl>
            <p role="status">Bà con ghi lại mã tra cứu để theo dõi.</p>
            <a href="/tra-cuu">Tra cứu tình trạng xử lý</a>
          </main>
        </body>
        </html>
      `,
      giai_thich: 'Để ý mã `K7MX4P` không có số 0, chữ O, số 1, chữ I, chữ L: những ký tự dễ nhìn nhầm khi bà con chép tay. Dự án sinh mã theo đúng quy tắc đó ([[35]]), và còn cho tải **phiếu mã tra cứu** dạng ảnh, vẽ ngay trên máy người dùng, “không gửi gì lên máy chủ” (`src/utils/receipt.ts`).',
      goi_y: ['Head giống bài 20u của [[20]], đổi tiêu đề.', 'dl: `<dt>Nhóm</dt><dd>Tố giác tội phạm</dd>`, lặp lại cho Cách gửi, Ngày nhận.', 'Đừng thêm dòng nào có số điện thoại mẫu hay chữ “Họ và tên”.'],
      kiem: [{ tieu_de: 'Đã nhận ý kiến | Hộp thư khu phố 3' }, { ma_co: '<meta name="robots" content="noindex, nofollow">' }, { chu: 'main h1', co_chu: 'Đã nhận ý kiến' }, { chu: 'main strong', co_chu: 'K7MX4P' }, { co: 'dl > dt', it_nhat: 3 }, { co: 'dl > dd', it_nhat: 3 }, { chu: '[role="status"]', co_chu: 'ghi lại mã tra cứu' }, { co: 'a[href="/tra-cuu"]' }, { ma_khong: '0938', bao: 'Trang xác nhận không được hiện số điện thoại.' }, { ma_khong: 'Họ và tên', bao: 'Trang xác nhận không được hiện họ tên.' }] },
    { k: 'lien-ket', t: [
      { ten: 'MDN: phần tử details', url: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/details', loai: 'doc' },
      { ten: 'MDN: thuộc tính accept', url: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/accept', loai: 'doc' },
      { ten: 'W3C WAI: hướng dẫn biểu mẫu nhiều bước', url: 'https://www.w3.org/WAI/tutorials/forms/multi-page/', loai: 'bai' },
      { ten: 'GOV.UK Design System: mẫu “một việc mỗi trang”', url: 'https://design-system.service.gov.uk/patterns/question-pages/', loai: 'bai' },
      { ten: 'Tìm video: “HTML form project for beginners”', url: 'https://www.youtube.com/results?search_query=HTML+form+project+for+beginners', loai: 'video' }
    ] }
  ]
};
