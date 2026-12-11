'use strict';
const { ma } = require('../../cong-cu');

const KIEU_47T2 = ma`
  type TrangThai = 'pending_review' | 'received' | 'processing' | 'resolved' | 'rejected' | 'spam';

  interface Buoc {
    status: TrangThai;
    done: boolean;
  }

  interface KetQua {
    code: string;
    status: TrangThai;
    createdAt: string;
    steps: Buoc[];
    rejectionReason?: string;
  }

`;

module.exports = {
  n: 47,
  muc_tieu: [
    'Dùng kiểu hợp (`A | B`) và kiểu chuỗi cố định để mô tả “chỉ một trong mấy giá trị này”; thu hẹp kiểu bằng `if`, `switch`, `typeof`, `in`',
    'Sống chung với `null`, `undefined`: `?.`, `??`, và vì sao `||` có thể biến cấu hình “tắt” thành “bật” (fail-open)',
    'Dùng `unknown` cho dữ liệu chưa kiểm; viết hàm canh kiểu `x is T` để kiểm dữ liệu máy chủ trả về',
    'Đọc `apiFetch<T>` và `loiGuiDeHieu` của dự án: kiểu tham số `<T>` là lời hứa, không phải phép kiểm'
  ],
  hoc: [
    { k: 'p', t: '[[46]] bạn viết kiểu “một thứ”: chuỗi, số, một đối tượng. Dữ liệu thật thì hay là “một trong mấy thứ”: trạng thái là một trong sáu chuỗi, số điện thoại có thể chưa nhập, kết quả gửi có thể thành công hoặc hỏng theo ba kiểu. Hôm nay học cách nói những điều đó bằng kiểu, và cách TypeScript ép bạn xử lý **mọi** trường hợp.' },

    { k: 'h', t: 'Kiểu hợp: “hoặc cái này, hoặc cái kia”' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/types/tracking.ts
      export type TrackingStatus = 'pending_review' | 'received' | 'processing' | 'resolved' | 'rejected' | 'spam';

      // src/services/trackingService.ts
      export interface ChatMessageItem {
        id: number;
        sender_type: 'staff' | 'reporter';   // chỉ hai giá trị
        message: string;
        created_at: string;
      }
    ` },
    { k: 'ds', t: [
      'Dấu `|` đọc là “hoặc”. `\'staff\' | \'reporter\'` là kiểu chỉ nhận đúng hai chuỗi đó; viết `sender_type: \'admin\'` là lỗi lúc dựng.',
      'Kiểu chuỗi cố định thay cho “chuỗi bất kỳ” bắt được lỗi gõ nhầm: `\'procesing\'` (thiếu một chữ s) đỏ ngay, thay vì âm thầm không khớp `if` nào.',
      'Đây là allow-list viết bằng kiểu. Nhưng nhớ [[46]]: kiểu biến mất lúc chạy. Máy chủ **vẫn** phải kiểm trạng thái gửi lên bằng mã thật (luật 5, “Allow-list, không deny-list.”).'
    ] },
    { k: 'h', t: 'Thu hẹp kiểu (narrowing)' },
    { k: 'ma', ngon: 'ts', t: ma`
      function moTa(x: string | number): string {
        if (typeof x === 'number') {
          return x.toFixed(0);        // ở đây TypeScript biết x là number
        }
        return x.trim();              // còn lại chỉ có thể là string
      }

      function nhan(s: TrackingStatus): string {
        switch (s) {
          case 'resolved': return 'Đã giải quyết';
          case 'rejected': return 'Từ chối';
          default:         return 'Đang xử lý';
        }
      }
    ` },
    { k: 'p', t: 'Sau một phép kiểm (`typeof`, `===`, `in`, `Array.isArray`, `instanceof`), TypeScript **thu hẹp** kiểu trong nhánh đó. Bạn dùng được `toFixed` vì đã chứng minh `x` là số. Cách này không có phép màu: nó chỉ đọc chính những câu `if` bạn vẫn phải viết.' },

    { k: 'h', t: 'null an toàn: strictNullChecks' },
    { k: 'p', t: 'Với `"strict": true` trong `tsconfig.json`, kiểu `string` **không** chứa `null`. Muốn “có thể chưa có” thì phải nói rõ: `string | null`. Từ đó, mỗi lần dùng, TypeScript bắt bạn kiểm trước. Lỗi “Cannot read properties of null” mà bạn gặp ở [[33]] gần như biến mất khỏi mã giao diện.' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/utils/vaiTro.ts
      export const LANH_DAO = ['admin', 'manager'] as const;

      export function laLanhDao(role: string | null | undefined): boolean {
        return (LANH_DAO as readonly string[]).includes(role ?? '');
      }

      // src/services/api.ts
      headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) }
    ` },
    { k: 'bang', dau: ['Cú pháp', 'Nghĩa', 'Ví dụ'], dong: [
      ['`a?.b`', 'Nếu `a` là `null`/`undefined` thì cả biểu thức là `undefined`, không ném lỗi', '`options?.headers`'],
      ['`a ?? b`', 'Lấy `a`, **chỉ khi** `a` là `null`/`undefined` mới lấy `b`', '`role ?? \'\'`'],
      ['`a || b`', 'Lấy `a`, khi `a` là **bất kỳ giá trị “sai” nào** (`0`, `\'\'`, `false`, `null`…) thì lấy `b`', '`data?.error || \'Lỗi máy chủ\'`'],
      ['`a!`', '“Tôi chắc chắn không null”: tắt kiểm, **tránh dùng**', ''],
      ['`as const`', 'Mảng/đối tượng chỉ đọc, giữ nguyên từng giá trị cố định', '`[\'admin\', \'manager\'] as const`']
    ] },
    { k: 'canh', t: '`||` và `??` khác nhau đúng ở những giá trị như `0` và chuỗi rỗng, và chỗ khác đó có thể thành lỗ hổng. Giả sử lãnh đạo đặt `soAnhToiDa = 0` để **tắt** nhận ảnh (ví dụ khi bộ kiểm ảnh đang hỏng). Mã viết `cauHinh.soAnhToiDa || 3` biến số 0 thành 3: tắt hoá bật, không ai hay. Đó là **fail-open**. Viết `?? 3` thì chỉ khi **chưa cấu hình** mới lấy mặc định. Luật 1: “Fail-safe, không fail-open.”' },

    { k: 'h', t: 'unknown: dữ liệu chưa kiểm' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/utils/loiGui.ts (rút gọn)
      type LoiCoNguon = Error & { tuMayChu?: boolean; status?: number };

      export function loiGuiDeHieu(e: unknown): Error {
        if (e instanceof Error && (e as LoiCoNguon).tuMayChu === true) {
          const status = (e as LoiCoNguon).status ?? 0;
          if (status < 500 || e.message.includes('113')) return e;   // lời máy chủ: giữ
        }
        return new Error(LOI_GUI_THAT_BAI);                          // mọi thứ khác: một câu có 113
      }
    ` },
    { k: 'ds', t: [
      'Thứ bị `throw` có thể là **bất cứ gì** (một chuỗi, một số, một đối tượng lạ), nên tham số là `unknown`, không phải `Error`. `unknown` khác `any`: không dùng được gì cho tới khi bạn kiểm (`e instanceof Error`).',
      '`Error & { … }` là **kiểu giao**: một `Error` có thêm hai trường. `apiFetch` gắn hai trường đó vào lỗi nó ném ra ([[40]]).',
      'Đọc cách hàm này chọn: máy chủ **có** trả lời kèm lý do và lý do đó là lỗi người dùng sửa được (4xx) thì giữ; còn lại, **kể cả loại lỗi chưa ai nghĩ tới**, đều ra một câu cố định có số 113. Mặc định là đường an toàn nhất cho người đang cần báo tin khẩn.'
    ] },

    { k: 'h', t: 'Kiểu cho dữ liệu API: <T> chỉ là lời hứa' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/services/api.ts
      export async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
        const res = await fetch(\`\${API_URL}\${path}\`, { … });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw Object.assign(new Error(data?.error || \`Lỗi máy chủ (\${res.status})\`), { … });
        return data as T;
      }

      // src/services/trackingService.ts
      return apiFetch<TrackingResult>(\`/api/tracking/\${encodeURIComponent(code)}\`);
    ` },
    { k: 'p', t: '`<T>` là **tham số kiểu** (generic): người gọi tự nói “lần này dữ liệu là `TrackingResult`”. Nhìn dòng cuối của `apiFetch`: `return data as T`. Không có phép kiểm nào. Nếu máy chủ đời cũ trả thiếu trường `steps`, TypeScript vẫn tin là có, và trang vỡ khi vẽ dòng thời gian. Dự án chấp nhận điều này vì máy chủ là **của mình**, cùng kho mã, cùng đợt triển khai. Với dữ liệu từ nơi **không** tin được (localStorage, tệp người dùng tải lên, dịch vụ bên ngoài) thì phải tự kiểm, bằng một **hàm canh kiểu**:' },
    { k: 'ma', ngon: 'ts', t: ma`
      function laDanhSachMa(x: unknown): x is string[] {
        return Array.isArray(x) && x.every((m) => typeof m === 'string' && /^[A-Z0-9]{6}$/.test(m));
      }

      const tho: unknown = JSON.parse(raw);
      if (laDanhSachMa(tho)) {
        tho.forEach((m) => console.log(m.toLowerCase()));   // ở đây tho là string[]
      }
    ` },
    { k: 'p', t: 'Kiểu trả về `x is string[]` nói với TypeScript: “hàm này trả `true` nghĩa là `x` đúng là `string[]`”. Phép kiểm **thật** nằm trong thân hàm và chạy lúc chạy; TypeScript chỉ tin theo. Viết sai thân hàm (quên kiểm từng phần tử) thì TypeScript vẫn tin, nên hàm canh kiểu phải có test riêng.' },
    { k: 'du-an', t: 'Chạy `grep -rn " is [A-Z]" src --include=*.ts --include=*.tsx` để thấy các hàm canh kiểu của dự án, và `grep -rn "catch (e: unknown)\\|catch (e)" src | wc -l` để đếm chỗ bắt lỗi. Lúc viết bài, `src/` dùng `unknown` ở các chỗ đọc dữ liệu ngoài; con số cụ thể bạn tự đếm.' }
  ],
  lam: [
    { k: 'thu', id: '47t', loai: 'ts',
      de: 'Máy chủ trả cấu hình đơn vị dạng `{ soAnhToiDa?, tenDonVi?, ghiChu? }`, trường nào cũng có thể vắng hoặc `null`; cả đối tượng cũng có thể là `null`. Viết `layCauHinh(tho)` trả `{ soAnhToiDa, tenDonVi, ghiChuNoiBo }` với mặc định: `soAnhToiDa` là `3`, `tenDonVi` là `\'Công an phường\'`, `ghiChuNoiBo` lấy từ `tho.ghiChu.noiBo`, không có thì `\'\'`. Quan trọng: lãnh đạo đặt `soAnhToiDa: 0` là để **tắt** nhận ảnh, phải giữ nguyên số 0. Viết kiểu cho tham số và giá trị trả về.',
      mau: ma`
        function layCauHinh(tho) {
          return {
            soAnhToiDa: tho.soAnhToiDa || 3,          // 0 thành 3: tắt hoá bật
            tenDonVi: tho.tenDonVi || 'Công an phường',
            ghiChuNoiBo: tho.ghiChu.noiBo             // ghiChu null là vỡ
          };
        }

        console.log(layCauHinh({ soAnhToiDa: 0 }).soAnhToiDa);
      `,
      giai: ma`
        interface CauHinhTho {
          soAnhToiDa?: number | null;
          tenDonVi?: string | null;
          ghiChu?: { noiBo?: string | null } | null;
        }

        interface CauHinh {
          soAnhToiDa: number;
          tenDonVi: string;
          ghiChuNoiBo: string;
        }

        function layCauHinh(tho: CauHinhTho | null): CauHinh {
          return {
            soAnhToiDa: tho?.soAnhToiDa ?? 3,
            tenDonVi: tho?.tenDonVi ?? 'Công an phường',
            ghiChuNoiBo: tho?.ghiChu?.noiBo ?? ''
          };
        }

        console.log(layCauHinh({ soAnhToiDa: 0 }).soAnhToiDa);
      `,
      giai_thich: '`?.` đi qua từng tầng có thể vắng mà không ném lỗi; `??` chỉ thay khi giá trị **thật sự chưa có** (`null`/`undefined`). Với `||`, số `0` (tắt ảnh) bị coi như “chưa có” và đổi thành 3: cấu hình an toàn của lãnh đạo bị lật ngược trong im lặng. Đây là dạng fail-open khó thấy nhất vì không có lỗi nào được in ra. Chuỗi rỗng cũng vậy: `?? \'Công an phường\'` giữ chuỗi rỗng nếu máy chủ cố ý gửi chuỗi rỗng; muốn coi chuỗi rỗng là chưa có thì phải viết rõ ý đó ra.',
      goi_y: ['Kiểu tham số: một `interface` có ba trường tuỳ chọn, mỗi trường `… | null`; cả tham số là `CauHinhTho | null`.', '`tho?.soAnhToiDa ?? 3` chứ không phải `||`.', '`tho?.ghiChu?.noiBo ?? \'\'` đi qua hai tầng có thể vắng.'],
      kiem: [
        { log: '0', bao: 'soAnhToiDa: 0 phải giữ là 0.' },
        { goi: 'layCauHinh', vao: [{ soAnhToiDa: 0 }], ra: { soAnhToiDa: 0, tenDonVi: 'Công an phường', ghiChuNoiBo: '' } },
        { goi: 'layCauHinh', vao: [null], ra: { soAnhToiDa: 3, tenDonVi: 'Công an phường', ghiChuNoiBo: '' }, bao: 'Cả đối tượng là null: dùng toàn bộ mặc định, không ném lỗi.' },
        { goi: 'layCauHinh', vao: [{ soAnhToiDa: null, tenDonVi: 'Công an phường Mẫu', ghiChu: null }], ra: { soAnhToiDa: 3, tenDonVi: 'Công an phường Mẫu', ghiChuNoiBo: '' } },
        { goi: 'layCauHinh', vao: [{ soAnhToiDa: 5, ghiChu: { noiBo: 'Trực ban đêm: tổ 2' } }], ra: { soAnhToiDa: 5, tenDonVi: 'Công an phường', ghiChuNoiBo: 'Trực ban đêm: tổ 2' } },
        { goi: 'layCauHinh', vao: [{ ghiChu: {} }], ra: { soAnhToiDa: 3, tenDonVi: 'Công an phường', ghiChuNoiBo: '' } },
        { ma_khong: '||', ten: 'không dùng || cho giá trị mặc định' },
        { ma_co: '??', ten: 'dùng ??' },
        { ma_co: '| null', ten: 'kiểu có ghi rõ | null' }
      ] },
    { k: 'thu', id: '47t2', loai: 'ts',
      de: 'Kết quả tra cứu đọc lại từ bộ nhớ đệm trên máy là dữ liệu **không tin được**. Viết hàm canh kiểu `laKetQua(x: unknown): x is KetQua` (kiểu `KetQua` cho sẵn ở đầu bài). Đúng khi: `x` là đối tượng (không `null`, không phải mảng); `code` là chuỗi khớp `/^[A-Z0-9]{6}$/`; `status` thuộc **đúng sáu** trạng thái; `createdAt` là chuỗi; `steps` là mảng mà mỗi phần tử là đối tượng có `status` hợp lệ và `done` là boolean. Rồi viết `docKetQua(tho: unknown): KetQua | null` trả chính `tho` nếu hợp lệ, không thì `null`.',
      mau: KIEU_47T2 + ma`
        function laKetQua(x: unknown): x is KetQua {
          return typeof x === 'object';          // null và mảng cũng là 'object'; không kiểm gì thêm
        }

        function docKetQua(tho: unknown): KetQua | null {
          return tho as KetQua;                  // "tin tôi đi"
        }
      `,
      giai: KIEU_47T2 + ma`
        const CAC_TRANG_THAI: TrangThai[] = ['pending_review', 'received', 'processing', 'resolved', 'rejected', 'spam'];

        function laTrangThai(s: unknown): s is TrangThai {
          return typeof s === 'string' && (CAC_TRANG_THAI as string[]).includes(s);
        }

        function laDoiTuong(x: unknown): x is Record<string, unknown> {
          return typeof x === 'object' && x !== null && !Array.isArray(x);
        }

        function laKetQua(x: unknown): x is KetQua {
          if (!laDoiTuong(x)) return false;
          if (typeof x.code !== 'string' || !/^[A-Z0-9]{6}$/.test(x.code)) return false;
          if (!laTrangThai(x.status)) return false;
          if (typeof x.createdAt !== 'string') return false;
          if (!Array.isArray(x.steps)) return false;
          return x.steps.every((b) => laDoiTuong(b) && laTrangThai(b.status) && typeof b.done === 'boolean');
        }

        function docKetQua(tho: unknown): KetQua | null {
          return laKetQua(tho) ? tho : null;
        }
      `,
      giai_thich: 'Ba cái bẫy của `typeof x === \'object\'`: `null` cũng là `\'object\'` (lỗi lịch sử của JavaScript), mảng cũng là `\'object\'`, và đối tượng rỗng `{}` cũng qua. Hàm canh kiểu tốt kiểm **từng trường bạn sẽ dùng**, kiểu và cả dạng (mã đúng 6 ký tự, trạng thái thuộc allow-list). Tách `laTrangThai`, `laDoiTuong` thành hàm nhỏ để dùng lại cho từng bước. Trường tuỳ chọn `rejectionReason` không cần kiểm ở đây vì nơi dùng nó đã phải xử lý trường hợp vắng.',
      goi_y: ['Viết `laDoiTuong(x)`: `typeof x === \'object\' && x !== null && !Array.isArray(x)`; kiểu trả về `x is Record<string, unknown>` để đọc được `x.code`.', 'Allow-list trạng thái: mảng sáu chuỗi rồi `.includes(s)`, trước đó kiểm `typeof s === \'string\'`.', '`x.steps.every((b) => laDoiTuong(b) && laTrangThai(b.status) && typeof b.done === \'boolean\')`'],
      kiem: [
        { goi: 'laKetQua', vao: [{ code: 'K7MX4P', status: 'processing', createdAt: '2026-03-02T08:15:00Z', steps: [{ status: 'received', done: true }, { status: 'processing', done: false }] }], ra: true },
        { goi: 'laKetQua', vao: [{ code: 'K7MX4P', status: 'received', createdAt: '2026-03-02T08:15:00Z', steps: [] }], ra: true },
        { goi: 'laKetQua', vao: [null], ra: false, bao: '`typeof null` là \'object\'.' },
        { goi: 'laKetQua', vao: [[]], ra: false, bao: 'Mảng cũng là \'object\'.' },
        { goi: 'laKetQua', vao: [{ code: 'K7MX4P', status: 'hacked', createdAt: 'x', steps: [] }], ra: false, bao: 'Trạng thái ngoài allow-list.' },
        { goi: 'laKetQua', vao: [{ code: 'k7mx4p', status: 'received', createdAt: 'x', steps: [] }], ra: false },
        { goi: 'laKetQua', vao: [{ code: 'K7MX4P', status: 'received', createdAt: 'x' }], ra: false, bao: 'Thiếu steps.' },
        { goi: 'laKetQua', vao: [{ code: 'K7MX4P', status: 'received', createdAt: 'x', steps: [{ status: 'received', done: 'yes' }] }], ra: false, bao: 'done phải là boolean.' },
        { goi: 'laKetQua', vao: [{ code: 'K7MX4P', status: 'received', createdAt: 'x', steps: [null] }], ra: false },
        { goi: 'docKetQua', vao: [{ code: 'Q2WN8R', status: 'spam', createdAt: 'x', steps: [] }], ra: { code: 'Q2WN8R', status: 'spam', createdAt: 'x', steps: [] } },
        { goi: 'docKetQua', vao: ['{"code":"Q2WN8R"}'], ra: null },
        { ma_co: 'x is KetQua', ten: 'laKetQua là hàm canh kiểu' },
        { ma_co: 'KetQua | null', ten: 'docKetQua trả KetQua | null' }
      ] },
    { k: 'may', tieu: 'Thấy null an toàn và || với ?? trên máy', buoc: [
      'Trong thư mục tập `~/thu-ts` của [[46]], tạo `null.ts`: `function dai(s: string | null) { return s.length; }`. Chạy `npx tsc --noEmit --strict null.ts`: lỗi “\'s\' is possibly \'null\'”. Sửa bằng `return s?.length ?? 0;` rồi chạy lại.',
      'Chạy `npx tsc --noEmit null.ts` (bỏ `--strict`): lỗi biến mất. Đó là lý do dự án bật `"strict": true`.',
      'Mở Console của trình duyệt, gõ lần lượt `0 || 3`, `0 ?? 3`, `\'\' || \'mặc định\'`, `\'\' ?? \'mặc định\'`, `null ?? 3`. Ghi lại kết quả và giải thích bằng lời của bạn.',
      'Trong kho dự án: `grep -rn "|| 3\\||| 0\\||| \'\'" src server/src | head -20`. Với mỗi dòng tìm được, hỏi: nếu giá trị bên trái hợp lệ là `0` hay chuỗi rỗng thì có bị lật không? (Chỉ đọc, **không sửa**: thấy chỗ đáng ngờ thì ghi vào sổ, luật 9.)',
      'Mở `src/utils/loiGui.ts` và `server/tests/loi-gui-de-hieu.test.js` (nếu có). Đọc test: những loại lỗi nào được thử, câu nào phải chứa 113.'
    ] }
  ],
  kiem: [
    { id: '47a', hoi: 'Kiểu `\'staff\' | \'reporter\'` nghĩa là gì?', chon: ['Một chuỗi bất kỳ', 'Một mảng hai chuỗi', 'Chỉ nhận đúng một trong hai chuỗi đó', 'Một đối tượng có hai trường'], dung: 2, giai: 'Kiểu hợp các chuỗi cố định: allow-list viết bằng kiểu, bắt lỗi gõ nhầm lúc dựng.' },
    { id: '47b', hoi: '`cauHinh.soAnhToiDa || 3` có vấn đề gì khi lãnh đạo đặt `soAnhToiDa = 0` để tắt nhận ảnh?', chon: ['`0 || 3` là 3: cấu hình tắt bị lật thành bật mà không ai hay (fail-open); phải dùng `?? 3`', 'Không vấn đề gì', 'Ném lỗi vì 0 không phải số', 'Trả về `null`'], dung: 0, giai: '`||` coi mọi giá trị “sai” (0, chuỗi rỗng, false) là chưa có. `??` chỉ thay khi null/undefined.' },
    { id: '47c', hoi: '`options?.headers` làm gì khi `options` là `undefined`?', chon: ['Ném lỗi TypeError', 'Trả về `{}`', 'Trả về `null`', 'Trả về `undefined`, không ném lỗi'], dung: 3, giai: '`?.` dừng chuỗi truy cập và trả undefined khi gặp null/undefined.' },
    { id: '47d', hoi: 'Vì sao tham số của `loiGuiDeHieu` là `unknown` chứ không phải `Error`?', chon: ['Vì `Error` chạy chậm', 'Vì thứ bị `throw` có thể là bất cứ gì; `unknown` buộc kiểm (`instanceof Error`) trước khi dùng', 'Vì TypeScript không có kiểu `Error`', 'Vì máy chủ gửi `unknown`'], dung: 1, giai: 'Một chuỗi, một số, một đối tượng lạ đều `throw` được. `unknown` an toàn hơn `any` vì không cho dùng khi chưa kiểm.' },
    { id: '47e', hoi: '`apiFetch<TrackingResult>(…)` có kiểm dữ liệu máy chủ trả về đúng dạng `TrackingResult` không?', chon: ['Có, nhờ `<TrackingResult>`', 'Có, nhưng chỉ ở chế độ strict', 'Không: bên trong chỉ là `return data as T`, một lời hứa không ai kiểm', 'Không, nhưng `res.json()` tự kiểm'], dung: 2, giai: 'Dự án chấp nhận vì máy chủ là của mình. Dữ liệu từ nơi không tin được thì phải tự kiểm bằng hàm canh kiểu.' },
    { id: '47f', hoi: '`typeof x === \'object\'` đúng với những giá trị nào sau đây?', chon: ['Chỉ đối tượng thường', 'Đối tượng thường và mảng, nhưng không có null', 'Chỉ null', 'Đối tượng thường, mảng, và cả `null`'], dung: 3, giai: 'Vì vậy hàm kiểm đối tượng phải thêm `x !== null && !Array.isArray(x)`.' },
    { id: '47g', hoi: 'Hàm có kiểu trả về `x is KetQua` khác gì hàm trả `boolean`?', chon: ['Sau khi hàm trả true, TypeScript coi `x` là `KetQua` trong nhánh đó; phép kiểm thật vẫn do thân hàm làm', 'TypeScript tự sinh phép kiểm từ interface', 'Hàm chạy nhanh hơn', 'Không khác gì'], dung: 0, giai: 'Thân hàm viết sai thì TypeScript vẫn tin. Hàm canh kiểu cần test riêng.' },
    { id: '47h', hoi: 'Trong `loiGuiDeHieu`, lỗi mạng (máy chủ không trả lời) cho ra câu gì?', chon: ['Nguyên văn “Failed to fetch”', 'Một câu cố định có số 113, vì mọi lỗi không có lời máy chủ đều đi về đường an toàn nhất', 'Không báo gì', 'Mã lỗi HTTP'], dung: 1, giai: 'Thà báo chung mà chắc chắn chỉ đường 113, còn hơn đoán từng loại lỗi rồi sót.' }
  ],
  them: [
    { k: 'thu', id: '47u', loai: 'ts', cao: true,
      de: 'Kết quả gửi tin có ba dạng, phân biệt bằng trường `kieu` (gọi là **kiểu hợp có nhãn**, discriminated union): `{ kieu: \'ok\', ma: string, pin?: string }`, `{ kieu: \'loi\', status: number, loi: string }`, `{ kieu: \'mat-mang\' }`. Khai báo kiểu `KetQuaGui` và viết `loiChoNguoiDan(k: KetQuaGui): string` theo đúng luật của `loiGui.ts`: `ok` → `\'Đã gửi. Mã tra cứu: \' + ma`, có `pin` thì thêm `\' · PIN: \' + pin`; `loi` với `status < 500` → nguyên văn `loi`; `loi` với `status >= 500` mà `loi` có chứa `\'113\'` → nguyên văn; mọi trường hợp còn lại (kể cả `kieu` lạ lúc chạy) → hằng `LOI_GUI_THAT_BAI`. Dùng `switch (k.kieu)`, và ở nhánh `default` gán `k` vào một biến kiểu `never` để `tsc` báo lỗi nếu sau này thêm dạng thứ tư mà quên xử lý.',
      mau: ma`
        const LOI_GUI_THAT_BAI = 'Gửi thất bại — Vấn đề khẩn cấp liên hệ ngay 113 để được giải quyết.';

        function loiChoNguoiDan(k) {
          if (k.kieu === 'ok') return 'Đã gửi. Mã tra cứu: ' + k.ma;
          return k.loi;                         // mất mạng thì k.loi là undefined
        }
      `,
      giai: ma`
        const LOI_GUI_THAT_BAI = 'Gửi thất bại — Vấn đề khẩn cấp liên hệ ngay 113 để được giải quyết.';

        type KetQuaGui =
          | { kieu: 'ok'; ma: string; pin?: string }
          | { kieu: 'loi'; status: number; loi: string }
          | { kieu: 'mat-mang' };

        function loiChoNguoiDan(k: KetQuaGui): string {
          switch (k.kieu) {
            case 'ok':
              return 'Đã gửi. Mã tra cứu: ' + k.ma + (k.pin ? ' · PIN: ' + k.pin : '');
            case 'loi':
              if (k.status < 500 || k.loi.includes('113')) return k.loi;
              return LOI_GUI_THAT_BAI;
            case 'mat-mang':
              return LOI_GUI_THAT_BAI;
            default: {
              const conSot: never = k;          // thêm dạng mới mà quên xử lý: tsc báo ở đây
              void conSot;
              return LOI_GUI_THAT_BAI;          // lúc chạy gặp dạng lạ: vẫn ra đường an toàn
            }
          }
        }
      `,
      giai_thich: 'Trong `case \'ok\'`, TypeScript biết `k` có `ma` và có thể có `pin`; trong `case \'loi\'` thì biết có `status` và `loi`. Đó là thu hẹp theo nhãn. Dòng `const conSot: never = k` là mẹo kiểm “đã xử lý hết”: nếu mọi dạng đều có `case`, ở `default` kiểu của `k` là `never` (không còn gì), gán được. Thêm dạng `{ kieu: \'qua-nhanh\' }` mà quên `case`: dòng đó đỏ lên lúc dựng. Còn lúc **chạy**, dữ liệu lạ vẫn đi vào `default` và nhận câu có 113: kiểu bảo vệ người viết mã, nhánh mặc định bảo vệ người dân.',
      goi_y: ['Kiểu hợp ba đối tượng, mỗi cái có `kieu` là một chuỗi cố định khác nhau.', '`case \'loi\': if (k.status < 500 || k.loi.includes(\'113\')) return k.loi; return LOI_GUI_THAT_BAI;`', '`default: { const conSot: never = k; void conSot; return LOI_GUI_THAT_BAI; }`'],
      kiem: [
        { goi: 'loiChoNguoiDan', vao: [{ kieu: 'ok', ma: 'K7MX4P' }], ra: 'Đã gửi. Mã tra cứu: K7MX4P' },
        { goi: 'loiChoNguoiDan', vao: [{ kieu: 'ok', ma: 'K7MX4P', pin: '482915' }], ra: 'Đã gửi. Mã tra cứu: K7MX4P · PIN: 482915' },
        { goi: 'loiChoNguoiDan', vao: [{ kieu: 'loi', status: 429, loi: 'Bà con gửi quá nhanh, thử lại sau ít phút.' }], ra: 'Bà con gửi quá nhanh, thử lại sau ít phút.' },
        { goi: 'loiChoNguoiDan', vao: [{ kieu: 'loi', status: 500, loi: 'Lỗi máy chủ, thử lại sau' }], ra: 'Gửi thất bại — Vấn đề khẩn cấp liên hệ ngay 113 để được giải quyết.', bao: '5xx mà lời không chỉ đường 113: dùng câu cố định.' },
        { goi: 'loiChoNguoiDan', vao: [{ kieu: 'loi', status: 503, loi: 'Hệ thống tạm dừng nhận tin. Việc khẩn gọi 113.' }], ra: 'Hệ thống tạm dừng nhận tin. Việc khẩn gọi 113.' },
        { goi: 'loiChoNguoiDan', vao: [{ kieu: 'mat-mang' }], ra: 'Gửi thất bại — Vấn đề khẩn cấp liên hệ ngay 113 để được giải quyết.' },
        { goi: 'loiChoNguoiDan', vao: [{ kieu: 'la-hoac' }], ra: 'Gửi thất bại — Vấn đề khẩn cấp liên hệ ngay 113 để được giải quyết.', bao: 'Dạng lạ lúc chạy: vẫn ra câu có 113.' },
        { ma_co: ': never', ten: 'có kiểm “đã xử lý hết” bằng never' },
        { ma_co: 'switch', ten: 'dùng switch theo nhãn' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'TypeScript Handbook: Narrowing (thu hẹp kiểu, never)', url: 'https://www.typescriptlang.org/docs/handbook/2/narrowing.html', loai: 'doc' },
      { ten: 'TypeScript Handbook: Generics', url: 'https://www.typescriptlang.org/docs/handbook/2/generics.html', loai: 'doc' },
      { ten: 'MDN: Nullish coalescing operator (??)', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Nullish_coalescing', loai: 'doc' },
      { ten: 'MDN: Optional chaining (?.)', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Optional_chaining', loai: 'doc' },
      { ten: 'YouTube: TypeScript union types và narrowing (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=typescript+union+types+narrowing', loai: 'video' }
    ] }
  ]
};
