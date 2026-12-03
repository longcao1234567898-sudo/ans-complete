# Báo cáo đo tải — 80.000 người/ngày trên bản sao chạy thật (P141)

Đo ngày **2026-12-02**, mã nguồn nhánh `claude/tender-bell-t2ds24` (ngày 1 trên `631bfed`; ngày 2
trở đi có thêm P143, P144; ngày 4 có thêm P145). Mọi con số dưới đây là **số đo của lần chạy đó** — chạy lại bằng
[`kiem-tai/`](../kiem-tai/README.md) để có số của bản mã hiện tại.

> Câu hỏi của người vận hành: *"chạy đi chạy lại trong môi trường thử với dân số 80k người 1 ngày"*.

## 1. Kết luận ngắn

1. **Những ngày đầu, máy chủ chịu được dư dả.** Máy giả lập Viettel T1.Base 03 (2 vCPU) chạy cả
   ngày 80.000 người ở tốc độ **gấp 30 lần thực tế**: CPU đỉnh 63% (ngày 1) và 91% (ngày 2, nhiều
   tin có tên hơn). Ở tốc độ thật, giờ cao điểm chỉ dùng vài phần trăm CPU (mục 4).
2. **Chạy lại ngày thứ 3 thì hỏng — hệ thống chậm dần theo số tin tích luỹ.** Với ~29.000 tin,
   MySQL bão hoà ở cả ba khung cao điểm (9–11h, 14–17h, 19–22h giả lập): p95 khoảng 3 s, p99
   20–36 s, Nginx cạn kết nối, chỉ 78% người vào trang chủ tải đủ dữ liệu. Nguyên nhân: ba truy vấn quét theo số tin ở MỖI yêu cầu (bản đồ,
   dọn mã xác minh, thống kê trang chủ — ND-126..128) và `worker_connections` mặc định (ND-129).
   Với giả định nặng ở mục 3 (~10.000 tin/ngày) thì tới mức này sau 3 ngày; nếu thực tế chỉ
   bằng 1/10 thì khoảng **một tháng**. **Đã sửa ở P145 và đo lại (ngày 4, CSDL 29.000 → 42.000
   tin): 0 lỗi, 100% người vào trang chủ tải đủ, MySQL trung bình 32% (ngày 3: 65%)** — mục 4.
   Máy Viettel cần cập nhật bản mới và chạy ba lệnh Nginx mới ở B9.
3. **Không mất tin, không lộ danh tính — kể cả ngày 3 lúc quá tải.** Sau mỗi ngày, số tin trong CSDL khớp tuyệt đối số tin
   bộ sinh tải được nhận; 0 mã tra cứu trùng; 0 tin có tên chưa mã hoá; 0 IP thô; mọi lượt xem
   danh tính đều có nhật ký; máy chủ không sập lần nào. Ngày 3 có 1 deadlock — MySQL tự lùi một câu
   dọn dẹp, không mất tin.
4. **Ở tốc độ thật, thứ chặn người dùng là các giới hạn nghiệp vụ:**
   - Trần mã xác minh **500 tin/ngày** hết từ sáng → cả ngày còn lại tin có tên bị từ chối
     (ngày 1: 491/10.488 người gửi được) — ND-119.
   - Cán bộ dùng chung IP cơ quan bị giới hạn đăng nhập/làm mới phiên theo IP — ND-120, số đo ở mục 4.
   - Kiểm trùng nguyên văn tính chung mọi người — ND-118 (BUG-062).
