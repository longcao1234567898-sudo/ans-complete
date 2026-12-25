-- ============================================================================
-- CÀI MỚI TRỌN GÓI — CƠ SỞ DỮ LIỆU "ĐIỂM CHẠM AN NINH" (Công an phường Chánh Hiệp)
-- ============================================================================
--
-- Tệp này GỘP SẴN mọi bước cài một cơ sở dữ liệu mới, từ đầu tới bản mã hiện
-- tại (nhánh master, commit 040c596), để chạy MỘT LƯỢT trên kho TRỐNG:
--   1. Tạo database hop_thu_an_ninh_so (nếu chưa có)
--   2. TRON_BO_DATABASE_V5.sql       — nền: bảng gốc + nâng cấp V2–V5
--   3. nang_cap_v6.sql … nang_cap_v46.sql — 41 bản nâng cấp, đúng thứ tự
--   4. doi_dia_ban_chanh_hiep.sql    — 8 khu phố của phường Chánh Hiệp
--   5. xoa_ho_so_mau.sql             — xoá 4 hồ sơ mẫu DEMO01–DEMO04
-- Nội dung từng tệp được chép NGUYÊN VĂN từ thư mục database/, không sửa chữ nào.
--
-- KHÔNG gồm (cố ý): dữ liệu thử (du_lieu_mau_20_y_kien, 80 ý kiến mẫu của
-- thiet_lap_chanh_hiep), tài khoản cán bộ có mật khẩu viết sẵn
-- (tao_tai_khoan_can_bo.sql), các tệp tin tức và tệp sửa dữ liệu cũ.
--
-- ⚠️ CHỈ CHẠY TRÊN DATABASE TRỐNG. Database đã có bảng thì tệp tự DỪNG ở bước 2
--    (chốt của TRON_BO_DATABASE_V5.sql), không xoá gì.
--
-- CÁCH CHẠY (HeidiSQL):
--   1. Kết nối tới MySQL (Aiven: thẻ SSL, chọn ca.pem). KHÔNG cần chọn database.
--   2. File -> Load SQL file -> chọn tệp này -> bấm F9. Chờ chạy xong hẳn.
--   3. Kéo xuống cuối khung kết quả: các dòng KIỂM TRA phải ra đúng như ghi chú.
--   Chạy hỏng giữa chừng: chụp lỗi, rồi xoá database vừa tạo và chạy lại từ đầu:
--       DROP DATABASE hop_thu_an_ninh_so;
--   (Chỉ làm vậy khi database này MỚI TẠO, chưa có dữ liệu thật.)
--
-- Kho ĐÃ cài bản cũ (dừng ở v43) thì KHÔNG chạy tệp này: chạy NANG_CAP_V44_DEN_V46.sql.
--
-- SAU KHI CHẠY: tài khoản admin CHƯA đăng nhập được (mật khẩu giữ chỗ). Đặt mật
-- khẩu bằng database/tao-tai-khoan-can-bo.html (mở bằng trình duyệt, chạy câu
-- SQL nó tạo ra trong HeidiSQL), hoặc: cd server && node scripts-create-admin.js "..."
--
-- Gặp lỗi 1419 "You do not have the SUPER privilege and binary logging is
-- enabled" ngay ở phần tạo trigger: máy chủ MySQL đang chặn tài khoản thường tạo
-- trigger. Chụp lỗi gửi người phụ trách kỹ thuật; đừng sửa tệp này.
--
-- Đã chạy thử trọn tệp (rồi đăng nhập thử qua máy chủ thật) trên MySQL 8.0 cấu
-- hình gần giống Aiven: sql_require_primary_key=ON, chế độ nghiêm ngặt, tài khoản
-- không có quyền SUPER, log_bin_trust_function_creators=ON. Không lỗi.
-- ============================================================================

SET NAMES utf8mb4;
CREATE DATABASE IF NOT EXISTS hop_thu_an_ninh_so CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE hop_thu_an_ninh_so;


-- ############################################################################
-- ## TỆP 1/44: database/TRON_BO_DATABASE_V5.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- =====================================================================
-- ĐIỂM CHẠM AN NINH — DATABASE TRỌN BỘ V5 (BẢN HOÀN CHỈNH NHẤT)
-- Công an thị xã Tân Châu, tỉnh An Giang | MySQL 8.0+ / MariaDB 10.4+
--
-- MỘT FILE DUY NHẤT = bản gốc + V2 + V3 + V4 + V5 + 12 tin tức mới:
--   • 10 bảng + trigger + procedure + view + dữ liệu mẫu       (gốc)
--   • Mã hoá danh tính, SLA, bản đồ, nhật ký, phân công        (V2)
--   • OTP email, ảnh Cloudinary                                 (V3)
--   • Gửi ẩn danh                                               (V4)
--   • Hàng chờ kiểm duyệt tin ẩn danh                           (V5)
--   • 12 tin tức thật tháng 7/2026 (có ảnh + link bài viết)
--
-- ⚠️ CHỈ CHẠY TRÊN DATABASE TRỐNG — CHẠY ĐÚNG 1 LẦN.
--    Database đã có bảng thì tệp TỰ DỪNG ở chốt chot_csdl_trong() ngay đầu,
--    trước câu tạo bảng đầu tiên, chưa đụng gì (ND-048). Nâng cấp database
--    đang chạy thì dùng các tệp nang_cap_vNN, không dùng tệp này.
--    Tệp KHÔNG tự chọn database (không USE) và KHÔNG có DROP TABLE: trước đây
--    nó tự USE hop_thu_an_ninh_so rồi xoá 10 bảng, nên chạy nhầm vào tên khác
--    vẫn xoá sạch database thật. ĐỪNG chạy bằng `mysql --force` — cờ đó bỏ qua
--    lỗi nên bỏ qua luôn chốt.
--
-- CÁCH CHẠY (dòng lệnh — xem README mục 3):
--   mysql -u root -p hop_thu_an_ninh_so < database/TRON_BO_DATABASE_V5.sql
--   (tạo database trống trước, tên đặt trùng DB_NAME của máy chủ)
--
-- CÁCH CHẠY (HeidiSQL / phpMyAdmin):
--   1. Kết nối MySQL, CHỌN SẴN database trống (nhà cung cấp cấp sẵn cũng được)
--   2. File -> Load SQL file -> chọn file này -> F9
--   3. CHỜ CHẠY XONG HẲN (30-60 giây)
--   4. Kiểm tra cuối file tự chạy — xem bảng kết quả
--   Chưa chọn database thì tệp báo "No database selected" và dừng — đúng ý.
--
-- SAU KHI CHẠY XONG:
--   cd server
--   node scripts-create-admin.js "<mật khẩu ≥ 12 ký tự, đủ chữ thường, HOA, số, ký tự đặc biệt>"
-- =====================================================================



-- ╔════════════════════════════════════════════╗
-- ║  PHẦN 1/6 — BẢN GỐC: 10 bảng + dữ liệu mẫu
-- ╚════════════════════════════════════════════╝

-- ============================================================
-- ĐIỂM CHẠM AN NINH — Database đầy đủ
-- Công an thị xã Tân Châu, tỉnh An Giang  |  MySQL 8.0+ / MariaDB 10.4+
--
-- File này tạo TOÀN BỘ: 10 bảng + dữ liệu mẫu + trigger + procedure + view.
-- Chỉ chạy trên database trống (xem chốt bên dưới).
--
-- DÙNG CHO NHÀ CUNG CẤP NÀO CŨNG ĐƯỢC (Aiven, Railway, XAMPP, Clever Cloud...)
--
-- CÁCH CHẠY (HeidiSQL — khuyên dùng):
--   1. Kết nối tới MySQL của bạn
--   2. File -> Load SQL file -> chọn file này
--   3. Bấm F9, CHỜ CHẠY XONG HẲN (đừng tắt giữa chừng)
--   4. Kiểm tra:  SELECT COUNT(*) FROM banned_words;   -> phải ra 26
--
-- Database dùng tên gì cũng được (nhà cung cấp cấp sẵn tên khác thì dùng tên đó)
-- — nhớ đặt DB_NAME của máy chủ đúng bằng tên database đó.
--
-- SAU KHI CHẠY XONG, ĐỪNG QUÊN tạo mật khẩu admin:
--    cd server
--    node scripts-create-admin.js "<mật khẩu ≥ 12 ký tự, đủ chữ thường, HOA, số, ký tự đặc biệt>"
-- ============================================================

-- CHỐT: database đã có bảng thì DỪNG tại đây, chưa xoá, chưa sửa gì (ND-048).
-- Đếm mọi bảng và view trong database đang chọn — tệp này chỉ dành cho
-- database trống, nên có một bảng bất kỳ là đủ để dừng.
DROP PROCEDURE IF EXISTS chot_csdl_trong;
DELIMITER //
CREATE PROCEDURE chot_csdl_trong()
BEGIN
    IF (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE()) > 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT =
            'DUNG: database nay da co bang. TRON_BO chi chay tren database trong; nang cap thi chay nang_cap_vNN. Chua xoa gi.';
    END IF;
END//
DELIMITER ;
CALL chot_csdl_trong();
DROP PROCEDURE chot_csdl_trong;

SET FOREIGN_KEY_CHECKS = 0;

DROP TRIGGER IF EXISTS trg_submission_received;
DROP VIEW IF EXISTS vw_dashboard_stats;
DROP VIEW IF EXISTS vw_category_stats;
DROP VIEW IF EXISTS vw_resolution_performance;
DROP PROCEDURE IF EXISTS update_submission_status;
DROP PROCEDURE IF EXISTS get_submission_by_tracking;
DROP PROCEDURE IF EXISTS check_spam;
DROP FUNCTION IF EXISTS generate_tracking_code;

