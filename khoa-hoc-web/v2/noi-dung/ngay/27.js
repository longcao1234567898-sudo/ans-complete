'use strict';
const { ma } = require('../../cong-cu');

module.exports = {
  n: 27,
  muc_tieu: [
    'Khai báo biến bằng const và let, đặt tên theo lối của dự án',
    'Phân biệt các kiểu dữ liệu: chuỗi, số, đúng/sai, null, undefined; biết typeof',
    'Hiểu vì sao giá trị đến từ biểu mẫu, biến môi trường, cơ sở dữ liệu luôn là chuỗi, và chuyển đổi cho an toàn',
    'Dùng đúng === , && , || , ?? ; tránh cái bẫy “số 0 bị coi như không có”'
  ],
  hoc: [
    { k: 'p', t: 'HTML là bộ khung, CSS là áo, **JavaScript** là phần biết làm việc: kiểm nội dung trước khi gửi, đếm ký tự, hiện thanh tiến trình, gửi tin lên máy chủ. Dự án của bạn chạy JavaScript ở **hai nơi**: trong trình duyệt của bà con (thư mục `src/`, viết bằng TypeScript, [[46]]) và trên máy chủ (thư mục `server/src/`, Node.js, [[56]]). Cùng một ngôn ngữ, nên hôm nay học một lần dùng cả hai đầu.' },
    { k: 'ma', ngon: 'js', t: ma`
      // Dòng bắt đầu bằng // là chú thích: máy bỏ qua, người đọc thì cần
      console.log('Xin chào khu phố 3');   // in ra bảng Console (F12)
    ` },

    { k: 'h', t: 'Biến: cái hộp có tên' },
    { k: 'ma', ngon: 'js', t: ma`
      const CHU_KY_MS = 30_000;      // hằng số: không bao giờ gán lại
      let soLanThu = 0;              // sẽ thay đổi
      soLanThu = soLanThu + 1;       // hoặc soLanThu += 1, hoặc soLanThu++
    ` },
    { k: 'ds', t: [
      '**`const`** cho giá trị không gán lại. Dùng mặc định: đọc mã thấy `const` là biết khỏi lo ai đổi nó giữa chừng.',
      '**`let`** khi thật sự cần đổi (bộ đếm, kết quả tích dần).',
      '**`var`** là cách cũ, có những hành vi khó đoán: dự án không dùng, bạn cũng đừng dùng.',
      'Tên biến theo lối dự án: **tiếng Việt không dấu, viết liền, chữ đầu mỗi từ sau viết hoa** (`soLanThu`, `tranMayChu`); hằng số cấu hình viết **HOA_GẠCH_DƯỚI** (`CHU_KY_MS`). Dấu `_` trong `30_000` chỉ để dễ đọc, giống dấu chấm phân cách hàng nghìn.'
    ] },

    { k: 'h', t: 'Kiểu dữ liệu' },
    { k: 'bang', dau: ['Kiểu', 'Ví dụ', '`typeof` cho ra'],
      dong: [
        ['Chuỗi (string)', '`\'Khu phố 3\'`, `"0938271645"`', '`\'string\'`'],
        ['Số (number)', '`42`, `3.5`, `-1`, `NaN`', '`\'number\'`'],
        ['Đúng/sai (boolean)', '`true`, `false`', '`\'boolean\'`'],
        ['Chưa có giá trị', '`undefined` (chưa gán), `null` (cố ý để trống)', '`\'undefined\'`, và `\'object\'` cho null (một lỗi lịch sử của ngôn ngữ)'],
        ['Đối tượng, mảng', '`{ ma: \'K7MX4P\' }`, `[1, 2, 3]` ([[31]], [[32]])', '`\'object\'`']
      ] },
    { k: 'p', t: '**`null` và `undefined`** đều nghĩa là “không có”, nhưng dự án dùng `null` để nói rõ “**cố ý chưa đặt**”. Ví dụ trong `server/src/lib/cau-hinh-gui-ma.js`: `tran: null` nghĩa là “lãnh đạo chưa đặt trần gửi mã, dùng trần của máy chủ”.' },

    { k: 'h', t: 'Số trong JavaScript' },
    { k: 'ds', t: [
      'Chỉ có **một** kiểu số, kể cả số lẻ. Vì máy lưu số thập phân ở hệ 2 ([[2]]), `0.1 + 0.2` ra `0.30000000000000004`. Tiền, điểm: tính bằng số nguyên (đồng, không phải nghìn đồng lẻ).',
      '`NaN` (“không phải số”) là kết quả của phép tính hỏng, như `Number(\'abc\')`. Nó **không bằng chính nó**: kiểm bằng `Number.isNaN(x)`.',
      '`Number(\'\')` ra **0**, không phải NaN: ô để trống mà đổi thẳng sang số thì thành 0. Hãy kiểm chuỗi rỗng trước.',
      '`%` là phép chia lấy dư (`7 % 3` là 1), `**` là luỹ thừa (`2 ** 10` là 1024).'
    ] },
    { k: 'canh', t: '**Số điện thoại, mã tra cứu, số căn cước là chuỗi, không phải số.** `Number(\'0938271645\')` ra `938271645`: số 0 đầu biến mất, và không ai cộng trừ số điện thoại cả. Cùng lý do mà ô nhập là `type="tel"` chứ không phải `type="number"` ([[18]]).' },

    { k: 'h', t: 'Mọi thứ từ bên ngoài đều là chuỗi' },
    { k: 'p', t: 'Giá trị trong ô nhập, trong địa chỉ trang, trong biến môi trường (`process.env`), trong một ô cơ sở dữ liệu kiểu văn bản: **tất cả là chuỗi**. Phép `+` với chuỗi là **nối**, không phải cộng:' },
    { k: 'ma', ngon: 'js', t: ma`
      '4000' + 1          // '40001'  (nối chuỗi!)
      Number('4000') + 1  // 4001
      '5' * 2             // 10       (phép nhân tự đổi sang số: càng dễ nhầm)
    ` },
    { k: 'du-an', t: 'Hai cách đổi an toàn trong dự án: `server/src/db.js` viết `port: Number(process.env.DB_PORT || 3306)`: biến môi trường là chuỗi, đổi rõ ràng sang số. Chặt hơn, `cau-hinh-gui-ma.js` đọc trần gửi mã do lãnh đạo lưu trong CSDL: **chỉ** nhận chuỗi toàn chữ số (`/^\\d{1,7}$/`, [[35]]) rồi mới `Number(t)`; chuỗi hỏng thì là `null`, kèm chú thích “Giá trị hỏng trong CSDL (sửa tay) bị bỏ qua, **không đoán**”. Không đoán là fail-safe: đoán sai một giới hạn còn tệ hơn không có giá trị.' },

    { k: 'h', t: 'So sánh và logic' },
    { k: 'ds', t: [
      'Luôn dùng **`===`** và **`!==`** (so cả kiểu). `==` tự đổi kiểu rồi mới so: `\'0\' == 0` là `true`, `\'\' == 0` cũng `true`. Đừng để ngôn ngữ đoán hộ.',
      '`&&` (và), `||` (hoặc), `!` (phủ định). `a && b` chỉ chạy `b` khi `a` đúng.',
      'Giá trị **coi như sai** (falsy): `false`, `0`, `\'\'`, `null`, `undefined`, `NaN`. Mọi thứ khác coi như đúng, kể cả chuỗi `\'0\'` và chuỗi `\'false\'`.',
      '`a?.b` (dấu hỏi chấm) đọc `b` nếu `a` có, không thì ra undefined thay vì báo lỗi. Dự án: `e?.code === \'ER_NO_SUCH_TABLE\'`.'
    ] },
    { k: 'h', t: 'Bẫy số 0: || và ??' },
    { k: 'ma', ngon: 'js', t: ma`
      const tranLuu = 0;                 // lãnh đạo đặt 0 = TẠM DỪNG gửi mã
      const tranMayChu = 500;

      tranLuu || tranMayChu              // 500  ✗  số 0 bị coi là "không có"
      tranLuu ?? tranMayChu              // 0    ✓  ?? chỉ thay khi null hoặc undefined
    ` },
    { k: 'p', t: 'Chú thích trong `cau-hinh-gui-ma.js` ghi rõ: “**Trần 0 = tạm dừng gửi mã**.” Nếu ai đó viết `tranLuu || tranMayChu`, lãnh đạo bấm tạm dừng (đặt 0) nhưng máy chủ vẫn gửi mã như thường, đến hết trần 500 tin. Dự án viết `nho.tran === null ? tranMayChu : Math.min(nho.tran, tranMayChu)`: kiểm đúng điều muốn kiểm (“chưa đặt”), và `Math.min` đảm bảo không bao giờ vượt trần máy chủ, kể cả khi tài khoản lãnh đạo bị chiếm.' },
    { k: 'luat', t: 'Fail-safe, không fail-open. Thiếu cấu hình → từ chối phục vụ, không âm thầm chạy chế độ yếu.' }
  ],
  lam: [
    { k: 'thu', id: '27t', loai: 'js',
      de: 'Biểu mẫu gửi về toàn chuỗi. Mã mẫu có sẵn ba biến. Viết thêm để in ra **đúng năm dòng** sau, theo thứ tự:\n\n1. `Tổng ảnh: 3`: tạo `const tongAnh` là **số** bằng tổng `soAnhDaChon` và `soAnhThem` (đổi bằng `Number`).\n2. `number`: in `typeof tongAnh`.\n3. `938271645`: in `Number(sdt)` để thấy số 0 đầu bị mất.\n4. `10`: in `sdt.length` (số ký tự của chuỗi).\n5. `false`: in `0.1 + 0.2 === 0.3`.',
      mau: ma`
        const soAnhDaChon = '2';
        const soAnhThem = '1';
        const sdt = '0938271645';

        console.log('Tổng ảnh: ' + (soAnhDaChon + soAnhThem));
      `,
      giai: ma`
        const soAnhDaChon = '2';
        const soAnhThem = '1';
        const sdt = '0938271645';

        const tongAnh = Number(soAnhDaChon) + Number(soAnhThem);
        console.log('Tổng ảnh: ' + tongAnh);
        console.log(typeof tongAnh);
        console.log(Number(sdt));
        console.log(sdt.length);
        console.log(0.1 + 0.2 === 0.3);
      `,
      giai_thich: 'Mã mẫu in ra “Tổng ảnh: 21”: hai chuỗi bị nối. Lỗi kiểu này không làm chương trình dừng, chỉ âm thầm sai: nguy hiểm hơn lỗi báo đỏ. Còn `0.1 + 0.2 === 0.3` là `false` vì máy lưu số thập phân gần đúng; so số lẻ thì so hiệu của chúng với một sai số rất nhỏ.',
      goi_y: ['`const tongAnh = Number(soAnhDaChon) + Number(soAnhThem);`.', 'Mỗi dòng một `console.log(…)`.', '`.length` của chuỗi là số ký tự: `sdt.length`.'],
      kiem: [{ log: 'Tổng ảnh: 3' }, { log: 'number' }, { log: '938271645' }, { log: '10' }, { log: 'false' }, { log_so: 5 }, { ma_co: 'Number(' }, { khong_loi: true }] },
    { k: 'thu', id: '27t2', loai: 'js',
      de: 'Hàm `tranHieuLuc(tranLuu, tranMayChu)` tính trần gửi mã có hiệu lực (giống `cau-hinh-gui-ma.js`):\n\n- `tranLuu` là trần lãnh đạo đã lưu; `null` hoặc `undefined` nghĩa là **chưa đặt**.\n- Chưa đặt → dùng `tranMayChu`.\n- Đã đặt → lấy số **nhỏ hơn** trong hai (`Math.min`): lãnh đạo không bao giờ vượt được trần máy chủ.\n- **`0` là giá trị hợp lệ** (tạm dừng gửi mã) và phải ra `0`.\n\nMã mẫu dùng `||` nên sai đúng một trường hợp. Sửa dòng `return`.',
      mau: ma`
        function tranHieuLuc(tranLuu, tranMayChu) {
          return Math.min(tranLuu || tranMayChu, tranMayChu);
        }

        console.log(tranHieuLuc(null, 500));  // 500
        console.log(tranHieuLuc(200, 500));   // 200
        console.log(tranHieuLuc(0, 500));     // phải là 0
      `,
      giai: ma`
        function tranHieuLuc(tranLuu, tranMayChu) {
          return Math.min(tranLuu ?? tranMayChu, tranMayChu);
        }

        console.log(tranHieuLuc(null, 500));  // 500
        console.log(tranHieuLuc(200, 500));   // 200
        console.log(tranHieuLuc(0, 500));     // 0
      `,
      giai_thich: 'Chỉ đổi hai ký tự `||` thành `??`. Một cách khác, rõ ý hơn, là cách dự án viết: `tranLuu === null || tranLuu === undefined ? tranMayChu : Math.min(tranLuu, tranMayChu)`. Hãy hình dung hậu quả của bản `||`: lãnh đạo thấy có kẻ phá đang đốt tiền tin nhắn, bấm tạm dừng, màn hình báo đã lưu, nhưng tin vẫn đi.',
      goi_y: ['`??` chỉ thay khi bên trái là null hoặc undefined; `||` thay cả khi bên trái là 0.', 'Không cần đổi gì ngoài dòng `return`.', 'Thử thêm `console.log(tranHieuLuc(900, 500));`: phải ra 500.'],
      kiem: [{ goi: 'tranHieuLuc', vao: [null, 500], ra: 500 }, { goi: 'tranHieuLuc', vao: [undefined, 500], ra: 500 }, { goi: 'tranHieuLuc', vao: [200, 500], ra: 200 }, { goi: 'tranHieuLuc', vao: [900, 500], ra: 500, bao: 'Không được vượt trần máy chủ.' }, { goi: 'tranHieuLuc', vao: [0, 500], ra: 0, bao: 'Trần 0 nghĩa là tạm dừng gửi mã: phải trả về 0.' }, { goi: 'tranHieuLuc', vao: [0, 0], ra: 0 }] },
    { k: 'thu', id: '27t3', loai: 'js',
      de: 'Viết hàm `hienNutTroLy(dangGo, duongDan)` trả về `true` nếu nút trợ lý **được hiện**, `false` nếu phải ẩn:\n\n- Ẩn khi bà con **đang gõ** (`dangGo` là `true`): nút nổi sẽ che chữ ([[23]], `useDangGo.ts`).\n- Ẩn ở khu vực cán bộ: `duongDan` là `\'/dang-nhap\'` hoặc **bắt đầu bằng** `\'/quan-tri\'` (như `App.tsx`: “Ẩn chatbox AI ở khu vực cán bộ”).\n- Còn lại: hiện.\n\nDùng `!`, `&&`, `||` và `===`. Phương thức `duongDan.startsWith(\'/quan-tri\')` cho biết chuỗi có bắt đầu bằng `/quan-tri` không ([[28]]).',
      mau: ma`
        function hienNutTroLy(dangGo, duongDan) {
          return true;
        }

        console.log(hienNutTroLy(false, '/'));                 // true
        console.log(hienNutTroLy(true, '/gui-y-kien'));        // false
        console.log(hienNutTroLy(false, '/quan-tri/ho-so'));   // false
      `,
      giai: ma`
        function hienNutTroLy(dangGo, duongDan) {
          const laKhuCanBo = duongDan === '/dang-nhap' || duongDan.startsWith('/quan-tri');
          return !dangGo && !laKhuCanBo;
        }

        console.log(hienNutTroLy(false, '/'));                 // true
        console.log(hienNutTroLy(true, '/gui-y-kien'));        // false
        console.log(hienNutTroLy(false, '/quan-tri/ho-so'));   // false
      `,
      giai_thich: 'Tách một biến trung gian có tên (`laKhuCanBo`) làm dòng `return` đọc như câu nói: “hiện khi không đang gõ và không ở khu cán bộ”. Dự án đặt tên y như vậy: `isAdminArea` trong `App.tsx`.',
      goi_y: ['Khu cán bộ: `duongDan === \'/dang-nhap\' || duongDan.startsWith(\'/quan-tri\')`.', 'Hiện khi **cả hai** điều đều không xảy ra: `!dangGo && !laKhuCanBo`.', 'Hàm phải trả về đúng `true`/`false`, không phải chuỗi.'],
      kiem: [{ goi: 'hienNutTroLy', vao: [false, '/'], ra: true }, { goi: 'hienNutTroLy', vao: [true, '/'], ra: false }, { goi: 'hienNutTroLy', vao: [false, '/dang-nhap'], ra: false }, { goi: 'hienNutTroLy', vao: [false, '/quan-tri'], ra: false }, { goi: 'hienNutTroLy', vao: [false, '/quan-tri/ho-so/12'], ra: false }, { goi: 'hienNutTroLy', vao: [false, '/tra-cuu'], ra: true }, { goi: 'hienNutTroLy', vao: [true, '/quan-tri'], ra: false }] },
    { k: 'may', tieu: 'Hai chỗ chạy JavaScript ngay trên máy bạn', buoc: [
      'Trình duyệt: F12 → **Console**. Gõ từng dòng và đoán kết quả trước khi Enter: `\'4000\' + 1`, `\'5\' * 2`, `Number(\'\')`, `\'0\' == 0`, `typeof null`, `0 || 500`, `0 ?? 500`.',
      'Node: mở Terminal, gõ `node` để vào chế độ gõ thử (REPL). Gõ `process.env.HOME` (hoặc `process.env.USERPROFILE` trên Windows) rồi `typeof process.env.HOME`. Thoát bằng `.exit`.',
      'Trong dự án: `grep -rn "?? " server/src | head` và `grep -rn " || " server/src/lib/cau-hinh-gui-ma.js`. Đọc vài chỗ, đoán xem nếu đổi `??` thành `||` thì có sai không (bên trái có thể là 0 hay chuỗi rỗng không?).'
    ] },
    { k: 'tu-luan', id: '27-chuoi', de: 'Kể ra **bốn** chỗ trong hệ thống hộp thư mà một giá trị đến dưới dạng **chuỗi** dù ý nghĩa của nó là số hoặc đúng/sai. Với mỗi chỗ, nói điều gì xảy ra nếu dùng thẳng không đổi, và cách đổi an toàn (kể cả khi chuỗi bị hỏng).',
      goi_y: 'Ví dụ đạt: (1) process.env.DB_PORT, PORT: \'4000\' + 1 = \'40001\'; đổi Number(), hỏng thì dừng khởi động (luật 1). (2) Trần gửi mã lưu trong bảng cau_hinh: chỉ nhận ^\\d{1,7}$ rồi Number, hỏng thì null = dùng trần máy chủ, không đoán. (3) Số ảnh, số trang, ?page= trên địa chỉ: Number(\'\') = 0, Number(\'abc\') = NaN; kiểm Number.isInteger và khoảng cho phép. (4) Ô chọn ẩn danh gửi \'true\'/\'false\' dạng chuỗi: \'false\' là truthy, phải so === \'true\' hoặc nhận boolean thật từ JSON. (5) Số điện thoại: phải giữ là chuỗi. Thêm điểm nếu nhắc kiểm ở máy chủ (luật 2), vì trình duyệt có thể gửi bất cứ chuỗi nào.' }
  ],
  kiem: [
    { id: '27a', hoi: '`\'4000\' + 1` ra gì?', chon: ['4001', 'Lỗi', '`\'40001\'` (nối chuỗi)', 'NaN'], dung: 2, giai: 'Có một bên là chuỗi thì + là nối. Đổi bằng Number() trước khi cộng.' },
    { id: '27b', hoi: 'Vì sao không lưu số điện thoại bằng kiểu số?', chon: ['Số 0 ở đầu bị mất, và số điện thoại không dùng để cộng trừ: nó là một chuỗi ký tự', 'Vì số không đủ lớn', 'Vì kiểu số chậm hơn', 'Vì JSON không có kiểu số'], dung: 0, giai: 'Number(\'0938271645\') ra 938271645.' },
    { id: '27c', hoi: 'Trần gửi mã 0 nghĩa là tạm dừng. Dòng nào **sai**?', chon: ['`tranLuu ?? tranMayChu`', '`tranLuu === null ? tranMayChu : tranLuu`', '`Math.min(tranLuu ?? tranMayChu, tranMayChu)`', '`tranLuu || tranMayChu`'], dung: 3, giai: '0 là falsy nên || thay nó bằng trần máy chủ: tạm dừng không có tác dụng.' },
    { id: '27d', hoi: '`Number(\'\')` ra gì, và vì sao đáng sợ?', chon: ['NaN, nên dễ phát hiện', '0: ô để trống đổi thẳng sang số thành 0, trông như một giá trị hợp lệ', 'undefined', 'Lỗi'], dung: 1, giai: 'Kiểm chuỗi rỗng trước khi đổi, hoặc dùng một quy tắc chỉ nhận chữ số như cau-hinh-gui-ma.js.' },
    { id: '27e', hoi: 'Nên dùng `==` hay `===`?', chon: ['`===`: so cả kiểu, không tự đổi; `\'0\' == 0` là true là một cái bẫy', '`==` vì ngắn hơn', 'Như nhau', '`==` với số, `===` với chuỗi'], dung: 0, giai: 'Đừng để ngôn ngữ đoán hộ.' },
    { id: '27f', hoi: 'Giá trị nào là **truthy** (coi như đúng)?', chon: ['`0`', '`\'\'`', '`null`', '`\'false\'` (chuỗi có chữ false)'], dung: 3, giai: 'Mọi chuỗi khác rỗng đều truthy. Ô chọn gửi về \'false\' mà kiểm bằng if (x) là sai.' },
    { id: '27g', hoi: '`cau-hinh-gui-ma.js` gặp giá trị trần hỏng trong CSDL (ai đó sửa tay thành “năm trăm”). Nó làm gì?', chon: ['Đoán là 500', 'Báo lỗi và tắt máy chủ', 'Bỏ qua (coi như chưa đặt, null) và dùng trần máy chủ: không đoán', 'Đặt trần 0'], dung: 2, giai: 'Trần máy chủ là cấu hình người vận hành đã duyệt; đoán một giới hạn còn tệ hơn không có.' },
    { id: '27h', hoi: '`const` khác `let` thế nào?', chon: ['const nhanh hơn', '`const` không gán lại được; `let` gán lại được. Dùng const mặc định', 'let chỉ dùng cho số', 'const chỉ dùng cho chuỗi'], dung: 1, giai: 'Đọc thấy const là biết giá trị đó không bị đổi giữa chừng.' }
  ],
  them: [
    { k: 'thu', id: '27u', loai: 'js', cao: true,
      de: 'Thử thách: viết `docTran(giaTri)` đọc một trần lưu trong CSDL, **không đoán**:\n\n- Trả về **số** khi `giaTri` là chuỗi chỉ gồm chữ số (không dấu trừ, không dấu chấm, không khoảng trắng, không rỗng), độ dài 1 đến 7.\n- Mọi trường hợp khác (`null`, `\'\'`, `\'abc\'`, `\'-5\'`, `\'2.5\'`, `\' 7\'`, `\'1e3\'`, một số thật thay vì chuỗi…) trả về `null`.\n\nChưa học biểu thức chính quy ([[35]]), nên đi từng ký tự: kiểm `typeof`, độ dài, rồi mỗi ký tự có nằm trong `\'0123456789\'` không (dùng `chuoi.includes(kyTu)`; vòng lặp `for…of` học kỹ ở [[29]]).',
      mau: ma`
        function docTran(giaTri) {
          const n = Number(giaTri);
          return Number.isNaN(n) ? null : n;
        }
        console.log(docTran('500'), docTran(''), docTran('1e3'));
      `,
      giai: ma`
        function docTran(giaTri) {
          if (typeof giaTri !== 'string') return null;
          if (giaTri.length < 1 || giaTri.length > 7) return null;
          for (const kyTu of giaTri) {
            if (!'0123456789'.includes(kyTu)) return null;
          }
          return Number(giaTri);
        }
        console.log(docTran('500'), docTran(''), docTran('1e3'));
      `,
      giai_thich: 'Mã mẫu tin `Number()`: `Number(\'\')` ra 0, `Number(\' 7\')` ra 7, `Number(\'1e3\')` ra 1000. Ba giá trị “trông hợp lệ” lọt qua. Cách đúng là **liệt kê cái được phép** (chỉ chữ số) rồi mới đổi: đó là allow-list của luật 5. Dự án viết gọn bằng một biểu thức chính quy: `/^\\d{1,7}$/.test(t) ? Number(t) : null`.',
      goi_y: ['Kiểm kiểu trước tiên: `if (typeof giaTri !== \'string\') return null;`.', 'Duyệt từng ký tự: `for (const kyTu of giaTri) { … }`.', 'Ký tự hợp lệ: `\'0123456789\'.includes(kyTu)`.'],
      kiem: [{ goi: 'docTran', vao: ['500'], ra: 500 }, { goi: 'docTran', vao: ['0'], ra: 0 }, { goi: 'docTran', vao: ['9999999'], ra: 9999999 }, { goi: 'docTran', vao: [''], ra: null, bao: 'Chuỗi rỗng không phải 0.' }, { goi: 'docTran', vao: [null], ra: null }, { goi: 'docTran', vao: ['abc'], ra: null }, { goi: 'docTran', vao: ['-5'], ra: null }, { goi: 'docTran', vao: ['2.5'], ra: null }, { goi: 'docTran', vao: [' 7'], ra: null, bao: 'Có khoảng trắng là không hợp lệ.' }, { goi: 'docTran', vao: ['1e3'], ra: null, bao: 'Cách viết khoa học 1e3 không phải toàn chữ số.' }, { goi: 'docTran', vao: ['12345678'], ra: null }, { goi: 'docTran', vao: [500], ra: null, bao: 'Chỉ nhận chuỗi.' }] },
    { k: 'lien-ket', t: [
      { ten: 'javascript.info: biến, kiểu dữ liệu, toán tử (tiếng Anh, rất dễ đọc)', url: 'https://javascript.info/variables', loai: 'bai' },
      { ten: 'javascript.info: toán tử ?? (nullish coalescing)', url: 'https://javascript.info/nullish-coalescing-operator', loai: 'bai' },
      { ten: 'MDN: các kiểu dữ liệu của JavaScript', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Data_structures', loai: 'doc' },
      { ten: 'MDN: so sánh bằng (== và ===)', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Equality_comparisons_and_sameness', loai: 'doc' },
      { ten: 'Tìm video: “JavaScript variables data types for beginners”', url: 'https://www.youtube.com/results?search_query=javascript+variables+data+types+for+beginners', loai: 'video' }
    ] }
  ]
};
