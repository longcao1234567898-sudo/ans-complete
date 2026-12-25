-- ============================================================================
-- NÂNG CẤP CƠ SỞ DỮ LIỆU TỪ v43 LÊN v46 — CHẠY MỘT LƯỢT
-- ============================================================================
--
-- Dùng cho kho ĐÃ CÀI tới v43 (ví dụ đã chạy CAI_MOI_TRON_GOI.sql bản cũ, dừng ở v43).
-- Gộp nguyên văn nang_cap_v44.sql, nang_cap_v45.sql, nang_cap_v46.sql (nhánh master, commit 040c596).
-- Mỗi tệp tự kiểm trước khi đổi nên chạy lại nhiều lần không sao.
--
-- ⚠️ THỨ TỰ TRIỂN KHAI: chạy tệp này TRƯỚC (hoặc ngay khi) cập nhật mã máy chủ lên bản có
--    BUG-076/077/081. Mã mới thiếu các cột này thì đăng nhập cán bộ và xoá vĩnh viễn báo lỗi
--    (cố ý: từ chối thay vì chạy sai). Kho mới cài từ đầu thì dùng CAI_MOI_TRON_GOI.sql bản mới
--    (đã gồm cả nang_cap_v44.sql, nang_cap_v45.sql, nang_cap_v46.sql), không cần tệp này.
--
-- CÁCH CHẠY (HeidiSQL): kết nối tới kho, File -> Load SQL file -> chọn tệp này -> F9.
-- Kéo xuống cuối: các dòng KIỂM TRA phải ra đúng như ghi chú.
--
-- Đã chạy thử: kho cài tới v43 + tệp này cho lược đồ GIỐNG HỆT kho cài mới tới v46
-- (so mysqldump --no-data --routines --triggers) trên MySQL 8.0 cấu hình gần giống Aiven.
-- ============================================================================

SET NAMES utf8mb4;
USE hop_thu_an_ninh_so;


-- ############################################################################
-- ## TỆP 1/3: database/nang_cap_v44.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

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


-- ############################################################################
-- ## TỆP 2/3: database/nang_cap_v45.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP V45 — MỐC THU HỒI PHIÊN KHÔNG PHỤ THUỘC MÚI GIỜ (BUG-077)
-- ============================================================================
--
-- ⚠️ CHỌN SẴN database của web trước khi chạy (tệp không tự chọn database).
--
-- VÌ SAO: staff.sessions_valid_from (v9) là cột DATETIME — lưu đúng con số giờ người
-- đặt mốc gõ (hoặc NOW() của PHIÊN họ), không kèm múi giờ. Máy chủ đọc cột theo múi giờ
-- phiên của nó. Người vận hành mở công cụ quản trị đặt phiên UTC-7 mà máy chủ chạy UTC
-- thì mốc bị hiểu lùi 7 giờ: mọi phiên cấp trong 7 giờ đó vẫn sống — đặt mốc mà không có
-- gì xảy ra. Chiều ngược (phiên UTC+7) thì mốc bị hiểu thành 7 giờ sau, cán bộ đó không
-- đăng nhập được cả buổi.
--
-- Đổi sang TIMESTAMP: MySQL lưu thời điểm tuyệt đối (UTC) và tự đổi theo múi giờ của
-- TỪNG phiên lúc ghi và lúc đọc. NOW() từ phiên nào cũng ra đúng một thời điểm.
--
-- Giá trị đang có (thường là NULL) được đổi theo múi giờ của phiên chạy tệp này — chạy
-- bằng phiên mặc định của kho, như máy chủ ứng dụng.
-- TIMESTAMP chỉ tới năm 2038: mốc thu hồi là thời điểm hiện tại, không ảnh hưởng.
--
-- Chạy trước hay sau khi cập nhật mã đều được; chưa chạy thì mốc vẫn có hiệu lực khi
-- người đặt mốc dùng phiên cùng múi giờ với máy chủ (HUONG-DAN-TRIEN-KHAI.md mục C5).
-- Chạy lại nhiều lần không sao (đã là TIMESTAMP thì bỏ qua).
-- QUYỀN: cần quyền ALTER — chạy bằng tài khoản quản trị CSDL.
-- ============================================================================

