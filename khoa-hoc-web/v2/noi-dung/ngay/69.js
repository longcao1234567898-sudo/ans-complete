'use strict';
const { ma } = require('../../cong-cu');

const NAP_69T2 = ma`
  ALTER TABLE submissions ADD COLUMN deleted_at DATETIME;
  ALTER TABLE submissions ADD COLUMN deleted_by INT;
  UPDATE submissions SET deleted_at = '2026-12-01 16:30:00', deleted_by = 2 WHERE ma_tra_cuu = 'W6D4KC';
`;

const NAP_69U = ma`
  CREATE TABLE ho_so (
    id INT PRIMARY KEY,
    ma VARCHAR(6) NOT NULL UNIQUE,
    deleted_at DATETIME,
    giu_cho_lanh_dao BOOLEAN NOT NULL DEFAULT 0
  );
  INSERT INTO ho_so VALUES
    (1, 'A1', NULL, 0),
    (2, 'A2', '2026-11-20 10:00:00', 0),
    (3, 'A3', '2026-11-25 10:00:00', 1),
    (4, 'A4', '2026-12-02 15:00:00', 0),
    (5, 'A5', '2026-12-08 09:00:00', 0),
    (6, 'A6', NULL, 0);
  CREATE TABLE nhat_ky (
    id INT PRIMARY KEY AUTO_INCREMENT,
    hanh_dong VARCHAR(40) NOT NULL,
    so_tin INT NOT NULL,
    luc DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`;

