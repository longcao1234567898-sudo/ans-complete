'use strict';
const { ma } = require('../../cong-cu');

module.exports = {
  n: 24,
  muc_tieu: [
    'Chọn đúng đơn vị: rem cho chữ và khoảng cách, px cho viền, %, vw, ch, clamp() cho thứ co giãn',
    'Viết CSS “điện thoại trước”, rồi mở rộng bằng media query cho màn to',
    'Tôn trọng cài đặt của người dùng: cỡ chữ, giảm chuyển động, sáng hay tối',
    'Làm chế độ tối bằng biến màu, và đo lại tương phản trên nền tối'
  ],
  hoc: [
    { k: 'p', t: 'Trang gửi tố giác được mở trên đủ loại máy: điện thoại 360 px của bà con, máy tính bảng ở trụ sở, màn hình rộng của cán bộ. Người dùng còn tự chỉnh: phóng chữ to, bật “giảm chuyển động”, bật chế độ tối. Hôm nay là cách để **một** trang chạy tốt trên tất cả những thứ đó.' },

    { k: 'h', t: 'Đơn vị' },
    { k: 'bang', dau: ['Đơn vị', 'Tính theo', 'Dùng cho'],
      dong: [
        ['`px`', 'Điểm ảnh CSS (cố định)', 'Viền, bóng, những thứ không nên to theo chữ'],
        ['`rem`', 'Cỡ chữ của phần tử gốc `html` (mặc định 16 px)', '**Chữ, khoảng cách, kích thước nút**'],
        ['`em`', 'Cỡ chữ của chính phần tử', 'Khoảng cách gắn với chữ, như `padding-top: 0.15em` ở [[22]]'],
        ['`%`', 'Kích thước của cha', '`width: 100%`'],
        ['`vw`, `vh`', '1% bề rộng, chiều cao màn hình', 'Khối toàn màn hình (cẩn thận, xem dưới)'],
        ['`ch`', 'Bề rộng chữ số 0', '`max-width: 65ch`: dòng chữ không quá dài, dễ đọc']
      ] },
    { k: 'du-an', t: 'Chế độ **chữ lớn** của dự án là một dòng trong `globals.css`: `html.chu-lon { font-size: 125%; }`. Chú thích giải thích: “Vì gần như toàn bộ giao diện dùng đơn vị rem … đổi một dòng font-size ở `<html>` là mọi thứ to lên theo tỉ lệ — chữ, khoảng cách, nút bấm — mà không phải sửa từng thành phần. **Đây là lý do dùng rem thay vì px ngay từ đầu.**” Nút bật nằm ở đầu trang; `App.tsx` là **một chỗ duy nhất** gắn class lên `html`, vì nút có hai bản (đầu trang và menu điện thoại), mỗi nơi tự gắn thì “class bị ghi đè lộn xộn”.' },
    { k: 'canh', t: 'Đừng đặt `html { font-size: 16px; }` hay `62.5%` “cho dễ tính”. Người mắt kém đã chỉnh cỡ chữ mặc định của trình duyệt lên 20 px; dòng đó **xoá mất** lựa chọn của họ. Để cỡ gốc như trình duyệt đưa, dùng rem cho phần còn lại.' },
    { k: 'p', t: '**Ba hàm hay dùng**: `min(a, b)` lấy cái nhỏ, `max(a, b)` lấy cái to, `clamp(nhỏ nhất, mong muốn, to nhất)` kẹp giữa. Ví dụ `font-size: clamp(1.5rem, 1rem + 2vw, 2.25rem)` cho tiêu đề to dần theo màn hình nhưng không bao giờ bé hơn 24 px hay to hơn 36 px. Khung trò chuyện của trợ lý (`ChatWidget.tsx`) dùng `min(75vh, calc(100vh - 10.5rem - var(--tab-bar-h)))` để không bao giờ cao quá màn hình và không chui xuống dưới thanh điều hướng ([[23]]).' },
    { k: 'meo', t: '`100vh` trên điện thoại thường **cao hơn** phần nhìn thấy, vì thanh địa chỉ co giãn khi cuộn. Đơn vị mới `dvh` (động), `svh` (nhỏ nhất) tính đúng phần nhìn thấy; trình duyệt cũ không hiểu thì viết `vh` trước làm dự phòng: `height: 100vh; height: 100dvh;`.' },

    { k: 'h', t: 'Media query: điện thoại trước' },
    { k: 'ma', ngon: 'css', t: ma`
      /* 1. Viết cho điện thoại: một cột */
      .luoi { display: grid; gap: 12px; }

      /* 2. Màn từ 640px trở lên: hai cột */
      @media (min-width: 640px) {
        .luoi { grid-template-columns: repeat(2, 1fr); }
      }
    ` },
    { k: 'p', t: '**Điện thoại trước** (mobile-first): quy tắc thường là bản cho màn nhỏ; từng khối `@media (min-width: …)` **thêm** cho màn to hơn. Viết ngược lại (máy tính trước rồi gỡ dần cho điện thoại) thường để sót những thứ chỉ hợp màn to. Tailwind theo đúng lối này: tiền tố `sm:` nghĩa là “từ 640 px trở lên”, `md:` từ 768, `lg:` từ 1024. `CategorySelect.tsx` viết “grid gap-3 sm:grid-cols-2”: chính đoạn CSS ở trên.' },
    { k: 'du-an', t: 'Thanh điều hướng dưới chỉ có trên điện thoại: lớp `md:hidden` (ẩn từ 768 px). Nhưng nó còn đặt biến `--tab-bar-h` bằng JavaScript ([[23]]), và JavaScript cũng phải biết “đang là điện thoại”: `window.matchMedia(\'(max-width: 767px)\')`. 767 và 768 phải khớp nhau: lệch một điểm ảnh là có một bề rộng mà thanh đã ẩn nhưng nút SOS vẫn nhô lên chừa chỗ cho nó. Ranh giới khai báo ở hai nơi là chỗ hay sinh lỗi; khi sửa một nơi, tìm nơi kia.' },

    { k: 'h', t: 'Cài đặt của người dùng' },
    { k: 'bang', dau: ['Media query', 'Nghĩa', 'Dự án làm gì'],
      dong: [
        ['`(prefers-reduced-motion: reduce)`', 'Người dùng bật “giảm chuyển động” (dễ chóng mặt, động kinh)', '`globals.css` tắt gần hết hiệu ứng: hai khối, có `!important` ([[22]])'],
        ['`(prefers-color-scheme: dark)`', 'Hệ điều hành đang ở chế độ tối', 'Không dùng: dự án để người dùng **tự bấm** chọn, mặc định sáng'],
        ['`(hover: hover)`, `(pointer: coarse)`', 'Có chuột hay chỉ có ngón tay', 'Hiệu ứng `:hover` chỉ là trang trí, không giấu chức năng sau hover'],
        ['`(min-width: …)`', 'Bề rộng màn hình', 'Các tiền tố `sm:`, `md:`, `lg:` của Tailwind']
      ] },

    { k: 'h', t: 'Chế độ tối' },
    { k: 'p', t: 'Cách gọn nhất: khai báo màu thành **biến** (gọi là “token”), rồi đổi giá trị biến khi tối. Cả trang chỉ dùng `var(--chu)`, `var(--nen)`, không ai viết thẳng mã màu.' },
    { k: 'ma', ngon: 'css', t: ma`
      :root {
        --nen: #f8fafc;  --chu: #1e293b;  --phu: #64748b;  --nhan: #1b5e20;
      }
      .dark {
        --nen: #020617;  --chu: #f1f5f9;  --phu: #94a3b8;  --nhan: #34d399;
      }
      body { background: var(--nen); color: var(--chu); }
    ` },
    { k: 'p', t: 'Màu nào đạt hay không **tuỳ nền**. Ở [[22]], `#94a3b8` trên trắng chỉ 2,56:1 (trượt); trên `#020617` nó đạt 7,87:1. Ngược lại `#64748b` đạt trên trắng (4,76) nhưng trượt trên nền tối (4,24); xanh `#1b5e20` trên nền tối chỉ còn 2,56:1. Vì thế chế độ tối không phải “đảo màu” mà là **một bảng màu thứ hai**, đo lại từng cặp. Trong dự án, đó là các cặp như `text-primary-700 dark:text-primary-300`.' },
    { k: 'du-an', t: 'Dự án làm chế độ tối theo **class** (`darkMode: \'class\'` trong `tailwind.config.js`): nút ở đầu trang lưu lựa chọn vào `localStorage` khoá `htans_theme`, `Header.tsx` gắn class `dark` lên `html`. Vấn đề: React chạy **sau** khi trang đã vẽ, nên người chọn tối sẽ thấy loé trắng một cái. Cách chữa là `public/theme-init.js`: nạp đồng bộ trong `<head>`, chạy xong mới vẽ; là tệp riêng vì CSP cấm script viết thẳng ([[20]]); bọc `try/catch` vì `localStorage` có thể bị chặn ở chế độ riêng tư: lỗi thì “bỏ qua, dùng chế độ sáng”, không làm hỏng trang.' },
    { k: 'meo', t: 'Thử mọi thứ này không cần đổi cài đặt máy: DevTools → menu ⋮ → More tools → **Rendering** → “Emulate CSS media feature prefers-color-scheme” và “prefers-reduced-motion”.' }
  ],
  lam: [
    { k: 'thu', id: '24t', loai: 'html',
      de: 'Viết **điện thoại trước** cho trang chọn nhóm:\n\n1. `.luoi`: `display: grid`, `gap: 12px` (một cột: không cần khai báo cột).\n2. Một khối `@media (min-width: 640px)` trong đó `.luoi { grid-template-columns: repeat(2, 1fr); }`.\n3. `.thanh-duoi` (thanh điều hướng dưới): `display: flex`.\n4. Một khối `@media (min-width: 768px)` trong đó `.thanh-duoi { display: none; }` (giống `md:hidden`).\n5. `.anh-minh-hoa`: `max-width: 100%`, `height: auto` để ảnh không bao giờ tràn khung.\n\nKéo rộng hẹp **cửa sổ trình duyệt** (không phải khung xem) để thấy số cột đổi: media query đo bề rộng của cả cửa sổ.',
      html: ma`
        <img class="anh-minh-hoa" src="hinh/khu-pho.svg" alt="Biển tên khu phố 3" width="640" height="360">
        <div class="luoi">
          <label class="o"><input type="radio" name="nhom" value="to_giac"> Tố giác tội phạm</label>
          <label class="o"><input type="radio" name="nhom" value="khieu_nai"> Khiếu nại</label>
          <label class="o"><input type="radio" name="nhom" value="phan_anh"> Phản ánh</label>
          <label class="o"><input type="radio" name="nhom" value="de_xuat"> Đề xuất</label>
        </div>
        <nav class="thanh-duoi" aria-label="Điều hướng nhanh">
          <a href="/">Trang chủ</a> <a href="/gui-y-kien">Gửi</a> <a href="/tra-cuu">Tra cứu</a>
        </nav>
      `,
      mau: ma`
        .luoi {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
        }
      `,
      giai: ma`
        .anh-minh-hoa {
          max-width: 100%;
          height: auto;
        }
        .luoi {
          display: grid;
          gap: 12px;
        }
        .o {
          display: flex;
          align-items: center;
          gap: 12px;
          min-height: 56px;
          padding: 0 16px;
          border: 2px solid #cbd5e1;
          border-radius: 12px;
        }
        .thanh-duoi {
          display: flex;
          justify-content: space-around;
          padding: 12px 0;
          border-top: 1px solid #e2e8f0;
        }
        @media (min-width: 640px) {
          .luoi { grid-template-columns: repeat(2, 1fr); }
        }
        @media (min-width: 768px) {
          .thanh-duoi { display: none; }
        }
      `,
      giai_thich: 'Mã mẫu viết hai cột cho **mọi** màn hình: trên điện thoại 360 px, mỗi ô chỉ còn khoảng 160 px, chữ “Tố giác tội phạm” phải xuống dòng ba lần. Điện thoại trước nghĩa là bản mặc định luôn là bản chật nhất.',
      goi_y: ['Khối media: `@media (min-width: 640px) { .luoi { grid-template-columns: repeat(2, 1fr); } }`.', 'Quy tắc gốc của `.luoi` **không** khai báo cột: lưới mặc định có một cột.', 'Ẩn thanh dưới trên màn to: `@media (min-width: 768px) { .thanh-duoi { display: none; } }`.'],
      kiem: [{ kieu: '.luoi', prop: 'display', la: 'grid' }, { kieu: '.luoi', prop: 'row-gap', la: '12px' }, { ma_co: '(min-width: 640px)' }, { media: '.luoi', prop: 'grid-template-columns', la: 'repeat(2, 1fr)' }, { ma_co: '(min-width: 768px)' }, { media: '.thanh-duoi', prop: 'display', la: 'none' }, { kieu: '.anh-minh-hoa', prop: 'max-width', la: '100%' }, { ma_co: 'height: auto', ten: '.anh-minh-hoa có height: auto' }] },
    { k: 'thu', id: '24t2', loai: 'html',
      de: 'HTML đã gắn `class="dark"` lên thẻ `html`. Làm chế độ tối bằng **biến màu**:\n\n1. `:root`: `--nen: #f8fafc; --chu: #1e293b; --phu: #64748b; --vien: #e2e8f0; --nhan: #1b5e20;`.\n2. `.dark`: `--nen: #020617; --chu: #f1f5f9; --phu: #94a3b8; --vien: #334155; --nhan: #34d399;`.\n3. `body`: nền `var(--nen)`, chữ `var(--chu)`.\n4. `.the`: viền `1px solid var(--vien)`, đệm `16px`, bo góc `16px`.\n5. `.ngay`: màu `var(--phu)`. `a`: màu `var(--nhan)`.\n\nKhông viết thẳng mã màu nào ngoài hai khối biến.',
      html: ma`
        <!doctype html>
        <html lang="vi" class="dark">
        <body>
          <article class="the">
            <h2>Lịch tiếp công dân</h2>
            <p class="ngay">Ngày 05/12/2026</p>
            <p>Sáng thứ Ba hằng tuần, tại trụ sở công an phường.</p>
            <a href="#chi-tiet">Xem chi tiết</a>
          </article>
        </body>
        </html>
      `,
      mau: ma`
        body {
          background: #ffffff;
          color: #1e293b;
        }
        .ngay { color: #64748b; }
        a { color: #1b5e20; }
      `,
      giai: ma`
        :root {
          --nen: #f8fafc;
          --chu: #1e293b;
          --phu: #64748b;
          --vien: #e2e8f0;
          --nhan: #1b5e20;
        }
        .dark {
          --nen: #020617;
          --chu: #f1f5f9;
          --phu: #94a3b8;
          --vien: #334155;
          --nhan: #34d399;
        }
        body {
          background: var(--nen);
          color: var(--chu);
          padding: 16px;
        }
        .the {
          border: 1px solid var(--vien);
          padding: 16px;
          border-radius: 16px;
        }
        .ngay { color: var(--phu); }
        a { color: var(--nhan); font-weight: 700; }
      `,
      giai_thich: 'Xoá `class="dark"` khỏi HTML trong đầu: mọi màu tự về bản sáng, không phải sửa một quy tắc nào khác. Đó là lý do dùng biến. Đo thử bằng DevTools: `#94a3b8` trên `#020617` là 7,87:1, `#34d399` là 10,49:1; còn xanh `#1b5e20` của bản sáng đặt lên nền tối chỉ 2,56:1.',
      goi_y: ['Khối tối chỉ đổi giá trị biến: `.dark { --nen: #020617; … }`.', 'Dùng biến: `background: var(--nen);`.', 'Trong khung xem, `:root` được đổi ngầm thành gốc của khung; bạn cứ viết `:root` như trang thật.'],
      kiem: [{ kieu: 'body', prop: 'background-color', la: '#020617' }, { kieu: 'body', prop: 'color', la: '#f1f5f9' }, { kieu: '.ngay', prop: 'color', la: '#94a3b8' }, { kieu: 'a', prop: 'color', la: '#34d399' }, { kieu: '.the', prop: 'border-top-color', la: '#334155' }, { kieu: '.the', prop: 'border-top-left-radius', la: '16px' }, { ma_co: 'var(--nen)' }, { ma_co: 'var(--phu)' }, { ma_co: '--nen: #f8fafc', ten: 'Có bản sáng: --nen: #f8fafc trong :root' }, { ma_khong: 'color: #94a3b8', bao: 'Không viết thẳng mã màu vào quy tắc: dùng var(--phu).' }] },
    { k: 'thu', id: '24t3', loai: 'html',
      de: 'Tôn trọng cài đặt của người dùng:\n\n1. `html.chu-lon { font-size: 125%; }` (HTML đã bật chữ lớn).\n2. `.khung`: bề rộng tối đa `40rem`, đệm trái phải `max(16px, 5vw)`.\n3. `.tieu-de`: `font-size: clamp(1.5rem, 1rem + 2vw, 2.25rem)`, `line-height: 1.45`.\n4. `.doan`: bề rộng tối đa `65ch`.\n5. `.chuong` (biểu tượng chuông) đang rung mãi trong mã mẫu: thêm khối `@media (prefers-reduced-motion: reduce)` đặt `.chuong { animation: none; }`.',
      html: ma`
        <!doctype html>
        <html lang="vi" class="chu-lon">
        <body>
          <main class="khung">
            <h1 class="tieu-de"><span class="chuong" aria-hidden="true">🔔</span> Cán bộ đã trả lời ý kiến của bà con</h1>
            <p class="doan">Bà con vào mục Tra cứu, nhập mã tra cứu để đọc câu trả lời. Mã gồm sáu ký tự, ghi trên phiếu tiếp nhận.</p>
          </main>
        </body>
        </html>
      `,
      mau: ma`
        @keyframes rung {
          0%, 100% { transform: rotate(0); }
          50% { transform: rotate(-15deg); }
        }
        .chuong {
          display: inline-block;
          animation: rung 0.6s ease-in-out infinite;
        }
      `,
      giai: ma`
        html.chu-lon { font-size: 125%; }
        .khung {
          max-width: 40rem;
          padding-left: max(16px, 5vw);
          padding-right: max(16px, 5vw);
        }
        .tieu-de {
          font-size: clamp(1.5rem, 1rem + 2vw, 2.25rem);
          line-height: 1.45;
        }
        .doan { max-width: 65ch; }
        @keyframes rung {
          0%, 100% { transform: rotate(0); }
          50% { transform: rotate(-15deg); }
        }
        .chuong {
          display: inline-block;
          animation: rung 0.6s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .chuong { animation: none; }
        }
      `,
      giai_thich: 'Bật thử trong DevTools → Rendering → prefers-reduced-motion: reduce: chuông đứng yên. Một lưu ý về khung xem: `rem` luôn tính theo thẻ `html` của **trang học**, không theo thẻ html trong khung, nên chữ trong khung không to lên theo `chu-lon`. Trên trang thật thì có, và đó chính là chế độ chữ lớn của dự án.',
      goi_y: ['Đệm hai bên: `padding-left: max(16px, 5vw); padding-right: max(16px, 5vw);` (hoặc `padding-inline`).', '`clamp(1.5rem, 1rem + 2vw, 2.25rem)` viết y như đề, có dấu cách quanh dấu +.', 'Khối media: `@media (prefers-reduced-motion: reduce) { .chuong { animation: none; } }`.'],
      kiem: [{ kieu: 'html', prop: 'font-size', la: '20px', ten: 'html.chu-lon có font-size: 125% (20px trong khung)' }, { kieu: '.khung', prop: 'max-width', la: '40rem' }, { ma_co: 'max(16px, 5vw)' }, { ma_co: 'clamp(1.5rem, 1rem + 2vw, 2.25rem)', ten: 'Tiêu đề dùng clamp(1.5rem, 1rem + 2vw, 2.25rem)' }, { ma_co: 'max-width: 65ch', ten: '.doan có max-width: 65ch' }, { ma_co: 'prefers-reduced-motion: reduce' }, { media: '.chuong', prop: 'animation-name', la: 'none' }] },
    { k: 'may', tieu: 'Thử trang dự án ở mọi cỡ, mọi chế độ', buoc: [
      'Chạy giao diện dự án (`npm run dev`), mở trang Gửi ý kiến. DevTools → chế độ điện thoại → thử 320, 360, 768, 1280 px. Ở mỗi cỡ, trang có thanh cuộn ngang không? (Gõ vào Console: `document.documentElement.scrollWidth > innerWidth`.)',
      'Bấm nút chữ lớn ở đầu trang. Tìm một thứ **không** to lên theo (gợi ý: những chỗ viết `text-[11px]` hay `px` cố định: `grep -rn "text-\\[1[0-2]px\\]" src | wc -l`). Ghi lại, đừng sửa ngay.',
      'Rendering → prefers-color-scheme: dark. Trang có tự tối không? Vì sao không? (Gợi ý: đọc `theme-init.js` và `Header.tsx`.) Bấm nút chế độ tối rồi tải lại trang: có loé trắng không?',
      'Rendering → prefers-reduced-motion: reduce. Đi qua trang chủ: hiệu ứng nào vẫn còn chạy?',
      'Thử phóng to trình duyệt 200% (Ctrl +) ở bề rộng 1280: tiêu chuẩn WCAG đòi nội dung vẫn đọc được, không phải cuộn ngang.'
    ] },
    { k: 'tu-luan', id: '24-toi', de: 'Dự án chọn chế độ tối **do người dùng bấm**, mặc định sáng, thay vì tự theo cài đặt hệ điều hành (`prefers-color-scheme`). Nêu một lợi ích và một bất lợi của mỗi cách. Nếu đổi sang tự theo hệ điều hành, những tệp nào phải sửa, và làm sao giữ được việc “không loé trắng khi tải”?',
      goi_y: 'Đáp: Theo hệ điều hành: lợi là người đã bật tối toàn máy không phải bấm thêm; bất lợi là người dùng không chủ động, nhiều người lớn tuổi không biết vì sao trang tối. Do người dùng bấm: lợi là dễ đoán, nhất quán với hình hướng dẫn, ảnh chụp màn hình; bất lợi là người cần tối (nhạy sáng) phải tìm nút. Kết hợp được: chưa chọn thì theo hệ điều hành, đã chọn thì theo lựa chọn. Sửa: public/theme-init.js (đọc matchMedia(\'(prefers-color-scheme: dark)\') khi localStorage chưa có giá trị), Header.tsx (giá trị mặc định, nghe sự kiện change của matchMedia), khối chan-nhap-nhay trong index.html (màu nền lúc chờ). Không loé: vẫn quyết định trong theme-init.js chạy đồng bộ trước khi vẽ, giữ try/catch. Thêm điểm nếu nhắc phải đo lại tương phản bản tối và kiểm trang bản đồ, ảnh minh hoạ.' }
  ],
  kiem: [
    { id: '24a', hoi: 'Vì sao dự án dùng `rem` cho chữ, khoảng cách, nút?', chon: ['Vì rem nhanh hơn px', 'Vì Tailwind không có px', 'Vì rem không bị trình duyệt cũ hiểu sai', 'Vì đổi một dòng `font-size` ở `html` (chế độ chữ lớn 125%) là mọi thứ to lên theo tỉ lệ'], dung: 3, giai: 'Chú thích trong globals.css: “Đây là lý do dùng rem thay vì px ngay từ đầu.”' },
    { id: '24b', hoi: 'Viết “điện thoại trước” nghĩa là gì?', chon: ['Quy tắc thường là bản cho màn nhỏ; `@media (min-width: …)` thêm dần cho màn to', 'Chỉ làm cho điện thoại, bỏ máy tính', 'Dùng max-width cho mọi media query', 'Viết bản máy tính rồi thu nhỏ bằng zoom'], dung: 0, giai: 'Tailwind sm:, md:, lg: đều là min-width: bản không tiền tố là bản điện thoại.' },
    { id: '24c', hoi: 'Thanh dưới ẩn bằng `md:hidden` (từ 768 px). JavaScript kiểm “điện thoại” bằng `matchMedia(\'(max-width: 767px)\')`. Nếu ai đó đổi một bên thành 800 mà quên bên kia?', chon: ['Không sao', 'Trình duyệt tự sửa', 'Có một khoảng bề rộng hai bên hiểu khác nhau: thanh đã ẩn mà nút SOS vẫn nhô lên chừa chỗ (hoặc ngược lại)', 'Trang không tải được'], dung: 2, giai: 'Ranh giới khai báo ở hai nơi phải đổi cùng nhau.' },
    { id: '24d', hoi: 'Màu `#64748b` đạt 4,76:1 trên trắng. Dùng nguyên màu đó cho chữ phụ trên nền tối `#020617` được không?', chon: ['Được, màu đã đạt rồi', 'Không: trên nền tối nó chỉ 4,24:1; chế độ tối cần bảng màu riêng, đo lại từng cặp', 'Được nếu in đậm', 'Không, vì nền tối không có tương phản'], dung: 1, giai: 'Tương phản là của một cặp màu, không phải của một màu.' },
    { id: '24e', hoi: 'Vì sao `theme-init.js` nạp **đồng bộ** (không defer) trong head?', chon: ['Vì defer không chạy trên điện thoại', 'Để chạy song song với React', 'Để tải nhanh hơn', 'Để gắn class `dark` xong **trước** khi trang được vẽ: không loé trắng với người chọn tối'], dung: 3, giai: 'Tệp nhỏ, chạy rất nhanh; đổi lại một chút chậm là không nháy màn hình.' },
    { id: '24f', hoi: 'Đoạn `try { … localStorage … } catch (e) { }` trong theme-init.js phòng chuyện gì?', chon: ['localStorage bị chặn (ví dụ chế độ riêng tư): lỗi thì bỏ qua, dùng chế độ sáng, trang vẫn chạy', 'Kẻ xấu sửa localStorage', 'Trình duyệt hết bộ nhớ', 'CSP chặn localStorage'], dung: 0, giai: 'Một tính năng trang trí không được phép làm hỏng cả trang.' },
    { id: '24g', hoi: 'Người dùng bật “giảm chuyển động”. CSS nhận biết bằng gì?', chon: ['`@media (hover: none)`', '`@media (prefers-reduced-motion: reduce)`', '`@media (max-width: 767px)`', 'Không nhận biết được'], dung: 1, giai: 'globals.css có hai khối như vậy, tắt hiệu ứng bằng !important.' },
    { id: '24h', hoi: 'Đặt `html { font-size: 62.5%; }` “để 1rem = 10px cho dễ tính” có hại gì?', chon: ['Không hại gì', 'Làm trang chạy chậm', 'Chỉ hại trên điện thoại', 'Vẫn tôn trọng cỡ chữ người dùng nhưng làm mọi rem trong dự án nhỏ đi; dễ sinh chữ quá bé ở chỗ quên đổi'], dung: 3, giai: 'Tỉ lệ % vẫn theo cài đặt người dùng, nhưng phá vỡ quy ước 1rem = cỡ chữ đọc được. Tệ hơn là đặt px cố định ở html: xoá hẳn lựa chọn của người dùng.' }
  ],
  them: [
    { k: 'thu', id: '24u', loai: 'html', cao: true,
      de: 'Thử thách: làm chế độ tối **theo hệ điều hành**, nhưng vẫn để người dùng ép sáng hoặc tối:\n\nBài này viết `html` thay cho `:root` (trên trang thật hai bộ chọn là một phần tử).\n\n1. `html`: biến sáng `--nen: #ffffff; --chu: #1e293b;`.\n2. `@media (prefers-color-scheme: dark)`: trong đó `html:not(.sang) { --nen: #020617; --chu: #f1f5f9; }` (tối theo máy, trừ khi người dùng ép sáng).\n3. `html.toi`: `--nen: #020617; --chu: #f1f5f9;` (người dùng ép tối, kể cả máy đang sáng). Viết **sau** khối media.\n4. `body`: nền và chữ dùng hai biến.\n\nHTML đã gắn `class="toi"` lên `html` (giả lập người dùng bấm “Tối”), nên dù máy bạn sáng hay tối, kết quả phải là nền tối.',
      html: ma`
        <!doctype html>
        <html lang="vi" class="toi">
        <body>
          <p>Chế độ hiển thị: theo máy, trừ khi bạn tự chọn.</p>
        </body>
        </html>
      `,
      mau: ma`
        html { --nen: #ffffff; --chu: #1e293b; }
        body { background: var(--nen); color: var(--chu); }
      `,
      giai: ma`
        html { --nen: #ffffff; --chu: #1e293b; }
        @media (prefers-color-scheme: dark) {
          html:not(.sang) { --nen: #020617; --chu: #f1f5f9; }
        }
        html.toi { --nen: #020617; --chu: #f1f5f9; }
        body {
          background: var(--nen);
          color: var(--chu);
          padding: 16px;
        }
      `,
      giai_thich: 'Ba trạng thái: theo máy (không class), ép sáng (`.sang`), ép tối (`.toi`). Chính trang học bạn đang đọc làm đúng như vậy. Thử đổi `class="toi"` trong đầu thành `class="sang"`: nền trắng kể cả khi máy đang tối. Trên trang thật còn một mảnh nữa: tệp như `theme-init.js` đọc lựa chọn đã lưu và gắn class trước khi vẽ.',
      goi_y: ['Khối media: `@media (prefers-color-scheme: dark) { html:not(.sang) { … } }`.', 'Ép tối: `html.toi { --nen: #020617; --chu: #f1f5f9; }`, đặt sau khối media.', 'Thân trang: `body { background: var(--nen); color: var(--chu); }`.'],
      kiem: [{ ma_co: 'prefers-color-scheme: dark' }, { ma_co: 'html:not(.sang)' }, { ma_co: 'html.toi' }, { kieu: 'body', prop: 'background-color', la: '#020617' }, { kieu: 'body', prop: 'color', la: '#f1f5f9' }, { ma_co: 'var(--nen)' }] },
    { k: 'lien-ket', t: [
      { ten: 'MDN: media query cho người mới', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Media_queries', loai: 'doc' },
      { ten: 'MDN: prefers-reduced-motion', url: 'https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion', loai: 'doc' },
      { ten: 'MDN: prefers-color-scheme', url: 'https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-color-scheme', loai: 'doc' },
      { ten: 'MDN: clamp()', url: 'https://developer.mozilla.org/en-US/docs/Web/CSS/clamp', loai: 'doc' },
      { ten: 'W3C: WCAG 2.2 tiêu chí 1.4.10 Dàn lại nội dung (320 px)', url: 'https://www.w3.org/WAI/WCAG22/Understanding/reflow.html', loai: 'doc' },
      { ten: 'Tailwind: thiết kế theo bề rộng màn hình', url: 'https://tailwindcss.com/docs/responsive-design', loai: 'doc' },
      { ten: 'Tìm video: “responsive design mobile first tutorial”', url: 'https://www.youtube.com/results?search_query=responsive+design+mobile+first+tutorial', loai: 'video' }
    ] }
  ]
};
