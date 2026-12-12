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

## Đã xong (ngày 1–90, phần 1–10)
- Phần 1 (ngày 1–8), Phần 2 (9–14): máy tập shell có origin/main, bài đồng nghiệp (ngày 14). Công cụ v2/kiem/tran3.js tìm phần tử tràn ngang.
- Đề cương sắp lại theo yêu cầu "xây nhiều vào mọi cơ chế thật": Phần 10 là 16 ngày 75–90 (xem THIET-KE.md, mục Bản đồ cơ chế).
- Video: xay.js ghi DC.video = các phần có đủ mp4+jpg+json trong dist/video; phần chưa có thì trang hiện
  chỗ chờ “Video đang dựng” (trang phần, thẻ trang chủ, thẻ nhỏ đầu bài), không báo lỗi. Đã dựng đủ 10 phần (xem mục Video bên dưới).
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
- Phần 8 (ngày 56–66): 56 Node (module, process.env, đọc tệp, sự kiện); 57 Express cơ bản (route, params, query,
  `?the=constructor` chung); 58 thiết kế API (danh từ/động từ, mã trạng thái đếm bằng grep, `{error, code}`, 404 giống nhau,
  ngoài phạm vi trả 404); 59 chuỗi middleware (thứ tự lớp, helmet/CSP/Permissions-Policy, CORS allow-list, giới hạn cỡ gói,
  415 thân nén, ba điểm khởi động); 60 IP thật (trust proxy 1, XFF[0] sai, HOST=127.0.0.1, khoá IPv6 /64, CGNAT);
  61 giới hạn tần suất (bảng giới hạn "lúc viết bài" + lệnh grep, tách XEM/GỬI, đếm theo hồ sơ giữ chỗ trước, UPDATE atomic);
  62 kiểm dữ liệu ở máy chủ (thứ tự kiểm submissions.js, sanitizeText, allow-list trường, danh sách từ cấm nói chung,
  số điện thoại); 63 bcrypt, mat-khau.js, đăng nhập một câu báo + DUMMY_HASH, JWT ghim thuật toán + audience,
  access/refresh xoay vòng, requireAuth đọc lại vai trò; 64 authorize allow-list, vai-tro.js, pham-vi-ho-so.js (một chỗ,
  NULL = có cờ, ẩn cả nhóm); 65 ba mức phản ứng khi thiếu cấu hình (không khởi động / chạy mà từ chối / ném lỗi lúc dùng),
  turnstile allow-list đúng `development`, errorHandler, 400/413 cho lỗi của yêu cầu, Express 4 không chuyển lỗi async,
  /api/health hai khoá, nhật ký không ghi gì; 66 dự án ôn tập: máy chủ hộp thư mini (66t người dân, 66t2 cán bộ, 66u ghép).
  Phát hiện khi viết: CLAUDE.md luật 1 tóm "thiếu ba khoá là không khởi động"; mã lúc viết bài: JWT_SECRET không khởi động,
  ENCRYPTION_KEY chạy mà từ chối tin có danh tính (503), HASH_PEPPER ném lỗi ở lần băm đầu. Bài 65 dạy theo mã và
  giao người học tự so (du-an), không sửa CLAUDE.md.
- Phần 9 (ngày 67–74, bài sql chạy trên sql.js): 67 bảng, kiểu, NULL, utf8mb4, ràng buộc; 68 SELECT, ORDER BY chọn trong bảng
  cố định, phân trang; 69 ghi/sửa, xoá mềm, thùng rác, nhật ký trước khi xoá thật; 70 khoá ngoại (CASCADE/SET NULL), LEFT JOIN,
  chỉ mục; 71 SQL injection (widget sql-tiem), dấu `?` chỉ thay giá trị, kiểm kiểu trước params, LIKE + ESCAPE;
  72 đếm atomic: UPDATE mở cửa sổ trong cùng câu (dem-gioi-han), giữ chỗ bằng khoá chính (giu-cho-gui, sắp xếp khoá,
  trả chỗ khi hụt), khoá duy nhất theo khung (dot-bien), giành việc bằng affectedRows (hang-doi-trich-chu);
  73 tệp nang_cap_vXX chạy lại được (IF NOT EXISTS, information_schema + PREPARE), chuyển dữ liệu theo allow-list,
  hạ cấp có chủ đích (coCotCo nhớ khi CÓ), sao lưu mã hoá Phần G, diễn tập khôi phục; 74 dự án: lược đồ có CHECK,
  mô-đun gửi tin thử bằng Promise.all, route Express bọc mô-đun.
  Phát hiện khi viết 71: mysql2 từ 3.17.0 dùng sql-escaper, đối tượng ngoài SET thành '[object Object]'; bản cũ (sqlstring)
  bung thành `cột` = giá trị. Mảng thì bản nào cũng bung thành danh sách. Đã thử thật trên 3.11.0 và 3.24.6 (bản dự án khoá);
  bài dạy đúng cả hai và dạy kiểm kiểu thay vì trông vào phiên bản.