module.exports = {
  n: 69,
  muc_tieu: [
    'Viết được `INSERT`, `UPDATE`, `DELETE`, và biết vì sao `UPDATE`/`DELETE` thiếu `WHERE` là tai nạn',
    'Đọc `affectedRows` để biết câu lệnh có chạm vào hàng nào không, và trả 404 khi không',
    'Hiểu **xoá mềm** (đánh dấu `deleted_at`) và thùng rác của dự án: giữ 7 ngày, khôi phục được, chỉ lãnh đạo xoá vĩnh viễn',
    'Biết vì sao việc không hoàn tác được phải **ghi nhật ký trước**, ghi không được thì không làm'
  ],
  hoc: [
    { k: 'p', t: 'Đọc dữ liệu chưa bao giờ làm mất gì. Ghi thì khác: một câu `UPDATE` thiếu điều kiện có thể sửa mọi hồ sơ trong một phần nghìn giây, một câu `DELETE` thì không có nút “hoàn tác”. Hôm nay học ba câu lệnh ghi, rồi xem dự án đặt bao nhiêu lớp quanh việc xoá một tin báo của người dân.' },
    { k: 'ma', ngon: 'sql', t: ma`
      -- thêm: liệt kê cột, để CSDL tự cấp id và lấy mặc định cho phần còn lại
      INSERT INTO submissions (ma_tra_cuu, loai, noi_dung, khu_vuc, ngay_gui)
      VALUES ('Q5V8LD', 'phan-anh', 'Đèn tín hiệu ngã tư chợ bị tắt.', 'Khu phố 1', '2026-12-05');

      -- sửa: LUÔN có WHERE, và WHERE nhắm đúng một hàng (khoá chính hoặc cột UNIQUE)
      UPDATE submissions SET trang_thai = 'dang-xu-ly', can_bo_id = 3
      WHERE ma_tra_cuu = 'M5C3VA';

      -- xoá: không có đường quay lại
      DELETE FROM submissions WHERE id = 12;
    ` },
    { k: 'canh', t: '`UPDATE submissions SET trang_thai = \'da-xu-ly\';` không có `WHERE` là **mọi** hồ sơ thành “đã xử lý”, và CSDL không hỏi lại. Thói quen tốt: viết `WHERE` trước, chạy thử bằng `SELECT` với cùng điều kiện để đếm số hàng sẽ bị chạm, rồi mới đổi `SELECT` thành `UPDATE`/`DELETE`.' },
    { k: 'h', t: 'affectedRows: câu lệnh có chạm được gì không?' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/routes/admin/trash.js (rút gọn): xoá vĩnh viễn một tin trong thùng rác
      const [r] = await pool.query(
        'DELETE FROM submissions WHERE id = ? AND deleted_at IS NOT NULL',
        [req.params.id]
      );
      if (r.affectedRows === 0) {
        return res.status(404).json({ error: 'Không tìm thấy tin trong thùng rác.' });
      }
    ` },
    { k: 'ds', t: [
      '`mysql2` trả kết quả của câu ghi kèm `affectedRows` (số hàng bị chạm) và với `INSERT` là `insertId` (id CSDL vừa cấp).',
      'Điều kiện `AND deleted_at IS NOT NULL` nằm **trong** câu `DELETE`: chỉ xoá được tin đang ở thùng rác. Một tin đang xử lý thì câu chạy mà không chạm hàng nào, `affectedRows` là 0, trả 404. Luật nằm ở câu lệnh, không nằm ở một câu `if` chạy trước đó.',
      'Đây là hạt giống của [[72]]: `UPDATE … WHERE <điều kiện>` rồi xem `affectedRows` là cách “kiểm và ghi” trong **một** bước, không ai chen vào giữa được.'
    ] },

    { k: 'h', t: 'Xoá mềm và thùng rác' },
    { k: 'p', t: 'Dự án gần như không bao giờ `DELETE` một tin báo ngay. “Xoá” là **đánh dấu**: ghi giờ vào cột `deleted_at` và người xoá vào `deleted_by`. Tin vẫn nằm trong bảng, chỉ là mọi trang danh sách đều lọc `deleted_at IS NULL` ([[68]]).' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/routes/admin/trash.js (rút gọn)
      /* VÌ SAO CẦN: cán bộ lỡ tay bấm nhầm là mất luôn tin báo của bà con.
         Tin vào thùng rác được GIỮ 7 NGÀY, trong thời gian đó khôi phục lại được. */
      const GIU_NGAY = 7;

      async function donRacQuaHan() {
        /* Tin tố giác bị sàng lọc đánh "Tin giả" (giu_cho_lanh_dao = 1) KHÔNG tự
           xoá: giữ tới khi lãnh đạo khôi phục hoặc xoá tay — một lần bấm không
           được làm mất một tố giác thật. */
        const [r] = await pool.query(
          \`DELETE FROM submissions
           WHERE deleted_at IS NOT NULL
             AND deleted_at < NOW() - INTERVAL ? DAY
             AND giu_cho_lanh_dao = 0\`,
          [GIU_NGAY]);
        return r.affectedRows;
      }

      router.delete('/:id', async (req, res) => {
        // Chỉ lãnh đạo mới được xoá vĩnh viễn — tránh cán bộ thường xoá mất chứng cứ
        if (!laLanhDao(req.staff)) return res.status(403).json({ error: 'Chỉ lãnh đạo mới được xoá vĩnh viễn.' });
        /* Xoá vĩnh viễn không hoàn tác được: ghi TRƯỚC, ghi không được thì không
           xoá. Ghi cả mã tra cứu — sau khi xoá, đó là thứ duy nhất còn lại để
           đối chiếu với người dân hay hồ sơ giấy. */
        await ghiNhatKyTruoc(pool, req, { hanhDong: 'trash_purge', /* ... */ chiTiet: { maTraCuu } });
        // ... rồi mới DELETE như ở trên
      });
    ` },
    { k: 'bang', dau: ['Việc', 'Ai làm được', 'Hoàn tác?'], dong: [
      ['Bỏ vào thùng rác (`SET deleted_at = NOW()`)', 'Cán bộ trong phạm vi', 'Được, trong 7 ngày'],
      ['Khôi phục (`SET deleted_at = NULL`, trạng thái về hàng chờ)', 'Cán bộ trong phạm vi ([[64]])', 'Được'],
      ['Tự dọn quá 7 ngày (trừ tin giữ cho lãnh đạo)', 'Máy chủ, mỗi lần mở thùng rác', 'Không'],
      ['Xoá vĩnh viễn ngay, dọn sạch thùng rác', 'Chỉ lãnh đạo, ghi nhật ký **trước**', 'Không']
    ] },
    { k: 'ds', t: [
      'Dọn quá hạn chạy **mỗi lần mở thùng rác** thay vì một tác vụ hẹn giờ riêng: chú thích nói “đơn giản hơn dựng cron job, mà vẫn bảo đảm dữ liệu không tồn mãi”.',
      '“Ghi trước, ghi không được thì không làm” chỉ dành cho việc **không hoàn tác được**. Việc hoàn tác được (khôi phục) thì ghi sau cũng được: hỏng còn sửa lại được.',
      'Xoá mềm có giá: mọi câu đọc phải nhớ `deleted_at IS NULL`, quên một chỗ là tin đã xoá hiện lại (chú thích ở [[68]] kể đúng chuyện đó). Đổi lại, một cú bấm nhầm không xoá mất một tố giác.',
      'Thùng rác cũng chịu phạm vi hồ sơ: chú thích trong `trash.js` ghi “Vào thùng rác không làm hồ sơ Mật hết Mật”.'
    ] },
    { k: 'du-an', t: 'Tìm mọi chỗ đánh dấu xoá mềm: `grep -rn "deleted_at = NOW()" server/src/routes`. Tìm mọi chỗ `DELETE FROM submissions`: `grep -rn "DELETE FROM submissions" server/src`. Với mỗi câu `DELETE`, đọc điều kiện `WHERE` của nó: có câu nào xoá được một tin **không** nằm trong thùng rác không?' }
  ],
  lam: [
    { k: 'thu', id: '69t', loai: 'sql',
      de: '(1) Thêm tin mới: mã `Q5V8LD`, loại `phan-anh`, nội dung `Đèn tín hiệu ngã tư chợ bị tắt.`, khu vực `Khu phố 1`, ngày gửi `2026-12-05`. Không ghi `id`, `an_danh`, `trang_thai`, `can_bo_id`. (2) Chuyển **riêng** tin `M5C3VA` sang `dang-xu-ly` và phân cho cán bộ 3.',
      mau: ma`
        INSERT INTO submissions (id, ma_tra_cuu, loai, noi_dung, an_danh, trang_thai, khu_vuc, ngay_gui)
        VALUES (13, 'Q5V8LD', 'phan-anh', 'Đèn tín hiệu ngã tư chợ bị tắt.', 0, 'moi', 'Khu phố 1', '2026-12-05');
        UPDATE submissions SET trang_thai = 'dang-xu-ly', can_bo_id = 3;
      `,
      giai: ma`
        INSERT INTO submissions (ma_tra_cuu, loai, noi_dung, khu_vuc, ngay_gui)
        VALUES ('Q5V8LD', 'phan-anh', 'Đèn tín hiệu ngã tư chợ bị tắt.', 'Khu phố 1', '2026-12-05');

        UPDATE submissions
        SET trang_thai = 'dang-xu-ly', can_bo_id = 3
        WHERE ma_tra_cuu = 'M5C3VA';
      `,
      giai_thich: 'Bản mẫu quên `WHERE` ở câu `UPDATE`: cả 13 tin thành “đang xử lý” và cùng giao cho cán bộ 3, kể cả những tin đã xong. Nó còn tự ghi `an_danh = 0` cho tin mới: một tin không ai khai là có danh tính bị ghi thành “không ẩn danh”. Để CSDL lấy mặc định (`an_danh` mặc định 1) an toàn hơn đoán thay người gửi.',
      goi_y: ['`INSERT INTO submissions (ma_tra_cuu, loai, noi_dung, khu_vuc, ngay_gui) VALUES (…)`.', '`UPDATE … SET trang_thai = \'dang-xu-ly\', can_bo_id = 3 WHERE ma_tra_cuu = \'M5C3VA\'`.'],
      kiem: [
        { sau: "SELECT id, an_danh, trang_thai, can_bo_id FROM submissions WHERE ma_tra_cuu = 'Q5V8LD'", ra: [[13, 1, 'moi', null]], ten: 'Tin mới có id 13, an_danh mặc định 1, trạng thái moi, chưa phân công' },
        { sau: "SELECT trang_thai, can_bo_id FROM submissions WHERE ma_tra_cuu = 'M5C3VA'", ra: [['dang-xu-ly', 3]] },
        { sau: "SELECT COUNT(*) FROM submissions WHERE trang_thai = 'dang-xu-ly'", ra: [[4]], ten: 'Chỉ một tin đổi trạng thái (3 cũ + 1)', bao: 'UPDATE phải có WHERE.' },
        { thay_doi: 1, ten: 'Câu UPDATE chạm đúng 1 hàng' }
      ] },
    { k: 'thu', id: '69t2', loai: 'sql',
      nap: NAP_69T2,
      de: 'Bảng `submissions` đã có thêm hai cột `deleted_at`, `deleted_by`; tin `W6D4KC` đã nằm trong thùng rác. (1) Bỏ tin `B9F2NM` vào thùng rác: cán bộ 1 làm, lúc `2026-12-10 09:00:00`. **Không** xoá hàng. (2) Viết câu liệt kê `ma_tra_cuu` của các tin đang trong thùng rác, tin vào thùng rác gần nhất trước.',
      mau: ma`
        DELETE FROM submissions WHERE ma_tra_cuu = 'B9F2NM';
        SELECT ma_tra_cuu FROM submissions WHERE deleted_at IS NOT NULL;
      `,
      giai: ma`
        UPDATE submissions
        SET deleted_at = '2026-12-10 09:00:00', deleted_by = 1
        WHERE ma_tra_cuu = 'B9F2NM';

        SELECT ma_tra_cuu
        FROM submissions
        WHERE deleted_at IS NOT NULL
        ORDER BY deleted_at DESC;
      `,
      giai_thich: 'Bản mẫu xoá hẳn: tin của người dân biến mất, không khôi phục được, không còn dấu ai xoá. Xoá mềm là một câu `UPDATE` ghi **lúc nào** và **ai**: thùng rác hiện được “ai bỏ vào”, nhật ký đối chiếu được, và trong 7 ngày một cú bấm nhầm sửa lại được.',
      goi_y: ['Xoá mềm là `UPDATE … SET deleted_at = …, deleted_by = … WHERE ma_tra_cuu = …`.', 'Thùng rác: `WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC`.'],
      kiem: [
        { sau: 'SELECT COUNT(*) FROM submissions', ra: [[12]], ten: 'Vẫn đủ 12 hàng: không hàng nào bị xoá thật' },
        { sau: "SELECT deleted_at, deleted_by FROM submissions WHERE ma_tra_cuu = 'B9F2NM'", ra: [['2026-12-10 09:00:00', 1]] },
        { ra: [['B9F2NM'], ['W6D4KC']], ten: 'Thùng rác: B9F2NM rồi W6D4KC' },
        { ma_khong: 'DELETE FROM' }
      ] },
    { k: 'may', tieu: 'Tập thói quen “SELECT trước khi sửa”', buoc: [
      'Mở một bài SQL bất kỳ ở trên. Trước khi viết câu `UPDATE`, viết `SELECT COUNT(*) FROM submissions WHERE <điều kiện bạn định dùng>;` và chạy.',
      'Số ra có đúng số hàng bạn muốn sửa không? Nếu là 12 (cả bảng) thì điều kiện sai.',
      'Chỉ khi số đúng mới đổi `SELECT COUNT(*)` thành `UPDATE … SET …` giữ nguyên `WHERE`.',
      'Trên CSDL thật, làm thêm một bước: sao lưu bảng trước khi sửa hàng loạt ([[73]]).'
    ] }
  ],
  kiem: [
    { id: '69a', hoi: '`UPDATE submissions SET trang_thai = \'da-xu-ly\';` chạy xong thì sao?', chon: ['Báo lỗi vì thiếu WHERE', 'Sửa hàng đầu tiên', 'Sửa mọi hàng trong bảng, không hỏi lại', 'Không sửa gì'], dung: 2, giai: 'Viết WHERE trước.' },
    { id: '69b', hoi: 'Câu `DELETE … WHERE id = ? AND deleted_at IS NOT NULL` trả `affectedRows` bằng 0. Nghĩa là?', chon: ['Không có tin đó trong thùng rác (không có, hoặc đang xử lý): trả 404', 'Đã xoá xong', 'CSDL hỏng', 'Phải chạy lại'], dung: 0, giai: 'Luật nằm trong câu lệnh.' },
    { id: '69c', hoi: '“Xoá mềm” là gì?', chon: ['Xoá chậm', 'Xoá rồi sao lưu', 'Xoá nội dung, giữ mã', 'Đánh dấu `deleted_at` (và người xoá), hàng vẫn còn; mọi trang lọc nó ra'], dung: 3, giai: 'Khôi phục được trong thời hạn giữ.' },
    { id: '69d', hoi: 'Vì sao xoá vĩnh viễn phải ghi nhật ký **trước**, ghi không được thì không xoá?', chon: ['Cho nhanh', 'Xoá rồi thì không còn gì để đối chiếu; ghi sau mà hỏng là mất dấu vĩnh viễn', 'Vì MySQL bắt buộc', 'Để cán bộ đọc'], dung: 1, giai: 'Việc không hoàn tác được thì dấu vết đi trước.' },
    { id: '69e', hoi: 'Tin tố giác bị đánh “Tin giả” khi sàng lọc (`giu_cho_lanh_dao = 1`) có tự bị xoá sau 7 ngày không?', chon: ['Có', 'Không: giữ tới khi lãnh đạo khôi phục hoặc xoá tay', 'Xoá sau 1 ngày', 'Xoá ngay'], dung: 1, giai: 'Một lần bấm không được làm mất một tố giác thật.' },
    { id: '69f', hoi: 'Ai được xoá vĩnh viễn một tin trong thùng rác?', chon: ['Mọi cán bộ', 'Người gửi', 'Máy chủ, bất cứ lúc nào', 'Chỉ lãnh đạo, để cán bộ thường không xoá mất chứng cứ'], dung: 3, giai: '[[64]].' },
    { id: '69g', hoi: 'Giá phải trả của xoá mềm là gì?', chon: ['Mọi câu đọc phải nhớ lọc `deleted_at IS NULL`; quên một chỗ là tin đã xoá hiện lại', 'Tốn gấp đôi bộ nhớ', 'Không khôi phục được', 'Chậm khi thêm'], dung: 0, giai: '[[68]].' },
    { id: '69h', hoi: 'Vì sao bản mẫu của 69t ghi `an_danh = 0` cho tin mới là sai?', chon: ['Sai kiểu', 'Vì cột không có', 'Đoán thay người gửi rằng họ không ẩn danh; để CSDL lấy mặc định an toàn hơn', 'Vì 0 là NULL'], dung: 2, giai: 'Mặc định của cột `an_danh` là 1.' }
  ],
  them: [
    { k: 'thu', id: '69u', loai: 'sql', cao: true,
      nap: NAP_69U,
      de: 'Viết lượt dọn thùng rác tự động. Mốc “bây giờ” là `2026-12-11 08:00:00`, giữ 7 ngày, nên quá hạn là `deleted_at < \'2026-12-04 08:00:00\'`. Tin `giu_cho_lanh_dao = 1` **không** tự xoá. Làm hai câu theo đúng thứ tự: (1) **trước**: ghi vào `nhat_ky` một dòng `hanh_dong = \'trash_auto_purge\'`, `so_tin` = số tin sắp xoá (dùng `INSERT … SELECT COUNT(*) …` với **cùng** điều kiện); (2) xoá vĩnh viễn các tin đó.',
      mau: ma`
        DELETE FROM ho_so WHERE deleted_at < '2026-12-04 08:00:00';
        INSERT INTO nhat_ky (hanh_dong, so_tin)
        SELECT 'trash_auto_purge', COUNT(*) FROM ho_so WHERE deleted_at < '2026-12-04 08:00:00';
      `,
      giai: ma`
        INSERT INTO nhat_ky (hanh_dong, so_tin)
        SELECT 'trash_auto_purge', COUNT(*)
        FROM ho_so
        WHERE deleted_at IS NOT NULL
          AND deleted_at < '2026-12-04 08:00:00'
          AND giu_cho_lanh_dao = 0;

        DELETE FROM ho_so
        WHERE deleted_at IS NOT NULL
          AND deleted_at < '2026-12-04 08:00:00'
          AND giu_cho_lanh_dao = 0;
      `,
      giai_thich: 'Bản mẫu xoá trước rồi mới đếm: nhật ký ghi 0 tin, không ai biết hai tin vừa mất. Nó cũng quên điều kiện `giu_cho_lanh_dao = 0`, nên xoá luôn tin A3, một tố giác đang chờ lãnh đạo xem lại. Hai câu dùng **cùng** điều kiện, viết y hệt: con số trong nhật ký khớp đúng số hàng bị xoá.',
      goi_y: ['`INSERT INTO nhat_ky (hanh_dong, so_tin) SELECT \'trash_auto_purge\', COUNT(*) FROM ho_so WHERE …;`', 'Điều kiện: `deleted_at IS NOT NULL AND deleted_at < \'2026-12-04 08:00:00\' AND giu_cho_lanh_dao = 0`.', 'Chép nguyên điều kiện sang câu `DELETE`.'],
      kiem: [
        { sau: 'SELECT hanh_dong, so_tin FROM nhat_ky', ra: [['trash_auto_purge', 2]], ten: 'Nhật ký ghi đúng 2 tin sắp xoá' },
        { sau: 'SELECT id FROM ho_so ORDER BY id', ra: [[1], [3], [5], [6]], ten: 'Còn lại 1, 3 (giữ cho lãnh đạo), 5 (chưa quá hạn), 6' },
        { thay_doi: 2, ten: 'Câu cuối (DELETE) xoá đúng 2 hàng' },
        { ma_co: 'giu_cho_lanh_dao' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'MySQL 8.0: INSERT Statement', url: 'https://dev.mysql.com/doc/refman/8.0/en/insert.html', loai: 'doc' },
      { ten: 'MySQL 8.0: UPDATE Statement', url: 'https://dev.mysql.com/doc/refman/8.0/en/update.html', loai: 'doc' },
      { ten: 'MySQL 8.0: DELETE Statement', url: 'https://dev.mysql.com/doc/refman/8.0/en/delete.html', loai: 'doc' },
      { ten: 'SQLBolt: bài 13–15 (INSERT, UPDATE, DELETE)', url: 'https://sqlbolt.com/lesson/inserting_rows', loai: 'doc' },
      { ten: 'YouTube: soft delete pattern (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=soft+delete+database+pattern+deleted_at', loai: 'video' }
    ] }
  ]
};
