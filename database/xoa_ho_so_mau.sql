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
-- chú nội bộ thì KHÔNG xoá được (ghi chú chỉ ghi thêm) — tệp báo lỗi 1451, không xoá gì của
-- hồ sơ đó; để nguyên nó trong thùng rác. Nhật ký cán bộ không gắn khoá ngoại nên không bị đụng.
--
-- Sao lưu (mysqldump) trước khi chạy trên CSDL đang dùng.
-- ============================================================================

DELETE h FROM status_history h
  JOIN submissions s ON s.id = h.submission_id
 WHERE s.tracking_code IN ('DEMO01', 'DEMO02', 'DEMO03', 'DEMO04')
   AND s.sender_name LIKE '% Demo'
   AND s.sender_name NOT LIKE 'enc:%'
   AND NOT EXISTS (SELECT 1 FROM ghi_chu_noi_bo g WHERE g.submission_id = s.id);

DELETE FROM submissions
 WHERE tracking_code IN ('DEMO01', 'DEMO02', 'DEMO03', 'DEMO04')
   AND sender_name LIKE '% Demo'
   AND sender_name NOT LIKE 'enc:%';

SELECT ROW_COUNT() AS so_ho_so_mau_da_xoa;
