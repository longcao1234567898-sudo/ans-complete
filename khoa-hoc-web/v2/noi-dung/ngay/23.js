'use strict';
const { ma } = require('../../cong-cu');

const HTML_TIEN_TRINH = ma`
  <ol class="tien-trinh" aria-label="Tiến trình gửi ý kiến">
    <li><a href="#buoc-1"><span class="so">1</span><span class="nhan">Nội dung</span></a></li>
    <li><a href="#buoc-2" aria-current="step"><span class="so">2</span><span class="nhan">Phân tích</span></a></li>
    <li><a href="#buoc-3"><span class="so">3</span><span class="nhan">Chọn nhóm</span></a></li>
    <li><a href="#buoc-4"><span class="so">4</span><span class="nhan">Liên hệ</span></a></li>
    <li><a href="#buoc-5"><span class="so">5</span><span class="nhan">Xác nhận</span></a></li>
  </ol>
`;

module.exports = {
  n: 23,
  muc_tieu: [
    'Xếp phần tử theo một hàng hay một cột bằng Flexbox: trục chính, căn, giãn, co',
    'Xếp lưới hai chiều bằng Grid: cột fr, repeat, gap, tự xuống hàng bằng auto-fit',
    'Đặt phần tử nổi bằng position (relative, absolute, fixed, sticky) và xếp lớp bằng z-index',
    'Dùng biến CSS để nhiều phần tử cùng nghe một con số, như nút SOS và nút trợ lý của dự án'
  ],
  hoc: [
    { k: 'p', t: 'Hôm qua bạn tô từng hộp. Hôm nay bạn **xếp** các hộp: hộp nào cạnh hộp nào, hộp nào nổi lên trên. Gần như mọi bố cục trên web hiện đại chỉ dùng hai công cụ: **Flexbox** cho một hàng hoặc một cột, **Grid** cho lưới hai chiều. Đếm thử trong dự án (lúc viết bài, Flexbox xuất hiện gấp khoảng mười lần Grid):' },
    { k: 'ma', ngon: 'sh', t: ma`
      grep -rhoE '\bflex\b' src --include=*.tsx | wc -l
      grep -rhoE '\bgrid\b' src --include=*.tsx | wc -l
    ` },

    { k: 'h', t: 'display: mỗi hộp đứng thế nào' },
    { k: 'bang', dau: ['Giá trị', 'Cư xử', 'Thẻ mặc định'],
      dong: [
        ['`block`', 'Chiếm trọn một hàng, xếp chồng xuống', 'div, p, h1, section, form'],
        ['`inline`', 'Nằm trong dòng chữ, không nhận width/height', 'a, span, strong'],
        ['`inline-block`, `inline-flex`', 'Nằm trong dòng nhưng có kích thước như hộp', 'button (gần như vậy)'],
        ['`flex`', 'Con xếp theo một trục', '(tự đặt)'],
        ['`grid`', 'Con xếp vào lưới', '(tự đặt)'],
        ['`none`', 'Biến mất hẳn, máy đọc màn hình cũng không thấy', 'phần tử có thuộc tính hidden']
      ] },

    { k: 'h', t: 'Flexbox' },
    { k: 'p', t: 'Đặt `display: flex` lên **hộp cha** thì các con xếp thành hàng theo **trục chính** (`flex-direction: row`, ngang) hoặc thành cột (`column`). Bốn thuộc tính dùng nhiều nhất: `justify-content` căn theo trục chính, `align-items` căn theo trục vuông góc, `gap` khoảng cách giữa các con, `flex-wrap: wrap` cho xuống hàng khi chật. Đổi thử:' },
    { k: 'widget', ten: 'flex-thu' },
    { k: 'p', t: 'Trên **con**: `flex: 1` nghĩa là “giãn ra chia đều chỗ trống”; `flex-shrink: 0` nghĩa là “đừng bóp tôi” (biểu tượng, vòng số); `min-width: 0` cho phép con chứa chữ dài **co lại và xuống dòng** thay vì đẩy tràn cả trang. Thiếu `min-width: 0` là thủ phạm số một của thanh cuộn ngang trên điện thoại.' },
    { k: 'du-an', t: 'Thanh tiến trình thật (`StepIndicator.tsx`) là Flexbox lồng nhau. Tailwind viết tắt (học ở [[25]]), dịch ra CSS:\n\n`ol` “flex items-center” → `display: flex; align-items: center` · mỗi `li` “flex flex-1 items-center last:flex-none” → mỗi bước giãn đều, riêng bước cuối không giãn · khối số + nhãn “flex flex-col items-center gap-1.5” → xếp dọc, căn giữa · đoạn gạch nối “h-0.5 flex-1” → một vạch cao 2 px giãn đầy khoảng giữa hai vòng số · vòng số “flex h-8 w-8 shrink-0 … rounded-full” → tròn 32 px, không bao giờ bị bóp méo.' },

    { k: 'h', t: 'Grid' },
    { k: 'ma', ngon: 'css', t: ma`
      .luoi {
        display: grid;
        grid-template-columns: repeat(2, 1fr);   /* hai cột bằng nhau */
        gap: 12px;
      }
      .luoi-tin {
        display: grid;
        /* bao nhiêu cột cũng được, mỗi cột ít nhất 220px: tự xuống hàng */
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 24px;
      }
    ` },
    { k: 'p', t: '`fr` là “một phần chỗ trống”: `1fr 2fr` thì cột sau rộng gấp đôi cột trước. `repeat(auto-fit, minmax(220px, 1fr))` là câu thần chú quen thuộc: màn rộng thì bốn cột, màn hẹp tự còn một cột, **không cần media query**. Dự án dùng Grid cho những chỗ là lưới thật: bốn nhóm xử lý ở bước 3 (`CategorySelect.tsx`: một cột trên điện thoại, hai cột từ màn vừa), bốn ô thống kê trang chủ (`KhuThongKe.tsx`: 2 rồi 4 cột), các cột chân trang (`Footer.tsx`: 1, 2 rồi 4 cột).' },
    { k: 'meo', t: 'Chọn nhanh: một chiều (một hàng nút, một thanh bước, nhãn + ô nhập) → Flexbox. Hai chiều (thẻ tin, ô thống kê, các cột chân trang) → Grid. Hai thứ lồng được vào nhau: mỗi ô của Grid lại là một hộp Flexbox.' },

    { k: 'h', t: 'position: lấy phần tử ra khỏi dòng chảy' },
    { k: 'bang', dau: ['Giá trị', 'Bám theo', 'Ví dụ trong dự án'],
      dong: [
        ['`static`', 'Mặc định, nằm đúng chỗ trong dòng chảy', 'Hầu hết phần tử'],
        ['`relative`', 'Chỗ của chính nó; làm **mốc** cho con absolute', '`.btn-shine` làm mốc cho vệt sáng `::after`'],
        ['`absolute`', 'Tổ tiên gần nhất không phải static', 'Vệt sáng, chấm đếm tin mới trên biểu tượng'],
        ['`fixed`', '**Màn hình**: cuộn trang không di chuyển', 'Nút SOS, nút trợ lý, thanh điều hướng dưới trên điện thoại'],
        ['`sticky`', 'Chạy theo dòng chảy, tới mép thì dính lại', 'Thanh đầu trang (`Header.tsx`: “sticky top-0 z-40”)']
      ] },
    { k: 'p', t: '`z-index` quyết định ai nằm trên ai khi chồng nhau (chỉ có tác dụng với phần tử đã đặt position). Số to nằm trên. Trong dự án: thanh đầu trang và thanh dưới `z-40`, nút SOS `z-50` (không gì được che nó), hàng chờ gửi ngầm `z-[60]`.' },

    { k: 'h', t: 'Biến CSS: một con số, nhiều người nghe' },
    { k: 'p', t: 'Trên điện thoại, thanh điều hướng dưới (`MobileTabBar.tsx`) trượt lên khi cuộn lên, trượt xuống khi cuộn xuống. Nếu nút SOS cứ nằm cố định ở đáy thì lúc thanh hiện nó **đè lên** một mục điều hướng. Cách giải của dự án: một **biến CSS** `--tab-bar-h`. Thanh dưới đặt biến (bằng JavaScript, vì phải biết thanh đang hiện hay ẩn):' },
    { k: 'ma', ngon: 'js', ten: 'MobileTabBar.tsx (rút gọn)', t: ma`
      document.documentElement.style.setProperty(
        '--tab-bar-h',
        dienThoai && hien ? '4.25rem' : '0rem'
      );
    ` },
    { k: 'p', t: 'Nút SOS và nút trợ lý cùng đọc biến đó, **cùng một công thức**, nên đáy hai nút luôn thẳng hàng và cùng nhô lên khi thanh hiện:' },
    { k: 'ma', ngon: 'css', t: ma`
      bottom: calc(1.25rem + var(--tab-bar-h, 0rem));   /* 0rem: giá trị dự phòng khi biến chưa có */
    ` },
    { k: 'du-an', t: 'Chú thích trong `EmergencyButton.tsx` giải thích luật chơi: SOS là nút quan trọng nhất, “không được để nó che thứ khác hay bị thứ khác che”; và một bài học xương máu: “ĐỪNG bù trừ thêm gì ở đây” (lần trước trừ 1rem “cho đẹp” thì hai nút lệch nhau). Còn một tầng nữa: khi bà con đang gõ trong một ô nhập, bàn phím chiếm nửa màn hình và hai nút nổi đè lên chữ đang gõ (“ô nhập email bị nút SOS che mất đầu dòng”). `useDangGo.ts` phát hiện lúc đang gõ để làm mờ hai nút và cho bấm xuyên qua (`pointer-events: none`).' },
    { k: 'canh', t: 'iPhone có “tai thỏ” và thanh vuốt ở đáy. Phần tử `fixed` sát đáy phải chừa thêm `env(safe-area-inset-bottom)`, như thanh dưới của dự án: `padding-bottom: env(safe-area-inset-bottom)`. Giá trị này chỉ khác 0 khi trang khai báo `viewport-fit=cover` trong meta viewport.' }
  ],
  lam: [
    { k: 'thu', id: '23t', loai: 'html',
      de: 'Dựng thanh tiến trình 5 bước bằng Flexbox (HTML có sẵn, giống bài [[21]]). Viết CSS:\n\n1. `.tien-trinh`: `display: flex`, `gap: 8px`, bỏ dấu đầu dòng (`list-style: none`), `padding: 0`, `margin: 0`.\n2. `.tien-trinh li`: `flex: 1`, `min-width: 0`.\n3. `.tien-trinh a`: `display: flex`, `flex-direction: column`, `align-items: center`, `gap: 4px`, bỏ gạch chân, màu `#475569`.\n4. `.so`: `display: flex`, căn giữa cả hai chiều (`align-items` và `justify-content` là `center`), rộng và cao `32px`, `border-radius: 50%`, nền `#e2e8f0`.\n5. `[aria-current="step"] .so`: nền `#1b5e20`, chữ `#ffffff`.\n6. `.nhan`: cỡ chữ `12px`, `text-align: center`.',
      html: HTML_TIEN_TRINH,
      mau: ma`
        .tien-trinh {
        }
      `,
      giai: ma`
        .tien-trinh {
          display: flex;
          gap: 8px;
          list-style: none;
          padding: 0;
          margin: 0;
        }
        .tien-trinh li {
          flex: 1;
          min-width: 0;
        }
        .tien-trinh a {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
          text-decoration: none;
          color: #475569;
        }
        .so {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: #e2e8f0;
          font-weight: 700;
        }
        [aria-current="step"] .so {
          background: #1b5e20;
          color: #ffffff;
        }
        .nhan {
          font-size: 12px;
          text-align: center;
        }
      `,
      giai_thich: 'Để ý bước đang làm được tô **nhờ thuộc tính aria-current** chứ không nhờ một class riêng: một thứ vừa báo cho máy đọc màn hình vừa làm móc cho CSS, không bao giờ lệch nhau. Kéo hẹp khung xem: nhờ `min-width: 0`, chữ “Chọn nhóm” xuống dòng thay vì đẩy tràn.',
      goi_y: ['Hai thuộc tính căn giữa trong Flexbox: `align-items: center;` (trục dọc khi xếp hàng ngang) và `justify-content: center;` (trục ngang).', 'Hình tròn: rộng = cao, rồi `border-radius: 50%;`.', 'Bộ chọn thuộc tính: `[aria-current="step"] .so { … }`, có dấu cách vì .so nằm bên trong.'],
      kiem: [{ kieu: '.tien-trinh', prop: 'display', la: 'flex' }, { kieu: '.tien-trinh', prop: 'column-gap', la: '8px' }, { kieu: '.tien-trinh', prop: 'list-style-type', la: 'none' }, { kieu: '.tien-trinh li', prop: 'flex-grow', la: '1' }, { kieu: '.tien-trinh li', prop: 'min-width', la: '0px' }, { kieu: '.tien-trinh a', prop: 'flex-direction', la: 'column' }, { kieu: '.tien-trinh a', prop: 'align-items', la: 'center' }, { kieu: '.so', prop: 'justify-content', la: 'center' }, { kieu: '.so', prop: 'width', la: '32px' }, { kieu: '.so', prop: 'border-top-left-radius', la: '50%' }, { kieu: '[aria-current="step"] .so', prop: 'background-color', la: '#1b5e20' }, { kieu: '.nhan', prop: 'font-size', la: '12px' }] },
    { k: 'thu', id: '23t2', loai: 'html',
      de: 'Bước 3 “Chọn nhóm” cần bốn ô lớn, dễ bấm. Viết CSS:\n\n1. `.luoi`: `display: grid`, hai cột bằng nhau viết **đúng** là `grid-template-columns: repeat(2, 1fr);`, `gap: 12px`.\n2. `.the-nhom`: `display: flex`, `align-items: center`, `gap: 12px`, cao tối thiểu `56px`, đệm trái phải `16px`, viền `2px solid #cbd5e1`, bo góc `12px`.\n3. `.the-nhom input`: rộng và cao `20px`, `flex-shrink: 0` (chữ dài cũng không bóp được ô tròn).\n4. `.the-nhom:focus-within`: viền ngoài `outline: 3px solid #1b5e20` (khi ô radio bên trong được chọn bằng bàn phím, cả thẻ sáng lên).',
      html: ma`
        <fieldset class="nhom">
          <legend>Nhóm xử lý</legend>
          <div class="luoi">
            <label class="the-nhom"><input type="radio" name="nhom" value="to_giac"> <span>Tố giác tội phạm</span></label>
            <label class="the-nhom"><input type="radio" name="nhom" value="khieu_nai"> <span>Khiếu nại</span></label>
            <label class="the-nhom"><input type="radio" name="nhom" value="phan_anh"> <span>Phản ánh về an ninh, trật tự ở khu phố</span></label>
            <label class="the-nhom"><input type="radio" name="nhom" value="de_xuat"> <span>Đề xuất</span></label>
          </div>
        </fieldset>
      `,
      mau: ma`
        .luoi {
        }
        .the-nhom {
        }
      `,
      giai: ma`
        .nhom { border: 0; padding: 0; }
        .luoi {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 12px;
        }
        .the-nhom {
          display: flex;
          align-items: center;
          gap: 12px;
          min-height: 56px;
          padding: 0 16px;
          border: 2px solid #cbd5e1;
          border-radius: 12px;
          cursor: pointer;
        }
        .the-nhom input {
          width: 20px;
          height: 20px;
          flex-shrink: 0;
          margin: 0;
        }
        .the-nhom:focus-within { outline: 3px solid #1b5e20; }
      `,
      giai_thich: 'Cả thẻ là một `label` nên bấm vào chữ cũng chọn được: vùng bấm to gấp mấy lần ô tròn 20 px. Ô thứ ba có chữ dài; nhờ `flex-shrink: 0`, ô tròn vẫn tròn. Trên điện thoại hẹp, hai cột là quá chật: [[24]] sẽ cho về một cột bằng media query, đúng như `CategorySelect.tsx` (“grid gap-3 sm:grid-cols-2”).',
      goi_y: ['Viết y nguyên `grid-template-columns: repeat(2, 1fr);` (có dấu cách sau dấu phẩy) để bộ chấm nhận ra.', 'Đệm trái phải: `padding: 0 16px;`.', '`:focus-within` khớp khi **bất kỳ** phần tử con nào đang được chọn: `.the-nhom:focus-within { outline: 3px solid #1b5e20; }`.'],
      kiem: [{ kieu: '.luoi', prop: 'display', la: 'grid' }, { ma_co: 'repeat(2, 1fr)', ten: 'Có grid-template-columns: repeat(2, 1fr)' }, { kieu: '.luoi', prop: 'row-gap', la: '12px' }, { kieu: '.the-nhom', prop: 'display', la: 'flex' }, { kieu: '.the-nhom', prop: 'align-items', la: 'center' }, { kieu: '.the-nhom', prop: 'min-height', la: '56px' }, { kieu: '.the-nhom', prop: 'padding-left', la: '16px' }, { kieu: '.the-nhom', prop: 'border-top-left-radius', la: '12px' }, { kieu: '.the-nhom input', prop: 'flex-shrink', la: '0' }, { kieu: '.the-nhom input', prop: 'width', la: '20px' }, { ma_co: ':focus-within' }] },
    { k: 'thu', id: '23t3', loai: 'html',
      de: 'Dựng lại bộ ba nổi của dự án trên điện thoại: thanh dưới, nút SOS, nút trợ lý. Để dễ đếm, bài này dùng px (dự án dùng rem). Trong khung xem, phần tử `fixed` bám theo **khung** thay vì cả màn hình.\n\n1. `:root { --tab-bar-h: 68px; }` (giả lập thanh dưới đang hiện).\n2. `.thanh-duoi`: `position: fixed`, `left: 0`, `right: 0`, `bottom: 0`, cao `var(--tab-bar-h)`, `display: flex`, `z-index: 40`, nền `#ffffff`, viền trên `1px solid #e2e8f0`.\n3. `.thanh-duoi a`: `flex: 1`, `display: flex`, `align-items: center`, `justify-content: center`.\n4. `.sos` và `.tro-ly`: `position: fixed`, **cùng** `bottom: calc(20px + var(--tab-bar-h, 0px))`, rộng cao `56px`, `border-radius: 50%`, `z-index: 50`, chữ trắng.\n5. `.sos`: `left: 20px`, nền `#b91c1c`. `.tro-ly`: `right: 20px`, nền `#1b5e20`.\n6. `.noi-dung`: `padding-bottom: 160px` để đoạn cuối không bị che.',
      html: ma`
        <main class="noi-dung">
          <h1>Trang chủ</h1>
          <p>Hộp thư khu phố 3 nhận ý kiến, phản ánh, tố giác của bà con, kể cả ẩn danh.</p>
          <p>Việc khẩn cấp, bấm nút SOS ở góc trái để gọi 113.</p>
          <p>Có thắc mắc về cách gửi, bấm nút trợ lý ở góc phải.</p>
        </main>
        <a class="sos" href="tel:113" aria-label="Gọi 113">SOS</a>
        <button class="tro-ly" type="button" aria-label="Mở trợ lý hỏi đáp">?</button>
        <nav class="thanh-duoi" aria-label="Điều hướng nhanh">
          <a href="/">Trang chủ</a>
          <a href="/gui-y-kien">Gửi</a>
          <a href="/tra-cuu">Tra cứu</a>
        </nav>
      `,
      mau: ma`
        :root {
          /* --tab-bar-h */
        }
        .sos {
          position: fixed;
          left: 20px;
          bottom: 20px;
        }
      `,
      giai: ma`
        :root { --tab-bar-h: 68px; }
        .noi-dung { padding: 16px 16px 160px; }
        .thanh-duoi {
          position: fixed;
          left: 0;
          right: 0;
          bottom: 0;
          height: var(--tab-bar-h);
          display: flex;
          z-index: 40;
          background: #ffffff;
          border-top: 1px solid #e2e8f0;
        }
        .thanh-duoi a {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #1e293b;
        }
        .sos, .tro-ly {
          position: fixed;
          bottom: calc(20px + var(--tab-bar-h, 0px));
          width: 56px;
          height: 56px;
          border-radius: 50%;
          z-index: 50;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 0;
          color: #ffffff;
          font-weight: 800;
          text-decoration: none;
        }
        .sos { left: 20px; background: #b91c1c; }
        .tro-ly { right: 20px; background: #1b5e20; font-size: 22px; }
      `,
      giai_thich: 'Đổi `--tab-bar-h` thành `0px` rồi Chạy: thanh dưới biến mất và **cả hai** nút cùng tụt xuống, vẫn thẳng hàng. Đó là lợi ích của một biến dùng chung: một chỗ đổi, mọi nơi theo. Viết `bottom` riêng cho từng nút là lúc nào đó một nút lệch.',
      goi_y: ['Viết chung cho hai nút: `.sos, .tro-ly { … }` (dấu phẩy = “và”).', 'Cao thanh dưới: `height: var(--tab-bar-h);`.', 'Đáy hai nút: `bottom: calc(20px + var(--tab-bar-h, 0px));`, nhớ có dấu cách quanh dấu +.'],
      kiem: [{ ma_co: '--tab-bar-h: 68px', ten: 'Có biến --tab-bar-h: 68px' }, { kieu: '.thanh-duoi', prop: 'position', la: 'fixed' }, { kieu: '.thanh-duoi', prop: 'height', la: '68px' }, { kieu: '.thanh-duoi', prop: 'display', la: 'flex' }, { kieu: '.thanh-duoi', prop: 'z-index', la: '40' }, { kieu: '.thanh-duoi a', prop: 'flex-grow', la: '1' }, { kieu: '.sos', prop: 'position', la: 'fixed' }, { kieu: '.sos', prop: 'bottom', la: '88px', ten: '.sos có bottom = 20px + 68px' }, { kieu: '.tro-ly', prop: 'bottom', la: '88px', ten: '.tro-ly có bottom = 20px + 68px' }, { kieu: '.sos', prop: 'left', la: '20px' }, { kieu: '.tro-ly', prop: 'right', la: '20px' }, { kieu: '.sos', prop: 'z-index', la: '50' }, { kieu: '.sos', prop: 'width', la: '56px' }, { ma_co: 'var(--tab-bar-h', ten: 'Đáy hai nút đọc biến --tab-bar-h' }, { kieu: '.noi-dung', prop: 'padding-bottom', la: '160px' }] },
    { k: 'may', tieu: 'Soi bố cục bằng DevTools', buoc: [
      'Mở trang chủ dự án ở chế độ điện thoại: F12 → nút hình điện thoại (Toggle device toolbar) → chọn bề rộng 360.',
      'Ở tab Elements, cạnh những thẻ có `display: flex` hoặc `grid` có nhãn nhỏ **flex** / **grid**. Bấm vào nhãn: Chrome vẽ đường lưới và khoảng gap lên trang.',
      'Cuộn trang lên xuống, để ý thanh dưới trượt ra vào. Chọn thẻ `html`, xem ở Styles giá trị `--tab-bar-h` đổi giữa `4.25rem` và `0rem`, và nút SOS nhô lên hạ xuống theo.',
      'Bấm vào một ô nhập (ví dụ ô tra cứu): hai nút nổi mờ đi. Tìm trong `src/hooks/useDangGo.ts` danh sách các kiểu ô **không** bật bàn phím, và giải thích vì sao bấm vào ô radio thì hai nút không mờ.'
    ] },
    { k: 'tu-luan', id: '23-noi', de: 'Một bạn đề xuất thêm nút “Chia sẻ” nổi ở giữa đáy màn hình, `z-index: 999` “cho chắc chắn nhìn thấy”. Trên điện thoại 360 px đã có thanh dưới, nút SOS, nút trợ lý và đôi khi cả thanh hàng chờ gửi ngầm. Hãy nhận xét đề xuất này theo ba ý: (1) nó có thể che gì, hậu quả với người cần gọi khẩn; (2) cách dự án giữ các nút nổi không đè nhau (biến dùng chung, thứ tự z-index, ẩn khi gõ); (3) bạn sẽ đặt chức năng chia sẻ ở đâu thay vì làm thêm một nút nổi.',
      goi_y: 'Đáp: (1) z-index 999 nằm trên SOS (z-50), có thể che nút SOS hoặc mục điều hướng; trên màn 360 px giữa đáy chạm vùng thanh dưới; người hoảng loạn bấm nhầm, mất vài giây quý; còn che chữ khi bàn phím bật. (2) Biến --tab-bar-h đặt một chỗ, hai nút cùng công thức bottom; SOS được ưu tiên trên cùng; useDangGo làm mờ và cho bấm xuyên khi gõ; không bù trừ tay. (3) Đặt nút chia sẻ trong nội dung (dưới bài tin), trong menu, hoặc trong thanh đầu trang; không thêm phần tử nổi mới; nếu bắt buộc thì phải đọc --tab-bar-h, z-index dưới SOS, ẩn khi gõ. Thêm điểm nếu nhắc chia sẻ trang tố giác có thể để lại dấu vết (ngày 20, Referrer-Policy).' }
  ],
  kiem: [
    { id: '23a', hoi: 'Một hàng gồm vòng số 32 px và một nhãn chữ dài. Khi màn hẹp, vòng số bị bóp thành hình bầu dục. Sửa thế nào?', chon: ['Thêm `width: 100%` cho vòng số', 'Đổi sang `display: grid`', 'Thêm `flex-shrink: 0` cho vòng số (dự án: shrink-0)', 'Thêm `z-index`'], dung: 2, giai: 'Mặc định con flex được phép co. shrink-0 bảo trình duyệt đừng co nó.' },
    { id: '23b', hoi: 'Chữ dài trong một con flex đẩy cả trang tràn ngang trên điện thoại. Thuộc tính nào hay bị quên?', chon: ['`min-width: 0` trên con chứa chữ', '`flex-direction: row`', '`position: fixed`', '`list-style: none`'], dung: 0, giai: 'Con flex mặc định không co nhỏ hơn nội dung của nó. min-width: 0 cho phép co và xuống dòng.' },
    { id: '23c', hoi: 'Bốn ô thống kê: hai cột trên điện thoại, bốn cột trên máy tính. Công cụ hợp nhất?', chon: ['position: absolute', 'Bảng `table`', 'float', 'Grid với `grid-template-columns` đổi theo bề rộng màn hình'], dung: 3, giai: 'KhuThongKe.tsx: “grid grid-cols-2 sm:grid-cols-4”. Ngày 24 học phần đổi theo bề rộng.' },
    { id: '23d', hoi: 'Vì sao nút SOS và nút trợ lý dùng **cùng** công thức `bottom: calc(1.25rem + var(--tab-bar-h, 0rem))`?', chon: ['Vì CSS bắt buộc', 'Để hai nút luôn thẳng hàng và cùng nhô lên khi thanh dưới hiện; một biến đổi, cả hai theo', 'Để chạy nhanh hơn', 'Để máy đọc màn hình đọc được'], dung: 1, giai: 'Bù trừ riêng cho từng nút từng làm hai nút lệch nhau; chú thích trong EmergencyButton.tsx dặn đừng bù trừ thêm.' },
    { id: '23e', hoi: '`var(--tab-bar-h, 0rem)`: phần `0rem` có nghĩa gì?', chon: ['Biến luôn bằng 0', 'Lỗi cú pháp', 'Giá trị dự phòng khi biến chưa được đặt (ví dụ trên máy tính, hay trước khi JavaScript chạy)', 'Đơn vị của biến'], dung: 2, giai: 'Có dự phòng thì trang vẫn đúng khi JavaScript chưa chạy hoặc không chạy.' },
    { id: '23f', hoi: 'Thanh đầu trang “dính” ở mép trên khi cuộn nhưng ban đầu nằm đúng chỗ của nó trong trang. Đó là position gì?', chon: ['static', 'sticky', 'absolute', 'fixed'], dung: 1, giai: 'Header.tsx: “sticky top-0 z-40”. fixed thì luôn bám màn hình và không chiếm chỗ trong dòng chảy.' },
    { id: '23g', hoi: 'Vì sao dự án làm mờ nút SOS và nút trợ lý khi bà con đang gõ chữ?', chon: ['Để tiết kiệm pin', 'Để ẩn nút SOS khỏi kẻ xấu', 'Vì CSS không hiện được hai nút cùng lúc', 'Vì bàn phím ảo chiếm nửa màn hình, hai nút nổi đè lên ô đang gõ và che chữ'], dung: 3, giai: 'useDangGo.ts kể lỗi thật: ô nhập bị nút SOS che mất đầu dòng. Gõ xong (rời ô) là nút hiện lại.' },
    { id: '23h', hoi: 'Bộ chọn `[aria-current="step"] .so` có lợi gì so với đặt thêm class `.dang-lam`?', chon: ['Một thuộc tính vừa báo cho máy đọc màn hình vừa làm móc cho CSS, nên hai thứ không bao giờ lệch nhau', 'Chạy nhanh hơn', 'Không có lợi gì', 'Class không dùng được với Flexbox'], dung: 0, giai: 'Nếu dùng class riêng, có ngày ai đó đổi class mà quên aria-current, hoặc ngược lại.' }
  ],
  them: [
    { k: 'thu', id: '23u', loai: 'html', cao: true,
      de: 'Thử thách: lưới tin tức tự xuống hàng **không cần media query**, và nút “Đọc tiếp” của mọi thẻ nằm thẳng hàng ở đáy dù tiêu đề dài ngắn khác nhau.\n\n1. `.luoi-tin`: `display: grid`, `grid-template-columns: repeat(auto-fit, minmax(220px, 1fr))`, `gap: 24px`, bỏ dấu đầu dòng, `padding: 0`.\n2. `.the-tin`: `display: flex`, `flex-direction: column`, đệm `16px`, viền `1px solid #e2e8f0`, bo góc `16px`.\n3. `.the-tin .doc`: `margin-top: auto` (đẩy xuống đáy thẻ).\n4. Kéo hẹp khung xem để thấy số cột tự đổi.',
      html: ma`
        <ul class="luoi-tin">
          <li class="the-tin">
            <h3>Cảnh báo lừa đảo qua điện thoại giả danh công an</h3>
            <p>Công an không gọi điện yêu cầu chuyển tiền.</p>
            <a class="doc" href="/tin/1">Đọc tiếp</a>
          </li>
          <li class="the-tin">
            <h3>Lịch tiếp công dân</h3>
            <p>Sáng thứ Ba hằng tuần.</p>
            <a class="doc" href="/tin/2">Đọc tiếp</a>
          </li>
          <li class="the-tin">
            <h3>Kết quả xử lý phản ánh tháng 11 và những việc khu phố cần bà con cùng làm trong tháng 12</h3>
            <p>Đã xử lý xong phần lớn phản ánh.</p>
            <a class="doc" href="/tin/3">Đọc tiếp</a>
          </li>
        </ul>
      `,
      mau: ma`
        .luoi-tin {
        }
        .the-tin {
        }
      `,
      giai: ma`
        .luoi-tin {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
          gap: 24px;
          list-style: none;
          padding: 0;
          margin: 0;
        }
        .the-tin {
          display: flex;
          flex-direction: column;
          padding: 16px;
          border: 1px solid #e2e8f0;
          border-radius: 16px;
        }
        .the-tin h3 { margin: 0 0 8px; font-size: 18px; line-height: 1.45; }
        .the-tin .doc {
          margin-top: auto;
          color: #1b5e20;
          font-weight: 700;
        }
      `,
      giai_thich: 'Grid tự kéo các thẻ cùng hàng cao bằng nhau; Flexbox dọc trong mỗi thẻ cộng `margin-top: auto` dồn hết chỗ trống lên trên nút, nên ba nút “Đọc tiếp” thẳng một hàng. Đây là Grid và Flexbox lồng nhau, mỗi thứ làm đúng việc của nó.',
      goi_y: ['Câu thần chú: `grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));`.', 'Thẻ là cột flex: `display: flex; flex-direction: column;`.', '`margin-top: auto` chỉ có tác dụng đẩy như vậy khi cha là flex.'],
      kiem: [{ kieu: '.luoi-tin', prop: 'display', la: 'grid' }, { ma_co: 'auto-fit' }, { ma_co: 'minmax(220px, 1fr)', ten: 'Có minmax(220px, 1fr)' }, { kieu: '.luoi-tin', prop: 'row-gap', la: '24px' }, { kieu: '.luoi-tin', prop: 'list-style-type', la: 'none' }, { kieu: '.the-tin', prop: 'display', la: 'flex' }, { kieu: '.the-tin', prop: 'flex-direction', la: 'column' }, { kieu: '.the-tin', prop: 'border-top-left-radius', la: '16px' }, { ma_co: 'margin-top: auto' }] },
    { k: 'lien-ket', t: [
      { ten: 'MDN: Flexbox cơ bản', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Flexbox', loai: 'doc' },
      { ten: 'MDN: Grid cơ bản', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Grids', loai: 'doc' },
      { ten: 'MDN: position', url: 'https://developer.mozilla.org/en-US/docs/Web/CSS/position', loai: 'doc' },
      { ten: 'MDN: biến CSS (custom properties)', url: 'https://developer.mozilla.org/en-US/docs/Web/CSS/Using_CSS_custom_properties', loai: 'doc' },
      { ten: 'Flexbox Froggy: trò chơi học Flexbox', url: 'https://flexboxfroggy.com/#vi', loai: 'cong-cu' },
      { ten: 'Grid Garden: trò chơi học Grid', url: 'https://cssgridgarden.com/#vi', loai: 'cong-cu' },
      { ten: 'Tìm video: “Flexbox and Grid tutorial”', url: 'https://www.youtube.com/results?search_query=flexbox+and+grid+tutorial', loai: 'video' }
    ] }
  ]
};