- Phần 10 (ngày 75–90, “Hệ thống thật”): mỗi ngày đọc tệp nguồn theo Bản đồ cơ chế, bốn bài (t, t2 trong phần làm; v tự luận;
  u nâng cao). 75 tài sản, ba mối đe doạ, ADR; 76 HMAC + pepper + tách miền; 77 AES-256-GCM, khoá con, thiếu khoá thì 503;
  78 mã tra cứu, PIN scrypt, đếm sai theo hồ sơ; 79 Turnstile, vé vào cửa, phiếu đo thời gian (chỉ gắn cờ); 80 chặn ngầm theo
  mã thiết bị, không khoá IP vì CGNAT; 81 chặn trùng, mã lần gửi (409), đột biến; 82 gửi mã SMS/Zalo, trần mỗi ngày, tin trung
  tính; 83 ẩn danh thật sự, dấu nối tự xoá, xoá danh tính; 84 tố giác mật, nhật ký ghi trước, máy chủ cán bộ chỉ nghe nội bộ;
  85 chữ ký tệp, macro, PDF tự chạy; 86 node --test, test đỏ trước, FIX/RETEST; 87 bộ nhớ đệm, gộp yêu cầu, health thật, kiểm
  tải; 88 dựng giao diện, Nginx (keepalive, XFF, add_header always), certbot, ufw, hai người dùng hệ thống, giữ ba khoá;
  89 lần một tin từ nút Gửi tới cán bộ, năm nếp chạy suốt dự án, đồ thị nạp mô-đun (máy chủ công khai không chạm mã quản trị);
  90 năm câu hỏi đọc mã, bài thi cuối khoá (90t2: sửa máy chủ hộp thư có lỗi ở cả năm câu), sổ tay người lập trình (bảy dấu
  hiệu đi chệch, cổng chặn), lộ trình 30 ngày, 90u che số nhỏ trong số liệu công khai.
  Luật 10 tự đặt áp dụng suốt phần này: dòng mã nào mình nghi có lỗi chưa xác nhận thì không trích, không chỉ đường grep tới;
  dạy mẫu an toàn ở dạng chung. Các nghi vấn chỉ báo cho người dùng trong cuộc trò chuyện, không ghi vào kho.
- Từ điển `v2/tu-dien.js`: mục [tu, ngay, nghia, khac]; `ngay` là ngày giảng kỹ nhất, đã đối chiếu từng mục với nội dung ngày đó
  (tìm từ hoặc cách gọi khác trong bài). Số mục: chạy `node -e "console.log(require('./v2/tu-dien.js').length)"`.
