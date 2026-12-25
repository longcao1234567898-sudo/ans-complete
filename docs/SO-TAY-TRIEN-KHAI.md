# Sổ tay triển khai — từng bước, cho người không biết lập trình

Sổ tay này dẫn đi **từ lúc thuê dịch vụ tới lúc trang chạy thật**, rồi các việc phải làm định kỳ.
Mỗi bước ghi: **làm gì · bấm/gõ gì · thấy gì là đúng · sai thì làm gì**.

Các khối lệnh dài (tệp cấu hình) nằm ở [HUONG-DAN-TRIEN-KHAI.md](HUONG-DAN-TRIEN-KHAI.md) — gọi tắt
là **"tài liệu kỹ thuật"**. Sổ tay ghi đúng tên mục để mở ra chép (ví dụ "tài liệu kỹ thuật, mục B8").

> **Phương án đã chốt (2026-10-20, viết lại sổ tay 2026-11-16):** mọi thứ ở **Viettel** — máy chủ **Cloud Server gói CS1** (chạy
> giao diện + máy chủ người dân + máy chủ cán bộ) và kho dữ liệu **Viettel Database Service (vDBS)**
> gói **T2.VDBS 1 Standalone, MySQL 8.0**, nối với nhau bằng **mạng nội bộ (Private Access)**. Bản sao
> lưu mã hoá gửi sang **Bizfly** (nhà khác). Không dùng Vercel, Render, Aiven, VNPT.

---

## Trước khi bắt đầu — 5 quy tắc

1. **Không bao giờ** gửi cho ai (kể cả Claude): mật khẩu, **ba khoá bí mật**, nội dung tệp `.env`.
   Cần nhờ xem màn hình thì **che** những thứ đó trước khi chụp.
2. Chép lệnh **nguyên dòng**. Thấy chữ đỏ, chữ `error`, `failed`, `denied` → **dừng**, chụp màn hình
   gửi Claude. Đừng đoán.
3. Làm **từng chặng**, xong chặng nào đánh dấu ☑ chặng đó. Dừng giữa chừng được.
4. Chỗ nào viết `ten-mien.vn` → thay bằng **tên miền thật** của đơn vị. `IP-MAY-VIETTEL` → dãy số
   địa chỉ máy. `DIA-CHI-KHO` → địa chỉ riêng của kho vDBS.
5. **Trang đang chạy cũ (Netlify/Vercel + Render + Aiven) vẫn phục vụ người dân** tới tận đêm chuyển
   (chặng 13). Mọi việc trước đó làm thoải mái, không ảnh hưởng ai.

### Ba thao tác dùng suốt sổ tay

| Thao tác | Cách làm |
|---|---|
| **Mở cửa sổ gõ lệnh** trên máy Windows | Bấm **Start** → gõ `PowerShell` → bấm mở |
| **Dán** chữ đã chép vào cửa sổ đó | Bấm **chuột phải** (không phải Ctrl+V) |
| **Sửa một tệp** bằng `nano` (trình sửa chữ trên máy Viettel) | Dán nội dung → **Ctrl+O**, **Enter** (lưu) → **Ctrl+X** (thoát) |

---

## Chặng 0 — Chuẩn bị (làm ở cơ quan, chưa cần máy)

- [ ] **Ba khoá bí mật** đang dùng: vào Render → dịch vụ máy chủ → **Environment** → bấm hiện giá
      trị `JWT_SECRET`, `ENCRYPTION_KEY`, `HASH_PEPPER` → chép ra **giấy và 2 USB**, cất tủ có khoá.
      ⚠️ `ENCRYPTION_KEY` sai một ký tự là **mất vĩnh viễn toàn bộ danh tính đã lưu**.
