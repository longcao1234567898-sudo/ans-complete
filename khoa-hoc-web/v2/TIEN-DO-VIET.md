# Tiến độ viết nội dung (đọc khi tiếp tục sau khi ngắt)

Mỗi ngày một tệp: v2/noi-dung/ngay/NN.js (module.exports = {n, muc_tieu, hoc, lam, kiem, them}); ten/phut lấy từ đề cương.
Sau mỗi ngày: `node v2/xay.js` (0 lỗi ✖), chấm bài của ngày đó, kiểm tràn 360 px. Sau mỗi phần: chấm toàn bộ.
Id bài: <n>t, <n>t2, <n>u, <n>v… · câu hỏi <n>a..<n>h · tự luận "<n>-..." · Đáp án đúng rải đều A–D.
Liên kết ngoài: chỉ trang chắc chắn tồn tại (MDN en-US, react.dev, nodejs.org, expressjs.com, git-scm.com/book/vi/v2,
cheatsheetseries.owasp.org, web.dev, typescriptlang.org, tailwindcss.com, dev.mysql.com, nginx.org, letsencrypt.org,
sqlbolt.com, javascript.info, developer.chrome.com, code.visualstudio.com, github.com/alex/what-happens-when,
git-scm.com/docs, learngitbranching.js.org, docs.github.com, ubuntu.com, docs.npmjs.com, html.spec.whatwg.org, w3.org/WAI, validator.w3.org, ogp.me,
developers.google.com, nvaccess.org, webaim.org, fonts.google.com, flexboxfroggy.com, cssgridgarden.com, v3.tailwindcss.com,
marketplace.visualstudio.com, design-system.service.gov.uk,
unicode.org, aws.amazon.com, blog.cloudflare.com, regex101.com, owasp.org, en.wikipedia.org) + tìm kiếm YouTube https://www.youtube.com/results?search_query=... ; cuối cùng kiểm hết bằng web-fetch.

Số bài, số câu, phân bố đáp án: **chạy `node v2/xay.js` để xem**, không chép số vào đây (luật CLAUDE.md).

## Đã xong (ngày 1–55, phần 1–7)
- Phần 1 (ngày 1–8), Phần 2 (9–14): máy tập shell có origin/main, bài đồng nghiệp (ngày 14). Công cụ v2/kiem/tran3.js tìm phần tử tràn ngang.
- Đề cương sắp lại theo yêu cầu "xây nhiều vào mọi cơ chế thật": Phần 10 là 16 ngày 75–90 (xem THIET-KE.md, mục Bản đồ cơ chế).
- Video chưa dựng: xay.js ghi DC.video = các phần có đủ mp4+jpg+json trong dist/video; phần chưa có thì trang hiện
  chỗ chờ “Video đang dựng” (trang phần, thẻ trang chủ, thẻ nhỏ đầu bài), không báo lỗi.
- Phần 3 (ngày 15–21): HTML, trợ năng, biểu mẫu, kiểm ở trình duyệt ≠ bảo vệ, head/CSP; ngày 21 dựng trang 5 bước
  (21t3 là HTML dùng lại ở ngày 26). Luật chấm mới {ma_co_i}.
- Phần 4 (ngày 22–26): Bài CSS: loai html + k.html có sẵn (người học viết CSS); bài Tailwind (25): k.css = Tailwind thu nhỏ viết tay,
  người học viết HTML. Khung xem có `contain: layout paint` để phần tử fixed bám khung (23t3). Công cụ v2/kiem/chay-giai.js <id> <ngày> [rộng]:
  chạy lời giải trong khung thật rồi chụp. Lưu ý chấm CSS: border-width / height:auto / ch / line-height theo em không so được
  bằng chuanCss → dùng ma_co; giá trị phụ thuộc chế độ tối của máy thì không kiểm bằng kieu.
- Phần 5 (ngày 27–37): mỗi ngày bám tệp thật: 33 errorHandler/LoiKhoAnh/finally giữ chỗ; 34 ngayVN/dem-gioi-han (cửa sổ cố định, trượt);
  35 getPhoneError/generateTrackingCode/escapeRegex; 36 duplicate (Jaccard + bao hàm), noi-dung-nham, khop-tu-khoa;
  37 bộ lọc mini docTin → boLoc → xepHang, thử thách locTin theo thứ tự route submissions.js.
  Bài nhiều phần dùng hằng mã chung đầu tệp (37.js) ghép vào mau/giai.
- Phần 6 (ngày 38–45): 38 XSS/textContent, thoát Markdown chatbox; 39 sự kiện; 40 fetch + mã trạng thái; 41 lưu trữ trình duyệt
  (mã thiết bị, máy dùng chung, đếm khoá); 42 Web Crypto (mã hoá ≠ băm ≠ mã hoá ký tự, getRandomValues, lệch modulo, AES-GCM,
  khoá không xuất được, add thay put); 43 service worker (network-first/cache-first, chỉ lưu 200, hàng chờ, maLanGui, kết quả trước
  xoá sau, navigator.locks); 44 Web Push tự chọn bật (5 lớp giới hạn, allow-list địa chỉ đẩy, VAPID thiếu thì tắt, ADR-009);
  45 dự án ôn tập: trợ lý hỏi đáp không AI (ADR-010, ngưỡng, giảm dần, trừ điểm), thử thách DOM trợ lý mini.
