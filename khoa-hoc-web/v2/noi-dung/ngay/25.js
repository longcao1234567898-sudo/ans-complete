'use strict';
const { ma } = require('../../cong-cu');

/* Một mẩu Tailwind viết tay: chỉ những lớp bài hôm nay dùng, giá trị như Tailwind 3 cộng màu của tailwind.config.js dự án.
   Người học đọc được ở thẻ style.css · có sẵn. */
const TW = ma`
  /* Tailwind thu nhỏ cho bài tập: mỗi lớp = một vài dòng CSS.
     Màu primary lấy từ tailwind.config.js của dự án. */
  *, ::before, ::after { box-sizing: border-box; border: 0 solid #e2e8f0; }
  h1, h2, h3, p { margin: 0; }
  button { font: inherit; color: inherit; background: transparent; padding: 0; cursor: pointer; }
  a { color: inherit; text-decoration: inherit; }

  .block { display: block; }  .flex { display: flex; }  .inline-flex { display: inline-flex; }
  .grid { display: grid; }    .hidden { display: none; }
  .flex-col { flex-direction: column; }  .flex-1 { flex: 1 1 0%; }  .shrink-0 { flex-shrink: 0; }
  .items-center { align-items: center; }  .justify-center { justify-content: center; }
  .justify-between { justify-content: space-between; }
  .gap-1 { gap: .25rem; }  .gap-2 { gap: .5rem; }  .gap-3 { gap: .75rem; }  .gap-4 { gap: 1rem; }
  .grid-cols-1 { grid-template-columns: repeat(1, minmax(0, 1fr)); }
  .grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }

  .p-4 { padding: 1rem; }  .p-5 { padding: 1.25rem; }
  .px-3 { padding-left: .75rem; padding-right: .75rem; }  .px-4 { padding-left: 1rem; padding-right: 1rem; }
  .px-6 { padding-left: 1.5rem; padding-right: 1.5rem; }
  .py-1\.5 { padding-top: .375rem; padding-bottom: .375rem; }
  .py-2\.5 { padding-top: .625rem; padding-bottom: .625rem; }
  .py-3 { padding-top: .75rem; padding-bottom: .75rem; }
  .mt-1 { margin-top: .25rem; }  .mt-2 { margin-top: .5rem; }  .mt-4 { margin-top: 1rem; }
  .mb-2 { margin-bottom: .5rem; }  .mx-auto { margin-left: auto; margin-right: auto; }
  .w-full { width: 100%; }  .max-w-md { max-width: 28rem; }
  .h-5 { height: 1.25rem; }  .w-5 { width: 1.25rem; }  .h-8 { height: 2rem; }  .w-8 { width: 2rem; }
  .min-h-\[44px\] { min-height: 44px; }  .min-h-\[56px\] { min-height: 56px; }

  .rounded-lg { border-radius: .5rem; }  .rounded-xl { border-radius: .75rem; }
  .rounded-2xl { border-radius: 1rem; }  .rounded-full { border-radius: 9999px; }
  .border { border-width: 1px; }  .border-2 { border-width: 2px; }
  .border-slate-200 { border-color: #e2e8f0; }  .border-slate-300 { border-color: #cbd5e1; }
  .border-primary-600 { border-color: #1B5E20; }

  .bg-white { background-color: #ffffff; }  .bg-slate-50 { background-color: #f8fafc; }
  .bg-primary-600 { background-color: #1B5E20; }  .bg-red-700 { background-color: #b91c1c; }

  .text-xs { font-size: .75rem; line-height: 1rem; }
  .text-sm { font-size: .875rem; line-height: 1.25rem; }
  .text-base { font-size: 1rem; line-height: 1.5rem; }
  .text-lg { font-size: 1.125rem; line-height: 1.75rem; }
  .text-xl { font-size: 1.25rem; line-height: 1.75rem; }
  .font-medium { font-weight: 500; }  .font-semibold { font-weight: 600; }  .font-bold { font-weight: 700; }
  .text-white { color: #ffffff; }  .text-slate-500 { color: #64748b; }  .text-slate-600 { color: #475569; }
  .text-slate-800 { color: #1e293b; }  .text-primary-700 { color: #047857; }
  .shadow-soft { box-shadow: 0 4px 24px -6px rgb(6 78 59 / 0.12); }

  /* trạng thái */
  .hover\:bg-primary-700:hover { background-color: #047857; }
  .hover\:underline:hover { text-decoration-line: underline; }
  .focus-visible\:outline:focus-visible { outline-style: solid; }
  .focus-visible\:outline-2:focus-visible { outline-width: 2px; }
  .focus-visible\:outline-offset-2:focus-visible { outline-offset: 2px; }
  .focus-visible\:outline-primary-600:focus-visible { outline-color: #1B5E20; }
  .disabled\:opacity-60:disabled { opacity: .6; }

  /* chế độ tối: chỉ có tác dụng khi một tổ tiên có class "dark" */
  .dark .dark\:bg-slate-900 { background-color: #0f172a; }
  .dark .dark\:border-slate-700 { border-color: #334155; }
  .dark .dark\:text-slate-100 { color: #f1f5f9; }
  .dark .dark\:text-slate-400 { color: #94a3b8; }
  .dark .dark\:text-primary-300 { color: #6ee7b7; }

  /* bề rộng màn hình: điện thoại trước */
  @media (min-width: 640px) {
    .sm\:grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .sm\:px-6 { padding-left: 1.5rem; padding-right: 1.5rem; }
  }
  @media (min-width: 768px) {
    .md\:hidden { display: none; }
  }
`;

