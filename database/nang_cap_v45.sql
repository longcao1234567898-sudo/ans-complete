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
