'use strict';
const { ma } = require('../../cong-cu');

const NAP_73T = ma`
  PRAGMA foreign_keys = ON;
  CREATE TABLE ho_so (
    id INTEGER PRIMARY KEY,
    ma TEXT NOT NULL UNIQUE,
    muc_bao_mat TEXT,
    to_giac_mat INTEGER NOT NULL DEFAULT 0
  );
  INSERT INTO ho_so (ma, muc_bao_mat, to_giac_mat) VALUES
    ('K7M2QX', 'thuong', 0), ('P4N8RT', 'can_bao_ve', 0), ('T8J6PB', 'mat', 1),
    ('W6D4KC', NULL, 0), ('C4X9PW', '', 0), ('B9F2NM', 'thuong', 0);
  CREATE TABLE khoa_mo_phong (
    ho_so_id INTEGER NOT NULL PRIMARY KEY REFERENCES ho_so (id) ON DELETE CASCADE,
    so_lan INTEGER NOT NULL DEFAULT 0,
    dem_tu TEXT NOT NULL
  );
  INSERT INTO khoa_mo_phong VALUES (2, 3, '2026-12-01 08:00:00');
`;

const CO_SAN_73T2 = ma`
  // ---- có sẵn, giữ nguyên ----
  /* CSDL giả: mỗi lần hỏi trả theo kịch bản: 'co' (có cột), 'thieu' (chưa chạy tệp nâng cấp),
     'loi' (mất kết nối). Hết kịch bản thì lặp lại phần tử cuối. */
  function taoCsdl(kichBan) {
    let i = 0;
    const db = {
      soLanHoi: 0,
      cauDaHoi: [],
      async query(sql) {
        db.soLanHoi += 1;
        db.cauDaHoi.push(String(sql));
        await Promise.resolve();
        const k = kichBan[Math.min(i++, kichBan.length - 1)];
        if (k === 'thieu') { const e = new Error("Unknown column 'to_giac_mat' in 'field list'"); e.code = 'ER_BAD_FIELD_ERROR'; throw e; }
        if (k === 'loi') { const e = new Error('Connection lost'); e.code = 'PROTOCOL_CONNECTION_LOST'; throw e; }
        return [[], []];
      },
    };
    return db;
  }
  async function thu(kichBan, soLan) {          // gọi coCot() soLan lần liền nhau
    const db = taoCsdl(kichBan);
    const coCot = taoDoCot(db);
    const kq = [];
    for (let n = 0; n < soLan; n += 1) kq.push(await coCot());
    return { kq, soLanHoi: db.soLanHoi, coLimit0: db.cauDaHoi.every((c) => /LIMIT 0\s*$/i.test(c)) };
  }
  // ---- hết phần có sẵn ----
`;

const GIAI_73T2 = ma`
  function taoDoCot(db) {
    let coCot = false;                          // chỉ nhớ khi CÓ
    return async function () {
      if (coCot) return true;
      try {
        await db.query('SELECT to_giac_mat, ngoai_tham_quyen FROM submissions LIMIT 0');
        coCot = true;
      } catch {
        /* lỗi bất kỳ: coi như thiếu cột, lần sau hỏi lại */
      }
      return coCot;
    };
  }

  function dieuKienCanBo(laLanhDao, coCot) {
    if (laLanhDao) return '1 = 1';
    if (!coCot) return '1 = 0';                 // chưa nâng cấp: cán bộ không thấy gì
    return '(COALESCE(to_giac_mat, 1) = 0 AND COALESCE(ngoai_tham_quyen, 1) = 0)';
  }
`;

const DIEU_KIEN = '(COALESCE(to_giac_mat, 1) = 0 AND COALESCE(ngoai_tham_quyen, 1) = 0)';

const GIAI_73U = ma`
  const MUC = ['bang', 'trigger', 'thu_tuc', 'view'];

  function soBanSao(that, banSao, moiTuLuc) {
    const loi = [];
    const so = (x) => Number.isInteger(x) && x >= 0;
    for (const k of MUC) {
      if (!so(that?.[k]) || !so(banSao?.[k])) loi.push(k + ': không đọc được');
      else if (that[k] !== banSao[k]) loi.push(k + ': thật ' + that[k] + ', bản sao ' + banSao[k]);
    }
    if (!so(that?.y_kien) || !so(banSao?.y_kien) || !so(moiTuLuc)) loi.push('y_kien: không đọc được');
    else if (banSao.y_kien > that.y_kien) loi.push('y_kien: bản sao nhiều hơn thật ' + (banSao.y_kien - that.y_kien));
    else if (banSao.y_kien < that.y_kien - moiTuLuc) loi.push('y_kien: thiếu ' + (that.y_kien - moiTuLuc - banSao.y_kien));
    return { dat: loi.length === 0, loi };
  }
`;

