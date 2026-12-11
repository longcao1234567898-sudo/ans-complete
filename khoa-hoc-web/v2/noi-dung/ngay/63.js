'use strict';
const { ma } = require('../../cong-cu');

/* Vé thử tính sẵn bằng khoá giả của bài học (không phải khoá thật nào), hạn tới năm 2100. */
const VE = {
  CB1: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOjEsInJvbGUiOiJoYW5kbGVyIiwiYXVkIjoiaG9wLXRodTpjYW4tYm8iLCJpYXQiOjE3NjcyMjU2MDAsImV4cCI6NDEwMjQ0NDgwMH0.iDgu6sY73Yt00eijnCHklPAMot0YSE4EMGgWyoSpppk',
  CB2: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOjIsInJvbGUiOiJoYW5kbGVyIiwiYXVkIjoiaG9wLXRodTpjYW4tYm8iLCJpYXQiOjE3NjcyMjU2MDAsImV4cCI6NDEwMjQ0NDgwMH0.DKkzt9V5C8cH3ZFwyKat4jzZZSVa5WJ9b56hYGqM9C8',
  CB3: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOjMsInJvbGUiOiJhZG1pbiIsImF1ZCI6ImhvcC10aHU6Y2FuLWJvIiwiaWF0IjoxNzY3MjI1NjAwLCJleHAiOjQxMDI0NDQ4MDB9.FsaHg3LQmXHXEhKM_wRCoaNbF0X_mPqCiR1iJSfNKrc',
  CHAT: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOjEsInB1cnBvc2UiOiJjaGF0X3JlcG9ydGVyIiwiaWF0IjoxNzY3MjI1NjAwLCJleHAiOjQxMDI0NDQ4MDB9.Dfnc26adoGhou3yWXSSZUU9E0QUihgXs59L5UsdyPkE',
  HET: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOjEsInJvbGUiOiJoYW5kbGVyIiwiYXVkIjoiaG9wLXRodTpjYW4tYm8iLCJpYXQiOjE3MDAwMDAwMDAsImV4cCI6MTcwMDAyODgwMH0.kxcrpfYP0_5aC8yU2X8FEuwWOkS2rtwwx5FT4YSSNH4',
  SAI: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOjEsInJvbGUiOiJhZG1pbiIsImF1ZCI6ImhvcC10aHU6Y2FuLWJvIiwiaWF0IjoxNzY3MjI1NjAwLCJleHAiOjQxMDI0NDQ4MDB9.n5btqtXO-tY3tgaA7FCVTigm9kfOvu96HERsAACiyF8'
};

const MAT_KHAU = ma`
  function kiemMatKhau(mk, tenDangNhap) {
    const thieu = [];
    if (mk.length < 12) thieu.push(\`dài ít nhất 12 ký tự (hiện \${mk.length})\`);
    if (!/[a-z]/.test(mk)) thieu.push('có chữ thường');
    if (!/[A-Z]/.test(mk)) thieu.push('có chữ HOA');
    if (!/[0-9]/.test(mk)) thieu.push('có chữ số');
    if (!/[^A-Za-z0-9]/.test(mk)) thieu.push('có ký tự đặc biệt như @ # ! $');
    if (thieu.length) return 'Mật khẩu cần: ' + thieu.join(', ') + '.';

    if (tenDangNhap && mk.toLowerCase().includes(String(tenDangNhap).toLowerCase())) {
      return 'Mật khẩu không được chứa tên đăng nhập.';
    }

    const QUEN_THUOC = ['matkhau', 'password', 'congan', 'admin', '123456', 'qwerty', 'abc123'];
    const thuong = mk.toLowerCase();
    const trung = QUEN_THUOC.find((x) => thuong.includes(x));
    if (trung) return \`Mật khẩu chứa cụm quá quen thuộc "\${trung}", dễ bị đoán. Chọn cụm khác.\`;

    return null;
  }
`;

const NEN_63T2 = ma`
  const express = require('express');
  const bcrypt = require('bcryptjs');
  const jwt = require('jsonwebtoken');

  // ---- có sẵn, giữ nguyên ----
  const KHOA = 'khoa-thu-bai-63-chi-de-hoc-7f3a9c1e5b2d8f4a';   // ở máy thật: process.env.JWT_SECRET
  const STAFF = [
    { id: 1, username: 'canbo1', hash: bcrypt.hashSync('Hop-Thu#2026an', 12), role: 'handler', is_active: true },
    { id: 2, username: 'canbo2', hash: bcrypt.hashSync('Bao-Ve#Nguoi7x', 12), role: 'handler', is_active: false },
  ];
  /* Băm thật, đúng định dạng, cùng chi phí: so với nó tốn đúng bằng so với băm thật */
  const DUMMY_HASH = bcrypt.hashSync('khong-bao-gio-trung-mat-khau-that', 12);
  const SAI = 'Tên đăng nhập hoặc mật khẩu không đúng.';
  const CAN_XAC_MINH = 'Vui lòng tích vào ô xác minh "Tôi không phải là người máy" rồi đăng nhập lại.';
  // ---- hết phần có sẵn ----
`;

const NEN_63U = ma`
  const express = require('express');
  const jwt = require('jsonwebtoken');
  const { createHash, randomBytes } = require('node:crypto');

  // ---- có sẵn, giữ nguyên ----
  const KHOA = 'khoa-thu-bai-63-chi-de-hoc-7f3a9c1e5b2d8f4a';
  const AUD = 'hop-thu:can-bo';
  const STAFF = [                                    // "bảng staff" HIỆN TẠI
    { id: 1, role: 'handler', is_active: true },
    { id: 2, role: 'handler', is_active: false },    // vừa bị khoá
    { id: 3, role: 'handler', is_active: true },     // vừa bị hạ từ admin xuống handler
  ];
  const bam = (raw) => createHash('sha256').update(raw).digest('hex');
  const NGAY = 86400000;
  const REFRESH = [                                  // "bảng refresh_tokens": chỉ lưu BẢN BĂM
    { staff_id: 1, token_hash: bam('rt-cb1-a'), het_han: Date.now() + 30 * NGAY, revoked: false },
    { staff_id: 1, token_hash: bam('rt-cb1-het-han'), het_han: Date.now() - NGAY, revoked: false },
    { staff_id: 2, token_hash: bam('rt-cb2'), het_han: Date.now() + 30 * NGAY, revoked: false },
  ];
  const KHONG_HOP_LE = 'Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.';
  // ---- hết phần có sẵn ----
`;

