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

## Bổ sung P152 — chatbox đọc dữ liệu công khai đang có trên web

Người vận hành yêu cầu: chatbox trả lời được tình hình an ninh trật tự, số liệu, tin tức, thời tiết,
tuyến đường dự báo ngập "và các thứ khác có thể trả lời trong phạm vi cho phép công dân". Những thứ đó
đổi theo ngày, không soạn sẵn được. Quyết định 1 (câu hỏi không rời máy) vẫn giữ nguyên, nên chatbox
**nạp dữ liệu về máy** rồi trả lời tại chỗ, không hỏi máy chủ theo từng câu:

1. **Chỉ những gì các trang công khai đang hiện**, không có nguồn nào mới: dự báo mưa và tuyến có nguy
   cơ ngập, tuyến cán bộ xác nhận đang ngập, điểm đen tai nạn (trang Điểm đen), tổng số tin từng khu phố
   30 ngày (trang Bản đồ), tin tức, bốn con số trang chủ, danh bạ cảnh sát khu vực (trang Giới thiệu,
   ADR-011 P151), liên kết và lịch tiếp dân của đơn vị (ADR-011).
2. **Bảng nguồn cố định, chỉ GET** (`src/services/duLieuTroLyService.ts`): đường dẫn viết sẵn, không
   ghép từ thứ gì, không gửi gì lên; service không nhận câu hỏi. Test `tro-ly-du-lieu-giao-dien` canh
   đúng danh sách này.
3. **Nạp khi mở khung trò chuyện, đủ mọi nguồn một lượt** — không nạp theo câu hỏi. Nạp theo câu hỏi
   thì máy chủ nhìn thứ tự yêu cầu là đoán được bà con đang hỏi gì. Làm mới nhiều nhất mỗi 5 phút, vẫn
   cả lượt như cũ; nguồn hỏng thì thử lại sau 30 giây; mỗi nguồn chờ tối đa 8 giây. Danh bạ CSKV dùng
   chung lần nạp của trang Giới thiệu: một lần mỗi lần mở trang.
4. **Lần hỏi đầu chờ tối đa 1,5 giây** (cùng hạn chờ thông tin đơn vị của P150). Quá hạn thì trả lời
   như không có dữ liệu; lượt sau dùng được ngay. Không có máy chủ hay đang mất mạng: không nạp gì,
   chatbox trả lời như trước P152.
5. **Không đọc dữ liệu cũ như chuyện đang xảy ra**: nguồn quá 30 phút chưa làm mới được thì bỏ; dự báo
   máy chủ cập nhật quá 12 giờ thì bỏ (kể cả khi vừa nạp). Dự báo máy chủ đánh dấu cũ thì câu trả lời
   nói "có thể đã cũ".
6. **Kiểm từng nguồn theo allow-list** (`src/utils/duLieuTroLy.ts`): mỗi nguồn chỉ giữ đúng ô chatbox
   đọc; mục sai dạng bị bỏ hẳn, không đoán, không sửa; chữ có ký tự điều khiển, vô hình, đổi chiều chữ
   bỏ cả mục. Có trần số mục mỗi nguồn. Đây **không** phải lớp bảo vệ (luật 2: máy chủ kiểm khi cán bộ
   nhập), chỉ để một lỗi phía máy chủ không thành chữ lạ trong câu trả lời.
7. **Mọi chữ dữ liệu được thoát Markdown khi ghép câu trả lời** (`md()` trong `src/tro-ly/tri-thuc.js`):
   gộp khoảng trắng, đặt `\` trước mọi dấu câu ASCII. Tên tuyến đường hay tiêu đề tin không thành được
   liên kết, ảnh hay định dạng. Nút liên kết vẫn đi qua allow-list của khung trò chuyện (`/đường-dẫn`,
   `tel:` chỉ chữ số, `https://`); số CSKV chỉ thành nút gọi khi đúng dạng số.
8. **Bản đồ an ninh: chỉ đọc tổng số tin lớn hơn 0 của từng khu phố**; khu chưa đủ dữ liệu và khu 0
   tin cùng nói "chưa đủ dữ liệu". Không đọc số từng nhóm việc, không cộng ra tổng toàn phường, không
   nói ngưỡng che số (giữ quyết định 5).
9. **Tin tức chỉ tiêu đề, ngày, loại** — không đưa đường dẫn nguồn ngoài vào câu trả lời. Máy chủ xếp
   tin nổi bật lên đầu (`/api/news?limit=10`); chatbox xếp lại theo ngày, mới nhất trước.
10. **Danh bạ CSKV kèm lời nhắc**: gọi điện là lộ số máy với cán bộ nghe máy; muốn giữ kín danh tính
    thì gửi tin trên web. Câu khen, phàn nàn, tố cáo thái độ cán bộ không rơi vào chủ đề này (cụm trừ).
11. **Tiếng Anh**: dự báo mưa và cảnh sát khu vực có câu trả lời tiếng Anh (tên tuyến đường, khu phố,
    họ tên giữ nguyên tiếng Việt). Các chủ đề dữ liệu khác trả lời tiếng Việt kèm lời báo như mọi chủ
    đề chưa có bản tiếng Anh.

**Đánh đổi thêm của P152:**

- **Máy chủ biết lúc nào khung trò chuyện được mở**, và lúc một câu hỏi tới sau mỗi 5 phút (lượt làm
  mới) — nhưng không biết câu nào, chủ đề nào: lượt nào cũng đúng một bộ yêu cầu như nhau.
- **Chung giới hạn đếm của trang**: lượt nạp ăn vào giới hạn xem theo IP và giới hạn riêng của bản đồ
  (20 lần/phút/IP). Nhiều người chung một IP (CGNAT) cùng mở khung lúc có chuyện thì nguồn bản đồ có
  thể bị từ chối — chatbox trả lời như không có dữ liệu bản đồ, không kẹt. Chiều ngược lại là cái giá
  đã nhận: lượt nạp của chatbox cũng có thể làm người cùng IP đang mở trang Bản đồ hết lượt sớm hơn.
- **Độ trễ**: tối đa 5 phút sau lần làm mới trước (cộng bộ đệm của máy chủ). Cán bộ vừa xác nhận
  "đang ngập" thì có thể vài phút sau chatbox mới nói. Danh bạ CSKV giữ theo lần mở trang, như trang
  Giới thiệu.
- **Không trả lời theo từng loại tội phạm** ("tháng này bao nhiêu vụ trộm"): trang công khai không có
  số đó, chatbox cũng không có.
- Lớp nạp nằm trong đoạn mã riêng, chỉ tải khi mở khung trò chuyện — trang đầu không nặng thêm.

Test: `tro-ly-du-lieu-giao-dien.test.js` (bảng nguồn, bộ lọc, hạn dữ liệu, chạy thẳng mã giao diện),
`tro-ly-du-lieu-dong.test.js` (câu trả lời từ dữ liệu mẫu, thoát Markdown kiểm bằng bộ phân tích
Markdown thật, bản đồ không đọc số nhỏ, CSKV, tiếng Anh).

## Cách thêm hiểu biết cho trợ lý

1. Thêm cách hỏi thật vào `server/tests/kho-cau-tro-ly.js` (test đỏ).
2. Thêm cụm từ / câu mẫu vào chủ đề trong `tri-thuc.js`; câu trả lời mới thì đối chiếu mã nguồn trước.
3. `cd server && npm test` tới khi cả kho xanh. `troLy._giaiThich(câu)` cho biết cụm nào khớp và chữ
   nào của câu hỏi chủ đề không giải thích được.
