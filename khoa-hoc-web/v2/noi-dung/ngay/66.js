'use strict';
const crypto = require('crypto');
const { ma } = require('../../cong-cu');

/* Vé thử ký sẵn bằng khoá GIẢ của bài (không phải khoá của máy nào). Tính lúc dựng. */
const K66 = 'khoa-thu-bai-66-chi-de-hoc-4e8b1d6a9c3f2a7d';
const b64 = (s) => Buffer.from(s).toString('base64url');
function ky(tai, khoa) {
  const dau = b64(JSON.stringify({ alg: 'HS256', typ: 'JWT' })) + '.' + b64(JSON.stringify(tai));
  return dau + '.' + crypto.createHmac('sha256', khoa).update(dau).digest('base64url');
}
const XA = 4102444800;
const VE = {
  LD: ky({ sub: 1, role: 'manager', iat: 1767225600, exp: XA }, K66),
  CB: ky({ sub: 2, role: 'handler', iat: 1767225600, exp: XA }, K66),
  NV: ky({ sub: 3, role: 'handler', iat: 1767225600, exp: XA }, K66),
  CU: ky({ sub: 2, role: 'admin', iat: 1767225600, exp: XA }, K66),
  HET: ky({ sub: 2, role: 'handler', iat: 1700000000, exp: 1700028800 }, K66),
  SAI: ky({ sub: 1, role: 'admin', iat: 1767225600, exp: XA }, 'khoa-cua-ke-gia-mao-1234567890abcdef')
};
const B = (v) => ({ Authorization: 'Bearer ' + v });

const CONG_DAN_66 = ma`
  /* Giới hạn GỬI theo req.ip: 3 lượt / 15 phút, đếm TRƯỚC khi kiểm (như express-rate-limit) */
  const CUA_GUI_MS = 15 * 60 * 1000, TOI_DA_GUI = 3;
  const luotGui = new Map();
  function gioiHanGui(req, res, next) {
    const bay = Date.now();
    const ds = (luotGui.get(req.ip) || []).filter((t) => bay - t < CUA_GUI_MS);
    if (ds.length >= TOI_DA_GUI) {
      luotGui.set(req.ip, ds);
      res.set('Retry-After', String(CUA_GUI_MS / 1000));
      return res.status(429).json({ error: 'Bà con gửi nhiều quá. Vui lòng thử lại sau ít phút.' });
    }
    ds.push(bay);
    luotGui.set(req.ip, ds);
    next();
  }

  const laChuoi = (x) => typeof x === 'string';

  app.post('/api/y-kien', gioiHanGui, (req, res) => {
    const than = req.body;
    if (!than || typeof than !== 'object' || Array.isArray(than)) {
      return res.status(400).json({ error: 'Dữ liệu gửi lên không hợp lệ.' });
    }
    const noiDung = laChuoi(than.noi_dung) ? than.noi_dung.trim() : '';
    if (noiDung.length < 10 || noiDung.length > 2000) {
      return res.status(400).json({ error: 'Nội dung cần từ 10 đến 2000 ký tự.' });
    }
    if (!NHOM.includes(than.nhom)) return res.status(400).json({ error: 'Nhóm không hợp lệ.' });
    const hoTen = than.ho_ten ?? '';
    if (!laChuoi(hoTen) || hoTen.length > 100) return res.status(400).json({ error: 'Họ tên không hợp lệ.' });

    /* Chỉ đọc đúng các trường đã liệt kê; không bao giờ ...req.body */
    const ten = hoTen.trim();
    const hang = {
      id: Y_KIEN.length + 1,
      ma: taoMa(),                                   // tạo mã SAU khi mọi thứ đã hợp lệ
      noi_dung: noiDung,
      nhom: than.nhom,
      ho_ten_ma: ten ? maHoa(ten) : null,           // mã hoá trước khi lưu
      to_giac_mat: noiDung.toLowerCase().includes('cán bộ') ? 1 : 0,
      trang_thai: 'moi',
      an: false,
    };
    Y_KIEN.push(hang);
    res.status(201).json({ ma: hang.ma });
  });

  /* Sai dạng, không có, đã ẩn: cùng một câu trả lời */
  app.get('/api/tra-cuu/:ma', (req, res) => {
    const maTra = String(req.params.ma).trim().toUpperCase();
    const hs = /^HT\d{4}$/.test(maTra) ? Y_KIEN.find((h) => h.ma === maTra && !h.an) : undefined;
    if (!hs) return res.status(404).json({ error: 'Không tìm thấy mã này.' });
    res.json({ ma: hs.ma, trang_thai: hs.trang_thai });
  });
`;