- [ ] Chép thêm (cùng chỗ) các giá trị còn lại trong Render Environment: `TURNSTILE_SECRET_KEY`,
      `BREVO_API_KEY`, `MAIL_USER`, `CLOUDINARY_*`, thông tin CSDL Aiven (`DB_HOST`,
      `DB_PORT`, `DB_USER`, `DB_PASSWORD`). Bỏ qua `GEMINI_*` — trợ lý đã chạy trên trình duyệt (P148).
- [ ] Vào được: tài khoản **GitHub** (kho `ans-complete`), **Cloudflare** (Turnstile), **Aiven**,
      **trang quản lý tên miền** (nơi đã mua tên miền).
- [ ] Một **máy tính Windows** ở cơ quan để làm việc.
- [ ] Hỏi Claude: **còn mã lỗi nào đang mở phải xong trước đêm chuyển không** (BUG-033 đã xong ở
      P103; xem thêm chặng 13).

**Xong khi:** đánh dấu đủ 5 ô.

---

## Chặng 1 — Thuê dịch vụ Viettel

1. Đăng ký **Cloud Server gói CS1** (2 vCPU, 4 GB RAM) + **mua thêm 30 GB ổ** (tổng 50 GB).
   Hệ điều hành chọn **Ubuntu 24.04**. Chọn khu vực (Hà Nội hoặc TP.HCM) — **nhớ khu vực này**.
   Trước khi mua, hỏi Viettel đủ các câu ở **tài liệu kỹ thuật, mục B1** (máy) và **C1** (kho).
2. Đăng ký **vDBS gói T2.VDBS 1 Standalone**, **MySQL 8.0**, kiểu truy cập **Private Access**,
   **cùng khu vực và cùng mạng (VPC)** với máy CS1. Bấm **Dùng thử** — chạy xong chặng 6 rồi mới
   trả tiền. Cách tạo từng bước: **tài liệu kỹ thuật, mục C2**, phần "Trên trang quản trị Viettel"
   (đặt mật khẩu root kho chỉ chữ và số · **Connect To Other Subnet** · bật sao lưu tự động 01:00,
   giữ 14 bản).
3. Ghi lại vào giấy (cất cùng ba khoá):

| Ghi lại | Lấy ở đâu |
|---|---|
| `IP-MAY-VIETTEL` | Trang quản trị máy CS1 — địa chỉ **công khai** (4 cụm số, vd `103.45.67.89`), dùng để vào máy và trỏ tên miền |
| `IP-MAY-CHU` | Trang quản trị máy CS1 — địa chỉ **riêng** trong mạng VPC (thường `10.…` hay `192.168.…`), dùng để tạo tài khoản kho |
| Mật khẩu root máy CS1 | Viettel gửi khi tạo máy |
| `DIA-CHI-KHO` | Trang quản trị vDBS — địa chỉ **riêng (private host)** |
| `CONG-KHO` | Trang quản trị vDBS, thường là `3306` |
| Mật khẩu root kho | Tự đặt ở bước 2 |

**Xong khi:** máy CS1 và kho vDBS đều ở trạng thái **Active / Đang chạy**, đã ghi đủ bảng trên.

---

## Chặng 2 — Tên miền cho hai máy chủ

Vào **trang quản lý tên miền** → **Quản lý DNS** → thêm 2 dòng:

| Tên (Host) | Loại | Giá trị |
|---|---|---|
| `api` | A | `IP-MAY-VIETTEL` |
| `canbo-api` | A | `IP-MAY-VIETTEL` |

⚠️ **Chưa đổi** hai dòng `@` và `www` (đang trỏ về trang cũ) — đổi ở đêm chuyển.

**Đúng khi:** trong PowerShell gõ `nslookup api.ten-mien.vn` ra đúng `IP-MAY-VIETTEL` (có thể
phải chờ 5–60 phút).

---

## Chặng 3 — Vào máy Viettel và khoá cửa

Làm theo **tài liệu kỹ thuật, mục B3**. Tóm tắt:

```
ssh root@IP-MAY-VIETTEL
```

