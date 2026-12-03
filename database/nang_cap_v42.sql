SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP V42 — CẤU HÌNH LÃNH ĐẠO ĐỔI TRÊN TRANG CÁN BỘ (P136)
-- ============================================================================
--
-- ⚠️ CHỌN SẴN database của web trước khi chạy (tệp không tự chọn database).
--
-- VÌ SAO: lãnh đạo chọn MỘT kênh gửi mã xác minh số (Zalo / SMS) và đặt trần
-- tổng số tin mỗi ngày ngay trên trang cán bộ (mục "Gửi mã xác minh số"), không
-- phải sửa .env rồi khởi động lại. Hai máy chủ (cán bộ ghi, công khai gửi mã)
-- cùng đọc bảng này; máy chủ công khai đọc lại mỗi 30 giây.
--
-- Máy chủ vẫn là TRẦN CỨNG: chỉ chọn được kênh có trong KENH_XAC_MINH_SDT, trần
-- chỉ trong 0..XAC_MINH_TRAN_NGAY (server/src/lib/cau-hinh-gui-ma.js).
-- Khoá dùng: 'xac_minh_sdt.kenh', 'xac_minh_sdt.tran_ngay'. Không lưu khoá API,
-- số điện thoại hay bất cứ gì bí mật — chỉ tên kênh và một con số.
--
-- Chạy trước hay sau khi cập nhật mã đều được: chưa có bảng thì gửi mã chạy theo
-- biến môi trường như cũ, trang cán bộ báo "chưa chạy v42" khi bấm lưu.
-- Chạy lại nhiều lần không sao (IF NOT EXISTS).
-- QUYỀN: cần quyền CREATE — chạy bằng tài khoản quản trị CSDL.
-- ============================================================================

CREATE TABLE IF NOT EXISTS cau_hinh (
  khoa     VARCHAR(64)  NOT NULL PRIMARY KEY COMMENT 'Tên cấu hình, vd xac_minh_sdt.kenh',
  gia_tri  VARCHAR(255) NOT NULL             COMMENT 'Giá trị (máy chủ kiểm lại mỗi lần đọc)',
  sua_boi  BIGINT       NULL                 COMMENT 'Cán bộ sửa gần nhất (nhật ký đầy đủ ở staff_activity_logs)',
  sua_luc  DATETIME     NOT NULL             COMMENT 'Lần sửa gần nhất'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='P136: cấu hình lãnh đạo đổi trên trang cán bộ';

-- Kiểm: phải in ra 1
SELECT COUNT(*) AS bang_cau_hinh
  FROM information_schema.tables
 WHERE table_schema = DATABASE() AND table_name = 'cau_hinh';