const CAN_BO_66 = ma`
  /* Thiếu khoá thì dừng ngay, trước khi mở cổng */
  const KHOA = String(process.env.JWT_SECRET || '').trim();
  if (KHOA.length < 32) throw new Error('THIẾU JWT_SECRET (cần tối thiểu 32 ký tự): máy chủ không khởi động.');

  const SAI = { error: 'Tên đăng nhập hoặc mật khẩu không đúng.' };
  const CHUA_DANG_NHAP = { error: 'Chưa đăng nhập.' };

  /* Giới hạn ĐĂNG NHẬP theo req.ip: 5 lượt / 15 phút */
  const luotDangNhap = new Map();
  function gioiHanDangNhap(req, res, next) {
    const bay = Date.now();
    const ds = (luotDangNhap.get(req.ip) || []).filter((t) => bay - t < 15 * 60 * 1000);
    if (ds.length >= 5) {
      luotDangNhap.set(req.ip, ds);
      return res.status(429).json({ error: 'Thử đăng nhập quá nhiều lần. Vui lòng đợi 15 phút.' });
    }
    ds.push(bay);
    luotDangNhap.set(req.ip, ds);
    next();
  }

  app.post('/api/auth/login', gioiHanDangNhap, (req, res) => {
    const { username, password } = req.body ?? {};
    if (typeof username !== 'string' || typeof password !== 'string' || !username || !password) {
      return res.status(400).json({ error: 'Thiếu tên đăng nhập hoặc mật khẩu.' });
    }
    const cb = STAFF.find((s) => s.username === username);
    const dung = bcrypt.compareSync(password, cb ? cb.hash : DUMMY_HASH);  // luôn tốn một lần so
    if (!cb || !dung || !cb.is_active) return res.status(401).json(SAI);
    res.json({ token: jwt.sign({ sub: cb.id, role: cb.role }, KHOA, { expiresIn: '8h' }) });
  });

  function requireAuth(req, res, next) {
    const ve = String(req.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
    let tai;
    try { tai = jwt.verify(ve, KHOA, { algorithms: ['HS256'] }); } catch { return res.status(401).json(CHUA_DANG_NHAP); }
    const cb = Number.isInteger(tai.sub) ? STAFF.find((s) => s.id === tai.sub) : undefined;
    if (!cb || !cb.is_active) return res.status(401).json(CHUA_DANG_NHAP);
    req.staff = { id: cb.id, role: cb.role };       // vai trò đọc từ BẢNG, không từ vé
    next();
  }

  const VAI_TRO_CAN_BO = ['admin', 'manager', 'handler'];
  const LANH_DAO = Object.freeze(['admin', 'manager']);
  const laCanBoHopLe = (s) => Boolean(s) && Number.isInteger(s.id) && s.id > 0 && VAI_TRO_CAN_BO.includes(s.role);
  function authorize(...roles) {
    return (req, res, next) => {
      const s = req.staff;
      if (!s || !Number.isInteger(s.id) || s.id <= 0) return res.status(401).json(CHUA_DANG_NHAP);
      if (!laCanBoHopLe(s) || (roles.length > 0 && !roles.includes(s.role))) {
        return res.status(403).json({ error: 'Bạn không có quyền thực hiện thao tác này.' });
      }
      next();
    };
  }

  /* PHẠM VI: một chỗ. Cờ không đọc được thì coi như CÓ cờ. */
  const co = (gt) => (gt == null ? 1 : gt);
  function xemDuoc(staff, hs) {
    if (hs.an) return false;
    if (LANH_DAO.includes(staff.role)) return true;
    return co(hs.to_giac_mat) === 0;
  }
  const KHONG_THAY = { error: 'Không tìm thấy ý kiến.' };
  const timTrongPhamVi = (staff, id) => Y_KIEN.find((h) => h.id === Number(id) && xemDuoc(staff, h));

  app.get('/api/admin/y-kien', requireAuth, authorize(), (req, res) => {
    res.json(Y_KIEN.filter((h) => xemDuoc(req.staff, h))
      .map((h) => ({ id: h.id, ma: h.ma, nhom: h.nhom, trang_thai: h.trang_thai })));
  });

  app.patch('/api/admin/y-kien/:id/trang-thai', requireAuth, authorize(), (req, res) => {
    const hs = timTrongPhamVi(req.staff, req.params.id);
    if (!hs) return res.status(404).json(KHONG_THAY);              // không xem được thì không sửa được
    const tt = req.body?.trang_thai;
    if (!TRANG_THAI.includes(tt)) return res.status(400).json({ error: 'Trạng thái không hợp lệ.' });
    hs.trang_thai = tt;
    res.json({ ok: true });
  });

  app.patch('/api/admin/y-kien/:id/an', requireAuth, authorize(...LANH_DAO), (req, res) => {
    const hs = timTrongPhamVi(req.staff, req.params.id);
    if (!hs) return res.status(404).json(KHONG_THAY);
    hs.an = true;
    res.json({ ok: true });
  });
`;

const NEN_66T = ma`
  const express = require('express');

  // ---- có sẵn, giữ nguyên ----
  const Y_KIEN = [];                  // { id, ma, noi_dung, nhom, ho_ten_ma, to_giac_mat, trang_thai, an }
  let soCuoi = 0;
  function taoMa() { soCuoi += 1; return 'HT' + String(soCuoi).padStart(4, '0'); }
  const NHOM = ['to-giac', 'phan-anh', 'gop-y'];
  function maHoa(chuoi) { return 'enc:v1:' + String(chuoi).length + ':…'; }   // đứng thay encrypt()
  // ---- hết phần có sẵn ----
`;

const STAFF_66 = ma`
  const STAFF = [
    { id: 1, username: 'lanhdao', hash: bcrypt.hashSync('Lanh-Dao#2026xa', 10), role: 'manager', is_active: true },
    { id: 2, username: 'canbo', hash: bcrypt.hashSync('Can-Bo#Hop7thu', 10), role: 'handler', is_active: true },
    { id: 3, username: 'nghiviec', hash: bcrypt.hashSync('Nghi-Viec#2025z', 10), role: 'handler', is_active: false },
  ];
  const DUMMY_HASH = bcrypt.hashSync('khong-bao-gio-trung-mat-khau-that', 10);
  const TRANG_THAI = ['moi', 'dang-xu-ly', 'da-xu-ly'];
`;

const NEN_66T2 = ma`
  const express = require('express');
  const bcrypt = require('bcryptjs');
  const jwt = require('jsonwebtoken');

  // ---- có sẵn, giữ nguyên ----
` + '\n' + STAFF_66 + '\n' + ma`
  const Y_KIEN = [
    { id: 1, ma: 'HT0001', noi_dung: 'Đèn đường hẻm 12 hỏng đã một tuần', nhom: 'phan-anh', ho_ten_ma: null, to_giac_mat: 0, trang_thai: 'moi', an: false },
    { id: 2, ma: 'HT0002', noi_dung: 'Tố cáo cán bộ phường nhận tiền', nhom: 'to-giac', ho_ten_ma: 'enc:v1:10:…', to_giac_mat: 1, trang_thai: 'moi', an: false },
    { id: 3, ma: 'HT0003', noi_dung: 'Có người lạ đột nhập kho hàng', nhom: 'to-giac', ho_ten_ma: 'enc:v1:11:…', to_giac_mat: null, trang_thai: 'moi', an: false },
    { id: 4, ma: 'HT0004', noi_dung: 'Góp ý giờ tiếp dân buổi chiều', nhom: 'gop-y', ho_ten_ma: null, to_giac_mat: 0, trang_thai: 'moi', an: false },
  ];
  // ---- hết phần có sẵn ----
`;

const NEN_66U = ma`
  const express = require('express');
  const bcrypt = require('bcryptjs');
  const jwt = require('jsonwebtoken');

  // ---- có sẵn, giữ nguyên ----
` + '\n' + STAFF_66 + '\n' + ma`
  const Y_KIEN = [];
  let soCuoi = 0;
  function taoMa() { soCuoi += 1; return 'HT' + String(soCuoi).padStart(4, '0'); }
  const NHOM = ['to-giac', 'phan-anh', 'gop-y'];
  function maHoa(chuoi) { return 'enc:v1:' + String(chuoi).length + ':…'; }
  function docThan(req, res, next) {             // đứng thay bộ đọc thân thật
    if (req.get('x-gia-lap') === 'json-hong') {
      return next(Object.assign(new SyntaxError('Unexpected token } in JSON at position 41'), { type: 'entity.parse.failed', status: 400 }));
    }
    next();
  }
  async function kiemKho() { return true; }
  // ---- hết phần có sẵn ----
`;

