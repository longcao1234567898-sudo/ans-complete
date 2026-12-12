# Học Web Từ Số 0 — bản 90 ngày (v2): tài liệu thiết kế

Đọc tệp này trước khi viết tiếp bất cứ phần nào. Mọi quy ước nằm ở đây.

## Mục tiêu
Người dùng (chủ dự án Hộp Thư An Ninh Số) học 90 ngày, mỗi ngày ~60–75 phút, từ số 0 tới đọc được và sửa nhỏ được dự án
(React 18 + TS + Vite + Tailwind ở `src/`; Express 4 + mysql2 + bcryptjs + jsonwebtoken + helmet ở `server/src/`).
10 phần, mỗi phần có 1 video (tự làm, có phụ đề in trong hình; trang có lời thoại đồng bộ + tuỳ chọn đọc to bằng `tts`).

## Cây thư mục (trong khoa-hoc-web/ ở gốc kho)
- `v2/khung/` nguồn trang: `1-dau.html` (title, meta, font, <style>), `2-than.html` (khung HTML), `3-*.js` (mã, ghép theo thứ tự tên).
- `v2/de-cuong.json` đề cương 90 ngày (nhúng thẳng vào index.html).
- `v2/noi-dung/phan-XX.json` nội dung từng phần (nguồn) → `dist/bai/phan-XX.json`.
- `v2/tu-dien.json` → `dist/tu-dien.json`.
- `v2/video/` bộ máy dựng video + kịch bản `kb-XX.js` → `dist/video/phan-XX.mp4|.jpg|.json` (json = lời thoại có mốc giờ).
- `v2/hinh/*.svg` → `dist/hinh/` (hình minh hoạ, nền giấy sáng ở cả hai chế độ).
- `dist/thu-vien/` react.js, react-dom.js (18.3.1 UMD dev), babel.js (@babel/standalone 7.29.17 bản min), sql.js (1.17.0 wasm-inline).
  Không commit: `node v2/lay-thu-vien.js` tải từ npm và kiểm băm SHA-256 (khác băm thì dừng).