5. **Đã sửa trong lúc đo (đã lên master, PR #4):** bộ lọc nội dung nhảm chặn nhầm tin tố giác chi tiết (P143), bộ từ khoá
   khớp nhầm "bổ sung" → súng, "tư vấn" → tự vẫn… (P144).

## 2. Môi trường

Bản sao dựng bằng `kiem-tai/dung-ban-sao.sh` — giống máy thật ở mọi chỗ ảnh hưởng tới tải, khác
ở những chỗ ghi trong [`kiem-tai/README.md`](../kiem-tai/README.md). Tóm tắt:

| Phần | Bản sao |
|---|---|
| Máy chủ | 2 tiến trình Node (công khai, cán bộ), `NODE_ENV=production`, tài khoản hệ thống riêng; Nginx đúng khối B9 + `deploy/nginx`, HTTPS, `worker_connections` mặc định — **ghim 2 nhân** |
| CSDL | MySQL 8.0, đủ schema + mọi tệp nâng cấp, tài khoản ứng dụng chỉ đọc/ghi, bộ đệm 1 GB — **1 nhân riêng** (như vDBS) |
| Giao diện | Dựng bằng `deploy/dung-giao-dien.sh`, Nginx phát tệp tĩnh |
| Dịch vụ ngoài | Máy giả: Turnstile (mã dùng một lần), SpeedSMS (trễ 0,3–0,9 s), Gemini (trễ 0,8–2,5 s), Open-Meteo, Cloudinary, máy thông báo đẩy |
| Cấu hình | Bật Turnstile, bắt buộc xác minh số, Web Push, trợ lý AI |
| Bộ sinh tải | 1 nhân riêng; mỗi người ảo một địa chỉ 127.x.y.z (Nginx ghi đè `X-Forwarded-For`) |

## 3. Giả định hành vi

Trong 80.000 người vào trang mỗi ngày (đường cong theo giờ đỉnh 20–21h và 9–11h):

| Hành vi | Tỉ lệ |
|---|---|
| Khách lần đầu (tải đủ tệp tĩnh ~2 MB) | 70% |
| Chỉ đọc (tin tức, bản đồ, điểm đen) | 60% |
| Tra cứu (75% mã thật, 25% gõ sai); trong đó 40% vào phòng trao đổi | 15% |
| Mở form gửi ý kiến; trong đó 30% bỏ ngang | 25% |
| Trong người gửi: tố giác ẩn danh / có tên (phải xác minh số) | 25% / 75% |
| Hỏi trợ lý AI | 5% |
| Cán bộ: 15 tài khoản, ca 7h30–11h30 và 13h30–17h | xem danh sách, mở hồ sơ, xem danh tính, trả lời, đổi trạng thái |

Đây là giả định **nặng hơn thực tế** (cứ 10 người vào trang thì gần 1 người gửi tin). Sửa ở hằng `TL`
đầu `kiem-tai/sinh-tai.mjs`.

## 4. Kết quả

### Cả ngày, tua nhanh 30 lần (48 phút thật cho 24 giờ)

| | Ngày 1 (trần SMS 500) | Ngày 2 (trần SMS nâng, có P143/P144) |
|---|---|---|
| Người / yêu cầu | 80.000 / 1.107.305 | 80.000 / 1.129.852 |
| Yêu cầu/giây TB / đỉnh | 382 / 774 | 390 / 785 |
| CPU máy chủ TB / đỉnh | 31% / 63% | 47% / 91% |
| p95 trong từng khung 10 s (phổ biến) | 40–70 ms | 50–130 ms |
| Tin nhận được (ẩn danh + có tên) | 3.461 + 491 | 3.463 + 9.935 |
| Gửi tin có tên thành công | 4,7% (9.985 lượt hết trần SMS) | 93,5% (685 lượt "vừa gửi rồi", ND-118) |
| Tin SMS phải gửi | 500 | 10.620 |
| Lỗi đường truyền (mã 0) | 2 | 2 |
| Toàn vẹn CSDL | đạt hết | đạt hết |

Tua nhanh làm số người đồng thời giữ như thật nhưng số yêu cầu/giây gấp 30 lần — đây là phép thử
**sức chứa**, không phải trải nghiệm. Khi tua, tệp tĩnh chỉ lấy mẫu 10% khách lần đầu (bộ sinh tải
một nhân không kham nổi 100%); Nginx phát tệp tĩnh đo ở lượt tốc độ thật.

### Giờ cao điểm, tốc độ thật (9h–9h30, 30 phút thật)

Tốc độ thật (1 giây = 1 giây), 60% người dùng 4G chung **64 IP**, cả 15 cán bộ chung **một IP
cơ quan**, khách lần đầu tải đủ tệp tĩnh, trợ lý AI đặt hạn mức kiểu gói miễn phí. Kế hoạch 30 phút;
máy thử khởi động lại ở phút thứ 13 — số dưới đây là 13 phút đầu (bản lưu giữa chừng).

| | 13 phút đầu của 9h |
|---|---|
| Người / yêu cầu | 1.117 / 37.848 |
| Đồng thời tối đa / yêu cầu/giây tối đa | 180 / 81 |
| CPU máy chủ tối đa / p95 tối đa | **6,5%** / 73 ms |
| Cán bộ đăng nhập (chung một IP) | **5/9 vào được — 4 người nhận 429** "Bạn đã thử đăng nhập quá nhiều lần. Vui lòng chờ 15 phút" (ND-120) |
| Gửi tin có tên (người dùng 4G chung IP) | 89/101 — 22 người phải bấm xác minh thêm (đều qua), **11 người bị chặn hẳn** vì mạng chung đã chạm trần |
| Gửi ẩn danh | 43/43 |
| Kiểm trạng thái khiếu nại khi mở form | 2 lượt 429 (ND-121; giao diện nuốt lỗi) |
| Trợ lý AI | 46/47 — 1 lượt "AI tạm thời không phản hồi" khi chạm hạn mức |

Ở tốc độ thật, phần cứng không phải vấn đề (vài phần trăm CPU). Thứ chặn người dùng là các giới hạn
theo IP khi nhiều người chung mạng — và kết quả này **phụ thuộc giả định 64 IP**: nhà mạng dùng nhiều
IP hơn cho địa bàn thì ít người bị chặn hơn.

### Ngày 3 (chạy lại y ngày 2 trên CSDL đã lớn)

Chạy lại y cấu hình ngày 2 (bằng chính `kiem-tai/` trong repo), CSDL đã có ~18.500 tin lúc bắt đầu.

| | Ngày 3 |
|---|---|
| Người / yêu cầu | 80.000 / 1.107.437 |
| CPU máy chủ TB / đỉnh; MySQL đỉnh | 52% / 95%; **100%** |
| p95 / p99 điển hình trong giờ bão hoà (khung 10 s) | **~3 s / 20–36 s** — 9–11h, 14–17h, 19–22h giả lập |
| p95 / p99 khung 10 s tệ nhất | 13,5 s / 53,7 s |
| Giờ vắng (0–7h, 12–13h, 18h) | p95 dưới 200 ms — hồi lại ngay khi tải giảm |
| Vào trang chủ tải đủ dữ liệu | **78,4%** (ngày 1–2: 100%) |
| Gửi tin có tên / ẩn danh thành công | 83,3% / 97,5% |
| Gửi tin p50 | 9,4 s (ngày 2: 0,13 s) |
| Nginx | 2.404 lần cạn `worker_connections` → trả 500 / cắt kết nối (ND-129) |
| Toàn vẹn CSDL | **đạt hết** — 10.471 tin nhận khớp tuyệt đối; 1 deadlock, MySQL tự lùi một câu dọn dẹp, không mất tin |

Truy vấn tốn thời gian CSDL nhất trong ngày 3 (performance_schema):

| Truy vấn | Số lần | Trung bình | Dòng quét/lần |
|---|---|---|---|
| Bản đồ công khai `GET /api/ban-do` — gộp mọi tin 30 ngày, không đệm (ND-126) | 3.918 | 415 ms | ~26.000 |
| Dọn mã xác minh ở mỗi lần xin mã — quét cả bảng (ND-127) | 2.927 | 234 ms | ~23.600 |
| Thống kê trang chủ `GET /api/thong-ke` — đếm toàn bảng, đệm 60 s nhưng không gộp yêu cầu đồng thời (ND-128) | 797 | 478 ms | ~20.600 |

Ba truy vấn này nhanh khi bảng nhỏ (ngày 1–2) nên phép đo một ngày không thấy; chạy lặp mới lộ ra.

### Ngày 4 — sau khi sửa ND-126..129 (P145)

Y cấu hình ngày 3, mã có P145 (bộ nhớ tạm gộp yêu cầu cho bản đồ và số liệu trang chủ, dọn mã
xác minh theo nhịp, Nginx `worker_connections 4096`). CSDL bắt đầu 29.038 tin, kết thúc 42.304.

| | Ngày 3 | **Ngày 4** |
|---|---|---|
| Người / yêu cầu | 80.000 / 1.107.437 | 80.000 / 1.123.561 |
| Lỗi đường truyền + 5xx (mã 0, 500) | 116.618 | **0** |
| Vào trang chủ tải đủ dữ liệu | 78,4% | **100%** |
| Gửi tin có tên / ẩn danh thành công | 83,3% / 97,5% | **93,0% / 98,6%** — phần hỏng chỉ còn 429 "vừa gửi rồi" (ND-118) và 4 số không phải di động |
| CPU máy chủ TB / đỉnh; MySQL TB | 52% / 94%; 65% | 59% / 98%; **32%** |
| Khung 10 s có p95 > 1 s | 131 / 289 | **30 / 289** — đều trong 20–22h giả lập |
| p95 trung vị theo giờ, 8h–19h giả lập | 0,6–4 s | **0,11–0,43 s** |
| Bản đồ công khai | ~415 ms mỗi lần gộp ở CSDL, gộp ở mọi lượt xem | p95 145 ms |
| Nginx cạn `worker_connections` | 2.404 lần | **0** |
| Toàn vẹn CSDL | đạt | **đạt** — 13.266 tin khớp tuyệt đối, 0 mã trùng, 0 danh tính chưa mã hoá, 0 deadlock |

Thời gian CSDL nay rải đều, không còn truy vấn công khai nào quét theo số tin; nặng nhất còn lại
là trang thống kê của cán bộ (~500 ms × 251 lần — cố ý để lại, ghi ở NO-KY-THUAT ND-128).

**Trần kế tiếp là CPU, không phải CSDL.** Khung đỉnh tối 20–22h giả lập (~750 yêu cầu/giây khi
tua 30 lần): hai nhân của máy chủ Node + Nginx 95–97%, MySQL ~33%; p95 lên 1–5 s, đuôi dài nhất
rơi vào gửi tin và xin/nhập mã (p95 gửi tin 29 s) — các lời gọi có băm scrypt (~82 ms CPU mỗi
lần, cố ý chậm để chống dò PIN và mã). Ở tốc độ thật đỉnh tối chỉ ~25 yêu cầu/giây, tức khoảng
1/30 mức này. Muốn chịu dồn dập gấp hàng chục lần (vụ việc nóng, phát QR đại trà) thì nâng máy
lên 4 vCPU, không cần sửa mã.

## 5. Kiểm chức năng trên trình duyệt thật (Playwright)

| Kiểm | Kết quả |
|---|---|
| Mọi trang người dân và cán bộ, 360 px và 1280 px | Hiện được, không lỗi JavaScript. Trang Nhật ký tràn ngang ở 360 px (ND-122); bản đồ không có nền trong máy thử (không ra Internet — ND-123) |
| Gửi có tên: xác minh số qua SMS giả → mã tra cứu + PIN | Đạt |
| Tra cứu, vào phòng trao đổi bằng PIN, nhắn tin; lãnh đạo xem danh tính (ghi nhật ký), trả lời; người dân tự nhận tin trả lời | 9/9 đạt; danh tính trong CSDL mã hoá |
| Tố giác ẩn danh | Gửi được, có mã tra cứu; CSDL không lưu tên/số/email/mã máy/chuỗi trình duyệt; lãnh đạo bấm "Xem danh tính" thì máy chủ trả 400. Giao diện vẫn bày nút đó cho hồ sơ ẩn danh (ND-125) |

## 6. Phát hiện và đề nghị

| Mã | Việc | Đề nghị |
|---|---|---|
| ND-126 | Bản đồ công khai gộp lại mọi tin 30 ngày ở mỗi lượt xem, không đệm | **Đã sửa P145** (nhớ 5 phút, gộp yêu cầu) — đo lại ở ngày 4 |
| ND-127 | Mỗi lần xin mã xác minh lại quét cả bảng mã để dọn mã hết hạn | **Đã sửa P145** (dọn theo nhịp 5 phút, chạy nền) |
| ND-128 | Thống kê trang chủ: hết đệm thì mọi yêu cầu đồng thời cùng đếm lại toàn bảng | **Đã sửa P145** (một lần đếm cho mọi yêu cầu đang chờ) |
| ND-129 | Nginx để `worker_connections` mặc định 768 | **Đã sửa tài liệu P145** (B9) — **máy Viettel phải tự chạy ba lệnh mới ở B9** |
| ND-119 | Trần SMS 500/ngày hết sớm; quy mô 80.000 người/ngày cần ~10.000 tin SMS/ngày | Quyết định vận hành: nâng trần + nạp tiền tương ứng, hoặc tắt bắt buộc xác minh khi quá tải |
| ND-120 | Cán bộ chung IP bị giới hạn đăng nhập / làm mới phiên | Sửa trong phiên riêng (đụng chống dò mật khẩu) |
| ND-118 · BUG-062 | Kiểm trùng nguyên văn tính chung mọi người | Sửa trong phiên FIX |
| ND-123 | Nền bản đồ từ OpenStreetMap — chính sách cấm dùng nặng | Xin phép OSMF hoặc dùng nguồn tile khác trước khi quảng bá rộng |
| ND-124 | Lượt vào trang lần đầu ~2 MB (≈ 160 GB/ngày ở 80.000 khách mới) | Bỏ ảnh nền thừa trên điện thoại, chia nhỏ gói JS |
| ND-121, ND-122, ND-125 | Giới hạn trạng thái khiếu nại theo IP; trang Nhật ký tràn ngang; nút xem danh tính ở hồ sơ ẩn danh | Sửa khi đụng tới |
| Trợ lý AI | ~4.000 lượt hỏi/ngày ở giả định 5% người hỏi; chạm hạn mức thì bà con nhận "AI tạm thời không phản hồi" | Gói miễn phí của Gemini chỉ vài chục tới vài trăm lượt/ngày (xem trang hạn mức của Google AI Studio) |

## 7. Đọc kết quả thế nào

- Bộ sinh tải chạy chung máy với máy chủ (nhân riêng): khi nó bận 100% thì số đo phản ánh máy đo,
  không phải máy chủ. Đã hiệu chỉnh trước: ở tua 48–60 lần nó bão hoà, nên chọn tua 30.
- Ngày 1, khung 20h30–21h30 giả lập: bộ test chạy chung nhân với MySQL (ưu tiên thấp) — độ trễ khung
  đó cao hơn thật.
- Dịch vụ ngoài là máy giả: độ trễ đặt theo mức điển hình, không đo được nhà cung cấp thật bị chậm
  hoặc sập. Kho dữ liệu cùng máy nên không tính độ trễ mạng tới vDBS.
- Ngày 3: nhân của bộ sinh tải 70–92% trong giờ bão hoà, nhân MySQL 100% — nút thắt là CSDL, không
  phải máy đo. Bảng đếm giới hạn (`dem_gioi_han`) lên ~215.000 dòng (ngày 4: ~288.000) — do bốn ngày giả lập
  dồn trong một ngày thật: máy chủ chỉ xoá dòng hết hạn quá 2 ngày THẬT (`lib/dem-gioi-han.js`).
  Máy thật không gom như vậy; ngày 4 câu cập nhật bảng này vẫn ~3 ms.
- Mẫu câu của bộ sinh tải ít hơn tiếng nói thật, nên số lượt "nội dung vừa gửi rồi" (ND-118) bị phóng đại.
