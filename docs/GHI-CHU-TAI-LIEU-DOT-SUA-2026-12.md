# Ghi chú cho đợt làm tài liệu — đợt sửa lỗi 21–24/12/2026

> **Ghi chú tạm** cho một phiên `TAI-LIEU` sau này: gom từng mục vào đúng tài liệu, rồi xoá tệp này.
> Luật 10: tệp công khai, **chỉ nhắc mã lỗi**. Mô tả lỗi, cách khai thác và kết quả retest nằm ở `buglogs/` trên máy
> người vận hành, không chép vào đây.
> Không chép số liệu cố định (số test, số endpoint) — chạy lệnh để biết (CLAUDE.md).

## 1. Các PR của đợt sửa

**Ngày 25/12 cả 19 PR đã được gộp vào `master` (`040c596`).** Mọi bản vá đã qua một phiên RETEST độc lập.
Ba commit sửa do gộp (không đổi mã chạy): `393d9b1` thêm dòng trống ở mục C4; `3ecc95c` test BUG-066 gửi thêm lời đồng ý
hiện tên (chốt của BUG-064); `040c596` bảng `staff` giả của test BUG-068 thêm cột `sessions_valid_from` (BUG-077 đọc cột này).
Kiểm sau gộp: `npm test` toàn bộ đạt, `npm run build` đạt, ba biến thể máy chủ chạy trên kho cài tới v46.
Tệp cài mới tới v46 (`database/CAI_MOI_TRON_GOI.sql`), tệp nâng cấp v44–v46 (`database/NANG_CAP_V44_DEN_V46.sql`) và trang
`database/tao-tai-khoan-can-bo.html` đã lên `master` (`606f4d6`). Tài liệu cần viết: README mục 3 nhắc ba tệp này; ghi rõ
`tao_tai_khoan_can_bo.sql` không dùng cho máy chạy thật (sổ nội bộ "Việc mới" 46).
Bảng dưới giữ lại để tra thứ tự triển khai từng phần.

| PR | Mã | Gộp sau | Ghi chú |
|---|---|---|---|
| #8 | BUG-063 | — | |
| #12 | BUG-066 | #8 | còn treo một phép đo trên điện thoại Android cũ thật (mục 4) |
| #14 | BUG-071 | #12 | |
| #20 | BUG-075 | #14 | triển khai cùng đợt với #10 |
| #23 | BUG-077 | #20 và #10 | **phải chạy `database/nang_cap_v45.sql`** (mục C5); xung đột tài liệu với #13, #17, #18 — giữ cả hai bên |
| #25 | BUG-081 | #23 | **phải chạy `database/nang_cap_v46.sql` TRƯỚC khi cập nhật mã** (mục C4); **không chạy chồng mã cũ và mã mới** (BUG-086) — nền không tránh được thì đặt mốc thu hồi phiên cho mọi cán bộ một lần sau triển khai; xung đột tài liệu với #13, #17, #18, #24 — giữ cả hai bên |
| #9 | BUG-064 | — | triển khai cùng đợt với #19 |
| #10 | BUG-065 | — | bản vá sinh BUG-067 |
| #16 | BUG-067 | #10 | |
| #11 | BUG-068 | #10 | |
| #13 | BUG-069 | #11 | bản vá sinh BUG-072 |
| #17 | BUG-072 | #13 | bản vá sinh BUG-078 (Low, chưa vá) |
| #19 | BUG-074 | #9 | triển khai **cùng đợt** với #9 (người vận hành đã chấp nhận); tab mở từ trước khi triển khai phải tải lại trang |
| #21 | BUG-073 | #19 | người vận hành đã xác nhận đánh đổi; bản vá sinh BUG-082 (vá ở #22) — **không triển khai #21 một mình** |
| #22 | BUG-082 | #21 | gộp **cùng đợt** với #21 (hoặc trước mọi lần triển khai có #21) |
| #26 | BUG-083 | #22 | triển khai **máy chủ trước hoặc cùng lúc** giao diện (máy chủ trả thêm một trường; giao diện cũ trong bộ nhớ đệm vẫn chạy) |
| #18 | BUG-076 | #13 | phải chạy `database/nang_cap_v44.sql` (mục B9g); người vận hành đã xác nhận đánh đổi; bản vá sinh BUG-080 (Low, đã duyệt vá — PR riêng gộp sau #18) |
| #24 | BUG-080 | #18 | bản vá sinh BUG-084 (Low, để sau) |
| #15 | BUG-070 | — | chưa kiểm trên Bizfly thật (mục 3) |

