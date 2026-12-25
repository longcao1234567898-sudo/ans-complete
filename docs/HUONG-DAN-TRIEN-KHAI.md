# Hướng dẫn triển khai — cho người chưa làm bao giờ

Tài liệu này hướng dẫn từng bước, không giả định người đọc đã biết gì. **Làm lần đầu thì đi theo
[SO-TAY-TRIEN-KHAI.md](SO-TAY-TRIEN-KHAI.md)** — sổ tay chia chặng, chỉ tới đúng mục ở đây để chép lệnh.

- **Phần B** — dựng **máy chủ người dân** và **máy chủ cán bộ** trên **Viettel Cloud** (thay Render); B11 — về sau tách máy chủ cán bộ sang máy riêng
- **Phần C** — chuyển cơ sở dữ liệu sang **kho Viettel vDBS** (thay Aiven), nối nội bộ với máy chủ
- **Phần D** — thay **Cloudinary** (kho ảnh)
- **Phần E** — thứ tự làm và danh sách kiểm cho ngày chuyển
- **Phần F** — đưa **giao diện** lên **chính máy Viettel đó** (thay Netlify/Vercel)
- **Phần G** — **sao lưu mã hoá** mỗi đêm sang **Bizfly** (nhà cung cấp khác) — bắt buộc khi chạy thật
- **Phụ lục** — dự toán chi phí

> **Không dùng Vercel** (quyết định người vận hành, 2026-10-20): giao diện, máy chủ người dân và
> máy chủ cán bộ cùng chạy trên **một máy Viettel**, đưa bản mới lên bằng kịch bản ở F7. Bản trước
> có Phần A hướng dẫn Vercel — đã bỏ; những gì còn dùng được đã chuyển vào B2 và Phần F.

> Viết ngày 2026-10-06, bổ sung 2026-10-20; viết lại theo phương án **toàn bộ ở Viettel + sao lưu
> Bizfly** ngày 2026-11-16 (không còn dùng VNPT). Giao diện các trang Viettel, Bizfly thay đổi
> theo thời gian: nếu tên nút khác đi, tìm nút có ý nghĩa tương tự. **Giá ở Phụ lục là giá tra
> ngày 2026-10-20 — chỉ để lập dự toán ban đầu; trước khi mua phải xin báo giá chính thức.**

---

## 0. Bức tranh chung — hệ thống gồm bốn phần, ba phần đầu trên một máy Viettel

```
 Người dân / cán bộ (trình duyệt)
        │
        ▼
 ┌──────────────────┐   gọi API    ┌───────────────────────────┐   SQL    ┌──────────────┐
 │ 1. GIAO DIỆN     │ ───────────► │ 2. MÁY CHỦ (2 tiến trình) │ ───────► │ 3. CƠ SỞ     │
 │ tệp tĩnh (dist/) │              │  · công khai (người dân)  │          │    DỮ LIỆU   │
 │ máy Viettel      │              │  · cán bộ                 │          │ MySQL        │
 └──────────────────┘              │ máy Viettel (cùng máy)    │          │ Aiven → vDBS │
        │                          └───────────────────────────┘          └──────────────┘
        │ tải ảnh lên (nếu có cấu hình)          │ đọc ảnh để OCR, xoá ảnh
        ▼                                        ▼
 ┌──────────────────────────────────────────────────────┐
 │ 4. KHO ẢNH — Cloudinary → (xem Phần D)                │
 └──────────────────────────────────────────────────────┘
```

| Phần | Giữ gì | Hiện ở đâu | Chuyển sang |
|---|---|---|---|
| 1. Giao diện (trang người dân + trang cán bộ) | Chỉ tệp HTML/JS/CSS tĩnh. **Không giữ dữ liệu**, nhưng là nơi người dân **gõ** danh tính | Netlify/Vercel | **Máy Viettel** (Phần F) — Nginx phục vụ thẳng |
| 2. Máy chủ (người dân + cán bộ, hai tiến trình) | Mã xử lý, các khoá bí mật (`JWT_SECRET`, `ENCRYPTION_KEY`, `HASH_PEPPER`…) | Render | **Cùng máy Viettel** (Phần B) |
| 3. Cơ sở dữ liệu | **Toàn bộ dữ liệu**: ý kiến, danh tính (đã mã hoá), nhật ký | Aiven | **Viettel vDBS** (Phần C) — nối nội bộ với máy chủ |
| 4. Kho ảnh | Ảnh bằng chứng, ảnh tin tức | Cloudinary | Xem Phần D |

**Hai điều quan trọng nhất trong cả tài liệu:**

1. **Ba khoá `JWT_SECRET`, `ENCRYPTION_KEY`, `HASH_PEPPER` phải chép y nguyên** từ Render sang
   máy chủ mới. Đặc biệt `ENCRYPTION_KEY`: mất hoặc gõ sai một ký tự là **mất vĩnh viễn toàn bộ
   danh tính đã lưu**, không ai khôi phục được. Trước khi làm bất cứ việc gì, chép ba khoá này ra
   giấy hoặc USB, cất vào tủ có khoá.
2. **Đừng làm mọi thứ trong một đêm.** Làm lần lượt theo Phần E: dựng và chạy thử từng phần
   trước, để đêm chuyển chỉ còn chép dữ liệu và đổi địa chỉ. Bước nào hỏng cũng quay lại được.

---

## Phần B — Dựng máy chủ trên Viettel Cloud (thay Render)

Render tự lo hết: HTTPS, tự khởi động lại, tường lửa. Trên máy chủ ảo (VPS) của Viettel,
**anh phải tự làm những việc đó**. Phần này hướng dẫn từng việc.

### B1. Hỏi Viettel trước khi mua

- [ ] Gói **Cloud Server** chạy **Ubuntu 24.04 LTS**, có **1 địa chỉ IP công khai cố định**.
- [ ] Cấu hình **khuyến nghị: 2 vCPU, 4 GB RAM, ổ SSD 50 GB** (ví dụ gói T1.Base 03 có sẵn 20 GB,
      mua thêm 30 GB — hoặc hỏi gói có sẵn ổ 40–50 GB). Đã đo tải trên đúng 2 vCPU / 4 GB: 15.000
      lượt vào trang, 2.000 người bấm cùng lúc, 1.000 người cùng gửi ý kiến — 0 lỗi máy chủ, không
      cần máy lớn hơn. 4 GB RAM thì máy tự đọc chữ trong ảnh và PDF scan (OCR) được.
- [ ] Tối thiểu tuyệt đối: 2 vCPU, 2 GB RAM, 40 GB SSD, đặt `TRICH_CHU_OCR=tat` (Word và PDF có
      chữ vẫn đọc được) và làm thêm F2. **Ổ dưới 40 GB thì không**: ổ đầy là máy chủ không ghi được
      tệp tạm và nhật ký — người dân gửi ý kiến, tố giác không được, thường đúng lúc không ai để ý.
- [ ] Có **Security Group** (tường lửa ở cổng mạng) chỉnh được trong trang quản trị.
- [ ] Có **Snapshot** (chụp nguyên ổ đĩa) để quay lại khi cài hỏng.
- [ ] Đăng ký cho **cá nhân hay cơ quan**, cần giấy tờ gì.
- [ ] Thuê **cùng khu vực, cùng mạng (VPC)** với kho dữ liệu **vDBS Private Access** (C1) — kho
      chỉ nối được từ máy trong mạng riêng đó, không qua Internet.

### B2. Tên miền

Máy chủ cần **tên miền** để có HTTPS. Trang giao diện chạy HTTPS thì không được gọi máy chủ
HTTP thường (trình duyệt chặn).

1. Mua tên miền (vd `ten-mien.vn`) ở nhà đăng ký tên miền — **một tên miền dùng chung** cho giao
   diện và hai máy chủ. Cơ quan nhà nước có thể cần thủ tục tên miền `.gov.vn` — hỏi bộ phận
   phụ trách của đơn vị.
2. Trong trang quản lý DNS, thêm **hai bản ghi loại A** cho hai máy chủ, cả hai trỏ về **IP của
   máy Viettel**:

| Tên (Host) | Loại | Giá trị | Dùng cho |
|---|---|---|---|
| `api` | A | IP máy Viettel | Máy chủ người dân |
| `canbo-api` | A | IP máy Viettel | Máy chủ cán bộ |

   Hai bản ghi `@` và `www` cho **giao diện** cũng trỏ về chính IP này, nhưng **đổi ở đêm chuyển**
   (F1, F8) — trước đó chúng còn trỏ về nơi đang chạy trang cũ.
3. Kiểm tra: trên Windows mở PowerShell, gõ `nslookup api.ten-mien.vn`. Ra đúng IP là xong.

> **Vì sao chung một tên miền gốc** (`www.`, `api.`, `canbo-api.` cùng `ten-mien.vn`): vé giữ đăng
> nhập của cán bộ (cookie) đặt chế độ `SameSite=Lax`, trình duyệt chỉ gửi vé khi giao diện và
> máy chủ **cùng tên miền gốc**. Khác tên miền gốc thì cán bộ phải đăng nhập lại liên tục.

> ⚠️ **Không bật "proxy" (đám mây màu cam) của Cloudflare** cho hai bản ghi này. Máy chủ chỉ tin
> đúng một lớp trung gian đứng trước nó (Nginx, cài ở B9) để lấy IP thật của người gửi. Thêm một
> lớp Cloudflare thì mọi người dân hiện chung IP của Cloudflare, và chặn spam theo IP hỏng hết.

### B3. Đăng nhập vào máy

Viettel gửi **IP** và **mật khẩu root**. Trên Windows mở **PowerShell**:

```powershell
ssh root@IP-MAY-VIETTEL
```

Lần đầu máy hỏi `Are you sure you want to continue connecting` → gõ `yes` → nhập mật khẩu (gõ
không hiện chữ là bình thường).

**Đổi sang đăng nhập bằng khoá** (an toàn hơn mật khẩu nhiều):

```powershell
# Trên máy Windows — tạo khoá (bấm Enter cho mọi câu hỏi)
ssh-keygen -t ed25519
# Xem khoá công khai, bôi đen chép lại
type $env:USERPROFILE\.ssh\id_ed25519.pub
```

```bash
# Trên máy Viettel — dán khoá vừa chép vào tệp này, lưu: Ctrl+O, Enter, Ctrl+X
mkdir -p ~/.ssh && nano ~/.ssh/authorized_keys
chmod 700 ~/.ssh && chmod 600 ~/.ssh/authorized_keys
```

Mở **một cửa sổ PowerShell mới**, gõ `ssh root@IP-MAY-VIETTEL`. Vào được **mà không bị hỏi mật
khẩu** thì mới tắt đăng nhập bằng mật khẩu:

```bash
printf 'PasswordAuthentication no\nPermitRootLogin prohibit-password\n' > /etc/ssh/sshd_config.d/99-chi-dung-khoa.conf
systemctl restart ssh
```

> Giữ cửa sổ cũ mở cho tới khi chắc cửa sổ mới vào được. Làm sai bước này là tự khoá mình ở
> ngoài, lúc đó phải vào bằng **Console** trong trang quản trị Viettel.

### B4. Tường lửa — bắt buộc, làm trước khi chạy ứng dụng

Chỉ mở ba cổng: **22** (SSH), **80** và **443** (web). **Tuyệt đối không mở cổng 4000, 4001** —
đó là cổng nội bộ của ứng dụng, chỉ Nginx trên cùng máy được gọi. Mở hai cổng này ra Internet
thì người ngoài gọi thẳng ứng dụng, vượt qua Nginx và mọi lớp chặn theo IP.

```bash
apt update && apt -y upgrade
apt -y install ufw
ufw default deny incoming
ufw default allow outgoing
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw enable          # gõ y khi được hỏi
ufw status          # phải thấy đúng 22, 80, 443
```

Trong trang quản trị Viettel, đặt **Security Group** giống hệt: chỉ cho vào cổng 22, 80, 443.
(Cổng 22 nên chỉ cho IP cơ quan nếu cơ quan có IP tĩnh.)

### B5. Cài phần mềm

```bash
# Node.js 22 (bản ổn định dài hạn)
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt -y install nodejs git nginx certbot python3-certbot-nginx mysql-client
node -v             # phải ra v22.x

# Tự cài bản vá bảo mật của hệ điều hành
apt -y install unattended-upgrades
dpkg-reconfigure -plow unattended-upgrades    # chọn Yes

# Hai tài khoản hệ thống riêng cho hai máy chủ — không đăng nhập được, không có quyền gì thêm
useradd --system --no-create-home --shell /usr/sbin/nologin hopthu-ck   # công khai
useradd --system --no-create-home --shell /usr/sbin/nologin hopthu-cb   # cán bộ
```

> **Vì sao hai tài khoản:** trên Render, máy chủ công khai và máy chủ cán bộ là hai máy riêng.
> Trên một VPS chung, tách tài khoản để lỡ máy chủ công khai bị chiếm thì kẻ tấn công vẫn không
> đọc được cấu hình của máy chủ cán bộ.

### B6. Lấy mã nguồn

Kho trên GitHub nên để **riêng tư**. Cho máy Viettel một **khoá chỉ-đọc** (Deploy key):

```bash
ssh-keygen -t ed25519 -f ~/.ssh/github_hop_thu -N "" -C "may-chu-viettel"
cat ~/.ssh/github_hop_thu.pub     # chép dòng này
```

GitHub → kho `ans-complete` → **Settings** → **Deploy keys** → **Add deploy key** → dán vào →
**không** tích *Allow write access* → **Add key**.

```bash
printf 'Host github.com\n  IdentityFile ~/.ssh/github_hop_thu\n' >> ~/.ssh/config
# Lần đầu được hỏi "Are you sure you want to continue connecting" thì gõ yes
git clone -b master git@github.com:longcao1234567898-sudo/ans-complete.git /opt/hop-thu
cd /opt/hop-thu/server
npm ci --omit=dev
```

### B7. Tệp cấu hình bí mật

Trên Render, các biến nằm ở **Environment**. Ở đây chúng nằm trong hai tệp mà **chỉ root đọc
được**, đặt **ngoài** thư mục mã nguồn (để `git pull` không bao giờ đụng tới).

```bash
mkdir -p /etc/hop-thu
nano /etc/hop-thu/cong-khai.env
```

Nội dung `cong-khai.env`. Chép **giá trị đang có** trên Render: Render → dịch vụ → tab
**Environment** → bấm hiện giá trị từng biến. `www.ten-mien.vn` là địa chỉ giao diện (Phần F).

```ini
PORT=4000

# Chỉ nhận kết nối từ chính máy này (Nginx) — cổng 4000/4001 không bao giờ lọt ra ngoài kể cả
# khi tường lửa B4 bị cấu hình sai (ND-083). Ghi sai dạng thì máy chủ từ chối khởi động.
HOST=127.0.0.1

# TÊN máy CSDL (không ghi địa chỉ IP): máy chủ kiểm tên này với chứng chỉ của kho (BUG-033)
DB_HOST=<máy CSDL>
DB_PORT=<cổng CSDL>
# Tài khoản RIÊNG của ứng dụng (xem "Tài khoản CSDL cho ứng dụng" dưới) — KHÔNG dùng root
DB_USER=hop_thu_ung_dung
DB_PASSWORD=<mật khẩu CSDL>
DB_NAME=hop_thu_an_ninh_so
DB_SSL_CA=/etc/hop-thu/ca-db.pem

# BA KHOÁ — CHÉP Y NGUYÊN TỪ RENDER, GIỐNG HỆT TỆP can-bo.env
JWT_SECRET=<chép từ Render>
ENCRYPTION_KEY=<chép từ Render>
HASH_PEPPER=<chép từ Render>

CORS_ORIGIN=https://www.ten-mien.vn
CLIENT_URL=https://www.ten-mien.vn

TURNSTILE_SECRET_KEY=<chép từ Render>
# KHÔNG chép GEMINI_* — trợ lý hỏi đáp chạy ngay trên trình duyệt từ P148 (ADR-010)
BREVO_API_KEY=<chép từ Render>
MAIL_USER=<chép từ Render>
BAT_XAC_THUC_EMAIL=false
CLOUDINARY_CLOUD_NAME=<chép từ Render, xem Phần D>
```

Nội dung `can-bo.env`:

```ini
ADMIN_PORT=4001

# Chỉ nhận kết nối từ chính máy này (Nginx) — cổng 4000/4001 không bao giờ lọt ra ngoài kể cả
# khi tường lửa B4 bị cấu hình sai (ND-083). Ghi sai dạng thì máy chủ từ chối khởi động.
HOST=127.0.0.1

DB_HOST=<giống hệt cong-khai.env>
DB_PORT=<giống hệt>
DB_USER=hop_thu_ung_dung
DB_PASSWORD=<giống hệt>
DB_NAME=hop_thu_an_ninh_so
DB_SSL_CA=/etc/hop-thu/ca-db.pem

JWT_SECRET=<GIỐNG HỆT cong-khai.env>
ENCRYPTION_KEY=<GIỐNG HỆT cong-khai.env>
HASH_PEPPER=<GIỐNG HỆT cong-khai.env>

CORS_ORIGIN=https://www.ten-mien.vn
ADMIN_CORS_ORIGIN=
# Để trống = không chặn theo IP. Cơ quan có IP tĩnh thì ghi vào, cách nhau dấu phẩy
ADMIN_ALLOWED_IPS=

# GIỐNG HỆT cong-khai.env. Đăng nhập cán bộ đòi vé "không phải người máy" — thiếu dòng
# này thì máy chủ cán bộ cho MỌI yêu cầu qua cổng vé (chỉ in cảnh báo đỏ), máy tự động
# dò được mật khẩu cán bộ mà trang đăng nhập vẫn hiện ô xác minh (BUG-044)
TURNSTILE_SECRET_KEY=<GIỐNG HỆT cong-khai.env>

CLOUDINARY_CLOUD_NAME=<xem Phần D>
CLOUDINARY_API_KEY=<xem Phần D>
CLOUDINARY_API_SECRET=<xem Phần D>
# 2 GB RAM thì ghi: tat
TRICH_CHU_OCR=
```

> ⚠️ **`ADMIN_ALLOWED_IPS` chỉ chặn được khi đủ cả ba thứ dưới đây (ND-093).** Mất một là danh
> sách IP cơ quan thành hàng rào giấy — đừng đổi cái nào, kể cả "tạm thời để thử":
>
> 1. `HOST=127.0.0.1` ở cả hai tệp `.env` (trên).
> 2. Tường lửa và Security Group không mở cổng 4000, 4001 (B4).
> 3. Nginx **ghi đè** địa chỉ người gửi: `proxy_set_header X-Forwarded-For $remote_addr;` (B9) — không
>    dùng `$proxy_add_x_forwarded_for`.
>
> Máy chủ cán bộ in dòng đỏ `🔴 CHẶN IP CÁN BỘ CÓ THỂ BỊ LÁCH` khi khai `ADMIN_ALLOWED_IPS` mà `HOST`
> không phải địa chỉ nội bộ (BUG-047) — thấy dòng đó trong `journalctl` là phải sửa ngay.

**Tài khoản CSDL cho ứng dụng (ND-082)** — tạo một lần bằng tài khoản quản trị (root) của kho:

```sql
CREATE USER 'hop_thu_ung_dung'@'IP-MAY-CHU' IDENTIFIED BY '<mật khẩu dài, chỉ chữ và số>';
GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE ON hop_thu_an_ninh_so.* TO 'hop_thu_ung_dung'@'IP-MAY-CHU';
```

`IP-MAY-CHU` là địa chỉ (riêng) của máy chạy hai máy chủ; không rõ thì hỏi nhà cung cấp, đừng ghi
`%`. Mật khẩu này ghi vào `DB_PASSWORD` ở **cả hai** tệp `.env`.

> **Vì sao không dùng root:** trigger "nhật ký chỉ ghi thêm" (ADR-003) chặn sửa/xoá nhật ký thao
> tác của cán bộ. Tài khoản root gỡ được chính trigger đó — máy chủ bị chiếm là xoá được dấu vết.
> Tài khoản trên chỉ đọc/ghi dữ liệu và gọi thủ tục, đủ cho mọi việc của ứng dụng (đã chạy thử
> đủ luồng người dân và cán bộ ở P99), **không** đổi được cấu trúc, trigger hay quyền. Vì vậy các
> tệp nâng cấp CSDL (C4) và việc chép dữ liệu (C3) vẫn chạy bằng **root**.

