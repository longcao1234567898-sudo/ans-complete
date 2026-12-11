'use strict';
const { ma } = require('../../cong-cu');
module.exports = {
  n: 17,
  muc_tieu: [
    'Chia trang bằng các vùng có nghĩa: header, nav, main, footer, section, article',
    'Làm trang dùng được bằng bàn phím: liên kết bỏ qua, button thật, thứ tự Tab hợp lý',
    'Đặt tên cho nút chỉ có biểu tượng, giấu biểu tượng trang trí, báo tin cho người không nhìn thấy bằng role="status" và role="alert"',
    'Biết dự án thật làm gì cho người khiếm thị và người lớn tuổi, và vì sao đó là chuyện quyền được tố giác'
  ],
  hoc: [
    { k: 'p', t: 'Hãy nghĩ tới những người sẽ mở trang gửi phản ánh: một ông cụ mắt kém dùng điện thoại chữ to, một chị khiếm thị nghe điện thoại đọc màn hình, một anh tay run chỉ bấm được nút to, một người chỉ dùng bàn phím vì không cầm được chuột. Nếu họ không gửi được tin, hệ thống đã **tước mất của họ quyền tố giác**. Trợ năng (accessibility, viết tắt a11y) không phải phần trang trí thêm; với một kênh dịch vụ công, nó là điều kiện để kênh đó có nghĩa.' },
    { k: 'p', t: 'Tin tốt: phần lớn trợ năng đến **miễn phí** khi bạn viết HTML đúng nghĩa. Hôm nay là những chỗ hay viết sai và cách viết đúng.' },

    { k: 'h', t: 'Máy đọc màn hình “thấy” trang thế nào' },
    { k: 'p', t: 'Người khiếm thị dùng **máy đọc màn hình**: TalkBack trên Android, VoiceOver trên iPhone và Mac, NVDA (miễn phí) trên Windows. Nó không nhìn màu hay vị trí; nó đọc **cây phần tử** bạn học hôm qua, theo thứ tự trong mã, và nói ra vai trò của từng thứ: “tiêu đề cấp 1”, “liên kết”, “nút”, “ô nhập, bắt buộc”. Người dùng lướt trang bằng cách nhảy theo tiêu đề, theo vùng, theo liên kết. Vì vậy, đúng phần tử là đúng lời đọc.' },

    { k: 'h', t: 'Vùng có nghĩa thay cho div' },
    { k: 'p', t: '`<div>` là cái hộp không mang nghĩa gì. Khi bạn chia trang toàn bằng div, máy đọc thấy một bức tường phẳng. HTML có sẵn những “hộp có tên” gọi là **vùng mốc** (landmark):' },
    { k: 'bang', dau: ['Phần tử', 'Chứa gì', 'Máy đọc báo'],
      dong: [
        ['`<header>`', 'Đầu trang: tên đơn vị, logo', '“banner”, vùng đầu trang'],
        ['`<nav>`', 'Các liên kết điều hướng chính', '“điều hướng”'],
        ['`<main>`', 'Nội dung chính. **Chỉ một** trên mỗi trang', '“nội dung chính”'],
        ['`<aside>`', 'Nội dung phụ bên lề', '“bổ sung”'],
        ['`<footer>`', 'Chân trang: liên hệ, chính sách', '“thông tin trang”'],
        ['`<section>`', 'Một phần có tiêu đề riêng', 'vùng, nếu có tên'],
        ['`<article>`', 'Một mẩu đứng riêng được: bài tin, một thẻ tin', 'bài viết']
      ] },
    { k: 'ma', ngon: 'html', t: ma`
      <body>
        <a class="bo-qua" href="#noi-dung-chinh">Bỏ qua điều hướng, vào thẳng nội dung</a>
        <header>
          <a href="/" aria-label="Về trang chủ">…logo…</a>
          <nav>
            <ul>
              <li><a href="/gui-y-kien">Gửi ý kiến</a></li>
              <li><a href="/tra-cuu">Tra cứu</a></li>
            </ul>
          </nav>
        </header>
        <main id="noi-dung-chinh" tabindex="-1">
          <h1>Gửi ý kiến</h1>
          …
        </main>
        <footer>Liên hệ trực ban…</footer>
      </body>
    ` },
    { k: 'h', t: 'Liên kết “bỏ qua”: đừng bắt người ta Tab qua cả thanh menu ở mọi trang' },
    { k: 'p', t: 'Người dùng bàn phím đi qua trang bằng phím **Tab**. Nếu thanh trên có mười liên kết, mỗi lần sang trang mới họ phải bấm Tab mười lần mới tới nội dung. Liên kết bỏ qua là liên kết **đầu tiên** của trang, trỏ thẳng tới `main`. Nó ẩn với người dùng chuột và chỉ hiện ra khi được Tab tới.' },
    { k: 'du-an', t: '`src/App.tsx` của dự án có đúng liên kết đó, chữ là “Bỏ qua điều hướng, vào thẳng nội dung”, trỏ tới `#noi-dung-chinh`. Chú thích giải thích: “Yêu cầu trợ năng cơ bản của một trang dịch vụ công.” Phần tử `main` mang `id="noi-dung-chinh"` và `tabIndex={-1}`. Giá trị -1 nghĩa là “không nằm trong vòng Tab, nhưng được phép nhận tiêu điểm khi có liên kết nhảy tới”. Thiếu nó, ở một số trình duyệt trang cuộn tới nhưng tiêu điểm bàn phím vẫn kẹt ở trên.' },

    { k: 'h', t: 'Nút phải là button, liên kết phải là a' },
    { k: 'p', t: 'Một lỗi cực phổ biến: `<div class="nut" onclick="gui()">Gửi</div>`. Với chuột thì chạy. Nhưng div **không nhận được Tab**, phím Enter không bấm được nó, máy đọc không báo đó là nút. Người dùng bàn phím và người khiếm thị đứng trước một bức tường.' },
    { k: 'bang', dau: ['Dùng', 'Khi', 'Được sẵn miễn phí'],
      dong: [
        ['`<a href="…">`', 'Bấm vào thì **đi tới** một chỗ khác', 'Tab tới được, Enter để mở, máy đọc báo “liên kết”, mở được tab mới'],
        ['`<button type="button">`', 'Bấm vào thì **làm một việc** tại chỗ: mở hộp, đọc to, xoá ảnh', 'Tab tới được, Enter và phím cách đều bấm được, máy đọc báo “nút”'],
        ['`<button type="submit">`', 'Gửi biểu mẫu', 'Như trên, và Enter trong ô nhập cũng gửi ([[18]])']
      ] },
    { k: 'luat', t: 'Allow-list, không deny-list. Tên cột `ORDER BY`, loại file upload, origin CORS: liệt kê cái được phép.' },
    { k: 'p', t: 'Luật trên của dự án nói về bảo mật, nhưng tinh thần “dùng thứ đã được định nghĩa rõ, đừng tự chế” cũng đúng cho trợ năng. Quy tắc số một của ARIA (bộ thuộc tính trợ năng): **dùng phần tử HTML có sẵn trước**; chỉ thêm `role`, `aria-*` khi HTML không có thứ bạn cần. ARIA sai còn tệ hơn không có ARIA, vì nó khiến máy đọc nói dối.' },

    { k: 'h', t: 'Đặt tên cho thứ không có chữ' },
    { k: 'p', t: 'Nút chỉ có biểu tượng (cái loa, dấu X, cái micro) thì máy đọc chỉ biết nói “nút”. Thêm `aria-label` để đặt tên. Ngược lại, biểu tượng nằm **cạnh** chữ chỉ để trang trí thì giấu đi bằng `aria-hidden="true"`, để máy đọc không đọc lủng củng.' },
    { k: 'ma', ngon: 'html', t: ma`
      <!-- Nút chỉ có biểu tượng: phải có tên -->
      <button type="button" aria-label="Nghe đọc nội dung">
        <svg aria-hidden="true" width="20" height="20">…</svg>
      </button>

      <!-- Biểu tượng cạnh chữ: giấu biểu tượng, chữ đã đủ nghĩa -->
      <a href="/"><svg aria-hidden="true">…</svg> Trang chủ</a>
    ` },
    { k: 'du-an', t: 'Thanh trên của dự án (`src/components/Layout/Header.tsx`) làm đúng hai việc này: liên kết logo mang `aria-label="Về trang chủ"`, còn biểu tượng cái khiên bên trong mang `aria-hidden`. Nút loa `SpeakButton` đọc to nội dung bằng giọng tiếng Việt cho “người khiếm thị, người lớn tuổi mắt kém, người không quen đọc chữ trên màn hình”; nút micro `VoiceInput` cho bà con **nói** thay vì gõ.' },

    { k: 'h', t: 'Báo tin cho người không nhìn thấy' },
    { k: 'p', t: 'Khi trang tự hiện một dòng như “Đã lưu bản nháp” hay “Số điện thoại chưa đúng”, người nhìn được thấy ngay. Người dùng máy đọc thì không, trừ khi vùng đó được đánh dấu là **vùng thông báo**:' },
    { k: 'bang', dau: ['Thuộc tính', 'Máy đọc làm gì', 'Dùng cho'],
      dong: [
        ['`role="status"`', 'Đọc khi người dùng **ngừng tay**, không cắt ngang', '“Đã lưu bản nháp”, “Đã gửi lại”'],
        ['`role="alert"`', '**Cắt ngang** để đọc ngay', 'Lỗi chặn việc gửi, cảnh báo nguy hiểm'],
        ['`aria-live="polite"` / `"assertive"`', 'Cách viết dài của hai dòng trên', 'Khi cần chỉnh chi tiết hơn']
      ] },
    { k: 'p', t: 'Dùng `alert` dè dặt. Một trang mà cái gì cũng cắt ngang thì người nghe không làm được việc gì.' },
    { k: 'du-an', t: 'Dải cảnh báo mưa ngập ở trang chủ (`CanhBaoMuaTrangChu.tsx`) có `role="alert"`, và chú thích ghi lại một chi tiết dễ sai: “role="alert" ở khung ngoài, không đặt lên chính liên kết — đặt lên liên kết thì trình đọc màn hình không còn nhận ra đó là chỗ bấm được.” Một thuộc tính `role` **thay** vai trò gốc của phần tử. Đặt `role="alert"` lên thẻ `a` là biến liên kết thành vùng thông báo, không còn là liên kết nữa.' },

    { k: 'h', t: 'Cho người lớn tuổi' },
    { k: 'ds', t: [
      '**Chỗ bấm đủ to**: khuyến nghị chung là khoảng 44×44 điểm. Chú thích trong `Header.tsx` ghi: nút “đã 40 px, dưới mức 44 px khuyên dùng cho người lớn tuổi”, nên khi thanh trên chật, nhóm làm dự án thu nhỏ chữ và khoảng cách chứ **không** thu nhỏ nút.',
      '**Không cấm phóng to**: đừng bao giờ thêm `user-scalable=no` vào thẻ viewport. Người mắt kém cần chụm hai ngón để phóng to ([[20]]).',
      '**Chữ có dấu phải hiện đủ**: chữ IN HOA có dấu hai tầng như Ố, Ộ dễ bị cắt mất dấu tuỳ phông. Thanh trên của dự án cố ý viết “Điểm Chạm An Ninh” hoa đầu từ thay vì in hoa toàn bộ.',
      '**Đừng chỉ dùng màu để báo**: ô lỗi viền đỏ thì phải kèm chữ báo lỗi. Người mù màu đỏ – xanh lá (khá phổ biến ở nam giới) không phân biệt được.'
    ] },
    { k: 'meo', t: 'Cách kiểm nhanh nhất là **tự dùng thử**: rút chuột ra, dùng trang chỉ bằng Tab, Shift+Tab, Enter và phím cách trong 5 phút. Bạn có luôn thấy mình đang đứng ở đâu không? Có chỗ nào không với tới được không? Rồi bật TalkBack hay VoiceOver, nhắm mắt và thử gửi một tin. Chrome còn có công cụ chấm điểm sẵn: F12 → **Lighthouse** → chọn Accessibility.' }
  ],
  lam: [
    { k: 'thu', id: '17t', loai: 'html',
      de: 'Trang này chia bố cục hoàn toàn bằng `div`. Hãy đổi sang vùng có nghĩa:\n\n1. `div class="dau-trang"` thành `header`, `div class="menu"` thành `nav`, `div class="noi-dung"` thành `main`, `div class="chan-trang"` thành `footer`.\n2. Cho `main` thuộc tính `id="noi-dung-chinh"` và `tabindex="-1"`.\n3. Thêm liên kết bỏ qua **đầu tiên** trong `body`: `<a href="#noi-dung-chinh">Bỏ qua điều hướng, vào thẳng nội dung</a>`.\n\nGiữ nguyên các `class` cũng được, không bắt buộc.',
      mau: ma`
        <div class="dau-trang">
          <b>Hộp thư khu phố 3</b>
          <div class="menu">
            <a href="/gui-y-kien">Gửi ý kiến</a>
            <a href="/tra-cuu">Tra cứu</a>
            <a href="/hoi-dap">Hỏi đáp</a>
          </div>
        </div>
        <div class="noi-dung">
          <h1>Gửi ý kiến</h1>
          <p>Bà con gửi phản ánh tại đây.</p>
        </div>
        <div class="chan-trang">Trực ban: 0938 271 645</div>
      `,
      giai: ma`
        <a href="#noi-dung-chinh">Bỏ qua điều hướng, vào thẳng nội dung</a>
        <header class="dau-trang">
          <b>Hộp thư khu phố 3</b>
          <nav class="menu">
            <a href="/gui-y-kien">Gửi ý kiến</a>
            <a href="/tra-cuu">Tra cứu</a>
            <a href="/hoi-dap">Hỏi đáp</a>
          </nav>
        </header>
        <main id="noi-dung-chinh" tabindex="-1" class="noi-dung">
          <h1>Gửi ý kiến</h1>
          <p>Bà con gửi phản ánh tại đây.</p>
        </main>
        <footer class="chan-trang">Trực ban: 0938 271 645</footer>
      `,
      giai_thich: 'Trang trông y như cũ, vì vùng mốc không có hình dạng riêng; khác biệt nằm ở chỗ máy đọc màn hình giờ thấy “banner”, “điều hướng”, “nội dung chính”, “thông tin trang” và nhảy thẳng được tới từng vùng. Bấm thử liên kết bỏ qua trong khung xem: nó cuộn tới main.',
      goi_y: ['Đổi cả thẻ mở lẫn thẻ đóng: `<div class="menu">…</div>` thành `<nav class="menu">…</nav>`.', '`nav` nằm bên trong `header`, giống như div menu từng nằm trong div đầu trang.', 'Liên kết bỏ qua đặt trên cùng, trước cả `header`.'],
      kiem: [{ co: 'header nav' }, { co: 'main#noi-dung-chinh' }, { thuoc_tinh: 'main', ten_tt: 'tabindex', la: '-1' }, { co: 'footer' }, { co: 'a[href="#noi-dung-chinh"]' }, { khong_co: 'div.menu, div.noi-dung, div.dau-trang, div.chan-trang' }, { co: 'body > a[href="#noi-dung-chinh"]:first-child', ten: 'Liên kết bỏ qua là phần tử đầu tiên trong body', bao: 'Liên kết bỏ qua phải đứng trên cùng, trước cả header.' }] },
    { k: 'thu', id: '17t2', loai: 'html',
      de: 'Ba nút điều khiển ảnh đính kèm đang viết bằng `div` và chỉ có biểu tượng. Sửa để người dùng bàn phím và máy đọc màn hình dùng được:\n\n1. Đổi mỗi `div class="nut"` thành `<button type="button">`.\n2. Đặt tên bằng `aria-label`: `Xoay ảnh`, `Xoá ảnh`, `Nghe đọc hướng dẫn`.\n3. Mọi `svg` bên trong nút là trang trí: thêm `aria-hidden="true"`.',
      mau: ma`
        <p>Ảnh minh chứng 1</p>
        <div class="nut"><svg width="20" height="20" viewBox="0 0 20 20"><path d="M4 10a6 6 0 1 1 2 4.5" fill="none" stroke="currentColor" stroke-width="2"/></svg></div>
        <div class="nut"><svg width="20" height="20" viewBox="0 0 20 20"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" stroke-width="2"/></svg></div>
        <div class="nut"><svg width="20" height="20" viewBox="0 0 20 20"><path d="M3 8h4l5-4v12l-5-4H3z" fill="currentColor"/></svg></div>
      `,
      giai: ma`
        <p>Ảnh minh chứng 1</p>
        <button type="button" aria-label="Xoay ảnh"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20"><path d="M4 10a6 6 0 1 1 2 4.5" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>
        <button type="button" aria-label="Xoá ảnh"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" stroke-width="2"/></svg></button>
        <button type="button" aria-label="Nghe đọc hướng dẫn"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20"><path d="M3 8h4l5-4v12l-5-4H3z" fill="currentColor"/></svg></button>
      `,
      giai_thich: 'Bấm vào khung xem rồi nhấn Tab: tiêu điểm giờ đi qua đúng ba nút, có viền sáng báo chỗ đang đứng. Với bản div cũ, Tab đi thẳng qua mà không dừng. `type="button"` cần thiết khi nút nằm trong biểu mẫu, nếu không trình duyệt coi nó là nút gửi ([[18]]).',
      goi_y: ['`<div class="nut">…</div>` thành `<button type="button" aria-label="…">…</button>`.', 'Thứ tự tên theo hình: mũi tên vòng là xoay, dấu X là xoá, cái loa là nghe đọc.', 'Thêm `aria-hidden="true"` ngay trong thẻ mở `<svg …>`.'],
      kiem: [{ khong_co: 'div.nut' }, { co: 'button[type="button"]', it_nhat: 3 }, { co: 'button[aria-label="Xoay ảnh"]' }, { co: 'button[aria-label="Xoá ảnh"]' }, { co: 'button[aria-label="Nghe đọc hướng dẫn"]' }, { co: 'button svg[aria-hidden="true"]', it_nhat: 3 }] },
    { k: 'thu', id: '17t3', loai: 'html',
      de: 'Hai vùng thông báo đang đặt sai:\n\n1. Dòng “Đã lưu bản nháp” là tin nhẹ, không cần cắt ngang: đổi `role="alert"` của nó thành `role="status"`.\n2. Cảnh báo ngập đang đặt `role="alert"` **lên chính liên kết**, làm máy đọc không còn nhận ra chỗ bấm. Bỏ `role` khỏi thẻ `a`, bọc liên kết trong một `<div role="alert">`.',
      mau: ma`
        <p role="alert">Đã lưu bản nháp lúc 20:15.</p>

        <a href="/diem-den" role="alert">Dự báo mưa to: đường Lê Văn A có thể ngập từ 17 giờ. Xem bản đồ.</a>
      `,
      giai: ma`
        <p role="status">Đã lưu bản nháp lúc 20:15.</p>

        <div role="alert">
          <a href="/diem-den">Dự báo mưa to: đường Lê Văn A có thể ngập từ 17 giờ. Xem bản đồ.</a>
        </div>
      `,
      giai_thich: 'Đây đúng là cách dự án đã sửa ở `CanhBaoMuaTrangChu.tsx`. Vùng thông báo chỉ hoạt động khi nó **đã có sẵn trên trang** rồi chữ bên trong mới đổi; ở [[39]] khi viết JavaScript bạn sẽ đặt sẵn một `p role="status"` rỗng và điền chữ vào sau.',
      goi_y: ['Chỉ đổi chữ `alert` thành `status` trong dòng đầu.', 'Xoá ` role="alert"` khỏi thẻ `a`, rồi viết `<div role="alert">` ở trên và `</div>` ở dưới liên kết.'],
      kiem: [{ chu: '[role="status"]', co_chu: 'Đã lưu bản nháp' }, { khong_co: 'a[role]' }, { co: 'div[role="alert"] > a[href="/diem-den"]' }, { khong_co: 'p[role="alert"]' }] },
    { k: 'may', tieu: 'Dùng trang như người không nhìn thấy, không cầm được chuột', buoc: [
      'Mở một trang dịch vụ công bất kỳ trên máy tính. Không chạm chuột: chỉ dùng **Tab** (tới), **Shift+Tab** (lùi), **Enter** (bấm liên kết, nút), **phím cách** (bấm nút, đánh dấu ô chọn). Có lúc nào bạn không biết mình đang đứng ở đâu không?',
      'Ngay khi trang vừa mở, bấm Tab một lần: có hiện liên kết “bỏ qua” không?',
      'Trên điện thoại Android: Cài đặt → Hỗ trợ tiếp cận → **TalkBack** → bật. (iPhone: Cài đặt → Trợ năng → **VoiceOver**.) Vuốt phải để đi tới, chạm hai lần để bấm. Mở thử một trang web và nghe nó đọc. **Nhớ cách tắt trước khi bật**: đọc kỹ hướng dẫn hiện ra lúc bật.',
      'Trên máy tính, mở F12 → **Lighthouse**, chọn chỉ mục **Accessibility**, bấm phân tích. Đọc ba lỗi đầu tiên nó báo.',
      'Ghi lại vào sổ tay: ba chỗ khó nhất khi dùng bằng bàn phím hoặc máy đọc. Ở [[21]] bạn sẽ tự tránh chúng trong trang của mình.'
    ] },
    { k: 'tu-luan', id: '17-ba-cu', de: 'Một bà cụ 70 tuổi, mắt kém, dùng điện thoại Android cũ có bật chữ cỡ lớn, muốn báo một vụ trộm vặt trong hẻm vào buổi tối. Liệt kê ít nhất **bốn** điều trang gửi phản ánh phải làm đúng (về HTML, cách bố trí hoặc cách báo tin) để bà gửi được, và nói vì sao mỗi điều quan trọng với bà.',
      goi_y: 'Ý đúng (cần 4): chỗ bấm to khoảng 44 px trở lên, cách nhau đủ xa; cho phép phóng to, không dùng user-scalable=no; chữ đủ to và tương phản, chế độ tối không làm mờ chữ; nhãn rõ cho từng ô (ngày 18), không chỉ dùng chữ mờ trong ô; nút loa đọc to, nút micro nói thay gõ; lỗi báo bằng chữ kèm màu, đọc được bằng role=alert; ít bước, có số bước rõ (ol); không bắt nhập thứ không cần (như tên). Thêm điểm nếu nối với lý do: không gửi được là mất quyền tố giác, và người khó dùng web có thể bỏ cuộc rồi không báo nữa.' }
  ],
  kiem: [
    { id: '17a', hoi: 'Mỗi trang nên có bao nhiêu phần tử `main`?', chon: ['Bao nhiêu cũng được', 'Một', 'Ít nhất hai: một cho nội dung, một cho menu', 'Không cần, div là đủ'], dung: 1, giai: 'main là “nội dung chính” của trang; máy đọc cho người dùng nhảy thẳng tới nó. Có hai cái thì không còn biết đâu là chính.' },
    { id: '17b', hoi: 'Liên kết “Bỏ qua điều hướng, vào thẳng nội dung” giúp ai?', chon: ['Người dùng chuột muốn đọc nhanh', 'Máy tìm kiếm Google', 'Người dùng bàn phím và máy đọc màn hình, khỏi phải Tab qua cả thanh menu ở mọi trang', 'Người dùng mạng chậm'], dung: 2, giai: 'Nó là liên kết đầu tiên, ẩn với chuột, hiện khi được Tab tới, và trỏ thẳng vào main.' },
    { id: '17c', hoi: '`<div onclick="xoa()">Xoá</div>` sai ở đâu?', chon: ['Không sai, chạy bình thường', 'Chữ Xoá phải viết hoa', 'Phải viết onClick', 'Div không nhận Tab, Enter không bấm được, máy đọc không báo là nút; phải dùng button'], dung: 3, giai: 'Với chuột thì chạy, nên lỗi này dễ lọt. button có sẵn mọi thứ: nhận Tab, bấm bằng Enter và phím cách, được đọc là “nút”.' },
    { id: '17d', hoi: 'Một nút chỉ có biểu tượng cái loa. Viết thế nào để máy đọc biết nó làm gì?', chon: ['`<button type="button" aria-label="Nghe đọc">` và giấu svg bằng aria-hidden', '`<button title="loa">`', 'Thêm class="loa"', 'Đặt tên tệp ảnh là nghe-doc.svg'], dung: 0, giai: 'aria-label đặt tên cho nút. svg bên trong là hình trang trí, aria-hidden để máy đọc khỏi đọc thừa.' },
    { id: '17e', hoi: '“Đã lưu bản nháp” nên dùng role nào?', chon: ['`role="alert"`', '`role="button"`', '`role="banner"`', '`role="status"`'], dung: 3, giai: 'status đọc khi người dùng ngừng tay, không cắt ngang. alert để dành cho lỗi chặn việc gửi hay cảnh báo nguy hiểm.' },
    { id: '17f', hoi: 'Vì sao dự án đặt `role="alert"` ở khung bao ngoài chứ không đặt lên chính liên kết cảnh báo ngập?', chon: ['Vì role trên thẻ a thay vai trò gốc: máy đọc không còn nhận ra đó là liên kết bấm được', 'Vì thẻ a không có thuộc tính role', 'Vì alert làm liên kết đổi màu đỏ', 'Vì khung ngoài tải nhanh hơn'], dung: 0, giai: 'role ghi đè vai trò. Liên kết thành “vùng thông báo” và mất vai trò liên kết.' },
    { id: '17g', hoi: 'Thanh trên quá chật trên điện thoại 360 px. Theo cách dự án làm, nên bớt chỗ ở đâu?', chon: ['Thu nút xuống 30 px', 'Bớt cỡ chữ và khoảng cách, giữ nút đủ to cho người lớn tuổi', 'Bỏ nút chế độ tối và nút ngôn ngữ', 'Cấm phóng to trang'], dung: 1, giai: 'Nút đã 40 px, dưới mức 44 px khuyên dùng. Thu nhỏ nữa thì người tay run bấm trượt. Dự án chọn bớt cỡ chữ, khoảng cách (ND-108).' },
    { id: '17h', hoi: 'Quy tắc số một khi dùng ARIA là gì?', chon: ['Thêm aria-label cho mọi phần tử', 'Luôn dùng role="button" thay cho button', 'Dùng phần tử HTML có sẵn trước; chỉ thêm ARIA khi HTML không có thứ cần', 'ARIA chỉ dùng cho điện thoại'], dung: 2, giai: 'Phần tử có sẵn mang theo đủ hành vi bàn phím và lời đọc. ARIA chỉ đổi lời đọc, không thêm hành vi, và dùng sai thì máy đọc nói dối.' }
  ],
  them: [
    { k: 'thu', id: '17u', loai: 'html', cao: true,
      de: 'Thử thách: viết thanh trên hoàn chỉnh, có trợ năng:\n\n1. `header` chứa liên kết logo `href="/"` có `aria-label="Về trang chủ"`; bên trong là một `svg` trang trí có `aria-hidden="true"` và chữ `Hộp thư khu phố 3`.\n2. `nav` có `aria-label="Điều hướng chính"`, chứa `ul` với ít nhất 3 mục `li > a`.\n3. Liên kết của trang đang mở (`/gui-y-kien`) có `aria-current="page"` để máy đọc báo “trang hiện tại”.\n4. Một nút `button type="button"` chỉ có biểu tượng, `aria-label="Bật chế độ tối"`.',
      mau: ma`
        <!-- header + nav ở đây -->
        <main><h1>Gửi ý kiến</h1></main>
      `,
      giai: ma`
        <header>
          <a href="/" aria-label="Về trang chủ">
            <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24"><path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z" fill="currentColor"/></svg>
            Hộp thư khu phố 3
          </a>
          <nav aria-label="Điều hướng chính">
            <ul>
              <li><a href="/gui-y-kien" aria-current="page">Gửi ý kiến</a></li>
              <li><a href="/tra-cuu">Tra cứu</a></li>
              <li><a href="/hoi-dap">Hỏi đáp</a></li>
            </ul>
          </nav>
          <button type="button" aria-label="Bật chế độ tối">
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20"><circle cx="10" cy="10" r="6" fill="currentColor"/></svg>
          </button>
        </header>
        <main><h1>Gửi ý kiến</h1></main>
      `,
      giai_thich: 'Khi một trang có nhiều `nav` (thanh trên, chân trang), `aria-label` cho từng cái giúp máy đọc phân biệt. Ở [[22]] CSS sẽ tô liên kết có `aria-current="page"` khác đi, để người nhìn cũng thấy mình đang ở trang nào: một thuộc tính phục vụ cả hai nhóm người dùng.',
      goi_y: ['Liên kết logo: `<a href="/" aria-label="Về trang chủ"><svg aria-hidden="true">…</svg> Hộp thư khu phố 3</a>`.', '`aria-current="page"` đặt trên đúng một liên kết: `/gui-y-kien`.', 'Nút biểu tượng giống bài 17t2.'],
      kiem: [{ co: 'header a[href="/"][aria-label="Về trang chủ"] svg[aria-hidden="true"]' }, { co: 'nav[aria-label] ul li a', it_nhat: 3 }, { co: 'nav a[href="/gui-y-kien"][aria-current="page"]' }, { co: 'button[type="button"][aria-label="Bật chế độ tối"]' }, { co: 'main h1' }] },
    { k: 'lien-ket', t: [
      { ten: 'MDN: HTML và trợ năng', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Accessibility/HTML', loai: 'bai' },
      { ten: 'web.dev: khoá học trợ năng (Learn Accessibility)', url: 'https://web.dev/learn/accessibility', loai: 'bai' },
      { ten: 'W3C WAI: tra nhanh chuẩn WCAG 2.2', url: 'https://www.w3.org/WAI/WCAG22/quickref/', loai: 'doc' },
      { ten: 'W3C WAI: mẫu thiết kế ARIA (APG)', url: 'https://www.w3.org/WAI/ARIA/apg/', loai: 'doc' },
      { ten: 'NVDA: máy đọc màn hình miễn phí cho Windows', url: 'https://www.nvaccess.org/download/', loai: 'cong-cu' },
      { ten: 'Tìm video: “TalkBack hướng dẫn sử dụng”', url: 'https://www.youtube.com/results?search_query=TalkBack+h%C6%B0%E1%BB%9Bng+d%E1%BA%ABn+s%E1%BB%AD+d%E1%BB%A5ng', loai: 'video' }
    ] }
  ]
};
