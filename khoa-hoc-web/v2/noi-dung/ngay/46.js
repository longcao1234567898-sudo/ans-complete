'use strict';
const { ma } = require('../../cong-cu');

const DS_46T2 = ma`

  // ---- dữ liệu thử, giữ nguyên ----
  const ds = [
    { ma: 'K7MX4P', nhom: 'to_giac', khan: true, taoLuc: '2026-03-02T08:15:00Z' },
    { ma: 'Q2WN8R', nhom: 'phan_anh', khan: false, taoLuc: '2026-03-02T09:00:00Z', ghiChu: 'Đèn đường hỏng' },
    { ma: 'H5TZ3D', nhom: 'to_giac', khan: false, taoLuc: '2026-03-03T10:30:00Z' }
  ];
  ds.forEach((t) => console.log(dongTomTat(t)));
  console.log(locKhan(ds));
`;

module.exports = {
  n: 46,
  muc_tieu: [
    'Hiểu TypeScript là gì: JavaScript cộng thêm kiểu, được kiểm lúc dựng (`npm run build`), và kiểu biến mất hẳn khi mã chạy',
    'Viết kiểu cho biến, tham số, giá trị trả về; biết khi nào để TypeScript tự suy kiểu',
    'Mô tả đối tượng bằng `interface`: trường bắt buộc, trường tuỳ chọn `?`, mảng `T[]`, bảng tra `Record<K, V>`',
    'Đọc được `src/types/feedback.ts` và `src/utils/constants.ts` của dự án; biết vì sao kiểu không phải là một lớp bảo vệ'
  ],
  hoc: [
    { k: 'p', t: 'Từ hôm nay bạn bước vào phần 7: mã giao diện thật của dự án. Mở thư mục `src/` ra, gần như mọi tệp đều có đuôi `.ts` hoặc `.tsx`, không phải `.js`. Chữ **TS** là **TypeScript**: JavaScript cộng thêm **kiểu** (type), tức là lời ghi chú “biến này chứa loại dữ liệu gì”. Hôm nay học viết kiểu cho biến, hàm và đối tượng; [[47]] học kiểu hợp và cách sống chung với `null`.' },

    { k: 'h', t: 'Một lỗi JavaScript không báo gì' },
    { k: 'ma', ngon: 'js', t: ma`
      function tongPhut(gio, phut) {
        return gio * 60 + phut;
      }

      // Hai ô nhập trên trang trả về CHUỖI (Ngày 39): '1' và '30'
      console.log(tongPhut('1', '30'));   // 6030, không phải 90
    ` },
    { k: 'p', t: '`\'1\' * 60` là `60` (phép nhân tự đổi chuỗi sang số), nhưng `60 + \'30\'` là **nối chuỗi**, ra `\'6030\'`. JavaScript không báo lỗi; trang cứ thế hiện “6030 phút”. Lỗi chỉ lộ ra khi có người để ý. Với TypeScript, bạn ghi rõ hàm nhận số:' },
    { k: 'ma', ngon: 'ts', t: ma`
      function tongPhut(gio: number, phut: number): number {
        return gio * 60 + phut;
      }

      tongPhut('1', '30');
      // ✖ Argument of type 'string' is not assignable to parameter of type 'number'.
    ` },
    { k: 'p', t: 'Lỗi hiện **ngay trong trình soạn thảo** (gạch đỏ dưới chữ) và khi chạy `npm run build`, trước khi mã tới tay người dùng. Bạn buộc phải đổi chuỗi sang số **ở chỗ nhận dữ liệu** (`Number(o.value)`), một lần, rõ ràng.' },

    { k: 'h', t: 'Kiểm lúc dựng, biến mất lúc chạy' },
    { k: 'so', t: [
      'Bạn viết `.ts`, `.tsx`. Trình soạn thảo (VS Code) đọc kiểu liên tục và gạch đỏ chỗ sai.',
      '`npm run build` chạy `tsc && vite build`: `tsc` là **bộ kiểm kiểu** của TypeScript. Có một lỗi kiểu là dừng, không dựng ra trang. Đó là lý do CLAUDE.md gọi lệnh này là “cổng kiểm kiểu”.',
      'Vite **xoá sạch kiểu** rồi gói thành JavaScript thường. Trình duyệt không bao giờ thấy chữ `number` hay `interface` nào.'
    ] },
    { k: 'canh', t: 'Vì kiểu biến mất lúc chạy, TypeScript **không kiểm được dữ liệu từ bên ngoài**: thứ máy chủ trả về, thứ đọc ra từ `localStorage`, thứ người dùng gõ. Viết `JSON.parse(raw) as Draft` chỉ là **lời hứa** của người viết mã (“tin tôi đi, đây là Draft”), không có ai kiểm lời hứa đó. Vì vậy `useTrackingHistory.ts` vẫn phải `Array.isArray`, `deviceId.ts` vẫn phải thử biểu thức chính quy ([[41]]).' },
    { k: 'luat', t: '“Kiểm ở backend, luôn luôn.” Kiểu của TypeScript giúp **người viết mã** khỏi nhầm; nó không phải một lớp bảo vệ. Kẻ gửi yêu cầu thẳng tới máy chủ bằng `curl` không chạy mã TypeScript nào của bạn cả.' },

    { k: 'h', t: 'Kiểu cơ bản' },
    { k: 'bang', dau: ['Kiểu', 'Chứa gì', 'Ví dụ'], dong: [
      ['`string`', 'Chuỗi chữ', '`const ma: string = \'K7MX4P\'`'],
      ['`number`', 'Số (nguyên hay thập phân, chung một kiểu)', '`let soAnh: number = 3`'],
      ['`boolean`', '`true` hoặc `false`', '`let anDanh: boolean = false`'],
      ['`null`, `undefined`', '“Không có” ([[47]] học kỹ)', '`let token: string | null = null`'],
      ['`string[]`', 'Mảng chuỗi (cũng viết `Array<string>`)', '`const tuKhoa: string[] = [\'trộm\', \'xe\']`'],
      ['`void`', 'Hàm không trả gì', '`function ghi(): void { … }`'],
      ['`unknown`', '“Chưa biết”: phải kiểm trước khi dùng', 'Kết quả `JSON.parse`, lỗi trong `catch`'],
      ['`any`', '“Gì cũng được”: **tắt** kiểm kiểu', 'Tránh dùng: nó lặng lẽ xoá hết lợi ích']
    ] },
    { k: 'p', t: 'Phần lớn thời gian bạn **không cần** viết kiểu cho biến: TypeScript tự **suy kiểu** (type inference). `let n = 5` thì `n` là `number`; gán `n = \'năm\'` sau đó là lỗi. Chỗ **nên** viết kiểu là **tham số hàm** (không ai suy giùm được) và **giá trị trả về** của hàm xuất ra ngoài (để người dùng hàm đọc là biết).' },

    { k: 'h', t: 'Kiểu cho hàm: đọc mã thật' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/utils/helpers.ts (rút gọn)
      /** Sinh mã tra cứu 6 ký tự (bỏ ký tự dễ nhầm lẫn: 0/O, 1/I/L) */
      export function generateTrackingCode(length = 6): string { … }

      /** Định dạng ngày giờ theo chuẩn Việt Nam */
      export function formatDate(iso: string, withTime = true): string { … }

      /** Giả lập độ trễ mạng */
      export function delay(ms: number): Promise<void> { … }

      /** Ghép class Tailwind có điều kiện */
      export function cn(...classes: Array<string | false | null | undefined>): string {
        return classes.filter(Boolean).join(' ');
      }
    ` },
    { k: 'ds', t: [
      '`length = 6`: tham số có **giá trị mặc định**; TypeScript suy ra nó là `number`, không cần viết.',
      '`): string` sau dấu ngoặc là **kiểu trả về**. Ai gọi `generateTrackingCode()` biết chắc nhận về một chuỗi.',
      '`Promise<void>`: hàm trả về một lời hứa ([[34]]) mà khi xong không mang giá trị gì. Chữ trong ngoặc nhọn `<…>` là **tham số kiểu**: “lời hứa **của** cái gì”.',
      '`...classes: Array<string | false | null | undefined>`: nhận bao nhiêu đối số cũng được, mỗi cái là chuỗi hoặc `false`/`null`/`undefined`. Nhờ vậy viết được `cn(\'nut\', dangGui && \'mo\')`. Dấu `|` đọc là “hoặc” ([[47]]).',
      'Dòng `/** … */` trên mỗi hàm là **chú thích tài liệu**: di chuột lên tên hàm ở nơi khác, VS Code hiện lại dòng đó cùng kiểu.'
    ] },

    { k: 'h', t: 'Kiểu cho đối tượng: interface' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/types/feedback.ts (rút gọn)
      /** Thông tin liên hệ (tất cả đều không bắt buộc) */
      export interface ContactInfo {
        fullName: string;
        phone: string;
        email: string;
        /** V4: gửi ẩn danh — không cung cấp danh tính, bảo vệ người tố giác */
        isAnonymous?: boolean;
        /** Đã xin mã xác minh số trong lần điền này — chỉ ở giao diện, KHÔNG gửi lên máy chủ */
        daXinMaSdt?: boolean;
      }

      export interface FeedbackDraft {
        content: string;
        contact: ContactInfo;          // đối tượng lồng đối tượng
        images: string[];              // mảng chuỗi (ảnh đã nén)
        viTri?: { lat: number; lng: number } | null;
      }
    ` },
    { k: 'ds', t: [
      '`interface Ten { … }` mô tả **hình dạng** một đối tượng: có những trường nào, mỗi trường kiểu gì.',
      'Dấu `?` sau tên trường: trường **tuỳ chọn**, có thể vắng. Đọc `c.isAnonymous` thì kiểu là `boolean | undefined`: TypeScript nhắc bạn tính cả trường hợp không có.',
      'Thiếu một trường bắt buộc, thêm một trường lạ, gõ sai tên (`fulName`): lỗi lúc dựng. Đổi tên một trường trong `interface` thì mọi chỗ dùng sai lập tức đỏ lên. Với một dự án vài trăm tệp, đây là lợi ích lớn nhất.',
      'Chú thích trong `interface` là nơi dự án ghi **luật**: “chỉ ở giao diện, KHÔNG gửi lên máy chủ”. Đọc kiểu của một tệp là cách nhanh nhất hiểu tệp đó làm gì.'
    ] },
    { k: 'p', t: '`type` cũng đặt tên được cho một kiểu: `type UrgencyLevel = \'normal\' | \'important\' | \'urgent\'` là “chỉ được một trong ba chuỗi này”. Với đối tượng, `interface` và `type` gần như thay được cho nhau; dự án dùng `interface` cho đối tượng, `type` cho kiểu hợp. Bạn làm theo lối đó.' },

    { k: 'h', t: 'Bảng tra: Record' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/utils/constants.ts (rút gọn)
      export const STATUS_MAP: Record<TrackingStatus, StatusInfo> = {
        pending_review: { id: 'pending_review', label: 'Chờ kiểm duyệt', … },
        received:       { id: 'received',       label: 'Đã tiếp nhận',   … },
        processing:     { id: 'processing',     label: 'Đang xử lý',     … },
        // … đủ mọi trạng thái
      };
    ` },
    { k: 'p', t: '`Record<K, V>` là “đối tượng có khoá kiểu `K`, giá trị kiểu `V`”. Khi `K` là một danh sách chuỗi cố định (sáu trạng thái), TypeScript **đòi đủ cả sáu khoá**. Một ngày ai đó thêm trạng thái thứ bảy vào `TrackingStatus` mà quên thêm nhãn: `npm run build` dừng, chứ không để trang tra cứu hiện ra một ô trống trước mặt người dân.' },
    { k: 'du-an', t: 'Mở `tsconfig.json` ở gốc kho: `"strict": true` bật mọi kiểm chặt (có `strictNullChecks` của [[47]]), `"include": ["src"]` nghĩa là `tsc` chỉ đọc thư mục `src/`. Máy chủ (`server/`) viết bằng JavaScript thường, không có bước kiểm kiểu; ở đó lớp đỡ là bộ test (`cd server && npm test`, [[86]]).' },
    { k: 'meo', t: 'Trong khung tập của khoá học, mã TypeScript chỉ được **bỏ kiểu** rồi chạy, **không** được kiểm kiểu. Viết sai kiểu ở đây vẫn chạy. Muốn thấy lỗi kiểu thật, làm phần “Việc trên máy” bên dưới với `tsc`.' }
  ],
  lam: [
    { k: 'thu', id: '46t', loai: 'ts',
      de: 'Hai ô nhập trên trang trả về chuỗi `\'1\'` và `\'30\'`. Hàm `tongPhut` đang in ra 6030. (1) Viết kiểu cho `tongPhut`: hai tham số `number`, trả về `number`. (2) Viết `docSo(o: string): number`: bỏ khoảng trắng hai đầu, chuỗi rỗng hoặc không phải số nguyên không âm (chỉ gồm chữ số) thì trả `0`, còn lại trả số. (3) Dòng cuối dùng `docSo` cho cả hai ô để in đúng `90`.',
      mau: ma`
        function tongPhut(gio, phut) {
          return gio * 60 + phut;
        }

        const oGio = '1';
        const oPhut = '30';
        console.log(tongPhut(oGio, oPhut));
      `,
      giai: ma`
        function tongPhut(gio: number, phut: number): number {
          return gio * 60 + phut;
        }

        function docSo(o: string): number {
          const s = o.trim();
          if (!/^\d+$/.test(s)) return 0;
          return Number(s);
        }

        const oGio: string = '1';
        const oPhut: string = '30';
        console.log(tongPhut(docSo(oGio), docSo(oPhut)));
      `,
      giai_thich: 'Kiểu `number` trên tham số làm lời gọi `tongPhut(\'1\', \'30\')` đỏ lên lúc dựng, buộc bạn đổi chuỗi sang số. Đổi **ở rìa**, ngay chỗ dữ liệu đi vào (`docSo`), một lần; phần còn lại của chương trình làm việc với số thật. `docSo` dùng allow-list: chỉ nhận chuỗi toàn chữ số. `Number(\'\')` là `0` nhưng `Number(\'1e3\')` là `1000` và `Number(\' 0x1F \')` là `31`: tin `Number` mà không kiểm dạng là nhận cả những thứ bạn không định nhận.',
      goi_y: ['Kiểu tham số viết sau tên: `gio: number`. Kiểu trả về viết sau dấu `)`: `): number`.', '`docSo`: `const s = o.trim(); if (!/^\\d+$/.test(s)) return 0; return Number(s);`', 'Dòng cuối: `tongPhut(docSo(oGio), docSo(oPhut))`.'],
      kiem: [
        { log: '90', bao: 'Phải in 90, không phải 6030.' },
        { goi: 'tongPhut', vao: [2, 15], ra: 135 },
        { goi: 'docSo', vao: [' 45 '], ra: 45 },
        { goi: 'docSo', vao: [''], ra: 0 },
        { goi: 'docSo', vao: ['1e3'], ra: 0, bao: '`1e3` không phải chuỗi chữ số: trả 0.' },
        { goi: 'docSo', vao: ['-5'], ra: 0 },
        { goi: 'docSo', vao: ['12a'], ra: 0 },
        { ma_co: 'gio: number', ten: 'tham số gio có kiểu number' },
        { ma_co: 'o: string', ten: 'tham số của docSo có kiểu string' },
        { ma_co: '): number', ten: 'có ghi kiểu trả về number' }
      ] },
    { k: 'thu', id: '46t2', loai: 'ts',
      de: 'Viết `interface TomTat` cho một dòng tóm tắt tin: `ma` (chuỗi), `nhom` (chuỗi), `khan` (đúng/sai), `taoLuc` (chuỗi ISO), `ghiChu` (chuỗi, **tuỳ chọn**). Rồi viết hai hàm có kiểu đầy đủ. `dongTomTat(t: TomTat): string` trả `\'[KHẨN] K7MX4P · to_giac\'` (có tiền tố `[KHẨN] ` chỉ khi `khan`), và nếu có `ghiChu` khác rỗng thì nối thêm `\' · \'` + ghi chú. `locKhan(ds: TomTat[]): string[]` trả mảng mã của các tin khẩn, giữ thứ tự. Phần dữ liệu thử cuối bài giữ nguyên.',
      mau: ma`
        function dongTomTat(t) {
          return t.ma + ' · ' + t.nhom + ' · ' + t.ghiChu;   // in cả "undefined"
        }

        function locKhan(ds) {
          return ds.filter((t) => t.khan);                   // trả cả đối tượng, không phải mã
        }
      ` + DS_46T2,
      giai: ma`
        interface TomTat {
          ma: string;
          nhom: string;
          khan: boolean;
          taoLuc: string;
          ghiChu?: string;
        }

        function dongTomTat(t: TomTat): string {
          let dong = (t.khan ? '[KHẨN] ' : '') + t.ma + ' · ' + t.nhom;
          if (t.ghiChu) dong += ' · ' + t.ghiChu;
          return dong;
        }

        function locKhan(ds: TomTat[]): string[] {
          return ds.filter((t) => t.khan).map((t) => t.ma);
        }
      ` + DS_46T2,
      giai_thich: 'Trường `ghiChu?` có kiểu thật là `string | undefined`. Với `strict`, TypeScript không cấm bạn nối `undefined` vào chuỗi, nhưng dấu `?` là lời nhắc **phải** xử lý trường hợp vắng; bản mẫu quên và in ra chữ `undefined` trước mặt cán bộ. Kiểu trả về `string[]` của `locKhan` bắt được lỗi thứ hai của bản mẫu: `filter` trả mảng `TomTat[]`, không phải mảng mã, và `tsc` sẽ báo “Type \'TomTat[]\' is not assignable to type \'string[]\'”.',
      goi_y: ['`interface TomTat { ma: string; nhom: string; khan: boolean; taoLuc: string; ghiChu?: string; }`', '`if (t.ghiChu) dong += \' · \' + t.ghiChu;` bỏ qua cả `undefined` lẫn chuỗi rỗng.', '`ds.filter((t) => t.khan).map((t) => t.ma)`'],
      kiem: [
        { log: '[KHẨN] K7MX4P · to_giac' },
        { log: 'Q2WN8R · phan_anh · Đèn đường hỏng' },
        { log: 'H5TZ3D · to_giac', bao: 'Không có ghi chú thì không được in “undefined”.' },
        { log: "[ 'K7MX4P' ]" },
        { goi: 'dongTomTat', vao: [{ ma: 'A2B3C4', nhom: 'de_xuat', khan: false, taoLuc: '2026-03-04T00:00:00Z', ghiChu: '' }], ra: 'A2B3C4 · de_xuat' },
        { goi: 'locKhan', vao: [[]], ra: [] },
        { ma_co: 'interface TomTat', ten: 'có interface TomTat' },
        { ma_co: 'ghiChu?:', ten: 'ghiChu là trường tuỳ chọn' },
        { ma_co: ': TomTat[]', ten: 'tham số của locKhan có kiểu TomTat[]' },
        { ma_co: '): string[]', ten: 'locKhan ghi kiểu trả về string[]' }
      ] },
    { k: 'may', tieu: 'Thấy lỗi kiểu thật bằng tsc (không đụng vào dự án)', buoc: [
      'Tạo một thư mục tập riêng, **ngoài** kho dự án: `mkdir ~/thu-ts && cd ~/thu-ts && npm init -y && npm install typescript`.',
      'Tạo tệp `thu.ts` có hàm `tongPhut(gio: number, phut: number): number` và dòng `tongPhut(\'1\', \'30\');`. Chạy `npx tsc --noEmit --strict thu.ts`. Đọc dòng lỗi: tên tệp, số dòng, số cột, rồi câu “Argument of type…”.',
      'Sửa lời gọi thành `tongPhut(1, 30)`, chạy lại: không in gì nghĩa là **không có lỗi**. `--noEmit` là chỉ kiểm, không sinh tệp `.js`.',
      'Thêm `interface LienHe { hoTen: string; anDanh?: boolean }`, rồi `const lh: LienHe = { hoTen: \'Lan\', sdt: \'0938271645\' };`. Chạy `tsc`: lỗi “Object literal may only specify known properties”. Kiểu chặn cả trường **thừa**.',
      'Trong kho dự án, chạy `npm run build` và để ý dòng đầu: `tsc` chạy trước `vite build`. Rồi chạy `grep -rn "^export interface\\|^export type" src/types | wc -l` để biết lúc bạn đọc, thư mục `src/types` khai báo bao nhiêu kiểu (đừng tin con số của ai khác, kể cả bài này).',
      'Mở `src/types/feedback.ts` trong VS Code. Di chuột lên `ContactInfo` ở một tệp khác dùng nó (tìm bằng `grep -rln "ContactInfo" src`): thấy chú thích hiện ra.'
    ] }
  ],
  kiem: [
    { id: '46a', hoi: 'Trình duyệt chạy mã TypeScript của dự án thế nào?', chon: ['Trình duyệt hiểu TypeScript trực tiếp', 'Vite xoá hết kiểu, gói thành JavaScript thường; trình duyệt không thấy kiểu nào', 'Máy chủ dịch TypeScript mỗi lần có người mở trang', 'Kiểu được giữ lại để trình duyệt kiểm khi chạy'], dung: 1, giai: 'Kiểu chỉ sống lúc viết và lúc dựng (`tsc`). Lúc chạy, chỉ còn JavaScript.' },
    { id: '46b', hoi: '`npm run build` của dự án chạy `tsc && vite build`. Nếu có một lỗi kiểu thì sao?', chon: ['Vite vẫn dựng, chỉ in cảnh báo', 'Trang dựng ra nhưng chạy chậm hơn', '`tsc` báo lỗi và dừng; `&&` làm `vite build` không chạy, không có trang mới', 'Lỗi được tự sửa'], dung: 2, giai: '`&&` chỉ chạy lệnh sau khi lệnh trước thành công. Vì vậy CLAUDE.md gọi lệnh này là cổng kiểm kiểu.' },
    { id: '46c', hoi: 'Đoạn `const d = JSON.parse(raw) as Draft;` có kiểm dữ liệu không?', chon: ['Có, TypeScript kiểm `d` đúng dạng Draft khi chạy', 'Có, nhưng chỉ trên Chrome', 'Không, nhưng `JSON.parse` tự kiểm', 'Không: `as` chỉ là lời hứa của người viết mã; lúc chạy không còn kiểu nào để kiểm'], dung: 3, giai: 'Dữ liệu từ ngoài (máy chủ, localStorage, người dùng) phải kiểm bằng mã thật: `Array.isArray`, biểu thức chính quy…' },
    { id: '46d', hoi: 'Trong `interface ContactInfo`, trường `isAnonymous?: boolean` có nghĩa gì?', chon: ['Trường tuỳ chọn: có thể vắng, nên khi đọc nó có kiểu `boolean | undefined`', 'Trường bắt buộc phải là `true`', 'Trường bị ẩn khỏi máy chủ', 'Trường chỉ đọc, không sửa được'], dung: 0, giai: 'Dấu `?` đánh dấu trường tuỳ chọn. Đọc nó phải tính cả trường hợp `undefined`.' },
    { id: '46e', hoi: 'Chỗ nào NÊN tự viết kiểu, thay vì để TypeScript suy?', chon: ['Mọi biến, kể cả `let n = 5`', 'Tham số hàm và kiểu trả về của hàm xuất ra ngoài', 'Không chỗ nào, TypeScript suy được tất cả', 'Chỉ trong chú thích'], dung: 1, giai: 'Không ai suy được kiểu tham số giùm bạn; kiểu trả về ghi rõ là “hợp đồng” cho người dùng hàm.' },
    { id: '46f', hoi: '`STATUS_MAP` có kiểu `Record<TrackingStatus, StatusInfo>`. Ai đó thêm trạng thái mới vào `TrackingStatus` nhưng quên thêm nhãn vào `STATUS_MAP`. Chuyện gì xảy ra?', chon: ['Trang tra cứu hiện ô trống cho trạng thái mới', 'Máy chủ từ chối trạng thái mới', 'Không ai biết cho tới khi người dân báo', '`npm run build` dừng vì `Record` đòi đủ mọi khoá'], dung: 3, giai: 'Kiểu biến một lỗi “ô trống trước mặt người dân” thành lỗi lúc dựng, trước khi lên máy thật.' },
    { id: '46g', hoi: 'Vì sao nói kiểu TypeScript KHÔNG phải một lớp bảo vệ?', chon: ['Vì TypeScript chạy chậm', 'Vì kiểu chỉ có trên điện thoại', 'Vì kẻ tấn công gửi yêu cầu thẳng tới máy chủ, không chạy mã giao diện nào; kiểu cũng biến mất lúc chạy', 'Vì TypeScript cho phép `any`'], dung: 2, giai: '“Kiểm ở backend, luôn luôn.” Kiểu giúp người viết mã khỏi nhầm, không chặn được ai.' },
    { id: '46h', hoi: 'Vì sao nên tránh `any`?', chon: ['`any` tắt kiểm kiểu cho giá trị đó, lỗi lại im lặng như JavaScript thường', '`any` làm trang nặng hơn', '`any` bị trình duyệt chặn', '`any` chỉ dùng được với số'], dung: 0, giai: 'Khi thật sự chưa biết dạng dữ liệu, dùng `unknown`: TypeScript buộc bạn kiểm trước khi dùng ([[47]]).' }
  ],
  them: [
    { k: 'thu', id: '46u', loai: 'ts', cao: true,
      de: 'Trang thống kê cần đếm số tin theo **đủ bốn nhóm**, kể cả nhóm chưa có tin nào (phải hiện số 0 chứ không được thiếu ô). Khai báo `type Nhom = \'to_giac\' | \'khieu_nai\' | \'phan_anh\' | \'de_xuat\'` và viết `demTheoNhom(ds: { nhom: string }[]): Record<Nhom, number>`. Kết quả luôn có đủ bốn khoá theo đúng thứ tự trên, khởi đầu bằng 0. Tin có `nhom` lạ (không thuộc bốn nhóm, ví dụ máy chủ đời cũ gửi `\'gop-y\'`) thì **không** được thêm khoá mới; đếm chúng vào một biến riêng và in ra một dòng `bỏ qua N tin nhóm lạ` (chỉ in khi N > 0).',
      mau: ma`
        function demTheoNhom(ds) {
          const kq = {};
          for (const t of ds) kq[t.nhom] = (kq[t.nhom] || 0) + 1;   // thiếu nhóm chưa có tin, thêm cả nhóm lạ
          return kq;
        }

        console.log(demTheoNhom([{ nhom: 'to_giac' }, { nhom: 'gop-y' }]));
      `,
      giai: ma`
        type Nhom = 'to_giac' | 'khieu_nai' | 'phan_anh' | 'de_xuat';
        const CAC_NHOM: Nhom[] = ['to_giac', 'khieu_nai', 'phan_anh', 'de_xuat'];

        function laNhom(x: string): x is Nhom {
          return (CAC_NHOM as string[]).includes(x);
        }

        function demTheoNhom(ds: { nhom: string }[]): Record<Nhom, number> {
          const kq: Record<Nhom, number> = { to_giac: 0, khieu_nai: 0, phan_anh: 0, de_xuat: 0 };
          let la = 0;
          for (const t of ds) {
            if (laNhom(t.nhom)) kq[t.nhom] += 1;
            else la += 1;
          }
          if (la > 0) console.log('bỏ qua ' + la + ' tin nhóm lạ');
          return kq;
        }

        console.log(demTheoNhom([{ nhom: 'to_giac' }, { nhom: 'gop-y' }]));
      `,
      giai_thich: 'Khởi tạo đủ bốn khoá bằng 0 là cách viết duy nhất mà `tsc` chấp nhận với kiểu `Record<Nhom, number>`: thiếu một khoá là lỗi lúc dựng. Hàm `laNhom` có kiểu trả về đặc biệt `x is Nhom` (“hàm canh kiểu”, [[47]] học kỹ): sau khi qua `if (laNhom(t.nhom))`, TypeScript biết `t.nhom` là một trong bốn nhóm nên cho phép `kq[t.nhom]`. Nhóm lạ bị **đếm và báo**, không bị nuốt im lặng: đó là dấu hiệu máy chủ và giao diện đang lệch phiên bản, người bảo trì cần thấy.',
      goi_y: ['`const kq: Record<Nhom, number> = { to_giac: 0, khieu_nai: 0, phan_anh: 0, de_xuat: 0 };`', 'Kiểm nhóm hợp lệ bằng một mảng allow-list: `[\'to_giac\', …].includes(t.nhom)`.', 'Đếm nhóm lạ vào biến `la`; sau vòng lặp `if (la > 0) console.log(\'bỏ qua \' + la + \' tin nhóm lạ\')`.'],
      kiem: [
        { goi: 'demTheoNhom', vao: [[]], ra: { to_giac: 0, khieu_nai: 0, phan_anh: 0, de_xuat: 0 }, bao: 'Chưa có tin nào vẫn phải đủ bốn khoá.' },
        { goi: 'demTheoNhom', vao: [[{ nhom: 'to_giac' }, { nhom: 'phan_anh' }, { nhom: 'to_giac' }]], ra: { to_giac: 2, khieu_nai: 0, phan_anh: 1, de_xuat: 0 } },
        { goi: 'demTheoNhom', vao: [[{ nhom: 'gop-y' }, { nhom: '__proto__' }, { nhom: 'de_xuat' }]], ra: { to_giac: 0, khieu_nai: 0, phan_anh: 0, de_xuat: 1 }, bao: 'Nhóm lạ không được thành khoá mới.' },
        { log: 'bỏ qua 1 tin nhóm lạ' },
        { log: '{ to_giac: 1, khieu_nai: 0, phan_anh: 0, de_xuat: 0 }' },
        { ma_co: 'Record<Nhom, number>', ten: 'kiểu trả về Record<Nhom, number>' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'TypeScript Handbook: The Basics', url: 'https://www.typescriptlang.org/docs/handbook/2/basic-types.html', loai: 'doc' },
      { ten: 'TypeScript Handbook: Everyday Types', url: 'https://www.typescriptlang.org/docs/handbook/2/everyday-types.html', loai: 'doc' },
      { ten: 'TypeScript Handbook: Object Types', url: 'https://www.typescriptlang.org/docs/handbook/2/objects.html', loai: 'doc' },
      { ten: 'TypeScript Playground: gõ mã, thấy lỗi kiểu ngay trên trình duyệt', url: 'https://www.typescriptlang.org/play', loai: 'cong-cu' },
      { ten: 'YouTube: TypeScript cơ bản (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=typescript+c%C6%A1+b%E1%BA%A3n+cho+ng%C6%B0%E1%BB%9Di+m%E1%BB%9Bi', loai: 'video' }
    ] }
  ]
};
