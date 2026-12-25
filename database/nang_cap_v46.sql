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