- Hỏi `Are you sure...` → gõ `yes`. Gõ mật khẩu root (không hiện chữ là bình thường).
- **Đúng khi:** dòng cuối có dạng `root@...:~#`.
- Rồi làm tiếp phần **"Đổi sang đăng nhập bằng khoá"** trong B3: tạo khoá trên Windows, dán vào máy,
  **mở cửa sổ mới thử vào được không cần mật khẩu**, rồi mới tắt đăng nhập bằng mật khẩu.

⚠️ Giữ cửa sổ cũ mở tới khi cửa sổ mới vào được. Lỡ tự khoá mình ngoài → vào bằng nút **Console**
trên trang quản trị Viettel.

---

## Chặng 4 — Tường lửa

Chép nguyên khối lệnh ở **tài liệu kỹ thuật, mục B4**. Khi hỏi `Proceed with operation (y|n)?`
gõ `y`.

**Đúng khi:** lệnh cuối `ufw status` hiện đúng ba cổng **22, 80, 443** (OpenSSH, 80/tcp, 443/tcp).

Trên trang quản trị Viettel, phần **Security Group** của máy CS1: chỉ cho vào cổng **22, 80, 443**.
⚠️ **Không mở 4000, 4001, 3306.**

---

## Chặng 5 — Cài phần mềm

Chép nguyên khối lệnh ở **tài liệu kỹ thuật, mục B5**. Màn hình hồng/xanh hỏi tự cập nhật → chọn
**Yes**. Mất 3–10 phút.

**Đúng khi:** `node -v` ra `v22...`.

---

## Chặng 6 — Kiểm kho vDBS (lúc còn dùng thử)

Làm đúng **tài liệu kỹ thuật, mục C2**, phần "Trên máy CS1": các phép kiểm, mỗi lệnh hỏi mật
khẩu root của kho.

| Kiểm | Ghi lại kết quả |
|---|---|
| 0. Đường nội bộ thông chưa (`SELECT VERSION()` ra `8.0.x`) | ☐ Thông  ☐ `Can't connect` |
| 1. Kho có mã hoá đường nối không | ☐ Có  ☐ Không |
| 1b. (Kiểm 1 ra Có) Tên máy trên chứng chỉ của kho | ............................ |
| 2. Cấp được quyền `SHOW_ROUTINE` không | ☐ Được  ☐ `Access denied` |
| 3. `log_bin_trust_function_creators` | ☐ `ON`  ☐ `OFF` → đã bật được  ☐ Không bật được |

Từ kết quả Kiểm 1, **ghi lên giấy dòng `KHO_TLS=…` phải gõ** (đầu Phần C tài liệu kỹ thuật) — dùng
lại ở chặng 9, 13, 14 và mỗi lần nâng cấp kho.

**Gửi Claude ảnh chụp kết quả** (che mật khẩu nếu có). Kiểm 0 không thông, hoặc Kiểm 3 ra "không
bật được" thì **dừng**, chưa trả tiền vDBS — Claude sẽ đưa cách khác.

---

## Chặng 7 — Lấy mã nguồn về máy

Làm theo **tài liệu kỹ thuật, mục B6**:

1. Chạy hai lệnh đầu → máy in ra một dòng dài bắt đầu bằng `ssh-ed25519` → bôi đen, chép.
2. Trên **GitHub** → kho `ans-complete` → **Settings** → **Deploy keys** → **Add deploy key** → đặt
   tên `may-chu-viettel`, dán dòng vừa chép → **KHÔNG tích** *Allow write access* → **Add key**.
3. Chạy các lệnh còn lại của B6.

**Đúng khi:** lệnh `npm ci` chạy xong, không có dòng `ERR!`.

---

## Chặng 8 — Tệp cấu hình bí mật

Làm theo **tài liệu kỹ thuật, mục B7**: tạo 2 tệp `cong-khai.env` và `can-bo.env`.

Chỗ khác so với B7 (vì kho ở Viettel):

