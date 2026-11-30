# ADR 009 — Báo người dân khi cán bộ nhắn: thông báo trình duyệt, Web Push tự chọn bật

- **Trạng thái**: Đã chấp nhận
- **Ngày**: 2026-11-30
- **Người quyết định**: người vận hành, phiên P133 ("khi cán bộ chat thì có thể thông báo tới người dân
  qua web"; được hỏi hai phương án, chọn **cả hai**)
- **Liên quan**: `server/routes/chat.js` (phòng trao đổi, vé PIN), BUG-040 (đếm lần thử PIN theo hồ sơ),
  ND-078 (service worker lưu trang có `?ma=`), `lib/kenh-gui-ma.js` (lý do câu chữ trung tính)

---

## Bối cảnh

Phòng trao đổi giúp cán bộ hỏi thêm người tố giác ẩn danh mà không biết họ là ai. Nhưng trang chỉ tự
xem tin mới mỗi 15 giây **khi đang mở phòng** — bà con đóng trang là không biết có câu hỏi, câu hỏi
nằm đó hàng tuần. Không có số điện thoại hay email để báo (đúng thiết kế: tố giác ẩn danh).

Đường báo duy nhất không cần danh tính là chính trình duyệt của bà con. Có hai mức:

| | Báo khi trang còn mở | Báo cả khi đã đóng trang (Web Push) |
|---|---|---|
| Máy chủ lưu thêm gì | Không gì | **Địa chỉ nhận thông báo** của trình duyệt — mã định danh thiết bị do Google / Apple / Mozilla / Microsoft cấp, gắn với tin tố giác |
| Bên thứ ba | Không | Máy chủ thông báo của hãng thấy **máy nào nhận thông báo lúc nào** (không thấy nội dung) |
| Đóng trang | Không còn báo | Vẫn báo |
| iPhone | Như Android | Chỉ khi đã "Thêm vào Màn hình chính" (iOS 16.4+) |

Mã thiết bị gắn với tin là đúng loại "dấu nối" dự án đã bỏ công xoá (`lib/vong-doi-dau-noi.js`,
SEC-DEC-008): hãng nối được mã với một máy và tài khoản trên máy. Theo luật "phân vân thì chọn phương
án bảo vệ người tố giác", phiên P133 khuyến nghị chỉ làm mức một; người vận hành chọn làm cả hai,
với mức hai do **người dân tự quyết** sau khi được nói rõ.

## Quyết định

1. **Mức một luôn có, không cần máy chủ.** Bà con bấm "Bật thông báo" (xin quyền chỉ từ một lần bấm,
   không tự bật lời xin). Lượt xem 15 giây thấy tin cán bộ có mã lớn hơn mốc mà trang đang ẩn thì hiện
   thông báo hệ thống và đếm "(n)" trên tiêu đề tab. Lượt đầu chỉ đặt mốc.
2. **Mức hai chỉ khi bà con tự bật** sau khi đọc ba điều: máy chủ lưu địa chỉ (mã hoá, tự xoá, tắt
   lúc nào cũng được); thông báo đi qua máy chủ của hãng; điện thoại vẫn hiện tên trang web — người
   khác có thể cầm máy thì đừng bật.
3. **Thông báo không mang nội dung.** Máy chủ gửi yêu cầu Web Push **rỗng** (RFC 8030); service worker
   tự hiện câu trung tính "Tin nhắn mới / Bạn có một tin nhắn mới. Mở trang để xem." — không "Công
   an", "cán bộ", "tố giác", không mã tra cứu, không icon. Vì không có nội dung nên **không lưu khoá
   p256dh/auth**. Bấm thông báo mở `/tra-cuu` trơn (không `?ma=`, ND-078).
4. **Mỗi lần bật là một địa chỉ MỚI** (trình duyệt huỷ đăng ký cũ rồi tạo lại). Một trình duyệt chỉ
   có một địa chỉ đẩy; dùng lại thì tin có tên và tố giác ẩn danh gửi từ cùng một máy, cùng bật
   thông báo, sẽ mang **cùng một địa chỉ** ở hai hồ sơ — người giữ bản sao CSDL + `ENCRYPTION_KEY` nối
   được tố giác ẩn danh với tên người (trọng tài `/security-review` P133). Đánh đổi: mỗi trình duyệt
   chỉ được báo cho một ý kiến một lúc (giao diện nói rõ); hồ sơ cũ mất địa chỉ, máy chủ tự xoá khi
   hãng báo 404/410.
5. **Chỉ người cầm vé PIN** xem / bật / tắt (`/api/chat/thong-bao`). Người chỉ có mã tra cứu — có thể
   là người bị tố giác — không gắn được máy mình vào hồ sơ để biết lúc nào công an hỏi thêm.
6. **Lưu tối thiểu, tự xoá:** bảng `dang_ky_thong_bao` (v41), mỗi hồ sơ một dòng (khoá chính, bật lại
   là ghi đè — atomic), địa chỉ mã hoá bằng khoá con `thong_bao_day` (HKDF từ `ENCRYPTION_KEY`, không
   thêm biến bắt buộc). Xoá khi: hồ sơ khép lại, vào thùng rác, đã xoá danh tính, quá 30 ngày (vòng dọn
   mỗi giờ ở cả ba điểm vào, chạy cả khi tính năng tắt); hãng trả 400/403/404/410; bà con bấm Tắt.
   Không route cán bộ nào đọc bảng (test canh). Nhật ký không bao giờ ghi địa chỉ.
7. **Không thành công cụ SSRF:** máy chủ chỉ gọi tới allow-list máy chủ thông báo (`fcm.googleapis.com`,
   `updates.push.services.mozilla.com`, `web.push.apple.com`, `<tên>.notify.windows.com`; https, không
   cổng, không tài khoản), kiểm lúc nhận **và** lúc gửi, `redirect: 'error'`.
8. **Cấu hình fail-safe:** `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` / `VAPID_SUBJECT`. Cả ba trống: mức
   hai tắt. Khai thiếu, sai dạng, hai khoá không cùng cặp (ký thử rồi kiểm), chủ thể không phải
   `mailto:`/`https:`: tắt và báo đỏ lúc khởi động. Tắt thì **không nhận** địa chỉ (503). Ký vé VAPID
   (ES256) bằng `node:crypto` — **không thêm thư viện**.
9. **Gửi không chặn cán bộ:** `POST /api/admin/chat/:id/messages` gọi `baoTinMoi()` không chờ; máy chủ
   thông báo treo hay máy chủ cán bộ không ra được Internet thì tin vẫn lưu, bà con vẫn thấy khi mở trang.

## Đánh đổi đã chấp nhận

- Bật mức hai là **thêm một mã định danh thiết bị gắn với tin tố giác**: ai giữ `ENCRYPTION_KEY` và bản
  sao CSDL thì giải được địa chỉ; hãng trình duyệt nối được địa chỉ với máy. Giới hạn bằng: tự bật, tự
  xoá, mã hoá, không route nào đọc ra.
- Hãng trình duyệt biết **giờ** có thông báo (không nội dung) và biết trang web nào gửi.
- Thông báo không biết hồ sơ nào: người dân có hai mã thì phải tự chọn mã ở trang tra cứu rồi nhập lại
  PIN (vé 2 giờ). Chấp nhận — đổi lại không có gì về hồ sơ trên màn hình khoá.
- Trình duyệt đổi địa chỉ (`pushsubscriptionchange`) thì service worker không tự báo lên được (không có
  vé PIN) — đăng ký cũ hỏng, máy chủ xoá khi hãng báo 410; bà con bật lại.
- Máy chủ cán bộ tách vào mạng nội bộ không có Internet thì mức hai không gửi được (ghi log, không lỗi).

## Chưa kiểm được ở P133

- Gửi thật tới FCM / Apple / Mozilla / WNS (container không có dịch vụ đẩy; đã kiểm vé VAPID bằng khoá
  công khai, kiểm service worker bằng CDP `ServiceWorker.deliverPushMessage`).
- `nang_cap_v41.sql` trên MySQL 8 thật (câu SQL chạy trên `node:sqlite` qua khung test).
- Safari / iPhone thật.