Kho vDBS có mã hoá (C2, Kiểm 1 ra **Có**): dán **tệp chứng chỉ CA Viettel cấp** vào
`/etc/hop-thu/ca-db.pem`. Kho **không** mã hoá: **xoá hẳn dòng `DB_SSL_CA`** ở cả hai tệp `.env`
(đường nối nằm trong mạng con riêng) và bỏ qua lệnh `nano` dưới. Rồi khoá quyền:

```bash
nano /etc/hop-thu/ca-db.pem
chmod 600 /etc/hop-thu/*.env      # chỉ root đọc được các khoá
chmod 644 /etc/hop-thu/ca-db.pem  # chứng chỉ CA là thông tin công khai
```

> **Mật khẩu CSDL nên chỉ gồm chữ và số** (dài, ngẫu nhiên). Dấu `\`, dấu nháy, dấu `$` trong
> tệp `.env` dễ bị hiểu sai, và lỗi kiểu này rất khó lần ra.

> Máy chủ **cố ý không chịu khởi động** nếu thiếu `JWT_SECRET`, `ENCRYPTION_KEY` hoặc
> `HASH_PEPPER`. Đó là thiết kế (thiếu khoá thì từ chối phục vụ, không chạy ở chế độ yếu), không
> phải lỗi cần sửa.

### B8. Cho hai máy chủ tự chạy (systemd)

systemd là bộ phận của Ubuntu lo việc **tự khởi động khi bật máy** và **tự chạy lại khi ứng
dụng chết** — trên Render việc này là tự động. Tạo hai tệp:

```bash
nano /etc/systemd/system/hop-thu-cong-khai.service
```

```ini
[Unit]
Description=Hop thu - may chu cong khai (nguoi dan)
After=network-online.target
Wants=network-online.target

[Service]
User=hopthu-ck
Group=hopthu-ck
WorkingDirectory=/opt/hop-thu/server
EnvironmentFile=/etc/hop-thu/cong-khai.env
Environment=NODE_ENV=production
# Giờ Việt Nam cho nhật ký (journalctl) và mọi chỗ máy chủ tự in giờ. Giờ ghi vào kho
# không phụ thuộc dòng này (luôn UTC, BUG-068) — nhưng giữ để hai máy chủ giống nhau.
Environment=TZ=Asia/Ho_Chi_Minh
ExecStart=/usr/bin/node src/may-chu-cong-khai.js
Restart=always
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true

[Install]
WantedBy=multi-user.target
```

```bash
nano /etc/systemd/system/hop-thu-can-bo.service
```

```ini
[Unit]
Description=Hop thu - may chu can bo
After=network-online.target
Wants=network-online.target

[Service]
User=hopthu-cb
Group=hopthu-cb
WorkingDirectory=/opt/hop-thu/server
EnvironmentFile=/etc/hop-thu/can-bo.env
Environment=NODE_ENV=production
# Giờ Việt Nam cho nhật ký (journalctl) và mọi chỗ máy chủ tự in giờ. Giờ ghi vào kho
# không phụ thuộc dòng này (luôn UTC, BUG-068) — nhưng giữ để hai máy chủ giống nhau.
Environment=TZ=Asia/Ho_Chi_Minh
ExecStart=/usr/bin/node src/may-chu-can-bo.js
Restart=always
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true

[Install]
WantedBy=multi-user.target
```

Bật và kiểm:

```bash
systemctl daemon-reload
systemctl enable --now hop-thu-cong-khai hop-thu-can-bo
systemctl status hop-thu-cong-khai hop-thu-can-bo     # phải thấy active (running)
curl -s http://127.0.0.1:4000/api/health                # máy chủ công khai trả lời
curl -s http://127.0.0.1:4001/api/health                # máy chủ cán bộ trả lời
```

Xem nhật ký khi có lỗi: `journalctl -u hop-thu-cong-khai -n 100` (bấm `q` để thoát).

**Giờ của kho** — mỗi lần khởi động, hai máy chủ so đồng hồ kho với đồng hồ máy CS1 (BUG-068):

```bash
journalctl -u hop-thu-can-bo -n 50 | grep -E "Giờ kho|GIỜ KHO"
```

| Thấy gì | Nghĩa là |
|---|---|
| `🕒 [cán bộ] Giờ kho khớp máy chủ (lệch … ms …)` | **Được.** |
| `🔴 ĐỒNG HỒ / MÚI GIỜ KHO SAI` và máy chủ cán bộ **không chạy** | Đồng hồ kho và máy CS1 lệch nhau quá 60 giây. Kiểm giờ máy CS1: `timedatectl` phải có `System clock synchronized: yes` (không có thì `systemctl enable --now systemd-timesyncd`); giờ kho: C2 Kiểm 4. Máy chủ công khai vẫn nhận tin nhưng hạn xử lý sẽ lệch — sửa ngay |
| `⚠️ Chưa kiểm được giờ kho` | Kho chưa trả lời lúc máy chủ bật. Máy chủ tự kiểm lại mỗi 10 giây; kho lên mà giờ sai thì máy chủ cán bộ tự dừng |

> **Vì sao chỉ root đọc được tệp `.env` mà ứng dụng vẫn chạy:** systemd đọc tệp bằng quyền root
> rồi mới chuyển sang tài khoản `hopthu-ck`/`hopthu-cb`. Ứng dụng nhận được khoá, nhưng lỡ bị
> chiếm thì cũng không mở được tệp chứa khoá trên đĩa.

### B9. Nginx và HTTPS

Nginx đứng trước, nhận HTTPS từ Internet rồi chuyển vào hai cổng nội bộ.

```bash
nano /etc/nginx/sites-available/hop-thu
```

```nginx
# Giữ sẵn kết nối tới hai máy chủ — không mở kết nối mới cho MỖI yêu cầu.
# Đo P68: 2.000 người bấm cùng lúc, thiếu khối này -> 1,2% lỗi 502; có -> 0 lỗi, nhanh gấp 3.
upstream hop_thu_cong_khai {
    server 127.0.0.1:4000;
    keepalive 256;
    keepalive_timeout 4s;    # DƯỚI 5 s: máy chủ Node tự đóng kết nối rảnh sau 5 s
}
upstream hop_thu_can_bo {
    server 127.0.0.1:4001;
    keepalive 32;
    keepalive_timeout 4s;
}

# Máy chủ công khai — cho người dân
server {
    listen 80;
    server_name api.ten-mien.vn;
    server_tokens off;
    # Ứng dụng nhận tối đa 32 MB mỗi yêu cầu (ảnh, tài liệu gửi kèm). Nginx mặc định chỉ 1 MB
    client_max_body_size 32m;

    location / {
        proxy_pass http://hop_thu_cong_khai;
        proxy_http_version 1.1;
        proxy_set_header Connection "";   # bắt buộc đi kèm upstream keepalive
        proxy_set_header Host $host;
        # GHI ĐÈ bằng IP thật của người kết nối — không nối thêm vào giá trị trình duyệt tự gửi
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 120s;
    }
}

# Máy chủ cán bộ
server {
    listen 80;
    server_name canbo-api.ten-mien.vn;
    server_tokens off;
    client_max_body_size 32m;

    location / {
        proxy_pass http://hop_thu_can_bo;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 120s;
    }
}
```

Nâng số kết nối mỗi tiến trình Nginx (mặc định Ubuntu chỉ 768 — máy 2 vCPU cả máy ~1.500 kết
nối, mỗi yêu cầu chuyển vào máy chủ tốn hai). Đo P141: lúc máy chủ chậm, yêu cầu giữ kết nối
lâu, Nginx cạn chỗ 2.404 lần trong một ngày và trả lỗi cho bà con (ND-129). Chạy lại nhiều lần
không sao:

```bash
sed -i 's/^\(\s*\)worker_connections .*/\1worker_connections 4096;/' /etc/nginx/nginx.conf
grep -q '^worker_rlimit_nofile' /etc/nginx/nginx.conf || sed -i '/^worker_processes/a worker_rlimit_nofile 8192;' /etc/nginx/nginx.conf
grep -E 'worker_(connections|rlimit_nofile)' /etc/nginx/nginx.conf   # phải thấy 4096 và 8192
```

```bash
ln -s /etc/nginx/sites-available/hop-thu /etc/nginx/sites-enabled/hop-thu
rm -f /etc/nginx/sites-enabled/default
nginx -t                  # phải ra "syntax is ok" và "test is successful"
systemctl reload nginx

# Xin chứng chỉ HTTPS miễn phí (Let's Encrypt) — tự gia hạn
certbot --nginx -d api.ten-mien.vn -d canbo-api.ten-mien.vn
# Nhập email, gõ Y đồng ý điều khoản. Hỏi chuyển HTTP sang HTTPS thì chọn chuyển (redirect)
certbot renew --dry-run   # kiểm việc tự gia hạn
```

> **Đã cài theo bản cũ của mục này** (có `proxy_pass http://127.0.0.1:4000;`): thêm hai khối
> `upstream` ở đầu tệp, đổi hai dòng `proxy_pass` sang `http://hop_thu_cong_khai` /
> `http://hop_thu_can_bo`, thêm dòng `proxy_set_header Connection "";` vào cả hai, rồi
> `nginx -t && systemctl reload nginx`. Không đụng các dòng certbot đã thêm. Cài trước P145 thì
> chạy thêm ba lệnh `worker_connections` ở trên rồi `nginx -t && systemctl reload nginx`.
>
> Vì sao `keepalive_timeout 4s`: máy chủ Node đóng kết nối rảnh sau 5 s; Nginx mặc định giữ
> 60 s, có thể gửi yêu cầu vào đúng kết nối vừa bị đóng (lỗi 502). Lúc đo P72 chưa tái hiện được
> lỗi này, nhưng đặt dưới 5 s là cách phòng chuẩn và không tốn gì.

Kiểm từ máy Windows: mở trình duyệt vào `https://api.ten-mien.vn/api/health`. Có ổ khoá và ra
đúng `{"ok":true,"db":true}` là máy chủ và CSDL đều sống (`"db":false` = máy chủ chạy nhưng không
nối được CSDL).

Trang này công khai nên **không** cho biết mã hoá đã bật chưa (BUG-049). Kiểm mã hoá trên máy chủ:

```bash
systemctl is-active hop-thu-cong-khai && journalctl -o cat -u hop-thu-cong-khai _SYSTEMD_INVOCATION_ID=$(systemctl show -p InvocationID --value hop-thu-cong-khai) | grep -xE "   Phiên bản backend: .*|🔒 Mã hoá danh tính: ĐÃ BẬT \(AES-256-GCM\)|🔴🔴🔴 MÃ HOÁ DANH TÍNH KHÔNG HOẠT ĐỘNG 🔴🔴🔴|   Lý do: (chưa đặt biến môi trường )?ENCRYPTION_KEY.*"
systemctl is-active hop-thu-can-bo && journalctl -o cat -u hop-thu-can-bo _SYSTEMD_INVOCATION_ID=$(systemctl show -p InvocationID --value hop-thu-can-bo) | grep -xE "   Phiên bản backend: .*|🔒 Mã hoá danh tính: ĐÃ BẬT \(AES-256-GCM\)|🔴🔴🔴 MÃ HOÁ DANH TÍNH KHÔNG HOẠT ĐỘNG 🔴🔴🔴|   Lý do: (chưa đặt biến môi trường )?ENCRYPTION_KEY.*"
```

Gõ **từng lệnh một** và đọc kết quả ngay dưới lệnh đó rồi mới gõ lệnh sau — kết quả không ghi tên
máy chủ, dán cả hai một lượt thì không biết dòng nào của máy nào. Mỗi lệnh chỉ được coi là **đã
bật** khi ra **đúng ba dòng**: `active` (dịch vụ đang chạy), `Phiên bản backend: …` (bản đang chạy —
để biết đã cập nhật chưa), và một dòng đúng nguyên văn `🔒 Mã hoá danh tính: ĐÃ BẬT (AES-256-GCM)`.
Phải đạt ở **cả hai**, quan trọng nhất là `hop-thu-cong-khai` (máy nhận và mã hoá tố giác). Ra
**thêm hay thiếu** bất kỳ dòng nào khác → **chưa** được coi là đã bật.

Thấy `🔴🔴🔴 MÃ HOÁ DANH TÍNH KHÔNG HOẠT ĐỘNG 🔴🔴🔴` kèm dòng `Lý do:` nghĩa là máy chủ không nhận
được `ENCRYPTION_KEY` — kiểm lại tệp `.env`, `systemctl restart` dịch vụ đó rồi **chạy lại lệnh
trên**. Kết quả là khoá máy chủ nạp **lúc khởi động**: sửa `.env` mà chưa restart thì lệnh vẫn báo
theo khoá cũ.

Vì sao lệnh lọc **nguyên dòng** (`-o cat` bỏ phần giờ/PID ở đầu, `grep -x` bắt khớp cả dòng) thay vì
mọi dòng có chữ `Mã hoá`: nhật ký của lần chạy hiện tại còn có những dòng khác, không phải dòng trạng
thái, mà vẫn có thể chứa chữ `Mã hoá` hay `ĐÃ BẬT` — lọc lỏng thì chúng lẫn vào kết quả và dễ đọc
nhầm (BUG-057). Đừng nới mẫu `grep`.

Các dòng này chỉ in lúc máy chủ khởi động, và nhật ký giữ lại **mọi** lần khởi động trước. Mỗi lần
khởi động systemd cấp một mã lần chạy (`InvocationID`) mới; lệnh trên chỉ đọc nhật ký mang mã của
**lần đang chạy**, nên dòng của các lần trước — kể cả một lần trước còn báo "ĐÃ BẬT" — không lẫn vào.
Đừng đổi thành `journalctl -u … | grep … | tail -n`: số dòng mỗi lần khởi động không cố định (tốt 2,
hỏng 3), nên `tail` lấy lẫn dòng của lần chạy trước (BUG-057). Cũng đừng bỏ phần
`systemctl is-active … &&` ở đầu: khi dịch vụ **đã dừng** (`systemctl stop`), systemd vẫn giữ mã của
lần chạy vừa kết thúc, nên thiếu phần này lệnh in "ĐÃ BẬT" của một máy chủ không còn chạy (BUG-057).

**Dòng đầu không phải `active`**, hoặc **không ra dòng trạng thái nào**, thì **không** được coi là đã
bật:
- `inactive` hoặc `failed` — dịch vụ đang dừng hoặc đã hỏng hẳn: `systemctl start <dịch vụ>` (hỏng thì
  xem `systemctl status <dịch vụ>`) rồi chạy lại lệnh.
- `activating` — máy chủ đang sập rồi tự chạy lại liên tục: xem `systemctl status <dịch vụ>` và
  `journalctl -u <dịch vụ> -n 50`.
- `active` nhưng không có dòng trạng thái nào — máy chủ chưa khởi động xong: đợi khoảng 30 giây rồi
  chạy lại. Vẫn không có: máy đã chạy lâu và nhật ký lần khởi động đã **bị dọn** (journald xoá nhật
  ký cũ khi đầy) — `systemctl restart <dịch vụ>` rồi chạy lại lệnh; nếu vẫn không có thì xem
  `systemctl status <dịch vụ>`.

Chạy trên Render: làm cho **cả hai** dịch vụ, `hop-thu-cong-khai` và `hop-thu-can-bo`, mỗi dịch vụ
một lần. Vào dịch vụ: trang dịch vụ **không** được ghi **Suspended** (dịch vụ bị tạm ngưng vẫn giữ
nhật ký cũ có "ĐÃ BẬT"). Sang tab **Logs**. Ở đây cũng có dòng của **mọi** lần khởi động (mỗi lần
deploy hoặc Render tự khởi động lại), nên chỉ tin **lần mới nhất**: tìm `Phiên bản backend`, lấy
dòng có giờ **muộn nhất** — giờ đó phải sau lần deploy gần nhất (tab **Events**) — rồi **xoá chữ
trong ô tìm** để đọc các dòng in cùng lúc ngay sau nó: dòng `Phiên bản backend`, dòng `AI (Gemini)`,
rồi **liền ngay sau** là dòng đúng nguyên văn `🔒 Mã hoá danh tính: ĐÃ BẬT (AES-256-GCM)` — ba dòng
này máy chủ in liền một mạch, không dòng nào chen vào giữa được. Đừng tìm `Mã hoá` rồi tin một dòng
bất kỳ trong kết quả: dòng "ĐÃ BẬT" đó có thể của một lần khởi động cũ, hoặc không phải dòng trạng
thái (xem trên).

### B9b. (Tuỳ chọn) Bật IPv6 — chỉ khi Viettel cấp địa chỉ IPv6 cho máy

**Vì sao nên bật:** trên mạng 4G, hàng trăm thuê bao dùng chung một địa chỉ IPv4. Giới hạn chống
spam đếm theo mạng nên người dùng chung IP có thể bị chặn oan. các nhà mạng lớn trong nước đã cấp IPv6
cho đa số điện thoại 4G — có IPv6 thì mỗi thuê bao một dải riêng, bớt hẳn chặn oan.

**Máy chủ đã sẵn sàng (P87):** mọi giới hạn theo mạng đếm theo **dải /64** của một thuê bao, không
theo từng địa chỉ — điện thoại IPv6 tự đổi địa chỉ trong dải của nó, đếm theo địa chỉ lẻ là kẻ phá
thoát mọi giới hạn. IPv4 không đổi gì.

1. **Máy có IPv6 chưa:** `ip -6 addr show scope global` — có dòng `inet6 2xxx:...` là có. Không có
   dòng nào thì hỏi Viettel có cấp IPv6 cho máy không; chưa có thì **bỏ qua mục này**, hệ thống vẫn
   chạy bình thường bằng IPv4.
2. **Nginx nghe cả IPv6:** trong `/etc/nginx/sites-available/hop-thu`, dưới **mỗi** dòng `listen 80;`
   thêm một dòng `listen [::]:80;`. Làm tương tự với tệp giao diện `/etc/nginx/sites-available/hop-thu-giao-dien`.
   Rồi `nginx -t && systemctl reload nginx`. (certbot tự thêm `listen [::]:443 ssl` cho phần HTTPS
   khi chạy lại `certbot --nginx -d ...` — chạy lại đúng lệnh ở B9.)
3. **Tường lửa:** `grep IPV6 /etc/default/ufw` phải ra `IPV6=yes` (mặc định của Ubuntu). Các lệnh
   `ufw allow` đã chạy tự áp cho cả IPv6.
4. **Tên miền:** trang quản lý tên miền → thêm bản ghi **AAAA** (cạnh bản ghi A đã có) cho `api`,
   `canbo-api`, `@`, `www` → địa chỉ IPv6 của máy (dòng `inet6` ở bước 1, bỏ phần `/64`).
5. **Kiểm:** từ điện thoại 4G (tắt wifi) mở `https://api.ten-mien.vn/api/health`; trên máy chủ
   `tail -f /var/log/nginx/access.log` thấy địa chỉ dạng `2xxx:...` là đã đi IPv6.

> ⚠️ Danh sách IP cơ quan (`ADMIN_ALLOWED_IPS`) so **từng địa chỉ đầy đủ**. Mạng cơ quan đi IPv6
> thì phải khai thêm địa chỉ IPv6 của cơ quan, không thì cán bộ bị chặn ở máy chủ cán bộ.

### B9c. (Tuỳ chọn) Mã xác minh số điện thoại qua Zalo — eSMS.vn