- `v2/xay.js` ghép index.html + kiểm nội dung + chép sang dist. `v2/kiem/` kiểm bằng Playwright.
- Đăng: xem README.md, mục “Đăng lên trang” (trang 7qaXg3TK3QBFayy6vg5VSe, publish_files mọi tệp trong dist
  (bai/*.json, thu-vien/*.js, hinh/*, sau này tu-dien.json, video/*); capabilities đã khai {sample, db, user, tts}).

## Luật nội dung (bắt buộc)
- Tiếng Việt có dấu, câu ngắn, giải thích như cho người chưa biết gì; mỗi thuật ngữ tiếng Anh giải nghĩa lần đầu.
- Gắn với dự án thật nhưng: KHÔNG chép số liệu dự án (số test, số endpoint...), KHÔNG chi tiết lỗ hổng đang mở (chỉ "BUG-xxx"
  dạng chung), KHÔNG khoá/bí mật thật, KHÔNG dữ liệu cán bộ thật. Ví dụ dùng example.com, 203.0.113.10, số 0938 271 645.
- Luật dự án được trích nguyên văn khi dạy: Fail-safe không fail-open; Kiểm ở backend, luôn luôn; IP chỉ lấy từ req.ip;
  Không đặt secret vào VITE_*; Allow-list không deny-list; Mọi giới hạn đếm phải atomic; Một bug một commit.
- Mỗi ngày: muc_tieu 2–4 ý; hoc ~500–900 chữ; lam ≥1 bài `thu` (có `giai`, máy kiểm đạt với giai, không đạt với mau)
  hoặc việc `may`; kiem 4 câu (ngày ôn tập 6–8); them: thử thách + liên kết ngoài.

## Khung dữ liệu
Nguồn nội dung viết bằng JS: `v2/noi-dung/phan-XX.js` = `module.exports = {phan:N, ngay:[...]}` (xay.js require rồi ghi JSON
sang dist/bai/). Khối mã dùng `const { ma } = require('../cong-cu')`: ma`...` giữ nguyên \, tự bỏ thụt lề; viết \` cho ` và \${ cho ${.
Chữ văn xuôi để trong nháy đơn '...' (dấu ` của mini-markup không cần thoát). Từ điển: `v2/tu-dien.js` = [{tu, nghia, ngay, khac?}].
Đề cương: {"phan":[{"so","ten","ngan","vung","tu","den","mo_ta"}], "ngay":[{"n","p","ten","phut"}]}
Ngay: {"n", "ten", "phut", "muc_tieu":[2–4], "hoc":[Khoi], "lam":[Khoi], "kiem":[Cau], "them":[Khoi]}  (ten phải trùng đề cương)
Cau: {"id":"12a", "hoi", "chon":[2–6], "dung":0-based, "giai"}  id = số ngày + một chữ (a,b,c…). Rải đáp án đúng đều A–D.

Khoi (trường "k"):
- p {t} đoạn văn. Mini-markup: **đậm**, *nghiêng*, `mã`, [chữ](https://…), [[12]] = tới Ngày 12, ==dạ quang==.
- h {t} tiêu đề nhỏ · ds {t:[..]} · so {t:[..]} · ma {ngon: html css js jsx ts sql sh json text, t, ten?}
- meo {t} · luat {t} (luật dự án, trích nguyên văn) · canh {t} · du-an {t} ("Trong dự án của bạn")
- bang {dau:[..], dong:[[..]]} · hinh {src:"hinh/x.svg", alt, chu?} · widget {ten, tieu?, loi?, mau?}
  widget: byte-chu, tach-url, mo-phong-gui, lop-trang, hanh-trinh, hop-model, flex-thu, kiem-sdt, sinh-ma, bam-ma-hoa, dua-dem, lop-bao-ve, sql-tiem
- may {tieu?, buoc:[..], ma?} việc trên máy thật (id tự sinh n+"m"+thứ tự) · tu-luan {id, de, goi_y?} (goi_y = thang chấm cho Claude)
- lien-ket {t:[{ten, url https, loai: video|doc|bai|cong-cu, ghi?}]}
- thu {id, loai, de, mau, giai, goi_y:[..], kiem:[Luat], giai_thich?, cao?, html?, css?, nap? (sql), env? ({TEN: giá trị}), mau_yc? (express)}
  id: /^\d{1,2}[a-z]{1,2}\d?$/ bắt đầu bằng số ngày; dùng t, t2, u, v… (TRÁNH "m"+số: trùng id việc trên máy).
  Bộ kiểm (v2/kiem/chay-thu.js) đòi: giai ĐẠT, mau CHƯA ĐẠT.

Luật kiểm (mọi luật có thể có "bao" = lời nhắc khi trượt, "ten" = mô tả thay thế):
- js/ts (Worker, dừng sau 4 giây; console, hẹn giờ, Promise, fetch giả, test/it/describe, assert, require):
  {log} {log_co} {log_so} {khong_loi:true} {goi, vao:[..], ra} {nem, vao} {ma_co} {ma_khong} {test_dat:N}
  {test_bat:"tenHam", loi:"function tenHam(...) {...bản sai...}"} (bản sai nối vào cuối; người học phải khai báo bằng function tenHam)
  require có: express helmet cors express-rate-limit jsonwebtoken bcryptjs bcrypt node:assert(/strict) node:test node:crypto dotenv.
  crypto: createHash('sha256'), createHmac('sha256',k), randomBytes(n).toString('hex'|'base64url'), randomInt, randomUUID, timingSafeEqual.
  process.env lấy từ k.env (mặc định {}). TypeScript chỉ bỏ kiểu, KHÔNG kiểm kiểu (bài phải nói rõ: kiểm kiểu thật là `npm run build`).
- html: {tieu_de:"…"} (thẻ <title>) {co, it_nhat?} {khong_co} {chu, co_chu} {thuoc_tinh, ten_tt, la?} (la:true hoặc thuộc tính bật/tắt
  như required = chỉ cần có) {kieu, prop, la (chuỗi hoặc mảng)} {media, prop, la} {ma_co} {ma_khong} {ma_co_i} (không phân biệt hoa thường, vd <!doctype html>)
  Khung xem là shadow DOM có phần tử html và body thật (bộ chọn html, body, html[lang] dùng được; :root đổi thành :host).
  <link>, <script>, on*= bị gỡ. Ảnh chỉ dùng hinh/*.svg cạnh trang hoặc data:. html? có sẵn → người học viết CSS.
- dom (k.html cố định + JS người học trên luồng chính, chặn vòng lặp vô hạn): thao tác {bam} {nhap, gia_tri} {chon_gt, gia_tri} {gui} {doi:ms}
  xen với luật như html + log. document giả chỉ tìm trong khung; localStorage giả; fetch = máy chủ giả.
- react (TSX qua Babel, React 18, function App() hoặc export default; hook dùng thẳng hoặc React.useState): như dom.
- sql (sql.js + CSDL_MAU; k.nap chạy trước; cú pháp MySQL được đổi: (BIG)INT … AUTO_INCREMENT, ENGINE, UNSIGNED, ENUM, COMMENT '…', ON UPDATE CURRENT_TIMESTAMP, NOW(), CURDATE(),
  ROW_COUNT(), SHOW TABLES, DESCRIBE, ON DUPLICATE KEY UPDATE / VALUES(c)):
  {ra:[[..]], thu_tu?:false} (kết quả SELECT cuối) {sau:"SELECT…", ra} {cot:[..]} {thay_doi:N} {ma_co} {ma_khong} (ma_* không phân biệt hoa thường)
- express (máy chủ giả trong Worker): {yeu_cau:{method,url,body?,ip?,headers?}, trang_thai?, json_co? (tập con, "*" = có), co_chu_tra?,
  khong_co_chu?, tieu_de?:{Tên: giá trị|"*"}} {log/log_co/khong_loi} {ma_co/ma_khong}. req.ip mặc định 203.0.113.10.
- shell (bắt đầu ở ~ trống; `git clone https://example.com/hop-thu-mau.git` cho dự án mẫu 3 commit, .gitignore có node_modules/ .env dist/ buglogs/):
  {thu_muc} {tep, co_chu?} {khong_tep} {cwd} {git_commit:N, kho?} {git_nhanh} {tren_nhanh} {commit_co} {git_sach:true} {git_bo_qua:"~/…/.env"}
  {lenh_da_go:"git add"}. giai = các lệnh, mỗi dòng một lệnh; dòng `#ghi ["đường/dẫn","nội dung"]` = ghi tệp (như sửa bằng nano).

## Dữ liệu mẫu dùng chung (máy chủ giả và CSDL)
- Máy chủ giả (fetch trong js/dom/react): POST /api/submissions {loai: phan-anh|to-giac|gop-y, noi_dung 10–5000, an_danh, so_dien_thoai?}
  → 201 {ma_tra_cuu, trang_thai:'moi'}; 3 lần/60 giây rồi 429. GET /api/tra-cuu/:ma (6 ký tự in hoa/số; ABC234 có sẵn: dang-xu-ly)
  GET /api/tin-tuc (3 tin {id, tieu_de, ngay}) · GET /api/thong-ke {tong:128, da_xu_ly:117, dang_xu_ly:11} · /api/loi → 500. Trễ 250–550 ms.
- CSDL_MAU: can_bo(id, ten_dang_nhap, vai_tro, khu_vuc) 4 dòng (canbo01..03 khu phố 1..3, lanhdao01); submissions 12 dòng
  (loai: phan-anh 6, to-giac 4, gop-y 2; trang_thai: moi 5, dang-xu-ly 3 (id 2,5,10), da-xu-ly 4; mỗi khu phố 4; an_danh=0: id 3,6,10);
  danh_tinh(submission_id, ho_ten, so_dien_thoai) chỉ 3 dòng mã hoá giả "enc:v1:…".
- Số điện thoại mẫu HỢP LỆ: 0938 271 645 (0901234567 bị bộ kiểm dự án coi là dãy liên tiếp: chỉ dùng làm ví dụ bị từ chối).

## Lưu tiến độ
- db (khi có): doc `data/users/<id>/tien-do` = {v:2, luc, bat_dau, xong:{n:ngày}, cau:{id:i}, dat:{id:1}, may:{id:1}, xem:{p:1}};
  doc `data/users/<id>/ngay-N` = {luc, ma:{id:code}, ghi:"…", tl:{id:"…"}}. Hợp nhất: xong/dat/may/xem lấy hợp; cau, ngay-N: mới hơn thắng.
- localStorage (luôn, bọc try/catch): 'hoc-web-90:v2' và 'hoc-web-90:v2:ngay-N'.
- Ghi: gom 1,2 giây, mỗi doc một lần ghi tại một thời điểm, chỉ khi đổi.

## Video
- 1280x720, 24 khung/giây, H.264 CRF ~24, không tiếng; phụ đề 2 dòng tối đa ở đáy, chữ ≥ 40px.
- Kịch bản kb-XX.js: danh sách cảnh, mỗi cảnh {dai giây, ve(t, s), loi:[[giây, "câu"]]}; t tính trong cảnh.
- Xuất video/phan-XX.json = {dai, loi:[{t, d, chu}]} cho trang (lời thoại, bấm câu để tua; đọc to bằng tts nếu có).
- Giọng đọc dựng sẵn video/phan-XX-doc.mp3 + .json {giong, loi, doan} (v2/video/doc.py, Piper): chạy không cần mạng; Claude đọc được thì ưu tiên Claude.

## Giao diện
Giữ ý tưởng vở ô ly (mực tím, bút đỏ chấm Đ/S, dạ quang), token màu như bản 17 bài. Trang chủ: thẻ "Hôm nay" + lưới 90 ô
theo 10 phần (thời khoá biểu). Định tuyến bằng hash: #ngay-N, #phan-N, #tu-dien, #hoi, (trống) = trang chủ.

## Bản đồ cơ chế thật → ngày học (yêu cầu thêm của người dùng: "xây nhiều vào mọi kiến thức của web đã xây")
Đề cương sắp lại (vẫn 90 ngày, 10 phần): HTML 15–21, CSS 22–26, JS 27–37, JS trên trang 38–45, TS+React 46–55,
Express 56–66, MySQL 67–74, **Phần 10 “Hệ thống thật: bảo vệ người tố giác” 75–90**. Mỗi ngày dưới đây PHẢI đọc tệp nguồn
tương ứng trong kho (gốc kho, ngoài khoa-hoc-web/) trước khi viết (kiểm lệch nhánh trước: luật 11). Không chép con số giới hạn như chân
lý: dạy cách tìm bằng `grep` và ghi "lúc viết bài là …". Không chép mã BUG-số (bộ kiểm chặn), SEC-DEC/ND/P thì được.
- 19 kiểm trên trình duyệt ≠ bảo vệ (luật 2) — src/components/FeedbackForm/*, routes/submissions.js
- 20 tiêu đề bảo mật nhìn từ trang — public/_headers, nen-tang.js (helmet CSP, Permissions-Policy, Referrer-Policy)
- 28 NFC, bỏ dấu — lib/chuan-hoa-van-ban.js (TCVN3/VNI→Unicode), duplicate.js
- 33 lỗi không lộ chi tiết — middleware/errorHandler.js · 34 cửa sổ thời gian — lib/dem-gioi-han.js
- 35 regex: số di động VN 10 số; mã tra cứu bỏ 0/O 1/I/L — lib/helpers.js, routes/xac-minh-sdt.js
- 36 chuẩn hoá + độ giống (duplicate.js), gõ bừa (noi-dung-nham.js), khớp theo ranh giới từ (khop-tu-khoa.js: "bổ sung"≠"súng"), phan-loai.js không gọi AI
- 38 XSS, textContent; chatbox thoát Markdown (src/tro-ly) · 40 fetch + mã trạng thái CAN_XAC_MINH… (ADR-008 §7)
- 41 mã thiết bị UUID, điều không được lưu · 42 Web Crypto khoá không xuất được · 43 service worker, hàng chờ, maLanGui (lan-gui.js, public/sw.js, ADR-008)
- 44 Web Push tự chọn bật (thong-bao-day.js, ADR-009) · 45 trợ lý chạy trên trình duyệt (src/tro-ly, ADR-010)
- 54 OXacMinhNguoiMay.tsx, CongVao.tsx (ADR-007)
- 59 helmet/CSP/CORS allow-list/giới hạn cỡ gói — nen-tang.js + index.js (BA biến thể khởi động)
- 60 trust proxy 1, req.ip, khoaIp gom IPv6 /64, HOST=127.0.0.1 — nen-tang.js, gioi-han-chung.js
- 61 express-rate-limit; tách XEM/GỬI (gioi-han-chung.js, vì CGNAT); giới hạn riêng từng route (tracking, auth, chat, tts, thong-ke, ban-do)
- 62 security.js kiểm lại ở máy chủ · 63 routes/auth.js, lib/token.js (access ngắn + refresh lưu DB thu hồi được), middleware/auth.js (hỏi DB mỗi yêu cầu), lib/mat-khau.js
- 64 lib/vai-tro.js, middleware/authorize.js (allow-list vai trò), lib/pham-vi-ho-so.js (một chỗ; cờ NULL = coi như có cờ)
- 65 thiếu JWT_SECRET/ENCRYPTION_KEY/HASH_PEPPER không khởi động; thiếu Turnstile ở máy thật thì cảnh báo to
- 68 ORDER BY allow-list (luật 5) · 69 xoá mềm, thùng rác · 73 database/nang_cap_vXX.sql, chưa chạy tệp nâng cấp thì hạ cấp có chủ đích
- 72 giu-cho-gui.js (giữ chỗ bằng khoá chính), dem-gioi-han.js (UPDATE có điều kiện), khoa-mo-phong.js, hang-doi-trich-chu.js (giành việc bằng affectedRows), dot-bien.js (khoá duy nhất theo khung)
- 75 CLAUDE.md mô hình đe doạ, cách đọc ADR, bản đồ OWASP · 76 HMAC + pepper + tách miền (bamRieng), OTP lưu băm (otp.js)
- 77 crypto.js AES-256-GCM, khoá con, 503 khi thiếu khoá · 78 helpers.js mã tra cứu, tracking.js, bam-pin.js (scrypt), khoa-mo-phong.js (đếm theo hồ sơ)
- 79 turnstile.js, cong-vao.js (vé JWT có jwtid), phieu-mo-form.js (đo ở máy chủ, chỉ gắn cờ), ADR-006 CAN_XAC_MINH_THEM + xác minh nghiêm ngặt
- 80 chan-spam.js (mã thiết bị, chặn ngầm, 24 giờ / tái phạm liên tiếp, không khoá IP vì CGNAT), sang-loc.js
- 81 duplicate.js, lan-gui.js (dấu vân lần gửi, 409), dot-bien.js · 82 routes/xac-minh-sdt.js (các lớp chặn), kenh-gui-ma.js (tin trung tính, không dấu, kênh thử chỉ máy cá nhân), cau-hinh-gui-ma.js (lãnh đạo chọn dưới trần máy chủ), kenh/esms.js, kenh/speedsms.js
- 83 ADR-006 (không vân tay trình duyệt), vong-doi-dau-noi.js (30 ngày), tep-khong-nhan.js (không lưu tên tệp), tep-sau-xoa-danh-tinh.js, tin ẩn danh không đọc mã máy
- 84 to-giac-mat.js, danh-muc-nhat-ky.js (ghi nhật ký TRƯỚC), may-chu-can-bo.js (127.0.0.1:4001, mạng cơ quan), sang-loc.js
- 85 anh-an-toan.js, tai-lieu-an-toan.js (chữ ký tệp, macro, /JavaScript), trich-chu/ (tiến trình con), link ảnh kiểm lại không theo chuyển hướng
- 86 server/tests (node --test), test đỏ trước, QUY-TRINH FIX/RETEST · 87 nho-tam.js (gộp yêu cầu), kiem-kho.js, giu-thuc.js, kiem-tai/
- 88 Nginx, certbot, tường lửa, hai máy chủ, render.yaml, giữ khoá, sao lưu · 89 đọc trọn đường đi một tin

Máy tập shell (từ ngày 14): kho mẫu có origin/main; `fetch`, `pull`, `push` (-u, từ chối khi kho từ xa có commit mới),
`rev-list --left-right --count A...B`, `log A..B`, `diff A B`, `branch -a/-r`, `merge origin/main`; .gitignore hiểu dòng `!`.
Bài có `dong_nghiep: true`: sau khi clone, “đồng nghiệp” đã đẩy commit "Them bo dem luot truy cap" xoá dòng buglogs/ khỏi
.gitignore (tái hiện chuyện thật của dự án) — chỉ lộ ra sau `git fetch`/`git pull`. Luật chấm mới: {tep, khong_co_chu},
{xa_khop:"origin/main"} (nhánh cùng tên trùng với bản trên kho từ xa = đã đẩy).
