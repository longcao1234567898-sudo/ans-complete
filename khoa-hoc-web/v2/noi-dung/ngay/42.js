'use strict';
const { ma } = require('../../cong-cu');

const CHAM_42T2 = ma`
  // ---- hàm chấm, giữ nguyên: "lay" trả lần lượt các số 32 bit cho sẵn ----
  function thuLay(n, day) {
    let i = 0;
    const lay = () => {
      if (i >= day.length) throw new Error('hết số thử');
      return day[i++];
    };
    const kq = soNgauNhien(n, lay);
    return [kq, i];
  }
`;

const CHAM_42T3 = ma`
  // ---- hàm chấm, giữ nguyên ----
  async function thuMaHoa(vanBan) {
    const khoa = await taoKhoa();
    const a = await maHoa(khoa, vanBan);
    const b = await maHoa(khoa, vanBan);
    const giong = (x, y) => x.length === y.length && x.every((v, i) => v === y[i]);
    const sua = new Uint8Array(a.duLieu.slice(0));
    sua[0] ^= 1;                                   // lật một bit của bản mã
    let phatHien;
    try {
      await giaiMa(khoa, { iv: a.iv, duLieu: sua.buffer });
      phatHien = 'không phát hiện';
    } catch {
      phatHien = 'phát hiện bị sửa';
    }
    let xuat;
    try {
      await crypto.subtle.exportKey('raw', khoa);
      xuat = 'xuất được';
    } catch {
      xuat = 'không xuất được';
    }
    return {
      ivDai: a.iv.length,
      ivKhac: !giong(a.iv, b.iv),
      banMaKhac: !giong(new Uint8Array(a.duLieu), new Uint8Array(b.duLieu)),
      daiThem: a.duLieu.byteLength - new TextEncoder().encode(vanBan).length,
      giaiRa: await giaiMa(khoa, a),
      sua: phatHien,
      khoa: xuat
    };
  }
`;

const CHAM_42U = ma`
  // ---- hàm chấm, giữ nguyên: kho giả giống IndexedDB, mỗi thao tác trễ một nhịp ----
  const nhip = () => new Promise((r) => setTimeout(r, 5));
  function taoKhoGia(addLuonLoi) {
    const m = new Map();
    return {
      get: async (k) => { await nhip(); return m.get(k); },
      add: async (k, v) => {
        await nhip();
        if (addLuonLoi || m.has(k)) throw new Error('ConstraintError: khoá đã có');
        m.set(k, v);
      },
      put: async (k, v) => { await nhip(); m.set(k, v); },
      dat: (k, v) => m.set(k, v),
      xem: (k) => m.get(k)
    };
  }
  function taoSinh() {
    const s = async () => { await nhip(); s.dem++; return 'khoa-' + s.dem; };
    s.dem = 0;
    return s;
  }
  async function haiTab() {
    const kho = taoKhoGia(false), sinh = taoSinh();
    const [a, b] = await Promise.all([layKhoa(kho, sinh), layKhoa(kho, sinh)]);
    const c = await layKhoa(kho, sinh);
    return [a, b, c, kho.xem('khoa-chinh')];
  }
  async function coSan() {
    const kho = taoKhoGia(false), sinh = taoSinh();
    kho.dat('khoa-chinh', 'khoa-cu');
    return [await layKhoa(kho, sinh), sinh.dem];
  }
  async function khoHong() {
    return layKhoa(taoKhoGia(true), taoSinh());
  }
`;

