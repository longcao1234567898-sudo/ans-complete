'use strict';
const { ma } = require('../../cong-cu');

/* Hàm thử của 56u: dựng một kho mô-đun giả rồi gọi hệ mô-đun người học viết. Giữ nguyên trong mau và giai. */
const THU_56U = ma`
  // ---- hàm thử, giữ nguyên ----
  function thuNap() {
    let soLanTaoPool = 0;
    const kho = {
      db(module, exports, nap) {
        soLanTaoPool++;                                   // tạo "pool" kết nối: tốn kém, chỉ nên một lần
        module.exports = { pool: { ten: 'pool-' + soLanTaoPool } };
      },
      submissions(module, exports, nap) {
        const { pool } = nap('db');
        exports.pool = pool;
      },
      auth(module, exports, nap) {
        const { pool } = nap('db');
        exports.pool = pool;
      },
    };
    const nap = taoHeMoDun(kho);
    const a = nap('submissions');
    const b = nap('auth');
    let loiThieu = '';
    try { nap('khong-co'); } catch (e) { loiThieu = e.message; }
    return { soLanTaoPool, cungMotPool: a.pool === b.pool, tenPool: a.pool && a.pool.ten, loiThieu };
  }
`;

module.exports = {
  n: 56,
  muc_tieu: [
    'Biết Node.js là gì: cùng ngôn ngữ JavaScript, khác môi trường; trên máy chủ không có `document`, `window`, nhưng có `process`, tệp, mạng, tiến trình con',
    'Đọc được hai kiểu mô-đun: ES module (`import`/`export`, `"type": "module"`) và CommonJS (`require`/`module.exports`); hiểu mô-đun chỉ chạy **một lần** rồi được dùng lại',
    'Đọc `server/package.json` của dự án: scripts, `engines`, khoảng phiên bản `^` và phiên bản ghim cứng; biến môi trường qua `process.env` và tệp `.env`',
    'Hiểu vòng lặp sự kiện: một luồng phục vụ mọi người, nên việc nặng CPU phải tách ra (tiến trình con) và chỉ đưa cho nó đúng những gì nó cần'
  ],
  hoc: [
    { k: 'p', t: 'Bảy phần đầu, JavaScript của bạn chạy trong trình duyệt của người dân. Từ hôm nay, nó chạy trên **máy chủ**: một máy luôn bật, nhận yêu cầu của hàng nghìn trình duyệt, đọc ghi cơ sở dữ liệu. Phần mềm cho phép JavaScript chạy ngoài trình duyệt tên là **Node.js**. Nó lấy bộ máy chạy JavaScript của Chrome (V8), bỏ phần trang web, thêm phần làm việc với tệp, mạng, tiến trình.' },

    { k: 'h', t: 'Cùng ngôn ngữ, khác môi trường' },
    { k: 'bang', dau: ['', 'Trình duyệt', 'Node.js trên máy chủ'], dong: [
      ['Có sẵn', '`document`, `window`, `localStorage`, `fetch`', '`process` (biến môi trường, thoát chương trình), `fs` (tệp), `crypto`, `child_process`, `fetch`'],
      ['Không có', 'Đọc tệp trên máy người dùng, mở cổng mạng', '`document`, `window`, giao diện: máy chủ không vẽ trang nào'],
      ['Ai chạy mã', 'Người dân, trên máy của họ: sửa được mọi thứ', 'Bạn, trên máy của bạn: người dân chỉ gửi yêu cầu tới'],
      ['Sống bao lâu', 'Tới khi đóng thẻ', 'Liên tục nhiều ngày; một lỗi không bắt có thể làm sập phục vụ cho tất cả']
    ] },
    { k: 'p', t: 'Dòng thứ ba là lý do của luật “Kiểm ở backend, luôn luôn.”: mã trên máy chủ là mã duy nhất người dân **không** sửa được. Cũng vì thế mà khoá bí mật chỉ được nằm ở đây.' },

    { k: 'h', t: 'Mô-đun: ES module và CommonJS' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/index.js — ES module (vì server/package.json có "type": "module")
      import 'dotenv/config';                         // nạp tệp .env vào process.env, TRƯỚC mọi thứ khác
      import express from 'express';                  // gói từ node_modules
      import { pool } from './db.js';                 // tệp của mình: đường dẫn tương đối, có đuôi .js
      import { errorHandler } from './middleware/errorHandler.js';
      // …
      export default app;                             // cho tệp khác (và bộ test) import

      // khoa-hoc-web/v2/xay.js — CommonJS (công cụ của khoá học này)
      const fs = require('fs');
      const { ma } = require('./cong-cu');
      module.exports = { … };
    ` },
    { k: 'ds', t: [
      '**ES module** (ESM) là chuẩn của ngôn ngữ, giống hệt cách viết trong React ở [[48]]. **CommonJS** là kiểu cũ riêng của Node, vẫn gặp rất nhiều.',
      'Node chọn kiểu theo trường `"type"` của tệp `package.json` gần nhất: `"module"` thì `.js` là ESM, không có (hoặc `"commonjs"`) thì là CommonJS.',
      'Chuyện thật khi viết khoá học này: gốc kho có `package.json` với `"type": "module"` (cho giao diện React), còn công cụ dựng bài viết bằng `require`. Chạy lên là lỗi `require is not defined in ES module scope`. Cách sửa không phải viết lại công cụ, mà thêm một tệp `khoa-hoc-web/package.json` chỉ ghi `"type": "commonjs"`: Node gặp tệp gần hơn và dùng kiểu của nó.',
      'Mỗi mô-đun chỉ **chạy một lần**, lần nạp đầu tiên. Lần sau, ai nạp cũng nhận lại đúng đối tượng đã xuất. Vì vậy `pool` kết nối MySQL trong `db.js` chỉ được tạo một lần và mọi route dùng chung (bài 56u tự làm cơ chế này).'
    ] },

    { k: 'h', t: 'Tờ khai của máy chủ: package.json' },
    { k: 'ma', ngon: 'json', t: ma`
      {
        "type": "module",
        "scripts": {
          "dev": "node --watch src/index.js",
          "start": "node src/index.js",
          "start:cong-khai": "node src/may-chu-cong-khai.js",
          "start:can-bo": "node src/may-chu-can-bo.js",
          "test": "node --test tests/*.test.js"
        },
        "engines": { "node": ">=20" },
        "dependencies": {
          "express": "^4.19.2",
          "helmet": "^8.2.0",
          "pdfjs-dist": "4.10.38",
          "tesseract.js": "7.0.0"
        }
      }
    ` },
    { k: 'ds', t: [
      'Ba lệnh khởi động ứng với **ba biến thể** máy chủ: gộp (`index.js`), chỉ phần công khai, chỉ phần cán bộ. CLAUDE.md nhắc: sửa lớp bảo vệ ở một tệp thì phải kiểm cả ba. Ngày [[59]] đọc chúng.',
      '`node --watch` tự khởi động lại khi bạn lưu tệp (chỉ dùng lúc phát triển). `node --test` là bộ chạy kiểm thử có sẵn trong Node, không cần cài thêm gì ([[86]]).',
      '`"engines": { "node": ">=20" }`: dự án dùng tính năng của Node 20 trở lên. Chạy trên Node cũ hơn thì lỗi lạ, nên ghi rõ ra.',
      'Phiên bản viết theo dạng `chính.phụ.vá` (semver). `^4.19.2` nghĩa là “từ 4.19.2 trở lên, nhưng vẫn là 4.x”: nhận bản sửa lỗi và tính năng mới, không nhận bản 5 có thể phá vỡ cách dùng.',
      '`pdfjs-dist` và `tesseract.js` bị **ghim cứng** (không có `^`). Hai gói này đọc tệp lạ do người dân gửi lên ([[85]]); một bản mới có thể đổi cách xử lý tệp. Ghim cứng nghĩa là chỉ nâng khi người làm dự án chủ động nâng và kiểm lại.',
      '`package-lock.json` ghi **đúng** bản đã cài của mọi gói, kể cả gói con. Trên máy chủ dùng `npm ci` để cài đúng như thế ([[11]]).'
    ] },

    { k: 'h', t: 'Biến môi trường và tệp .env' },
    { k: 'p', t: 'Mật khẩu cơ sở dữ liệu, khoá ký JWT, khoá mã hoá không được viết trong mã: mã lên GitHub, ai đọc mã cũng thấy. Chúng nằm trong **biến môi trường**, đọc bằng `process.env.TEN_BIEN`. Lúc phát triển, bạn ghi chúng vào tệp `server/.env`; dòng `import \'dotenv/config\'` đọc tệp đó vào `process.env`. Trên máy chủ thật, chúng được khai trong bảng điều khiển của nơi chạy (Render) hay tệp riêng trên máy.' },
    { k: 'ds', t: [
      '`.gitignore` của dự án có `.env` và `.env.*`, nhưng có dòng `!.env.example`: tệp mẫu **chỉ ghi tên biến**, không có giá trị thật, được đưa lên để người mới biết cần khai những gì. Xem tên biến: `grep -o "^[A-Z_]*=" server/.env.example`.',
      'Biến môi trường ở máy chủ khác hẳn biến `VITE_*` ở giao diện. “Không đặt secret vào biến `VITE_*`.”: biến `VITE_*` bị nhúng vào tệp JavaScript gửi cho mọi người; biến ở máy chủ thì không rời khỏi máy chủ.',
      'Biến môi trường luôn là **chuỗi** hoặc **không có** (`undefined`). `PORT=4000` cho ra chuỗi `\'4000\'`. Thiếu biến thì phải quyết định rõ: dùng giá trị mặc định an toàn, hay từ chối khởi động ([[65]]).'
    ] },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/index.js
      /* Nguồn dev (localhost) CHỈ khi máy khai tường minh development/test: trước đây
         luôn có, kèm credentials — trang bất kỳ chạy ở localhost trên máy cán bộ thành nguồn được
         tin của máy chủ thật. Không dựa vào "khác production": Render không đặt NODE_ENV. */
      const mayCaNhan = ['development', 'test'].includes(process.env.NODE_ENV || '');
    ` },
    { k: 'luat', t: '“Fail-safe, không fail-open.” Viết `process.env.NODE_ENV !== \'production\'` thì máy chủ thật quên khai `NODE_ENV` sẽ tự coi mình là máy cá nhân và mở cửa cho localhost. Viết theo allow-list `[\'development\', \'test\'].includes(…)` thì quên khai nghĩa là **không** phải máy cá nhân: chế độ chặt.' },

    { k: 'h', t: 'Một luồng phục vụ tất cả: vòng lặp sự kiện' },
    { k: 'p', t: 'Node chạy mã JavaScript của bạn trên **một luồng**. Nó phục vụ được nhiều người cùng lúc nhờ một mẹo: hễ phải **chờ** (hỏi MySQL, đọc tệp, gọi mạng) thì nó gửi việc đó đi rồi quay sang phục vụ người khác; khi có kết quả, hàm đang `await` chạy tiếp. Cơ chế này gọi là **vòng lặp sự kiện** (event loop). Nhưng nếu mã của bạn **tính toán** lâu, không chờ gì cả, thì luồng duy nhất bị giữ, và mọi người khác đứng chờ.' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/trich-chu/index.js (trích)
      /* Gửi từng tệp sang tiến trình con và chờ chữ trả về.
         · MỘT việc một lúc: OCR ăn hết một lõi CPU và cả trăm MB bộ nhớ; chạy song
           song trên máy chủ nhỏ là kéo chậm cả việc nhận tin của người dân.
         · Quá giờ -> giết tiến trình con, lượt sau dựng cái mới.
         Tiến trình con nhận môi trường TỐI THIỂU — không khoá bí mật nào đi theo. */
      import { fork } from 'node:child_process';

      function moiTruongCon() {
        /* Liệt kê CÁI ĐƯỢC ĐI (allow-list), không lọc cái cấm: thêm khoá mới vào
           .env sau này cũng không tự lọt sang tiến trình đọc tệp lạ */
        const env = { NODE_ENV: process.env.NODE_ENV || 'production' };
        if (process.env.TMPDIR) env.TMPDIR = process.env.TMPDIR;
        return env;
      }
    ` },
    { k: 'ds', t: [
      'Đọc chữ trong ảnh (OCR) là việc tính toán rất nặng. Dự án đẩy nó sang một **tiến trình con** (`fork`): một chương trình Node riêng, có luồng riêng. Luồng chính vẫn rảnh để nhận tin.',
      'Tiến trình con đọc tệp **lạ** do người dân gửi. Nếu một tệp độc khai thác được thư viện đọc tệp, nó chỉ thấy môi trường tối thiểu: không có `JWT_SECRET`, không có khoá mã hoá. Đó là “Allow-list, không deny-list.” áp vào biến môi trường: liệt kê cái được đi, không liệt kê cái bị cấm.',
      'Cùng lý do, mỗi yêu cầu đăng nhập dùng `await bcrypt.compare(…)` (chạy ngoài luồng chính). Bản đồng bộ `bcrypt.hashSync` chỉ xuất hiện **một lần**, lúc khởi động, để tạo một mã băm giả (`DUMMY_HASH` trong `routes/auth.js`, học ở [[63]]).'
    ] },

    { k: 'h', t: 'Khung của tệp khởi động' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/index.js (khung, rút gọn)
      const app = express();
      app.use(helmet(…)); app.use(cors(…)); /* … các trạm kiểm, [[59]] */
      app.use('/api/submissions', submissionsRouter);   /* … các route */
      app.use((_req, res) => res.status(404).json({ error: 'Endpoint không tồn tại.' }));
      app.use(errorHandler);

      async function start() {
        /* máy chạy thật thiếu TURNSTILE_SECRET_KEY -> NÉM LỖI, không khởi động.
           Kiểm ĐẦU TIÊN — trước việc nền, trước khi nghe cổng. */
        kiemKhoaTurnstileKhiKhoiDong();
        /* … bật việc nền, thử kết nối MySQL … */
        app.listen(PORT, diaChiNghe(), () => { … });
      }

      /* Không tự chạy khi đang chạy test: nạp module này sẽ MỞ CỔNG và KẾT NỐI MySQL,
         trong khi bộ test phải chạy được trên máy không có MySQL. */
      const dungKhiLoiKhoiDong = (e) => { console.error(e?.stack || e); process.exit(1); };
      if (process.env.NODE_ENV !== 'test') start().catch(dungKhiLoiKhoiDong);

      export default app;
    ` },
    { k: 'ds', t: [
      'Thứ tự đọc: tạo ứng dụng → các trạm kiểm → các route → “không có đường này” (404) → bắt lỗi chung ([[33]]). Ngày [[57]] bạn tự dựng một khung như vậy.',
      '`process.exit(1)`: thoát với mã khác 0 ([[11]]) để nơi chạy máy chủ biết là **hỏng**, không phải “đang chạy mà không phục vụ ai”. Chú thích ghi rõ: không trông vào cách Node xử lý mặc định một lời hứa bị từ chối mà không ai bắt.',
      '`export default app` cho bộ test nạp ứng dụng mà không mở cổng: test gọi thẳng vào `app`.'
    ] },
    { k: 'du-an', t: 'Trong `server/`, đếm số gói phụ thuộc lúc bạn đọc: `node -e "console.log(Object.keys(require(\'./package.json\').dependencies).length)"`. Gói nào không có `^`? Vì sao các gói đó bị ghim? Rồi tìm mọi chỗ dùng tiến trình con: `grep -rln "child_process" src`.' }
  ],
  lam: [
    { k: 'thu', id: '56t', loai: 'js',
      de: 'Viết `khopPhienBan(khoang, ban)` trả `true` nếu phiên bản `ban` (dạng `chính.phụ.vá`) thoả khoảng `khoang`. Ba dạng khoảng: **ghim cứng** `4.10.38` (phải bằng đúng); **dấu mũ** `^x.y.z` (cùng số chính và không nhỏ hơn `x.y.z`; riêng khi số chính là `0` thì phải cùng cả số phụ); **dấu ngã** `~x.y.z` (cùng số chính và số phụ, số vá không nhỏ hơn). So **theo số**, không so theo chuỗi: `4.10.0` lớn hơn `4.9.0`.',
      mau: ma`
        function khopPhienBan(khoang, ban) {
          if (khoang.startsWith('^') || khoang.startsWith('~')) return ban >= khoang.slice(1);
          return ban === khoang;
        }
      `,
      giai: ma`
        function tach(ban) {
          return ban.split('.').map(Number);
        }

        // so sánh hai phiên bản: âm nếu a < b, 0 nếu bằng, dương nếu a > b
        function soSanh(a, b) {
          for (let i = 0; i < 3; i++) {
            if (a[i] !== b[i]) return a[i] - b[i];
          }
          return 0;
        }

        function khopPhienBan(khoang, ban) {
          const v = tach(ban);
          const dau = khoang[0];
          if (dau !== '^' && dau !== '~') return soSanh(v, tach(khoang)) === 0;
          const m = tach(khoang.slice(1));
          if (soSanh(v, m) < 0) return false;
          if (v[0] !== m[0]) return false;
          if (dau === '~' || m[0] === 0) return v[1] === m[1];
          return true;
        }
      `,
      giai_thich: 'So chuỗi thì `\'4.10.0\' >= \'4.9.0\'` là **sai** vì ký tự `1` đứng trước `9`. Phải tách thành số rồi so từng phần. Bản mẫu còn quên giới hạn trên: `^4.19.2` nhận cả `5.0.0`, đúng loại bản lớn có thể phá vỡ cách dùng mà dấu mũ sinh ra để chặn. Với số chính `0`, npm coi mỗi bản phụ là có thể phá vỡ, nên `^0.4.2` chỉ nhận `0.4.x`.',
      goi_y: ['Tách: `ban.split(\'.\').map(Number)` cho ra `[4, 19, 2]`.', 'Viết `soSanh(a, b)` đi từng phần, trả hiệu của phần đầu tiên khác nhau.', 'Dấu mũ: không nhỏ hơn và cùng số chính; nếu số chính là 0 thì thêm điều kiện cùng số phụ. Dấu ngã: không nhỏ hơn và cùng số chính, số phụ.'],
      kiem: [
        { goi: 'khopPhienBan', vao: ['^4.19.2', '4.21.2'], ra: true },
        { goi: 'khopPhienBan', vao: ['^4.19.2', '4.19.2'], ra: true },
        { goi: 'khopPhienBan', vao: ['^4.19.2', '5.0.0'], ra: false, bao: 'Dấu mũ không nhận bản chính mới.' },
        { goi: 'khopPhienBan', vao: ['^4.19.2', '4.18.9'], ra: false },
        { goi: 'khopPhienBan', vao: ['^4.9.0', '4.10.0'], ra: true, bao: 'So theo số: 10 lớn hơn 9.' },
        { goi: 'khopPhienBan', vao: ['~1.4.7', '1.4.9'], ra: true },
        { goi: 'khopPhienBan', vao: ['~1.4.7', '1.5.0'], ra: false },
        { goi: 'khopPhienBan', vao: ['4.10.38', '4.10.38'], ra: true },
        { goi: 'khopPhienBan', vao: ['4.10.38', '4.10.39'], ra: false, bao: 'Ghim cứng: chỉ đúng một bản.' },
        { goi: 'khopPhienBan', vao: ['^0.4.2', '0.4.9'], ra: true },
        { goi: 'khopPhienBan', vao: ['^0.4.2', '0.5.0'], ra: false, bao: 'Số chính 0: dấu mũ giữ cả số phụ.' }
      ] },
    { k: 'thu', id: '56t2', loai: 'js',
      de: 'Viết hai hàm đọc biến môi trường, nhận đối tượng `env` (giống `process.env`) làm tham số. (1) `laMayCaNhan(env)`: `true` **chỉ** khi `env.NODE_ENV` đúng bằng `development` hoặc `test`; thiếu biến, viết hoa, hay bất kỳ giá trị nào khác đều là `false`. (2) `moiTruongCon(env)`: trả đối tượng mới chỉ gồm `NODE_ENV` (lấy từ `env`, thiếu thì `\'production\'`) và `TMPDIR` (chỉ khi `env` có `TMPDIR`). Mọi biến khác, kể cả biến thêm vào sau này, **không** được đi theo.',
      mau: ma`
        function laMayCaNhan(env) {
          return env.NODE_ENV !== 'production';
        }

        function moiTruongCon(env) {
          const con = { ...env };
          delete con.JWT_SECRET;
          delete con.ENCRYPTION_KEY;
          if (!con.NODE_ENV) con.NODE_ENV = 'production';
          return con;
        }
      `,
      giai: ma`
        function laMayCaNhan(env) {
          return ['development', 'test'].includes(env.NODE_ENV || '');
        }

        function moiTruongCon(env) {
          const con = { NODE_ENV: env.NODE_ENV || 'production' };
          if (env.TMPDIR) con.TMPDIR = env.TMPDIR;
          return con;
        }
      `,
      giai_thich: 'Bản mẫu là deny-list ở cả hai hàm. `!== \'production\'` biến “quên khai” thành “máy cá nhân”: máy chủ thật trên Render (không đặt `NODE_ENV`) mở cửa cho localhost. `moiTruongCon` của mẫu chép hết rồi xoá vài khoá đã biết: `HASH_PEPPER`, `DB_PASSWORD` và mọi khoá thêm sau này vẫn lọt sang tiến trình đọc tệp lạ. Allow-list thì quên một dòng chỉ làm thiếu tính năng, không làm lộ bí mật.',
      goi_y: ['`[\'development\', \'test\'].includes(env.NODE_ENV || \'\')`.', 'Tạo đối tượng **mới** từ đầu, chỉ gán những khoá được phép; đừng sao chép `env` rồi xoá bớt.'],
      kiem: [
        { goi: 'laMayCaNhan', vao: [{ NODE_ENV: 'development' }], ra: true },
        { goi: 'laMayCaNhan', vao: [{ NODE_ENV: 'test' }], ra: true },
        { goi: 'laMayCaNhan', vao: [{}], ra: false, bao: 'Quên khai NODE_ENV thì là máy thật, chế độ chặt.' },
        { goi: 'laMayCaNhan', vao: [{ NODE_ENV: 'Development' }], ra: false },
        { goi: 'laMayCaNhan', vao: [{ NODE_ENV: 'staging' }], ra: false },
        { goi: 'moiTruongCon', vao: [{ NODE_ENV: 'production', JWT_SECRET: 'khoa-gia-1', HASH_PEPPER: 'khoa-gia-2', DB_PASSWORD: 'khoa-gia-3', TMPDIR: '/tmp' }], ra: { NODE_ENV: 'production', TMPDIR: '/tmp' }, bao: 'Chỉ NODE_ENV và TMPDIR được đi theo.' },
        { goi: 'moiTruongCon', vao: [{ ENCRYPTION_KEY: 'khoa-gia-4', KHOA_MOI_THEM_SAU: 'x' }], ra: { NODE_ENV: 'production' } }
      ] },
    { k: 'may', tieu: 'Chạy Node trên máy bạn', buoc: [
      'Mở dòng lệnh, gõ `node -v`. Dự án đòi Node bao nhiêu? (`grep -n "engines" -A2 server/package.json`.)',
      'Tạo tệp `thu.mjs` (đuôi `.mjs` luôn là ES module) với hai dòng: `console.log(typeof window, typeof document);` và `console.log(process.version, process.platform);`. Chạy `node thu.mjs`. Hai chữ đầu là gì?',
      'Thêm dòng `console.log(process.env.CHAO);` rồi chạy `CHAO=xinchao node thu.mjs` (trên Windows PowerShell: `$env:CHAO="xinchao"; node thu.mjs`). Chạy lại không có `CHAO=`: in ra gì?',
      'Thử vòng lặp sự kiện: thêm `setTimeout(() => console.log(\'hẹn giờ\'), 0); Promise.resolve().then(() => console.log(\'lời hứa\')); console.log(\'thẳng\');`. Đoán thứ tự trước khi chạy.',
      'Trong kho dự án, mở `server/.env.example`. Đếm số biến lúc bạn đọc: `grep -c "^[A-Z_]*=" server/.env.example`. Tệp này có giá trị bí mật thật không?'
    ] }
  ],
  kiem: [
    { id: '56a', hoi: 'Chạy `console.log(typeof document)` bằng Node trên máy chủ in ra gì?', chon: ['`object`', '`undefined`: máy chủ không có trang web nào để có `document`', '`function`', 'Lỗi cú pháp'], dung: 1, giai: 'Node có `process`, `fs`, `crypto`…, không có DOM.' },
    { id: '56b', hoi: 'Gốc kho có `"type": "module"`. Công cụ viết bằng `require` báo `require is not defined in ES module scope`. Cách sửa nhỏ nhất?', chon: ['Thêm `package.json` riêng trong thư mục công cụ với `"type": "commonjs"`', 'Xoá `"type"` ở gốc kho', 'Cài lại Node', 'Đổi mọi `require` thành `fetch`'], dung: 0, giai: 'Node dùng `package.json` gần nhất. Sửa ở gốc sẽ làm hỏng giao diện React.' },
    { id: '56c', hoi: '`"express": "^4.19.2"` nhận bản nào?', chon: ['Chỉ đúng 4.19.2', 'Mọi bản, kể cả 5.0.0', 'Từ 4.19.2 trở lên nhưng vẫn là 4.x', 'Chỉ các bản 4.19.x'], dung: 2, giai: '`~4.19.2` mới là “chỉ 4.19.x”.' },
    { id: '56d', hoi: 'Vì sao `pdfjs-dist` bị ghim cứng `4.10.38` (không có `^`)?', chon: ['Vì npm không cho dùng ^ với gói này', 'Vì bản mới chậm hơn', 'Vì gói này miễn phí', 'Gói đọc tệp lạ của người dân; chỉ nâng khi người làm dự án chủ động nâng và kiểm lại'], dung: 3, giai: 'Một bản mới có thể đổi cách xử lý tệp nguy hiểm mà không ai để ý.' },
    { id: '56e', hoi: 'Viết `const mayCaNhan = process.env.NODE_ENV !== \'production\'`. Máy chủ thật quên khai `NODE_ENV`. Chuyện gì xảy ra?', chon: ['Máy chủ không khởi động', 'Máy chủ tự coi mình là máy cá nhân và nới lỏng (ví dụ mở cửa cho localhost): fail-open', 'Không sao, Node tự đặt production', 'Máy chủ chạy chậm hơn'], dung: 1, giai: 'Allow-list `[\'development\', \'test\'].includes(…)` thì quên khai nghĩa là chế độ chặt.' },
    { id: '56f', hoi: 'Máy chủ Node đang tính một việc nặng 3 giây (không có `await` nào). Trong 3 giây đó, yêu cầu của người dân khác thì sao?', chon: ['Được phục vụ song song như thường', 'Bị từ chối với mã 429', 'Phải chờ: chỉ có một luồng chạy mã JavaScript', 'Được chuyển sang máy khác'], dung: 2, giai: 'Vì vậy dự án đẩy OCR sang tiến trình con, mỗi lần một việc.' },
    { id: '56g', hoi: 'Tiến trình con đọc tệp do người dân gửi chỉ nhận `NODE_ENV` và `TMPDIR`. Vì sao không chép cả `process.env` rồi xoá các khoá bí mật?', chon: ['Vì chép chậm', 'Vì Node cấm xoá biến môi trường', 'Vì tiến trình con không đọc được biến môi trường', 'Deny-list sót khoá thêm sau này; allow-list quên một dòng chỉ làm thiếu tính năng, không lộ bí mật'], dung: 3, giai: '“Allow-list, không deny-list.” áp vào biến môi trường.' },
    { id: '56h', hoi: 'Vì sao `index.js` không tự gọi `start()` khi `NODE_ENV` là `test`?', chon: ['Để bộ test nạp `app` mà không mở cổng và không cần MySQL', 'Để chạy nhanh hơn trên máy thật', 'Vì test không được dùng Express', 'Để giấu lỗi khởi động'], dung: 0, giai: '`export default app` cho test gọi thẳng vào ứng dụng.' }
  ],
  them: [
    { k: 'thu', id: '56u', loai: 'js', cao: true,
      de: 'Tự làm một hệ mô-đun kiểu CommonJS thu nhỏ để thấy vì sao `pool` chỉ được tạo một lần. Viết `taoHeMoDun(kho)`: `kho` là đối tượng `{ tenMoDun: function (module, exports, nap) { … } }`. Trả về hàm `nap(ten)`: lần đầu nạp một tên thì tạo `module = { exports: {} }`, **cất vào bộ nhớ đệm trước**, gọi hàm của mô-đun với `(module, module.exports, nap)`, rồi trả `module.exports`; những lần sau trả lại đúng `module.exports` đã cất, **không** chạy lại. Tên không có trong `kho` (dùng `Object.hasOwn`) thì ném `Error` với thông điệp `Cannot find module \'<tên>\'`. Hàm thử `thuNap` có sẵn, giữ nguyên.',
      mau: ma`
        function taoHeMoDun(kho) {
          return function nap(ten) {
            const module = { exports: {} };
            kho[ten](module, module.exports, nap);
            return module.exports;
          };
        }
      ` + '\n' + THU_56U,
      giai: ma`
        function taoHeMoDun(kho) {
          const daNap = new Map();          // bộ nhớ đệm: tên -> module
          function nap(ten) {
            if (daNap.has(ten)) return daNap.get(ten).exports;
            if (!Object.hasOwn(kho, ten)) throw new Error("Cannot find module '" + ten + "'");
            const module = { exports: {} };
            daNap.set(ten, module);         // cất TRƯỚC khi chạy: hai mô-đun nạp vòng nhau không lặp vô tận
            kho[ten](module, module.exports, nap);
            return module.exports;
          }
          return nap;
        }
      ` + '\n' + THU_56U,
      giai_thich: 'Node làm đúng như vậy: mỗi mô-đun chạy một lần, kết quả nằm trong bộ nhớ đệm, mọi nơi `require` (hay `import`) cùng một tệp đều nhận cùng một đối tượng. Nhờ thế `submissions.js` và `auth.js` dùng chung **một** `pool` kết nối MySQL thay vì mỗi tệp mở một bể kết nối riêng. Cất vào bộ nhớ đệm **trước** khi chạy là để hai mô-đun nạp vòng nhau nhận được bản đang dựng dở thay vì lặp vô tận. `Object.hasOwn` chặn tên như `toString` (có sẵn trên mọi đối tượng) bị coi là một mô-đun. Bản mẫu chạy lại `db` ở mỗi lần nạp (hai pool), và tên lạ làm vỡ bằng một lỗi khó hiểu.',
      goi_y: ['Giữ một `Map` ngoài hàm `nap`: `const daNap = new Map();`.', 'Thứ tự trong `nap`: đã có thì trả ngay; không có trong `kho` thì ném lỗi; tạo `module`, `daNap.set(ten, module)`, chạy, trả `module.exports`.', 'Lỗi: `throw new Error("Cannot find module \'" + ten + "\'")`.'],
      kiem: [
        { goi: 'thuNap', vao: [], ra: { soLanTaoPool: 1, cungMotPool: true, tenPool: 'pool-1', loiThieu: "Cannot find module 'khong-co'" }, bao: 'db chỉ chạy một lần; hai nơi nạp nhận cùng một pool; tên lạ báo lỗi rõ ràng.' },
        { ma_co: 'hasOwn', ten: 'kiểm tên bằng Object.hasOwn' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'nodejs.org: Introduction to Node.js', url: 'https://nodejs.org/en/learn/getting-started/introduction-to-nodejs', loai: 'doc' },
      { ten: 'nodejs.org: Modules, ECMAScript modules', url: 'https://nodejs.org/api/esm.html', loai: 'doc' },
      { ten: 'nodejs.org: Don\'t Block the Event Loop', url: 'https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop', loai: 'doc' },
      { ten: 'docs.npmjs.com: About semantic versioning', url: 'https://docs.npmjs.com/about-semantic-versioning', loai: 'doc' },
      { ten: 'YouTube: Node.js cho người mới bắt đầu (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=node.js+cho+ng%C6%B0%E1%BB%9Di+m%E1%BB%9Bi+b%E1%BA%AFt+%C4%91%E1%BA%A7u', loai: 'video' }
    ] }
  ]
};