-- 1. categories
CREATE TABLE categories (
    id INT PRIMARY KEY AUTO_INCREMENT,
    code VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    display_order INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. staff
CREATE TABLE staff (
    id INT PRIMARY KEY AUTO_INCREMENT,
    full_name VARCHAR(100) NOT NULL,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    email VARCHAR(100),
    phone VARCHAR(20),
    role ENUM('admin','manager','handler') DEFAULT 'handler',
    assigned_category_id INT,
    is_active BOOLEAN DEFAULT TRUE,
    last_login DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (assigned_category_id) REFERENCES categories(id) ON DELETE SET NULL,
    INDEX idx_username (username),
    INDEX idx_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. submissions
CREATE TABLE submissions (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    tracking_code CHAR(6) NOT NULL UNIQUE,
    original_content TEXT NOT NULL,
    ai_processed_content TEXT,
    ai_confidence DECIMAL(4,3),
    ai_keywords JSON,
    content_hash CHAR(64),
    category_id INT,
    ai_suggested_category_id INT,
    sender_name VARCHAR(100) NOT NULL,
    sender_phone VARCHAR(20) NOT NULL,
    sender_email VARCHAR(100),
    status ENUM('received','processing','resolved','rejected') DEFAULT 'received',
    rejection_reason TEXT,
    assigned_to INT,
    resolution_note TEXT,
    resolved_by INT,
    resolved_at DATETIME,
    is_flagged BOOLEAN DEFAULT FALSE,
    flag_reason VARCHAR(255),
    ip_address VARCHAR(45),
    user_agent VARCHAR(255),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
    FOREIGN KEY (ai_suggested_category_id) REFERENCES categories(id) ON DELETE SET NULL,
    FOREIGN KEY (assigned_to) REFERENCES staff(id) ON DELETE SET NULL,
    FOREIGN KEY (resolved_by) REFERENCES staff(id) ON DELETE SET NULL,
    INDEX idx_tracking_code (tracking_code),
    INDEX idx_status (status),
    INDEX idx_category (category_id),
    INDEX idx_created_at (created_at),
    INDEX idx_content_hash (content_hash),
    INDEX idx_ip_created (ip_address, created_at),
    INDEX idx_phone_created (sender_phone, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. submission_images
CREATE TABLE submission_images (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    submission_id BIGINT NOT NULL,
    image_url LONGTEXT NOT NULL COMMENT 'Ảnh base64 (data URL) - phải LONGTEXT vì rất dài',
    original_name VARCHAR(255),
    file_size INT,
    mime_type VARCHAR(100),  -- đủ cho kiểu tệp Word .docx (71 ký tự) — nang_cap_v32.sql
    is_verified BOOLEAN DEFAULT FALSE,
    moderation_status ENUM('safe','suspicious','blocked') DEFAULT 'safe',
    uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE CASCADE,
    INDEX idx_submission (submission_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. status_history
CREATE TABLE status_history (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    submission_id BIGINT NOT NULL,
    old_status ENUM('received','processing','resolved','rejected'),
    new_status ENUM('received','processing','resolved','rejected') NOT NULL,
    note TEXT,
    changed_by INT,
    changed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE CASCADE,
    FOREIGN KEY (changed_by) REFERENCES staff(id) ON DELETE SET NULL,
    INDEX idx_submission (submission_id),
    INDEX idx_changed_at (changed_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. news
CREATE TABLE news (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(255) NOT NULL,
    summary TEXT,
    content LONGTEXT,
    category ENUM('security','warning','guide','document') NOT NULL,
    image_url VARCHAR(500),
    source_name VARCHAR(100),
    source_url VARCHAR(500),
    is_external BOOLEAN DEFAULT TRUE,
    is_published BOOLEAN DEFAULT TRUE,
    published_at DATE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_category (category),
    INDEX idx_published_at (published_at),
    INDEX idx_is_published (is_published)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. staff_activity_logs
CREATE TABLE staff_activity_logs (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    staff_id INT NOT NULL,
    action VARCHAR(50) NOT NULL,
    target_type VARCHAR(50),
    target_id BIGINT,
    details JSON,
    ip_address VARCHAR(45),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE,
    INDEX idx_staff (staff_id),
    INDEX idx_action (action),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. system_settings
CREATE TABLE system_settings (
    id INT PRIMARY KEY AUTO_INCREMENT,
    `key` VARCHAR(100) NOT NULL UNIQUE,
    `value` TEXT,
    description VARCHAR(255),
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. banned_words
CREATE TABLE banned_words (
    id INT PRIMARY KEY AUTO_INCREMENT,
    word VARCHAR(100) NOT NULL UNIQUE,
    word_type ENUM('phrase','token') NOT NULL DEFAULT 'phrase',
    is_active BOOLEAN DEFAULT TRUE,
    added_by INT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (added_by) REFERENCES staff(id) ON DELETE SET NULL,
    INDEX idx_word_type (word_type, is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. refresh_tokens — phiên đăng nhập cán bộ (JWT refresh)
CREATE TABLE refresh_tokens (
    id          BIGINT PRIMARY KEY AUTO_INCREMENT,
    staff_id    INT NOT NULL,
    token_hash  CHAR(64) NOT NULL UNIQUE COMMENT 'SHA-256 của refresh token (không lưu token thô)',
    revoked     BOOLEAN DEFAULT FALSE,
    expires_at  DATETIME NOT NULL,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE,
    INDEX idx_token_hash (token_hash),
    INDEX idx_staff (staff_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ================= DỮ LIỆU MẶC ĐỊNH =================
INSERT INTO categories (id, code, name, description, display_order) VALUES
(1, 'to_giac',   'Tố giác tin báo',     'Tố giác tội phạm, tin báo về hành vi vi phạm pháp luật', 1),
(2, 'khieu_nai', 'Khiếu nại, tố cáo',   'Khiếu nại quyết định hành chính, tố cáo cán bộ vi phạm', 2),
(3, 'phan_anh',  'Phản ánh, kiến nghị', 'Phản ánh về an ninh trật tự, kiến nghị cải thiện', 3),
(4, 'de_xuat',   'Đề xuất, thắc mắc',   'Đề xuất giải pháp, thắc mắc về thủ tục hành chính', 4);

INSERT INTO staff (id, full_name, username, password_hash, email, role) VALUES
(1, 'Quản trị hệ thống', 'admin', '$2b$12$PLACEHOLDER_DOI_NGAY_TRUOC_KHI_SU_DUNG_THAT', 'congan.tanchau@angiang.gov.vn', 'admin');

INSERT INTO system_settings (`key`, `value`, description) VALUES
('site_name', 'Điểm Chạm An Ninh', 'Tên hệ thống'),
('site_unit', 'Công an thị xã Tân Châu', 'Tên đơn vị'),
('site_address', 'Số 16 Phạm Hùng, khóm Long Thị D, phường Long Thạnh, thị xã Tân Châu, tỉnh An Giang', 'Địa chỉ'),
('site_phone', '0296 3822 154', 'Điện thoại trực ban'),
('site_emergency_phone', '113', 'Điện thoại khẩn cấp'),
('site_email', 'congan.tanchau@angiang.gov.vn', 'Email liên hệ'),
('site_facebook', 'https://www.facebook.com/conganthixatanchauangiang', 'Fanpage Facebook'),
('site_working_hours', 'Thứ 2 - Thứ 6: 7:30-12:00, 13:30-17:00 (trực ban 24/24)', 'Giờ làm việc'),
('max_images_per_submission', '3', 'Số ảnh tối đa mỗi ý kiến'),
('max_content_length', '2000', 'Số ký tự tối đa nội dung'),
('max_image_size_mb', '8', 'Kích thước ảnh tối đa (MB)'),
('tracking_code_length', '6', 'Độ dài mã tra cứu'),
('spam_cooldown_seconds', '120', 'Giây chờ giữa 2 lần gửi'),
('spam_max_per_hour', '5', 'Số ý kiến tối đa mỗi giờ'),
('auto_assign_enabled', 'true', 'Tự động phân công'),
('notification_email_enabled', 'true', 'Bật thông báo email');

INSERT INTO banned_words (word, word_type) VALUES
('đụ','phrase'),('địt','phrase'),('đéo','phrase'),('cặc','phrase'),('lồn','phrase'),
('buồi','phrase'),('đĩ','phrase'),('óc chó','phrase'),('chó đẻ','phrase'),('mẹ mày','phrase'),
('khốn nạn','phrase'),('mất dạy','phrase'),('súc vật','phrase'),('fuck','phrase'),('shit','phrase'),('bitch','phrase'),
('dm','token'),('dmm','token'),('dcm','token'),('vcl','token'),('vkl','token'),
('clgt','token'),('loz','token'),('djt','token'),('cc','token'),('wtf','token');

INSERT INTO news (title, summary, category, image_url, source_name, source_url, published_at) VALUES
('Công an thị xã Tân Châu ra quân cao điểm bảo đảm ANTT tuyến biên giới Vĩnh Xương',
 'Lực lượng Công an thị xã phối hợp Đồn Biên phòng cửa khẩu quốc tế Vĩnh Xương tuần tra khép kín tuyến biên giới, phòng chống buôn lậu, xuất nhập cảnh trái phép và tội phạm ma tuý.',
 'security', NULL, 'congan.angiang.gov.vn', 'https://congan.angiang.gov.vn', CURDATE() - INTERVAL 1 DAY),
('Tuần tra đêm khép kín địa bàn các phường Long Thạnh, Long Châu, Long Phú',
 'Tổ tuần tra 161 Công an thị xã Tân Châu duy trì tuần tra vũ trang ban đêm, kịp thời phát hiện, ngăn chặn các nhóm thanh thiếu niên tụ tập gây rối trật tự công cộng.',
 'security', NULL, 'Fanpage Công an TX Tân Châu', 'https://www.facebook.com/conganthixatanchauangiang', CURDATE() - INTERVAL 3 DAY),
('Cảnh giác chiêu trò việc nhẹ lương cao dụ dỗ xuất cảnh trái phép sang Campuchia',
 'Địa bàn biên giới Tân Châu là điểm nóng của thủ đoạn lôi kéo lao động vượt biên rồi cưỡng bức làm việc trong các cơ sở lừa đảo trực tuyến. Người dân tuyệt đối không tin lời mời chào trên mạng xã hội.',
 'warning', NULL, 'bocongan.gov.vn', 'https://bocongan.gov.vn', CURDATE() - INTERVAL 4 DAY),
('Giả danh công an gọi điện yêu cầu cài ứng dụng, chuyển tiền - thủ đoạn cũ, nạn nhân mới',
 'Đối tượng mạo danh cán bộ điều tra đe doạ nạn nhân liên quan vụ án rồi yêu cầu chuyển tiền vào tài khoản tạm giữ. Công an không bao giờ làm việc qua điện thoại kèm yêu cầu chuyển tiền, đọc mã OTP.',
 'warning', NULL, 'luatvietnam.vn', 'https://luatvietnam.vn', CURDATE() - INTERVAL 6 DAY),
('Hướng dẫn đăng ký cư trú trực tuyến trên ứng dụng VNeID',
 'Từng bước khai báo tạm trú, tạm vắng ngay trên điện thoại: chuẩn bị giấy tờ, điền tờ khai điện tử, theo dõi kết quả - không cần đến trụ sở công an.',
 'guide', NULL, 'dichvucong.gov.vn', 'https://dichvucong.gov.vn', CURDATE() - INTERVAL 8 DAY),
('Công an Tân Châu cấp căn cước lưu động cho người già yếu, bệnh tật tại nhà',
 'Tổ công tác mang thiết bị thu nhận sinh trắc học đến tận nhà phục vụ người cao tuổi, người khuyết tật trên địa bàn các phường, xã - bảo đảm không ai bị bỏ lại phía sau trong Đề án 06.',
 'guide', NULL, 'congan.angiang.gov.vn', 'https://congan.angiang.gov.vn', CURDATE() - INTERVAL 10 DAY),
('Nghị quyết 57-NQ/TW: đột phá phát triển khoa học, công nghệ, đổi mới sáng tạo và chuyển đổi số quốc gia',
 'Bộ Chính trị xác định khoa học công nghệ, đổi mới sáng tạo và chuyển đổi số là đột phá quan trọng hàng đầu - nền tảng để hiện đại hoá quản trị quốc gia, trong đó có chuyển đổi số ngành Công an.',
 'document', NULL, 'xaydungchinhsach.chinhphu.vn', 'https://xaydungchinhsach.chinhphu.vn', CURDATE() - INTERVAL 12 DAY),
('Nghị quyết 66-NQ/TW về đổi mới công tác xây dựng và thi hành pháp luật trong kỷ nguyên mới',
 'Hoàn thiện thể chế, đưa pháp luật đi vào cuộc sống - cơ sở chính trị quan trọng để các mô hình tiếp nhận ý kiến công dân như Điểm Chạm An Ninh hoạt động minh bạch, đúng quy định.',
 'document', NULL, 'vbpl.vn', 'https://vbpl.vn', CURDATE() - INTERVAL 15 DAY);

INSERT INTO submissions
    (id, tracking_code, original_content, ai_processed_content, category_id, ai_suggested_category_id,
     sender_name, sender_phone, status, rejection_reason, created_at) VALUES
(1, 'DEMO01', 'khu dan cu ban dem on ao qua',
 'Phản ánh về tình hình: Tụ tập gây ồn ào ban đêm tại khóm Long Thị D, phường Long Thạnh.',
 3, 3, 'Nguyễn Văn Demo', '0909123456', 'received', NULL, NOW() - INTERVAL 2 HOUR),
(2, 'DEMO02', 'co nguoi danh nhau gan ben pha tan chau',
 'Tố giác/tin báo về vụ việc: Có người đánh nhau gần bến phà Tân Châu.',
 1, 1, 'Trần Thị Demo', '0387654321', 'processing', NULL, NOW() - INTERVAL 26 HOUR),
(3, 'DEMO03', 'hoi thu tuc dang ky tam tru cho nguoi thue tro',
 'Đề xuất/thắc mắc về nội dung: Hỏi thủ tục đăng ký tạm trú cho người thuê trọ.',
 4, 4, 'Lê Văn Demo', '0912345679', 'resolved', NULL, NOW() - INTERVAL 80 HOUR),
(4, 'DEMO04', 'tranh chap ranh gioi dat giua hai ho lien ke',
 'Khiếu nại/tố cáo về nội dung: Tranh chấp ranh giới đất giữa hai hộ liền kề.',
 2, 2, 'Phạm Thị Demo', '0798765432', 'rejected',
 'Nội dung tranh chấp đất đai không thuộc thẩm quyền giải quyết của Công an cấp xã. Đã hướng dẫn công dân gửi đơn đến UBND để được thụ lý theo quy định.',
 NOW() - INTERVAL 100 HOUR);

INSERT INTO status_history (submission_id, old_status, new_status, note, changed_at) VALUES
(1, NULL, 'received', 'Hệ thống đã ghi nhận ý kiến và cấp mã tra cứu.', NOW() - INTERVAL 2 HOUR),
(2, NULL, 'received', 'Hệ thống đã ghi nhận ý kiến và cấp mã tra cứu.', NOW() - INTERVAL 26 HOUR),
(2, 'received', 'processing', 'Cán bộ phụ trách đã tiếp nhận và đang xác minh.', NOW() - INTERVAL 22 HOUR),
(3, NULL, 'received', 'Hệ thống đã ghi nhận ý kiến và cấp mã tra cứu.', NOW() - INTERVAL 80 HOUR),
(3, 'received', 'processing', 'Cán bộ phụ trách đã tiếp nhận và đang xác minh.', NOW() - INTERVAL 76 HOUR),
(3, 'processing', 'resolved', 'Vụ việc đã được giải quyết. Kết quả đã gửi đến công dân qua thông tin liên hệ.', NOW() - INTERVAL 50 HOUR),
(4, NULL, 'received', 'Hệ thống đã ghi nhận ý kiến và cấp mã tra cứu.', NOW() - INTERVAL 100 HOUR),
(4, 'received', 'processing', 'Cán bộ phụ trách đã tiếp nhận và đang xác minh.', NOW() - INTERVAL 96 HOUR),
(4, 'processing', 'rejected', 'Không thuộc thẩm quyền giải quyết của Công an cấp xã.', NOW() - INTERVAL 70 HOUR);

SET FOREIGN_KEY_CHECKS = 1;

-- ================= TRIGGER / FUNCTION / PROCEDURE (cần DELIMITER) =================
DELIMITER //

CREATE TRIGGER trg_submission_received
AFTER INSERT ON submissions
FOR EACH ROW
BEGIN
    INSERT INTO status_history (submission_id, old_status, new_status, note)
    VALUES (NEW.id, NULL, 'received', 'Hệ thống đã ghi nhận ý kiến và cấp mã tra cứu.');
END //

CREATE FUNCTION generate_tracking_code()
RETURNS CHAR(6)
READS SQL DATA
BEGIN
    DECLARE charset VARCHAR(31) DEFAULT 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    DECLARE code CHAR(6);
    DECLARE i INT;
    DECLARE dup INT DEFAULT 1;
    WHILE dup > 0 DO
        SET code = '';
        SET i = 0;
        WHILE i < 6 DO
            SET code = CONCAT(code, SUBSTRING(charset, FLOOR(1 + RAND() * 31), 1));
            SET i = i + 1;
        END WHILE;
        SELECT COUNT(*) INTO dup FROM submissions WHERE tracking_code = code;
    END WHILE;
    RETURN code;
END //

CREATE PROCEDURE update_submission_status(
    IN p_submission_id BIGINT,
    IN p_new_status ENUM('received','processing','resolved','rejected'),
    IN p_note TEXT,
    IN p_rejection_reason TEXT,
    IN p_staff_id INT
)
BEGIN
    DECLARE v_old_status ENUM('received','processing','resolved','rejected');
    SELECT status INTO v_old_status FROM submissions WHERE id = p_submission_id;
    UPDATE submissions
    SET status = p_new_status,
        rejection_reason = CASE WHEN p_new_status = 'rejected' THEN p_rejection_reason ELSE rejection_reason END,
        resolved_by = CASE WHEN p_new_status IN ('resolved','rejected') THEN p_staff_id ELSE resolved_by END,
        resolved_at = CASE WHEN p_new_status IN ('resolved','rejected') THEN NOW() ELSE resolved_at END,
        updated_at = NOW()
    WHERE id = p_submission_id;
    INSERT INTO status_history (submission_id, old_status, new_status, note, changed_by)
    VALUES (p_submission_id, v_old_status, p_new_status,
            CASE WHEN p_new_status = 'rejected' THEN COALESCE(p_rejection_reason, p_note) ELSE p_note END,
            p_staff_id);
    INSERT INTO staff_activity_logs (staff_id, action, target_type, target_id, details)
    VALUES (p_staff_id, 'update_status', 'submission', p_submission_id,
            JSON_OBJECT('old_status', v_old_status, 'new_status', p_new_status));
END //

CREATE PROCEDURE get_submission_by_tracking(IN p_tracking_code CHAR(6))
BEGIN
    SELECT s.id, s.tracking_code, s.original_content, s.ai_processed_content,
           c.code AS category_code, c.name AS category_name,
           s.status, s.rejection_reason, s.resolution_note, s.created_at, s.updated_at,
           TIMESTAMPDIFF(HOUR, s.created_at, NOW()) AS hours_since_submitted
    FROM submissions s LEFT JOIN categories c ON s.category_id = c.id
    WHERE s.tracking_code = UPPER(p_tracking_code);
    SELECT h.old_status, h.new_status, h.note, h.changed_at
    FROM status_history h JOIN submissions s ON s.id = h.submission_id
    WHERE s.tracking_code = UPPER(p_tracking_code) ORDER BY h.changed_at ASC;
    SELECT i.image_url, i.mime_type, i.moderation_status, i.uploaded_at
    FROM submission_images i JOIN submissions s ON s.id = i.submission_id
    WHERE s.tracking_code = UPPER(p_tracking_code) AND i.moderation_status <> 'blocked';
END //

CREATE PROCEDURE check_spam(IN p_ip VARCHAR(45), IN p_phone VARCHAR(20), IN p_content_hash CHAR(64))
BEGIN
    SELECT COUNT(*) AS submissions_last_hour,
           MAX(created_at) AS last_submission_at,
           TIMESTAMPDIFF(SECOND, MAX(created_at), NOW()) AS seconds_since_last,
           EXISTS(SELECT 1 FROM submissions
                  WHERE content_hash = p_content_hash AND created_at > NOW() - INTERVAL 1 HOUR) AS is_duplicate_content
    FROM submissions
    WHERE (ip_address = p_ip OR sender_phone = p_phone) AND created_at > NOW() - INTERVAL 1 HOUR;
END //

DELIMITER ;

-- ================= VIEWS thống kê =================
CREATE VIEW vw_dashboard_stats AS
SELECT
    (SELECT COUNT(*) FROM submissions) AS total_submissions,
    (SELECT COUNT(*) FROM submissions WHERE status = 'received') AS pending_count,
    (SELECT COUNT(*) FROM submissions WHERE status = 'processing') AS processing_count,
    (SELECT COUNT(*) FROM submissions WHERE status = 'resolved') AS resolved_count,
    (SELECT COUNT(*) FROM submissions WHERE status = 'rejected') AS rejected_count,
    (SELECT COUNT(*) FROM submissions WHERE is_flagged = TRUE) AS flagged_count,
    (SELECT COUNT(*) FROM submissions WHERE DATE(created_at) = CURDATE()) AS today_count,
    (SELECT COUNT(*) FROM staff WHERE is_active = TRUE) AS active_staff_count;

CREATE VIEW vw_category_stats AS
SELECT c.id, c.code, c.name,
    COUNT(s.id) AS total_count,
    SUM(CASE WHEN s.status = 'received' THEN 1 ELSE 0 END) AS received_count,
    SUM(CASE WHEN s.status = 'processing' THEN 1 ELSE 0 END) AS processing_count,
    SUM(CASE WHEN s.status = 'resolved' THEN 1 ELSE 0 END) AS resolved_count,
    SUM(CASE WHEN s.status = 'rejected' THEN 1 ELSE 0 END) AS rejected_count
FROM categories c LEFT JOIN submissions s ON c.id = s.category_id
GROUP BY c.id, c.code, c.name;

CREATE VIEW vw_resolution_performance AS
SELECT c.name AS category_name,
    COUNT(s.id) AS resolved_total,
    ROUND(AVG(TIMESTAMPDIFF(HOUR, s.created_at, s.resolved_at)), 1) AS avg_resolve_hours,
    MAX(TIMESTAMPDIFF(HOUR, s.created_at, s.resolved_at)) AS max_resolve_hours
FROM submissions s JOIN categories c ON c.id = s.category_id
WHERE s.status = 'resolved' AND s.resolved_at IS NOT NULL
GROUP BY c.id, c.name;


-- ╔════════════════════════════════════════════╗
-- ║  PHẦN 2/6 — V2: mã hoá, SLA, bản đồ, nhật ký
-- ╚════════════════════════════════════════════╝

-- =====================================================================
-- NÂNG CẤP V2 — Điểm Chạm An Ninh
-- Thêm: Mã hoá danh tính · SLA hạn xử lý · Phân công cán bộ · Địa bàn (bản đồ)
--
-- CÁCH CHẠY: HeidiSQL -> chọn database hop_thu_an_ninh_so
--            -> File -> Load SQL file -> chọn file này -> F9
--
-- AN TOÀN: KHÔNG mất dữ liệu. Chỉ thêm cột và bảng mới.
--          Chạy được nhiều lần (có IF NOT EXISTS / bỏ qua lỗi trùng).
-- =====================================================================


-- ---------------------------------------------------------------
-- 1) SLA — hạn xử lý theo từng nhóm (căn cứ quy định pháp luật)
-- ---------------------------------------------------------------
ALTER TABLE categories
    ADD COLUMN sla_days INT NOT NULL DEFAULT 15
    COMMENT 'Số ngày phải giải quyết theo quy định';

UPDATE categories SET sla_days = 20 WHERE code = 'to_giac';    -- Tố giác tội phạm: 20 ngày (BLTTHS)
UPDATE categories SET sla_days = 30 WHERE code = 'khieu_nai';  -- Khiếu nại, tố cáo: 30 ngày (Luật Khiếu nại)
UPDATE categories SET sla_days = 15 WHERE code = 'phan_anh';   -- Phản ánh, kiến nghị: 15 ngày
UPDATE categories SET sla_days = 10 WHERE code = 'de_xuat';    -- Đề xuất, thắc mắc: 10 ngày

-- ---------------------------------------------------------------
-- 2) ĐỊA BÀN — phục vụ bản đồ điểm nóng
--    ⚠️ Toạ độ dưới đây là GẦN ĐÚNG. Có thể chỉnh lại cho chính xác:
--       UPDATE wards SET lat=..., lng=... WHERE name='...';
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS wards (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL UNIQUE,
    lat DECIMAL(10,7) NOT NULL,
    lng DECIMAL(10,7) NOT NULL,
    display_order INT DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO wards (name, lat, lng, display_order) VALUES
('Phường Long Thạnh',  10.8000000, 105.2430000, 1),
('Phường Long Hưng',   10.8080000, 105.2380000, 2),
('Phường Long Châu',   10.7950000, 105.2350000, 3),
('Phường Long Phú',    10.7890000, 105.2470000, 4),
('Phường Long Sơn',    10.7820000, 105.2300000, 5),
('Xã Tân An',          10.8360000, 105.2160000, 6),
('Xã Tân Thạnh',       10.8550000, 105.1960000, 7),
('Xã Long An',         10.7700000, 105.2120000, 8),
('Xã Châu Phong',      10.7520000, 105.2570000, 9),
('Xã Phú Vĩnh',        10.7600000, 105.1900000, 10),
('Xã Vĩnh Hoà',        10.8260000, 105.1800000, 11),
('Xã Vĩnh Xương',      10.9000000, 105.1550000, 12),
('Xã Phú Lộc',         10.8780000, 105.1700000, 13),
('Xã Lê Chánh',        10.7400000, 105.2350000, 14);

-- ---------------------------------------------------------------
-- 3) SUBMISSIONS — thêm cột mới
-- ---------------------------------------------------------------

-- Nới cột danh tính để chứa chuỗi ĐÃ MÃ HOÁ (dài hơn bản gốc nhiều)
ALTER TABLE submissions
    MODIFY sender_name  VARCHAR(255) NOT NULL COMMENT 'Đã mã hoá AES-256-GCM',
    MODIFY sender_phone VARCHAR(255) NOT NULL COMMENT 'Đã mã hoá AES-256-GCM',
    MODIFY sender_email VARCHAR(255) NULL     COMMENT 'Đã mã hoá AES-256-GCM';

-- Băm SĐT để CHỐNG SPAM (vì SĐT đã mã hoá, không so sánh trực tiếp được)
ALTER TABLE submissions
    ADD COLUMN sender_phone_hash CHAR(64) NULL
    COMMENT 'SHA-256 của SĐT — dùng dò spam, không lộ số thật';

-- Hạn xử lý (SLA) — backend tự tính khi tiếp nhận
ALTER TABLE submissions
    ADD COLUMN deadline_at DATETIME NULL COMMENT 'Hạn phải giải quyết';

-- Địa bàn xảy ra vụ việc
ALTER TABLE submissions
    ADD COLUMN ward_id INT NULL;

-- Chỉ mục
ALTER TABLE submissions ADD INDEX idx_phone_hash (sender_phone_hash, created_at);
ALTER TABLE submissions ADD INDEX idx_deadline (deadline_at, status);
ALTER TABLE submissions ADD INDEX idx_ward (ward_id);
ALTER TABLE submissions ADD INDEX idx_assigned (assigned_to, status);

ALTER TABLE submissions
    ADD CONSTRAINT fk_submission_ward
    FOREIGN KEY (ward_id) REFERENCES wards(id) ON DELETE SET NULL;

-- ---------------------------------------------------------------
-- 4) Gán hạn xử lý + địa bàn cho 4 ý kiến DEMO (để có dữ liệu xem thử)
-- ---------------------------------------------------------------
UPDATE submissions s
JOIN categories c ON c.id = s.category_id
SET s.deadline_at = DATE_ADD(s.created_at, INTERVAL c.sla_days DAY)
WHERE s.deadline_at IS NULL;

-- Ép DEMO02 thành QUÁ HẠN để bạn nhìn thấy cảnh báo đỏ ngay
UPDATE submissions SET deadline_at = NOW() - INTERVAL 2 DAY
WHERE tracking_code = 'DEMO02';

UPDATE submissions SET ward_id = 1 WHERE tracking_code = 'DEMO01';
UPDATE submissions SET ward_id = 4 WHERE tracking_code = 'DEMO02';
UPDATE submissions SET ward_id = 2 WHERE tracking_code = 'DEMO03';
UPDATE submissions SET ward_id = 9 WHERE tracking_code = 'DEMO04';

-- ---------------------------------------------------------------
-- 5) VIEW mới: thống kê quá hạn
-- ---------------------------------------------------------------
DROP VIEW IF EXISTS vw_sla_stats;
CREATE VIEW vw_sla_stats AS
SELECT
    (SELECT COUNT(*) FROM submissions
      WHERE status IN ('received','processing')
        AND deadline_at IS NOT NULL AND deadline_at < NOW())                       AS overdue_count,
    (SELECT COUNT(*) FROM submissions
      WHERE status IN ('received','processing')
        AND deadline_at IS NOT NULL
        AND deadline_at >= NOW()
        AND deadline_at < NOW() + INTERVAL 3 DAY)                                  AS near_due_count,
    (SELECT COUNT(*) FROM submissions
      WHERE status IN ('received','processing') AND assigned_to IS NULL)           AS unassigned_count;

-- ---------------------------------------------------------------
-- KIỂM TRA — chạy xong phải ra kết quả
-- ---------------------------------------------------------------
SELECT COUNT(*) AS 'So dia ban (phai la 14)' FROM wards;
SELECT code, name, sla_days FROM categories ORDER BY display_order;
SELECT * FROM vw_sla_stats;


-- ╔════════════════════════════════════════════╗
-- ║  PHẦN 3/6 — V3: OTP email + Cloudinary
-- ╚════════════════════════════════════════════╝

-- =====================================================================
-- NÂNG CẤP V3 — Điểm Chạm An Ninh
-- Thêm: XÁC THỰC OTP qua email · Chuyển ảnh sang CLOUDINARY
--
-- CÁCH CHẠY: HeidiSQL -> chọn database hop_thu_an_ninh_so
--            -> File -> Load SQL file -> chọn file này -> F9
--
-- AN TOÀN: KHÔNG mất dữ liệu. Chỉ thêm 1 bảng và vài cột.
-- =====================================================================


-- ---------------------------------------------------------------
-- 1) BẢNG MÃ OTP — xác thực email công dân trước khi gửi ý kiến
--    Bảo mật: KHÔNG lưu email thật (chỉ băm), KHÔNG lưu mã thật (chỉ băm)
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS otp_codes (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,

    email_hash   CHAR(64) NOT NULL      COMMENT 'SHA-256 của email',
    code_hash    VARCHAR(255) NOT NULL  COMMENT 'Mã OTP đã băm bcrypt',

    attempts     INT DEFAULT 0          COMMENT 'Nhập sai quá 5 lần thì huỷ mã',
    is_used      BOOLEAN DEFAULT FALSE,

    expires_at   DATETIME NOT NULL      COMMENT 'Hết hạn sau 10 phút',
    created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
    ip_address   VARCHAR(45),

    INDEX idx_email_hash (email_hash, is_used, expires_at),
    INDEX idx_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------
-- 2) SUBMISSIONS — đánh dấu ý kiến đã xác thực OTP
-- ---------------------------------------------------------------
ALTER TABLE submissions
    ADD COLUMN is_verified_otp BOOLEAN DEFAULT FALSE
    COMMENT 'Người gửi đã xác thực email qua OTP';

-- ---------------------------------------------------------------
-- 3) ẢNH — chuyển sang lưu ĐƯỜNG LINK Cloudinary thay vì base64
--    (LONGTEXT vẫn giữ để tương thích ảnh cũ đã lưu base64)
-- ---------------------------------------------------------------
ALTER TABLE submission_images
    ADD COLUMN cloudinary_id VARCHAR(255) NULL
    COMMENT 'ID ảnh trên Cloudinary — dùng để xoá ảnh khi cần';

ALTER TABLE submission_images
    ADD COLUMN storage ENUM('base64','cloudinary') DEFAULT 'base64'
    COMMENT 'Ảnh đang lưu ở đâu';

-- Đánh dấu ảnh cũ (base64) để phân biệt
UPDATE submission_images SET storage = 'base64' WHERE storage IS NULL;

-- ---------------------------------------------------------------
-- 4) Dọn mã OTP hết hạn (chạy định kỳ khi cần)
-- ---------------------------------------------------------------
-- DELETE FROM otp_codes WHERE expires_at < NOW() - INTERVAL 1 DAY;

-- ---------------------------------------------------------------
-- KIỂM TRA — chạy xong phải ra kết quả
-- ---------------------------------------------------------------
SELECT 'otp_codes' AS bang, COUNT(*) AS so_dong FROM otp_codes;

SELECT COLUMN_NAME AS cot_moi_trong_submissions
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'submissions' AND COLUMN_NAME = 'is_verified_otp';

SELECT COLUMN_NAME AS cot_moi_trong_submission_images
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'submission_images'
  AND COLUMN_NAME IN ('cloudinary_id', 'storage');


-- ╔════════════════════════════════════════════╗
-- ║  PHẦN 4/6 — V4: gửi ẩn danh
-- ╚════════════════════════════════════════════╝

-- =====================================================================
-- NÂNG CẤP V4 — GỬI Ý KIẾN ẨN DANH
--
-- Căn cứ nghiệp vụ: người tố giác sợ bị trả thù nên không dám cung cấp
-- danh tính. Luật Tố cáo quy định bảo vệ người tố cáo. Cho phép gửi
-- ẩn danh giúp thu thập được nguồn tin mà kênh truyền thống bỏ lỡ.
--
-- CÁCH CHẠY: HeidiSQL -> chọn hop_thu_an_ninh_so -> Load SQL file -> F9
-- AN TOÀN: không mất dữ liệu, chỉ thêm 1 cột + nới ràng buộc.
-- =====================================================================


-- 1) Cột đánh dấu ý kiến ẩn danh
ALTER TABLE submissions
    ADD COLUMN is_anonymous BOOLEAN DEFAULT FALSE
    COMMENT 'TRUE = người gửi chọn ẩn danh, không cung cấp danh tính';

-- 2) Cho phép danh tính NULL (ý kiến ẩn danh không có tên/SĐT)
ALTER TABLE submissions
    MODIFY sender_name  VARCHAR(255) NULL,
    MODIFY sender_phone VARCHAR(255) NULL;

-- KIỂM TRA
SELECT COLUMN_NAME, IS_NULLABLE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='submissions'
  AND COLUMN_NAME IN ('is_anonymous','sender_name','sender_phone');


-- ╔════════════════════════════════════════════╗
-- ║  PHẦN 5/6 — V5: hàng chờ kiểm duyệt
-- ╚════════════════════════════════════════════╝

-- =====================================================================
-- NÂNG CẤP V5 — CHỐNG SPAM Ý KIẾN ẨN DANH
--
-- Vấn đề: ẩn danh không có SĐT/email để chặn -> kẻ xấu đổi IP là spam được.
-- Giải pháp: (1) hạn mức NGẶT HƠN cho ẩn danh
--            (2) HÀNG CHỜ KIỂM DUYỆT — ý kiến ẩn danh phải được cán bộ
--                duyệt mới vào quy trình xử lý chính (giống cách cơ quan
--                thật sàng lọc tin báo nặc danh).
--
-- CÁCH CHẠY: HeidiSQL -> chọn hop_thu_an_ninh_so -> Load SQL file -> F9
-- AN TOÀN: không mất dữ liệu.
-- =====================================================================


-- ---------------------------------------------------------------
-- 1) Thêm 2 trạng thái mới cho hàng chờ kiểm duyệt
--    pending_review = ý kiến ẩn danh chờ cán bộ duyệt
--    spam           = cán bộ đánh dấu là tin rác
-- ---------------------------------------------------------------
ALTER TABLE submissions
    MODIFY status ENUM('pending_review','received','processing','resolved','rejected','spam')
    NOT NULL DEFAULT 'received';

-- ⚠️ PHẢI NỚI CẢ status_history, KHÔNG CHỈ submissions.
--    Bản gộp này trước đây bỏ sót hai cột dưới đây, nên ai dựng cơ sở dữ liệu
--    từ tệp trọn bộ sẽ gặp lỗi: bấm "Duyệt" hoặc "Đánh dấu tin rác" thì ý kiến
--    đổi trạng thái thành công nhưng lệnh ghi lịch sử ngay sau đó ném lỗi 1265
--    (old_status = 'pending_review' không có trong ENUM 4 giá trị cũ). Giao
--    diện hiện "lỗi máy chủ" trong khi việc đã chạy xong — cán bộ không biết
--    nên tin cái nào.
ALTER TABLE status_history
    MODIFY COLUMN old_status
    ENUM('pending_review','received','processing','resolved','rejected','spam') NULL;

ALTER TABLE status_history
    MODIFY COLUMN new_status
    ENUM('pending_review','received','processing','resolved','rejected','spam') NOT NULL;

-- ---------------------------------------------------------------
-- 2) Ghi lại ai duyệt / lúc nào
-- ---------------------------------------------------------------
ALTER TABLE submissions
    ADD COLUMN reviewed_by INT NULL COMMENT 'Cán bộ đã duyệt ý kiến ẩn danh',
    ADD COLUMN reviewed_at DATETIME NULL;

ALTER TABLE submissions
    ADD CONSTRAINT fk_submission_reviewer
    FOREIGN KEY (reviewed_by) REFERENCES staff(id) ON DELETE SET NULL;

ALTER TABLE submissions ADD INDEX idx_pending (status, is_anonymous, created_at);

-- ---------------------------------------------------------------
-- 3) View: đếm việc chờ duyệt (hiện băng cảnh báo trên dashboard)
-- ---------------------------------------------------------------
DROP VIEW IF EXISTS vw_review_queue;
CREATE VIEW vw_review_queue AS
SELECT
    COUNT(*) AS pending_count,
    SUM(created_at < NOW() - INTERVAL 24 HOUR) AS pending_over_24h
FROM submissions
WHERE status = 'pending_review';

-- ---------------------------------------------------------------
-- 4) Cập nhật view thống kê cũ — KHÔNG tính tin chờ duyệt / tin rác
--    (nếu không, số liệu báo cáo bị thổi phồng bởi tin rác)
-- ---------------------------------------------------------------
DROP VIEW IF EXISTS vw_sla_stats;
CREATE VIEW vw_sla_stats AS
SELECT
    (SELECT COUNT(*) FROM submissions
      WHERE status IN ('received','processing')
        AND deadline_at IS NOT NULL AND deadline_at < NOW())              AS overdue_count,
    (SELECT COUNT(*) FROM submissions
      WHERE status IN ('received','processing')
        AND deadline_at IS NOT NULL AND deadline_at >= NOW()
        AND deadline_at < NOW() + INTERVAL 3 DAY)                         AS near_due_count,
    (SELECT COUNT(*) FROM submissions
      WHERE status IN ('received','processing') AND assigned_to IS NULL)  AS unassigned_count,
    (SELECT COUNT(*) FROM submissions WHERE status = 'pending_review')    AS pending_review_count;

-- ---------------------------------------------------------------
-- KIỂM TRA
-- ---------------------------------------------------------------
SELECT * FROM vw_review_queue;
SELECT * FROM vw_sla_stats;
SELECT status, COUNT(*) AS so_luong FROM submissions GROUP BY status;


-- ╔════════════════════════════════════════════╗
-- ║  PHẦN 6/6 — 12 tin tức tháng 7/2026
-- ╚════════════════════════════════════════════╝

-- =====================================================================
-- NẠP 12 TIN TỨC MỚI — Cập nhật 13/7/2026
--
-- ⭐ MỖI TIN CÓ LINK BÀI VIẾT CỤ THỂ (đã kiểm chứng, không phải link chung)
-- ⭐ MỖI TIN CÓ ẢNH (dùng ảnh danh thắng An Giang có sẵn trên web)
--
-- CÁCH CHẠY: HeidiSQL -> chọn hop_thu_an_ninh_so -> tab Query
--            -> dán TOÀN BỘ file này -> F9
--
-- KHÔNG cần deploy. Chạy xong bấm F5 trên web là thấy ngay.
-- =====================================================================


-- (TÙY CHỌN) Ẩn hết tin cũ. Muốn giữ tin cũ thì để nguyên dấu -- ở đầu dòng.
-- UPDATE news SET is_published = FALSE;

INSERT INTO news (title, summary, category, image_url, source_name, source_url, published_at, is_published) VALUES

-- ══════════ AN NINH TRẬT TỰ (4 tin) ══════════

('Tội phạm về trật tự xã hội tại An Giang giảm gần 20% trong 6 tháng đầu năm 2026',
 'Tại Hội nghị sơ kết công tác Công an ngày 4/7/2026, Công an tỉnh An Giang cho biết tội phạm về trật tự xã hội trên địa bàn được kéo giảm 19,74%. Lực lượng đã bảo đảm an toàn tuyệt đối cho 41 sự kiện chính trị, văn hóa quan trọng và 46 đoàn lãnh đạo cấp cao đến làm việc. Ba tập thể thuộc Công an tỉnh được trao Cờ thi đua của Chính phủ.',
 'security', '/media/bg-nui-sam.webp', 'baophapluat.vn',
 'https://baophapluat.vn/toi-pham-ve-trat-tu-xa-hoi-tai-an-giang-giam-gan-20-trong-6-thang-dau-nam-2026.html',
 CURDATE() - INTERVAL 9 DAY, TRUE),

('Cục An ninh điều tra Bộ Công an kiểm tra công tác tại Công an tỉnh An Giang',
 'Ngày 17-18/6/2026, Cục An ninh điều tra Bộ Công an tổ chức kiểm tra công tác An ninh điều tra 6 tháng đầu năm tại Phòng An ninh điều tra Công an tỉnh An Giang. Lực lượng An ninh điều tra đã nắm chắc, dự báo sát tình hình, chủ động tham mưu nhiều chủ trương, giải pháp trong điều tra, xử lý tội phạm, góp phần bảo đảm an ninh trật tự trên địa bàn tỉnh.',
 'security', '/media/bg-nui-cam.webp', 'congan.angiang.gov.vn',
 'https://congan.angiang.gov.vn/cuc-an-ninh-dieu-tra-bo-cong-an-kiem-tra-cong-tac-an-ninh-dieu-tra-06-thang-dau-nam-2026-tai-phong-an-ninh-dieu-tra-cong-an-tinh-an-giang',
 CURDATE() - INTERVAL 25 DAY, TRUE),

('Công an tỉnh An Giang sơ kết công tác chính trị 6 tháng đầu năm 2026',
 'Ngày 9/7/2026, Phòng Công tác chính trị Công an tỉnh An Giang tổ chức Hội nghị sơ kết 6 tháng đầu năm. Đơn vị đã triển khai phong trào thi đua "Ba nhất: Kỷ luật nhất - Trung thành nhất - Gần dân nhất"; thực hiện 24 chuyên mục "Vì an ninh Tổ quốc" với 185 tin, bài phát sóng và gần 850 tin, bài đăng trên các nền tảng truyền thông của lực lượng.',
 'security', '/media/bg-ho-tinh-tam.webp', 'congan.angiang.gov.vn',
 'https://congan.angiang.gov.vn/phong-cong-tac-chinh-tri-cong-an-tinh-an-giang-so-ket-cong-tac-6-thang-dau-nam-2026',
 CURDATE() - INTERVAL 4 DAY, TRUE),

('An Giang tập trung tăng trưởng kinh tế, ứng phó thiên tai và bảo đảm an ninh trật tự',
 'Trong 6 tháng đầu năm 2026, GRDP của An Giang ước tăng 8,83%, đứng đầu khu vực Đồng bằng sông Cửu Long. Về an ninh trật tự, lãnh đạo Công an tỉnh cho biết sẽ tiếp tục tăng cường đấu tranh phòng, chống các loại tội phạm, nhất là tội phạm sử dụng công nghệ cao, tội phạm ma túy và các hành vi vi phạm pháp luật trên không gian mạng.',
 'security', '/media/bg-lang-noi.webp', 'baophapluat.vn',
 'https://baophapluat.vn/an-giang-tap-trung-tang-truong-kinh-te-ung-pho-thien-tai-va-bao-ton-di-san-oc-eo.html',
 CURDATE() - INTERVAL 5 DAY, TRUE),

-- ══════════ CẢNH GIÁC (3 tin) ══════════

('Phòng, chống tội phạm đánh bạc, cá độ bóng đá mùa World Cup 2026',
 'World Cup 2026 diễn ra từ 11/6 đến 19/7/2026. Lợi dụng sức nóng mùa giải, các đối tượng lập website, ứng dụng cá độ có máy chủ đặt ở nước ngoài để lôi kéo người dân. Công an An Giang cảnh báo: cá độ bóng đá ăn tiền là hành vi đánh bạc, có thể bị phạt tù tới 7 năm (Điều 321) hoặc 10 năm nếu tổ chức đánh bạc (Điều 322 Bộ luật Hình sự). Bà con phát hiện dấu hiệu hãy tố giác ngay.',
 'warning', '/media/bg-nui-cam.webp', 'congan.angiang.gov.vn',
 'https://congan.angiang.gov.vn/phong-chong-toi-pham-lien-quan-den-danh-bac-ca-do-bong-da-mua-world-cup-2026',
 CURDATE() - INTERVAL 1 DAY, TRUE),

('Công an phường Long Phú ứng dụng trí tuệ nhân tạo AI để tuyên truyền phòng ngừa đánh bạc',
 'Công an phường Long Phú đã đổi mới công tác tuyên truyền bằng cách ứng dụng trí tuệ nhân tạo (AI) tạo video, infographic và phim ngắn sinh động, dễ hiểu, đăng tải trên Facebook, Zalo OA và phát tại các cuộc họp dân. Qua đó giúp bà con nhận diện rõ thủ đoạn tổ chức đánh bạc, cá độ bóng đá trên không gian mạng trong mùa World Cup 2026.',
 'warning', '/media/bg-ho-tinh-tam.webp', 'congan.angiang.gov.vn',
 'https://congan.angiang.gov.vn/cong-an-phuong-long-phu-day-manh-tuyen-tuyen-phong-ngua-toi-pham-danh-bac-trong-mua-world-cup-2026-bang-ung-dung-tri-tue-nhan-tao-ai',
 CURDATE() - INTERVAL 3 DAY, TRUE),

('Cảnh giác thủ đoạn dụ dỗ cá độ trực tuyến: "chơi thử miễn phí", "cam kết lợi nhuận"',
 'Công an xã An Châu cảnh báo các đối tượng thường quảng cáo trên mạng xã hội, trang tin thể thao và hội nhóm trực tuyến với những lời mời gọi như "chơi thử miễn phí", "tỷ lệ thắng cao", "cam kết lợi nhuận", "rút tiền nhanh" để dụ người chơi nạp tiền cá cược. Bà con tuyệt đối không truy cập, đăng ký tài khoản hoặc chia sẻ các đường link, hội nhóm có dấu hiệu tổ chức cá độ trái phép.',
 'warning', '/media/bg-nui-sam.webp', 'congan.angiang.gov.vn',
 'https://congan.angiang.gov.vn/cong-an-xa-an-chau-khuyen-cao-nguoi-dan-khong-tham-gia-ca-do-bong-da-mua-world-cup-2026',
 CURDATE() - INTERVAL 7 DAY, TRUE),

-- ══════════ HƯỚNG DẪN (3 tin) ══════════

('Chiến dịch làm sạch dữ liệu, cấp căn cước và tài khoản định danh điện tử VNeID',
 'Chiến dịch rà soát, làm sạch, xây dựng dữ liệu; cấp căn cước, tài khoản định danh điện tử; Sổ sức khỏe điện tử trên VNeID được triển khai trên địa bàn tỉnh An Giang. Chiến dịch nhằm tạo điều kiện để bà con thực hiện các giao dịch, thủ tục hành chính mọi lúc, mọi nơi trên nền tảng định danh và xác thực điện tử.',
 'guide', '/media/bg-lang-noi.webp', 'congan.angiang.gov.vn',
 'https://congan.angiang.gov.vn/phat-dong-trien-khai-chien-dich-ra-soat-lam-sach-du-lieu-cap-can-cuoc-tai-khoan-dinh-danh-dien-tu',
 CURDATE() - INTERVAL 15 DAY, TRUE),

('Chỉ tiêu cụ thể của Chiến dịch: 100% công dân từ 6 tuổi được cấp thẻ Căn cước',
 'Chiến dịch triển khai từ 20/6/2026 đến 15/9/2026 với các chỉ tiêu: 100% công dân từ đủ 6 tuổi trở lên được cấp thẻ Căn cước; 95% người từ 14 tuổi trở lên có tài khoản định danh điện tử mức 2; 90% công dân có thẻ BHYT được tích hợp Sổ sức khỏe điện tử trên VNeID, hướng tới thay thế sổ khám bệnh bằng giấy.',
 'guide', '/media/bg-nui-cam.webp', 'congan.angiang.gov.vn',
 'https://congan.angiang.gov.vn/xa-son-kien-phat-dong-chien-dich-ra-soat-lam-sach-xay-dung-du-lieu-cap-can-cuoc-tai-khoan-dinh-danh-dien-tu',
 CURDATE() - INTERVAL 20 DAY, TRUE),

('Hướng dẫn tích hợp Sổ sức khỏe điện tử trên ứng dụng VNeID',
 'Công an các xã, phường phối hợp ngành Y tế hướng dẫn bà con tích hợp và sử dụng Sổ sức khỏe điện tử trên ứng dụng VNeID, từng bước hình thành hồ sơ sức khỏe điện tử, tạo thuận lợi trong khám chữa bệnh. Bà con chưa có tài khoản định danh mức 2 hãy liên hệ Công an nơi cư trú để được hỗ trợ đăng ký, kích hoạt.',
 'guide', '/media/bg-ho-tinh-tam.webp', 'congan.angiang.gov.vn',
 'https://congan.angiang.gov.vn/hoa-hung-phat-dong-chien-dich-lam-sach-du-lieu-cap-can-cuoc-va-dinh-danh-dien-tu',
 CURDATE() - INTERVAL 21 DAY, TRUE),

-- ══════════ VĂN BẢN (2 tin) ══════════

('Nghị quyết 10-NQ/TW của Bộ Chính trị về phát triển kinh tế có vốn đầu tư nước ngoài',
 'Ngày 8/6/2026, Tổng Bí thư, Chủ tịch nước Tô Lâm thay mặt Bộ Chính trị ký ban hành Nghị quyết số 10-NQ/TW về phát triển kinh tế có vốn đầu tư nước ngoài. Nghị quyết thể hiện sự thay đổi trong tư duy phát triển: chuyển từ thu hút đầu tư sang phát triển kinh tế có vốn đầu tư nước ngoài, từ coi trọng quy mô vốn sang coi trọng chất lượng, hiệu quả và giá trị gia tăng.',
 'document', '/media/bg-nui-sam.webp', 'vietnamplus.vn',
 'https://www.vietnamplus.vn/nghi-quyet-10-nqtw-the-hien-su-thay-doi-trong-tu-duy-phat-trien-post1121402.vnp',
 CURDATE() - INTERVAL 13 DAY, TRUE),

('Toàn văn Nghị quyết 10-NQ/TW: mục tiêu đến năm 2045 đóng góp 30% GDP',
 'Nghị quyết 10-NQ/TW xác định 6 quan điểm chỉ đạo và 8 chính sách quan trọng. Mục tiêu đến năm 2045, khu vực kinh tế có vốn đầu tư nước ngoài chiếm khoảng 25% tổng vốn đầu tư toàn xã hội và đóng góp khoảng 30% GDP. Nghị quyết ưu tiên thu hút đầu tư vào chip bán dẫn, trí tuệ nhân tạo, dữ liệu lớn, công nghệ sinh học và công nghiệp xanh.',
 'document', '/media/bg-lang-noi.webp', 'thuvienphapluat.vn',
 'https://thuvienphapluat.vn/phap-luat/ho-tro-phap-luat/toan-van-nghi-quyet-10nqtw-phat-trien-kinh-te-co-von-dau-tu-nuoc-ngoai-ngay-862026-ra-sao-274324.html',
 CURDATE() - INTERVAL 14 DAY, TRUE);


-- =====================================================================
-- XỬ LÝ TIN CŨ — tránh "thẻ chết" (bấm vào không đi đâu)
-- =====================================================================
-- Thẻ tin giờ BẤM CẢ THẺ để mở bài viết.
-- Tin CŨ nào không có link -> bấm vào không đi đâu -> bà con tưởng web hỏng.
-- Tin CŨ nào không có ảnh  -> hệ thống lấy ảnh NGẪU NHIÊN từ picsum.photos
--                             (có thể ra ảnh con mèo, phong cảnh... rất kỳ).
--
-- Cách xử lý: ẨN các tin cũ thiếu link (an toàn, lấy lại được bất cứ lúc nào).
-- ---------------------------------------------------------------

-- Xem trước tin nào sẽ bị ẩn
SELECT id, LEFT(title, 50) AS tieu_de,
       IF(source_url IS NULL OR source_url = '', 'THIẾU LINK', 'ok')  AS link,
       IF(image_url IS NULL OR image_url = '', 'THIẾU ẢNH', 'ok')     AS anh
FROM news
WHERE is_published = TRUE
  AND (source_url IS NULL OR source_url = '');

-- Ẩn tin cũ thiếu link (bỏ dấu -- ở đầu dòng dưới để chạy)
UPDATE news SET is_published = FALSE
WHERE (source_url IS NULL OR source_url = '');

-- Tin cũ nào CÓ link nhưng THIẾU ảnh -> gắn ảnh danh thắng cho đỡ trống
UPDATE news SET image_url = '/media/bg-nui-cam.webp'
WHERE is_published = TRUE AND (image_url IS NULL OR image_url = '');


-- =====================================================================
-- KIỂM TRA
-- =====================================================================
SELECT id, LEFT(title, 50) AS tieu_de, category, image_url IS NOT NULL AS co_anh,
       source_url IS NOT NULL AS co_link
FROM news ORDER BY id DESC LIMIT 12;

SELECT category AS nhom, COUNT(*) AS so_tin
FROM news WHERE is_published = TRUE GROUP BY category;

-- Đếm tin thiếu ảnh hoặc thiếu link (phải ra 0)
SELECT COUNT(*) AS tin_thieu_anh_hoac_link
FROM news
WHERE is_published = TRUE
  AND (image_url IS NULL OR image_url = '' OR source_url IS NULL OR source_url = '');


-- ╔════════════════════════════════════════════╗
-- ║  KIỂM TRA TỔNG — chạy xong xem các bảng này
-- ╚════════════════════════════════════════════╝

SELECT 'banned_words (phải 26)'      AS kiem_tra, COUNT(*) AS ket_qua FROM banned_words
UNION ALL SELECT 'categories (phải 4)',            COUNT(*) FROM categories
UNION ALL SELECT 'wards (phải >= 14)',             COUNT(*) FROM wards
UNION ALL SELECT 'news đang hiện (phải 12)',       COUNT(*) FROM news WHERE is_published = TRUE
UNION ALL SELECT 'cột is_anonymous (phải 1)',
  (SELECT COUNT(*) FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='submissions' AND COLUMN_NAME='is_anonymous')
UNION ALL SELECT 'cột reviewed_by (phải 1)',
  (SELECT COUNT(*) FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='submissions' AND COLUMN_NAME='reviewed_by')
UNION ALL SELECT 'bảng otp_codes (phải 1)',
  (SELECT COUNT(*) FROM information_schema.TABLES
   WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='otp_codes');


-- ############################################################################
-- ## TỆP 2/44: database/nang_cap_v6.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- =====================================================================
-- NÂNG CẤP V6 — MỨC ĐỘ KHẨN CẤP
-- Người dân tự đánh dấu ý kiến: bình thường / quan trọng / khẩn cấp
-- -> cán bộ ưu tiên xử lý việc gấp trước.
--
-- CÁCH CHẠY: HeidiSQL -> hop_thu_an_ninh_so -> Load SQL file -> F9
-- =====================================================================
USE hop_thu_an_ninh_so;

ALTER TABLE submissions
    ADD COLUMN urgency ENUM('normal','important','urgent') NOT NULL DEFAULT 'normal'
    COMMENT 'Mức khẩn cấp do người dân tự chọn';

ALTER TABLE submissions ADD INDEX idx_urgency (urgency, status);

-- Kiểm tra
SELECT COLUMN_NAME, COLUMN_TYPE, COLUMN_DEFAULT
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA='hop_thu_an_ninh_so' AND TABLE_NAME='submissions' AND COLUMN_NAME='urgency';


-- ############################################################################
-- ## TỆP 3/44: database/nang_cap_v7.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- =====================================================================
-- NÂNG CẤP V7 — THÙNG RÁC (xoá mềm, giữ 7 ngày rồi mới xoá hẳn)
--
-- VÌ SAO CẦN: cán bộ lỡ tay bấm "Tin rác" là mất luôn tin báo, không lấy
-- lại được. Có thùng rác thì trong 7 ngày vẫn khôi phục được.
-- Quá 7 ngày hệ thống tự xoá vĩnh viễn (đỡ phình database).
--
-- CÁCH CHẠY: HeidiSQL -> hop_thu_an_ninh_so -> Load SQL file -> F9
-- =====================================================================
USE hop_thu_an_ninh_so;

-- Thời điểm bị đưa vào thùng rác. NULL = không nằm trong thùng rác.
ALTER TABLE submissions
    ADD COLUMN deleted_at DATETIME NULL DEFAULT NULL
    COMMENT 'Thời điểm đưa vào thùng rác; tự xoá hẳn sau 7 ngày';

-- Ai là người đưa vào thùng rác (truy trách nhiệm)
ALTER TABLE submissions
    ADD COLUMN deleted_by INT NULL DEFAULT NULL
    COMMENT 'ID cán bộ đã đưa vào thùng rác';

ALTER TABLE submissions ADD INDEX idx_deleted_at (deleted_at);

-- View: thùng rác kèm số ngày còn lại trước khi xoá hẳn
DROP VIEW IF EXISTS vw_trash;
CREATE VIEW vw_trash AS
SELECT s.id, s.tracking_code, s.original_content, s.ai_processed_content,
       s.status, s.is_anonymous, s.created_at, s.deleted_at, s.deleted_by,
       st.full_name AS deleted_by_name,
       c.name AS category_name, c.code AS category_code,
       DATEDIFF(DATE_ADD(s.deleted_at, INTERVAL 7 DAY), NOW()) AS days_left
FROM submissions s
LEFT JOIN staff st ON st.id = s.deleted_by
LEFT JOIN categories c ON c.id = s.category_id
WHERE s.deleted_at IS NOT NULL
ORDER BY s.deleted_at DESC;

-- =====================================================================
-- SỬA LỖI: bảng status_history chưa nhận trạng thái mới
-- Triệu chứng: bấm Duyệt / Tin rác báo "Lỗi máy chủ", refresh mới thấy đã chạy.
-- Nguyên nhân: ENUM của status_history còn thiếu 'pending_review' và 'spam'
--              -> lệnh ghi lịch sử bị lỗi SAU KHI đã cập nhật trạng thái.
-- =====================================================================
ALTER TABLE status_history
    MODIFY COLUMN old_status ENUM('pending_review','received','processing','resolved','rejected','spam') NULL;

ALTER TABLE status_history
    MODIFY COLUMN new_status ENUM('pending_review','received','processing','resolved','rejected','spam') NOT NULL;


-- Kiểm tra
SELECT COLUMN_NAME, COLUMN_TYPE FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA='hop_thu_an_ninh_so' AND TABLE_NAME='status_history'
  AND COLUMN_NAME IN ('old_status','new_status');

SELECT COLUMN_NAME, COLUMN_TYPE FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA='hop_thu_an_ninh_so' AND TABLE_NAME='submissions'
  AND COLUMN_NAME IN ('deleted_at','deleted_by');

SELECT COUNT(*) AS so_tin_trong_thung_rac FROM vw_trash;


-- ############################################################################
-- ## TỆP 4/44: database/nang_cap_v8.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- =====================================================================
-- NÂNG CẤP V8 — QUYỀN XOÁ DỮ LIỆU CÁ NHÂN
--
-- CĂN CỨ: Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân
--
-- ĐẶC ĐIỂM BẢN NÀY:
--   - Chạy lại nhiều lần không báo lỗi
--   - KHÔNG ghi cứng tên database -> chạy đúng trên database đang chọn
--   - Có bước tự kiểm tra ở đầu và cuối
--
-- ⚠️ TRƯỚC KHI CHẠY, PHẢI CHỌN ĐÚNG DATABASE:
--   Trong HeidiSQL, bấm vào tên database ở cột bên TRÁI cho nó sáng lên.
--   Database đó phải là database mà BACKEND đang kết nối —
--   xem biến DB_NAME trong phần Environment trên Render.
--   Chạy nhầm database là cột được thêm vào chỗ backend không dùng tới.
-- =====================================================================

-- ---------------------------------------------------------------------
-- BƯỚC 0 — KIỂM TRA ĐANG Ở ĐÚNG DATABASE CHƯA
--          Nhìn kết quả bảng này TRƯỚC KHI đọc tiếp.
-- ---------------------------------------------------------------------
SELECT
  DATABASE() AS dang_sua_database,
  (SELECT COUNT(*) FROM information_schema.TABLES
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'submissions') AS co_bang_submissions,
  CASE
    WHEN DATABASE() IS NULL
      THEN 'CHUA CHON DATABASE - bam vao ten database o cot trai'
    WHEN (SELECT COUNT(*) FROM information_schema.TABLES
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME='submissions') = 0
      THEN 'SAI DATABASE - o day khong co bang submissions'
    ELSE 'DUNG DATABASE - chay tiep duoc'
  END AS ket_luan;


-- ---------------------------------------------------------------------
-- BƯỚC 1 — HAI CỘT ĐÁNH DẤU ĐÃ XOÁ DANH TÍNH
--
--   MySQL 8 không hỗ trợ "ADD COLUMN IF NOT EXISTS" nên phải tự kiểm tra.
--   Dùng DATABASE() thay vì ghi cứng tên -> chạy đúng ở mọi database.
-- ---------------------------------------------------------------------

-- 1.1. Cột identity_erased
SET @co_cot := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME   = 'submissions'
    AND COLUMN_NAME  = 'identity_erased'
);
SET @lenh := IF(@co_cot = 0,
  'ALTER TABLE submissions ADD COLUMN identity_erased BOOLEAN NOT NULL DEFAULT FALSE',
  'SELECT ''Cot identity_erased da co - bo qua'' AS ghi_chu'
);
PREPARE st FROM @lenh; EXECUTE st; DEALLOCATE PREPARE st;

-- 1.2. Cột identity_erased_at
SET @co_cot := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME   = 'submissions'
    AND COLUMN_NAME  = 'identity_erased_at'
);
SET @lenh := IF(@co_cot = 0,
  'ALTER TABLE submissions ADD COLUMN identity_erased_at DATETIME NULL DEFAULT NULL',
  'SELECT ''Cot identity_erased_at da co - bo qua'' AS ghi_chu'
);
PREPARE st FROM @lenh; EXECUTE st; DEALLOCATE PREPARE st;


