'use strict';
const { ma } = require('../../cong-cu');

module.exports = {
  n: 22,
  muc_tieu: [
    'Viết quy tắc CSS: bộ chọn, thuộc tính, giá trị; biết quy tắc nào thắng khi hai quy tắc giành nhau',
    'Chọn màu đủ tương phản và đo được tỉ lệ tương phản, không đoán bằng mắt',
    'Chọn phông và chiều cao dòng để chữ hoa tiếng Việt không bị cắt dấu',
    'Hiểu mô hình hộp (nội dung, đệm, viền, lề) và vì sao gần như mọi trang đặt box-sizing: border-box'
  ],
  hoc: [
    { k: 'p', t: 'HTML nói **cái gì** ([[15]]–[[21]]). CSS nói **trông ra sao**: màu, chữ, khoảng cách, chỗ đứng. Tắt CSS đi thì trang vẫn dùng được, chỉ xấu: đó là thứ bạn đã thấy ở [[7]] khi tắt từng lớp. Năm ngày tới bạn sẽ mặc áo cho đúng trang gửi phản ánh vừa dựng ở [[21]].' },

    { k: 'h', t: 'Một quy tắc CSS' },
    { k: 'ma', ngon: 'css', t: ma`
      /* bộ chọn      thuộc tính   giá trị */
      .the-tin h2 {  color:       #1b5e20;
                     font-size:   1.25rem; }
    ` },
    { k: 'p', t: '**Bộ chọn** chỉ ra phần tử nào được tô. Trong ngoặc nhọn là các cặp **thuộc tính: giá trị;**. Có ba chỗ đặt CSS: thuộc tính `style="…"` trên thẻ, khối `<style>` trong trang, và tệp riêng nạp bằng `<link rel="stylesheet">`. Dự án dùng cả ba: phần lớn qua Tailwind ([[25]]), một tệp chung `src/styles/globals.css`, và một khối `<style id="chan-nhap-nhay">` viết thẳng trong `index.html` để trang không loé chữ thô trước khi CSS tải xong.' },
    { k: 'bang', dau: ['Bộ chọn', 'Chọn gì', 'Ví dụ'],
      dong: [
        ['`p`', 'Mọi thẻ p', '`p { line-height: 1.6; }`'],
        ['`.nut`', 'Mọi phần tử có class="nut"', '`.nut { min-height: 44px; }`'],
        ['`#root`', 'Phần tử có id="root" (một trang chỉ một)', '`#root { visibility: hidden; }`'],
        ['`[aria-current="step"]`', 'Phần tử có thuộc tính đó', 'Tô đậm bước đang làm ([[21]])'],
        ['`nav a`', 'Thẻ a nằm **đâu đó** trong nav', 'Liên kết trong thanh điều hướng'],
        ['`ol > li`', 'li là **con trực tiếp** của ol', 'Từng bước của thanh tiến trình'],
        ['`.nhan.khan`', 'Phần tử có **cả hai** class', 'Nhãn khẩn'],
        ['`a:hover`, `:focus-visible`, `:disabled`', '**Trạng thái**: đang rê chuột, đang được bàn phím chọn, đang bị khoá', '`button:focus-visible { outline: 3px solid; }`'],
        ['`::before`, `::after`', '**Phần tử giả** CSS tự vẽ thêm trước/sau nội dung', 'Vệt sáng `.btn-shine::after` của dự án']
      ] },

    { k: 'h', t: 'Khi hai quy tắc giành nhau' },
    { k: 'p', t: 'Một phần tử thường khớp nhiều quy tắc. Trình duyệt quyết định theo thứ tự: (1) quy tắc có `!important` thắng; (2) bộ chọn **cụ thể hơn** thắng: id nặng hơn class, class (và thuộc tính, trạng thái) nặng hơn tên thẻ; (3) bằng nhau thì quy tắc **viết sau** thắng. Ví dụ thật trong `index.html` của dự án:' },
    { k: 'ma', ngon: 'css', ten: 'index.html, khối chan-nhap-nhay', t: ma`
      body { visibility: hidden; }                  /* 0 id, 0 class, 1 thẻ */
      html.san-sang body { visibility: visible; }   /* 0 id, 1 class, 2 thẻ: thắng */
    ` },
    { k: 'p', t: 'Lúc đầu chỉ quy tắc thứ nhất khớp: cả thân trang ẩn, bà con không thấy chữ thô nhảy lung tung. Khi ứng dụng vẽ xong, `main.tsx` gắn class `san-sang` vào `html`; quy tắc thứ hai bắt đầu khớp và nặng hơn, nên trang hiện ra. Kèm theo là một **lối thoát**: nếu 3 giây vẫn chưa sẵn sàng thì `hien-du-phong.js` vẫn cho hiện, vì “thà xấu một chút còn hơn để bà con nhìn trang trắng vĩnh viễn”.' },
    { k: 'meo', t: 'Dự án chỉ dùng `!important` ở một chỗ có lý do: khối `@media (prefers-reduced-motion: reduce)` tắt mọi hiệu ứng chuyển động cho người bật “giảm chuyển động” (người dễ chóng mặt). Ở đó cần thắng **mọi** quy tắc khác, kể cả những quy tắc viết sau. Dùng `!important` để chữa cháy chỗ khác thì về sau không ai gỡ được.' },
    { k: 'p', t: '**Kế thừa**: một số thuộc tính tự truyền từ cha xuống con: `color`, `font-family`, `font-size`, `line-height`. Đặt phông một lần ở `body` là cả trang dùng. Những thuộc tính về hộp (`border`, `padding`, `margin`, `background`) thì **không** truyền. Từ khoá `currentColor` nghĩa là “màu chữ hiện tại”: gạch chân `.link-underline::after` của dự án dùng `background: currentColor` nên luôn cùng màu với chữ, sáng hay tối đều đúng.' },

    { k: 'h', t: 'Màu và độ tương phản' },
    { k: 'bang', dau: ['Cách viết', 'Ví dụ', 'Ghi chú'],
      dong: [
        ['Hex', '`#1b5e20`', 'Đỏ 1b, lục 5e, lam 20 (hệ 16, [[2]]). Màu xanh lá chính của dự án, cũng là `theme-color` ở [[20]]'],
        ['rgb', '`rgb(27 94 32)`', 'Cùng màu, viết bằng số 0–255'],
        ['rgb có độ trong', '`rgb(6 78 59 / 0.12)`', 'Bóng `shadow-soft` của dự án: 12% đậm'],
        ['hsl', '`hsl(123 55% 24%)`', 'Sắc, độ bão hoà, độ sáng: dễ chỉnh “sáng hơn một chút”']
      ] },
    { k: 'p', t: 'Màu đẹp chưa đủ: chữ phải **đọc được**. Tiêu chuẩn WCAG đo **tỉ lệ tương phản** giữa màu chữ và màu nền, từ 1:1 (trùng màu) tới 21:1 (đen trên trắng). Chữ thường cần **ít nhất 4,5:1**; chữ lớn (từ 24 px, hoặc từ khoảng 18,7 px in đậm) cần 3:1. Bà con lớn tuổi, người dùng điện thoại ngoài nắng là những người đầu tiên khổ vì màu nhạt.' },
    { k: 'bang', dau: ['Chữ / nền', 'Tỉ lệ', 'Đạt chữ thường?'],
      dong: [
        ['Trắng trên `#1b5e20` (primary-600)', '7,87:1', 'Đạt. Nút chính của dự án dùng cặp này'],
        ['Trắng trên `#059669` (primary-500)', '3,77:1', 'Không, chỉ đủ cho chữ lớn'],
        ['`#64748b` (slate-500) trên trắng', '4,76:1', 'Vừa đạt: chữ phụ, ngày tháng'],
        ['`#94a3b8` (slate-400) trên trắng', '2,56:1', 'Không. Đẹp, nhạt, nhưng khó đọc'],
        ['Trắng trên `#b91c1c` (đỏ đậm)', '6,47:1', 'Đạt'],
        ['Trắng trên `#f59e0b` (vàng accent-500)', '2,15:1', 'Không'],
        ['`#1e293b` trên `#f59e0b`', '6,81:1', 'Đạt: nền vàng phải đi với chữ tối']
      ] },
    { k: 'canh', t: 'Đừng báo điều quan trọng **chỉ bằng màu**. Chấm đỏ cạnh tin khẩn thì người mù màu đỏ–lục (khoảng 1 trên 12 nam giới) và máy đọc màn hình đều không thấy. Luôn kèm chữ (“Khẩn”) hoặc biểu tượng có nhãn ([[17]]).' },

    { k: 'h', t: 'Chữ tiếng Việt' },
    { k: 'ma', ngon: 'css', t: ma`
      body {
        font-family: "Be Vietnam Pro", system-ui, sans-serif;
        font-size: 1rem;      /* 16px nếu người dùng không đổi */
        line-height: 1.6;     /* không đơn vị: 1,6 lần cỡ chữ của chính phần tử */
      }
    ` },
    { k: 'p', t: '`font-family` là **danh sách dự phòng**: phông đầu không có thì dùng phông sau, cuối cùng là một họ chung (`sans-serif`, `serif`, `monospace`) mà máy nào cũng có. `tailwind.config.js` của dự án khai báo đúng kiểu đó: Be Vietnam Pro, Inter, Roboto, system-ui… rồi `sans-serif`.' },
    { k: 'du-an', t: 'Chú thích trong `index.html` kể vì sao dự án đổi từ Inter sang **Be Vietnam Pro**: Inter là phông phương Tây, chữ hoa có dấu hai tầng (Ố = Ô + sắc, Ộ, Ế, Ữ) bị vẽ đè hoặc cắt cụt. Cùng lúc đó, phông **đi cùng bản dựng** (gói `@fontsource/be-vietnam-pro`, nạp trong `src/main.tsx`), **không** tải từ Google Fonts (ND-053): “tải từ Google thì Google biết IP và giờ người mở trang gửi tố giác”. CSP ở [[20]] còn khoá chặt điều này: `font-src \'self\' data:`, phông từ máy khác bị chặn hẳn.' },
    { k: 'p', t: 'Chiều cao dòng cũng có thể **cắt dấu**. Dấu tầng trên của Ố, Ộ nhô cao hơn đỉnh chữ hoa; nếu `line-height: 1` (Tailwind `leading-none`) hay phần tử cha có `overflow: hidden` thì dấu bị xén: “HỘP THƯ AN NINH SỐ” hiện thành “… SÔ”. `globals.css` của dự án có hẳn một mục “CHỐNG CẮT DẤU TIẾNG VIỆT”: mọi tiêu đề `h1`–`h6` có `line-height: 1.45`; lớp `.vn-caps` cho chữ hoa cỡ nhỏ dùng `line-height: 1.6`, `padding-top: 0.15em`, `overflow: visible`.' },
    { k: 'meo', t: 'Viết chữ thường trong HTML rồi để CSS in hoa bằng `text-transform: uppercase`. Máy đọc màn hình đọc tự nhiên hơn, chép ra cũng không bị ra chữ hoa toàn bộ. Nhưng như [[17]] đã nói, chữ thường dễ đọc hơn chữ in hoa: chỉ in hoa nhãn ngắn.' },

    { k: 'h', t: 'Mô hình hộp' },
    { k: 'p', t: 'Mọi phần tử là một **hộp** bốn lớp, từ trong ra: **nội dung** (content), **đệm** (padding, khoảng trống bên trong viền, cùng màu nền), **viền** (border), **lề** (margin, khoảng trống bên ngoài, trong suốt, đẩy hàng xóm ra). Kéo thử:' },
    { k: 'widget', ten: 'hop-model' },
    { k: 'p', t: 'Mặc định (`content-box`), `width: 200px` chỉ là bề rộng **nội dung**; thêm đệm 16 px và viền 2 px mỗi bên thì hộp thật rộng 236 px và tràn khỏi khung đã tính. Đặt `box-sizing: border-box` thì `width` **đã gồm** đệm và viền: 200 là 200. Tailwind (và gần như mọi trang hiện đại) đặt sẵn quy tắc này cho mọi phần tử ngay từ đầu:' },
    { k: 'ma', ngon: 'css', t: ma`
      *, *::before, *::after { box-sizing: border-box; }
    ` },
    { k: 'p', t: 'Hai điều hay làm người mới bối rối: (1) **lề dọc gộp nhau**: đoạn trên có `margin-bottom: 20px`, đoạn dưới có `margin-top: 12px` thì khoảng cách là 20, không phải 32; (2) thẻ **nội dòng** như `a`, `span` không nhận `width`, `height` và lề trên dưới; muốn nút từ thẻ a có kích thước thì đặt `display: inline-block` hoặc `inline-flex` (dự án dùng `inline-flex`, [[23]]).' },
    { k: 'du-an', t: 'Cỡ nút trong dự án: tìm `grep -rn "min-h-\\[44px\\]" src | wc -l` để đếm những chỗ đặt chiều cao tối thiểu 44 px cho vùng bấm ([[17]], ND-108). `min-height` chứ không phải `height`: chữ to lên (chế độ chữ lớn, [[24]]) thì nút cao theo, không cắt chữ.' }
  ],
  lam: [
    { k: 'thu', id: '22t', loai: 'html',
      de: 'HTML đã có sẵn (một thẻ tin trên trang chủ). Bạn **chỉ viết CSS** để:\n\n1. `.the-tin`: nền `#ffffff`, chữ `#1e293b`.\n2. `.tieu-de`: màu `#1b5e20`.\n3. `.ngay`: màu `#64748b` (không dùng `#94a3b8`: chỉ 2,56:1).\n4. Liên kết `.xem`: màu `#1b5e20`, **in đậm** (`font-weight: 700`).\n5. Nhãn có **cả hai** class `.nhan.khan`: nền `#b91c1c`, chữ `#ffffff`.\n6. Một quy tắc `:focus-visible` cho `.xem` (ví dụ `outline: 3px solid #1b5e20;`) để người dùng bàn phím thấy mình đang ở đâu.',
      html: ma`
        <article class="the-tin">
          <span class="nhan khan">Khẩn</span>
          <h2 class="tieu-de">Mất trộm xe máy ở khu phố 3</h2>
          <p class="ngay">Ngày 05/12/2026</p>
          <p>Bà con dựng xe nhớ khoá cổ và khoá đĩa, kể cả khi chỉ vào nhà vài phút.</p>
          <a class="xem" href="#chi-tiet">Xem chi tiết</a>
        </article>
      `,
      mau: ma`
        /* viết CSS ở đây */
        .the-tin {
        }
      `,
      giai: ma`
        .the-tin {
          background: #ffffff;
          color: #1e293b;
          padding: 16px;
        }
        .tieu-de { color: #1b5e20; }
        .ngay { color: #64748b; }
        .xem {
          color: #1b5e20;
          font-weight: 700;
        }
        .xem:focus-visible { outline: 3px solid #1b5e20; }
        .nhan.khan {
          background: #b91c1c;
          color: #ffffff;
          padding: 2px 8px;
        }
      `,
      giai_thich: 'Để ý nhãn “Khẩn” vẫn có **chữ**, không chỉ là một chấm đỏ. Bấm Tab trong khung xem để thấy viền của `:focus-visible`: nó chỉ hiện khi dùng bàn phím, không hiện khi bấm chuột, nên không ai phàn nàn “viền xấu”.',
      goi_y: ['Màu nền: `background: #ffffff;` hoặc `background-color`. Màu chữ: `color`.', 'Hai class viết dính nhau, không cách: `.nhan.khan { … }`. Có dấu cách là “khan nằm trong nhan”.', 'Trạng thái: `.xem:focus-visible { outline: 3px solid #1b5e20; }`.'],
      kiem: [{ kieu: '.the-tin', prop: 'background-color', la: '#ffffff' }, { kieu: '.the-tin', prop: 'color', la: '#1e293b' }, { kieu: '.tieu-de', prop: 'color', la: '#1b5e20' }, { kieu: '.ngay', prop: 'color', la: '#64748b' }, { kieu: '.xem', prop: 'color', la: '#1b5e20' }, { kieu: '.xem', prop: 'font-weight', la: ['700', 'bold'] }, { kieu: '.nhan.khan', prop: 'background-color', la: '#b91c1c' }, { kieu: '.nhan.khan', prop: 'color', la: '#ffffff' }, { ma_co: ':focus-visible' }] },
    { k: 'thu', id: '22t2', loai: 'html',
      de: 'Ô số điện thoại và nút “Gửi mã” đang quá nhỏ cho ngón tay. Viết CSS:\n\n1. Quy tắc `*, *::before, *::after { box-sizing: border-box; }`.\n2. `.khung`: đệm `16px`, bề rộng tối đa `360px`.\n3. `label`: `display: block`, lề dưới `6px`.\n4. `.o`: rộng `100%`, cao tối thiểu `44px`, đệm trái phải `12px`, viền `2px solid #64748b`, bo góc `12px`.\n5. `.nut`: cao tối thiểu `44px`, đệm trái phải `20px`, lề trên `12px`, nền `#1b5e20`, chữ `#ffffff`, không viền (`border: 0`).',
      html: ma`
        <div class="khung">
          <label for="sdt">Số điện thoại</label>
          <input id="sdt" class="o" type="tel" inputmode="tel" autocomplete="tel">
          <button class="nut" type="button">Gửi mã</button>
        </div>
      `,
      mau: ma`
        .khung {
        }
        .o {
        }
        .nut {
        }
      `,
      giai: ma`
        *, *::before, *::after { box-sizing: border-box; }
        .khung {
          padding: 16px;
          max-width: 360px;
        }
        label {
          display: block;
          margin-bottom: 6px;
        }
        .o {
          width: 100%;
          min-height: 44px;
          padding: 0 12px;
          border: 2px solid #64748b;
          border-radius: 12px;
          font-size: 1rem;
        }
        .nut {
          min-height: 44px;
          padding: 0 20px;
          margin-top: 12px;
          background: #1b5e20;
          color: #ffffff;
          border: 0;
          border-radius: 12px;
          font-size: 1rem;
          font-weight: 700;
        }
      `,
      giai_thich: 'Nhờ `border-box`, ô `width: 100%` cộng đệm 12 và viền 2 mỗi bên vẫn vừa khít trong khung, không lòi ra ngoài 28 px. Thử xoá dòng box-sizing rồi Chạy lại: ô tràn sang phải. `font-size: 1rem` cho ô nhập còn có lợi thêm: iPhone tự phóng to trang khi chạm vào ô có chữ nhỏ hơn 16 px.',
      goi_y: ['Đệm trái phải: `padding: 0 12px;` (giá trị đầu là trên dưới, sau là trái phải).', 'Viền một dòng: `border: 2px solid #64748b;`. Bo góc: `border-radius: 12px;`.', 'Bề rộng tối đa: `max-width: 360px;`, khác `width`: màn hình hẹp hơn thì hộp co theo.'],
      kiem: [{ kieu: '.o', prop: 'box-sizing', la: 'border-box' }, { kieu: '.nut', prop: 'box-sizing', la: 'border-box' }, { kieu: '.khung', prop: 'padding-top', la: '16px' }, { kieu: '.khung', prop: 'max-width', la: '360px' }, { kieu: 'label', prop: 'display', la: 'block' }, { kieu: 'label', prop: 'margin-bottom', la: '6px' }, { kieu: '.o', prop: 'min-height', la: '44px' }, { kieu: '.o', prop: 'padding-left', la: '12px' }, { kieu: '.o', prop: 'border-top-style', la: 'solid' }, { kieu: '.o', prop: 'border-top-color', la: '#64748b' }, { kieu: '.o', prop: 'border-top-left-radius', la: '12px' }, { kieu: '.nut', prop: 'min-height', la: '44px' }, { kieu: '.nut', prop: 'padding-left', la: '20px' }, { kieu: '.nut', prop: 'margin-top', la: '12px' }, { kieu: '.nut', prop: 'background-color', la: '#1b5e20' }, { kieu: '.nut', prop: 'border-top-style', la: 'none' }] },
    { k: 'thu', id: '22t3', loai: 'html',
      de: 'Tên trang ở đầu bị cắt dấu trên một số máy. HTML viết chữ thường; bạn in hoa bằng CSS và giữ dấu nguyên vẹn:\n\n1. `body`: `font-family: "Be Vietnam Pro", system-ui, sans-serif;`, cỡ chữ `16px`, `line-height: 1.6`.\n2. `.ten-trang`: `text-transform: uppercase`, cỡ chữ `20px`, đậm `800`, `line-height: 1.6`, `padding-top: 0.15em`, `overflow: visible`.\n3. `h1`: cỡ chữ `32px`, `line-height: 1.45`.\n4. `.khung-dau` (cha của tên trang) đang có `overflow: hidden` trong mã mẫu: đổi thành `visible`.',
      html: ma`
        <header class="khung-dau">
          <p class="ten-trang">Hộp thư khu phố 3</p>
        </header>
        <h1>Gửi ý kiến</h1>
        <p>Bà con kể lại sự việc: chuyện gì, ở đâu, khi nào. Không cần để lại tên.</p>
      `,
      mau: ma`
        .khung-dau {
          height: 28px;
          overflow: hidden;
        }
        .ten-trang {
          text-transform: uppercase;
          font-size: 20px;
          font-weight: 800;
          line-height: 1;
          margin: 0;
        }
      `,
      giai: ma`
        body {
          font-family: "Be Vietnam Pro", system-ui, sans-serif;
          font-size: 16px;
          line-height: 1.6;
        }
        .khung-dau {
          overflow: visible;
        }
        .ten-trang {
          text-transform: uppercase;
          font-size: 20px;
          font-weight: 800;
          line-height: 1.6;
          padding-top: 0.15em;
          overflow: visible;
          margin: 0;
        }
        h1 {
          font-size: 32px;
          line-height: 1.45;
        }
      `,
      giai_thich: 'Bấm Chạy với mã mẫu trước để thấy vấn đề: khung cao cố định 28 px cộng `overflow: hidden` cộng `line-height: 1` là đủ ba điều kiện để mất dấu. Bỏ chiều cao cố định đi cũng là một bài học: để nội dung tự quyết chiều cao. Trình duyệt tính `line-height: 1.6` của chữ 20 px thành 32 px; bộ chấm đọc đúng con số đó.',
      goi_y: ['Bỏ dòng `height: 28px;` và đổi `overflow: hidden;` thành `overflow: visible;`.', '`padding-top: 0.15em` = 0,15 lần cỡ chữ của chính phần tử: 3 px với chữ 20 px.', 'h1 không cần class: `h1 { font-size: 32px; line-height: 1.45; }`.'],
      kiem: [{ ma_co: 'sans-serif', bao: 'Danh sách phông phải kết thúc bằng một họ chung như sans-serif.' }, { kieu: 'body', prop: 'font-size', la: '16px' }, { kieu: '.ten-trang', prop: 'text-transform', la: 'uppercase' }, { kieu: '.ten-trang', prop: 'font-weight', la: '800' }, { kieu: '.ten-trang', prop: 'line-height', la: '32px', ten: '.ten-trang có line-height 1.6 (32px với chữ 20px)' }, { kieu: '.ten-trang', prop: 'padding-top', la: '3px', ten: '.ten-trang có padding-top 0.15em (3px)' }, { kieu: '.khung-dau', prop: 'overflow', la: 'visible' }, { kieu: 'h1', prop: 'font-size', la: '32px' }, { kieu: 'h1', prop: 'line-height', la: '46.4px', ten: 'h1 có line-height 1.45 (46.4px với chữ 32px)' }, { ma_khong: 'height: 28px', bao: 'Bỏ chiều cao cố định của khung đầu trang.' }] },
    { k: 'may', tieu: 'Đo bằng DevTools trên trang thật', buoc: [
      'Mở trang chủ dự án (`npm run dev`, cổng 3000) hoặc bất kỳ trang nào. Bấm chuột phải vào một nút → **Kiểm tra** (Inspect).',
      'Ở cột Styles, tìm các quy tắc áp vào nút. Quy tắc nào bị **gạch ngang** là đã thua quy tắc khác. Đọc xem vì sao nó thua.',
      'Mở thẻ **Computed**: hình hộp nhiều lớp ở đầu cho biết đệm, viền, lề thật bằng bao nhiêu px.',
      'Bấm vào ô màu cạnh `color`: bảng chọn màu của Chrome hiện **Contrast ratio** cùng dấu ✓ hoặc ⚠. Đo nút vàng “Gửi ý kiến” ở đầu trang dự án và các nút vàng khác (tìm bằng `grep -rn "bg-accent-500" src`). Lúc viết bài, chữ trắng trên `#f59e0b` ra 2,15:1.',
      'Nếu số đo dưới 4,5:1: **ghi lại** vào sổ nợ kỹ thuật như luật 9 (“Không sửa ngoài phạm vi … ghi vào docs/NO-KY-THUAT.md”), kèm số đo và gợi ý cặp màu đạt (ví dụ chữ `#1e293b` trên nền vàng: 6,81:1). Sửa trong một phiên riêng.'
    ] },
    { k: 'tu-luan', id: '22-phong', de: 'Một bạn trong nhóm muốn đổi phông trang gửi tố giác sang một phông đẹp trên Google Fonts, “chỉ cần dán một dòng `<link>`”. Hãy giải thích cho bạn ấy: (1) dòng đó làm lộ gì về người mở trang, cho ai; (2) vì sao dù dán vào thì phông cũng không hiện trên dự án; (3) cách đúng để dùng phông đó nếu thật sự cần.',
      goi_y: 'Đáp: (1) trình duyệt của bà con gửi yêu cầu tới máy chủ Google: Google thấy IP, giờ, trang giới thiệu (Referer, tuỳ chính sách), biết có người mở trang gửi tố giác của đơn vị này lúc mấy giờ (ND-053). (2) CSP font-src \'self\' data: và style-src chỉ \'self\' (cộng inline): tệp CSS và phông từ fonts.googleapis.com, fonts.gstatic.com bị chặn ([[20]]). (3) Tải phông về, đặt chung bản dựng (gói @fontsource hoặc tệp woff2 trong public), kiểm giấy phép (OFL), chỉ nạp các độ đậm cần dùng, tách unicode-range cho bộ chữ Việt. Thêm điểm nếu nhắc kiểm dấu hai tầng Ố Ộ Ế trước khi chọn.' }
  ],
  kiem: [
    { id: '22a', hoi: 'Hai quy tắc `body { visibility: hidden; }` và `html.san-sang body { visibility: visible; }` cùng khớp thẻ body. Quy tắc nào thắng, vì sao?', chon: ['Quy tắc đầu, vì viết trước', 'Quy tắc sau, vì bộ chọn cụ thể hơn (có thêm một class)', 'Không quy tắc nào, trình duyệt báo lỗi', 'Ngẫu nhiên'], dung: 1, giai: 'Class nặng hơn tên thẻ. Khi html chưa có class san-sang thì quy tắc sau không khớp, nên quy tắc đầu áp dụng: đó chính là cơ chế chống nháy chữ thô của dự án.' },
    { id: '22b', hoi: 'Chữ `#94a3b8` trên nền trắng có tỉ lệ 2,56:1. Dùng cho dòng ghi chú cỡ 14 px được không?', chon: ['Được, vì vẫn nhìn thấy', 'Được nếu in nghiêng', 'Không: chữ thường cần ít nhất 4,5:1; đổi sang `#64748b` (4,76:1) hoặc đậm hơn', 'Chỉ không được ở chế độ tối'], dung: 2, giai: 'Màu nhạt nhìn sang trọng trên màn hình của người thiết kế nhưng khó đọc với người lớn tuổi, màn hình rẻ, ngoài nắng.' },
    { id: '22c', hoi: 'Hộp có `width: 200px; padding: 16px; border: 2px solid;` và **không** đặt box-sizing. Hộp rộng bao nhiêu trên màn hình (chưa tính lề)?', chon: ['200 px', '216 px', '232 px', '236 px'], dung: 3, giai: 'Mặc định content-box: 200 + 16×2 + 2×2 = 236. Với border-box thì đúng 200.' },
    { id: '22d', hoi: 'Vì sao dự án không tải phông từ Google Fonts?', chon: ['Vì yêu cầu tới Google làm lộ IP và giờ người mở trang gửi tố giác; phông được đóng gói cùng bản dựng (ND-053), CSP font-src chỉ cho \'self\'', 'Vì Google Fonts không có tiếng Việt', 'Vì Google Fonts tốn tiền', 'Vì phông Google tải chậm hơn'], dung: 0, giai: 'Tài sản cần bảo vệ nhất là danh tính người tố giác; mọi yêu cầu ra ngoài đều là một dấu vết.' },
    { id: '22e', hoi: 'Tên trang “HỘP THƯ AN NINH SỐ” hiện thành “… SÔ”. Nguyên nhân hay gặp nhất?', chon: ['Thiếu meta charset', 'line-height quá chặt hoặc khung cha có overflow: hidden cắt mất dấu tầng trên', 'Phông không có chữ S', 'Dùng sai mã màu'], dung: 1, giai: 'Dấu tầng trên của Ố, Ộ nhô cao hơn chữ hoa. globals.css đặt h1–h6 line-height 1.45 và .vn-caps 1.6 kèm overflow: visible.' },
    { id: '22f', hoi: 'Tin khẩn được đánh dấu bằng một chấm đỏ nhỏ, không có chữ. Vấn đề là gì?', chon: ['Không có vấn đề', 'Màu đỏ quá đậm', 'Chấm quá nhỏ trên máy tính', 'Người mù màu và máy đọc màn hình không nhận ra: phải kèm chữ “Khẩn” hoặc nhãn'], dung: 3, giai: 'Không báo điều quan trọng chỉ bằng màu.' },
    { id: '22g', hoi: '`.nhan.khan` và `.nhan .khan` khác nhau thế nào?', chon: ['Dính liền: một phần tử có cả hai class. Có dấu cách: phần tử .khan nằm bên trong một .nhan', 'Giống nhau', 'Dính liền là lỗi cú pháp', 'Có dấu cách: phần tử có cả hai class'], dung: 0, giai: 'Một dấu cách trong bộ chọn nghĩa là “con cháu của”.' },
    { id: '22h', hoi: 'Vì sao nút trong dự án đặt `min-height: 44px` chứ không phải `height: 44px`?', chon: ['Vì height không chạy trên nút', 'Vì min-height để nút cao theo khi chữ to lên (chế độ chữ lớn, nhiều dòng), không cắt chữ; vẫn đảm bảo vùng bấm tối thiểu', 'Vì 44 là số đẹp', 'Không có khác biệt'], dung: 1, giai: 'Cố định chiều cao là cách nhanh nhất để chữ bị cắt khi người dùng phóng chữ.' }
  ],
  them: [
    { k: 'thu', id: '22u', loai: 'html', cao: true,
      de: 'Thử thách: một bạn đã tô ba thành phần bằng màu “cho đẹp” nhưng **cả ba đều dưới 4,5:1**. Sửa lại, **chỉ dùng các màu dưới đây** (tỉ lệ đã đo sẵn):\n\nĐạt: trắng / `#1b5e20` = 7,87 · trắng / `#047857` = 5,48 · `#1e293b` / `#f59e0b` = 6,81 · `#475569` / trắng = 7,58 · `#64748b` / trắng = 4,76.\n\nKhông đạt: trắng / `#059669` = 3,77 · trắng / `#f59e0b` = 2,15 · `#94a3b8` / trắng = 2,56.\n\n1. `.nut-chinh` (chữ trắng): đổi nền sang một màu đạt.\n2. `.nut-vang`: **giữ nền vàng** `#f59e0b`, đổi màu chữ.\n3. `.ghi-chu` trên nền trắng: đổi màu chữ.',
      html: ma`
        <div style="background:#ffffff;padding:16px">
          <button class="nut-chinh" type="button">Gửi ý kiến</button>
          <button class="nut-vang" type="button">Tra cứu</button>
          <p class="ghi-chu">Mã tra cứu gồm 6 ký tự, không có số 0 và chữ O.</p>
        </div>
      `,
      mau: ma`
        .nut-chinh, .nut-vang {
          min-height: 44px;
          padding: 0 20px;
          border: 0;
          border-radius: 12px;
          font-weight: 700;
        }
        .nut-chinh { background: #059669; color: #ffffff; }
        .nut-vang { background: #f59e0b; color: #ffffff; }
        .ghi-chu { color: #94a3b8; }
      `,
      giai: ma`
        .nut-chinh, .nut-vang {
          min-height: 44px;
          padding: 0 20px;
          border: 0;
          border-radius: 12px;
          font-weight: 700;
        }
        .nut-chinh { background: #1b5e20; color: #ffffff; }
        .nut-vang { background: #f59e0b; color: #1e293b; }
        .ghi-chu { color: #64748b; }
      `,
      giai_thich: 'Bài học thật: đổi một màu nhấn của cả hệ thống thì phải đo lại mọi cặp chữ/nền đang dùng nó. Ngày [[24]] sẽ thêm chế độ tối: mỗi cặp lại phải đo lần nữa trên nền tối.',
      goi_y: ['Chỉ cần sửa ba dòng cuối.', 'Nền vàng sáng thì chữ phải tối: `color: #1e293b;`.', 'Ghi chú: `#64748b` vừa đủ; `#475569` dư dả hơn.'],
      kiem: [{ kieu: '.nut-chinh', prop: 'background-color', la: ['#1b5e20', '#047857'] }, { kieu: '.nut-chinh', prop: 'color', la: '#ffffff' }, { kieu: '.nut-vang', prop: 'background-color', la: '#f59e0b', bao: 'Giữ nền vàng, chỉ đổi màu chữ.' }, { kieu: '.nut-vang', prop: 'color', la: '#1e293b' }, { kieu: '.ghi-chu', prop: 'color', la: ['#64748b', '#475569'] }, { kieu: '.nut-chinh', prop: 'min-height', la: '44px' }] },
    { k: 'lien-ket', t: [
      { ten: 'MDN: học CSS từ đầu (tiếng Anh)', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics', loai: 'doc' },
      { ten: 'MDN: độ cụ thể của bộ chọn (specificity)', url: 'https://developer.mozilla.org/en-US/docs/Web/CSS/Specificity', loai: 'doc' },
      { ten: 'MDN: mô hình hộp', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics/Box_model', loai: 'doc' },
      { ten: 'WebAIM: công cụ đo tương phản màu', url: 'https://webaim.org/resources/contrastchecker/', loai: 'cong-cu' },
      { ten: 'W3C: WCAG 2.2 tiêu chí 1.4.3 Tương phản (tối thiểu)', url: 'https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html', loai: 'doc' },
      { ten: 'Google Fonts: Be Vietnam Pro (xem mẫu; dự án dùng bản tự đóng gói)', url: 'https://fonts.google.com/specimen/Be+Vietnam+Pro', loai: 'cong-cu' },
      { ten: 'Tìm video: “CSS crash course for beginners”', url: 'https://www.youtube.com/results?search_query=CSS+crash+course+for+beginners', loai: 'video' }
    ] }
  ]
};