| Dòng | Ghi gì |
|---|---|
| `DB_HOST` | `DIA-CHI-KHO` — chặng 6 kiểm 1 ra **Có** thì ghi đúng **tên trên chứng chỉ** (kiểm 1b), không ghi địa chỉ IP |
| `HOST` | Giữ nguyên `127.0.0.1` như B7 ghi sẵn — **không đổi**. Đây là chốt để cổng 4000/4001 không lọt ra ngoài |
| `DB_PORT` | `CONG-KHO` (thường `3306`) |
| `DB_USER` | `hop_thu_ung_dung` — tài khoản riêng của ứng dụng, **không** dùng root. Tạo bằng hai lệnh SQL ở B7 mục "Tài khoản CSDL cho ứng dụng" (chạy bằng root kho, `IP-MAY-CHU` = địa chỉ **riêng** ở chặng 1) |
| `DB_PASSWORD` | Mật khẩu của `hop_thu_ung_dung` (giữ mật khẩu root kho riêng — chỉ dùng cho chặng 9 và các tệp nâng cấp) |
| `DB_SSL_CA` | Chặng 6 kiểm 1 ra **Có** → giữ dòng, dán tệp CA Viettel cấp vào `/etc/hop-thu/ca-db.pem`. Ra **Không** → **xoá hẳn dòng này** |
| Ba khoá, `TURNSTILE_*`, `BREVO_*`, `MAIL_USER`, `CLOUDINARY_*` | Chép y nguyên từ giấy ở chặng 0 |
| `TURNSTILE_SECRET_KEY` | Ghi ở **cả hai tệp** (`cong-khai.env` và `can-bo.env`), giống hệt nhau. Thiếu ở `can-bo.env` thì đăng nhập cán bộ mất lớp chống máy dò mật khẩu |
| `CORS_ORIGIN`, `CLIENT_URL` | `https://www.ten-mien.vn` |
| `TRICH_CHU_OCR` | Để trống (máy 4 GB đọc chữ được) |

Cuối B7 có lệnh `chmod` khoá quyền tệp — **bắt buộc chạy**.

**Đúng khi:** ba khoá và `TURNSTILE_SECRET_KEY` ở hai tệp **giống hệt nhau** (so từng ký tự
trên giấy). Ở chặng 10, nhật ký máy chủ cán bộ **không** được có dòng đỏ
"CHỐNG MÁY TỰ ĐỘNG ĐANG TẮT".

---

## Chặng 9 — Tổng duyệt: chép thử dữ liệu từ Aiven sang vDBS

Chép thử một lần để chắc đường đi thông, **trang cũ vẫn chạy bình thường** (chưa tắt Render).

Làm theo **tài liệu kỹ thuật, mục C3**, cột **"Tổng duyệt"**: gõ dòng `KHO_TLS=…` (chặng 6) trước,
rồi chạy các bước 2, 3, 4, 5b, 6, 8 — **bỏ bước 1** (không tắt Render) và **bỏ bước 5a**. Bước 7
để chặng 10 làm.

**Đúng khi:** bước 6 (đối chiếu) ra **bốn số bằng nhau** ở Aiven và vDBS.

❌ Lỗi `ERROR 1419` → tham số chặng 6 kiểm 3 chưa bật. Lỗi khác → xem bảng lỗi cuối mục C3.

---

## Chặng 10 — Cho hai máy chủ tự chạy

Làm theo **tài liệu kỹ thuật, mục B8**: tạo 2 tệp, rồi chạy khối "Bật và kiểm".

**Đúng khi:**
- `systemctl status ...` hiện chữ xanh **active (running)** ở cả hai (bấm `q` để thoát).
- Hai lệnh `curl ...4000/api/health` và `curl ...4001/api/health` đều ra chữ có `"ok":true`.