- Phần 7 (ngày 46–55): 46 kiểu, interface, Record (types/feedback.ts, constants.ts); 47 kiểu hợp, ?. ??, `||` fail-open với 0,
  unknown + kiểm kiểu, apiFetch<T>, hợp có nhãn + never; 48 JSX tự thoát chữ, dangerouslySetInnerHTML, StepIndicator, Badge;
  49 props/state bất biến, setState dạng hàm, khởi tạo lười, nâng state; 50 danh sách/key, điều kiện (`#x:empty` bắt số 0 lạc),
  TrackingForm lọc ký tự; 51 nhiều bước, daThu, ẩn danh xoá danh tính, nhắc không chặn (ContactInfo); 52 useEffect, cờ con,
  hanCho/AbortController, ba trạng thái, ref chống gửi đôi, useTracking; 53 hook tự viết, useRef, Context, React Router,
  CanTrang + duocVaoTrang so theo từng đoạn; 54 ADR-007, vé cổng vào (sessionStorage, trừ 5 phút), bốn nhánh trả sớm, đổi key
  dựng lại ô, sự kiện cửa sổ, children, onTokenRef, luôn có 113, CAN_XAC_MINH + daLayVeMoi không lặp; 55 dự án Hộp thư mini
  (hàm thuần kiemBuoc/taoThanGui/nhanTrangThai, trang 3 bước gửi thật, tra cứu có cờ con, thử thách 429 + Retry-After).
  Bài nhiều phần dùng hằng mã chung đầu tệp (54.js CO_SAN_T/U, 55.js NEN_55).
- Bản tải về máy (xuat-tai-ve.js): bài nhúng vào trang (file:// chặn fetch), DC.coBai = các ngày đã có; ngày chưa có hiện
  "Ngày N đang được soạn". Người dùng đã nhận bản 45 ngày (tệp zip) và đang học; trang trên claude.ai đã cập nhật tới ngày 45.

## Bài học khi viết (đừng lặp lại)
- `ma` là thẻ String.raw: bỏ thụt lề chung, thêm \n cuối. Ghép `ma` + `ma` được, nhưng KHÔNG cắt một dòng mã ra hai lời gọi `ma`.
- Luật {goi, vao, ra}: `vao` đi qua JSON (không truyền hàm/undefined được); so sâu; hàm trả Promise thì bộ chấm chờ.
  Cần hàm giả (kho, đồng hồ, máy chủ) → viết hàm thử trong `giai`/`mau` chung (vd `thuMaHoa`, `kichBan`) rồi `goi` hàm thử đó.
- Mốc giờ trong bài chấm: tính tương đối từ một hằng BAY (vd `taoLuc: BAY - 3_600_000 + x`), đừng dùng số nhỏ tuyệt đối (43u từng hỏng vì vậy).
- Kiểm DOM: `{chu, co_chu}` đọc phần tử khớp ĐẦU TIÊN; đếm phần tử bằng `khong_co '#khung li:nth-child(K)'` — đếm tay kỹ (45u từng sai).
- Tràn ngang 360 px hay gặp ở URL dài trong lựa chọn câu hỏi: khung đã có `.chon span{overflow-wrap:anywhere}`; vẫn chạy tran3.js mỗi ngày.
- Không đặt ký tự U+FFFD (hình thoi dấu hỏi) vào nội dung: trang đăng lên claude.ai bị từ chối. Viết bằng chữ “ký tự thay thế U+FFFD”.
- Tham chiếu [[N]] chỉ tới ngày có thật và đúng chủ đề (41 từng trỏ nhầm [[47]] → sửa [[49]]). Ngày chưa viết thì trang báo "đang được soạn".
- `String.replace(chuoi, chuoiThay)`: `$'` `$&` trong chuỗi thay bị hiểu là mẫu. Chèn nội dung bài thì dùng hàm thay `() => x`.
- Bài React: `window` trong khung là đối tượng giả (không có dispatchEvent), không có sessionStorage; máy chủ giả tạo mới mỗi
  lần chạy, trễ 250–550 ms → sau thao tác gọi API dùng `{doi: 700}` (hai lần gọi nối nhau: 1300). Nút khoá: `{co: '#x:disabled'}`.
  Mã mẫu có key trùng làm trang báo "Lỗi trên trang" (53t từng vậy): mã mẫu phải sai mà không gây lỗi trang.
  Hành động cách nhau 40 ms: muốn thử "đóng trong lúc chờ" thì hàm giả phải chậm hơn (54u dùng mã "cham" 200 ms).
- Không chép mã lỗi thật dạng BUG-số (bộ dựng chặn mẫu BUG-\d{3}); mã lỗi thật có trong chú thích mã nguồn (lan-gui.js,
  submissions.js, nen-tang.js, deviceId.ts…) — đọc để hiểu, viết bài thì chỉ "BUG-xxx".

## Còn lại (theo thứ tự)
1. Phần 8 — Node.js và Express (56–66). Phần 9 — MySQL (67–74). Phần 10 — Hệ thống thật (75–90).
   Liên kết mới ở phần 7 chưa có trong danh sách trên, phải web-fetch lúc kiểm cuối: developers.cloudflare.com (54), adr.github.io (54).
   Tên, số phút từng ngày: v2/de-cuong.json. Tệp nguồn phải đọc cho từng ngày: THIET-KE.md, mục Bản đồ cơ chế.
2. Từ điển `v2/tu-dien.js` = [{tu, nghia, ngay, khac?}] — gom thuật ngữ đã giải nghĩa trong 90 ngày.
3. 10 video (THIET-KE.md, mục Video). v2/video/ đang trống; máy phiên trước có ffmpeg.
4. Kiểm toàn bộ: chấm mọi bài, tràn 360 px mọi ngày, chế độ tối, web-fetch mọi liên kết ngoài; đăng lên trang; xuất bản tải về 90 ngày.
