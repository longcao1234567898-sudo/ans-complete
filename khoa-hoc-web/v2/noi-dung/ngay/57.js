'use strict';
const { ma } = require('../../cong-cu');

/* Dữ liệu tin tức dùng chung cho ba bài: chép nguyên vào mau và giai. */
const TIN_57 = ma`
  const express = require('express');

  // ---- dữ liệu có sẵn, giữ nguyên ----
  const TIN = [
    { id: 1, tieu_de: 'Cảnh giác cuộc gọi giả danh công an', the: 'canh_giac' },
    { id: 2, tieu_de: 'Hướng dẫn gửi phản ánh không cần để lại tên', the: 'thu_tuc' },
    { id: 3, tieu_de: 'Lịch tiếp công dân tháng 12', the: 'thu_tuc' },
    { id: 4, tieu_de: 'Thủ đoạn lừa đảo việc nhẹ lương cao', the: 'canh_giac' },
    { id: 5, tieu_de: 'Tuần tra đêm tại khu phố 3', the: 'an_ninh' },
    { id: 6, tieu_de: 'Quy định mới về đăng ký cư trú', the: 'van_ban' },
  ];
  // ---- hết phần có sẵn ----
`;

module.exports = {
  n: 57,
  muc_tieu: [
    'Dựng một máy chủ Express: tạo `app`, khai route theo phương thức và đường dẫn, trả JSON, mở cổng',
    'Đọc dữ liệu từ yêu cầu: tham số đường dẫn (`req.params`), chuỗi truy vấn (`req.query`), thân (`req.body`); nhớ rằng mọi thứ đến từ người gửi đều là chuỗi lạ cần kiểm',
    'Biết thứ tự khai báo quyết định ai trả lời; luôn có phần đuôi: “không có đường này” trả JSON 404 và bộ bắt lỗi trả 500 không lộ chi tiết',
    'Chia route ra từng tệp bằng `express.Router()` như thư mục `server/src/routes/` của dự án'
  ],
  hoc: [
    { k: 'p', t: 'Node có sẵn mô-đun `http` để làm máy chủ, nhưng viết thẳng bằng nó thì việc gì cũng phải tự làm: tách đường dẫn, đọc thân yêu cầu, đặt tiêu đề. **Express** là một gói mỏng đặt lên trên, lo ba việc: **định tuyến** (yêu cầu này đi tới hàm nào), **chuỗi trạm kiểm** (middleware, học kỹ ở [[59]]), và vài hàm tiện cho `req`, `res`. Máy chủ của dự án dựng bằng Express.' },

    { k: 'h', t: 'Máy chủ nhỏ nhất' },
    { k: 'ma', ngon: 'js', t: ma`
      const express = require('express');      // dự án viết: import express from 'express';
      const app = express();

      app.get('/api/health', (req, res) => {
        res.json({ ok: true });
      });

      app.listen(4000, () => console.log('Máy chủ đang chạy ở cổng 4000'));
    ` },
    { k: 'ds', t: [
      '`app.get(duongDan, hamXuLy)`: khi có yêu cầu **GET** tới đúng `duongDan`, gọi `hamXuLy(req, res)`. Có `app.post`, `app.put`, `app.patch`, `app.delete` cho các phương thức khác ([[58]]).',
      '`req` (request) là yêu cầu gửi tới: phương thức, đường dẫn, tiêu đề, thân. `res` (response) là phản hồi bạn đang soạn: `res.status(404)` đặt mã, `res.json(doiTuong)` gửi JSON và **kết thúc** phản hồi.',
      '`app.listen(4000)` mở cổng 4000 và chờ. Thử trên máy: chạy tệp bằng `node`, rồi mở `http://localhost:4000/api/health` trong trình duyệt, hoặc gõ `curl http://localhost:4000/api/health`.',
      'Mỗi yêu cầu phải nhận **đúng một** phản hồi. Quên gửi thì trình duyệt chờ mãi; gửi hai lần thì Express báo lỗi “Cannot set headers after they are sent”. Vì vậy hay viết `return res.status(400).json(…)`: `return` để hàm dừng ngay sau khi trả lời.'
    ] },

    { k: 'h', t: 'Đường /api/health của dự án nói ít thôi' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/nen-tang.js
      export function xuLyHealth(kho = pool) {
        const kiemKho = taoKiemKho(kho);
        return async (_req, res) => {
          const db = await kiemKho();
          res.json({ ok: db, db });
        };
      }

      // server/src/index.js
      /* PHIÊN BẢN BACKEND … in ở nhật ký khởi động — không còn ở /api/health công khai. */
      app.get('/api/health', xuLyHealth());
    ` },
    { k: 'ds', t: [
      '`/api/health` là đường ai cũng gọi được, để nơi chạy máy chủ và trang giao diện biết máy chủ còn sống ([[40]], [[87]]). Nó chỉ trả hai thứ: còn sống không, kho dữ liệu còn không.',
      'Trước đây đường này trả cả **số phiên bản** và trạng thái chi tiết. Số phiên bản cho kẻ dò quét biết ngay máy đang chạy bản nào để tra lỗi đã biết của bản đó. Nay phiên bản chỉ in ra **nhật ký khởi động**, nơi chỉ người vận hành đọc được.',
      'Nguyên tắc chung: đường công khai trả **đủ cho người dùng**, không thêm. Mỗi trường thừa là một mẩu thông tin cho người dò.'
    ] },

    { k: 'h', t: 'Ba nguồn dữ liệu trong yêu cầu' },
    { k: 'bang', dau: ['Viết trong URL / yêu cầu', 'Đọc bằng', 'Ví dụ'], dong: [
      ['`/api/tin-tuc/4` với route `/api/tin-tuc/:id`', '`req.params.id`', '`\'4\'` (chuỗi, không phải số)'],
      ['`/api/tin-tuc?the=canh_giac&limit=2`', '`req.query.the`, `req.query.limit`', '`\'canh_giac\'`, `\'2\'`; thiếu thì `undefined`'],
      ['Thân JSON của `POST`', '`req.body` (cần `app.use(express.json())`)', '`{ noi_dung: \'…\' }`; có thể là bất cứ hình dạng gì']
    ] },
    { k: 'canh', t: 'Mọi giá trị trong bảng trên do **người gửi** quyết định, kể cả khi trang giao diện của bạn chỉ gửi giá trị đẹp. Người ta gọi thẳng `?limit=999999`, `?the=constructor`, `/api/tin-tuc/abc` được. `req.params` và `req.query` luôn là chuỗi (hoặc mảng chuỗi khi một khoá lặp lại, như `?the=a&the=b`), nên phải đổi kiểu và kiểm trước khi dùng. Kiểm kỹ đầu vào ở máy chủ là cả ngày [[62]].' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/routes/news.js (rút gọn) — GET /api/news?tag=&limit=
      const TAG_TO_CAT = { an_ninh: 'security', canh_giac: 'warning', thu_tuc: 'guide', van_ban: 'document' };

      router.get('/', async (req, res) => {
        const { tag, limit } = req.query;
        let sql = \`SELECT … FROM news WHERE is_published = TRUE\`;
        const params = [];
        if (tag && tag !== 'all' && TAG_TO_CAT[tag]) {
          sql += ' AND category = ?';
          params.push(TAG_TO_CAT[tag]);
        }
        /* LIMIT là KHÔNG ĐIỀU KIỆN — luôn nối vào câu lệnh.
           Bản trước chỉ thêm LIMIT khi client có gửi ?limit=, nên gọi trần
           /api/news là kéo cả bảng tin tức về trong một lời gọi. Endpoint này
           công khai, không cần đăng nhập, nên đó là đường làm nghẽn máy chủ
           rẻ nhất mà ai cũng gọi được. */
        const MAX_LIMIT = 100;
        const soYeuCau = Number(limit);
        const soLay = Number.isFinite(soYeuCau) && soYeuCau > 0
          ? Math.min(Math.floor(soYeuCau), MAX_LIMIT)
          : MAX_LIMIT;
        …
      });
    ` },
    { k: 'ds', t: [
      '`tag` đi qua một bảng đổi (`TAG_TO_CAT`): chỉ bốn giá trị biết trước mới thành điều kiện lọc. Giá trị lạ bị bỏ qua, không lỗi. Một allow-list nhỏ.',
      '`limit` luôn có trần, kể cả khi người gửi **không** gửi. Trần lúc viết bài là 100; đừng nhớ số, hãy tìm: `grep -n "MAX_LIMIT" server/src/routes/news.js`.',
      '`Number(\'abc\')` là `NaN`, `Number(\'\')` là `0`, `Number(\'2.7\')` là `2.7`: kiểm `Number.isFinite`, `> 0`, rồi `Math.floor`.',
      'Dấu `?` trong câu SQL là chỗ giữ tham số, giá trị đi riêng trong mảng `params`. Đó là cách chống SQL injection, học ở [[71]].'
    ] },

    { k: 'h', t: 'Thứ tự khai báo và phần đuôi' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/nen-tang.js
      /** Gắn phần đuôi chung (404 + xử lý lỗi) — gọi SAU khi đã gắn hết route. */
      export function ganDuoi(app, errorHandler) {
        app.use((_req, res) => res.status(404).json({ error: 'Endpoint không tồn tại.' }));
        app.use(errorHandler);
      }
    ` },
    { k: 'ds', t: [
      'Express thử các route **theo thứ tự khai báo**; route đầu tiên khớp và trả lời là xong. Hàm `app.use((req, res) => …)` không ghi đường dẫn thì khớp mọi thứ, nên phải đặt **cuối cùng**: tới được đó nghĩa là không route nào nhận.',
      'Không có dòng 404 này, Express tự trả trang HTML “Cannot GET /duong-dan”. Một API nên trả JSON nhất quán, và câu mặc định đó còn cho người dò biết ngay máy chạy Express.',
      'Hàm có **bốn** tham số `(err, req, res, next)` là **bộ bắt lỗi**: route nào ném lỗi thì Express nhảy thẳng tới đây. Bộ bắt lỗi của dự án (`middleware/errorHandler.js`, [[33]]) ghi chi tiết vào nhật ký và chỉ trả cho người gửi một câu chung. Thông điệp lỗi gốc có thể chứa tên máy cơ sở dữ liệu, đường dẫn tệp, đôi khi cả một phần câu SQL.'
    ] },

    { k: 'h', t: 'Mỗi nhóm route một tệp' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/routes/news.js
      import { Router } from 'express';
      const router = Router();
      router.get('/', async (req, res) => { … });          // GET  /api/news
      router.post('/:id/xem', async (req, res) => { … });  // POST /api/news/5/xem
      export default router;

      // server/src/index.js
      import newsRouter from './routes/news.js';
      app.use('/api/news', newsRouter);
    ` },
    { k: 'ds', t: [
      'Một `Router` là một “app con”. Đường dẫn bên trong nó viết **tương đối**; `app.use(\'/api/news\', newsRouter)` gắn cả nhóm vào tiền tố `/api/news`.',
      'Thư mục `server/src/routes/` có mỗi tệp một nhóm: tin tức, tra cứu, gửi ý kiến, đăng nhập, quản trị… Đếm số route lúc bạn đọc bằng lệnh trong CLAUDE.md: `grep -rnoE "router\\.(get|post|put|patch|delete)\\(" server/src/routes | wc -l`.',
      'Route đếm lượt xem `POST /:id/xem` có một quyết định đáng học: **không bao giờ báo lỗi ra ngoài**. `id` sai hay cột chưa có thì vẫn trả `{ ok: true }`: đếm lượt xem hỏng không được làm hỏng việc đọc tin của người dân.'
    ] },
    { k: 'du-an', t: 'Mở `server/src/index.js`, liệt kê các dòng `app.use(\'/api/…\', …Router)` theo thứ tự. Tìm dòng 404 và dòng `errorHandler`: chúng nằm ở đâu so với các route? Rồi mở `server/src/routes/news.js`, tìm chỗ đổi `category` của cơ sở dữ liệu thành `tag` cho giao diện (`CAT_TO_TAG`).' }
  ],
  lam: [
    { k: 'thu', id: '57t', loai: 'express',
      de: 'Dựng máy chủ đầu tiên với dữ liệu `TIN` có sẵn. `GET /api/health` trả `{ ok: true }` và **không** thêm gì khác. `GET /api/tin-tuc` trả cả mảng `TIN`. Mọi đường khác (kể cả sai phương thức, như `POST /api/health`) trả mã **404** với JSON `{ error: \'Endpoint không tồn tại.\' }`. Mở cổng 4000.',
      mau: TIN_57 + '\n' + ma`
        const app = express();
        app.get('/api/health', (req, res) => {
          res.json({ ok: true, phien_ban: 'v8-2026-07', may_csdl: 'db.example.com' });
        });
        app.get('/api/tin-tuc', (req, res) => res.json(TIN));
        app.listen(3000);
      `,
      giai: TIN_57 + '\n' + ma`
        const app = express();
        app.use(express.json());

        app.get('/api/health', (req, res) => {
          res.json({ ok: true });
        });

        app.get('/api/tin-tuc', (req, res) => {
          res.json(TIN);
        });

        // phần đuôi: SAU mọi route
        app.use((req, res) => {
          res.status(404).json({ error: 'Endpoint không tồn tại.' });
        });

        app.listen(4000, () => console.log('Máy chủ đang chạy ở cổng 4000'));
      `,
      giai_thich: 'Hàm 404 không ghi đường dẫn nên khớp mọi yêu cầu còn lại; đặt sau cùng thì chỉ những gì không route nào nhận mới rơi xuống đó. `POST /api/health` cũng rơi xuống vì `app.get` chỉ nhận GET. Bản mẫu khoe phiên bản và tên máy cơ sở dữ liệu ở một đường công khai, và để Express trả trang HTML “Cannot GET …” cho đường lạ.',
      goi_y: ['`app.get(\'/api/health\', (req, res) => res.json({ ok: true }));`', 'Dòng cuối trước `listen`: `app.use((req, res) => res.status(404).json({ error: \'Endpoint không tồn tại.\' }));`', '`app.listen(4000, () => console.log(\'…\'))`.'],
      kiem: [
        { yeu_cau: { method: 'GET', url: '/api/health' }, trang_thai: 200, json_co: { ok: true }, khong_co_chu: 'phien_ban', bao: 'Đường công khai không khoe phiên bản.' },
        { yeu_cau: { method: 'GET', url: '/api/health' }, khong_co_chu: 'db.example.com' },
        { yeu_cau: { method: 'GET', url: '/api/tin-tuc' }, trang_thai: 200, json_co: { length: 6, 0: { id: 1 } } },
        { yeu_cau: { method: 'GET', url: '/api/khong-co' }, trang_thai: 404, json_co: { error: 'Endpoint không tồn tại.' }, khong_co_chu: 'Cannot GET', bao: 'Đường lạ: JSON 404, không phải trang HTML mặc định.' },
        { yeu_cau: { method: 'POST', url: '/api/health' }, trang_thai: 404, json_co: { error: 'Endpoint không tồn tại.' } },
        { log_co: 'cổng 4000' }
      ] },
    { k: 'thu', id: '57t2', loai: 'express',
      de: 'Thêm hai route đọc dữ liệu từ yêu cầu. (1) `GET /api/tin-tuc?the=…&limit=…`: `the` chỉ có tác dụng khi là một trong `an_ninh`, `canh_giac`, `thu_tuc`, `van_ban` (giá trị khác thì bỏ qua, không lỗi); `limit` **luôn** có trần **5**: không gửi, không phải số, nhỏ hơn hay bằng 0 thì lấy 5, lớn hơn 5 thì lấy 5, số lẻ thì làm tròn xuống. (2) `GET /api/tin-tuc/:id`: `id` không phải số nguyên dương thì **400** `{ error: \'Mã tin không hợp lệ.\' }`; không có tin đó thì **404** `{ error: \'Không có tin này.\' }`; có thì trả đúng tin đó.',
      mau: TIN_57 + '\n' + ma`
        const app = express();
        app.get('/api/tin-tuc', (req, res) => {
          let ds = TIN;
          if (req.query.the) ds = ds.filter((t) => t.the === req.query.the);
          const lay = req.query.limit ? Number(req.query.limit) : ds.length;
          res.json(ds.slice(0, lay));
        });
        app.get('/api/tin-tuc/:id', (req, res) => {
          res.json(TIN.find((t) => t.id == req.params.id));
        });
        app.listen(4000);
      `,
      giai: TIN_57 + '\n' + ma`
        const app = express();
        const THE_HOP_LE = ['an_ninh', 'canh_giac', 'thu_tuc', 'van_ban'];
        const TOI_DA = 5;

        app.get('/api/tin-tuc', (req, res) => {
          const { the, limit } = req.query;
          let ds = TIN;
          if (typeof the === 'string' && THE_HOP_LE.includes(the)) {
            ds = ds.filter((t) => t.the === the);
          }
          const so = Number(limit);
          const lay = Number.isFinite(so) && so > 0 ? Math.min(Math.floor(so), TOI_DA) : TOI_DA;
          res.json(ds.slice(0, lay));
        });

        app.get('/api/tin-tuc/:id', (req, res) => {
          const id = Number(req.params.id);
          if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ error: 'Mã tin không hợp lệ.' });
          }
          const tin = TIN.find((t) => t.id === id);
          if (!tin) return res.status(404).json({ error: 'Không có tin này.' });
          res.json(tin);
        });

        app.use((req, res) => res.status(404).json({ error: 'Endpoint không tồn tại.' }));
        app.listen(4000);
      `,
      giai_thich: 'Trần áp **vô điều kiện**: đúng điều chú thích trong `news.js` kể, bản chỉ áp trần khi có `?limit=` để ngỏ đường gọi trần kéo cả bảng. `typeof the === \'string\'` chặn trường hợp Express thật biến `?the=a&the=b` thành mảng. `Number.isInteger` loại cả `abc` (NaN), `1.5`, `-1`. Phân biệt 400 (yêu cầu sai dạng) với 404 (đúng dạng mà không có) giúp giao diện báo đúng cho người dân. Bản mẫu: không trần, `?limit=abc` cho ra mảng rỗng, `id` sai trả 200 với `null`.',
      goi_y: ['Trần: `const so = Number(limit); const lay = Number.isFinite(so) && so > 0 ? Math.min(Math.floor(so), 5) : 5;`', 'Lọc thẻ chỉ khi `[\'an_ninh\', \'canh_giac\', \'thu_tuc\', \'van_ban\'].includes(the)`.', 'Route `/:id`: `Number(req.params.id)`, kiểm `Number.isInteger(id) && id > 0`, rồi `find` với `===`; nhớ `return` trước `res.status(…)`.'],
      kiem: [
        { yeu_cau: { method: 'GET', url: '/api/tin-tuc' }, json_co: { length: 5 }, bao: 'Không gửi limit vẫn có trần.' },
        { yeu_cau: { method: 'GET', url: '/api/tin-tuc?limit=2' }, json_co: { length: 2 } },
        { yeu_cau: { method: 'GET', url: '/api/tin-tuc?limit=999' }, json_co: { length: 5 } },
        { yeu_cau: { method: 'GET', url: '/api/tin-tuc?limit=abc' }, json_co: { length: 5 } },
        { yeu_cau: { method: 'GET', url: '/api/tin-tuc?limit=2.9' }, json_co: { length: 2 } },
        { yeu_cau: { method: 'GET', url: '/api/tin-tuc?the=canh_giac' }, json_co: { length: 2, 0: { id: 1 }, 1: { id: 4 } } },
        { yeu_cau: { method: 'GET', url: '/api/tin-tuc?the=constructor' }, json_co: { length: 5 }, bao: 'Thẻ lạ: bỏ qua, không lỗi.' },
        { yeu_cau: { method: 'GET', url: '/api/tin-tuc?the=thu_tuc&limit=1' }, json_co: { length: 1, 0: { id: 2 } } },
        { yeu_cau: { method: 'GET', url: '/api/tin-tuc/4' }, trang_thai: 200, json_co: { id: 4, the: 'canh_giac' } },
        { yeu_cau: { method: 'GET', url: '/api/tin-tuc/99' }, trang_thai: 404, json_co: { error: 'Không có tin này.' } },
        { yeu_cau: { method: 'GET', url: '/api/tin-tuc/abc' }, trang_thai: 400, json_co: { error: 'Mã tin không hợp lệ.' } },
        { yeu_cau: { method: 'GET', url: '/api/tin-tuc/1.5' }, trang_thai: 400 },
        { yeu_cau: { method: 'GET', url: '/api/tin-tuc/-1' }, trang_thai: 400 }
      ] },
    { k: 'may', tieu: 'Máy chủ Express thật trên máy bạn', buoc: [
      'Tạo thư mục `may-chu-dau-tien`, vào đó, chạy `npm init -y` rồi `npm install express`.',
      'Tạo `index.js` với máy chủ nhỏ nhất ở phần học (dùng `require`). Chạy `node index.js`.',
      'Mở trình duyệt tới `http://localhost:4000/api/health`. Rồi `http://localhost:4000/khong-co`: thấy gì? Thêm dòng 404 JSON, khởi động lại, mở lại.',
      'Mở DevTools → **Network**, tải lại `/api/health`, xem tiêu đề phản hồi. Có dòng `X-Powered-By: Express` không? (Ngày [[59]] dùng helmet để bỏ nó.)',
      'Dừng máy chủ bằng `Ctrl+C`. Chạy lại bằng `node --watch index.js`, sửa câu trả lời trong tệp rồi lưu: máy chủ tự khởi động lại không?'
    ] }
  ],
  kiem: [
    { id: '57a', hoi: 'Hàm `app.use((req, res) => res.status(404).json(…))` đặt **trước** mọi route. Chuyện gì xảy ra?', chon: ['Không sao, Express tự xếp lại', 'Mọi yêu cầu đều nhận 404, vì hàm đó khớp mọi thứ và trả lời trước', 'Chỉ đường lạ nhận 404', 'Máy chủ không khởi động'], dung: 1, giai: 'Express thử theo thứ tự khai báo. Phần đuôi phải ở cuối.' },
    { id: '57b', hoi: 'Route `/api/tin-tuc/:id`, yêu cầu `/api/tin-tuc/4`. `req.params.id` là gì?', chon: ['Chuỗi `\'4\'`', 'Số `4`', 'Mảng `[4]`', '`undefined`'], dung: 0, giai: 'Mọi thứ trong URL là chuỗi. So bằng `===` với số sẽ sai; đổi bằng `Number()` rồi kiểm.' },
    { id: '57c', hoi: 'Vì sao `/api/health` của dự án không còn trả số phiên bản?', chon: ['Vì JSON không chứa được chuỗi phiên bản', 'Vì làm chậm máy chủ', 'Đường công khai: số phiên bản giúp người dò quét tra lỗi đã biết của bản đó; phiên bản nay chỉ in vào nhật ký khởi động', 'Vì Render cấm'], dung: 2, giai: 'Trả đủ cho người dùng, không thêm.' },
    { id: '57d', hoi: 'Bản cũ của `GET /api/news` chỉ thêm `LIMIT` khi có `?limit=`. Vấn đề là gì?', chon: ['Không có vấn đề', 'Tin tức hiện sai thứ tự', 'Trang giao diện không gọi được', 'Ai cũng gọi trần `/api/news` được và kéo cả bảng về trong một lời gọi: đường làm nghẽn máy chủ rẻ nhất'], dung: 3, giai: 'Trần phải áp vô điều kiện.' },
    { id: '57e', hoi: 'Hàm có bốn tham số `(err, req, res, next)` trong Express là gì?', chon: ['Một route bình thường', 'Bộ bắt lỗi: route nào ném lỗi thì Express chuyển tới đây', 'Một hàm chạy khi khởi động', 'Hàm đếm lượt truy cập'], dung: 1, giai: 'Ghi chi tiết vào nhật ký, trả người gửi một câu chung ([[33]]).' },
    { id: '57f', hoi: 'Route đếm lượt xem `POST /api/news/:id/xem` nhận `id` sai. Dự án trả gì, vì sao?', chon: ['400, để người gửi biết sai', '500, vì có lỗi', '404, vì không có tin', '`{ ok: true }`: đếm lượt xem hỏng không được làm hỏng việc đọc tin của người dân'], dung: 3, giai: 'Một quyết định có chủ đích, ghi trong chú thích của route.' },
    { id: '57g', hoi: '`app.use(\'/api/news\', newsRouter)` và trong router có `router.post(\'/:id/xem\', …)`. Đường đầy đủ là gì?', chon: ['`/:id/xem`', '`/api/:id/xem`', '`/api/news/:id/xem`', '`/news/:id/xem`'], dung: 2, giai: 'Router dùng đường tương đối, được gắn vào tiền tố.' },
    { id: '57h', hoi: 'Sau `return res.status(400).json(…)`, vì sao cần chữ `return`?', chon: ['Để hàm dừng, không chạy tiếp tới một `res.json` khác: mỗi yêu cầu chỉ được trả lời một lần', 'Để mã trạng thái là 400', 'Vì Express bắt buộc mọi route có return', 'Để trả về giá trị cho trình duyệt'], dung: 0, giai: 'Trả lời hai lần gây lỗi “Cannot set headers after they are sent”.' }
  ],
  them: [
    { k: 'thu', id: '57u', loai: 'express', cao: true,
      de: 'Chia route ra một `Router` như dự án, có đếm lượt xem và bộ bắt lỗi. Mỗi tin có thêm `luotXem` (bắt đầu 0; dòng `const DS = …` đã viết sẵn). Tạo `tinTuc = express.Router()` gồm: `GET /` trả danh sách xếp theo `luotXem` **giảm dần**, bằng nhau thì theo `id` tăng dần; `POST /:id/xem` cộng 1 lượt cho tin có `id` đó, và **luôn** trả `{ ok: true }` (id sai, tin không có cũng vậy, không bao giờ báo lỗi). Gắn vào `/api/tin-tuc`. Có sẵn route `GET /api/loi` ném lỗi: viết bộ bắt lỗi trả **500** `{ error: \'Máy chủ gặp sự cố.\' }`, ghi thông điệp gốc ra `console.error`, **không** lộ nó cho người gửi. Đường lạ trả 404 JSON như 57t.',
      mau: TIN_57 + '\n' + ma`
        const DS = TIN.map((t) => ({ ...t, luotXem: 0 }));
        const app = express();

        app.get('/api/tin-tuc', (req, res) => res.json(DS));
        app.post('/api/tin-tuc/:id/xem', (req, res) => {
          DS[req.params.id - 1].luotXem++;
          res.json({ ok: true });
        });

        // có sẵn: route hỏng
        app.get('/api/loi', () => {
          throw new Error('Không kết nối được db.example.com, mật khẩu khoa-gia-123');
        });

        app.listen(4000);
      `,
      giai: TIN_57 + '\n' + ma`
        const DS = TIN.map((t) => ({ ...t, luotXem: 0 }));
        const app = express();
        app.use(express.json());

        const tinTuc = express.Router();

        tinTuc.get('/', (req, res) => {
          const xep = [...DS].sort((a, b) => b.luotXem - a.luotXem || a.id - b.id);
          res.json(xep);
        });

        tinTuc.post('/:id/xem', (req, res) => {
          const id = Number(req.params.id);
          const tin = Number.isInteger(id) && id > 0 ? DS.find((t) => t.id === id) : undefined;
          if (tin) tin.luotXem += 1;
          res.json({ ok: true });              // không bao giờ báo lỗi ra ngoài
        });

        app.use('/api/tin-tuc', tinTuc);

        // có sẵn: route hỏng
        app.get('/api/loi', () => {
          throw new Error('Không kết nối được db.example.com, mật khẩu khoa-gia-123');
        });

        // phần đuôi
        app.use((req, res) => res.status(404).json({ error: 'Endpoint không tồn tại.' }));
        app.use((err, req, res, next) => {
          console.error('Lỗi máy chủ:', err.message);   // chi tiết vào nhật ký
          res.status(500).json({ error: 'Máy chủ gặp sự cố.' });
        });

        app.listen(4000);
      `,
      giai_thich: '`[...DS].sort(…)` xếp trên một bản sao, không đảo thứ tự mảng gốc. `b.luotXem - a.luotXem || a.id - b.id`: hiệu bằng 0 (bằng lượt) thì `||` chuyển sang so `id`. Bộ bắt lỗi nhận ra nhờ **bốn** tham số; phải đặt sau cùng. Thông điệp gốc ở đây chứa tên máy và một mật khẩu giả, đúng loại thứ mà thông điệp lỗi thật hay chứa. Bản mẫu: `id` là `abc` làm `DS[NaN]` là `undefined` và cả route vỡ thành 500; không có bộ bắt lỗi nên Express tự trả trang lỗi mặc định (ở chế độ phát triển, trang đó còn in cả ngăn xếp lời gọi).',
      goi_y: ['`const tinTuc = express.Router(); tinTuc.get(\'/\', …); tinTuc.post(\'/:id/xem\', …); app.use(\'/api/tin-tuc\', tinTuc);`', 'Xếp: `[...DS].sort((a, b) => b.luotXem - a.luotXem || a.id - b.id)`.', 'Bộ bắt lỗi đặt cuối cùng: `app.use((err, req, res, next) => { console.error(err.message); res.status(500).json({ error: \'Máy chủ gặp sự cố.\' }); });`'],
      kiem: [
        { yeu_cau: { method: 'POST', url: '/api/tin-tuc/3/xem' }, trang_thai: 200, json_co: { ok: true } },
        { yeu_cau: { method: 'POST', url: '/api/tin-tuc/3/xem' }, json_co: { ok: true } },
        { yeu_cau: { method: 'POST', url: '/api/tin-tuc/5/xem' }, json_co: { ok: true } },
        { yeu_cau: { method: 'POST', url: '/api/tin-tuc/abc/xem' }, trang_thai: 200, json_co: { ok: true }, bao: 'Đếm lượt xem không bao giờ báo lỗi ra ngoài.' },
        { yeu_cau: { method: 'POST', url: '/api/tin-tuc/99/xem' }, trang_thai: 200, json_co: { ok: true } },
        { yeu_cau: { method: 'GET', url: '/api/tin-tuc' }, json_co: { length: 6, 0: { id: 3, luotXem: 2 }, 1: { id: 5, luotXem: 1 }, 2: { id: 1, luotXem: 0 } }, bao: 'Nhiều lượt xem lên đầu; bằng nhau thì theo id.' },
        { yeu_cau: { method: 'GET', url: '/api/loi' }, trang_thai: 500, json_co: { error: 'Máy chủ gặp sự cố.' }, khong_co_chu: 'khoa-gia', bao: 'Không lộ thông điệp lỗi gốc.' },
        { yeu_cau: { method: 'GET', url: '/api/loi' }, khong_co_chu: 'db.example.com' },
        { yeu_cau: { method: 'GET', url: '/api/tin-tuc/xem' }, trang_thai: 404, json_co: { error: 'Endpoint không tồn tại.' } },
        { ma_co: 'Router(', ten: 'dùng express.Router()' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'expressjs.com: Hello world', url: 'https://expressjs.com/en/starter/hello-world.html', loai: 'doc' },
      { ten: 'expressjs.com: Basic routing', url: 'https://expressjs.com/en/starter/basic-routing.html', loai: 'doc' },
      { ten: 'expressjs.com: Routing (express.Router)', url: 'https://expressjs.com/en/guide/routing.html', loai: 'doc' },
      { ten: 'expressjs.com: Error handling', url: 'https://expressjs.com/en/guide/error-handling.html', loai: 'doc' },
      { ten: 'YouTube: Express.js cơ bản (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=express.js+c%C6%A1+b%E1%BA%A3n', loai: 'video' }
    ] }
  ]
};
