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