-- ---------------------------------------------------------------------
-- BƯỚC 2 — BẢNG LƯU YÊU CẦU XOÁ
--
--   Bảng này là BẰNG CHỨNG TUÂN THỦ: chứng minh đơn vị có tiếp nhận và
--   xử lý yêu cầu của công dân theo Nghị định 13.
--
--   ⚠️ TÊN CỘT PHẢI KHỚP MÃ NGUỒN: requester_ip, handled_at, handled_by, reason
-- ---------------------------------------------------------------------

-- 2.1. Bảng tồn tại nhưng THIẾU cột requester_ip -> được tạo bằng bản SQL cũ
--      có tên cột sai. Bảng đó chắc chắn RỖNG (mọi lệnh ghi đều thất bại),
--      nên xoá đi tạo lại là an toàn.
SET @bang_sai := (
  SELECT CASE
    WHEN EXISTS (SELECT 1 FROM information_schema.TABLES
                 WHERE TABLE_SCHEMA = DATABASE()
                   AND TABLE_NAME = 'data_deletion_requests')
     AND NOT EXISTS (SELECT 1 FROM information_schema.COLUMNS
                     WHERE TABLE_SCHEMA = DATABASE()
                       AND TABLE_NAME = 'data_deletion_requests'
                       AND COLUMN_NAME = 'requester_ip')
    THEN 1 ELSE 0 END
);
SET @lenh := IF(@bang_sai = 1,
  'DROP TABLE data_deletion_requests',
  'SELECT ''Bang chua co hoac da dung - bo qua'' AS ghi_chu'
);
PREPARE st FROM @lenh; EXECUTE st; DEALLOCATE PREPARE st;