SET @kieu := (SELECT DATA_TYPE FROM information_schema.COLUMNS
              WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='staff'
                AND COLUMN_NAME='sessions_valid_from');
SET @sql := CASE
  WHEN @kieu IS NULL THEN 'SELECT ''THIEU cot sessions_valid_from - chay nang_cap_v9.sql truoc'' AS loi'
  WHEN @kieu = 'timestamp' THEN 'SELECT ''Cot sessions_valid_from da la TIMESTAMP'' AS ghi_chu'
  ELSE 'ALTER TABLE staff MODIFY COLUMN sessions_valid_from TIMESTAMP NULL DEFAULT NULL'
END;
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;

-- Kiểm: phải in ra timestamp
SELECT DATA_TYPE AS kieu_moc_thu_hoi_phien
  FROM information_schema.COLUMNS
 WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='staff' AND COLUMN_NAME='sessions_valid_from';


-- ############################################################################
-- ## TỆP 3/3: database/nang_cap_v46.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP V46 — HỌ TOKEN CHO PHIÊN ĐĂNG NHẬP CÁN BỘ (BUG-081)
-- ============================================================================
--
-- ⚠️ CHỌN SẴN database của web trước khi chạy (tệp không tự chọn database).
-- ⚠️ CHẠY TỆP NÀY TRƯỚC KHI CẬP NHẬT MÃ MÁY CHỦ. Mã mới đọc/ghi ba cột dưới đây; thiếu cột
--    thì đăng nhập, làm mới phiên, đăng xuất đều báo lỗi máy chủ (từ chối, không chạy chế độ
--    yếu — luật 1) cho tới khi chạy tệp này.
--
-- VÌ SAO: mỗi lần làm mới phiên, refresh token được xoay vòng (token cũ thu hồi, cấp token
-- mới). Bảng không ghi token nào sinh ra từ token nào, nên đăng xuất chỉ thu hồi được đúng
-- token trình duyệt đang cầm. Ba cột mới:
--   ho_token       mã họ: mọi token sinh ra từ CÙNG MỘT lần đăng nhập (qua các lần xoay
--                  vòng) mang cùng mã. Đăng xuất thu hồi cả họ; họ khác (thiết bị khác của
--                  cùng cán bộ) không bị đụng.
--   xoay_luc       thời điểm token bị xoay vòng (NULL: chưa bị xoay).
--   ho_da_thu_hoi  cả họ đã bị thu hồi (đăng xuất, hoặc phát hiện dùng lại token cũ) — để
--                  một lượt làm mới đang chạy dở không ghi thêm token sống vào họ đã chết.
--
-- TOKEN ĐANG CÓ LÚC NÂNG CẤP: bảng cũ không lưu token nào sinh ra từ token nào, nên KHÔNG
-- dựng lại được chuỗi xoay vòng của từng lần đăng nhập. Mọi token có sẵn của MỘT cán bộ
-- được gộp thành MỘT họ (mã họ suy từ staff_id). Chọn vậy vì an toàn hơn: nếu bản sao
-- cookie đã bị lấy và xoay vòng TRƯỚC khi nâng cấp, lần đăng xuất (hay lần dùng lại token
-- cũ) đầu tiên của cán bộ đó sau nâng cấp vẫn thu hồi được token của kẻ gian. Đánh đổi:
-- lần đó cũng đăng xuất các thiết bị khác của cán bộ đó đang dùng phiên có từ trước nâng
-- cấp — mỗi cán bộ chịu nhiều nhất một lần, cán bộ đăng nhập lại là xong. Phiên đăng nhập
-- sau nâng cấp mỗi lần một họ riêng. Máy chủ cũng tự gán đúng mã họ này cho token mà mã
-- cũ còn ghi vào (khi tệp này chạy trước lúc cập nhật mã).
--
-- Chạy lại nhiều lần không sao (cột đã có thì bỏ qua; chỉ gán họ cho dòng chưa có họ).
-- QUYỀN: cần quyền ALTER — chạy bằng tài khoản quản trị CSDL.
-- ============================================================================

