SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP V43 — DANH BẠ CẢNH SÁT KHU VỰC TỪNG KHU PHỐ (P151)
-- ============================================================================
--
-- ⚠️ CHỌN SẴN database của web trước khi chạy (tệp không tự chọn database).
--
-- VÌ SAO: bà con cần biết ai là cảnh sát khu vực (CSKV) phụ trách khu phố mình và
-- gọi số nào. Lãnh đạo (Trưởng, Phó) nhập trên trang cán bộ, mục "Cảnh sát khu vực";
-- trang Giới thiệu và chatbox hỗ trợ đọc từ đây (ADR-011, phần P151).
--
-- Mỗi khu phố (bảng wards) một dòng. Chỉ giữ thứ hiện công khai: họ tên, cấp bậc,
-- số liên lạc công khai của CSKV. KHÔNG nối với tài khoản cán bộ (staff) — danh bạ
-- công khai không được trở thành đường dò ra tài khoản đăng nhập của ai.
-- Máy chủ kiểm lại mỗi lần đọc (server/src/lib/canh-sat-khu-vuc.js): dòng sửa tay
-- sai dạng không hiện ra trang người dân.
--
-- Xoá khu phố thì dòng CSKV của nó mất theo (ON DELETE CASCADE, như qr_points): chạy
-- lại database/thiet_lap_chanh_hiep.sql (xoá sạch địa bàn) là phải nhập lại danh bạ.
--
-- Chạy trước hay sau khi cập nhật mã đều được: chưa có bảng thì trang Giới thiệu
-- không hiện mục CSKV, trang cán bộ báo "chưa chạy v43" khi bấm lưu.
-- Chạy lại nhiều lần không sao (IF NOT EXISTS).
-- QUYỀN: cần quyền CREATE, REFERENCES — chạy bằng tài khoản quản trị CSDL.
-- ============================================================================

CREATE TABLE IF NOT EXISTS canh_sat_khu_vuc (
  ward_id        INT          NOT NULL PRIMARY KEY COMMENT 'Khu phố (wards.id) — mỗi khu phố một CSKV phụ trách',
  ho_ten         VARCHAR(80)  NOT NULL             COMMENT 'Họ tên CSKV — hiện công khai',
  cap_bac        VARCHAR(20)  NOT NULL             COMMENT 'Cấp bậc — allow-list ở máy chủ',
  so_dien_thoai  VARCHAR(24)  NOT NULL             COMMENT 'Số liên lạc công khai của CSKV',
  sua_boi        BIGINT       NULL                 COMMENT 'Lãnh đạo sửa gần nhất (nhật ký đầy đủ ở staff_activity_logs)',
  sua_luc        DATETIME     NOT NULL             COMMENT 'Lần sửa gần nhất',
  CONSTRAINT fk_cskv_khu_pho FOREIGN KEY (ward_id) REFERENCES wards(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='P151: danh bạ cảnh sát khu vực từng khu phố, lãnh đạo nhập';

-- Kiểm: phải in ra 1
SELECT COUNT(*) AS bang_canh_sat_khu_vuc
  FROM information_schema.tables
 WHERE table_schema = DATABASE() AND table_name = 'canh_sat_khu_vuc';
