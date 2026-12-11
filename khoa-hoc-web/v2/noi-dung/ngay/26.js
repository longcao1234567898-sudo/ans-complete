'use strict';
const { ma } = require('../../cong-cu');

/* HTML của chính trang người học dựng ở ngày 21: bài hôm nay chỉ viết CSS cho nó */
const b21 = require('./21.js');
const HTML_TRANG = b21.lam.find((x) => x.id === '21t3').giai;
const HTML_PHIEU = b21.them.find((x) => x.id === '21u').giai;

const CSS_1 = ma`
  :root {
    --nen: #f8fafc;
    --the: #ffffff;
    --chu: #1e293b;
    --phu: #475569;
    --vien: #cbd5e1;
    --nhan: #1b5e20;
    --khan: #b91c1c;
  }
  *, *::before, *::after { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: "Be Vietnam Pro", system-ui, sans-serif;
    font-size: 1rem;
    line-height: 1.6;
    background: var(--nen);
    color: var(--chu);
  }
  body > a[href="#noi-dung-chinh"] {
    position: absolute;
    left: 8px;
    top: -100px;
    z-index: 50;
    padding: 8px 16px;
    border-radius: 8px;
    background: var(--nhan);
    color: #ffffff;
  }
  body > a[href="#noi-dung-chinh"]:focus { top: 8px; }
  header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 12px 16px;
    background: var(--the);
    border-bottom: 1px solid var(--vien);
  }
  header > a {
    font-weight: 800;
    color: var(--nhan);
    text-decoration: none;
  }
  nav ul {
    display: flex;
    gap: 16px;
    list-style: none;
    margin: 0;
    padding: 0;
  }
  nav a { color: var(--chu); }
  nav a[aria-current="page"] {
    color: var(--nhan);
    font-weight: 700;
  }
  main {
    max-width: 40rem;
    margin: 0 auto;
    padding: 16px;
  }
  h1 {
    font-size: clamp(1.75rem, 1.25rem + 2vw, 2.25rem);
    line-height: 1.45;
    margin: 8px 0 16px;
  }
  :focus-visible {
    outline: 3px solid var(--nhan);
    outline-offset: 2px;
  }
`;

const CSS_2 = ma`
  /* ----- phần 2: thanh tiến trình và biểu mẫu ----- */
  ol[aria-label="Tiến trình gửi ý kiến"] {
    display: flex;
    gap: 4px;
    list-style: none;
    margin: 0 0 16px;
    padding: 0;
  }
  ol[aria-label="Tiến trình gửi ý kiến"] li {
    flex: 1;
    min-width: 0;
  }
  ol[aria-label="Tiến trình gửi ý kiến"] a {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 44px;
    padding: 4px;
    font-size: 0.8125rem;
    line-height: 1.3;
    text-align: center;
    color: var(--phu);
    border-bottom: 3px solid var(--vien);
    text-decoration: none;
  }
  ol[aria-label="Tiến trình gửi ý kiến"] a[aria-current="step"] {
    color: var(--nhan);
    font-weight: 700;
    border-bottom-color: var(--nhan);
  }
  section {
    background: var(--the);
    border: 1px solid var(--vien);
    border-radius: 16px;
    padding: 16px;
    margin-bottom: 16px;
    scroll-margin-top: 16px;
  }
  h2 {
    font-size: 1.25rem;
    line-height: 1.45;
    margin: 0 0 12px;
  }
  label {
    display: block;
    font-weight: 600;
    margin: 12px 0 6px;
  }
  textarea, input:not([type]), input[type="tel"] {
    display: block;
    width: 100%;
    min-height: 44px;
    padding: 8px 12px;
    border: 2px solid var(--vien);
    border-radius: 12px;
    background: var(--the);
    color: var(--chu);
    font: inherit;
  }
  textarea {
    min-height: 8rem;
    resize: vertical;
  }
  input[type="file"] {
    width: 100%;
    font: inherit;
  }
  fieldset {
    border: 0;
    margin: 12px 0 0;
    padding: 0;
  }
  legend {
    font-weight: 700;
    padding: 0;
    margin-bottom: 8px;
  }
  label:not([for]) {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 56px;
    margin: 0 0 8px;
    padding: 0 16px;
    border: 2px solid var(--vien);
    border-radius: 12px;
    font-weight: 500;
  }
  input[type="radio"], input[type="checkbox"] {
    width: 20px;
    height: 20px;
    margin: 0;
    flex-shrink: 0;
    accent-color: var(--nhan);
  }
  summary {
    min-height: 44px;
    padding: 10px 0;
    cursor: pointer;
    font-weight: 600;
    color: var(--nhan);
  }
  section > a[href^="#buoc-"] {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    margin-top: 8px;
    font-weight: 700;
    color: var(--nhan);
  }
`;

