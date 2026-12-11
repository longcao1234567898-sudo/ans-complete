'use strict';
const { ma } = require('../../cong-cu');

module.exports = {
  n: 30,
  muc_tieu: [
    'Khai báo hàm theo ba cách (function, biểu thức, mũi tên); dùng tham số, giá trị mặc định, return',
    'Nhận tuỳ chọn bằng một đối tượng có giá trị mặc định, và kiểm tham số ngay đầu hàm cho chắc',
    'Hiểu phạm vi biến và closure: hàm nhớ các biến nơi nó sinh ra; đọc được hàm sinh hàm taoNhoTam',
    'Phân biệt hàm thuần và hàm có tác dụng phụ; truyền hàm làm tham số; tiêm đồng hồ để kiểm thử'
  ],
  hoc: [
    { k: 'p', t: '**Hàm** là một việc được gói lại, đặt tên, dùng lại nhiều lần. Bạn đã gọi rất nhiều hàm (`console.log`, `trim`, `normalize`) và đã tự viết vài hàm ở hai ngày trước. Dự án là hàng trăm hàm nhỏ, mỗi hàm làm **một** việc: `dangTim`, `sanitizeText`, `laLanhDao`, `doanMucKhan`. Hôm nay học viết hàm cho **tốt**: dễ đọc, khó dùng sai, dễ kiểm thử.' },

    { k: 'h', t: 'Ba cách viết một hàm' },
    { k: 'ma', ngon: 'js', t: ma`
      // 1. Khai báo hàm
      function laLanhDao(staff) {
        return LANH_DAO.includes(staff?.role);
      }

      // 2. Biểu thức hàm, gán vào hằng
      const catKhoa = function (loai, giaTri) {
        return \`\${loai}:\${String(giaTri).slice(0, 64)}\`;
      };

      // 3. Hàm mũi tên: gọn, hay dùng cho hàm ngắn và hàm truyền đi
      const trungKhoa = (e) => e?.code === 'ER_DUP_ENTRY' || e?.errno === 1062;
      const ngu = (ms) => new Promise((r) => setTimeout(r, ms));
    ` },
    { k: 'ds', t: [
      'Hàm mũi tên chỉ có **một biểu thức** sau `=>` thì **tự trả về** biểu thức đó, không cần chữ `return`. Có ngoặc nhọn `{ … }` thì phải viết `return`.',
      'Hai dòng `trungKhoa` và `ngu` ở trên lấy nguyên từ `server/src/lib/giu-cho-gui.js`. `trungKhoa(e)` trả về đúng/sai: lỗi này có phải “trùng khoá” không.',
      'Đặt tên theo lối dự án: hàm là **động từ** (`dangTim`, `docTran`, `catKhoa`); hàm trả về đúng/sai bắt đầu bằng **`la`** hay **`co`** (`laLanhDao`, `coKhop`, `coTuCam`), đọc lên thành câu hỏi: “là lãnh đạo?”, “có khớp?”.',
      'Hàm khai báo kiểu 1 dùng được cả ở dòng **phía trên** chỗ khai báo. Kiểu 2 và 3 thì không: gọi trước dòng `const` là lỗi.'
    ] },

    { k: 'h', t: 'Tham số, giá trị mặc định, return' },
    { k: 'ma', ngon: 'js', t: ma`
      export function sanitizeText(text, maxLength = CONTENT_MAX_LENGTH) { … }

      sanitizeText(noiDung);            // maxLength = CONTENT_MAX_LENGTH
      sanitizeText(hoTen, 100);         // maxLength = 100
    ` },
    { k: 'ds', t: [
      'Thiếu đối số thì tham số là `undefined`; có giá trị mặc định thì dùng giá trị đó. Thừa đối số thì bị bỏ qua, **không báo lỗi**: gõ nhầm số đối số là lỗi im lặng.',
      'Hàm không có `return` (hoặc `return;` trống) trả về `undefined`. Mã mẫu in ra `undefined` thường là do quên `return`.',
      '`return` kết thúc hàm ngay lập tức: đó là lý do “trả về sớm” ([[29]]) hoạt động.'
    ] },

    { k: 'h', t: 'Tuỳ chọn bằng một đối tượng' },
    { k: 'p', t: 'Khi một hàm có nhiều tuỳ chọn, dự án gom chúng vào **một đối tượng** và đặt giá trị mặc định ngay trong dòng khai báo:' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/chuan-hoa-van-ban.js
      export function chuanHoa(text, { doanTcvn3 = false } = {}) { … }

      chuanHoa(chuTrongDocx);                       // doanTcvn3 = false
      chuanHoa(chuTrongPdf, { doanTcvn3: true });   // đọc là hiểu

      // server/src/lib/nho-tam.js
      export function taoNhoTam({ hanMs, toiDa = 100, bayGio = Date.now }) { … }
      const nhoTam = taoNhoTam({ hanMs: 60_000 });
    ` },
    { k: 'ds', t: [
      '**Chỗ gọi tự giải thích.** So `chuanHoa(tho, { doanTcvn3: true })` với `chuanHoa(tho, true)`: cái sau phải mở định nghĩa ra mới biết `true` là gì.',
      '**Thứ tự không quan trọng**, và thêm tuỳ chọn mới sau này không làm hỏng chỗ gọi cũ.',
      '`= {}` ở cuối nghĩa là “không truyền gì thì coi như đối tượng rỗng”, nên `chuanHoa(text)` vẫn chạy. Cú pháp `{ a = 1 }` để lấy thuộc tính ra biến gọi là **tách đối tượng** (destructuring), học kỹ ở [[32]].'
    ] },

    { k: 'h', t: 'Kiểm tham số ngay đầu hàm' },
    { k: 'ma', ngon: 'js', t: ma`
      export function taoNhoTam({ hanMs, toiDa = 100, bayGio = Date.now }) {
        if (!(hanMs > 0)) throw new Error('taoNhoTam: hanMs phải là số dương');
        …
      }
    ` },
    { k: 'p', t: 'Tại sao viết `!(hanMs > 0)` mà không viết `hanMs <= 0` cho gọn? Vì **mọi phép so sánh với `undefined`, `NaN` hay `\'abc\'` đều ra `false`**:' },
    { k: 'ma', ngon: 'js', t: ma`
      undefined <= 0       // false  -> hanMs <= 0 cho undefined LỌT QUA
      !(undefined > 0)     // true   -> chặn được
      !(NaN > 0)           // true
      !('abc' > 0)         // true
    ` },
    { k: 'p', t: 'Một lập trình viên gõ nhầm `taoNhoTam({ hanMS: 60000 })` (chữ S hoa): `hanMs` là `undefined`. Với `hanMs <= 0`, bộ nhớ tạm vẫn được tạo, mọi phép so thời gian với `undefined` đều sai, và nó lặng lẽ không bao giờ nhớ gì (hoặc nhớ mãi, tuỳ cách viết). Với `!(hanMs > 0)`, máy chủ **không khởi động được** và báo đúng tên tham số. Lỗi cấu hình lộ ra ở lần chạy đầu tiên trên máy người viết, không phải ở ngày tải cao nhất.' },
    { k: 'luat', t: 'Fail-safe, không fail-open. Thiếu cấu hình → từ chối phục vụ, không âm thầm chạy chế độ yếu.' },

    { k: 'h', t: 'Phạm vi biến và closure' },
    { k: 'p', t: 'Biến khai báo bằng `let`/`const` chỉ sống **trong cặp ngoặc nhọn** nơi nó được khai báo. Một hàm viết bên trong hàm khác **nhìn thấy và nhớ** biến của hàm bên ngoài, kể cả khi hàm bên ngoài đã chạy xong. Gọi là **closure**:' },
    { k: 'ma', ngon: 'js', t: ma`
      function taoBoDem() {
        let n = 0;                 // biến riêng, bên ngoài không chạm được
        return () => {
          n += 1;
          return n;
        };
      }

      const demA = taoBoDem();
      const demB = taoBoDem();
      demA();   // 1
      demA();   // 2
      demB();   // 1   mỗi lần gọi taoBoDem có một n riêng
    ` },
    { k: 'du-an', t: '`taoNhoTam` là một **hàm sinh hàm**. Bên trong nó tạo hai `Map` (hộp khoá → giá trị, có `get`, `set`, `has`, `delete`): `daNho` giữ kết quả đã tính, `dangTinh` giữ các lần tính đang chạy. Nó trả về một đối tượng có hai hàm `lay` và `xoa`; **chỉ hai hàm này** chạm được vào hai Map. Ba nơi dùng nó (`routes/thong-ke.js`, `routes/ban-do.js`, `lib/canh-sat-khu-vuc.js`) mỗi nơi gọi `taoNhoTam` một lần, nên mỗi nơi có bộ nhớ và hạn dùng **riêng**, không giẫm lên nhau.' },
    { k: 'canh', t: '**Thứ được nhớ là của chung.** Một bộ nhớ tạm trong tiến trình máy chủ phục vụ **mọi** người gọi. Chú thích đầu `nho-tam.js` ghi rõ: “Chỉ dùng cho số liệu tổng hợp công khai — KHÔNG dùng cho thứ gì phân quyền theo người xem.” Nếu nhớ kết quả của một trang cán bộ, lãnh đạo mở trang đầu tiên (thấy danh tính), cán bộ thường mở ngay sau sẽ nhận lại **đúng kết quả đó**. Một dòng tối ưu tốc độ thành một lỗ lộ danh tính.' },

    { k: 'h', t: 'Hàm thuần và tác dụng phụ' },
    { k: 'bang', dau: ['', 'Hàm thuần', 'Hàm có tác dụng phụ'],
      dong: [
        ['Là gì', 'Cùng đầu vào luôn cho cùng đầu ra; không đổi gì bên ngoài', 'Đọc hoặc đổi thứ bên ngoài: CSDL, tệp, mạng, màn hình, đồng hồ, số ngẫu nhiên'],
        ['Ví dụ trong dự án', '`dangTim`, `chuanHoaManh`, `sanitizeText`, `doanMucKhan`', 'lưu tin, gửi SMS, `console.log`, `Date.now()`, `Math.random()`'],
        ['Kiểm thử', 'Dễ: gọi với đầu vào, so đầu ra', 'Khó: cần CSDL thật, hoặc thay phần bên ngoài bằng đồ giả']
      ] },
    { k: 'p', t: 'Dự án cố ý dồn logic vào hàm thuần, đẩy tác dụng phụ ra mép. Nhờ vậy `cd server && npm test` chạy được **không cần MySQL** (như ghi trong CLAUDE.md): phần lớn quy tắc là hàm thuần.' },
    { k: 'p', t: 'Khi hàm buộc phải đọc đồng hồ, dự án **tiêm** đồng hồ vào làm tham số: `taoNhoTam({ hanMs, bayGio = Date.now })`. Chạy thật thì dùng `Date.now`. Kiểm thử thì truyền một hàm trả về giờ giả: muốn thử “60 giây đã trôi qua” chỉ cần tăng giờ giả lên 60.000, không phải ngồi chờ. Chú thích viết ngắn gọn: “bayGio — đồng hồ, chỉ đổi trong test”.' },

    { k: 'h', t: 'Truyền hàm làm tham số' },
    { k: 'ma', ngon: 'js', t: ma`
      // routes/thong-ke.js: "nhớ giùm kết quả của hàm tinhSoLieu"
      res.json(await nhoTam.lay('trang-chu', tinhSoLieu));

      // routes/ban-do.js: hàm mũi tên bọc thêm tham số ngay
      res.json(await nhoTam.lay(String(ngay), () => tinhBanDo(ngay)));

      // giu-cho-gui.js: "chạy việc này, kẹt khoá thì thử lại"
      await thuLaiKhiKeKhoa(() => pool.query(…));
    ` },
    { k: 'p', t: 'Để ý chỗ truyền: `tinhSoLieu` (không có ngoặc) là **đưa cái hàm** cho `lay`, để `lay` tự quyết định có gọi hay không (chỉ gọi khi chưa nhớ hoặc hết hạn). Viết `tinhSoLieu()` là **gọi ngay** rồi đưa kết quả: bộ nhớ tạm mất tác dụng, câu đếm nặng vẫn chạy mỗi lần. Hàm nhận hàm dùng khắp nơi với mảng (`filter`, `map`, `some`), học ở [[31]].' }
  ],
  lam: [
    { k: 'thu', id: '30t', loai: 'js',
      de: 'Viết hai hàm, bằng **hàm mũi tên** hoặc cách nào cũng được:\n\n1. `laSoHopLe(sdt)`: trả về `true` khi `sdt` là **chuỗi**, dài đúng 10 ký tự và bắt đầu bằng `\'0\'`; còn lại `false`. (Kiểm thật kỹ hơn ở [[35]].)\n2. `maHoSo(so, tienTo)`: trả về chuỗi `tienTo-` + số đệm đủ 6 chữ số. Không truyền `tienTo` thì mặc định là `\'HS\'`. Ví dụ `maHoSo(42)` là `\'HS-000042\'`, `maHoSo(7, \'KN\')` là `\'KN-000007\'`.',
      mau: ma`
        const laSoHopLe = (sdt) => {
          sdt.length === 10;
        };

        function maHoSo(so, tienTo) {
          return tienTo + '-' + so;
        }

        console.log(laSoHopLe('0938271645'), maHoSo(42));
      `,
      giai: ma`
        const laSoHopLe = (sdt) => typeof sdt === 'string' && sdt.length === 10 && sdt.startsWith('0');

        function maHoSo(so, tienTo = 'HS') {
          return \`\${tienTo}-\${String(so).padStart(6, '0')}\`;
        }

        console.log(laSoHopLe('0938271645'), maHoSo(42));
      `,
      giai_thich: 'Mã mẫu in `undefined undefined-42`: hàm mũi tên có ngoặc nhọn mà **thiếu `return`** nên trả về `undefined`, còn `tienTo` không có mặc định nên là `undefined`. Hai lỗi kinh điển nhất khi viết hàm. Kiểm `typeof sdt === \'string\'` trước tiên: `(938271645).length` là `undefined`, còn `startsWith` gọi trên một số sẽ báo lỗi.',
      goi_y: ['Bỏ ngoặc nhọn để hàm mũi tên tự trả về: `(sdt) => typeof sdt === \'string\' && …`.', 'Giá trị mặc định: `function maHoSo(so, tienTo = \'HS\')`.', 'Đệm số: `String(so).padStart(6, \'0\')` (Ngày 28).'],
      kiem: [
        { goi: 'laSoHopLe', vao: ['0938271645'], ra: true },
        { goi: 'laSoHopLe', vao: ['938271645'], ra: false },
        { goi: 'laSoHopLe', vao: ['09382716450'], ra: false },
        { goi: 'laSoHopLe', vao: ['1938271645'], ra: false },
        { goi: 'laSoHopLe', vao: [938271645], ra: false, bao: 'Số kiểu number không phải số điện thoại hợp lệ: kiểm typeof trước.' },
        { goi: 'maHoSo', vao: [42], ra: 'HS-000042', bao: 'Thiếu tienTo thì dùng mặc định HS.' },
        { goi: 'maHoSo', vao: [7, 'KN'], ra: 'KN-000007' },
        { goi: 'maHoSo', vao: [123456], ra: 'HS-123456' }
      ] },
    { k: 'thu', id: '30t2', loai: 'js',
      de: 'Viết `taoCauHinh(tuyChon)` theo lối của `taoNhoTam`: nhận **một đối tượng** `{ hanMs, toiDa }`, trả về đối tượng `{ hanMs, toiDa }` đã đủ giá trị:\n\n- `toiDa` không truyền thì mặc định **100**.\n- `hanMs` phải là số dương: nếu **không** thoả `hanMs > 0` thì `throw new Error(\'hanMs phải là số dương\')`. Để ý `undefined` và `\'abc\'`.\n- `toiDa` phải là số nguyên dương (`Number.isInteger(toiDa) && toiDa > 0`), không thì cũng báo lỗi.\n- Gọi `taoCauHinh()` không đối số thì báo lỗi về `hanMs` (không phải lỗi “Cannot destructure”).\n\nDùng tách đối tượng ngay ở tham số: `function taoCauHinh({ hanMs, toiDa = 100 } = {})`.',
      mau: ma`
        function taoCauHinh(tuyChon) {
          if (tuyChon.hanMs <= 0) throw new Error('hanMs phải là số dương');
          return { hanMs: tuyChon.hanMs, toiDa: tuyChon.toiDa };
        }
        console.log(taoCauHinh({ hanMs: 60000 }));
      `,
      giai: ma`
        function taoCauHinh({ hanMs, toiDa = 100 } = {}) {
          if (!(hanMs > 0)) throw new Error('hanMs phải là số dương');
          if (!(Number.isInteger(toiDa) && toiDa > 0)) throw new Error('toiDa phải là số nguyên dương');
          return { hanMs, toiDa };
        }
        console.log(taoCauHinh({ hanMs: 60000 }));
      `,
      giai_thich: 'Mã mẫu cho `{}` lọt qua vì `undefined <= 0` là `false`, và trả về `toiDa: undefined`. Khi `toiDa` là `undefined`, vòng `while (daNho.size > toiDa)` trong bộ nhớ tạm thật không bao giờ chạy (so với `undefined` luôn sai): bộ nhớ **phình không giới hạn**. Một tham số thiếu biến thành một lỗ tràn bộ nhớ. `{ hanMs, toiDa }` ở dòng `return` là cách viết gọn của `{ hanMs: hanMs, toiDa: toiDa }`.',
      goi_y: ['Khai báo: `function taoCauHinh({ hanMs, toiDa = 100 } = {})`.', 'Chốt đầu: `if (!(hanMs > 0)) throw new Error(…)`.', 'Trả về: `return { hanMs, toiDa };`.'],
      kiem: [
        { goi: 'taoCauHinh', vao: [{ hanMs: 60000 }], ra: { hanMs: 60000, toiDa: 100 }, bao: 'Thiếu toiDa thì mặc định 100.' },
        { goi: 'taoCauHinh', vao: [{ hanMs: 1000, toiDa: 5 }], ra: { hanMs: 1000, toiDa: 5 } },
        { nem: 'taoCauHinh', vao: [{}], bao: 'Thiếu hanMs phải báo lỗi: hanMs <= 0 không bắt được undefined.' },
        { nem: 'taoCauHinh', vao: [{ hanMs: -5 }] },
        { nem: 'taoCauHinh', vao: [{ hanMs: 'abc' }], bao: '\'abc\' không phải số dương.' },
        { nem: 'taoCauHinh', vao: [{ hanMs: 1000, toiDa: 0 }] },
        { nem: 'taoCauHinh', vao: [{ hanMs: 1000, toiDa: 2.5 }] },
        { nem: 'taoCauHinh', vao: [] }
      ] },
    { k: 'thu', id: '30t3', loai: 'js',
      de: 'Viết `taoBoDemGioiHan(toiDa)` trả về **một hàm**. Mỗi lần gọi hàm đó là một lượt: trả về `true` khi số lượt (tính cả lượt này) chưa vượt `toiDa`, sau đó `false`.\n\n- Mỗi lần gọi `taoBoDemGioiHan` phải có **bộ đếm riêng** (closure).\n- `toiDa` không phải số nguyên dương thì báo lỗi ngay khi tạo.\n\nHai hàm `chayThu` và `haiNguoi` ở cuối mã mẫu dùng để chấm: **giữ nguyên**, chỉ sửa `taoBoDemGioiHan`.',
      mau: ma`
        let dem = 0;
        function taoBoDemGioiHan(toiDa) {
          return function () {
            dem++;
            return dem <= toiDa;
          };
        }

        // --- Dùng để chấm, giữ nguyên ---
        function chayThu(toiDa, soLan) {
          const thu = taoBoDemGioiHan(toiDa);
          const kq = [];
          for (let i = 0; i < soLan; i++) kq.push(thu());
          return kq;
        }
        function haiNguoi() {
          const a = taoBoDemGioiHan(2);
          const b = taoBoDemGioiHan(2);
          return [a(), a(), a(), b()];
        }
        console.log(chayThu(2, 4), haiNguoi());
      `,
      giai: ma`
        function taoBoDemGioiHan(toiDa) {
          if (!(Number.isInteger(toiDa) && toiDa > 0)) throw new Error('toiDa phải là số nguyên dương');
          let dem = 0;
          return function () {
            dem++;
            return dem <= toiDa;
          };
        }

        // --- Dùng để chấm, giữ nguyên ---
        function chayThu(toiDa, soLan) {
          const thu = taoBoDemGioiHan(toiDa);
          const kq = [];
          for (let i = 0; i < soLan; i++) kq.push(thu());
          return kq;
        }
        function haiNguoi() {
          const a = taoBoDemGioiHan(2);
          const b = taoBoDemGioiHan(2);
          return [a(), a(), a(), b()];
        }
        console.log(chayThu(2, 4), haiNguoi());
      `,
      giai_thich: 'Chỉ dời một dòng `let dem = 0` vào **bên trong** `taoBoDemGioiHan` là mỗi bộ đếm có biến riêng. Mã mẫu dùng chung một `dem` cho mọi người: người thứ hai bị từ chối vì lượt của người thứ nhất. Bộ đếm kiểu này chỉ là đồ chơi để hiểu closure: nó nằm trong bộ nhớ **một** tiến trình, khởi động lại là mất, hai máy chủ không đếm chung, không có cửa sổ thời gian. Giới hạn thật của dự án (`server/src/lib/dem-gioi-han.js`) đếm trong CSDL bằng **một câu UPDATE có điều kiện** để 1.000 yêu cầu dồn cùng lúc cũng chỉ đúng `toiDa` lượt qua (luật 6, [[61]], [[72]]).',
      goi_y: ['Dời `let dem = 0;` vào trong thân `taoBoDemGioiHan`, trước dòng `return function`.', 'Chốt đầu hàm: `if (!(Number.isInteger(toiDa) && toiDa > 0)) throw new Error(…)`.'],
      kiem: [
        { goi: 'chayThu', vao: [2, 4], ra: [true, true, false, false] },
        { goi: 'chayThu', vao: [1, 3], ra: [true, false, false], bao: 'Mỗi lần tạo phải bắt đầu đếm lại từ 0.' },
        { goi: 'haiNguoi', vao: [], ra: [true, true, false, true], bao: 'Hai bộ đếm phải độc lập: người thứ hai không bị tính lượt của người thứ nhất.' },
        { nem: 'taoBoDemGioiHan', vao: [0] },
        { nem: 'taoBoDemGioiHan', vao: ['abc'] },
        { nem: 'taoBoDemGioiHan', vao: [null], bao: 'Thiếu toiDa phải báo lỗi ngay khi tạo.' }
      ] },
    { k: 'may', tieu: 'Đọc hàm trong dự án', buoc: [
      'Mở `server/src/lib/nho-tam.js` (ngắn). Đọc chú thích đầu tệp rồi tìm: hai biến nào nằm trong closure, hàm nào trả ra ngoài, tham số nào có giá trị mặc định, dòng nào kiểm tham số.',
      'Tìm mọi nơi dùng nó: `grep -rn "taoNhoTam(" server/src`. Mỗi nơi đặt `hanMs` bao nhiêu (đọc trong mã), và dữ liệu được nhớ có phải dữ liệu công khai không?',
      'Tìm các hàm tên bắt đầu bằng `la` hoặc `co`: `grep -rnoE "function (la|co)[A-Z]\\w*" server/src | head -20`. Đọc vài tên: có đọc lên thành câu hỏi đúng/sai không?',
      'Chạy bộ kiểm thử của máy chủ (không cần MySQL): `cd server && npm test`. Mở một tệp kiểm thử bất kỳ trong `server/tests/` và tìm chỗ truyền `bayGio` hoặc một hàm giả thay cho thứ bên ngoài.'
    ] },
    { k: 'tu-luan', id: '30-nho-tam', de: 'Một bạn đề xuất: “Trang danh sách hồ sơ của cán bộ đếm chậm quá, bọc nó bằng `taoNhoTam({ hanMs: 60_000 })` cho nhanh.” Giải thích vì sao đề xuất này nguy hiểm với mô hình đe doạ của dự án (nêu cụ thể ai thấy được gì), rồi đề xuất **một** cách khác để trang nhanh hơn mà không gặp vấn đề đó.',
      goi_y: 'Ví dụ đạt: Bộ nhớ tạm dùng chung cho mọi người gọi, khoá nhớ không gồm người xem. Danh sách hồ sơ được lọc theo vai trò và phạm vi (lãnh đạo thấy hết, cán bộ chỉ thấy hồ sơ mình phụ trách, không thấy danh tính, tin tố giác mật). Lãnh đạo mở trước thì kết quả nhớ là bản đầy đủ; cán bộ thường mở trong 60 giây sau nhận đúng bản đó: lộ danh tính và hồ sơ ngoài phạm vi, đúng mối đe doạ (2) cán bộ tha hoá. Thêm: dữ liệu cũ 60 giây làm cán bộ không thấy tin vừa vào. Cách khác: thêm chỉ mục cho cột lọc/sắp xếp ([[70]]), phân trang (LIMIT), chỉ lấy cột cần; nếu buộc phải nhớ thì khoá nhớ phải gồm vai trò + phạm vi + bộ lọc và chỉ nhớ phần không nhạy cảm, nhưng nho-tam ghi rõ không dùng cho thứ phân quyền, nên tránh hẳn.' }
  ],
  kiem: [
    { id: '30a', hoi: '`const trungKhoa = (e) => e?.code === \'ER_DUP_ENTRY\' || e?.errno === 1062;` trả về gì?', chon: ['Luôn `undefined`, vì thiếu `return`', 'Một chuỗi mã lỗi', 'Đúng/sai: lỗi `e` có phải trùng khoá không. Hàm mũi tên một biểu thức tự trả về', 'Báo lỗi khi `e` là null'], dung: 2, giai: '`e?.code` không báo lỗi khi `e` là null; hai vế `||` đều là phép so sánh.' },
    { id: '30b', hoi: 'Vì sao `taoNhoTam` kiểm `!(hanMs > 0)` mà không kiểm `hanMs <= 0`?', chon: ['Với `undefined`, `NaN`, `\'abc\'`, mọi phép so sánh đều ra false: `hanMs <= 0` cho chúng lọt qua, `!(hanMs > 0)` thì chặn', 'Chạy nhanh hơn', 'Hai cách như nhau', 'Vì `<=` không có trong JavaScript'], dung: 0, giai: 'Một tham số gõ sai tên là `undefined`: phải bị bắt ngay.' },
    { id: '30c', hoi: 'Vì sao `chuanHoa(text, { doanTcvn3 = false } = {})` nhận tuỳ chọn bằng một đối tượng?', chon: ['Vì JavaScript không cho hàm có hai tham số', 'Để chạy nhanh hơn', 'Để giấu tuỳ chọn khỏi người gọi', 'Chỗ gọi tự giải thích (`{ doanTcvn3: true }` thay vì `true`), thêm tuỳ chọn sau không hỏng chỗ gọi cũ, và `= {}` cho phép bỏ trống'], dung: 3, giai: 'Một đối số `true` trơ trọi buộc người đọc mở định nghĩa ra xem.' },
    { id: '30d', hoi: 'Ba bộ nhớ tạm ở `thong-ke.js`, `ban-do.js`, `canh-sat-khu-vuc.js` có dùng chung dữ liệu không?', chon: ['Có, vì cùng gọi một hàm', 'Không: mỗi lần gọi `taoNhoTam` tạo các Map riêng trong closure của lần gọi đó', 'Có, nếu cùng hanMs', 'Tuỳ trình duyệt'], dung: 1, giai: 'Giống `taoBoDem()` gọi hai lần cho hai `n` riêng.' },
    { id: '30e', hoi: '`nho-tam.js` ghi “KHÔNG dùng cho thứ gì phân quyền theo người xem”. Vì sao?', chon: ['Vì chậm', 'Vì tốn bộ nhớ', 'Kết quả nhớ dùng chung cho mọi người gọi: người có quyền mở trước, người không có quyền mở sau nhận lại đúng kết quả đó', 'Vì cán bộ không cần nhanh'], dung: 2, giai: 'Một dòng tối ưu tốc độ có thể thành lỗ lộ danh tính.' },
    { id: '30f', hoi: 'Tham số `bayGio = Date.now` trong `taoNhoTam` để làm gì?', chon: ['Để kiểm thử truyền đồng hồ giả, thử “60 giây đã trôi qua” mà không phải chờ', 'Để đồng bộ giờ với máy chủ thời gian', 'Để đổi múi giờ', 'Không để làm gì'], dung: 0, giai: 'Chạy thật dùng Date.now; kiểm thử thì tiêm một hàm khác.' },
    { id: '30g', hoi: 'Hàm nào là **hàm thuần**?', chon: ['Hàm lưu tin vào CSDL', 'Hàm in ra Console', 'Hàm sinh mã tra cứu bằng số ngẫu nhiên', '`dangTim`: cùng đầu vào luôn cùng đầu ra, không đổi gì bên ngoài'], dung: 3, giai: 'Hàm thuần kiểm thử được mà không cần CSDL.' },
    { id: '30h', hoi: '`nhoTam.lay(\'trang-chu\', tinhSoLieu())` (có ngoặc sau tinhSoLieu) sai ở đâu?', chon: ['Không sai', '`tinhSoLieu()` chạy **ngay**, rồi đưa kết quả cho `lay`: câu đếm nặng vẫn chạy mỗi lần, bộ nhớ tạm mất tác dụng', 'Sai chính tả', 'Thiếu `await`'], dung: 1, giai: 'Đưa cái hàm (không ngoặc) để `lay` tự quyết định khi nào gọi.' }
  ],
  them: [
    { k: 'thu', id: '30u', loai: 'js', cao: true,
      de: 'Thử thách: viết `taoNhoTamDonGian({ hanMs, bayGio })`, bản đơn giản (không bất đồng bộ) của `taoNhoTam`. Trả về đối tượng `{ lay(khoa, tinh) { … } }`:\n\n- Đã nhớ `khoa` và `bayGio() - lucNho < hanMs` thì trả giá trị đã nhớ, **không** gọi `tinh`.\n- Chưa nhớ, hoặc đã hết hạn (đúng bằng `hanMs` là hết hạn), thì gọi `tinh()`, nhớ kết quả kèm thời điểm, trả kết quả.\n- `tinh()` báo lỗi thì **không nhớ gì**, để lỗi đi ra ngoài; lần sau tính lại.\n- `bayGio` mặc định là `Date.now`. `hanMs` không phải số dương thì báo lỗi ngay khi tạo.\n\nDùng `new Map()` (`get`, `set`). Ba hàm chấm ở cuối mã mẫu: giữ nguyên.',
      mau: ma`
        function taoNhoTamDonGian({ hanMs, bayGio = Date.now }) {
          const daNho = {};
          return {
            lay(khoa, tinh) {
              if (daNho[khoa]) return daNho[khoa];
              daNho[khoa] = tinh();
              return daNho[khoa];
            }
          };
        }

        // --- Dùng để chấm, giữ nguyên ---
        function kichBan() {
          let gio = 1000;
          let soLanTinh = 0;
          const nho = taoNhoTamDonGian({ hanMs: 500, bayGio: () => gio });
          const tinh = () => { soLanTinh++; return 'kq' + soLanTinh; };
          const ra = [];
          ra.push(nho.lay('a', tinh));
          gio = 1400;
          ra.push(nho.lay('a', tinh));
          ra.push(nho.lay('b', tinh));
          gio = 1500;
          ra.push(nho.lay('a', tinh));
          return [ra, soLanTinh];
        }
        function kichBanLoi() {
          let lan = 0;
          const nho = taoNhoTamDonGian({ hanMs: 1000, bayGio: () => 0 });
          const tinh = () => { lan++; if (lan === 1) throw new Error('CSDL bận'); return 'ok' + lan; };
          let loi = '';
          try { nho.lay('x', tinh); } catch (e) { loi = e.message; }
          return [loi, nho.lay('x', tinh)];
        }
        function kichBanThat() {
          const nho = taoNhoTamDonGian({ hanMs: 60000 });
          return [nho.lay('a', () => 1), nho.lay('a', () => 2)];
        }
        console.log(kichBan(), kichBanLoi(), kichBanThat());
      `,
      giai: ma`
        function taoNhoTamDonGian({ hanMs, bayGio = Date.now }) {
          if (!(hanMs > 0)) throw new Error('hanMs phải là số dương');
          const daNho = new Map();   // khoa -> { luc, giaTri }
          return {
            lay(khoa, tinh) {
              const co = daNho.get(khoa);
              if (co && bayGio() - co.luc < hanMs) return co.giaTri;
              const giaTri = tinh();               // lỗi thì đi ra ngoài, không nhớ
              daNho.set(khoa, { luc: bayGio(), giaTri });
              return giaTri;
            }
          };
        }

        // --- Dùng để chấm, giữ nguyên ---
        function kichBan() {
          let gio = 1000;
          let soLanTinh = 0;
          const nho = taoNhoTamDonGian({ hanMs: 500, bayGio: () => gio });
          const tinh = () => { soLanTinh++; return 'kq' + soLanTinh; };
          const ra = [];
          ra.push(nho.lay('a', tinh));
          gio = 1400;
          ra.push(nho.lay('a', tinh));
          ra.push(nho.lay('b', tinh));
          gio = 1500;
          ra.push(nho.lay('a', tinh));
          return [ra, soLanTinh];
        }
        function kichBanLoi() {
          let lan = 0;
          const nho = taoNhoTamDonGian({ hanMs: 1000, bayGio: () => 0 });
          const tinh = () => { lan++; if (lan === 1) throw new Error('CSDL bận'); return 'ok' + lan; };
          let loi = '';
          try { nho.lay('x', tinh); } catch (e) { loi = e.message; }
          return [loi, nho.lay('x', tinh)];
        }
        function kichBanThat() {
          const nho = taoNhoTamDonGian({ hanMs: 60000 });
          return [nho.lay('a', () => 1), nho.lay('a', () => 2)];
        }
        console.log(kichBan(), kichBanLoi(), kichBanThat());
      `,
      giai_thich: 'Nhờ tiêm `bayGio`, kịch bản “500 ms trôi qua” chạy trong tích tắc. Mã mẫu có ba vấn đề: không bao giờ hết hạn; dùng đối tượng thường làm hộp nhớ (khoá `\'toString\'` hay `\'__proto__\'` do người ngoài đặt sẽ đụng vào thuộc tính có sẵn, nhớ Ngày 25), và `if (daNho[khoa])` coi giá trị đã nhớ là `0` hay `\'\'` như chưa nhớ. Bản thật còn làm thêm hai việc: **gộp** các yêu cầu đến trong lúc đang tính (Map `dangTinh`, để hàng chục yêu cầu không cùng chạy câu đếm nặng) và **giới hạn số khoá** bằng vòng `while` ([[29]]). Gộp yêu cầu học ở [[87]].',
      goi_y: ['Chốt đầu: `if (!(hanMs > 0)) throw …`; hộp nhớ: `const daNho = new Map();`.', 'Trong `lay`: `const co = daNho.get(khoa); if (co && bayGio() - co.luc < hanMs) return co.giaTri;`.', 'Tính trước, nhớ sau: `const giaTri = tinh(); daNho.set(khoa, { luc: bayGio(), giaTri });`. Lỗi trong `tinh()` làm hàm dừng trước dòng `set`.'],
      kiem: [
        { goi: 'kichBan', vao: [], ra: [['kq1', 'kq1', 'kq2', 'kq3'], 3], bao: 'Trong hạn trả lại kết quả đã nhớ; đúng bằng hanMs là hết hạn, tính lại.' },
        { goi: 'kichBanLoi', vao: [], ra: ['CSDL bận', 'ok2'], bao: 'Lần tính lỗi không được nhớ: lần sau phải tính lại.' },
        { goi: 'kichBanThat', vao: [], ra: [1, 1], bao: 'Không truyền bayGio thì dùng Date.now.' },
        { nem: 'taoNhoTamDonGian', vao: [{ hanMs: 0 }] },
        { nem: 'taoNhoTamDonGian', vao: [{}], bao: 'Thiếu hanMs phải báo lỗi ngay khi tạo.' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'javascript.info: hàm', url: 'https://javascript.info/function-basics', loai: 'bai' },
      { ten: 'javascript.info: hàm mũi tên', url: 'https://javascript.info/arrow-functions-basics', loai: 'bai' },
      { ten: 'javascript.info: phạm vi biến và closure', url: 'https://javascript.info/closure', loai: 'bai' },
      { ten: 'MDN: tách đối tượng và mảng (destructuring)', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Destructuring_assignment', loai: 'doc' },
      { ten: 'MDN: Map', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map', loai: 'doc' },
      { ten: 'Tìm video: “JavaScript functions closures explained”', url: 'https://www.youtube.com/results?search_query=javascript+functions+closures+explained', loai: 'video' }
    ] }
  ]
};