- Nhật ký máy chủ cán bộ (`journalctl -u hop-thu-can-bo -n 50`) **không** có dòng đỏ bắt đầu bằng
  `🔴 CHẶN IP CÁN BỘ CÓ THỂ BỊ LÁCH` (có là dòng `HOST` ở chặng 8 bị sửa — trả về `127.0.0.1`).

❌ Không chạy → `journalctl -u hop-thu-cong-khai -n 50`, chụp gửi Claude (**che** dòng nào có khoá).

---

## Chặng 11 — Nginx và ổ khoá HTTPS cho hai máy chủ

Làm theo **tài liệu kỹ thuật, mục B9**. Trong khối cấu hình, thay **cả hai chỗ** `ten-mien.vn`.

- `nginx -t` phải ra **syntax is ok** và **test is successful**.
- Lệnh `certbot`: nhập email cơ quan, gõ `Y`, được hỏi chuyển sang HTTPS thì chọn **chuyển**.

**Đúng khi:**
- Trên máy Windows mở trình duyệt vào `https://api.ten-mien.vn/api/health` → **có ổ khoá**, ra
  đúng chữ `{"ok":true,"db":true}`.
- Trên máy chủ gõ hai lệnh dưới, chép **y nguyên**, gõ **từng lệnh một** — gõ lệnh đầu, đọc kết
  quả, rồi mới gõ lệnh sau (kết quả không ghi tên máy, dán cả hai một lượt thì không biết dòng nào
  của máy nào). **Mỗi lệnh** phải ra **đúng hai dòng**: **`active`**, rồi một dòng đúng nguyên văn
  **`🔒 Mã hoá danh tính: ĐÃ BẬT (AES-256-GCM)`**:
  ```bash
  systemctl is-active hop-thu-cong-khai && journalctl -o cat -u hop-thu-cong-khai _SYSTEMD_INVOCATION_ID=$(systemctl show -p InvocationID --value hop-thu-cong-khai) | grep -xE "🔒 Mã hoá danh tính: ĐÃ BẬT \(AES-256-GCM\)|🔴🔴🔴 MÃ HOÁ DANH TÍNH KHÔNG HOẠT ĐỘNG 🔴🔴🔴|   Lý do: (chưa đặt biến môi trường )?ENCRYPTION_KEY.*"
  systemctl is-active hop-thu-can-bo && journalctl -o cat -u hop-thu-can-bo _SYSTEMD_INVOCATION_ID=$(systemctl show -p InvocationID --value hop-thu-can-bo) | grep -xE "🔒 Mã hoá danh tính: ĐÃ BẬT \(AES-256-GCM\)|🔴🔴🔴 MÃ HOÁ DANH TÍNH KHÔNG HOẠT ĐỘNG 🔴🔴🔴|   Lý do: (chưa đặt biến môi trường )?ENCRYPTION_KEY.*"
  ```
  Ra **thêm hay thiếu** bất kỳ dòng nào khác → **chưa** được coi là đã bật.
  Lệnh chỉ đọc nhật ký của **lần chạy hiện tại** của máy chủ, và chỉ khi máy chủ **đang chạy**; các
  lần chạy trước không lẫn vào. Đừng thêm `| tail` vào cuối, đừng bỏ phần
  `systemctl is-active … &&` ở đầu, đừng sửa phần trong ngoặc kép sau `grep -xE` — làm vậy lại có
  thể thấy "ĐÃ BẬT" không phải của máy chủ đang chạy.
  Kết quả là khoá máy chủ nạp **lúc khởi động**: sửa `.env` thì phải restart rồi mới kiểm.
  (Trang `/api/health` ai cũng mở được nên không còn ghi mã hoá bật hay chưa — chỉ người vào
  được máy chủ mới xem được, ở nhật ký.)

❌ Thấy **`🔴🔴🔴 MÃ HOÁ DANH TÍNH KHÔNG HOẠT ĐỘNG`** → `ENCRYPTION_KEY` trong tệp `.env` sai/thiếu
(dòng `Lý do:` ngay dưới nói rõ). Sửa, rồi `systemctl restart hop-thu-cong-khai hop-thu-can-bo`,
rồi **gõ lại hai lệnh trên** — phải thấy `ĐÃ BẬT` ở cả hai.

