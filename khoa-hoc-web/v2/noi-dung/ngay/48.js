'use strict';
const { ma } = require('../../cong-cu');

module.exports = {
  n: 48,
  muc_tieu: [
    'Hiểu ý chính của React: giao diện là **hàm của dữ liệu**; bạn mô tả trang trông thế nào, React lo sửa DOM',
    'Viết thành phần (component) là một hàm viết hoa trả về JSX; ghép nhiều thành phần thành một cây',
    'Nắm luật JSX: `className`, `htmlFor`, `{biểu thức}`, đóng mọi thẻ, một gốc hoặc `<>…</>`',
    'Biết JSX tự thoát chữ (chặn XSS mặc định) và vì sao `dangerouslySetInnerHTML` là cửa sau phải tránh'
  ],
  hoc: [
    { k: 'p', t: 'Ở phần 6 bạn sửa trang bằng tay: tìm phần tử, đổi `textContent`, thêm lớp, gỡ lớp ([[39]]). Trang càng nhiều trạng thái (đang gửi, lỗi, bước 3 trên 5, có ảnh, ẩn danh…) thì càng dễ quên sửa một chỗ: nút vẫn sáng khi đang gửi, chữ lỗi cũ vẫn nằm đó. **React** đổi cách nghĩ: bạn viết một hàm nhận dữ liệu và trả về “trang nên trông thế nào”. Dữ liệu đổi thì React gọi lại hàm và tự sửa đúng những chỗ khác trên DOM.' },
    { k: 'ma', ngon: 'jsx', t: ma`
      function LoiChao({ ten }: { ten: string }) {
        return <h1 className="tieu-de">Xin chào, {ten}!</h1>;
      }
    ` },
    { k: 'p', t: 'Dòng `return` trông như HTML nằm giữa JavaScript. Đó là **JSX**: cú pháp viết giao diện trong mã. Trình duyệt không hiểu JSX; Vite (hay Babel, bộ dịch trong khung tập này) dịch nó thành lời gọi hàm bình thường:' },
    { k: 'ma', ngon: 'js', t: ma`
      // JSX ở trên sau khi dịch:
      React.createElement('h1', { className: 'tieu-de' }, 'Xin chào, ', ten, '!');
    ` },
    { k: 'p', t: 'Vì cuối cùng chỉ là lời gọi hàm, nên bên trong `{ }` bạn đặt được **mọi biểu thức** JavaScript: biến, phép tính, lời gọi hàm, toán tử `? :`. Không đặt được **câu lệnh** (`if`, `for`): những thứ đó viết bên ngoài `return`.' },

    { k: 'h', t: 'Thành phần: một hàm viết hoa' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/components/common/Badge.tsx
      import { ReactNode } from 'react';
      import { cn } from '../../utils/helpers';

      interface BadgeProps {
        children: ReactNode;
        colorClass?: string;
        className?: string;
      }

      export default function Badge({ children, colorClass, className }: BadgeProps) {
        return (
          <span className={cn('inline-flex items-center rounded-full px-2.5 text-xs font-semibold',
                              colorClass ?? 'bg-slate-100 text-slate-700', className)}>
            {children}
          </span>
        );
      }
    ` },
    { k: 'ds', t: [
      'Một **thành phần** là một hàm tên **viết hoa** chữ đầu, trả về JSX. Viết hoa là bắt buộc: `<badge>` là thẻ HTML lạ, `<Badge>` mới là thành phần của bạn.',
      'Thành phần nhận đầu vào qua một đối tượng gọi là **props** (thuộc tính). Ở đây dùng **phân rã** `{ children, colorClass, className }` để lấy từng trường ra. Kiểu của props viết bằng `interface` như [[46]]. [[49]] học kỹ props.',
      '`children` là phần nằm **giữa** thẻ mở và thẻ đóng: `<Badge>Tố giác</Badge>` thì `children` là chữ “Tố giác”. Kiểu `ReactNode` là “bất cứ thứ gì vẽ được”: chữ, số, JSX, `null`.',
      'Dùng lại ở mọi nơi: `<Badge colorClass={CATEGORY_MAP[c].colorClass}>{CATEGORY_MAP[c].label}</Badge>`. Sửa một chỗ, mọi nhãn trên trang đổi theo.',
      'Mỗi tệp một thành phần chính, xuất bằng `export default`. Thư mục `src/components/common/` chứa các viên gạch dùng chung: `Button`, `Card`, `Badge`, `Modal`…'
    ] },

    { k: 'h', t: 'Luật JSX khác HTML ở đâu' },
    { k: 'bang', dau: ['HTML', 'JSX', 'Vì sao'], dong: [
      ['`class="nut"`', '`className="nut"`', '`class` là từ khoá của JavaScript'],
      ['`<label for="sdt">`', '`<label htmlFor="sdt">`', '`for` cũng là từ khoá'],
      ['`<img src="a.svg">`', '`<img src="a.svg" />`', 'Mọi thẻ phải đóng, kể cả thẻ rỗng'],
      ['`style="color: red"`', '`style={{ color: \'red\' }}`', 'Kiểu là một **đối tượng**; tên thuộc tính viết `camelCase` (`fontSize`)'],
      ['`onclick="…"`', '`onClick={hamXuLy}`', 'Truyền **hàm**, không phải chuỗi mã ([[50]])'],
      ['`<!-- ghi chú -->`', '`{/* ghi chú */}`', 'Ghi chú là một biểu thức rỗng'],
      ['Nhiều thẻ ngang hàng', 'Một gốc, hoặc bọc trong `<>…</>`', 'Một hàm chỉ trả về **một** giá trị'],
      ['`aria-label`, `data-buoc`', 'Giữ nguyên có gạch ngang', 'Hai họ này là ngoại lệ của camelCase']
    ] },

    { k: 'h', t: 'JSX tự thoát chữ: chặn XSS mặc định' },
    { k: 'ma', ngon: 'jsx', t: ma`
      const noiDung = 'Có người lạ <b>đứng</b> trước cổng';

      <p>{noiDung}</p>
      // Trang hiện đúng dòng chữ: Có người lạ <b>đứng</b> trước cổng
      // Không có thẻ <b> nào được tạo ra.
    ` },
    { k: 'p', t: 'Mọi chữ đặt vào `{ }` đều được React đưa vào DOM như `textContent` ([[38]]): dấu `<` hiện ra là dấu `<`, không bao giờ thành thẻ. Nội dung tố giác người dân gõ, tên đơn vị cán bộ nhập, câu trả lời máy chủ gửi về: vẽ bằng `{ }` là an toàn. Đây là lý do lớn để viết giao diện bằng React thay vì nối chuỗi HTML.' },
    { k: 'canh', t: 'React có một cửa sau, tên dài cố ý để người viết phải chột dạ: `dangerouslySetInnerHTML={{ __html: chuoi }}`. Nó đưa chuỗi vào bằng `innerHTML`, tức là bật lại đúng lỗ XSS mà React vừa chặn. Lúc viết bài, `grep -rn "dangerouslySetInnerHTML" src` không ra dòng nào; chạy lại để biết hiện nay. Thấy nó xuất hiện trong một thay đổi mới thì phải hỏi: chuỗi đó từ đâu ra, ai kiểm? Trình trợ lý của dự án muốn hiện chữ đậm, gạch đầu dòng thì **thoát Markdown** rồi dựng thành phần React ([[38]]), không dùng cửa sau này.' },

    { k: 'h', t: 'Điểm khởi chạy: main.tsx' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/main.tsx (rút gọn)
      import { createRoot } from 'react-dom/client';
      import App from './App';
      /* Phông Be Vietnam Pro đi cùng bản dựng, không tải từ Google Fonts:
         Google không được biết IP người mở trang gửi tố giác. */
      import '@fontsource/be-vietnam-pro/400.css';
      import './styles/globals.css';

      createRoot(document.getElementById('root')!).render(<App />);
    ` },
    { k: 'ds', t: [
      '`index.html` chỉ có một `<div id="root">` trống. `createRoot(…).render(<App />)` bảo React: “từ giờ phần tử này là của mày, vẽ `App` vào đó”. Toàn bộ trang là một cây thành phần mọc ra từ `App`.',
      'Dấu `!` sau `getElementById(\'root\')` là “tôi chắc chắn không null” ([[47]]): chấp nhận được ở đây vì `index.html` là của dự án, thiếu `#root` thì không có trang nào để chạy cả.',
      'Đọc chú thích về phông chữ: tải phông từ máy chủ Google thì Google thấy **địa chỉ IP** của mọi người mở trang, kể cả người sắp tố giác. Dự án đóng gói phông vào bản dựng. Một quyết định giao diện nhỏ, mà là quyết định bảo vệ người tố giác.',
      'Chú thích còn giải thích vì sao **không** bọc `StrictMode` (chế độ kiểm thêm của React, vẽ mỗi thành phần hai lần khi phát triển). Mã tốt ghi lại cả những thứ cố ý **không** làm.'
    ] },

    { k: 'h', t: 'Ghép thành phần: thanh 5 bước' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/components/FeedbackForm/StepIndicator.tsx (rút gọn)
      export default function StepIndicator({ current }: { current: number }) {
        return (
          <ol className="mb-8 flex items-center" aria-label="Tiến trình gửi ý kiến">
            {STEPS.map((label, idx) => {
              const step = idx + 1;
              const done = step < current;
              const active = step === current;
              return (
                <li key={label} data-buoc={step}>
                  <span className={cn('rounded-full', done && 'bg-primary-600', active && 'ring-4')}
                        aria-current={active ? 'step' : undefined}>
                    {done ? <Check className="h-4 w-4" /> : step}
                  </span>
                </li>
              );
            })}
          </ol>
        );
      }
    ` },
    { k: 'p', t: 'Thanh này **không nhớ gì**: cho nó `current={3}` thì nó vẽ hai bước đã xong, bước 3 đang làm, hai bước chờ. Trang cha đổi `current` thì nó tự vẽ lại. `aria-current="step"` báo cho trình đọc màn hình biết bước nào đang làm ([[18]]); `undefined` thì React không gắn thuộc tính đó. `.map` biến mảng nhãn thành mảng `<li>`, mỗi cái có `key` riêng; [[50]] học kỹ.' },
    { k: 'meo', t: 'Cài tiện ích **React Developer Tools** cho Chrome hay Firefox. Trong DevTools có thêm tab **Components**: thấy cây thành phần (App → … → StepIndicator) và props của từng cái, thay vì một rừng thẻ `div`.' },
    { k: 'du-an', t: 'Muốn biết dự án có bao nhiêu thành phần lúc bạn đọc: `grep -rln "export default function" src/components src/pages | wc -l`. Đừng nhớ con số; nhớ lệnh. Mỗi thư mục trong `src/components/` là một vùng: `FeedbackForm/` (5 bước gửi tin), `Tracking/` (tra cứu, phòng trao đổi), `admin/` (trang cán bộ), `common/` (viên gạch dùng chung).' }
  ],
  lam: [
    { k: 'thu', id: '48t', loai: 'react',
      de: 'Viết thành phần `Nhan({ chu }: { chu: string })` trả về `<span className="nhan">{chu}</span>`. Trong `App`, vẽ một `<h1>` chữ “Hộp thư an ninh”, ba nhãn “Tố giác”, “Phản ánh”, “Góp ý” (dùng `<Nhan />` ba lần), và một đoạn `<p id="noi-dung">` hiện **nguyên văn** biến `noiDung` (có thẻ HTML bên trong) dưới dạng chữ. Bản mẫu dùng `dangerouslySetInnerHTML`, làm thẻ `<b>` thật xuất hiện: sửa lại.',
      mau: ma`
        const noiDung = 'Có người lạ <b>đứng</b> trước cổng nhà số 12';

        function App() {
          return (
            <div>
              <h1>Hộp thư an ninh</h1>
              <span className="nhan">Tố giác</span>
              <p id="noi-dung" dangerouslySetInnerHTML={{ __html: noiDung }} />
            </div>
          );
        }
      `,
      giai: ma`
        const noiDung = 'Có người lạ <b>đứng</b> trước cổng nhà số 12';

        function Nhan({ chu }: { chu: string }) {
          return <span className="nhan">{chu}</span>;
        }

        function App() {
          return (
            <div>
              <h1>Hộp thư an ninh</h1>
              <Nhan chu="Tố giác" />
              <Nhan chu="Phản ánh" />
              <Nhan chu="Góp ý" />
              <p id="noi-dung">{noiDung}</p>
            </div>
          );
        }
      `,
      giai_thich: '`{noiDung}` đưa chuỗi vào DOM như chữ: người xem thấy cả `<b>` và `</b>`, nhưng không có thẻ nào được tạo. Với nội dung do người dân gõ, đó chính là điều bạn muốn: nếu ai đó gõ thẻ `<img onerror=…>`, nó chỉ là chữ. `Nhan` viết một lần, dùng ba lần; đổi `className` một chỗ là đổi cả ba.',
      goi_y: ['Thành phần: `function Nhan({ chu }: { chu: string }) { return <span className="nhan">{chu}</span>; }`', 'Dùng: `<Nhan chu="Tố giác" />` (thẻ tự đóng).', 'Bỏ `dangerouslySetInnerHTML`, viết `<p id="noi-dung">{noiDung}</p>`.'],
      kiem: [
        { chu: 'h1', co_chu: 'Hộp thư an ninh' },
        { co: 'span.nhan', it_nhat: 3, bao: 'Cần ba nhãn.' },
        { chu: 'span.nhan:nth-of-type(2)', co_chu: 'Phản ánh' },
        { chu: '#noi-dung', co_chu: '<b>đứng</b>', bao: 'Thẻ phải hiện ra thành chữ.' },
        { khong_co: '#noi-dung b', bao: 'Không được có thẻ <b> thật: nội dung phải đi qua { }, không qua dangerouslySetInnerHTML.' },
        { ma_khong: 'dangerouslySetInnerHTML' },
        { ma_co: 'function Nhan', ten: 'có thành phần Nhan' }
      ] },
    { k: 'thu', id: '48t2', loai: 'react',
      de: 'Viết `ThanhBuoc({ hienTai }: { hienTai: number })` vẽ một `<ol>` có đúng 5 `<li>` cho các bước 1–5. Bước nhỏ hơn `hienTai` có lớp `xong` và hiện chữ `✓`; bước bằng `hienTai` có lớp `dang`, hiện số bước, và thẻ `<li>` có `aria-current="step"`; bước lớn hơn có lớp `cho` và hiện số bước. Các `<li>` không phải bước hiện tại thì **không** có thuộc tính `aria-current`. `App` vẽ `<ThanhBuoc hienTai={3} />`.',
      mau: ma`
        function App() {
          return (
            <ol>
              <li>1</li>
              <li>2</li>
              <li aria-current="false">3</li>
            </ol>
          );
        }
      `,
      giai: ma`
        const BUOC = [1, 2, 3, 4, 5];

        function ThanhBuoc({ hienTai }: { hienTai: number }) {
          return (
            <ol aria-label="Tiến trình gửi ý kiến">
              {BUOC.map((b) => {
                const xong = b < hienTai;
                const dang = b === hienTai;
                return (
                  <li key={b} className={xong ? 'xong' : dang ? 'dang' : 'cho'} aria-current={dang ? 'step' : undefined}>
                    {xong ? '✓' : b}
                  </li>
                );
              })}
            </ol>
          );
        }

        function App() {
          return <ThanhBuoc hienTai={3} />;
        }
      `,
      giai_thich: 'Thành phần không nhớ gì, chỉ **tính** từ `hienTai`: đổi số 3 thành 4 là cả thanh vẽ lại đúng. `aria-current={dang ? \'step\' : undefined}`: với `undefined`, React không gắn thuộc tính, nên trình đọc màn hình chỉ báo đúng một bước. Viết `aria-current="false"` như bản mẫu thì thuộc tính **vẫn có** (giá trị chuỗi “false”), dễ làm trình đọc màn hình nói sai.',
      goi_y: ['`[1, 2, 3, 4, 5].map((b) => <li key={b} …>…</li>)` trong `<ol>`.', 'Lớp: `className={b < hienTai ? \'xong\' : b === hienTai ? \'dang\' : \'cho\'}`.', '`aria-current={b === hienTai ? \'step\' : undefined}`; nội dung `{b < hienTai ? \'✓\' : b}`.'],
      kiem: [
        { co: 'ol li:nth-child(5)', bao: 'Cần đủ 5 bước.' },
        { khong_co: 'ol li:nth-child(6)', bao: 'Chỉ 5 bước.' },
        { co: 'li:nth-child(1).xong' }, { co: 'li:nth-child(2).xong' },
        { co: 'li:nth-child(3).dang' }, { co: 'li:nth-child(4).cho' }, { co: 'li:nth-child(5).cho' },
        { chu: 'li:nth-child(1)', co_chu: '✓' },
        { chu: 'li:nth-child(4)', co_chu: '4' },
        { thuoc_tinh: 'li:nth-child(3)', ten_tt: 'aria-current', la: 'step' },
        { khong_co: 'li:nth-child(2)[aria-current]', bao: 'Bước không phải hiện tại thì không có aria-current.' },
        { khong_co: 'li:nth-child(4)[aria-current]' },
        { ma_co: 'hienTai', ten: 'ThanhBuoc nhận hienTai' }
      ] },
    { k: 'may', tieu: 'Dựng một ứng dụng React nhỏ trên máy', buoc: [
      'Ngoài kho dự án: `cd ~ && npm create vite@latest thu-react -- --template react-ts`, rồi `cd thu-react && npm install && npm run dev`. Mở địa chỉ nó in ra (thường `http://localhost:5173`).',
      'Mở `src/App.tsx`, xoá hết, viết lại `App` trả về `<h1>` và một thành phần `Nhan` của riêng bạn. Lưu tệp: trang tự đổi không cần tải lại (Vite gọi là HMR, thay nóng).',
      'Cố tình viết sai: `<img src="a.svg">` không đóng thẻ, hoặc `class=` thay `className=`. Đọc lỗi Vite in trên trang và trong cửa sổ dòng lệnh.',
      'Cài React Developer Tools, mở tab **Components**, bấm vào `Nhan` để xem props của nó.',
      'Trong kho dự án: `grep -rn "dangerouslySetInnerHTML" src` (mong đợi: không ra gì) và `grep -rn "createRoot" src` (đúng một chỗ: `main.tsx`).'
    ] }
  ],
  kiem: [
    { id: '48a', hoi: 'Ý chính của React là gì?', chon: ['Viết HTML vào chuỗi rồi gán `innerHTML`', 'Bỏ hẳn JavaScript, chỉ dùng HTML', 'Mọi thay đổi trang đều tải lại từ máy chủ', 'Giao diện là hàm của dữ liệu: mô tả trang nên trông thế nào, React tự sửa DOM khi dữ liệu đổi'], dung: 3, giai: 'Bạn không tự tìm và sửa từng phần tử nữa; bạn đổi dữ liệu.' },
    { id: '48b', hoi: 'Vì sao tên thành phần phải viết hoa chữ đầu (`Badge`, không phải `badge`)?', chon: ['Cho đẹp', 'JSX coi tên viết thường là thẻ HTML; viết hoa mới là thành phần của bạn', 'Vì TypeScript bắt buộc', 'Vì trình duyệt phân biệt hoa thường'], dung: 1, giai: '`<badge>` sẽ thành một thẻ HTML lạ tên badge.' },
    { id: '48c', hoi: 'Trong JSX, thuộc tính `class` của HTML viết thế nào?', chon: ['`className`', '`class`', '`cssClass`', '`styleClass`'], dung: 0, giai: '`class` là từ khoá của JavaScript; tương tự `for` thành `htmlFor`.' },
    { id: '48d', hoi: '`const nd = \'<img src=x onerror=alert(1)>\'; return <p>{nd}</p>;` thì trang hiện gì?', chon: ['Một ảnh hỏng và hộp thoại alert', 'Trang trắng vì lỗi', 'Dòng chữ `<img src=x onerror=alert(1)>`, không có thẻ img nào', 'Chỉ chữ `alert(1)`'], dung: 2, giai: 'JSX đưa chữ vào như textContent. Đó là lớp chặn XSS mặc định.' },
    { id: '48e', hoi: 'Khi nào `dangerouslySetInnerHTML` gây nguy hiểm?', chon: ['Không bao giờ, React tự lọc', 'Chỉ khi dùng trên điện thoại', 'Chỉ khi chuỗi dài', 'Khi chuỗi có phần nào do người dùng hay nguồn ngoài cung cấp: nó bật lại lỗ XSS mà React đã chặn'], dung: 3, giai: 'Thấy nó trong một thay đổi mới thì hỏi: chuỗi từ đâu ra, ai kiểm?' },
    { id: '48f', hoi: 'Vì sao dự án đóng gói phông chữ Be Vietnam Pro vào bản dựng thay vì tải từ Google Fonts?', chon: ['Để Google không thấy địa chỉ IP của người mở trang gửi tố giác', 'Vì Google Fonts không có tiếng Việt', 'Để trang nặng hơn', 'Vì Google Fonts không chạy với React'], dung: 0, giai: 'Mỗi tài nguyên tải từ bên thứ ba là một lần báo cho bên đó “có người đang mở trang này”.' },
    { id: '48g', hoi: 'Trong JSX, muốn đặt hai thẻ `<h1>` và `<p>` ngang hàng mà không thêm `div` bọc ngoài thì làm sao?', chon: ['Không được, bắt buộc có div', 'Bọc trong `<>…</>` (Fragment)', 'Dùng hai câu `return`', 'Đặt chúng trong một mảng chuỗi'], dung: 1, giai: 'Một hàm chỉ trả về một giá trị; Fragment là một gốc không sinh thẻ nào trên DOM.' },
    { id: '48h', hoi: '`<span aria-current={dang ? \'step\' : undefined}>`: khi `dang` là false thì sao?', chon: ['Thẻ có `aria-current="undefined"`', 'React báo lỗi', 'Thẻ không có thuộc tính aria-current', 'Thẻ có `aria-current="false"`'], dung: 2, giai: 'Thuộc tính mang giá trị `undefined` (hay `null`) thì React không gắn vào DOM.' }
  ],
  them: [
    { k: 'thu', id: '48u', loai: 'react', cao: true,
      de: 'Viết thành phần `TheHoSo({ ma, anDanh, ten, sdt })` vẽ một `<div className="the">` có `<p className="ma">` hiện mã. Nếu `anDanh` là `true`: hiện `<p className="ten">Người gửi ẩn danh</p>` và **không đưa số điện thoại vào DOM chút nào**. Nếu không: hiện `<p className="ten">` với tên và `<p className="sdt">` với số. `App` vẽ hai thẻ trong một `<div id="ds">`: thẻ đầu ẩn danh (`ma="K7MX4P"`, `ten="Nguyễn Văn A"`, `sdt="0938271645"`), thẻ sau có tên (`ma="Q2WN8R"`, `ten="Trần Thị B"`, `sdt="0938271645"`). Bản mẫu “giấu” số bằng CSS: sửa lại.',
      mau: ma`
        function TheHoSo({ ma, anDanh, ten, sdt }) {
          return (
            <div className="the">
              <p className="ma">{ma}</p>
              <p className="ten">{anDanh ? 'Người gửi ẩn danh' : ten}</p>
              <p className="sdt" style={{ display: anDanh ? 'none' : 'block' }}>{sdt}</p>
            </div>
          );
        }

        function App() {
          return (
            <div id="ds">
              <TheHoSo ma="K7MX4P" anDanh={true} ten="Nguyễn Văn A" sdt="0938271645" />
              <TheHoSo ma="Q2WN8R" anDanh={false} ten="Trần Thị B" sdt="0938271645" />
            </div>
          );
        }
      `,
      giai: ma`
        interface HoSo {
          ma: string;
          anDanh: boolean;
          ten: string;
          sdt: string;
        }

        function TheHoSo({ ma, anDanh, ten, sdt }: HoSo) {
          return (
            <div className="the">
              <p className="ma">{ma}</p>
              {anDanh ? (
                <p className="ten">Người gửi ẩn danh</p>
              ) : (
                <>
                  <p className="ten">{ten}</p>
                  <p className="sdt">{sdt}</p>
                </>
              )}
            </div>
          );
        }

        function App() {
          return (
            <div id="ds">
              <TheHoSo ma="K7MX4P" anDanh={true} ten="Nguyễn Văn A" sdt="0938271645" />
              <TheHoSo ma="Q2WN8R" anDanh={false} ten="Trần Thị B" sdt="0938271645" />
            </div>
          );
        }
      `,
      giai_thich: '`display: none` chỉ làm phần tử **không hiện**; nó vẫn nằm trong DOM, ai mở DevTools (hay trình đọc màn hình, hay một tiện ích trình duyệt) cũng đọc được. Với dữ liệu bảo vệ người tố giác, “không hiện” khác xa “không có”. Đúng hơn nữa: một hồ sơ ẩn danh thì **máy chủ đã không gửi** tên và số xuống giao diện ngay từ đầu (luật 2); ở đây giao diện chỉ là lớp cuối. Toán tử `? :` trong `{ }` cùng `<>…</>` cho phép chọn giữa hai nhánh JSX.',
      goi_y: ['Chọn nhánh: `{anDanh ? (<p className="ten">Người gửi ẩn danh</p>) : (<>…</>)}`.', 'Nhánh có tên dùng Fragment `<>…</>` để trả hai thẻ `<p>`.', 'Kiểm bằng DevTools: thẻ ẩn danh không được có phần tử `.sdt` nào.'],
      kiem: [
        { chu: '#ds .the:nth-child(1) .ten', co_chu: 'Người gửi ẩn danh' },
        { khong_co: '#ds .the:nth-child(1) .sdt', bao: 'Thẻ ẩn danh không được có phần tử số điện thoại, kể cả phần tử bị ẩn.' },
        { khong_co: '#ds .the:nth-child(1) [style]' },
        { chu: '#ds .the:nth-child(2) .ten', co_chu: 'Trần Thị B' },
        { chu: '#ds .the:nth-child(2) .sdt', co_chu: '0938271645' },
        { chu: '#ds .the:nth-child(1) .ma', co_chu: 'K7MX4P' },
        { ma_khong: 'display', ten: 'không giấu bằng CSS' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'react.dev: Your First Component', url: 'https://react.dev/learn/your-first-component', loai: 'doc' },
      { ten: 'react.dev: Writing Markup with JSX', url: 'https://react.dev/learn/writing-markup-with-jsx', loai: 'doc' },
      { ten: 'react.dev: JavaScript in JSX with Curly Braces', url: 'https://react.dev/learn/javascript-in-jsx-with-curly-braces', loai: 'doc' },
      { ten: 'react.dev: dangerouslySetInnerHTML (mục cảnh báo)', url: 'https://react.dev/reference/react-dom/components/common#dangerously-setting-the-inner-html', loai: 'doc' },
      { ten: 'YouTube: React cơ bản tiếng Việt (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=react+c%C6%A1+b%E1%BA%A3n+jsx+component', loai: 'video' }
    ] }
  ]
};
