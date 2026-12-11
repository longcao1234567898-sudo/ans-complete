'use strict';
const { ma } = require('../../cong-cu');

const NAP_68U = ma`
  CREATE TABLE ho_so (
    id INT PRIMARY KEY,
    trang_thai VARCHAR(20) NOT NULL,
    is_spam BOOLEAN,
    to_giac_mat BOOLEAN,
    deleted_at DATETIME,
    ngay DATE NOT NULL
  );
  INSERT INTO ho_so VALUES
    (1, 'moi',        0,    0,    NULL, '2026-12-01'),
    (2, 'moi',        NULL, 0,    NULL, '2026-12-02'),
    (3, 'moi',        1,    0,    NULL, '2026-12-03'),
    (4, 'dang-xu-ly', 0,    1,    NULL, '2026-12-04'),
    (5, 'moi',        0,    NULL, NULL, '2026-12-05'),
    (6, 'moi',        0,    0,    '2026-12-06 10:00:00', '2026-12-06'),
    (7, 'dang-xu-ly', 0,    0,    NULL, '2026-12-07'),
    (8, 'da-xu-ly',   0,    0,    NULL, '2026-12-08');
`;

const SAP_XEP = ma`
  const CACH_SAP_XEP = {
    mac_dinh: 'ORDER BY ngay_gui DESC, id DESC',
    moi_nhat: 'ORDER BY ngay_gui DESC',
    cu_nhat: 'ORDER BY ngay_gui ASC',
    theo_khu: 'ORDER BY khu_vuc ASC, ngay_gui DESC',
  };

  function chonSapXep(khoa) {
    const k = String(khoa ?? '');
    return Object.hasOwn(CACH_SAP_XEP, k) ? CACH_SAP_XEP[k] : CACH_SAP_XEP.mac_dinh;
  }

  function soNguyen(gt, macDinh) {
    const s = String(gt ?? '').trim();
    return /^[0-9]{1,6}$/.test(s) ? Number(s) : macDinh;
  }

  function phanTrang(page, limit) {
    const p = Math.max(1, soNguyen(page, 1));
    const l = Math.min(50, Math.max(5, soNguyen(limit, 20)));
    return { limit: l, offset: (p - 1) * l };
  }
`;