❌ Dòng đầu là **`inactive`** hoặc **`failed`** → máy chủ **đang dừng**, **chưa** được coi là đã bật.
Gõ `systemctl start hop-thu-cong-khai` (hoặc `hop-thu-can-bo`) rồi gõ lại lệnh trên.

❌ Ra `active` mà **không có dòng nào khác** → **chưa** được coi là đã bật. Đợi 30 giây rồi gõ lại
(máy chủ có thể chưa khởi động xong). Vẫn vậy → máy đã chạy lâu và nhật ký lần khởi động đã **bị
dọn** (máy tự xoá nhật ký cũ khi đầy): gõ `systemctl restart hop-thu-cong-khai` (hoặc
`hop-thu-can-bo`), đợi 30 giây, gõ lại lệnh trên.

❌ Dòng đầu là **`activating`**, hoặc restart rồi vẫn chỉ ra `active` → **chưa** được coi là đã bật:
máy chủ đang hỏng và tự chạy lại liên tục. Gõ
`journalctl -u hop-thu-cong-khai -n 50` (hoặc `hop-thu-can-bo`), chụp gửi Claude (**che** dòng nào có khoá).

❌ `"db":false` → máy chủ chạy nhưng không nối được CSDL — xem `journalctl -u hop-thu-cong-khai -n 50`.

---

> **(Tuỳ chọn) IPv6:** nếu Viettel cấp địa chỉ IPv6 cho máy, làm thêm mục **B9b** trong tài liệu kỹ
> thuật (5 bước, khoảng 15 phút) — người dùng 4G dùng chung IP sẽ ít bị chặn oan hơn. Không có IPv6
> thì bỏ qua, hệ thống vẫn chạy bình thường.

## Chặng 12 — Dựng giao diện trên máy (chưa đổi tên miền)

Làm theo **tài liệu kỹ thuật, Phần F**, các mục **F3, F4, F5** — **bỏ qua F2** (máy 4 GB không cần):

1. **F3** — tệp `giao-dien.env`: hai dòng `VITE_API_URL=https://api.ten-mien.vn` và
   `VITE_ADMIN_API_URL=https://canbo-api.ten-mien.vn`.
2. **F4** — chạy kịch bản dựng. **Đúng khi:** thấy `✅ Đã đưa lên`.
3. **F5** — chạy **4 dòng đầu**, tới hết dòng `nginx -t && systemctl reload nginx` (chép cấu hình,
   đổi tên miền, bật, kiểm). Ở dòng `sed`, thay `congan-phuong.vn` bằng tên miền thật.
   **Chưa chạy `certbot`** ở F5 — để đêm chuyển (vì `www` còn trỏ trang cũ).

---

## Chặng 13 — ĐÊM CHUYỂN (30–60 phút người dân không gửi được)

**Trước 1–2 ngày:** báo trên trang tin / nhóm Zalo khu phố giờ tạm dừng; việc gấp gọi 113.
**Chọn giờ vắng** (vd 23 giờ). **Trên trang quản trị Viettel: chụp Snapshot máy CS1.**

Kiểm trước khi bắt đầu:
- [ ] Claude đã xác nhận không còn mã lỗi nào chặn đêm chuyển (chặng 0).
- [ ] Ba khoá trên giấy khớp ba khoá trong hai tệp `.env`.

Làm theo thứ tự:

1. **Chép dữ liệu thật lần cuối:** **tài liệu kỹ thuật, mục C3**, cột **"Đêm chuyển"** — gõ dòng
   `KHO_TLS=…` trước, rồi **đủ các bước 1 → 8** (bước 1 tắt Render; bước 5a xoá bản tổng duyệt —
   ⚠️ kiểm kỹ địa chỉ là `DIA-CHI-KHO`, **không** phải Aiven).
   **Đúng khi:** bước 6 đối chiếu bốn số bằng nhau, bước 7 hai máy chủ chạy lại.
