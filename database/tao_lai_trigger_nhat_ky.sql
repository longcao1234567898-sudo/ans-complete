SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- TẠO LẠI BỐN TRIGGER "NHẬT KÝ CHỈ GHI THÊM" (ADR-003, BUG-069)
-- ============================================================================
--
-- Khi nào chạy: máy chủ cán bộ từ chối khởi động với dòng đỏ "TRIGGER NHẬT KÝ CHỈ GHI
-- THÊM KHÔNG CHẶN". Thường do lúc dựng / chép kho, CREATE TRIGGER báo ERROR 1419 (kho bật
-- binlog, tài khoản quản trị không có SUPER) mà không ai thấy.
--
-- Chạy bằng tài khoản QUẢN TRỊ kho (cần quyền TRIGGER), chỉ định tên CSDL trên dòng lệnh:
--   mysql -u root -p hop_thu_an_ninh_so < database/tao_lai_trigger_nhat_ky.sql
-- Báo ERROR 1419: đặt log_bin_trust_function_creators = 1 trước (docs/HUONG-DAN-TRIEN-KHAI.md,
-- C2 Kiểm 3), rồi chạy lại.
--
-- Chạy lại bao nhiêu lần cũng được: chỉ xoá rồi tạo lại đúng bốn trigger, không đụng dữ
-- liệu. Câu CREATE TRIGGER giống hệt nang_cap_v27.sql và nang_cap_v28.sql (test
-- server/tests/trigger-nhat-ky.test.js giữ cho hai nơi không lệch nhau). Không chạy lại cả
-- nang_cap_v28.sql thay cho tệp này: tệp đó còn chuyển trạng thái hồ sơ, chạy lần hai là
-- đổi cả hồ sơ mới.
-- ============================================================================

DROP TRIGGER IF EXISTS trg_nhat_ky_khong_sua;
CREATE TRIGGER trg_nhat_ky_khong_sua BEFORE UPDATE ON staff_activity_logs
  FOR EACH ROW SIGNAL SQLSTATE '45000'
  SET MESSAGE_TEXT = 'Nhat ky chi ghi them: khong duoc sua dong da ghi (ADR-003)';

DROP TRIGGER IF EXISTS trg_nhat_ky_khong_xoa;
CREATE TRIGGER trg_nhat_ky_khong_xoa BEFORE DELETE ON staff_activity_logs
  FOR EACH ROW SIGNAL SQLSTATE '45000'
  SET MESSAGE_TEXT = 'Nhat ky chi ghi them: khong duoc xoa dong da ghi (ADR-003)';

DROP TRIGGER IF EXISTS trg_ghi_chu_khong_sua;
CREATE TRIGGER trg_ghi_chu_khong_sua BEFORE UPDATE ON ghi_chu_noi_bo
  FOR EACH ROW SIGNAL SQLSTATE '45000'
  SET MESSAGE_TEXT = 'Ghi chu noi bo chi ghi them: khong duoc sua (ADR-003)';

DROP TRIGGER IF EXISTS trg_ghi_chu_khong_xoa;
CREATE TRIGGER trg_ghi_chu_khong_xoa BEFORE DELETE ON ghi_chu_noi_bo
  FOR EACH ROW SIGNAL SQLSTATE '45000'
  SET MESSAGE_TEXT = 'Ghi chu noi bo chi ghi them: khong duoc xoa (ADR-003)';

-- Kiểm tra: phải ra so_trigger = 4
SELECT COUNT(*) AS so_trigger
  FROM information_schema.TRIGGERS
 WHERE TRIGGER_SCHEMA = DATABASE()
   AND TRIGGER_NAME IN ('trg_nhat_ky_khong_sua', 'trg_nhat_ky_khong_xoa', 'trg_ghi_chu_khong_sua', 'trg_ghi_chu_khong_xoa');
