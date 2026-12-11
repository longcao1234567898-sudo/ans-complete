'use strict';
const { ma } = require('../../cong-cu');

const K1 = 'khoa-thu-bai-65-chi-de-hoc-9c2e7a41b5';
const KHOA64 = 'a1b2c3d4e5f60718'.repeat(4);

const CO_SAN_65 = ma`
  // ---- có sẵn, giữ nguyên ----
  const CAM = ['doi-secret-nay-trong-file-env', 'changeme', 'jwt-secret',
               'your-secret', 'my-secret', 'secretkey'];
  function loi(ma, chu) { const e = new Error(chu); e.ma = ma; return e; }
  // ---- hết phần có sẵn ----
`;

const THU_65T = ma`

  /* (bộ chấm dùng) */
  function maLoi(gt) {
    try { kiemKhoaKy(gt); return 'ok'; } catch (e) { return e.ma || 'khong-co-ma'; }
  }
`;

const THU_65T2 = ma`

  /* (bộ chấm dùng) */
  function chay(env) {
    try { return kiemKhoiDong(env); } catch (e) { return 'DUNG:' + (e.ma || '?'); }
  }
`;

const NEN_65U = ma`
  const express = require('express');

  // ---- có sẵn, giữ nguyên ----
  const KHO = [];                                   // đứng thay bảng submissions
  class EncryptionUnavailableError extends Error {
    constructor(lyDo) {
      super('Chức năng mã hoá danh tính chưa sẵn sàng: ' + lyDo);
      this.code = 'ENCRYPTION_UNAVAILABLE';
    }
  }
  function lyDoKhoa() {
    const hex = String(process.env.ENCRYPTION_KEY || '').trim();
    if (!hex) return 'chưa đặt ENCRYPTION_KEY';
    if (!/^[0-9a-fA-F]{64}$/.test(hex)) return 'ENCRYPTION_KEY sai định dạng';
    if (/^0+$/.test(hex)) return 'ENCRYPTION_KEY toàn số 0';
    return null;
  }
  /* Đứng thay encrypt() của lib/crypto.js: khoá không dùng được thì NÉM LỖI. */
  function maHoa(chuoi) {
    const lyDo = lyDoKhoa();
    if (lyDo) throw new EncryptionUnavailableError(lyDo);
    return 'enc:v1:' + String(chuoi).length + ':…';
  }
  /* Đứng thay câu INSERT: chậm một nhịp, và hỏng khi nội dung có [gay-loi-kho]. */
  async function luu(hang) {
    await new Promise((r) => setTimeout(r, 5));
    if (hang.noi_dung.includes('[gay-loi-kho]')) {
      throw new Error("ER_ACCESS_DENIED_ERROR: Access denied for user 'hopthu'@'198.51.100.7'");
    }
    KHO.push(hang);
    return KHO.length;
  }
  /* Đứng thay bộ đọc thân thật: tiêu đề x-gia-lap giả JSON hỏng hay gói quá lớn. */
  function docThan(req, res, next) {
    const g = req.get('x-gia-lap');
    if (g === 'json-hong') {
      return next(Object.assign(new SyntaxError('Unexpected token } in JSON at position 41'), { type: 'entity.parse.failed', status: 400 }));
    }
    if (g === 'qua-lon') {
      return next(Object.assign(new Error('request entity too large'), { type: 'entity.too.large', status: 413 }));
    }
    next();
  }
  async function kiemKho() { return true; }         // đứng thay SELECT 1
  const PHIEN_BAN = '2.4.0';
  // ---- hết phần có sẵn ----
`;