const THAT = { bang: 41, trigger: 2, thu_tuc: 4, view: 1, y_kien: 120 };

module.exports = {
  n: 73,
  muc_tieu: [
    'Đọc được một tệp `database/nang_cap_vXX.sql`: phần đầu nói vì sao, lúc nào chạy, chạy lại được không, cần quyền gì; phần thân viết để **chạy lại nhiều lần không hỏng**',
    'Hiểu **hạ cấp có chủ đích**: mã mới gặp CSDL chưa nâng cấp thì dò cột/bảng, nhớ khi có, và chọn phía an toàn cho người tố giác',
    'Sao lưu đúng: bản sao ở nơi khác, mã hoá trước khi rời máy, khoá mở cất riêng, và **khôi phục thử** mới tính là có bản sao',
    'Biết bản sao lưu không bao giờ được lọt vào kho mã, và dự án chặn điều đó bằng hai lớp'
  ],
  hoc: [
    { k: 'p', t: 'Hệ thống đang chạy thì không xoá CSDL làm lại được: trong đó đã có ý kiến của bà con. Mỗi lần mã cần bảng hay cột mới, dự án viết một tệp `database/nang_cap_vXX.sql`, đánh số tăng dần, chỉ **thêm** phần mới. Tìm số mới nhất: `ls database/nang_cap_v*.sql | sort -V | tail -1` (lúc viết bài là v43; `sort -V` xếp v9 trước v10, `sort` thường thì không).' },

    { k: 'h', t: 'Giải phẫu một tệp nâng cấp' },
    { k: 'ma', ngon: 'sql', t: ma`
      SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1
      -- ============================================================================
      -- NÂNG CẤP V25 — BẢNG GIỮ CHỖ GỬI TIN (giới hạn đếm atomic)
      -- ============================================================================
      USE hop_thu_an_ninh_so;
      -- VÌ SAO (luật 6): … Xem server/src/lib/giu-cho-gui.js.
      -- Chưa chạy tệp này thì máy chủ VẪN NHẬN TIN (như trước bản vá) và in cảnh báo
      -- đỏ vào log: giới hạn gửi tin chưa chống được gửi dồn.
      -- THỜI ĐIỂM: chạy trước hoặc sau khi cập nhật mã đều được.
      -- Chạy lại nhiều lần không báo lỗi, không đổi thêm gì.

      CREATE TABLE IF NOT EXISTS khoa_gui_tam (
        khoa     VARCHAR(80)  NOT NULL PRIMARY KEY,
        chu      CHAR(36)     NOT NULL,
        het_han  DATETIME(3)  NOT NULL,
        INDEX idx_khoa_gui_tam_het_han (het_han)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

      -- Kiểm lại: phải ra 1 dòng
      SHOW TABLES LIKE 'khoa_gui_tam';
    ` },
    { k: 'ds', t: [
      '`SET NAMES utf8mb4` ở dòng đầu: công cụ chạy SQL trên máy cài mặc định latin1 sẽ đọc sai chữ có dấu trong chú thích và dữ liệu ([[67]]).',
      'Chọn đúng CSDL (`USE …`, hoặc dặn “chọn sẵn database”): thiếu là lỗi “No database selected”, hoặc tệ hơn là chạy nhầm vào CSDL khác.',
      '**VÌ SAO**, **THỜI ĐIỂM**, **chạy lại được không**, **QUYỀN** cần có: người chạy tệp thường không phải người viết mã. Họ cần biết đủ để quyết định mà không phải hỏi.',
      'Câu **kiểm lại** ở cuối (“phải ra 1 dòng”): người chạy tự thấy tệp đã làm xong việc.',
      'Thiếu bảng thì máy chủ làm gì: ghi ngay trong tệp. Đó là hợp đồng giữa tệp nâng cấp và mã.'
    ] },

    { k: 'h', t: 'Chạy lại nhiều lần không hỏng' },
    { k: 'p', t: 'Người vận hành mất kết nối giữa chừng, không biết tệp chạy tới đâu, thì cách an toàn duy nhất là **chạy lại cả tệp**. Vì vậy mỗi câu phải chịu được việc phần của nó đã làm rồi (tính chất này gọi là *idempotent*). `CREATE TABLE IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS` (SQLite; MySQL 8 thì không có) là cách dễ. MySQL 8 cũng không có `ADD COLUMN IF NOT EXISTS`, nên dự án hỏi `information_schema` rồi chọn câu sẽ chạy:' },
    { k: 'ma', ngon: 'sql', t: ma`
      -- database/nang_cap_v26.sql (rút gọn): thêm cột chỉ khi chưa có
      SET @sql = (
        SELECT IF(COUNT(*) = 0,
          'ALTER TABLE submissions ADD COLUMN to_giac_mat TINYINT(1) NOT NULL DEFAULT 0',
          'SELECT ''cột to_giac_mat đã có, bỏ qua''')
        FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = 'submissions' AND column_name = 'to_giac_mat'
      );
      PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

      -- Chuyển mức cũ sang cờ: MỌI hồ sơ không phải 'thuong' (gồm NULL, chuỗi rỗng)
      UPDATE submissions SET to_giac_mat = 1
       WHERE (security_level IS NULL OR security_level <> 'thuong') AND to_giac_mat = 0;
    ` },
    { k: 'ds', t: [
      'Đây là SQL ghép động, nhưng cả hai chuỗi đều là hằng viết trong tệp, không có chữ nào từ người ngoài: đúng câu hỏi soát ở [[71]].',
      'Câu chuyển dữ liệu theo **allow-list**: chỉ `thuong` mới là thường; NULL, chuỗi rỗng (MySQL không nghiêm ngặt lưu thay cho giá trị ENUM lạ), giá trị không ai lường trước đều thành “có cờ”. Viết `IN (\'can_bao_ve\', \'mat\')` là deny-list, và hồ sơ đang được che sẽ lộ ra cho cán bộ.',
      '`(… IS NULL OR … <> \'thuong\')`: so sánh với NULL ra NULL, không ra “đúng” ([[67]]), nên phải hỏi riêng.',
      '`AND to_giac_mat = 0`: chạy lại không đổi thêm dòng nào, số dòng bị đổi ở lần hai là 0.',
      'Tệp v26 còn dặn: **nên sao lưu trước khi chạy**, vì bước chuyển dữ liệu không đảo ngược được (ngoài bằng bản sao lưu).'
    ] },
    { k: 'canh', t: 'Đừng “chạy lại cho sạch” bằng `DROP TABLE` rồi tạo lại. Bảng do lần chạy trước tạo ra có thể đã có dữ liệu thật (lượt đếm, cảnh báo, danh bạ lãnh đạo đã nhập).' },

    { k: 'h', t: 'Hạ cấp có chủ đích khi chưa chạy tệp nâng cấp' },
    { k: 'p', t: 'Mã mới có thể lên máy chủ trước khi ai đó kịp chạy tệp nâng cấp. Dự án không để chuyện đó thành lỗi 500 khắp nơi, cũng không để nó âm thầm mở cửa. Mỗi tệp chọn trước một cách “chạy thiếu”, và cách chọn luôn trả lời một câu: **thiếu thì phía nào an toàn hơn cho người tố giác?**' },
    { k: 'bang', dau: ['Tệp nâng cấp', 'Chưa chạy thì', 'Lúc nào chạy'], dong: [
      ['v25 giữ chỗ gửi tin', 'Vẫn nhận tin, cảnh báo đỏ trong log ([[72]])', 'Trước hay sau khi cập nhật mã đều được'],
      ['v26 hai cờ hồ sơ', 'Cán bộ không thấy hồ sơ nào; lãnh đạo vẫn thấy hết', 'Dừng máy chủ → chạy tệp → cập nhật mã → khởi động lại'],
      ['v37 đếm lần thử PIN', 'Không mở phòng trao đổi; tra cứu và gửi vẫn chạy', '**Bắt buộc** trước khi cập nhật mã'],
      ['v43 danh bạ cảnh sát khu vực', 'Trang Giới thiệu không hiện mục đó; trang cán bộ báo chưa chạy khi bấm lưu', 'Trước hay sau đều được']
    ] },
    { k: 'p', t: 'Vì sao v26 bắt dừng máy chủ? Khoảng hở nguy hiểm ở đây là **mã cũ chạy trên CSDL mới**: mã cũ không biết hai cờ, nên không lọc, và cán bộ đọc được tin tố cáo cán bộ. Mã mới trên CSDL cũ thì ngược lại, an toàn (không ai thấy gì). Mỗi tệp tự nói khoảng hở nào nguy hiểm.' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/pham-vi-ho-so.js
      /* Nhớ khi CÓ cột. Chưa có thì hỏi lại lần sau: chạy v26 xong không phải khởi
         động lại máy chủ. Lỗi vì bất kỳ lý do gì thì coi như thiếu cột. Dò thẳng cột
         thay vì hỏi information_schema: kiểm đúng thứ các câu truy vấn sẽ đụng tới. */
      let _coCot = false;
      export async function coCotCo() {
        if (_coCot) return true;
        try {
          await pool.query('SELECT to_giac_mat, ngoai_tham_quyen FROM submissions LIMIT 0');
          _coCot = true;
        } catch {
          /* để false */
        }
        return _coCot;
      }
    ` },
    { k: 'ds', t: [
      '`LIMIT 0`: không đọc dòng nào, chỉ bắt CSDL kiểm tên cột. Thiếu cột là lỗi ngay.',
      '**Chỉ nhớ khi có.** Nhớ cả “không có” thì chạy tệp nâng cấp xong vẫn phải khởi động lại máy chủ mới thấy, và người vận hành dễ quên bước đó.',
      '**Lỗi gì cũng coi như thiếu.** Không xác nhận được cột thì đi theo phía an toàn (cán bộ không thấy gì), không đoán là có.',
      'Cờ đọc được mà là NULL thì `COALESCE(cờ, 1)` coi là **có** cờ. Một hàng chép tay thiếu cờ không được thành hàng ai cũng xem.'
    ] },

    { k: 'h', t: 'Sao lưu và khôi phục' },
    { k: 'p', t: 'Phần G của `docs/HUONG-DAN-TRIEN-KHAI.md` mô tả bản sao lưu mỗi đêm. Đọc nó như một bài về mô hình đe doạ: bản sao chứa **lời kể của người tố giác**.' },
    { k: 'ma', ngon: 'sh', t: ma`
      # docs/HUONG-DAN-TRIEN-KHAI.md, phần G3 (rút gọn)
      set -euo pipefail
      TEN="hop-thu-$(date +%F-%H%M).sql.gz.age"
      if ! mysqldump --defaults-extra-file="$SAO_LUU_CNF" --single-transaction --routines --triggers "$DB_NAME" \
           | gzip -9 | age -r "$AGE_RECIPIENT" | rclone rcat "$RCLONE_DICH/$TEN.dang-tai"; then
        rclone deletefile "$RCLONE_DICH/$TEN.dang-tai" 2>/dev/null || true
        echo "LOI: sao luu that bai, khong co ban moi" >&2
        exit 1
      fi
      rclone moveto "$RCLONE_DICH/$TEN.dang-tai" "$RCLONE_DICH/$TEN"
    ` },
    { k: 'ds', t: [
      '**Ở nơi khác.** Sao lưu tự động của nhà cung cấp nằm cùng chỗ với CSDL: tài khoản bị khoá, bị chiếm, xoá nhầm cả dịch vụ là mất cả hai.',
      '**Mã hoá trước khi rời máy**, bằng khoá công khai (`age -r …`): máy chủ chỉ giữ khoá *khoá lại được*, khoá *mở ra* cất ngoài. Kẻ chiếm được máy chủ cũng không mở được các bản cũ.',
      '**Chữ trần không chạm đĩa**: dump → nén → mã hoá → tải lên chạy liền một ống `|`, không qua tệp trung gian (ổ SSD không xoá sạch được).',
      '`set -o pipefail`: một khâu trong ống hỏng là cả lệnh hỏng. Thiếu nó, `mysqldump` lỗi giữa chừng mà khâu cuối vẫn tải lên một tệp cụt và báo thành công.',
      '**Tên tạm, xong mới đổi tên thật**: lần hỏng giữa chừng không để lại tệp trông như bản sao lưu.',
      '`--single-transaction`: lấy một ảnh chụp nhất quán của bảng InnoDB mà không khoá bảng, trang web vẫn chạy trong lúc sao lưu.',
      'Tài khoản sao lưu **riêng, chỉ đọc**. Tài liệu ghi lại một bẫy đã gặp thật: thiếu quyền `SHOW_ROUTINE` thì `mysqldump` **không báo lỗi** mà lặng lẽ bỏ hết thủ tục khỏi bản sao.',
      'Khôi phục chỉ đọc lại được danh tính nếu còn **đúng ba khoá cũ** (`ENCRYPTION_KEY` …, [[65]]). Mất khoá là bản sao chỉ còn nửa giá trị.'
    ] },
    { k: 'luat', t: '“Bản sao chưa từng khôi phục thử thì coi như chưa có bản sao.” (Phần G6.) Khôi phục vào một CSDL thử, **không** đè lên CSDL đang chạy; so số bảng, trigger, thủ tục, view, số ý kiến giữa hai bên; xong thì xoá CSDL thử và tệp đã tải về.' },
    { k: 'p', t: 'Còn một lối lộ nữa: bản sao nằm trong thư mục dự án rồi bị `git add -A` vơ lên GitHub. `server/scripts-sao-luu.js` ghi vào `server/sao-luu/`, thư mục đó bị `.gitignore` chặn ở mọi độ sâu. Chưa đủ: trước khi ghi, `kiemDichSaoLuu()` trong `server/dich-sao-luu.js` hỏi chính Git xem đích có thật sự bị bỏ qua không, không hỏi được thì **từ chối ghi**. Không tin suông vào `.gitignore`, vì luật trong đó từng bị xoá lẫn trong một commit không liên quan (luật 11 của CLAUDE.md kể lại chuyện ấy).' },
    { k: 'du-an', t: 'Mở `database/nang_cap_v25.sql`, `nang_cap_v26.sql`, `nang_cap_v37.sql`. Với mỗi tệp ghi ba thứ: lúc nào chạy, chưa chạy thì máy chủ làm gì, vì sao chọn phía đó. Rồi chạy `git check-ignore -v server/sao-luu/thu.sql` ở gốc kho và giải thích dòng in ra (tệp, số dòng, luật). Cuối cùng đọc khối chú thích đầu `server/dich-sao-luu.js`: nó kiểm cả đường theo chữ lẫn đường thật. Vì sao phải kiểm cả hai?' }
  ],
  lam: [
    { k: 'thu', id: '73t', loai: 'sql',
      de: 'Viết phần còn lại của một tệp nâng cấp cho hộp thư mini, sao cho **chạy lại bao nhiêu lần cũng được**. CSDL này đã có cột `to_giac_mat` (bước thêm cột đã chạy) và bảng `khoa_mo_phong` (một lần chạy dở trước đó đã tạo, **đang có dữ liệu**). Ba bước: (1) tạo bảng `khoa_mo_phong (ho_so_id INTEGER NOT NULL PRIMARY KEY REFERENCES ho_so (id) ON DELETE CASCADE, so_lan INTEGER NOT NULL DEFAULT 0, dem_tu TEXT NOT NULL)` nếu chưa có; (2) tạo chỉ mục `idx_ho_so_co` trên `ho_so (to_giac_mat)` nếu chưa có; (3) chuyển dữ liệu: mọi hồ sơ có `muc_bao_mat` **không phải** đúng `\'thuong\'` (kể cả NULL, chuỗi rỗng) thành `to_giac_mat = 1`, và chạy lại thì không đổi thêm dòng nào.',
      nap: NAP_73T,
      mau: ma`
        CREATE TABLE khoa_mo_phong (
          ho_so_id INTEGER NOT NULL PRIMARY KEY REFERENCES ho_so (id) ON DELETE CASCADE,
          so_lan INTEGER NOT NULL DEFAULT 0,
          dem_tu TEXT NOT NULL
        );
        CREATE INDEX idx_ho_so_co ON ho_so (to_giac_mat);
        UPDATE ho_so SET to_giac_mat = 1 WHERE muc_bao_mat IN ('can_bao_ve', 'mat');
      `,
      giai: ma`
        CREATE TABLE IF NOT EXISTS khoa_mo_phong (
          ho_so_id INTEGER NOT NULL PRIMARY KEY REFERENCES ho_so (id) ON DELETE CASCADE,
          so_lan INTEGER NOT NULL DEFAULT 0,
          dem_tu TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_ho_so_co ON ho_so (to_giac_mat);
        UPDATE ho_so SET to_giac_mat = 1
         WHERE (muc_bao_mat IS NULL OR muc_bao_mat <> 'thuong') AND to_giac_mat = 0;
      `,
      giai_thich: 'Bản mẫu vấp ngay câu đầu: bảng đã có từ lần chạy dở, `CREATE TABLE` báo lỗi và cả tệp dừng giữa chừng. Đó đúng là tình huống thật khi người vận hành chạy lại tệp sau lúc mất kết nối. Sửa câu đầu rồi thì câu `UPDATE` vẫn sai kiểu deny-list: liệt kê `can_bao_ve`, `mat` nên bỏ sót NULL và chuỗi rỗng, hai hồ sơ đang được che bị lộ cho cán bộ. Bản đúng coi mọi thứ **không phải** `thuong` là có cờ, và thêm `AND to_giac_mat = 0` để lần chạy sau không đổi gì. Không `DROP TABLE` để tạo lại: bảng đã có dữ liệu thật.',
      goi_y: ['`CREATE TABLE IF NOT EXISTS …`, `CREATE INDEX IF NOT EXISTS …`.', '`muc_bao_mat <> \'thuong\'` với NULL ra NULL: thêm `muc_bao_mat IS NULL OR …` trong ngoặc.', 'Hồ sơ đã có cờ thì không đụng: `AND to_giac_mat = 0`.'],
      kiem: [
        { thay_doi: 3, ten: 'Bước chuyển dữ liệu đổi đúng 3 hồ sơ (T8J6PB đã có cờ, không đổi lại)' },
        { sau: 'SELECT ma, to_giac_mat FROM ho_so ORDER BY id', ra: [['K7M2QX', 0], ['P4N8RT', 1], ['T8J6PB', 1], ['W6D4KC', 1], ['C4X9PW', 1], ['B9F2NM', 0]], ten: 'Chỉ hồ sơ đúng mức thuong giữ cờ 0' },
        { sau: 'SELECT ho_so_id, so_lan FROM khoa_mo_phong', ra: [[2, 3]], ten: 'Dữ liệu sẵn có của khoa_mo_phong còn nguyên' },
        { sau: "SELECT COUNT(*) FROM pragma_index_list('ho_so') WHERE name = 'idx_ho_so_co'", ra: [[1]], ten: 'Có chỉ mục idx_ho_so_co' },
        { ma_co: 'IF NOT EXISTS' }
      ] },
    { k: 'thu', id: '73t2', loai: 'js',
      de: 'Viết hai hàm theo `server/src/lib/pham-vi-ho-so.js`. (1) `taoDoCot(db)` trả về một hàm `async` không tham số, trả `true`/`false`: bảng `submissions` đã có hai cột cờ chưa. Dò bằng `await db.query(\'SELECT to_giac_mat, ngoai_tham_quyen FROM submissions LIMIT 0\')`: không lỗi là có. **Chỉ nhớ khi có** (lần sau trả `true` ngay, không hỏi lại); lỗi bất kỳ thì trả `false` và lần sau hỏi lại. (2) `dieuKienCanBo(laLanhDao, coCot)` trả chuỗi điều kiện: lãnh đạo → `\'1 = 1\'`; cán bộ mà chưa có cột → `\'1 = 0\'`; còn lại → `\'' + DIEU_KIEN + '\'`. Có sẵn `thu(kichBan, soLan)` để bạn thử.',
      mau: CO_SAN_73T2 + '\n' + ma`
        function taoDoCot(db) {
          let nho = null;                           // nhớ kết quả lần đầu cho đỡ hỏi
          return async function () {
            if (nho !== null) return nho;
            try {
              await db.query('SELECT * FROM submissions');
              nho = true;
            } catch {
              nho = false;
            }
            return nho;
          };
        }

        function dieuKienCanBo(laLanhDao, coCot) {
          if (laLanhDao || !coCot) return '1 = 1';   // chưa có cột thì chưa có cờ: cho xem hết
          return '(to_giac_mat = 0 AND ngoai_tham_quyen = 0)';
        }

        thu(['thieu', 'co'], 4).then((x) => console.log(JSON.stringify(x)));
      `,
      giai: CO_SAN_73T2 + '\n' + GIAI_73T2 + '\n' + ma`
        thu(['thieu', 'co'], 4).then((x) => console.log(JSON.stringify(x)));
      `,
      giai_thich: 'Bản mẫu nhớ cả “không có”: chạy tệp nâng cấp xong, máy chủ vẫn tin là thiếu cột tới khi khởi động lại. Nó còn dò bằng `SELECT *`, đọc cả bảng, và không kiểm đúng hai cột sẽ dùng. Tệ nhất là `dieuKienCanBo`: chưa có cột thì cho cán bộ xem hết, tức là mã mới gặp CSDL cũ thì mở toang tin tố cáo cán bộ. Bản đúng đi phía ngược lại: không xác nhận được thì không cho xem; cờ NULL coi như có cờ.',
      goi_y: ['Biến `coCot` nằm ngoài hàm trả về (closure, [[30]]), chỉ gán `true`.', '`catch {}` để trống: không gán gì cả.', 'Thứ tự trong `dieuKienCanBo`: lãnh đạo trước, rồi thiếu cột, rồi điều kiện đầy đủ.'],
      kiem: [
        { goi: 'thu', vao: [['thieu', 'co'], 4], ra: { kq: [false, true, true, true], soLanHoi: 2, coLimit0: true }, bao: 'Chạy tệp nâng cấp xong thì lần hỏi sau thấy cột, không cần khởi động lại.' },
        { goi: 'thu', vao: [['co'], 3], ra: { kq: [true, true, true], soLanHoi: 1, coLimit0: true }, bao: 'Có rồi thì nhớ, không hỏi lại.' },
        { goi: 'thu', vao: [['loi', 'thieu', 'co'], 5], ra: { kq: [false, false, true, true, true], soLanHoi: 3, coLimit0: true }, bao: 'Lỗi bất kỳ coi như thiếu, lần sau hỏi lại.' },
        { goi: 'dieuKienCanBo', vao: [true, false], ra: '1 = 1' },
        { goi: 'dieuKienCanBo', vao: [false, false], ra: '1 = 0', bao: 'Chưa có cột: cán bộ không thấy hồ sơ nào (phía an toàn).' },
        { goi: 'dieuKienCanBo', vao: [false, true], ra: DIEU_KIEN, bao: 'Cờ NULL coi như có cờ.' }
      ] },
    { k: 'tu-luan', id: '73v', de: 'Đơn vị bạn đã có sao lưu tự động hằng ngày của nhà cung cấp CSDL. Lãnh đạo hỏi: “Thế là đủ rồi, cần gì thêm?” Viết 4–6 câu trả lời, mỗi câu một rủi ro cụ thể và cách phòng.',
      goi_y: 'Bản sao nằm cùng chỗ với CSDL: tài khoản bị khoá, bị chiếm, xoá nhầm dịch vụ là mất cả hai, nên cần thêm một bản ở nhà cung cấp khác. Bản sao chứa lời kể của người tố giác: mã hoá trước khi rời máy, khoá mở cất ngoài máy chủ. Chưa khôi phục thử thì chưa biết bản sao có dùng được không (thiếu thủ tục, tệp cụt): diễn tập mỗi tháng vào CSDL thử. Mất ba khoá cũ thì bản sao không đọc lại được danh tính: cất khoá mở bản sao cùng chỗ với ba khoá. Tài khoản sao lưu chỉ đọc.' }
  ],
  kiem: [
    { id: '73a', hoi: 'Vì sao dự án viết tệp nâng cấp đánh số, chứ không sửa tệp tạo CSDL ban đầu rồi chạy lại?', chon: ['Cho đẹp', 'CSDL đang chạy đã có ý kiến của bà con: chạy lại tệp tạo ban đầu là mất dữ liệu; tệp nâng cấp chỉ thêm phần mới', 'Vì MySQL không cho sửa tệp', 'Để chạy nhanh hơn'], dung: 1, giai: 'Chỉ thêm, không làm lại.' },
    { id: '73b', hoi: '`CREATE TABLE IF NOT EXISTS` trong tệp nâng cấp để làm gì?', chon: ['Tạo bảng nhanh hơn', 'Xoá bảng cũ nếu có', 'Kiểm quyền người chạy', 'Chạy lại nhiều lần không lỗi, không đổi thêm gì'], dung: 3, giai: 'Mất kết nối giữa chừng thì chạy lại cả tệp.' },
    { id: '73c', hoi: 'MySQL 8 không có `ADD COLUMN IF NOT EXISTS`. Dự án làm gì?', chon: ['Hỏi `information_schema.columns`, rồi chọn chạy `ALTER` hay một câu `SELECT` báo bỏ qua, qua `PREPARE`/`EXECUTE`', 'Dặn người chạy tự nhìn bằng mắt', '`DROP` cột rồi thêm lại', 'Bỏ qua lỗi'], dung: 0, giai: 'Hai chuỗi đều là hằng trong tệp, nên ghép động vẫn an toàn.' },
    { id: '73d', hoi: 'Chuyển ba mức cũ sang cờ: mọi hồ sơ **không phải** `thuong` (kể cả NULL, chuỗi rỗng) thành có cờ. Vì sao không chỉ chuyển `can_bao_ve` và `mat`?', chon: ['Cho câu ngắn hơn', 'Vì NULL không so được', 'Allow-list: chỉ giá trị biết chắc là thường mới được coi là thường; giá trị lạ mà lọt là lộ tin đang được che', 'Vì MySQL bắt buộc'], dung: 2, giai: '“Allow-list, không deny-list.”' },
    { id: '73e', hoi: 'Mã mới chạy trên CSDL chưa có hai cột cờ. Cán bộ thấy gì?', chon: ['Mọi hồ sơ', 'Lỗi 500', 'Không hồ sơ nào; lãnh đạo vẫn thấy hết', 'Chỉ hồ sơ được giao'], dung: 2, giai: 'Thà cán bộ thiếu việc trong lúc chờ nâng cấp còn hơn lộ tin tố cáo cán bộ.' },
    { id: '73f', hoi: 'Hàm dò cột chỉ **nhớ khi có**. Vì sao?', chon: ['Chạy tệp nâng cấp xong thì lần hỏi sau thấy cột, không phải khởi động lại máy chủ', 'Để đỡ tốn bộ nhớ', 'Vì CSDL hay mất cột', 'Để log ngắn hơn'], dung: 0, giai: 'Nhớ cả “không có” là bắt người vận hành nhớ thêm một bước.' },
    { id: '73g', hoi: 'Vì sao lệnh sao lưu chạy liền một ống `mysqldump | gzip | age | rclone`?', chon: ['Cho nhanh', 'Vì `rclone` không đọc được tệp', 'Để tiết kiệm mạng', 'Chữ trần không bao giờ ghi xuống đĩa; bản sao rời máy đã được mã hoá'], dung: 3, giai: 'Ổ SSD không xoá sạch được tệp trung gian.' },
    { id: '73h', hoi: '“Bản sao chưa từng khôi phục thử thì …”', chon: ['… vẫn dùng được', '… coi như chưa có bản sao', '… nên xoá đi', '… phải mã hoá lại'], dung: 1, giai: 'Phần G6 của hướng dẫn triển khai.' }
  ],
  them: [
    { k: 'thu', id: '73u', loai: 'js', cao: true,
      de: 'Diễn tập khôi phục (Phần G6): chạy cùng một câu đếm trên CSDL thật và CSDL vừa khôi phục, rồi so. Viết `soBanSao(that, banSao, moiTuLuc)`: `that`, `banSao` là đối tượng `{ bang, trigger, thu_tuc, view, y_kien }`, `moiTuLuc` là số ý kiến gửi vào từ lúc sao lưu tới giờ. Trả `{ dat, loi }`, `dat` đúng khi `loi` rỗng. Duyệt bốn mục theo đúng thứ tự `bang, trigger, thu_tuc, view`: một trong hai bên không phải số nguyên ≥ 0 → `\'<mục>: không đọc được\'`; khác nhau → `\'<mục>: thật <a>, bản sao <b>\'`. Rồi `y_kien` (cùng `moiTuLuc`): không đọc được → `\'y_kien: không đọc được\'`; bản sao nhiều hơn thật → `\'y_kien: bản sao nhiều hơn thật <hiệu>\'`; bản sao ít hơn `thật − moiTuLuc` → `\'y_kien: thiếu <hiệu>\'`.',
      mau: ma`
        function soBanSao(that, banSao, moiTuLuc) {
          const loi = [];
          if (banSao.y_kien !== that.y_kien) loi.push('y_kien: lệch');
          return { dat: loi.length === 0, loi };
        }
      `,
      giai: GIAI_73U,
      giai_thich: 'Bản mẫu chỉ so số ý kiến, và so bằng nhau tuyệt đối: bản sao đêm qua luôn ít hơn thật vài tin, nên nó báo lệch mỗi lần, người ta quen bỏ qua. Nó cũng không thấy bản sao thiếu hết thủ tục (bẫy thiếu quyền `SHOW_ROUTINE`), và gặp dữ liệu không đọc được thì ném lỗi thay vì báo “chưa đạt”. Bản đúng: cấu trúc phải khớp tuyệt đối; số ý kiến được phép ít hơn đúng bằng số tin mới; không đọc được thì coi là chưa đạt (fail-safe). Bản sao nhiều hơn thật thường nghĩa là đang so nhầm CSDL.',
      goi_y: ['`const so = (x) => Number.isInteger(x) && x >= 0;`', 'Đọc an toàn khi đối tượng có thể là `null`: `banSao?.[k]`.', 'Khoảng cho phép của `y_kien`: từ `that.y_kien - moiTuLuc` tới `that.y_kien`.'],
      kiem: [
        { goi: 'soBanSao', vao: [THAT, { bang: 41, trigger: 2, thu_tuc: 4, view: 1, y_kien: 118 }, 3], ra: { dat: true, loi: [] }, bao: 'Bản sao đêm qua ít hơn vài tin là bình thường.' },
        { goi: 'soBanSao', vao: [THAT, { bang: 41, trigger: 2, thu_tuc: 0, view: 1, y_kien: 120 }, 0], ra: { dat: false, loi: ['thu_tuc: thật 4, bản sao 0'] }, bao: 'Bẫy thiếu quyền SHOW_ROUTINE: sao lưu “thành công” mà mất thủ tục.' },
        { goi: 'soBanSao', vao: [THAT, { bang: 41, trigger: 2, thu_tuc: 4, view: 1, y_kien: 100 }, 5], ra: { dat: false, loi: ['y_kien: thiếu 15'] } },
        { goi: 'soBanSao', vao: [THAT, { bang: 41, trigger: 2, thu_tuc: 4, view: 1, y_kien: 130 }, 5], ra: { dat: false, loi: ['y_kien: bản sao nhiều hơn thật 10'] } },
        { goi: 'soBanSao', vao: [THAT, { bang: 40, trigger: 2, thu_tuc: 4, y_kien: 120 }, 0], ra: { dat: false, loi: ['bang: thật 41, bản sao 40', 'view: không đọc được'] } },
        { goi: 'soBanSao', vao: [THAT, null, 2], ra: { dat: false, loi: ['bang: không đọc được', 'trigger: không đọc được', 'thu_tuc: không đọc được', 'view: không đọc được', 'y_kien: không đọc được'] }, bao: 'Không đọc được thì chưa đạt, không ném lỗi.' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'MySQL 8.0: bảng INFORMATION_SCHEMA COLUMNS', url: 'https://dev.mysql.com/doc/refman/8.0/en/information-schema-columns-table.html', loai: 'doc' },
      { ten: 'MySQL 8.0: PREPARE', url: 'https://dev.mysql.com/doc/refman/8.0/en/prepare.html', loai: 'doc' },
      { ten: 'MySQL 8.0: mysqldump', url: 'https://dev.mysql.com/doc/refman/8.0/en/mysqldump.html', loai: 'doc' },
      { ten: 'SQLite: CREATE INDEX (IF NOT EXISTS)', url: 'https://www.sqlite.org/lang_createindex.html', loai: 'doc' },
      { ten: 'age: công cụ mã hoá tệp bằng khoá công khai', url: 'https://github.com/FiloSottile/age', loai: 'doc' },
      { ten: 'YouTube: database migrations (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=database+schema+migrations+explained', loai: 'video' }
    ] }
  ]
};
