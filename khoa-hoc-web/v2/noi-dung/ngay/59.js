'use strict';
const { ma } = require('../../cong-cu');

/* 59u: bộ giới hạn lượt có sẵn và ba route. */
const NEN_59U = ma`
  const express = require('express');

  // ---- có sẵn, giữ nguyên ----
  const MB = 1024 * 1024;
  const demLuot = new Map();
  function gioiHanLuot(req, res, next) {          // mỗi IP tối đa 3 lượt (bản thử)
    const n = (demLuot.get(req.ip) || 0) + 1;
    demLuot.set(req.ip, n);
    if (n > 3) return res.status(429).json({ error: 'Bạn gửi quá nhanh. Vui lòng thử lại sau.' });
    next();
  }
  function cacRoute(app) {
    app.get('/api/health', (req, res) => res.json({ ok: true }));
    app.post('/api/submissions', (req, res) => res.status(201).json({ ok: true }));
    app.post('/api/tin-tuc/:id/xem', (req, res) => res.json({ ok: true }));
    app.use((req, res) => res.status(404).json({ error: 'Endpoint không tồn tại.' }));
  }
  // ---- hết phần có sẵn ----
`;

const CHINH_SACH_QUYEN = 'camera=(), microphone=(), geolocation=(), payment=(), usb=()';
const CSP_59 = "default-src 'none'; frame-ancestors 'none'";

