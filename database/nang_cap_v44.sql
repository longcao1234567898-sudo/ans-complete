SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP V44 — XOÁ VĨNH VIỄN GIỮ GHI CHÚ NỘI BỘ VÀ LỊCH SỬ TRẠNG THÁI (BUG-076)
-- ============================================================================
--
-- ⚠️ CHỌN SẴN database của web trước khi chạy (tệp không tự chọn database).
--
-- VÌ SAO: ghi chú nội bộ chỉ ghi thêm (ADR-003, nang_cap_v28.sql) để không ai xoá được điều
-- mình đã ghi; lịch sử trạng thái là dấu vết ai đã đổi gì. Nay "xoá vĩnh viễn" một hồ sơ trong
-- thùng rác (lãnh đạo xoá tay, dọn sạch, hay tự dọn sau 7 ngày) chỉ xoá NỘI DUNG và DANH TÍNH
-- của người gửi; KHUNG hồ sơ (mã tra cứu, lĩnh vực, ngày giờ, người xử lý), ghi chú nội bộ và
-- lịch sử trạng thái được GIỮ (SEC-DEC-076).
--
-- Tệp này làm hai việc:
--   1. Thêm cột submissions.xoa_han_luc — lúc nội dung hồ sơ bị xoá vĩnh viễn (NULL = chưa).
--      Máy chủ không xoá vĩnh viễn khi chưa có cột này (báo "chạy nang_cap_v44.sql").
--   2. Khoá ngoại của ghi_chu_noi_bo và status_history tới submissions: ON DELETE CASCADE ->
--      ON DELETE RESTRICT. Hồ sơ còn ghi chú hay lịch sử thì kho KHÔNG cho xoá dòng hồ sơ —
--      kể cả câu DELETE gõ tay. (MySQL không chạy trigger cho dòng bị xoá theo khoá ngoại, nên
--      với CASCADE, xoá hồ sơ là đi vòng qua trigger chặn xoá ghi chú.)
--
-- Các bảng con chứa nội dung / danh tính (tin trao đổi, bổ sung, tệp đính kèm, chữ trích từ
-- tệp, tệp không nhận, đăng ký thông báo, đếm thử mã PIN) GIỮ CASCADE — máy chủ tự xoá chúng
-- khi xoá vĩnh viễn; xem docs/adr/003 mục "Xoá vĩnh viễn".
--
-- Sau tệp này, tệp xoá dữ liệu hàng loạt phải xoá lịch sử trạng thái trước hồ sơ
-- (xoa_ho_so_mau.sql, thiet_lap_chanh_hiep.sql đã làm vậy). Hồ sơ đã có ghi chú nội bộ thì
-- không tệp nào xoá được dòng hồ sơ đó — đúng ý đồ.
--
-- CHẠY TRƯỚC khi cập nhật mã máy chủ, hoặc ngay sau — chưa chạy thì máy chủ mới từ chối xoá
-- vĩnh viễn (tin vẫn nằm trong thùng rác, không mất gì). Chạy được trên kho đang có dữ liệu,
-- chạy lại nhiều lần không lỗi, không đổi thêm gì.
-- QUYỀN: ALTER, REFERENCES — chạy bằng tài khoản quản trị CSDL.
-- ============================================================================


