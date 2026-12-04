# Kiểm tải trên bản sao — 80.000 người/ngày (P141)

Bộ công cụ dựng **bản sao chạy thật** của hệ thống trên một máy thử bỏ đi được, rồi giả lập
cả ngày người dân và cán bộ dùng web, chạy lại bao nhiêu lần cũng được. Kết quả lần đo đầu
(P141, 2026-12-02): [docs/BAO-CAO-KIEM-TAI-P141.md](../docs/BAO-CAO-KIEM-TAI-P141.md).

> ⛔ **Không bao giờ chạy trên máy Viettel thật.** Bản sao trỏ tên miền Cloudflare, SpeedSMS,
> Google, Cloudinary về máy giả trong `/etc/hosts` — máy thật mà chạy là mất chống máy tự động,
> mất gửi mã SMS. `dung-ban-sao.sh` tự dừng khi thấy dấu hiệu máy thật; `sinh-tai.mjs` chỉ nối
> tới `127.0.0.1` và tự dừng nếu thiếu dấu `/etc/hop-thu/.ban-sao-kiem-tai`.

## Bản sao giống máy thật ở đâu, khác ở đâu

| Giống (ảnh hưởng tới tải) | Khác (có chủ đích) |
|---|---|
| MySQL 8 đủ schema + mọi tệp `nang_cap_v*.sql`, tài khoản CSDL riêng chỉ đọc/ghi (ND-082) | Kho dữ liệu cùng máy (nhân 2 riêng) thay vì vDBS qua mạng — không tính độ trễ mạng tới kho |
| Hai máy chủ `NODE_ENV=production`, hai tài khoản hệ thống, `HOST=127.0.0.1` (B5, B7, B8) | Không có systemd: `chay-may-chu.sh` làm thay (môi trường sạch, tự chạy lại) |
| Nginx đúng khối B9 của tài liệu + `deploy/nginx` (F5), HTTPS, `worker_connections` như B9 (4096 từ P145; P141 đo với mặc định 768) | Chứng chỉ do CA cục bộ ký (thay Let's Encrypt) |
| Giao diện dựng bằng chính `deploy/dung-giao-dien.sh` (F4) | Tên miền `*.chanh-hiep.test` |
| Bật Turnstile, bắt buộc xác minh số (SpeedSMS), trần 500 tin/ngày, Web Push (trợ lý hỏi đáp chạy trên trình duyệt từ P148 — không tạo tải máy chủ) | Dịch vụ ngoài là **máy giả** (`may-gia.mjs`): mã Turnstile dùng một lần, SMS trễ 0,3–0,9 s, có thể đặt hạn mức |
| Máy chủ + Nginx ghim **2 nhân** (giả máy Viettel T1.Base 03, 2 vCPU) | Bộ sinh tải chạy chung máy (nhân 3 riêng) |

Mỗi người ảo nối từ **một địa chỉ 127.x.y.z riêng** (Linux cho mọi địa chỉ 127/8), Nginx ghi đè
`X-Forwarded-For` bằng địa chỉ đó — không giả header, không tắt giới hạn nào. Kiểu mạng `cgnat`:
phần lớn người dùng 4G chung một số ít IP, như CGNAT của nhà mạng.

## Chạy

```bash
XAC_NHAN_MAY_THU=co bash kiem-tai/dung-ban-sao.sh       # một lần, ~10 phút (máy thử Ubuntu 24.04, root, ≥ 4 nhân)
```

```bash
bash kiem-tai/bat-lai.sh                                # sau mỗi lần máy thử khởi động lại
```

```bash
bash kiem-tai/chay-ngay.sh ngay-1 --dan-so 80000 --gio 0-24 --phut 48 --ty-le-tinh 0.1
```

```bash
bash kiem-tai/chay-ngay.sh cao-diem --dan-so 80000 --gio 9-9.5 --phut 30 --ip cgnat --can-bo-chung-ip
```

```bash
node kiem-tai/tong-hop.mjs ngay-1 cao-diem              # bảng so sánh các lần chạy
```

Kết quả ở `/var/tmp/hop-thu-kiem-tai/` (đổi bằng biến `KET_QUA`): `tai/<ten>.json` (từng lời gọi,
từng kịch bản, dòng thời gian 10 giây), `tai/toan-ven-<ten>.json` (kiểm CSDL sau ngày), `log/`.

Bài kiểm trên trình duyệt thật (Playwright có sẵn):

```bash
node kiem-tai/trinh-duyet/kiem-moi-trang.cjs            # mọi trang dân + cán bộ, điện thoại + máy tính
node kiem-tai/trinh-duyet/luong-co-ten.cjs              # gửi có tên: xác minh số qua SMS giả -> mã tra cứu + PIN
node kiem-tai/trinh-duyet/luong-tra-cuu-trao-doi.cjs    # tra cứu, phòng trao đổi, lãnh đạo xem danh tính + trả lời
node kiem-tai/trinh-duyet/luong-an-danh.cjs             # tố giác ẩn danh + kiểm CSDL không dấu danh tính
```

## Tham số bộ sinh tải (`sinh-tai.mjs`)

| Tham số | Nghĩa | Mặc định |
|---|---|---|
| `--dan-so` | Số người vào web trong **cả ngày** | 80000 |
| `--gio a-b` | Khung giờ mô phỏng (giờ Việt Nam); người tới theo đường cong 24 giờ trong mã | 0-24 |
| `--phut` | Số phút thật để chạy hết khung. Hệ số tua `K = số giờ × 60 / phút` | 30 |
| `--ip` | `rieng` (mỗi người một IP) hoặc `cgnat` | rieng |
| `--so-ip-4g`, `--ty-le-4g` | Kiểu `cgnat`: số IP công cộng nhà mạng, tỉ lệ người dùng 4G | 64, 0.6 |
| `--can-bo-chung-ip` | Cả đồn ra Internet qua một IP (thật ở đa số đơn vị) | tắt |
| `--so-can-bo` | Số tài khoản cán bộ làm việc (ca 7h30–11h30, 13h30–17h) | 15 |
| `--ty-le-tinh` | Khi tua nhanh: tỉ lệ khách lần đầu tải đủ tệp tĩnh (phần còn lại chỉ tải `index.html`) | 1 |

Tỉ lệ hành vi (khách lần đầu, tra cứu, mở form, bỏ ngang, ẩn danh, có ảnh…) nằm ở hằng `TL`
đầu tệp — sửa ở đó. Giới hạn phép đo khi tua nhanh: [báo cáo P141, mục "Đọc kết quả thế nào"](../docs/BAO-CAO-KIEM-TAI-P141.md).

## Bỏ máy

Xoá khối `Ban sao kiem tai` trong `/etc/hosts` nếu còn dùng máy cho việc khác. Máy thử dùng một
lần thì bỏ luôn — trong CSDL bản sao chỉ có dữ liệu giả.
