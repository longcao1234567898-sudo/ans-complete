'use strict';
const { ma } = require('../../cong-cu');

const DS_64T2 = [
  { id: 1, to_giac_mat: 0, ngoai_tham_quyen: 0, nhom: 1 },
  { id: 2, to_giac_mat: 1, ngoai_tham_quyen: 0, nhom: 2 },
  { id: 3, to_giac_mat: 0, ngoai_tham_quyen: 1, nhom: null },
  { id: 4, to_giac_mat: null, ngoai_tham_quyen: 0, nhom: null },
  { id: 5, to_giac_mat: 0, ngoai_tham_quyen: 0, nhom: 2 },
  { id: 6, ngoai_tham_quyen: 0, nhom: 3 }
];

const NEN_64U = ma`
  const express = require('express');

  // ---- có sẵn, giữ nguyên ----
  const STAFF = [
    { id: 1, role: 'admin' },
    { id: 2, role: 'handler' },
    { id: 3, role: 'manager' },
    { id: 9, role: 'superadmin' },        // vai trò lạ: ai đó sửa tay trong kho
  ];
  const HO_SO = [
    { id: 1, tieu_de: 'Đèn đường hẻm 12 hỏng', ho_ten: 'Trần Văn Ba', to_giac_mat: 0, ngoai_tham_quyen: 0, nhom: 1, giao_cho: null },
    { id: 2, tieu_de: 'Tố cáo cán bộ nhận tiền', ho_ten: 'Lê Thị Hoa', to_giac_mat: 1, ngoai_tham_quyen: 0, nhom: 2, giao_cho: null },
    { id: 3, tieu_de: 'Tranh chấp ranh đất', ho_ten: null, to_giac_mat: 0, ngoai_tham_quyen: 1, nhom: null, giao_cho: null },
    { id: 4, tieu_de: 'Lấn chiếm vỉa hè', ho_ten: 'Phạm Văn Tư', to_giac_mat: null, ngoai_tham_quyen: 0, nhom: null, giao_cho: null },
    { id: 5, tieu_de: 'Ồn ào ban đêm', ho_ten: 'Đỗ Thị Năm', to_giac_mat: 0, ngoai_tham_quyen: 0, nhom: 2, giao_cho: null },
  ];
  /* Đứng thay cho requireAuth của ngày 63: đọc id cán bộ từ tiêu đề (CHỈ trong bài này). */
  function nhanDien(req, res, next) {
    const cb = STAFF.find((s) => s.id === Number(req.get('x-can-bo-id')));
    req.staff = cb ? { id: cb.id, role: cb.role } : {};
    next();
  }
  const KHONG_THAY = { error: 'Không tìm thấy hồ sơ.' };
  // ---- hết phần có sẵn ----
`;

const XET_QUYEN = ma`
  const VAI_TRO_CAN_BO = ['admin', 'manager', 'handler'];
  const LANH_DAO = Object.freeze(['admin', 'manager']);

  function laCanBoHopLe(staff) {
    return Boolean(staff)
      && Number.isInteger(staff.id) && staff.id > 0
      && VAI_TRO_CAN_BO.includes(staff.role);
  }

  function xetQuyen(staff, vaiTroDuoc) {
    if (!staff || !Number.isInteger(staff.id) || staff.id <= 0) return 'chua-dang-nhap';
    if (!laCanBoHopLe(staff)) return 'cam';
    if (vaiTroDuoc.length > 0 && !vaiTroDuoc.includes(staff.role)) return 'cam';
    return 'duoc';
  }
`;