-- 1. Cột đánh dấu hồ sơ đã xoá vĩnh viễn nội dung
SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE submissions ADD COLUMN xoa_han_luc DATETIME NULL DEFAULT NULL COMMENT ''Lúc xoá vĩnh viễn nội dung + danh tính; khung, ghi chú, lịch sử giữ lại (BUG-076)''',
    'SELECT ''cột xoa_han_luc đã có, bỏ qua'' AS ghi_chu')
  FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'submissions' AND column_name = 'xoa_han_luc'
);
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;


-- 2. ghi_chu_noi_bo: gỡ khoá ngoại không phải RESTRICT (tên tra theo cột), thêm khoá RESTRICT
SET @fk = (
  SELECT k.CONSTRAINT_NAME
    FROM information_schema.KEY_COLUMN_USAGE k
    JOIN information_schema.REFERENTIAL_CONSTRAINTS r
      ON r.CONSTRAINT_SCHEMA = k.CONSTRAINT_SCHEMA AND r.CONSTRAINT_NAME = k.CONSTRAINT_NAME
   WHERE k.TABLE_SCHEMA = DATABASE() AND k.TABLE_NAME = 'ghi_chu_noi_bo'
     AND k.COLUMN_NAME = 'submission_id' AND k.REFERENCED_TABLE_NAME = 'submissions'
     AND r.DELETE_RULE <> 'RESTRICT'
   LIMIT 1
);
SET @sql = IF(@fk IS NULL,
  'SELECT ''ghi_chu_noi_bo: khoa ngoai toi submissions da la RESTRICT (hoac chua co)'' AS ghi_chu',
  CONCAT('ALTER TABLE ghi_chu_noi_bo DROP FOREIGN KEY `', @fk, '`'));
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;

SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE ghi_chu_noi_bo ADD CONSTRAINT fk_ghi_chu_ho_so FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE RESTRICT ON UPDATE RESTRICT',
    'SELECT ''ghi_chu_noi_bo: khoa ngoai RESTRICT da co'' AS ghi_chu')
  FROM information_schema.KEY_COLUMN_USAGE
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'ghi_chu_noi_bo'
    AND COLUMN_NAME = 'submission_id' AND REFERENCED_TABLE_NAME = 'submissions'
);
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;


-- 3. status_history: như trên (khoá cũ do MySQL tự đặt tên, ví dụ status_history_ibfk_1)
SET @fk = (
  SELECT k.CONSTRAINT_NAME
    FROM information_schema.KEY_COLUMN_USAGE k
    JOIN information_schema.REFERENTIAL_CONSTRAINTS r
      ON r.CONSTRAINT_SCHEMA = k.CONSTRAINT_SCHEMA AND r.CONSTRAINT_NAME = k.CONSTRAINT_NAME
   WHERE k.TABLE_SCHEMA = DATABASE() AND k.TABLE_NAME = 'status_history'
     AND k.COLUMN_NAME = 'submission_id' AND k.REFERENCED_TABLE_NAME = 'submissions'
     AND r.DELETE_RULE <> 'RESTRICT'
   LIMIT 1
);
SET @sql = IF(@fk IS NULL,
  'SELECT ''status_history: khoa ngoai toi submissions da la RESTRICT (hoac chua co)'' AS ghi_chu',
  CONCAT('ALTER TABLE status_history DROP FOREIGN KEY `', @fk, '`'));
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;

SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE status_history ADD CONSTRAINT fk_lich_su_ho_so FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE RESTRICT ON UPDATE RESTRICT',
    'SELECT ''status_history: khoa ngoai RESTRICT da co'' AS ghi_chu')
  FROM information_schema.KEY_COLUMN_USAGE
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'status_history'
    AND COLUMN_NAME = 'submission_id' AND REFERENCED_TABLE_NAME = 'submissions'
);
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;


-- 4. Kiểm: hai dòng RESTRICT, và cột xoa_han_luc = 1
SELECT TABLE_NAME AS bang, CONSTRAINT_NAME AS khoa, DELETE_RULE AS khi_xoa_ho_so
  FROM information_schema.REFERENTIAL_CONSTRAINTS
 WHERE CONSTRAINT_SCHEMA = DATABASE() AND REFERENCED_TABLE_NAME = 'submissions'
   AND TABLE_NAME IN ('ghi_chu_noi_bo', 'status_history');

SELECT COUNT(*) AS cot_xoa_han_luc
  FROM information_schema.columns
 WHERE table_schema = DATABASE() AND table_name = 'submissions' AND column_name = 'xoa_han_luc';