module.exports = {
  n: 42,
  muc_tieu: [
    'Phân biệt ba việc hay bị gọi chung là “mã hoá”: đổi dạng ký tự (UTF-8, hex, base64), băm, và mã hoá thật có khoá',
    'Đổi chuỗi thành byte và ngược lại; hiểu vì sao độ dài chuỗi, số ký tự và số byte là ba con số khác nhau',
    'Sinh số ngẫu nhiên an toàn, và biết “lệch modulo” là gì',
    'Mã hoá và giải mã bằng AES-GCM của Web Crypto: khoá, iv, thẻ xác thực, khoá không xuất được, và nói thật giới hạn của nó'
  ],
  hoc: [
    { k: 'p', t: 'Tin chờ gửi trong hàng chờ ([[41]], [[43]]) là nội dung tố giác nằm trên máy người dân. Dự án mã hoá nó trước khi cất. Hôm nay ta đọc đúng đoạn mã đó, và quan trọng không kém, đọc đoạn chú thích nói nó **không** bảo vệ được gì.' },

    { k: 'h', t: 'Ba thứ hay bị gọi chung là “mã hoá”' },
    { k: 'bang', dau: ['Việc', 'Đảo ngược được?', 'Cần khoá?', 'Ví dụ trong dự án', 'Dùng để'], dong: [
      ['Đổi dạng (encoding): UTF-8, hex, base64', 'Có, ai cũng đảo được', 'Không', '`TextEncoder` trước khi mã hoá; ảnh gửi dạng base64', 'Chở dữ liệu qua chỗ chỉ nhận chữ hay chỉ nhận byte'],
      ['Băm (hash): SHA-256, HMAC', 'Không', 'HMAC thì có (pepper)', 'Lưu dấu số điện thoại, dấu mã lần gửi ([[76]])', 'So khớp mà không giữ bản gốc'],
      ['Mã hoá (encryption): AES-GCM', 'Có, nhưng chỉ người có khoá', 'Có', 'Hàng chờ trên trình duyệt (hôm nay); danh tính trên máy chủ ([[77]])', 'Giữ bí mật và phát hiện bị sửa']
    ] },
    { k: 'canh', t: 'Base64 **không phải** mã hoá. Thấy chuỗi `VOG7kSBnacOhYw==` trông khó hiểu, nhưng ai cũng đổi ngược được trong một giây. Một hệ thống “bảo vệ” số điện thoại bằng base64 là không bảo vệ gì cả.' },

    { k: 'h', t: 'Chuỗi thành byte: ba con số độ dài' },
    { k: 'ma', ngon: 'js', t: ma`
      const s = 'Tố🙂';
      s.length;                               // 4: số đơn vị UTF-16 (🙂 chiếm 2)
      [...s].length;                          // 3: số ký tự thật (điểm mã)
      new TextEncoder().encode(s).length;     // 8: số byte UTF-8 (T 1, ố 3, 🙂 4)

      const b = new TextEncoder().encode('Tố');           // Uint8Array [84, 225, 187, 145]
      new TextDecoder().decode(b);                        // 'Tố'
      [...b].map((x) => x.toString(16).padStart(2, '0')).join('');   // '54e1bb91'
    ` },
    { k: 'ds', t: [
      'Mã hoá làm việc trên **byte**, không trên chuỗi. Dự án làm `JSON.stringify` → `TextEncoder` → mã hoá; giải mã thì ngược lại.',
      'Giới hạn độ dài trên máy chủ đếm cái gì? Đếm `s.length` thì một biểu tượng cảm xúc tính là 2; đếm byte thì chữ có dấu tính là 2–3. Phải chọn một và ghi rõ.',
      'Chữ “ố” gõ trên máy này có thể là **một** điểm mã (dạng dựng sẵn, NFC), máy khác lại là **ba** (o + dấu mũ + dấu sắc, NFD). Nhìn giống hệt, so sánh thì khác, băm thì ra hai dấu khác nhau. Máy chủ của dự án chuẩn hoá về NFC trước khi so ([[62]]); bài 42t cho bạn thấy tận mắt.'
    ] },

    { k: 'h', t: 'Số ngẫu nhiên: Math.random không dùng cho bảo mật' },
    { k: 'p', t: '`Math.random()` nhanh, đủ cho trò chơi, nhưng không được thiết kế để khó đoán: nhìn đủ nhiều đầu ra thì có thể suy ra các số tiếp theo. Mã tra cứu, mã PIN, mã nhận kết quả, iv, khoá: luôn dùng `crypto.getRandomValues` (trình duyệt) hay `crypto.randomInt` / `randomBytes` (Node). `src/utils/deviceId.ts` thử `crypto.randomUUID()` trước, rồi `getRandomValues`, chỉ cuối cùng mới tới `Math.random` cho trình duyệt rất cũ, và chú thích ghi rõ: “kém, nhưng còn hơn không”, vì mã thiết bị chỉ là lớp giảm rác.' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/services/hangChoGui.ts: mã nhận kết quả 6 chữ số
      function taoMaMo(): string {
        const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000;
        return String(n).padStart(6, '0');
      }
    ` },
    { k: 'p', t: 'Một số 32 bit có 4 294 967 296 giá trị. Chia cho 1 000 000 dư 967 296, nên lấy phần dư thì các số từ 0 tới 967 295 có **thêm một** cách xuất hiện. Đó là **lệch modulo**. Ở đây độ lệch cỡ 0,02%, không đáng kể với một mã đã có bộ đếm khoá ([[41]] 41u). Nhưng với khoảng giá trị lớn hơn, độ lệch lớn dần; cách sạch là **lấy mẫu lại**: số rơi vào phần dư thừa ở cuối thì bỏ, lấy số khác. `crypto.randomInt` của Node (máy chủ dùng cho mã xác minh số điện thoại) làm sẵn việc đó. Bài 42t2 bắt bạn tự viết.' },
    { k: 'meo', t: '`crypto.getRandomValues` có ở mọi nơi. Nhưng `crypto.subtle` và `crypto.randomUUID` chỉ có trong **ngữ cảnh an toàn**: trang `https://` hay `http://localhost`. Mở trang qua `http://` địa chỉ IP trong mạng nội bộ là `crypto.subtle` bằng `undefined`. Dự án kiểm trước: `coHangCho = ... && Boolean(crypto.subtle)`; không có thì không có hàng chờ, chứ **không** cất tin dạng chữ trơn.' },

    { k: 'h', t: 'AES-GCM: khoá, iv và thẻ xác thực' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/services/hangChoGui.ts (rút gọn)
      const khoa = await crypto.subtle.generateKey(
        { name: 'AES-GCM', length: 256 },   // khoá 256 bit
        false,                              // extractable = false: JavaScript không lấy được byte của khoá
        ['encrypt', 'decrypt']              // chỉ được dùng vào hai việc này
      );

      async function maHoa(obj) {
        const iv = crypto.getRandomValues(new Uint8Array(12));   // 12 byte ngẫu nhiên, MỖI LẦN một iv mới
        const duLieu = await crypto.subtle.encrypt(
          { name: 'AES-GCM', iv }, khoa, new TextEncoder().encode(JSON.stringify(obj)));
        return { iv, duLieu };                                   // iv cất cạnh bản mã, không cần giấu
      }

      async function giaiMa(b) {
        const tho = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.iv }, khoa, b.duLieu);
        return JSON.parse(new TextDecoder().decode(tho));        // bản mã bị sửa: decrypt NÉM LỖI
      }
    ` },
    { k: 'ds', t: [
      '**Khoá** là bí mật. Ai có khoá thì giải được mọi thứ.',
      '**iv** (số dùng một lần) không bí mật, nhưng **không bao giờ được dùng lại** với cùng khoá. Cùng khoá, cùng iv, cùng nội dung thì ra cùng bản mã: người ngoài biết hai tin giống nhau. Tệ hơn, với GCM, dùng lại iv cho hai nội dung khác nhau làm lộ quan hệ giữa hai nội dung và cho phép giả mạo thẻ xác thực. iv ngẫu nhiên 12 byte mỗi lần là cách an toàn và đơn giản.',
      '**Thẻ xác thực** 16 byte được gắn vào cuối bản mã (vì thế bản mã dài hơn nội dung đúng 16 byte). Ai sửa dù một bit, `decrypt` ném lỗi thay vì trả về nội dung sai. Mã hoá không có xác thực (như AES-CBC trơn) thì kẻ sửa có thể làm nội dung đổi mà bạn không biết.',
      'Dự án tách **hai loại lỗi** khi giải mã: lỗi kho (IndexedDB rớt kết nối trên Safari, thử lại được) ném nguyên; lỗi dữ liệu hỏng thì gói thành `DuLieuHong` để xử lý riêng. Gộp hai loại làm một thì một lần kho chập chờn sẽ bị coi là tin hỏng và bị bỏ.'
    ] },

    { k: 'h', t: 'Khoá không xuất được, và nói thật giới hạn' },
    { k: 'p', t: 'Khoá sinh với `extractable = false` là một `CryptoKey`: cất được vào IndexedDB, dùng được để mã hoá giải mã, nhưng `crypto.subtle.exportKey` ném lỗi. Mã độc lọt vào trang (XSS) không chép được khoá đi chỗ khác; nó chỉ dùng được khoá **khi đang chạy** trên trang. Nghe rất mạnh. Rồi đọc chú thích đầu tệp:' },
    { k: 'ma', ngon: 'ts', t: ma`
      /* BẢO VỆ TIN TRÊN MÁY:
       *   · Mã hoá AES-GCM 256, khoá sinh trong trình duyệt, không xuất được bằng JavaScript.
       *     Chỉ chặn đọc lướt: trình duyệt vẫn ghi vật liệu khoá xuống đĩa, người có hồ sơ
       *     trình duyệt / mở công cụ lập trình đọc được. Lớp bảo vệ chính là tin nằm trên
       *     máy NGẮN nhất có thể và giao diện không bao giờ hiện lại nội dung.
       *   · Gửi được là XOÁ NGAY. ... */
    ` },
    { k: 'luat', t: 'Khoá và bản mã nằm **cùng một máy**, nên ai cầm được máy (và hồ sơ trình duyệt) thì cầm được cả hai. Mã hoá ở đây chỉ chặn người **đọc lướt**: mở thư mục trình duyệt, mở tab Application. Lớp bảo vệ thật là **ít và ngắn**: gửi được là xoá ngay, quá hạn thì thay bằng dấu không nội dung, giao diện không hiện lại. Viết chú thích nói thẳng giới hạn như vậy là để người sau không tưởng lớp mã hoá này đủ rồi mà nới các lớp kia.' },

    { k: 'h', t: 'Hai tab cùng tạo khoá lần đầu' },
    { k: 'ma', ngon: 'ts', t: ma`
      /* Hai tab cùng tạo khoá lần đầu thì put() của tab sau ĐÈ khoá tab trước -> tin tab
         trước không giải mã được nữa. add() chỉ ghi khi chưa có; thua thì đọc lại khoá đã thắng */
      async function layKhoa(): Promise<CryptoKey> {
        const cu = await docKhoa();
        if (cu) return cu;
        const moi = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
        try {
          await lam(KHO_KHOA, 'readwrite', (k) => k.add(moi, KHOA_KHOA));
          return moi;
        } catch {
          const thang = await docKhoa();
          if (thang) return thang;
          throw new Error('Không tạo được khoá mã hoá trên máy.');
        }
      }
    ` },
    { k: 'p', t: 'Đây vẫn là luật 6 (“mọi giới hạn đếm phải atomic”), chỉ khác là trên trình duyệt: “đọc xem có chưa, chưa thì ghi” bị hai tab chen nhau. `add` của IndexedDB là thao tác **ghi có điều kiện** (chỉ ghi khi khoá chưa tồn tại), giống `INSERT` vào khoá chính trên MySQL ([[72]]): bên thua nhận lỗi và đọc lại cái bên thắng đã ghi. Còn nếu đọc lại vẫn không có gì, kho hỏng thật: **báo lỗi** chứ không âm thầm dùng một khoá chỉ sống trong RAM (fail-safe, luật 1). Bài 42u là đúng tình huống này.' }
  ],
  lam: [
    { k: 'thu', id: '42t', loai: 'js',
      de: 'Viết `phanTich(s)` trả `{ donVi, kyTu, byte, hex }`: `donVi` là `s.length`, `kyTu` là số điểm mã (dùng `[...s]`), `byte` là số byte UTF-8 (dùng `TextEncoder`), `hex` là các byte UTF-8 viết thập lục phân chữ thường, mỗi byte đúng 2 chữ số, nối liền.',
      mau: ma`
        function phanTich(s) {
          return { donVi: s.length, kyTu: s.length, byte: s.length, hex: '' };
        }

        console.log(phanTich('Tố🙂'));
      `,
      giai: ma`
        function phanTich(s) {
          const b = new TextEncoder().encode(s);
          return {
            donVi: s.length,
            kyTu: [...s].length,
            byte: b.length,
            hex: [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
          };
        }

        console.log(phanTich('Tố🙂'));
      `,
      giai_thich: 'Ba con số trùng nhau chỉ với chữ Latin không dấu. Ca cuối là chữ “ố” viết dạng **tách** (o, dấu mũ, dấu sắc): nhìn y hệt ca thứ hai nhưng 3 điểm mã, 5 byte, hex khác hẳn. Hai chuỗi trông giống nhau mà so bằng `===` ra `false`, băm ra hai dấu khác: đó là lý do máy chủ chuẩn hoá `normalize(\'NFC\')` trước khi so và trước khi băm. `padStart(2, \'0\')` cần cho byte nhỏ hơn 16 (ví dụ 0x0a phải là `0a`, không phải `a`), nếu không chuỗi hex không đọc ngược lại được.',
      goi_y: ['`const b = new TextEncoder().encode(s);` cho một `Uint8Array`.', '`[...s].length` đếm điểm mã; `s.length` đếm đơn vị UTF-16.', 'Hex: `[...b].map((x) => x.toString(16).padStart(2, \'0\')).join(\'\')`'],
      kiem: [
        { goi: 'phanTich', vao: ['abc'], ra: { donVi: 3, kyTu: 3, byte: 3, hex: '616263' } },
        { goi: 'phanTich', vao: ['Tố'], ra: { donVi: 2, kyTu: 2, byte: 4, hex: '54e1bb91' } },
        { goi: 'phanTich', vao: ['🙂'], ra: { donVi: 2, kyTu: 1, byte: 4, hex: 'f09f9982' }, bao: 'Biểu tượng cảm xúc: 2 đơn vị UTF-16 nhưng 1 ký tự.' },
        { goi: 'phanTich', vao: ['\n'], ra: { donVi: 1, kyTu: 1, byte: 1, hex: '0a' }, bao: 'Byte nhỏ hơn 16 phải có số 0 đứng trước.' },
        { goi: 'phanTich', vao: [''], ra: { donVi: 0, kyTu: 0, byte: 0, hex: '' } },
        { goi: 'phanTich', vao: ['Tố'], ra: { donVi: 4, kyTu: 4, byte: 6, hex: '546fcc82cc81' }, bao: 'Chữ “ố” dạng tách: trông như “Tố” nhưng là chuỗi khác.' }
      ] },
    { k: 'thu', id: '42t2', loai: 'js',
      de: 'Viết `soNgauNhien(n, lay)` trả một số nguyên đều trong `[0, n)`, không lệch modulo. `lay()` trả một số nguyên 32 bit ngẫu nhiên (từ 0 tới 4294967295). Gọi `G = 4294967296 - (4294967296 % n)`: số lấy được mà `>= G` thì **bỏ**, lấy số khác; được số `< G` thì trả `x % n`. `n` không phải số nguyên từ 1 tới 4294967296 thì **ném lỗi** (không gọi `lay`). Hàm chấm cho `lay` một dãy số định sẵn và trả `[kết quả, số lần đã lấy]`.',
      mau: ma`
        function soNgauNhien(n, lay) {
          return lay() % n;      // lệch modulo, không kiểm n
        }

      ` + CHAM_42T2,
      giai: ma`
        const HAI_MU_32 = 4294967296;

        function soNgauNhien(n, lay) {
          if (!Number.isInteger(n) || n < 1 || n > HAI_MU_32) throw new RangeError('n phải là số nguyên từ 1 tới 2^32');
          const G = HAI_MU_32 - (HAI_MU_32 % n);
          let x = lay();
          while (x >= G) x = lay();
          return x % n;
        }

      ` + CHAM_42T2,
      giai_thich: '`G` là bội lớn nhất của `n` không vượt 2^32. Mọi số dưới `G` chia đều thành các nhóm `n` số, nên `x % n` đều tuyệt đối. Phần từ `G` trở lên là phần thừa gây lệch: bỏ đi. Với `n = 1 000 000` chỉ khoảng 1 trên 4 440 lần phải lấy lại, nên vòng lặp gần như luôn dừng ngay lần đầu. Kiểm `n` trước: `n = 0` làm `% 0` ra `NaN` và vòng lặp chạy mãi; một hàm sinh mã bảo mật phải từ chối đầu vào sai thay vì âm thầm trả rác (fail-safe).',
      goi_y: ['Kiểm `Number.isInteger(n) && n >= 1 && n <= 4294967296`, sai thì `throw`.', '`const G = 4294967296 - (4294967296 % n);`', '`let x = lay(); while (x >= G) x = lay(); return x % n;`'],
      kiem: [
        { goi: 'thuLay', vao: [1000000, [5]], ra: [5, 1] },
        { goi: 'thuLay', vao: [1000000, [4294967295, 5]], ra: [5, 2], bao: 'Số rơi vào phần thừa ở cuối: bỏ, lấy số khác.' },
        { goi: 'thuLay', vao: [1000000, [4293999999]], ra: [999999, 1], bao: 'Ngay dưới G thì vẫn dùng được.' },
        { goi: 'thuLay', vao: [1000000, [4294000000, 1234567]], ra: [234567, 2] },
        { goi: 'thuLay', vao: [6, [4294967295, 4294967294, 7]], ra: [1, 3] },
        { goi: 'thuLay', vao: [1, [4294967295]], ra: [0, 1] },
        { nem: 'thuLay', vao: [0, [5]] },
        { nem: 'thuLay', vao: [2.5, [5]] }
      ] },
    { k: 'thu', id: '42t3', loai: 'js',
      de: 'Dùng Web Crypto thật. Viết ba hàm bất đồng bộ: `taoKhoa()` sinh khoá AES-GCM 256 bit **không xuất được**, dùng cho `encrypt` và `decrypt`; `maHoa(khoa, vanBan)` trả `{ iv, duLieu }` với iv 12 byte ngẫu nhiên mới mỗi lần, `duLieu` là kết quả `encrypt` trên byte UTF-8 của `vanBan`; `giaiMa(khoa, goi)` trả lại chuỗi ban đầu (bản mã bị sửa thì để `decrypt` ném lỗi, đừng bắt). Hàm chấm mã hoá hai lần, giải mã, thử sửa một bit và thử xuất khoá.',
      mau: ma`
        async function taoKhoa() {
          return crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
        }

        async function maHoa(khoa, vanBan) {
          const iv = new Uint8Array(12);   // toàn số 0, lần nào cũng như nhau
          const duLieu = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, khoa, new TextEncoder().encode(vanBan));
          return { iv, duLieu };
        }

        async function giaiMa(khoa, goi) {
          return crypto.subtle.decrypt({ name: 'AES-GCM', iv: goi.iv }, khoa, goi.duLieu);   // trả byte, chưa đổi về chuỗi
        }

      ` + CHAM_42T3,
      giai: ma`
        async function taoKhoa() {
          return crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
        }

        async function maHoa(khoa, vanBan) {
          const iv = crypto.getRandomValues(new Uint8Array(12));
          const duLieu = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, khoa, new TextEncoder().encode(vanBan));
          return { iv, duLieu };
        }

        async function giaiMa(khoa, goi) {
          const tho = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: goi.iv }, khoa, goi.duLieu);
          return new TextDecoder().decode(tho);
        }

      ` + CHAM_42T3,
      giai_thich: 'Ba lỗi của mã mẫu là ba lỗi thật hay gặp. iv cố định: hai lần mã hoá cùng nội dung ra cùng bản mã, người ngoài biết hai tin giống nhau, và với GCM còn tệ hơn thế. Khoá `extractable = true`: một dòng `exportKey` là khoá rời khỏi trình duyệt. Quên `TextDecoder`: trả về byte, so với chuỗi thì không khớp. Kết quả `daiThem: 16` là thẻ xác thực; `sua: \'phát hiện bị sửa\'` là nhờ thẻ đó.',
      goi_y: ['Tham số thứ hai của `generateKey` là `extractable`: đặt `false`.', 'iv: `crypto.getRandomValues(new Uint8Array(12))`, gọi trong `maHoa` để mỗi lần một iv.', 'Giải mã xong: `new TextDecoder().decode(tho)`.'],
      kiem: [
        { goi: 'thuMaHoa', vao: ['Có người lạ đứng ở đầu hẻm 14'], ra: { ivDai: 12, ivKhac: true, banMaKhac: true, daiThem: 16, giaiRa: 'Có người lạ đứng ở đầu hẻm 14', sua: 'phát hiện bị sửa', khoa: 'không xuất được' } },
        { goi: 'thuMaHoa', vao: ['x'], ra: { ivDai: 12, ivKhac: true, banMaKhac: true, daiThem: 16, giaiRa: 'x', sua: 'phát hiện bị sửa', khoa: 'không xuất được' } },
        { ma_khong: 'Math.random', bao: 'iv phải lấy từ crypto.getRandomValues.' }
      ] },
    { k: 'may', tieu: 'Thử Web Crypto trong Console', buoc: [
      'Mở `https://example.com`, F12 → Console. Gõ `crypto.subtle` (thấy một đối tượng). Mở một trang `http://` không phải localhost (nếu có) rồi gõ lại: `undefined`. Đó là “ngữ cảnh an toàn”.',
      'Gõ `k = await crypto.subtle.generateKey({ name: \'AES-GCM\', length: 256 }, false, [\'encrypt\', \'decrypt\'])`, rồi `await crypto.subtle.exportKey(\'raw\', k)`: thấy lỗi không xuất được. Làm lại với `true`: lần này xuất được 32 byte.',
      'Gõ `btoa(\'abc\')` rồi `atob(\'YWJj\')`: base64 đảo ngược trong một nốt nhạc, không cần khoá.',
      'Gõ `\'To\\u0302\\u0301\' === \'Tố\'` (false) rồi `\'To\\u0302\\u0301\'.normalize(\'NFC\') === \'Tố\'` (true).',
      'Trong dự án, chạy `grep -rn "Math.random" src server/src`. Với mỗi chỗ, tự hỏi: số này có cần khó đoán không? Nếu cần mà vẫn dùng `Math.random`, đó là một phát hiện đáng ghi lại (đúng quy trình: ghi, không tự sửa).'
    ] },
    { k: 'tu-luan', id: '42-gioi-han', de: 'Một đồng nghiệp đề xuất: “Hàng chờ đã mã hoá AES-256 rồi, vậy cho giữ tin chờ trên máy 7 ngày thay vì ngắn như bây giờ, để bà con ở vùng sóng yếu có thêm thời gian.” (1) Giải thích cho đồng nghiệp vì sao “đã mã hoá” không có nghĩa là an toàn để giữ lâu trên máy này. (2) Ai được lợi, ai chịu rủi ro nếu chấp nhận đề xuất? (3) Còn lý do nào **khác** (không phải chuyện mã hoá) khiến hạn giữ không thể kéo dài tuỳ ý?',
      goi_y: 'Ý đúng: (1) khoá và bản mã cùng nằm trên một máy, cùng hồ sơ trình duyệt; ai có máy hoặc mở công cụ lập trình đều dùng được khoá; chú thích của dự án nói thẳng “chỉ chặn đọc lướt”, lớp bảo vệ chính là ngắn và ít. (2) lợi: người ở vùng sóng yếu, đi rừng, đi biển; rủi ro: người tố giác trên máy dùng chung hay máy bị người nhà, người quen kiểm tra; tin nằm càng lâu càng nhiều cơ hội bị thấy, kể cả qua sao lưu điện thoại. (3) máy chủ chỉ nhận ra lần gửi lại trong một số giờ nhất định (SONG_GIO); gửi lại sau đó có thể tạo đơn thứ hai; tin cũ có thể không còn giá trị nghiệp vụ (sự việc đã qua); hạn đã chốt trong ADR thì đổi phải qua ADR. Thêm điểm: đề xuất phương án khác như báo rõ cho bà con khi tin còn chờ để chủ động gửi lại, hay hướng dẫn gọi 113 khi khẩn cấp.' }
  ],
  kiem: [
    { id: '42a', hoi: 'Một hệ thống lưu số điện thoại dạng `MDkzODI3MTY0NQ==` và gọi đó là “đã mã hoá”. Nhận xét đúng?', chon: ['Đó là base64, đổi ngược được ngay không cần khoá: không bảo vệ gì', 'Đó là AES, an toàn', 'Đó là băm SHA-256, không đảo được', 'Đó là HMAC có pepper'], dung: 0, giai: 'Base64 chỉ là đổi dạng để chở dữ liệu. Ai cũng giải được.' },
    { id: '42b', hoi: '`\'🙂\'.length` bằng bao nhiêu?', chon: ['1', '4', '0', '2'], dung: 3, giai: '2 đơn vị UTF-16; `[...s].length` mới là 1 ký tự; UTF-8 thì 4 byte.' },
    { id: '42c', hoi: 'Vì sao không dùng `Math.random()` để sinh mã PIN?', chon: ['Vì nó chậm', 'Vì nó không được thiết kế để khó đoán; dùng crypto.getRandomValues', 'Vì nó chỉ ra số chẵn', 'Vì nó không chạy trên điện thoại'], dung: 1, giai: '`Math.random` đủ cho trò chơi, không đủ cho thứ phải giữ bí mật.' },
    { id: '42d', hoi: 'Trong AES-GCM, điều nào sai?', chon: ['iv không cần giấu, cất cạnh bản mã được', 'Bản mã dài hơn nội dung 16 byte vì có thẻ xác thực', 'Dùng lại cùng iv với cùng khoá vẫn an toàn nếu nội dung khác nhau', 'Sửa một bit bản mã thì decrypt ném lỗi'], dung: 2, giai: 'Dùng lại iv với GCM làm lộ quan hệ giữa các nội dung và cho phép giả mạo thẻ xác thực. Mỗi lần một iv mới.' },
    { id: '42e', hoi: 'Khoá sinh với `extractable = false` chặn được điều gì?', chon: ['Chặn mọi người đọc tin trong hàng chờ', 'Chặn người cầm máy mở hồ sơ trình duyệt', 'Không chặn gì, chỉ là tuỳ chọn hiển thị', 'Chặn mã JavaScript (kể cả mã độc) lấy byte của khoá mang đi nơi khác'], dung: 3, giai: 'Mã độc vẫn dùng được khoá khi đang chạy trên trang, và trình duyệt vẫn ghi vật liệu khoá xuống đĩa. Vì vậy dự án gọi đây là “chỉ chặn đọc lướt”.' },
    { id: '42f', hoi: 'Lấy số 32 bit rồi `% 1000000` có vấn đề gì?', chon: ['Lệch modulo: các số nhỏ xuất hiện nhiều hơn một chút; cách sạch là bỏ số rơi vào phần thừa và lấy lại', 'Không có vấn đề gì', 'Kết quả có thể âm', 'Kết quả có thể lớn hơn 999999'], dung: 0, giai: 'Ở đây độ lệch rất nhỏ (cỡ 0,02%), nhưng biết cách sửa là cần: crypto.randomInt của Node làm sẵn.' },
    { id: '42g', hoi: 'Hai tab cùng tạo khoá lần đầu. Vì sao dự án dùng `add` thay vì `put` của IndexedDB?', chon: ['Vì add nhanh hơn', 'Vì put không cất được CryptoKey', 'Vì add chỉ ghi khi chưa có: tab thua nhận lỗi và đọc lại khoá của tab thắng; put thì tab sau đè, tin của tab trước không giải mã được nữa', 'Vì add tự mã hoá'], dung: 2, giai: 'Ghi có điều kiện để chống chen ngang, giống INSERT vào khoá chính trên máy chủ.' },
    { id: '42h', hoi: 'Trang mở qua `http://192.168.1.20` (không phải https, không phải localhost). Hàng chờ của dự án làm gì?', chon: ['Cất tin dạng chữ trơn vì không mã hoá được', 'Không có hàng chờ: crypto.subtle không có thì không cất, không bao giờ cất tin chưa mã hoá', 'Tự chuyển sang https', 'Mã hoá bằng base64 thay thế'], dung: 1, giai: 'Thiếu điều kiện an toàn thì từ chối tính năng, không chạy chế độ yếu (luật 1).' }
  ],
  them: [
    { k: 'thu', id: '42u', loai: 'js', cao: true,
      de: 'Viết `layKhoa(kho, sinh)` (bất đồng bộ) giống `layKhoa` của dự án, trên một kho giả có `get(k)`, `add(k, v)` (ném lỗi nếu khoá đã có), `put(k, v)` (ghi đè), tất cả trả lời hứa. Khoá cất dưới tên `\'khoa-chinh\'`. Có rồi thì trả nó, không gọi `sinh`. Chưa có thì `await sinh()` lấy khoá mới, cất bằng thao tác **chỉ ghi khi chưa có**; cất được thì trả khoá mới; bị từ chối thì đọc lại và trả khoá đã có; đọc lại vẫn không có thì **ném lỗi** `\'Không tạo được khoá mã hoá trên máy.\'`. Hàm chấm chạy hai “tab” cùng lúc: cả hai phải nhận **cùng một khoá**, và đó cũng là khoá nằm trong kho.',
      mau: ma`
        async function layKhoa(kho, sinh) {
          const cu = await kho.get('khoa-chinh');
          if (cu) return cu;
          const moi = await sinh();
          await kho.put('khoa-chinh', moi);   // tab sau đè khoá của tab trước
          return moi;
        }

      ` + CHAM_42U,
      giai: ma`
        const TEN = 'khoa-chinh';

        async function layKhoa(kho, sinh) {
          const cu = await kho.get(TEN);
          if (cu) return cu;
          const moi = await sinh();
          try {
            await kho.add(TEN, moi);
            return moi;
          } catch {
            const thang = await kho.get(TEN);
            if (thang) return thang;
            throw new Error('Không tạo được khoá mã hoá trên máy.');
          }
        }

      ` + CHAM_42U,
      giai_thich: 'Hai tab cùng đọc thấy “chưa có” (cả hai `get` xong trước khi ai kịp ghi), cùng sinh khoá. Với `put`, tab 1 mã hoá tin bằng `khoa-1` rồi tab 2 đè thành `khoa-2`: tin của tab 1 vĩnh viễn không giải mã được, tức là **mất một tin tố giác** mà không ai biết. Với `add`, chỉ một bên ghi được; bên thua đọc lại và dùng khoá của bên thắng. Ca kho hỏng (`add` lỗi mà đọc lại vẫn trống) phải ném lỗi: trả `moi` lúc này nghĩa là mã hoá bằng một khoá không ai cất, tin vừa cất xong đã thành rác. Báo lỗi để tầng trên xử lý (không cất vào hàng chờ, báo bà con) là fail-safe.',
      goi_y: ['Giữ nguyên hai dòng đầu của mã mẫu; chỉ thay `put` bằng `add` trong một `try`.', 'Trong `catch`: `const thang = await kho.get(TEN); if (thang) return thang;`', 'Còn lại: `throw new Error(\'Không tạo được khoá mã hoá trên máy.\')`'],
      kiem: [
        { goi: 'haiTab', vao: [], ra: ['khoa-1', 'khoa-1', 'khoa-1', 'khoa-1'], bao: 'Hai tab cùng lúc phải nhận cùng một khoá, và đó là khoá trong kho.' },
        { goi: 'coSan', vao: [], ra: ['khoa-cu', 0], bao: 'Có khoá rồi thì không sinh khoá mới.' },
        { nem: 'khoHong', vao: [], bao: 'Kho hỏng: phải báo lỗi, không dùng khoá không ai cất.' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'MDN: Web Crypto API', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API', loai: 'doc' },
      { ten: 'MDN: SubtleCrypto.encrypt (AES-GCM)', url: 'https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/encrypt', loai: 'doc' },
      { ten: 'MDN: Secure contexts', url: 'https://developer.mozilla.org/en-US/docs/Web/Security/Secure_Contexts', loai: 'doc' },
      { ten: 'OWASP: Cryptographic Storage Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html', loai: 'doc' }
    ] }
  ]
};