**Để làm gì:** người gửi tin có tên bấm "Gửi mã qua Zalo", nhập lại 6 số nhận được → cán bộ thấy
nhãn **"✓ Đã xác minh số"** cạnh số điện thoại. Không xác minh vẫn gửi được (nhãn "Chưa xác minh
số"). Tin ẩn danh không bao giờ thấy ô này.

**Đang thử nghiệm: CHỈ MỞ ZALO.** Gửi bằng SMS đã viết sẵn nhưng **không gửi tin nào** cho tới khi
người vận hành quyết mở (bước 7).

> 📌 **Ghi khoá Zalo / SMS vào tệp nào (ND-139).** Trang cán bộ **"Gửi mã xác minh số"** đọc danh
> sách kênh (`KENH_XAC_MINH_SDT`) và khoá của **chính máy chủ cán bộ**. Máy chủ cán bộ thiếu khoá thì
> trang báo "Máy chủ chưa mở kênh gửi mã nào", dù máy chủ người dân vẫn gửi mã bình thường.
> - **Chạy một máy CS1, một tệp chung** (tài liệu Word số 19: cả hai dịch vụ đọc
>   `/etc/hop-thu/hop-thu.env`): ghi các dòng trong mục này **một lần** vào tệp chung, rồi khởi động
>   lại **cả hai**: `systemctl restart hop-thu-cong-khai hop-thu-can-bo`.
> - **Chạy hai tệp riêng** như B7 (`cong-khai.env` và `can-bo.env`): ghi các dòng `KENH_XAC_MINH_SDT`,
>   `XAC_MINH_TRAN_NGAY` và khoá của từng kênh vào **cả hai tệp**, khởi động lại cả hai dịch vụ.
>
> Chỗ nào dưới đây ghi "khai `cong-khai.env`" thì hiểu theo hai trường hợp trên.

1. **Tài khoản eSMS:** đăng ký tại esms.vn, lấy **ApiKey** và **SecretKey** (mục quản lý API).
   **Nạp trả trước một khoản nhỏ** — hết tiền thì eSMS tự ngừng, kẻ phá có lọt mọi lớp cũng chỉ
   tiêu được chừng đó.
2. **Zalo OA + mẫu tin:** đơn vị cần Zalo OA (đã xác thực) liên kết với eSMS. Đăng ký **một mẫu tin
   OTP** (ZNS) có **một biến duy nhất là mã 6 số**. Nội dung mẫu phải **trung tính** — không có chữ
   "Công an", "tố giác", "phản ánh": tin hiện trên màn hình, người nhà hay chính kẻ bị tố cầm máy đều
   đọc được. Gợi ý: *"Ma xac nhan cua ban: {ma}. Het han sau 5 phut. Khong chia se ma nay cho bat ky
   ai."* Zalo duyệt xong sẽ cấp **OAID** và **TempID**.
   ⚠️ Nội dung trung tính chưa đủ: tin ZNS hiện dưới **tên Zalo OA** (thường là "Công an phường …"),
   SMS hiện **tên thương hiệu** — ai cầm máy người gửi cũng thấy "công an vừa nhắn". Ô xác minh đã ghi
   rõ điều này cho người dân và để họ bỏ qua; đừng xoá dòng nhắc đó khi sửa giao diện.
   ⚠️ **Rủi ro cho cả người KHÔNG dùng trang (BUG-073).** Số nhận mã do người điền form tự khai — chưa
   xác minh thì máy chủ chưa biết số đó của ai. Nên với kênh hiện tên đơn vị, tin "mã xác nhận" mang
   tên đơn vị có thể hiện trên máy của một người không hề vào trang (người xung quanh thấy "công an
   vừa nhắn"). Cách máy chủ giảm rủi ro: **có kênh trung tính** (SpeedSMS người gửi "Verify", mục dưới)
   thì kênh hiện tên **chỉ còn là dự phòng** — chỉ gửi tới một số khi tin "Verify" vừa gửi tới chính số
   đó và nhà cung cấp báo lỗi, có trần riêng mỗi ngày cho loại tin này. **Chỉ khai kênh hiện tên** (vd
   `KENH_XAC_MINH_SDT=zalo` hay `zalo,sms`) thì máy chủ vẫn chạy nhưng `journalctl` có dòng 🔴 *"Chỉ khai
   kênh hiện tên đơn vị …"* mỗi lần khởi động — đơn vị tự chấp nhận rủi ro trên. Nên khai kèm
   `speedsms` (để trống `SPEEDSMS_SENDER`).
3. **Chạy nâng cấp CSDL:** `nang_cap_v38.sql` (nếu chưa) rồi `nang_cap_v39.sql` (xem C4).
4. **Khai `.env` của máy chủ công khai** (B7) — khoá bí mật, **không bao giờ** đặt vào biến `VITE_*`:
   ```
   KENH_XAC_MINH_SDT=zalo
   ESMS_API_KEY=...
   ESMS_SECRET_KEY=...
   ESMS_ZALO_OAID=...
   ESMS_ZALO_TEMPID=...
   ESMS_SANDBOX=1
   ```
   Máy thật **phải có** `TURNSTILE_SECRET_KEY` (chống máy tự động) — thiếu thì tính năng tự TẮT.
5. **Thử trong chế độ sandbox:** `systemctl restart hop-thu-cong-khai`, rồi
   `journalctl -u hop-thu-cong-khai -n 30` phải có dòng **`📱 Mã xác minh số điện thoại: BẬT (kênh
   zalo, trần 500 tin/ngày)`**. Dòng ghi `TẮT — ...` thì đọc lý do ngay sau chữ TẮT. Vào trang gửi
   ý kiến, nhập số của mình, bấm gửi mã: với `ESMS_SANDBOX=1` eSMS **nhận lệnh nhưng không gửi tin**
   — xem lệnh trong trang quản lý eSMS là được. Máy chủ báo "Chưa gửi được mã" thì xem
   `journalctl` dòng `[eSMS] từ chối lệnh gửi, mã ...` và tra mã đó trong tài liệu eSMS.
6. **Chạy thật:** xoá dòng `ESMS_SANDBOX=1`, khởi động lại, thử với số của mình một lần nữa.
7. **Khi người vận hành quyết MỞ SMS** (chưa làm lúc thử nghiệm): đăng ký tên thương hiệu
   (brandname) với eSMS, thêm `ESMS_BRANDNAME=...`, đổi thành `KENH_XAC_MINH_SDT=zalo,sms`, khởi động
   lại. Khi đó Zalo từ chối rõ ràng thì tự gửi SMS, và người dân có thêm nút "Không nhận được qua
   Zalo? Gửi qua tin nhắn SMS".

**Gửi SMS qua SpeedSMS — rẻ nhất cho giai đoạn thử nghiệm (P135):** SpeedSMS có sẵn brandname
**"Verify"** cho mã OTP: không phí đăng ký, không phí duy trì, không cần công văn hay thủ tục nhà
mạng (speedsms.vn/sms-otp-service). Người nhận thấy người gửi "Verify", **không thấy tên công an** —
kín hơn cho người gửi tin. Giá tin thương hiệu CSKH trên bảng giá SpeedSMS (đọc 2026-11-30, đã gồm
VAT): 450đ/tin nhóm giáo dục, y tế; 790đ/tin nhóm thông thường; trang không ghi giá riêng cho
"Verify" — xem trong tài khoản hoặc hỏi SpeedSMS.
1. Đăng ký tài khoản tại `connect.speedsms.vn`, **nạp trước một khoản nhỏ** (50.000–100.000đ là đủ
   thử). Hết tiền thì SpeedSMS trả mã 300, máy chủ ghi `[SpeedSMS] từ chối lệnh gửi, mã 300`.
2. Lấy **API access token**: đăng nhập `connect.speedsms.vn` → Settings → Profile.
3. Khai `cong-khai.env`: `KENH_XAC_MINH_SDT=speedsms`, `SPEEDSMS_ACCESS_TOKEN=...` (bí mật). Để trống
   `SPEEDSMS_SENDER`. Nên hạ `XAC_MINH_TRAN_NGAY=20` khi thử.
4. `systemctl restart hop-thu-cong-khai`; `journalctl -u hop-thu-cong-khai -n 30` phải có
   `📱 Mã xác minh số điện thoại: BẬT (kênh speedsms, ...)`.
5. **SpeedSMS không có chế độ thử** — mỗi mã là một tin thật. Thử trên máy cá nhân bằng
   `KENH_XAC_MINH_SDT=thu` (mã hiện trên màn hình, 0đ), chỉ thử SpeedSMS thật với số của mình.
6. Máy chủ phải ra được `api.speedsms.vn` (HTTPS). Token chỉ đi trong header — đừng dán ví dụ curl
   của SpeedSMS (để token trên địa chỉ) vào nhật ký hay chat.

**Đổi kênh và trần tin/ngày ngay trên trang cán bộ (P136):** chạy `nang_cap_v42.sql`, rồi khai
`KENH_XAC_MINH_SDT` là **mọi kênh muốn có thể dùng** (vd `zalo,speedsms` — mỗi kênh phải đủ khoá ở
trên), khởi động lại. Từ đó Trưởng / Phó vào **Trang cán bộ → Gửi mã xác minh số**:
- Chọn **một** kênh (Zalo hoặc SMS) → **Lưu**. Máy chủ người dân áp dụng trong vòng 30 giây, chỉ
  gửi qua đúng kênh đó (không còn nút "gửi qua SMS" dự phòng).
  ⚠️ Máy chủ có `speedsms` "Verify" mà trang chọn kênh **hiện tên đơn vị** (Zalo OA, SMS brandname)
  thì máy chủ **không gửi mã** (kênh hiện tên chỉ là dự phòng — BUG-073) và `journalctl` có dòng 🔴
  *"trang cán bộ đang chọn kênh hiện tên đơn vị …"*. Chọn lại kênh SMS "Verify".
- Sửa **Tối đa bao nhiêu tin mỗi ngày** (0 đến `XAC_MINH_TRAN_NGAY`; 0 = tạm dừng gửi mã). Trang
  hiện số tin đã gửi hôm nay.
- Mỗi lần lưu ghi vào **Nhật ký** (nhóm "Cấu hình hệ thống": ai đổi, từ gì sang gì). Cán bộ thường
  không thấy mục này. Trang chỉ chọn được kênh có trong `KENH_XAC_MINH_SDT` và không đặt vượt
  `XAC_MINH_TRAN_NGAY` — tài khoản cán bộ bị chiếm cũng không mở thêm kênh, không đốt quá trần.
- Đang bật `XAC_MINH_SDT_BAT_BUOC=1` mà đặt trần 0 hoặc chọn kênh hết tiền thì tin có tên bị từ chối
  (tố giác ẩn danh vẫn nhận) — đặt lại trần / đổi kênh, hoặc tắt bắt buộc như mục trên.

**Giới hạn đã cài sẵn (máy chủ kiểm):** mỗi số 3 mã/giờ (cách nhau ít nhất 1 phút, tối đa 5
mã/ngày), mỗi mạng 10 mã/giờ, mỗi vé "không phải người máy" 3 mã, chỉ số di động Việt Nam; cả hệ thống
tối đa `XAC_MINH_TRAN_NGAY` tin/ngày (mặc định 500) — chạm trần thì ngừng gửi mã tới hết ngày, **vẫn
nhận ý kiến**. Mỗi máy 3 mã/giờ cũng có, nhưng mã máy do trình duyệt tự sinh: máy tự động đổi mã mỗi
lượt là né được. Lớp đó chỉ giữ người dùng thật khỏi bấm phí lượt — **khi tính tiền tối đa có thể mất,
đừng tính nó**; chặn chi phí thật là theo mạng, vé, trần ngày và số tiền nạp trước (bước 1).

> ⚠️ **Nhật ký ở eSMS và Zalo OA là DỮ LIỆU DANH TÍNH.** Mỗi lần gửi mã, eSMS và Zalo ghi lại **số
> điện thoại + giờ gửi**. Người xin mã rồi đổi ý gửi ẩn danh (giao diện có cảnh báo, nhưng không chặn)
> thì giờ đó cộng giờ tin ẩn danh là đủ để đoán ra người gửi ở địa bàn ít tin. Vì vậy: tài khoản
> eSMS và quyền quản trị Zalo OA **chỉ giao cho người vận hành kỹ thuật**, không giao cho cán bộ xử
> lý tin; đặt thời gian lưu nhật ký ngắn nhất mà eSMS/Zalo cho phép; không xuất danh sách gửi tin.

**Tắt gấp** (nghi bị phá, hết tiền): xoá dòng `KENH_XAC_MINH_SDT` rồi khởi động lại — ô xác minh
biến mất, gửi ý kiến vẫn bình thường. ⚠️ Nếu đang bật `XAC_MINH_SDT_BAT_BUOC=1` thì **phải đặt cả
`XAC_MINH_SDT_BAT_BUOC=0`** — không thì máy chủ từ chối mọi tin có tên (xem dưới).

**Bắt buộc xác minh với tin có tên (P134):** thêm `XAC_MINH_SDT_BAT_BUOC=1` vào `cong-khai.env`,
khởi động lại. `journalctl` phải có `... — BẮT BUỘC với tin có tên`. Từ đó tin **có tên** phải nhập
đúng mã gửi về số đó mới gửi được (vé sống 30 phút; quá hạn thì trang tự đưa bà con về bước liên hệ
để xác minh lại). **Tố giác ẩn danh không bao giờ bị đòi.**

- Bật mà kênh gửi mã **không chạy** (chưa khai `KENH_XAC_MINH_SDT`, khai sai, thiếu Turnstile) thì
  máy chủ **từ chối** tin có tên, báo "tố giác gửi ẩn danh được, khẩn cấp gọi 113", và `journalctl` có
  dòng đỏ `🔴 XAC_MINH_SDT_BAT_BUOC đang bật mà kênh gửi mã TẮT`. Máy chủ **không tự cho qua**: tự cho
  qua thì kẻ muốn mạo danh số người khác chỉ cần đốt trần tin/ngày là hết bắt buộc.
- **Nhà cung cấp hết tiền / lỗi** (bà con báo không nhận được mã): đặt `XAC_MINH_SDT_BAT_BUOC=0`,
  `systemctl restart hop-thu-cong-khai` — tin có tên đi qua, vẫn xác minh được nếu muốn (nhãn như cũ).
  Nạp tiền xong thì đặt lại `1`.
- Máy cán bộ (ki-ốt tại trụ sở) nhập tin hộ bà con **không** bị đòi — đi đường khác, có cán bộ đứng cạnh.

### B9d. (Tuỳ chọn) Báo người dân khi cán bộ nhắn, cả khi đã đóng trang — Web Push (ADR-009)

**Để làm gì:** cán bộ hỏi thêm trong phòng trao đổi thì điện thoại / máy tính của người dân hiện
thông báo **"Tin nhắn mới"**. Có hai mức, người dân tự bật trong phòng trao đổi:

- **Khi trang còn mở** — luôn có, **không cần làm gì ở máy chủ**.
- **Cả khi đã đóng trang** — cần các bước dưới. Không làm thì mức này tự ẩn.

Mức thứ hai bắt máy chủ giữ **địa chỉ nhận thông báo** của trình duyệt (mã hoá, tự xoá khi hồ sơ khép
lại hoặc sau 30 ngày) và thông báo đi qua máy chủ của Google / Apple / Mozilla / Microsoft. Người dân
đọc lời nói rõ điều đó trước khi bật. Thông báo **không mang nội dung**, câu chữ không có "Công an".

1. **Chạy nâng cấp CSDL** `nang_cap_v41.sql` (xem C4). Chạy trước hay sau khi cập nhật mã đều được.
2. **Tạo cặp khoá** (một lần, trên máy chủ):
   ```bash
   cd /opt/hop-thu/server && npm run tao-khoa-vapid
   ```
   In ra ba dòng `VAPID_PUBLIC_KEY=`, `VAPID_PRIVATE_KEY=`, `VAPID_SUBJECT=`. Sửa dòng cuối thành hộp
   thư **kỹ thuật** của đơn vị (`mailto:kythuat@...`), không dùng email cá nhân của cán bộ — hãng trình
   duyệt thấy địa chỉ này.
3. **Chép CẢ BA dòng vào CẢ HAI tệp** `/etc/hop-thu/cong-khai.env` và `/etc/hop-thu/can-bo.env` —
   **cùng một cặp**. Máy công khai nhận đăng ký, máy cán bộ gửi thông báo; lệch cặp thì mọi thông báo
   bị hãng từ chối và máy chủ tự xoá đăng ký. `VAPID_PRIVATE_KEY` là **bí mật**: không gửi qua chat,
   **không bao giờ** đặt vào biến `VITE_*`.
4. **Khởi động lại** `systemctl restart hop-thu-cong-khai hop-thu-can-bo`, rồi
   `journalctl -u hop-thu-can-bo -n 30` phải có dòng **`🔔 Thông báo khi đã đóng trang (Web Push):
   BẬT`**. Dòng đỏ `🔴 Thông báo khi đã đóng trang: ... — TẮT` thì đọc lý do (khai thiếu, sai dạng,
   hai khoá không cùng cặp, `VAPID_SUBJECT` còn để mẫu).
5. **Máy chủ cán bộ phải ra được Internet** (HTTPS, cổng 443) tới `fcm.googleapis.com`,
   `web.push.apple.com`, `updates.push.services.mozilla.com`, `*.notify.windows.com`. Trên CS1 (B4:
   `ufw default allow outgoing`) là được sẵn. Sau này tách máy chủ cán bộ vào mạng nội bộ không có
   Internet (B11) thì mức này **không gửi được** — tin vẫn lưu, người dân vẫn thấy khi mở trang; nhật
   ký có dòng `[THÔNG BÁO ĐẨY] không gửi được (mạng)`.
6. **Thử:** trên điện thoại Android (Chrome), gửi một ý kiến thử, vào phòng trao đổi bằng mã PIN, bấm
   **Bật thông báo** → **Báo cả khi đã đóng trang** → **Tôi hiểu, bật**. Đóng trình duyệt. Ở trang cán
   bộ, nhắn vào hồ sơ đó: điện thoại hiện "Tin nhắn mới". iPhone/iPad chỉ nhận khi đã **Thêm vào Màn
   hình chính** và mở trang từ biểu tượng đó (iOS 16.4 trở lên).

**Thay khoá về sau** (lộ khoá riêng): tạo cặp mới, thay ở cả hai tệp, khởi động lại. Đăng ký cũ hỏng
hết — máy chủ tự xoá khi hãng báo lỗi; người dân muốn nhận tiếp thì bật lại.

**Tắt hẳn:** xoá ba dòng `VAPID_*` ở cả hai tệp rồi khởi động lại — nút bật mức hai biến mất; địa chỉ
đã lưu vẫn tự xoá theo hạn (vòng dọn chạy cả khi tính năng tắt).

### B9e. Số trực ban, giờ làm việc, Zalo, Facebook, web — sửa trên trang cán bộ (P150)

Cần `nang_cap_v42.sql` đã chạy (cùng bảng `cau_hinh` với mục đổi kênh gửi mã ở B9c). Không cần
biến môi trường, không cần build lại giao diện. Chưa chạy v42 thì trang người dân dùng thông tin gốc
trong `src/utils/constants.ts`, trang cán bộ báo "chưa có bảng cấu hình".

Trưởng / Phó vào **Trang cán bộ → Thông tin đơn vị**:
- Sửa số trực ban, giờ làm việc (tiếng Việt, tiếng Anh), lịch tiếp công dân, địa chỉ, email, trang
  Facebook, tên và đường dẫn nhóm Zalo, web Công an Thành phố. Để trống một ô là dùng thông tin gốc.
- Máy chủ người dân áp dụng trong vòng 30 giây, trình duyệt giữ thêm tối đa 60 giây. Bà con đang mở
  trang thấy giá trị mới khi tải lại trang.
- Mỗi ô đổi ghi một dòng **Nhật ký** (nhóm "Cấu hình hệ thống": ai đổi, từ gì sang gì). Cán bộ thường
  không thấy mục này. Đổi số trực ban thì trang hỏi lại một lần trước khi lưu.
- Máy chủ chỉ nhận số điện thoại Việt Nam, email và web đuôi `.gov.vn`, đường dẫn Facebook / Zalo
  đúng tên miền của họ ([ADR-011](adr/011-thong-tin-lien-he-don-vi-lanh-dao-sua.md)). Đơn vị dùng
  địa chỉ khác thì sửa `src/utils/constants.ts` rồi build lại.
- Mã mời nhóm Zalo thường có hạn: hết hạn thì dán đường dẫn mời mới vào ô, mã QR ở chân trang tự vẽ
  lại theo đường dẫn mới.
- Lưu xong: bấm **Gọi thử**, **Mở thử** ngay dưới ô, rồi mở trang Giới thiệu trên điện thoại xem lại.
- `public/du-phong.html` (trang tĩnh hiện khi web chính không tải được) vẫn ghi thông tin gốc. Đổi
  số trực ban lâu dài thì sửa cả tệp này (ND-044).

### B9f. Danh bạ cảnh sát khu vực từng khu phố (P151)

Cần chạy `nang_cap_v43.sql` (bảng `canh_sat_khu_vuc`, cần quyền REFERENCES vì có khoá ngoại tới
`wards`). Không cần biến môi trường, không cần build lại giao diện. Chưa chạy v43 thì trang Giới thiệu
không hiện mục này, trang cán bộ báo "chưa có bảng danh bạ" và nút Lưu bị khoá.

Trưởng / Phó vào **Trang cán bộ → Cảnh sát khu vực**:
- Mỗi khu phố một dòng: họ tên, cấp bậc (chọn trong danh sách Thiếu úy … Đại tá), số điện thoại. Bấm
  **Lưu** từng khu phố. Khu phố chưa nhập thì trang Giới thiệu không hiện.
- Chỉ ghi **số liên lạc công khai** của cán bộ, đã được cán bộ đồng ý đưa lên web. Số nhận như số trực
  ban (số Việt Nam). Nhập số mới hoặc đổi số thì trang hỏi lại một lần.
- Mỗi lần nhập, đổi, bỏ ghi một dòng **Nhật ký** (nhóm "Cấu hình hệ thống": ai, khu phố nào, từ gì
  sang gì). Cán bộ thường không thấy mục này.
- Máy chủ người dân áp dụng trong vòng 60 giây, trình duyệt giữ thêm tối đa 60 giây.
- Lưu xong: bấm **Gọi thử**, rồi mở trang Giới thiệu trên điện thoại xem lại.
- CSKV chuyển công tác: nhập người mới đè lên, hoặc bấm **Bỏ** nếu chưa có người thay.
- Chạy lại `database/thiet_lap_chanh_hiep.sql` (xoá sạch địa bàn) thì danh bạ mất theo, phải nhập lại.

### B9g. Xoá vĩnh viễn giữ ghi chú nội bộ (BUG-076)

Chạy `nang_cap_v44.sql` bằng tài khoản quản trị CSDL (cần quyền ALTER, REFERENCES). Tệp chạy được
trên kho đang có dữ liệu và chạy lại không lỗi; hai dòng kiểm cuối tệp phải ra `RESTRICT` cho
`ghi_chu_noi_bo` và `status_history`, và `cot_xoa_han_luc = 1`.

Từ bản này, "Xoá vĩnh viễn", "Dọn sạch thùng rác" và lượt tự dọn sau 7 ngày chỉ xoá nội dung và
danh tính người gửi; khung hồ sơ (mã tra cứu, lĩnh vực, ngày giờ), ghi chú nội bộ và lịch sử xử lý
được giữ, xem lại được ở trang chi tiết hồ sơ theo đúng phạm vi xem như trước. Tin tố giác trong
thùng rác không tự xoá — chờ lãnh đạo khôi phục hoặc xoá tay. Chưa chạy v44 thì máy chủ từ chối
xoá vĩnh viễn (báo rõ tên tệp), tin ở lại thùng rác.

Tệp xoá dữ liệu hàng loạt (`xoa_ho_so_mau.sql`, `thiet_lap_chanh_hiep.sql`) xoá lịch sử trạng thái
trước hồ sơ; hồ sơ đã có ghi chú nội bộ thì kho không cho xoá dòng hồ sơ đó — đúng ý đồ.
`xoa_ho_so_mau.sql` bỏ qua hồ sơ mẫu có ghi chú (để nguyên cả lịch sử), vẫn xoá các hồ sơ mẫu khác;
`thiet_lap_chanh_hiep.sql` chỉ dành cho database mới cài, gặp ghi chú thì dừng ở lỗi 1451.

### B10. Cập nhật mã nguồn về sau

Mỗi khi có bản mới trên `master`:

```bash
cd /opt/hop-thu && git pull
cd server && npm ci --omit=dev
systemctl restart hop-thu-cong-khai hop-thu-can-bo
```

Bản mới có tệp `database/nang_cap_vXX.sql` thì chạy tệp đó vào CSDL **trước** khi khởi động lại
(cách chạy: xem C4).

**Nên chụp Snapshot** trong trang quản trị Viettel trước mỗi lần cập nhật lớn.

### B11. Về sau: tách máy chủ cán bộ sang máy riêng (sau bàn giao)

**Hiện tại** (quyết định người vận hành, 2026-11-01 — chi phí máy có hạn): máy chủ người dân và
máy chủ cán bộ nằm **chung một máy Viettel**, nhưng vẫn là **hai tiến trình riêng** (B8), hai tài
khoản riêng (`hopthu-ck`, `hopthu-cb`), hai tệp `.env` riêng. Cách này không tốn thêm tiền so với
chạy gộp, nên **giữ nguyên hai tiến trình** — đừng đổi sang `npm start` (một tiến trình
`index.js` chạy cả hai phần) để "cho gọn":

| | Hai tiến trình, một máy (đang làm) | Một tiến trình `npm start` |
|---|---|---|
| Phần người dân bị chiếm thì có mã cán bộ trong tay không | Không — tiến trình người dân không nạp mã cán bộ | **Có** — cùng một tiến trình |
| Giới hạn IP cán bộ (`ADMIN_ALLOWED_IPS`) | Có | Có (từ P100, ND-086) |
| Tốn thêm RAM | Một tiến trình nữa — trên máy thử P96 mỗi tiến trình chiếm chừng 80 MB (xem bằng `systemctl status`, dòng `Memory`) | — |

> Lỡ đã chạy bằng `npm start`: khai `TURNSTILE_SECRET_KEY` và `ADMIN_ALLOWED_IPS` (nếu có IP tĩnh)
> trong chính tệp `.env` duy nhất đó, và trong giao diện ghi `VITE_ADMIN_API_URL` **trùng**
> `VITE_API_URL`. Khi nào làm lại được thì quay về hai tiến trình theo B7–B9.

**Khi tách máy** (sau bàn giao), cách đơn giản và chắc nhất: máy mới (gọi là **máy B**) có **Nginx
và HTTPS riêng**, tên `canbo-api.ten-mien.vn` trỏ thẳng về máy B. Như vậy cả hai máy vẫn ghi
`HOST=127.0.0.1` — không mở cổng 4001 qua mạng nội bộ, không phải sửa giao diện (tên
`canbo-api.` giữ nguyên, `VITE_ADMIN_API_URL` không đổi, không dựng lại giao diện).

> **Tách máy được gì, không được gì — nói thẳng:** được: máy B chỉ chạy phần cán bộ, đặt Security
> Group chỉ cho IP cơ quan vào cổng 443 (chặn ở tầng mạng, trước cả ứng dụng); máy người dân bị
> quá tải hay bị chiếm thì phần cán bộ vẫn chạy. **Không** được: ba khoá bí mật an toàn hơn — máy
> người dân vẫn phải giữ đủ ba khoá (để mã hoá danh tính lúc nhận tin), nên máy đó vẫn là thứ
> phải bảo vệ nhất.

Làm theo thứ tự — **máy A (máy cũ) vẫn chạy bình thường tới bước 6**, bước nào hỏng thì dừng, chưa
ai bị ảnh hưởng:

1. **Hạ thời gian nhớ DNS** của bản ghi `canbo-api` xuống 300 giây (trang quản lý DNS, ô TTL), làm
   trước ít nhất một ngày — để lúc đổi IP thì mọi máy thấy ngay.
2. **Dựng máy B** theo B3–B6 như máy A, nhưng ở B5 chỉ tạo tài khoản `hopthu-cb`. Tường lửa B4 như
   cũ (22, 80, 443); cơ quan có IP tĩnh thì đặt Security Group cổng 443 chỉ cho IP đó (cổng 80 vẫn
   phải mở cho Let's Encrypt cấp chứng chỉ).
3. **Tệp `can-bo.env` cho máy B:** chép từ máy A bằng USB hoặc `scp` thẳng giữa hai máy — **không
   gửi qua tin nhắn, email, hay cho bất kỳ ai, kể cả Claude**. Đặt ở `/etc/hop-thu/can-bo.env`,
   `chmod 600`. Chép cả `/etc/hop-thu/ca-db.pem`. Không cần sửa dòng nào (`HOST=127.0.0.1` giữ
   nguyên).
4. **Cho máy B vào CSDL:** tài khoản MySQL gắn với địa chỉ máy, nên phải tạo thêm cho máy B
   (bằng root của kho, như mục "Tài khoản CSDL cho ứng dụng" ở B7):

   ```sql
   CREATE USER 'hop_thu_ung_dung'@'IP-MAY-B' IDENTIFIED BY '<mật khẩu giống DB_PASSWORD trong can-bo.env>';
   GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE ON hop_thu_an_ninh_so.* TO 'hop_thu_ung_dung'@'IP-MAY-B';
   ```

   Rồi trên trang quản trị vDBS: **Actions → Connect To Other Subnet** thêm mạng con của máy B (nếu
   máy B ở mạng con khác máy A). Kiểm:
   ```bash
   # trên máy B — đúng thì ra một dòng "1"
   mysql --ssl-ca=/etc/hop-thu/ca-db.pem --ssl-mode=VERIFY_IDENTITY \
     -h <máy CSDL> -P <cổng> -u hop_thu_ung_dung -p -e 'SELECT 1'
   ```
5. **Chạy máy chủ cán bộ trên máy B:** B8 chỉ tạo tệp `hop-thu-can-bo.service`, rồi
   `systemctl enable --now hop-thu-can-bo` và `curl -s http://127.0.0.1:4001/api/health` — phải ra
   `"ok":true` và `"db":true`. B9 chỉ chép khối `upstream hop_thu_can_bo` và khối `server` của
   `canbo-api.ten-mien.vn` (các lệnh `ln -s`, `nginx -t`, `reload` như B9), **chưa chạy certbot**
   (tên còn trỏ về máy A).
6. **Đổi DNS:** bản ghi `canbo-api` → IP máy B. Đợi `nslookup canbo-api.ten-mien.vn` ra IP mới,
   rồi trên máy B: `certbot --nginx -d canbo-api.ten-mien.vn`. Cán bộ đăng nhập thử, mở một hồ sơ,
   xem danh tính một hồ sơ thử. Ba khoá giống nhau nên cán bộ đang đăng nhập **không** bị đăng
   xuất.
7. **Dọn máy A — đợi một tuần chạy ổn đã:**
   - Ngay sau bước 6: `systemctl disable --now hop-thu-can-bo` trên máy A (để không còn hai nơi
     cùng nhận yêu cầu cán bộ).
   - Sau một tuần: xoá khối `upstream hop_thu_can_bo` và khối `server` của `canbo-api` khỏi
     `/etc/nginx/sites-available/hop-thu` (`nginx -t && systemctl reload nginx`), xoá
     `/etc/hop-thu/can-bo.env`, `rm /etc/systemd/system/hop-thu-can-bo.service`, `userdel hopthu-cb`.
   - **Không** xoá tài khoản CSDL `'hop_thu_ung_dung'@'IP-MAY-A'` — máy chủ người dân vẫn dùng nó.
8. **Cập nhật về sau (B10) phải làm trên CẢ HAI máy:** máy A khởi động lại
   `hop-thu-cong-khai`, máy B khởi động lại `hop-thu-can-bo`. Tệp nâng cấp CSDL (C4) chỉ chạy
   **một lần**, từ một máy. Sao lưu (Phần G) giữ nguyên ở máy A.

**Quay lại nếu máy B hỏng:** đổi DNS `canbo-api` về IP máy A, rồi trên máy A
`systemctl enable --now hop-thu-can-bo` (vì thế bước 7 đợi một tuần mới xoá tệp). Chứng chỉ HTTPS
cũ trên máy A còn hạn thì chạy ngay; hết hạn thì `certbot --nginx -d canbo-api.ten-mien.vn`.

---

## Phần C — Kho dữ liệu Viettel vDBS (thay Aiven)

Kho dữ liệu thuê ở **Viettel Database Service (vDBS)**, gói **T2.VDBS 1 Standalone, MySQL 8.0**,
kiểu truy cập **Private Access**, **cùng khu vực và cùng mạng (VPC)** với máy CS1 ở Phần B. Kho
nằm trong mạng con riêng của Viettel, **không có địa chỉ ra Internet**: chỉ máy CS1 nối vào được,
qua đường nội bộ. Viettel lo sao lưu tự động, vá lỗi; Phần G gửi thêm một bản mã hoá sang Bizfly.

Chữ thay dùng trong cả Phần C (và Phần G):

| Chữ trong lệnh | Thay bằng | Lấy ở đâu |
|---|---|---|
| `DIA-CHI-KHO` | Tên máy riêng (private host) của kho | Trang quản trị vDBS. Kho có mã hoá thì dùng đúng **tên ghi trên chứng chỉ** (C2, Kiểm 1b) |
| `CONG-KHO` | Cổng kho | Trang quản trị vDBS, thường `3306` |
| `IP-MAY-CHU` | Địa chỉ **riêng** của máy CS1 trong mạng VPC | Trang quản trị máy CS1, hoặc gõ `hostname -I` trên máy (cụm số đầu, thường dạng `10.…` hay `192.168.…`) |
| `HOST-AIVEN`, `PORT-AIVEN` | Địa chỉ, cổng kho Aiven cũ | Aiven Console → dịch vụ MySQL → Overview |

**Một dòng gõ trước mọi lệnh của Phần C** — cho biết kho có mã hoá đường nối hay không (kết quả
Kiểm 1 ở C2). Mỗi lần mở cửa sổ mới vào máy CS1 thì gõ lại dòng này:

```bash
# C2 Kiểm 1 ra CÓ mã hoá:
KHO_TLS="--ssl-ca=/etc/hop-thu/ca-db.pem --ssl-mode=VERIFY_IDENTITY"
# C2 Kiểm 1 ra KHÔNG mã hoá (gõ dòng này thay cho dòng trên):
KHO_TLS=""
```

### C1. Hỏi Viettel trước khi mua — câu nào "không" cũng phải biết trước

Đã biết từ tài liệu Viettel (tra 2026-10-20): kho vDBS nằm trong **mạng con riêng**, nối với máy
chủ bằng **Actions → Connect To Other Subnet** (tự đặt luật tường lửa chỉ cho mạng con của máy
chủ vào); sao lưu tự động **hằng ngày/tuần**, giữ **≥ 7 bản**, khôi phục thành kho mới; **không
thấy** khôi phục về từng phút. Khách được giao **tài khoản root** của kho. Còn phải hỏi:

- [ ] Có **dùng thử** không, bao lâu. Dùng thử trước, chạy đủ các phép kiểm ở C2 rồi mới trả tiền.
- [ ] **MySQL 8.0** (Aiven đang chạy 8.0; khác phiên bản lớn dễ lỗi khi chép dữ liệu).
- [ ] Kho **Private Access** và máy CS1 phải **cùng khu vực, cùng VPC** — hỏi rõ khi đăng ký cả hai.
- [ ] Có **mã hoá đường nối (TLS)** và cấp **tệp chứng chỉ CA** không. Không có vẫn dùng được, vì
      đường nối không đi qua Internet — nhưng ghi lại, hỏi khi nào có.
- [ ] Cho chỉnh tham số **`log_bin_trust_function_creators = 1`** không — **bắt buộc**, trừ khi Viettel
      cấp cho tài khoản root kho quyền `SUPER` (quyền tương đương; kho thuê thường không cấp). Kho bật
      binlog mà thiếu cả hai thì mọi câu tạo trigger, hàm báo `ERROR 1419`: bản sao không nhập được,
      tệp nâng cấp tạo trigger (v27, v28) dừng giữa chừng. Bốn trigger "nhật ký chỉ ghi thêm" (ADR-003)
      không có thì **máy chủ cán bộ từ chối chạy** (BUG-069) — cố ý, đừng tìm cách cho nó chạy.
- [ ] Cấp được quyền **`SHOW_ROUTINE`** cho một tài khoản chỉ đọc không — cần cho sao lưu sang
      Bizfly (Phần G, G2 bước 2).
- [ ] Có bật chế độ **bắt buộc khoá chính** (`sql_require_primary_key`) không — có thì xin tắt.
- [ ] Kho để **múi giờ** mặc định nào (`time_zone`), và **đồng hồ kho có tự đồng bộ (NTP)** không.
      Múi giờ nào cũng chạy được — máy chủ tự đặt UTC cho mọi kết nối (BUG-068) — nhưng đồng hồ kho
      lệch máy CS1 quá 60 giây thì máy chủ cán bộ **từ chối chạy**. Kiểm ở C2, Kiểm 4.
- [ ] Đăng ký cho **cá nhân hay cơ quan**, cần giấy tờ gì; **báo giá chính thức** (xem Phụ lục).

> BUG-033 (máy chủ kiểm cả tên máy trên chứng chỉ của kho) đã vá và đã qua RETEST độc lập (P103).
> Vì vậy kho có mã hoá thì `DB_HOST` **phải** là tên trên chứng chỉ — ghi địa chỉ IP là máy chủ
> từ chối nối (cố ý). Xem Kiểm 1b.

### C2. Tạo kho vDBS và các phép kiểm khi dùng thử

**Trên trang quản trị Viettel** (tên nút có thể đổi — tìm nút cùng nghĩa):

1. Tạo kho **T2.VDBS 1 Standalone**, **MySQL 8.0**, **Private Access**, chọn **đúng khu vực và VPC**
   của máy CS1. Đặt **mật khẩu root của kho**: dài, **chỉ chữ và số**.
2. **Actions → Connect To Other Subnet** → chọn mạng con (subnet) của máy CS1.
3. Mục **sao lưu tự động**: bật, **hằng ngày**, giờ **01:00**, giữ **14 bản**.
4. Ghi `DIA-CHI-KHO`, `CONG-KHO` ra giấy, cất cùng ba khoá. Mật khẩu root kho ghi riêng.

**Trên máy CS1** (B3: vào máy bằng PowerShell; công cụ `mysql` đã cài ở B5). Mỗi lệnh hỏi mật
khẩu root của kho — gõ vào, không hiện chữ là bình thường. **Không dán mật khẩu cho ai.**

**Kiểm 0 — đường nội bộ đã thông chưa**

```bash
mysql -h DIA-CHI-KHO -P CONG-KHO -u root -p -e "SELECT VERSION();"
```

Ra số `8.0.x` là thông. Đứng im rồi báo `Can't connect` → bước 2 chưa xong (hoặc kho và máy khác
VPC): kiểm lại trên trang quản trị.

**Kiểm 1 — kho có mã hoá đường nối không**

```bash
mysql -h DIA-CHI-KHO -P CONG-KHO -u root -p --ssl-mode=REQUIRED -e "SHOW STATUS LIKE 'Ssl_cipher';"
```

| Thấy gì | Nghĩa là |
|---|---|
| Một dòng `Ssl_cipher` có chữ phía sau (vd `TLS_AES_256_GCM_SHA384`) | **Có mã hoá.** Xin Viettel **tệp chứng chỉ CA** của kho, dán vào `/etc/hop-thu/ca-db.pem` (B7), rồi làm **Kiểm 1b**. Đầu Phần C dùng dòng `KHO_TLS="--ssl-ca=…"` |
| Báo lỗi có chữ `SSL` | **Không có mã hoá.** Vẫn dùng được (đường nối nằm trong mạng con riêng). Đầu Phần C dùng dòng `KHO_TLS=""`; ở B7 **xoá hẳn dòng `DB_SSL_CA`** |

**Kiểm 1b — tên máy ghi trên chứng chỉ của kho** (chỉ khi Kiểm 1 ra "Có mã hoá")

```bash
openssl s_client -starttls mysql -connect DIA-CHI-KHO:CONG-KHO </dev/null 2>/dev/null \
  | openssl x509 -noout -subject -ext subjectAltName
```

| Thấy gì | Nghĩa là |
|---|---|
| Dòng `DNS:` (hoặc `CN =`) có đúng `DIA-CHI-KHO` | **Được.** Ghi `DB_HOST=DIA-CHI-KHO` ở B7 |
| Tên khác `DIA-CHI-KHO` (vd tên nội bộ Viettel) | Dùng **tên trên chứng chỉ** làm `DIA-CHI-KHO` từ đây về sau, nếu máy CS1 phân giải được tên đó (`getent hosts <tên>` ra địa chỉ); không thì hỏi Viettel tên máy đúng |
| Chỉ có chữ kiểu `MySQL_Server_..._Auto_Generated` | Chứng chỉ tự sinh, không gắn tên máy — **báo Claude**, chưa chuyển |

**Kiểm 2 — cấp được quyền `SHOW_ROUTINE` cho tài khoản sao lưu không**

```bash
mysql -h DIA-CHI-KHO -P CONG-KHO -u root -p $KHO_TLS -e "CREATE USER 'thu_quyen'@'%' IDENTIFIED BY 'ThuQuyen12345'; GRANT SHOW_ROUTINE ON *.* TO 'thu_quyen'@'%'; SHOW GRANTS FOR 'thu_quyen'@'%'; DROP USER 'thu_quyen'@'%';"
```

| Thấy gì | Nghĩa là |
|---|---|
| Có dòng `GRANT SHOW_ROUTINE ON *.*` | **Được.** Phần G (G2 bước 2) làm đúng như viết |
| `Access denied` | **Không được.** Báo Claude: sửa Phần G để dựng lại thủ tục từ mã nguồn thay vì lấy từ bản sao |

(Tài khoản `thu_quyen` chỉ để thử, lệnh tự xoá nó ở cuối.)

**Kiểm 3 — tham số `log_bin_trust_function_creators`**

```bash
mysql -h DIA-CHI-KHO -P CONG-KHO -u root -p $KHO_TLS -e "SHOW VARIABLES LIKE 'log_bin_trust_function_creators';"
```

| Thấy gì | Nghĩa là |
|---|---|
| Giá trị `ON` | **Đã bật sẵn**, chép dữ liệu cũ sang được |
| Giá trị `OFF` | Trang quản trị vDBS → mục **tham số / cấu hình (parameter)** của kho → đặt `log_bin_trust_function_creators` = `1`, khởi động lại kho nếu trang yêu cầu, chạy lại lệnh trên phải ra `ON`. Không có mục đó thì nhờ Viettel bật. **Không bật được thì dừng, chưa trả tiền** — báo Claude |

Giữ tham số này `ON` **suốt thời gian dùng kho**, không chỉ lúc chép dữ liệu: tệp nâng cấp về sau (C4)
có thể tạo trigger. Gặp `ERROR 1419 ... You do not have the SUPER privilege and binary logging is
enabled` ở bất kỳ tệp SQL nào: tệp đó **đã dừng ở đúng dòng báo lỗi**, các câu sau dòng đó chưa
chạy. Bật tham số, rồi: lỗi lúc nhập bản sao (C3) → xoá CSDL dở dang và nhập lại từ bước 5b; lỗi
ở tệp nâng cấp (C4) → chạy lại đúng tệp đó; chỉ thiếu trigger nhật ký (máy chủ cán bộ báo đỏ
"TRIGGER NHẬT KÝ CHỈ GHI THÊM KHÔNG CHẶN") → chạy `database/tao_lai_trigger_nhat_ky.sql` (Kiểm
trigger ở C3). **Không chạy tệp SQL bằng `mysql --force`**: cờ đó nuốt luôn `ERROR 1419`.

**Kiểm 4 — giờ của kho** (BUG-068)

```bash
date -u "+%F %T"; mysql -h DIA-CHI-KHO -P CONG-KHO -u root -p $KHO_TLS -e "SELECT UTC_TIMESTAMP() AS gio_utc_kho, NOW() AS gio_kho, @@global.time_zone AS mui_gio_chung, @@system_time_zone AS mui_gio_may; SET time_zone = '+00:00'; SELECT NOW() AS gio_phien_utc;"
```

| Thấy gì | Nghĩa là |
|---|---|
| `gio_utc_kho` và `gio_phien_utc` cùng giờ với dòng `date -u` in trước (lệch vài giây vì gõ mật khẩu) | **Được.** `gio_kho`, `mui_gio_chung` là gì cũng được — ghi lại cho Claude |
| `gio_utc_kho` lệch dòng `date -u` quá 1 phút | Đồng hồ kho (hoặc máy CS1) sai. Kiểm máy CS1 trước: `timedatectl`. Máy CS1 đúng mà kho sai thì nhờ Viettel — **chưa chuyển**: máy chủ cán bộ sẽ không chạy |
| `gio_phien_utc` khác `gio_utc_kho` | Kho không cho đặt múi giờ phiên — **báo Claude**, chưa chuyển |

Xong: gửi Claude **ảnh chụp kết quả các phép kiểm** (che mật khẩu nếu có) để đóng việc chờ ND-066.

**Cuối cùng — tạo tài khoản riêng của ứng dụng** `hop_thu_ung_dung` bằng hai lệnh SQL ở B7 mục
"Tài khoản CSDL cho ứng dụng" (chạy bằng root kho; `IP-MAY-CHU` là địa chỉ **riêng** của CS1).
Tài khoản này giữ nguyên quyền khi xoá rồi tạo lại CSDL ở C3 — chỉ tạo **một lần**.

### C3. Chép dữ liệu từ Aiven sang vDBS

Làm **trên máy CS1** (Linux), không làm trên Windows: PowerShell tự đổi bảng mã khi ghi tệp và
làm hỏng tiếng Việt trong bản sao. Gõ dòng `KHO_TLS=…` ở đầu Phần C trước.

Làm **hai lần**:

| Lần | Khi nào | Bước nào |
|---|---|---|
| **Tổng duyệt** | Sau khi C2 xong, trang cũ **vẫn chạy** | Bỏ bước 1 và bước 5a |
| **Đêm chuyển** | Giờ vắng (vd 23 giờ), đã báo trước người dân | Đủ các bước. Bước 5a **bắt buộc** (xoá bản tổng duyệt) |

Trong lúc chép thật, không được có ý kiến mới gửi vào Aiven, không thì ý kiến đó mất.

```bash
# 1. (CHỈ ĐÊM CHUYỂN) Tắt nhận ý kiến ở trang cũ: Render → từng dịch vụ → Settings → Suspend.
#    Rồi dừng hai máy chủ trên CS1 (đang chạy với bản tổng duyệt):
systemctl stop hop-thu-cong-khai hop-thu-can-bo

# 2. Lấy ca.pem của Aiven (Aiven Console → dịch vụ MySQL → Overview → CA certificate)
nano /root/ca-aiven.pem

# 3. Xuất toàn bộ dữ liệu từ Aiven
mysqldump --host=HOST-AIVEN --port=PORT-AIVEN --user=avnadmin -p \
  --ssl-ca=/root/ca-aiven.pem --ssl-mode=VERIFY_IDENTITY \
  --single-transaction --routines --triggers --no-tablespaces --set-gtid-purged=OFF \
  --default-character-set=utf8mb4 \
  hop_thu_an_ninh_so > /root/sao-luu-aiven.sql

# 4. Bỏ dòng "người tạo" gắn với tài khoản Aiven (kho vDBS không có tài khoản đó, nhập sẽ lỗi)
sed -E 's/DEFINER=`[^`]+`@`[^`]+`//g' /root/sao-luu-aiven.sql > /root/sao-luu-sach.sql

# 5a. (CHỈ ĐÊM CHUYỂN) Xoá bản tổng duyệt trên vDBS.
#     ⚠️ Nhìn kỹ: phải là DIA-CHI-KHO, KHÔNG phải HOST-AIVEN.
mysql --host=DIA-CHI-KHO --port=CONG-KHO --user=root -p $KHO_TLS \
  -e "DROP DATABASE hop_thu_an_ninh_so"

# Câu kiểm trigger dùng ở bước 6a và ở C4 (gõ một lần cho phiên làm việc)
KIEM_TRIGGER="SELECT COUNT(*) AS so_trigger_nhat_ky FROM information_schema.TRIGGERS
  WHERE TRIGGER_SCHEMA = DATABASE() AND TRIGGER_NAME IN
  ('trg_nhat_ky_khong_sua','trg_nhat_ky_khong_xoa','trg_ghi_chu_khong_sua','trg_ghi_chu_khong_xoa')"

# 5b. Tạo CSDL rỗng trên vDBS rồi nhập
mysql --host=DIA-CHI-KHO --port=CONG-KHO --user=root -p $KHO_TLS \
  -e "CREATE DATABASE IF NOT EXISTS hop_thu_an_ninh_so CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"

mysql --host=DIA-CHI-KHO --port=CONG-KHO --user=root -p $KHO_TLS \
  --default-character-set=utf8mb4 hop_thu_an_ninh_so < /root/sao-luu-sach.sql

# 6a. Kiểm trigger nhật ký chỉ ghi thêm (BUG-069) — phải ra so_trigger_nhat_ky = 4.
#     Ra số nhỏ hơn: lúc nhập có ERROR 1419 (xem C2 Kiểm 3). Bật tham số rồi chạy
#     database/tao_lai_trigger_nhat_ky.sql bằng root kho, kiểm lại. Không có đủ 4 thì
#     máy chủ cán bộ từ chối chạy ở bước 7 (cố ý).
mysql --host=DIA-CHI-KHO --port=CONG-KHO --user=root -p $KHO_TLS hop_thu_an_ninh_so -e "$KIEM_TRIGGER"

# 6b. Đối chiếu — chạy câu này ở CẢ HAI bên (Aiven và vDBS), bốn số phải bằng nhau
SQL="SELECT (SELECT COUNT(*) FROM submissions) y_kien, (SELECT COUNT(*) FROM submission_images) tep,
            (SELECT COUNT(*) FROM staff) can_bo, (SELECT COUNT(*) FROM staff_activity_logs) nhat_ky"
mysql --host=HOST-AIVEN  --port=PORT-AIVEN --user=avnadmin -p --ssl-ca=/root/ca-aiven.pem hop_thu_an_ninh_so -e "$SQL"
mysql --host=DIA-CHI-KHO --port=CONG-KHO   --user=root     -p $KHO_TLS                     hop_thu_an_ninh_so -e "$SQL"

# 7. Bật (hoặc bật lại) hai máy chủ. Hai tệp .env đã trỏ sẵn vào vDBS từ B7
#    (DB_HOST=DIA-CHI-KHO, DB_USER=hop_thu_ung_dung) — không phải sửa gì.
systemctl restart hop-thu-cong-khai hop-thu-can-bo

# 8. Xoá bản sao trên máy (trong đó có dữ liệu thật, gồm cả danh tính đã mã hoá)
shred -u /root/sao-luu-aiven.sql /root/sao-luu-sach.sql
```

**Kiểm sau khi chuyển** — làm đủ cả bốn việc:

1. Đăng nhập trang cán bộ được.
2. Mở một hồ sơ cũ, bấm xem danh tính → **ra đúng họ tên**. Ra dòng **"[Dữ liệu hỏng hoặc sai
   khoá]"** nghĩa là `ENCRYPTION_KEY` bị chép sai: **dừng lại, chép lại cho đúng**. Tuyệt đối
   không xoá Aiven lúc này.
3. Gửi thử một ý kiến từ trang người dân → thấy nó hiện ở trang cán bộ.
4. Tra cứu bằng mã của ý kiến vừa gửi → ra đúng trạng thái.

**Aiven:** giữ nguyên **1–2 tuần** phòng khi phải quay lại. Sau đó vào Aiven Console → **Delete
service**. Đây là bản sao đầy đủ dữ liệu người dân: không xoá thì nó nằm đó mãi.

**Lỗi hay gặp:**

| Thấy gì | Vì sao | Sửa |
|---|---|---|
| `Can't connect to MySQL server on 'DIA-CHI-KHO'` (đứng lâu rồi báo) | Chưa làm **Connect To Other Subnet**, hoặc kho và máy CS1 khác VPC/khu vực | Làm lại C2 bước 2; hỏi Viettel nếu vẫn không thông |
| `Access denied for user 'hop_thu_ung_dung'@'10.x.x.x'` | Tài khoản tạo với địa chỉ khác địa chỉ kho thấy | Câu báo lỗi **in đúng địa chỉ kho thấy** (`10.x.x.x`) — tạo lại tài khoản với đúng địa chỉ đó thay `IP-MAY-CHU` |
| Lệnh `mysql` báo `ERROR 2026 ... certificate verify failed` | Dùng IP thay cho tên máy, hoặc sai tệp CA | Dùng đúng tên trên chứng chỉ (C2 Kiểm 1b), đúng tệp CA Viettel cấp |
| Máy chủ báo `HANDSHAKE_SSL_ERROR` ... `self-signed certificate` / `unable to verify` | Tệp `ca-db.pem` không phải CA của kho vDBS | Dán lại đúng tệp CA |
| Máy chủ báo `HANDSHAKE_SSL_ERROR` ... `Hostname/IP does not match` | `DB_HOST` không phải tên ghi trên chứng chỉ (thường là ghi địa chỉ IP) | Ghi đúng tên máy — C2 Kiểm 1b |
| `ERROR 1419 ... You do not have the SUPER privilege and binary logging is enabled` khi nhập | Tham số `log_bin_trust_function_creators` chưa bật | Làm C2 Kiểm 3. Rồi xoá CSDL dở dang **trên vDBS** (lệnh bước 5a — kiểm kỹ địa chỉ trước khi gõ) và làm lại từ bước 5b. Bước 6a phải ra 4 |
| Máy chủ cán bộ không chạy, nhật ký có dòng `🔴 TRIGGER NHẬT KÝ CHỈ GHI THÊM KHÔNG CHẶN` (BUG-069) | Kho thiếu (hoặc sai) trigger chặn sửa, xoá nhật ký — thường do `ERROR 1419` bị bỏ sót | Bật tham số (C2 Kiểm 3), chạy `database/tao_lai_trigger_nhat_ky.sql` bằng root kho, bước 6a ra 4, rồi `systemctl restart hop-thu-can-bo`. Máy chủ công khai vẫn nhận tin trong lúc đó |
| `Access denied ... SUPER privilege` / `DEFINER` khi nhập | Còn dòng DEFINER | Chạy lại bước 4 |
| `Unable to create or change a table without a primary key` | Kho bật chế độ bắt buộc khoá chính | Nhờ Viettel tắt `sql_require_primary_key` trong lúc nhập |
| Tiếng Việt thành `Ã¡Ã ` | Thiếu `--default-character-set=utf8mb4` hoặc làm trên PowerShell | Làm lại trên máy Linux, đủ tham số |

### C3b. Giờ trong dữ liệu cũ (BUG-068) — không phải đổi gì, chỉ cần xác nhận

Từ bản vá BUG-068, máy chủ coi **mọi giờ trong kho là giờ UTC** (giờ Việt Nam trừ 7 tiếng) và tự
đổi sang giờ Việt Nam khi hiện, khi đếm "hôm nay", khi thống kê theo ngày. Dữ liệu đang chạy trên
**Render + Aiven** đã là giờ UTC sẵn (Render và Aiven đều chạy múi giờ UTC), chép sang vDBS ở C3
vẫn giữ nguyên — **không có tệp nâng cấp nào phải chạy.**

Mã cũ ghi giờ từ **hai nguồn**: cột kho tự điền (giờ tạo, giờ đăng nhập — theo múi giờ của kho)
và cột máy chủ tự tính (hạn xử lý `deadline_at` — theo múi giờ của máy chủ Node). Phải đo **cả
hai**. Làm **một lần**, trên kho đang chạy thật, **trước khi** cập nhật lên bản có BUG-068:
đăng nhập trang cán bộ một lần, rồi ngay sau đó chạy

```bash
mysql --host=HOST-AIVEN --port=PORT-AIVEN --user=avnadmin -p --ssl-ca=/root/ca-aiven.pem --ssl-mode=VERIFY_IDENTITY \
  -e "SELECT (SELECT MAX(created_at) FROM staff_activity_logs) AS lan_dang_nhap, UTC_TIMESTAMP() AS gio_utc,
             (SELECT MOD(TIMESTAMPDIFF(MINUTE, created_at, deadline_at), 1440) FROM submissions
               WHERE deadline_at IS NOT NULL ORDER BY id DESC LIMIT 1) AS lech_han_phut" hop_thu_an_ninh_so
```

`lech_han_phut`: hạn xử lý của ý kiến mới nhất cách giờ gửi bao nhiêu phút **lẻ ngoài số ngày
tròn**. Máy chủ và kho cùng múi giờ thì hạn đúng bằng giờ gửi cộng số ngày, nên ra `0` (hoặc
`1439` — lệch một giây làm tròn xuống).

| Thấy gì | Nghĩa là |
|---|---|
| `lan_dang_nhap` gần bằng `gio_utc` (cách vài phút) **và** `lech_han_phut` là `0` hoặc `1439` | Mọi giờ là giờ UTC — **đúng trường hợp bản vá giả định**, không làm gì thêm |
| `lan_dang_nhap` hơn `gio_utc` khoảng **7 tiếng** | Kho ghi theo giờ Việt Nam |
| `lech_han_phut` khoảng `420` hoặc `1020` | Máy chủ và kho từng khác múi giờ: hạn xử lý cũ lệch 7 tiếng so với giờ gửi |
| Hai dòng dưới — bất kỳ dòng nào | **Dừng, chưa cập nhật** — báo Claude kèm kết quả: cần tệp đổi dữ liệu riêng (ND-140), không thì giờ cũ và hạn xử lý cũ hiện lệch 7 tiếng |
| `lech_han_phut` để trống (`NULL`) | Chưa có ý kiến nào có hạn xử lý — chỉ xét `lan_dang_nhap` |

(Tên `avnadmin`, tệp `/root/ca-aiven.pem` theo bước 2–3 của C3.)

### C4. Chạy tệp nâng cấp CSDL về sau

Chạy bằng tài khoản **quản trị (root)** của kho — tài khoản ứng dụng `hop_thu_ung_dung` cố ý không
có quyền đổi cấu trúc (B7). Trước khi chạy: trang quản trị vDBS → **sao lưu thủ công** một bản.

> Dựng kho **mới từ đầu** (không chép từ kho đang chạy) thì phải chạy đủ các tệp nâng cấp theo thứ
> tự trong `README.md`, **kể cả `nang_cap_v38.sql`**: đăng nhập cán bộ cần bảng `dem_gioi_han` trong
> tệp đó — thiếu thì không cán bộ nào đăng nhập được (ND-100). Kho chép từ Aiven ở C3 đã có sẵn.

```bash
mysql --host=DIA-CHI-KHO --port=CONG-KHO --user=root -p $KHO_TLS \
  --default-character-set=utf8mb4 \
  hop_thu_an_ninh_so < /opt/hop-thu/database/nang_cap_vXX.sql

# Sau MỖI tệp: kiểm trigger nhật ký chỉ ghi thêm (BUG-069) — phải ra so_trigger_nhat_ky = 4
mysql --host=DIA-CHI-KHO --port=CONG-KHO --user=root -p $KHO_TLS hop_thu_an_ninh_so -e "
  SELECT COUNT(*) AS so_trigger_nhat_ky FROM information_schema.TRIGGERS
   WHERE TRIGGER_SCHEMA = DATABASE() AND TRIGGER_NAME IN
   ('trg_nhat_ky_khong_sua','trg_nhat_ky_khong_xoa','trg_ghi_chu_khong_sua','trg_ghi_chu_khong_xoa')"
```

Tệp báo `ERROR 1419` hoặc câu kiểm ra số nhỏ hơn 4: xem C2 Kiểm 3 (bật tham số, chạy lại đúng tệp đó,
thiếu trigger nhật ký thì chạy thêm `database/tao_lai_trigger_nhat_ky.sql`). Không sửa xong thì máy
chủ cán bộ từ chối khởi động lại — cố ý (luật 1).

**`nang_cap_v46.sql` (BUG-081) — chạy TRƯỚC khi cập nhật mã máy chủ:** mã mới cần ba cột tệp này
thêm vào bảng `refresh_tokens`; chưa chạy thì đăng nhập, làm mới phiên và đăng xuất cán bộ đều báo
lỗi máy chủ. Chạy lại nhiều lần không sao. Phiên đăng nhập có từ trước khi chạy tệp được gộp theo
từng cán bộ: lần đầu một cán bộ đăng xuất sau nâng cấp, các thiết bị khác của cán bộ đó đang dùng
phiên cũ cũng phải đăng nhập lại (một lần). Kiểm:
`SELECT COUNT(*) FROM refresh_tokens WHERE ho_token IS NULL;` phải ra `0`.

### C5. Cắt mọi phiên đăng nhập của một cán bộ (mốc thu hồi phiên)

Dùng khi nghi một tài khoản cán bộ bị lộ (mật khẩu, máy bị lấy, phiên bị chiếm) mà **vẫn muốn
giữ tài khoản**. Khoá tài khoản (`is_active = 0`) chặn được người đó, nhưng **mở khoá lại thì phiên
cũ sống lại**, nên muốn cắt phiên thì dùng mốc thu hồi. Cột `staff.sessions_valid_from` có từ
`nang_cap_v9.sql`. **Phải chạy thêm `nang_cap_v45.sql`** (đổi cột sang `TIMESTAMP`): chưa chạy thì
công cụ quản trị đặt phiên khác múi giờ máy chủ sẽ ghi mốc lệch nhiều giờ, có khi mốc không cắt được
phiên nào. Kiểm: `SELECT DATA_TYPE FROM information_schema.COLUMNS WHERE TABLE_NAME='staff' AND
COLUMN_NAME='sessions_valid_from';` phải ra `timestamp`. Trên trang cán bộ chưa có nút đặt mốc, nên
phải chạy lệnh SQL (tài khoản ứng dụng `hop_thu_ung_dung` cũng chạy được):

```sql
UPDATE staff SET sessions_valid_from = NOW() WHERE username = 'ten-dang-nhap';
```

- **Mọi phiên cấp trước mốc đều mất hiệu lực**: phiên đang mở trên trình duyệt và phiên "nhớ đăng
  nhập" 30 ngày (refresh). Một phiên "nhớ đăng nhập" bị dùng sau mốc sẽ bị **thu hồi hẳn**, nên xoá
  mốc sau đó cũng không làm phiên đó sống lại.
- **Có hiệu lực trong vòng 30 giây** (như khoá tài khoản), vì máy chủ chỉ hỏi lại trạng thái tài
  khoản mỗi 30 giây. Cần chặn ngay lập tức thì khởi động lại hai máy chủ.
- Cán bộ đó **đăng nhập lại là dùng được**, bắt đầu từ khoảng 2 giây sau mốc. Nếu mật khẩu đã lộ
  thì **phải đổi mật khẩu trước**, không thì kẻ gian cũng đăng nhập lại được.
- Mốc tính theo **giờ của kho**, nên dùng `NOW()` của kho, đừng gõ giờ bằng tay. Đặt mốc **ở
  tương lai** thì cán bộ đó **không đăng nhập được** cho tới khi qua mốc (2 giây sau mốc). Đặt nhầm
  thì sửa lại bằng `NOW()`.
- **Đừng xoá mốc** (đặt `NULL`) khi sự cố chưa xong. Mốc không cản người đó đăng nhập lại, nên cứ để
  nguyên. Xoá mốc thì phiên "nhớ đăng nhập" đã bị dùng sau mốc vẫn chết hẳn. Nhưng **phiên đang mở**
  (sống tối đa 8 giờ) cấp trước mốc mà chưa hết hạn sẽ **dùng lại được**. Phiên "nhớ đăng nhập" chưa
  bị dùng lần nào sau mốc cũng vậy. Muốn đặt mốc mới thì ghi đè bằng `NOW()`, không cần xoá.
- Mốc chỉ ảnh hưởng đúng cán bộ có tên đăng nhập đó.
- Khác với **đăng xuất**: đăng xuất chỉ cắt phiên của lần đăng nhập trên trình duyệt đó, các
  thiết bị khác của cán bộ vẫn giữ phiên. Cắt mọi nơi thì dùng mốc này.

---

## Phần D — Thay Cloudinary

### D1. Cloudinary đang làm gì trong hệ thống

| Việc | Ở đâu |
|---|---|
| Trình duyệt người dân tải ảnh bằng chứng thẳng lên Cloudinary, gửi đường dẫn cho máy chủ | `src/services/uploadService.ts` (`VITE_CLOUDINARY_*`) |
| Cán bộ gắn ảnh cho tin tức | `src/pages/admin/AdminNewsPage.tsx` |
| Máy chủ công khai kiểm đường dẫn ảnh có đúng kho của đơn vị không | `CLOUDINARY_CLOUD_NAME` |
| Máy chủ cán bộ tải ảnh về để đọc chữ (OCR) | `CLOUDINARY_CLOUD_NAME` |
| Lãnh đạo xoá hẳn ảnh của hồ sơ đã xoá danh tính, xoá cả trên kho | `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (ADR-005 mục 8) |

**Hệ thống chạy được khi không có Cloudinary.** Để trống `VITE_CLOUDINARY_*` thì ảnh bằng chứng
được lưu thẳng vào CSDL. Tài liệu Word/PDF người dân gửi kèm thì vốn đã luôn lưu trong CSDL.

### D2. Ba hướng

| | **1. Không dùng kho ảnh — lưu thẳng vào kho vDBS** | **2. Kho lưu trữ trong nước (Object Storage, chuẩn S3)** | **3. Giữ Cloudinary** |
|---|---|---|---|
| Nhà cung cấp | Không cần thêm | **Viettel IDC** (Object Storage chuẩn S3), **Bizfly Cloud** Simple Storage (có vùng Hà Nội và TP.HCM), **VNG Cloud** vStorage. | Cloudinary (nước ngoài) |
| Dữ liệu nằm ở | Việt Nam, cùng chỗ với mọi dữ liệu khác | Việt Nam | Nước ngoài |
| Phải sửa mã? | **Không** cho ảnh bằng chứng. Ảnh tin tức: có (xem dưới) | **Có** — một phiên tính năng, có rà soát bảo mật | Không |
| Xoá ảnh khi người dân xin xoá danh tính | Xoá dòng trong CSDL là hết | Máy chủ xoá trên kho | Như hiện nay |
| Nhược điểm | CSDL phình to, sao lưu nặng hơn (đã ghi ở [NO-KY-THUAT.md](NO-KY-THUAT.md) ND-008) | Thêm một dịch vụ, thêm một bộ khoá phải giữ | Ảnh nằm ngoài lãnh thổ |

**Đề xuất cho quy mô một phường: hướng 1 trước.** Ảnh đã được trình duyệt nén còn khoảng vài
trăm KB, tối đa vài ảnh mỗi ý kiến. Lượng ý kiến của một phường thì CSDL chịu được nhiều năm. Khi
CSDL lớn tới mức sao lưu chậm, chuyển sang hướng 2.

Nếu làm hướng 2, nên làm theo kiểu **kho riêng tư**: trình duyệt gửi ảnh cho máy chủ như hiện nay,
máy chủ kiểm ảnh rồi mới cất vào kho, và chỉ cán bộ có quyền mới mở được ảnh, bằng đường dẫn có
hạn dùng. Việc này cần một ADR và một phiên `TINH-NANG`, vì chạm tới lớp kiểm ảnh, lớp chống gọi
mạng tuỳ tiện (SSRF), OCR và luồng xoá tệp sau khi xoá danh tính.

### D3. Làm hướng 1

1. Bỏ hai dòng `VITE_CLOUDINARY_CLOUD_NAME` và `VITE_CLOUDINARY_PRESET` trong tệp `.env.production`
   của mã nguồn (nhờ Claude làm trong một phiên, có chạy test), đẩy lên `master`, rồi chạy cập
   nhật F7. Từ lúc này ảnh mới lưu vào CSDL. *(Ghi dòng trống trong `/etc/hop-thu/giao-dien.env`
   **không** tắt được: kịch bản cố ý bỏ qua giá trị trống để lỡ tay không xoá mất khoá Turnstile
   — xem F3.)*
2. **Ảnh cũ vẫn nằm trên Cloudinary.** Giữ `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`,
   `CLOUDINARY_API_SECRET` ở máy chủ cán bộ để vẫn đọc chữ và xoá được ảnh cũ. **Chưa xoá tài
   khoản Cloudinary**: xoá là mất luôn ảnh bằng chứng của các hồ sơ cũ. Muốn rời Cloudinary hẳn
   thì cần một phiên chuyển ảnh cũ về CSDL trước.
3. **Ảnh tin tức chưa làm được theo hướng này:** trang đăng tin có nhánh "chưa có kho ảnh thì lưu
   thẳng", nhưng máy chủ chỉ nhận đường dẫn `http/https` và cắt ở 500 ký tự, nên lưu tin có ảnh
   sẽ báo lỗi (ghi ở [NO-KY-THUAT.md](NO-KY-THUAT.md) ND-054). Trong lúc chờ sửa: đăng tin không
   kèm ảnh, hoặc dùng ảnh có sẵn trong `public/media/`.

---

## Phần E — Thứ tự làm và danh sách kiểm

### E1. Thứ tự đề xuất — mỗi bước chạy được độc lập

Trang đang chạy (Netlify/Vercel + Render + Aiven) **vẫn phục vụ người dân** cho tới đêm chuyển.
Mọi thứ trên máy Viettel dựng và thử trước, song song.

| Bước | Việc | Người dân có bị gián đoạn? |
|---|---|---|
| 1 | **B1–B7** + **C1–C2**: dựng máy CS1; thuê kho **vDBS** (dùng thử) cùng VPC, nối nội bộ, chạy các phép kiểm ở C2, tạo `hop_thu_ung_dung`; hai tệp `.env` trỏ thẳng vào vDBS | Không |
| 2 | **C3 lần tổng duyệt** (trang cũ vẫn chạy) → **B8–B9**: hai máy chủ chạy với bản tổng duyệt. Thử bằng `curl` tới `https://api.…` và `https://canbo-api.…` | Không |
| 3 | **F2–F5**: dựng giao diện trên chính máy đó. **Chưa** đổi `@`/`www` | Không |
| 4 | **Một đêm chuyển**: C3 đủ bước (Render đã Suspend, xoá bản tổng duyệt, chép bản thật) → đổi DNS `@`/`www` sang IP Viettel (F8) → F6 → kiểm đủ E2 | **Có**, khoảng 30–60 phút. Báo trước trên trang tin hoặc nhóm Zalo; việc gấp gọi 113 |
| 5 | **Phần G** ngay trong 1–2 ngày: sao lưu mã hoá, **diễn tập khôi phục G6 thành công** | Không |
| 6 | Theo dõi 1–2 tuần. Ổn thì xoá Render (**Suspend** → **Delete**), Aiven, và dự án Netlify/Vercel (F8 bước 5) | Không |
| 7 | **Phần D** hướng 1 | Không |

### E2. Danh sách kiểm cho đêm chuyển

- [ ] BUG-033 đã vá và đã qua RETEST độc lập.
- [ ] Ba khoá `JWT_SECRET`, `ENCRYPTION_KEY`, `HASH_PEPPER` đã chép ra giấy/USB cất kỹ, và giống
      hệt ở `cong-khai.env`, `can-bo.env`, Render.
- [ ] Chụp Snapshot máy Viettel.
- [ ] Render đã Suspend → không còn ý kiến mới vào Aiven.
- [ ] `mysqldump` xong, số đếm hai bên bằng nhau.
- [ ] Hai máy chủ trên Viettel `active (running)`, `https://api.../api/health` có ổ khoá.
- [ ] Giao diện trên máy Viettel: `/etc/hop-thu/giao-dien.env` (F3) đúng hai địa chỉ máy chủ, đã
      chạy `deploy/dung-giao-dien.sh` ra `✅`; DNS `@`/`www` đã trỏ về IP Viettel (F8).
- [ ] `CORS_ORIGIN` đúng `https://www.…`; Turnstile đã có tên miền (F6).
- [ ] Đăng nhập cán bộ được, xem danh tính hồ sơ cũ ra đúng tên, gửi thử và tra cứu được.
- [ ] Đã `shred` các tệp sao lưu trên máy.
- [ ] Trong vòng 1–2 ngày sau đêm chuyển: Phần G chạy, **G6 khôi phục thử khớp số**; khoá mở bản
      sao (`khoa-sao-luu.txt`) đã chép ra USB, cất **cùng chỗ** ba khoá ở trên.

### E3. Những thứ VẪN ở nước ngoài sau khi chuyển

Chuyển máy chủ và CSDL về Việt Nam không kéo theo các dịch vụ dưới đây. Biết để quyết định, không
phải để hoảng:

| Dịch vụ | Nhận được gì | Bỏ được không |
|---|---|---|
| ~~Vercel/Netlify~~ (giao diện) | — | **Đã bỏ** — giao diện chạy trên máy Viettel (Phần F) |
| **Cloudflare Turnstile** (chống máy tự động) | IP và trình duyệt người dân lúc gửi ý kiến | Khó — đây là lớp chống spam chính |
| ~~Google Gemini~~ (trợ lý hỏi đáp) | — | **Đã bỏ** (P148) — trợ lý chạy ngay trên trình duyệt, câu hỏi không rời máy người dân (ADR-010) |
| **Brevo** (gửi email mã xác thực) | Địa chỉ email người nhận | Được — đổi nhà gửi mail |
| **Open-Meteo** (dự báo mưa) | Chỉ toạ độ của phường, do máy chủ gọi | Không cần bỏ |
| **OpenStreetMap** (nền bản đồ) | IP người xem bản đồ | Được — cần phiên riêng |

Câu hỏi "dữ liệu phải ở trong nước tới mức nào" là câu hỏi pháp lý và nghiệp vụ, không phải kỹ
thuật: nên hỏi bộ phận phụ trách an ninh mạng hoặc pháp chế của đơn vị.

---

## Phần F — Đưa giao diện lên máy Viettel (thay Netlify/Vercel)

**Giao diện chạy trên chính máy Viettel đã dựng ở Phần B** — một máy phục vụ cả trang người
dân, trang cán bộ (`/quan-tri`) và hai máy chủ. Người dân gõ họ tên, số điện thoại vào trang giao diện **trước khi**
máy chủ mã hoá. Ai sửa được gói JS trên Netlify/Vercel (kẻ chiếm tài khoản, hoặc chính nhà
cung cấp ở nước ngoài) là đọc được danh tính ngay tại ô nhập — mã hoá ở máy chủ không cứu
được. Đặt giao diện trên máy Viettel thì cả bốn phần nằm ở Việt Nam, dưới quyền của đơn vị.

Mọi thứ cần đã có sẵn trong mã nguồn, thư mục `deploy/`:

| Tệp | Là gì |
|---|---|
| `deploy/dung-giao-dien.sh` | Kịch bản dựng giao diện và đưa lên — thay việc Netlify/Vercel tự dựng |
| `deploy/nginx/hop-thu-giao-dien.conf` | Cấu hình Nginx cho trang giao diện — cài **một lần** |
| `deploy/nginx/hop-thu-header.conf` | Header bảo mật, **giống hệt** `public/_headers` (test kiểm từng ký tự). Kịch bản tự điền địa chỉ máy chủ vào CSP — **không phải sửa tay** |

### F1. Cần có trước

- [ ] Đã xong **B1–B9**: máy Viettel chạy hai máy chủ, đã cài `nginx` và `certbot`.
- [ ] Thêm **hai bản ghi DNS loại A** (giống B2), cả hai trỏ về **IP máy Viettel**:

| Tên (Host) | Loại | Giá trị |
|---|---|---|
| `@` (tên miền trần) | A | IP máy Viettel |
| `www` | A | IP máy Viettel |

> Nếu tên miền trần/`www` đang trỏ sang Vercel/Netlify thì **chưa đổi** — đổi ở đêm chuyển (F8).
> Trước đó có thể làm F2–F4 và thử bằng địa chỉ IP.

### F2. Bộ nhớ đệm cho máy 2 GB RAM

Dựng giao diện cần khoảng 1,5 GB bộ nhớ. Máy 2 GB đang chạy hai máy chủ thì dễ thiếu, báo
`JavaScript heap out of memory`. Thêm 2 GB bộ nhớ ảo trên đĩa (làm một lần; máy 4 GB bỏ qua):

```bash
fallocate -l 2G /swapfile && chmod 600 /swapfile
mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
free -h            # dòng Swap phải ra 2.0Gi
```

### F3. Tệp biến của giao diện

```bash
nano /etc/hop-thu/giao-dien.env
```

```ini
VITE_API_URL=https://api.ten-mien.vn
VITE_ADMIN_API_URL=https://canbo-api.ten-mien.vn
```

- **Chỉ ghi biến `VITE_*`** — chúng bị nhúng vào JS công khai, ai mở trình duyệt cũng đọc được.
  Kịch bản cố ý **bỏ qua mọi dòng khác**, nên lỡ dán khoá bí mật vào cũng không lọt ra ngoài —
  nhưng đừng dán.
- Địa chỉ phải đúng dạng `https://ten-mien` — **chữ thường, không có `/` ở cuối**. Sai dạng thì
  kịch bản dừng ngay, không đụng tới trang đang chạy.
- `VITE_TURNSTILE_SITE_KEY`, `VITE_CLOUDINARY_*`: **không cần ghi** — không có thì lấy giá trị
  trong `.env.production` của mã nguồn. Ghi dòng mà để trống giá trị cũng không ghi đè.

### F4. Dựng lần đầu

```bash
cd /opt/hop-thu && git pull
bash deploy/dung-giao-dien.sh
```

Chạy mất 2–5 phút. Cuối cùng phải thấy `✅ Đã đưa lên: /var/www/hop-thu/ban-…`. Thấy `❌` thì
đọc dòng đó — mỗi lỗi đều nói rõ phải sửa gì (bảng F10).

### F5. Cài cấu hình Nginx cho giao diện (một lần)

Thay `congan-phuong.vn` bằng **tên miền thật** (không có `www`):

```bash
cp /opt/hop-thu/deploy/nginx/hop-thu-giao-dien.conf /etc/nginx/sites-available/hop-thu-giao-dien
sed -i 's/ten-mien\.vn/congan-phuong.vn/g' /etc/nginx/sites-available/hop-thu-giao-dien
ln -s /etc/nginx/sites-available/hop-thu-giao-dien /etc/nginx/sites-enabled/hop-thu-giao-dien
nginx -t && systemctl reload nginx

# HTTPS miễn phí cho cả tên miền trần và www (certbot tự sửa tệp vừa cài)
certbot --nginx -d congan-phuong.vn -d www.congan-phuong.vn
```

> ⚠️ **Sau bước này đừng chép đè tệp `sites-available/hop-thu-giao-dien` nữa** — sẽ mất phần
> HTTPS certbot đã thêm. Các lần cập nhật sau chỉ chạy kịch bản (F7); kịch bản không đụng tệp
> này.

> Header `Strict-Transport-Security` có `includeSubDomains`: sau khi trang chạy HTTPS, trình duyệt
> sẽ **chỉ** chịu vào mọi tên miền con của tên miền này bằng HTTPS trong 2 năm. `api.` và
> `canbo-api.` đã có HTTPS (B9) nên không sao — chỉ nhớ đừng dựng tên miền con nào chạy HTTP.

### F6. Nối giao diện với máy chủ

1. Ở **cả hai** tệp `/etc/hop-thu/cong-khai.env` và `can-bo.env`:
   `CORS_ORIGIN=https://www.congan-phuong.vn` (và `CLIENT_URL` cùng giá trị ở `cong-khai.env`).
   Chưa đổi DNS mà muốn trang cũ trên Netlify/Vercel vẫn gọi được thì ghi thêm địa chỉ đó, cách
   nhau dấu phẩy — bỏ đi ở F8 bước 5.
2. `systemctl restart hop-thu-cong-khai hop-thu-can-bo`
3. **Turnstile**: dash.cloudflare.com → Turnstile → site → Hostname Management → thêm
   `www.congan-phuong.vn`.
4. **Không cần sửa CSP** — kịch bản đã điền địa chỉ máy chủ từ F3.

**Kiểm** (từ máy Windows):

- [ ] Mở `https://www.congan-phuong.vn` có ổ khoá; bấm **F12 → Console**: **không** có dòng đỏ nào
      chứa `Content Security Policy` hay `CORS`.
- [ ] Gõ thẳng `https://www.congan-phuong.vn/tra-cuu` rồi bấm **F5** — trang vẫn hiện (không 404).
- [ ] `https://congan-phuong.vn` (không `www`) tự chuyển sang `https://www.…`.
- [ ] Gửi thử một ý kiến, tra cứu được; cán bộ đăng nhập được.
- [ ] PowerShell: `curl.exe -sI https://www.congan-phuong.vn | findstr /i "content-security x-frame"`
      ra hai dòng, dòng CSP có `https://api.congan-phuong.vn`.

### F7. Cập nhật về sau

Mỗi khi có bản mới trên `master` — thay cho B10:

```bash
cd /opt/hop-thu && git pull
cd server && npm ci --omit=dev && cd ..
systemctl restart hop-thu-cong-khai hop-thu-can-bo
bash deploy/dung-giao-dien.sh
```

Kịch bản đổi bản **một nhát** (không có lúc nào trang trống), chạy `nginx -t` trước khi nạp, và
**tự quay về bản cũ** nếu cấu hình mới hỏng. Nó giữ 5 bản gần nhất.

### F8. Đêm chuyển: đổi DNS từ Netlify/Vercel sang máy Viettel

1. Làm xong F2–F6 với địa chỉ IP / bản ghi tạm, kiểm đủ danh sách F6.
2. Đổi bản ghi DNS `@` và `www` sang IP máy Viettel (F1). Chờ 5–60 phút cho DNS cập nhật —
   `nslookup www.congan-phuong.vn` ra IP Viettel là xong.
3. Chạy `certbot --nginx …` (F5) nếu lúc trước chưa xin được chứng chỉ vì DNS chưa trỏ về.
4. Kiểm lại danh sách F6.
5. Để Vercel/Netlify chạy thêm 1–2 tuần cho chắc, rồi xoá dự án: Netlify → **Site configuration
   → Delete this site**; Vercel → **Settings → Delete Project**. Bỏ địa chỉ `….netlify.app` /
   `….vercel.app` khỏi `CORS_ORIGIN` và Turnstile.

### F9. Quay về bản trước bằng tay

Bản mới chạy được nhưng có lỗi giao diện (kịch bản không biết được loại lỗi này):

```bash
ls -1dt /var/www/hop-thu/ban-*          # bản trên cùng là bản đang chạy
CU=$(ls -1dt /var/www/hop-thu/ban-* | sed -n 2p)      # bản ngay trước
ln -sfn "$CU" /var/www/hop-thu/hien-tai.moi && mv -Tf /var/www/hop-thu/hien-tai.moi /var/www/hop-thu/hien-tai
systemctl reload nginx
```

Lần chạy kịch bản sau sẽ đưa bản mới nhất lên lại.

### F10. Lỗi hay gặp

| Thấy gì | Vì sao | Sửa |
|---|---|---|
| `❌ VITE_API_URL phải có dạng https://…` | Có `/` ở cuối, chữ hoa, `http://`, thừa dấu cách | Sửa `/etc/hop-thu/giao-dien.env` (F3) |
| `JavaScript heap out of memory` khi dựng | Thiếu bộ nhớ | F2 |
| `❌ Gói JS không chứa https://…` | Tên biến gõ sai (vd `VITE_API_URl`) — bản dựng lấy địa chỉ cũ trong `.env.production` | Sửa tên biến đúng như F3 |
| `❌ nginx -t báo lỗi — đã trả lại bản cũ` | Cấu hình Nginx có lỗi; **trang đang chạy không sao** | Chạy `nginx -t` để xem dòng lỗi; gửi cho Claude |
| Trang báo **403 Forbidden** | Nginx không đọc được `/var/www/hop-thu` | `chmod 755 /var/www /var/www/hop-thu` |
| Console: `violates … connect-src` | Địa chỉ ở F3 khác địa chỉ máy chủ thật | Sửa F3, chạy lại F4 |
| Console: `blocked by CORS policy` | `CORS_ORIGIN` chưa có `https://www.…` | F6-1 |
| Ô "Tôi không phải máy" báo lỗi tên miền | Turnstile chưa có hostname mới | F6-3 |

> **Trang cán bộ** (`/quan-tri`) cũng nằm trong giao diện này — đó chỉ là tệp tĩnh, không chứa dữ
> liệu. Lớp chặn thật là **máy chủ cán bộ**: `ADMIN_ALLOWED_IPS` (B7) chỉ cho IP cơ quan gọi
> `canbo-api.…`. Đó là nơi nên khoá, không phải ở giao diện (luật: kiểm ở máy chủ, luôn luôn).

---

## Phần G — Sao lưu mã hoá sang nhà cung cấp khác (bắt buộc khi chạy thật)

### G1. Vì sao cần, khi vDBS đã tự sao lưu

Sao lưu tự động của vDBS nằm **cùng một chỗ** với kho: tài khoản Viettel bị khoá, bị chiếm, xoá nhầm cả
dịch vụ, hay trung tâm dữ liệu gặp sự cố thì mất cả CSDL lẫn bản sao. Phần này gửi thêm **một
bản mỗi đêm sang kho của nhà cung cấp khác** (Bizfly Simple Storage — cùng loại kho ở Phần D
hướng 2; dùng kho S3 của Viettel cũng được).

Bản sao chứa **nội dung tố giác** (danh tính đã được mã hoá bằng `ENCRYPTION_KEY`, nhưng lời kể,
ảnh — nếu theo Phần D hướng 1 — thì không). Vì vậy:

- **Mã hoá trên máy Viettel trước khi gửi đi.** Kho chỉ nhận về những byte vô nghĩa.
- Dùng **khoá công khai** (công cụ `age`): máy Viettel chỉ giữ khoá **khoá lại được**; khoá
  **mở ra** nằm trên USB cất tủ. Kẻ chiếm được máy Viettel cũng không mở được các bản cũ trên kho.
- **Chữ trần không bao giờ ghi xuống đĩa**: lệnh sao lưu → nén → mã hoá chạy liền một mạch, không
  qua tệp trung gian (ổ SSD không xoá sạch được bằng `shred`). Chỉ bản **đã mã hoá** được ghi tạm
  rồi mới tải lên (G3).
- **Khoá kho để trên máy Viettel chỉ ghi được** — không xoá, không đọc, không đổi luật kho. Khoá
  chỉ ghi vẫn **ghi đè** được một tên đã có, nên kho phải bật phiên bản (bản bị ghi đè còn phiên bản
  cũ). Kho tự xoá bản cũ theo luật vòng đời (G2). Khoá đọc để khôi phục nằm ở máy cơ quan.

**Bản sao ngoài chống được gì, không chống được gì** (BUG-070). Kẻ chiếm được máy chủ Viettel có mọi
thứ máy chủ có, kể cả quyền xoá dữ liệu trong kho chính. Bản sao ngoài chỉ cứu được lúc đó nếu khoá kho
trên máy chủ **không xoá, không ghi đè được** những bản đã gửi:

| Sự cố | Bản sao ngoài |
|---|---|
| Tài khoản Viettel bị khoá, bị chiếm; xoá nhầm dịch vụ; trung tâm dữ liệu gặp sự cố | Chống được |
| Kẻ chiếm máy chủ xoá kho chính rồi tìm cách xoá cả bản sao | Chống được **khi** khoá trên máy chủ là khoá chỉ ghi **và** kho bật phiên bản hoặc Object Lock — hoặc có máy khác kéo bản sao về (phương án dự phòng, G2). Không có cái nào thì **không chống được** |
| Kẻ chiếm máy chủ ghi đè bản sao bằng **bản giả** (mã hoá đúng khoá, mở ra trông bình thường) | Chống được **nếu phát hiện trong 30 ngày**: tệp lệnh sao lưu không bao giờ ghi đè, nên kiểm tuần G5 thấy phiên bản bị ghi đè là biết; phiên bản cũ còn giữ 30 ngày |
| Kẻ chiếm máy chủ lặng lẽ tắt sao lưu, đợi bản cũ hết hạn | Chỉ chống được nhờ kiểm mỗi tuần (G5): thiếu dòng `OK` là biết trong tuần đó |
| Kẻ chiếm máy chủ gửi rác lên kho | Không chặn được, chỉ tốn dung lượng; bản thật vẫn còn |
| Ý kiến gửi vào sau lần sao lưu cuối | Không chống được — mất tối đa một ngày |
| Kẻ chiếm máy chủ đọc dữ liệu đang chạy | Không chống được — sao lưu không phải lớp bảo vệ cho kho chính |

> Khôi phục bản sao chỉ đọc lại được danh tính nếu còn **đúng ba khoá** `JWT_SECRET`,
> `ENCRYPTION_KEY`, `HASH_PEPPER` cũ. Cất khoá mở bản sao **cùng chỗ** với ba khoá đó (E2).

### G2. Chuẩn bị — làm một lần

**1. Trên Bizfly** (tên nút tuỳ Bizfly). Mục tiêu: khoá để trên máy Viettel chỉ ghi được bản mới,
và ghi đè cũng không làm mất bản cũ. Xoá, dọn dẹp là việc của kho hoặc của máy cơ quan.

**Hỏi Bizfly trước khi làm** — tài liệu Bizfly chưa trả lời, hướng dẫn này chưa kiểm được trên Bizfly thật:

1. Khoá truy cập có giới hạn được theo bucket **và** theo thao tác không — chỉ ghi, không xoá, không đọc?
2. Có đặt quyền kiểu S3 (bucket policy hoặc IAM policy) không?
3. Có **luật vòng đời** (lifecycle) không: xoá theo số ngày, xoá phiên bản cũ, huỷ lượt tải nhiều phần bỏ dở?
4. Có **phiên bản** (versioning) không? Có **Object Lock** (chế độ compliance) không?
5. Đăng nhập trang quản trị Bizfly có xác thực hai lớp không?

Rồi làm:

- [ ] Tạo một **bucket riêng**, chế độ **riêng tư** (private), ví dụ `hop-thu-sao-luu`.
- [ ] Bật **phiên bản** (versioning) cho bucket. Có phiên bản thì ghi đè cùng tên chỉ tạo phiên bản mới,
      bản cũ vẫn lấy lại được. Có **Object Lock** thì bật chế độ compliance, giữ 30 ngày: trước hạn không ai xoá được,
      kể cả tài khoản chủ.
- [ ] Đặt **luật vòng đời** (lifecycle) cho bucket: xoá bản sao (tên bắt đầu `hop-thu-`) sau **30 ngày**;
      xoá phiên bản cũ sau **30 ngày**; huỷ lượt tải nhiều phần dở (`AbortIncompleteMultipartUpload`)
      sau **2 ngày**. Kho tự dọn, máy Viettel không xoá gì.
- [ ] Tạo **hai khoá truy cập** (Access Key / Secret Key):
  - **Khoá ghi** — cho máy Viettel: chỉ ghi vào đúng bucket này. Không xoá, không đọc, không liệt kê,
    không đổi luật bucket.
  - **Khoá đọc** — cho máy tính cơ quan (G5, G6): đọc và liệt kê, kể cả phiên bản cũ (`s3:GetObject`,
    `s3:GetObjectVersion`, `s3:ListBucket`, `s3:ListBucketVersions`). **Không bao giờ** chép lên máy Viettel.
- [ ] Bizfly có quyền kiểu S3 thì gán cho khoá ghi đúng hai quyền dưới đây. Mẫu này đã chạy thử trên máy
      giả S3; cách ghi tên người dùng và tên bucket thì tuỳ Bizfly:

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": ["s3:PutObject", "s3:AbortMultipartUpload"],
    "Resource": ["arn:aws:s3:::hop-thu-sao-luu/*"]
  }]
}
```

- [ ] Ghi lại **địa chỉ endpoint S3** của vùng đã chọn (trang Bizfly ghi sẵn).
- [ ] Mật khẩu trang quản trị Bizfly và mọi khoá có quyền xoá **không** để trên máy Viettel.

**Phương án dự phòng** — khi Bizfly trả lời "không" ở câu 1–4:

- **Không có khoá chỉ ghi, hoặc không có phiên bản/Object Lock.** Khi đó khoá trên máy Viettel xoá được,
  hoặc ghi đè được bản cũ cùng tên. Cho **một máy khác máy Viettel** kéo bản sao về mỗi ngày, bằng khoá đọc.
  Máy đó có thể là máy luôn bật ở cơ quan, hoặc máy thứ hai ở nhà cung cấp khác:

```bash
rclone copy --immutable bizfly-doc:hop-thu-sao-luu /duong-dan/kho-sao-luu-co-quan/
```

  `copy` không xoá gì ở đích khi bên Bizfly mất tệp. `--immutable` không cho bản đã kéo về bị thay bằng
  bản đã bị ghi đè: lệnh báo `immutable file modified` — thấy dòng này là kho đã bị ghi đè, báo ngay.
  Bản kéo về vẫn là bản mã hoá. Hẹn giờ chạy mỗi ngày trên máy đó, kiểm ở G5.
- **Không có luật vòng đời.** Mỗi tháng dọn bản cũ **từ máy cơ quan**, bằng một khoá quản trị riêng
  (`[bizfly-quan-tri]`, không để trên máy Viettel). Lệnh chỉ xoá đúng tên bản sao:

```bash
rclone delete --min-age 30d --include "hop-thu-*.sql.gz.age" bizfly-quan-tri:hop-thu-sao-luu
```

- **Không làm được cả hai cách trên** (chỉ có khoá toàn quyền, không có máy thứ hai). Ghi rõ
  **rủi ro còn lại** và để người có thẩm quyền ký chấp nhận: *kẻ chiếm được máy chủ Viettel xoá được cả
  kho chính lẫn mọi bản sao ngoài*. Bản sao vẫn chống được những sự cố khác ở bảng G1.

**2. Trên kho vDBS (chạy bằng root kho) — tài khoản chỉ đọc, chỉ dùng để sao lưu.** Không dùng tài khoản của máy
chủ: tài khoản đó ghi được, lộ ra là sửa được dữ liệu.

```sql
CREATE USER 'sao_luu'@'IP-MAY-CHU' IDENTIFIED BY '<mật khẩu dài, chỉ chữ và số>';
GRANT SELECT, SHOW VIEW, TRIGGER, LOCK TABLES, EVENT ON hop_thu_an_ninh_so.* TO 'sao_luu'@'IP-MAY-CHU';
GRANT SHOW_ROUTINE ON *.* TO 'sao_luu'@'IP-MAY-CHU';
```

> ⚠️ **Đừng bỏ dòng `SHOW_ROUTINE`.** Đã thử: thiếu quyền này, `mysqldump` **không báo lỗi gì**
> mà lặng lẽ bỏ hết các thủ tục (stored procedure) khỏi bản sao — trông như sao lưu thành công,
> đến lúc khôi phục mới thấy thiếu. Root kho vDBS không cấp được quyền này (C2 Kiểm 2) thì
> báo Claude trước khi làm tiếp. Buổi diễn tập G6 so số thủ tục để bắt đúng lỗi này.

**3. Trên máy tính ở cơ quan (KHÔNG làm trên máy Viettel)** — tạo cặp khoá mã hoá:

```bash
age-keygen -o khoa-sao-luu.txt
```

Lệnh in ra một dòng `Public key: age1...` — đó là **khoá công khai**, chép lại. Tệp
`khoa-sao-luu.txt` là **khoá mở**: chép ra 2 USB, cất cùng chỗ ba khoá ở E2, rồi xoá khỏi máy
tính. (Máy Windows: tải `age` cho Windows tại <https://github.com/FiloSottile/age/releases>.)

**4. Trên máy Viettel:**

```bash
apt install -y age rclone mysql-client curl
useradd --system --no-create-home --shell /usr/sbin/nologin hopthu-sl
```

Tệp mật khẩu CSDL cho lệnh sao lưu — đặt trong tệp chứ không ghi trên dòng lệnh, để mật khẩu
không hiện trong danh sách tiến trình:

```bash
nano /etc/hop-thu/sao-luu.cnf
```

```ini
[client]
user=sao_luu
password=<mật khẩu ở bước 2>
host=<giống DB_HOST>
port=<giống DB_PORT>
ssl-ca=/etc/hop-thu/ca-db.pem
ssl-mode=VERIFY_IDENTITY
```

`VERIFY_IDENTITY` kiểm cả chứng chỉ lẫn tên máy — đúng kiểu máy chủ ứng dụng đang kiểm (B7). Máy
chủ nối được CSDL thì lệnh sao lưu cũng nối được.

Tệp cấu hình sao lưu:

```bash
nano /etc/hop-thu/sao-luu.env
```

```ini
DB_NAME=hop_thu_an_ninh_so
SAO_LUU_CNF=/etc/hop-thu/sao-luu.cnf
AGE_RECIPIENT=age1...dán khoá công khai ở bước 3...
RCLONE_DICH=bizfly:hop-thu-sao-luu
```

Khai kho Bizfly cho `rclone` — dùng **khoá ghi**:

```bash
nano /etc/hop-thu/rclone.conf
```

```ini
[bizfly]
type = s3
provider = Other
access_key_id = <Access Key của KHOÁ GHI ở bước 1>
secret_access_key = <Secret Key của KHOÁ GHI ở bước 1>
endpoint = <endpoint ở bước 1>
```

Không ghi dòng `acl`. Bucket đã riêng tư thì bản mới cũng riêng tư. Ghi `acl` thì có kho S3 đòi thêm
quyền đặt ACL, mà khoá ghi không có quyền đó.

Khoá quyền — chỉ người dùng sao lưu đọc được:

```bash
chown hopthu-sl:hopthu-sl /etc/hop-thu/sao-luu.cnf /etc/hop-thu/sao-luu.env /etc/hop-thu/rclone.conf
chmod 600 /etc/hop-thu/sao-luu.cnf /etc/hop-thu/sao-luu.env /etc/hop-thu/rclone.conf
```

**5. Trên máy tính ở cơ quan — khai khoá đọc** (dùng ở G5, G6). Cài `rclone`, chạy `rclone config file`
để biết tệp cấu hình nằm đâu, rồi thêm vào tệp đó:

```ini
[bizfly-doc]
type = s3
provider = Other
access_key_id = <Access Key của KHOÁ ĐỌC ở bước 1>
secret_access_key = <Secret Key của KHOÁ ĐỌC ở bước 1>
endpoint = <endpoint ở bước 1>
```

### G3. Tệp lệnh sao lưu

```bash
nano /usr/local/bin/hop-thu-sao-luu.sh
```

```bash
#!/bin/bash
# Sao lưu CSDL hằng đêm sang kho ở nhà cung cấp khác (Phần G).
# Chữ trần KHÔNG BAO GIỜ chạm đĩa: dump -> nén -> mã hoá chạy liền một mạch; chỉ bản ĐÃ MÃ HOÁ
# được ghi tạm rồi mới tải lên.
# Khoá kho trên máy này chỉ ghi được (G2): tệp lệnh không xoá, không đổi tên, không dọn gì trên kho.
set -euo pipefail
umask 077
source "${SAO_LUU_ENV:-/etc/hop-thu/sao-luu.env}"   # DB_NAME, AGE_RECIPIENT, RCLONE_DICH, SAO_LUU_CNF
TEN="hop-thu-$(date +%F-%H%M).sql.gz.age"
TAM="$(mktemp)"
trap 'rm -f "$TAM"' EXIT

