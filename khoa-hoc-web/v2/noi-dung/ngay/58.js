'use strict';
const { ma } = require('../../cong-cu');

/* 58t: kho ý kiến có sẵn, chép nguyên vào mau và giai. */
const Y_KIEN_58 = ma`
  const express = require('express');

  // ---- dữ liệu có sẵn, giữ nguyên ----
  const Y_KIEN = [
    { ma: 'ABC234', noi_dung: 'Đèn đường hẻm 12 hỏng đã hai tuần.', trang_thai: 'dang-xu-ly', da_xoa: false },
    { ma: 'KQ7M2P', noi_dung: 'Tin gửi nhầm, người gửi đã xin xoá.', trang_thai: 'moi', da_xoa: true },
  ];
  const MA_SAN = ['HN4QX7', 'T9KW3R', 'P2MZ8D'];
  function taoMa() { return MA_SAN.shift(); }   // mã tra cứu mới, mỗi lần gọi một mã
  // ---- hết phần có sẵn ----
`;

/* 58t2: tin tức cho trang quản trị. */
const TIN_58 = ma`
  const express = require('express');

  // ---- dữ liệu có sẵn, giữ nguyên ----
  const TIN = [
    { id: 1, tieu_de: 'Cảnh giác cuộc gọi giả danh công an', hien: true },
    { id: 2, tieu_de: 'Lịch tiếp công dân tháng 12', hien: true },
    { id: 3, tieu_de: 'Bản nháp: tuần tra đêm khu phố 3', hien: false },
  ];
  // ---- hết phần có sẵn ----
`;

/* 58u: hồ sơ có người phụ trách. */
const HO_SO_58 = ma`
  const express = require('express');

  // ---- dữ liệu có sẵn, giữ nguyên ----
  const HO_SO = [
    { id: 1, ma: 'ABC234', trang_thai: 'dang-xu-ly', can_bo: 'cb-1', da_xoa: false },
    { id: 2, ma: 'HN4QX7', trang_thai: 'moi', can_bo: 'cb-2', da_xoa: false },
    { id: 3, ma: 'T9KW3R', trang_thai: 'moi', can_bo: 'cb-1', da_xoa: true },
    { id: 4, ma: 'P2MZ8D', trang_thai: 'rac', can_bo: null, da_xoa: false },   // tin rác, bị chặn ngầm
  ];
  /* Tiêu đề x-can-bo ở bài này chỉ ĐỨNG THAY cho đăng nhập thật (ngày 63).
     Ở máy thật, không bao giờ tin một tiêu đề do người gửi tự đặt. */
  // ---- hết phần có sẵn ----
`;