module.exports = {
  n: 63,
  muc_tieu: [
    'Biết vì sao mật khẩu cán bộ lưu bằng **bcrypt** (băm chậm, có muối) và luật độ mạnh nằm ở **một** chỗ',
    'Đọc được luồng đăng nhập của dự án: kiểm kiểu, đếm theo tên đã gõ, giành lượt trước, so với băm giả khi không có tài khoản, cùng một câu báo, đòi xác minh người thật thay vì khoá tài khoản',
    'Hiểu JWT: ai cũng đọc được phần giữa, chữ ký chỉ chống sửa; ghim thuật toán, kiểm `aud` theo allow-list',
    'Hiểu cặp vé truy cập (ngắn) và vé làm mới (lưu băm trong kho, xoay vòng, thu hồi được); và vì sao mỗi yêu cầu vẫn hỏi lại kho tài khoản còn hoạt động không'
  ],
  hoc: [
    { k: 'p', t: 'Tài khoản cán bộ xem được **danh tính người tố giác**. Mất một mật khẩu cán bộ là mất đúng thứ dự án bảo vệ nhất. Hôm nay đọc kỹ ba tệp: `server/src/routes/auth.js` (đăng nhập, làm mới, đăng xuất), `server/src/lib/token.js` (vé), `server/src/middleware/auth.js` (trạm kiểm mỗi yêu cầu). Chú thích trong ba tệp này kể lại rất nhiều lần sửa; đọc chúng như đọc nhật ký của một người đã vấp.' },

    { k: 'h', t: 'Mật khẩu: lưu băm chậm, luật ở một chỗ' },
    { k: 'ds', t: [
      'Không lưu mật khẩu, lưu **bản băm bcrypt**. bcrypt cố ý **chậm** (tham số chi phí, dự án dùng 12) và tự trộn **muối** ngẫu nhiên: hai người cùng mật khẩu có hai bản băm khác nhau, kẻ lấy được bảng phải dò từng người, mỗi lần dò tốn cả trăm mili giây.',
      'Luật độ mạnh nằm ở `server/src/lib/mat-khau.js`, dùng chung cho mọi cửa đặt mật khẩu. Trước đây hai kịch bản tạo tài khoản có hai luật khác nhau, và cửa tạo tài khoản quyền **cao nhất** lại chỉ đòi 6 ký tự.',
      'Luật lúc viết bài: tối thiểu 12 ký tự, đủ bốn loại (thường, HOA, số, ký tự đặc biệt), không chứa tên đăng nhập, không chứa cụm ai cũng nghĩ ra đầu tiên.'
    ] },

    { k: 'h', t: 'Đăng nhập: từng bước và vì sao' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/routes/auth.js (rút gọn rất nhiều)
      router.post('/login', loginLimiter, async (req, res) => {
        const { username, password } = req.body || {};
        /* Chỉ nhận chuỗi, có trần độ dài: mảng/đối tượng làm bcryptjs ném lỗi -> 500 */
        if (typeof username !== 'string' || typeof password !== 'string' || !username.trim() || !password
            || username.length > 100 || password.length > 200) {
          return res.status(400).json({ error: 'Vui lòng nhập tên đăng nhập và mật khẩu.' });
        }
        // … cổng xác minh người thật (vé lấy khi vào trang) …
        const tenChuan = username.trim().normalize('NFC').toLowerCase();
        // … tra tài khoản theo tenChuan …
        const soLanThu = await giuLanThu(tenChuan);         // giành lượt TRƯỚC
        if (soLanThu - 1 >= SO_LAN_SAI_BAT_CAPTCHA) { /* đòi ô "Tôi không phải người máy" */ }

        // Luôn so sánh bcrypt kể cả khi không tìm thấy user -> chống dò tài khoản qua thời gian phản hồi
        const ok = await bcrypt.compare(password, staff?.password_hash || DUMMY_HASH);
        if (!staff || !ok) {
          // Thông báo GIỐNG NHAU cho sai tên và sai mật khẩu -> không lộ tài khoản nào có thật.
          return res.status(401).json({ error: 'Tên đăng nhập hoặc mật khẩu không đúng.', canCaptcha: … });
        }
        if (!staff.is_active) return res.status(403).json({ error: 'Tài khoản đã bị khoá.' });
        // đúng: xoá bộ đếm, cấp vé truy cập + vé làm mới, ghi nhật ký
      });
    ` },
    { k: 'ds', t: [
      '**Kiểm kiểu trước**: `username` là một mảng hay đối tượng thì thư viện băm ném lỗi, thành 500. Trần độ dài cũng chặn kẻ gửi mật khẩu dài cả megabyte bắt máy chủ băm.',
      '**Đếm lần sai theo tên đã gõ**, không theo tài khoản. Nếu chỉ tài khoản có thật mới có bộ đếm, thì cùng một chuỗi thao tác cho ra phản hồi khác nhau với tên có và tên không có, và kẻ dò biết ngay tên nào là cán bộ. Bộ đếm lưu **bản băm** của tên, không lưu tên.',
      '**Giành lượt trước khi so mật khẩu** (như [[61]]): so bcrypt tốn chừng trăm mili giây; đọc số lần sai rồi mới so thì nhiều lượt song song cùng thấy “chưa tới ngưỡng”.',
      '**Băm giả** `DUMMY_HASH`: tên không có thật vẫn chạy đủ một lần so bcrypt, nên thời gian trả lời như nhau. Chú thích kể chuyện cũ: băm giả gõ tay sai định dạng, bcrypt nhận ra và trả `false` ngay (dưới một mili giây), nên đo giờ là biết tên nào có thật. Nay băm giả được **sinh thật** lúc nạp tệp.',
      '**Một câu báo** cho sai tên và sai mật khẩu. Riêng tài khoản bị khoá chỉ nhận câu “đã bị khoá” **sau khi** mật khẩu đúng: người không biết mật khẩu không dò được tài khoản nào bị khoá.'
    ] },
    { k: 'canh', t: '**Không khoá tài khoản sau nhiều lần sai.** Nghe ngược đời, nhưng chú thích giải thích: kẻ xấu chỉ cần cố ý gõ sai liên tục là khoá được cán bộ thật ra khỏi hệ thống tiếp nhận tin báo khẩn cấp, hết hạn khoá lại gõ tiếp. Thay vào đó: sai từ 3 lần thì đòi ô “Tôi không phải người máy”. Máy dò không vượt được, cán bộ thật tích một cái là vào. Cộng thêm giới hạn lượt theo mạng ([[61]]) và cổng xác minh khi vào trang ([[79]]).' },

    { k: 'h', t: 'JWT: vé có chữ ký' },
    { k: 'ma', ngon: 'text', t: ma`
      eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9 . eyJzdWIiOjEsInJvbGUiOiJoYW5kbGVyIi… . iDgu6sY73Yt00eijnCHk…
      └──── phần đầu: {"alg":"HS256"} ───┘   └──── phần giữa: {"sub":1,"role":…} ┘   └─ chữ ký ─┘
    ` },
    { k: 'ds', t: [
      'Phần đầu và phần giữa chỉ là JSON viết bằng **base64url**: ai cầm vé cũng giải ra đọc được. Không bao giờ đặt bí mật vào vé.',
      'Chữ ký là HMAC-SHA256 của hai phần đầu bằng **khoá** `JWT_SECRET`. Sửa một chữ trong phần giữa (đổi `handler` thành `admin`) là chữ ký không còn khớp. Chữ ký chống **sửa**, không chống **đọc**.',
      'Vì vậy khoá ký là thứ quý nhất: ai có nó tự ký được vé quản trị. Thiếu khoá, khoá ngắn, khoá chứa chuỗi mặc định, khoá ít ký tự khác nhau: máy chủ **không khởi động** ([[65]]).'
    ] },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/token.js (rút gọn)
      const ACCESS_AUD = 'hop-thu:can-bo';

      export function signAccessToken(staff) {
        return jwt.sign(
          { sub: staff.id, username: staff.username, role: staff.role, name: staff.full_name },
          JWT_SECRET,
          { expiresIn: ACCESS_TTL, audience: ACCESS_AUD }
        );
      }

      export function verifyAccessToken(token) {
        return jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'], audience: ACCESS_AUD });
      }
    ` },
    { k: 'ds', t: [
      '**`algorithms: [\'HS256\']`**: ghim thuật toán. Phần đầu vé tự khai `alg`; không ghim thì thư viện tin lời khai đó. Chú thích kể một đường tấn công kinh điển nếu sau này đổi sang khoá công khai mà quên ghim.',
      '**`audience`**: cùng khoá `JWT_SECRET` còn ký cả vé của **công dân** (vé mã xác minh, vé vào phòng trao đổi), mà người ngoài lấy được không cần tài khoản. Chữ ký hợp lệ vì thế **chưa** chứng minh đây là vé cán bộ. Vé cán bộ phải mang đúng `aud` này: allow-list, không liệt kê các loại vé công dân để chặn, vì loại vé mới thêm sau sẽ lọt.',
      '**`decode` không phải `verify`**: `jwt.decode` chỉ giải base64, không kiểm chữ ký. Dùng nó để quyết quyền là tin bất cứ ai tự viết vé.'
    ] },

    { k: 'h', t: 'Hai vé: truy cập và làm mới' },
    { k: 'bang', dau: ['', 'Vé truy cập (access)', 'Vé làm mới (refresh)'], dong: [
      ['Là gì', 'JWT có chữ ký', 'Chuỗi ngẫu nhiên 40 byte'],
      ['Sống bao lâu (lúc viết bài)', '8 giờ', '30 ngày'],
      ['Nằm ở đâu', 'Giao diện gửi trong tiêu đề `Authorization: Bearer …`', 'Cookie `httpOnly`, `secure`, `path: /api/auth`: JavaScript trên trang không đọc được'],
      ['Máy chủ lưu gì', 'Không lưu', '**Bản băm SHA-256** trong bảng `refresh_tokens`'],
      ['Thu hồi', 'Không thu hồi được tới khi hết hạn, nên mới cần lớp dưới', 'Đặt `revoked = TRUE` là xong']
    ] },
    { k: 'ds', t: [
      '**Xoay vòng**: mỗi lần dùng vé làm mới, vé cũ bị thu hồi **trong một câu** `UPDATE … SET revoked = TRUE WHERE id = ? AND revoked = FALSE` (đúng một dòng đổi mới được đi tiếp), rồi cấp vé mới. Vé bị lộ chỉ dùng được một lần.',
      'Lưu **băm** vé làm mới, như lưu băm mật khẩu: lộ bảng `refresh_tokens` cũng không dùng được vé nào.',
      'Cờ `secure` của cookie **bật mặc định**, chỉ tắt khi chạy ở `localhost`. Trước đây viết `secure: process.env.NODE_ENV === \'production\'`, mà Render không đặt `NODE_ENV`: cờ luôn tắt ở máy thật. Lại là “an toàn là mặc định, nới lỏng phải khai báo tường minh”.'
    ] },

    { k: 'h', t: 'Mỗi yêu cầu: vé còn đúng, người còn được phép' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/middleware/auth.js (rút gọn)
      export async function requireAuth(req, res, next) {
        const header = req.headers.authorization || '';
        const token = header.startsWith('Bearer ') ? header.slice(7) : null;
        if (!token) return res.status(401).json({ error: 'Chưa đăng nhập.' });

        let payload;
        try { payload = verifyAccessToken(token); }
        catch { return res.status(401).json({ error: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' }); }

        const tt = await trangThaiTaiKhoan(payload.sub);   // hỏi kho, đệm 30 giây
        if (!tt.conHoatDong) return res.status(401).json({ error: 'Tài khoản đã bị khoá. Liên hệ quản trị viên.' });

        const roleHienTai = tt.role ?? payload.role;      // vai trò ĐỌC LẠI từ kho
        req.staff = { id: payload.sub, username: payload.username, role: roleHienTai, name: payload.name };
        next();
      }
    ` },
    { k: 'ds', t: [
      'Vé truy cập sống 8 giờ. Nếu chỉ kiểm chữ ký, thì khoá một cán bộ vi phạm xong, người đó **vẫn** xem được danh tính người tố giác tới hết buổi bằng vé đang cầm. Nay mỗi yêu cầu hỏi lại kho: tài khoản còn hoạt động không, vai trò hiện giờ là gì.',
      'Đệm 30 giây: mở một trang quản trị phát ra cả chục yêu cầu, không cần hỏi kho từng cái. Khoá tài khoản thì có hiệu lực trong vòng nửa phút (và trang quản trị xoá đệm ngay khi khoá).',
      '**Kho hỏng thì chặn.** Không kiểm được trạng thái thì coi như bị khoá: cho qua là mở cửa cho tài khoản đã bị khoá. “Fail-safe, không fail-open.”'
    ] },
    { k: 'du-an', t: 'Mở `server/src/routes/auth.js`, tìm chú thích “CHỐNG DÒ MẬT KHẨU — KHÔNG KHOÁ TÀI KHOẢN” và đọc trọn. Rồi tìm route `/refresh`: chỉ ra dòng thu hồi vé cũ và điều kiện `affectedRows`. Cuối cùng mở `server/src/middleware/auth.js`, tìm hằng `HAN_DEM_MS`: lúc bạn đọc, đệm bao lâu?' }
  ],
  lam: [
    { k: 'thu', id: '63t', loai: 'js',
      de: 'Viết `kiemMatKhau(mk, tenDangNhap)` như `mat-khau.js`: trả `null` nếu đạt, không thì một câu báo. (1) Gom các điều còn thiếu theo đúng thứ tự: `dài ít nhất 12 ký tự (hiện N)`, `có chữ thường`, `có chữ HOA`, `có chữ số`, `có ký tự đặc biệt như @ # ! $` (ký tự không phải chữ cái Latinh hay chữ số); thiếu ít nhất một thì trả `Mật khẩu cần: ` + các điều nối bằng `, ` + `.`. (2) Mật khẩu (viết thường) chứa tên đăng nhập (viết thường) → `Mật khẩu không được chứa tên đăng nhập.` (3) Chứa một trong `matkhau`, `password`, `congan`, `admin`, `123456`, `qwerty`, `abc123` → `Mật khẩu chứa cụm quá quen thuộc "<cụm>", dễ bị đoán. Chọn cụm khác.`',
      mau: ma`
        function kiemMatKhau(mk, tenDangNhap) {
          if (mk.length < 6) return 'Mật khẩu quá ngắn.';
          return null;
        }
      `,
      giai: MAT_KHAU,
      giai_thich: 'Gom **mọi** điều còn thiếu vào một câu thay vì báo từng điều: cán bộ sửa một lần là xong, không phải thử năm lần. Tên đăng nhập không phải bí mật (nó hiện trong nhật ký, danh sách phân công), nên mật khẩu chứa nó là đã lộ một phần. Bản mẫu là luật cũ 6 ký tự: chú thích trong dự án ước mật khẩu 6 chữ thường chỉ có khoảng 300 triệu tổ hợp, máy thường dò hết trong vài phút.',
      goi_y: ['Gom: `const thieu = []; if (mk.length < 12) thieu.push(…);` rồi `thieu.join(\', \')`.', 'Ký tự đặc biệt: `/[^A-Za-z0-9]/`.', 'Cụm quen: `QUEN_THUOC.find((x) => mk.toLowerCase().includes(x))`.'],
      kiem: [
        { goi: 'kiemMatKhau', vao: ['abc', 'canbo1'], ra: 'Mật khẩu cần: dài ít nhất 12 ký tự (hiện 3), có chữ HOA, có chữ số, có ký tự đặc biệt như @ # ! $.' },
        { goi: 'kiemMatKhau', vao: ['Hop-Thu#2026an', 'canbo1'], ra: null },
        { goi: 'kiemMatKhau', vao: ['hopthu2026!!xx', 'canbo1'], ra: 'Mật khẩu cần: có chữ HOA.' },
        { goi: 'kiemMatKhau', vao: ['HOPTHU-2026-AN', 'canbo1'], ra: 'Mật khẩu cần: có chữ thường.' },
        { goi: 'kiemMatKhau', vao: ['Canbo1-Mat#khau', 'canbo1'], ra: 'Mật khẩu không được chứa tên đăng nhập.' },
        { goi: 'kiemMatKhau', vao: ['Admin#2026Xyzw', 'canbo1'], ra: 'Mật khẩu chứa cụm quá quen thuộc "admin", dễ bị đoán. Chọn cụm khác.' },
        { goi: 'kiemMatKhau', vao: ['Toi#Nho-Qwerty9', 'canbo1'], ra: 'Mật khẩu chứa cụm quá quen thuộc "qwerty", dễ bị đoán. Chọn cụm khác.' },
        { goi: 'kiemMatKhau', vao: ['Hop Thu Viet 99', null], ra: null, bao: 'Khoảng trắng cũng là ký tự đặc biệt; một câu dài dễ nhớ là mật khẩu tốt.' }
      ] },
    { k: 'thu', id: '63t2', loai: 'express',
      de: 'Viết `POST /api/auth/login` với thân `{ username, password, captcha }`. (1) `username` phải là chuỗi khác rỗng sau khi bỏ khoảng trắng, dài tối đa 100; `password` là chuỗi khác rỗng, tối đa 200; sai thì **400** `{ error: \'Vui lòng nhập tên đăng nhập và mật khẩu.\' }`. (2) `ten` = `username` bỏ khoảng trắng hai đầu, viết thường. Đếm theo **tên đã gõ** (tên có thật hay không như nhau), **giành lượt trước**: `n` = số lượt cũ + 1, ghi lại ngay. Nếu `n - 1 >= 3` và `captcha !== \'ok\'` thì **401** `{ error: CAN_XAC_MINH, canCaptcha: true }`. (3) Tìm cán bộ theo `ten`; luôn chạy `bcrypt.compareSync(password, …)`, với băm của cán bộ hoặc `DUMMY_HASH` nếu không có. (4) Không có hoặc sai: **401** `{ error: SAI, canCaptcha: n >= 3 }`. (5) Đúng mà `is_active` sai: **403** `{ error: \'Tài khoản đã bị khoá.\' }`. (6) Đúng: xoá bộ đếm của `ten`, trả `{ accessToken, staff: { id, role } }` với `accessToken = jwt.sign({ sub: id, role, aud: \'hop-thu:can-bo\' }, KHOA, { expiresIn: \'8h\' })`.',
      mau: NEN_63T2 + '\n' + ma`
        const app = express();
        app.use(express.json());

        app.post('/api/auth/login', (req, res) => {
          const { username, password, captcha } = req.body;
          const staff = STAFF.find((s) => s.username === username);
          if (!staff) return res.status(401).json({ error: 'Không có tài khoản này.' });
          if (staff.sai >= 3 && captcha !== 'ok') return res.status(401).json({ error: CAN_XAC_MINH, canCaptcha: true });
          if (!staff.is_active) return res.status(403).json({ error: 'Tài khoản đã bị khoá.' });
          if (!bcrypt.compareSync(password, staff.hash)) {
            staff.sai = (staff.sai || 0) + 1;
            return res.status(401).json({ error: 'Sai mật khẩu.', canCaptcha: staff.sai >= 3 });
          }
          res.json({ accessToken: jwt.sign({ sub: staff.id, role: staff.role }, KHOA), staff: { id: staff.id, role: staff.role } });
        });

        app.listen(4000);
      `,
      giai: NEN_63T2 + '\n' + ma`
        const app = express();
        app.use(express.json());

        const demSai = new Map();                       // ten đã gõ -> số lượt

        app.post('/api/auth/login', (req, res) => {
          const { username, password, captcha } = req.body || {};
          if (typeof username !== 'string' || typeof password !== 'string' || !username.trim() || !password
              || username.length > 100 || password.length > 200) {
            return res.status(400).json({ error: 'Vui lòng nhập tên đăng nhập và mật khẩu.' });
          }
          const ten = username.trim().toLowerCase();

          const n = (demSai.get(ten) || 0) + 1;         // giành lượt TRƯỚC khi so mật khẩu
          demSai.set(ten, n);
          if (n - 1 >= 3 && captcha !== 'ok') {
            return res.status(401).json({ error: CAN_XAC_MINH, canCaptcha: true });
          }

          const staff = STAFF.find((s) => s.username === ten);
          const ok = bcrypt.compareSync(password, staff ? staff.hash : DUMMY_HASH);   // luôn so
          if (!staff || !ok) return res.status(401).json({ error: SAI, canCaptcha: n >= 3 });

          if (!staff.is_active) return res.status(403).json({ error: 'Tài khoản đã bị khoá.' });

          demSai.delete(ten);
          const accessToken = jwt.sign({ sub: staff.id, role: staff.role, aud: 'hop-thu:can-bo' }, KHOA, { expiresIn: '8h' });
          res.json({ accessToken, staff: { id: staff.id, role: staff.role } });
        });

        app.use((req, res) => res.status(404).json({ error: 'Endpoint không tồn tại.' }));
        app.listen(4000);
      `,
      giai_thich: 'Mọi nhánh thất bại trước khi biết mật khẩu đúng đều **giống hệt** nhau cho tên có thật và tên không có: cùng câu, cùng lúc đòi ô xác minh, cùng một lần so bcrypt. Tài khoản bị khoá chỉ lộ ra với người đã biết mật khẩu đúng. Ở dự án còn thêm: vé lấy khi vào trang, giới hạn lượt theo mạng, nhật ký mọi lần sai, vé làm mới trong cookie. Bản mẫu: câu báo khác nhau cho tên không có (dò được tên cán bộ), tên lạ không bao giờ bị đòi ô xác minh, báo “đã bị khoá” trước khi so mật khẩu, nhận mật khẩu là số, và vé không có hạn, không có `aud`.',
      goi_y: ['Kiểm kiểu đầu tiên, rồi `const ten = username.trim().toLowerCase();`.', 'Giành lượt: `const n = (demSai.get(ten) || 0) + 1; demSai.set(ten, n);` trước mọi việc khác với mật khẩu.', 'Luôn so: `bcrypt.compareSync(password, staff ? staff.hash : DUMMY_HASH)`.'],
      mau_yc: [
        { method: 'POST', url: '/api/auth/login', body: { username: 'canbo1', password: 'Hop-Thu#2026an' }, ten: 'đúng' },
        { method: 'POST', url: '/api/auth/login', body: { username: 'nguoila', password: 'doan-bua' }, ten: 'tên lạ' }
      ],
      kiem: [
        { yeu_cau: { method: 'POST', url: '/api/auth/login', body: { username: ['canbo1'], password: 'x' } }, trang_thai: 400, json_co: { error: 'Vui lòng nhập tên đăng nhập và mật khẩu.' } },
        { yeu_cau: { method: 'POST', url: '/api/auth/login', body: { username: 'canbo1', password: 12345 } }, trang_thai: 400 },
        { yeu_cau: { method: 'POST', url: '/api/auth/login', body: { username: 'canbo1', password: 'sai-roi' } }, trang_thai: 401, json_co: { error: 'Tên đăng nhập hoặc mật khẩu không đúng.', canCaptcha: false } },
        { yeu_cau: { method: 'POST', url: '/api/auth/login', body: { username: 'nguoila', password: 'doan-bua' } }, trang_thai: 401, json_co: { error: 'Tên đăng nhập hoặc mật khẩu không đúng.', canCaptcha: false }, bao: 'Tên không có thật: đúng câu như sai mật khẩu.' },
        { yeu_cau: { method: 'POST', url: '/api/auth/login', body: { username: 'canbo1', password: 'Hop-Thu#2026an' } }, trang_thai: 200, json_co: { accessToken: '*', staff: { id: 1, role: 'handler' } } },
        { yeu_cau: { method: 'POST', url: '/api/auth/login', body: { username: '  CanBo1 ', password: 'Hop-Thu#2026an' } }, trang_thai: 200, json_co: { staff: { id: 1 } } },
        { yeu_cau: { method: 'POST', url: '/api/auth/login', body: { username: 'nguoila', password: 'doan-bua-2' } }, trang_thai: 401, json_co: { canCaptcha: false } },
        { yeu_cau: { method: 'POST', url: '/api/auth/login', body: { username: 'nguoila', password: 'doan-bua-3' } }, trang_thai: 401, json_co: { error: 'Tên đăng nhập hoặc mật khẩu không đúng.', canCaptcha: true } },
        { yeu_cau: { method: 'POST', url: '/api/auth/login', body: { username: 'nguoila', password: 'doan-bua-4' } }, trang_thai: 401, json_co: { error: 'Vui lòng tích vào ô xác minh "Tôi không phải là người máy" rồi đăng nhập lại.', canCaptcha: true }, bao: 'Tên không có thật cũng bị đòi ô xác minh như tên có thật: không lộ tên nào là cán bộ.' },
        { yeu_cau: { method: 'POST', url: '/api/auth/login', body: { username: 'nguoila', password: 'doan-bua-5', captcha: 'ok' } }, trang_thai: 401, json_co: { error: 'Tên đăng nhập hoặc mật khẩu không đúng.', canCaptcha: true } },
        { yeu_cau: { method: 'POST', url: '/api/auth/login', body: { username: 'canbo2', password: 'doan-bua' } }, trang_thai: 401, json_co: { error: 'Tên đăng nhập hoặc mật khẩu không đúng.' }, bao: 'Không biết mật khẩu thì không biết tài khoản bị khoá.' },
        { yeu_cau: { method: 'POST', url: '/api/auth/login', body: { username: 'canbo2', password: 'Bao-Ve#Nguoi7x' } }, trang_thai: 403, json_co: { error: 'Tài khoản đã bị khoá.' } }
      ] },
    { k: 'may', tieu: 'Đọc một JWT bằng tay', buoc: [
      'Mở DevTools → **Console** ở trang bất kỳ.',
      'Dán: `const ve = \'' + VE.CB1 + '\';` rồi Enter.',
      'Gõ `JSON.parse(atob(ve.split(\'.\')[1]))`. Bạn vừa đọc phần giữa mà không cần khoá nào. (Vé này ký bằng một khoá giả của bài học.)',
      'Thử đổi: `btoa(JSON.stringify({ sub: 1, role: \'admin\' }))`. Ghép vào giữa vé cũ được một chuỗi trông như vé, nhưng chữ ký không còn khớp; máy chủ gọi `jwt.verify` sẽ từ chối. Máy chủ chỉ gọi `jwt.decode` thì sẽ tin.'
    ] }
  ],
  kiem: [
    { id: '63a', hoi: 'Vì sao dự án **không** khoá tài khoản sau nhiều lần đăng nhập sai?', chon: ['Vì cán bộ hay quên mật khẩu', 'Vì khoá tài khoản tốn bộ nhớ', 'Vì đã có HTTPS', 'Kẻ xấu cố ý gõ sai là khoá được cán bộ thật khỏi hệ thống tiếp nhận tin khẩn; thay vào đó đòi ô xác minh người thật'], dung: 3, giai: 'Bảo vệ đúng thứ cần bảo vệ mà không mở cửa phá hoại mới.' },
    { id: '63b', hoi: 'Tên đăng nhập không có thật, máy chủ vẫn chạy `bcrypt.compare` với `DUMMY_HASH`. Vì sao?', chon: ['Để thời gian trả lời như nhau, không ai đo giờ mà biết tên nào có thật', 'Để ghi nhật ký', 'Để tạo tài khoản mới', 'Vì bcrypt bắt buộc'], dung: 0, giai: 'Và băm giả phải là băm thật, đúng định dạng, cùng chi phí.' },
    { id: '63c', hoi: 'Phần giữa của một JWT là gì với người cầm vé?', chon: ['Bí mật, chỉ máy chủ đọc được', 'Bị mã hoá AES', 'Đọc được: chỉ là base64url; chữ ký chỉ chống sửa, không chống đọc', 'Không tồn tại'], dung: 2, giai: 'Không bao giờ đặt bí mật vào vé.' },
    { id: '63d', hoi: 'Vì sao vé cán bộ phải mang đúng `aud: \'hop-thu:can-bo\'`?', chon: ['Để vé ngắn hơn', 'Cùng khoá còn ký cả vé của công dân; chữ ký hợp lệ chưa chứng minh là vé cán bộ', 'Vì JWT bắt buộc có `aud`', 'Để giao diện hiện tên đơn vị'], dung: 1, giai: 'Allow-list một dấu, không liệt kê các loại vé công dân để chặn.' },
    { id: '63e', hoi: 'Bảng `refresh_tokens` lưu vé làm mới dưới dạng nào?', chon: ['Nguyên văn', 'Bản băm SHA-256: lộ bảng cũng không dùng được vé', 'Mã hoá bằng mật khẩu cán bộ', 'Không lưu gì'], dung: 1, giai: 'Như mật khẩu: lưu băm, không lưu bản gốc.' },
    { id: '63f', hoi: 'Một cán bộ bị khoá lúc 9 giờ, vé truy cập của người đó còn hạn tới 17 giờ. Chuyện gì xảy ra?', chon: ['Vẫn dùng được tới 17 giờ', 'Bị chặn ngay ở lần đăng nhập sau', 'Không làm gì được', 'Bị chặn trong vòng chừng nửa phút: mỗi yêu cầu hỏi lại kho xem tài khoản còn hoạt động không'], dung: 3, giai: 'Chỉ kiểm chữ ký thì người bị khoá xem được danh tính tới hết buổi.' },
    { id: '63g', hoi: 'Kho dữ liệu hỏng, `requireAuth` không kiểm được trạng thái tài khoản. Dự án làm gì?', chon: ['Chặn: không kiểm được thì không cho qua', 'Cho qua theo vé', 'Cho qua 30 giây', 'Hỏi người dùng'], dung: 0, giai: '“Fail-safe, không fail-open.”' },
    { id: '63h', hoi: 'Một vé làm mới đã dùng (đã xoay vòng) bị gửi lại lần nữa. Kết quả?', chon: ['200, cấp vé mới', 'Máy chủ cấp lại đúng vé cũ', '401: vé cũ đã bị thu hồi ngay lúc đổi vé mới', '500'], dung: 2, giai: 'Thu hồi bằng một câu `UPDATE … WHERE revoked = FALSE`, xem `affectedRows`.' }
  ],
  them: [
    { k: 'thu', id: '63u', loai: 'express', cao: true,
      de: 'Viết trạm `requireAuth` và route làm mới vé. **`requireAuth`**: tiêu đề `authorization` không bắt đầu bằng `Bearer ` → **401** `{ error: \'Chưa đăng nhập.\' }`. `jwt.verify(ve, KHOA)` ném lỗi (sai chữ ký, hết hạn) → **401** `{ error: \'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.\' }`. Vé không mang `aud === AUD`, hoặc `sub` không phải số nguyên → **401** `{ error: KHONG_HOP_LE }` (bản thử của `jsonwebtoken` chưa có tuỳ chọn `audience`, nên tự so). Tra `STAFF` theo `sub`: không có hoặc `is_active` sai → **401** `{ error: \'Tài khoản đã bị khoá. Liên hệ quản trị viên.\' }`. Được thì `req.staff = { id, role }` với `role` lấy **từ `STAFF`**, không từ vé. Gắn cho `GET /api/auth/me` trả `{ staff: req.staff }`. **`POST /api/auth/refresh`** với thân `{ refreshToken }` (ở dự án nó nằm trong cookie): tìm dòng có `token_hash === bam(refreshToken)` và `revoked` sai; không có, quá `het_han`, hay cán bộ không còn hoạt động → **401** `{ error: KHONG_HOP_LE }`. Được: đặt `revoked = true` cho dòng cũ, sinh vé mới `randomBytes(40).toString(\'hex\')`, thêm dòng mới (lưu **băm**), trả `{ accessToken, refreshToken }` với `accessToken = jwt.sign({ sub, role, aud: AUD }, KHOA, { expiresIn: \'8h\' })`.',
      mau: NEN_63U + '\n' + ma`
        const app = express();
        app.use(express.json());

        function requireAuth(req, res, next) {
          const ve = (req.headers.authorization || '').replace('Bearer ', '');
          const tai = jwt.decode(ve);
          if (!tai) return res.status(401).json({ error: 'Chưa đăng nhập.' });
          req.staff = { id: tai.sub, role: tai.role };
          next();
        }

        app.get('/api/auth/me', requireAuth, (req, res) => res.json({ staff: req.staff }));

        app.post('/api/auth/refresh', (req, res) => {
          const dong = REFRESH.find((r) => r.token_hash === bam(String(req.body.refreshToken)));
          if (!dong) return res.status(401).json({ error: KHONG_HOP_LE });
          res.json({ accessToken: jwt.sign({ sub: dong.staff_id }, KHOA), refreshToken: req.body.refreshToken });
        });

        app.listen(4000);
      `,
      giai: NEN_63U + '\n' + ma`
        const app = express();
        app.use(express.json());

        function requireAuth(req, res, next) {
          const tieuDe = req.headers.authorization || '';
          const ve = tieuDe.startsWith('Bearer ') ? tieuDe.slice(7) : null;
          if (!ve) return res.status(401).json({ error: 'Chưa đăng nhập.' });

          let tai;
          try { tai = jwt.verify(ve, KHOA); }
          catch { return res.status(401).json({ error: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' }); }

          if (tai.aud !== AUD || !Number.isInteger(tai.sub)) {
            return res.status(401).json({ error: KHONG_HOP_LE });          // vé công dân, vé lạ
          }
          const cb = STAFF.find((s) => s.id === tai.sub);
          if (!cb || !cb.is_active) {
            return res.status(401).json({ error: 'Tài khoản đã bị khoá. Liên hệ quản trị viên.' });
          }
          req.staff = { id: cb.id, role: cb.role };                       // vai trò HIỆN TẠI
          next();
        }

        app.get('/api/auth/me', requireAuth, (req, res) => res.json({ staff: req.staff }));

        app.post('/api/auth/refresh', (req, res) => {
          const raw = req.body?.refreshToken;
          if (typeof raw !== 'string' || !raw) return res.status(401).json({ error: KHONG_HOP_LE });
          const dong = REFRESH.find((r) => r.token_hash === bam(raw) && !r.revoked);
          const cb = dong && STAFF.find((s) => s.id === dong.staff_id);
          if (!dong || dong.het_han < Date.now() || !cb || !cb.is_active) {
            return res.status(401).json({ error: KHONG_HOP_LE });
          }
          dong.revoked = true;                                            // thu hồi vé cũ: xoay vòng
          const moi = randomBytes(40).toString('hex');
          REFRESH.push({ staff_id: cb.id, token_hash: bam(moi), het_han: Date.now() + 30 * NGAY, revoked: false });
          const accessToken = jwt.sign({ sub: cb.id, role: cb.role, aud: AUD }, KHOA, { expiresIn: '8h' });
          res.json({ accessToken, refreshToken: moi });
        });

        app.use((req, res) => res.status(404).json({ error: 'Endpoint không tồn tại.' }));
        app.listen(4000);
      `,
      giai_thich: 'Ba lớp tách bạch: **chữ ký** (vé có do máy chủ ký không, còn hạn không), **dấu cán bộ** (`aud`: chặn vé công dân ký cùng khoá), **kho hiện tại** (còn hoạt động không, vai trò bây giờ là gì). Vé của cán bộ số 3 vẫn ghi `admin`, nhưng kho nói `handler`: quyền theo kho. Ở dự án, thu hồi vé cũ là một câu `UPDATE … WHERE revoked = FALSE` và chỉ đi tiếp khi `affectedRows === 1`; trong JavaScript một luồng, gán `dong.revoked = true` ngay sau khi tìm (không có `await` ở giữa) cũng là một bước. Bản mẫu: `jwt.decode` tin mọi vé tự viết, kể cả vé ký bằng khoá khác và vé hết hạn; vé công dân vào được; vai trò cũ trong vé được tin; vé làm mới dùng lại mãi.',
      goi_y: ['`try { tai = jwt.verify(ve, KHOA); } catch { return res.status(401)… }`: không bao giờ `jwt.decode` để quyết quyền.', 'Sau khi verify: `if (tai.aud !== AUD || !Number.isInteger(tai.sub)) …`, rồi tra `STAFF`.', 'Làm mới: tìm dòng `!r.revoked`, kiểm hạn và cán bộ, `dong.revoked = true`, rồi mới sinh vé mới.'],
      mau_yc: [
        { method: 'GET', url: '/api/auth/me', headers: { Authorization: 'Bearer ' + VE.CB1 }, ten: 'vé cán bộ 1' },
        { method: 'GET', url: '/api/auth/me', headers: { Authorization: 'Bearer ' + VE.CHAT }, ten: 'vé công dân' },
        { method: 'POST', url: '/api/auth/refresh', body: { refreshToken: 'rt-cb1-a' }, ten: 'làm mới' }
      ],
      kiem: [
        { ten: 'Không có vé: 401 “Chưa đăng nhập.”', yeu_cau: { method: 'GET', url: '/api/auth/me' }, trang_thai: 401, json_co: { error: 'Chưa đăng nhập.' } },
        { ten: 'Vé cán bộ 1 hợp lệ: 200, vai trò handler', yeu_cau: { method: 'GET', url: '/api/auth/me', headers: { Authorization: 'Bearer ' + VE.CB1 } }, trang_thai: 200, json_co: { staff: { id: 1, role: 'handler' } } },
        { ten: 'Vé phòng trao đổi của công dân (cùng khoá, không có aud): 401', yeu_cau: { method: 'GET', url: '/api/auth/me', headers: { Authorization: 'Bearer ' + VE.CHAT } }, trang_thai: 401, json_co: { error: 'Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.' }, bao: 'Chữ ký hợp lệ chưa chứng minh là vé cán bộ.' },
        { ten: 'Vé đã hết hạn: 401 “hết hạn”', yeu_cau: { method: 'GET', url: '/api/auth/me', headers: { Authorization: 'Bearer ' + VE.HET } }, trang_thai: 401, json_co: { error: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' } },
        { ten: 'Vé ký bằng khoá khác, tự ghi admin: 401', yeu_cau: { method: 'GET', url: '/api/auth/me', headers: { Authorization: 'Bearer ' + VE.SAI } }, trang_thai: 401, json_co: { error: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' }, bao: 'Không bao giờ dùng jwt.decode để quyết quyền.' },
        { ten: 'Vé của cán bộ 2 vừa bị khoá: 401 “đã bị khoá”', yeu_cau: { method: 'GET', url: '/api/auth/me', headers: { Authorization: 'Bearer ' + VE.CB2 } }, trang_thai: 401, json_co: { error: 'Tài khoản đã bị khoá. Liên hệ quản trị viên.' } },
        { ten: 'Vé cũ của cán bộ 3 ghi admin, kho nói handler: theo kho', yeu_cau: { method: 'GET', url: '/api/auth/me', headers: { Authorization: 'Bearer ' + VE.CB3 } }, trang_thai: 200, json_co: { staff: { id: 3, role: 'handler' } }, bao: 'Vai trò đọc lại từ kho, không tin vai trò cũ trong vé.' },
        { ten: 'Tiêu đề không phải dạng Bearer: 401', yeu_cau: { method: 'GET', url: '/api/auth/me', headers: { Authorization: 'Token ' + VE.CB1 } }, trang_thai: 401, json_co: { error: 'Chưa đăng nhập.' } },
        { yeu_cau: { method: 'POST', url: '/api/auth/refresh', body: { refreshToken: 'rt-cb1-a' } }, trang_thai: 200, json_co: { accessToken: '*', refreshToken: '*' }, khong_co_chu: 'rt-cb1-a' },
        { yeu_cau: { method: 'POST', url: '/api/auth/refresh', body: { refreshToken: 'rt-cb1-a' } }, trang_thai: 401, json_co: { error: 'Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.' }, bao: 'Dùng lại vé làm mới đã đổi: bị từ chối.' },
        { yeu_cau: { method: 'POST', url: '/api/auth/refresh', body: { refreshToken: 'rt-cb1-het-han' } }, trang_thai: 401 },
        { yeu_cau: { method: 'POST', url: '/api/auth/refresh', body: { refreshToken: 'rt-cb2' } }, trang_thai: 401, bao: 'Cán bộ đã bị khoá không làm mới được vé.' },
        { yeu_cau: { method: 'POST', url: '/api/auth/refresh', body: { refreshToken: 'khong-co' } }, trang_thai: 401 }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'jwt.io: giới thiệu JWT', url: 'https://jwt.io/introduction', loai: 'doc' },
      { ten: 'OWASP: Password Storage Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html', loai: 'doc' },
      { ten: 'OWASP: Authentication Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html', loai: 'doc' },
      { ten: 'MDN: Set-Cookie (HttpOnly, Secure, SameSite)', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Set-Cookie', loai: 'doc' },
      { ten: 'YouTube: JWT access token và refresh token (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=JWT+access+token+refresh+token+rotation', loai: 'video' }
    ] }
  ]
};