2. **Đổi tên miền:** trang quản lý tên miền → sửa `@` và `www` sang **A → `IP-MAY-VIETTEL`**.
   Chờ tới khi `nslookup www.ten-mien.vn` ra IP Viettel (5–60 phút).
3. **Ổ khoá cho trang chính:** chạy dòng `certbot --nginx -d ten-mien.vn -d www.ten-mien.vn`
   (tài liệu kỹ thuật, cuối F5).
4. **Nối giao diện với máy chủ:** **tài liệu kỹ thuật, F6** — thêm `www.ten-mien.vn` vào Turnstile
   (Cloudflare → Turnstile → Hostname Management).
5. **Kiểm đủ 4 việc** (tài liệu kỹ thuật, cuối C3):
   - [ ] Cán bộ đăng nhập được.
   - [ ] Mở một hồ sơ cũ, xem danh tính → **ra đúng họ tên**. Ra `[Dữ liệu hỏng hoặc sai khoá]` →
         **dừng, chép lại `ENCRYPTION_KEY` cho đúng**. Không xoá Aiven.
   - [ ] Gửi thử một ý kiến từ điện thoại → thấy ở trang cán bộ.
   - [ ] Tra cứu bằng mã vừa nhận → ra đúng trạng thái.

**Đêm chuyển xong khi:** đủ 4 dấu ☑ ở bước 5.

---

## Chặng 14 — Sao lưu mã hoá sang Bizfly (trong 1–2 ngày sau đêm chuyển)

Làm theo **tài liệu kỹ thuật, Phần G**, từ G2 tới G6:

1. Bizfly: tạo bucket **riêng tư**, chọn **thành phố khác** với máy Viettel; bật **phiên bản** và **luật
   vòng đời**; tạo **hai** khoá — **khoá ghi** cho máy Viettel, **khoá đọc** cho máy cơ quan (G2 bước 1).
2. Tạo **tài khoản chỉ đọc** cho sao lưu (G2 bước 2 — `IP-MAY-CHU` là địa chỉ **riêng** ở chặng 1,
   giống tài khoản ứng dụng).
3. **Trên máy tính cơ quan** (không phải máy Viettel): tạo cặp khoá mã hoá; **khoá mở chép ra 2 USB,
   cất cùng ba khoá**.
4. Trên máy Viettel: các tệp cấu hình, tệp lệnh, chạy thử bằng tay (G3) → thấy `OK hop-thu-...`;
   tệp lệnh kiểm khoá ghi in `QUA PHEP DO`; kiểm ghi đè ra hai dòng (G3).
   - [ ] Đối chiếu bảng quyền khoá ghi trên trang Bizfly: **đúng hai quyền** `s3:PutObject`, `s3:AbortMultipartUpload`;
     chính sách quyền và ACL của bucket không cấp thêm gì; chụp màn hình lưu hồ sơ. Tệp lệnh kiểm không thay được ô này; không đối chiếu được là chưa đạt (G3).
   Trong tệp `sao-luu.cnf`: `host` = `DIA-CHI-KHO`; chặng 6 kiểm 1 ra **Không** mã hoá thì **xoá hai
   dòng** `ssl-ca=` và `ssl-mode=`.
5. Bật chạy tự động (G4).
6. **Diễn tập khôi phục (G6)** — bắt buộc lần đầu. **Đúng khi:** bốn dòng đối chiếu bằng nhau.

---

## Chặng 15 — Dọn dẹp (sau 1–2 tuần chạy ổn)