module.exports = {
  n: 58,
  muc_tieu: [
    'Đặt đường dẫn theo **danh từ** (`/api/tin-tuc/4`) và để **phương thức** nói việc: GET đọc, POST tạo, PUT thay, PATCH sửa một phần, DELETE xoá',
    'Hiểu hai tính chất quyết định chuyện gửi lại: **an toàn** (không đổi dữ liệu) và **idempotent** (gửi mấy lần cũng như một)',
    'Chọn đúng mã trạng thái theo các nhóm 2xx, 4xx, 5xx; trả lỗi dạng `{ error, code }`: câu cho người đọc, mã cho chương trình',
    'Biết khi nào nên trả **cùng một** 404 để không lộ một hồ sơ có tồn tại hay không'
  ],
  hoc: [
    { k: 'p', t: 'Hôm qua bạn dựng được máy chủ. Hôm nay là phần **hợp đồng** giữa máy chủ và trang giao diện: gửi yêu cầu nào, tới đâu, nhận lại mã gì và JSON ra sao. Hai bên đều viết theo hợp đồng này; thay đổi lén một bên là bên kia vỡ. Người ta gọi bộ hợp đồng đó là **API**.' },

    { k: 'h', t: 'Đường dẫn là danh từ, phương thức là động từ' },
    { k: 'bang', dau: ['Yêu cầu', 'Nghĩa', 'Ví dụ trong dự án'], dong: [
      ['`GET /api/news`', 'Đọc danh sách', 'Trang tin tức cho người dân'],
      ['`GET /api/tracking/ABC234`', 'Đọc một thứ theo mã', 'Tra cứu ý kiến bằng 6 ký tự'],
      ['`POST /api/submissions`', 'Tạo mới', 'Gửi một ý kiến, nhận mã tra cứu'],
      ['`PUT /api/admin/news/5`', 'Thay cả bản ghi', 'Sửa toàn bộ một tin'],
      ['`PATCH /api/admin/news/5/hien`', 'Sửa một phần', 'Ẩn hay hiện một tin'],
      ['`DELETE /api/admin/trash/5`', 'Xoá', 'Xoá hẳn một tin trong thùng rác']
    ] },
    { k: 'ds', t: [
      'Đường dẫn gọi tên **thứ** được nói tới; phương thức nói **làm gì** với nó. Tránh kiểu `/api/layTin`, `/api/xoaTin?id=5`: động từ đã nằm ở phương thức rồi.',
      'Dự án dùng tên tiếng Anh ở các route cũ (`news`, `tracking`, `submissions`) và tiếng Việt không dấu ở route mới (`/hien`, `/xem`, `/bo-sung`). Không đẹp, nhưng đổi tên là vỡ hợp đồng với giao diện, nên cứ để vậy.',
      'Ở dự án, “xoá” một tin tức là `PATCH …/hien` với `{ hien: false }`: tin ẩn khỏi trang người dân nhưng vẫn ở trong cơ sở dữ liệu. `DELETE` thật chỉ có ở những nơi như thùng rác, nơi xoá hẳn là ý muốn. Xoá mềm học ở [[69]].'
    ] },

    { k: 'h', t: 'An toàn và idempotent' },
    { k: 'bang', dau: ['Phương thức', 'An toàn (không đổi dữ liệu)', 'Idempotent (gửi lại vô hại)'], dong: [
      ['GET', 'Có', 'Có'],
      ['PUT', 'Không', 'Có: thay bằng cùng một bản hai lần vẫn ra một kết quả'],
      ['PATCH', 'Không', 'Tuỳ cách viết: `{ hien: false }` thì có, `{ cong_them: 1 }` thì không'],
      ['DELETE', 'Không', 'Có: xoá rồi thì lần sau không còn gì để xoá'],
      ['POST', 'Không', '**Không**: gửi hai lần là hai ý kiến']
    ] },
    { k: 'canh', t: '**GET không bao giờ được đổi dữ liệu.** Trình duyệt tải trước liên kết, ứng dụng nhắn tin tự mở liên kết để làm ảnh xem trước, một thẻ `<img src="/api/tin/5/xoa">` trên trang của kẻ khác cũng phát ra một GET kèm phiên đăng nhập của cán bộ đang mở trang đó. Không ai bấm gì mà dữ liệu đã mất. Việc nào làm thay đổi dữ liệu thì dùng POST, PATCH, PUT hay DELETE. Vì vậy đếm lượt xem tin ở dự án là `POST /api/news/:id/xem`, không phải GET.' },
    { k: 'p', t: 'Idempotent quan trọng vì mạng ở nông thôn chập chờn và **trình duyệt, người dùng đều gửi lại**. Gửi lại một PATCH `{ hien: false }` thì vô hại. Gửi lại một POST thì có thể thành hai đơn. Đó là lý do dự án cho mỗi bản đơn một `maLanGui` ([[43]]): máy chủ nhận ra lần gửi lại và trả **đúng** mã tra cứu đã cấp, biến một POST thành gần như idempotent.' },

    { k: 'h', t: 'Mã trạng thái: đọc chữ số đầu trước' },
    { k: 'bang', dau: ['Mã', 'Nghĩa', 'Ở dự án'], dong: [
      ['200 OK', 'Được', 'Phần lớn câu trả lời đọc và sửa'],
      ['201 Created', 'Đã tạo cái mới', '`POST /api/submissions` trả mã tra cứu và PIN phòng trao đổi (PIN chỉ trả **một lần**)'],
      ['204 No Content', 'Được, không có gì để gửi lại', 'Ghi nhận sự kiện màn hình ở trang quản trị: `res.status(204).end()`'],
      ['400 Bad Request', 'Yêu cầu sai dạng', '“Mã tra cứu phải gồm 6 ký tự.”'],
      ['401 Unauthorized', 'Chưa biết bạn là ai', '“Chưa đăng nhập.”, “Phiên đăng nhập đã hết hạn…”'],
      ['403 Forbidden', 'Biết bạn là ai, nhưng không được làm', '“Bạn không có quyền thực hiện thao tác này.”'],
      ['404 Not Found', 'Không có (hoặc không được biết là có)', 'Mã tra cứu không tồn tại, hay đã vào thùng rác'],
      ['409 Conflict', 'Đụng với trạng thái hiện có', '`DANG_GUI`: ý kiến này đang được gửi; `LAN_GUI_KHAC`'],
      ['413, 415', 'Gói quá lớn; kiểu gói không nhận', 'Lớp nền chặn trước khi tới route ([[59]])'],
      ['429 Too Many Requests', 'Gửi quá nhanh', 'Giới hạn tần suất ([[61]])'],
      ['500 Internal Server Error', 'Máy chủ hỏng', 'Bộ bắt lỗi chung, không kể chi tiết ([[65]])'],
      ['502, 503', 'Dịch vụ phía sau hỏng; tạm thời không phục vụ', '503 khi thiếu khoá mã hoá; 502 khi dịch vụ đọc thành tiếng không trả lời']
    ] },
    { k: 'ds', t: [
      '**2xx**: được. **4xx**: lỗi ở phía người gửi, gửi lại y nguyên vẫn sai (trừ 429: chờ rồi thử lại). **5xx**: lỗi ở phía máy chủ, có thể thử lại sau.',
      '401 và 403 hay bị lẫn. 401 là “tôi chưa biết bạn là ai, hãy đăng nhập”. 403 là “tôi biết bạn là ai, và bạn không được làm việc này”.',
      'Muốn biết dự án dùng mã nào nhiều nhất, đừng tin bảng này: chạy `grep -rhoE "status\\([0-9]{3}\\)" server/src | sort | uniq -c | sort -rn`. Lúc viết bài, 400 đứng đầu, rồi tới 500 và 404.'
    ] },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/routes/submissions.js (rút gọn): thiếu khoá mã hoá
      if (!encryptionEnabled()) {
        console.error('🔴 TỪ CHỐI nhận ý kiến có danh tính —', encryptionProblem());
        return res.status(503).json({
          error: 'Hệ thống tạm thời không tiếp nhận ý kiến có thông tin liên hệ do sự cố kỹ thuật về bảo mật. '
            + 'Nếu việc gấp, bà con có thể gửi TỐ GIÁC ẨN DANH (vẫn hoạt động bình thường) '
            + 'hoặc gọi ngay 113 nếu vấn đề khẩn cấp. Mong bà con thông cảm.',
          code: 'ENCRYPTION_UNAVAILABLE',
        });
      }
    ` },
    { k: 'luat', t: '“Fail-safe, không fail-open.” Thiếu khoá mã hoá thì máy chủ **từ chối** nhận họ tên và số điện thoại, không âm thầm lưu chúng dạng chữ thường. Câu trả lời vẫn chỉ đường cho người dân: gửi ẩn danh, hay gọi 113.' },

    { k: 'h', t: 'Dạng lỗi: câu cho người, mã cho máy' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/routes/submissions.js
      res.status(409).json({
        error: 'Ý kiến này đang được gửi. Bà con chờ vài giây rồi thử lại — không cần điền lại.',   // cho người đọc
        code: 'DANG_GUI',                                                                         // cho chương trình
      });
    ` },
    { k: 'ds', t: [
      '`error` viết cho bà con đọc: tiếng Việt, nói cần làm gì tiếp. Người ta sửa lời câu này bất cứ lúc nào.',
      '`code` viết cho chương trình: chữ in hoa, cố định. Giao diện thấy `DANG_GUI` thì chờ rồi gửi lại, thấy `CAN_XAC_MINH_THEM` thì mở bước xác minh ([[40]]). **Đừng** rẽ nhánh bằng cách dò chữ trong `error`: hôm nào ai đó sửa một dấu phẩy là chương trình hỏng.',
      'Không phải lỗi nào cũng cần `code`. Thêm khi giao diện phải làm một việc **khác** với chuyện chỉ hiện câu báo.'
    ] },

    { k: 'h', t: 'Khi 404 là để giữ kín' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/routes/tracking.js (rút gọn)
      if (rows.length === 0) {
        return res.status(404).json({ error: 'Không tìm thấy mã tra cứu. Vui lòng kiểm tra lại 6 ký tự trên phiếu tiếp nhận.' });
      }
      /* Tin đã đưa vào thùng rác: không trả công khai khi tra cứu mã. */
      if (s.deleted_at && s.status !== 'rejected') {
        return res.status(404).json({ error: 'Không tìm thấy mã tra cứu. Vui lòng kiểm tra lại 6 ký tự trên phiếu tiếp nhận.' });
      }
      const laChanNgam = s.status === 'spam';
      const trangThaiHienThi = laChanNgam ? 'received' : s.status;
    ` },
    { k: 'ds', t: [
      'Mã không có và mã đã vào thùng rác trả **cùng mã, cùng câu**. Trả 410 “đã xoá” là xác nhận với bất kỳ ai cầm mã rằng nơi này **từng có** một hồ sơ, đúng thứ người bị tố giác muốn biết.',
      'Tin bị máy chủ chặn ngầm vì là rác thì hiện trạng thái “đã nhận”: kẻ gửi rác không biết mình đã bị chặn để mà đổi cách ([[80]]).',
      'Phía cán bộ cũng vậy: sửa trạng thái một hồ sơ **ngoài phạm vi** mình được xem thì nhận 404 như hồ sơ không có, chứ không phải 403. Chú thích trong route quản trị viết gọn: “Không xem được thì không sửa được”. 403 sẽ cho một cán bộ tha hoá biết hồ sơ đó có thật. Phạm vi hồ sơ học ở [[64]].'
    ] },
    { k: 'du-an', t: 'Chạy lệnh đếm mã trạng thái ở trên trong thư mục dự án. Rồi mở `server/src/routes/admin/news.js`, đọc route `PATCH /:id/hien`: nó kiểm `id` thế nào, trả 404 khi nào (gợi ý: `affectedRows`), và vì sao chỉ đúng `hien === true` mới làm tin hiện?' }
  ],
  lam: [
    { k: 'thu', id: '58t', loai: 'express',
      de: 'Viết API gửi và tra cứu ý kiến. `POST /api/y-kien` với thân `{ noi_dung }`: nội dung phải là **chuỗi** có ít nhất 10 ký tự sau khi bỏ khoảng trắng hai đầu, sai thì **400** `{ error: \'Nội dung cần ít nhất 10 ký tự.\', code: \'NOI_DUNG_NGAN\' }`; được thì lấy mã bằng `taoMa()`, thêm vào `Y_KIEN` và trả **201** `{ ma, trang_thai: \'moi\' }`. `GET /api/y-kien/:ma`: đổi mã sang chữ in hoa, bỏ khoảng trắng; không đúng 6 ký tự chữ in hoa hoặc số thì **400** `{ error: \'Mã tra cứu phải gồm 6 ký tự.\' }`; không có, **hoặc đã xoá**, thì **cùng một** 404 `{ error: \'Không tìm thấy mã tra cứu.\' }`; có thì trả `{ ma, trang_thai }`. Đường lạ trả 404 JSON như hôm qua.',
      mau: Y_KIEN_58 + '\n' + ma`
        const app = express();
        app.use(express.json());

        app.post('/api/y-kien', (req, res) => {
          const ma = taoMa();
          Y_KIEN.push({ ma, noi_dung: req.body.noi_dung, trang_thai: 'moi', da_xoa: false });
          res.json({ ok: true, ma });
        });

        app.get('/api/y-kien/:ma', (req, res) => {
          const yk = Y_KIEN.find((y) => y.ma === req.params.ma);
          if (!yk) return res.json({ error: 'Không có' });
          if (yk.da_xoa) return res.status(410).json({ error: 'Ý kiến này đã bị xoá.' });
          res.json(yk);
        });

        app.listen(4000);
      `,
      giai: Y_KIEN_58 + '\n' + ma`
        const app = express();
        app.use(express.json());

        app.post('/api/y-kien', (req, res) => {
          const noiDung = req.body?.noi_dung;
          if (typeof noiDung !== 'string' || noiDung.trim().length < 10) {
            return res.status(400).json({ error: 'Nội dung cần ít nhất 10 ký tự.', code: 'NOI_DUNG_NGAN' });
          }
          const ma = taoMa();
          Y_KIEN.push({ ma, noi_dung: noiDung.trim(), trang_thai: 'moi', da_xoa: false });
          res.status(201).json({ ma, trang_thai: 'moi' });
        });

        const KHONG_THAY = { error: 'Không tìm thấy mã tra cứu.' };

        app.get('/api/y-kien/:ma', (req, res) => {
          const ma = String(req.params.ma || '').trim().toUpperCase();
          if (!/^[A-Z0-9]{6}$/.test(ma)) {
            return res.status(400).json({ error: 'Mã tra cứu phải gồm 6 ký tự.' });
          }
          const yk = Y_KIEN.find((y) => y.ma === ma);
          if (!yk || yk.da_xoa) return res.status(404).json(KHONG_THAY);   // một câu cho cả hai
          res.json({ ma: yk.ma, trang_thai: yk.trang_thai });
        });

        app.use((req, res) => res.status(404).json({ error: 'Endpoint không tồn tại.' }));
        app.listen(4000);
      `,
      giai_thich: 'Gộp “không có” và “đã xoá” vào **một** điều kiện thì không thể lỡ tay viết hai câu khác nhau. `typeof noiDung !== \'string\'` chặn cả thân `{ noi_dung: 12345678901 }` (số dài hơn 10 chữ số vẫn không phải nội dung). Trả `{ ma, trang_thai }` thay vì cả bản ghi: người cầm mã chỉ cần biết tới đâu rồi. Bản mẫu: tạo xong mà trả 200, không kiểm gì, mã thường không tìm thấy, mã sai vẫn 200, và 410 xác nhận một mã **từng có**.',
      goi_y: ['Tạo được: `res.status(201).json({ ma, trang_thai: \'moi\' })`.', 'Kiểm mã: `const ma = String(req.params.ma).trim().toUpperCase(); if (!/^[A-Z0-9]{6}$/.test(ma)) return res.status(400).json(…)`.', 'Một điều kiện cho cả hai: `if (!yk || yk.da_xoa) return res.status(404).json({ error: \'Không tìm thấy mã tra cứu.\' });`'],
      mau_yc: [
        { method: 'POST', url: '/api/y-kien', body: { noi_dung: 'Có nhóm thanh niên tụ tập đua xe lúc nửa đêm.' }, ten: 'tạo' },
        { method: 'GET', url: '/api/y-kien/KQ7M2P', ten: 'mã đã xoá' }
      ],
      kiem: [
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { noi_dung: 'Có nhóm thanh niên tụ tập đua xe lúc nửa đêm.' } }, trang_thai: 201, json_co: { ma: 'HN4QX7', trang_thai: 'moi' }, bao: 'Tạo mới: 201.' },
        { yeu_cau: { method: 'GET', url: '/api/y-kien/HN4QX7' }, trang_thai: 200, json_co: { ma: 'HN4QX7', trang_thai: 'moi' } },
        { yeu_cau: { method: 'GET', url: '/api/y-kien/hn4qx7' }, trang_thai: 200, json_co: { ma: 'HN4QX7' }, bao: 'Mã gõ chữ thường vẫn tra được.' },
        { yeu_cau: { method: 'GET', url: '/api/y-kien/ABC234' }, trang_thai: 200, json_co: { trang_thai: 'dang-xu-ly' } },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { noi_dung: '   ngắn   ' } }, trang_thai: 400, json_co: { code: 'NOI_DUNG_NGAN' } },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { noi_dung: 12345678901 } }, trang_thai: 400, json_co: { error: 'Nội dung cần ít nhất 10 ký tự.' } },
        { yeu_cau: { method: 'GET', url: '/api/y-kien/AB12' }, trang_thai: 400, json_co: { error: 'Mã tra cứu phải gồm 6 ký tự.' } },
        { yeu_cau: { method: 'GET', url: '/api/y-kien/ZZZZZZ' }, trang_thai: 404, json_co: { error: 'Không tìm thấy mã tra cứu.' } },
        { yeu_cau: { method: 'GET', url: '/api/y-kien/KQ7M2P' }, trang_thai: 404, json_co: { error: 'Không tìm thấy mã tra cứu.' }, khong_co_chu: 'xoá', bao: 'Mã đã xoá: đúng câu như mã không có.' },
        { yeu_cau: { method: 'GET', url: '/api/khong-co' }, trang_thai: 404, khong_co_chu: 'Cannot' }
      ] },
    { k: 'thu', id: '58t2', loai: 'express',
      de: 'Sửa API tin tức cho đúng phương thức. Bỏ hai route sai của bản mẫu. `GET /api/tin`: chỉ trả các tin có `hien: true`. `PATCH /api/tin/:id/hien` với thân `{ hien }`: `id` không phải số nguyên dương thì **400** `{ error: \'Mã không hợp lệ.\' }`; không có tin thì **404** `{ error: \'Không tìm thấy tin.\' }`; có thì đặt `hien` là **đúng** `true` chỉ khi thân gửi đúng giá trị `true` (mọi thứ khác là `false`, như dự án), trả `{ ok: true, hien }`. `DELETE /api/tin/:id`: kiểm `id` và 404 như trên; xoá được thì trả **204** không kèm thân. Đường lạ: 404 JSON.',
      mau: TIN_58 + '\n' + ma`
        const app = express();
        app.use(express.json());

        app.get('/api/tin', (req, res) => res.json(TIN));

        // ẩn tin bằng một GET
        app.get('/api/tin/:id/an', (req, res) => {
          TIN.find((t) => t.id == req.params.id).hien = false;
          res.json({ ok: true });
        });

        // xoá tin bằng POST tới một đường có động từ
        app.post('/api/xoa-tin', (req, res) => {
          TIN.splice(TIN.findIndex((t) => t.id == req.body.id), 1);
          res.json({ ok: true });
        });

        app.listen(4000);
      `,
      giai: TIN_58 + '\n' + ma`
        const app = express();
        app.use(express.json());

        function docId(req, res) {
          const id = Number(req.params.id);
          if (!Number.isInteger(id) || id <= 0) {
            res.status(400).json({ error: 'Mã không hợp lệ.' });
            return null;
          }
          return id;
        }

        app.get('/api/tin', (req, res) => {
          res.json(TIN.filter((t) => t.hien));
        });

        app.patch('/api/tin/:id/hien', (req, res) => {
          const id = docId(req, res);
          if (id === null) return;
          const tin = TIN.find((t) => t.id === id);
          if (!tin) return res.status(404).json({ error: 'Không tìm thấy tin.' });
          tin.hien = req.body?.hien === true;
          res.json({ ok: true, hien: tin.hien });
        });

        app.delete('/api/tin/:id', (req, res) => {
          const id = docId(req, res);
          if (id === null) return;
          const i = TIN.findIndex((t) => t.id === id);
          if (i < 0) return res.status(404).json({ error: 'Không tìm thấy tin.' });
          TIN.splice(i, 1);
          res.status(204).end();
        });

        app.use((req, res) => res.status(404).json({ error: 'Endpoint không tồn tại.' }));
        app.listen(4000);
      `,
      giai_thich: '`PATCH …/hien` gửi lại bao nhiêu lần cũng ra một kết quả: đó là idempotent. `DELETE` lần đầu 204, lần sau 404: **kết quả** trên dữ liệu vẫn như một (tin không còn), chỉ câu trả lời khác. `req.body?.hien === true` là cách dự án viết: chuỗi `\'true\'`, số `1`, thân rỗng đều thành ẩn; giá trị lạ không bao giờ làm một bản nháp lỡ hiện ra trang người dân. Hàm `docId` trả `null` sau khi đã trả lời 400, nên route gọi nó chỉ việc `return`. Bản mẫu: ẩn tin bằng GET (ai nhúng `<img>` vào đâu đó cũng ẩn được tin), xoá bằng động từ trong đường dẫn, `id` lạ làm cả route vỡ.',
      goi_y: ['Ba route: `app.get(\'/api/tin\', …)`, `app.patch(\'/api/tin/:id/hien\', …)`, `app.delete(\'/api/tin/:id\', …)`.', 'Đặt cờ: `tin.hien = req.body?.hien === true;`', 'Xoá: `TIN.splice(i, 1); res.status(204).end();`'],
      mau_yc: [
        { method: 'PATCH', url: '/api/tin/1/hien', body: { hien: false }, ten: 'ẩn tin 1' },
        { method: 'DELETE', url: '/api/tin/2', ten: 'xoá tin 2' }
      ],
      kiem: [
        { yeu_cau: { method: 'GET', url: '/api/tin/1/an' }, trang_thai: 404, json_co: { error: 'Endpoint không tồn tại.' }, bao: 'GET không được đổi dữ liệu: không còn đường ẩn tin bằng GET.' },
        { yeu_cau: { method: 'GET', url: '/api/tin' }, trang_thai: 200, json_co: { length: 2, 0: { id: 1 }, 1: { id: 2 } }, bao: 'Bản nháp không hiện.' },
        { yeu_cau: { method: 'PATCH', url: '/api/tin/1/hien', body: { hien: false } }, trang_thai: 200, json_co: { ok: true, hien: false } },
        { yeu_cau: { method: 'PATCH', url: '/api/tin/1/hien', body: { hien: false } }, trang_thai: 200, json_co: { ok: true, hien: false }, bao: 'Gửi lại PATCH: vẫn một kết quả.' },
        { yeu_cau: { method: 'PATCH', url: '/api/tin/3/hien', body: { hien: 'true' } }, trang_thai: 200, json_co: { hien: false }, bao: 'Chỉ đúng giá trị true mới làm tin hiện.' },
        { yeu_cau: { method: 'GET', url: '/api/tin' }, json_co: { length: 1, 0: { id: 2 } } },
        { yeu_cau: { method: 'PATCH', url: '/api/tin/9/hien', body: { hien: true } }, trang_thai: 404, json_co: { error: 'Không tìm thấy tin.' } },
        { yeu_cau: { method: 'PATCH', url: '/api/tin/x/hien', body: { hien: true } }, trang_thai: 400, json_co: { error: 'Mã không hợp lệ.' } },
        { yeu_cau: { method: 'DELETE', url: '/api/tin/2' }, trang_thai: 204 },
        { yeu_cau: { method: 'DELETE', url: '/api/tin/2' }, trang_thai: 404, json_co: { error: 'Không tìm thấy tin.' } },
        { yeu_cau: { method: 'DELETE', url: '/api/tin/0' }, trang_thai: 400 },
        { yeu_cau: { method: 'GET', url: '/api/tin' }, json_co: { length: 0 } },
        { yeu_cau: { method: 'POST', url: '/api/xoa-tin', body: { id: 1 } }, trang_thai: 404 }
      ] },
    { k: 'thu', id: '58t3', loai: 'js',
      de: 'Phía trang giao diện: viết `xuLyTraLoi(trangThai, than)` quyết định làm gì sau khi gửi một ý kiến. `trangThai` là mã HTTP (là `0` khi không nhận được câu trả lời nào: mất mạng, đứt giữa chừng); `than` là JSON nhận về (có thể `null`). Trả `{ viec, thongBao }`. Quy tắc, xét **theo thứ tự**: (1) 2xx: `viec` là `\'xong\'`. (2) `0`, hoặc 5xx mà thân **không có** `code`: `\'cat-hang-cho\'` (cất lại, gửi sau). (3) 429, hoặc 409 có `code` là `\'DANG_GUI\'`: `\'cho-roi-gui-lai\'`. (4) Mọi trường hợp khác: `\'bao-loi\'`. `thongBao` chỉ có khi `viec` là `\'bao-loi\'`: lấy `than.error` nếu đó là chuỗi, không thì `\'Không gửi được. Bà con thử lại sau.\'`; các việc khác thì `thongBao` là `null`. Rẽ nhánh theo `code`, **không** dò chữ trong `error`.',
      mau: ma`
        function xuLyTraLoi(trangThai, than) {
          if (trangThai === 200) return { viec: 'xong', thongBao: null };
          if (than && than.error && than.error.includes('đang được gửi')) return { viec: 'cho-roi-gui-lai', thongBao: null };
          if (trangThai >= 500) return { viec: 'cat-hang-cho', thongBao: null };
          return { viec: 'bao-loi', thongBao: than.error };
        }
      `,
      giai: ma`
        const MAC_DINH = 'Không gửi được. Bà con thử lại sau.';

        function xuLyTraLoi(trangThai, than) {
          const code = than && typeof than.code === 'string' ? than.code : null;
          if (trangThai >= 200 && trangThai < 300) return { viec: 'xong', thongBao: null };
          if (trangThai === 0 || (trangThai >= 500 && !code)) return { viec: 'cat-hang-cho', thongBao: null };
          if (trangThai === 429 || (trangThai === 409 && code === 'DANG_GUI')) {
            return { viec: 'cho-roi-gui-lai', thongBao: null };
          }
          const thongBao = than && typeof than.error === 'string' ? than.error : MAC_DINH;
          return { viec: 'bao-loi', thongBao };
        }
      `,
      giai_thich: '201 cũng là “được”: so khoảng `200…299`, không so riêng 200. 5xx **có** `code` (như `ENCRYPTION_UNAVAILABLE`) là máy chủ đã trả lời rõ ràng và có lời dặn cho người dân, nên hiện câu đó chứ không cất đi gửi lại mãi. 409 `LAN_GUI_KHAC` cũng là báo lỗi: gửi lại không làm nó khác đi. Bản mẫu: 201 bị coi là lỗi, dò chữ trong câu báo (ai sửa lời là hỏng), mất mạng (`0`) và `than` là `null` làm hàm ném lỗi.',
      goi_y: ['Lấy mã trước: `const code = than && typeof than.code === \'string\' ? than.code : null;`', 'Được: `trangThai >= 200 && trangThai < 300`.', 'Câu báo: `than && typeof than.error === \'string\' ? than.error : \'Không gửi được. Bà con thử lại sau.\'`'],
      kiem: [
        { goi: 'xuLyTraLoi', vao: [201, { ma: 'HN4QX7' }], ra: { viec: 'xong', thongBao: null } },
        { goi: 'xuLyTraLoi', vao: [200, { ma: 'HN4QX7' }], ra: { viec: 'xong', thongBao: null } },
        { goi: 'xuLyTraLoi', vao: [0, null], ra: { viec: 'cat-hang-cho', thongBao: null } },
        { goi: 'xuLyTraLoi', vao: [502, null], ra: { viec: 'cat-hang-cho', thongBao: null } },
        { goi: 'xuLyTraLoi', vao: [503, { error: 'Hệ thống tạm thời không tiếp nhận…', code: 'ENCRYPTION_UNAVAILABLE' }], ra: { viec: 'bao-loi', thongBao: 'Hệ thống tạm thời không tiếp nhận…' } },
        { goi: 'xuLyTraLoi', vao: [429, { error: 'Bạn gửi quá nhanh.' }], ra: { viec: 'cho-roi-gui-lai', thongBao: null } },
        { goi: 'xuLyTraLoi', vao: [409, { error: 'Xin chờ vài giây.', code: 'DANG_GUI' }], ra: { viec: 'cho-roi-gui-lai', thongBao: null } },
        { goi: 'xuLyTraLoi', vao: [409, { error: 'Lần gửi này khác với ý kiến trước.', code: 'LAN_GUI_KHAC' }], ra: { viec: 'bao-loi', thongBao: 'Lần gửi này khác với ý kiến trước.' } },
        { goi: 'xuLyTraLoi', vao: [400, { error: 'Mã tra cứu phải gồm 6 ký tự.' }], ra: { viec: 'bao-loi', thongBao: 'Mã tra cứu phải gồm 6 ký tự.' } },
        { goi: 'xuLyTraLoi', vao: [403, null], ra: { viec: 'bao-loi', thongBao: 'Không gửi được. Bà con thử lại sau.' } }
      ] },
    { k: 'may', tieu: 'Nhìn mã trạng thái bằng curl', buoc: [
      'Bật lại máy chủ hôm qua (`node index.js`). Chạy `curl -i http://localhost:4000/api/health`. Chữ `-i` in cả dòng trạng thái và tiêu đề: tìm dòng `HTTP/1.1 200 OK`.',
      'Chạy `curl -i http://localhost:4000/khong-co`: dòng đầu là gì?',
      'Gửi một POST: `curl -i -X POST -H "Content-Type: application/json" -d "{\\"noi_dung\\":\\"ngan\\"}" http://localhost:4000/api/y-kien`. Chép phần giải của 58t vào máy chủ của bạn trước để thấy 400.',
      'Mở trang tin tức của một trang web bất kỳ, DevTools → **Network**. Cột **Status** cho thấy mã của từng yêu cầu. Lọc **Fetch/XHR** để chỉ thấy các lời gọi API.'
    ] }
  ],
  kiem: [
    { id: '58a', hoi: 'Một route `GET /api/tin/:id/xoa` xoá tin. Vì sao sai?', chon: ['GET chậm hơn POST', 'GET được coi là an toàn: trình duyệt tải trước, ứng dụng làm ảnh xem trước, một thẻ `<img>` trên trang khác đều có thể gọi nó mà không ai bấm gì', 'GET không nhận tham số đường dẫn', 'Không sai, miễn có đăng nhập'], dung: 1, giai: 'Việc đổi dữ liệu dùng POST, PATCH, PUT hay DELETE.' },
    { id: '58b', hoi: 'Mạng chập chờn, trình duyệt gửi lại yêu cầu. Phương thức nào **không** idempotent, gửi lại có thể thành hai bản ghi?', chon: ['GET', 'PUT', 'DELETE', 'POST'], dung: 3, giai: 'Vì vậy dự án gắn `maLanGui` cho mỗi bản đơn ([[43]]).' },
    { id: '58c', hoi: 'Mã nào nghĩa là “tôi chưa biết bạn là ai, hãy đăng nhập”?', chon: ['401', '403', '400', '429'], dung: 0, giai: '403 là đã biết bạn là ai mà bạn không được làm.' },
    { id: '58d', hoi: 'Tra cứu một mã đã vào thùng rác, dự án trả gì?', chon: ['410 “đã xoá”', '403', 'Đúng 404 và đúng câu như mã không có, để không lộ là mã đó từng có', '200 với trạng thái “đã xoá”'], dung: 2, giai: 'Câu trả lời khác nhau là một mẩu thông tin cho người dò.' },
    { id: '58e', hoi: 'Vì sao JSON lỗi có cả `error` lẫn `code`?', chon: ['`code` để trang trí', 'HTTP bắt buộc phải có `error`', '`error` là câu cho người đọc, có thể sửa lời bất cứ lúc nào; `code` cố định cho chương trình rẽ nhánh', 'Để gói lớn hơn, khó dò hơn'], dung: 2, giai: 'Không bao giờ rẽ nhánh bằng cách dò chữ trong câu báo.' },
    { id: '58f', hoi: 'Máy chủ thiếu khoá mã hoá, có người gửi ý kiến kèm họ tên. Dự án làm gì?', chon: ['Trả 503 `ENCRYPTION_UNAVAILABLE`, chỉ đường gửi ẩn danh hay gọi 113', 'Lưu họ tên dạng chữ thường, trả 201', 'Trả 500 không giải thích', 'Trả 400 “nội dung sai”'], dung: 0, giai: '“Fail-safe, không fail-open.”' },
    { id: '58g', hoi: 'Khi nào dùng 201 thay cho 200?', chon: ['Mọi câu trả lời thành công', 'Khi máy chủ gặp lỗi nhẹ', 'Khi xoá xong', 'Khi vừa tạo ra một thứ mới, như một ý kiến mới với mã tra cứu'], dung: 3, giai: '`POST /api/submissions` trả 201.' },
    { id: '58h', hoi: 'Cán bộ A sửa trạng thái một hồ sơ ngoài phạm vi A được xem. Câu trả lời nào tốt hơn?', chon: ['403 “hồ sơ do cán bộ khác phụ trách”', '404 như hồ sơ không có: không xem được thì không sửa được, và không xác nhận hồ sơ có thật', '200 mà không làm gì', '500'], dung: 1, giai: 'Mô hình đe doạ số 2 của dự án là cán bộ tha hoá.' }
  ],
  them: [
    { k: 'thu', id: '58u', loai: 'express', cao: true,
      de: 'Hai phía của một hồ sơ. (1) Công khai `GET /api/tra-cuu/:ma`: mã đổi in hoa, bỏ khoảng trắng; sai dạng (6 ký tự chữ in hoa hoặc số) thì **400** `{ error: \'Mã tra cứu phải gồm 6 ký tự.\' }`; không có hoặc `da_xoa` thì **cùng một** 404 `{ error: \'Không tìm thấy mã tra cứu.\' }`; tin `rac` bị chặn ngầm nên hiện `trang_thai: \'moi\'`; còn lại trả `{ ma, trang_thai }`. (2) Cán bộ `PATCH /api/can-bo/ho-so/:id/trang-thai`, danh tính lấy từ tiêu đề `x-can-bo` (chỉ trong bài này). Xét theo thứ tự: không có tiêu đề thì **401** `{ error: \'Chưa đăng nhập.\' }`; `trang_thai` trong thân không thuộc `dang-xu-ly`, `da-xong`, `tu-choi` thì **400** `{ error: \'Trạng thái không hợp lệ.\' }`; `tu-choi` mà `ly_do` rỗng (sau khi bỏ khoảng trắng) thì **400** `{ error: \'Vui lòng nhập lý do từ chối.\' }`; hồ sơ không có, đã xoá, hay `can_bo` khác người gửi thì **cùng một** 404 `{ error: \'Không tìm thấy hồ sơ.\' }`; được thì cập nhật, trả `{ ok: true, trang_thai }`.',
      mau: HO_SO_58 + '\n' + ma`
        const app = express();
        app.use(express.json());

        app.get('/api/tra-cuu/:ma', (req, res) => {
          const hs = HO_SO.find((h) => h.ma === req.params.ma);
          if (!hs) return res.status(404).json({ error: 'Không tìm thấy mã tra cứu.' });
          if (hs.da_xoa) return res.status(410).json({ error: 'Hồ sơ đã chuyển vào thùng rác.' });
          res.json({ ma: hs.ma, trang_thai: hs.trang_thai });
        });

        app.patch('/api/can-bo/ho-so/:id/trang-thai', (req, res) => {
          const hs = HO_SO.find((h) => h.id == req.params.id);
          if (!hs) return res.status(404).json({ error: 'Không tìm thấy hồ sơ.' });
          if (hs.can_bo !== req.get('x-can-bo')) {
            return res.status(403).json({ error: 'Bạn không có quyền: hồ sơ do ' + hs.can_bo + ' phụ trách.' });
          }
          hs.trang_thai = req.body.trang_thai;
          res.json({ ok: true, trang_thai: hs.trang_thai });
        });

        app.listen(4000);
      `,
      giai: HO_SO_58 + '\n' + ma`
        const app = express();
        app.use(express.json());

        const TRANG_THAI_DUOC = ['dang-xu-ly', 'da-xong', 'tu-choi'];

        app.get('/api/tra-cuu/:ma', (req, res) => {
          const ma = String(req.params.ma || '').trim().toUpperCase();
          if (!/^[A-Z0-9]{6}$/.test(ma)) return res.status(400).json({ error: 'Mã tra cứu phải gồm 6 ký tự.' });
          const hs = HO_SO.find((h) => h.ma === ma);
          if (!hs || hs.da_xoa) return res.status(404).json({ error: 'Không tìm thấy mã tra cứu.' });
          const hienThi = hs.trang_thai === 'rac' ? 'moi' : hs.trang_thai;   // chặn ngầm
          res.json({ ma: hs.ma, trang_thai: hienThi });
        });

        app.patch('/api/can-bo/ho-so/:id/trang-thai', (req, res) => {
          const canBo = req.get('x-can-bo');
          if (!canBo) return res.status(401).json({ error: 'Chưa đăng nhập.' });

          const { trang_thai, ly_do } = req.body || {};
          if (!TRANG_THAI_DUOC.includes(trang_thai)) return res.status(400).json({ error: 'Trạng thái không hợp lệ.' });
          if (trang_thai === 'tu-choi' && !(typeof ly_do === 'string' && ly_do.trim())) {
            return res.status(400).json({ error: 'Vui lòng nhập lý do từ chối.' });
          }

          const id = Number(req.params.id);
          const hs = HO_SO.find((h) => h.id === id && !h.da_xoa && h.can_bo === canBo);
          if (!hs) return res.status(404).json({ error: 'Không tìm thấy hồ sơ.' });   // không xem được thì không sửa được

          hs.trang_thai = trang_thai;
          res.json({ ok: true, trang_thai });
        });

        app.use((req, res) => res.status(404).json({ error: 'Endpoint không tồn tại.' }));
        app.listen(4000);
      `,
      giai_thich: 'Điều kiện phạm vi nằm **ngay trong** câu tìm (`h.can_bo === canBo`), giống dự án ghép điều kiện phạm vi vào câu SQL: hồ sơ ngoài phạm vi không bao giờ được lấy ra, nên không có nhánh nào lỡ trả 403 hay lộ tên người phụ trách. Kiểm `trang_thai` bằng allow-list trước khi đụng tới hồ sơ: lỗi ở thân yêu cầu không phụ thuộc hồ sơ nào nên không lộ gì. Bản mẫu: 410 xác nhận mã từng có, tin rác lộ chữ `rac`, 403 kèm tên cán bộ phụ trách, không có tiêu đề vẫn đi tới tận chỗ tìm hồ sơ, và nhận bất cứ chuỗi trạng thái nào.',
      goi_y: ['Tra cứu: một điều kiện `if (!hs || hs.da_xoa)` cho 404; `const hienThi = hs.trang_thai === \'rac\' ? \'moi\' : hs.trang_thai;`', 'Thứ tự ở route cán bộ: tiêu đề (401), rồi thân (400), rồi tìm hồ sơ (404).', 'Tìm hồ sơ kèm cả phạm vi: `HO_SO.find((h) => h.id === id && !h.da_xoa && h.can_bo === canBo)`.'],
      mau_yc: [
        { method: 'PATCH', url: '/api/can-bo/ho-so/2/trang-thai', body: { trang_thai: 'da-xong' }, headers: { 'x-can-bo': 'cb-1' }, ten: 'hồ sơ người khác' },
        { method: 'GET', url: '/api/tra-cuu/P2MZ8D', ten: 'tin rác' }
      ],
      kiem: [
        { yeu_cau: { method: 'GET', url: '/api/tra-cuu/abc234' }, trang_thai: 200, json_co: { ma: 'ABC234', trang_thai: 'dang-xu-ly' } },
        { yeu_cau: { method: 'GET', url: '/api/tra-cuu/T9KW3R' }, trang_thai: 404, json_co: { error: 'Không tìm thấy mã tra cứu.' }, bao: 'Mã đã xoá: như mã không có.' },
        { yeu_cau: { method: 'GET', url: '/api/tra-cuu/ZZZZZZ' }, trang_thai: 404, json_co: { error: 'Không tìm thấy mã tra cứu.' } },
        { yeu_cau: { method: 'GET', url: '/api/tra-cuu/P2MZ8D' }, trang_thai: 200, json_co: { trang_thai: 'moi' }, khong_co_chu: 'rac', bao: 'Tin rác bị chặn ngầm hiện như tin mới.' },
        { yeu_cau: { method: 'GET', url: '/api/tra-cuu/12' }, trang_thai: 400 },
        { yeu_cau: { method: 'PATCH', url: '/api/can-bo/ho-so/4/trang-thai', body: { trang_thai: 'da-xong' } }, trang_thai: 401, json_co: { error: 'Chưa đăng nhập.' } },
        { yeu_cau: { method: 'PATCH', url: '/api/can-bo/ho-so/1/trang-thai', body: { trang_thai: 'xong-roi' }, headers: { 'x-can-bo': 'cb-1' } }, trang_thai: 400, json_co: { error: 'Trạng thái không hợp lệ.' } },
        { yeu_cau: { method: 'PATCH', url: '/api/can-bo/ho-so/1/trang-thai', body: { trang_thai: 'tu-choi', ly_do: '   ' }, headers: { 'x-can-bo': 'cb-1' } }, trang_thai: 400, json_co: { error: 'Vui lòng nhập lý do từ chối.' } },
        { yeu_cau: { method: 'PATCH', url: '/api/can-bo/ho-so/2/trang-thai', body: { trang_thai: 'da-xong' }, headers: { 'x-can-bo': 'cb-1' } }, trang_thai: 404, json_co: { error: 'Không tìm thấy hồ sơ.' }, khong_co_chu: 'cb-2', bao: 'Hồ sơ người khác phụ trách: 404 như không có, không lộ ai phụ trách.' },
        { yeu_cau: { method: 'PATCH', url: '/api/can-bo/ho-so/99/trang-thai', body: { trang_thai: 'da-xong' }, headers: { 'x-can-bo': 'cb-1' } }, trang_thai: 404, json_co: { error: 'Không tìm thấy hồ sơ.' } },
        { yeu_cau: { method: 'PATCH', url: '/api/can-bo/ho-so/3/trang-thai', body: { trang_thai: 'da-xong' }, headers: { 'x-can-bo': 'cb-1' } }, trang_thai: 404, json_co: { error: 'Không tìm thấy hồ sơ.' } },
        { yeu_cau: { method: 'PATCH', url: '/api/can-bo/ho-so/1/trang-thai', body: { trang_thai: 'da-xong' }, headers: { 'x-can-bo': 'cb-1' } }, trang_thai: 200, json_co: { ok: true, trang_thai: 'da-xong' } },
        { yeu_cau: { method: 'GET', url: '/api/tra-cuu/ABC234' }, json_co: { trang_thai: 'da-xong' } },
        { yeu_cau: { method: 'GET', url: '/api/tra-cuu/HN4QX7' }, json_co: { trang_thai: 'moi' }, bao: 'Hồ sơ của người khác không bị đổi.' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'MDN: HTTP request methods', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Methods', loai: 'doc' },
      { ten: 'MDN: HTTP response status codes', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Status', loai: 'doc' },
      { ten: 'MDN: Idempotent', url: 'https://developer.mozilla.org/en-US/docs/Glossary/Idempotent', loai: 'doc' },
      { ten: 'MDN: Safe (HTTP methods)', url: 'https://developer.mozilla.org/en-US/docs/Glossary/Safe/HTTP', loai: 'doc' },
      { ten: 'YouTube: REST API và mã trạng thái HTTP (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=REST+API+m%C3%A3+tr%E1%BA%A1ng+th%C3%A1i+HTTP', loai: 'video' }
    ] }
  ]
};
