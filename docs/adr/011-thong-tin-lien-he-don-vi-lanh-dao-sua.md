# ADR 011 — Thông tin liên hệ của đơn vị do lãnh đạo sửa trên trang cán bộ

- **Trạng thái**: Đã chấp nhận
- **Ngày**: 2026-12-04
- **Người quyết định**: người vận hành, phiên P150 ("bên phần cán bộ thêm chỗ chỉnh sửa link zalo, web
  công an thành phố, sđt trực ban, giờ trực hay toàn bộ thông tin liên quan"; chọn "chỉ Trưởng, Phó")
- **Liên quan**: `server/src/lib/thong-tin-don-vi.js` (allow-list, lưu, nạp lại),
  `server/src/routes/admin/thong-tin-don-vi.js` (trang lãnh đạo), `server/src/routes/don-vi.js`
  (công khai), `src/services/donViService.ts` + `src/utils/donViSong.ts` (giao diện), ND-044,
  ADR-003 (hai cấp vai trò), P136 (cùng bảng `cau_hinh`)
- **Bổ sung**: P151 — danh bạ cảnh sát khu vực từng khu phố (phần cuối tệp; bảng `canh_sat_khu_vuc`, v43)

---

## Bối cảnh

Số trực ban, email, địa chỉ, trang Facebook, nhóm Zalo, web Công an Thành phố, giờ làm việc ghi
cứng trong `src/utils/constants.ts` (ND-044). Đổi một số điện thoại là phải sửa mã rồi build lại.
Đường dẫn mời vào nhóm Zalo còn có hạn (khoảng 30 ngày), nên đơn vị phải thay thường xuyên.

Đây cũng là thứ người dân **tin là của công an**. Kẻ chiếm được tài khoản (hoặc cán bộ tha hoá — mô
hình đe doạ số 2) đổi số trực ban sang số lừa đảo, đổi Facebook / Zalo / web sang trang giả, thì người
dân gọi, nhắn, gửi tố giác kèm danh tính vào tay kẻ khác. Nên mở quyền sửa phải đi kèm giới hạn chặt.

## Quyết định

1. **Chỉ lãnh đạo** (Trưởng, Phó — `authorize(...LANH_DAO)`) xem và sửa, ở trang cán bộ
   **Thông tin đơn vị** (`/quan-tri/thong-tin-don-vi`).
2. **Allow-list ở máy chủ** (luật 2, 5) — chỉ các ô trong bảng dưới, không ô nào khác lưu được:

   | Ô | Nhận |
   |---|---|
   | Số trực ban | Số Việt Nam: `0` + 9–10 số, `+84` + 9–10 số (đều không có số `0` thứ hai đi liền: `+84 0909…` làm hỏng liên kết gọi, `00…` là đầu số gọi quốc tế), hoặc `1900` / `1800` |
   | Email | Chỉ đuôi `.gov.vn` |
   | Facebook | `https://` + đúng tên miền Facebook, phải có đường dẫn trang |
   | Đường dẫn nhóm Zalo | `https://` + `zalo.me` / `zaloapp.com`, phải có đường dẫn nhóm |
   | Web Công an Thành phố | `https://` + đuôi `.gov.vn` |
   | Giờ làm việc (Việt, Anh), lịch tiếp công dân, địa chỉ, tên nhóm Zalo | Chữ, số, dấu câu thường |

   Đường dẫn không được mang tài khoản, cổng lạ, khoảng trắng, ngoặc, nháy, `@`, `\`. Ô chữ không
   được chứa đường dẫn, **số điện thoại** (7 chữ số liền nhau trở lên, chỉ nhận chữ số 0-9), ký hiệu
   Markdown hay mã ký tự HTML (`&colon;`, `&lbrack;`… — chatbox giải mã thành ký tự thật). Số chỉ
   đi qua ô Số trực ban đã kiểm. Chatbox hiện chữ bằng Markdown nên `[Bấm vào đây](https://…)` trong
   ô giờ làm việc sẽ thành nút bấm. Tên đơn vị, tỉnh và số khẩn cấp 113 không nằm trong danh sách.
3. **Nhật ký trước khi lưu**: mỗi ô đổi một dòng `doi_thong_tin_don_vi` ghi cũ → mới. Mỗi dòng đủ chỗ
   cho nguyên giá trị, vì `ghiNhatKyTruoc` cắt ở 2.000 ký tự. Không ghi được nhật ký thì không đổi gì.
   Một ô sai thì cả lượt không lưu.
4. **Lãnh đạo khác thấy ai sửa, lúc nào** ngay trên trang. Đây là lớp phát hiện cho chỗ allow-list
   không chặn được: một số di động lạ vẫn đúng dạng.
5. **Lưu ở bảng `cau_hinh`** (khoá `don_vi.*`, có từ v42 — không cần migration mới). Máy chủ cán bộ
   ghi; máy chủ phục vụ người dân đọc lại mỗi 30 giây. `GET /api/don-vi` trả từ bộ nhớ, chỉ các ô đã
   đặt và còn hợp lệ: giá trị sửa tay trong CSDL sai dạng bị bỏ qua, không trả ai sửa.
6. **Giao diện**: mọi chỗ hiện thông tin liên hệ đọc một nguồn (`useDonVi()` / `donViHienTai()`) —
   chân trang, nút SOS, trang Giới thiệu, màn hình bị khoá, phiếu mã tra cứu, chatbox, ki-ốt, áp
   phích QR. Nguồn này bắt đầu từ thông tin gốc (`UNIT`), rồi gộp phần máy chủ trả sau khi kiểm lại
   cùng dạng. Kiểm lại ở đây là để một lỗi máy chủ không thành `href` lạ, **không** phải lớp bảo vệ.
   Test `thong-tin-don-vi-giao-dien` canh không chỗ nào còn đọc thẳng `UNIT.hotline`…
7. **Lỗi không làm mất số trực ban**: không có máy chủ, mất mạng, chưa có bảng, CSDL chập chờn đều
   rơi về giá trị đang có hoặc thông tin gốc.
8. Đổi đường dẫn nhóm Zalo thì chân trang **vẽ mã QR từ đường dẫn mới**. Ảnh QR tĩnh chỉ dùng khi đường
   dẫn còn đúng bản build, tránh "bấm một đằng quét một nẻo".

## Đánh đổi đã chấp nhận

- **Không đặt được email hay web ngoài `.gov.vn`.** Đơn vị dùng hộp thư khác thì phải sửa mã. Chấp
  nhận: email lạ là đường để kẻ khác nhận tố giác kèm danh tính.
- **Allow-list không chặn được một số di động lạ**, cũng không chặn được một trang Facebook hay nhóm
  Zalo giả nằm trên đúng tên miền của họ. Lãnh đạo có quyền vẫn đặt được những thứ đúng dạng đó.
  Lớp còn lại là nhật ký, dòng "ai sửa" trên trang, và hộp xác nhận khi đổi số trực ban.
- **Ô chữ vẫn ghi được một tên miền trần** (vd `trang-gia.com`: không `https://`, không `www.`).
  Không bấm được: chatbox hiện Markdown không bật tự nhận đường dẫn, chỉ `[chữ](đường dẫn)` mới thành
  liên kết, mà ô chữ không nhận ngoặc vuông. Nhưng người đọc có thể gõ theo. Chặn mọi dạng "chữ.chữ"
  thì chặn nhầm "TP.HCM". Tương tự, số điện thoại viết tách bằng `/` (vd `0909/123/456`) lọt luật
  "7 chữ số liền nhau": tính cả `/` thì chặn nhầm ngày `01/7/2025`. Lớp còn lại như với số di động
  lạ: nhật ký và dòng "ai sửa".
- **Có độ trễ**: máy chủ công khai nạp lại sau tối đa 30 giây, trình duyệt / CDN giữ 60 giây
  (`Cache-Control`). Người đang mở trang thấy số mới khi tải lại.
- **`public/du-phong.html`** (trang tĩnh khi web chính không tải được) vẫn ghi thông tin gốc. Còn lại
  trong ND-044, cùng tên đơn vị, toạ độ bản đồ và bảng `system_settings` chết.

---

## Bổ sung P151 — danh bạ cảnh sát khu vực từng khu phố

Người vận hành chọn thêm khi mở P150: "Danh bạ CSKV từng khu phố". Bà con cần biết ai là cảnh sát
khu vực (CSKV) phụ trách khu phố mình và gọi số nào. Rủi ro y như số trực ban: tài khoản lãnh đạo bị
chiếm đổi số CSKV sang số lừa đảo thì bà con gọi, kể việc, kể cả danh tính vào đó. Nên áp cùng các
quyết định trên, cộng thêm:

1. **Chỉ lãnh đạo** nhập, đổi, bỏ ở trang cán bộ **Cảnh sát khu vực** (`/quan-tri/canh-sat-khu-vuc`,
   `server/src/routes/admin/canh-sat-khu-vuc.js`). Mỗi khu phố lưu riêng.
2. **Bảng riêng `canh_sat_khu_vuc`** (`database/nang_cap_v43.sql`): mỗi khu phố một dòng, khoá ngoại
   tới `wards`, xoá khu phố thì dòng mất theo (như `qr_points`). **Không nối với tài khoản cán bộ**:
   danh bạ công khai không được thành đường dò ra tài khoản đăng nhập của ai. Cột `sua_boi` chỉ ghi
   lãnh đạo sửa gần nhất, không có khoá ngoại.
3. **Allow-list** (`server/src/lib/canh-sat-khu-vuc.js`): họ tên chỉ chữ, ít nhất hai tiếng (`'` và `-`
   chỉ ở bên trong một tiếng, cho tên như K'Lơi); cấp bậc trong danh sách cố định Thiếu úy … Đại tá;
   số điện thoại dùng **chung hàm kiểm** với số trực ban. Không ô nào nhận đường dẫn hay ký hiệu
   Markdown — chatbox sẽ đọc danh bạ này. Đọc ra cũng kiểm lại: dòng sửa tay sai dạng bị ẩn với người
   dân, lãnh đạo thấy cờ "sai dạng" để nhập lại hoặc bỏ.
4. **Nhật ký trước khi lưu hay bỏ**: mỗi lần một dòng `doi_canh_sat_khu_vuc` (khu phố, cũ → mới).
   Không ghi được nhật ký thì không đổi. Trang hỏi lại khi nhập số mới hoặc đổi số.
5. **Công khai** `GET /api/canh-sat-khu-vuc`: chỉ khu phố đã nhập và còn hợp lệ; không mã khu phố,
   không ai sửa. Máy chủ nhớ 60 giây, CSDL chập chờn thì trả bản đọc được gần nhất. Giao diện kiểm lại
   cùng luật (`src/utils/canhSatKhuVucSong.ts`, test so từng mẫu với máy chủ), rồi mới đưa số vào
   liên kết `tel:`.
6. **Không có danh bạ gốc trong bản build**: không có máy chủ hay chưa nhập thì trang Giới thiệu không
   hiện mục này. Số CSKV đổi theo người; hiện một số cũ còn tệ hơn không hiện.

**Đánh đổi thêm của P151:**

- **Họ tên, số điện thoại của cán bộ lên web công khai.** Lãnh đạo chịu trách nhiệm chỉ ghi số liên
  lạc công khai, đã được cán bộ đồng ý (trang nhập nhắc điều này). Máy chủ không kiểm được.
- **Gọi CSKV là lộ số máy người gọi** với chính cán bộ đó (mô hình đe doạ số 2). Trang Giới thiệu nói
  rõ: muốn giữ kín danh tính khi tố giác thì gửi tin trên web.
- **Allow-list không chặn được một số di động lạ** — lớp còn lại như số trực ban: nhật ký, dòng "ai
  sửa", hộp hỏi lại khi đổi số.
- **"Chỉ chữ" là chữ theo Unicode**, nên họ tên vẫn nhận chữ tàng hình (như U+3164) hay chữ của bảng
  chữ cái khác trông giống chữ số (như `З`, `О` Kirin). Không thành liên kết, số gọi được hay ký hiệu
  Markdown — chỉ hiện như chữ. Người nhập được họ tên cũng đặt được số bất kỳ vào ô số (điểm trên),
  nên điểm này không cho thêm gì; lớp còn lại vẫn là nhật ký và dòng "ai sửa". `/security-review` P151
  xếp dưới ngưỡng báo.
- **Chạy lại `database/thiet_lap_chanh_hiep.sql`** (xoá sạch địa bàn) thì danh bạ mất theo, phải nhập
  lại.
- **Độ trễ**: máy chủ người dân nhớ tối đa 60 giây, trình duyệt giữ thêm 60 giây.
- **Chatbox đọc danh bạ từ P152** — cùng lần nạp, cùng bộ kiểm với trang Giới thiệu, kèm cùng lời nhắc
  gọi điện là lộ số máy ([ADR-010](010-tro-ly-hoi-dap-chay-noi-bo-go-gemini.md), phần Bổ sung P152).