- [ ] Render → **Suspend** rồi **Delete** từng dịch vụ.
- [ ] Aiven → **Delete service** (đây là bản sao đầy đủ dữ liệu người dân — không xoá thì nằm đó mãi).
      Kho Aiven và các bản sao lưu tự động của nó còn **IP thô** ghi từ trước bản vá BUG-049/BUG-055;
      kho vDBS thì máy chủ tự dọn ngay lượt khởi động đầu tiên. Xoá dịch vụ Aiven là xoá luôn các bản
      sao lưu đó — kiểm trên Aiven Console không còn bản sao lưu nào (Backups) sau khi xoá.
- [ ] Netlify/Vercel → xoá dự án; bỏ địa chỉ `….netlify.app`/`….vercel.app` khỏi `CORS_ORIGIN` và
      Turnstile (tài liệu kỹ thuật, F8 bước 5).
- [ ] Báo Claude: **xoá tệp cấu hình Vercel/Netlify khỏi mã nguồn** (việc ND-065).

---

## Việc định kỳ sau khi chạy thật

| Bao lâu | Việc | Ở đâu |
|---|---|---|
| Mỗi khi Claude báo "đã đẩy lên master" | **Cập nhật bản mới**: vào máy, chạy 4 dòng lệnh. Có tệp `database/nang_cap_vXX.sql` mới thì chạy vào kho trước | Tài liệu kỹ thuật **F7** (và **C4**). Trước cập nhật lớn: chụp Snapshot |
| Mỗi tuần (1 phút) | Kiểm sao lưu đêm nào cũng có dòng `OK` | Tài liệu kỹ thuật **G5** |
| Mỗi tháng | **Diễn tập khôi phục** sao lưu | Tài liệu kỹ thuật **G6** |
| Mỗi tháng | Ổ máy chủ: `df -h /` — cột `Use%` **dưới 70%** | Trên máy Viettel |
| Mỗi tháng | Dung lượng kho vDBS trên trang quản trị — **dưới 70%** (quá thì nâng lên gói T2.VDBS 2) | Trang quản trị vDBS |
| Mỗi năm | Gia hạn tên miền; gia hạn hợp đồng Viettel, Bizfly | Nhà cung cấp |

**Giai đoạn sau (chưa làm):** chuyển ảnh, tệp PDF/Word người dân gửi sang **Viettel Cloud Object
Storage** — cần **một phiên sửa mã** của Claude trước (tài liệu kỹ thuật, Phần D hướng 2).

**Sau bàn giao (khi có kinh phí):** tách máy chủ cán bộ sang một máy Viettel riêng — không cần sửa
mã, không phải dựng lại giao diện, làm được từng bước mà máy cũ vẫn chạy (tài liệu kỹ thuật,
**B11**). Tới lúc đó, **giữ nguyên hai máy chủ chạy riêng trên một máy** như chặng 10 — đừng gộp
thành một (`npm start`) cho gọn.

---

## Khi gặp sự cố

| Thấy gì | Làm gì ngay |
|---|---|
| Trang không vào được | Vào máy: `systemctl status hop-thu-cong-khai hop-thu-can-bo nginx` → chụp gửi Claude |
| Bản mới lỗi giao diện | Quay về bản trước: tài liệu kỹ thuật **F9** |
| Hỏng nặng sau khi cập nhật | Trang quản trị Viettel → khôi phục **Snapshot** chụp trước khi cập nhật |
| Kho dữ liệu hỏng/mất | Khôi phục bản sao lưu của vDBS thành kho mới; nếu không có → bản sao Bizfly (G6), cần **khoá mở trên USB** |
| Nghi lộ tài khoản **một** cán bộ (mất máy, lộ mật khẩu) | Cắt mọi phiên của người đó bằng mốc thu hồi phiên, có hiệu lực trong 30 giây. Lộ mật khẩu thì đổi mật khẩu trước: tài liệu kỹ thuật **C5** |
| Nghi bị xâm nhập | **Không tắt máy, không xoá gì.** Đổi mật khẩu root kho, gọi Claude và bộ phận an ninh mạng |