- Bản tải về máy (xuat-tai-ve.js): bài nhúng vào trang (file:// chặn fetch), DC.coBai = các ngày đã có; ngày chưa có hiện
  "Ngày N đang được soạn". Người dùng đã nhận bản 45 ngày (tệp zip) và đang học; trang trên claude.ai (README: địa chỉ) đã cập nhật tới ngày 90.
  Bản tải về nhúng sẵn cả từ điển (`window.__TU_DIEN_SAN`), vì file:// chặn fetch; thu-tai-ve.js kiểm trang #tu-dien đếm được số từ.

- Video (v2/video/): `ve-chung.js` là thư viện vẽ chạy trong trình duyệt (nền vở kẻ ô, phụ đề ≤ 2 dòng cân đối, mẫu cảnh
  tieuDe / soDo / ma / ds / haiCot / lenh / luat); `kb-01.js`…`kb-10.js` là kịch bản từng phần (cảnh + lời thoại);
  `dung.js` mở Playwright, vẽ từng khung lên canvas, đẩy JPEG qua ffmpeg ra `dist/video/phan-NN.mp4` (1280×720, 24 khung/giây,
  H.264 CRF 24, không tiếng) kèm ảnh bìa `.jpg` và lời thoại `.json` {dai, loi:[{t,d,chu}]}. dist/ không vào git, nên dựng lại bằng
  `node v2/video/dung.js` (khoảng 45 giây mỗi phần) hoặc `node v2/video/dung.js 3 7` cho từng phần; `--thu` chỉ chụp một khung mỗi
  cảnh vào v2/kiem/anh/vd-NN-CC.jpg để soát chữ tràn, chữ dính (JetBrains Mono có chữ ghép, đã tắt bằng letterSpacing).
  Câu cuối mỗi video chỉ về các ngày chứa đủ ý của video; video không thay bài đọc.
  Bản tải về nhúng lời thoại (`window.__LOI_THOAI_SAN`) và chép thư mục video/; thu-tai-ve.js kiểm trang phần 1.
- Giọng đọc dựng sẵn (người dùng xin “đọc cho video offline”): `v2/video/doc.py` đọc lời thoại từng câu bằng Piper
  (giọng vi_VN-vais1000-medium, dữ liệu VAIS-1000, giấy phép CC BY 4.0, nên trang ghi nguồn), nối thành `dist/video/phan-NN-doc.mp3`
  (mono 40 kbps) kèm `phan-NN-doc.json` {giong, loi, doan:[[bắt đầu, kết thúc]…]}. `v2/video/doc-am.json` là bảng cách đọc chữ
  tiếng Anh, viết tắt, ký hiệu (gạch nối giữa các âm tiết, tách phụ âm ghép vì tiếng Việt không có); số 0–999 được đọc thành chữ.
  Cài: `python3 -m venv venv && venv/bin/pip install piper-tts` (bản 1.9.1 lúc viết bài). Giọng: tệp .onnx lấy từ bản phát hành
  `tts-models` của kho GitHub k2-fsa/sherpa-onnx (`vits-piper-vi_VN-vais1000-medium.tar.bz2`) vì CDN của huggingface bị mạng phiên chặn;
  tệp `.onnx.json` đi kèm có sẵn trong gói đó. Chạy: `venv/bin/python v2/video/doc.py --giong <tệp .onnx> [số phần…]`.
  `--nghe <thư mục mô hình>` cho máy nhận dạng tiếng Việt (sherpa-onnx, mô hình zipformer-vi-int8 ở bản phát hành `asr-models`)
  nghe lại từng câu, in độ khớp và các câu lệch nhất: lúc viết bài khớp trung bình 0,86, câu lệch chỉ là phiên âm tiếng Anh.
  Sửa lời thoại video thì phải chạy lại doc.py: xay.js so từng câu, lệch thì bỏ giọng của phần đó và cảnh báo.
  Trang: nút “Nghe đọc lời thoại” phát đúng đoạn của câu đang chạy, video chờ đọc xong; trong Claude thì Claude đọc, Claude từ chối
  hoặc hết lượt thì chuyển sang giọng dựng sẵn. Bản tải về nhúng mốc từng câu (`window.__DOC_SAN`) vì file:// chặn fetch.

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
- Bài express (Phần 8): `env:{...}` đặt process.env trong hộp cát; `mau_yc` thêm nút thử nhanh (chỉ GET/POST/PUT/PATCH/DELETE);
  luật có `ten` để giấu vé dài. Trạng thái máy chủ giữ qua các luật của một lần chấm: xếp luật theo kịch bản, đổi `ip`
  giữa các luật để bộ đếm giới hạn không ăn sang nhau. `log_co` chỉ đọc dòng `console.log` (không đọc console.error/warn)
  → muốn chấm "có ghi nhật ký lỗi" thì dùng `ma_co`. Hàm async ném lỗi không bắt → yêu cầu treo, hết giờ 1,5 s (giống Express 4).
  jwt giả: sign chỉ hiểu expiresIn, luôn thêm iat; verify kiểm chữ ký HS256 + exp, bỏ qua tuỳ chọn (audience, algorithms).
  Vé thử: ký sẵn bằng khoá GIẢ của bài, tính lúc dựng bằng node:crypto ngay trong tệp ngày (66.js) hoặc dán sẵn (63.js).
- Regex trong `ma` viết một gạch chéo (`/\/+$/`, `\d`); trong chuỗi JS thường (de, goi_y, ds) viết `\\` để hiện một gạch.
  `${x}` trong `ma` là nội suy thật: muốn chữ `${` thì viết `\${`.
- Luật 10 tự đặt: không trích, không chỉ vào dòng nào của dự án mà mình nghi có lỗi chưa xác nhận; dạy mẫu an toàn ở dạng chung.
- Chấm toàn bộ in "Lỗi trên trang: 404 /x": do bài XSS (38, 45, 48) chạy mã mẫu cố ý chèn `<img src=x>`; đúng thiết kế, không phải lỗi.
- Bài sql: `nap` chạy trước mã người học (đặt `PRAGMA foreign_keys = ON;` ở đây khi cần khoá ngoại). `INSERT OR IGNORE`
  bỏ qua dòng phạm UNIQUE/NOT NULL/CHECK nhưng VẪN tiêu số AUTOINCREMENT (67t từng kỳ vọng sai id). Luật `sau` chạy được
  nhiều câu, lấy kết quả SELECT cuối; trạng thái giữ qua các luật. `thay_doi` xét câu ghi CUỐI của người học.
  `ma_khong` so chuỗi con không phân biệt hoa thường: `'DELETE'` khớp cả `deleted_at` (69t2 → dùng `'DELETE FROM'`).
  pragma_index_list / pragma_index_info / pragma_foreign_key_list dùng được để kiểm chỉ mục, khoá ngoại.
  SQLite: mọi vế phải của SET đọc giá trị CŨ; MySQL gán trái sang phải (dạy ở 72, kiểm bằng sql.js thật).
- Thử tranh chấp trong bài js: CSDL giả có `await Promise.resolve()` trong mỗi hàm là đủ để Promise.all xen kẽ
  (61, 72u, 74t2). Mã mẫu phải trượt đúng ở phép thử đã định: chạy mau/giai bằng Node, in ĐẠT/TRƯỢT từng luật.
- Mã nội dòng chỉ hiểu một cặp dấu huyền; không viết ``…`` (khung không có cú pháp đó).
- Không chép mã lỗi thật dạng BUG-số (bộ dựng chặn mẫu BUG-\d{3}); mã lỗi thật có trong chú thích mã nguồn (lan-gui.js,
  submissions.js, nen-tang.js, deviceId.ts…) — đọc để hiểu, viết bài thì chỉ "BUG-xxx".

- Bộ dựng soát mọi chữ của phần học, **kể cả khối `ma`**, bằng mẫu `](…)`: một regex như `[a-z0-9]([a-z0-9-]*…)` trong khối mã
  bị báo “liên kết không phải https”. Viết lại regex (vd dùng tham chiếu ngược `\1`) hoặc thay bằng mô tả ngắn và trỏ sang lời giải.
- Phần học Phần 10 dài hơn: giữ dưới khoảng 1900 chữ theo cách đếm của bộ dựng (đếm cả chữ trong bảng, `[[N]]` thành số).
  Viết dài quá thì cắt bằng tay, không cắt bằng bỏ bảng (88 từng 2788 chữ, rút còn 1902).
- Bài js: không có `console.time`; luật `{nem, vao}` đạt khi hàm ném lỗi. Bài sql: `sau` không thử được câu ghi bị chặn;
  dữ liệu phải có dòng bắt từng biến thể sai (ROUND/floor, JOIN thường làm mất dòng, lọc trong WHERE thay vì ON); hàm cửa sổ
  dùng được; CEIL in cảnh báo cũ, tránh. Bài express: `json_co` so đối tượng theo tập con nhưng **mảng phải khớp đúng**, nên
  danh sách trả về phải nêu rõ từng trường trong đề; `'*'` là “có giá trị bất kỳ”; `khong_co_chu` soát cả thân trả lời.
- Khối mã nội dòng không được chứa dấu huyền; trong `ma` viết một gạch chéo, trong chuỗi JS thường viết hai.
- Nút có lớp `.nut` (display:inline-flex) từng đè thuộc tính `hidden`, làm nút xác nhận xoá tiến độ luôn hiện. Đã thêm
  `[hidden]{display:none!important}` ở đầu CSS; đừng bỏ dòng này khi sửa khung/1-dau.html.
- Kiểm cuối dùng hai công cụ tạm (không vào kho): quét `document.documentElement.scrollWidth > 360` trên 102 trang ở nền sáng
  và tối; quét phần tử `[hidden]` mà `getClientRects().length > 0`. Viết lại được trong vài dòng Playwright với v2/kiem/may-chu-tinh.

## Kiểm toàn bộ lần cuối (phiên làm video)
- Chấm mọi bài: đúng kỳ vọng hết. 102 trang ở 360 px, sáng và tối: không tràn, không lỗi console.
- Bản tải về 90 ngày: thu-tai-ve.js đạt; video phát được từ file://.
- Giọng đọc dựng sẵn: 10 phần, không câu nào dài hơn chỗ của nó trong video; phát đúng từng đoạn ở http và file://; 102 trang
  không tràn, không phần tử [hidden] nào hiện sau khi thêm nút nghe.
- Liên kết: xem mục Còn lại.

## Còn lại (theo thứ tự)
1. Liên kết ngoài: phiên làm video kiểm được bằng mã nguồn công khai trên GitHub (MDN, react.dev, javascript.info, OWASP,
   nodejs.org, expressjs.com, typescriptlang.org, Wikipedia qua Wikidata) và curl (nodejs.org, ubuntu.com). Các trang trên máy
   chủ mà mạng của phiên chặn (dev.mysql.com, www.sqlite.org, sqlbolt.com, web.dev, www.w3.org, nginx.org, tailwindcss.com,
   developers.cloudflare.com, jwt.io, render.com…) chưa mở được để kiểm: phiên sau có mạng rộng hơn thì web-fetch lại.
   Lấy danh sách: đọc `them[].url` của mọi ngày (bỏ tìm kiếm YouTube).
