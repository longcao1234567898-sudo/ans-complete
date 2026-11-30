SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP V41 — ĐỊA CHỈ NHẬN THÔNG BÁO KHI CÁN BỘ NHẮN (P133, ADR-009)
-- ============================================================================
--
-- ⚠️ CHỌN SẴN database của web trước khi chạy (tệp không tự chọn database).
--
-- VÌ SAO: người dân TỰ BẬT "báo cả khi đã đóng trang" trong phòng trao đổi thì
-- máy chủ cần giữ địa chỉ nhận thông báo (Web Push) của trình duyệt đó để báo
-- khi cán bộ nhắn. Đó là một MÃ ĐỊNH DANH THIẾT BỊ gắn với tin — nên:
--   · lưu MÃ HOÁ (khoá con 'thong_bao_day' rút từ ENCRYPTION_KEY), không có cột
--     nào ở dạng chữ thường; không lưu khoá p256dh/auth (thông báo không mang nội dung)
--   · mỗi hồ sơ tối đa MỘT dòng (khoá chính) — bật lại là ghi đè
--   · máy chủ tự xoá mỗi giờ: hồ sơ khép lại / vào thùng rác / đã xoá danh tính /
--     quá 30 ngày (server/src/lib/thong-bao-day.js); xoá hồ sơ thì xoá theo (CASCADE)
--
-- Chạy trước hay sau khi cập nhật mã máy chủ đều được: chưa có bảng thì máy chủ
-- coi như tính năng tắt (người dân vẫn được báo khi trang còn mở), không lỗi gì.
-- Bảng có rồi mà chưa khai VAPID_* thì cũng chỉ là tắt.
--
-- Chạy lại nhiều lần không sao (IF NOT EXISTS).
-- QUYỀN: cần quyền CREATE — chạy bằng tài khoản quản trị CSDL.
-- ============================================================================

CREATE TABLE IF NOT EXISTS dang_ky_thong_bao (
  submission_id  BIGINT   NOT NULL PRIMARY KEY COMMENT 'Hồ sơ — mỗi hồ sơ tối đa một địa chỉ',
  dia_chi_ma_hoa TEXT     NOT NULL             COMMENT 'Địa chỉ Web Push của trình duyệt, đã mã hoá (kc:v1:...)',
  tao_luc        DATETIME NOT NULL             COMMENT 'Lần bật gần nhất',
  het_han        DATETIME NOT NULL             COMMENT 'Tự xoá sau mốc này (30 ngày kể từ lần bật)',
  KEY idx_dang_ky_thong_bao_het_han (het_han),
  CONSTRAINT fk_dang_ky_thong_bao_submission FOREIGN KEY (submission_id)
    REFERENCES submissions (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='ADR-009: người dân tự bật thông báo khi cán bộ nhắn; địa chỉ mã hoá, tự xoá';

-- Kiểm: phải in ra 1
SELECT COUNT(*) AS bang_dang_ky_thong_bao
  FROM information_schema.tables
 WHERE table_schema = DATABASE() AND table_name = 'dang_ky_thong_bao';