-- 2.2. Tạo bảng với ĐÚNG tên cột mà mã nguồn sử dụng
CREATE TABLE IF NOT EXISTS data_deletion_requests (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    submission_id   BIGINT UNSIGNED NOT NULL,
    tracking_code   CHAR(6) NOT NULL,

    -- pending  = dang cho (ho so chua dong)
    -- done     = da xoa danh tinh xong
    -- rejected = tu choi (hiem, phai ghi ro ly do)
    status          ENUM('pending','done','rejected') NOT NULL DEFAULT 'pending',

    requested_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    handled_at      DATETIME NULL DEFAULT NULL,
    handled_by      INT NULL DEFAULT NULL,
    reason          VARCHAR(255) NULL DEFAULT NULL,
    requester_ip    VARCHAR(45) NULL DEFAULT NULL,

    INDEX idx_submission (submission_id),
    INDEX idx_status (status, requested_at),
    INDEX idx_tracking (tracking_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ---------------------------------------------------------------------
-- BƯỚC 3 — KHUNG NHÌN: YÊU CẦU ĐANG CHỜ
-- ---------------------------------------------------------------------
DROP VIEW IF EXISTS vw_deletion_pending;
CREATE VIEW vw_deletion_pending AS
SELECT
    d.id,
    d.tracking_code,
    d.requested_at,
    DATEDIFF(NOW(), d.requested_at) AS so_ngay_cho,
    s.status        AS trang_thai_ho_so,
    c.name          AS nhom_xu_ly,
    s.deadline_at   AS han_xu_ly
FROM data_deletion_requests d
JOIN submissions s ON s.id = d.submission_id
LEFT JOIN categories c ON c.id = s.category_id
WHERE d.status = 'pending';


-- =====================================================================
-- KIỂM TRA KẾT QUẢ CUỐI — phải thấy "DAT" ở cả ba dòng
-- =====================================================================
SELECT
  DATABASE() AS database_da_sua,
  CASE WHEN (SELECT COUNT(*) FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='submissions'
               AND COLUMN_NAME='identity_erased') = 1
       THEN 'DAT' ELSE 'THIEU' END AS cot_identity_erased,
  CASE WHEN (SELECT COUNT(*) FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='submissions'
               AND COLUMN_NAME='identity_erased_at') = 1
       THEN 'DAT' ELSE 'THIEU' END AS cot_identity_erased_at,
  CASE WHEN (SELECT COUNT(*) FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='data_deletion_requests'
               AND COLUMN_NAME='requester_ip') = 1
       THEN 'DAT' ELSE 'THIEU' END AS bang_yeu_cau_xoa;


-- ############################################################################
-- ## TỆP 5/44: database/nang_cap_v9.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- =====================================================================
-- NÂNG CẤP V9 — TĂNG CƯỜNG BẢO MẬT ĐĂNG NHẬP CÁN BỘ
--
-- BA LỖ HỔNG ĐƯỢC VÁ:
--   1. Không ghi nhật ký lần đăng nhập THẤT BẠI
--      -> không phát hiện được khi đang bị tấn công dò mật khẩu
--
--   2. Không có lớp chặn theo TÀI KHOẢN
--      -> giới hạn 5 lần/15 phút chỉ tính theo IP. Kẻ tấn công có
--         100 địa chỉ IP là thử được 500 mật khẩu mà không bị chặn.
--
--      CÁCH XỬ LÝ: sai từ 3 lần trở lên thì BẮT XÁC MINH CAPTCHA.
--      KHÔNG khoá tài khoản — vì khoá sẽ tạo lỗ hổng khác nguy hiểm hơn:
--      kẻ xấu cố ý gõ sai liên tục là khoá được cán bộ thật ra khỏi hệ thống.
--      Captcha chặn được máy dò tự động mà cán bộ thật vẫn vào được ngay.
--
--   3. Không có mốc thời gian thu hồi phiên hàng loạt
--      -> khi nghi lộ mật khẩu, không có cách buộc đăng nhập lại
--
-- CHẠY: HeidiSQL -> chọn ĐÚNG database backend đang dùng -> F9
--       (xem /api/health/schema để biết database nào)
--       Chạy lại nhiều lần không báo lỗi.
-- =====================================================================

-- ---------------------------------------------------------------------
-- BƯỚC 0 — KIỂM TRA ĐÚNG DATABASE
-- ---------------------------------------------------------------------
SELECT
  DATABASE() AS dang_sua_database,
  CASE
    WHEN DATABASE() IS NULL THEN 'CHUA CHON DATABASE'
    WHEN (SELECT COUNT(*) FROM information_schema.TABLES
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME='staff') = 0
      THEN 'SAI DATABASE - khong co bang staff'
    ELSE 'DUNG DATABASE - chay tiep duoc'
  END AS ket_luan;


-- ---------------------------------------------------------------------
-- BƯỚC 1 — BA CỘT CHỐNG DÒ MẬT KHẨU
-- ---------------------------------------------------------------------

-- 1.1. Đếm số lần đăng nhập sai liên tiếp
SET @co := (SELECT COUNT(*) FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='staff'
              AND COLUMN_NAME='failed_attempts');
SET @sql := IF(@co=0,
  'ALTER TABLE staff ADD COLUMN failed_attempts INT NOT NULL DEFAULT 0',
  'SELECT ''Cot failed_attempts da co'' AS ghi_chu');
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;

-- 1.2. Khoá tới thời điểm nào (NULL = không khoá)
--      Hệ thống KHÔNG tự khoá. Cột này dành cho quản trị viên khoá THỦ CÔNG
--      khi cần (cán bộ chuyển công tác, nghi lộ tài khoản).
SET @co := (SELECT COUNT(*) FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='staff'
              AND COLUMN_NAME='locked_until');
SET @sql := IF(@co=0,
  'ALTER TABLE staff ADD COLUMN locked_until DATETIME NULL DEFAULT NULL',
  'SELECT ''Cot locked_until da co'' AS ghi_chu');
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;

-- 1.3. Mốc thu hồi phiên — mọi vé cấp TRƯỚC mốc này đều mất hiệu lực.
--      Dùng khi nghi lộ mật khẩu: cập nhật mốc là buộc đăng nhập lại,
--      không cần đổi khoá JWT của cả hệ thống.
--      Máy chủ đọc mốc từ BUG-077 (middleware/auth.js, routes/auth.js /login và
--      /refresh). Có hiệu lực trong ≤ 30 giây. Đặt bằng NOW() của kho. Mốc ở tương
--      lai chặn đăng nhập tới khi qua mốc. Cách dùng: HUONG-DAN-TRIEN-KHAI.md mục C5.
--      nang_cap_v45.sql đổi cột này sang TIMESTAMP (không phụ thuộc múi giờ phiên).
SET @co := (SELECT COUNT(*) FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='staff'
              AND COLUMN_NAME='sessions_valid_from');
SET @sql := IF(@co=0,
  'ALTER TABLE staff ADD COLUMN sessions_valid_from DATETIME NULL DEFAULT NULL',
  'SELECT ''Cot sessions_valid_from da co'' AS ghi_chu');
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;


-- ---------------------------------------------------------------------
-- BƯỚC 2 — CHO PHÉP GHI NHẬT KÝ KHI CHƯA BIẾT LÀ AI
--
--   Đăng nhập sai tên tài khoản thì không có staff_id để ghi.
--   Nới cột staff_id cho phép NULL để vẫn ghi được vết tấn công.
-- ---------------------------------------------------------------------
SET @cho_null := (SELECT IS_NULLABLE FROM information_schema.COLUMNS
                  WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='staff_activity_logs'
                    AND COLUMN_NAME='staff_id');
SET @sql := IF(@cho_null = 'NO',
  'ALTER TABLE staff_activity_logs MODIFY COLUMN staff_id INT NULL',
  'SELECT ''Cot staff_id da cho phep NULL'' AS ghi_chu');
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;

-- Thêm cột ghi tên tài khoản bị thử — biết kẻ tấn công nhắm vào ai
SET @co := (SELECT COUNT(*) FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='staff_activity_logs'
              AND COLUMN_NAME='attempted_username');
SET @sql := IF(@co=0,
  'ALTER TABLE staff_activity_logs ADD COLUMN attempted_username VARCHAR(50) NULL DEFAULT NULL',
  'SELECT ''Cot attempted_username da co'' AS ghi_chu');
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;


-- ---------------------------------------------------------------------
-- BƯỚC 3 — KHUNG NHÌN CẢNH BÁO TẤN CÔNG
--   Quản trị viên mở lên là thấy ngay IP nào đang dò mật khẩu.
-- ---------------------------------------------------------------------
DROP VIEW IF EXISTS vw_login_canh_bao;
CREATE VIEW vw_login_canh_bao AS
SELECT
    ip_address                              AS dia_chi_ip,
    COUNT(*)                                AS so_lan_that_bai,
    COUNT(DISTINCT attempted_username)      AS so_tai_khoan_bi_thu,
    MIN(created_at)                         AS lan_dau,
    MAX(created_at)                         AS lan_cuoi
FROM staff_activity_logs
WHERE action = 'login_failed'
  AND created_at > NOW() - INTERVAL 24 HOUR
GROUP BY ip_address
HAVING COUNT(*) >= 5;


-- =====================================================================
-- KIỂM TRA KẾT QUẢ — phải thấy DAT ở cả bốn cột
-- =====================================================================
SELECT
  DATABASE() AS database_da_sua,
  CASE WHEN (SELECT COUNT(*) FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='staff'
               AND COLUMN_NAME='failed_attempts')=1 THEN 'DAT' ELSE 'THIEU' END AS dem_lan_sai,
  CASE WHEN (SELECT COUNT(*) FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='staff'
               AND COLUMN_NAME='locked_until')=1 THEN 'DAT' ELSE 'THIEU' END AS khoa_tam_thoi,
  CASE WHEN (SELECT COUNT(*) FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='staff'
               AND COLUMN_NAME='sessions_valid_from')=1 THEN 'DAT' ELSE 'THIEU' END AS thu_hoi_phien,
  CASE WHEN (SELECT COUNT(*) FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='staff_activity_logs'
               AND COLUMN_NAME='attempted_username')=1 THEN 'DAT' ELSE 'THIEU' END AS ghi_ten_bi_thu;

SELECT 'HOAN TAT - thay du DAT o tren la thanh cong' AS ket_luan;


-- ############################################################################
-- ## TỆP 6/44: database/nang_cap_v10.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- =====================================================================
-- NÂNG CẤP V10 — MÃ QR ĐỊNH VỊ (dán tại hiện trường / quầy tiếp dân)
--
-- VÌ SAO CẦN: khâu yếu nhất của tin báo hiện nay là ĐỊA ĐIỂM. Bà con mô tả
-- "gần nhà ông A", "chỗ cây me đầu ấp" — cán bộ đọc xong vẫn không biết
-- thuộc địa bàn nào, phải gọi lại hỏi, mà tin ẩn danh thì không gọi được.
--
-- CÁCH XỬ LÝ: in mã QR dán sẵn tại từng điểm (đầu ấp, chợ, quầy tiếp dân).
-- Bà con quét mã -> mở thẳng form gửi ý kiến kèm ?diem=MÃ -> hệ thống tự
-- điền địa bàn. Không phải gõ, không nhớ sai, không cần hỏi lại.
--
-- MÃ LÀ CÔNG KHAI, in trên giấy dán nơi công cộng, nên đường dẫn tra mã
-- (GET /api/submissions/qr-points/:code) KHÔNG yêu cầu đăng nhập.
-- Mã chỉ dùng để GỢI Ý địa bàn — không cấp thêm quyền gì cho người quét.
--
-- CHẠY: HeidiSQL -> chọn ĐÚNG database backend đang dùng -> F9
--       (xem /api/health/schema để biết database nào)
--       Chạy lại nhiều lần không báo lỗi.
--
-- YÊU CẦU TRƯỚC: đã chạy nang_cap_v2.sql (tạo bảng wards).
-- =====================================================================

-- ---------------------------------------------------------------------
-- BƯỚC 0 — KIỂM TRA ĐÚNG DATABASE
-- ---------------------------------------------------------------------
SELECT
  DATABASE() AS dang_sua_database,
  CASE
    WHEN DATABASE() IS NULL THEN 'CHUA CHON DATABASE'
    WHEN (SELECT COUNT(*) FROM information_schema.TABLES
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME='staff') = 0
      THEN 'SAI DATABASE - khong co bang staff'
    WHEN (SELECT COUNT(*) FROM information_schema.TABLES
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME='wards') = 0
      THEN 'THIEU BANG wards - hay chay nang_cap_v2.sql truoc'
    ELSE 'DUNG DATABASE - chay tiep duoc'
  END AS ket_luan;


-- ---------------------------------------------------------------------
-- BƯỚC 1 — BẢNG ĐIỂM QR
--
--   code: 8 ký tự do máy chủ sinh ngẫu nhiên (generateTrackingCode(8)),
--         dùng chung bộ ký tự đã bỏ các chữ dễ đọc nhầm (0/O, 1/I).
--         Backend so khớp sau khi .toUpperCase() nên đối chiếu không phân
--         biệt hoa thường — collation utf8mb4_unicode_ci cũng vậy.
--
--   is_active: gỡ tấm dán ngoài hiện trường thì TẮT ở đây, đừng xoá.
--         Xoá hẳn sẽ làm các tin báo cũ mất dấu vết nguồn gốc.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS qr_points (
    id INT PRIMARY KEY AUTO_INCREMENT,
    code VARCHAR(8) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    ward_id INT NOT NULL,
    note VARCHAR(255) NULL DEFAULT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by INT NULL DEFAULT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ward_id) REFERENCES wards(id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES staff(id) ON DELETE SET NULL,
    INDEX idx_code_active (code, is_active),
    INDEX idx_ward (ward_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- =====================================================================
-- KIỂM TRA KẾT QUẢ — phải thấy DAT ở cả hai cột
-- =====================================================================
SELECT
  DATABASE() AS database_da_sua,
  CASE WHEN (SELECT COUNT(*) FROM information_schema.TABLES
             WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='qr_points')=1
       THEN 'DAT' ELSE 'THIEU' END AS bang_qr_points,
  CASE WHEN (SELECT COUNT(*) FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='qr_points'
               AND COLUMN_NAME='code')=1
       THEN 'DAT' ELSE 'THIEU' END AS cot_code;

SELECT 'HOAN TAT - vao /quan-tri/ma-qr de tao diem QR dau tien' AS ket_luan;


-- ############################################################################
-- ## TỆP 7/44: database/nang_cap_v11.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- =====================================================================
-- NÂNG CẤP V11 — GỘP SỰ KIỆN TRÙNG LẶP
--                "nhiều người cùng báo 1 vụ việc"
--
-- VÌ SAO CẦN: một vụ cháy, một vụ đánh nhau ngoài chợ có thể có 5-7 người
-- cùng báo trong vòng nửa tiếng. Hiện mỗi tin thành một hồ sơ riêng, cán bộ
-- mở ra 7 lần, phân công 7 lần, trả lời 7 lần cho CÙNG một việc.
--
-- CÁCH XỬ LÝ: lúc nhận tin, hệ thống so với các tin CÙNG địa bàn + CÙNG
-- nhóm xử lý trong 30 phút gần nhất. Giống nhau đủ mức thì nối vào cùng một
-- "nhóm sự kiện". Cán bộ thấy 1 dòng "7 người cùng báo" thay vì 7 hồ sơ rời.
--
-- ⚠️ KHÔNG XOÁ, KHÔNG GỘP DỮ LIỆU. Mỗi tin báo vẫn là một hồ sơ độc lập,
--    giữ nguyên mã tra cứu và danh tính riêng — bà con nào tra mã của mình
--    vẫn thấy đúng tiến độ của mình. Nhóm sự kiện chỉ là một lớp NHÌN
--    chồng lên trên, bỏ đi lúc nào cũng được mà không mất gì.
--
-- Cách chấm điểm giống nhau: xem timSuKienTrung() trong
-- server/src/lib/duplicate.js — quy tắc tự đặt, giải thích được,
-- KHÔNG gọi AI ngoài.
--
-- CHẠY: HeidiSQL -> chọn ĐÚNG database backend đang dùng -> F9
--       (xem /api/health/schema để biết database nào)
--       Chạy lại nhiều lần không báo lỗi.
--
-- YÊU CẦU TRƯỚC: đã chạy nang_cap_v2.sql (wards) và nang_cap_v7.sql (deleted_at).
-- =====================================================================

-- ---------------------------------------------------------------------
-- BƯỚC 0 — KIỂM TRA ĐÚNG DATABASE
-- ---------------------------------------------------------------------
SELECT
  DATABASE() AS dang_sua_database,
  CASE
    WHEN DATABASE() IS NULL THEN 'CHUA CHON DATABASE'
    WHEN (SELECT COUNT(*) FROM information_schema.TABLES
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME='submissions') = 0
      THEN 'SAI DATABASE - khong co bang submissions'
    WHEN (SELECT COUNT(*) FROM information_schema.TABLES
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME='wards') = 0
      THEN 'THIEU BANG wards - hay chay nang_cap_v2.sql truoc'
    WHEN (SELECT COUNT(*) FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME='submissions'
            AND COLUMN_NAME='deleted_at') = 0
      THEN 'THIEU COT deleted_at - hay chay nang_cap_v7.sql truoc'
    ELSE 'DUNG DATABASE - chay tiep duoc'
  END AS ket_luan;


-- ---------------------------------------------------------------------
-- BƯỚC 1 — BẢNG NHÓM SỰ KIỆN
--
--   submission_count: đếm sẵn thay vì COUNT(*) mỗi lần đọc. Dashboard tải
--         danh sách này ở mỗi lần mở, đếm lại là quét cả bảng submissions.
--
--   first_submission_id: tin ĐẦU TIÊN của nhóm — dùng lấy đoạn trích hiển thị.
--         ON DELETE SET NULL: xoá vĩnh viễn tin đó thì nhóm vẫn còn, chỉ mất
--         đoạn trích. Nhóm chết theo một tin bị xoá là mất dấu cả vụ việc.
--
--   acknowledged: cán bộ đã xem nhóm này chưa. Có tin mới nối vào thì
--         backend đặt lại FALSE để nhóm nổi lên dashboard lần nữa.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS incident_groups (
    id INT PRIMARY KEY AUTO_INCREMENT,
    ward_id INT NULL DEFAULT NULL,
    category_id INT NULL DEFAULT NULL,
    first_submission_id BIGINT NULL DEFAULT NULL,
    submission_count INT NOT NULL DEFAULT 1,
    first_reported_at DATETIME NULL DEFAULT NULL,
    last_reported_at DATETIME NULL DEFAULT NULL,
    acknowledged BOOLEAN NOT NULL DEFAULT FALSE,
    acknowledged_by INT NULL DEFAULT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ward_id) REFERENCES wards(id) ON DELETE SET NULL,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
    FOREIGN KEY (first_submission_id) REFERENCES submissions(id) ON DELETE SET NULL,
    FOREIGN KEY (acknowledged_by) REFERENCES staff(id) ON DELETE SET NULL,
    INDEX idx_chua_xem (acknowledged, submission_count, last_reported_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ---------------------------------------------------------------------
-- BƯỚC 2 — NỐI submissions VÀO NHÓM
--
--   ON DELETE SET NULL: xoá một nhóm KHÔNG được kéo theo tin báo của dân.
--   Nhóm chỉ là lớp nhìn; mất nhóm thì các tin quay lại đứng riêng lẻ,
--   không mất mát gì.
-- ---------------------------------------------------------------------
SET @co := (SELECT COUNT(*) FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='submissions'
              AND COLUMN_NAME='incident_group_id');
SET @sql := IF(@co=0,
  'ALTER TABLE submissions ADD COLUMN incident_group_id INT NULL DEFAULT NULL',
  'SELECT ''Cot incident_group_id da co'' AS ghi_chu');
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;

-- Chỉ mục cho truy vấn "lấy toàn bộ thành viên của nhóm"
SET @co := (SELECT COUNT(*) FROM information_schema.STATISTICS
            WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='submissions'
              AND INDEX_NAME='idx_incident_group');
SET @sql := IF(@co=0,
  'ALTER TABLE submissions ADD INDEX idx_incident_group (incident_group_id, created_at)',
  'SELECT ''Chi muc idx_incident_group da co'' AS ghi_chu');
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;

-- Khoá ngoại — thêm riêng vì cột có thể đã tồn tại từ lần chạy trước
SET @co := (SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
            WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='submissions'
              AND CONSTRAINT_NAME='fk_submissions_incident_group');
SET @sql := IF(@co=0,
  'ALTER TABLE submissions ADD CONSTRAINT fk_submissions_incident_group
     FOREIGN KEY (incident_group_id) REFERENCES incident_groups(id) ON DELETE SET NULL',
  'SELECT ''Khoa ngoai fk_submissions_incident_group da co'' AS ghi_chu');
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;


-- ---------------------------------------------------------------------
-- BƯỚC 3 — CHỈ MỤC CHO KHÂU TÌM TIN CÙNG VỤ
--
--   timSuKienTrung() chạy ở MỖI lần bà con gửi ý kiến, lọc theo
--   (ward_id, category_id, created_at trong 30 phút). Không có chỉ mục này
--   thì mỗi tin báo mới là một lần quét toàn bảng — càng dùng lâu càng chậm,
--   và chậm ở đúng chỗ người dân đang chờ màn hình xác nhận.
-- ---------------------------------------------------------------------
SET @co := (SELECT COUNT(*) FROM information_schema.STATISTICS
            WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='submissions'
              AND INDEX_NAME='idx_ward_cat_time');
SET @sql := IF(@co=0,
  'ALTER TABLE submissions ADD INDEX idx_ward_cat_time (ward_id, category_id, created_at)',
  'SELECT ''Chi muc idx_ward_cat_time da co'' AS ghi_chu');
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;


-- =====================================================================
-- KIỂM TRA KẾT QUẢ — phải thấy DAT ở cả ba cột
-- =====================================================================
SELECT
  DATABASE() AS database_da_sua,
  CASE WHEN (SELECT COUNT(*) FROM information_schema.TABLES
             WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='incident_groups')=1
       THEN 'DAT' ELSE 'THIEU' END AS bang_incident_groups,
  CASE WHEN (SELECT COUNT(*) FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='submissions'
               AND COLUMN_NAME='incident_group_id')=1
       THEN 'DAT' ELSE 'THIEU' END AS cot_incident_group_id,
  CASE WHEN (SELECT COUNT(*) FROM information_schema.STATISTICS
             WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='submissions'
               AND INDEX_NAME='idx_ward_cat_time')>0
       THEN 'DAT' ELSE 'THIEU' END AS chi_muc_tim_trung;

SELECT 'HOAN TAT - nhom su kien se tu hien tren dashboard khi co tin trung' AS ket_luan;


-- ############################################################################
-- ## TỆP 8/44: database/nang_cap_v12.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP v12 — CHAT ẨN DANH 2 CHIỀU + CHẶN SPAM THEO THIẾT BỊ
-- ============================================================================
--
-- CÁCH DÙNG:
--   1. Mở HeidiSQL, BẤM CHỌN database ở cây bên trái cho nó sáng lên
--   2. Mở tab Query, dán TOÀN BỘ file này, bấm F9
--   3. Khởi động lại máy chủ trên Render
--
-- File này chạy lại nhiều lần vẫn an toàn (dùng IF NOT EXISTS và kiểm tra
-- cột trước khi thêm).
-- ============================================================================


-- ============================================================================
-- PHẦN 1 — CHAT ẨN DANH HAI CHIỀU
-- ============================================================================
--
-- VÌ SAO CẦN:
-- Bà con gửi tố giác ẩn danh xong là hết đường liên lạc. Cán bộ đọc thấy
-- thiếu thông tin — "đối tượng mặc áo màu gì", "khoảng mấy giờ" — nhưng không
-- hỏi lại được vì không có số điện thoại. Đơn đành xếp lại.
--
-- Kênh chat này giải bài toán đó mà KHÔNG phá vỡ tính ẩn danh: bảng chat chỉ
-- lưu nội dung tin nhắn và bên gửi là ai (cán bộ hay người dân). Không lưu
-- tên, số điện thoại, email hay địa chỉ IP.
-- ============================================================================

CREATE TABLE IF NOT EXISTS report_messages (
  id            BIGINT NOT NULL AUTO_INCREMENT,

  -- ⚠️ PHẢI ĐÚNG KIỂU submissions.id là BIGINT (KHÔNG unsigned).
  -- Khai BIGINT UNSIGNED sẽ báo lỗi 3780 "Referencing column and referenced
  -- column are incompatible" — MySQL đòi hai bên khoá ngoại khớp kiểu tuyệt đối,
  -- kể cả khác nhau ở chỗ có dấu hay không.
  submission_id BIGINT NOT NULL,

  -- 'staff'    = cán bộ hỏi thêm
  -- 'reporter' = người dân trả lời
  sender_type   ENUM('staff','reporter') NOT NULL,

  -- Chỉ điền khi sender_type = 'staff'. Người dân KHÔNG có định danh nào ở đây.
  staff_id      INT NULL,

  message       TEXT NOT NULL,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

  -- Đánh dấu bên kia đã đọc chưa, để hiện chấm đỏ báo tin mới
  read_by_staff    TINYINT(1) NOT NULL DEFAULT 0,
  read_by_reporter TINYINT(1) NOT NULL DEFAULT 0,

  PRIMARY KEY (id),
  KEY idx_submission (submission_id, created_at),
  KEY idx_chua_doc (submission_id, read_by_staff),
  CONSTRAINT fk_msg_submission FOREIGN KEY (submission_id)
    REFERENCES submissions (id) ON DELETE CASCADE,
  CONSTRAINT fk_msg_staff FOREIGN KEY (staff_id)
    REFERENCES staff (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ---------------------------------------------------------------------------
-- MÃ PIN ĐỂ VÀO PHÒNG CHAT
--
-- VÌ SAO CẦN THÊM PIN, MÃ TRA CỨU CHƯA ĐỦ:
-- Mã tra cứu chỉ 6 ký tự và dùng để XEM tiến độ — lộ ra cũng chỉ biết đơn
-- đang ở bước nào. Nhưng phòng chat thì khác: trong đó có câu hỏi nghiệp vụ
-- của cán bộ ("đối tượng có mấy người", "xe biển số gì"), lộ ra là lộ hướng
-- điều tra, và kẻ bị tố giác có thể mạo danh người báo tin để đánh lạc hướng.
--
-- Nên vào phòng chat phải có THÊM mã PIN 6 số, cấp một lần lúc gửi đơn.
-- Database chỉ lưu bản BĂM bcrypt — kể cả quản trị viên cũng không đọc được
-- PIN gốc, đúng nguyên tắc đã áp dụng cho mật khẩu cán bộ.
-- ---------------------------------------------------------------------------

SET @sql = (
  SELECT IF(
    COUNT(*) = 0,
    'ALTER TABLE submissions ADD COLUMN chat_pin_hash VARCHAR(255) NULL COMMENT ''Băm bcrypt của mã PIN vào phòng chat''',
    'SELECT ''cột chat_pin_hash đã có, bỏ qua'''
  )
  FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'submissions'
    AND column_name = 'chat_pin_hash'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;


-- ============================================================================
-- PHẦN 2 — CHẶN SPAM THEO THIẾT BỊ (kèm xử lý CGNAT)
-- ============================================================================
--
-- VÌ SAO KHÔNG CHẶN THEO IP:
-- Nhà mạng di động Việt Nam dùng CGNAT — hàng trăm, có khi hàng nghìn thuê
-- bao cùng ra Internet bằng MỘT địa chỉ IP công cộng. Khoá IP nghĩa là khoá
-- oan cả vùng thuê bao. Bà con ở quê phần lớn vào bằng 4G, đúng nhóm bị chặn
-- oan nhiều nhất, mà cũng đúng nhóm cần kênh tố giác nhất.
--
-- Nên khoá theo MÃ THIẾT BỊ do trình duyệt tự sinh và lưu trong máy.
-- IP chỉ dùng làm lớp dự phòng khi kẻ phá hoại liên tục xoá bộ nhớ trình
-- duyệt để đổi mã thiết bị.
-- ============================================================================

CREATE TABLE IF NOT EXISTS blacklists (
  id          INT NOT NULL AUTO_INCREMENT,

  -- Giá trị bị khoá: mã thiết bị (UUID) hoặc địa chỉ IP
  identifier  VARCHAR(64) NOT NULL,
  kind        ENUM('device','ip') NOT NULL,

  reason      VARCHAR(255) NULL,
  created_by  INT NULL,                    -- cán bộ nào khoá; NULL = hệ thống tự khoá
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at  DATETIME NOT NULL,           -- khoá CÓ HẠN, không khoá vĩnh viễn

  PRIMARY KEY (id),
  UNIQUE KEY uq_dinh_danh (identifier, kind),
  KEY idx_con_hieu_luc (kind, identifier, expires_at),
  CONSTRAINT fk_bl_staff FOREIGN KEY (created_by)
    REFERENCES staff (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ⚠️ KHOÁ LUÔN CÓ HẠN, KHÔNG VĨNH VIỄN.
-- Mã thiết bị có thể đổi chủ: bà con dùng máy ở tiệm net, hoặc mượn điện
-- thoại người thân. Khoá vĩnh viễn là chặn oan người vô can về sau.


-- ---------------------------------------------------------------------------
-- HAI CỘT MỚI TRONG submissions
-- ---------------------------------------------------------------------------

-- device_id: mã thiết bị gửi đơn, để truy vết và khoá đúng máy phá hoại
SET @sql = (
  SELECT IF(
    COUNT(*) = 0,
    'ALTER TABLE submissions ADD COLUMN device_id VARCHAR(64) NULL COMMENT ''Mã thiết bị do trình duyệt sinh, dùng chặn spam''',
    'SELECT ''cột device_id đã có, bỏ qua'''
  )
  FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'submissions' AND column_name = 'device_id'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- is_spam: đánh dấu đơn bị chặn ngầm.
--
-- VÌ SAO CẦN CỘT RIÊNG, DÙNG status = 'spam' CHƯA ĐỦ:
-- Cột này phục vụ CHẶN NGẦM (shadow ban). Kẻ phá hoại vẫn thấy màn hình báo
-- "Gửi thành công" như thường, nên không biết mình bị chặn mà đổi cách phá.
-- Còn cán bộ thì không bị làm phiền vì đơn không vào hàng chờ.
-- Tách riêng khỏi status để phân biệt: status='spam' là cán bộ ĐÁNH GIÁ sau
-- khi đọc, còn is_spam=1 là hệ thống TỰ chặn ngay từ đầu.
SET @sql = (
  SELECT IF(
    COUNT(*) = 0,
    'ALTER TABLE submissions ADD COLUMN is_spam TINYINT(1) NOT NULL DEFAULT 0 COMMENT ''1 = bị chặn ngầm, không hiện cho cán bộ''',
    'SELECT ''cột is_spam đã có, bỏ qua'''
  )
  FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'submissions' AND column_name = 'is_spam'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Chỉ mục cho luật dự phòng theo IP (đếm đơn rác cùng IP trong 1 giờ)
SET @sql = (
  SELECT IF(
    COUNT(*) = 0,
    'ALTER TABLE submissions ADD INDEX idx_spam_ip (ip_address, is_spam, created_at)',
    'SELECT ''chỉ mục idx_spam_ip đã có, bỏ qua'''
  )
  FROM information_schema.statistics
  WHERE table_schema = DATABASE() AND table_name = 'submissions' AND index_name = 'idx_spam_ip'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;


-- ============================================================================
-- VIEW HỖ TRỢ
-- ============================================================================

-- Danh sách khoá còn hiệu lực — cán bộ xem và gỡ khoá khi cần
CREATE OR REPLACE VIEW vw_blacklist_active AS
SELECT b.id, b.identifier, b.kind, b.reason, b.created_at, b.expires_at,
       st.full_name AS nguoi_khoa,
       TIMESTAMPDIFF(MINUTE, NOW(), b.expires_at) AS con_lai_phut
FROM blacklists b
LEFT JOIN staff st ON st.id = b.created_by
WHERE b.expires_at > NOW()
ORDER BY b.created_at DESC;

-- Hồ sơ có tin nhắn chưa đọc — để hiện chấm đỏ trên danh sách của cán bộ
CREATE OR REPLACE VIEW vw_chat_chua_doc AS
SELECT m.submission_id,
       COUNT(*) AS so_tin_chua_doc,
       MAX(m.created_at) AS tin_moi_nhat
FROM report_messages m
WHERE m.sender_type = 'reporter' AND m.read_by_staff = 0
GROUP BY m.submission_id;


-- ============================================================================
-- KIỂM TRA SAU KHI CHẠY
-- ============================================================================

SELECT
  (SELECT COUNT(*) FROM information_schema.tables
     WHERE table_schema = DATABASE() AND table_name = 'report_messages')   AS bang_chat,
  (SELECT COUNT(*) FROM information_schema.tables
     WHERE table_schema = DATABASE() AND table_name = 'blacklists')        AS bang_khoa,
  (SELECT COUNT(*) FROM information_schema.columns
     WHERE table_schema = DATABASE() AND table_name = 'submissions'
       AND column_name IN ('chat_pin_hash','device_id','is_spam'))         AS cot_moi,
  (SELECT COUNT(*) FROM information_schema.views
     WHERE table_schema = DATABASE()
       AND table_name IN ('vw_blacklist_active','vw_chat_chua_doc'))       AS view_moi;

-- Mong đợi:  bang_chat = 1 · bang_khoa = 1 · cot_moi = 3 · view_moi = 2


-- ############################################################################
-- ## TỆP 9/44: database/nang_cap_v13.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP v13 — CHỌN TIN NỔI BẬT BẰNG SQL
-- ============================================================================
--
-- CÁCH DÙNG: HeidiSQL -> bấm chọn database -> dán file này -> F9
-- Không cần đẩy mã nguồn, không cần khởi động lại máy chủ.
--
-- VÌ SAO CẦN:
-- Trước đây tin nổi bật LUÔN là bài mới nhất — hệ thống tự lấy bài đầu danh
-- sách. Đơn vị muốn đẩy một bài quan trọng lên đầu (ví dụ cảnh báo lừa đảo
-- đang rộ) thì không có cách nào ngoài sửa mã nguồn rồi dựng lại web.
--
-- Nay chỉ cần một câu lệnh SQL. Đúng tinh thần các phần khác của hệ thống:
-- việc thuộc về NỘI DUNG thì cán bộ tự làm được, không phải gọi lập trình viên.
-- ============================================================================

SET @sql = (
  SELECT IF(
    COUNT(*) = 0,
    'ALTER TABLE news ADD COLUMN is_featured TINYINT(1) NOT NULL DEFAULT 0 COMMENT ''1 = tin nổi bật, hiện to ở đầu trang''',
    'SELECT ''cột is_featured đã có, bỏ qua'''
  )
  FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'news' AND column_name = 'is_featured'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Chỉ mục cho việc sắp xếp (tin nổi bật lên đầu, rồi tới bài mới nhất)
SET @sql = (
  SELECT IF(
    COUNT(*) = 0,
    'ALTER TABLE news ADD INDEX idx_noi_bat (is_featured, published_at)',
    'SELECT ''chỉ mục idx_noi_bat đã có, bỏ qua'''
  )
  FROM information_schema.statistics
  WHERE table_schema = DATABASE() AND table_name = 'news' AND index_name = 'idx_noi_bat'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;


-- ============================================================================
-- CÁCH ĐỔI TIN NỔI BẬT — DÙNG HÀNG NGÀY
-- ============================================================================
--
-- BƯỚC 1: xem danh sách để lấy id bài muốn đẩy lên
--
--     SELECT id, LEFT(title, 60) AS tieu_de, category, published_at, is_featured
--       FROM news
--      WHERE is_published = TRUE
--      ORDER BY published_at DESC
--      LIMIT 20;
--
-- BƯỚC 2: đặt bài đó làm tin nổi bật (thay 12 bằng id thật)
--
--     UPDATE news SET is_featured = 0;          -- bỏ tin nổi bật cũ
--     UPDATE news SET is_featured = 1 WHERE id = 12;
--
--     ⚠️ PHẢI chạy CẢ HAI dòng, theo đúng thứ tự. Bỏ dòng đầu thì có hai tin
--        cùng đánh dấu nổi bật, hệ thống lấy bài mới hơn — không như ý.
--
-- BƯỚC 3: mở lại trang Tin tức, bài đó đã nằm ở khối lớn trên cùng.
--         Không cần khởi động lại máy chủ.
--
-- ĐỂ QUAY VỀ TỰ ĐỘNG (lấy bài mới nhất làm tin nổi bật):
--
--     UPDATE news SET is_featured = 0;
--
-- ============================================================================

-- Kiểm tra sau khi chạy
SELECT
  (SELECT COUNT(*) FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'news'
      AND column_name = 'is_featured')                      AS cot_moi,
  (SELECT COUNT(*) FROM news WHERE is_featured = 1)         AS dang_noi_bat;
-- Mong đợi: cot_moi = 1 · dang_noi_bat = 0 (chưa chọn bài nào)


-- ############################################################################
-- ## TỆP 10/44: database/nang_cap_v14.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP V14 — PHÂN LOẠI CẤP ĐỘ BẢO MẬT CHO Ý KIẾN
-- ============================================================================
--
-- Vì sao cần: không phải tin nào cũng nhạy cảm như nhau. Một phản ánh về ổ gà
-- ngoài đường khác hẳn một tố giác đường dây ma tuý có tên người trong cuộc.
-- Với dữ liệu của cơ quan công an, cần đánh dấu tin nhạy cảm để hạn chế người
-- xem chặt hơn và ghi nhật ký kỹ hơn — đây là bước đầu của "quản lý theo cấp
-- độ mật" mà quy định nhà nước yêu cầu.
--
-- Ba mức, đặt tên theo cách hành chính quen thuộc:
--   thuong        — tin thường, mọi cán bộ đều xem
--   can_bao_ve    — cần bảo vệ, chỉ người được giao + lãnh đạo (admin/manager)
--   mat           — mật, chỉ Trưởng (admin) và người Trưởng giao. Phó trưởng
--                   (manager) KHÔNG xem, trừ khi được Trưởng giao — cố ý hẹp hơn
--                   "chỉ lãnh đạo": ở cấp xã, tố giác có thể nhắm vào chính Phó
--
-- Mặc định 'thuong' để tin cũ và tin mới không khai báo vẫn chạy bình thường.
-- Việc siết quyền xem theo cấp độ làm ở tầng ứng dụng: MỘT hàm dùng chung ở
-- server/src/lib/pham-vi-ho-so.js (BUG-009, ADR-002 §3). Hồ sơ đã Mật trước khi
-- có hàm đó: chạy nang_cap_v24.sql để gỡ phân công cũ.
-- ============================================================================

ALTER TABLE submissions
  ADD COLUMN security_level ENUM('thuong', 'can_bao_ve', 'mat')
  NOT NULL DEFAULT 'thuong'
  COMMENT 'Cấp độ bảo mật: thuong/can_bao_ve/mat'
  AFTER urgency;

-- Đánh chỉ mục để lọc theo cấp độ nhanh (danh sách lọc "chỉ tin mật").
CREATE INDEX idx_submissions_security_level ON submissions (security_level);


-- ############################################################################
-- ## TỆP 11/44: database/nang_cap_v15.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP V15 — ĐẾM LƯỢT XEM TIN
-- ============================================================================
--
-- Vì sao cần: để biết bà con quan tâm tin nào, và làm khu "Bà con đang quan
-- tâm" — tin nhiều người đọc thì càng nhiều người đọc, tạo hiệu ứng lan truyền
-- có lợi cho tuyên truyền.
--
-- GHI CHÚ: cơ chế GHIM TIN đã có sẵn từ nang_cap_v13.sql qua cột `is_featured`
-- (máy chủ đã sắp xếp tin nổi bật lên đầu). Không thêm cột ghim mới nữa để
-- tránh hai cột cùng chức năng gây rối. Muốn ghim tin nào thì dùng
-- `database/doi_tin_noi_bat.sql`.
-- ============================================================================

ALTER TABLE news
  ADD COLUMN view_count INT NOT NULL DEFAULT 0
  COMMENT 'Số lượt xem, phục vụ khu Bà con đang quan tâm'
  AFTER is_published;

CREATE INDEX idx_news_views ON news (view_count);


-- ############################################################################
-- ## TỆP 12/44: database/nang_cap_v16.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP V16 — TOẠ ĐỘ VỊ TRÍ VỤ VIỆC
-- ============================================================================

-- ---------------------------------------------------------------------------
-- BƯỚC 0 — CHỌN ĐÚNG CƠ SỞ DỮ LIỆU
-- ---------------------------------------------------------------------------
--
-- ⚠️ KHÔNG CÓ DÒNG NÀY THÌ BÁO LỖI "No database selected".
--
-- HeidiSQL không tự biết chạy vào cơ sở dữ liệu nào, nên phải nói rõ. Cách
-- khác: bấm đúp vào tên cơ sở dữ liệu ở khung bên trái cho tên đậm lên, rồi
-- mới bấm F9.
--
-- Tên cơ sở dữ liệu của đơn vị khác thì sửa dòng dưới cho khớp (xem biến
-- DB_NAME trong tệp server/.env).
USE hop_thu_an_ninh_so;

--
-- Vì sao cần: bà con mô tả địa điểm bằng lời thường không đủ rõ ("gần cây xăng",
-- "đầu ấp"), cán bộ xuống hiện trường phải dò hỏi. Nút gửi vị trí cho phép bà
-- con chia sẻ toạ độ chính xác nơi xảy ra vụ việc.
--
-- ⚠️ TOẠ ĐỘ NÀY LÀ TỰ NGUYỆN. Người dân phải chủ động bấm nút và cho phép trình
--    duyệt lấy vị trí. Không bấm thì hai cột này để trống, ý kiến vẫn gửi bình
--    thường. Hệ thống KHÔNG tự lấy vị trí lén.
--
-- ⚠️ ĐÂY LÀ VỊ TRÍ VỤ VIỆC, KHÔNG PHẢI VỊ TRÍ NGƯỜI BÁO. Bà con nên bấm nút khi
--    đang ĐỨNG TẠI nơi xảy ra sự việc. Giao diện có nhắc điều này.
--
-- Kiểu DECIMAL(10,7) đủ độ chính xác khoảng 1cm — thừa cho nhu cầu, nhưng dùng
-- DECIMAL thay vì FLOAT để không sai số khi tính toán về sau.
-- ============================================================================

ALTER TABLE submissions
  ADD COLUMN incident_lat DECIMAL(10, 7) NULL
  COMMENT 'Vĩ độ nơi xảy ra vụ việc, do người dân tự nguyện gửi'
  AFTER ward_id;

ALTER TABLE submissions
  ADD COLUMN incident_lng DECIMAL(10, 7) NULL
  COMMENT 'Kinh độ nơi xảy ra vụ việc, do người dân tự nguyện gửi'
  AFTER incident_lat;

-- Chỉ mục để lọc nhanh những tin CÓ toạ độ khi vẽ bản đồ điểm nóng.
CREATE INDEX idx_submissions_toa_do ON submissions (incident_lat, incident_lng);


-- ############################################################################
-- ## TỆP 13/44: database/nang_cap_v17.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP V17 — KHIẾU NẠI MỞ KHOÁ
-- ============================================================================

-- ---------------------------------------------------------------------------
-- BƯỚC 0 — CHỌN ĐÚNG CƠ SỞ DỮ LIỆU
-- ---------------------------------------------------------------------------
--
-- ⚠️ KHÔNG CÓ DÒNG NÀY THÌ BÁO LỖI "No database selected".
--
-- HeidiSQL không tự biết chạy vào cơ sở dữ liệu nào, nên phải nói rõ. Cách
-- khác: bấm đúp vào tên cơ sở dữ liệu ở khung bên trái cho tên đậm lên, rồi
-- mới bấm F9.
--
-- Tên cơ sở dữ liệu của đơn vị khác thì sửa dòng dưới cho khớp (xem biến
-- DB_NAME trong tệp server/.env).
USE hop_thu_an_ninh_so;

--
-- Vì sao cần: hệ thống tự khoá thiết bị hoặc địa chỉ mạng khi phát hiện gửi tin
-- rác. Nhưng máy có thể khoá NHẦM — bà con dùng chung máy ở tiệm net, dùng
-- chung địa chỉ mạng do nhà mạng cấp phát (rất phổ biến với mạng di động Việt
-- Nam, nhiều thuê bao chung một địa chỉ), hoặc một người phá còn cả xóm chịu.
--
-- Không có đường khiếu nại thì người bị khoá oan mất hẳn kênh báo tin cho công
-- an mà không hiểu vì sao, cũng không biết kêu ai. Bảng này mở đường đó.
--
-- ⚠️ GIỚI HẠN 2 LẦN cho mỗi thiết bị/địa chỉ bị khoá. Không giới hạn thì chính
--    kẻ phá lại dùng khiếu nại để quấy cán bộ.
-- ============================================================================

CREATE TABLE IF NOT EXISTS unlock_appeals (
  id           INT NOT NULL AUTO_INCREMENT,

  -- Đang khiếu nại cho cái gì: mã thiết bị hay địa chỉ mạng
  identifier   VARCHAR(64) NOT NULL,
  kind         ENUM('device','ip') NOT NULL,

  -- Lời trình bày của người dân
  content      TEXT NOT NULL,

  -- Mã thiết bị ĐANG GỬI khiếu nại. Dùng để đếm số lần khiếu nại từ mỗi máy,
  -- vì người bị khoá địa chỉ mạng có thể gửi từ máy khác.
  device_id    VARCHAR(64) NULL,
  ip_address   VARCHAR(45) NULL,

  -- Trạng thái xử lý
  status       ENUM('cho_xu_ly','da_go_khoa','tu_choi') NOT NULL DEFAULT 'cho_xu_ly',
  handled_by   INT NULL,                  -- cán bộ nào quyết định
  handled_at   DATETIME NULL,
  handler_note VARCHAR(255) NULL,         -- lý do từ chối hoặc ghi chú khi gỡ

  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  KEY idx_dang_cho (status, created_at),
  KEY idx_theo_doi_tuong (kind, identifier),
  KEY idx_theo_thiet_bi (device_id),
  CONSTRAINT fk_appeal_staff FOREIGN KEY (handled_by)
    REFERENCES staff(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ############################################################################
-- ## TỆP 14/44: database/nang_cap_v18.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP V18 — ĐẾM LƯỢT TRUY CẬP VÀ ĐIỂM ĐEN GIAO THÔNG
-- ============================================================================

-- ---------------------------------------------------------------------------
-- BƯỚC 0 — CHỌN ĐÚNG CƠ SỞ DỮ LIỆU
-- ---------------------------------------------------------------------------
--
-- ⚠️ KHÔNG CÓ DÒNG NÀY THÌ BÁO LỖI "No database selected".
--
-- HeidiSQL không tự biết chạy vào cơ sở dữ liệu nào, nên phải nói rõ. Cách
-- khác: bấm đúp vào tên cơ sở dữ liệu ở khung bên trái cho tên đậm lên, rồi
-- mới bấm F9.
--
-- Tên cơ sở dữ liệu của đơn vị khác thì sửa dòng dưới cho khớp (xem biến
-- DB_NAME trong tệp server/.env).
USE hop_thu_an_ninh_so;

--
-- Hai bảng cho hai tính năng mới:
--   1. site_visits     — đếm lượt người dân vào trang, theo ngày
--   2. traffic_hotspots — các khu thường xảy ra tai nạn giao thông
--
-- CHẠY: HeidiSQL -> chọn đúng database -> dán toàn bộ -> F9
-- Chạy lại nhiều lần không báo lỗi.
-- ============================================================================


-- ---------------------------------------------------------------------------
-- 1. ĐẾM LƯỢT TRUY CẬP
-- ---------------------------------------------------------------------------
--
-- ⚠️ CHỈ ĐẾM SỐ, KHÔNG LƯU DẤU VẾT NGƯỜI DÙNG.
--    Bảng này gom theo NGÀY, mỗi ngày một dòng. Không lưu địa chỉ mạng, không
--    lưu mã thiết bị, không biết ai đã vào. Đây là lựa chọn có chủ đích: đây
--    là hệ thống tố giác, việc lưu dấu vết người truy cập có thể làm lộ ai đã
--    quan tâm tới việc báo tin — nguy hiểm ở địa bàn nhỏ.
--
--    Con số "khách" đếm bằng mã phiên ngẫu nhiên do trình duyệt sinh, sống
--    trong một phiên làm việc rồi mất. Không truy ngược được về người nào.

CREATE TABLE IF NOT EXISTS site_visits (
  ngay          DATE NOT NULL,
  luot_xem      INT NOT NULL DEFAULT 0   COMMENT 'Tổng lượt mở trang trong ngày',
  luot_khach    INT NOT NULL DEFAULT 0   COMMENT 'Số phiên khác nhau trong ngày',
  luot_gui      INT NOT NULL DEFAULT 0   COMMENT 'Số ý kiến gửi thành công trong ngày',
  PRIMARY KEY (ngay)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ---------------------------------------------------------------------------
-- 2. ĐIỂM ĐEN GIAO THÔNG
-- ---------------------------------------------------------------------------
--
-- Các khu thường xảy ra tai nạn, để cảnh báo bà con đi qua cẩn thận.
-- Cán bộ tự thêm, sửa, xoá ngay trên web.

CREATE TABLE IF NOT EXISTS traffic_hotspots (
  id            INT NOT NULL AUTO_INCREMENT,

  ten           VARCHAR(200) NOT NULL   COMMENT 'Tên khu, ví dụ: Ngã tư cầu Tân An',
  mo_ta         TEXT                    COMMENT 'Đặc điểm nguy hiểm, giờ hay xảy ra',

  lat           DECIMAL(10, 7)          COMMENT 'Vĩ độ — để hiện trên bản đồ',
  lng           DECIMAL(10, 7)          COMMENT 'Kinh độ',
  ward_id       INT NULL                COMMENT 'Địa bàn, để lọc theo xã/phường',

  -- Số liệu tai nạn. Kỳ thống kê do đơn vị tự đặt (thường là 12 tháng gần nhất).
  so_vu         INT NOT NULL DEFAULT 0  COMMENT 'Số vụ tai nạn trong kỳ',
  so_tu_vong    INT NOT NULL DEFAULT 0  COMMENT 'Số người tử vong trong kỳ',
  so_bi_thuong  INT NOT NULL DEFAULT 0  COMMENT 'Số người bị thương trong kỳ',
  ky_thong_ke   VARCHAR(100)            COMMENT 'Ví dụ: Từ 01/2026 đến 09/2026',

  -- Mức độ do cán bộ đánh giá, quyết định màu hiển thị trên bản đồ
  muc_do        ENUM('cao','trung_binh','thap') NOT NULL DEFAULT 'trung_binh',

  khuyen_cao    TEXT                    COMMENT 'Lời nhắc bà con khi đi qua',

  is_published  BOOLEAN NOT NULL DEFAULT TRUE COMMENT 'Tắt để ẩn khỏi trang người dân',
  created_by    INT NULL,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  KEY idx_hien (is_published, muc_do),
  KEY idx_dia_ban (ward_id),
  CONSTRAINT fk_hotspot_ward FOREIGN KEY (ward_id)
    REFERENCES wards(id) ON DELETE SET NULL,
  CONSTRAINT fk_hotspot_staff FOREIGN KEY (created_by)
    REFERENCES staff(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ---------------------------------------------------------------------------
-- KIỂM TRA SAU KHI CHẠY
-- ---------------------------------------------------------------------------
SELECT 'site_visits' AS bang, COUNT(*) AS so_dong FROM site_visits
UNION ALL
SELECT 'traffic_hotspots', COUNT(*) FROM traffic_hotspots;


-- ############################################################################
-- ## TỆP 15/44: database/nang_cap_v19.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP V19 — KHOÁ CHỐNG SPAM TÁCH THEO LOẠI ĐƠN (ẨN DANH / CÓ TÊN)
-- ============================================================================

-- ---------------------------------------------------------------------------
-- BƯỚC 0 — CHỌN ĐÚNG CƠ SỞ DỮ LIỆU
-- ---------------------------------------------------------------------------
--
-- ⚠️ KHÔNG CÓ DÒNG NÀY THÌ BÁO LỖI "No database selected".
-- Tên cơ sở dữ liệu của đơn vị khác thì sửa dòng dưới cho khớp (xem biến
-- DB_NAME trong tệp server/.env).
USE hop_thu_an_ninh_so;

--
-- VÌ SAO (SEC-DEC-005, BUG-015):
-- Trước đây một dòng khoá áp cho MỌI loại đơn của máy/địa chỉ đó. Cán bộ đánh
-- rác một đơn CÓ TÊN là khoá luôn kênh tố giác ẨN DANH của chính người đó: tố
-- giác ẩn danh gửi sau bị chặn ngầm, nằm ở danh sách nghi rác, tạo sau giờ khoá
-- — ít máy bị khoá thì đơn đó gần như chắc chắn là của người có tên kia.
-- Chiều ngược lại cũng vậy. Nay mỗi dòng khoá nói rõ nó chặn loại đơn nào.
--
-- ⚠️ DÒNG KHOÁ CŨ NHẬN 'khong_ro' VÀ KHÔNG CHẶN ĐƠN NÀO.
-- Không biết dòng cũ do đơn loại nào gây ra. Gán 'an_danh' hay 'co_ten' đều mở
-- lại đúng đường lộ ở một chiều. Đánh đổi: máy đang bị khoá lúc chạy tệp này
-- được thả sớm (tối đa 30 ngày còn lại của khoá tái phạm). Dòng 'trusted_device'
-- cũng mang 'khong_ro' — nó không phải khoá, không cần loại.
--
-- ⚠️ CHƯA CHẠY TỆP NÀY THÌ MÁY CHỦ MỚI KHÔNG KHOÁ ĐƯỢC AI.
-- Câu kiểm/ghi khoá có cột loai_don sẽ lỗi và bị bắt lại (thà lọt tin rác còn
-- hơn chặn oan). Chạy tệp này TRƯỚC khi cập nhật mã máy chủ.
--
-- CHẠY: HeidiSQL -> chọn đúng database -> dán toàn bộ -> F9
-- Chạy lại nhiều lần không báo lỗi.
-- ============================================================================


-- 1. Cột loai_don
SET @sql = (
  SELECT IF(
    COUNT(*) = 0,
    'ALTER TABLE blacklists ADD COLUMN loai_don ENUM(''an_danh'',''co_ten'',''khong_ro'') NOT NULL DEFAULT ''khong_ro'' COMMENT ''Loại đơn mà dòng khoá chặn — khoá do đơn loại nào gây ra thì chỉ chặn loại đó'' AFTER kind',
    'SELECT ''cột loai_don đã có, bỏ qua'''
  )
  FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'blacklists' AND column_name = 'loai_don'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- 2. Khoá duy nhất mới: một máy có thể bị khoá riêng từng loại.
--    Thêm khoá mới TRƯỚC rồi mới bỏ khoá cũ, để không lúc nào bảng thiếu ràng buộc.
SET @sql = (
  SELECT IF(
    COUNT(*) = 0,
    'ALTER TABLE blacklists ADD UNIQUE KEY uq_dinh_danh_loai (identifier, kind, loai_don)',
    'SELECT ''khoá uq_dinh_danh_loai đã có, bỏ qua'''
  )
  FROM information_schema.statistics
  WHERE table_schema = DATABASE() AND table_name = 'blacklists' AND index_name = 'uq_dinh_danh_loai'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(
    COUNT(*) > 0,
    'ALTER TABLE blacklists DROP INDEX uq_dinh_danh',
    'SELECT ''khoá cũ uq_dinh_danh đã bỏ, bỏ qua'''
  )
  FROM information_schema.statistics
  WHERE table_schema = DATABASE() AND table_name = 'blacklists' AND index_name = 'uq_dinh_danh'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Kiểm lại: phải thấy loai_don và uq_dinh_danh_loai, KHÔNG còn uq_dinh_danh
SELECT column_name, column_type, column_default
  FROM information_schema.columns
 WHERE table_schema = DATABASE() AND table_name = 'blacklists' AND column_name = 'loai_don';
SELECT DISTINCT index_name
  FROM information_schema.statistics
 WHERE table_schema = DATABASE() AND table_name = 'blacklists';


-- ############################################################################
-- ## TỆP 16/44: database/nang_cap_v20.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP V20 — DỌN MÃ HỒ SƠ KHỎI LÝ DO DỌN THEO LÔ VÀ LÝ DO KHOÁ (DỮ LIỆU CŨ)
-- ============================================================================

-- ---------------------------------------------------------------------------
-- BƯỚC 0 — CHỌN ĐÚNG CƠ SỞ DỮ LIỆU
-- ---------------------------------------------------------------------------
--
-- ⚠️ KHÔNG CÓ DÒNG NÀY THÌ BÁO LỖI "No database selected".
-- Tên cơ sở dữ liệu của đơn vị khác thì sửa dòng dưới cho khớp (xem biến
-- DB_NAME trong tệp server/.env).
USE hop_thu_an_ninh_so;

--
-- VÌ SAO (BUG-014, SEC-DEC-005):
-- Trước bản vá 69e8c00, bấm "Tin rác" ở một hồ sơ thì máy chủ:
--   · dọn theo lô MỌI đơn cùng máy trong 24 giờ, KHÔNG phân biệt ẩn danh hay
--     có tên, và ghi vào từng đơn bị cuốn: "Dọn theo lô cùng thiết bị với hồ sơ <mã>";
--   · ghi lý do khoá: "Tin rác — hồ sơ <mã>...".
-- Một tố giác ẩn danh bị cuốn theo đơn có tên của cùng người gửi vì thế mang
-- mã hồ sơ của đơn có tên đó, và trang chi tiết trả lý do này cho MỌI cán bộ.
-- Khôi phục khỏi thùng rác KHÔNG xoá lý do, nên mối nối này sống mãi trên đơn
-- đã khôi phục. Mã máy chủ mới không ghi mã hồ sơ nữa; tệp này dọn phần đã ghi.
--
-- Bỏ mã hồ sơ thôi CHƯA ĐỦ — việc đơn từng bị cuốn theo lô tự nó đã là dấu vết:
--   · /review cũ ghi "…một tin bị đánh dấu rác ở hàng chờ" — không có mã, nhưng
--     nói thủ phạm nằm ở hàng chờ, nơi gần như toàn đơn ẩn danh. Đơn CÓ TÊN mang
--     chuỗi này = có tố giác ẩn danh cùng máy bị rác trong 24 giờ trước đó.
--   · Đơn ẨN DANH đã khôi phục mà còn ghi "dọn theo lô", cộng cửa sổ 24 giờ, là
--     lần ra đơn có tên gây dọn khi ít sự kiện rác.
-- Nên:
--   · Đơn ĐÃ KHÔI PHỤC: xoá hẳn lý do dọn. Cán bộ đã quyết định đơn không phải
--     rác, ghi chú "vì sao từng vào thùng rác" đã lỗi thời. Không đảo ngược được.
--   · Đơn CÒN trong thùng rác: đưa mọi chuỗi dọn về MỘT chuỗi chung (cán bộ vẫn
--     biết vì sao nó ở đó để quyết khôi phục). Tự xoá hẳn sau tối đa 7 ngày.
-- Tệp này không xoá được mọi dấu vết của dữ liệu cũ; phần còn lại là rủi ro đã
-- biết, theo dõi ở BUG-017 (chi tiết chỉ nằm trong buglogs/, không ở đây).
-- KHÔNG gỡ is_spam của đơn đã khôi phục để "dọn cho sạch": đó là chốt "một đơn
-- chỉ gây khoá một lần" của BUG-015.
--
-- Chỉ đụng chuỗi do MÁY CHỦ tự ghi (khớp theo đầu chuỗi), không đụng lý do cán bộ
-- gõ tay. Lý do khoá cũ bị thay cả phần cán bộ gõ sau mã hồ sơ: tách riêng phần
-- đó không đáng, vì dòng khoá cũ (loai_don = 'khong_ro' sau v19) không chặn gì và
-- tự hết hạn trong tối đa 30 ngày.
--
-- NÊN SAO LƯU TRƯỚC KHI CHẠY. Không đảo ngược được — đó chính là mục đích.
--
-- CHẠY: HeidiSQL -> chọn đúng database -> dán toàn bộ -> F9
-- Chạy lại nhiều lần không báo lỗi, không đổi thêm gì. Không phụ thuộc v19.
-- ============================================================================


-- ⚠️ updated_at = updated_at KHÔNG THỪA. Cột này là ON UPDATE CURRENT_TIMESTAMP:
-- bỏ dòng đó thì mọi đơn bị sửa mang CÙNG giờ chạy tệp này — tự nó thành một dấu
-- "từng bị cuốn theo lô" mới, gom được theo giây ở trang chi tiết. Gán tường minh
-- thì MySQL giữ nguyên giá trị cũ.
--
-- Mọi chuỗi dọn theo lô máy chủ từng ghi đều bắt đầu bằng một trong hai tiền tố:
--   'Dọn theo lô cùng thiết bị với …'   (mark-spam, review — cũ lẫn mới)
--   'Dọn theo lô: cùng thiết bị với …'  (mặc định trong lib/chan-spam.js)

-- 1a. Đơn ĐÃ KHÔI PHỤC — xoá hẳn lý do dọn
UPDATE submissions
   SET rejection_reason = NULL,
       updated_at = updated_at
 WHERE deleted_at IS NULL
   AND (rejection_reason LIKE 'Dọn theo lô cùng thiết bị với %'
     OR rejection_reason LIKE 'Dọn theo lô: cùng thiết bị với %');

-- 1b. Đơn CÒN trong thùng rác — một chuỗi chung, không nói đường dọn hay hồ sơ gây dọn
UPDATE submissions
   SET rejection_reason = 'Dọn theo lô cùng thiết bị với một hồ sơ bị đánh dấu tin rác',
       updated_at = updated_at
 WHERE deleted_at IS NOT NULL
   AND (rejection_reason LIKE 'Dọn theo lô cùng thiết bị với %'
     OR rejection_reason LIKE 'Dọn theo lô: cùng thiết bị với %');

-- 2. Lý do khoá (khoá thiết bị và khoá địa chỉ mạng)
UPDATE blacklists
   SET reason = 'Tin rác'
 WHERE reason LIKE 'Tin rác — hồ sơ %';


-- Kiểm lại: cả ba số phải bằng 0
SELECT COUNT(*) AS don_khoi_phuc_con_dau_don_theo_lo
  FROM submissions
 WHERE deleted_at IS NULL
   AND (rejection_reason LIKE 'Dọn theo lô cùng thiết bị với %'
     OR rejection_reason LIKE 'Dọn theo lô: cùng thiết bị với %');
SELECT COUNT(*) AS don_trong_thung_rac_khac_chuoi_chung
  FROM submissions
 WHERE deleted_at IS NOT NULL
   AND (rejection_reason LIKE 'Dọn theo lô cùng thiết bị với %'
     OR rejection_reason LIKE 'Dọn theo lô: cùng thiết bị với %')
   AND rejection_reason <> 'Dọn theo lô cùng thiết bị với một hồ sơ bị đánh dấu tin rác';
SELECT COUNT(*) AS khoa_con_tro_ma_ho_so
  FROM blacklists WHERE reason LIKE 'Tin rác — hồ sơ %';


-- ############################################################################
-- ## TỆP 17/44: database/nang_cap_v21.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP V21 — VÒNG ĐỜI DẤU NỐI: XOÁ DÒNG KHOÁ CŨ KHONG_RO VÀ ĐÃ HẾT HẠN, XOÁ MÃ MÁY KHI
--                XOÁ DANH TÍNH, XOÁ MÃ MÁY VÀ IP ĐÃ BĂM CỦA ĐƠN QUÁ 30 NGÀY
-- ============================================================================

-- ---------------------------------------------------------------------------
-- BƯỚC 0 — CHỌN ĐÚNG CƠ SỞ DỮ LIỆU
-- ---------------------------------------------------------------------------
--
-- ⚠️ KHÔNG CÓ DÒNG NÀY THÌ BÁO LỖI "No database selected".
-- Tên cơ sở dữ liệu của đơn vị khác thì sửa dòng dưới cho khớp (xem biến
-- DB_NAME trong tệp server/.env).
USE hop_thu_an_ninh_so;

--
-- VÌ SAO (BUG-014, SEC-DEC-008):
-- Mã máy (submissions.device_id) và IP đã băm (submissions.ip_address) không chỉ
-- ra ai, nhưng hai đơn cùng giá trị là hai đơn từ cùng một máy / một mạng — một
-- DẤU NỐI. Chống spam chỉ cần chúng trong 30 ngày. Từ bản này máy chủ tự xoá
-- chúng khi quá 30 ngày (server/src/lib/vong-doi-dau-noi.js) và khi xoá danh
-- tính (server/src/routes/tracking.js, routes/admin/submissions.js). Tệp này dọn
-- phần dữ liệu ghi TRƯỚC đó.
--
-- Bốn việc:
--   1. Xoá dòng khoá cũ loai_don = 'khong_ro' (kind 'device' và 'ip'). Chúng
--      KHÔNG chặn gì từ v19 (kiểm khoá, khiếu nại, gỡ khoá chỉ đọc 'an_danh' /
--      'co_ten'), nhưng vẫn hiện ở danh sách khoá. Mã cũ giữ MỘT dòng mỗi máy và
--      ghi đè lý do / người khoá / hạn mà GIỮ created_at, nên một dòng có thể mang
--      giờ của đơn này và lý do của đơn khác loại — tự nó là dấu nối. Soi theo
--      cách mã cũ GHI (upsert ghi đè một phần), không theo mẫu chuỗi: xoá cả dòng.
--      ⚠️ KHÔNG đụng kind = 'trusted_device': v19 cũng gắn 'khong_ro' cho thiết
--      bị tin cậy. Xoá nó là máy kiosk ở trụ sở bị khoá oan ở lần "Tin rác" sau.
--   2. Đơn đã xoá danh tính: xoá mã máy (IP đã xoá sẵn lúc xoá danh tính).
--   3. Đơn quá 30 ngày: xoá mã máy và IP đã băm.
--   4. Xoá mọi dòng khoá thiết bị / địa chỉ mạng ĐÃ HẾT HẠN, mọi loại đơn. Hết hạn
--      là không chặn gì, nhưng dòng đó vẫn giữ mã máy cùng giờ khoá và người khoá:
--      ghép với lịch sử đơn là ra lại đơn nào gây khoá, dù đơn đã mất mã máy.
--
-- Máy chủ mới tự làm lại ĐỦ bốn việc này mỗi giờ (server/src/lib/vong-doi-dau-noi.js),
-- nên dữ liệu mã cũ ghi trong khoảng giữa lúc chạy tệp này và lúc cập nhật mã
-- cũng được dọn ở lượt đầu tiên sau khi mã mới khởi động.
--
-- KHÔNG làm ở tệp này (SEC-DEC-008, thứ tự phiên FIX):
--   · Mã máy của đơn ẨN DANH còn trong 30 ngày — tệp nâng cấp của phiên sau.
--   · IP thô ở các bảng khác (unlock_appeals, otp_codes, data_deletion_requests).
--     [Cập nhật P118: nay lượt tự dọn trong mã làm việc này — xoá IP thô ở
--     unlock_appeals, data_deletion_requests (BUG-049) và xoá dòng otp_codes quá
--     2 ngày (BUG-055). Tệp này vẫn không làm; không cần chạy thêm gì.]
--   · Mã máy trong khiếu nại cũ (unlock_appeals.identifier, .device_id).
--
-- ⚠️ updated_at = updated_at KHÔNG THỪA. Cột này là ON UPDATE CURRENT_TIMESTAMP:
-- bỏ đi thì mọi đơn bị sửa mang CÙNG giờ chạy tệp này, gom nhóm được theo giây.
--
-- CẦN CHẠY nang_cap_v19.sql TRƯỚC (cột blacklists.loai_don). Chưa chạy thì câu 1
-- báo lỗi "Unknown column 'loai_don'" và dừng — chạy v19 rồi chạy lại tệp này.
--
-- NÊN SAO LƯU TRƯỚC KHI CHẠY. Không đảo ngược được — đó chính là mục đích. Sau
-- 30 ngày không còn đối chiếu được IP để truy kẻ phá (SEC-DEC-008, đánh đổi 4).
-- ⚠️ Bản sao lưu đó chứa ĐÚNG những dấu nối tệp này xoá. Cất nơi chỉ người vận
-- hành đọc được, và huỷ khi đã chắc tệp chạy đúng — giữ nó mãi là giữ lại thứ
-- vừa xoá.
--
-- Chạy tệp này TRƯỚC khi cập nhật mã máy chủ (SEC-DEC-008, điều kiện triển khai).
--
-- CHẠY: HeidiSQL -> chọn đúng database -> dán toàn bộ -> F9
-- Chạy lại nhiều lần không báo lỗi, không đổi thêm gì.
-- ============================================================================


-- 1. Dòng khoá cũ không rõ loại — không chặn gì, chỉ còn là dấu nối
DELETE FROM blacklists
 WHERE kind IN ('device', 'ip')
   AND loai_don = 'khong_ro';

-- 2. Đơn đã xoá danh tính: mã máy
UPDATE submissions
   SET device_id = NULL,
       updated_at = updated_at
 WHERE identity_erased = 1
   AND device_id IS NOT NULL;

-- 3. Đơn quá 30 ngày: mã máy và IP đã băm (cùng câu với lib/vong-doi-dau-noi.js)
UPDATE submissions
   SET device_id = NULL,
       ip_address = NULL,
       updated_at = updated_at
 WHERE created_at < DATE_SUB(NOW(), INTERVAL 30 DAY)
   AND (device_id IS NOT NULL OR ip_address IS NOT NULL);

-- 4. Dòng khoá đã hết hạn — không chặn gì, chỉ còn là dấu nối. KHÔNG đụng trusted_device.
DELETE FROM blacklists
 WHERE kind IN ('device', 'ip')
   AND expires_at < NOW();


-- Kiểm lại: bốn số đầu phải bằng 0.
-- Bằng 0 chỉ nói bốn câu trên đã chạy — KHÔNG chứng minh dữ liệu hết dấu nối.
-- Dấu nối còn lại đã biết nằm trong 30 ngày gần nhất, đúng như thiết kế.
SELECT COUNT(*) AS khoa_khong_ro_con_lai
  FROM blacklists WHERE kind IN ('device', 'ip') AND loai_don = 'khong_ro';
SELECT COUNT(*) AS don_xoa_danh_tinh_con_ma_may
  FROM submissions WHERE identity_erased = 1 AND device_id IS NOT NULL;
SELECT COUNT(*) AS don_qua_30_ngay_con_dau_noi
  FROM submissions
 WHERE created_at < DATE_SUB(NOW(), INTERVAL 30 DAY)
   AND (device_id IS NOT NULL OR ip_address IS NOT NULL);
SELECT COUNT(*) AS khoa_het_han_con_lai
  FROM blacklists WHERE kind IN ('device', 'ip') AND expires_at < NOW();

-- Thiết bị tin cậy phải còn nguyên (so với số trước khi chạy)
SELECT COUNT(*) AS thiet_bi_tin_cay FROM blacklists WHERE kind = 'trusted_device';


-- ############################################################################
-- ## TỆP 18/44: database/nang_cap_v22.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP V22 — ĐƠN ẨN DANH KHÔNG MANG MÃ MÁY, KHÔNG CÒN DÒNG KHOÁ LOẠI ẨN DANH
-- ============================================================================

-- ---------------------------------------------------------------------------
-- BƯỚC 0 — CHỌN ĐÚNG CƠ SỞ DỮ LIỆU
-- ---------------------------------------------------------------------------
--
-- ⚠️ KHÔNG CÓ DÒNG NÀY THÌ BÁO LỖI "No database selected".
-- Tên cơ sở dữ liệu của đơn vị khác thì sửa dòng dưới cho khớp (xem biến
-- DB_NAME trong tệp server/.env).
USE hop_thu_an_ninh_so;

--
-- VÌ SAO (BUG-017 phần nối, SEC-DEC-008 M-B):
-- Mã máy trên một tố giác ẩn danh không chỉ ra ai, nhưng nó nói "tố giác này và
-- đơn có tên kia gửi từ cùng một máy" — người cầm bản sao CSDL nối được người tố
-- giác với tên thật. Dòng khoá loại ẩn danh (blacklists.loai_don = 'an_danh') thì
-- nối hai tố giác của cùng một người: giờ khoá, người khoá, lý do khoá đặt cạnh
-- thùng rác và danh sách nghi rác. Từ bản này máy chủ không lưu mã máy cho đơn
-- ẩn danh và không bao giờ tạo dòng khoá loại ẩn danh. Tệp này dọn phần dữ liệu
-- ghi TRƯỚC đó.
--
-- Hai việc:
--   1. Xoá mã máy của mọi đơn ẩn danh. "Ẩn danh" gồm cả is_anonymous NULL (cột
--      cho phép NULL; quy ước của mã: không rõ thì coi là ẩn danh). Viết bằng
--      COALESCE(is_anonymous, 1) <> 0 — đúng biểu thức mã dùng — thay vì = 1, để
--      không bỏ sót giá trị nào khác 0.
--   2. Xoá MỌI dòng khoá loại ẩn danh — còn hạn lẫn hết hạn, khoá thiết bị lẫn
--      khoá IP. Soi theo cách mã cũ GHI (upsert ghi đè lý do/người khoá/hạn, giữ
--      created_at), không theo mẫu chuỗi lý do: xoá cả dòng.
--      ⚠️ KHÔNG đụng kind = 'trusted_device' (máy kiosk ở trụ sở).
--
-- KHÔNG làm ở tệp này:
--   · Đơn ẩn danh đã bị chặn ngầm từ trước (is_spam = 1) GIỮ NGUYÊN cờ đó. Cờ là
--     chốt "một đơn chỉ gây khoá một lần" của BUG-015.
--   · IP đã băm (ip_address) của đơn ẩn danh: giới hạn 2 đơn ẩn danh/ngày, thời
--     gian chờ, chặn trùng còn cần nó. Nó tự xoá sau 30 ngày (nang_cap_v21.sql).
--   · Mã máy trong khiếu nại cũ (unlock_appeals) — BUG-019.
--
-- ⚠️ updated_at = updated_at KHÔNG THỪA. Cột này là ON UPDATE CURRENT_TIMESTAMP:
-- bỏ đi thì mọi đơn ẩn danh bị sửa mang CÙNG giờ chạy tệp này — một danh sách
-- "đây là các đơn từng có mã máy", gom nhóm được theo giây.
--
-- CẦN CHẠY nang_cap_v19.sql TRƯỚC (cột blacklists.loai_don). Chưa chạy thì câu 2
-- báo lỗi "Unknown column 'loai_don'" và dừng — chạy v19 rồi chạy lại tệp này.
--
-- NÊN SAO LƯU TRƯỚC KHI CHẠY. Không đảo ngược được — đó chính là mục đích.
-- ⚠️ Bản sao lưu đó chứa ĐÚNG những dấu nối tệp này xoá. Cất nơi chỉ người vận
-- hành đọc được, và huỷ khi đã chắc tệp chạy đúng — giữ nó mãi là giữ lại thứ
-- vừa xoá.
--
-- Chạy tệp này TRƯỚC khi cập nhật mã máy chủ (SEC-DEC-008, điều kiện triển khai).
-- Máy chủ mới tự làm lại ĐỦ hai việc này mỗi giờ (server/src/lib/vong-doi-dau-noi.js),
-- nên dữ liệu mã cũ ghi trong khoảng giữa lúc chạy tệp này và lúc cập nhật mã
-- cũng được dọn ở lượt đầu tiên sau khi mã mới khởi động.
--
-- CHẠY: HeidiSQL -> chọn đúng database -> dán toàn bộ -> F9
-- Chạy lại nhiều lần không báo lỗi, không đổi thêm gì.
-- ============================================================================


-- 1. Mã máy trên đơn ẩn danh (is_anonymous khác 0 hoặc NULL)
UPDATE submissions
   SET device_id = NULL,
       updated_at = updated_at
 WHERE COALESCE(is_anonymous, 1) <> 0
   AND device_id IS NOT NULL;

-- 2. Mọi dòng khoá loại ẩn danh, còn hạn lẫn hết hạn. KHÔNG đụng trusted_device.
DELETE FROM blacklists
 WHERE kind IN ('device', 'ip')
   AND loai_don = 'an_danh';


-- Kiểm lại: hai số đầu phải bằng 0.
-- Bằng 0 chỉ nói hai câu trên đã chạy — KHÔNG chứng minh dữ liệu hết dấu nối.
SELECT COUNT(*) AS don_an_danh_con_ma_may
  FROM submissions WHERE COALESCE(is_anonymous, 1) <> 0 AND device_id IS NOT NULL;
SELECT COUNT(*) AS khoa_an_danh_con_lai
  FROM blacklists WHERE kind IN ('device', 'ip') AND loai_don = 'an_danh';

-- Thiết bị tin cậy phải còn nguyên (so với số trước khi chạy)
SELECT COUNT(*) AS thiet_bi_tin_cay FROM blacklists WHERE kind = 'trusted_device';


-- ############################################################################
-- ## TỆP 19/44: database/nang_cap_v23.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP V23 — BỎ HẲN KHOÁ THEO ĐỊA CHỈ MẠNG (dòng blacklists kind = 'ip')
-- ============================================================================

-- ---------------------------------------------------------------------------
-- BƯỚC 0 — CHỌN ĐÚNG CƠ SỞ DỮ LIỆU
-- ---------------------------------------------------------------------------
--
-- ⚠️ KHÔNG CÓ DÒNG NÀY THÌ BÁO LỖI "No database selected".
-- Tên cơ sở dữ liệu của đơn vị khác thì sửa dòng dưới cho khớp (xem biến
-- DB_NAME trong tệp server/.env).
USE hop_thu_an_ninh_so;

--
-- VÌ SAO (BUG-016, SEC-DEC-008 G1):
-- Máy chủ từng khoá theo địa chỉ mạng (IP) khi cán bộ đánh rác một hồ sơ không
-- có mã máy, và tự khoá IP khi 3 đơn rác từ 3 máy cùng một IP trong 1 giờ. Lớp
-- đó chưa từng có tác dụng (lưu IP đã băm, kiểm bằng IP thô), và nếu sửa cho
-- chạy thì một cú bấm lên đơn gửi qua 4G chặn ngầm cả vùng thuê bao dùng chung
-- địa chỉ. Từ bản này máy chủ không tạo, cũng không đọc dòng kind = 'ip' nào.
-- Tệp này xoá các dòng mã cũ đã ghi — chúng không chặn ai nữa, nhưng vẫn hiện ở
-- trang "Danh sách khoá" như thể đang khoá, và mang IP đã băm của người gửi.
--
-- Một việc: xoá MỌI dòng kind = 'ip' — mọi loại đơn (co_ten, an_danh,
-- khong_ro), còn hạn lẫn hết hạn. Soi theo cách mã cũ GHI (upsert ghi đè lý
-- do/người khoá/hạn, giữ created_at), không theo mẫu chuỗi lý do: xoá cả dòng.
--
-- KHÔNG làm ở tệp này:
--   · Khoá thiết bị (kind = 'device') và máy kiosk tin cậy (kind = 'trusted_device')
--     giữ nguyên.
--   · Không đổi ENUM của cột kind: khiếu nại cũ (unlock_appeals.kind) cùng kiểu,
--     và bỏ giá trị khỏi ENUM mà còn dòng mang nó là lỗi. Mã chặn ghi mới ở tầng
--     ứng dụng (test R5 trong server/tests/bo-khoa-ip.test.js canh việc đó).
--   · IP đã băm trên đơn (submissions.ip_address): giới hạn 5 đơn/giờ, 2 đơn ẩn
--     danh/ngày, thời gian chờ, chặn trùng còn cần nó. Nó tự xoá sau 30 ngày
--     (nang_cap_v21.sql).
--   · Không đụng bảng submissions, nên không đóng dấu updated_at của đơn nào.
--
-- KHÔNG cần chạy tệp nào khác trước. Khoá IP mã cũ ghi có hạn 2 giờ, và máy
-- chủ tự dọn dòng hết hạn mỗi giờ (server/src/lib/vong-doi-dau-noi.js), nên quên
-- tệp này thì dòng cũ cũng tự hết trong vài giờ — nhưng chạy tệp là sạch ngay.
--
-- NÊN SAO LƯU TRƯỚC KHI CHẠY. Không đảo ngược được.
--
-- Chạy tệp này TRƯỚC khi cập nhật mã máy chủ (SEC-DEC-008, điều kiện triển khai).
--
-- CHẠY: HeidiSQL -> chọn đúng database -> dán toàn bộ -> F9
-- Chạy lại nhiều lần không báo lỗi, không đổi thêm gì.
-- ============================================================================


-- 1. Mọi dòng khoá theo địa chỉ mạng. KHÔNG đụng device, trusted_device.
DELETE FROM blacklists
 WHERE kind = 'ip';


-- Kiểm lại: số đầu phải bằng 0.
-- Bằng 0 chỉ nói câu trên đã chạy — KHÔNG chứng minh mã máy chủ đã hết đường ghi.
SELECT COUNT(*) AS khoa_ip_con_lai FROM blacklists WHERE kind = 'ip';

-- Khoá thiết bị và thiết bị tin cậy phải còn nguyên (so với số trước khi chạy)
SELECT kind, COUNT(*) AS so_dong FROM blacklists GROUP BY kind;


-- ############################################################################
-- ## TỆP 20/44: database/nang_cap_v24.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP V24 — GỠ PHÂN CÔNG CŨ CỦA HỒ SƠ MẬT
-- ============================================================================

-- ---------------------------------------------------------------------------
-- BƯỚC 0 — CHỌN ĐÚNG CƠ SỞ DỮ LIỆU
-- ---------------------------------------------------------------------------
--
-- ⚠️ KHÔNG CÓ DÒNG NÀY THÌ BÁO LỖI "No database selected".
-- Tên cơ sở dữ liệu của đơn vị khác thì sửa dòng dưới cho khớp (xem biến
-- DB_NAME trong tệp server/.env).
USE hop_thu_an_ninh_so;

--
-- VÌ SAO (BUG-009, ADR-002 §3):
-- Từ bản này, hồ sơ mức Mật chỉ Trưởng Công an xã (admin) và NGƯỜI TRƯỞNG GIAO
-- đọc được. Máy chủ giữ "người Trưởng giao" bằng hai chốt: chỉ admin phân công
-- được hồ sơ Mật, và nâng lên Mật thì gỡ người đang được giao.
-- Nhưng hồ sơ ĐÃ Mật từ trước bản này có thể đang giao cho người do Phó trưởng
-- (manager) chọn — trước đây manager giao được mọi hồ sơ. Để nguyên thì người
-- đó vẫn đọc được hồ sơ Mật mà Trưởng không hề chọn họ.
--
-- Một việc: bỏ người được giao của MỌI hồ sơ máy chủ coi là Mật. Trưởng xem
-- danh sách ở bước 1 rồi giao lại cho người mình chọn.
--
-- "Máy chủ coi là Mật" = mọi giá trị KHÔNG phải 'thuong' hay 'can_bao_ve':
-- 'mat', NULL, và chuỗi rỗng '' (MySQL chế độ không nghiêm ngặt lưu giá trị ENUM
-- lạ thành ''). Không đọc được mức thì máy chủ coi là Mật, nên tệp này cũng
-- phải gỡ giao những hồ sơ đó — lọc đúng = 'mat' là bỏ sót chúng.
--
-- KHÔNG làm ở tệp này:
--   · Không đổi mức của hồ sơ nào. Không đụng hồ sơ Thường, Cần bảo vệ.
--   · Không xoá nhật ký, lịch sử trạng thái, tin nhắn.
--   · Không ghi staff_activity_logs: bảng đòi staff_id là một cán bộ có thật,
--     mà việc này do người vận hành làm, không phải cán bộ nào. Danh sách ở
--     bước 1 là dấu vết — LƯU LẠI kết quả bước 1 trước khi chạy bước 2.
--   · updated_at của các hồ sơ bị gỡ giao sẽ đổi sang giờ chạy tệp (cột tự
--     đóng giờ khi sửa). Chấp nhận: đây đúng là một lần sửa hồ sơ.
--
-- CẦN CHẠY TRƯỚC: nang_cap_v14.sql (cột security_level). Thiếu thì báo
-- "Unknown column" và không đổi gì.
--
-- THỜI ĐIỂM: dừng máy chủ -> cập nhật mã -> chạy tệp này -> khởi động lại.
-- Chạy trước khi cập nhật mã thì trong khoảng trống mã cũ vẫn cho manager giao
-- lại; chạy sau khi máy chủ mới đã chạy lâu thì người được giao cũ đọc tiếp
-- trong khoảng đó.
--
-- NÊN SAO LƯU TRƯỚC KHI CHẠY. Không đảo ngược được (ngoài bằng bản sao lưu).
--
-- CHẠY: HeidiSQL -> chọn đúng database -> dán toàn bộ -> F9
-- (MySQL Workbench bật "safe updates" sẽ từ chối câu UPDATE ở bước 2 — lỗi 1175. Câu
-- kiểm lại cuối tệp khi đó ra số khác 0: tắt safe updates rồi chạy lại.)
-- Chạy lại nhiều lần không báo lỗi, không đổi thêm gì.
-- ============================================================================


-- 1. Hồ sơ Mật đang có người được giao — LƯU LẠI kết quả này (xuất CSV) để
--    Trưởng biết giao lại cho ai.
SELECT s.id, s.tracking_code, s.assigned_to, st.full_name AS nguoi_dang_duoc_giao, st.role AS vai_tro
  FROM submissions s
  LEFT JOIN staff st ON st.id = s.assigned_to
 WHERE (s.security_level IS NULL OR s.security_level NOT IN ('thuong', 'can_bao_ve'))
   AND s.assigned_to IS NOT NULL;


-- 2. Gỡ người được giao của mọi hồ sơ Mật.
UPDATE submissions
   SET assigned_to = NULL
 WHERE (security_level IS NULL OR security_level NOT IN ('thuong', 'can_bao_ve'))
   AND assigned_to IS NOT NULL;


-- Kiểm lại: số này phải bằng 0.
SELECT COUNT(*) AS ho_so_mat_con_nguoi_giao
  FROM submissions
 WHERE (security_level IS NULL OR security_level NOT IN ('thuong', 'can_bao_ve'))
   AND assigned_to IS NOT NULL;


-- ############################################################################
-- ## TỆP 21/44: database/nang_cap_v25.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP V25 — BẢNG GIỮ CHỖ GỬI TIN (giới hạn đếm atomic)
-- ============================================================================
--
-- ⚠️ KHÔNG CÓ DÒNG NÀY THÌ BÁO LỖI "No database selected".
-- Tên cơ sở dữ liệu của đơn vị khác thì sửa dòng dưới cho khớp (biến DB_NAME
-- trong server/.env).
USE hop_thu_an_ninh_so;

-- VÌ SAO (luật 6, ADR-003 việc 1):
-- Giới hạn "5 tin/giờ mỗi mạng", "2 tin ẩn danh/ngày" được kiểm bằng SELECT
-- COUNT rồi mới INSERT. Gửi dồn nhiều yêu cầu cùng lúc thì yêu cầu nào cũng đếm
-- thấy "chưa đủ". Bảng này cho mỗi yêu cầu GIỮ CHỖ theo khoá (mạng, số điện
-- thoại, nội dung — đều đã băm) trước khi đếm; khoá chính bảo đảm hai yêu cầu
-- cùng khoá không cùng giữ được. Xem server/src/lib/giu-cho-gui.js.
--
-- Bảng chỉ chứa chỗ đang giữ trong vài giây. Máy chủ tự xoá dòng của mình ngay
-- sau khi ghi đơn, và dọn mọi dòng quá hạn ở lượt gửi kế tiếp.
--
-- Chưa chạy tệp này thì máy chủ VẪN NHẬN TIN (như trước bản vá) và in cảnh báo
-- đỏ vào log: giới hạn gửi tin chưa chống được gửi dồn.
--
-- THỜI ĐIỂM: chạy trước hoặc sau khi cập nhật mã đều được.
-- Chạy lại nhiều lần không báo lỗi, không đổi thêm gì.
-- CHẠY: HeidiSQL -> chọn đúng database -> dán toàn bộ -> F9
-- ============================================================================

CREATE TABLE IF NOT EXISTS khoa_gui_tam (
  khoa     VARCHAR(80)  NOT NULL PRIMARY KEY COMMENT 'loại:giá trị đã băm (mang, sdt, noidung)',
  chu      CHAR(36)     NOT NULL COMMENT 'mã ngẫu nhiên của yêu cầu đang giữ — chỉ chủ mới trả chỗ',
  het_han  DATETIME(3)  NOT NULL COMMENT 'quá giờ này thì chỗ được coi là bỏ, lượt sau dọn',
  INDEX idx_khoa_gui_tam_het_han (het_han)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Kiểm lại: phải ra 1 dòng
SHOW TABLES LIKE 'khoa_gui_tam';


-- ############################################################################
-- ## TỆP 22/44: database/nang_cap_v26.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP V26 — BỎ BA CẤP ĐỘ BẢO MẬT, THAY BẰNG HAI CỜ (ADR-003 §4)
-- ============================================================================
--
-- ⚠️ KHÔNG CÓ DÒNG NÀY THÌ BÁO LỖI "No database selected".
-- Tên cơ sở dữ liệu của đơn vị khác thì sửa dòng dưới cho khớp (biến DB_NAME
-- trong server/.env).
USE hop_thu_an_ninh_so;

-- VÌ SAO:
-- Người vận hành bỏ ba mức Thường / Cần bảo vệ / Mật (ADR-003). Thay bằng hai cờ
-- trên mỗi hồ sơ; máy chủ đọc cả hai qua MỘT chỗ (server/src/lib/pham-vi-ho-so.js):
--   to_giac_mat       tin tố cáo cán bộ, người làm việc trong cơ quan nhà nước,
--                     chính quyền — CHỈ LÃNH ĐẠO xem
--   ngoai_tham_quyen  tin sàng lọc đánh dấu ngoài thẩm quyền — CHỈ LÃNH ĐẠO xem
-- Cán bộ (handler) không thấy hồ sơ mang cờ nào, kể cả khi đang được giao.
--
-- CHUYỂN DỮ LIỆU CŨ — không hồ sơ nào đang được che bị lộ ra cho cán bộ:
-- mọi hồ sơ KHÔNG ở mức 'thuong' (gồm 'can_bao_ve', 'mat', NULL, chuỗi rỗng ''
-- mà MySQL không nghiêm ngặt lưu thay cho giá trị ENUM lạ) chuyển thành
-- to_giac_mat = 1. Cột security_level GIỮ NGUYÊN, không xoá, để còn đối chiếu
-- hoặc quay lại; mã máy chủ mới không đọc cột đó nữa.
--
-- HỆ QUẢ CẦN BIẾT: cán bộ đang được giao một hồ sơ mức Cần bảo vệ sẽ không còn
-- mở được hồ sơ đó (ADR-003, bảng rủi ro). Bước 3 in danh sách để lãnh đạo xử
-- lý hoặc giao lại cho lãnh đạo. LƯU LẠI kết quả bước 3.
--
-- THỜI ĐIỂM: dừng máy chủ -> chạy tệp này -> cập nhật mã -> khởi động lại.
-- Mã mới chạy trước khi có cột thì cán bộ không thấy hồ sơ nào (cố ý, an toàn);
-- mã cũ chạy sau khi có cột thì không đọc cờ — đừng để khoảng này kéo dài.
--
-- NÊN SAO LƯU TRƯỚC KHI CHẠY. Bước 2 không đảo ngược được (ngoài bằng bản sao lưu).
-- Chạy lại nhiều lần không báo lỗi, không đổi thêm gì.
-- CHẠY: HeidiSQL -> chọn đúng database -> dán toàn bộ -> F9
-- ============================================================================


-- 1. Hai cột cờ
SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE submissions ADD COLUMN to_giac_mat TINYINT(1) NOT NULL DEFAULT 0 COMMENT ''Tin tố cáo cán bộ/người nhà nước — chỉ lãnh đạo xem (ADR-003)''',
    'SELECT ''cột to_giac_mat đã có, bỏ qua''')
  FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'submissions' AND column_name = 'to_giac_mat'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE submissions ADD COLUMN ngoai_tham_quyen TINYINT(1) NOT NULL DEFAULT 0 COMMENT ''Tin ngoài thẩm quyền — chỉ lãnh đạo xem (ADR-003)''',
    'SELECT ''cột ngoai_tham_quyen đã có, bỏ qua''')
  FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'submissions' AND column_name = 'ngoai_tham_quyen'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'CREATE INDEX idx_submissions_co_lanh_dao ON submissions (to_giac_mat, ngoai_tham_quyen)',
    'SELECT ''chỉ mục idx_submissions_co_lanh_dao đã có, bỏ qua''')
  FROM information_schema.statistics
  WHERE table_schema = DATABASE() AND table_name = 'submissions' AND index_name = 'idx_submissions_co_lanh_dao'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;


-- 2. Chuyển mức cũ sang cờ (chỉ khi CSDL có cột security_level — đã chạy v14)
SET @sql = (
  SELECT IF(COUNT(*) = 1,
    'UPDATE submissions SET to_giac_mat = 1 WHERE (security_level IS NULL OR security_level <> ''thuong'') AND to_giac_mat = 0',
    'SELECT ''không có cột security_level (chưa chạy v14), không có gì để chuyển''')
  FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'submissions' AND column_name = 'security_level'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;


-- 3. Hồ sơ mang cờ đang giao cho CÁN BỘ — LƯU LẠI kết quả này (xuất CSV).
--    Người này không còn mở được hồ sơ; lãnh đạo xử lý hoặc giao lại cho lãnh đạo.
SELECT s.id, s.tracking_code, s.assigned_to, st.full_name AS nguoi_dang_duoc_giao
  FROM submissions s
  JOIN staff st ON st.id = s.assigned_to
 WHERE (s.to_giac_mat = 1 OR s.ngoai_tham_quyen = 1)
   AND st.role NOT IN ('admin', 'manager');

-- Kiểm lại: phải thấy hai cột
SELECT column_name, column_type, column_default
  FROM information_schema.columns
 WHERE table_schema = DATABASE() AND table_name = 'submissions'
   AND column_name IN ('to_giac_mat', 'ngoai_tham_quyen');


-- ############################################################################
-- ## TỆP 23/44: database/nang_cap_v27.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP V27 — NHẬT KÝ CHỈ GHI THÊM, KHÔNG SỬA XOÁ ĐƯỢC (ADR-003 việc 9)
-- ============================================================================
--
-- ⚠️ KHÔNG CÓ DÒNG NÀY THÌ BÁO LỖI "No database selected".
-- Tên cơ sở dữ liệu của đơn vị khác thì sửa dòng dưới cho khớp (biến DB_NAME
-- trong server/.env).
USE hop_thu_an_ninh_so;

-- VÌ SAO:
-- ADR-003 cho mọi lãnh đạo xem danh tính và đọc tin tố giác mật, không còn ai
-- đứng trên để kiểm. Rủi ro đó được chấp nhận với điều kiện nhật ký (ai xem
-- danh tính, ai mở tin mật, ai xuất dữ liệu, ai mở nhật ký) KHÔNG AI SỬA XOÁ
-- ĐƯỢC. Hai chỗ hở trước bản này:
--
--   1. Không có gì chặn UPDATE / DELETE trên staff_activity_logs. Ai cầm được
--      tài khoản CSDL của ứng dụng là xoá được dòng "đã xem danh tính".
--   2. Khoá ngoại staff_id -> staff(id) để ON DELETE CASCADE: xoá một tài khoản
--      cán bộ là CSDL tự xoá luôn mọi dòng nhật ký của người đó. Trigger không
--      chặn được việc này — MySQL không chạy trigger cho thao tác dây chuyền
--      của khoá ngoại — nên phải đổi chính khoá ngoại.
--
-- SAU BẢN NÀY:
--   · UPDATE hay DELETE bất kỳ dòng nhật ký nào -> lỗi, câu lệnh không chạy.
--   · Xoá tài khoản cán bộ còn dòng nhật ký -> lỗi. Cán bộ nghỉ thì KHOÁ tài
--     khoản (staff.is_active = 0), không xoá — hệ thống vốn đã làm vậy, không
--     có chỗ nào trong mã máy chủ xoá cán bộ.
--
-- GIỚI HẠN — ghi rõ để không ai tưởng là tuyệt đối:
--   · Người có quyền DROP TRIGGER hoặc TRUNCATE (TRUNCATE không chạy trigger)
--     vẫn gỡ được. Tài khoản CSDL mà máy chủ ứng dụng dùng KHÔNG ĐƯỢC có quyền
--     TRIGGER, DROP, ALTER trên bảng này. Chỉ quản trị CSDL (root) giữ các quyền
--     đó, và việc gỡ trigger nằm ngoài ứng dụng.
--   · Tệp này cần chạy bằng root: tạo trigger khi bật binary log đòi quyền cao.
--
-- THỜI ĐIỂM: chạy lúc nào cũng được, không cần dừng máy chủ — mã máy chủ không
-- có câu nào sửa hay xoá nhật ký (bài quét nhat-ky-chi-ghi-them.test.js canh).
-- Chạy lại nhiều lần không báo lỗi, không đổi thêm gì.
-- CHẠY: HeidiSQL (đăng nhập root) -> chọn đúng database -> dán toàn bộ -> F9
-- ============================================================================


-- 1. Gỡ khoá ngoại ON DELETE CASCADE cũ (tên do MySQL tự đặt, nên tra theo cột)
SET @fk = (
  SELECT k.CONSTRAINT_NAME
    FROM information_schema.KEY_COLUMN_USAGE k
    JOIN information_schema.REFERENTIAL_CONSTRAINTS r
      ON r.CONSTRAINT_SCHEMA = k.CONSTRAINT_SCHEMA AND r.CONSTRAINT_NAME = k.CONSTRAINT_NAME
   WHERE k.TABLE_SCHEMA = DATABASE() AND k.TABLE_NAME = 'staff_activity_logs'
     AND k.COLUMN_NAME = 'staff_id' AND k.REFERENCED_TABLE_NAME = 'staff'
     AND r.DELETE_RULE <> 'RESTRICT'
   LIMIT 1
);
SET @sql = IF(@fk IS NULL,
  'SELECT ''Khoa ngoai staff_id da la RESTRICT (hoac khong co)'' AS ghi_chu',
  CONCAT('ALTER TABLE staff_activity_logs DROP FOREIGN KEY `', @fk, '`'));
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;

-- 2. Khoá ngoại mới: cán bộ còn dòng nhật ký thì không xoá được
SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE staff_activity_logs ADD CONSTRAINT fk_nhat_ky_can_bo FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE RESTRICT ON UPDATE RESTRICT',
    'SELECT ''Khoa ngoai fk_nhat_ky_can_bo da co'' AS ghi_chu')
  FROM information_schema.KEY_COLUMN_USAGE
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'staff_activity_logs'
    AND COLUMN_NAME = 'staff_id' AND REFERENCED_TABLE_NAME = 'staff'
);
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;

-- 3. Chặn sửa, chặn xoá. Thân trigger một câu nên không cần DELIMITER.
DROP TRIGGER IF EXISTS trg_nhat_ky_khong_sua;
CREATE TRIGGER trg_nhat_ky_khong_sua BEFORE UPDATE ON staff_activity_logs
  FOR EACH ROW SIGNAL SQLSTATE '45000'
  SET MESSAGE_TEXT = 'Nhat ky chi ghi them: khong duoc sua dong da ghi (ADR-003)';

DROP TRIGGER IF EXISTS trg_nhat_ky_khong_xoa;
CREATE TRIGGER trg_nhat_ky_khong_xoa BEFORE DELETE ON staff_activity_logs
  FOR EACH ROW SIGNAL SQLSTATE '45000'
  SET MESSAGE_TEXT = 'Nhat ky chi ghi them: khong duoc xoa dong da ghi (ADR-003)';

-- 4. Kiểm tra: phải thấy HAI trigger và khoá ngoại DELETE_RULE = RESTRICT
SELECT TRIGGER_NAME, EVENT_MANIPULATION, ACTION_TIMING
  FROM information_schema.TRIGGERS
 WHERE TRIGGER_SCHEMA = DATABASE() AND EVENT_OBJECT_TABLE = 'staff_activity_logs';

SELECT r.CONSTRAINT_NAME, r.DELETE_RULE
  FROM information_schema.REFERENTIAL_CONSTRAINTS r
 WHERE r.CONSTRAINT_SCHEMA = DATABASE() AND r.TABLE_NAME = 'staff_activity_logs';


-- ############################################################################
-- ## TỆP 24/44: database/nang_cap_v28.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP V28 — HÀNG SÀNG LỌC, NGOÀI THẨM QUYỀN, GHI CHÚ NỘI BỘ (ADR-003 việc 13–16)
-- ============================================================================
--
-- ⚠️ KHÔNG CÓ DÒNG NÀY THÌ BÁO LỖI "No database selected".
-- Tên cơ sở dữ liệu của đơn vị khác thì sửa dòng dưới cho khớp (biến DB_NAME
-- trong server/.env).
USE hop_thu_an_ninh_so;

-- VÌ SAO:
-- Mọi tin CÓ DANH TÍNH vào hàng sàng lọc trước khi xử lý (trạng thái 'received'
-- — "chờ sàng lọc"). Người sàng lọc bấm một trong bốn nút: Xác nhận (sang
-- 'processing'), Chưa xác minh (ở lại hàng, gắn nhãn), Tin giả (vào thùng rác,
-- KHÔNG khoá máy, bắt ghi lý do), Ngoài thẩm quyền (cờ ngoai_tham_quyen — phần
-- chỉ lãnh đạo xem, có từ v26). Tin ẩn danh vẫn qua hàng kiểm duyệt ẩn danh.
--
-- Bản này thêm:
--   1. submissions.chua_xac_minh_luc  — lúc bấm "Chưa xác minh" (NULL = chưa bấm)
--   2. submissions.sang_loc_boi / sang_loc_luc — ai sàng lọc, lúc nào
--   3. submissions.giu_cho_lanh_dao — tin TỐ GIÁC bị đánh "Tin giả" không tự
--      xoá sau 7 ngày trong thùng rác; giữ tới khi lãnh đạo xem qua (lãnh đạo
--      khôi phục hoặc xoá tay). Tránh mất một tố giác thật vì một lần bấm.
--   4. Bảng ghi_chu_noi_bo — ghi chú của cán bộ trên hồ sơ. Người dân tra cứu
--      không thấy. CHỈ GHI THÊM: không sửa, không xoá ghi chú (trigger), để
--      giữ đúng diễn biến xử lý. Ghi chú đi theo hồ sơ: hồ sơ bị xoá vĩnh viễn
--      thì ghi chú đi theo (khoá ngoại CASCADE — MySQL không chạy trigger cho
--      thao tác dây chuyền, nên trigger không chặn việc này).
--   5. Tin ẩn danh đã duyệt đang ở 'received' chuyển sang 'processing': từ bản
--      này 'received' nghĩa là "chờ sàng lọc", chỉ dành cho tin có danh tính;
--      duyệt tin ẩn danh đưa thẳng vào 'processing'.
--
-- THỜI ĐIỂM: dừng máy chủ -> chạy tệp này -> cập nhật mã -> khởi động lại.
-- Mã mới chạy khi chưa có cột thì các nút sàng lọc báo "chạy nang_cap_v28.sql"
-- (503), không làm gì nửa vời.
-- Chạy lại nhiều lần không báo lỗi, không đổi thêm gì.
-- CHẠY: HeidiSQL (đăng nhập root — bước 4 tạo trigger) -> chọn đúng database
--       -> dán toàn bộ -> F9
-- ============================================================================


-- 1–3. Cột trên submissions
SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE submissions ADD COLUMN chua_xac_minh_luc DATETIME NULL DEFAULT NULL COMMENT ''Lúc sàng lọc bấm Chưa xác minh (ADR-003)''',
    'SELECT ''cột chua_xac_minh_luc đã có, bỏ qua''')
  FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'submissions' AND column_name = 'chua_xac_minh_luc'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE submissions ADD COLUMN sang_loc_boi INT NULL DEFAULT NULL COMMENT ''Cán bộ sàng lọc (ADR-003)''',
    'SELECT ''cột sang_loc_boi đã có, bỏ qua''')
  FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'submissions' AND column_name = 'sang_loc_boi'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE submissions ADD COLUMN sang_loc_luc DATETIME NULL DEFAULT NULL COMMENT ''Lúc sàng lọc (ADR-003)''',
    'SELECT ''cột sang_loc_luc đã có, bỏ qua''')
  FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'submissions' AND column_name = 'sang_loc_luc'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE submissions ADD COLUMN giu_cho_lanh_dao TINYINT(1) NOT NULL DEFAULT 0 COMMENT ''Không tự xoá khỏi thùng rác, chờ lãnh đạo xem (ADR-003)''',
    'SELECT ''cột giu_cho_lanh_dao đã có, bỏ qua''')
  FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'submissions' AND column_name = 'giu_cho_lanh_dao'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;


-- 4. Ghi chú nội bộ — chỉ ghi thêm
CREATE TABLE IF NOT EXISTS ghi_chu_noi_bo (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  submission_id BIGINT NOT NULL,
  staff_id INT NOT NULL,
  noi_dung TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_ghi_chu_ho_so (submission_id, created_at),
  CONSTRAINT fk_ghi_chu_ho_so FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE CASCADE,
  CONSTRAINT fk_ghi_chu_can_bo FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TRIGGER IF EXISTS trg_ghi_chu_khong_sua;
CREATE TRIGGER trg_ghi_chu_khong_sua BEFORE UPDATE ON ghi_chu_noi_bo
  FOR EACH ROW SIGNAL SQLSTATE '45000'
  SET MESSAGE_TEXT = 'Ghi chu noi bo chi ghi them: khong duoc sua (ADR-003)';

DROP TRIGGER IF EXISTS trg_ghi_chu_khong_xoa;
CREATE TRIGGER trg_ghi_chu_khong_xoa BEFORE DELETE ON ghi_chu_noi_bo
  FOR EACH ROW SIGNAL SQLSTATE '45000'
  SET MESSAGE_TEXT = 'Ghi chu noi bo chi ghi them: khong duoc xoa (ADR-003)';


-- 5. Tin ẩn danh đã duyệt: 'received' -> 'processing' (ghi lịch sử như thủ tục)
INSERT INTO status_history (submission_id, old_status, new_status, note, changed_by)
SELECT id, 'received', 'processing', 'Nâng cấp v28: tin ẩn danh đã duyệt chuyển vào xử lý', NULL
  FROM submissions
 WHERE status = 'received' AND is_anonymous = 1 AND deleted_at IS NULL;

UPDATE submissions SET status = 'processing'
 WHERE status = 'received' AND is_anonymous = 1 AND deleted_at IS NULL;


-- 6. Kiểm tra
SELECT COUNT(*) AS so_tin_cho_sang_loc
  FROM submissions
 WHERE status = 'received' AND is_anonymous = 0 AND deleted_at IS NULL
   AND to_giac_mat = 0 AND ngoai_tham_quyen = 0;

SELECT TRIGGER_NAME, EVENT_MANIPULATION
  FROM information_schema.TRIGGERS
 WHERE TRIGGER_SCHEMA = DATABASE() AND EVENT_OBJECT_TABLE = 'ghi_chu_noi_bo';


-- ############################################################################
-- ## TỆP 25/44: database/nang_cap_v29.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP V29 — NGƯỜI DÂN BỔ SUNG THÔNG TIN TRONG 72 GIỜ (ADR-003 việc 21, 22)
-- ============================================================================
--
-- ⚠️ KHÔNG CÓ DÒNG NÀY THÌ BÁO LỖI "No database selected".
-- Tên cơ sở dữ liệu của đơn vị khác thì sửa dòng dưới cho khớp (biến DB_NAME
-- trong server/.env).
USE hop_thu_an_ninh_so;

-- VÌ SAO:
-- Người dân bổ sung nội dung, ảnh cho tin đã gửi, trong 72 giờ tính từ lúc
-- gửi, bằng mã tra cứu + mã PIN (vé phòng trao đổi). Phần bổ sung:
--   · LƯU RIÊNG, không sửa nội dung gốc — giữ đúng điều người dân nói lúc đầu
--   · ghi thời điểm; cán bộ mở hồ sơ thì đánh dấu đã đọc (tắt chấm đỏ)
--   · số lần bổ sung mỗi tin có giới hạn, đếm ATOMIC (luật 6): mỗi lần bổ sung
--     giữ một "thứ tự" riêng, khoá duy nhất (submission_id, thu_tu) — hai yêu
--     cầu cùng lúc giành cùng một thứ tự thì CSDL chỉ cho một câu thành công
--   · ảnh bổ sung nằm chung bảng submission_images, cột bo_sung_id cho biết ảnh
--     thuộc lần bổ sung nào (NULL = ảnh gửi kèm lúc đầu)
--
-- THỜI ĐIỂM: chạy lúc nào cũng được. Mã mới chạy khi chưa có bảng thì nút bổ
-- sung báo "tạm chưa nhận bổ sung" (503), phần còn lại chạy bình thường.
-- Chạy lại nhiều lần không báo lỗi, không đổi thêm gì.
-- CHẠY: HeidiSQL -> chọn đúng database -> dán toàn bộ -> F9
-- ============================================================================

CREATE TABLE IF NOT EXISTS bo_sung_thong_tin (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  submission_id BIGINT NOT NULL,
  thu_tu TINYINT UNSIGNED NOT NULL COMMENT 'Lần bổ sung thứ mấy của tin này — khoá đếm atomic',
  noi_dung TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  da_doc_luc DATETIME NULL DEFAULT NULL COMMENT 'Cán bộ mở hồ sơ lần đầu sau khi có bổ sung',
  UNIQUE KEY uq_bo_sung_thu_tu (submission_id, thu_tu),
  INDEX idx_bo_sung_chua_doc (submission_id, da_doc_luc),
  CONSTRAINT fk_bo_sung_ho_so FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE submission_images ADD COLUMN bo_sung_id BIGINT NULL DEFAULT NULL COMMENT ''Ảnh của lần bổ sung nào (NULL = gửi kèm lúc đầu)''',
    'SELECT ''cột submission_images.bo_sung_id đã có, bỏ qua''')
  FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'submission_images' AND column_name = 'bo_sung_id'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Kiểm tra
SELECT COUNT(*) AS so_bo_sung FROM bo_sung_thong_tin;


-- ############################################################################
-- ## TỆP 26/44: database/nang_cap_v30.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP V30 — CẢNH BÁO SỐ ĐƠN ĐỘT BIẾN THEO ĐỊA BÀN (ADR-003 việc 25)
-- ============================================================================
--
-- ⚠️ KHÔNG CÓ DÒNG NÀY THÌ BÁO LỖI "No database selected".
-- Tên cơ sở dữ liệu của đơn vị khác thì sửa dòng dưới cho khớp (biến DB_NAME
-- trong server/.env).
USE hop_thu_an_ninh_so;

-- VÌ SAO:
-- Số tin của một địa bàn trong 30 phút vượt hẳn mức thường thì báo cán bộ xem.
-- Đột biến có thể là phá hoại, cũng có thể là sự việc thật nhiều người cùng báo
-- (cháy, ẩu đả lớn) — nên CHỈ CẢNH BÁO, không tự chặn (server/src/lib/dot-bien.js).
--
-- Mỗi địa bàn tối đa MỘT cảnh báo cho mỗi khung 30 phút: khoá duy nhất
-- (ward_id, khung) — nhiều tin đến cùng lúc thì CSDL chỉ cho một câu ghi cảnh
-- báo thành công, không ra hàng loạt cảnh báo trùng.
--
-- THỜI ĐIỂM: chạy lúc nào cũng được. Chưa có bảng thì máy chủ bỏ qua bước cảnh
-- báo, không ảnh hưởng việc nhận tin. Chạy lại nhiều lần không báo lỗi.
-- CHẠY: HeidiSQL -> chọn đúng database -> dán toàn bộ -> F9
-- ============================================================================

CREATE TABLE IF NOT EXISTS canh_bao_dot_bien (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  ward_id INT NOT NULL,
  khung BIGINT NOT NULL COMMENT 'Số thứ tự khung 30 phút (thời điểm / 30 phút) — chống trùng',
  so_tin INT NOT NULL,
  nguong INT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_dot_bien_khung (ward_id, khung),
  INDEX idx_dot_bien_luc (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SELECT COUNT(*) AS so_canh_bao FROM canh_bao_dot_bien;


-- ############################################################################
-- ## TỆP 27/44: database/nang_cap_v31.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP V31 — ĐƯỜNG HAY NGẬP: CÁN BỘ BÁO "ĐANG NGẬP / HẾT NGẬP" TRÊN TRANG ĐIỂM ĐEN
-- ============================================================================
--
-- ⚠️ CHỌN SẴN database của web trước khi chạy (tệp không tự chọn database — chạy
-- nhầm vào database khác là lỗi "No database selected" hoặc đổi nhầm nơi).
--
-- VÌ SAO:
-- Google Maps không có dịch vụ nào trả về "đường nào đang ngập" cho web khác lấy.
-- Nên danh sách tuyến ngập do CÁN BỘ giữ: đánh dấu trước các tuyến hay ngập, rồi
-- bấm "Đang ngập" / "Hết ngập" mỗi khi có mưa lớn. Người dân thấy trạng thái đó
-- trên trang Điểm đen giao thông, kèm nút chỉ đường bằng Google Maps.
--
-- THÊM HAI CỘT vào traffic_hotspots:
--   loai               'tai_nan' (điểm đen tai nạn, như cũ) | 'ngap' (đường hay ngập)
--   ngap_xac_nhan_luc  lúc cán bộ XÁC NHẬN lần cuối là đang ngập; NULL = không có
--                      xác nhận. Không có cột "đang ngập" riêng: máy chủ chỉ coi là
--                      đang ngập khi xác nhận còn trong 12 giờ, nên quên bấm "Hết
--                      ngập" thì trang tự hết báo sau 12 giờ, không treo báo sai mãi.
--
-- THỜI ĐIỂM: chạy trước hay sau khi cập nhật mã đều được. Mã mới chạy khi chưa có
-- hai cột thì trang người dân vẫn hiện điểm tai nạn như cũ (không có phần ngập).
-- Chạy lại nhiều lần không báo lỗi, không đổi thêm gì. Dữ liệu cũ giữ nguyên:
-- mọi điểm đang có mặc định là 'tai_nan'.
-- ============================================================================

SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE traffic_hotspots ADD COLUMN loai ENUM(''tai_nan'',''ngap'') NOT NULL DEFAULT ''tai_nan'' COMMENT ''tai_nan = điểm đen tai nạn; ngap = đường hay ngập''',
    'SELECT ''cột loai đã có, bỏ qua''')
  FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'traffic_hotspots' AND column_name = 'loai'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE traffic_hotspots ADD COLUMN ngap_xac_nhan_luc DATETIME NULL DEFAULT NULL COMMENT ''Lúc cán bộ xác nhận đang ngập lần cuối; NULL = không xác nhận''',
    'SELECT ''cột ngap_xac_nhan_luc đã có, bỏ qua''')
  FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'traffic_hotspots' AND column_name = 'ngap_xac_nhan_luc'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- KIỂM TRA: phải ra 2 dòng (loai, ngap_xac_nhan_luc)
SELECT column_name AS cot_moi, column_type AS kieu
  FROM information_schema.columns
 WHERE table_schema = DATABASE() AND table_name = 'traffic_hotspots'
   AND column_name IN ('loai', 'ngap_xac_nhan_luc');


-- ############################################################################
-- ## TỆP 28/44: database/nang_cap_v32.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP V32 — SỬA: TỆP WORD (.docx) NGƯỜI DÂN GỬI KÈM BỊ MẤT KHI LƯU
-- ============================================================================
--
-- ⚠️ CHỌN SẴN database của web trước khi chạy (tệp không tự chọn database).
--
-- LỖI: cột submission_images.mime_type là VARCHAR(50), mà kiểu tệp Word
--   application/vnd.openxmlformats-officedocument.wordprocessingml.document
-- dài 71 ký tự. MySQL ở chế độ chặt (mặc định của MySQL 8 và MariaDB) từ chối
-- cả dòng. Máy chủ bắt lỗi và bỏ qua để không chặn ý kiến, nên tệp Word — và mọi
-- tài liệu xếp sau nó trong cùng tin — KHÔNG được lưu, trong khi người dân vẫn
-- thấy "gửi thành công". PDF và ảnh không bị (kiểu tệp ngắn).
--
-- SỬA: nới cột lên VARCHAR(100). Tệp Word đã mất trước đây KHÔNG lấy lại được.
--
-- THỜI ĐIỂM: chạy càng sớm càng tốt — trước khi chạy, tệp Word gửi kèm vẫn mất.
-- Chạy lại nhiều lần không báo lỗi: cột đã đủ dài thì bỏ qua (không dựng lại bảng).
-- Bảng submission_images chứa cả ảnh base64 nên lần đầu có thể mất vài giây.
-- ============================================================================

SET @sql = (
  SELECT IF(MAX(character_maximum_length) < 100,
    'ALTER TABLE submission_images MODIFY COLUMN mime_type VARCHAR(100) NULL DEFAULT NULL',
    'SELECT ''cột mime_type đã đủ dài, bỏ qua''')
  FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'submission_images' AND column_name = 'mime_type'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- KIỂM TRA: phải ra mime_type | varchar(100)
SELECT column_name AS cot, column_type AS kieu
  FROM information_schema.columns
 WHERE table_schema = DATABASE() AND table_name = 'submission_images' AND column_name = 'mime_type';


-- ############################################################################
-- ## TỆP 29/44: database/nang_cap_v33.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP V33 — TRÍCH CHỮ TỆP ĐÍNH KÈM (OCR NỘI BỘ) ĐỂ CÁN BỘ ĐỌC VÀ TÌM (ADR-005)
-- ============================================================================
--
-- ⚠️ CHỌN SẴN database của web trước khi chạy (tệp không tự chọn database).
--
-- VÌ SAO:
-- Người dân gửi kèm đơn Word, PDF, ảnh chụp giấy tờ. Cán bộ muốn đọc nhanh và tìm
-- được (biển số, tên đường, số giấy tờ) mà không phải tải từng tệp về mở. Máy chủ
-- trích chữ ra (Word đọc thẳng, PDF đọc lớp chữ, ảnh và PDF scan thì OCR — chạy
-- ngay trên máy chủ, không gửi tệp ra dịch vụ ngoài), chuẩn hoá, lưu ở đây.
--
-- MỘT DÒNG CHO MỖI TỆP (khoá duy nhất tep_id). XOÁ TỆP HAY XOÁ HỒ SƠ LÀ XOÁ LUÔN
-- CHỮ ĐÃ TRÍCH (ON DELETE CASCADE): chữ trích là bản sao nội dung tệp, không được
-- sống lâu hơn tệp gốc.
--
--   trang_thai     cho | dang_lam | xong | loi
--   ngon_ngu       ngôn ngữ OCR cán bộ chọn khi trích lại; NULL = máy tự chọn
--   ngon_ngu_dung  ngôn ngữ thật sự đã dùng (vie | eng | vie+eng)
--   phuong_phap    docx | pdf_chu | ocr_pdf | ocr_anh
--   noi_dung       chữ đã chuẩn hoá (Unicode NFC, phông .VnTime đã chuyển)
--   noi_dung_tim   bản không dấu, chữ thường — để tìm "huynh van luy" ra "Huỳnh Văn Lũy"
--   do_tin_cay     độ tin cậy OCR 0–100 (NULL với Word, PDF có lớp chữ)
--   ghi_chu        lý do lỗi, hoặc lưu ý (chỉ đọc N trang đầu...)
--
-- TÀI KHOẢN MYSQL QUYỀN HẸP: máy chủ dùng tài khoản chỉ được cấp quyền TỪNG BẢNG
-- thì cấp thêm cho bảng mới (thay tên database, tài khoản cho đúng), không thì trang
-- hồ sơ báo "chưa bật trích chữ" dù đã chạy tệp này:
--   GRANT SELECT, INSERT, UPDATE, DELETE ON <database>.trich_chu_tep TO '<tài khoản>'@'<máy>';
--
-- THỜI ĐIỂM: chạy trước hay sau khi cập nhật mã đều được. Mã mới chạy khi chưa có
-- bảng thì trang hồ sơ báo "chưa bật trích chữ", tìm kiếm chạy như cũ.
-- Chạy lại nhiều lần không báo lỗi, không đổi dữ liệu đã có.
-- ============================================================================

CREATE TABLE IF NOT EXISTS trich_chu_tep (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  tep_id BIGINT NOT NULL COMMENT 'submission_images.id',
  submission_id BIGINT NOT NULL,
  trang_thai ENUM('cho','dang_lam','xong','loi') NOT NULL DEFAULT 'cho',
  ngon_ngu VARCHAR(10) NULL DEFAULT NULL,
  ngon_ngu_dung VARCHAR(10) NULL DEFAULT NULL,
  phuong_phap VARCHAR(20) NULL DEFAULT NULL,
  noi_dung MEDIUMTEXT NULL,
  noi_dung_tim MEDIUMTEXT NULL,
  do_tin_cay TINYINT UNSIGNED NULL DEFAULT NULL,
  so_trang INT NULL DEFAULT NULL,
  da_chuyen_tcvn3 TINYINT(1) NOT NULL DEFAULT 0,
  ghi_chu VARCHAR(500) NULL DEFAULT NULL,
  yeu_cau_boi INT NULL DEFAULT NULL COMMENT 'cán bộ yêu cầu trích lần cuối',
  tao_luc DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  cap_nhat_luc DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_trich_chu_tep (tep_id),
  KEY idx_trich_chu_ho_so (submission_id),
  KEY idx_trich_chu_hang_doi (trang_thai, id),
  CONSTRAINT fk_trich_chu_tep FOREIGN KEY (tep_id) REFERENCES submission_images(id) ON DELETE CASCADE,
  CONSTRAINT fk_trich_chu_ho_so FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- KIỂM TRA: phải ra 1 dòng trich_chu_tep
SELECT table_name AS bang_moi FROM information_schema.tables
 WHERE table_schema = DATABASE() AND table_name = 'trich_chu_tep';


-- ############################################################################
-- ## TỆP 30/44: database/nang_cap_v34.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP V34 — NGƯỠNG MƯA RIÊNG CHO TỪNG ĐƯỜNG HAY NGẬP, HỌC TỪ CÁC LẦN BÁO NGẬP
-- ============================================================================
--
-- ⚠️ CHỌN SẴN database của web trước khi chạy (tệp không tự chọn database).
--
-- VÌ SAO: dự báo mưa (P51) dùng ngưỡng của ngành khí tượng — ngưỡng cả nước.
-- Mỗi tuyến ngập ở một mức mưa khác nhau (cống, độ trũng, triều). Hai bảng này cho
-- hệ thống học từ chính địa bàn:
--
--   ngap_theo_mua      mỗi lần cán bộ bấm "Đang ngập", máy ghi lượng mưa lúc đó
--                      (mưa dồn 3 giờ lớn nhất trong 12 giờ trước, tổng 12 giờ — số
--                      của mô hình thời tiết Open-Meteo). Từ 3 lần trở lên trang cán
--                      bộ GỢI Ý ngưỡng cho tuyến.
--   nguong_ngap_duong  ngưỡng riêng LÃNH ĐẠO đặt cho tuyến (mm mưa dồn 3 giờ). Có
--                      ngưỡng thì dự báo báo "nguy cơ ngập" cho tuyến khi mưa dồn 3
--                      giờ đạt ngưỡng; không có thì theo mức chung như trước.
--
-- Xoá đường khỏi danh sách là xoá luôn ngưỡng và lịch sử của nó (ON DELETE CASCADE).
--
-- TÀI KHOẢN MYSQL QUYỀN HẸP (cấp quyền từng bảng): cấp thêm cho hai bảng mới:
--   GRANT SELECT, INSERT, UPDATE, DELETE ON <database>.nguong_ngap_duong TO '<tài khoản>'@'<máy>';
--   GRANT SELECT, INSERT ON <database>.ngap_theo_mua TO '<tài khoản>'@'<máy>';
--
-- THỜI ĐIỂM: chạy trước hay sau khi cập nhật mã đều được; chưa chạy thì mọi tuyến
-- theo mức chung, không ghi lịch sử. Chạy lại nhiều lần không lỗi, không đổi dữ liệu.
-- ============================================================================

CREATE TABLE IF NOT EXISTS nguong_ngap_duong (
  hotspot_id INT NOT NULL,
  nguong_mua_3h SMALLINT UNSIGNED NOT NULL COMMENT 'mm mưa dồn 3 giờ từ đó tuyến có nguy cơ ngập',
  cap_nhat_boi INT NULL DEFAULT NULL,
  cap_nhat_luc DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (hotspot_id),
  CONSTRAINT fk_nguong_ngap_duong FOREIGN KEY (hotspot_id) REFERENCES traffic_hotspots(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ngap_theo_mua (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  hotspot_id INT NOT NULL,
  xac_nhan_luc DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  mua_3h_lon_nhat DECIMAL(6,1) NULL DEFAULT NULL COMMENT 'mưa dồn 3 giờ lớn nhất trong 12 giờ trước lúc báo ngập',
  mua_12h DECIMAL(6,1) NULL DEFAULT NULL COMMENT 'tổng mưa 12 giờ trước lúc báo ngập',
  staff_id INT NULL DEFAULT NULL,
  KEY idx_ngap_theo_mua (hotspot_id, xac_nhan_luc),
  CONSTRAINT fk_ngap_theo_mua FOREIGN KEY (hotspot_id) REFERENCES traffic_hotspots(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- KIỂM TRA: phải ra 2 dòng
SELECT table_name AS bang_moi FROM information_schema.tables
 WHERE table_schema = DATABASE() AND table_name IN ('nguong_ngap_duong', 'ngap_theo_mua');


-- ############################################################################
-- ## TỆP 31/44: database/nang_cap_v35.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP V35 — GHI LẠI TỆP ĐÍNH KÈM KHÔNG NHẬN ĐƯỢC (BUG-035)
-- ============================================================================
--
-- ⚠️ CHỌN SẴN database của web trước khi chạy (tệp không tự chọn database).
--
-- VÌ SAO: tệp người dân gửi kèm bị máy chặn (kiểm an toàn) hoặc lưu lỗi trước đây
-- bị bỏ âm thầm — người dân tưởng chứng cứ đã tới, cán bộ không biết từng có tệp.
-- Nay người dân được báo ngay lúc gửi, và bảng này giữ dấu cho cán bộ: "người gửi
-- có đính 1 tệp PDF nhưng hệ thống không nhận được — lý do". Cán bộ biết để liên
-- hệ xin lại (qua khung trao đổi) hoặc hẹn người dân mang bản giấy.
--
-- KHÔNG LƯU TÊN TỆP, KHÔNG LƯU NỘI DUNG TỆP: tên do máy người dân đặt, hay chứa họ
-- tên ("Don_Nguyen_Van_A.pdf") — tin ẩn danh mà lộ tên qua đây là hỏng lời hứa ẩn
-- danh. Tên tệp chỉ trả về cho chính trình duyệt người gửi, không ghi ở đâu cả.
--
-- Xoá hồ sơ là xoá luôn các dòng này (ON DELETE CASCADE).
--
-- TÀI KHOẢN MYSQL QUYỀN HẸP (cấp quyền từng bảng): cấp thêm cho bảng mới:
--   GRANT SELECT, INSERT ON <database>.tep_khong_nhan TO '<tài khoản>'@'<máy>';
--
-- THỜI ĐIỂM: chạy trước hay sau khi cập nhật mã đều được. Chưa chạy thì người dân
-- vẫn được báo lúc gửi, nhưng cán bộ không thấy dấu (máy chủ ghi lỗi ra log).
-- Chạy lại nhiều lần không lỗi, không đổi dữ liệu.
-- ============================================================================

CREATE TABLE IF NOT EXISTS tep_khong_nhan (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  submission_id BIGINT NOT NULL,
  bo_sung_id BIGINT NULL DEFAULT NULL COMMENT 'Lần bổ sung đã gửi kèm tệp này; NULL = gửi lúc đầu',
  loai ENUM('anh','tai_lieu') NOT NULL,
  ly_do VARCHAR(300) NOT NULL COMMENT 'Lý do không nhận — đúng câu đã báo cho người dân',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_tep_khong_nhan (submission_id),
  CONSTRAINT fk_tep_khong_nhan FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- KIỂM TRA: phải ra 1 dòng
SELECT table_name AS bang_moi FROM information_schema.tables
 WHERE table_schema = DATABASE() AND table_name = 'tep_khong_nhan';


-- ############################################################################
-- ## TỆP 32/44: database/nang_cap_v36.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP V36 — LƯU ĐƯỢC THIẾT BỊ TIN CẬY (MÁY KI-ỐT DÙNG CHUNG) (ND-028)
-- ============================================================================
--
-- ⚠️ CHỌN SẴN database của web trước khi chạy (tệp không tự chọn database).
--
-- VÌ SAO: lãnh đạo đánh dấu máy ki-ốt ở trụ sở là "thiết bị tin cậy" để một người
-- gửi tin rác không khoá máy dùng chung của mọi người sau đó. Máy chủ ghi dòng
-- blacklists.kind = 'trusted_device', nhưng cột chỉ khai ENUM('device','ip')
-- (nang_cap_v12.sql):
--   · MySQL chế độ nghiêm ngặt (mặc định của MySQL 8, Aiven): câu INSERT bị từ
--     chối "Data truncated for column 'kind'" — không đánh dấu được máy nào.
--   · Chế độ không nghiêm ngặt: dòng được ghi với kind = '' (chuỗi rỗng). Câu tra
--     "kind = 'trusted_device'" khi đi qua chỉ mục lại khớp TÌNH CỜ dòng rỗng (MySQL
--     đổi hằng không hợp lệ thành chỉ số 0), khi không đi qua chỉ mục thì không khớp
--     — máy ki-ốt lúc được miễn khoá, lúc không.
-- Bộ kiểm thử chạy SQLite (không có ENUM) nên không thấy; kiểm trên MySQL 8 thật ở
-- phiên P60.
--
-- LÀM GÌ:
--   1. Nới ENUM thêm 'trusted_device' (thêm vào CUỐI để chỉ số của 'device', 'ip'
--      giữ nguyên — không đụng dữ liệu đang có).
--   2. Khôi phục dòng tin cậy đã bị ghi thành chuỗi rỗng. Bắt buộc làm cùng bước 1:
--      nới ENUM xong thì hằng 'trusted_device' có chỉ số riêng, không còn khớp tình
--      cờ dòng rỗng nữa — bỏ bước này là máy đang được miễn khoá sẽ mất miễn khoá.
--      Chỉ đổi dòng rỗng có hạn rất xa (máy chủ ghi 100 năm cho thiết bị tin cậy;
--      khoá thiết bị thật chỉ 24 giờ hoặc 30 ngày).
--
-- QUYỀN: cần quyền ALTER trên bảng blacklists — chạy bằng tài khoản quản trị CSDL,
-- không phải tài khoản quyền hẹp của máy chủ.
--
-- THỜI ĐIỂM: chạy trước hay sau khi cập nhật mã đều được; không cần dừng máy chủ.
-- Chạy lại nhiều lần không lỗi, không đổi thêm gì. Sao lưu trước như mọi lần.
-- ============================================================================

-- 1. Nới cột (giữ NOT NULL như cũ)
ALTER TABLE blacklists
  MODIFY COLUMN kind ENUM('device','ip','trusted_device') NOT NULL;

-- 2. Khôi phục dòng tin cậy bị ghi rỗng ở máy chạy chế độ không nghiêm ngặt
UPDATE blacklists SET kind = 'trusted_device'
 WHERE kind = '' AND expires_at > DATE_ADD(NOW(), INTERVAL 50 YEAR);

-- KIỂM TRA:
--   · Dòng đầu phải ra enum('device','ip','trusted_device').
--   · con_dong_rong phải ra 0. Ra số khác 0: còn dòng kind rỗng có hạn ngắn — không
--     phải thiết bị tin cậy, KHÔNG chặn ai; báo người phụ trách xem tay.
SELECT column_type AS cot_kind FROM information_schema.columns
 WHERE table_schema = DATABASE() AND table_name = 'blacklists' AND column_name = 'kind';
SELECT COUNT(*) AS thiet_bi_tin_cay FROM blacklists WHERE kind = 'trusted_device';
SELECT COUNT(*) AS con_dong_rong FROM blacklists WHERE kind = '';


-- ############################################################################
-- ## TỆP 33/44: database/nang_cap_v37.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP V37 — ĐẾM LẦN THỬ MÃ PIN PHÒNG TRAO ĐỔI THEO HỒ SƠ (BUG-040)
-- ============================================================================
--
-- ⚠️ CHỌN SẴN database của web trước khi chạy (tệp không tự chọn database).
--
-- VÌ SAO: giới hạn thử PIN cũ chỉ tính theo IP — thuê nhiều IP là dò tiếp được
-- trên cùng một hồ sơ. Bảng này đếm theo HỒ SƠ: 10 lần sai trong 24 giờ thì tạm
-- khoá mở phòng của hồ sơ đó (server/src/lib/khoa-mo-phong.js).
--
-- ⚠️ BẮT BUỘC chạy trước khi cập nhật mã máy chủ: thiếu bảng thì máy chủ KHÔNG
-- mở phòng trao đổi cho ai (cố ý — không đếm được lần thử thì không cho thử).
-- Tra cứu tiến độ và gửi ý kiến không bị ảnh hưởng.
--
-- Không lưu IP, không lưu PIN đã thử — chỉ số lần và mốc bắt đầu đếm.
-- Chạy lại nhiều lần không sao (IF NOT EXISTS).
-- QUYỀN: cần quyền CREATE — chạy bằng tài khoản quản trị CSDL.
-- ============================================================================

CREATE TABLE IF NOT EXISTS khoa_mo_phong (
  submission_id BIGINT   NOT NULL PRIMARY KEY COMMENT 'Hồ sơ bị thử PIN',
  so_lan        INT      NOT NULL DEFAULT 0  COMMENT 'Số lượt thử SAI trong cửa sổ hiện tại (lượt đúng được trả lại)',
  dem_tu        DATETIME NOT NULL             COMMENT 'Bắt đầu cửa sổ 24 giờ',
  CONSTRAINT fk_khoa_mo_phong_submission FOREIGN KEY (submission_id)
    REFERENCES submissions (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='BUG-040: chống dò mã PIN phòng trao đổi theo hồ sơ';


-- ############################################################################
-- ## TỆP 34/44: database/nang_cap_v38.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP V38 — XÁC MINH SỐ ĐIỆN THOẠI BẰNG MÃ GỬI QUA ZALO / SMS (P86)
-- ============================================================================
--
-- ⚠️ CHỌN SẴN database của web trước khi chạy (tệp không tự chọn database).
--
-- Hai bảng:
--   · ma_xac_minh_sdt — mã 6 số đã gửi. KHÔNG lưu số điện thoại (chỉ bản băm
--     HMAC như sender_phone_hash), KHÔNG lưu mã (băm scrypt như PIN phòng trao
--     đổi). Mã sống 5 phút, sai 5 lần là huỷ.
--   · dem_gioi_han — bộ đếm giới hạn dùng chung (theo số, theo mạng, trần tin
--     mỗi ngày). Đếm bằng một câu UPDATE có điều kiện (atomic, luật 6) — gửi dồn
--     song song không lọt quá trần, nên không ai làm anh mất quá số tiền trần.
--
-- Chưa chạy tệp này thì máy chủ không gửi mã (503) — gửi ý kiến vẫn bình thường.
--
-- ⚠️ TỪ P118 TỆP NÀY BẮT BUỘC (ND-100): đăng nhập cán bộ đếm lần sai trong bảng
-- dem_gioi_han (BUG-052, BUG-054, BUG-056). Thiếu bảng thì MỌI lượt đăng nhập cán bộ
-- trả 500 — đóng an toàn, không mở cửa; nhật ký máy chủ in "Lỗi đăng nhập: Table
-- '...dem_gioi_han' doesn't exist". Kho chép từ bản đang chạy (đã tới v40) có sẵn bảng.
-- Chạy lại nhiều lần không sao (IF NOT EXISTS). QUYỀN: cần quyền CREATE.
-- ============================================================================

CREATE TABLE IF NOT EXISTS ma_xac_minh_sdt (
  id          BIGINT   NOT NULL AUTO_INCREMENT PRIMARY KEY,
  sdt_bam     CHAR(64) NOT NULL COMMENT 'HMAC số điện thoại (lib/crypto.js hashPhone) — không lưu số thật',
  ma_bam      VARCHAR(255) NOT NULL COMMENT 'scrypt của mã 6 số (lib/bam-pin.js) — không lưu mã thật',
  kenh        VARCHAR(20) NOT NULL COMMENT 'Kênh đã gửi: zalo | sms | thu',
  het_han     DATETIME NOT NULL,
  so_lan_sai  INT      NOT NULL DEFAULT 0,
  da_dung     TINYINT(1) NOT NULL DEFAULT 0,
  tao_luc     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_ma_xac_minh_sdt (sdt_bam, da_dung, het_han)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='P86: mã xác minh số điện thoại (không lưu số, không lưu mã)';

CREATE TABLE IF NOT EXISTS dem_gioi_han (
  khoa    VARCHAR(100) NOT NULL PRIMARY KEY COMMENT 'loại:đối tượng đã băm, vd sdt-gio:<băm>, tran-ngay:2026-10-21',
  so      INT      NOT NULL DEFAULT 0,
  het_han DATETIME NOT NULL,
  KEY idx_dem_gioi_han_het_han (het_han)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='P86: bộ đếm giới hạn atomic dùng chung';


-- ############################################################################
-- ## TỆP 35/44: database/nang_cap_v39.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP V39 — NHÃN "ĐÃ XÁC MINH SỐ ĐIỆN THOẠI" CHO TIN CÓ DANH TÍNH (P89)
-- ============================================================================
--
-- ⚠️ CHỌN SẴN database của web trước khi chạy (tệp không tự chọn database).
--
-- VÌ SAO CỘT MỚI: cột cũ is_verified_otp ghi 1 cho MỌI tin có tên (thực chất là
-- "có danh tính"), dùng lại thì mọi tin cũ hiện "đã xác minh". Cột mới:
--   NULL = tin gửi trước khi có tính năng / tin ẩn danh
--   0    = có tên, người gửi KHÔNG nhập mã xác nhận gửi về số
--   1    = người gửi đã nhập đúng mã gửi về số đó (Zalo/SMS) — là chủ số
--
-- Chưa chạy tệp này thì máy chủ vẫn nhận ý kiến bình thường, chỉ không lưu nhãn.
-- Chạy lại nhiều lần không sao. QUYỀN: cần quyền ALTER trên bảng submissions.
-- ============================================================================

SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE submissions ADD COLUMN sdt_xac_minh TINYINT(1) NULL DEFAULT NULL COMMENT ''1 = người gửi đã nhập đúng mã gửi về số (Zalo/SMS) — P89''',
    'SELECT ''cột sdt_xac_minh đã có, bỏ qua''')
  FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'submissions' AND column_name = 'sdt_xac_minh'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;


-- ############################################################################
-- ## TỆP 36/44: database/nang_cap_v40.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- NÂNG CẤP V40 — GỬI LẠI CÙNG MỘT LẦN KHÔNG TẠO ĐƠN TRÙNG (P91)
-- ============================================================================
--
-- ⚠️ CHỌN SẴN database của web trước khi chạy (tệp không tự chọn database).
--
-- VÌ SAO: giao diện sẽ tự gửi lại khi mạng chập chờn hoặc khi có mạng trở lại.
-- Mạng đứt ĐÚNG lúc máy chủ đã lưu đơn mà chưa kịp trả lời thì lần gửi lại bị chặn
-- trùng nội dung -> người dân mất mã tra cứu và PIN phòng trao đổi. Mỗi lần gửi
-- mang một mã ngẫu nhiên; ba cột dưới nhớ mã đó đã thành đơn nào.
--
--   lan_gui_bam  băm HMAC của mã lần gửi (UNIQUE — ghi cùng câu INSERT đơn, nên
--                đơn và mã cùng có hoặc cùng không)
--   lan_gui_dau  dấu vân của cả lần gửi — cùng mã mà khác nội dung thì không trả lại
--   lan_gui_xong 1 = lần đầu đã lưu xong tệp; chưa có thì lần gửi lại không báo "đã nhận đủ tệp"
-- Chỉ là băm của một mã ngẫu nhiên dùng một lần: không nối được với gì. Máy chủ tự
-- xoá ba cột sau 24 giờ (bộ dọn dấu nối), và ngay khi xoá danh tính.
--
-- Chưa chạy tệp này thì máy chủ vẫn nhận ý kiến bình thường, chỉ không nhận ra lần
-- gửi lại. Chạy lại nhiều lần không sao. QUYỀN: cần quyền ALTER, DROP.
-- ============================================================================

SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE submissions ADD COLUMN lan_gui_bam CHAR(64) NULL DEFAULT NULL COMMENT ''băm mã lần gửi (P91) — tự xoá sau 24 giờ''',
    'SELECT ''cột lan_gui_bam đã có, bỏ qua''')
  FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'submissions' AND column_name = 'lan_gui_bam'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE submissions ADD COLUMN lan_gui_dau CHAR(64) NULL DEFAULT NULL COMMENT ''dấu vân lần gửi (P91) — tự xoá sau 24 giờ''',
    'SELECT ''cột lan_gui_dau đã có, bỏ qua''')
  FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'submissions' AND column_name = 'lan_gui_dau'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE submissions ADD COLUMN lan_gui_xong TINYINT(1) NULL DEFAULT NULL COMMENT ''1 = lần gửi đầu đã lưu xong tệp (P91)''',
    'SELECT ''cột lan_gui_xong đã có, bỏ qua''')
  FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'submissions' AND column_name = 'lan_gui_xong'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE submissions ADD UNIQUE KEY uq_lan_gui_bam (lan_gui_bam)',
    'SELECT ''chỉ mục uq_lan_gui_bam đã có, bỏ qua''')
  FROM information_schema.statistics
  WHERE table_schema = DATABASE() AND table_name = 'submissions' AND index_name = 'uq_lan_gui_bam'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Bản đầu của P91 (chỉ có trên nhánh làm việc, chưa phát hành) dùng một bảng giữ mã
-- riêng — bỏ vì đơn và mã có thể lệch nhau khi CSDL rớt giữa chừng. Bảng chỉ chứa băm.
DROP TABLE IF EXISTS lan_gui_y_kien;


-- ############################################################################
-- ## TỆP 37/44: database/nang_cap_v41.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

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


-- ############################################################################
-- ## TỆP 38/44: database/nang_cap_v42.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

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


-- ############################################################################
-- ## TỆP 39/44: database/nang_cap_v43.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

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


-- ############################################################################
-- ## TỆP 40/44: database/nang_cap_v44.sql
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
-- ## TỆP 41/44: database/nang_cap_v45.sql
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
-- ## TỆP 42/44: database/nang_cap_v46.sql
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
-- ## TỆP 43/44: database/doi_dia_ban_chanh_hiep.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- CHUYỂN ĐỊA BÀN SANG PHƯỜNG CHÁNH HIỆP, THÀNH PHỐ HỒ CHÍ MINH
-- ============================================================================
--
-- ⚠️ ĐỊA GIỚI HÀNH CHÍNH HIỆN HÀNH
--
-- Từ 01/7/2025, theo Nghị quyết 202/2025/QH15, toàn bộ tỉnh Bình Dương sáp
-- nhập vào Thành phố Hồ Chí Minh. TỈNH BÌNH DƯƠNG KHÔNG CÒN TỒN TẠI.
--
-- Phường Chánh Hiệp được lập theo Nghị quyết 1685/NQ-UBTVQH15, từ toàn bộ
-- phường Định Hoà và phường Tương Bình Hiệp cũ của thành phố Thủ Dầu Một,
-- nay trực thuộc Thành phố Hồ Chí Minh. Trụ sở đặt tại Tương Bình Hiệp cũ.
--
-- Vì hệ thống mang tên cơ quan công an nên ghi "tỉnh Bình Dương" là sai địa
-- giới hiện hành — tệp này dùng tên đúng.
--
-- ⚠️ ĐỊA BÀN NAY LÀ KHU PHỐ, KHÔNG PHẢI PHƯỜNG
--
-- Trước đây hệ thống phục vụ cấp thị xã nên bảng wards chứa các phường/xã.
-- Nay phục vụ cấp phường, nên bảng này chứa các KHU PHỐ trong phường Chánh
-- Hiệp. Tên bảng giữ nguyên để không phải sửa mã.
--
-- ⚠️ TOẠ ĐỘ LÀ SỐ GẦN ĐÚNG, cán bộ nên chỉnh lại cho khớp thực địa: mở Google
--    Maps, bấm chuột phải vào trung tâm khu phố, chép dãy số hiện ra.
--
-- CHẠY: HeidiSQL -> dán toàn bộ -> F9. Chạy lại nhiều lần không sao.
-- ============================================================================

USE hop_thu_an_ninh_so;


-- ---------------------------------------------------------------------------
-- 1. XOÁ ĐỊA BÀN CŨ
-- ---------------------------------------------------------------------------
--
-- ⚠️ Ý kiến đã gửi có tham chiếu tới địa bàn. Gỡ tham chiếu trước rồi mới xoá,
--    nếu không khoá ngoại chặn lại và câu lệnh hỏng giữa chừng.
--    Ý kiến cũ sẽ không còn gắn địa bàn — chấp nhận được vì địa bàn cũ nay
--    không còn thuộc đơn vị này nữa.

UPDATE submissions SET ward_id = NULL WHERE ward_id IS NOT NULL;
UPDATE qr_points SET ward_id = NULL WHERE ward_id IS NOT NULL;
DELETE FROM incident_groups;
DELETE FROM wards;
ALTER TABLE wards AUTO_INCREMENT = 1;


-- ---------------------------------------------------------------------------
-- 2. NẠP KHU PHỐ CỦA PHƯỜNG CHÁNH HIỆP
-- ---------------------------------------------------------------------------

INSERT INTO wards (name, lat, lng, display_order) VALUES
  ('Khu phố Tương Bình Hiệp',  11.0180000, 106.6480000, 1),
  ('Khu phố Chánh Thiện',      11.0135000, 106.6520000, 2),
  ('Khu phố Chánh Lộc',        11.0090000, 106.6555000, 3),
  ('Khu phố Định Hoà',         11.0245000, 106.6600000, 4),
  ('Khu phố Hoà Long',         11.0300000, 106.6455000, 5),
  ('Khu phố Bình Hoà',         11.0060000, 106.6420000, 6),
  ('Khu phố Bình Đức',         11.0215000, 106.6390000, 7),
  ('Khu phố Bình Hiệp',        11.0150000, 106.6640000, 8);


-- ---------------------------------------------------------------------------
-- 3. ĐỔI TÊN ĐƠN VỊ TRONG BẢNG CẤU HÌNH
-- ---------------------------------------------------------------------------
--
-- Cột tên là `key` và `value` — phải bọc dấu huyền vì "key" là từ khoá MySQL.

UPDATE system_settings
   SET `value` = 'Điểm Chạm An Ninh'
 WHERE `key` = 'site_name';


-- ---------------------------------------------------------------------------
-- 4. DỌN DỮ LIỆU CŨ GẮN VỚI ĐỊA BÀN CŨ
-- ---------------------------------------------------------------------------
--
-- Tin tức và điểm đen giao thông của địa bàn cũ không còn đúng với đơn vị mới.
-- Ẩn đi thay vì xoá, để còn tra lại được nếu cần.

UPDATE news SET is_published = 0
 WHERE title LIKE '%Tân Châu%' OR content LIKE '%Tân Châu%'
    OR title LIKE '%An Giang%' OR content LIKE '%An Giang%';

UPDATE traffic_hotspots SET is_published = 0 WHERE 1 = 1;


-- ---------------------------------------------------------------------------
-- KIỂM TRA SAU KHI CHẠY
-- ---------------------------------------------------------------------------
SELECT id, name, lat, lng FROM wards ORDER BY display_order;
SELECT `key`, `value` FROM system_settings WHERE `key` = 'site_name';
SELECT COUNT(*) AS tin_con_hien FROM news WHERE is_published = 1;


-- ############################################################################
-- ## TỆP 44/44: database/xoa_ho_so_mau.sql
-- ############################################################################
USE hop_thu_an_ninh_so;

SET NAMES utf8mb4; -- đọc tệp đúng UTF-8 dù máy cài mặc định latin1 (ND-043)
-- ============================================================================
-- XOÁ 4 HỒ SƠ MẪU DEMO01–DEMO04 TRÊN MÁY CHẠY THẬT (ND-085)
-- ============================================================================
--
-- TRON_BO_DATABASE_V5.sql nạp 4 hồ sơ mẫu (tên giả "... Demo", chữ thường) để máy
-- thử có sẵn dữ liệu. Cài MỚI trên máy chạy thật thì chạy tệp này một lần ngay sau
-- khi cài xong (README mục 3). Chạy lại nhiều lần không sao.
--
-- CHỐT: chỉ xoá hồ sơ mang ĐÚNG mã mẫu VÀ tên giả chữ thường. Hồ sơ thật luôn có
-- danh tính mã hoá ("enc:...") hoặc ẩn danh (NULL) — không bao giờ khớp, kể cả khi
-- trùng mã. Lịch sử trạng thái xoá trước (khoá ngoại RESTRICT từ nang_cap_v44.sql, BUG-076);
-- ảnh, tin trao đổi... tự xoá theo khoá ngoại ON DELETE CASCADE. Hồ sơ mẫu mà ai đó đã ghi
-- chú nội bộ thì KHÔNG xoá được (ghi chú chỉ ghi thêm) — tệp để nguyên CẢ hồ sơ đó (lịch sử
-- lẫn dòng hồ sơ), vẫn xoá các hồ sơ mẫu khác. Nhật ký cán bộ không gắn khoá ngoại nên không bị đụng.
--
-- HAI CÂU DELETE PHẢI GIỮ ĐÚNG CÙNG MỘT ĐIỀU KIỆN (BUG-080). Một câu DELETE là nguyên tử: chỉ
-- một hồ sơ có ghi chú lọt vào câu xoá hồ sơ là cả câu hỏng 1451, không hồ sơ mẫu nào bị xoá —
-- trong khi câu xoá lịch sử chạy trước đã xoá lịch sử của các hồ sơ mẫu khác. Vì cùng lẽ đó,
-- hai câu chạy trong MỘT giao dịch và khoá các hồ sơ mẫu trước (FOR UPDATE): cán bộ ghi chú hay
-- đổi trạng thái hồ sơ mẫu đúng lúc tệp đang chạy thì phải chờ tới COMMIT, không chen vào giữa
-- hai câu được. Lỗi giữa chừng (vd. chờ khoá quá hạn 1205 ở câu xoá hồ sơ khi câu xoá lịch sử
-- đã chạy): tệp KHÔNG dựa vào việc mysql thoát ở lỗi — chạy bằng `--force`, `source` hay HeidiSQL
-- thì tệp vẫn đi tiếp. Cuối tệp tự kiểm: còn sót hồ sơ mẫu không ghi chú (câu nào đó hỏng) hay
-- không kiểm được thì ROLLBACK cả giao dịch, lịch sử về nguyên trạng; chỉ COMMIT khi xoá đủ.
-- Lỗi huỷ CẢ giao dịch (deadlock 1213) thì câu sau không được chạy autocommit: tệp đặt
-- autocommit = 0 nên câu sau tự vào giao dịch mới, vẫn bị ROLLBACK cuối tệp huỷ; và hai câu xoá
-- chỉ chạy khi câu khoá thành công TRONG giao dịch (@khoa_ok) — thiếu khoá thì không chạm gì.
-- `source` trong cửa sổ mysql mà mất kết nối thì mysql tự nối lại và chạy lại câu đang dở trên
-- PHIÊN MỚI (autocommit bật, biến @ trống): câu khoá chạy lại ở đó không bật @khoa_ok, và mỗi câu
-- xoá cũng tự kiểm @@autocommit = 0.
-- Thấy ket_qua báo đã huỷ thì chạy lại sau ít phút.
--
-- Sao lưu (mysqldump) trước khi chạy trên CSDL đang dùng.
-- ============================================================================

SET @so_ho_so_mau_da_xoa = NULL, @con_sot = NULL, @chot = NULL, @khoa_ok = NULL;  -- không mang giá trị lần chạy trước

SET autocommit = 0;
START TRANSACTION;

SELECT COUNT(*), IF(@@autocommit = 0, 1, NULL) INTO @so_ho_so_mau_da_khoa, @khoa_ok FROM submissions
 WHERE tracking_code IN ('DEMO01', 'DEMO02', 'DEMO03', 'DEMO04')
   AND sender_name LIKE '% Demo'
   AND sender_name NOT LIKE 'enc:%'
   FOR UPDATE;

DELETE h FROM status_history h
  JOIN submissions s ON s.id = h.submission_id
 WHERE s.tracking_code IN ('DEMO01', 'DEMO02', 'DEMO03', 'DEMO04')
   AND s.sender_name LIKE '% Demo'
   AND s.sender_name NOT LIKE 'enc:%'
   AND NOT EXISTS (SELECT 1 FROM ghi_chu_noi_bo g WHERE g.submission_id = s.id)
   AND @khoa_ok = 1 AND @@autocommit = 0;

DELETE FROM submissions
 WHERE tracking_code IN ('DEMO01', 'DEMO02', 'DEMO03', 'DEMO04')
   AND sender_name LIKE '% Demo'
   AND sender_name NOT LIKE 'enc:%'
   AND NOT EXISTS (SELECT 1 FROM ghi_chu_noi_bo g WHERE g.submission_id = submissions.id)
   AND @khoa_ok = 1 AND @@autocommit = 0;

SELECT ROW_COUNT() INTO @so_ho_so_mau_da_xoa;

-- Hồ sơ mẫu không ghi chú mà còn sót = có câu xoá hỏng giữa chừng. NULL (câu kiểm hỏng) cũng huỷ.
SELECT COUNT(*) INTO @con_sot FROM submissions
 WHERE tracking_code IN ('DEMO01', 'DEMO02', 'DEMO03', 'DEMO04')
   AND sender_name LIKE '% Demo'
   AND sender_name NOT LIKE 'enc:%'
   AND NOT EXISTS (SELECT 1 FROM ghi_chu_noi_bo g WHERE g.submission_id = submissions.id);

SET @chot = IF(@con_sot = 0 AND @khoa_ok = 1 AND @so_ho_so_mau_da_xoa >= 0, 'COMMIT', 'ROLLBACK');
SET @chot = COALESCE(@chot, 'ROLLBACK');
PREPARE chot_giao_dich FROM @chot;
EXECUTE chot_giao_dich;
DEALLOCATE PREPARE chot_giao_dich;
ROLLBACK;            -- đã chốt thì không còn gì; chốt hụt thì huỷ — không để câu dưới ngầm COMMIT
SET autocommit = 1;

-- @chot rỗng = câu này chạy trên phiên mới (mysql tự nối lại sau khi mất kết nối): không biết đã
-- chốt hay chưa, nên không báo con số nào. Chạy lại tệp là biết (chạy lại không đổi gì thêm).
SELECT CASE @chot WHEN 'COMMIT' THEN @so_ho_so_mau_da_xoa WHEN 'ROLLBACK' THEN 0 END AS so_ho_so_mau_da_xoa,
       CASE @chot WHEN 'COMMIT' THEN 'xong'
                  WHEN 'ROLLBACK' THEN 'LOI GIUA CHUNG - DA HUY, KHONG XOA GI - chay lai sau it phut'
                  ELSE 'MAT KET NOI - KHONG RO DA XOA CHUA - chay lai tep de biet' END AS ket_qua;


-- ############################################################################
-- ## KIỂM TRA SAU KHI CHẠY
-- ############################################################################
USE hop_thu_an_ninh_so;
SELECT COUNT(*) AS tu_cam_phai_ra_26 FROM banned_words;
SELECT COUNT(*) AS khu_pho_phai_ra_8 FROM wards;
SELECT COUNT(*) AS ho_so_mau_con_lai_phai_ra_0 FROM submissions WHERE tracking_code IN ('DEMO01','DEMO02','DEMO03','DEMO04');
SELECT username, role, is_active,
       IF(password_hash LIKE '%PLACEHOLDER%', 'CHUA DAT MAT KHAU - dung tao-tai-khoan-can-bo.html', 'da co mat khau') AS mat_khau
  FROM staff;
SELECT COUNT(*) AS so_bang_va_view FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE();