module.exports = {
  n: 65,
  muc_tieu: [
    'Hiểu vì sao một dòng `process.env.X || \'giá-trị-tạm\'` có thể mở cửa quản trị cho bất kỳ ai, và viết được bước kiểm khoá làm máy chủ **dừng** thay vì chạy yếu',
    'Phân biệt ba mức phản ứng khi thiếu cấu hình mà dự án dùng: không khởi động, chạy nhưng từ chối một tính năng, ném lỗi lúc cần dùng',
    'Viết được bộ xử lý lỗi cuối chuỗi: người ngoài chỉ thấy câu chung, người vận hành thấy chẩn đoán trong nhật ký; bắt được lỗi của hàm `async` ở Express 4',
    'Biết điều gì không bao giờ được ghi vào nhật ký, và vì sao `/api/health` chỉ trả hai khoá'
  ],
  hoc: [
    { k: 'p', t: 'Có hai loại hỏng. Một yêu cầu hỏng (kho dữ liệu chập chờn, gói JSON méo): chuyện thường ngày, phải trả lời đàng hoàng mà không kể chuyện nội bộ. Và **cả máy chủ** thiếu thứ gì đó (quên đặt khoá, gõ nhầm biến): chuyện hiếm, nhưng nếu máy chủ vẫn chạy như không có gì thì có thể chạy sai **hàng tháng** mà không ai biết. Chú thích trong `lib/crypto.js` gói lại bằng một câu: “Hỏng âm thầm nguy hiểm hơn hỏng ồn ào.”' },
    { k: 'luat', t: '“Fail-safe, không fail-open.” (CLAUDE.md, luật 1). Thiếu cấu hình → từ chối phục vụ, không âm thầm chạy chế độ yếu.' },

    { k: 'h', t: 'Câu chuyện một dấu ||' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/token.js — chú thích kể lại dòng cũ:
      //   const JWT_SECRET = process.env.JWT_SECRET || 'doi-secret-nay-trong-file-env';
      //
      // "Giá trị dự phòng đó nằm trong mã nguồn, mà kho mã nguồn lại để công khai.
      //  Nếu máy chủ chạy mà quên đặt biến JWT_SECRET, hệ thống vẫn khởi động bình
      //  thường — nhưng bất kỳ ai đọc được mã nguồn đều tự ký được một token hợp lệ
      //  với role 'admin' và vào thẳng trang quản trị."

      export const JWT_SECRET = (() => {
        const s = (process.env.JWT_SECRET || '').trim();
        if (!s) throw new Error('THIẾU JWT_SECRET. ...');
        if (s.length < 32) throw new Error(\`JWT_SECRET quá ngắn (\${s.length} ký tự), cần tối thiểu 32. ...\`);

        const CAM = ['doi-secret-nay-trong-file-env', 'changeme', 'jwt-secret',
                     'your-secret', 'my-secret', 'secretkey'];
        const trung = CAM.find((c) => s.toLowerCase().includes(c));
        if (trung) throw new Error(\`JWT_SECRET chứa chuỗi mặc định "\${trung}" ...\`);

        const soKyTuKhacNhau = new Set(s).size;
        if (soKyTuKhacNhau < 8) throw new Error(\`JWT_SECRET chỉ có \${soKyTuKhacNhau} ký tự khác nhau ...\`);
        return s;
      })();
    ` },
    { k: 'ds', t: [
      'Hàm tự gọi `(() => { … })()` chạy **một lần lúc nạp tệp**. Khoá hỏng thì lỗi nổ ngay ở `import`, trước khi mở cổng: máy chủ không có lấy một giây chạy với khoá yếu.',
      'Ngắn hơn 32 ký tự: dò được bằng máy tính thường. (Ngưỡng lúc viết bài; đọc lại trong tệp.)',
      'Danh sách chuỗi cấm so bằng **“có chứa”**, không so khớp chính xác: không thì `changeme2026` lọt.',
      '“Có chứa” chỉ chặn được thứ đã biết trước. `aaaa…a` đủ 64 ký tự vẫn qua, nên thêm một phép đo thô: đếm số ký tự **khác nhau**. Chuỗi ngẫu nhiên thật luôn có nhiều; chuỗi gõ tay thì ít.',
      'Sinh khoá đúng cách (chú thích trong tệp chỉ): `node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"`. Khoá thật nằm trong biến môi trường của máy chủ, không bao giờ trong kho mã, không bao giờ trong biến `VITE_*` (luật 4).'
    ] },

    { k: 'h', t: 'Ba mức phản ứng' },
    { k: 'p', t: 'Không phải thiếu gì cũng dừng cả máy chủ. Dự án chọn mức phản ứng theo **hậu quả** của việc chạy tiếp. Bảng dưới là lúc viết bài; tự đọc lại mã trước khi tin.' },
    { k: 'bang', dau: ['Thiếu hoặc sai', 'Máy chủ làm gì', 'Vì sao chọn mức đó'], dong: [
      ['`JWT_SECRET`', 'Không khởi động (ném lỗi lúc nạp `lib/token.js`)', 'Chạy tiếp là ai cũng tự ký được vé quản trị'],
      ['`TURNSTILE_SECRET_KEY`', 'Máy thật không khởi động. Chỉ máy khai **đúng** `NODE_ENV=development` được chạy, kèm cảnh báo đỏ', 'Turnstile là lớp thay cho việc khoá tài khoản khi sai mật khẩu ([[63]]); tắt lặng lẽ là máy dò mật khẩu chạy không giới hạn'],
      ['`HOST` giá trị lạ', 'Không khởi động', 'Gõ nhầm có thể làm cổng mở ra ngoài, lách lớp chặn theo IP ([[60]])'],
      ['`ENCRYPTION_KEY`', 'Vẫn chạy, in cảnh báo đỏ lúc khởi động; **từ chối** mọi tin có danh tính bằng 503; tin ẩn danh vẫn nhận', 'Không lưu danh tính chữ trần, mà cũng không cắt kênh tố giác ẩn danh'],
      ['`HASH_PEPPER`', 'Ném lỗi ở **lần băm đầu tiên** (đọc lười, không đọc lúc nạp tệp)', 'Không bao giờ băm số điện thoại bằng một khoá rỗng hay yếu ([[76]])']
    ] },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/turnstile.js (rút gọn)
      /* Allow-list ĐÚNG MỘT giá trị, so khớp chính xác: chỉ máy khai rõ "development"
         mới được chạy không khoá. Không đặt (Render không tự đặt NODE_ENV),
         "production", "Production", "test", "Development"... đều tính là máy thật. */
      function choPhepThieuKhoa(env = process.env) {
        return String(env.NODE_ENV ?? '').trim() === 'development';
      }

      export function kiemKhoaTurnstileKhiKhoiDong(env = process.env) {
        if (String(env.TURNSTILE_SECRET_KEY ?? '').trim()) return null;
        if (choPhepThieuKhoa(env)) return '🔴 CHỐNG MÁY TỰ ĐỘNG ĐANG TẮT (NODE_ENV=development) ...';
        throw new Error('THIẾU TURNSTILE_SECRET_KEY. Máy chủ không khởi động ...');
      }

      // server/src/index.js: kiểm ĐẦU TIÊN trong start(), trước khi nghe cổng
      const dungKhiLoiKhoiDong = (e) => { console.error(e?.stack || e); process.exit(1); };
      if (process.env.NODE_ENV !== 'test') start().catch(dungKhiLoiKhoiDong);
    ` },
    { k: 'ds', t: [
      '**Đừng dựa vào “khác production”.** Nhà cung cấp máy chủ của dự án không tự đặt `NODE_ENV`; viết `if (env.NODE_ENV === \'production\') chặn()` thì máy thật (không đặt gì) rơi vào nhánh lỏng. Allow-list (luật 5): liệt kê **cái được nới**, mọi thứ khác là chặt.',
      'Khoảng trắng, rỗng, `undefined` đều tính là thiếu: `String(x ?? \'\').trim()`.',
      '`process.exit(1)` viết tường minh: chú thích giải thích rằng với cờ `--unhandled-rejections=warn`, một lời hứa bị từ chối chỉ in cảnh báo, tiến trình **sống mà không phục vụ**, không ai biết vì sao. Dừng hẳn với mã 1 thì trình quản lý dịch vụ thấy và báo.',
      'Lớp sau vẫn tự kiểm: `verifyTurnstile` mà thấy thiếu khoá ở máy không phải development thì **từ chối**, phòng khi có lối khởi động nào đó bỏ qua bước kiểm đầu.'
    ] },

    { k: 'h', t: 'Lỗi lúc chạy: người ngoài thấy gì, người vận hành thấy gì' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/middleware/errorHandler.js
      /** Bắt mọi lỗi chưa xử lý, trả về JSON thống nhất, giấu chi tiết nhạy cảm */
      export function errorHandler(err, _req, res, _next) {
        console.error('Lỗi không xử lý:', err.message);
        if (err.message?.includes('CORS')) return res.status(403).json({ error: 'Truy cập bị chặn (CORS).' });
        res.status(500).json({ error: 'Lỗi máy chủ. Vui lòng thử lại sau.' });
      }

      // server/src/nen-tang.js (rút gọn): đứng NGAY SAU bộ đọc thân, trước errorHandler
      app.use((err, _req, res, next) => {
        /* JSON hỏng là lỗi của YÊU CẦU: trả 400, không để rơi vào errorHandler chung thành 500 */
        if (err && err.type === 'entity.parse.failed') {
          return res.status(400).json({ error: 'Dữ liệu gửi lên không đúng định dạng.' });
        }
        if (err && (err.type === 'entity.too.large' || err.status === 413)) {
          return res.status(413).json({ error: 'Tệp đính kèm quá lớn nên không gửi được. ...' });
        }
        return next(err);
      });
    ` },
    { k: 'ds', t: [
      'Hàm có **bốn** tham số `(err, req, res, next)` là bộ xử lý lỗi; Express chỉ gọi nó khi có lỗi. Đặt **sau** mọi route.',
      'Câu trả lời ra ngoài là câu **chung**. Câu lỗi thật (`err.message`), ngăn xếp gọi hàm (`err.stack`), tên bảng, tên người dùng của kho, địa chỉ máy kho: chỉ ở nhật ký.',
      'Lỗi do **yêu cầu** (JSON méo, gói quá lớn) trả 4xx. Để chúng thành 500 thì bảng giám sát báo “máy chủ hỏng” oan, và lỗi thật bị chìm giữa tiếng ồn.',
      'Trong `routes/tracking.js`, chỗ bắt lỗi ghi **chẩn đoán cụ thể** vào nhật ký (thiếu bảng nào, thiếu cột nào) để quản trị viên biết sửa gì, còn người gọi chỉ nhận “Chưa xử lý được yêu cầu…”. Chi tiết chỉ gắn vào câu trả lời khi máy khai **đúng** `development` hoặc `test`: lại là allow-list, không dựa vào “khác production”.'
    ] },
    { k: 'canh', t: 'Express 4 **không** chuyển lỗi của hàm `async` tới bộ xử lý lỗi. Một `await` ném lỗi mà không có `try/catch` thì yêu cầu **treo** tới khi trình duyệt bỏ cuộc, và Node in cảnh báo “unhandled rejection”. Express 5 thì có chuyển. Dự án đang ở bản nào? `grep \'"express"\' server/package.json` (lúc viết bài là `^4.19.2`). Vì vậy route của dự án tự bọc `try { … } catch (err) { … }`; đếm thử: `grep -rn "catch (err)" server/src/routes | wc -l`.' },

    { k: 'h', t: '/api/health: allow-list hai khoá' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/nen-tang.js
      /* Ai cũng gọi được đường này, nên nó chỉ trả lời hai câu: tiến trình sống và kho dữ liệu sống.
         Trước đây trả thêm phiên bản, tên máy chủ, AI, và MÃ HOÁ DANH TÍNH BẬT CHƯA — kẻ tấn công
         nhìn là biết máy nào cấu hình yếu, bản nào chưa vá. Thân trả lời là allow-list hai khoá
         (luật 5): thêm khoá mới vào đây là đưa nó ra Internet. */
      export function xuLyHealth(kho = pool) {
        const kiemKho = taoKiemKho(kho);
        return async (_req, res) => {
          const db = await kiemKho();
          res.json({ ok: db, db });
        };
      }
    ` },
    { k: 'p', t: 'Chi tiết (phiên bản, mã hoá bật chưa) vẫn cần cho người vận hành, nên chuyển vào **nhật ký lúc khởi động** (`inTrangThaiKhoiDong`): chỉ ai quản trị máy chủ mới đọc được. Thông tin không mất, chỉ đổi **người được đọc**.' },

    { k: 'h', t: 'Nhật ký: ghi gì, không ghi gì' },
    { k: 'bang', dau: ['Nên ghi', 'Không bao giờ ghi'], dong: [
      ['Loại lỗi, câu lỗi, chẩn đoán (thiếu bảng nào, cột nào)', 'Mật khẩu, vé đăng nhập, mã PIN, mã OTP, khoá'],
      ['Đường dẫn, mã trạng thái, thời điểm', 'Họ tên, số điện thoại, địa chỉ của người gửi'],
      ['Lý do từ chối (“ENCRYPTION_KEY sai định dạng”)', 'Nội dung tin, nguyên thân yêu cầu `req.body`'],
      ['Mã hồ sơ, mã cán bộ', 'IP trần của người dân (nếu cần thì băm, [[76]])']
    ] },
    { k: 'p', t: 'Nhật ký đi qua nhiều tay hơn kho dữ liệu: bảng điều khiển của nhà cung cấp máy chủ, tệp sao lưu, ảnh chụp màn hình gửi nhờ người sửa lỗi. Một dòng `console.log(req.body)` để gỡ lỗi rồi quên xoá là danh tính người tố giác nằm ở nơi không ai mã hoá. Nhật ký thao tác của cán bộ (ai xem hồ sơ nào, lúc nào) là chuyện khác, có bảng riêng và luật riêng: [[84]].' },
    { k: 'du-an', t: 'CLAUDE.md luật 1 tóm tắt: “`JWT_SECRET`/`ENCRYPTION_KEY`/`HASH_PEPPER` thiếu là server không khởi động”. Đọc mã để biết **chính xác** từng khoá phản ứng lúc nào: `grep -n "throw new Error" server/src/lib/token.js`, `grep -n "keyProblem\\|getPepper" server/src/lib/crypto.js`, `grep -n "HASH_PEPPER" server/tests/*.js | head`. So với bảng “Ba mức phản ứng” ở trên. Tóm tắt là để nhớ; mã mới là thứ chạy.' }
  ],
  lam: [
    { k: 'thu', id: '65t', loai: 'js',
      de: 'Viết `kiemKhoaKy(gt)` như `lib/token.js`: cắt khoảng trắng hai đầu (`null`, `undefined` coi như rỗng), rồi kiểm **theo thứ tự**: rỗng → ném lỗi mã `THIEU`; dưới 32 ký tự → `NGAN`; **có chứa** (không phân biệt hoa thường) một chuỗi trong `CAM` → `MAC_DINH`; ít hơn 8 ký tự khác nhau → `DE_DOAN`; còn lại trả về chuỗi đã cắt. Ném lỗi bằng `throw loi(\'THIEU\', \'…câu báo…\')` (hàm `loi` có sẵn gắn mã vào `e.ma`). Không bao giờ trả một giá trị dự phòng.',
      mau: CO_SAN_65 + '\n' + ma`
        function kiemKhoaKy(gt) {
          const s = (gt || 'doi-secret-nay-trong-file-env').trim();
          if (s === 'changeme') throw loi('MAC_DINH', 'Khoá mặc định.');
          return s;
        }
      ` + THU_65T,
      giai: CO_SAN_65 + '\n' + ma`
        function kiemKhoaKy(gt) {
          const s = String(gt ?? '').trim();
          if (!s) throw loi('THIEU', 'THIẾU JWT_SECRET: máy chủ không khởi động.');
          if (s.length < 32) throw loi('NGAN', \`JWT_SECRET quá ngắn (\${s.length} ký tự), cần tối thiểu 32.\`);
          const thap = s.toLowerCase();
          const trung = CAM.find((c) => thap.includes(c));
          if (trung) throw loi('MAC_DINH', \`JWT_SECRET chứa chuỗi mặc định "\${trung}".\`);
          const khacNhau = new Set(s).size;
          if (khacNhau < 8) throw loi('DE_DOAN', \`JWT_SECRET chỉ có \${khacNhau} ký tự khác nhau.\`);
          return s;
        }
      ` + THU_65T,
      giai_thich: 'Bản mẫu là đúng dòng cũ của dự án, viết lại dưới dạng hàm: thiếu khoá thì “cứu” bằng một chuỗi nằm công khai trong mã. Máy chủ vẫn chạy, không báo gì, và ai đọc mã cũng ký được vé. Nó còn so `=== \'changeme\'` (chính xác) nên `ChangeMe-2026-…` lọt. Bản đúng **không có nhánh nào trả về khi khoá xấu**: hoặc khoá tốt, hoặc dừng.',
      goi_y: ['`String(gt ?? \'\').trim()` xử lý cả `null`, `undefined`.', 'Có chứa, không phân biệt hoa thường: `CAM.find((c) => s.toLowerCase().includes(c))`.', 'Số ký tự khác nhau: `new Set(s).size`.'],
      kiem: [
        { goi: 'kiemKhoaKy', vao: ['  ' + K1 + '\n'], ra: K1 },
        { goi: 'kiemKhoaKy', vao: [KHOA64], ra: KHOA64 },
        { goi: 'maLoi', vao: [undefined], ra: 'THIEU', bao: 'Thiếu khoá: dừng, không dùng giá trị dự phòng.' },
        { goi: 'maLoi', vao: ['   '], ra: 'THIEU' },
        { goi: 'maLoi', vao: ['ngan-qua-7f3a'], ra: 'NGAN' },
        { goi: 'maLoi', vao: ['changeme'], ra: 'NGAN', bao: 'Kiểm độ dài trước chuỗi cấm.' },
        { goi: 'maLoi', vao: ['prod-ChangeMe-2026-hop-thu-an-ninh-so'], ra: 'MAC_DINH', bao: 'So bằng “có chứa”, không phân biệt hoa thường.' },
        { goi: 'maLoi', vao: ['doi-secret-nay-trong-file-env-them-vai-ky-tu'], ra: 'MAC_DINH' },
        { goi: 'maLoi', vao: ['a'.repeat(64)], ra: 'DE_DOAN', bao: 'Đủ dài nhưng chỉ một ký tự.' },
        { goi: 'maLoi', vao: ['ab12'.repeat(16)], ra: 'DE_DOAN' },
        { goi: 'maLoi', vao: [K1], ra: 'ok' },
        { nem: 'kiemKhoaKy', vao: [''] }
      ] },
    { k: 'thu', id: '65t2', loai: 'js',
      de: 'Viết `kiemKhoiDong(env)` gom ba mức phản ứng, kiểm **theo thứ tự**: (1) `TURNSTILE_SECRET_KEY` rỗng hay toàn khoảng trắng: nếu `NODE_ENV` (cắt khoảng trắng) đúng bằng `\'development\'` thì thêm cảnh báo `\'TURNSTILE_TAT\'`, không thì ném lỗi mã `THIEU_TURNSTILE`. (2) `HOST`: chưa đặt hoặc `\'\'` thì bỏ qua; `\'localhost\'` hoặc một IPv4 hợp lệ (mỗi phần 0–255) thì được; còn lại ném lỗi mã `HOST_SAI`. (3) `ENCRYPTION_KEY` (cắt khoảng trắng) không phải đúng 64 ký tự hex, hoặc toàn số 0: thêm cảnh báo `\'MA_HOA_TAT\'` (máy chủ vẫn chạy, từ chối tin có danh tính). Trả về mảng cảnh báo. Ném lỗi bằng `loi(ma, chu)` có sẵn.',
      mau: CO_SAN_65 + '\n' + ma`
        function kiemKhoiDong(env) {
          const canhBao = [];
          if (!env.TURNSTILE_SECRET_KEY) {
            if (env.NODE_ENV === 'production') throw loi('THIEU_TURNSTILE', 'Thiếu khoá Turnstile.');
            canhBao.push('TURNSTILE_TAT');
          }
          if (!env.ENCRYPTION_KEY) canhBao.push('MA_HOA_TAT');
          return canhBao;
        }
      ` + THU_65T2,
      giai: CO_SAN_65 + '\n' + ma`
        const DANG_IPV4 = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;

        function kiemKhoiDong(env) {
          const canhBao = [];

          if (!String(env.TURNSTILE_SECRET_KEY ?? '').trim()) {
            if (String(env.NODE_ENV ?? '').trim() !== 'development') {
              throw loi('THIEU_TURNSTILE', 'THIẾU TURNSTILE_SECRET_KEY: máy chủ không khởi động.');
            }
            canhBao.push('TURNSTILE_TAT');
          }

          const h = env.HOST ?? '';
          if (h !== '' && h !== 'localhost' && !DANG_IPV4.test(h)) {
            throw loi('HOST_SAI', \`HOST="\${h}" không hợp lệ.\`);
          }

          const hex = String(env.ENCRYPTION_KEY ?? '').trim();
          if (!/^[0-9a-fA-F]{64}$/.test(hex) || /^0+$/.test(hex)) canhBao.push('MA_HOA_TAT');

          return canhBao;
        }
      ` + THU_65T2,
      giai_thich: 'Bản mẫu là deny-list: chỉ chặn khi `NODE_ENV` đúng bằng `production`. Máy thật không đặt biến này (hay đặt `Production`, `test`) thì chạy không có lớp chống máy dò. Nó còn coi chuỗi toàn khoảng trắng là “có khoá”, nhận khoá mã hoá 63 ký tự hay toàn số 0, và bỏ qua `HOST` gõ nhầm. Bản đúng chỉ nới cho **một** giá trị viết đúng từng chữ.',
      goi_y: ['Thiếu: `!String(env.X ?? \'\').trim()`.', 'IPv4 từng phần 0–255: `(25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)` lặp bốn lần, nối bằng `\\.`.', 'Khoá 64 hex: `/^[0-9a-fA-F]{64}$/`; toàn số 0: `/^0+$/`.'],
      kiem: [
        { goi: 'chay', vao: [{ NODE_ENV: 'production', TURNSTILE_SECRET_KEY: '0x4AAA-khoa-gia', ENCRYPTION_KEY: KHOA64, HOST: '127.0.0.1' }], ra: [] },
        { goi: 'chay', vao: [{}], ra: 'DUNG:THIEU_TURNSTILE', bao: 'Không đặt NODE_ENV là máy thật.' },
        { goi: 'chay', vao: [{ NODE_ENV: 'development' }], ra: ['TURNSTILE_TAT', 'MA_HOA_TAT'] },
        { goi: 'chay', vao: [{ NODE_ENV: 'Development' }], ra: 'DUNG:THIEU_TURNSTILE', bao: 'Chỉ nới cho đúng một giá trị viết đúng từng chữ.' },
        { goi: 'chay', vao: [{ NODE_ENV: 'test', TURNSTILE_SECRET_KEY: '   ' }], ra: 'DUNG:THIEU_TURNSTILE' },
        { goi: 'chay', vao: [{ NODE_ENV: 'development', TURNSTILE_SECRET_KEY: 'x', ENCRYPTION_KEY: '0'.repeat(64) }], ra: ['MA_HOA_TAT'], bao: 'Khoá toàn số 0 coi như không có.' },
        { goi: 'chay', vao: [{ TURNSTILE_SECRET_KEY: 'x', ENCRYPTION_KEY: KHOA64.slice(1) }], ra: ['MA_HOA_TAT'] },
        { goi: 'chay', vao: [{ TURNSTILE_SECRET_KEY: 'x', ENCRYPTION_KEY: KHOA64.toUpperCase() }], ra: [] },
        { goi: 'chay', vao: [{ TURNSTILE_SECRET_KEY: 'x', ENCRYPTION_KEY: KHOA64, HOST: 'may-chu.example.com' }], ra: 'DUNG:HOST_SAI' },
        { goi: 'chay', vao: [{ TURNSTILE_SECRET_KEY: 'x', ENCRYPTION_KEY: KHOA64, HOST: '127.0.0.256' }], ra: 'DUNG:HOST_SAI' },
        { goi: 'chay', vao: [{ TURNSTILE_SECRET_KEY: 'x', ENCRYPTION_KEY: KHOA64, HOST: 'localhost' }], ra: [] },
        { goi: 'chay', vao: [{ NODE_ENV: 'production', HOST: 'abc' }], ra: 'DUNG:THIEU_TURNSTILE', bao: 'Kiểm Turnstile đầu tiên.' }
      ] },
    { k: 'may', tieu: 'Xem máy chủ từ chối khởi động', buoc: [
      'Trong thư mục `server` của dự án (đã `npm install`), chạy: `JWT_SECRET= node -e "import(\'./src/lib/token.js\').catch((e) => console.log(e.message.split(\'\\n\')[0]))"`. Dòng in ra là câu đầu của thông báo lỗi khi thiếu khoá.',
      'Thử `JWT_SECRET=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa` (36 chữ a) với cùng lệnh. Kiểm nào bắt được nó?',
      'Chạy bộ test về pepper: `node --test tests/hash-identifier.test.js`. Đọc tên các test: pepper được kiểm lúc nào?',
      'Không dùng khoá thật của máy chủ nào cho những lần thử này.'
    ] }
  ],
  kiem: [
    { id: '65a', hoi: 'Dòng cũ `const JWT_SECRET = process.env.JWT_SECRET || \'doi-secret-…\'` nguy hiểm ở đâu?', chon: ['Chạy chậm', 'Quên đặt biến thì máy chủ vẫn chạy, và ai đọc mã nguồn công khai cũng tự ký được vé quản trị', 'Không chạy được trên Windows', 'Không nguy hiểm, chỉ xấu'], dung: 1, giai: 'Giá trị dự phòng nằm công khai trong mã.' },
    { id: '65b', hoi: 'Vì sao danh sách chuỗi cấm so bằng “có chứa” thay vì so khớp chính xác?', chon: ['Cho nhanh', 'Vì JavaScript không so chính xác được', 'Để báo lỗi đẹp hơn', 'So chính xác thì chỉ cần thêm vài ký tự vào cuối là lọt'], dung: 3, giai: '`changeme2026` không bằng `changeme` nhưng có chứa nó.' },
    { id: '65c', hoi: 'Khoá `aaaa…a` dài 64 ký tự bị chặn bởi kiểm nào?', chon: ['Đếm số ký tự khác nhau: quá ít thì quá dễ đoán', 'Độ dài', 'Danh sách chuỗi cấm', 'Không bị chặn'], dung: 0, giai: 'Danh sách cấm chỉ chặn thứ đã biết trước.' },
    { id: '65d', hoi: 'Máy thật chưa đặt `NODE_ENV`, thiếu `TURNSTILE_SECRET_KEY`. Chuyện gì xảy ra?', chon: ['Chạy bình thường, bỏ qua xác minh', 'Chạy, in cảnh báo', 'Không khởi động: chỉ `development` viết đúng từng chữ mới được chạy thiếu khoá', 'Tự tạo khoá tạm'], dung: 2, giai: 'Allow-list đúng một giá trị.' },
    { id: '65e', hoi: 'Lúc viết bài, thiếu `ENCRYPTION_KEY` thì máy chủ làm gì?', chon: ['Vẫn chạy, in cảnh báo đỏ, từ chối tin có danh tính bằng 503; tin ẩn danh vẫn nhận', 'Lưu tên chữ trần rồi mã hoá sau', 'Không khởi động', 'Bỏ qua trường họ tên'], dung: 0, giai: 'Không lưu danh tính chữ trần, không cắt kênh ẩn danh.' },
    { id: '65f', hoi: 'Vì sao `/api/health` chỉ trả `{ ok, db }`?', chon: ['Cho gói nhỏ', 'Vì Render bắt buộc', 'Vì giao diện chỉ đọc hai khoá', 'Ai cũng gọi được: phiên bản và trạng thái mã hoá cho kẻ tấn công biết máy nào cấu hình yếu, bản nào chưa vá'], dung: 3, giai: 'Chi tiết chuyển vào nhật ký khởi động.' },
    { id: '65g', hoi: 'Vì sao JSON hỏng trả 400 chứ không để thành 500?', chon: ['Vì 400 ngắn hơn', 'Đó là lỗi của yêu cầu; để thành 500 thì giám sát báo máy chủ hỏng oan, lỗi thật bị chìm', 'Vì trình duyệt không hiểu 500', 'Không quan trọng'], dung: 1, giai: 'Mã trạng thái là để phân loại lỗi đúng ([[58]]).' },
    { id: '65h', hoi: 'Express 4, một route `async` có `await` ném lỗi mà không có `try/catch`. Người gọi thấy gì?', chon: ['Mã 500 từ errorHandler', 'Mã 404', 'Yêu cầu treo tới khi bỏ cuộc: Express 4 không chuyển lỗi của lời hứa tới bộ xử lý lỗi', 'Mã 200'], dung: 2, giai: 'Express 5 thì có chuyển.' }
  ],
  them: [
    { k: 'thu', id: '65u', loai: 'express', cao: true,
      env: { ENCRYPTION_KEY: '0'.repeat(64) },
      de: 'Máy chủ này chạy với `ENCRYPTION_KEY` toàn số 0 (bị coi như không có). Dựng: `app.use(docThan)` đầu tiên. (1) `GET /api/health` → chỉ `{ ok, db }` lấy từ `await kiemKho()`, không phiên bản, không trạng thái mã hoá. (2) `POST /api/y-kien` với `{ noi_dung, ho_ten? }`: `noi_dung` không phải chuỗi khác rỗng → 400 `{ error: \'Thiếu nội dung.\' }`. Có `ho_ten` khác rỗng thì gọi `maHoa` **trước khi** lưu; lỗi có `code === \'ENCRYPTION_UNAVAILABLE\'` → ghi `console.error(\'TỪ CHỐI nhận ý kiến có danh tính —\', e.message)`, trả **503** `{ error: \'Hệ thống tạm thời không tiếp nhận ý kiến có thông tin liên hệ. Bà con có thể gửi ẩn danh hoặc gọi 113 nếu khẩn cấp.\', code: \'ENCRYPTION_UNAVAILABLE\' }`, **không lưu gì**. Lưu `{ noi_dung, ho_ten_ma }` bằng `await luu(…)`, trả 201 `{ ok: true, so }`. Lỗi khác (kể cả của `luu`): ghi `console.error(\'Lỗi lưu ý kiến:\', e.message)`, trả 500 `{ error: \'Lỗi máy chủ. Vui lòng thử lại sau.\' }`. (3) `GET /api/dem` → `{ so_tin: KHO.length }`. (4) Đuôi 404 `{ error: \'Endpoint không tồn tại.\' }`. (5) Bộ xử lý lỗi bốn tham số: `type` là `entity.parse.failed` → 400 `{ error: \'Dữ liệu gửi lên không đúng định dạng.\' }`; `entity.too.large` → 413 `{ error: \'Gói dữ liệu quá lớn.\' }`; còn lại ghi `console.error(\'Lỗi không xử lý:\', err.message)`, trả 500 câu chung như trên. Không câu trả lời nào được chứa `err.message`.',
      mau: NEN_65U + '\n' + ma`
        const app = express();
        app.use(express.json());
        app.use(docThan);

        app.get('/api/health', async (req, res) => {
          const db = await kiemKho();
          res.json({ ok: db, db, phien_ban: PHIEN_BAN, ma_hoa: !lyDoKhoa() });
        });

        app.post('/api/y-kien', async (req, res) => {
          const { noi_dung, ho_ten } = req.body || {};
          if (!noi_dung) return res.status(400).json({ error: 'Thiếu nội dung.' });
          let ho_ten_ma = ho_ten;
          try { if (ho_ten) ho_ten_ma = maHoa(ho_ten); } catch (e) { console.warn('Không mã hoá được, lưu tạm chữ trần'); }
          const so = await luu({ noi_dung, ho_ten_ma });
          res.status(201).json({ ok: true, so });
        });

        app.get('/api/dem', (req, res) => res.json({ so_tin: KHO.length }));

        app.use((err, req, res, next) => {
          res.status(err.status || 500).json({ error: err.message, stack: err.stack });
        });

        app.listen(4000);
      `,
      giai: NEN_65U + '\n' + ma`
        const app = express();
        app.use(express.json());
        app.use(docThan);

        const LOI_500 = { error: 'Lỗi máy chủ. Vui lòng thử lại sau.' };
        const LOI_503 = {
          error: 'Hệ thống tạm thời không tiếp nhận ý kiến có thông tin liên hệ. Bà con có thể gửi ẩn danh hoặc gọi 113 nếu khẩn cấp.',
          code: 'ENCRYPTION_UNAVAILABLE',
        };

        app.get('/api/health', async (req, res) => {
          const db = await kiemKho();
          res.json({ ok: db, db });                     // allow-list hai khoá
        });

        app.post('/api/y-kien', async (req, res) => {
          const { noi_dung, ho_ten } = req.body ?? {};
          if (typeof noi_dung !== 'string' || !noi_dung.trim()) {
            return res.status(400).json({ error: 'Thiếu nội dung.' });
          }
          try {
            const coTen = typeof ho_ten === 'string' && ho_ten.trim() !== '';
            const ho_ten_ma = coTen ? maHoa(ho_ten.trim()) : null;   // mã hoá TRƯỚC khi lưu
            const so = await luu({ noi_dung, ho_ten_ma });
            res.status(201).json({ ok: true, so });
          } catch (e) {
            if (e.code === 'ENCRYPTION_UNAVAILABLE') {
              console.error('TỪ CHỐI nhận ý kiến có danh tính —', e.message);
              return res.status(503).json(LOI_503);
            }
            console.error('Lỗi lưu ý kiến:', e.message);  // chẩn đoán ở nhật ký
            res.status(500).json(LOI_500);                // người ngoài: câu chung
          }
        });

        app.get('/api/dem', (req, res) => res.json({ so_tin: KHO.length }));

        app.use((req, res) => res.status(404).json({ error: 'Endpoint không tồn tại.' }));

        app.use((err, req, res, next) => {
          if (err.type === 'entity.parse.failed') {
            return res.status(400).json({ error: 'Dữ liệu gửi lên không đúng định dạng.' });
          }
          if (err.type === 'entity.too.large') {
            return res.status(413).json({ error: 'Gói dữ liệu quá lớn.' });
          }
          console.error('Lỗi không xử lý:', err.message);
          res.status(500).json(LOI_500);
        });

        app.listen(4000);
      `,
      giai_thich: 'Bản mẫu là “để hệ thống không chết”: mã hoá hỏng thì lưu chữ trần, trả 201 như mọi thứ ổn. Đúng loại hỏng âm thầm mà `lib/crypto.js` kể lại. Lỗi của `luu` sau `await` không ai bắt nên yêu cầu treo (Express 4). Bộ xử lý lỗi gửi thẳng `err.message` và `err.stack` ra ngoài, và `/api/health` khai phiên bản cùng việc mã hoá đang tắt. Bản đúng: mã hoá **trước** khi lưu nên từ chối thì không có gì nằm lại; lỗi nào cũng có câu trả lời; chẩn đoán vào nhật ký, câu chung ra ngoài.',
      goi_y: ['Bọc phần sau bước kiểm `noi_dung` trong `try { … } catch (e) { … }`: đó là chỗ bắt lỗi của `await luu(…)`.', 'Gọi `maHoa(ho_ten)` trước `await luu(…)`: ném lỗi ở đó thì `luu` không bao giờ chạy.', 'Bộ xử lý lỗi phải có đủ bốn tham số `(err, req, res, next)`, đặt sau đuôi 404.'],
      mau_yc: [
        { method: 'GET', url: '/api/health', ten: 'sức khoẻ' },
        { method: 'POST', url: '/api/y-kien', body: { noi_dung: 'Có người bán hàng cấm ở chợ', ho_ten: 'Nguyễn Văn Ba' }, ten: 'gửi có tên' },
        { method: 'POST', url: '/api/y-kien', body: { noi_dung: 'Thử [gay-loi-kho]' }, ten: 'kho hỏng' },
        { method: 'POST', url: '/api/y-kien', body: { noi_dung: 'x' }, headers: { 'x-gia-lap': 'json-hong' }, ten: 'JSON hỏng' }
      ],
      kiem: [
        { yeu_cau: { method: 'GET', url: '/api/health' }, trang_thai: 200, json_co: { ok: true, db: true }, khong_co_chu: '2.4.0', bao: 'Không khai phiên bản ra Internet.' },
        { yeu_cau: { method: 'GET', url: '/api/health' }, trang_thai: 200, khong_co_chu: 'ma_hoa', bao: 'Không khai mã hoá đang tắt.' },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { noi_dung: 'Đèn đường hẻm 12 hỏng' } }, trang_thai: 201, json_co: { ok: true, so: 1 } },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { noi_dung: 'Có người bán hàng cấm ở chợ', ho_ten: 'Nguyễn Văn Ba' } }, trang_thai: 503, json_co: { code: 'ENCRYPTION_UNAVAILABLE' }, khong_co_chu: 'ENCRYPTION_KEY', bao: 'Từ chối, và lý do kỹ thuật không ra ngoài.' },
        { yeu_cau: { method: 'GET', url: '/api/dem' }, trang_thai: 200, json_co: { so_tin: 1 }, bao: 'Tin có tên bị từ chối thì không được lưu.' },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { noi_dung: 'x' }, headers: { 'x-gia-lap': 'json-hong' } }, trang_thai: 400, json_co: { error: 'Dữ liệu gửi lên không đúng định dạng.' }, khong_co_chu: 'Unexpected' },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { noi_dung: 'x' }, headers: { 'x-gia-lap': 'qua-lon' } }, trang_thai: 413, json_co: { error: 'Gói dữ liệu quá lớn.' } },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { noi_dung: 'Thử [gay-loi-kho]' } }, trang_thai: 500, json_co: { error: 'Lỗi máy chủ. Vui lòng thử lại sau.' }, khong_co_chu: 'hopthu', bao: 'Lỗi sau await phải được bắt; tên người dùng của kho không ra ngoài.' },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { noi_dung: 'Lần nữa [gay-loi-kho]' } }, trang_thai: 500, khong_co_chu: '198.51.100.7' },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: {} }, trang_thai: 400, json_co: { error: 'Thiếu nội dung.' } },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { noi_dung: 42 } }, trang_thai: 400 },
        { yeu_cau: { method: 'GET', url: '/api/khong-co' }, trang_thai: 404, json_co: { error: 'Endpoint không tồn tại.' } },
        { yeu_cau: { method: 'GET', url: '/api/dem' }, trang_thai: 200, json_co: { so_tin: 1 } },
        { ma_co: 'console.error(', bao: 'Chẩn đoán và lý do từ chối ghi vào nhật ký lỗi cho người vận hành (bảng Kết quả chạy hiện các dòng đó).' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'Express: Error handling', url: 'https://expressjs.com/en/guide/error-handling.html', loai: 'doc' },
      { ten: 'OWASP: Logging Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html', loai: 'doc' },
      { ten: 'OWASP: Error Handling Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html', loai: 'doc' },
      { ten: 'The Twelve-Factor App: Config', url: 'https://12factor.net/config', loai: 'doc' },
      { ten: 'YouTube: Express error handling middleware (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=express+error+handling+middleware', loai: 'video' }
    ] }
  ]
};
