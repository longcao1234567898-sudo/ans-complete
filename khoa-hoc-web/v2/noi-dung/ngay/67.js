'use strict';
const { ma } = require('../../cong-cu');

module.exports = {
  n: 67,
  muc_tieu: [
    'Hiểu cơ sở dữ liệu quan hệ: cơ sở dữ liệu chứa bảng, bảng có cột (kiểu cố định) và hàng (từng bản ghi); vì sao máy chủ cần nó thay cho mảng trong bộ nhớ',
    'Đọc được câu `CREATE TABLE` của dự án: kiểu `INT`, `BIGINT`, `CHAR`, `VARCHAR`, `TEXT`, `DATETIME`, `BOOLEAN`, `ENUM`; ràng buộc `PRIMARY KEY`, `AUTO_INCREMENT`, `NOT NULL`, `UNIQUE`, `DEFAULT`, `CHECK`',
    'Hiểu `NULL` là “không biết”, khác 0 và khác chuỗi rỗng, và vì sao phải viết `IS NULL`',
    'Biết vì sao dự án chọn `utf8mb4` và vì sao ràng buộc đặt ở cơ sở dữ liệu là lớp bảo vệ mã không thay được'
  ],
  hoc: [
    { k: 'p', t: 'Máy chủ mini ở [[66]] giữ mọi thứ trong một mảng: khởi động lại là mất sạch, và hai tiến trình Node không nhìn thấy mảng của nhau. **Cơ sở dữ liệu** (CSDL) là một chương trình riêng chuyên giữ dữ liệu bền, cho nhiều máy chủ cùng đọc ghi, và tự giữ những luật mà bạn khai với nó. Dự án dùng **MySQL** (hoặc bản anh em MariaDB); máy chủ Express nói chuyện với nó qua thư viện `mysql2`.' },
    { k: 'bang', dau: ['Từ', 'Nghĩa', 'Ở dự án'], dong: [
      ['Cơ sở dữ liệu (database)', 'Một ngăn chứa nhiều bảng', '`hop_thu_an_ninh_so`'],
      ['Bảng (table)', 'Một loại thứ cần lưu', '`submissions`, `staff`, `news`…'],
      ['Cột (column)', 'Một thuộc tính, **kiểu cố định**', '`tracking_code`, `status`, `created_at`'],
      ['Hàng (row)', 'Một bản ghi', 'Một ý kiến người dân gửi'],
      ['Lược đồ (schema)', 'Tập các câu `CREATE TABLE`: bản hợp đồng về hình dạng dữ liệu', '`database/hop_thu_an_ninh_so.sql` cùng các tệp nâng cấp ([[73]])']
    ] },

    { k: 'h', t: 'Đọc một câu CREATE TABLE thật' },
    { k: 'ma', ngon: 'sql', t: ma`
      -- database/hop_thu_an_ninh_so.sql (bản gốc, rút gọn; các tệp nâng cấp đã thêm nhiều cột)
      CREATE TABLE submissions (
          id BIGINT PRIMARY KEY AUTO_INCREMENT,
          tracking_code CHAR(6) NOT NULL UNIQUE,
          original_content TEXT NOT NULL,
          category_id INT,
          status ENUM('received','processing','resolved','rejected') DEFAULT 'received',
          assigned_to INT,
          is_flagged BOOLEAN DEFAULT FALSE,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    ` },
    { k: 'bang', dau: ['Kiểu', 'Chứa gì', 'Ví dụ ở trên'], dong: [
      ['`INT` / `BIGINT`', 'Số nguyên (khoảng ±2 tỉ / rất lớn)', '`id`, `category_id`'],
      ['`CHAR(n)`', 'Chuỗi đúng n ký tự', '`tracking_code` (mã tra cứu 6 ký tự)'],
      ['`VARCHAR(n)`', 'Chuỗi tối đa n ký tự', 'tên đăng nhập, số điện thoại'],
      ['`TEXT`', 'Chuỗi dài', 'nội dung ý kiến'],
      ['`DATETIME`', 'Ngày giờ', '`created_at`'],
      ['`BOOLEAN`', 'Thật ra là `TINYINT(1)`: 0 hoặc 1', '`is_flagged`'],
      ['`ENUM(...)`', 'Một trong vài giá trị **liệt kê sẵn**', '`status`: allow-list ngay trong lược đồ']
    ] },
    { k: 'ds', t: [
      '**`PRIMARY KEY`**: mỗi hàng một giá trị, không trùng, không rỗng. Là “số chứng minh” của hàng. `AUTO_INCREMENT` để CSDL tự cấp số kế tiếp.',
      '**`NOT NULL`**: bắt buộc có giá trị. **`UNIQUE`**: không hai hàng nào trùng giá trị ở cột này. **`DEFAULT`**: không ghi thì lấy giá trị này.',
      '`id` nội bộ tăng dần (1, 2, 3…) nên đoán được và lộ ra số tin đã nhận. Người dân không bao giờ thấy `id`: họ cầm **mã tra cứu** ngẫu nhiên ([[78]]). Hai thứ khác vai: `id` để nối bảng, mã tra cứu để đưa ra ngoài.',
      'Ở MySQL, câu `INSERT` hỏng giữa chừng vẫn có thể “tiêu” một số `AUTO_INCREMENT`: dãy `id` có lỗ là bình thường, đừng dùng nó để đếm.',
      '`ENGINE=InnoDB`: bộ lưu trữ có giao dịch, khoá ngoại và khoá theo hàng; [[70]] và [[72]] cần cả ba.'
    ] },
    { k: 'luat', t: 'Ràng buộc trong lược đồ là lớp bảo vệ **mã không thay được**. Mã có thể quên kiểm, hai yêu cầu song song có thể cùng kiểm thấy “chưa trùng” rồi cùng ghi. Một cột `UNIQUE` thì CSDL **từ chối** câu ghi thứ hai, dù mã có sai đến đâu. “Mọi giới hạn đếm phải atomic.” dựa đúng vào điều này ([[72]]).' },

    { k: 'h', t: 'NULL là “không biết”' },
    { k: 'p', t: '`NULL` không phải 0, không phải chuỗi rỗng. Nó nghĩa là “không có giá trị / không biết”. Mọi phép so sánh với `NULL` cho ra `NULL` (không đúng, không sai), kể cả `NULL = NULL`. Vì vậy:' },
    { k: 'ma', ngon: 'sql', t: ma`
      SELECT * FROM submissions WHERE can_bo_id = NULL;      -- luôn 0 hàng: "= NULL" không bao giờ đúng
      SELECT * FROM submissions WHERE can_bo_id IS NULL;     -- đúng cách: tin chưa phân công
      SELECT COALESCE(can_bo_id, 0) FROM submissions;        -- thay NULL bằng 0 khi hiển thị
    ` },
    { k: 'p', t: 'Bạn đã gặp hệ quả an ninh của việc này ở [[64]]: cờ tố giác mật là `NULL` thì `COALESCE(cờ, 1)` coi như **có** cờ. Viết `cờ = 0` trần thì một hồ sơ cờ `NULL` rơi khỏi cả “được xem” lẫn “không được xem”, tuỳ câu bạn viết.' },

    { k: 'h', t: 'utf8mb4: đủ chỗ cho mọi chữ' },
    { k: 'ds', t: [
      'Trong MySQL, bảng mã tên `utf8` cũ chỉ chứa ký tự tối đa 3 byte. Biểu tượng cảm xúc và một số chữ hiếm cần 4 byte: ghi vào là lỗi hoặc bị cắt. **`utf8mb4`** là UTF-8 đầy đủ ([[28]]).',
      'Tệp lược đồ của dự án mở đầu bằng `SET NAMES utf8mb4;` kèm chú thích: để tệp được đọc đúng UTF-8 dù máy cài mặc định bảng mã khác. Thiếu dòng này, chữ Việt trong dữ liệu mẫu có thể vào kho thành chữ lỗi.',
      '`COLLATE utf8mb4_unicode_ci`: luật so sánh **không phân biệt hoa thường** (`ci` = case-insensitive) và cũng **không phân biệt dấu**: `\'hoa\' = \'Hòa\'` là đúng. Tiện cho tìm kiếm; nhưng nhớ điều đó khi một cột `UNIQUE` chứa chữ Việt.'
    ] },
    { k: 'canh', t: 'Bộ thử SQL trong khoá học chạy **SQLite** ngay trên trình duyệt (không cần cài MySQL), đã đổi sẵn các cách viết riêng của MySQL như `AUTO_INCREMENT`, `ENGINE=…`, `ENUM`. SQLite **không** kiểm độ dài `VARCHAR(n)` và coi `ENUM` là chữ thường; muốn CSDL chặn giá trị lạ thì dùng `CHECK (cột IN (…))`, cách này chạy được cả ở MySQL 8.' },
    { k: 'du-an', t: 'Đếm số bảng trong tệp gốc: `grep -c "^CREATE TABLE" database/hop_thu_an_ninh_so.sql`. Đếm tệp nâng cấp: `ls database/nang_cap_v*.sql | wc -l`. Xem bảng `submissions` đã được đổi bao nhiêu lần: `grep -l "ALTER TABLE submissions" database/nang_cap_v*.sql | wc -l`. Ghi lại “lúc tôi đọc là …”: con số sẽ đổi khi dự án lớn lên.' }
  ],
  lam: [
    { k: 'thu', id: '67t', loai: 'sql',
      de: 'Tạo bảng `nhom_tin` gồm: `id` số nguyên tự tăng làm khoá chính; `ma` `VARCHAR(20)` bắt buộc và không trùng; `ten` `VARCHAR(100)` bắt buộc (không có mặc định); `thu_tu` `INT` mặc định 0; `hien` `BOOLEAN` mặc định `TRUE`. Rồi thêm ba nhóm (không ghi `id`, để CSDL tự cấp): `to-giac` “Tố giác” thứ tự 1, `phan-anh` “Phản ánh” thứ tự 2, `gop-y` “Góp ý” thứ tự 3.',
      mau: ma`
        CREATE TABLE nhom_tin (
          id INT,
          ma VARCHAR(20),
          ten VARCHAR(100),
          thu_tu INT,
          hien BOOLEAN
        );
        INSERT INTO nhom_tin (id, ma, ten, thu_tu, hien) VALUES
          (1, 'to-giac', 'Tố giác', 1, TRUE),
          (2, 'phan-anh', 'Phản ánh', 2, TRUE),
          (3, 'gop-y', 'Góp ý', 3, TRUE);
      `,
      giai: ma`
        CREATE TABLE nhom_tin (
          id INT PRIMARY KEY AUTO_INCREMENT,
          ma VARCHAR(20) NOT NULL UNIQUE,
          ten VARCHAR(100) NOT NULL,
          thu_tu INT DEFAULT 0,
          hien BOOLEAN DEFAULT TRUE
        );
        INSERT INTO nhom_tin (ma, ten, thu_tu) VALUES
          ('to-giac', 'Tố giác', 1),
          ('phan-anh', 'Phản ánh', 2),
          ('gop-y', 'Góp ý', 3);
      `,
      giai_thich: 'Bản mẫu tạo đúng các cột nhưng không khai luật nào: CSDL nhận mã trùng, nhận hàng thiếu tên, và cột `id` không tự tăng nên ai quên ghi `id` là có hàng mang `id` rỗng. Ràng buộc là cách bạn nói với CSDL “từ chối giúp tôi những thứ này”, kể cả khi mã máy chủ có lỗi.',
      goi_y: ['Khoá chính tự tăng: `id INT PRIMARY KEY AUTO_INCREMENT`.', 'Bắt buộc và không trùng: `NOT NULL UNIQUE` sau kiểu.', 'Mặc định: `DEFAULT 0`, `DEFAULT TRUE`. Câu `INSERT` chỉ liệt kê `(ma, ten, thu_tu)`.'],
      kiem: [
        { sau: 'SELECT id, ma, ten, thu_tu, hien FROM nhom_tin ORDER BY id', ra: [[1, 'to-giac', 'Tố giác', 1, 1], [2, 'phan-anh', 'Phản ánh', 2, 1], [3, 'gop-y', 'Góp ý', 3, 1]], ten: 'Bảng có đúng ba nhóm, id 1–3, hien = 1' },
        { sau: "INSERT OR IGNORE INTO nhom_tin (ma, ten) VALUES ('to-giac', 'Trùng mã'); SELECT COUNT(*) FROM nhom_tin", ra: [[3]], ten: 'Thêm mã trùng bị CSDL từ chối (UNIQUE)' },
        { sau: "INSERT OR IGNORE INTO nhom_tin (ma) VALUES ('khac'); SELECT COUNT(*) FROM nhom_tin WHERE ma = 'khac'", ra: [[0]], ten: 'Thiếu tên bị từ chối (NOT NULL)' },
        { sau: "INSERT OR IGNORE INTO nhom_tin (ten) VALUES ('Không mã'); SELECT COUNT(*) FROM nhom_tin WHERE ten = 'Không mã'", ra: [[0]], ten: 'Thiếu mã bị từ chối (NOT NULL)' },
        { sau: "INSERT INTO nhom_tin (ma, ten) VALUES ('khan', 'Khẩn'); SELECT id > 3, thu_tu, hien FROM nhom_tin WHERE ma = 'khan'", ra: [[1, 0, 1]], ten: 'Không ghi id, thu_tu, hien: CSDL tự cấp id mới (sau 3) và lấy mặc định' },
        { ma_co: 'PRIMARY KEY' }
      ] },
    { k: 'thu', id: '67t2', loai: 'sql',
      de: 'Trong CSDL mẫu của khoá (gõ `SHOW TABLES;` rồi `DESCRIBE submissions;` để xem), liệt kê cột `ma_tra_cuu` của các tin **chưa phân công** cán bộ, tức cột `can_bo_id` không có giá trị.',
      mau: ma`
        SELECT ma_tra_cuu FROM submissions WHERE can_bo_id = NULL;
      `,
      giai: ma`
        SELECT ma_tra_cuu FROM submissions WHERE can_bo_id IS NULL;
      `,
      giai_thich: '`= NULL` không bao giờ đúng, vì so với “không biết” thì kết quả cũng là “không biết”. Câu sai không báo lỗi, chỉ lặng lẽ trả 0 hàng: trên trang cán bộ, đó là năm tin không ai nhận mà không ai thấy.',
      goi_y: ['So với NULL phải dùng `IS NULL` (hoặc `IS NOT NULL`).'],
      kiem: [
        { ra: [['M5C3VA'], ['B9F2NM'], ['W6D4KC'], ['C4X9PW'], ['E8R3JV']], thu_tu: false, ten: 'Đúng năm tin chưa phân công' },
        { cot: ['ma_tra_cuu'] },
        { ma_co: 'IS NULL' }
      ] },
    { k: 'may', tieu: 'Nhìn CSDL thật (nếu máy bạn có MySQL)', buoc: [
      'Chỉ làm trên **bản sao ở máy bạn**, không bao giờ trên CSDL của máy chủ đang phục vụ người dân.',
      'Nạp lược đồ gốc vào một CSDL thử theo hướng dẫn trong tệp (`database/hop_thu_an_ninh_so.sql`, đoạn “CÁCH DÙNG”), rồi chạy lần lượt các tệp nâng cấp ([[73]] giải thích vì sao phải đúng thứ tự).',
      'Trong `mysql`: `SHOW TABLES;` rồi `DESCRIBE submissions;`. So với câu `CREATE TABLE` gốc ở trên: những cột nào do tệp nâng cấp thêm vào?',
      'Thử `SELECT \'hoa\' = \'Hòa\';` và `SELECT \'hoa\' = \'Hòa\' COLLATE utf8mb4_bin;`. Hai kết quả khác nhau vì sao?'
    ] }
  ],
  kiem: [
    { id: '67a', hoi: 'Vì sao máy chủ cần cơ sở dữ liệu thay cho một mảng trong bộ nhớ?', chon: ['Mảng chậm hơn', 'Dữ liệu bền qua lần khởi động lại, nhiều tiến trình cùng đọc ghi, và CSDL tự giữ các luật đã khai', 'Vì Express bắt buộc', 'Vì mảng không chứa được chữ Việt'], dung: 1, giai: 'Máy chủ mini ở [[66]] mất hết khi khởi động lại.' },
    { id: '67b', hoi: 'Cột `tracking_code CHAR(6) NOT NULL UNIQUE` đảm bảo điều gì?', chon: ['Mã luôn ngẫu nhiên', 'Mã được mã hoá', 'Mỗi hàng có mã, và không hai hàng nào trùng mã; CSDL từ chối câu ghi vi phạm', 'Mã chỉ có chữ in hoa'], dung: 2, giai: 'Ngẫu nhiên là việc của mã máy chủ ([[78]]).' },
    { id: '67c', hoi: '`SELECT … WHERE can_bo_id = NULL` trả gì?', chon: ['Không hàng nào: so với NULL cho ra “không biết”; phải viết `IS NULL`', 'Các hàng chưa phân công', 'Báo lỗi cú pháp', 'Mọi hàng'], dung: 0, giai: 'Câu sai mà không báo lỗi.' },
    { id: '67d', hoi: 'Vì sao người dân cầm mã tra cứu chứ không cầm `id`?', chon: ['`id` quá dài', 'Vì MySQL không cho đọc `id`', 'Vì `id` là chữ', '`id` tăng dần nên đoán được và lộ số tin đã nhận; mã tra cứu ngẫu nhiên thì không'], dung: 3, giai: '`id` để nối bảng, mã để đưa ra ngoài.' },
    { id: '67e', hoi: 'Bảng mã `utf8` cũ của MySQL thiếu gì so với `utf8mb4`?', chon: ['Chữ có dấu', 'Ký tự 4 byte như biểu tượng cảm xúc', 'Chữ số', 'Không thiếu gì'], dung: 1, giai: '`utf8mb4` là UTF-8 đầy đủ.' },
    { id: '67f', hoi: 'Với `COLLATE utf8mb4_unicode_ci`, `\'hoa\' = \'Hòa\'` cho ra gì?', chon: ['Sai', 'Lỗi', 'Đúng: không phân biệt hoa thường và dấu', 'NULL'], dung: 2, giai: 'Muốn so từng byte thì dùng `utf8mb4_bin`.' },
    { id: '67g', hoi: 'Hai yêu cầu song song cùng kiểm “mã chưa có” rồi cùng ghi. Lớp nào chặn được câu ghi thứ hai?', chon: ['Ràng buộc `UNIQUE` của cột: CSDL từ chối câu ghi vi phạm, mã có sai cũng vậy', 'Câu `if` trong mã', 'Trình duyệt', 'Không lớp nào'], dung: 0, giai: 'Nền của [[72]].' },
    { id: '67h', hoi: 'Dãy `id` tự tăng có lỗ (1, 2, 4…). Nghĩa là gì?', chon: ['Có người xoá dữ liệu trái phép', 'CSDL hỏng', 'Phải sửa ngay', 'Không nhất thiết gì cả: MySQL có thể tiêu số của câu ghi hỏng; đừng dùng `id` để đếm'], dung: 3, giai: 'Đếm thì dùng `COUNT(*)` ([[68]]).' }
  ],
  them: [
    { k: 'thu', id: '67u', loai: 'sql', cao: true,
      de: 'Thiết kế bảng `phien_dang_nhap` giữ phiên làm mới của cán bộ ([[63]]): `id` `BIGINT` tự tăng khoá chính; `staff_id` `INT` bắt buộc; `token_hash` `CHAR(64)` bắt buộc, không trùng (lưu **băm**, không lưu vé thô); `trang_thai` `VARCHAR(10)` bắt buộc, mặc định `\'con-han\'`, chỉ nhận `\'con-han\'` hoặc `\'thu-hoi\'` (dùng `CHECK`); `expires_at` `DATETIME` bắt buộc; `created_at` `DATETIME` mặc định `CURRENT_TIMESTAMP`. Rồi thêm một phiên: cán bộ 2, băm `\'a1b2c3d4e5f60718\'` lặp 4 lần (64 ký tự), hết hạn `\'2027-01-10 08:00:00\'`.',
      mau: ma`
        CREATE TABLE phien_dang_nhap (
          id BIGINT PRIMARY KEY AUTO_INCREMENT,
          staff_id INT,
          token VARCHAR(500),
          trang_thai VARCHAR(10),
          expires_at DATETIME,
          created_at DATETIME
        );
        INSERT INTO phien_dang_nhap (staff_id, token, expires_at)
        VALUES (2, 'eyJhbGciOiJIUzI1NiJ9.vé-thô-lưu-thẳng', '2027-01-10 08:00:00');
      `,
      giai: ma`
        CREATE TABLE phien_dang_nhap (
          id BIGINT PRIMARY KEY AUTO_INCREMENT,
          staff_id INT NOT NULL,
          token_hash CHAR(64) NOT NULL UNIQUE,
          trang_thai VARCHAR(10) NOT NULL DEFAULT 'con-han'
            CHECK (trang_thai IN ('con-han', 'thu-hoi')),
          expires_at DATETIME NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
        INSERT INTO phien_dang_nhap (staff_id, token_hash, expires_at)
        VALUES (2, 'a1b2c3d4e5f60718a1b2c3d4e5f60718a1b2c3d4e5f60718a1b2c3d4e5f60718', '2027-01-10 08:00:00');
      `,
      giai_thich: 'Bản mẫu lưu **vé thô**: ai đọc được bảng (bản sao lưu bị lộ, một câu truy vấn lỡ tay) là cầm được phiên của cán bộ. Lưu băm thì bảng lộ cũng không dùng được ([[63]]). Không có `CHECK` thì `trang_thai` nhận cả `\'Thu-hoi\'` lẫn `\'xong\'`: một phiên thu hồi bị viết sai chữ hoa vẫn được tính là còn hạn ở câu `WHERE trang_thai = \'thu-hoi\'`. Allow-list ngay trong lược đồ chặn từ gốc.',
      goi_y: ['`CHECK (trang_thai IN (\'con-han\', \'thu-hoi\'))` viết ngay sau định nghĩa cột (hoặc cuối bảng).', 'Băm SHA-256 viết dạng chữ hex dài đúng 64 ký tự: `CHAR(64)`.', '`created_at DATETIME DEFAULT CURRENT_TIMESTAMP`.'],
      kiem: [
        { sau: 'SELECT staff_id, token_hash, trang_thai, expires_at FROM phien_dang_nhap', ra: [[2, 'a1b2c3d4e5f60718a1b2c3d4e5f60718a1b2c3d4e5f60718a1b2c3d4e5f60718', 'con-han', '2027-01-10 08:00:00']], ten: 'Có đúng một phiên, trạng thái mặc định con-han' },
        { sau: 'SELECT id, created_at IS NOT NULL FROM phien_dang_nhap', ra: [[1, 1]], ten: 'id tự cấp, created_at tự điền' },
        { sau: "INSERT OR IGNORE INTO phien_dang_nhap (staff_id, token_hash, expires_at) VALUES (3, 'a1b2c3d4e5f60718a1b2c3d4e5f60718a1b2c3d4e5f60718a1b2c3d4e5f60718', '2027-01-11 08:00:00'); SELECT COUNT(*) FROM phien_dang_nhap", ra: [[1]], ten: 'Băm trùng bị từ chối (UNIQUE)' },
        { sau: "INSERT OR IGNORE INTO phien_dang_nhap (staff_id, token_hash, trang_thai, expires_at) VALUES (3, 'ffff', 'Thu-hoi', '2027-01-11 08:00:00'); SELECT COUNT(*) FROM phien_dang_nhap", ra: [[1]], ten: 'Trạng thái ngoài danh sách bị từ chối (CHECK)' },
        { sau: "INSERT OR IGNORE INTO phien_dang_nhap (token_hash, expires_at) VALUES ('eeee', '2027-01-11 08:00:00'); SELECT COUNT(*) FROM phien_dang_nhap", ra: [[1]], ten: 'Thiếu staff_id bị từ chối (NOT NULL)' },
        { sau: "INSERT OR IGNORE INTO phien_dang_nhap (staff_id, token_hash) VALUES (3, 'dddd'); SELECT COUNT(*) FROM phien_dang_nhap", ra: [[1]], ten: 'Thiếu expires_at bị từ chối (NOT NULL)' },
        { sau: "INSERT INTO phien_dang_nhap (staff_id, token_hash, trang_thai, expires_at) VALUES (3, 'cccc', 'thu-hoi', '2027-01-11 08:00:00'); SELECT COUNT(*) FROM phien_dang_nhap", ra: [[2]], ten: 'Trạng thái thu-hoi được nhận' },
        { ma_khong: 'VARCHAR(500)', bao: 'Không có cột chứa vé thô.' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'MySQL 8.0: CREATE TABLE', url: 'https://dev.mysql.com/doc/refman/8.0/en/create-table.html', loai: 'doc' },
      { ten: 'MySQL 8.0: Data Types', url: 'https://dev.mysql.com/doc/refman/8.0/en/data-types.html', loai: 'doc' },
      { ten: 'MySQL 8.0: Working with NULL Values', url: 'https://dev.mysql.com/doc/refman/8.0/en/working-with-null.html', loai: 'doc' },
      { ten: 'MySQL 8.0: The utf8mb4 Character Set', url: 'https://dev.mysql.com/doc/refman/8.0/en/charset-unicode-utf8mb4.html', loai: 'doc' },
      { ten: 'SQLBolt: bài tập SQL tương tác', url: 'https://sqlbolt.com/', loai: 'doc' },
      { ten: 'YouTube: relational database basics (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=relational+database+tables+primary+key+explained', loai: 'video' }
    ] }
  ]
};