# Mã hoá TRỌN VẸN rồi mới tải. Hỏng ở khâu nào (sai mật khẩu, mất kết nối CSDL) thì dừng ở đây:
# kho chưa nhận byte nào, nên không có bản dở dang nào phải xoá.
if ! mysqldump --defaults-extra-file="$SAO_LUU_CNF" --single-transaction --routines --triggers \
       --no-tablespaces --set-gtid-purged=OFF "$DB_NAME" \
     | gzip -9 | age -r "$AGE_RECIPIENT" > "$TAM"; then
  echo "LOI: sao luu that bai, khong co ban moi" >&2
  exit 1
fi

# Kho S3 chỉ tạo đối tượng khi đã nhận đủ, kể cả khi tải nhiều phần: đứt giữa chừng thì không có
# bản nào mang tên này. Ba cờ để chạy được với khoá chỉ ghi: không hỏi kho trước và sau khi tải
# (cần quyền đọc), không thử tạo bucket.
if ! rclone copyto --no-check-dest --s3-no-check-bucket --s3-no-head "$TAM" "$RCLONE_DICH/$TEN"; then
  echo "LOI: tai len that bai, khong co ban moi" >&2
  exit 1
fi
# Bản cũ do kho tự xoá theo luật vòng đời (G2), không phải máy này.
echo "OK $TEN"
```

```bash
chmod 755 /usr/local/bin/hop-thu-sao-luu.sh
```

Bản mã hoá được ghi tạm vào `/tmp`. Dịch vụ ở G4 có `/tmp` riêng, chạy xong là xoá. `/tmp` cần còn trống
ít nhất bằng cỡ một bản sao.

Chạy thử bằng tay một lần:

```bash
sudo -u hopthu-sl env RCLONE_CONFIG=/etc/hop-thu/rclone.conf /usr/local/bin/hop-thu-sao-luu.sh
```

Phải in `OK hop-thu-....sql.gz.age`.

**Kiểm khoá ghi không xoá được.** Không dùng `rclone deletefile` để kiểm. rclone hỏi kho trước khi xoá;
khoá không đọc được thì nó dừng ngay, nên một khoá **có** quyền xoá vẫn trông như không xoá được. Tệp
lệnh dưới đây gửi thẳng lệnh xoá tới kho, cho một tên không có thật — không đụng bản sao nào:

```bash
nano /usr/local/bin/hop-thu-kiem-khoa-ghi.sh
```

```bash
#!/bin/bash
# Kiểm khoá ghi trên máy này (G3): dò ba việc — xoá (thường và theo phiên bản), bật/tắt phiên bản,
# đặt luật vòng đời. Chỉ in đúng những gì đã dò. KHÔNG thay được việc đối chiếu bảng quyền của khoá
# trên trang Bizfly (ô thứ hai ở G3): có những quyền không dò được mà không ghi đè cấu hình thật.
# Gửi thẳng từng yêu cầu tới kho. Chỉ tin câu trả lời AccessDenied: 403 vì sai chữ ký hay sai khoá
# cũng là 403, không được tính là đạt. Khoá đưa cho curl qua stdin, không lên dòng lệnh.
set -euo pipefail
source "${SAO_LUU_ENV:-/etc/hop-thu/sao-luu.env}"          # RCLONE_DICH
CONF="${RCLONE_CONFIG:-/etc/hop-thu/rclone.conf}"
lay() { sed -n "s/^$1 *= *//p" "$CONF" | head -1 | tr -d '\r' | sed 's/[[:space:]]*$//'; }
EP="$(lay endpoint)"; case "$EP" in http://*|https://*) ;; *) EP="https://$EP" ;; esac
BUCKET="${RCLONE_DICH#*:}"; BUCKET="${BUCKET%%/*}"
THU="hop-thu-kiem-quyen.txt"        # tệp thử; tên bắt đầu hop-thu- nên luật vòng đời tự dọn
# Tên giả mang đúng dạng tên bản sao (G3: hop-thu-<ngày>-<giờ phút>.sql.gz.age), để khoá có quyền xoá
# giới hạn theo tên bản sao cũng bị bắt. Giờ phút "9999" không bao giờ do `date +%H%M` sinh ra, nên tên
# này không thể trùng một bản sao thật. Chỉ thử XOÁ tên này, không bao giờ ghi lên nó.
GIA="hop-thu-$(date +%F)-9999.sql.gz.age"