module.exports = {
  n: 68,
  muc_tieu: [
    'Viết được câu `SELECT` có `WHERE`, `IN`, `LIKE`, `ORDER BY`, `LIMIT … OFFSET`, `COUNT(*)` và `GROUP BY`',
    'Hiểu vì sao tên cột trong `ORDER BY` không đi qua dấu `?` được, và cách dự án cho chọn cách sắp xếp mà không ghép chuỗi người dùng gửi',
    'Viết điều kiện an toàn với `NULL` (`IS NULL OR = 0`, `COALESCE`), và giữ danh sách với con số tổng dùng **cùng một** điều kiện',
    'Phân trang có chặn trên chặn dưới, chỉ nhận số nguyên'
  ],
  hoc: [
    { k: 'p', t: 'Cán bộ mở trang danh sách: máy chủ hỏi CSDL “cho tôi các hồ sơ thoả điều kiện này, theo thứ tự này, trang thứ mấy”. Câu hỏi đó là `SELECT`. Hôm nay đọc cách `server/src/routes/admin/submissions.js` dựng câu hỏi ấy từ các ô lọc trên trang mà không để người gọi viết hộ câu SQL.' },
    { k: 'ma', ngon: 'sql', t: ma`
      SELECT ma_tra_cuu, loai, ngay_gui          -- chỉ lấy các cột cần (đừng SELECT * ra ngoài)
      FROM submissions
      WHERE trang_thai IN ('moi', 'dang-xu-ly')   -- lọc hàng
        AND khu_vuc = 'Khu phố 2'
        AND noi_dung LIKE '%karaoke%'             -- % là "bất kỳ chuỗi nào"
      ORDER BY ngay_gui DESC, id DESC            -- thứ tự: mới nhất trước, hoà thì id lớn trước
      LIMIT 20 OFFSET 40;                        -- trang 3, mỗi trang 20

      SELECT trang_thai, COUNT(*) AS so          -- đếm theo nhóm
      FROM submissions
      GROUP BY trang_thai
      ORDER BY so DESC;
    ` },
    { k: 'ds', t: [
      'Thứ tự viết: `SELECT` → `FROM` → `WHERE` → `GROUP BY` → `ORDER BY` → `LIMIT`. Thứ tự CSDL làm: lấy bảng, lọc hàng, gom nhóm, sắp xếp, cắt trang, rồi mới chọn cột.',
      'Không có `ORDER BY` thì CSDL **không hứa** thứ tự nào. Trang 2 có thể lặp lại hàng của trang 1. Luôn sắp xếp, và thêm một cột không trùng (`id`) để phân xử khi hoà.',
      'Liệt kê cột thay cho `SELECT *`: thêm một cột nhạy cảm vào bảng (họ tên đã mã hoá, số điện thoại) không tự động chảy ra mọi trang danh sách.'
    ] },

    { k: 'h', t: 'Dựng WHERE từng mảnh' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/routes/admin/submissions.js (rút gọn)
      const where = [];
      const params = [];
      /* LUÔN ẩn tin trong thùng rác, dù lọc theo trạng thái nào.
         (Trước đây dòng này nằm nhầm trong khối else -> lọc theo trạng thái
          thì tin đã bỏ thùng rác vẫn hiện ra.) */
      where.push('s.deleted_at IS NULL');

      /* Dùng IS NULL OR = 0 chứ không dùng != 1, vì cột có thể NULL với dữ liệu cũ
         và trong SQL thì NULL != 1 cho kết quả NULL (coi như sai) -> lọc mất tin. */
      where.push('(s.is_spam IS NULL OR s.is_spam = 0)');

      // giá trị từ người gọi: luôn qua dấu ?, không ghép vào chuỗi
      if (/^[0-9]{1,10}$/.test(canBo)) { where.push('s.assigned_to = ?'); params.push(Number(canBo)); }

      // phạm vi hồ sơ (ngày 64) nằm TRONG where chung: trang, tổng số, ô tìm kiếm cùng chịu
      const phamVi = await dieuKienXem(req.staff);
      where.push(phamVi.sql);
      params.push(...phamVi.params);
      const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';
    ` },
    { k: 'ds', t: [
      '**Cấu trúc** câu (tên cột, `AND`, `IS NULL`) do mã viết sẵn. **Giá trị** người gọi gửi lên chỉ đi qua dấu `?` và mảng `params` ([[71]] giải thích vì sao).',
      'Điều kiện “ẩn thùng rác” đặt **ngoài** mọi nhánh `if`: chú thích kể lại hồi nó nằm trong khối `else`, chọn lọc theo trạng thái là tin đã xoá hiện về.',
      'Câu đếm tổng (`SELECT COUNT(*) … ${whereSql}`) dùng lại **đúng** `whereSql` của câu danh sách. Chú thích giải thích: hồ sơ bị ẩn mà vẫn đếm vào tổng khi khớp từ khoá là để lộ nó tồn tại. Cùng ý đó, điều kiện ẩn tin rác ở danh sách phải giống hệt ở trang tổng quan, không thì bấm thẻ “20 việc quá hạn” lại ra số khác.',
      'Giá trị dạng số kiểm bằng biểu thức chính quy rồi mới `Number(...)`: chú thích ghi rằng chuỗi rác so với cột số thì MySQL lặng lẽ ép kiểu và trả danh sách sai, không báo lỗi.'
    ] },

    { k: 'h', t: 'ORDER BY không nhận dấu ?' },
    { k: 'p', t: 'Dấu `?` thay cho một **giá trị** (chuỗi, số). Tên cột và chữ `ASC`/`DESC` là **cấu trúc** câu, không phải giá trị: `ORDER BY ?` với `\'created_at\'` sẽ sắp theo một hằng chuỗi, tức không sắp gì cả. Vậy muốn cho cán bộ chọn cách sắp xếp, đừng ghép chữ họ gửi vào câu; hãy cho chọn trong một bảng cố định:' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/routes/admin/submissions.js (rút gọn)
      /* ⚠️ Danh sách CỐ ĐỊNH, không ghép chuỗi từ dữ liệu người dùng. Cho phép
         truyền thẳng tên cột vào ORDER BY là mở đường cho tấn công SQL. */
      const CACH_SAP_XEP = {
        mac_dinh: \`ORDER BY FIELD(s.urgency,'urgent','important','normal'), ..., s.created_at DESC\`,
        moi_nhat:  'ORDER BY s.created_at DESC',
        cu_nhat:   'ORDER BY s.created_at ASC',
        // muc_cao, muc_thap, theo_can_bo ...
      };
      /* ⚠️ PHẢI dùng Object.hasOwn, KHÔNG tra thẳng CACH_SAP_XEP[khoa].
         Tra thẳng thì mọi khoá kế thừa từ prototype đều "có thật": gọi
         ?sort=constructor trả về hàm Object, ... rồi bị nhét nguyên văn vào chuỗi SQL. */
      const khoaSapXep = String(req.query.sort || '');
      const sapXepSql = Object.hasOwn(CACH_SAP_XEP, khoaSapXep)
        ? CACH_SAP_XEP[khoaSapXep]
        : CACH_SAP_XEP.mac_dinh;
    ` },
    { k: 'luat', t: '“Allow-list, không deny-list.” (luật 5). Không cố lọc chữ nguy hiểm khỏi `?sort=` (dấu `;`, chữ `DROP`…): kẻ tấn công luôn nghĩ ra cách viết bạn chưa liệt kê. Liệt kê **cái được phép**, giá trị lạ rơi về mặc định.' },
    { k: 'ds', t: [
      'Người gọi chỉ gửi **tên một lựa chọn** (`moi_nhat`), máy chủ tra ra đoạn SQL nó tự viết. Chữ người gọi không bao giờ chạm vào câu SQL.',
      '`Object.hasOwn` thay cho tra thẳng `bang[khoa]`: bạn đã gặp cái bẫy `constructor` ở [[57]] và [[66]].',
      'Cùng cách đó cho chiều sắp xếp: chỉ nhận `asc` hoặc `desc` qua một phép so khớp chính xác, rồi tự viết chữ `ASC`/`DESC`.'
    ] },

    { k: 'h', t: 'Phân trang' },
    { k: 'ds', t: [
      '`LIMIT n OFFSET m`: lấy n hàng, bỏ qua m hàng đầu. Trang p (tính từ 1) với n hàng mỗi trang: `OFFSET (p - 1) * n`.',
      '**Chặn trên** số hàng mỗi trang. Không chặn thì `?limit=1000000` bắt CSDL đọc và gửi cả bảng.',
      '**Chỉ nhận số nguyên**: kiểm bằng `/^[0-9]{1,6}$/` rồi mới đổi sang số. `Number(\'7.5\')` là 7,5, và `LIMIT 7.5` là câu SQL hỏng.',
      'Sắp xếp phải ổn định (có `id` để phân xử) thì phân trang mới không lặp, không sót.'
    ] },
    { k: 'du-an', t: 'Mở `server/src/routes/admin/submissions.js`, tìm `CACH_SAP_XEP`: dự án có bao nhiêu cách sắp xếp lúc bạn đọc? Rồi đọc `server/src/routes/admin/dashboard.js`: tìm điều kiện ẩn tin rác ở đó (`grep -n "is_spam" server/src/routes/admin/dashboard.js`) và so với điều kiện ở trang danh sách. Có giống hệt không?' }
  ],
  lam: [
    { k: 'thu', id: '68t', loai: 'sql',
      de: 'Liệt kê `ma_tra_cuu`, `loai`, `ngay_gui` của các tin **chưa xong** (trạng thái `moi` hoặc `dang-xu-ly`), **mới nhất trước**, chỉ lấy 4 tin đầu.',
      mau: ma`
        SELECT ma_tra_cuu, loai, ngay_gui
        FROM submissions
        WHERE trang_thai != 'da-xu-ly'
        ORDER BY ngay_gui
        LIMIT 4;
      `,
      giai: ma`
        SELECT ma_tra_cuu, loai, ngay_gui
        FROM submissions
        WHERE trang_thai IN ('moi', 'dang-xu-ly')
        ORDER BY ngay_gui DESC, id DESC
        LIMIT 4;
      `,
      giai_thich: '`ORDER BY ngay_gui` mặc định là **tăng dần** (cũ nhất trước): bốn tin đầu thành bốn tin tồn lâu nhất. Ngoài ra `!= \'da-xu-ly\'` là deny-list: thêm một trạng thái mới (`tu-choi`, `spam`) là nó lọt vào “việc chưa xong”. `IN (\'moi\', \'dang-xu-ly\')` liệt kê đúng cái muốn.',
      goi_y: ['`WHERE trang_thai IN (\'moi\', \'dang-xu-ly\')`.', 'Mới nhất trước: `ORDER BY ngay_gui DESC`.', '`LIMIT 4` đặt cuối cùng.'],
      kiem: [
        { ra: [['E8R3JV', 'phan-anh', '2026-12-01'], ['C4X9PW', 'to-giac', '2026-11-28'], ['N7K5TA', 'phan-anh', '2026-11-25'], ['W6D4KC', 'to-giac', '2026-11-20']], ten: 'Đúng bốn tin, đúng thứ tự mới nhất trước' },
        { ma_co: 'IN' }
      ] },
    { k: 'thu', id: '68t2', loai: 'sql',
      de: 'Đếm số tin theo từng trạng thái. Kết quả có hai cột `trang_thai` và `so` (đặt tên bằng `AS so`), trạng thái **nhiều tin nhất trước**.',
      mau: ma`
        SELECT trang_thai, COUNT(*) AS so
        FROM submissions;
      `,
      giai: ma`
        SELECT trang_thai, COUNT(*) AS so
        FROM submissions
        GROUP BY trang_thai
        ORDER BY so DESC;
      `,
      giai_thich: 'Thiếu `GROUP BY` thì `COUNT(*)` đếm cả bảng thành **một** hàng, và cột `trang_thai` đi kèm là giá trị của một hàng bất kỳ (MySQL ở chế độ chặt sẽ báo lỗi luôn). `GROUP BY` chia bảng thành từng nhóm rồi đếm trong mỗi nhóm.',
      goi_y: ['`GROUP BY trang_thai` sau `FROM`.', '`ORDER BY so DESC` dùng được tên đặt bằng `AS`.'],
      kiem: [
        { ra: [['moi', 5], ['da-xu-ly', 4], ['dang-xu-ly', 3]], ten: 'Ba nhóm: moi 5, da-xu-ly 4, dang-xu-ly 3' },
        { cot: ['trang_thai', 'so'] }
      ] },
    { k: 'thu', id: '68t3', loai: 'js',
      de: 'Viết phần “chọn” của trang danh sách, không cần CSDL. (1) `chonSapXep(khoa)`: tra `khoa` (ép thành chuỗi; `null`/`undefined` thành `\'\'`) trong bảng `CACH_SAP_XEP` (viết sẵn trong mã mẫu, giữ nguyên) bằng `Object.hasOwn`; có thì trả đoạn SQL tương ứng, không thì trả `CACH_SAP_XEP.mac_dinh`. (2) `phanTrang(page, limit)`: chỉ nhận chuỗi/số gồm **1–6 chữ số** (cắt khoảng trắng), còn lại dùng mặc định (`page` 1, `limit` 20); `page` tối thiểu 1; `limit` kẹp trong 5–50; trả `{ limit, offset }`.',
      mau: ma`
        const CACH_SAP_XEP = {
          mac_dinh: 'ORDER BY ngay_gui DESC, id DESC',
          moi_nhat: 'ORDER BY ngay_gui DESC',
          cu_nhat: 'ORDER BY ngay_gui ASC',
          theo_khu: 'ORDER BY khu_vuc ASC, ngay_gui DESC',
        };

        function chonSapXep(khoa) {
          return CACH_SAP_XEP[khoa] || 'ORDER BY ' + khoa;
        }

        function phanTrang(page, limit) {
          const l = Number(limit) || 20;
          return { limit: l, offset: (Number(page) - 1) * l };
        }
      `,
      giai: SAP_XEP,
      giai_thich: 'Bản mẫu có hai lỗi kinh điển. `CACH_SAP_XEP[khoa] || \'ORDER BY \' + khoa`: khoá lạ thì **ghép thẳng chữ người gọi** vào câu SQL (tiêm SQL qua `?sort=`), còn `constructor` thì trả một hàm. Và phân trang không chặn: `limit=1000000` đọc cả bảng, `limit=7.5` thành câu SQL hỏng, `page=0` cho `offset` âm.',
      goi_y: ['`Object.hasOwn(CACH_SAP_XEP, k) ? CACH_SAP_XEP[k] : CACH_SAP_XEP.mac_dinh`.', 'Viết một hàm phụ `soNguyen(gt, macDinh)` dùng `/^[0-9]{1,6}$/` sau khi `String(gt ?? \'\').trim()`.', 'Kẹp: `Math.min(50, Math.max(5, l))`.'],
      kiem: [
        { goi: 'chonSapXep', vao: ['moi_nhat'], ra: 'ORDER BY ngay_gui DESC' },
        { goi: 'chonSapXep', vao: ['theo_khu'], ra: 'ORDER BY khu_vuc ASC, ngay_gui DESC' },
        { goi: 'chonSapXep', vao: ['ngay_gui; DROP TABLE submissions'], ra: 'ORDER BY ngay_gui DESC, id DESC', bao: 'Giá trị lạ rơi về mặc định, không bao giờ ghép vào SQL.' },
        { goi: 'chonSapXep', vao: ['constructor'], ra: 'ORDER BY ngay_gui DESC, id DESC' },
        { goi: 'chonSapXep', vao: ['toString'], ra: 'ORDER BY ngay_gui DESC, id DESC' },
        { goi: 'chonSapXep', vao: [null], ra: 'ORDER BY ngay_gui DESC, id DESC' },
        { goi: 'phanTrang', vao: ['3', '10'], ra: { limit: 10, offset: 20 } },
        { goi: 'phanTrang', vao: [2, 25], ra: { limit: 25, offset: 25 } },
        { goi: 'phanTrang', vao: ['1', '1000000'], ra: { limit: 20, offset: 0 }, bao: 'Bảy chữ số trở lên: dùng mặc định.' },
        { goi: 'phanTrang', vao: ['1', '999'], ra: { limit: 50, offset: 0 } },
        { goi: 'phanTrang', vao: ['0', '2'], ra: { limit: 5, offset: 0 } },
        { goi: 'phanTrang', vao: ['2', '7.5'], ra: { limit: 20, offset: 20 }, bao: 'Không phải số nguyên: dùng mặc định.' },
        { goi: 'phanTrang', vao: ['-3', 'abc'], ra: { limit: 20, offset: 0 } },
        { goi: 'phanTrang', vao: [' 4 ', null], ra: { limit: 20, offset: 60 } }
      ] }
  ],
  kiem: [
    { id: '68a', hoi: 'Vì sao không viết `ORDER BY ?` rồi truyền tên cột người dùng chọn vào `params`?', chon: ['Dấu `?` chỉ thay cho giá trị; tên cột là cấu trúc câu nên phải chọn từ bảng cố định do mã viết sẵn', 'Vì `?` chậm hơn', 'Vì MySQL không có ORDER BY', 'Được, cách đó an toàn'], dung: 0, giai: '`ORDER BY \'created_at\'` sắp theo một hằng chuỗi.' },
    { id: '68b', hoi: 'Câu `SELECT … LIMIT 20 OFFSET 20` không có `ORDER BY`. Điều gì có thể xảy ra?', chon: ['Báo lỗi', 'Trang 2 lặp hay sót hàng của trang 1: CSDL không hứa thứ tự nào', 'Luôn sắp theo id', 'Không sao'], dung: 1, giai: 'Luôn sắp xếp, thêm `id` để phân xử.' },
    { id: '68c', hoi: 'Cột `is_spam` có thể là NULL với dữ liệu cũ. Điều kiện nào giữ lại tin **không** phải rác?', chon: ['`is_spam != 1`', '`is_spam = 0`', '`is_spam IS NULL OR is_spam = 0`', '`NOT is_spam`'], dung: 2, giai: 'Hai câu đầu đều làm rơi hàng NULL.' },
    { id: '68d', hoi: 'Vì sao câu đếm tổng phải dùng **đúng** điều kiện của câu danh sách, kể cả điều kiện phạm vi?', chon: ['Cho câu SQL ngắn', 'Vì MySQL bắt buộc', 'Để chạy nhanh', 'Tổng lệch với danh sách là để lộ có hồ sơ bị ẩn khớp từ khoá, và làm cán bộ tưởng hệ thống sai'], dung: 3, giai: 'Một điều kiện, nhiều chỗ dùng.' },
    { id: '68e', hoi: '`?limit=1000000` gửi tới trang danh sách không chặn trên. Hậu quả?', chon: ['Không sao', 'CSDL đọc và máy chủ gửi cả bảng: chậm cho mọi người, lộ nhiều hơn cần', 'Trả 404', 'Chỉ trả 20 hàng'], dung: 1, giai: 'Kẹp `limit` trong một khoảng.' },
    { id: '68f', hoi: '`WHERE trang_thai != \'da-xu-ly\'` để lấy việc chưa xong. Yếu ở đâu?', chon: ['Deny-list: thêm trạng thái mới (`spam`, `tu-choi`) là tự lọt vào; liệt kê `IN (\'moi\', \'dang-xu-ly\')` mới đúng', 'Chậm', 'Sai cú pháp', 'Không yếu'], dung: 0, giai: 'Luật 5.' },
    { id: '68g', hoi: '`SELECT trang_thai, COUNT(*) FROM submissions;` (không có GROUP BY) trả gì?', chon: ['Mỗi trạng thái một hàng', 'Lỗi luôn ở mọi CSDL', 'Không hàng nào', 'Một hàng: tổng cả bảng; MySQL chế độ chặt thì báo lỗi'], dung: 3, giai: 'Gom nhóm bằng `GROUP BY`.' },
    { id: '68h', hoi: 'Vì sao trang danh sách liệt kê từng cột thay cho `SELECT *`?', chon: ['Cho đẹp', 'Vì `*` sai cú pháp', 'Thêm cột nhạy cảm vào bảng sẽ không tự chảy ra mọi trang', 'Để đếm nhanh'], dung: 2, giai: 'Allow-list cột ra ngoài.' }
  ],
  them: [
    { k: 'thu', id: '68u', loai: 'sql', cao: true,
      nap: NAP_68U,
      de: 'Bảng `ho_so` đã nạp sẵn (gõ `SELECT * FROM ho_so;` để xem). Viết câu liệt kê **cho một cán bộ không phải lãnh đạo**, chỉ hai cột `id`, `trang_thai`: tin chưa vào thùng rác (`deleted_at` rỗng); không bị đánh rác (`is_spam` là NULL hoặc 0); trong phạm vi (cờ `to_giac_mat` NULL coi như 1, chỉ 0 mới được xem); việc chưa xong (`moi`, `dang-xu-ly`); mới nhất trước theo `ngay`.',
      mau: ma`
        SELECT id, trang_thai
        FROM ho_so
        WHERE deleted_at IS NULL
          AND is_spam != 1
          AND to_giac_mat != 1
          AND trang_thai != 'da-xu-ly'
        ORDER BY ngay DESC;
      `,
      giai: ma`
        SELECT id, trang_thai
        FROM ho_so
        WHERE deleted_at IS NULL
          AND (is_spam IS NULL OR is_spam = 0)
          AND COALESCE(to_giac_mat, 1) = 0
          AND trang_thai IN ('moi', 'dang-xu-ly')
        ORDER BY ngay DESC, id DESC;
      `,
      giai_thich: 'Bản mẫu làm rơi hồ sơ 2: `is_spam` là NULL nên `is_spam != 1` cho ra NULL, hàng bị loại, một tin thật biến mất khỏi danh sách mà không ai biết. Chỗ `to_giac_mat != 1` lần này tình cờ ra đúng (NULL cũng bị loại), nhưng là đúng nhờ may: đọc câu không thấy ý định. `COALESCE(to_giac_mat, 1) = 0` nói rõ “không biết thì coi như có cờ”, như `pham-vi-ho-so.js` ([[64]]).',
      goi_y: ['`(is_spam IS NULL OR is_spam = 0)`: nhớ cặp ngoặc.', '`COALESCE(to_giac_mat, 1) = 0`.', '`trang_thai IN (\'moi\', \'dang-xu-ly\')`, rồi `ORDER BY ngay DESC`.'],
      kiem: [
        { ra: [[7, 'dang-xu-ly'], [2, 'moi'], [1, 'moi']], ten: 'Đúng ba hồ sơ 7, 2, 1 theo thứ tự mới nhất trước' },
        { cot: ['id', 'trang_thai'] },
        { ma_co: 'COALESCE', bao: 'Nói rõ ý “cờ không biết thì coi như có”.' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'MySQL 8.0: SELECT Statement', url: 'https://dev.mysql.com/doc/refman/8.0/en/select.html', loai: 'doc' },
      { ten: 'MySQL 8.0: LIMIT Query Optimization', url: 'https://dev.mysql.com/doc/refman/8.0/en/limit-optimization.html', loai: 'doc' },
      { ten: 'SQLBolt: bài 1–6 (SELECT, WHERE, ORDER BY, LIMIT)', url: 'https://sqlbolt.com/lesson/select_queries_introduction', loai: 'doc' },
      { ten: 'OWASP: Query Parameterization Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Query_Parameterization_Cheat_Sheet.html', loai: 'doc' },
      { ten: 'MDN: Object.hasOwn()', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/hasOwn', loai: 'doc' },
      { ten: 'YouTube: SQL SELECT WHERE ORDER BY (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=sql+select+where+order+by+group+by+tutorial', loai: 'video' }
    ] }
  ]
};