module.exports = {
  n: 64,
  muc_tieu: [
    'Phân biệt **xác thực** (bạn là ai, 401) với **phân quyền** (bạn được làm gì, 403); hiểu hai cấp vai trò của dự án và vì sao danh sách vai trò nằm ở **một** tệp',
    'Đọc được trạm `authorize(...roles)`: allow-list, “đã đăng nhập” nghĩa là có `id` và vai trò hợp lệ, vai trò lạ thì không có quyền gì',
    'Hiểu **phạm vi hồ sơ** ở một chỗ (`dieuKienXem`), cờ không đọc được thì coi như **có** cờ, thiếu cột thì cán bộ không thấy gì',
    'Thấy cách lộ thông tin gián tiếp: một nhóm sự kiện có hồ sơ bị ẩn thì ẩn **cả** nhóm'
  ],
  hoc: [
    { k: 'p', t: 'Mô hình đe doạ thứ hai trong CLAUDE.md: **cán bộ tha hoá** tra danh tính hồ sơ mình không phụ trách. Người này có tài khoản thật, mật khẩu thật, vé thật. Mọi lớp của ngày [[63]] đều cho họ qua. Thứ chặn họ là phân quyền, và phân quyền phải đúng ở **mọi** đường, không chỉ ở những đường đã nghĩ tới.' },

    { k: 'h', t: 'Hai cấp vai trò, một danh sách' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/vai-tro.js
      /**
       * Lãnh đạo (Trưởng, Phó; \`admin\`, \`manager\`) toàn quyền. Cán bộ (\`handler\`)
       * xử lý tin nhưng không xem danh tính, nhật ký, Tin tố giác mật, phần Ngoài
       * thẩm quyền, không xuất Excel, không quản trị nội dung.
       *
       * Vì sao một tệp riêng: quyền rải dạng chuỗi \`role === 'admin'\` ở từng route
       * chính là cách quyền của từng vai trò đã trôi dần qua các bản vá.
       */
      export const LANH_DAO = Object.freeze(['admin', 'manager']);

      export function laLanhDao(staff) {
        return LANH_DAO.includes(staff?.role);
      }
    ` },
    { k: 'ds', t: [
      'Mô hình hai cấp là một quyết định kiến trúc, ghi ở ADR-003. Cột `staff.role` vẫn có ba giá trị; `admin` và `manager` mang cùng quyền.',
      '`Object.freeze`: không ai lỡ tay `LANH_DAO.push(\'handler\')` ở một tệp khác.',
      'Route dùng nó như sau: `router.patch(\'/:id/hien\', authorize(...LANH_DAO), …)`. Đổi mô hình vai trò thì sửa **một** chỗ, route nào cũng theo.'
    ] },

    { k: 'h', t: 'authorize: mặc định là cấm' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/middleware/authorize.js
      export const VAI_TRO_CAN_BO = ['admin', 'manager', 'handler'];

      export function laCanBoHopLe(staff) {
        return Boolean(staff)
          && Number.isInteger(staff.id) && staff.id > 0
          && VAI_TRO_CAN_BO.includes(staff.role);
      }

      export function authorize(...roles) {
        return (req, res, next) => {
          const s = req.staff;
          if (!s || !Number.isInteger(s.id) || s.id <= 0) {
            return res.status(401).json({ error: 'Chưa đăng nhập.' });
          }
          // Có id nhưng vai trò lạ (vd. bị sửa tay trong DB) -> không có quyền gì.
          if (!laCanBoHopLe(s) || (roles.length > 0 && !roles.includes(s.role))) {
            return res.status(403).json({ error: 'Bạn không có quyền thực hiện thao tác này.' });
          }
          next();
        };
      }
    ` },
    { k: 'ds', t: [
      '`authorize()` không tham số: chỉ cần là cán bộ hợp lệ. `authorize(...LANH_DAO)`: chỉ lãnh đạo.',
      '**“Đã đăng nhập” nghĩa là có `id` nguyên dương và vai trò hợp lệ**, không phải “`req.staff` tồn tại”. Chú thích kể chuyện cũ: trạm chỉ kiểm `if (!req.staff)`; một vé của công dân lọt qua lớp trước sinh ra `req.staff = {}`, mà đối tượng rỗng vẫn là **truthy**, nên trạm cho qua.',
      'Lớp này phải **tự đứng được**, không trông vào việc lớp trước không bao giờ hở. Hai lớp cùng kiểm hình dạng vé là cố ý.',
      'Vai trò không có trong danh sách (sửa tay trong kho, gõ nhầm `Admin`) thì **không có quyền gì**: allow-list, không deny-list.'
    ] },

    { k: 'h', t: 'Phạm vi hồ sơ ở một chỗ' },
    { k: 'p', t: 'Phân quyền theo vai trò trả lời “được dùng tính năng này không”. Còn một câu nữa: “được thấy **hồ sơ nào**”. Ở dự án, cán bộ không thấy hai loại: tin **tố giác mật** (tố cáo chính cán bộ, người trong cơ quan nhà nước; hệ thống tự gắn cờ bằng từ khoá lúc nhận) và tin **ngoài thẩm quyền**. Luật đó nằm ở `server/src/lib/pham-vi-ho-so.js`.' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/pham-vi-ho-so.js (rút gọn)
      export async function dieuKienXem(staff, bang = 's') {
        if (laLanhDao(staff)) return { sql: '1 = 1', params: [] };
        if (!Number.isInteger(staff?.id) || staff.id <= 0) return { sql: '1 = 0', params: [] };
        if (!(await coCotCo())) return { sql: '1 = 0', params: [] };   // thiếu cột: không thấy gì
        return {
          sql: \`(COALESCE(\${cot(bang, 'to_giac_mat')}, 1) = 0 AND COALESCE(\${cot(bang, 'ngoai_tham_quyen')}, 1) = 0)\`,
          params: [],
        };
      }

      // một route dùng nó (routes/admin/submissions.js, rút gọn):
      const phamVi = await dieuKienXem(req.staff, '');
      const [thay] = await pool.query(
        \`SELECT id, status FROM submissions WHERE id = ? AND \${phamVi.sql}\`,
        [req.params.id, ...phamVi.params]);
      if (thay.length === 0) return res.status(404).json({ error: 'Không tìm thấy ý kiến.' });
    ` },
    { k: 'ds', t: [
      '**Một chỗ**: mọi câu truy vấn trả nội dung hồ sơ cho cán bộ, hay ghi lên hồ sơ, đều nối thêm `AND` điều kiện này. Chú thích ghi bài học: rải kiểm từng route là cách đã để sót. Thêm bề mặt mới (báo cáo, xuất tệp, giao theo lô) thì gọi hàm này, đừng tự viết lại.',
      '**`COALESCE(cờ, 1)`**: cờ là `NULL` (dữ liệu chép tay, một bản cơ sở dữ liệu lạ) thì coi như **có** cờ. Không đọc được thì giấu.',
      '**Thiếu hẳn cột** (chưa chạy tệp nâng cấp): cán bộ không thấy hồ sơ nào. Đánh đổi ghi rõ: thà cán bộ thiếu việc trong lúc chờ nâng cấp còn hơn lộ tin tố cáo cán bộ.',
      '**Ngoài phạm vi trả 404**, như không có ([[58]]): “không xem được thì không sửa được”, và không xác nhận hồ sơ đó có thật.',
      'Điều kiện **luôn ra đúng hoặc sai, không bao giờ `NULL`**, nhờ `COALESCE`. Vì sao quan trọng: muốn tìm “hồ sơ người này **không** xem được” thì viết `NOT (điều kiện)`; mà `NOT NULL` vẫn là `NULL`, tức một hồ sơ cờ `NULL` sẽ lọt khỏi cả hai phía.',
      '`phamVi.sql` được ghép vào câu SQL vì nó là chuỗi **do mã sinh ra**, không chứa gì từ người gửi. Giá trị từ người gửi luôn đi qua `?` ([[71]]).'
    ] },

    { k: 'h', t: 'Lộ gián tiếp: ẩn cả nhóm' },
    { k: 'p', t: 'Nhiều tin cùng một sự việc được gom vào một **nhóm sự kiện**. Giả sử cán bộ không đọc được một tin tố giác mật trong nhóm, nhưng thấy nhóm ghi “2 đơn, đơn đầu lúc 21:40, phường 3”. Ở cấp xã, chừng đó đủ để đoán có một tin mình không được thấy, cùng địa bàn, cùng lĩnh vực, lúc mấy giờ. Vì vậy `dieuKienNhomXem` ẩn **cả nhóm** nếu nhóm có dù chỉ một hồ sơ người này không xem được; và trang chi tiết hồ sơ che luôn mã nhóm.' },
    { k: 'canh', t: 'Che **nội dung** chưa đủ; phải che cả những thứ **nói về** nội dung: đếm, thời gian, mã nhóm, câu 403 “hồ sơ do người khác phụ trách”. Mỗi thứ là một mẩu cho người biết đặt câu hỏi.' },
    { k: 'du-an', t: 'Chạy `grep -rn "dieuKienXem(" server/src/routes | wc -l` để thấy hàm phạm vi được gọi ở bao nhiêu chỗ lúc bạn đọc. Rồi `grep -rn "authorize(...LANH_DAO)" server/src/routes | head -20`: những thao tác nào chỉ lãnh đạo được làm? Cuối cùng mở `server/src/lib/pham-vi-ho-so.js`, đọc `hoSoMangCo`: route phân công dùng nó để làm gì?' }
  ],
  lam: [
    { k: 'thu', id: '64t', loai: 'js',
      de: 'Viết `laCanBoHopLe(staff)` và `xetQuyen(staff, vaiTroDuoc)` như `authorize.js`. Vai trò cán bộ hợp lệ: `admin`, `manager`, `handler`. `xetQuyen` trả: `\'chua-dang-nhap\'` khi `staff` rỗng (`null`, `undefined`) hoặc `staff.id` không phải số nguyên dương; `\'cam\'` khi vai trò không hợp lệ, hoặc `vaiTroDuoc` khác rỗng mà không chứa vai trò đó; còn lại `\'duoc\'`. Viết thêm `LANH_DAO` là mảng đóng băng `[\'admin\', \'manager\']`.',
      mau: ma`
        const LANH_DAO = ['admin', 'manager'];

        function laCanBoHopLe(staff) {
          return Boolean(staff);
        }

        function xetQuyen(staff, vaiTroDuoc) {
          if (!staff) return 'chua-dang-nhap';
          if (staff.role === 'handler' && vaiTroDuoc.length > 0) return 'cam';
          return 'duoc';
        }
      `,
      giai: XET_QUYEN,
      giai_thich: 'Bản mẫu là kiểu **deny-list**: chặn đúng một vai trò đã biết (`handler`), nên mọi vai trò lạ (`superadmin`, `Admin`, `constructor`) đều được hết. Và `if (!staff)` cho `{}` qua như đã đăng nhập. Bản đúng liệt kê cái được phép; ngoài danh sách là cấm, không cần nghĩ trước kẻ xấu sẽ viết gì.',
      goi_y: ['Hợp lệ: `Number.isInteger(staff.id) && staff.id > 0 && VAI_TRO_CAN_BO.includes(staff.role)`.', 'Thứ tự trong `xetQuyen`: kiểm `id` (chưa đăng nhập) trước, rồi vai trò (cấm).', '`Object.freeze([\'admin\', \'manager\'])`.'],
      kiem: [
        { goi: 'xetQuyen', vao: [null, []], ra: 'chua-dang-nhap' },
        { goi: 'xetQuyen', vao: [{}, []], ra: 'chua-dang-nhap', bao: 'Đối tượng rỗng là truthy nhưng không phải đã đăng nhập.' },
        { goi: 'xetQuyen', vao: [{ id: '1', role: 'admin' }, []], ra: 'chua-dang-nhap' },
        { goi: 'xetQuyen', vao: [{ id: 0, role: 'admin' }, []], ra: 'chua-dang-nhap' },
        { goi: 'xetQuyen', vao: [{ id: 5, role: 'handler' }, []], ra: 'duoc' },
        { goi: 'xetQuyen', vao: [{ id: 5, role: 'handler' }, ['admin', 'manager']], ra: 'cam' },
        { goi: 'xetQuyen', vao: [{ id: 5, role: 'manager' }, ['admin', 'manager']], ra: 'duoc' },
        { goi: 'xetQuyen', vao: [{ id: 5, role: 'superadmin' }, []], ra: 'cam', bao: 'Vai trò lạ: không có quyền gì.' },
        { goi: 'xetQuyen', vao: [{ id: 5, role: 'Admin' }, ['admin', 'manager']], ra: 'cam' },
        { goi: 'xetQuyen', vao: [{ id: 5, role: 'constructor' }, []], ra: 'cam' },
        { goi: 'laCanBoHopLe', vao: [{ id: 7, role: 'handler' }], ra: true },
        { goi: 'laCanBoHopLe', vao: [{ id: 7.5, role: 'handler' }], ra: false }
      ] },
    { k: 'thu', id: '64t2', loai: 'js',
      de: 'Viết luật phạm vi ở **một** hàm rồi dùng lại. `xemDuoc(staff, hs)`: lãnh đạo (`admin`, `manager`) xem mọi hồ sơ; `staff` không có `id` nguyên dương thì không xem gì; còn lại chỉ xem hồ sơ có `to_giac_mat` **và** `ngoai_tham_quyen` đều bằng `0`, trong đó cờ `null` hay thiếu hẳn thì coi như `1`. Rồi viết `danhSach(staff, ds)` trả mảng `id` các hồ sơ xem được (giữ thứ tự), và `nhomXemDuoc(staff, nhomId, ds)`: `false` nếu `nhomId` là `null`, hoặc nhóm không có hồ sơ nào, hoặc có **dù chỉ một** hồ sơ cùng nhóm mà `staff` không xem được; còn lại `true`. Hai hàm sau phải gọi `xemDuoc`, không tự viết lại luật.',
      mau: ma`
        function xemDuoc(staff, hs) {
          if (staff.role === 'admin') return true;
          return hs.to_giac_mat !== 1 && hs.ngoai_tham_quyen !== 1;
        }

        function danhSach(staff, ds) {
          return ds.filter((hs) => xemDuoc(staff, hs)).map((hs) => hs.id);
        }

        function nhomXemDuoc(staff, nhomId, ds) {
          return ds.some((hs) => hs.nhom === nhomId && xemDuoc(staff, hs));
        }
      `,
      giai: ma`
        const LANH_DAO = ['admin', 'manager'];
        const co = (gt) => (gt == null ? 1 : gt);          // không đọc được: coi như CÓ cờ

        function xemDuoc(staff, hs) {
          if (LANH_DAO.includes(staff?.role)) return true;
          if (!Number.isInteger(staff?.id) || staff.id <= 0) return false;
          return co(hs.to_giac_mat) === 0 && co(hs.ngoai_tham_quyen) === 0;
        }

        function danhSach(staff, ds) {
          return ds.filter((hs) => xemDuoc(staff, hs)).map((hs) => hs.id);
        }

        function nhomXemDuoc(staff, nhomId, ds) {
          if (nhomId == null) return false;
          const thanhVien = ds.filter((hs) => hs.nhom === nhomId);
          return thanhVien.length > 0 && thanhVien.every((hs) => xemDuoc(staff, hs));
        }
      `,
      giai_thich: '`co()` làm đúng việc của `COALESCE(cờ, 1)`. Bản mẫu viết `!== 1`, tức “không chắc chắn có cờ thì cho xem”: cờ `null` hay thiếu là lộ. Đó là fail-open. Với nhóm, bản mẫu dùng `some` (“có một hồ sơ xem được thì hiện nhóm”); bản đúng dùng `every` (“mọi hồ sơ đều xem được mới hiện”). Một chữ khác nhau, hai hướng ngược nhau. Và chỉ `admin` mới được xem hết ở bản mẫu: `manager` (cũng là lãnh đạo) bị chặn oan, kiểu trôi quyền mà `vai-tro.js` sinh ra để ngăn.',
      goi_y: ['`const co = (gt) => (gt == null ? 1 : gt);` rồi so `=== 0`.', 'Lãnh đạo trước: `[\'admin\', \'manager\'].includes(staff?.role)`.', 'Nhóm: `thanhVien.length > 0 && thanhVien.every((hs) => xemDuoc(staff, hs))`.'],
      kiem: [
        { goi: 'danhSach', vao: [{ id: 2, role: 'handler' }, DS_64T2], ra: [1, 5], bao: 'Cờ null hay thiếu: coi như có cờ.' },
        { goi: 'danhSach', vao: [{ id: 3, role: 'manager' }, DS_64T2], ra: [1, 2, 3, 4, 5, 6] },
        { goi: 'danhSach', vao: [{ id: 1, role: 'admin' }, DS_64T2], ra: [1, 2, 3, 4, 5, 6] },
        { goi: 'danhSach', vao: [{}, DS_64T2], ra: [] },
        { goi: 'xemDuoc', vao: [{ id: 2, role: 'handler' }, { id: 7, to_giac_mat: 0, ngoai_tham_quyen: 0 }], ra: true },
        { goi: 'xemDuoc', vao: [{ id: 2, role: 'handler' }, { id: 8, to_giac_mat: 0, ngoai_tham_quyen: null }], ra: false },
        { goi: 'nhomXemDuoc', vao: [{ id: 2, role: 'handler' }, 1, DS_64T2], ra: true },
        { goi: 'nhomXemDuoc', vao: [{ id: 2, role: 'handler' }, 2, DS_64T2], ra: false, bao: 'Nhóm có một hồ sơ bị ẩn: ẩn cả nhóm.' },
        { goi: 'nhomXemDuoc', vao: [{ id: 2, role: 'handler' }, 3, DS_64T2], ra: false },
        { goi: 'nhomXemDuoc', vao: [{ id: 3, role: 'manager' }, 2, DS_64T2], ra: true },
        { goi: 'nhomXemDuoc', vao: [{ id: 2, role: 'handler' }, 99, DS_64T2], ra: false },
        { goi: 'nhomXemDuoc', vao: [{ id: 1, role: 'admin' }, null, DS_64T2], ra: false }
      ] },
    { k: 'may', tieu: 'Đi tìm mọi chỗ đọc hồ sơ', buoc: [
      'Trong thư mục dự án: `grep -rln "FROM submissions" server/src/routes/admin`. Đây là các tệp có câu truy vấn đọc bảng hồ sơ.',
      'Với mỗi tệp: `grep -c "dieuKienXem\\|dieuKienNhomXem" <tệp>`. Tệp nào đọc hồ sơ mà không gọi hàm phạm vi? Mở ra xem vì sao (có thể route đó chỉ dành cho lãnh đạo, hay chỉ đếm số liệu tổng không lộ gì).',
      'Ghi kết quả vào sổ tay. Nếu thấy một chỗ đáng ngờ: **không sửa**, ghi lại để mở một phiên rà soát theo đúng quy trình của dự án (CLAUDE.md, luật 9).'
    ] }
  ],
  kiem: [
    { id: '64a', hoi: 'Cán bộ có `id` hợp lệ nhưng vai trò `superadmin` (ai đó sửa tay trong kho). `authorize()` trả gì?', chon: ['200, vì đã đăng nhập', '401', '403: vai trò không có trong allow-list thì không có quyền gì', '500'], dung: 2, giai: 'Mặc định là cấm.' },
    { id: '64b', hoi: 'Vì sao chỉ kiểm `if (!req.staff)` là chưa đủ để biết “đã đăng nhập”?', chon: ['Vì `req.staff` luôn là `undefined`', 'Một đối tượng rỗng `{}` vẫn là truthy: vé lạ sinh ra `req.staff` rỗng vẫn lọt', 'Vì Express không có `req.staff`', 'Đủ rồi'], dung: 1, giai: 'Đã đăng nhập nghĩa là có `id` nguyên dương và vai trò hợp lệ.' },
    { id: '64c', hoi: 'Vì sao danh sách vai trò lãnh đạo nằm ở một tệp `vai-tro.js`?', chon: ['Cho tệp ngắn', 'Vì Express bắt buộc', 'Để giao diện đọc được', 'Quyền rải dạng chuỗi ở từng route đã trôi dần qua các bản vá; một danh sách thì đổi một chỗ, route nào cũng theo'], dung: 3, giai: 'Cùng ý với phạm vi hồ sơ ở một chỗ.' },
    { id: '64d', hoi: 'Hồ sơ có cờ `to_giac_mat` là `NULL`. Cán bộ (không phải lãnh đạo) có thấy không?', chon: ['Không: cờ không đọc được thì coi như có cờ', 'Có, vì NULL không phải 1', 'Tuỳ trình duyệt', 'Có, nhưng không thấy tên'], dung: 0, giai: '`COALESCE(cờ, 1)`.' },
    { id: '64e', hoi: 'Chưa chạy tệp nâng cấp thêm cột cờ. Cán bộ thấy gì?', chon: ['Mọi hồ sơ', 'Không hồ sơ nào; lãnh đạo vẫn thấy', 'Chỉ hồ sơ mới', 'Máy chủ không khởi động'], dung: 1, giai: 'Thà thiếu việc còn hơn lộ tin tố cáo cán bộ.' },
    { id: '64f', hoi: 'Vì sao nhóm sự kiện có một hồ sơ bị ẩn thì ẩn **cả** nhóm?', chon: ['Cho nhanh', 'Vì nhóm không có nội dung', 'Số đơn, giờ nhận, địa bàn của nhóm đủ để cán bộ ở cấp xã đoán có một tin mình không được thấy', 'Vì lãnh đạo yêu cầu'], dung: 2, giai: 'Che cả những thứ nói về nội dung.' },
    { id: '64g', hoi: 'Lãnh đạo giao một hồ sơ tố giác mật cho một cán bộ. Dự án làm gì?', chon: ['Route phân công chặn: không giao hồ sơ mang cờ cho cán bộ, vì người nhận cũng không mở được', 'Cho giao, cán bộ được xem', 'Cho giao, cán bộ thấy một nửa', 'Xoá hồ sơ'], dung: 0, giai: 'Được giao không có nghĩa là được xem.' },
    { id: '64h', hoi: 'Vì sao điều kiện phạm vi luôn ra đúng hoặc sai, không bao giờ `NULL`?', chon: ['Cho câu SQL ngắn', 'Vì MySQL không có NULL', 'Vì giao diện không hiện được NULL', 'Để đặt được trong `NOT (…)` khi tìm hồ sơ không xem được; `NOT NULL` vẫn là `NULL`, hồ sơ sẽ lọt khỏi cả hai phía'], dung: 3, giai: 'Logic ba giá trị của SQL học ở [[68]].' }
  ],
  them: [
    { k: 'thu', id: '64u', loai: 'express', cao: true,
      de: 'Dựng API quản trị nhỏ, phân quyền đúng mọi đường. Có sẵn `nhanDien` (gắn `req.staff` từ tiêu đề `x-can-bo-id`, không có thì `{}`). Viết `authorize(...roles)` như dự án (401 `{ error: \'Chưa đăng nhập.\' }`, 403 `{ error: \'Bạn không có quyền thực hiện thao tác này.\' }`) và **một** hàm phạm vi `xemDuoc(staff, hs)` như 64t2. Routes, tất cả qua `nhanDien` và `authorize()`: (1) `GET /api/admin/ho-so`: danh sách hồ sơ xem được, mỗi cái `{ id, tieu_de }`, lãnh đạo thì thêm `ho_ten`. (2) `GET /api/admin/ho-so/:id`: ngoài phạm vi hay không có thì **404** `KHONG_THAY`; có thì như một phần tử ở (1). (3) `GET /api/admin/nhom/:id`: nhóm có hồ sơ và mọi hồ sơ trong nhóm đều xem được thì `{ id, so_ho_so }`, không thì **404** `{ error: \'Không tìm thấy nhóm.\' }`. (4) `PATCH /api/admin/ho-so/:id/giao` với `{ can_bo_id }`: **chỉ lãnh đạo**; hồ sơ không có → 404 `KHONG_THAY`; người nhận không phải cán bộ hợp lệ trong `STAFF` → **400** `{ error: \'Cán bộ không hợp lệ.\' }`; người nhận **không** xem được hồ sơ đó (dùng `xemDuoc`) → **409** `{ error: \'Hồ sơ mang cờ chỉ lãnh đạo xử lý, không giao cho cán bộ.\' }`; được thì ghi `giao_cho`, trả `{ ok: true }`.',
      mau: NEN_64U + '\n' + ma`
        const app = express();
        app.use(express.json());
        app.use(nhanDien);

        function authorize(...roles) {
          return (req, res, next) => {
            if (!req.staff) return res.status(401).json({ error: 'Chưa đăng nhập.' });
            if (roles.length && !roles.includes(req.staff.role)) return res.status(403).json({ error: 'Bạn không có quyền thực hiện thao tác này.' });
            next();
          };
        }

        app.get('/api/admin/ho-so', authorize(), (req, res) => {
          const ds = req.staff.role === 'handler' ? HO_SO.filter((h) => h.to_giac_mat !== 1) : HO_SO;
          res.json(ds.map((h) => ({ id: h.id, tieu_de: h.tieu_de, ho_ten: h.ho_ten })));
        });

        app.get('/api/admin/ho-so/:id', authorize(), (req, res) => {
          const hs = HO_SO.find((h) => h.id === Number(req.params.id));
          if (!hs) return res.status(404).json(KHONG_THAY);
          if (hs.to_giac_mat === 1 && req.staff.role === 'handler') return res.status(403).json({ error: 'Hồ sơ mật.' });
          res.json(hs);
        });

        app.get('/api/admin/nhom/:id', authorize(), (req, res) => {
          const ds = HO_SO.filter((h) => h.nhom === Number(req.params.id));
          res.json({ id: Number(req.params.id), so_ho_so: ds.length });
        });

        app.patch('/api/admin/ho-so/:id/giao', authorize('admin'), (req, res) => {
          const hs = HO_SO.find((h) => h.id === Number(req.params.id));
          hs.giao_cho = req.body.can_bo_id;
          res.json({ ok: true });
        });

        app.listen(4000);
      `,
      giai: NEN_64U + '\n' + ma`
        const app = express();
        app.use(express.json());
        app.use(nhanDien);

        const VAI_TRO_CAN_BO = ['admin', 'manager', 'handler'];
        const LANH_DAO = Object.freeze(['admin', 'manager']);
        const laCanBoHopLe = (s) => Boolean(s) && Number.isInteger(s.id) && s.id > 0 && VAI_TRO_CAN_BO.includes(s.role);
        const laLanhDao = (s) => LANH_DAO.includes(s?.role);

        function authorize(...roles) {
          return (req, res, next) => {
            const s = req.staff;
            if (!s || !Number.isInteger(s.id) || s.id <= 0) return res.status(401).json({ error: 'Chưa đăng nhập.' });
            if (!laCanBoHopLe(s) || (roles.length > 0 && !roles.includes(s.role))) {
              return res.status(403).json({ error: 'Bạn không có quyền thực hiện thao tác này.' });
            }
            next();
          };
        }

        /* PHẠM VI: MỘT CHỖ, mọi route gọi */
        const co = (gt) => (gt == null ? 1 : gt);
        function xemDuoc(staff, hs) {
          if (laLanhDao(staff)) return true;
          if (!laCanBoHopLe(staff)) return false;
          return co(hs.to_giac_mat) === 0 && co(hs.ngoai_tham_quyen) === 0;
        }
        const timTrongPhamVi = (staff, id) => HO_SO.find((h) => h.id === id && xemDuoc(staff, h));
        const hienThi = (staff, h) => (laLanhDao(staff) ? { id: h.id, tieu_de: h.tieu_de, ho_ten: h.ho_ten } : { id: h.id, tieu_de: h.tieu_de });

        app.get('/api/admin/ho-so', authorize(), (req, res) => {
          res.json(HO_SO.filter((h) => xemDuoc(req.staff, h)).map((h) => hienThi(req.staff, h)));
        });

        app.get('/api/admin/ho-so/:id', authorize(), (req, res) => {
          const hs = timTrongPhamVi(req.staff, Number(req.params.id));
          if (!hs) return res.status(404).json(KHONG_THAY);
          res.json(hienThi(req.staff, hs));
        });

        app.get('/api/admin/nhom/:id', authorize(), (req, res) => {
          const id = Number(req.params.id);
          const tv = HO_SO.filter((h) => h.nhom === id);
          if (tv.length === 0 || !tv.every((h) => xemDuoc(req.staff, h))) {
            return res.status(404).json({ error: 'Không tìm thấy nhóm.' });
          }
          res.json({ id, so_ho_so: tv.length });
        });

        app.patch('/api/admin/ho-so/:id/giao', authorize(...LANH_DAO), (req, res) => {
          const hs = HO_SO.find((h) => h.id === Number(req.params.id));
          if (!hs) return res.status(404).json(KHONG_THAY);
          const nguoiNhan = STAFF.find((s) => s.id === req.body?.can_bo_id);
          if (!laCanBoHopLe(nguoiNhan)) return res.status(400).json({ error: 'Cán bộ không hợp lệ.' });
          if (!xemDuoc(nguoiNhan, hs)) {
            return res.status(409).json({ error: 'Hồ sơ mang cờ chỉ lãnh đạo xử lý, không giao cho cán bộ.' });
          }
          hs.giao_cho = nguoiNhan.id;
          res.json({ ok: true });
        });

        app.use((req, res) => res.status(404).json({ error: 'Endpoint không tồn tại.' }));
        app.listen(4000);
      `,
      giai_thich: 'Mọi route hỏi **cùng một** `xemDuoc`; thêm route thứ năm thì cũng gọi nó, không viết lại điều kiện. Route phân công dùng chính hàm phạm vi để hỏi “người **nhận** có xem được không”, nên luật giao việc không thể lệch với luật xem. Danh tính chỉ đi kèm khi người hỏi là lãnh đạo: phân quyền theo **trường**, không chỉ theo hồ sơ. Bản mẫu có đủ các lỗi đã gặp: `{}` qua được trạm, vai trò lạ `superadmin` thấy hết, `manager` bị chặn oan ở route giao, cờ `null` và tin ngoài thẩm quyền lộ ra, 403 xác nhận hồ sơ mật có thật, nhóm khai số đơn, cán bộ thấy họ tên người gửi.',
      goi_y: ['Viết `xemDuoc` trước, rồi `timTrongPhamVi(staff, id)` dùng nó; route chi tiết chỉ gọi hàm này.', 'Danh tính: `laLanhDao(req.staff) ? { id, tieu_de, ho_ten } : { id, tieu_de }`.', 'Route giao: `authorize(...LANH_DAO)`; kiểm người nhận bằng `laCanBoHopLe`, rồi `xemDuoc(nguoiNhan, hs)`.'],
      mau_yc: [
        { method: 'GET', url: '/api/admin/ho-so', headers: { 'x-can-bo-id': '2' }, ten: 'cán bộ' },
        { method: 'GET', url: '/api/admin/ho-so/2', headers: { 'x-can-bo-id': '2' }, ten: 'cán bộ xem tin mật' },
        { method: 'GET', url: '/api/admin/nhom/2', headers: { 'x-can-bo-id': '2' }, ten: 'nhóm có tin mật' }
      ],
      kiem: [
        { yeu_cau: { method: 'GET', url: '/api/admin/ho-so' }, trang_thai: 401, json_co: { error: 'Chưa đăng nhập.' }, bao: 'req.staff là {} vẫn là chưa đăng nhập.' },
        { yeu_cau: { method: 'GET', url: '/api/admin/ho-so', headers: { 'x-can-bo-id': '9' } }, trang_thai: 403, json_co: { error: 'Bạn không có quyền thực hiện thao tác này.' }, bao: 'Vai trò lạ: mặc định là cấm.' },
        { yeu_cau: { method: 'GET', url: '/api/admin/ho-so', headers: { 'x-can-bo-id': '2' } }, trang_thai: 200, json_co: { length: 2, 0: { id: 1 }, 1: { id: 5 } }, khong_co_chu: 'Trần Văn Ba', bao: 'Cán bộ: không tin mật, không tin ngoài thẩm quyền, không cờ null, không họ tên.' },
        { yeu_cau: { method: 'GET', url: '/api/admin/ho-so', headers: { 'x-can-bo-id': '1' } }, trang_thai: 200, json_co: { length: 5, 0: { id: 1, ho_ten: 'Trần Văn Ba' } } },
        { yeu_cau: { method: 'GET', url: '/api/admin/ho-so/2', headers: { 'x-can-bo-id': '2' } }, trang_thai: 404, json_co: { error: 'Không tìm thấy hồ sơ.' }, bao: 'Ngoài phạm vi: 404 như không có.' },
        { yeu_cau: { method: 'GET', url: '/api/admin/ho-so/4', headers: { 'x-can-bo-id': '2' } }, trang_thai: 404, bao: 'Cờ null: coi như có cờ.' },
        { yeu_cau: { method: 'GET', url: '/api/admin/ho-so/3', headers: { 'x-can-bo-id': '2' } }, trang_thai: 404 },
        { yeu_cau: { method: 'GET', url: '/api/admin/ho-so/1', headers: { 'x-can-bo-id': '2' } }, trang_thai: 200, json_co: { id: 1, tieu_de: 'Đèn đường hẻm 12 hỏng' }, khong_co_chu: 'Trần' },
        { yeu_cau: { method: 'GET', url: '/api/admin/ho-so/2', headers: { 'x-can-bo-id': '3' } }, trang_thai: 200, json_co: { id: 2, ho_ten: 'Lê Thị Hoa' } },
        { yeu_cau: { method: 'GET', url: '/api/admin/nhom/2', headers: { 'x-can-bo-id': '2' } }, trang_thai: 404, json_co: { error: 'Không tìm thấy nhóm.' }, bao: 'Nhóm có một hồ sơ bị ẩn thì ẩn cả nhóm.' },
        { yeu_cau: { method: 'GET', url: '/api/admin/nhom/1', headers: { 'x-can-bo-id': '2' } }, trang_thai: 200, json_co: { id: 1, so_ho_so: 1 } },
        { yeu_cau: { method: 'GET', url: '/api/admin/nhom/2', headers: { 'x-can-bo-id': '1' } }, trang_thai: 200, json_co: { so_ho_so: 2 } },
        { yeu_cau: { method: 'PATCH', url: '/api/admin/ho-so/1/giao', body: { can_bo_id: 2 }, headers: { 'x-can-bo-id': '2' } }, trang_thai: 403 },
        { yeu_cau: { method: 'PATCH', url: '/api/admin/ho-so/2/giao', body: { can_bo_id: 2 }, headers: { 'x-can-bo-id': '3' } }, trang_thai: 409, json_co: { error: 'Hồ sơ mang cờ chỉ lãnh đạo xử lý, không giao cho cán bộ.' }, bao: 'Lãnh đạo (manager) được giao việc, nhưng không giao tin mật cho cán bộ.' },
        { yeu_cau: { method: 'PATCH', url: '/api/admin/ho-so/1/giao', body: { can_bo_id: 77 }, headers: { 'x-can-bo-id': '1' } }, trang_thai: 400, json_co: { error: 'Cán bộ không hợp lệ.' } },
        { yeu_cau: { method: 'PATCH', url: '/api/admin/ho-so/1/giao', body: { can_bo_id: 9 }, headers: { 'x-can-bo-id': '1' } }, trang_thai: 400, bao: 'Không giao cho tài khoản có vai trò lạ.' },
        { yeu_cau: { method: 'PATCH', url: '/api/admin/ho-so/1/giao', body: { can_bo_id: 2 }, headers: { 'x-can-bo-id': '1' } }, trang_thai: 200, json_co: { ok: true } },
        { yeu_cau: { method: 'PATCH', url: '/api/admin/ho-so/2/giao', body: { can_bo_id: 3 }, headers: { 'x-can-bo-id': '1' } }, trang_thai: 200, bao: 'Giao tin mật cho lãnh đạo khác: được.' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'OWASP: Authorization Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html', loai: 'doc' },
      { ten: 'OWASP Top 10: A01 Broken Access Control', url: 'https://owasp.org/Top10/A01_2021-Broken_Access_Control/', loai: 'doc' },
      { ten: 'MDN: Object.freeze()', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/freeze', loai: 'doc' },
      { ten: 'YouTube: authentication vs authorization (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=authentication+vs+authorization+explained', loai: 'video' }
    ] }
  ]
};
