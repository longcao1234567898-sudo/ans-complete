# Hộp Thư An Ninh Số

Nền tảng tiếp nhận, phân loại và xử lý ý kiến/tố giác công dân bằng AI, dành cho Công an xã/phường (bản demo hiện cấu hình cho Công an thị xã Tân Châu, tỉnh An Giang — xem mục [Tuỳ biến cho đơn vị](#tuỳ-biến-cho-đơn-vị)).

Gồm 2 phần độc lập, có thể chạy riêng:
- **Frontend** (thư mục gốc): React SPA — chạy được **một mình** ở chế độ offline (lưu localStorage), không bắt buộc phải có backend.
- **Backend** (`server/`): Node/Express/MySQL — bật khi cần dữ liệu thật, xác thực cán bộ, và giấu key AI khỏi trình duyệt. Xem [server/README.md](server/README.md) để biết chi tiết API.

## Trạng thái hiện tại (2026-08-08)
- ✅ `npm run build` (frontend) chạy sạch, không lỗi TypeScript.
- ✅ Backend: bộ test chạy sạch — đếm bằng `cd server && npm test`, đừng chép con số vào đây (xem ND-002).
- ⚠️ Xem mục [Việc còn tồn đọng](#việc-còn-tồn-đọng--hướng-phát-triển-tiếp-theo) trước khi bàn giao hoặc mở rộng — có vài chỗ tài liệu/cấu hình chưa theo kịp code.

## Kiến trúc & thư mục chính
```
ans-complete/
├─ src/                  Frontend (React + TS)
│  ├─ pages/              Trang công khai (Home, Gửi ý kiến, Tra cứu, Tin tức...)
│  ├─ pages/admin/         Trang quản trị (Dashboard, Bản đồ, Thùng rác, QR, Nhật ký...)
│  ├─ components/          UI theo tính năng (AIChat, FeedbackForm, Tracking, admin...)
│  ├─ services/            Gọi API / logic nghiệp vụ phía client (adminService, aiService, uploadService...)
│  └─ utils/               constants, security.ts (lá chắn nội dung), mockData.ts
├─ server/                Backend (Node + Express + MySQL), xem server/README.md
├─ database/              Schema + migration SQL (xem mục Database bên dưới)
└─ docs/                  Tài liệu — bắt đầu ở docs/README.md (bản đồ)
```

**Tài liệu bắt đầu từ đâu:** [docs/README.md](docs/README.md) là bản đồ, nói tệp nào làm việc
gì và bạn nên đọc gì trước tuỳ vai trò. Người sắp làm việc với Claude trên repo này đọc
[docs/SO-TAY-NGUOI-LAP-TRINH.md](docs/SO-TAY-NGUOI-LAP-TRINH.md).

## Công nghệ
**Frontend**: React 18 + TypeScript + Vite · Tailwind CSS · Framer Motion · TanStack React Query · React Router · react-leaflet/Leaflet (bản đồ) · recharts (biểu đồ) · xlsx (xuất báo cáo) · html5-qrcode + qrcode.react (QR) · react-markdown · react-hot-toast

**Backend**: Express · MySQL (mysql2) · JWT (jsonwebtoken) · bcryptjs · helmet · express-rate-limit · nodemailer/Resend/Brevo (email OTP) · otplib · qrcode

## Chạy dự án (dev)

### 1. Frontend
```bash
npm install          # cần Node.js >= 18
npm run dev           # http://localhost:3000
npm run build          # kiểm tra production build
npm run preview
```
Không cần backend để chạy — mặc định hoạt động offline với dữ liệu mẫu (`src/utils/mockData.ts`) và lưu vào `localStorage`.

### 2. Backend (tuỳ chọn, cần cho dữ liệu thật)
```bash
cd server
npm install
cp .env.example .env    # rồi điền JWT_SECRET/ENCRYPTION_KEY/HASH_PEPPER (bắt buộc), xem server/README.md
                         # máy cá nhân không có khoá Turnstile: sửa thêm NODE_ENV=development
npm run dev              # http://localhost:4000
```
Yêu cầu MySQL đang chạy + đã import database (xem mục dưới). Sau khi có backend, đặt `VITE_API_URL=http://localhost:4000` ở `.env` của frontend để 2 phần nói chuyện được với nhau.

### 3. Database (MySQL/MariaDB)
Mỗi tệp `.sql` tự mở đầu bằng `SET NAMES utf8mb4;`, nên chạy trên máy nào cũng đọc đúng chữ có dấu,
kể cả máy chủ Linux mặc định `latin1` (ND-043). Kiểm ngay sau khi cài:
`SELECT HEX(SUBSTRING(name,2,1)) FROM categories WHERE id = 1;` phải ra `E1BB91` (chữ "ố" của
"Tố giác tin báo"); ra `C3A1` là chữ đã vỡ, phải cài lại. Đừng kiểm bằng mắt: công cụ cài để
`latin1` hiện chữ vỡ thành chữ đúng.

Tạo database trống (tên trùng `DB_NAME` của máy chủ), rồi import theo đúng thứ tự:
```bash
mysql -u root -p -e "CREATE DATABASE hop_thu_an_ninh_so CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u root -p hop_thu_an_ninh_so < database/TRON_BO_DATABASE_V5.sql   # 1. Nền: schema gốc + nâng cấp V2–V5 + tin tức mẫu — CHỈ database trống, MỘT lần (ND-048)
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v6.sql            # 2. Mức độ khẩn cấp
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v7.sql            #    Thùng rác (xoá mềm 7 ngày)
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v8.sql            #    Quyền xoá dữ liệu cá nhân (NĐ 13/2023/NĐ-CP)
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v9.sql            #    Tăng cường bảo mật đăng nhập cán bộ
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v10.sql           #    Mã QR định vị hiện trường
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v11.sql           # 3. Gộp sự kiện trùng lặp (nhiều người báo 1 vụ)
# nang_cap_v12.sql … nang_cap_v18.sql: chạy lần lượt theo số (chưa liệt kê từng tệp ở đây — ND-006)
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v19.sql           #    Khoá chống spam tách theo loại đơn — chạy TRƯỚC khi cập nhật mã máy chủ
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v20.sql           #    Dọn dấu vết dọn theo lô và mã hồ sơ trong lý do cũ — sao lưu trước, không đảo ngược được
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v21.sql           #    Xoá dòng khoá cũ khong_ro và dòng khoá hết hạn, mã máy của đơn đã xoá danh tính, mã máy + IP đã băm của đơn quá 30 ngày — cần v19, sao lưu trước, không đảo ngược được
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v22.sql           #    Xoá mã máy trên đơn ẩn danh và dòng khoá loại ẩn danh cũ — cần v19, chạy TRƯỚC khi cập nhật mã máy chủ, sao lưu trước (rồi huỷ bản sao lưu), không đảo ngược được
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v23.sql           #    Xoá mọi dòng khoá theo địa chỉ mạng (không còn khoá IP) — chạy TRƯỚC khi cập nhật mã máy chủ, sao lưu trước, không đảo ngược được
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v24.sql           #    Gỡ người được giao của hồ sơ mức Mật (Trưởng giao lại) — cần v14; dừng máy chủ, cập nhật mã, chạy tệp, rồi mới khởi động lại; LƯU danh sách tệp in ra; sao lưu trước, không đảo ngược được
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v25.sql           #    Bảng giữ chỗ gửi tin — giới hạn đếm atomic (ADR-003 việc 1); chạy trước hay sau khi cập nhật mã đều được
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v26.sql           #    Bỏ ba cấp độ bảo mật, thay bằng cờ tố giác mật / ngoài thẩm quyền (ADR-003) — dừng máy chủ, chạy tệp, rồi cập nhật mã; LƯU danh sách in ra; sao lưu trước
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v27.sql           #    Nhật ký chỉ ghi thêm: trigger chặn sửa/xoá, khoá ngoại cán bộ đổi sang RESTRICT (ADR-003) — chạy bằng root, không cần dừng máy chủ
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v28.sql           #    Hàng sàng lọc, ghi chú nội bộ chỉ ghi thêm, giữ tin tố giác bị đánh tin giả chờ lãnh đạo (ADR-003) — chạy bằng root, dừng máy chủ, chạy tệp, rồi cập nhật mã
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v29.sql           #    Người dân bổ sung thông tin trong 72 giờ (ADR-003) — chạy lúc nào cũng được
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v30.sql           #    Cảnh báo số đơn đột biến theo địa bàn (ADR-003) — chạy lúc nào cũng được
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v31.sql           #    Đường hay ngập: cán bộ báo "đang ngập / hết ngập" trên trang Điểm đen giao thông (thêm 2 cột traffic_hotspots) — chạy trước hay sau khi cập nhật mã đều được, chạy lại không lỗi
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v32.sql           #    SỬA: tệp Word (.docx) người dân gửi kèm bị mất khi lưu (nới cột mime_type) — chạy càng sớm càng tốt
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v33.sql           #    Trích chữ tệp đính kèm (OCR nội bộ, ADR-005) — bảng trich_chu_tep
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v34.sql           #    Ngưỡng mưa riêng từng đường hay ngập, học từ các lần báo ngập (ADR-004 mục 8)
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v35.sql           #    Ghi lại tệp đính kèm không nhận được để cán bộ biết (BUG-035) — bảng tep_khong_nhan, không lưu tên tệp; chạy lúc nào cũng được
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v36.sql           #    Lưu được thiết bị tin cậy (máy ki-ốt dùng chung) — nới blacklists.kind, khôi phục dòng tin cậy bị ghi rỗng (ND-028); cần quyền ALTER, chạy lúc nào cũng được
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v37.sql           #    Đếm lần thử mã PIN phòng trao đổi theo hồ sơ (BUG-040) — bảng khoa_mo_phong; **chạy TRƯỚC khi cập nhật máy chủ** (thiếu bảng thì phòng trao đổi không mở)
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v38.sql           #    Mã xác minh số điện thoại qua Zalo/SMS (P86) — bảng ma_xac_minh_sdt (không lưu số, không lưu mã) + dem_gioi_han. ⚠️ BẮT BUỘC từ P118: thiếu dem_gioi_han thì đăng nhập cán bộ báo lỗi (ND-100)
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v39.sql           #    Nhãn "đã xác minh số điện thoại" cho tin có danh tính (P89) — thêm cột sdt_xac_minh; chưa chạy thì vẫn nhận ý kiến, chỉ không lưu nhãn
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v40.sql           #    Gửi lại cùng một lần không tạo đơn trùng (P91) — 3 cột lan_gui_* trên submissions (chỉ giữ băm, tự xoá sau 24 giờ và khi xoá danh tính); chưa chạy thì vẫn nhận ý kiến, chỉ không nhận ra lần gửi lại
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v41.sql           #    Báo người dân khi cán bộ nhắn, cả khi đã đóng trang (P133, ADR-009) — bảng dang_ky_thong_bao (địa chỉ Web Push mã hoá, tự xoá); chạy lúc nào cũng được, chưa chạy thì chỉ báo khi trang còn mở
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v42.sql           #    Lãnh đạo đổi kênh gửi mã xác minh số (Zalo / SMS) và trần tin/ngày (P136), số trực ban, giờ làm việc, đường dẫn Zalo / Facebook / web (P150, ADR-011) trên trang cán bộ — bảng cau_hinh; chạy lúc nào cũng được, chưa chạy thì gửi mã theo biến môi trường và trang người dân dùng thông tin gốc như cũ
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v43.sql           #    Danh bạ cảnh sát khu vực từng khu phố do lãnh đạo nhập, hiện ở trang Giới thiệu (P151, ADR-011) — bảng canh_sat_khu_vuc; chạy lúc nào cũng được, chưa chạy thì trang Giới thiệu không hiện mục này; cần quyền REFERENCES
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v44.sql           #    Xoá vĩnh viễn (thùng rác) chỉ xoá nội dung và danh tính, GIỮ ghi chú nội bộ và lịch sử trạng thái (BUG-076) — cột submissions.xoa_han_luc + khoá ngoại RESTRICT; chạy được trên kho đang có dữ liệu, chạy lại không lỗi; chưa chạy thì máy chủ từ chối xoá vĩnh viễn (tin ở lại thùng rác); cần quyền ALTER, REFERENCES
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v45.sql           #    Mốc thu hồi phiên cán bộ không phụ thuộc múi giờ (BUG-077) — đổi staff.sessions_valid_from sang TIMESTAMP; chạy lúc nào cũng được, chưa chạy thì mốc chỉ đúng khi người đặt mốc dùng phiên cùng múi giờ với máy chủ (HUONG-DAN-TRIEN-KHAI C5); cần quyền ALTER
mysql -u root -p hop_thu_an_ninh_so < database/nang_cap_v46.sql           #    Đăng xuất cắt cả phiên của lần đăng nhập đó (BUG-081) — thêm 3 cột trên refresh_tokens; **chạy TRƯỚC khi cập nhật máy chủ** (thiếu cột thì cán bộ không đăng nhập được); chạy lại không sao; cần quyền ALTER (HUONG-DAN-TRIEN-KHAI C4)
```
**Kiểm trigger sau khi import (BUG-069):** kho bật binlog mà tài khoản chạy tệp không có `SUPER` thì
câu tạo trigger báo `ERROR 1419` và tệp dừng ở đó — bật `log_bin_trust_function_creators = 1` trước
([HUONG-DAN-TRIEN-KHAI.md](docs/HUONG-DAN-TRIEN-KHAI.md) C2 Kiểm 3). Câu kiểm ở C3 bước 6a phải ra 4
trigger nhật ký; thiếu thì máy chủ cán bộ từ chối chạy — chạy `database/tao_lai_trigger_nhat_ky.sql`.

**Máy chạy thật (cài mới):** tệp nền có sẵn 4 hồ sơ mẫu `DEMO01`–`DEMO04` (tên giả) cho máy thử. Cài xong thì xoá:
`mysql -u root -p hop_thu_an_ninh_so < database/xoa_ho_so_mau.sql` — chỉ xoá đúng hồ sơ mẫu, không đụng hồ sơ thật (ND-085).

`TRON_BO_DATABASE_V5.sql` tự dừng nếu database đã có bảng (chưa xoá gì) và không còn câu `USE` hay `DROP TABLE` nào: trước đây nó tự chuyển sang `hop_thu_an_ninh_so` rồi xoá 10 bảng, nên chạy nhầm là mất toàn bộ hồ sơ và nhật ký. **Đừng chạy các tệp SQL bằng `mysql --force`**: cờ đó bỏ qua lỗi nên bỏ qua luôn chốt — bảng vẫn không bị xoá, nhưng dữ liệu mẫu (tin tức) bị nạp trùng. Sao lưu (`mysqldump`) trước mọi lần chạy tệp SQL trên database đang dùng.

`gan_anh_cho_tin_tuc.sql`, `nap_lai_tin_tuc.sql`, `sua_loi_anh.sql`, `tin_tuc_moi_thang_7_2026.sql` là dữ liệu tin tức mẫu/bản vá dữ liệu — tuỳ chọn, không phải schema.

File cũ `hop_thu_an_ninh_so.sql` (bản gốc, trước khi có V2–V11) vẫn còn trong repo để tham khảo lịch sử — **không dùng để cài đặt mới**, dùng `TRON_BO_DATABASE_V5.sql` ở trên.

Sau khi import, tạo mật khẩu admin:
```bash
cd server && node scripts-create-admin.js "<mật khẩu ≥ 12 ký tự: chữ thường, HOA, số, ký tự đặc biệt>"
```

## Tính năng

### Công khai (người dân)
- Gửi ý kiến/tố giác — ẩn danh hoặc có danh tính, xác thực bằng **OTP gửi qua email** trước khi backend nhận (`/api/otp`), kèm mức độ khẩn cấp (bình thường/quan trọng/khẩn cấp).
- Lá chắn nội dung 2 lớp phía trình duyệt (`src/utils/security.ts`) + kiểm tra lại phía server.
- **Chatbox hỗ trợ** (hỏi đáp) — bộ tri thức soạn sẵn về cách dùng trang, chạy ngay trên trình duyệt (`src/tro-ly/`); câu hỏi không rời máy, không gọi dịch vụ AI nào ([ADR-010](docs/adr/010-tro-ly-hoi-dap-chay-noi-bo-go-gemini.md)). Từ P152 đọc thêm dữ liệu công khai đang hiện trên web (dự báo mưa, đường ngập, điểm đen, bản đồ an ninh, tin tức, số liệu, cảnh sát khu vực) bằng các lệnh GET cố định, nạp khi mở khung trò chuyện.
- Tra cứu tiến độ bằng mã 6 ký tự.
- Phòng trao đổi với cán bộ (vào bằng mã PIN). Cán bộ nhắn thì báo cho người dân qua thông báo của trình duyệt: khi trang còn mở (không cần cấu hình), và — nếu người dân tự bật — cả khi đã đóng trang (Web Push, cần `VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY`/`VAPID_SUBJECT` ở cả hai máy chủ, tạo bằng `npm run tao-khoa-vapid`; [ADR-009](docs/adr/009-bao-nguoi-dan-khi-can-bo-nhan-web-push.md)).
- Tin tức đơn vị.
- Điểm đen giao thông và đường hay ngập (cán bộ báo "đang ngập", tự hết sau 12 giờ), kèm **dự báo mưa tự động** 4 mức từ Open-Meteo — máy chủ lấy giùm, không cần khoá; tuỳ chỉnh bằng `DU_BAO_MUA_TOA_DO` ([ADR-004](docs/adr/004-canh-bao-mua-tu-dong-open-meteo.md)). Ngưỡng mưa riêng từng tuyến học từ các lần cán bộ báo ngập.
- CAPTCHA Cloudflare Turnstile chống bot (bắt buộc khi chạy thật — thiếu `TURNSTILE_SECRET_KEY` thì máy chủ không khởi động; `NODE_ENV=development` mới được bỏ qua).
- Ảnh bằng chứng: kiểm duyệt AI + tái mã hoá qua canvas, tải lên Cloudinary nếu đã cấu hình (`VITE_CLOUDINARY_CLOUD_NAME`/`VITE_CLOUDINARY_PRESET`), fallback lưu base64 nếu chưa.
- PWA: `manifest.json` + `sw.js`.

### Quản trị (cán bộ, cần đăng nhập — mọi route dưới `/api/admin` đều qua `requireAuth`)
- Dashboard thống kê.
- Danh sách/chi tiết ý kiến: lọc, tìm kiếm, phân trang, đổi trạng thái, phân công cán bộ, xem danh tính (`/reveal`, giới hạn quyền).
- Đọc và tìm chữ trong tệp đính kèm Word (.docx và .doc đời cũ), PDF, ảnh — **OCR nội bộ** tiếng Việt và tiếng Anh, chuẩn hoá phông .VnTime (TCVN3) và VNI, không gửi tệp ra ngoài ([ADR-005](docs/adr/005-trich-chu-tep-dinh-kem-ocr-noi-bo.md)). Máy nhỏ thì đặt `TRICH_CHU_OCR=tat`.
- Hồ sơ người dân đã xin xoá danh tính: tệp đính kèm và chữ trong tệp bị che, chỉ lãnh đạo mở (có nhật ký) và xoá hẳn được từng tệp, cả bản trên Cloudinary (cần `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` ở máy chủ — ADR-005 mục 8).
- Duyệt tin (review).
- Bản đồ vụ việc (Leaflet).
- Gộp sự kiện trùng lặp — nhiều người cùng báo một vụ việc.
- Quản lý mã QR định vị (dán tại hiện trường/quầy tiếp dân).
- Chế độ Kiosk — cán bộ nhập tin "đã xác minh tại trụ sở" thay người dân.
- Thùng rác — xoá mềm, giữ 7 ngày, khôi phục được.
- Nhật ký hoạt động cán bộ + cảnh báo bất thường.
- Quản lý cán bộ, quản lý từ cấm (banned words).
- Báo cáo/thống kê, xuất Excel (xlsx).

## Biến môi trường

**Frontend** (`.env`, xem `.env.example`):
| Biến | Bắt buộc | Ghi chú |
|---|---|---|
| `VITE_API_URL` | Không | Trống = chạy offline (localStorage) |
| `VITE_CLOUDINARY_CLOUD_NAME` / `VITE_CLOUDINARY_PRESET` | Không | Bật upload ảnh lên Cloudinary (xem `src/services/uploadService.ts`) |

**Backend** (`server/.env`, xem `server/.env.example` và [server/README.md](server/README.md)) — chi tiết đầy đủ ở đó. Ba khoá `JWT_SECRET`/`ENCRYPTION_KEY`/`HASH_PEPPER` là bắt buộc, thiếu là server từ chối khởi động (cố ý, fail-safe).

⚠️ Không bao giờ đặt secret nào vào biến `VITE_*` — Vite inline thẳng vào bundle JS, ai mở DevTools cũng đọc được.

## Bảo mật
Dự án từng trải qua một đợt vá bảo mật khẩn cấp lớn (2026-08-03) — chi tiết đầy đủ (lỗ hổng, cách vá, cách kiểm chứng) ở [docs/CHANGELOG-BAO-MAT.md](docs/CHANGELOG-BAO-MAT.md). Tóm tắt các nguyên tắc còn áp dụng:
- **Fail-safe, không fail-open**: thiếu khoá bí mật → server từ chối khởi động, không âm thầm chạy với giá trị mặc định yếu.
- IP người dùng chỉ tin từ `req.ip` (đã qua `trust proxy`), không bao giờ tin header client tự đặt.
- SĐT/email băm bằng HMAC + pepper (biến môi trường, không nằm trong DB) — không phải SHA-256 trần.
- Danh tính người tố giác chỉ `admin` (Trưởng) xem được, hoặc `manager` (Phó) được Trưởng **giao đúng hồ sơ đó**; cán bộ xử lý không bao giờ xem được. Mọi lượt xem đều ghi log. Vai trò ứng với ai ngoài đời: [docs/adr/002-mo-hinh-vai-tro-cap-xa.md](docs/adr/002-mo-hinh-vai-tro-cap-xa.md).
- Access token cán bộ giữ trong RAM (không `localStorage`/`sessionStorage`); phiên khôi phục qua cookie refresh `httpOnly`.
- Hệ thống giả định **một đơn vị/một database** — xem [docs/adr/001-pham-vi-du-lieu-theo-don-vi.md](docs/adr/001-pham-vi-du-lieu-theo-don-vi.md) trước khi gộp nhiều xã/phường dùng chung một database.
- Kiểm chứng: `cd server && npm test` (không cần MySQL).

## Tuỳ biến cho đơn vị
Sửa thông tin xã/phường (tên, địa chỉ, hotline, email) tại `src/utils/constants.ts` (hằng số `UNIT`) và `server/src/lib/unit.js` (dùng trong email OTP).

## Deploy công khai

**Chạy thật: toàn bộ trên một máy Viettel** — giao diện (trang người dân + trang cán bộ), máy chủ người dân, máy chủ cán bộ; CSDL ở VNPT. **Không dùng Vercel** (quyết định 2026-10-20). Hướng dẫn từng bước cho người mới: [docs/HUONG-DAN-TRIEN-KHAI.md](docs/HUONG-DAN-TRIEN-KHAI.md) — Phần B (hai máy chủ), Phần F (giao diện, đưa bản mới lên bằng `deploy/dung-giao-dien.sh`), Phần C (CSDL VNPT), Phần G (sao lưu mã hoá).

- Ba khoá `JWT_SECRET`, `ENCRYPTION_KEY`, `HASH_PEPPER`, key AI, key mail, Turnstile secret, `VAPID_PRIVATE_KEY` chỉ đặt ở `/etc/hop-thu/*.env` trên máy chủ — không đặt ở biến `VITE_*` của giao diện.
- Trang hiện tại còn chạy trên Netlify/Vercel + Render tới đêm chuyển; `vercel.json`, `netlify.toml`, `public/_headers`, `public/_redirects`, `render.yaml` giữ lại tới lúc đó rồi xoá ([NO-KY-THUAT.md](docs/NO-KY-THUAT.md) ND-065).

## Việc còn tồn đọng / hướng phát triển tiếp theo
- **Đa đơn vị (`unit_id`)**: quyết định sớm nếu định mở rộng nhiều xã/phường dùng chung database — xem ADR 001, thêm sau khi đã có dữ liệu thật sẽ tốn kém hơn nhiều.
- Stored procedure `check_spam` trong `database/hop_thu_an_ninh_so.sql` (bản cũ) là code chết — backend không gọi tới, và so sánh SĐT dạng chữ thường với cột đã mã hoá nên không bao giờ khớp. Chưa dọn.
- `database/` có nhiều file migration rời rạc (`nang_cap_v6`…`v11`) — cân nhắc gộp vào một file "trọn bộ" mới (như `TRON_BO_DATABASE_V5.sql` đã làm cho V2–V5) khi ổn định, để người cài mới không phải chạy 7 lệnh liên tiếp.
- Chưa có test tự động cho frontend (chỉ có kiểm tra kiểu TypeScript qua `tsc`) — nếu tính năng quan trọng thêm vào, cân nhắc thêm Vitest/Playwright.

## Mã tra cứu demo
| Mã     | Trạng thái     |
|--------|----------------|
| DEMO01 | Đã tiếp nhận   |
| DEMO02 | Đang xử lý     |
| DEMO03 | Đã giải quyết  |
| DEMO04 | Từ chối        |

Ý kiến gửi mới ở chế độ offline được lưu vào `localStorage` và tra cứu được bằng mã 6 ký tự do hệ thống cấp.