module.exports = {
  n: 66,
  muc_tieu: [
    'Ghép mười ngày của Phần 8 thành một máy chủ chạy được: route công dân, route cán bộ, giới hạn, kiểm dữ liệu, đăng nhập, phân quyền, phạm vi, xử lý lỗi',
    'Tự xếp thứ tự các lớp và giải thích vì sao lớp rẻ chặn trước lớp đắt',
    'Kiểm được những điểm hay hở khi ghép: trường lạ trong thân, khoá đếm lấy từ tiêu đề, vai trò đọc từ vé, mã tra cứu của tin đã ẩn',
    'So máy chủ mini với `server/src` của dự án để thấy dự án thêm những lớp nào, và vì sao'
  ],
  hoc: [
    { k: 'p', t: 'Mười ngày qua là từng mảnh: Node ([[56]]), Express ([[57]]), thiết kế API ([[58]]), chuỗi middleware ([[59]]), IP thật ([[60]]), giới hạn tần suất ([[61]]), kiểm dữ liệu ([[62]]), đăng nhập ([[63]]), phân quyền ([[64]]), lỗi và cấu hình ([[65]]). Hôm nay ghép thành **Hộp thư mini, phía máy chủ**: người dân gửi và tra cứu; cán bộ đăng nhập, xem, cập nhật; lãnh đạo ẩn tin rác. Đây là nửa còn lại của Hộp thư mini giao diện ở [[55]].' },

    { k: 'h', t: 'Bản vẽ: các lớp theo thứ tự' },
    { k: 'ma', ngon: 'text', t: ma`
      yêu cầu
       ├─ đọc thân (giới hạn cỡ, không nhận thân nén)            [[59]]
       ├─ POST /api/y-kien        giới hạn GỬI theo req.ip       [[60]] [[61]]
       │                          kiểm từng trường, allow-list    [[62]]
       │                          mã hoá trước khi lưu            [[65]]
       ├─ GET  /api/tra-cuu/:ma   một câu 404 cho mọi trường hợp  [[58]]
       ├─ POST /api/auth/login    giới hạn ĐĂNG NHẬP, một câu báo [[63]]
       ├─ /api/admin/...          requireAuth → authorize → phạm vi hồ sơ   [[63]] [[64]]
       ├─ GET  /api/health        chỉ { ok, db }                  [[65]]
       ├─ đuôi 404
       └─ bộ xử lý lỗi (4 tham số)                                [[65]]
    `.replace(/\[\[(\d+)\]\]/g, 'ngày $1') },
    { k: 'bang', dau: ['Phương thức', 'Đường', 'Ai gọi', 'Trả'], dong: [
      ['POST', '`/api/y-kien`', 'Người dân', '201 `{ ma }`; 400; 429 kèm `Retry-After`'],
      ['GET', '`/api/tra-cuu/:ma`', 'Người dân', '200 `{ ma, trang_thai }`; 404'],
      ['POST', '`/api/auth/login`', 'Cán bộ', '200 `{ token }`; 400; 401; 429'],
      ['GET', '`/api/admin/y-kien`', 'Mọi cán bộ', 'Danh sách trong phạm vi'],
      ['PATCH', '`/api/admin/y-kien/:id/trang-thai`', 'Mọi cán bộ', '200; 400; 404 nếu ngoài phạm vi'],
      ['PATCH', '`/api/admin/y-kien/:id/an`', 'Chỉ lãnh đạo', '200; 403; 404'],
      ['GET', '`/api/health`', 'Ai cũng gọi', '`{ ok, db }`']
    ] },
    { k: 'ds', t: [
      '**Lớp rẻ chặn trước lớp đắt.** Giới hạn tần suất đứng trước bước kiểm dữ liệu; đăng nhập đứng trước phân quyền; phân quyền đứng trước câu truy vấn. Kẻ phá phải trả giá ở lớp đầu, máy chủ không phải trả ở lớp cuối.',
      '**Đếm trước, kiểm sau.** Bộ đếm gửi tăng cả khi yêu cầu bị 400, như `express-rate-limit`: không thì kẻ dò có thể thử vô hạn các thân sai.',
      '**Tạo mã sau khi kiểm xong.** Yêu cầu bị từ chối không được “tiêu” mã tra cứu nào.',
      '**Một hàm phạm vi** cho danh sách, sửa trạng thái, ẩn tin. Thêm đường thứ tư thì gọi lại nó.'
    ] },

    { k: 'h', t: 'Ôn Phần 8 qua bảy luật' },
    { k: 'bang', dau: ['Luật (CLAUDE.md)', 'Nằm ở đâu trong máy chủ mini'], dong: [
      ['“Fail-safe, không fail-open.”', 'Thiếu `JWT_SECRET` thì ném lỗi trước `app.listen`; cờ tố giác mật `null` coi như có cờ'],
      ['“Kiểm ở backend, luôn luôn.”', 'Nội dung, nhóm, họ tên kiểm lại ở máy chủ dù giao diện ([[55]]) đã kiểm'],
      ['“IP chỉ lấy từ `req.ip`”', 'Bộ đếm gửi và đăng nhập lấy khoá từ `req.ip`, không đọc `X-Forwarded-For`'],
      ['“Không đặt secret vào biến `VITE_*`.”', 'Khoá ký vé chỉ ở `process.env` của máy chủ; giao diện không bao giờ cần nó'],
      ['“Allow-list, không deny-list.”', '`NHOM.includes`, `TRANG_THAI.includes`, danh sách vai trò, chỉ đọc ba trường của thân'],
      ['“Mọi giới hạn đếm phải atomic.”', 'Bộ đếm trong `Map`: đọc, lọc, đẩy liền một mạch không có `await` ở giữa, nên trong **một** tiến trình Node không bị chen ngang. Nhiều tiến trình hay đếm trong kho dữ liệu thì phải dùng câu `UPDATE` có điều kiện ([[72]])'],
      ['“Một bug một commit.”', 'Mỗi lỗ bạn vá trong ba bài dưới (trường lạ, khoá đếm, vai trò đọc từ vé…) là một commit riêng, kèm test đỏ trước ([[86]])']
    ] },
    { k: 'canh', t: 'Máy chủ mini **chưa** dùng thật được. Mọi thứ nằm trong bộ nhớ: khởi động lại là mất tin, bộ đếm về 0. Chưa có kho dữ liệu, chưa mã hoá thật, chưa có ô chống máy tự động, máy chủ cán bộ chưa tách ra mạng nội bộ, chưa có nhật ký ai xem hồ sơ nào. Phần 9 (MySQL) và Phần 10 lần lượt lấp những chỗ đó.' },
    { k: 'du-an', t: 'Đếm những gì dự án thật có lúc bạn đọc: `ls server/src/routes server/src/routes/admin | wc -l` (số tệp route), `grep -rnoE "router\\.(get|post|put|patch|delete)\\(" server/src/routes | wc -l` (số đường, lệnh này có trong CLAUDE.md). Mở `server/src/index.js`, liệt kê theo thứ tự các `app.use(...)` trước dòng `app.use(\'/api/admin\', adminRouter)`. Lớp nào máy chủ mini không có?' }
  ],
  lam: [
    { k: 'thu', id: '66t', loai: 'express',
      de: 'Phía **người dân**. (1) `POST /api/y-kien`, đi qua bộ giới hạn gửi tự viết: tối đa **3** yêu cầu mỗi `req.ip` trong 15 phút, đếm **mọi** yêu cầu (kể cả bị 400); quá thì 429 `{ error: \'Bà con gửi nhiều quá. Vui lòng thử lại sau ít phút.\' }` kèm tiêu đề `Retry-After: 900`. Kiểm theo thứ tự: thân không phải đối tượng thường (mảng cũng không được) → 400 `{ error: \'Dữ liệu gửi lên không hợp lệ.\' }`; `noi_dung` không phải chuỗi hoặc sau khi cắt khoảng trắng không dài 10–2000 ký tự → 400 `{ error: \'Nội dung cần từ 10 đến 2000 ký tự.\' }`; `nhom` không thuộc `NHOM` → 400 `{ error: \'Nhóm không hợp lệ.\' }`; `ho_ten` có mặt (khác `undefined`/`null`) mà không phải chuỗi hoặc dài quá 100 → 400 `{ error: \'Họ tên không hợp lệ.\' }`. Hợp lệ thì lưu `{ id, ma: taoMa(), noi_dung, nhom, ho_ten_ma, to_giac_mat, trang_thai: \'moi\', an: false }` (họ tên rỗng thì `ho_ten_ma` là `null`, có thì `maHoa(...)`; `to_giac_mat` là 1 nếu nội dung có “cán bộ”, không phân biệt hoa thường), trả 201 `{ ma }`. Chỉ đọc ba trường trên; không trải `...req.body`. (2) `GET /api/tra-cuu/:ma`: chuẩn hoá mã (cắt, viết hoa); mã đúng dạng `HT` + 4 số, có, chưa ẩn → `{ ma, trang_thai }`; mọi trường hợp khác → 404 `{ error: \'Không tìm thấy mã này.\' }`.',
      mau: NEN_66T + '\n' + ma`
        const app = express();
        app.use(express.json());

        const NHOM_TEN = { 'to-giac': 'Tố giác', 'phan-anh': 'Phản ánh', 'gop-y': 'Góp ý' };
        const luot = {};

        app.post('/api/y-kien', (req, res) => {
          const ip = req.get('x-forwarded-for') || req.ip;
          luot[ip] = (luot[ip] || 0) + 1;
          if (luot[ip] > 3) return res.status(429).json({ error: 'Bà con gửi nhiều quá. Vui lòng thử lại sau ít phút.' });
          const hang = { ...req.body, id: Y_KIEN.length + 1, ma: taoMa(), trang_thai: 'moi' };
          if (!hang.noi_dung || hang.noi_dung.length < 10) return res.status(400).json({ error: 'Nội dung cần từ 10 đến 2000 ký tự.' });
          if (!NHOM_TEN[hang.nhom]) return res.status(400).json({ error: 'Nhóm không hợp lệ.' });
          Y_KIEN.push(hang);
          res.status(201).json({ ma: hang.ma });
        });

        app.get('/api/tra-cuu/:ma', (req, res) => {
          const hs = Y_KIEN.find((h) => h.ma === req.params.ma);
          if (!hs) return res.status(404).json({ error: 'Không tìm thấy mã này.' });
          if (hs.an) return res.status(410).json({ error: 'Tin đã bị ẩn.' });
          res.json(hs);
        });

        app.listen(4000);
      `,
      giai: NEN_66T + '\n' + ma`
        const app = express();
        app.use(express.json());
      ` + '\n' + CONG_DAN_66 + '\n' + ma`
        app.listen(4000);
      `,
      giai_thich: 'Bản mẫu gom đủ các lỗ hay gặp khi ghép: khoá đếm lấy từ `X-Forwarded-For` (tự khai là thoát giới hạn), trải `...req.body` nên người gửi tự đặt `an: true`, `to_giac_mat: 0`, hay `trang_thai`; tra cứu nhóm bằng đối tượng thường (`constructor` lọt qua); tạo mã trước khi kiểm (mã bị tiêu cho yêu cầu hỏng); không cắt khoảng trắng; trả 410 cho tin đã ẩn (xác nhận mã từng có thật); và trả nguyên hàng, kể cả nội dung và họ tên đã mã hoá, cho bất kỳ ai cầm mã.',
      goi_y: ['Khoá đếm là `req.ip`; lưu mảng thời điểm trong một `Map`, lọc bỏ những thời điểm quá 15 phút.', 'Dựng hàng mới bằng tay từ đúng ba trường đã kiểm; `ma: taoMa()` đặt sau mọi bước kiểm.', 'Tra cứu: `/^HT\\d{4}$/.test(ma)` rồi `find((h) => h.ma === ma && !h.an)`; mọi nhánh hỏng trả cùng một câu.'],
      mau_yc: [
        { method: 'POST', url: '/api/y-kien', body: { noi_dung: 'Đèn đường hẻm 12 hỏng đã một tuần', nhom: 'phan-anh' }, ten: 'gửi' },
        { method: 'POST', url: '/api/y-kien', body: { noi_dung: 'Tin thử có trường lạ ở thân', nhom: 'gop-y', an: true }, ten: 'trường lạ' },
        { method: 'GET', url: '/api/tra-cuu/HT0001', ten: 'tra cứu' }
      ],
      kiem: [
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { noi_dung: 'Đèn đường hẻm 12 hỏng đã một tuần', nhom: 'phan-anh' } }, trang_thai: 201, json_co: { ma: 'HT0001' } },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { noi_dung: 'Tố cáo cán bộ phường nhận tiền', nhom: 'to-giac', ho_ten: 'Lê Thị Hoa', trang_thai: 'da-xu-ly', an: true, to_giac_mat: 0 } }, trang_thai: 201, json_co: { ma: 'HT0002' }, khong_co_chu: 'Lê Thị Hoa' },
        { yeu_cau: { method: 'GET', url: '/api/tra-cuu/HT0002' }, trang_thai: 200, json_co: { ma: 'HT0002', trang_thai: 'moi' }, khong_co_chu: 'phường', bao: 'Trường lạ trong thân (trang_thai, an) bị bỏ qua; tra cứu không trả nội dung.' },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { noi_dung: 'ngắn quá', nhom: 'gop-y' }, ip: '198.51.100.7' }, trang_thai: 400, json_co: { error: 'Nội dung cần từ 10 đến 2000 ký tự.' } },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { noi_dung: '   ngắn   ', nhom: 'gop-y' }, ip: '198.51.100.7' }, trang_thai: 400, bao: 'Cắt khoảng trắng trước khi đo.' },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { noi_dung: 'Nội dung đủ dài để qua bước đầu', nhom: 'constructor' }, ip: '198.51.100.8' }, trang_thai: 400, json_co: { error: 'Nhóm không hợp lệ.' }, bao: 'Allow-list bằng mảng, không tra đối tượng thường.' },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { noi_dung: 12345678901, nhom: 'gop-y' }, ip: '198.51.100.8' }, trang_thai: 400 },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { noi_dung: 'Nội dung đủ dài để qua bước đầu', nhom: 'gop-y', ho_ten: 42 }, ip: '198.51.100.8' }, trang_thai: 400, json_co: { error: 'Họ tên không hợp lệ.' } },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: [1, 2], ip: '198.51.100.9' }, trang_thai: 400, json_co: { error: 'Dữ liệu gửi lên không hợp lệ.' } },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { noi_dung: 'Góp ý giờ tiếp dân buổi chiều', nhom: 'gop-y' } }, trang_thai: 201, json_co: { ma: 'HT0003' }, bao: 'Yêu cầu bị từ chối không tiêu mã nào.' },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { noi_dung: 'Lần gửi thứ tư từ cùng một máy', nhom: 'gop-y' } }, trang_thai: 429, tieu_de: { 'retry-after': '900' } },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { noi_dung: 'Lần gửi thứ năm, tự khai địa chỉ', nhom: 'gop-y' }, headers: { 'x-forwarded-for': '198.51.100.99' } }, trang_thai: 429, bao: 'Khoá đếm là req.ip, không phải tiêu đề tự khai.' },
        { yeu_cau: { method: 'GET', url: '/api/tra-cuu/ht0001' }, trang_thai: 200, json_co: { ma: 'HT0001' }, khong_co_chu: 'Đèn đường' },
        { yeu_cau: { method: 'GET', url: '/api/tra-cuu/HT9999' }, trang_thai: 404, json_co: { error: 'Không tìm thấy mã này.' } },
        { yeu_cau: { method: 'GET', url: '/api/tra-cuu/abc' }, trang_thai: 404, json_co: { error: 'Không tìm thấy mã này.' } }
      ] },
    { k: 'thu', id: '66t2', loai: 'express',
      env: { JWT_SECRET: K66 },
      de: 'Phía **cán bộ**. Đầu tệp: đọc `process.env.JWT_SECRET`, cắt khoảng trắng, ngắn hơn 32 ký tự thì `throw` (không khởi động). (1) `POST /api/auth/login` với `{ username, password }`, qua giới hạn 5 lượt mỗi `req.ip` trong 15 phút (quá thì 429 `{ error: \'Thử đăng nhập quá nhiều lần. Vui lòng đợi 15 phút.\' }`): hai trường không phải chuỗi khác rỗng → 400 `{ error: \'Thiếu tên đăng nhập hoặc mật khẩu.\' }`; sai tên, sai mật khẩu, hay tài khoản `is_active: false` → **cùng** 401 `{ error: \'Tên đăng nhập hoặc mật khẩu không đúng.\' }` (luôn so một lần, dùng `DUMMY_HASH` khi không có tên); đúng → `{ token }` ký `{ sub: id, role }` hạn `8h`. (2) `requireAuth`: vé ở `Authorization: Bearer …`; `jwt.verify` hỏng, `sub` không phải số nguyên, không có trong `STAFF` hay đã nghỉ → 401 `{ error: \'Chưa đăng nhập.\' }`; được thì `req.staff = { id, role }` với `role` đọc **từ `STAFF`**. (3) `authorize(...roles)` như [[64]]. (4) Phạm vi một chỗ: tin `an` thì không ai thấy; lãnh đạo thấy phần còn lại; cán bộ chỉ thấy tin có `to_giac_mat` bằng 0 (`null` coi như 1). (5) `GET /api/admin/y-kien` → mảng `{ id, ma, nhom, trang_thai }` trong phạm vi. (6) `PATCH /api/admin/y-kien/:id/trang-thai` (mọi cán bộ): ngoài phạm vi → 404 `{ error: \'Không tìm thấy ý kiến.\' }`; `trang_thai` không thuộc `TRANG_THAI` → 400 `{ error: \'Trạng thái không hợp lệ.\' }`; được → `{ ok: true }`. (7) `PATCH /api/admin/y-kien/:id/an`: chỉ lãnh đạo; ngoài phạm vi → 404; được → `{ ok: true }`.',
      mau: NEN_66T2 + '\n' + ma`
        const app = express();
        app.use(express.json());
        const KHOA = process.env.JWT_SECRET || 'khoa-tam-cho-may-ca-nhan';

        app.post('/api/auth/login', (req, res) => {
          const { username, password } = req.body;
          const cb = STAFF.find((s) => s.username === username);
          if (!cb) return res.status(401).json({ error: 'Không có tài khoản này.' });
          if (!bcrypt.compareSync(password, cb.hash)) return res.status(401).json({ error: 'Sai mật khẩu.' });
          res.json({ token: jwt.sign({ sub: cb.id, role: cb.role }, KHOA, { expiresIn: '8h' }) });
        });

        function requireAuth(req, res, next) {
          const tai = jwt.decode(String(req.get('authorization') || '').replace('Bearer ', ''));
          if (!tai) return res.status(401).json({ error: 'Chưa đăng nhập.' });
          req.staff = { id: tai.sub, role: tai.role };
          next();
        }

        app.get('/api/admin/y-kien', requireAuth, (req, res) => {
          const ds = Y_KIEN.filter((h) => req.staff.role !== 'handler' || h.to_giac_mat !== 1);
          res.json(ds.map((h) => ({ id: h.id, ma: h.ma, nhom: h.nhom, trang_thai: h.trang_thai })));
        });

        app.patch('/api/admin/y-kien/:id/trang-thai', requireAuth, (req, res) => {
          const hs = Y_KIEN.find((h) => h.id === Number(req.params.id));
          if (!hs) return res.status(404).json({ error: 'Không tìm thấy ý kiến.' });
          hs.trang_thai = req.body.trang_thai;
          res.json({ ok: true });
        });

        app.patch('/api/admin/y-kien/:id/an', requireAuth, (req, res) => {
          if (req.staff.role !== 'admin' && req.staff.role !== 'manager') return res.status(403).json({ error: 'Bạn không có quyền thực hiện thao tác này.' });
          Y_KIEN.find((h) => h.id === Number(req.params.id)).an = true;
          res.json({ ok: true });
        });

        app.listen(4000);
      `,
      giai: NEN_66T2 + '\n' + ma`
        const app = express();
        app.use(express.json());
      ` + '\n' + CAN_BO_66 + '\n' + ma`
        app.listen(4000);
      `,
      giai_thich: 'Bản mẫu: khoá dự phòng khi thiếu biến môi trường ([[65]]); hai câu báo đăng nhập khác nhau nên dò được tên tài khoản, và tài khoản đã nghỉ vẫn vào được; `jwt.decode` thay cho `jwt.verify` nên vé ký bằng khoá bất kỳ, vé hết hạn đều qua; vai trò đọc từ vé nên vé cũ cấp lúc còn là lãnh đạo vẫn mang quyền lãnh đạo; cờ `null` lộ; sửa trạng thái không kiểm phạm vi lẫn giá trị. Mỗi lỗi là một ngày của Phần 8.',
      goi_y: ['`requireAuth` làm hai việc: `jwt.verify` (trong `try/catch`), rồi tìm lại cán bộ trong `STAFF` để lấy `role` và `is_active` mới nhất.', 'Viết `xemDuoc(staff, hs)` một lần; danh sách, sửa trạng thái, ẩn tin đều gọi nó.', 'Đăng nhập: `bcrypt.compareSync(password, cb ? cb.hash : DUMMY_HASH)`, rồi một điều kiện gộp `!cb || !dung || !cb.is_active`.'],
      mau_yc: [
        { method: 'POST', url: '/api/auth/login', body: { username: 'canbo', password: 'Can-Bo#Hop7thu' }, ip: '198.51.100.21', ten: 'đăng nhập' },
        { method: 'GET', url: '/api/admin/y-kien', headers: B(VE.CB), ten: 'danh sách (vé cán bộ)' },
        { method: 'PATCH', url: '/api/admin/y-kien/4/an', headers: B(VE.CU), ten: 'ẩn tin bằng vé cũ' }
      ],
      kiem: [
        { yeu_cau: { method: 'POST', url: '/api/auth/login', body: { username: 'canbo', password: 'Can-Bo#Hop7thu' }, ip: '198.51.100.21' }, trang_thai: 200, json_co: { token: '*' } },
        { yeu_cau: { method: 'POST', url: '/api/auth/login', body: { username: 'canbo', password: 'doan-bua-1234' }, ip: '198.51.100.22' }, trang_thai: 401, json_co: { error: 'Tên đăng nhập hoặc mật khẩu không đúng.' } },
        { yeu_cau: { method: 'POST', url: '/api/auth/login', body: { username: 'nguoila', password: 'doan-bua-1234' }, ip: '198.51.100.23' }, trang_thai: 401, json_co: { error: 'Tên đăng nhập hoặc mật khẩu không đúng.' }, bao: 'Cùng một câu cho tên không có.' },
        { yeu_cau: { method: 'POST', url: '/api/auth/login', body: { username: 'nghiviec', password: 'Nghi-Viec#2025z' }, ip: '198.51.100.24' }, trang_thai: 401, json_co: { error: 'Tên đăng nhập hoặc mật khẩu không đúng.' }, bao: 'Tài khoản đã nghỉ không đăng nhập được.' },
        { yeu_cau: { method: 'POST', url: '/api/auth/login', body: { username: ['canbo'], password: 'x' }, ip: '198.51.100.25' }, trang_thai: 400 },
        { yeu_cau: { method: 'POST', url: '/api/auth/login', body: { username: 'canbo', password: 'sai-1' }, ip: '198.51.100.30' }, trang_thai: 401 },
        { yeu_cau: { method: 'POST', url: '/api/auth/login', body: { username: 'canbo', password: 'sai-2' }, ip: '198.51.100.30' }, trang_thai: 401 },
        { yeu_cau: { method: 'POST', url: '/api/auth/login', body: { username: 'canbo', password: 'sai-3' }, ip: '198.51.100.30' }, trang_thai: 401 },
        { yeu_cau: { method: 'POST', url: '/api/auth/login', body: { username: 'canbo', password: 'sai-4' }, ip: '198.51.100.30' }, trang_thai: 401 },
        { yeu_cau: { method: 'POST', url: '/api/auth/login', body: { username: 'canbo', password: 'sai-5' }, ip: '198.51.100.30' }, trang_thai: 401 },
        { yeu_cau: { method: 'POST', url: '/api/auth/login', body: { username: 'canbo', password: 'Can-Bo#Hop7thu' }, ip: '198.51.100.30' }, trang_thai: 429, bao: 'Lượt thứ sáu từ cùng địa chỉ bị chặn, kể cả mật khẩu đúng.' },
        { yeu_cau: { method: 'GET', url: '/api/admin/y-kien' }, trang_thai: 401, json_co: { error: 'Chưa đăng nhập.' } },
        { ten: 'GET /api/admin/y-kien bằng vé ký bằng khoá khác → 401', yeu_cau: { method: 'GET', url: '/api/admin/y-kien', headers: B(VE.SAI) }, trang_thai: 401, bao: 'Phải kiểm chữ ký (verify), không chỉ đọc (decode).' },
        { ten: 'GET /api/admin/y-kien bằng vé đã hết hạn → 401', yeu_cau: { method: 'GET', url: '/api/admin/y-kien', headers: B(VE.HET) }, trang_thai: 401 },
        { ten: 'GET /api/admin/y-kien bằng vé của tài khoản đã nghỉ → 401', yeu_cau: { method: 'GET', url: '/api/admin/y-kien', headers: B(VE.NV) }, trang_thai: 401 },
        { ten: 'GET /api/admin/y-kien bằng vé cán bộ → 200, thấy tin 1 và 4', yeu_cau: { method: 'GET', url: '/api/admin/y-kien', headers: B(VE.CB) }, trang_thai: 200, json_co: { length: 2, 0: { id: 1 }, 1: { id: 4 } }, bao: 'Tin tố giác mật và tin có cờ null đều ẩn với cán bộ.' },
        { ten: 'GET /api/admin/y-kien bằng vé lãnh đạo → 200, thấy 4 tin', yeu_cau: { method: 'GET', url: '/api/admin/y-kien', headers: B(VE.LD) }, trang_thai: 200, json_co: { length: 4 } },
        { ten: 'PATCH /api/admin/y-kien/2/trang-thai bằng vé cán bộ → 404', yeu_cau: { method: 'PATCH', url: '/api/admin/y-kien/2/trang-thai', headers: B(VE.CB), body: { trang_thai: 'dang-xu-ly' } }, trang_thai: 404, json_co: { error: 'Không tìm thấy ý kiến.' } },
        { ten: 'PATCH /api/admin/y-kien/1/trang-thai bằng vé cán bộ, trạng thái lạ → 400', yeu_cau: { method: 'PATCH', url: '/api/admin/y-kien/1/trang-thai', headers: B(VE.CB), body: { trang_thai: 'xong-roi' } }, trang_thai: 400, json_co: { error: 'Trạng thái không hợp lệ.' } },
        { ten: 'PATCH /api/admin/y-kien/1/trang-thai bằng vé cán bộ → 200', yeu_cau: { method: 'PATCH', url: '/api/admin/y-kien/1/trang-thai', headers: B(VE.CB), body: { trang_thai: 'dang-xu-ly' } }, trang_thai: 200, json_co: { ok: true } },
        { ten: 'PATCH /api/admin/y-kien/4/an bằng vé cán bộ → 403', yeu_cau: { method: 'PATCH', url: '/api/admin/y-kien/4/an', headers: B(VE.CB) }, trang_thai: 403 },
        { ten: 'PATCH /api/admin/y-kien/4/an bằng vé cũ ghi “admin” của cán bộ 2 → 403', yeu_cau: { method: 'PATCH', url: '/api/admin/y-kien/4/an', headers: B(VE.CU) }, trang_thai: 403, bao: 'Vai trò đọc từ bảng STAFF, không từ vé.' },
        { ten: 'PATCH /api/admin/y-kien/4/an bằng vé lãnh đạo → 200', yeu_cau: { method: 'PATCH', url: '/api/admin/y-kien/4/an', headers: B(VE.LD) }, trang_thai: 200, json_co: { ok: true } },
        { ten: 'GET /api/admin/y-kien bằng vé lãnh đạo → tin đã ẩn không còn', yeu_cau: { method: 'GET', url: '/api/admin/y-kien', headers: B(VE.LD) }, trang_thai: 200, json_co: { length: 3 } },
        { ten: 'GET /api/admin/y-kien bằng vé cán bộ → chỉ còn tin 1, đang xử lý', yeu_cau: { method: 'GET', url: '/api/admin/y-kien', headers: B(VE.CB) }, trang_thai: 200, json_co: { length: 1, 0: { id: 1, trang_thai: 'dang-xu-ly' } } }
      ] },
    { k: 'may', tieu: 'Chạy máy chủ mini bằng Express thật', buoc: [
      'Tạo thư mục mới ngoài kho dự án: `mkdir hop-thu-mini && cd hop-thu-mini && npm init -y && npm install express bcryptjs jsonwebtoken`.',
      'Dán lời giải của 66u vào `server.js` (mã dùng `require`, Node chạy thẳng được). Xoá dòng `app.use(docThan)` và đổi `express.json()` thành `express.json({ limit: \'100kb\' })`: ở Express thật, chính bộ đọc này báo lỗi `entity.parse.failed` khi JSON hỏng.',
      'Sinh khoá thử (không dùng cho máy nào khác): `export JWT_SECRET=$(node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))")`, rồi `node server.js`. Thử chạy lại **không** có biến đó: máy chủ phải dừng.',
      'Gửi thử: `curl -s -X POST localhost:4000/api/y-kien -H "Content-Type: application/json" -d \'{"noi_dung":"Đèn đường hẻm 12 hỏng","nhom":"phan-anh"}\'`. Gửi bốn lần: lần thứ tư trả gì? Thêm `-H "X-Forwarded-For: 198.51.100.99"`: có thoát giới hạn không?',
      'Đăng nhập bằng `curl` lấy vé, rồi gọi `GET /api/admin/y-kien` với `-H "Authorization: Bearer <vé>"`.'
    ] },
    { k: 'tu-luan', id: '66v', de: 'Bạn được giao đưa máy chủ mini lên phục vụ một xã. Liệt kê năm việc phải làm thêm, xếp theo mức quan trọng với **người tố giác**, mỗi việc một câu nói vì sao. Gợi ý: nhìn lại bảng “Ba mức phản ứng” ở [[65]], phần cảnh báo ở trên, và đề cương Phần 9–10.',
      goi_y: 'Ví dụ: mã hoá danh tính thật bằng khoá trong biến môi trường, thiếu khoá thì từ chối tin có danh tính; kho dữ liệu thật với bộ đếm atomic (câu `UPDATE` có điều kiện) để giới hạn không lách được bằng yêu cầu song song; tách máy chủ cán bộ ra mạng nội bộ; nhật ký ai xem hồ sơ nào, ghi trước khi trả dữ liệu; mã PIN đi kèm mã tra cứu; ô chống máy tự động; sao lưu có mã hoá.' }
  ],
  kiem: [
    { id: '66a', hoi: 'Bộ đếm lượt gửi của máy chủ mini lấy khoá từ đâu?', chon: ['Tiêu đề `X-Forwarded-For`', 'Thân yêu cầu', '`req.ip`, đã qua `trust proxy` đặt đúng số chặng', 'Tiêu đề `User-Agent`'], dung: 2, giai: '“IP chỉ lấy từ `req.ip`” ([[60]]).' },
    { id: '66b', hoi: 'Người gửi thêm `"an": true, "trang_thai": "da-xu-ly"` vào thân. Máy chủ mini làm gì?', chon: ['Bỏ qua: chỉ đọc ba trường đã liệt kê, không trải `...req.body`', 'Lưu nguyên', 'Trả 500', 'Khoá IP người gửi'], dung: 0, giai: 'Allow-list trường ([[62]]).' },
    { id: '66c', hoi: 'Vì sao kiểm nhóm bằng `NHOM.includes(nhom)` mà không bằng `NHOM_TEN[nhom]`?', chon: ['Cho nhanh', 'Vì đối tượng không có khoá chuỗi', 'Vì `includes` phân biệt hoa thường', 'Tra đối tượng thường gặp cả thuộc tính thừa kế như `constructor`; mảng chỉ khớp phần tử thật'], dung: 3, giai: 'Allow-list phải đúng là danh sách.' },
    { id: '66d', hoi: 'Vé ghi `role: \'admin\'` nhưng bảng `STAFF` nay ghi `handler` (vừa bị hạ quyền). Máy chủ tin bên nào?', chon: ['Vé, vì đã ký', 'Bảng: đọc lại mỗi yêu cầu, vé chỉ nói “ai”', 'Bên nào cao hơn', 'Từ chối cả hai'], dung: 1, giai: '[[63]]: requireAuth hỏi kho mỗi yêu cầu.' },
    { id: '66e', hoi: 'Cán bộ sửa trạng thái một tin tố giác mật (ngoài phạm vi). Mã trả về?', chon: ['403', '404: không xem được thì không sửa được, và không xác nhận tin có thật', '400', '200 nhưng không đổi gì'], dung: 1, giai: '[[64]].' },
    { id: '66f', hoi: 'Khởi động lại máy chủ mini thì sao?', chon: ['Không sao', 'Chỉ mất vé đăng nhập', 'Chỉ mất bộ đếm', 'Mất mọi tin và bộ đếm về 0, vì tất cả nằm trong bộ nhớ; Phần 9 chuyển sang MySQL'], dung: 3, giai: 'Đó là lý do có Phần 9.' },
    { id: '66g', hoi: 'Bộ đếm trong `Map` (đọc, lọc, đẩy liền một mạch, không `await` ở giữa) có bị hai yêu cầu chen nhau trong **một** tiến trình Node không?', chon: ['Không: JavaScript chạy một luồng, đoạn không có `await` chạy trọn; nhiều tiến trình hay đếm trong kho thì cần `UPDATE` có điều kiện', 'Có, luôn luôn', 'Chỉ khi dùng `var`', 'Chỉ trên Windows'], dung: 0, giai: '“Mọi giới hạn đếm phải atomic.” ([[72]]).' },
    { id: '66h', hoi: 'Thiếu `JWT_SECRET`, máy chủ mini làm gì?', chon: ['Dùng khoá tạm', 'Chạy, tắt đăng nhập', 'Ném lỗi trước `app.listen`: không khởi động', 'Hỏi người dùng'], dung: 2, giai: '“Fail-safe, không fail-open.” ([[65]]).' }
  ],
  them: [
    { k: 'thu', id: '66u', loai: 'express', cao: true,
      env: { JWT_SECRET: K66 },
      de: 'Ghép **cả hai nửa** thành một máy chủ: `app.use(docThan)` đầu tiên; toàn bộ yêu cầu của 66t (người dân) và 66t2 (cán bộ) trên cùng mảng `Y_KIEN` (bắt đầu rỗng); thêm `GET /api/health` → `{ ok, db }` từ `await kiemKho()`; đuôi 404 `{ error: \'Endpoint không tồn tại.\' }`; bộ xử lý lỗi bốn tham số: `entity.parse.failed` → 400 `{ error: \'Dữ liệu gửi lên không đúng định dạng.\' }`, còn lại ghi `console.error` rồi 500 `{ error: \'Lỗi máy chủ. Vui lòng thử lại sau.\' }`. Bộ chấm đi trọn một vòng: người dân gửi, cán bộ xử lý, lãnh đạo ẩn, người dân tra cứu.',
      mau: NEN_66U + '\n' + ma`
        const app = express();
        app.use(express.json());
        app.use(docThan);
        // TODO: ghép phần người dân (66t) và phần cán bộ (66t2) vào đây

        app.get('/api/health', async (req, res) => res.json({ ok: true, db: await kiemKho(), phien_ban: '0.1.0' }));
        app.use((err, req, res, next) => res.status(500).json({ error: err.message }));
        app.listen(4000);
      `,
      giai: NEN_66U + '\n' + ma`
        const app = express();
        app.use(express.json());
        app.use(docThan);
      ` + '\n' + CONG_DAN_66 + '\n' + CAN_BO_66 + '\n' + ma`
        app.get('/api/health', async (req, res) => {
          const db = await kiemKho();
          res.json({ ok: db, db });
        });

        app.use((req, res) => res.status(404).json({ error: 'Endpoint không tồn tại.' }));

        app.use((err, req, res, next) => {
          if (err.type === 'entity.parse.failed') {
            return res.status(400).json({ error: 'Dữ liệu gửi lên không đúng định dạng.' });
          }
          console.error('Lỗi không xử lý:', err.message);
          res.status(500).json({ error: 'Lỗi máy chủ. Vui lòng thử lại sau.' });
        });

        app.listen(4000);
      `,
      giai_thich: 'Ghép xong, các luật gặp nhau ở những chỗ không bài riêng nào thử được: tin có “cán bộ” được **máy chủ** tự gắn cờ lúc nhận, nên cán bộ không thấy dù người gửi khai gì; trạng thái cán bộ cập nhật hiện ra ở trang tra cứu; tin lãnh đạo ẩn thì mã tra cứu trả đúng câu 404 như mã không có. Một hàm phạm vi, một câu 404, một bộ xử lý lỗi: càng ít chỗ quyết định, càng ít chỗ lệch nhau.',
      goi_y: ['Bắt đầu bằng lời giải 66t và 66t2 của bạn; chỉ cần một `const app`, một `app.listen`.', 'Đuôi 404 và bộ xử lý lỗi đứng **sau** mọi route.', 'Gắn cờ `to_giac_mat` ở máy chủ từ nội dung; không đọc trường đó từ thân.'],
      mau_yc: [
        { method: 'POST', url: '/api/y-kien', body: { noi_dung: 'Tố cáo cán bộ địa chính đòi tiền', nhom: 'to-giac', to_giac_mat: 0 }, ten: 'gửi tố giác' },
        { method: 'GET', url: '/api/admin/y-kien', headers: B(VE.CB), ten: 'cán bộ xem' },
        { method: 'GET', url: '/api/health', ten: 'sức khoẻ' }
      ],
      kiem: [
        { yeu_cau: { method: 'GET', url: '/api/health' }, trang_thai: 200, json_co: { ok: true, db: true }, khong_co_chu: 'phien_ban' },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { noi_dung: 'Tố cáo cán bộ địa chính đòi tiền', nhom: 'to-giac', ho_ten: 'Trần Văn Ba', to_giac_mat: 0 } }, trang_thai: 201, json_co: { ma: 'HT0001' } },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { noi_dung: 'Cống thoát nước tắc ở chợ', nhom: 'phan-anh' } }, trang_thai: 201, json_co: { ma: 'HT0002' } },
        { ten: 'Cán bộ xem danh sách → chỉ thấy tin 2', yeu_cau: { method: 'GET', url: '/api/admin/y-kien', headers: B(VE.CB) }, trang_thai: 200, json_co: { length: 1, 0: { id: 2 } }, bao: 'Cờ tố giác mật do máy chủ gắn, người gửi không tự tắt được.' },
        { ten: 'Lãnh đạo xem danh sách → thấy 2 tin', yeu_cau: { method: 'GET', url: '/api/admin/y-kien', headers: B(VE.LD) }, trang_thai: 200, json_co: { length: 2 } },
        { ten: 'Cán bộ sửa tin 1 (ngoài phạm vi) → 404', yeu_cau: { method: 'PATCH', url: '/api/admin/y-kien/1/trang-thai', headers: B(VE.CB), body: { trang_thai: 'da-xu-ly' } }, trang_thai: 404 },
        { ten: 'Cán bộ cập nhật tin 2 → 200', yeu_cau: { method: 'PATCH', url: '/api/admin/y-kien/2/trang-thai', headers: B(VE.CB), body: { trang_thai: 'da-xu-ly' } }, trang_thai: 200 },
        { yeu_cau: { method: 'GET', url: '/api/tra-cuu/HT0002' }, trang_thai: 200, json_co: { ma: 'HT0002', trang_thai: 'da-xu-ly' }, bao: 'Người dân thấy trạng thái cán bộ vừa cập nhật.' },
        { ten: 'Lãnh đạo ẩn tin 2 → 200', yeu_cau: { method: 'PATCH', url: '/api/admin/y-kien/2/an', headers: B(VE.LD) }, trang_thai: 200 },
        { yeu_cau: { method: 'GET', url: '/api/tra-cuu/HT0002' }, trang_thai: 404, json_co: { error: 'Không tìm thấy mã này.' }, bao: 'Tin đã ẩn: cùng câu với mã không có.' },
        { yeu_cau: { method: 'GET', url: '/api/tra-cuu/HT0001' }, trang_thai: 200, json_co: { trang_thai: 'moi' }, khong_co_chu: 'Trần Văn Ba' },
        { yeu_cau: { method: 'POST', url: '/api/auth/login', body: { username: 'lanhdao', password: 'Lanh-Dao#2026xa' }, ip: '198.51.100.40' }, trang_thai: 200, json_co: { token: '*' } },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { noi_dung: 'x' }, headers: { 'x-gia-lap': 'json-hong' }, ip: '198.51.100.41' }, trang_thai: 400, json_co: { error: 'Dữ liệu gửi lên không đúng định dạng.' }, khong_co_chu: 'Unexpected' },
        { yeu_cau: { method: 'GET', url: '/api/khong-co' }, trang_thai: 404, json_co: { error: 'Endpoint không tồn tại.' } },
        { ma_co: 'process.env.JWT_SECRET', bao: 'Khoá ký vé đọc từ biến môi trường.' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'Express: Production best practices: security', url: 'https://expressjs.com/en/advanced/best-practice-security.html', loai: 'doc' },
      { ten: 'OWASP: REST Security Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html', loai: 'doc' },
      { ten: 'OWASP API Security Top 10', url: 'https://owasp.org/API-Security/', loai: 'doc' },
      { ten: 'curl: tài liệu dòng lệnh', url: 'https://curl.se/docs/manpage.html', loai: 'doc' },
      { ten: 'YouTube: build a REST API with Express (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=build+rest+api+express+jwt+authorization', loai: 'video' }
    ] }
  ]
};
