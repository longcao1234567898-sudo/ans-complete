'use strict';
const { ma } = require('../../cong-cu');

module.exports = {
  n: 70,
  muc_tieu: [
    'Hiểu vì sao tách dữ liệu thành nhiều bảng và nối lại bằng **khoá ngoại**; chọn đúng `ON DELETE CASCADE` hay `ON DELETE SET NULL`',
    'Viết được `JOIN` và `LEFT JOIN`, biết khi nào hàng bị rơi mất, và đếm đúng với `COUNT(cột)`',
    'Khi nối bảng nhân sự, chỉ lấy đúng cột cần: không bao giờ kéo băm mật khẩu ra API',
    'Hiểu **chỉ mục** (index): vì sao tìm nhanh, giá phải trả, và chỉ mục nhiều cột dùng theo thứ tự từ trái'
  ],
  hoc: [
    { k: 'p', t: 'Một ý kiến có loại, có cán bộ phụ trách, có ảnh đính kèm, có lịch sử đổi trạng thái. Nhét hết vào một hàng thì tên cán bộ lặp lại ở hàng nghìn hồ sơ, đổi tên một người là phải sửa hàng nghìn chỗ. Cơ sở dữ liệu quan hệ làm khác: mỗi thứ một bảng, hàng này **trỏ** sang hàng kia bằng `id`.' },
    { k: 'ma', ngon: 'sql', t: ma`
      -- database/hop_thu_an_ninh_so.sql (bản gốc, rút gọn)
      CREATE TABLE submissions (
          id BIGINT PRIMARY KEY AUTO_INCREMENT,
          category_id INT,
          assigned_to INT,
          -- ...
          FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
          FOREIGN KEY (assigned_to) REFERENCES staff(id) ON DELETE SET NULL
      );
      CREATE TABLE submission_images (
          id BIGINT PRIMARY KEY AUTO_INCREMENT,
          submission_id BIGINT NOT NULL,
          image_url VARCHAR(500) NOT NULL,
          -- ...
          FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE CASCADE
      );
    ` },
    { k: 'ds', t: [
      '**Khoá ngoại** (foreign key): cột `assigned_to` chỉ được chứa `id` của một cán bộ **có thật** (hoặc NULL). CSDL từ chối câu ghi trỏ vào hư không.',
      '`ON DELETE SET NULL`: xoá cán bộ thì hồ sơ của họ **còn**, chỉ thành “chưa phân công”. Hồ sơ của người dân không được mất theo một tài khoản.',
      '`ON DELETE CASCADE`: xoá hồ sơ thì ảnh đính kèm và lịch sử trạng thái **đi theo**. Ảnh không có hồ sơ thì không còn nghĩa, mà để lại là rác chứa dữ liệu người dân.',
      'Không khai gì thì mặc định là **chặn**: còn hàng con trỏ tới thì không xoá được hàng cha. Chú thích trong `trash.js` kể đúng ca này: có bảng con trỏ tới `submissions` mà không đặt `ON DELETE CASCADE`, nên lệnh dọn thùng rác quá hạn bị chặn.',
      'Cột khoá ngoại và cột được trỏ tới phải cùng kiểu (`BIGINT` với `BIGINT`), và bảng phải là InnoDB ([[67]]).'
    ] },

    { k: 'h', t: 'JOIN: nối lại khi đọc' },
    { k: 'ma', ngon: 'sql', t: ma`
      -- server/src/routes/admin/trash.js (rút gọn)
      SELECT s.id, s.tracking_code, s.deleted_at,
             st.full_name AS deleted_by_name,          -- chỉ đúng cột cần của bảng staff
             c.name AS category_name
      FROM submissions s
      LEFT JOIN staff st      ON st.id = s.deleted_by
      LEFT JOIN categories c  ON c.id = s.category_id
      WHERE s.deleted_at IS NOT NULL
      ORDER BY s.deleted_at DESC;
    ` },
    { k: 'bang', dau: ['Kiểu nối', 'Giữ hàng nào', 'Hay dùng khi'], dong: [
      ['`JOIN` (INNER)', 'Chỉ hàng **có cặp** ở cả hai bảng', 'Chắc chắn luôn có cặp'],
      ['`LEFT JOIN`', 'Mọi hàng của bảng bên trái; không có cặp thì cột bên phải là NULL', 'Hồ sơ chưa phân công, chưa phân loại vẫn phải hiện']
    ] },
    { k: 'ds', t: [
      '`s`, `st`, `c` là **bí danh** bảng: viết `s.id` cho ngắn và không lẫn hai cột `id`.',
      'Dùng `JOIN` thường thay cho `LEFT JOIN` ở trang danh sách là hồ sơ **chưa phân công** biến mất khỏi danh sách: đúng nhóm cần làm trước lại không ai thấy.',
      'Đếm khi có `LEFT JOIN`: `COUNT(*)` đếm cả hàng không có cặp (thành 1), `COUNT(s.id)` chỉ đếm giá trị khác NULL (thành 0).'
    ] },
    { k: 'canh', t: 'Nối sang bảng `staff` thì lấy đúng `st.full_name AS …`. Viết `SELECT s.*, st.*` là kéo theo `password_hash`, số điện thoại, email của cán bộ vào mọi câu trả lời API dùng câu đó. Không ai định để lộ, nhưng một dấu `*` là đủ.' },

    { k: 'h', t: 'Chỉ mục: mục lục của bảng' },
    { k: 'p', t: 'Không có chỉ mục, tìm `WHERE tracking_code = \'K7M2QX\'` nghĩa là đọc **từng hàng** của bảng. Chỉ mục (index) là một cấu trúc sắp sẵn theo cột, như mục lục cuối sách: tìm một mã trong hàng triệu hàng chỉ cần vài bước. Khoá chính và cột `UNIQUE` tự có chỉ mục.' },
    { k: 'ma', ngon: 'sql', t: ma`
      -- trong bảng submissions (bản gốc):
      INDEX idx_status (status),
      INDEX idx_created_at (created_at),
      INDEX idx_ip_created (ip_address, created_at),      -- chỉ mục hai cột

      -- cách viết riêng một câu, chạy được cả ở MySQL lẫn SQLite:
      CREATE INDEX idx_anh_ho_so ON submission_images (submission_id);

      -- hỏi CSDL định làm thế nào (MySQL):
      EXPLAIN SELECT id FROM submissions WHERE tracking_code = 'K7M2QX';
    ` },
    { k: 'ds', t: [
      'Chỉ mục hai cột `(ip_address, created_at)` phục vụ câu “mạng này gửi mấy tin trong giờ qua”: lọc cột đầu, rồi khoảng thời gian ở cột sau. Thứ tự cột quan trọng: chỉ mục này giúp câu lọc theo `ip_address`, **không** giúp câu chỉ lọc theo `created_at`.',
      'Giá phải trả: mỗi câu ghi phải cập nhật thêm mọi chỉ mục, và chỉ mục chiếm chỗ. Đặt chỉ mục cho cột hay nằm trong `WHERE`, `JOIN … ON`, `ORDER BY`; đừng đặt cho mọi cột.',
      'Cột khoá ngoại nên có chỉ mục (MySQL tự tạo nếu thiếu): xoá một hồ sơ thì CSDL phải tìm nhanh mọi ảnh trỏ tới nó.',
      'Chỉ mục còn là lớp chống nghẽn: một câu đếm chạy trên mỗi lượt gửi mà phải đọc cả bảng thì một đợt gửi dồn đủ làm chậm cả hệ thống ([[61]]).'
    ] },
    { k: 'du-an', t: 'Đếm khoá ngoại trong tệp gốc: `grep -c "FOREIGN KEY" database/hop_thu_an_ninh_so.sql`. Xem từng cái là `CASCADE` hay `SET NULL`: `grep -n "ON DELETE" database/hop_thu_an_ninh_so.sql`. Với mỗi khoá ngoại, tự hỏi: xoá hàng cha thì hàng con **nên** đi theo hay ở lại? Rồi tìm các chỗ nối bảng `staff` trong mã: `grep -rn "JOIN staff" server/src/routes | head`. Chỗ nào lấy cột gì?' }
  ],
  lam: [
    { k: 'thu', id: '70t', loai: 'sql',
      de: 'Liệt kê **mọi** tin với hai cột: `ma_tra_cuu` và `ten_dang_nhap` của cán bộ phụ trách (bảng `can_bo`, nối qua `submissions.can_bo_id`). Tin chưa phân công vẫn phải hiện (cột cán bộ là NULL). Sắp theo `id` của tin.',
      mau: ma`
        SELECT s.ma_tra_cuu, c.ten_dang_nhap
        FROM submissions s
        JOIN can_bo c ON c.id = s.can_bo_id
        ORDER BY s.id;
      `,
      giai: ma`
        SELECT s.ma_tra_cuu, c.ten_dang_nhap
        FROM submissions s
        LEFT JOIN can_bo c ON c.id = s.can_bo_id
        ORDER BY s.id;
      `,
      giai_thich: '`JOIN` thường chỉ giữ hàng có cặp: năm tin chưa phân công rơi khỏi kết quả, không báo lỗi gì. Trên trang lãnh đạo, đó đúng là năm việc cần giao ngay. `LEFT JOIN` giữ mọi hàng bên trái.',
      goi_y: ['`LEFT JOIN can_bo c ON c.id = s.can_bo_id`.'],
      kiem: [
        { ra: [['K7M2QX', 'canbo01'], ['P4N8RT', 'canbo02'], ['H2W9KZ', 'canbo01'], ['M5C3VA', null], ['T8J6PB', 'canbo03'], ['R3Q7XE', 'canbo02'], ['B9F2NM', null], ['W6D4KC', null], ['Z2M8HQ', 'canbo03'], ['N7K5TA', 'canbo01'], ['C4X9PW', null], ['E8R3JV', null]], ten: 'Đủ 12 tin, 5 tin chưa phân công có cán bộ NULL' },
        { ma_co: 'LEFT JOIN' }
      ] },
    { k: 'thu', id: '70t2', loai: 'sql',
      de: 'Đếm số tin mỗi cán bộ đang phụ trách. Kết quả hai cột `ten_dang_nhap`, `so`; **mọi** cán bộ đều có mặt, kể cả người chưa phụ trách tin nào (số 0). Sắp theo `so` giảm dần, hoà thì theo `ten_dang_nhap` tăng dần.',
      mau: ma`
        SELECT c.ten_dang_nhap, COUNT(*) AS so
        FROM can_bo c
        LEFT JOIN submissions s ON s.can_bo_id = c.id
        GROUP BY c.id
        ORDER BY so DESC, c.ten_dang_nhap;
      `,
      giai: ma`
        SELECT c.ten_dang_nhap, COUNT(s.id) AS so
        FROM can_bo c
        LEFT JOIN submissions s ON s.can_bo_id = c.id
        GROUP BY c.id, c.ten_dang_nhap
        ORDER BY so DESC, c.ten_dang_nhap ASC;
      `,
      giai_thich: 'Bản mẫu gần đúng: `LEFT JOIN` từ bảng `can_bo` giữ được `lanhdao01`. Nhưng `COUNT(*)` đếm **hàng**, và `LEFT JOIN` sinh cho `lanhdao01` một hàng có phần tin toàn NULL, nên đếm ra 1. `COUNT(s.id)` chỉ đếm giá trị khác NULL: ra 0. Trên bảng phân công, “1 việc” và “0 việc” là hai quyết định giao việc khác nhau.',
      goi_y: ['Bắt đầu `FROM can_bo c LEFT JOIN submissions s …` để giữ mọi cán bộ.', 'Đếm `COUNT(s.id)`, không `COUNT(*)`.'],
      kiem: [
        { ra: [['canbo01', 3], ['canbo02', 2], ['canbo03', 2], ['lanhdao01', 0]], ten: 'canbo01 3, canbo02 2, canbo03 2, lanhdao01 0' },
        { cot: ['ten_dang_nhap', 'so'] }
      ] }
  ],
  kiem: [
    { id: '70a', hoi: 'Xoá một tài khoản cán bộ. Hồ sơ người đó phụ trách nên thế nào, và khai bằng gì?', chon: ['Còn nguyên, thành chưa phân công: `ON DELETE SET NULL`', 'Bị xoá theo: `ON DELETE CASCADE`', 'Chặn không cho xoá cán bộ', 'Chuyển cho lãnh đạo tự động'], dung: 0, giai: 'Hồ sơ người dân không mất theo một tài khoản.' },
    { id: '70b', hoi: 'Vì sao ảnh đính kèm dùng `ON DELETE CASCADE`?', chon: ['Cho nhanh', 'Vì ảnh không quan trọng', 'Hồ sơ bị xoá vĩnh viễn thì ảnh không còn nghĩa, để lại là rác chứa dữ liệu người dân', 'Vì MySQL bắt buộc'], dung: 2, giai: 'Và lịch sử trạng thái cũng vậy.' },
    { id: '70c', hoi: 'Trang danh sách dùng `JOIN staff` (không phải `LEFT JOIN`) để lấy tên cán bộ phụ trách. Hồ sơ nào biến mất?', chon: ['Hồ sơ đã xong', 'Không hồ sơ nào', 'Hồ sơ mật', 'Hồ sơ chưa phân công, đúng nhóm cần làm trước'], dung: 3, giai: 'JOIN thường chỉ giữ hàng có cặp.' },
    { id: '70d', hoi: '`SELECT s.*, st.* FROM submissions s LEFT JOIN staff st …` nguy hiểm ở đâu?', chon: ['Kéo cả băm mật khẩu, số điện thoại, email cán bộ ra mọi chỗ dùng câu đó', 'Chậm', 'Sai cú pháp', 'Không nguy hiểm'], dung: 0, giai: 'Chỉ lấy đúng cột cần.' },
    { id: '70e', hoi: 'Với `LEFT JOIN`, cán bộ không có tin nào. `COUNT(*)` và `COUNT(s.id)` cho ra?', chon: ['0 và 0', '1 và 0', '0 và 1', '1 và 1'], dung: 1, giai: '`COUNT(cột)` bỏ qua NULL.' },
    { id: '70f', hoi: 'Chỉ mục `(ip_address, created_at)` giúp câu nào?', chon: ['Chỉ lọc theo `created_at`', 'Mọi câu', '`WHERE ip_address = ? AND created_at > ?`', 'Không câu nào'], dung: 2, giai: 'Dùng theo thứ tự từ trái.' },
    { id: '70g', hoi: 'Giá phải trả khi thêm chỉ mục là gì?', chon: ['Không có', 'Mất dữ liệu', 'Đọc chậm hơn', 'Mỗi câu ghi phải cập nhật thêm chỉ mục, và chỉ mục chiếm chỗ'], dung: 3, giai: 'Đặt cho cột hay lọc, nối, sắp xếp.' },
    { id: '70h', hoi: 'Khoá ngoại không khai `ON DELETE` gì. Xoá hàng cha còn hàng con trỏ tới thì sao?', chon: ['Xoá cả hai', 'Bị chặn: CSDL từ chối xoá', 'Hàng con thành NULL', 'Không sao'], dung: 1, giai: 'Ca chú thích trong `trash.js` kể.' }
  ],
  them: [
    { k: 'thu', id: '70u', loai: 'sql', cao: true,
      nap: 'PRAGMA foreign_keys = ON;\n',
      de: 'Tạo bảng `anh_dinh_kem`: `id` số nguyên tự tăng khoá chính; `submission_id` `INT` bắt buộc, trỏ tới `submissions(id)`, xoá hồ sơ thì ảnh **đi theo**; `duong_dan` `VARCHAR(500)` bắt buộc; `kiem_boi` `INT` (cán bộ đã kiểm ảnh, có thể rỗng), trỏ tới `can_bo(id)`, xoá cán bộ thì ảnh **ở lại** với `kiem_boi` rỗng. Tạo chỉ mục tên `idx_anh_ho_so` trên `submission_id`. Rồi thêm ba ảnh: hồ sơ 3 `tep/a1.jpg` (cán bộ 1 kiểm), hồ sơ 3 `tep/a2.jpg` (chưa ai kiểm), hồ sơ 6 `tep/b1.jpg` (cán bộ 2 kiểm).',
      mau: ma`
        CREATE TABLE anh_dinh_kem (
          id INT PRIMARY KEY AUTO_INCREMENT,
          submission_id INT NOT NULL,
          duong_dan VARCHAR(500) NOT NULL,
          kiem_boi INT
        );
        INSERT INTO anh_dinh_kem (submission_id, duong_dan, kiem_boi) VALUES
          (3, 'tep/a1.jpg', 1), (3, 'tep/a2.jpg', NULL), (6, 'tep/b1.jpg', 2);
      `,
      giai: ma`
        CREATE TABLE anh_dinh_kem (
          id INT PRIMARY KEY AUTO_INCREMENT,
          submission_id INT NOT NULL,
          duong_dan VARCHAR(500) NOT NULL,
          kiem_boi INT,
          FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE CASCADE,
          FOREIGN KEY (kiem_boi) REFERENCES can_bo(id) ON DELETE SET NULL
        );
        CREATE INDEX idx_anh_ho_so ON anh_dinh_kem (submission_id);
        INSERT INTO anh_dinh_kem (submission_id, duong_dan, kiem_boi) VALUES
          (3, 'tep/a1.jpg', 1), (3, 'tep/a2.jpg', NULL), (6, 'tep/b1.jpg', 2);
      `,
      giai_thich: 'Không có khoá ngoại thì xoá hồ sơ 3 để lại hai ảnh mồ côi, vẫn chứa hình người dân gửi, không còn trang nào hiện hay dọn chúng. Xoá cán bộ 1 thì ảnh vẫn ghi “cán bộ 1 đã kiểm”, trỏ vào một người không còn. Khai `CASCADE`/`SET NULL` là bắt CSDL tự giữ hai luật đó ở mọi đường xoá, kể cả đường bạn chưa viết.',
      goi_y: ['`FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE CASCADE` đặt cuối danh sách cột.', 'Cột thứ hai: `… REFERENCES can_bo(id) ON DELETE SET NULL`.', 'Chỉ mục viết riêng: `CREATE INDEX idx_anh_ho_so ON anh_dinh_kem (submission_id);`.'],
      kiem: [
        { sau: 'SELECT "table", "from", on_delete FROM pragma_foreign_key_list(\'anh_dinh_kem\') ORDER BY "from"', ra: [['can_bo', 'kiem_boi', 'SET NULL'], ['submissions', 'submission_id', 'CASCADE']], ten: 'Hai khoá ngoại: kiem_boi SET NULL, submission_id CASCADE' },
        { sau: "SELECT COUNT(*) FROM pragma_index_list('anh_dinh_kem') WHERE name = 'idx_anh_ho_so'", ra: [[1]], ten: 'Có chỉ mục idx_anh_ho_so' },
        { sau: 'DELETE FROM can_bo WHERE id = 1; SELECT duong_dan, kiem_boi FROM anh_dinh_kem ORDER BY id', ra: [['tep/a1.jpg', null], ['tep/a2.jpg', null], ['tep/b1.jpg', 2]], ten: 'Xoá cán bộ 1: ảnh còn, kiem_boi thành NULL' },
        { sau: 'DELETE FROM submissions WHERE id = 3; SELECT duong_dan FROM anh_dinh_kem', ra: [['tep/b1.jpg']], ten: 'Xoá hồ sơ 3: hai ảnh của nó đi theo' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'MySQL 8.0: FOREIGN KEY Constraints', url: 'https://dev.mysql.com/doc/refman/8.0/en/create-table-foreign-keys.html', loai: 'doc' },
      { ten: 'MySQL 8.0: JOIN Clause', url: 'https://dev.mysql.com/doc/refman/8.0/en/join.html', loai: 'doc' },
      { ten: 'MySQL 8.0: How MySQL Uses Indexes', url: 'https://dev.mysql.com/doc/refman/8.0/en/mysql-indexes.html', loai: 'doc' },
      { ten: 'MySQL 8.0: Multiple-Column Indexes', url: 'https://dev.mysql.com/doc/refman/8.0/en/multiple-column-indexes.html', loai: 'doc' },
      { ten: 'SQLBolt: bài 6–7 (JOIN, OUTER JOIN)', url: 'https://sqlbolt.com/lesson/select_queries_with_joins', loai: 'doc' },
      { ten: 'YouTube: SQL joins explained (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=sql+inner+join+left+join+explained', loai: 'video' }
    ] }
  ]
};