- Mọi PR cùng thêm dòng vào cuối bảng `docs/TIEN-DO.md`, và nhiều PR cùng thêm mục vào cuối `docs/NO-KY-THUAT.md`, nên PR
  gộp sau sẽ xung đột ở hai tệp đó: giữ mọi dòng, xếp theo mã phiên / số ND. Ngoài hai tệp đó, gộp nháp từng cặp nhánh đều
  tự gộp được.
- Đã gộp, đã chạy lại toàn bộ test và `git check-ignore -v buglogs/BUG-LOG.md` (luật 11). **Còn làm:** thêm một mục cho đợt
  này vào `docs/CHANGELOG-BAO-MAT.md` (BUG-084, BUG-085, BUG-086 còn mở: chỉ nhắc mã).

## 2. Tài liệu cần làm sau khi gộp

### 2.1 Đã sửa ngay trong PR — chỉ cần rà lại cho liền mạch
- `docs/HUONG-DAN-TRIEN-KHAI.md`:
  - B8, C1–C3, thêm C3b — BUG-068 (#11);
  - C1–C4 và `README.md` mục 3, kèm tệp mới `database/tao_lai_trigger_nhat_ky.sql` — BUG-069 (#13);
  - Phần G (G1–G7) — BUG-070 (#15);
  - B9g (chạy `nang_cap_v44.sql`, xoá vĩnh viễn giữ ghi chú) — BUG-076 (#18).
- `docs/PHIEU-BIEN-TRIEN-KHAI.md`, `docs/SO-TAY-TRIEN-KHAI.md` (chặng 14), `docs/KICH-BAN-DONG-HANH-TRIEN-KHAI.md` —
  BUG-070 (#15).
- `docs/NO-KY-THUAT.md`: ND-140, ND-141, ND-142 (#11); ND-143 và sửa ND-041 (#13); ND-151, ND-152, ND-153 (#18); ND-154 (#19). Nhánh nào
  dùng trùng số thì đánh lại khi gộp.
- `docs/adr/003-hai-cap-vai-tro-va-luong-sang-loc.md`: hai dòng về xoá vĩnh viễn và tin tố giác bị đánh rác — BUG-076 (#18).

### 2.2 Chưa có tài liệu — cần viết
- **BUG-063 (#8):** ý nghĩa mới của `ADMIN_ALLOWED_IPS` với việc đăng nhập của cán bộ (phần biến môi trường của hướng dẫn
  triển khai, sổ tay vận hành). Nhắc tách mạng wifi khách khỏi các địa chỉ trong `ADMIN_ALLOWED_IPS`.
- **BUG-066 (#12):** cổng xác minh dự phòng cho người dân: khi nào nó chạy, người dân thấy gì, hạn mức, người vận hành
  theo dõi gì.
- **BUG-064 (#9):** các kênh gửi mã xác minh số điện thoại và cảnh báo tại nút gửi (trang người dân, trang gửi mã của
  lãnh đạo).
- **BUG-065 (#10):** hạn chờ kho dữ liệu cho mỗi yêu cầu và ý nghĩa mới của mã 503 ("có thể là đã ghi"); cân nhắc hạ
  `proxy_read_timeout` trong khối Nginx của hướng dẫn triển khai.
- **BUG-067 (#16):** hướng dẫn cán bộ dùng ki-ốt: nút "Gửi lại đơn này", "Bỏ đơn đang chờ", và hành động nhật ký mới
  `kiosk_bat_dau` (khác `kiosk_submit`: chưa chắc đơn đã lưu).
- **BUG-071 (#14):** giới hạn theo mạng: xác minh thêm thay cho chặn hẳn; trần chặn hẳn (mã `MANG_QUA_TAI`); bộ đếm lượt
  chạm trần trong nhật ký hệ thống và cách dùng nó để chỉnh trần theo địa bàn. Chưa có màn hình xem bộ đếm — việc
  `TINH-NANG` riêng.
- **BUG-069 (#13), BUG-068 (#11):** sổ tay vận hành: các trường hợp máy chủ cán bộ từ chối khởi động (kho không chặn sửa
  hoặc xoá nhật ký; giờ kho sai), cách đọc dòng báo đỏ và cách sửa; đánh đổi của BUG-069 với ND-041.
- **BUG-074 (#19), cùng BUG-064 (#9):** hướng dẫn triển khai và sổ tay: thứ tự triển khai (#9 và #19 cùng đợt), khoảng
  chuyển đổi (tab mở từ trước phải tải lại trang mới xin được mã), bên gọi thẳng API gửi mã phải mang trường mới.
- **BUG-076 (#18):** sổ tay vận hành và hướng dẫn cán bộ: xoá vĩnh viễn nay chỉ xoá nội dung và danh tính, giữ khung hồ sơ,
  ghi chú nội bộ, lịch sử; tin tố giác trong thùng rác chờ lãnh đạo; hành động nhật ký mới `trash_auto_purge`; thao tác
  "Tin rác" báo lỗi nếu không ghi được nhật ký. Cân nhắc chính sách giữ khung hồ sơ (người vận hành quyết).
- **BUG-072 (#17):** bổ sung vào mục máy chủ cán bộ từ chối khởi động (cùng chỗ với BUG-069): phép kiểm trigger lúc khởi
  động nay tắt autocommit trên kết nối kiểm và đọc lại để chắc; nếu kho hoặc một proxy đứng trước kho không cho tắt, máy
  chủ cán bộ và máy chủ gộp không khởi động, máy chủ công khai báo đỏ. Không thêm tệp SQL, biến môi trường hay bước cài đặt.
- **BUG-073 (#21):** hướng dẫn triển khai và sổ tay: khi máy chủ có SpeedSMS "Verify", kênh gửi mã hiện tên đơn vị chỉ còn
  là dự phòng (người dân thấy nút đó sau khi tin "Verify" tới số của họ không gửi được); lãnh đạo không chọn kênh hiện tên ở
  trang cán bộ khi máy chủ có SpeedSMS (máy chủ không gửi mã nào); hai mã lỗi mới cho bên gọi thẳng API. Rà lại đoạn về trang
  cán bộ ở B9c cho khớp mã (chi tiết ở sổ nội bộ).
- **BUG-077 (#23):** sổ tay vận hành: cách cắt mọi phiên đăng nhập của một cán bộ mà vẫn giữ tài khoản (mục C5 mới — đặt
  mốc bằng SQL, hiệu lực trong 30 giây, đừng xoá mốc, phải chạy v45); câu kiểm v45 ở C5 nên thêm điều kiện theo database
  đang dùng; lỗi "Tài khoản đã bị khoá" khi kho chưa chạy v9 (ND-164) và ND-163 cần chép vào `docs/NO-KY-THUAT.md`.
- **BUG-080 (#24):** README mục 3 và kịch bản đêm chuyển: bước dọn hồ sơ mẫu in thêm cột `ket_qua`; hồ sơ mẫu đã có ghi
  chú nội bộ được để nguyên; tệp báo đã huỷ thì chạy lại sau ít phút; thấy dòng `ERROR` thì đọc kỹ chứ đừng chỉ nhìn cột
  `ket_qua`. ND-169 (`thiet_lap_chanh_hiep.sql` cùng kiểu lỗi) cần ghi chú ở chỗ hướng dẫn dùng tệp đó.
- **BUG-081 (#25):** sổ tay vận hành, phần triển khai: thứ tự "chạy v46 → dừng hẳn bản cũ → khởi động bản mới" (không chạy
  chồng; nền không tránh được thì đặt mốc thu hồi phiên cho mọi cán bộ một lần sau triển khai, mọi cán bộ đăng nhập lại).
  Hướng dẫn cán bộ: đăng xuất ở một máy không đăng xuất máy khác; muốn cắt mọi nơi thì nhờ người vận hành đặt mốc (C5).
  Lần đầu đăng xuất sau nâng cấp v46, các máy khác đang dùng phiên cũ phải đăng nhập lại một lần. Nhật ký có loại sự kiện
  mới về phiên bị dùng lại — ghi vào phần đọc nhật ký.
- **BUG-083 (#26):** hướng dẫn người dân ở bước Liên hệ: khi mạng chập chờn, ô xác minh số có thể nói tin nhắn mã mang
  tên đơn vị công an cho tới lần gửi thành công kế tiếp — đó là cách nói thận trọng, không phải lỗi. Sổ tay vận hành:
  thứ tự triển khai máy chủ trước giao diện. ND-175 (có từ trước) cần ghi ở phần giới hạn đã biết.
- **BUG-075 (#20):** hướng dẫn cán bộ: nút "Đăng xuất" có thể báo *chưa đăng xuất được ở máy chủ* và giữ nguyên phiên. Thấy
  cảnh báo này thì đừng rời máy dùng chung; chờ ít phút rồi bấm lại cho tới khi về trang đăng nhập.

## 3. Câu hỏi cần hỏi nhà cung cấp để chốt tài liệu
- **Viettel (máy CS1, kho vDBS):**
  - múi giờ mặc định của kho vDBS, có đặt được `time_zone` không;
  - tài khoản quản trị kho có quyền `SUPER` không, có bật được `log_bin_trust_function_creators` không; dung lượng binlog;
  - máy CS1 có ra Internet tới dịch vụ chống máy tự động (Cloudflare) ổn định không, có tường lửa chiều ra không;
  - số địa chỉ IP công cộng 4G nhà mạng dùng cho địa bàn (để chỉnh giới hạn theo mạng);
  - độ trễ mạng giữa CS1 và vDBS;
  - kết nối tới vDBS có đi qua proxy (ProxySQL, MaxScale…) không — proxy nuốt câu `SET SESSION autocommit` thì máy chủ cán
    bộ từ chối khởi động (BUG-072).
- **Bizfly Simple Storage:** danh sách câu hỏi đã nằm ở mục G2 của hướng dẫn triển khai (PR #15). Khi có trả lời, chạy lại
  G3, tệp lệnh tự kiểm khoá ghi, G5 và G6 trên Bizfly thật.

## 4. Đợt vá tiếp theo (24/12, đang làm)

Người vận hành duyệt vá thêm BUG-073, BUG-074, BUG-075, BUG-076, BUG-077 (BUG-076 đã có PR #18, BUG-074 đã có PR #19, BUG-075 đã có PR #20, BUG-073 đã có PR #21). Ngày 24/12 người vận hành duyệt
thêm BUG-080 và BUG-082 (đang vá, mỗi lỗi một PR riêng); BUG-077 vá theo hướng cài thật cơ chế người vận hành cần, PR sẽ
gộp sau #10 và #20; BUG-077 đã có PR #23. BUG-081 đã có PR #25 (gộp sau #23); BUG-085 và BUG-086 (có từ trước, phát hiện khi retest BUG-081) để sau; BUG-078, BUG-079 để sau. BUG-082 đã có PR #22. BUG-083
(mở từ ND-166, ND-167; có từ trước) đã có PR #26 (gộp sau #22). BUG-080 đã có PR #24; BUG-084 (do bản vá BUG-080
sinh ra) để sau. Ngày 25/12 người vận hành chọn để sau cả ba lỗi Low BUG-084, BUG-085, BUG-086; đợt vá 24/12 hết việc vá. Các lỗi này
còn mở nên ở đây chỉ ghi mã (luật 10). Khi từng bản vá qua RETEST: thêm dòng PR vào bảng mục 1 và ghi tài liệu cần viết vào
mục 2.2.

## 5. Việc còn treo (không chặn việc gộp)
- BUG-066: đo thời gian giải thử thách dự phòng trên một điện thoại Android cũ thật.
- BUG-070: kiểm trên Bizfly thật (mục 3).
- Các việc ngoài phạm vi phát hiện trong đợt và năm lỗi Low chưa lên lịch đã ghi ở sổ nội bộ (`buglogs/`), chờ cấp mã
  hoặc ghi nợ — không chép vào đây (luật 10).