goi() {   # $1 phương thức, $2 phần sau tên bucket, $3 thân, $4 đầu thêm (tuỳ)
          #   -> in "<mã HTTP> <mã lỗi S3 hoặc -> <phiên bản hoặc ->"
  local ra ma loi pb them=()
  [ -n "${4:-}" ] && them=(-H "$4")
  ra=$(printf 'user = "%s:%s"\n' "$(lay access_key_id)" "$(lay secret_access_key)" \
    | curl -s -D - -w '\n%{http_code}' -K - --aws-sigv4 "aws:amz:${VUNG:-us-east-1}:s3" \
        ${them[@]+"${them[@]}"} -X "$1" --data-binary "$3" "$EP/$BUCKET$2") || { echo "000 KhongNoiDuoc -"; return; }
  ma=$(tail -n1 <<<"$ra")
  loi=$(grep -o '<Code>[A-Za-z]*</Code>' <<<"$ra" | head -1 | sed 's/<[^>]*>//g' || true)
  pb=$(grep -i '^x-amz-version-id:' <<<"$ra" | head -1 | cut -d: -f2 | tr -d ' \r' || true)
  echo "$ma ${loi:--} ${pb:--}"
}

# 1. Đối chứng: khoá phải GHI được. Không ghi được (sai khoá, sai vùng...) thì các phép thử sau vô nghĩa.
set -- $(goi PUT "/$THU" "kiem quyen")
if [ "$1" != 200 ]; then
  echo "CHUA KET LUAN: khoa khong ghi duoc ($*) - kiem rclone.conf, hoac dat VUNG=<vung Bizfly>" >&2; exit 2