const CSS_3 = ma`
  /* ----- phần 3: nút gửi, chân trang, màn to, chế độ tối ----- */
  button[type="submit"] {
    display: block;
    width: 100%;
    min-height: 48px;
    margin-top: 16px;
    border: 0;
    border-radius: 12px;
    background: var(--nhan);
    color: #ffffff;
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }
  footer {
    padding: 24px 16px 32px;
    text-align: center;
    border-top: 1px solid var(--vien);
  }
  footer a[href="tel:113"] {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    padding: 0 20px;
    border-radius: 999px;
    background: var(--khan);
    color: #ffffff;
    font-weight: 800;
    text-decoration: none;
  }
  @media (min-width: 640px) {
    main { padding: 24px; }
    button[type="submit"] {
      width: auto;
      padding: 0 32px;
    }
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --nen: #020617;
      --the: #0f172a;
      --chu: #f1f5f9;
      --phu: #94a3b8;
      --vien: #334155;
      --nhan: #34d399;
    }
    button[type="submit"] { color: #020617; }
  }
  @media (prefers-reduced-motion: no-preference) {
    html { scroll-behavior: smooth; }
  }
`;

module.exports = {
  n: 26,
  muc_tieu: [
    'Mặc áo hoàn chỉnh cho trang gửi phản ánh 5 bước của [[21]], điện thoại trước, chỉ bằng CSS',
    'Dùng lại mọi thứ của Phần 4: biến màu, mô hình hộp, Flexbox, media query, chế độ tối, giảm chuyển động',
    'Tự kiểm trang bằng một danh sách cụ thể: 360 px, tương phản, vùng bấm, bàn phím, chữ lớn',
    'Ôn lại 5 ngày của Phần 4 và nối mỗi ý với một tệp trong dự án thật'
  ],
  hoc: [
    { k: 'p', t: 'Ở [[21]] bạn dựng bộ khung trang gửi phản ánh: đúng thẻ, đúng nhãn, nhưng trơn như giấy nháp. Hôm nay mặc áo cho **chính trang đó**, không sửa một chữ HTML nào. Đây là phép thử tốt cho bộ khung: nếu phải thêm `div` hay class mới mới tô được, nghĩa là HTML chưa đủ nghĩa.' },

    { k: 'h', t: 'Ôn tập Phần 4' },
    { k: 'bang', dau: ['Ngày', 'Ý chính', 'Thấy ở dự án thật'],
      dong: [
        ['[[22]]', 'Bộ chọn, độ cụ thể, màu và tương phản 4,5:1, phông tiếng Việt, mô hình hộp', '`index.html` (khối chống nháy), `globals.css` (chống cắt dấu), phông tự đóng gói (ND-053)'],
        ['[[23]]', 'Flexbox, Grid, position, z-index, biến CSS', '`StepIndicator.tsx`, `CategorySelect.tsx`, `EmergencyButton.tsx` (`--tab-bar-h`), `useDangGo.ts`'],
        ['[[24]]', 'rem, clamp, điện thoại trước, giảm chuyển động, chế độ tối', '`html.chu-lon` 125%, `public/theme-init.js`, `MobileTabBar.tsx` (767/768)'],
        ['[[25]]', 'Tailwind: lớp tiện ích, tiền tố, bảng tra, sinh CSS theo `content`', '`tailwind.config.js`, `Button.tsx` (VARIANTS, SIZES), `cn()`']
      ] },

    { k: 'h', t: 'Kế hoạch tô' },
    { k: 'so', t: [
      '**Biến trước**: khai báo bảng màu trong `:root` (nền, thẻ, chữ, chữ phụ, viền, màu nhấn, màu khẩn). Mọi quy tắc sau chỉ dùng `var(--…)`. Chế độ tối ở cuối chỉ cần đổi biến.',
      '**Nền tảng**: `box-sizing`, phông, cỡ chữ `1rem`, `line-height` cho tiếng Việt, liên kết bỏ qua chỉ hiện khi được chọn bằng bàn phím, viền `:focus-visible` cho mọi thứ.',
      '**Khung**: thanh đầu Flexbox, nội dung chính rộng tối đa `40rem` (khoảng 65 ký tự một dòng), đệm 16 px hai bên trên điện thoại.',
      '**Biểu mẫu**: mỗi bước là một thẻ bo góc; ô nhập rộng 100%, cao ít nhất 44 px; ô chọn là thẻ to 56 px bấm được cả chữ.',
      '**Màn to và cài đặt người dùng**: `@media (min-width: 640px)` nới đệm, nút gửi bớt rộng; `prefers-color-scheme`, `prefers-reduced-motion`.'
    ] },
    { k: 'h', t: 'Ba chi tiết nhỏ mà quan trọng' },
    { k: 'ma', ngon: 'css', t: ma`
      textarea, input { font: inherit; }        /* ô nhập không tự kế thừa phông */
      input[type="radio"] { accent-color: var(--nhan); }   /* đổi màu ô chọn có sẵn */
      section { scroll-margin-top: 16px; }      /* nhảy tới #buoc-3 không dính sát mép */
    ` },
    { k: 'p', t: '(1) Ô nhập, nút bấm **không** kế thừa phông của trang: không có `font: inherit` thì chữ trong ô nhỏ hơn và khác phông, còn iPhone tự phóng to trang khi chạm vào ô có chữ dưới 16 px ([[22]]). (2) `accent-color` đổi màu ô radio, ô đánh dấu có sẵn mà không phải vẽ lại từ đầu: giữ nguyên trợ năng của phần tử thật ([[17]]). (3) Bấm liên kết `#buoc-3` thì trình duyệt cuộn sao cho đầu phần tử chạm mép trên; có thanh đầu dính (`sticky`) thì tiêu đề bước bị che. `scroll-margin-top` chừa khoảng. Trang thật làm việc tương tự bằng JavaScript: đổi bước là cuộn về đầu khung biểu mẫu ([[21]]).' },
    { k: 'canh', t: 'Chế độ tối đổi màu nhấn sang `#34d399` (xanh sáng). Nút gửi nền xanh sáng mà vẫn để chữ trắng thì chỉ còn 1,92:1. Mỗi lần đổi biến nền, đi lại **mọi** chỗ chữ nằm trên nền đó: ở đây phải đổi chữ nút gửi sang tối trong khối dark.' },
    { k: 'h', t: 'Danh sách tự kiểm' },
    { k: 'ds', t: [
      '**360 px**: không thanh cuộn ngang (`document.documentElement.scrollWidth > innerWidth` phải là `false`). Chữ “Chọn nhóm” trên thanh tiến trình xuống dòng gọn.',
      '**Tương phản**: đo bằng DevTools mọi cặp chữ/nền, cả sáng và tối; chữ phụ ít nhất 4,5:1.',
      '**Vùng bấm**: ô nhập, nút, ô chọn, liên kết “Tiếp”, dòng `summary` đều cao ít nhất 44 px.',
      '**Bàn phím**: Tab từ đầu: liên kết bỏ qua hiện ra; mọi chỗ đang được chọn đều có viền rõ.',
      '**Chữ lớn**: đặt `html { font-size: 125%; }` tạm thời: không chữ nào bị cắt, không nút nào tràn.',
      '**Giảm chuyển động**: Rendering → prefers-reduced-motion: cuộn không còn trượt mượt.'
    ] }
  ],
  lam: [
    { k: 'thu', id: '26t', loai: 'html',
      de: 'Phần 1/3: **biến và nền tảng**. HTML là lời giải [[21]] (thẻ index.html · có sẵn). Viết CSS:\n\n1. `:root`: `--nen: #f8fafc; --the: #ffffff; --chu: #1e293b; --phu: #475569; --vien: #cbd5e1; --nhan: #1b5e20; --khan: #b91c1c;`.\n2. `box-sizing: border-box` cho mọi phần tử; `body`: `margin: 0`, phông `"Be Vietnam Pro", system-ui, sans-serif`, `line-height: 1.6`, nền `var(--nen)`, chữ `var(--chu)`.\n3. Liên kết bỏ qua (`body > a[href="#noi-dung-chinh"]`): `position: absolute`, `top: -100px`; khi `:focus` thì `top: 8px`.\n4. `header`: Flexbox, `align-items: center`, `justify-content: space-between`, viền dưới `1px solid var(--vien)`.\n5. `nav ul`: Flexbox, bỏ dấu đầu dòng; liên kết `aria-current="page"` đậm `700`, màu `var(--nhan)`.\n6. `main`: rộng tối đa `40rem`, giữa trang, đệm `16px`.\n7. `:focus-visible`: `outline: 3px solid var(--nhan)`.',
      html: HTML_TRANG,
      mau: ma`
        :root {
          /* bảng màu */
        }
        body {
        }
      `,
      giai: CSS_1,
      giai_thich: 'Bấm Tab trong khung xem: liên kết bỏ qua trượt vào từ mép trên, Enter là nhảy vào nội dung chính. Người dùng chuột không bao giờ thấy nó, người dùng bàn phím thấy ngay lần Tab đầu tiên.',
      goi_y: ['Liên kết bỏ qua có hai quy tắc: một quy tắc giấu (`top: -100px`), một quy tắc `…:focus { top: 8px; }`.', '`justify-content: space-between` đẩy logo sang trái, menu sang phải.', 'Giữa trang: `margin: 0 auto;` khi đã có `max-width`.'],
      kiem: [{ ma_co: '--nhan: #1b5e20', ten: 'Có biến --nhan: #1b5e20' }, { kieu: 'body', prop: 'background-color', la: '#f8fafc' }, { kieu: 'body', prop: 'color', la: '#1e293b' }, { kieu: 'body', prop: 'margin-top', la: '0px' }, { ma_co: 'sans-serif' }, { kieu: 'body > a[href="#noi-dung-chinh"]', prop: 'position', la: 'absolute' }, { ma_co: ':focus' }, { kieu: 'header', prop: 'display', la: 'flex' }, { kieu: 'header', prop: 'justify-content', la: 'space-between' }, { kieu: 'header', prop: 'border-bottom-style', la: 'solid' }, { kieu: 'nav ul', prop: 'display', la: 'flex' }, { kieu: 'nav ul', prop: 'list-style-type', la: 'none' }, { kieu: 'nav a[aria-current="page"]', prop: 'font-weight', la: '700' }, { kieu: 'main', prop: 'max-width', la: '40rem' }, { ma_co: ':focus-visible' }] },
    { k: 'thu', id: '26t2', loai: 'html',
      de: 'Phần 2/3: **thanh tiến trình và biểu mẫu**. Mã mẫu là lời giải phần 1. Viết thêm:\n\n1. Thanh `ol[aria-label="Tiến trình gửi ý kiến"]`: Flexbox, bỏ dấu đầu dòng; mỗi `li` có `flex: 1` và `min-width: 0`; mỗi liên kết cao tối thiểu `44px`, viền dưới `3px solid var(--vien)`; liên kết `aria-current="step"` đậm `700`, viền dưới màu `var(--nhan)`.\n2. `section`: nền `var(--the)`, viền `1px solid var(--vien)`, bo góc `16px`, đệm `16px`, `scroll-margin-top: 16px`.\n3. `textarea`, ô họ tên, ô số điện thoại: rộng `100%`, cao tối thiểu `44px`, viền `2px solid var(--vien)`, bo góc `12px`, `font: inherit`. Riêng `textarea` cao tối thiểu `8rem`.\n4. `fieldset`: bỏ viền (`border: 0`).\n5. Nhãn bọc ô chọn (`label:not([for])`): Flexbox, căn giữa dọc, `gap: 12px`, cao tối thiểu `56px`, viền và bo góc như ô nhập. Ô radio và ô đánh dấu: `flex-shrink: 0`, `accent-color: var(--nhan)`.\n6. `summary`: cao tối thiểu `44px`.',
      html: HTML_TRANG,
      mau: CSS_1 + '\n/* ----- phần 2 viết ở đây ----- */\n',
      giai: CSS_1 + '\n' + CSS_2,
      giai_thich: 'Để ý bộ chọn `label:not([for])`: nhãn **đứng riêng** (có `for`, như “Họ và tên”) giữ kiểu chữ đậm phía trên ô; nhãn **bọc** ô chọn (không có `for`) thành thẻ bấm to. Không thêm class nào vào HTML: bộ khung ở [[21]] đã đủ nghĩa để CSS phân biệt.',
      goi_y: ['Viền dưới bước đang làm: `ol[aria-label="Tiến trình gửi ý kiến"] a[aria-current="step"] { border-bottom-color: var(--nhan); font-weight: 700; }`.', 'Ô họ tên không có thuộc tính type: chọn bằng `input:not([type])` hoặc `#ho-ten`.', 'Độ cụ thể: `label:not([for])` (một thuộc tính + một thẻ) thắng `label` (một thẻ), nên viết sau hay trước đều được.'],
      kiem: [{ kieu: 'ol[aria-label="Tiến trình gửi ý kiến"]', prop: 'display', la: 'flex' }, { kieu: 'ol[aria-label="Tiến trình gửi ý kiến"]', prop: 'list-style-type', la: 'none' }, { kieu: 'ol[aria-label="Tiến trình gửi ý kiến"] li', prop: 'flex-grow', la: '1' }, { kieu: 'ol[aria-label="Tiến trình gửi ý kiến"] li', prop: 'min-width', la: '0px' }, { kieu: 'ol a[href="#buoc-2"]', prop: 'min-height', la: '44px' }, { kieu: 'ol a[aria-current="step"]', prop: 'font-weight', la: '700' }, { kieu: 'ol a[aria-current="step"]', prop: 'border-bottom-color', la: '#1b5e20' }, { kieu: 'section', prop: 'background-color', la: '#ffffff' }, { kieu: 'section', prop: 'border-top-left-radius', la: '16px' }, { ma_co: 'scroll-margin-top' }, { kieu: '#noi-dung', prop: 'min-height', la: '8rem' }, { kieu: '#sdt', prop: 'min-height', la: '44px' }, { kieu: '#ho-ten', prop: 'border-top-left-radius', la: '12px' }, { kieu: 'fieldset', prop: 'border-top-style', la: 'none' }, { kieu: 'section#buoc-3 label', prop: 'min-height', la: '56px' }, { kieu: 'section#buoc-3 label', prop: 'display', la: 'flex' }, { kieu: 'input[type="radio"]', prop: 'flex-shrink', la: '0' }, { ma_co: 'accent-color' }, { kieu: 'summary', prop: 'min-height', la: '44px' }] },
    { k: 'thu', id: '26t3', loai: 'html',
      de: 'Phần 3/3: **nút gửi, chân trang, màn to, chế độ tối**. Viết thêm:\n\n1. `button[type="submit"]`: rộng `100%`, cao tối thiểu `48px`, không viền, bo góc `12px`, nền `var(--nhan)`, chữ trắng đậm `700`, `font: inherit`.\n2. `footer`: căn giữa chữ, viền trên `1px solid var(--vien)`. Liên kết `tel:113`: `display: inline-flex`, cao tối thiểu `44px`, nền `var(--khan)`, chữ trắng, bo tròn `999px`.\n3. `@media (min-width: 640px)`: nút gửi `width: auto`.\n4. `@media (prefers-color-scheme: dark)`: trong `:root` đổi `--nen: #020617; --the: #0f172a; --chu: #f1f5f9; --phu: #94a3b8; --vien: #334155; --nhan: #34d399;` và cho chữ nút gửi màu `#020617` (chữ trắng trên xanh sáng chỉ 1,92:1).\n5. `@media (prefers-reduced-motion: no-preference)`: `html { scroll-behavior: smooth; }` (chỉ cuộn mượt với người **không** bật giảm chuyển động).',
      html: HTML_TRANG,
      mau: CSS_1 + '\n' + CSS_2 + '\n/* ----- phần 3 viết ở đây ----- */\n',
      giai: CSS_1 + '\n' + CSS_2 + '\n' + CSS_3,
      giai_thich: 'Khối `prefers-reduced-motion: no-preference` là cách viết ngược khéo: mặc định **không** cuộn mượt, chỉ bật cho ai không phản đối. Ai dùng trình duyệt cũ không hiểu media query này cũng nhận bản an toàn. Đó là tinh thần fail-safe của luật 1, áp vào CSS. Lưu bộ CSS này: đây là bài lớn nhất từ đầu khoá tới giờ.',
      goi_y: ['Chân trang: `footer { text-align: center; border-top: 1px solid var(--vien); }`.', 'Trong khối dark chỉ đổi biến, cộng một dòng cho chữ nút gửi.', 'Màu khẩn không đổi trong chế độ tối: trắng trên `#b91c1c` vẫn 6,47:1.'],
      kiem: [{ kieu: 'button[type="submit"]', prop: 'min-height', la: '48px' }, { kieu: 'button[type="submit"]', prop: 'border-top-style', la: 'none' }, { kieu: 'button[type="submit"]', prop: 'border-top-left-radius', la: '12px' }, { kieu: 'button[type="submit"]', prop: 'font-weight', la: '700' }, { ma_co: 'width: 100%' }, { kieu: 'footer', prop: 'text-align', la: 'center' }, { kieu: 'footer a[href="tel:113"]', prop: 'display', la: 'inline-flex' }, { kieu: 'footer a[href="tel:113"]', prop: 'min-height', la: '44px' }, { kieu: 'footer a[href="tel:113"]', prop: 'background-color', la: '#b91c1c' }, { ma_co: '(min-width: 640px)' }, { media: 'button[type="submit"]', prop: 'width', la: 'auto' }, { ma_co: 'prefers-color-scheme: dark' }, { ma_co: '--nen: #020617', ten: 'Bản tối có --nen: #020617' }, { ma_co: 'color: #020617', ten: 'Chữ nút gửi trong bản tối đổi sang #020617' }, { ma_co: 'prefers-reduced-motion: no-preference' }] },
    { k: 'may', tieu: 'Đưa CSS lên trang của bạn và lưu bằng Git', buoc: [
      'Trong thư mục `hoc-web`, tạo `gui-phan-anh.css`, dán CSS phần 3 (hoặc bản của bạn). Trong `gui-phan-anh.html` (ở [[21]]), thêm vào `head`: `<link rel="stylesheet" href="gui-phan-anh.css">`.',
      'Mở trang, đi lại **danh sách tự kiểm** ở phần Học: 360 px, tương phản, vùng bấm, bàn phím, chữ lớn, giảm chuyển động. Ghi lại mỗi mục đạt hay chưa.',
      'Chạy Lighthouse → Accessibility một lần nữa. So với điểm ở [[21]].',
      'Lưu: `git add gui-phan-anh.css gui-phan-anh.html` rồi `git commit -m "Them CSS cho trang gui phan anh"`, `git push`.',
      'Mở trang gửi ý kiến của dự án thật trên điện thoại (hoặc DevTools 360 px) và đặt cạnh trang của bạn. Ghi ba điều trang thật làm tốt hơn, ba điều bạn muốn hỏi.'
    ] },
    { k: 'tu-luan', id: '26-quyet-dinh', de: 'Viết lại **năm quyết định thiết kế** bạn đã làm hôm nay (ví dụ: vì sao `40rem`, vì sao ô chọn cao 56 px, vì sao chế độ tối đổi màu chữ nút gửi). Với mỗi quyết định, nói nó giúp **ai** (người lớn tuổi, người dùng bàn phím, người mắt kém, người dùng điện thoại ngoài nắng, người dễ chóng mặt…) và bạn kiểm nó bằng cách nào.',
      goi_y: 'Chấm: mỗi quyết định có (a) giá trị cụ thể, (b) người được lợi, (c) cách kiểm đo được (DevTools, Lighthouse, 360 px, bàn phím, Rendering). Ví dụ tốt: 40rem ≈ 65 ký tự/dòng, dễ đọc, kiểm bằng mắt ở 1280 px; 56 px cho ô chọn vì người lớn tuổi bấm trượt, đối chiếu CategorySelect; liên kết bỏ qua cho người dùng bàn phím, kiểm bằng Tab; chữ tối trên nút xanh sáng ở chế độ tối vì tương phản 1,92 → 10,49, đo bằng bảng chọn màu; scroll-behavior chỉ khi no-preference cho người dễ chóng mặt, kiểm bằng Rendering. Trừ điểm nếu chỉ nói “cho đẹp”.' }
  ],
  kiem: [
    { id: '26a', hoi: 'Bạn muốn tô ô họ tên mà không thêm class vào HTML. Ô đó là `<input id="ho-ten" name="ho_ten">` (không có type). Bộ chọn nào khớp?', chon: ['`input[type="text"]` (vì mặc định là text)', '`.ho-ten`', '`input:not([type])` hoặc `#ho-ten`', '`input[name="ho-ten"]`'], dung: 2, giai: 'Bộ chọn thuộc tính đọc thuộc tính **đã viết** trong HTML, không đọc giá trị mặc định; và name là ho_ten (gạch dưới), không phải ho-ten.' },
    { id: '26b', hoi: 'Vì sao nên khai báo bảng màu thành biến ngay từ đầu?', chon: ['Để chế độ tối chỉ cần đổi giá trị biến ở một chỗ, mọi quy tắc khác giữ nguyên', 'Vì biến chạy nhanh hơn mã màu', 'Vì CSS bắt buộc', 'Để máy đọc màn hình đọc được màu'], dung: 0, giai: 'Một nguồn sự thật cho mỗi màu; giống bảng tra ở Tailwind.' },
    { id: '26c', hoi: 'Ô nhập trong trang của bạn có chữ nhỏ hơn và khác phông với phần còn lại. Thiếu gì?', chon: ['`color: inherit`', '`display: block`', '`font: inherit` (ô nhập không tự kế thừa phông)', '`box-sizing: border-box`'], dung: 2, giai: 'Và trên iPhone, chữ ô nhập dưới 16 px làm trang tự phóng to khi chạm vào.' },
    { id: '26d', hoi: 'Chế độ tối đổi `--nhan` thành `#34d399`. Nút gửi nền `var(--nhan)` chữ trắng. Chuyện gì xảy ra?', chon: ['Không sao, màu đã đạt ở bản sáng', 'Trình duyệt tự đổi chữ sang đen', 'Nút biến mất', 'Chữ trắng trên xanh sáng chỉ 1,92:1, gần như không đọc được: phải đổi chữ sang tối trong khối dark'], dung: 3, giai: 'Mỗi lần đổi một biến nền, đi lại mọi chỗ có chữ nằm trên nền đó.' },
    { id: '26e', hoi: 'Viết `@media (prefers-reduced-motion: no-preference) { html { scroll-behavior: smooth; } }` thay vì đặt cuộn mượt mặc định rồi tắt bằng `reduce`. Lợi gì?', chon: ['Chạy nhanh hơn', 'Ngắn hơn', 'Mặc định là bản an toàn (không chuyển động); trình duyệt không hiểu media query này cũng nhận bản an toàn', 'Không khác gì'], dung: 2, giai: 'Bật thứ có thể gây hại chỉ khi biết chắc người dùng không phản đối: tinh thần fail-safe.' },
    { id: '26f', hoi: 'Bấm liên kết “Tiếp: Chọn nhóm” (`#buoc-3`), tiêu đề bước 3 bị thanh đầu dính che mất. Sửa bằng CSS thế nào?', chon: ['`z-index: -1` cho thanh đầu', '`scroll-margin-top` trên section (bằng chiều cao thanh đầu cộng một khoảng)', 'Bỏ thanh đầu', '`overflow: hidden` cho body'], dung: 1, giai: 'Hoặc `scroll-padding-top` trên html. Trang học bạn đang đọc dùng cách thứ hai.' },
    { id: '26g', hoi: 'Kiểm “không có thanh cuộn ngang ở 360 px” nhanh nhất bằng gì?', chon: ['Gõ `document.documentElement.scrollWidth > innerWidth` vào Console ở chế độ điện thoại 360 px: phải ra false', 'Nhìn bằng mắt trên máy tính', 'Lighthouse Performance', 'Đếm số dòng CSS'], dung: 0, giai: 'Ra true thì tìm phần tử tràn: thường là chữ dài trong con flex thiếu min-width: 0, ảnh thiếu max-width: 100%, hoặc width cố định.' },
    { id: '26h', hoi: 'Trang thật dùng Tailwind, trang của bạn dùng CSS thường. Điều gì **giống nhau** ở hai cách?', chon: ['Cùng tên lớp', 'Cùng tệp cấu hình', 'Cùng số dòng mã', 'Cùng các thuộc tính CSS bên dưới: Tailwind chỉ là tên ngắn cho chúng'], dung: 3, giai: 'Hiểu CSS thường là hiểu được Tailwind, và ngược lại không đúng.' }
  ],
  them: [
    { k: 'thu', id: '26u', loai: 'html', cao: true,
      de: 'Thử thách: bà con hay **in** trang xác nhận (bài 21u) để giữ mã tra cứu. Viết CSS cho cả màn hình lẫn giấy in:\n\n1. `main strong` (mã tra cứu): phông `ui-monospace, monospace`, cỡ `2rem`, giãn chữ `0.15em`.\n2. `dl`: `display: grid`, `grid-template-columns: auto 1fr`, `gap: 4px 16px`; `dd`: `margin: 0`; `dt`: đậm `700`.\n3. `@media print`: chữ đen nền trắng; **ẩn** liên kết (`a`) và dòng nhắc (`[role="status"]`) vì trên giấy chúng vô nghĩa.\n4. `@page { margin: 15mm; }`.\n\nXem thử: Ctrl+P trên trang thật (khung xem không in riêng được).',
      html: HTML_PHIEU,
      mau: ma`
        main strong {
        }
        dl {
        }
      `,
      giai: ma`
        body {
          margin: 0;
          padding: 16px;
          font-family: "Be Vietnam Pro", system-ui, sans-serif;
          line-height: 1.6;
        }
        main strong {
          font-family: ui-monospace, monospace;
          font-size: 2rem;
          letter-spacing: 0.15em;
        }
        dl {
          display: grid;
          grid-template-columns: auto 1fr;
          gap: 4px 16px;
        }
        dt { font-weight: 700; }
        dd { margin: 0; }
        @media print {
          body { color: #000000; background: #ffffff; }
          a, [role="status"] { display: none; }
        }
        @page { margin: 15mm; }
      `,
      giai_thich: 'Phông đơn cách (monospace) giúp mã tra cứu dễ chép: mỗi ký tự rộng như nhau, không dính nhau. Dự án còn chọn bảng chữ không có 0/O, 1/I/L ([[35]]) và cho tải phiếu dạng ảnh vẽ ngay trên máy (`src/utils/receipt.ts`), không gửi gì lên máy chủ.',
      goi_y: ['Hai cột cho dl: cột nhãn tự co theo chữ (`auto`), cột giá trị lấy phần còn lại (`1fr`).', 'Trong `@media print`: `a, [role="status"] { display: none; }`.', '`@page` viết ngoài mọi khối media.'],
      kiem: [{ ma_co: 'monospace' }, { kieu: 'main strong', prop: 'font-size', la: '2rem' }, { kieu: 'dl', prop: 'display', la: 'grid' }, { ma_co: 'grid-template-columns: auto 1fr', ten: 'dl có grid-template-columns: auto 1fr' }, { kieu: 'dd', prop: 'margin-left', la: '0px' }, { kieu: 'dt', prop: 'font-weight', la: '700' }, { ma_co: '@media print' }, { media: 'a', prop: 'display', la: 'none' }, { ma_co: '@page' }] },
    { k: 'lien-ket', t: [
      { ten: 'MDN: accent-color', url: 'https://developer.mozilla.org/en-US/docs/Web/CSS/accent-color', loai: 'doc' },
      { ten: 'MDN: scroll-margin-top', url: 'https://developer.mozilla.org/en-US/docs/Web/CSS/scroll-margin-top', loai: 'doc' },
      { ten: 'MDN: CSS cho bản in', url: 'https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_media_queries/Printing', loai: 'doc' },
      { ten: 'GOV.UK Design System: mẫu ô nhập và nút (tham khảo cách tô biểu mẫu dễ dùng)', url: 'https://design-system.service.gov.uk/components/text-input/', loai: 'bai' },
      { ten: 'Tìm video: “style an accessible form with CSS”', url: 'https://www.youtube.com/results?search_query=style+accessible+form+css', loai: 'video' }
    ] }
  ]
};
