# ADR 010 — Trợ lý hỏi đáp chạy ngay trên trình duyệt, gỡ hẳn Gemini

- **Trạng thái**: Đã chấp nhận
- **Ngày**: 2026-12-03
- **Người quyết định**: người vận hành, phiên P148 ("không cần cái chatbox AI nối với Gemini nữa, xoá và
  ngắt nó đi; viết tham số chatbox bot đó có tham số bao hàm thông tin toàn bộ web, dựa trên dữ liệu
  trong phạm vi trả lời cho công dân")
- **Liên quan**: `src/tro-ly/dong-co.js` (bộ máy), `src/tro-ly/tri-thuc.js` (bộ tham số),
  `server/tests/tro-ly-hoi-dap.test.js` (thước đo nhận diện), `server/tests/tri-thuc-tro-ly.test.js`
  (tri thức khớp hệ thống thật), ND-096 (phần Gemini), ADR-005 (cùng tinh thần: xử lý nội bộ)

---

## Bối cảnh

Trợ lý cũ gửi câu hỏi của bà con qua `POST /api/ai/chat` tới Gemini, kèm một khối lời dặn dài
(`server/src/lib/tri-thuc-tro-ly.js`). Máy chủ không có khoá thì giao diện rơi về vài quy tắc từ
khoá thô (`CHAT_RULES` trong `mockData.ts`).

Bốn vấn đề:

1. **Câu hỏi rời hệ thống.** Bà con hay gõ vào ô trò chuyện đúng những gì sắp tố giác — tên người, địa
   chỉ, số điện thoại. Mọi thứ đó đi sang Google. Nội dung **ý kiến** thì đã giữ nội bộ từ lâu
   (phân loại bằng từ khoá, kiểm ảnh trên máy); riêng ô trò chuyện là đường rò còn lại.
2. **Mô hình sinh chữ có thể bịa** — hứa một thời hạn, đọc sai một bước — bằng giọng tự tin của cơ
   quan công an. Lời dặn dài cũng không ngăn được; test chỉ kiểm được lời dặn, không kiểm được câu
   mô hình thật sự nói ra.
3. **Phụ thuộc bên ngoài**: khoá API, quota, đường ra Internet, model bị ngừng cấp (đã xảy ra với
   `gemini-2.5-flash`). Máy chủ Viettel sắp triển khai bớt được một bí mật và một đích gọi ra ngoài.
4. **Phụ thuộc ngầm**: giao diện chỉ gọi bộ phân loại nội bộ `/api/ai/analyze` khi `/api/ai/status` báo
   "có AI" — tức là khi máy chủ **có khoá Gemini**. Gỡ khoá là phân loại âm thầm rơi về bản thô trên
   trình duyệt.

## Quyết định

1. **Trợ lý chạy hoàn toàn trên trình duyệt**: bộ máy `dong-co.js` nhận ra câu hỏi đang nói về chủ đề
   nào trong bộ tham số `tri-thuc.js`, rồi trả câu trả lời **soạn sẵn**. Câu hỏi không rời máy người
   dân; máy chủ không còn đường trò chuyện. Lịch sử trò chuyện giữ trong `sessionStorage` (đóng tab là
   mất), xoá khoá cũ `htans_chat_history` ở `localStorage`.
2. **Không sinh chữ, không đoán.** Ba mức: đủ chắc thì trả lời; lưng chừng thì hỏi lại kèm vài nút chủ
   đề gần nhất; không khớp gì thì nói rõ "ngoài phạm vi" kèm số trực ban và 113. Trợ lý của cơ quan
   công an đoán bừa còn hại hơn im lặng.
3. **Nhận diện**: chuẩn hoá tiếng Việt (có dấu / không dấu, viết tắt, chữ lặp, từ địa phương), cụm từ
   có trọng số (cụm "a + b" phải có cả hai, cụm "!x" phải gõ đúng dấu), cụm trừ, và độ giống với **từng
   câu mẫu** (chữ hiếm nặng hơn chữ thường). Khẩn cấp và tự hại thắng mọi chủ đề, nhưng chỉ khi trúng
   cụm từ khẩn thật; cháy đưa 114 lên đầu, cấp cứu đưa 115, còn lại 113.
4. **Thông tin đơn vị là tham số.** Tri thức nhận `DV` dựng từ `UNIT` (`src/utils/constants.ts`): tên,
   số trực ban, địa chỉ, giờ tiếp dân, khu phố, địa danh cũ, lịch sử địa bàn. Không gõ thẳng tên hay số
   điện thoại nào; đổi đơn vị chỉ sửa `UNIT`. Test K4 dựng tri thức bằng một đơn vị bịa để chứng minh.
5. **Tri thức nằm trong bundle công khai — ai cũng đọc được.** Vì vậy không ghi cơ chế chống spam nội bộ
   ngoài những gì giao diện đã hiện, không ghi ngưỡng ẩn số nhỏ của bản đồ, không hứa hạn xử lý theo
   nhóm (hạn nằm ở bảng `categories`, đơn vị sửa được, trang công khai không đọc). Con số nào có trong
   câu trả lời thì test K6 đối chiếu với hằng số trong mã (số ảnh, số tệp, MB, phút hết hạn mã, điều
   kiện gửi ẩn danh).
6. **Gỡ Gemini khỏi máy chủ**: xoá `lib/ai.js`, `lib/tri-thuc-tro-ly.js`, `scripts-kiem-tri-thuc.js`,
   route `/api/ai/chat` và `/api/ai/status`, trường `ai` ở `/api/health`, các biến `GEMINI_*`. Giữ
   `/api/ai/analyze` (phân loại bằng từ khoá, vốn nội bộ) và `/api/ai/moderate-image` (vốn đã là đường
   trả "không chặn", không gọi ra ngoài).
7. **Bỏ phụ thuộc ngầm**: giao diện gọi `/api/ai/analyze` và `/api/ai/moderate-image` khi có máy chủ và
   đang có mạng — không hỏi "có AI không" nữa. Hành vi giữ y như bản đang chạy có khoá.

## Đánh đổi đã chấp nhận

- Trợ lý **chỉ hiểu những gì đã soạn**. Câu hỏi lạ ngoài các chủ đề thì nhận câu "ngoài phạm vi" thay vì
  một câu trả lời trôi chảy. Đổi lại: không bịa, không lộ câu hỏi.
- Hiểu câu lạ có giới hạn. Mỗi bộ câu **viết mới** chỉ đo một lần trước khi chỉnh; con số lần đầu ghi ở
  `TIEN-DO.md` (P148). Sau đó bộ câu thành test chống lùi, không còn là thước đo.
- Sửa luồng nghiệp vụ thì **phải sửa tri thức** — không có mô hình nào tự "đọc" thay. Bộ test
  `tri-thuc-tro-ly.test.js` canh những chỗ hay lệch (email, AI, PIN, số liệu, loại tệp, địa danh cũ).
- Bundle trang công khai nặng thêm phần tri thức — chỉ tải khi bà con mở khung trò chuyện.

## Cách thêm hiểu biết cho trợ lý

1. Thêm cách hỏi thật vào `server/tests/kho-cau-tro-ly.js` (test đỏ).
2. Thêm cụm từ / câu mẫu vào chủ đề trong `tri-thuc.js`; câu trả lời mới thì đối chiếu mã nguồn trước.
3. `cd server && npm test` tới khi cả kho xanh. `troLy._giaiThich(câu)` cho biết cụm nào khớp và chữ
   nào của câu hỏi chủ đề không giải thích được.