module.exports = {
  n: 59,
  muc_tieu: [
    'Hiểu middleware là một **chuỗi trạm kiểm** `(req, res, next)`: mỗi trạm hoặc trả lời, hoặc gọi `next()`; thứ tự khai báo là thứ tự chạy',
    'Đọc được thứ tự các lớp ở máy chủ dự án và **vì sao** lớp rẻ đứng trước, đọc thân yêu cầu đứng sau giới hạn lượt',
    'Biết helmet đặt những tiêu đề nào; CORS là gì, không là gì, và vì sao phải là allow-list',
    'Giới hạn cỡ gói: 1 MB mặc định, gói lớn chỉ ở đúng đường cần, từ chối thân nén; và nhớ dự án có **ba** điểm khởi động máy chủ'
  ],
  hoc: [
    { k: 'p', t: 'Hôm [[57]] bạn đã gặp hai hàm “đặc biệt”: hàm 404 cuối cùng và bộ bắt lỗi bốn tham số. Cả hai là **middleware**. Hôm nay mở rộng ra: mọi lớp bảo vệ chung của máy chủ dự án (tiêu đề bảo mật, CORS, giới hạn lượt, chặn IP, giới hạn cỡ gói) đều là middleware, xếp thành một hàng trước các route.' },

    { k: 'h', t: 'Một trạm kiểm' },
    { k: 'ma', ngon: 'js', t: ma`
      function ghiNhatKy(req, res, next) {
        console.log(req.method + ' ' + req.path);
        next();                       // cho yêu cầu đi tiếp tới trạm sau
      }

      function chiNhanJson(req, res, next) {
        if (req.method === 'POST' && !req.is('application/json')) {
          return res.status(415).json({ error: 'Chỉ nhận JSON.' });   // trả lời: dừng ở đây
        }
        next();
      }

      app.use(ghiNhatKy);            // không ghi đường dẫn: áp cho MỌI yêu cầu
      app.use(chiNhanJson);
      app.get('/api/health', …);     // chỉ tới được đây nếu hai trạm trên cho qua
    ` },
    { k: 'ds', t: [
      'Một middleware nhận `req`, `res` và hàm `next`. Nó phải làm **một trong ba**: trả lời (`res.json`, `res.status(…).json`), gọi `next()` để đi tiếp, hoặc gọi `next(loi)` để nhảy thẳng tới bộ bắt lỗi.',
      'Quên cả hai thì yêu cầu **treo**: trình duyệt chờ tới khi hết giờ. Đây là lỗi middleware hay gặp nhất.',
      'Express chạy các trạm **đúng thứ tự `app.use` và `app.get`** trong tệp. Trạm đặt sau một route đã trả lời thì không bao giờ chạy cho route đó.',
      'Route cũng là middleware, chỉ là có điều kiện phương thức và đường dẫn. `app.get(\'/x\', kiemA, kiemB, xuLy)` gắn hai trạm riêng cho đúng một route; dự án dùng cách này cho đăng nhập và phân quyền ([[63]], [[64]]).'
    ] },

    { k: 'h', t: 'Hàng trạm của máy chủ dự án' },
    { k: 'bang', dau: ['Thứ tự', 'Lớp', 'Làm gì'], dong: [
      ['1', '`app.set(\'trust proxy\', 1)`', 'Không phải trạm, là cài đặt: lấy IP thật qua một proxy ([[60]])'],
      ['2', '`helmet({…})`', 'Đặt một loạt tiêu đề bảo mật cho mọi câu trả lời'],
      ['3', 'Permissions-Policy', 'Tự viết vì helmet không đặt: khoá camera, micro, vị trí…'],
      ['4', '`cors({ origin(…) })`', 'Chỉ trang ở nguồn trong danh sách mới đọc được câu trả lời'],
      ['5', '`cookieParser()`', 'Đọc cookie (phiên làm mới của cán bộ, [[63]])'],
      ['6', '`gioiHanChung()`', 'Giới hạn lượt chung theo IP, tách xem và gửi ([[61]])'],
      ['7', '`chanTheoIpPhanCanBo`', 'Phần cán bộ chỉ mở cho dải IP cơ quan (nếu có khai)'],
      ['8', '`ganDocThan(app)`', 'Đọc thân JSON với giới hạn cỡ; từ chối thân nén'],
      ['9', 'Các route `/api/…`', 'Việc thật'],
      ['10', '404 rồi `errorHandler`', 'Phần đuôi ([[57]])']
    ] },
    { k: 'ds', t: [
      'Nguyên tắc: trạm **rẻ** và trạm **từ chối được nhiều** đứng trước. Đặt tiêu đề gần như không tốn gì. Đếm lượt tốn một phép cộng. Đọc và phân tích một thân JSON 30 MB tốn nhiều bộ nhớ.',
      'Đọc thân từng đứng **trước** giới hạn lượt và chặn IP, với 32 MB cho mọi đường. Một IP đã bị 429 vẫn được đọc trọn 32 MB vào bộ nhớ rồi mới bị từ chối; vài chục yêu cầu song song là máy 4 GB tràn bộ nhớ và kênh tiếp nhận ngừng. Chú thích ghi lại chuyện này nằm ngay trên `ganDocThan` trong `nen-tang.js`. Nay đọc thân đứng sau, như bảng trên.'
    ] },

    { k: 'h', t: 'helmet: một dòng, nhiều tiêu đề' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/nen-tang.js (rút gọn)
      app.use(helmet({
        crossOriginResourcePolicy: { policy: 'cross-origin' },
        contentSecurityPolicy: {
          directives: {
            defaultSrc: ["'none'"], scriptSrc: ["'none'"], objectSrc: ["'none'"],
            frameAncestors: ["'none'"], baseUri: ["'none'"],
          },
        },
        hsts: { maxAge: 63072000, includeSubDomains: true, preload: true },
        referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
        frameguard: { action: 'deny' },
      }));
      app.use((_req, res, next) => {
        res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
        next();
      });
    ` },
    { k: 'ds', t: [
      'Máy chủ này **chỉ trả JSON**, không phục vụ trang HTML. Vì vậy CSP khoá hết: `default-src \'none\'`. Nếu có ai lừa được trình duyệt mở một câu trả lời JSON như trang web, nó cũng không chạy được kịch bản nào. CSP của **trang giao diện** là chuyện khác, đặt ở `public/_headers` ([[20]]).',
      '`hsts` bảo trình duyệt: hai năm tới, chỉ nói chuyện với máy này qua HTTPS. `frameguard` và `frameAncestors` cấm nhúng vào khung của trang khác.',
      'helmet còn **bỏ** tiêu đề `X-Powered-By: Express`: không cần báo cho người dò biết máy chạy gì.',
      'Tiêu đề bảo mật là lớp phụ cho trình duyệt; không thay được việc kiểm ở máy chủ. Nhưng chúng gần như miễn phí, nên luôn bật.'
    ] },

    { k: 'h', t: 'CORS: trình duyệt hỏi ý máy chủ' },
    { k: 'p', t: 'Trình duyệt có luật **cùng nguồn**: kịch bản trên trang `https://trang-la.example.net` không được **đọc** câu trả lời từ `https://api.hopthu.example.com`, trừ khi máy chủ API cho phép bằng tiêu đề `Access-Control-Allow-Origin`. Cho phép thế nào là **CORS** (Cross-Origin Resource Sharing). Nguồn (origin) là bộ ba giao thức, tên miền, cổng.' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/nen-tang.js (rút gọn)
      const mayCaNhan = ['development', 'test'].includes(process.env.NODE_ENV || '');
      const devOrigins = mayCaNhan ? ['http://localhost:3000', 'http://localhost:4173', 'http://localhost:5173'] : [];
      const envOrigins = (process.env.CORS_ORIGIN || '').split(',').map((s) => s.trim()).filter(Boolean);
      const allowed = [...envOrigins, ...corsThem, ...devOrigins];
      app.use(cors({
        origin(origin, cb) {
          if (!origin || allowed.includes(origin)) return cb(null, true);
          cb(new Error('CORS không cho phép origin này'));
        },
        credentials: true,
      }));
    ` },
    { k: 'ds', t: [
      '**Allow-list**: chỉ những nguồn khai trong biến `CORS_ORIGIN` (cách nhau bằng dấu phẩy) mới được. Địa chỉ đọc từ biến, không viết cứng, để lúc bàn giao chỉ đổi biến.',
      '`credentials: true`: cho trình duyệt gửi kèm cookie phiên cán bộ. Đi với nó, **không bao giờ** dùng `*` hay “lấy nguồn nào gửi tới thì cho nguồn đó”: khi ấy mọi trang trên Internet đọc được dữ liệu bằng phiên đăng nhập của cán bộ đang mở trang đó.',
      'Nguồn `localhost` chỉ được thêm khi máy khai **rõ ràng** `NODE_ENV` là `development` hay `test`. Trước đây nó luôn có mặt, nên một trang bất kỳ chạy ở `localhost` trên máy cán bộ thành nguồn được tin. Và không viết “khác `production` là máy cá nhân”, vì Render không đặt `NODE_ENV`: thiếu biến phải rơi về phía an toàn.',
      '`!origin` cho qua: yêu cầu không mang tiêu đề `Origin` (curl, máy chủ gọi máy chủ, trang cùng nguồn gửi GET) không phải chuyện của CORS.'
    ] },
    { k: 'canh', t: 'CORS **không** phải lớp chặn truy cập. Nó chỉ là lời dặn cho **trình duyệt**. curl, Postman, một kịch bản Python không quan tâm tới CORS và gọi thẳng API được. Thứ CORS bảo vệ là **người dùng trình duyệt**: không để trang lạ mượn phiên của họ đọc dữ liệu. Chặn truy cập thật là việc của đăng nhập, phân quyền, giới hạn lượt. “Kiểm ở backend, luôn luôn.”' },

    { k: 'h', t: 'Giới hạn cỡ gói' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/nen-tang.js (rút gọn)
      export const GIOI_HAN_GOI_LON = '32mb';
      export const GIOI_HAN_GOI_THUONG = '1mb';
      const DUONG_GOI_LON = new Set(['/api/submissions', '/api/chat/bo-sung']);

      export function laDuongGoiLon(req, dsDuong = DUONG_GOI_LON) {
        if (req.method !== 'POST') return false;
        const duong = String(req.path || '').toLowerCase().replace(/\/+$/, '');
        return dsDuong.has(duong);
      }

      // trong ganDocThan:
      const nen = String(req.headers['content-encoding'] || '').trim().toLowerCase();
      if (nen && nen !== 'identity') {
        return res.status(415).json({ error: 'Máy chủ không nhận dữ liệu gửi lên ở dạng nén.' });
      }
    ` },
    { k: 'ds', t: [
      'Mặc định 1 MB, thừa cho mọi nội dung chữ. Chỉ **hai** đường nhận tệp của người dân được đọc tới 32 MB: đủ cho một video ngắn sau khi mã hoá base64 (to thêm chừng một phần ba). Lúc viết bài là hai con số đó; kiểm lại bằng `grep -n "GIOI_HAN_GOI" server/src/nen-tang.js`.',
      'Danh sách đường là **allow-list**, so sau khi đã chuẩn hoá (chữ thường, bỏ `/` cuối). Cách viết lạ nào không khớp thì rơi về giới hạn **nhỏ**: phía an toàn.',
      '**Thân nén** bị từ chối hẳn (415). Giới hạn đo bằng `Content-Length`, tức số byte **trên đường truyền**. Một thân gzip giải ra 30 MB có thể chỉ vài chục KB trên đường truyền, lọt qua mọi giới hạn, rồi bung trọn vào bộ nhớ. Giao diện không bao giờ nén thân, nên không có lý do nhận.',
      'Gói lớn còn bị đếm **số đang đọc cùng lúc** (mỗi mạng vài gói, cả máy vài gói); quá thì 503 kèm `Retry-After`, và hàng chờ của giao diện ([[43]]) tự gửi lại.',
      'JSON hỏng trả **400** “Dữ liệu gửi lên không đúng định dạng.”, quá cỡ trả **413** với câu nói rõ cách làm tiếp. Không để rơi xuống bộ bắt lỗi chung thành 500: nhật ký sẽ báo lỗi máy chủ oan.'
    ] },

    { k: 'h', t: 'Ba điểm khởi động' },
    { k: 'ds', t: [
      '`server/src/index.js`: bản **gộp**, phần công dân và phần cán bộ chung một máy chủ.',
      '`server/src/may-chu-cong-khai.js`: chỉ phần công dân. `server/src/may-chu-can-bo.js`: chỉ phần cán bộ, có `chanTheoIp` đứng **đầu tiên** và `ganDocThan(app, { duongGoiLon: [] })` (máy này không có đường nhận tệp, nên không đọc gói lớn rồi mới trả 404).',
      'Hai bản tách gọi `taoApp()` trong `nen-tang.js`. Bản gộp **tự viết lại** các lớp helmet, CORS… ngay trong tệp. CLAUDE.md dặn: “Sửa lớp bảo vệ ở một file → phải kiểm cả ba.”'
    ] },
    { k: 'du-an', t: 'Thấy tận mắt chuyện hai bản chép trôi xa nhau: chạy `grep -n "BACKEND_VERSION =" server/src/*.js`. Lúc viết bài, `index.js` và `nen-tang.js` ghi hai giá trị khác nhau. Một hằng số phiên bản lệch thì vô hại; một lớp bảo vệ lệch thì không. Rồi đặt `server/src/index.js` cạnh `taoApp` trong `nen-tang.js`, so từng lớp theo bảng ở trên.' }
  ],
  lam: [
    { k: 'thu', id: '59t', loai: 'express',
      de: 'Viết hai trạm kiểm và đặt **đúng chỗ**. `ghiNhatKy` in ra `console.log` dòng `PHƯƠNG_THỨC đường_dẫn` (ví dụ `GET /api/health`) rồi cho đi tiếp. `tieuDeBaoMat` đặt ba tiêu đề: `Permissions-Policy` là `' + CHINH_SACH_QUYEN + '`, `Content-Security-Policy` là `' + CSP_59 + '`, `X-Content-Type-Options` là `nosniff`, rồi cho đi tiếp. Mọi câu trả lời phải có ba tiêu đề đó, **kể cả** câu 404 của đường lạ. Giữ route `GET /api/health` và phần đuôi 404.',
      mau: ma`
        const express = require('express');
        const app = express();

        app.get('/api/health', (req, res) => res.json({ ok: true }));

        app.use(function ghiNhatKy(req, res, next) {
          console.log(req.method + ' ' + req.path);
        });

        app.use(function tieuDeBaoMat(req, res, next) {
          res.set('X-Content-Type-Options', 'nosniff');
          next();
        });

        app.use((req, res) => res.status(404).json({ error: 'Endpoint không tồn tại.' }));
        app.listen(4000);
      `,
      giai: ma`
        const express = require('express');
        const app = express();

        function ghiNhatKy(req, res, next) {
          console.log(req.method + ' ' + req.path);
          next();
        }

        function tieuDeBaoMat(req, res, next) {
          res.set('Permissions-Policy', '${CHINH_SACH_QUYEN}');
          res.set('Content-Security-Policy', "${CSP_59}");
          res.set('X-Content-Type-Options', 'nosniff');
          next();
        }

        // trạm chung: TRƯỚC mọi route
        app.use(ghiNhatKy);
        app.use(tieuDeBaoMat);

        app.get('/api/health', (req, res) => res.json({ ok: true }));

        app.use((req, res) => res.status(404).json({ error: 'Endpoint không tồn tại.' }));
        app.listen(4000);
      `,
      giai_thich: 'Trạm chung phải đứng **trước** route: route `/api/health` trả lời xong là hết chuỗi, trạm đặt sau nó không bao giờ chạy cho nó. Trạm đặt trước cả phần đuôi nên câu 404 cũng mang tiêu đề. Bản mẫu có hai lỗi: hai trạm nằm sau route nên `/api/health` không có tiêu đề nào; và `ghiNhatKy` không gọi `next()`, nên mọi đường lạ **treo** (bấm thử một đường lạ ở bảng bên phải để thấy “máy chủ không trả lời”).',
      goi_y: ['Hai hàm đều kết thúc bằng `next();`.', '`res.set(\'Permissions-Policy\', \'…\')`: chép đúng chuỗi trong đề.', 'Hai dòng `app.use(ghiNhatKy); app.use(tieuDeBaoMat);` đặt ngay sau `const app = express();`.'],
      kiem: [
        { yeu_cau: { method: 'GET', url: '/api/health' }, trang_thai: 200, tieu_de: { 'permissions-policy': CHINH_SACH_QUYEN, 'x-content-type-options': 'nosniff' } },
        { yeu_cau: { method: 'GET', url: '/api/health' }, tieu_de: { 'content-security-policy': CSP_59 } },
        { yeu_cau: { method: 'GET', url: '/api/khong-co' }, trang_thai: 404, json_co: { error: 'Endpoint không tồn tại.' }, tieu_de: { 'x-content-type-options': 'nosniff', 'permissions-policy': CHINH_SACH_QUYEN }, bao: 'Trạm đứng trước mọi route nên cả câu 404 cũng có tiêu đề.' },
        { yeu_cau: { method: 'POST', url: '/api/health' }, trang_thai: 404 },
        { log_co: 'GET /api/health' },
        { log_co: 'POST /api/health', bao: 'Trạm ghi nhật ký thấy cả yêu cầu không route nào nhận.' }
      ] },
    { k: 'thu', id: '59t2', loai: 'express',
      env: { CORS_ORIGIN: 'https://hopthu.example.com, https://canbo.example.com,', NODE_ENV: 'production' },
      de: 'Tự viết trạm CORS allow-list (không dùng gói `cors`). Danh sách nguồn lấy từ `process.env.CORS_ORIGIN` (chuỗi cách nhau bằng dấu phẩy, có thể có khoảng trắng và phần tử rỗng); **thêm** `http://localhost:3000` chỉ khi `process.env.NODE_ENV` là đúng `development` hoặc `test`. Trạm `cors` làm: (1) không có tiêu đề `origin` thì cho đi tiếp; (2) nguồn **không** trong danh sách thì **403** `{ error: \'Truy cập bị chặn (CORS).\' }`; (3) nguồn trong danh sách thì đặt `Access-Control-Allow-Origin` bằng **đúng** nguồn đó, `Access-Control-Allow-Credentials` là `true`, `Vary` là `Origin`; nếu là yêu cầu `OPTIONS` (trình duyệt hỏi trước) thì đặt thêm `Access-Control-Allow-Methods` là `GET, POST, PATCH, DELETE`, `Access-Control-Allow-Headers` là `Content-Type, Authorization`, và trả **204** ngay; không thì đi tiếp.',
      mau: ma`
        const express = require('express');
        const app = express();

        app.use((req, res, next) => {
          res.set('Access-Control-Allow-Origin', req.headers.origin || '*');
          res.set('Access-Control-Allow-Credentials', 'true');
          next();
        });

        app.get('/api/tin-tuc', (req, res) => res.json([{ id: 1 }]));
        app.use((req, res) => res.status(404).json({ error: 'Endpoint không tồn tại.' }));
        app.listen(4000);
      `,
      giai: ma`
        const express = require('express');
        const app = express();

        const mayCaNhan = ['development', 'test'].includes(process.env.NODE_ENV || '');
        const tuBien = (process.env.CORS_ORIGIN || '').split(',').map((s) => s.trim()).filter(Boolean);
        const NGUON_DUOC = [...tuBien, ...(mayCaNhan ? ['http://localhost:3000'] : [])];

        function cors(req, res, next) {
          const nguon = req.headers.origin;
          if (!nguon) return next();
          if (!NGUON_DUOC.includes(nguon)) {
            return res.status(403).json({ error: 'Truy cập bị chặn (CORS).' });
          }
          res.set('Access-Control-Allow-Origin', nguon);
          res.set('Access-Control-Allow-Credentials', 'true');
          res.set('Vary', 'Origin');
          if (req.method === 'OPTIONS') {
            res.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE');
            res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
            return res.status(204).end();
          }
          next();
        }

        app.use(cors);
        app.get('/api/tin-tuc', (req, res) => res.json([{ id: 1 }]));
        app.use((req, res) => res.status(404).json({ error: 'Endpoint không tồn tại.' }));
        app.listen(4000);
      `,
      giai_thich: '`.map((s) => s.trim())` làm `\' https://canbo.example.com\'` khớp được; `.filter(Boolean)` bỏ phần tử rỗng do dấu phẩy cuối. `Vary: Origin` dặn bộ nhớ đệm giữa đường: câu trả lời này khác nhau theo nguồn, đừng đưa bản của nguồn A cho nguồn B. Máy ở đây khai `NODE_ENV=production`, nên `localhost` bị từ chối. Bản mẫu là kiểu cấu hình nguy hiểm nhất: phản chiếu mọi nguồn **kèm** credentials, tức trang lừa đảo nào cũng đọc được dữ liệu bằng phiên đăng nhập của người đang mở nó.',
      goi_y: ['Danh sách: `(process.env.CORS_ORIGIN || \'\').split(\',\').map((s) => s.trim()).filter(Boolean)`.', 'Thứ tự trong trạm: không có nguồn → `next()`; nguồn lạ → 403; còn lại đặt ba tiêu đề; `OPTIONS` thì thêm hai tiêu đề và `return res.status(204).end()`.', 'Đọc nguồn bằng `req.headers.origin` (tên tiêu đề luôn ở dạng chữ thường).'],
      mau_yc: [
        { method: 'GET', url: '/api/tin-tuc', headers: { Origin: 'https://lua-dao.example.net' }, ten: 'nguồn lạ' },
        { method: 'GET', url: '/api/tin-tuc', headers: { Origin: 'https://hopthu.example.com' }, ten: 'nguồn được' }
      ],
      kiem: [
        { yeu_cau: { method: 'GET', url: '/api/tin-tuc', headers: { Origin: 'https://hopthu.example.com' } }, trang_thai: 200, tieu_de: { 'access-control-allow-origin': 'https://hopthu.example.com', 'access-control-allow-credentials': 'true', vary: 'Origin' } },
        { yeu_cau: { method: 'GET', url: '/api/tin-tuc', headers: { Origin: 'https://canbo.example.com' } }, trang_thai: 200, tieu_de: { 'access-control-allow-origin': 'https://canbo.example.com' }, bao: 'Nguồn có khoảng trắng phía trước trong biến vẫn khớp.' },
        { yeu_cau: { method: 'GET', url: '/api/tin-tuc', headers: { Origin: 'https://lua-dao.example.net' } }, trang_thai: 403, json_co: { error: 'Truy cập bị chặn (CORS).' }, bao: 'Nguồn lạ bị từ chối, không phản chiếu.' },
        { yeu_cau: { method: 'GET', url: '/api/tin-tuc', headers: { Origin: 'http://localhost:3000' } }, trang_thai: 403, bao: 'Máy thật (NODE_ENV=production): localhost không phải nguồn được tin.' },
        { yeu_cau: { method: 'GET', url: '/api/tin-tuc', headers: { Origin: 'https://hopthu.example.com.lua-dao.example.net' } }, trang_thai: 403, bao: 'So khớp cả chuỗi, không so phần đầu.' },
        { yeu_cau: { method: 'GET', url: '/api/tin-tuc' }, trang_thai: 200, json_co: { length: 1 }, bao: 'Không có Origin (curl, máy gọi máy): không phải chuyện của CORS.' },
        { yeu_cau: { method: 'OPTIONS', url: '/api/tin-tuc', headers: { Origin: 'https://hopthu.example.com' } }, trang_thai: 204, tieu_de: { 'access-control-allow-methods': 'GET, POST, PATCH, DELETE', 'access-control-allow-headers': 'Content-Type, Authorization' } },
        { yeu_cau: { method: 'OPTIONS', url: '/api/tin-tuc', headers: { Origin: 'https://lua-dao.example.net' } }, trang_thai: 403 }
      ] },
    { k: 'may', tieu: 'helmet và CORS trên máy bạn', buoc: [
      'Trong thư mục máy chủ hôm [[57]], chạy `npm install helmet`. Thêm `const helmet = require(\'helmet\');` và `app.use(helmet());` ngay sau `const app = express();`.',
      'Chạy lại máy chủ, gõ `curl -I http://localhost:4000/api/health` (chữ `-I` chỉ lấy tiêu đề). So với hôm trước: `X-Powered-By` còn không? Có thêm những tiêu đề nào?',
      'Mở một trang bất kỳ, ví dụ `https://example.com`, mở DevTools → **Console**, gõ `fetch(\'http://localhost:4000/api/health\').then((r) => r.json()).then(console.log)`. Đọc lỗi CORS màu đỏ.',
      'Cùng lúc đó, trong cửa sổ lệnh, `curl http://localhost:4000/api/health` vẫn trả lời bình thường. Đó là lý do CORS không phải lớp chặn truy cập.'
    ] }
  ],
  kiem: [
    { id: '59a', hoi: 'Một middleware không trả lời và cũng không gọi `next()`. Chuyện gì xảy ra?', chon: ['Express tự gọi `next()` giúp', 'Express trả 500', 'Yêu cầu treo tới khi trình duyệt hết giờ chờ', 'Express trả 404'], dung: 2, giai: 'Mỗi trạm phải trả lời, gọi `next()`, hoặc `next(loi)`.' },
    { id: '59b', hoi: 'Vì sao ở dự án, lớp đọc thân yêu cầu đứng **sau** giới hạn lượt và chặn IP?', chon: ['Để một IP đã bị 429 hay bị chặn không được đọc trọn gói lớn vào bộ nhớ trước khi bị từ chối', 'Vì Express bắt buộc thứ tự đó', 'Để chạy nhanh hơn một chút', 'Để giới hạn lượt đọc được thân'], dung: 0, giai: 'Trạm rẻ, từ chối được nhiều, đứng trước trạm tốn kém.' },
    { id: '59c', hoi: 'Gọi API của dự án bằng curl từ một máy lạ, không có tiêu đề `Origin`. CORS làm gì?', chon: ['Chặn ngay, trả 403', 'Bắt curl đăng nhập', 'Đổi câu trả lời thành rỗng', 'Không làm gì: CORS là lời dặn cho trình duyệt, không phải lớp chặn truy cập'], dung: 3, giai: 'Chặn truy cập thật là việc của đăng nhập, phân quyền, giới hạn lượt.' },
    { id: '59d', hoi: 'Cấu hình CORS nào nguy hiểm nhất?', chon: ['Allow-list hai nguồn, có credentials', 'Phản chiếu mọi nguồn gửi tới, **kèm** credentials', 'Không bật CORS', 'Allow-list, không credentials'], dung: 1, giai: 'Mọi trang trên Internet đọc được dữ liệu bằng phiên của người đang mở nó.' },
    { id: '59e', hoi: 'Vì sao nguồn `localhost` chỉ được thêm khi `NODE_ENV` là đúng `development` hay `test`, chứ không phải “khác `production`”?', chon: ['Render không đặt `NODE_ENV`; viết “khác production” thì máy thật thiếu biến sẽ tin `localhost`', 'Vì `production` viết dài', 'Vì `localhost` chậm', 'Vì helmet đòi vậy'], dung: 0, giai: 'Thiếu biến phải rơi về phía an toàn: “Fail-safe, không fail-open.”' },
    { id: '59f', hoi: 'Vì sao dự án từ chối hẳn thân yêu cầu có `Content-Encoding: gzip`?', chon: ['gzip làm hỏng chữ tiếng Việt', 'Vì trình duyệt không nén được', 'Giới hạn cỡ đo byte trên đường truyền: một thân nén nhỏ có thể bung ra hàng chục MB trong bộ nhớ', 'Vì 415 là mã đẹp'], dung: 2, giai: 'Giao diện không bao giờ nén thân, nên allow-list chỉ nhận thân không nén.' },
    { id: '59g', hoi: 'CSP của máy chủ API là `default-src \'none\'`. Vì sao khoá hết được?', chon: ['Vì CSP không có tác dụng gì', 'Máy chủ này chỉ trả JSON, không phục vụ trang HTML nào cần chạy kịch bản', 'Vì helmet bắt buộc', 'Vì trang giao diện không có JavaScript'], dung: 1, giai: 'CSP của trang giao diện đặt riêng ở `public/_headers`.' },
    { id: '59h', hoi: 'Bạn sửa cách đặt CORS trong `nen-tang.js`. Theo CLAUDE.md, còn phải làm gì?', chon: ['Không gì, `nen-tang.js` dùng chung cho tất cả', 'Chỉ chạy `npm run build`', 'Xoá `index.js`', 'Kiểm cả ba điểm khởi động: `index.js` tự viết lại các lớp, không gọi `taoApp`'], dung: 3, giai: '“Sửa lớp bảo vệ ở một file → phải kiểm cả ba.”' }
  ],
  them: [
    { k: 'thu', id: '59u', loai: 'express', cao: true,
      de: 'Viết trạm `chanGoi` chặn sớm theo tiêu đề, như `ganDocThan` của dự án, rồi xếp hàng trạm cho đúng. Luật: (1) `content-encoding` có giá trị khác rỗng và khác `identity` (không phân biệt hoa thường, bỏ khoảng trắng) thì **415** `{ error: \'Máy chủ không nhận dữ liệu gửi lên ở dạng nén.\' }`. (2) Giới hạn là `32 * MB` **chỉ** khi phương thức là `POST` và đường dẫn, sau khi đổi chữ thường và bỏ các `/` ở cuối, thuộc `/api/submissions` hoặc `/api/chat/bo-sung`; mọi trường hợp khác là `1 * MB`. (3) `Number(content-length)` lớn hơn giới hạn thì **413** `{ error: \'Tệp đính kèm quá lớn nên không gửi được. Bà con thử bỏ video hoặc quay đoạn ngắn hơn, rồi gửi lại.\' }`. Thứ tự: `gioiHanLuot` (có sẵn) phải đứng **trước** `chanGoi`; rồi gọi `cacRoute(app)`.',
      mau: NEN_59U + '\n' + ma`
        const app = express();

        function chanGoi(req, res, next) {
          const gioiHan = req.path === '/api/submissions' ? 32 * MB : 32 * MB;
          if (Number(req.headers['content-length']) > gioiHan) {
            return res.status(413).json({ error: 'Quá lớn.' });
          }
          next();
        }

        app.use(chanGoi);
        app.use(gioiHanLuot);
        cacRoute(app);
        app.listen(4000);
      `,
      giai: NEN_59U + '\n' + ma`
        const app = express();

        const DUONG_GOI_LON = new Set(['/api/submissions', '/api/chat/bo-sung']);

        function laDuongGoiLon(req) {
          if (req.method !== 'POST') return false;
          const duong = String(req.path || '').toLowerCase().replace(/\/+$/, '');
          return DUONG_GOI_LON.has(duong);
        }

        function chanGoi(req, res, next) {
          const nen = String(req.headers['content-encoding'] || '').trim().toLowerCase();
          if (nen && nen !== 'identity') {
            return res.status(415).json({ error: 'Máy chủ không nhận dữ liệu gửi lên ở dạng nén.' });
          }
          const gioiHan = laDuongGoiLon(req) ? 32 * MB : 1 * MB;
          if (Number(req.headers['content-length']) > gioiHan) {
            return res.status(413).json({
              error: 'Tệp đính kèm quá lớn nên không gửi được. Bà con thử bỏ video hoặc quay đoạn ngắn hơn, rồi gửi lại.',
            });
          }
          next();
        }

        app.use(gioiHanLuot);   // rẻ, từ chối được nhiều: đứng trước
        app.use(chanGoi);
        cacRoute(app);
        app.listen(4000);
      `,
      giai_thich: 'Gói lớn là **ngoại lệ có danh sách**, không phải mặc định: đúng luật “Allow-list, không deny-list.” Chuẩn hoá đường trước khi so (`/api/submissions/` vẫn là đường nhận tệp), và chỉ `POST` mới được nhận gói lớn. Trạm này chỉ là lớp **chặn sớm** dựa trên lời khai `Content-Length`; ở máy thật, `express.json({ limit })` mới là chỗ đếm byte thật khi đọc, nên kẻ khai gian độ dài vẫn bị dừng. Bản mẫu: 32 MB cho mọi đường, không chặn thân nén, và đứng trước `gioiHanLuot`, nên IP đã quá lượt vẫn nhận 413 thay vì 429 (ở máy thật nghĩa là gói của nó đã bị đọc).',
      goi_y: ['Chuẩn hoá đường: `String(req.path).toLowerCase().replace(/\\/+$/, \'\')`, rồi `new Set([...]).has(duong)`.', 'Thân nén: `const nen = String(req.headers[\'content-encoding\'] || \'\').trim().toLowerCase(); if (nen && nen !== \'identity\') …`', 'Thứ tự: `app.use(gioiHanLuot); app.use(chanGoi); cacRoute(app);`'],
      mau_yc: [
        { method: 'POST', url: '/api/tin-tuc/3/xem', headers: { 'Content-Length': '2000000' }, body: {}, ten: '2 MB vào đường thường' },
        { method: 'POST', url: '/api/submissions', headers: { 'Content-Length': '30000', 'Content-Encoding': 'gzip' }, body: {}, ten: 'thân nén' }
      ],
      kiem: [
        { yeu_cau: { method: 'POST', url: '/api/tin-tuc/3/xem', headers: { 'Content-Length': '2000000' }, body: {} }, trang_thai: 413, json_co: { error: 'Tệp đính kèm quá lớn nên không gửi được. Bà con thử bỏ video hoặc quay đoạn ngắn hơn, rồi gửi lại.' }, bao: 'Đường thường: 1 MB.' },
        { yeu_cau: { method: 'POST', url: '/api/submissions', headers: { 'Content-Length': '20000000' }, body: {} }, trang_thai: 201 },
        { yeu_cau: { method: 'POST', url: '/api/submissions/', headers: { 'Content-Length': '20000000' }, body: {}, ip: '203.0.113.11' }, trang_thai: 201, bao: 'Đường đã chuẩn hoá (bỏ / cuối) vẫn là đường nhận tệp.' },
        { yeu_cau: { method: 'POST', url: '/api/submissions', headers: { 'Content-Length': '40000000' }, body: {}, ip: '203.0.113.11' }, trang_thai: 413 },
        { yeu_cau: { method: 'PUT', url: '/api/submissions', headers: { 'Content-Length': '5000000' }, body: {}, ip: '203.0.113.12' }, trang_thai: 413, bao: 'Chỉ POST mới được nhận gói lớn.' },
        { yeu_cau: { method: 'POST', url: '/api/submissions', headers: { 'Content-Length': '30000', 'Content-Encoding': ' GZIP ' }, body: {}, ip: '203.0.113.12' }, trang_thai: 415, json_co: { error: 'Máy chủ không nhận dữ liệu gửi lên ở dạng nén.' } },
        { yeu_cau: { method: 'POST', url: '/api/submissions', headers: { 'Content-Length': '30000', 'Content-Encoding': 'identity' }, body: {}, ip: '203.0.113.12' }, trang_thai: 201 },
        { yeu_cau: { method: 'GET', url: '/api/health', ip: '198.51.100.7' }, trang_thai: 200 },
        { yeu_cau: { method: 'GET', url: '/api/health', ip: '198.51.100.7' }, trang_thai: 200 },
        { yeu_cau: { method: 'GET', url: '/api/health', ip: '198.51.100.7' }, trang_thai: 200 },
        { yeu_cau: { method: 'POST', url: '/api/tin-tuc/1/xem', headers: { 'Content-Length': '5000000' }, body: {}, ip: '198.51.100.7' }, trang_thai: 429, bao: 'IP đã quá lượt bị từ chối ở trạm rẻ, trước khi chạm tới chuyện đọc gói.' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'expressjs.com: Using middleware', url: 'https://expressjs.com/en/guide/using-middleware.html', loai: 'doc' },
      { ten: 'expressjs.com: Writing middleware', url: 'https://expressjs.com/en/guide/writing-middleware.html', loai: 'doc' },
      { ten: 'helmet: tài liệu', url: 'https://helmetjs.github.io/', loai: 'doc' },
      { ten: 'MDN: Cross-Origin Resource Sharing (CORS)', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS', loai: 'doc' },
      { ten: 'expressjs.com: gói cors', url: 'https://expressjs.com/en/resources/middleware/cors.html', loai: 'doc' },
      { ten: 'YouTube: Express middleware và CORS (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=express+middleware+cors+helmet', loai: 'video' }
    ] }
  ]
};