SET @co := (SELECT COUNT(*) FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='refresh_tokens' AND COLUMN_NAME='ho_token');
SET @sql := IF(@co = 0,
  'ALTER TABLE refresh_tokens ADD COLUMN ho_token CHAR(64) NULL COMMENT ''Ma ho token: moi token cua cung mot lan dang nhap (BUG-081)'', ADD INDEX idx_ho_token (ho_token)',
  'SELECT ''Cot ho_token da co'' AS ghi_chu');
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;

SET @co := (SELECT COUNT(*) FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='refresh_tokens' AND COLUMN_NAME='xoay_luc');
SET @sql := IF(@co = 0,
  'ALTER TABLE refresh_tokens ADD COLUMN xoay_luc TIMESTAMP NULL DEFAULT NULL COMMENT ''Luc token bi xoay vong (BUG-081)''',
  'SELECT ''Cot xoay_luc da co'' AS ghi_chu');
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;

SET @co := (SELECT COUNT(*) FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='refresh_tokens' AND COLUMN_NAME='ho_da_thu_hoi');
SET @sql := IF(@co = 0,
  'ALTER TABLE refresh_tokens ADD COLUMN ho_da_thu_hoi BOOLEAN NOT NULL DEFAULT FALSE COMMENT ''Ca ho token da bi thu hoi (BUG-081)''',
  'SELECT ''Cot ho_da_thu_hoi da co'' AS ghi_chu');
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;

-- Token có sẵn: một họ cho mỗi cán bộ (xem giải thích ở đầu tệp). Công thức phải khớp
-- hoTruocV46() trong server/src/routes/auth.js.
UPDATE refresh_tokens SET ho_token = SHA2(CONCAT('ho-truoc-v46:', staff_id), 256) WHERE ho_token IS NULL;

-- Kiểm: phải in ra 3 cột, và 0 dòng chưa có họ
SELECT COLUMN_NAME AS cot_moi FROM information_schema.COLUMNS
 WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='refresh_tokens'
   AND COLUMN_NAME IN ('ho_token', 'xoay_luc', 'ho_da_thu_hoi');
SELECT COUNT(*) AS dong_chua_co_ho FROM refresh_tokens WHERE ho_token IS NULL;


-- ############################################################################
-- ## KIỂM TRA SAU KHI CHẠY
-- ############################################################################
USE hop_thu_an_ninh_so;
SELECT DATA_TYPE AS moc_thu_hoi_phai_ra_timestamp FROM information_schema.COLUMNS
 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'staff' AND COLUMN_NAME = 'sessions_valid_from';
SELECT COUNT(*) AS cot_moi_refresh_tokens_phai_ra_3 FROM information_schema.COLUMNS
 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'refresh_tokens' AND COLUMN_NAME IN ('ho_token', 'xoay_luc', 'ho_da_thu_hoi');
SELECT COUNT(*) AS phien_chua_co_ho_phai_ra_0 FROM refresh_tokens WHERE ho_token IS NULL;
SELECT COUNT(*) AS khoa_giu_lich_su_phai_ra_2 FROM information_schema.REFERENTIAL_CONSTRAINTS
 WHERE CONSTRAINT_SCHEMA = DATABASE() AND REFERENCED_TABLE_NAME = 'submissions'
   AND TABLE_NAME IN ('ghi_chu_noi_bo', 'status_history') AND DELETE_RULE = 'RESTRICT';
SELECT COUNT(*) AS trigger_nhat_ky_phai_ra_4 FROM information_schema.TRIGGERS
 WHERE TRIGGER_SCHEMA = DATABASE() AND TRIGGER_NAME IN
   ('trg_nhat_ky_khong_sua', 'trg_nhat_ky_khong_xoa', 'trg_ghi_chu_khong_sua', 'trg_ghi_chu_khong_xoa');