const NUT_GIAI = 'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-base font-semibold text-white shadow-soft hover:bg-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 disabled:opacity-60';

module.exports = {
  n: 25,
  muc_tieu: [
    'Đọc một chuỗi class Tailwind và dịch được ra CSS thường',
    'Viết giao diện bằng lớp tiện ích: trạng thái (hover:, focus-visible:), màn hình (sm:, md:), chế độ tối (dark:)',
    'Hiểu Tailwind sinh CSS thế nào, và vì sao không được ghép tên lớp bằng chuỗi động',
    'Biết các chỗ dự án mở rộng Tailwind: tailwind.config.js, globals.css (@layer, @apply), hàm cn'
  ],
  hoc: [
    { k: 'p', t: 'Mở một tệp giao diện bất kỳ của dự án, bạn sẽ thấy những dòng như thế này thay vì CSS:' },
    { k: 'ma', ngon: 'html', ten: 'src/components/Tracking/NhanLaiTinCho.tsx', t: ma`
      <button className="min-h-[44px] rounded-xl bg-primary-600 px-4 text-sm font-bold text-white disabled:opacity-50">
    ` },
    { k: 'p', t: 'Đó là **Tailwind CSS**: mỗi lớp là một mẩu CSS nhỏ có sẵn tên. `rounded-xl` là bo góc 0,75rem, `px-4` là đệm trái phải 1rem, `text-white` là chữ trắng. Thay vì đặt tên `.nut-gui` rồi viết CSS ở tệp khác, bạn ghép các mẩu ngay trên thẻ. Bốn ngày qua bạn đã học **chính những thuộc tính đó**; hôm nay chỉ là học cách **gọi tên ngắn** của chúng.' },

    { k: 'h', t: 'Đọc một chuỗi lớp' },
    { k: 'bang', dau: ['Nhóm', 'Lớp Tailwind', 'CSS thường ([[22]]–[[24]])'],
      dong: [
        ['Bố cục', '`flex items-center justify-center gap-2`', '`display:flex; align-items:center; justify-content:center; gap:.5rem`'],
        ['Khoảng cách', '`px-4 py-2.5 mt-4`', 'đơn vị 1 = 0,25rem: `padding: .625rem 1rem; margin-top: 1rem`'],
        ['Kích thước', '`w-full max-w-md h-8 min-h-[44px]`', '`width:100%; max-width:28rem; height:2rem; min-height:44px`'],
        ['Chữ', '`text-sm font-semibold`', '`font-size:.875rem; line-height:1.25rem; font-weight:600`'],
        ['Màu', '`bg-primary-600 text-white border-slate-200`', 'màu theo thang 50 (nhạt) … 950 (đậm)'],
        ['Viền, góc, bóng', '`border rounded-xl shadow-soft`', '`border-width:1px; border-radius:.75rem; box-shadow:…`']
      ] },
    { k: 'bang', dau: ['Tiền tố', 'Nghĩa', 'Ví dụ trong dự án'],
      dong: [
        ['`hover:`, `active:`', 'Khi rê chuột, khi đang bấm', '`hover:bg-primary-700`, `active:scale-[0.98]`'],
        ['`focus-visible:`', 'Khi được chọn bằng bàn phím', '`focus-visible:ring-2` trong `Button.tsx`'],
        ['`disabled:`', 'Khi nút bị khoá', '`disabled:opacity-60 disabled:cursor-not-allowed`'],
        ['`sm:`, `md:`, `lg:`', 'Từ 640, 768, 1024 px trở lên ([[24]])', '`sm:grid-cols-2`, `md:hidden`'],
        ['`dark:`', 'Khi `html` có class `dark` ([[24]])', '`dark:bg-slate-900 dark:text-slate-100`'],
        ['`last:`, `group-hover:`', 'Phần tử con cuối; khi rê chuột vào cha có class group', '`last:flex-none` trong thanh tiến trình ([[23]])']
      ] },
    { k: 'p', t: '**Giá trị tuỳ ý** trong ngoặc vuông khi thang có sẵn không có: `min-h-[44px]`, `text-[11px]`, `bg-white/[.92]` (trắng, 92% đậm), và cả biểu thức: `bottom-[calc(5.5rem_+_var(--tab-bar-h,0rem))]`, dấu gạch dưới thay cho dấu cách. Tiện, nhưng mỗi lần dùng là một lần thoát khỏi thang chung; đếm thử: `grep -rhoE \'[a-z]-\\[[^]]+\\]\' src --include=*.tsx | wc -l`.' },

    { k: 'h', t: 'Tailwind sinh CSS thế nào' },
    { k: 'p', t: 'Tailwind không gửi cả thư viện xuống trình duyệt. Lúc `npm run build`, nó **đọc chữ** trong các tệp khai báo ở `content` của `tailwind.config.js` (dự án: `./index.html` và `./src/**/*.{ts,tsx}`), nhặt những chuỗi trông như tên lớp, rồi chỉ sinh CSS cho những lớp **thật sự xuất hiện**. Xem kích thước sau khi build: `ls -la dist/assets/*.css` (lúc viết bài khoảng 110 KB chưa nén, dù dự án dùng hàng nghìn lớp).' },
    { k: 'canh', t: 'Vì Tailwind chỉ **đọc chữ** chứ không chạy mã, tên lớp phải xuất hiện **nguyên vẹn** trong tệp nguồn. Ghép tên lớp kiểu `bg-${mau}-600` (chuỗi mẫu của JavaScript, [[28]]) thì Tailwind không thấy `bg-red-600` ở đâu cả, lớp không được sinh, nút mất màu mà không báo lỗi gì. Dự án tránh hẳn chuyện này bằng **bảng tra**: `Button.tsx` có `VARIANTS: Record<Variant, string>` ghi đầy đủ từng chuỗi lớp cho từng kiểu nút. Kiểm thử: `grep -rnE \'(bg|text|border)-\\$\\{\' src --include=*.tsx` (lúc viết bài không ra dòng nào).' },
    { k: 'p', t: '**Thứ tự lớp trong `class` không quyết định gì**: `class="px-6 px-4"` và `class="px-4 px-6"` cho cùng một kết quả, vì quy tắc nào thắng là do thứ tự trong **tệp CSS sinh ra** ([[22]]). Hàm `cn()` của dự án (`src/utils/helpers.ts`) chỉ lọc bỏ giá trị rỗng rồi nối bằng dấu cách, **không** gỡ lớp trùng; nên truyền `className="px-6"` vào `<Button size="md">` (đã có `px-4`) là có hai lớp giành nhau. Muốn đổi, thêm một kích cỡ mới vào bảng `SIZES` thay vì đè từ ngoài.' },

    { k: 'h', t: 'Dự án mở rộng Tailwind ở đâu' },
    { k: 'ds', t: [
      '`tailwind.config.js` → `theme.extend`: thang màu `primary` (xanh lá), `secondary` (xanh navy), `accent` (vàng); phông Be Vietnam Pro ([[22]]); bóng `soft`, `glow`; các chuyển động (`fade-up`, `typing-dot` cho ba chấm “đang gõ” của trợ lý, `wave-hand`…). Đọc kỹ: trong thang `primary` của dự án, `600` là `#1B5E20` (đậm nhất) còn `700` là `#047857` (sáng hơn), nên `hover:bg-primary-700` làm nút **sáng lên** khi rê chuột. Số to không phải lúc nào cũng đậm hơn: đọc giá trị, đừng đoán.',
      '`darkMode: \'class\'` → lớp `dark:` theo class trên `html` ([[24]]).',
      '`src/styles/globals.css` → `@layer components { .glass { @apply bg-white/[.92] … } .container-page { @apply mx-auto w-full max-w-6xl px-4 sm:px-6; } }`: gom một chuỗi lớp hay lặp thành một tên. `@apply` cũng là cách CSS viết tay dùng lại thang của Tailwind.',
      '`globals.css` còn **ghi đè** một lớp có sẵn: `.uppercase { line-height: 1.5; }`, để mọi chỗ in hoa đều không cắt dấu ([[22]]).'
    ] },
    { k: 'meo', t: 'Cài phần mở rộng **Tailwind CSS IntelliSense** cho VS Code: rê chuột lên một lớp là thấy CSS thật của nó, gõ dở là gợi ý tên lớp, kể cả màu `primary` riêng của dự án.' }
  ],
  lam: [
    { k: 'thu', id: '25t', loai: 'html',
      de: 'Tệp `style.css · có sẵn` là một mẩu Tailwind thu nhỏ (mở ra đọc được). Bạn **chỉ viết HTML** và dùng lớp. Dựng nút “Gửi ý kiến” như của dự án:\n\n- bố cục: `inline-flex`, `items-center`, `justify-center`, `gap-2`\n- cao tối thiểu 44px: `min-h-[44px]`\n- bo góc `rounded-xl`, nền `bg-primary-600`, đệm `px-4 py-2.5`\n- chữ `text-base font-semibold text-white`\n- rê chuột: `hover:bg-primary-700`\n- bàn phím: `focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600`\n- khi khoá: `disabled:opacity-60`\n\nNút là `<button type="submit" class="…">Gửi ý kiến</button>`.',
      css: TW,
      mau: ma`
        <button type="submit">Gửi ý kiến</button>
      `,
      giai: '<button type="submit" class="' + NUT_GIAI + '">Gửi ý kiến</button>\n',
      giai_thich: 'So với bài [[22]] bạn không viết dòng CSS nào, nhưng kết quả y hệt. Đổi lại, thẻ HTML dài ra. Dự án gom chuỗi này vào **một** chỗ (`Button.tsx`) để không phải chép đi chép lại.',
      goi_y: ['Các lớp cách nhau bằng dấu cách, thứ tự không quan trọng.', 'Ngoặc vuông là một phần của tên lớp: `min-h-[44px]`.', 'Bấm Tab vào nút trong khung xem để thấy viền bàn phím.'],
      kiem: [{ kieu: 'button', prop: 'display', la: 'inline-flex' }, { kieu: 'button', prop: 'align-items', la: 'center' }, { kieu: 'button', prop: 'justify-content', la: 'center' }, { kieu: 'button', prop: 'min-height', la: '44px' }, { kieu: 'button', prop: 'border-top-left-radius', la: '.75rem' }, { kieu: 'button', prop: 'background-color', la: '#1b5e20' }, { kieu: 'button', prop: 'padding-left', la: '1rem' }, { kieu: 'button', prop: 'font-size', la: '1rem' }, { kieu: 'button', prop: 'font-weight', la: '600' }, { kieu: 'button', prop: 'color', la: '#ffffff' }, { co: 'button.hover\\:bg-primary-700', ten: 'Có lớp hover:bg-primary-700' }, { co: 'button.focus-visible\\:outline-2.focus-visible\\:outline-primary-600', ten: 'Có các lớp focus-visible:outline…' }, { co: 'button.disabled\\:opacity-60', ten: 'Có lớp disabled:opacity-60' }] },
    { k: 'thu', id: '25t2', loai: 'html',
      de: 'Dựng thẻ tin có **chế độ tối** bằng tiền tố `dark:`. Mã mẫu đã gắn `class="dark"` lên `html`.\n\n- `article`: `rounded-2xl border border-slate-200 bg-white p-4` và bản tối `dark:border-slate-700 dark:bg-slate-900`\n- `h2`: `text-lg font-bold text-slate-800 dark:text-slate-100`\n- `p` ngày: `text-sm text-slate-500 dark:text-slate-400`\n- `a`: `mt-2 inline-flex font-semibold text-primary-700 hover:underline dark:text-primary-300`',
      css: TW,
      mau: ma`
        <!doctype html>
        <html lang="vi" class="dark">
        <body>
          <article>
            <h2>Lịch tiếp công dân</h2>
            <p>Ngày 05/12/2026</p>
            <a href="#chi-tiet">Xem chi tiết</a>
          </article>
        </body>
        </html>
      `,
      giai: ma`
        <!doctype html>
        <html lang="vi" class="dark">
        <body>
          <article class="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
            <h2 class="text-lg font-bold text-slate-800 dark:text-slate-100">Lịch tiếp công dân</h2>
            <p class="text-sm text-slate-500 dark:text-slate-400">Ngày 05/12/2026</p>
            <a class="mt-2 inline-flex font-semibold text-primary-700 hover:underline dark:text-primary-300" href="#chi-tiet">Xem chi tiết</a>
          </article>
        </body>
        </html>
      `,
      giai_thich: 'Mỗi màu đi thành **cặp**: bản sáng và bản `dark:`. Xoá `class="dark"` để thấy bản sáng. Đếm số lớp `dark:` trong dự án (`grep -rhoE \'\\bdark:[a-z]\' src --include=*.tsx | wc -l`): lúc viết bài là hơn một nghìn bảy trăm chỗ, mỗi chỗ là một cặp màu ai đó đã phải chọn và đo.',
      goi_y: ['Sáng và tối nằm chung một chuỗi: `bg-white dark:bg-slate-900`.', 'Nhớ cả viền: `border border-slate-200 dark:border-slate-700`.', 'Chữ xanh trên nền tối phải sáng hơn: `dark:text-primary-300`.'],
      kiem: [{ kieu: 'article', prop: 'background-color', la: '#0f172a' }, { kieu: 'article', prop: 'border-top-color', la: '#334155' }, { kieu: 'article', prop: 'border-top-width', la: '1px', ten: 'article có lớp border (viền 1px)' }, { kieu: 'article', prop: 'border-top-left-radius', la: '1rem' }, { kieu: 'h2', prop: 'color', la: '#f1f5f9' }, { kieu: 'h2', prop: 'font-weight', la: '700' }, { kieu: 'article p', prop: 'color', la: '#94a3b8' }, { kieu: 'article p', prop: 'font-size', la: '.875rem' }, { kieu: 'article a', prop: 'color', la: '#6ee7b7' }, { co: 'article.bg-white', ten: 'Có bản sáng: bg-white' }, { co: 'h2.text-slate-800', ten: 'Có bản sáng: text-slate-800' }, { co: 'a.text-primary-700', ten: 'Có bản sáng: text-primary-700' }] },
    { k: 'thu', id: '25t3', loai: 'html',
      de: 'Dựng bước “Chọn nhóm” như `CategorySelect.tsx`, **điện thoại trước**:\n\n- khung lưới: `div` với `grid grid-cols-1 gap-3 sm:grid-cols-2`\n- mỗi ô là một `label`: `flex min-h-[56px] items-center gap-3 rounded-xl border-2 border-slate-300 px-4`\n- ô tròn trong mỗi label: `input type="radio" name="nhom"` với lớp `h-5 w-5 shrink-0`\n- bốn nhóm: `to_giac`, `khieu_nai`, `phan_anh`, `de_xuat`',
      css: TW,
      mau: ma`
        <div>
          <label><input type="radio" name="nhom" value="to_giac"> Tố giác tội phạm</label>
        </div>
      `,
      giai: ma`
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label class="flex min-h-[56px] items-center gap-3 rounded-xl border-2 border-slate-300 px-4">
            <input class="h-5 w-5 shrink-0" type="radio" name="nhom" value="to_giac"> Tố giác tội phạm
          </label>
          <label class="flex min-h-[56px] items-center gap-3 rounded-xl border-2 border-slate-300 px-4">
            <input class="h-5 w-5 shrink-0" type="radio" name="nhom" value="khieu_nai"> Khiếu nại
          </label>
          <label class="flex min-h-[56px] items-center gap-3 rounded-xl border-2 border-slate-300 px-4">
            <input class="h-5 w-5 shrink-0" type="radio" name="nhom" value="phan_anh"> Phản ánh
          </label>
          <label class="flex min-h-[56px] items-center gap-3 rounded-xl border-2 border-slate-300 px-4">
            <input class="h-5 w-5 shrink-0" type="radio" name="nhom" value="de_xuat"> Đề xuất
          </label>
        </div>
      `,
      giai_thich: 'Chuỗi lớp của bốn label giống hệt nhau. Trong React, bốn ô này sinh ra từ **một** vòng lặp qua danh sách nhóm ([[49]]), nên chuỗi lớp chỉ viết một lần. Viết HTML tay như hôm nay thì phải chép bốn lần: chính là lý do Tailwind hợp với React hơn với HTML thuần.',
      goi_y: ['Hai cột từ 640 px: `sm:grid-cols-2`; dưới 640 px là `grid-cols-1`.', 'Viết xong một label, chép ra ba label còn lại rồi đổi value và chữ.', 'Bộ chấm đọc lớp `sm:grid-cols-2` bằng bộ chọn có dấu `\\:`; bạn cứ viết `sm:grid-cols-2` bình thường.'],
      kiem: [{ kieu: 'div.grid', prop: 'display', la: 'grid' }, { kieu: 'div.grid', prop: 'row-gap', la: '.75rem' }, { co: 'div.grid.grid-cols-1.sm\\:grid-cols-2', ten: 'Khung lưới có grid-cols-1 và sm:grid-cols-2' }, { co: 'div.grid > label', it_nhat: 4 }, { kieu: 'label', prop: 'display', la: 'flex' }, { kieu: 'label', prop: 'min-height', la: '56px' }, { kieu: 'label', prop: 'border-top-width', la: '2px', ten: 'label có border-2' }, { kieu: 'label', prop: 'border-top-color', la: '#cbd5e1' }, { kieu: 'label input', prop: 'flex-shrink', la: '0' }, { co: 'input[type="radio"][name="nhom"][value="de_xuat"]' }] },
    { k: 'may', tieu: 'Đọc Tailwind trong dự án thật', buoc: [
      'Mở `src/components/common/Button.tsx`. Với biến thể `primary` cỡ `md`, viết ra giấy toàn bộ CSS mà nút nhận được (bảng ở phần Học giúp bạn).',
      'Mở `tailwind.config.js`. Tìm màu `primary-600`, `primary-700`. Kiểm lại nhận xét “700 sáng hơn 600” bằng mắt (ô màu trong VS Code) và bằng bảng chọn màu của DevTools.',
      'Chạy `npm run build`, rồi `ls -la dist/assets/*.css`. Ghi kích thước. Mở tệp CSS đó, tìm `min-h-\\[44px\\]`: Tailwind đã sinh ra quy tắc nào?',
      'Thử ghép lớp động: tạo tệp nháp `src/Nhap.tsx` có `const mau = \'red\';` và một thẻ `<div className={\'bg-\' + mau + \'-600\'} />`. Build lại, tìm `bg-red-600` trong tệp CSS. Có không? Xoá tệp nháp, **không commit**.'
    ] },
    { k: 'tu-luan', id: '25-cn', de: 'Một đồng nghiệp viết `<Button size="md" className="px-8 bg-red-600">Xoá dữ liệu</Button>` để có nút xoá rộng hơn, màu đỏ. Trên máy họ trông đúng. Hãy giải thích: (1) vì sao kết quả này không chắc chắn (gợi ý: `cn()`, thứ tự trong tệp CSS sinh ra); (2) cách làm đúng theo lối của `Button.tsx`; (3) một nút xoá dữ liệu của người dân còn cần gì ngoài màu đỏ.',
      goi_y: 'Đáp: (1) cn() chỉ nối chuỗi, không gỡ lớp trùng; nút có cả px-4 và px-8, cả bg-primary-600 và bg-red-600; lớp nào thắng do thứ tự quy tắc trong CSS Tailwind sinh ra, không do thứ tự trong className; đổi phiên bản Tailwind hay thêm lớp ở chỗ khác là có thể đổi kết quả. (2) Dùng biến thể có sẵn variant="danger" (bg-red-600 … trong VARIANTS) và thêm cỡ mới vào SIZES nếu cần, hoặc dùng thư viện gộp lớp (tailwind-merge) nếu dự án quyết định; không đè từ ngoài. (3) Chữ rõ việc gì sẽ xảy ra, hộp xác nhận xây trong trang, không chỉ dựa vào màu (ngày 22), tương phản đủ (trắng trên red-600 là 4,83:1, vừa đạt), trạng thái disabled khi đang xử lý, và quan trọng nhất: máy chủ kiểm quyền và ghi nhật ký (ngày 84), vì nút chỉ là giao diện.' }
  ],
  kiem: [
    { id: '25a', hoi: '`px-4 py-2.5` tương đương CSS nào?', chon: ['`padding: 4px 2.5px`', '`margin: 1rem .625rem`', '`padding: .625rem 1rem` (trên dưới .625rem, trái phải 1rem)', '`padding: 4rem 2.5rem`'], dung: 2, giai: 'Thang khoảng cách của Tailwind: 1 = 0,25rem. px = trái phải, py = trên dưới.' },
    { id: '25b', hoi: 'Ghép tên lớp kiểu `text-${mau}-700`, với `mau` là `"red"`. Chuyện gì xảy ra?', chon: ['Tailwind không thấy chuỗi `text-red-700` nguyên vẹn trong mã nguồn nên không sinh lớp đó; chữ mất màu mà không báo lỗi', 'Chạy bình thường', 'Tailwind báo lỗi khi build', 'Trình duyệt tự tạo lớp'], dung: 0, giai: 'Dùng bảng tra ghi đủ chuỗi, như VARIANTS trong Button.tsx.' },
    { id: '25c', hoi: '`sm:grid-cols-2` nghĩa là gì?', chon: ['Chỉ hai cột trên điện thoại', 'Hai cột khi màn hình nhỏ hơn 640 px', 'Hai cột trên **mọi** màn hình', 'Hai cột khi màn hình rộng **từ** 640 px trở lên'], dung: 3, giai: 'Tiền tố màn hình của Tailwind là min-width: điện thoại trước.' },
    { id: '25d', hoi: 'Hai lớp `px-4` và `px-6` cùng nằm trên một nút. Cái nào thắng?', chon: ['Cái viết sau trong class', 'Cái có quy tắc đứng sau trong tệp CSS Tailwind sinh ra; thứ tự trong class không có ý nghĩa', 'Cái viết trước trong class', 'Trình duyệt lấy trung bình'], dung: 1, giai: 'Vì vậy đừng để hai lớp cùng thuộc tính giành nhau; cn() của dự án không gỡ trùng.' },
    { id: '25e', hoi: '`dark:bg-slate-900` có tác dụng khi nào trong dự án?', chon: ['Khi hệ điều hành ở chế độ tối', 'Khi là ban đêm', 'Luôn luôn', 'Khi thẻ `html` có class `dark` (darkMode: \'class\'), do người dùng bấm chọn'], dung: 3, giai: 'Header.tsx gắn class, theme-init.js gắn sớm trước khi vẽ.' },
    { id: '25f', hoi: 'Vì sao tệp CSS sau khi build chỉ khoảng một trăm KB dù Tailwind có hàng chục nghìn lớp?', chon: ['Vì trình duyệt nén lại', 'Vì Tailwind chỉ sinh lớp nào xuất hiện trong các tệp ở `content`', 'Vì dự án ít trang', 'Vì dùng CDN'], dung: 1, giai: 'Tailwind đọc chữ trong index.html và src/**/*.{ts,tsx}.' },
    { id: '25g', hoi: '`@apply` trong `globals.css` dùng để làm gì?', chon: ['Gom một chuỗi lớp Tailwind hay lặp thành một tên lớp riêng, như `.container-page`, `.glass`', 'Chạy JavaScript trong CSS', 'Nạp phông', 'Bật chế độ tối'], dung: 0, giai: '@layer components đặt các lớp đó đúng tầng để lớp tiện ích vẫn đè lên được.' },
    { id: '25h', hoi: 'Trong `tailwind.config.js` của dự án, `primary-600` là `#1B5E20`, `primary-700` là `#047857`. Bài học rút ra?', chon: ['Cấu hình bị lỗi, phải sửa ngay', 'Số càng to càng đậm, luôn luôn', 'Đọc giá trị thật thay vì đoán theo số: ở đây 700 sáng hơn 600, nên hover:bg-primary-700 làm nút sáng lên', 'Không dùng được primary-700'], dung: 2, giai: 'Thang màu tự định nghĩa có thể không theo quy ước. Muốn đổi thì là một quyết định thiết kế, làm trong phiên riêng.' }
  ],
  them: [
    { k: 'thu', id: '25u', loai: 'js', cao: true,
      de: 'Thử thách: viết hàm `lopNut(bienThe, co, them)` trả về chuỗi lớp cho một nút, theo lối **bảng tra** của `Button.tsx`:\n\n- Phần chung luôn có: `inline-flex min-h-[44px] items-center justify-center rounded-xl font-semibold`.\n- Bảng `BIEN_THE`: `chinh` → `bg-primary-600 text-white hover:bg-primary-700`; `vien` → `border border-primary-600 text-primary-700`; `nguy_hiem` → `bg-red-600 text-white hover:bg-red-700`.\n- Bảng `CO`: `nho` → `px-3 py-1.5 text-sm`; `vua` → `px-4 py-2.5 text-sm`; `to` → `px-6 py-3 text-base`.\n- Biến thể hay cỡ **lạ** (không có trong bảng) → dùng `chinh` và `vua` (allow-list: chỉ nhận cái đã liệt kê, luật 5).\n- `them` (chuỗi, có thể bỏ trống) nối vào cuối nếu có.\n- Nối bằng **một** dấu cách, thứ tự: chung, biến thể, cỡ, them. **Không** ghép tên lớp bằng `${…}`.',
      mau: ma`
        function lopNut(bienThe, co, them) {
          return '';
        }
        console.log(lopNut('vien', 'to'));
      `,
      giai: ma`
        const CHUNG = 'inline-flex min-h-[44px] items-center justify-center rounded-xl font-semibold';
        const BIEN_THE = {
          chinh: 'bg-primary-600 text-white hover:bg-primary-700',
          vien: 'border border-primary-600 text-primary-700',
          nguy_hiem: 'bg-red-600 text-white hover:bg-red-700',
        };
        const CO = {
          nho: 'px-3 py-1.5 text-sm',
          vua: 'px-4 py-2.5 text-sm',
          to: 'px-6 py-3 text-base',
        };

        function lopNut(bienThe, co, them) {
          const bt = Object.prototype.hasOwnProperty.call(BIEN_THE, bienThe) ? BIEN_THE[bienThe] : BIEN_THE.chinh;
          const c = Object.prototype.hasOwnProperty.call(CO, co) ? CO[co] : CO.vua;
          return [CHUNG, bt, c, them].filter(Boolean).join(' ');
        }

        console.log(lopNut('vien', 'to'));
      `,
      giai_thich: '`Object.prototype.hasOwnProperty.call` thay vì `BIEN_THE[bienThe] || …` để chắc chỉ nhận đúng khoá trong bảng: `lopNut(\'toString\')` sẽ không vô tình lấy về một hàm có sẵn của mọi đối tượng ([[33]] nói thêm về chuyện này). Bảng tra vừa giữ cho Tailwind thấy đủ tên lớp, vừa là allow-list.',
      goi_y: ['Hai bảng là hai đối tượng: `const CO = { nho: \'px-3 py-1.5 text-sm\', … };`.', 'Chọn giá trị: có trong bảng thì lấy, không thì lấy mặc định.', 'Nối: `[CHUNG, bt, c, them].filter(Boolean).join(\' \')` bỏ được `them` rỗng hay undefined.'],
      kiem: [
        { goi: 'lopNut', vao: ['vien', 'to'], ra: 'inline-flex min-h-[44px] items-center justify-center rounded-xl font-semibold border border-primary-600 text-primary-700 px-6 py-3 text-base' },
        { goi: 'lopNut', vao: ['nguy_hiem', 'nho', 'w-full'], ra: 'inline-flex min-h-[44px] items-center justify-center rounded-xl font-semibold bg-red-600 text-white hover:bg-red-700 px-3 py-1.5 text-sm w-full' },
        { goi: 'lopNut', vao: ['tim', 'khong-lo'], ra: 'inline-flex min-h-[44px] items-center justify-center rounded-xl font-semibold bg-primary-600 text-white hover:bg-primary-700 px-4 py-2.5 text-sm' },
        { goi: 'lopNut', vao: ['toString'], ra: 'inline-flex min-h-[44px] items-center justify-center rounded-xl font-semibold bg-primary-600 text-white hover:bg-primary-700 px-4 py-2.5 text-sm', bao: 'Khoá lạ như "toString" cũng phải rơi về mặc định.' },
        { ma_khong: '${', bao: 'Không ghép tên lớp bằng ${…}: Tailwind không đọc được.' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'Tailwind CSS 3: tài liệu chính thức', url: 'https://v3.tailwindcss.com/docs/utility-first', loai: 'doc' },
      { ten: 'Tailwind: vì sao không ghép tên lớp động', url: 'https://v3.tailwindcss.com/docs/content-configuration#dynamic-class-names', loai: 'doc' },
      { ten: 'Tailwind: dark mode', url: 'https://v3.tailwindcss.com/docs/dark-mode', loai: 'doc' },
      { ten: 'Tailwind CSS IntelliSense cho VS Code', url: 'https://marketplace.visualstudio.com/items?itemName=bradlc.vscode-tailwindcss', loai: 'cong-cu' },
      { ten: 'Tìm video: “Tailwind CSS crash course”', url: 'https://www.youtube.com/results?search_query=tailwind+css+crash+course', loai: 'video' }
    ] }
  ]
};