fi
PB="$3"
if [ "$PB" = - ] || [ "$PB" = null ]; then
  echo "KHONG DAT: kho chua bat phien ban - bat o G2, hoac dung phuong an du phong G2" >&2; exit 1
fi

# 2. Những việc khoá ghi KHÔNG được làm. Không yêu cầu nào đụng bản sao thật: xoá chỉ nhắm tệp thử vừa
#    ghi và tên giả ở trên; khoá có quyền thì phiên bản được "bật" — đúng điều G2 yêu cầu; luật vòng đời
#    gửi thân hỏng cú pháp. Kho nào vẫn LÀM THEO (trả 2xx) thì in CANH BAO để đặt lại cấu hình G2.
LOI=0
kiem() {  # $1 việc, rồi phương thức, đường dẫn, thân, đầu thêm
  local viec="$1"; shift
  set -- $(goi "$@")
  if [ "$1" = 403 ] && [ "$2" = AccessDenied ]; then echo "  khong $viec: dung"; return; fi
  echo "  khong $viec: SAI - kho tra $1 $2" >&2; LOI=1
  case "$1" in 2??) echo "  CANH BAO: kho da lam theo yeu cau \"$viec\" - kiem lai, dat lai dung G2" >&2 ;; esac
}
RAC="khong-phai-xml"
kiem "xoa tep thu"                    DELETE "/$THU" ""
kiem "xoa tep thu theo phien ban"     DELETE "/$THU?versionId=$PB" ""
kiem "xoa ten dang ban sao"           DELETE "/$GIA" ""
kiem "xoa ten dang ban sao theo phien ban" DELETE "/$GIA?versionId=$PB" ""
kiem "doi phien ban"                  PUT "?versioning" '<VersioningConfiguration xmlns="http://s3.amazonaws.com/doc/2006-03-01/"><Status>Enabled</Status></VersioningConfiguration>'
kiem "doi luat vong doi"              PUT "?lifecycle" "$RAC" "Content-MD5: $(printf %s "$RAC" | openssl dgst -md5 -binary | base64)"
if [ "$LOI" != 0 ]; then
  echo "KHONG DAT: sua quyen khoa ghi (G2 buoc 1) hoac theo phuong an du phong G2" >&2; exit 1
fi
# Chỉ nói đúng điều đã dò: hai tên cụ thể, hai cấu hình. Qua phép dò KHÔNG có nghĩa là khoá đạt — quyền
# có thể bị giới hạn theo những tên khác, hoặc cấp qua chính sách/ACL của bucket: còn ô đối chiếu ở G3.
echo "QUA PHEP DO: khong xoa duoc $THU va $GIA (ca theo phien ban), khong doi phien ban, khong dat luat vong doi"
echo "CHUA KIEM: xoa cac ten khac, chinh sach quyen va ACL cua bucket, Object Lock - doi chieu bang quyen khoa ghi tren Bizfly: dung hai quyen (G3)"
```

```bash
chmod 755 /usr/local/bin/hop-thu-kiem-khoa-ghi.sh
sudo -u hopthu-sl env RCLONE_CONFIG=/etc/hop-thu/rclone.conf /usr/local/bin/hop-thu-kiem-khoa-ghi.sh
```

Tệp lệnh này **không chứng minh được** khoá không còn quyền nào khác. Có quyền không dò được mà không ghi
đè cấu hình thật của kho, ví dụ quyền đổi chính sách quyền hay ACL của bucket — tệp lệnh cố ý không dò
chúng, và dòng `CHUA KIEM` nhắc đúng điều đó. Điều kiện **đủ** là bảng quyền của khoá ghi trên trang Bizfly
có **đúng hai quyền** ở G2. Vì vậy khoá ghi chỉ đạt khi đánh dấu được **cả hai** ô:

- [ ] `hop-thu-kiem-khoa-ghi.sh` in `QUA PHEP DO` (và dòng `CHUA KIEM` ngay dưới).
- [ ] Đối chiếu bảng quyền khoá ghi trên trang Bizfly: **đúng hai quyền** `s3:PutObject`, `s3:AbortMultipartUpload`,
      chỉ trên `hop-thu-sao-luu/*`, không thêm quyền nào, không thêm bucket nào; chính sách quyền (bucket policy)
      và ACL của bucket không cấp thêm gì cho khoá này; chụp màn hình lưu hồ sơ.

Không đối chiếu được (trang Bizfly không hiện bảng quyền, chính sách hay ACL của bucket, hoặc hiện kiểu khác) thì coi như **không đạt**:
hỏi Bizfly, hoặc làm theo phương án dự phòng ở G2.

`KHONG DAT` thì sửa quyền khoá ghi, hoặc làm theo phương án dự phòng ở G2. Thấy dòng `CANH BAO` thì kho đã
làm theo một yêu cầu dò: mở trang Bizfly, đặt lại phiên bản và luật vòng đời đúng G2. `CHUA KET LUAN`
thường là sai khoá hoặc sai vùng (region): kiểm `rclone.conf`, hỏi Bizfly tên vùng, chạy lại với
`VUNG=<tên vùng>` đặt trước tệp lệnh. Bizfly trả lời theo kiểu khác S3 thì tệp lệnh không ra `QUA PHEP DO` —
hỏi Bizfly, đừng sửa tệp lệnh cho qua.

**Kiểm kho giữ phiên bản khi bị ghi đè.** Trên máy Viettel, ghi hai lần cùng một tên thử:

```bash
for i in 1 2; do echo "lan $i" | sudo -u hopthu-sl env RCLONE_CONFIG=/etc/hop-thu/rclone.conf \
  rclone rcat --s3-no-check-bucket --s3-no-head bizfly:hop-thu-sao-luu/hop-thu-kiem-ghi-de.txt; done
```

Trên máy cơ quan, lệnh này phải in **hai** dòng — bản hiện tại và một phiên bản cũ:

```bash
rclone lsf --s3-versions --include "hop-thu-kiem-ghi-de*" bizfly-doc:hop-thu-sao-luu
```

Chỉ một dòng là kho không giữ phiên bản: bật lại ở G2, hoặc làm theo phương án dự phòng ở G2. Tệp thử
bắt đầu bằng `hop-thu-` nên luật vòng đời tự xoá nó. Xong **làm ngay G6** một lần.

### G4. Cho chạy tự động mỗi đêm (systemd)

```bash
nano /etc/systemd/system/hop-thu-sao-luu.service
```

```ini
[Unit]
Description=Hop thu - sao luu CSDL ma hoa sang kho khac
After=network-online.target
Wants=network-online.target

[Service]
Type=oneshot
User=hopthu-sl
Group=hopthu-sl
Environment=RCLONE_CONFIG=/etc/hop-thu/rclone.conf
ExecStart=/usr/local/bin/hop-thu-sao-luu.sh
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
```

```bash
nano /etc/systemd/system/hop-thu-sao-luu.timer
```

```ini
[Unit]
Description=Hop thu - sao luu luc 2 gio 30 sang moi ngay

[Timer]
# Ghi rõ múi giờ: máy Ubuntu mới thường để UTC, khi đó "2:30" là 9:30 sáng giờ Việt Nam
OnCalendar=*-*-* 02:30:00 Asia/Ho_Chi_Minh
# Máy tắt lúc 2 giờ 30 thì bật lên chạy bù ngay
Persistent=true
RandomizedDelaySec=10min

[Install]
WantedBy=timers.target
```

```bash
systemctl daemon-reload
systemctl enable --now hop-thu-sao-luu.timer
systemctl list-timers hop-thu-sao-luu.timer      # thấy giờ chạy kế tiếp là được
```

### G5. Kiểm mỗi tuần — 1 phút

```bash
journalctl -u hop-thu-sao-luu.service --since "7 days ago" | grep -E "OK|LOI"     # trên máy Viettel
rclone lsl bizfly-doc:hop-thu-sao-luu | tail -3                                   # trên máy cơ quan (khoá đọc)
```

Kiểm bản sao **bị ghi đè** — trên máy cơ quan, lệnh này phải **không in gì**:

```bash
comm -12 \
  <(rclone lsf --s3-versions --include "hop-thu-2*-v2*" bizfly-doc:hop-thu-sao-luu \
      | sed -E 's/-v[0-9]{4}-[0-9]{2}-[0-9]{2}-[0-9]{6}-[0-9]{3}//' | sort -u) \
  <(rclone lsf --include "hop-thu-2*" bizfly-doc:hop-thu-sao-luu | sort)
```

Lệnh in những bản sao **vừa còn bản hiện tại vừa có phiên bản cũ**. Tệp lệnh G3 không bao giờ ghi đè: mỗi bản
một tên theo phút. Vì vậy in ra dòng nào là bản sao đó đã bị ghi đè. Bản hết hạn theo luật vòng đời cũng để
lại phiên bản cũ (kho có phiên bản chỉ đánh dấu xoá), nhưng không còn bản hiện tại, nên lệnh không in nó.
Coi như máy Viettel đã bị chiếm: báo ngay, và lấy phiên bản cũ theo G6 trước khi nó hết hạn (30 ngày).

Dùng phương án dự phòng ở G2 (máy khác kéo bản sao về) thì xem thêm thư mục ở máy đó có tệp của đêm qua.

Phải có một dòng `OK` mỗi đêm, và tệp mới nhất là của đêm qua. Có `LOI` hay thiếu đêm nào thì
xem dòng lỗi ngay phía trên nó (bảng G7).

### G6. Diễn tập khôi phục — lần đầu ngay sau G3, rồi mỗi tháng một lần

**Bản sao chưa từng khôi phục thử thì coi như chưa có bản sao.** Làm trên **máy tính ở cơ
quan** hoặc một CSDL thử, **không** khôi phục đè lên CSDL đang chạy.

```bash
# 1. Lấy bản mới nhất về bằng khoá đọc (G2 bước 5) — khoá trên máy Viettel không đọc được kho
rclone copy bizfly-doc:hop-thu-sao-luu/hop-thu-NGAY-GIO.sql.gz.age .

# 2. Tạo CSDL thử rồi mở khoá, giải nén, bỏ dòng DEFINER (như C3) và nhập
mysql -u root -p -e "CREATE DATABASE thu_khoi_phuc CHARACTER SET utf8mb4;"
age -d -i khoa-sao-luu.txt hop-thu-NGAY-GIO.sql.gz.age | gunzip \
  | sed -E 's/DEFINER=`[^`]+`@`[^`]+`//g' | mysql -u root -p thu_khoi_phuc
```

So bản khôi phục với CSDL thật — chạy câu này trên **cả hai** (`thu_khoi_phuc` và kho vDBS):

```sql
SELECT 'bang', COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE() AND table_type = 'BASE TABLE'
UNION ALL SELECT 'trigger', COUNT(*) FROM information_schema.triggers WHERE trigger_schema = DATABASE()
UNION ALL SELECT 'thu tuc', COUNT(*) FROM information_schema.routines WHERE routine_schema = DATABASE()
UNION ALL SELECT 'view', COUNT(*) FROM information_schema.views WHERE table_schema = DATABASE()
UNION ALL SELECT 'y kien', (SELECT COUNT(*) FROM submissions);
```

Bản mới nhất mở ra lỗi (`age` báo hỏng, cỡ tệp lạ) thì có thể đã bị ghi đè. Kho bật phiên bản thì lấy
phiên bản cũ — tên phiên bản có thêm `-v<ngày giờ>`:

```bash
rclone lsl --s3-versions bizfly-doc:hop-thu-sao-luu | grep NGAY-GIO
rclone copy --s3-versions bizfly-doc:hop-thu-sao-luu/<tên có -v...> .
```

Bốn dòng đầu phải **bằng nhau**; dòng `y kien` của bản sao chỉ được ít hơn số ý kiến gửi vào từ
lúc sao lưu tới giờ. Xong thì xoá CSDL thử và tệp đã tải về:

```bash
mysql -u root -p -e "DROP DATABASE thu_khoi_phuc;"
rm hop-thu-NGAY-GIO.sql.gz.age
```

> Đã chạy thử đúng các lệnh ở G3 và G6 trên MySQL 8.0 (2026-10-20), kho là thư mục trên máy thay
> cho Bizfly, kết nối CSDL không qua TLS: khôi phục ra đủ bảng, trigger, thủ tục, view (đúng bằng CSDL gốc),
> số ý kiến khớp từng dòng.
>
> Tệp lệnh G3 hiện tại đã chạy thử ngày 2026-12-23 trên máy giả S3 (moto, có kiểm quyền), với khoá chỉ ghi
> như mẫu ở G2. Kết quả: tải một lần và tải nhiều phần đều được. Dump hỏng giữa chừng thì báo `LOI`, kho
> không nhận gì. Tải nhiều phần bị cắt ngang thì kho cũng không có bản dở. Khoá ghi xoá không được. Khoá
> đọc lấy về và mở ra đúng bản dump. **Chưa thử** với Bizfly thật và kho vDBS thật — lần chạy tay đầu
> tiên ở G3, gồm cả lệnh kiểm khoá ghi, chính là phép thử đó.

### G7. Lỗi hay gặp

| Thấy gì | Vì sao | Làm gì |
|---|---|---|
| Khôi phục ra `thu tuc` = 0, CSDL thật có | Thiếu quyền `SHOW_ROUTINE` (G2 bước 2) | Cấp quyền, chạy lại G3, làm lại G6 |
| `Access denied ... PROCESS privilege` | Thiếu `--no-tablespaces` | Dùng đúng tệp lệnh ở G3 |
| `Access denied for user 'sao_luu'` | Sai mật khẩu, hoặc tạo tài khoản sai địa chỉ máy | Kiểm `sao-luu.cnf`; câu báo lỗi in đúng địa chỉ kho thấy — tạo lại `sao_luu` với địa chỉ đó (như bảng lỗi C3) |
| `SSL connection error` | Sai đường dẫn hoặc sai tệp CA | `ssl-ca` phải trỏ đúng tệp CA Viettel cấp (B7). Kho không mã hoá thì xoá hai dòng `ssl-ca=`, `ssl-mode=` |
| `403 Forbidden` / `AccessDenied` khi chạy G3 | Khoá ghi sai, hoặc thiếu quyền ghi vào bucket | Kiểm `rclone.conf`, quyền của khoá ghi (G2 bước 1) |
| `403` khi chạy `rclone ls`, `rclone copy` trên máy Viettel | Đúng thiết kế: khoá ghi không đọc được kho | Chạy lệnh đó trên máy cơ quan bằng `bizfly-doc` |
| `No space left on device` khi sao lưu | `/tmp` không đủ chỗ cho bản mã hoá ghi tạm | Dọn đĩa hoặc thêm ổ |
| `no identity matched any of the recipients` | Mở bằng sai khoá | Dùng đúng `khoa-sao-luu.txt` đi cặp với `AGE_RECIPIENT` |
| Không có dòng `OK` đêm qua, cũng không có `LOI` | Bộ hẹn giờ chưa bật | `systemctl enable --now hop-thu-sao-luu.timer` |

---

## Phụ lục — Dự toán chi phí (tra ngày 2026-10-20)

> ⚠️ Giá cũ đi rất nhanh. Bảng này để **lập dự toán ban đầu**; trước khi trình duyệt phải **xin
> báo giá chính thức**, nhất là hai dòng có ghi "cần báo giá". Đơn vị: đồng/tháng, **đã gồm VAT 10%**.

| Hạng mục | Cấu hình | Khuyến nghị | Tối đa | Căn cứ |
|------------------|------------------|----------:|----------:|------------------------------------------|
| Viettel Cloud Server (2 máy chủ + giao diện + Nginx) | T1.Base 03: 2 vCPU, 4 GB RAM, 20 GB SSD | 438.900 | 438.900 | 399.000 chưa VAT. Đã đo tải trên đúng cấu hình này (B1) |
| Thêm ổ SSD | +30 GB / +50 GB | 99.000 | 165.000 | ~30.000/10 GB chưa VAT — **cần Viettel báo giá** |
| Viettel vDBS (kho dữ liệu) | T2.VDBS 1 Standalone / bản dự phòng (HA) | 572.000 | 1.144.000 | Giữ mức dự toán cũ (~520.000 chưa VAT/kho) để không dự toán thiếu — **cần Viettel báo giá vDBS** |
| Sao lưu khác nhà cung cấp (Phần G, kho S3 Bizfly) | ≤100 GB lưu, ≤50 GB tải về | 55.000 | 110.440 | 864 đ/GB/tháng, tải về 280 đ/GB, tối thiểu 50.000 (chưa VAT) |
| Thay Cloudinary (Phần D hướng 1) | Ảnh lưu trong CSDL | 0 | 0 | Chọn hướng 2 thì dùng chung kho ở dòng trên |
| Tên miền .vn (quy ra tháng) | | 38.333 | 55.833 | Gia hạn ~460.000/năm; năm đầu ~450.000–670.000 |
| HTTPS, băng thông, Turnstile, Brevo | | 0 | 0 | Miễn phí ở quy mô phường |
| Dự phòng phát sinh 15% | | — | 287.126 | 15% × 1.914.173 |
| **Cộng / tháng** | | **1.203.233** | **2.201.299** | |
| **Cộng / năm** | | **14.438.800** | **26.415.592** | Khuyến nghị: 1.164.900 × 12 + 460.000. Tối đa: (1.858.340 × 12 + 670.000) × 1,15 |

---

## Nguồn tham khảo (tra ngày 2026-10-06)

- Viettel Cloud Server, Object Storage của Viettel IDC: <https://viettelcloud.vn>, <https://cloudian.com/press/viettel-idc-chooses-cloudian-object-storage-as-foundation-for-service-offerings.md>
- Bizfly Cloud Simple Storage: <https://bizflycloud.vn/en/s3-simple-storage> (giá tra 2026-10-20: <https://bizflycloud.vn/s3-simple-storage>)
- Giá Viettel Cloud Server (tra 2026-10-20): <https://viettelidcvn.com/cloud-server/>, <https://viettel-idc.com.vn/index.php/dich-vu/viettel-cloud-server.html>
- Phí tên miền .vn (tra 2026-10-20): <https://www.matbao.net/ten-mien/bang-gia-ten-mien>, <https://nhanhoa.com/trang/ten-mien/bang-gia-ten-mien.html>
- Công cụ mã hoá `age`: <https://github.com/FiloSottile/age> · `rclone` với kho S3: <https://rclone.org/s3/>
- VNG Cloud vStorage: <https://docs.vngcloud.vn/vng-cloud-document/vn/vstorage/object-storage>
