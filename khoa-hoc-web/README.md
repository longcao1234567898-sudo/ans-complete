# Khoá học “Học web từ số 0” — 90 ngày (tài liệu bàn giao giữa các phiên)

Thư mục này là **tài liệu học cho chủ dự án**, không phải mã sản phẩm. Không chạm `src/`, `server/`, `database/`.
`npm run build` (tsc chỉ đọc `src/`), Vite và `cd server && npm test` đều không đọc thư mục này.

## Trạng thái

- **Xong ngày 1–90** (phần 1–10). Trang học: https://claude.ai/artifact/7qaXg3TK3QBFayy6vg5VSe
  (trang cũ PtCa3cBaWhkWjdAFtWzaZR không mở được từ máy chủ đăng của phiên viết ngày 46–55, nên đăng sang trang mới)
- Người dùng đã nhận **bản tải về 45 ngày** (zip) và đang học song song.
- Đã có **từ điển** (`v2/tu-dien.js`) và **10 video** (`v2/video/`, dựng lại bằng `node v2/video/dung.js` vì dist/ không vào git).
- Video có **giọng đọc dựng sẵn** chạy không cần mạng (`v2/video/doc.py`, Piper; cách cài và lấy giọng: TIEN-DO-VIET.md, mục Video).
- Người dùng nhận **bản tải về 90 ngày** (zip, có video và giọng đọc). Việc còn lại nhỏ: xem mục “Còn lại” của TIEN-DO-VIET.md.
- Chi tiết từng phần, bài học khi viết, việc còn lại: [v2/TIEN-DO-VIET.md](v2/TIEN-DO-VIET.md).
- Mọi quy ước (khung dữ liệu, loại khối, luật chấm, dữ liệu mẫu, bản đồ cơ chế thật → ngày): [v2/THIET-KE.md](v2/THIET-KE.md).

## Phiên mới bắt đầu thế nào

1. Đọc `CLAUDE.md` ở gốc kho. Kiểm lệch nhánh (luật 11): `git fetch origin` rồi
   `git rev-list --left-right --count HEAD...origin/master`; lệch thì hợp nhất trước, rồi `git check-ignore -v buglogs/BUG-LOG.md`.
2. Đọc `v2/THIET-KE.md` rồi `v2/TIEN-DO-VIET.md`.
3. Dựng lại và chấm để chắc máy chạy được (chạy trong `khoa-hoc-web/`):

```bash
node v2/lay-thu-vien.js
```

```bash
node v2/xay.js 2>&1 | grep -v "chưa có nội dung phần\|thiếu ngày" | tail -4
```

```bash
KHONG_MAU=1 timeout 600 node v2/kiem/chay-thu.js 2>&1 | grep -E "✖|Tất cả|sai kỳ vọng|lỗi|LOI" | tail -5
```

   Phải thấy “Tất cả … bài chấm đúng kỳ vọng.” Cần Playwright + Chromium (máy đám mây có sẵn, `require('playwright')` chạy được).

## Viết một ngày

1. Đọc tên, số phút trong `v2/de-cuong.json`; đọc **tệp nguồn thật** của dự án mà mục “Bản đồ cơ chế” trong THIET-KE.md chỉ cho ngày đó.
2. Viết `v2/noi-dung/ngay/NN.js` (xem ngày 41–45 làm mẫu gần nhất): `{n, muc_tieu, hoc, lam, kiem, them}`,
   `const { ma } = require('../../cong-cu')`. Mỗi bài `thu` có `mau` (phải TRƯỢT) và `giai` (phải ĐẠT). Câu hỏi: 8 câu cho ngày thường đã dùng từ phần 6.
3. Dựng và kiểm ngày đó:

```bash
node v2/xay.js 2>&1 | grep -v "chưa có nội dung phần\|thiếu ngày" | tail -4
```

```bash
KHONG_MAU=1 timeout 300 node v2/kiem/chay-thu.js 46t 46t2 46u 2>&1 | grep -E "✗|✖|Tất cả|sai kỳ vọng|lỗi|LOI|·"
```

```bash
timeout 120 node v2/kiem/tran3.js "#ngay-46" 360 2>&1 | tail -3
```

   Đạt khi: không dòng ✖ ở bộ dựng; mọi bài đúng kỳ vọng; tràn ngang trả `"duong": []`.
4. Giữ đáp án đúng rải đều A–D: bộ dựng in “đáp án đúng theo vị trí A..F”, bốn số đầu phải bằng hoặc gần bằng nhau.
5. Xong một phần thì chấm toàn bộ (lệnh ở mục trên) và commit (tiêu đề không dấu, thân ghi kết quả kiểm).

Công cụ khác trong `v2/kiem/`: `chay-giai.js <id> <ngày> [rộng]` chụp lời giải trong khung thật · `chup.js "#hash" rộng [toi|sang]`
chụp trang · `thu-lenh.js "lệnh"…` thử lệnh trên máy tập shell · `thu-tai-ve.js` kiểm bản tải về. Ảnh ghi vào `v2/kiem/anh/` (không commit).

## Luật nội dung bắt buộc

- Danh tính người tố giác là tài sản cần bảo vệ nhất; bài dạy luôn chọn phương án bảo vệ người tố giác.
- Trích nguyên văn khi dạy: “Fail-safe, không fail-open.” · “Kiểm ở backend, luôn luôn.” · “IP chỉ lấy từ `req.ip`” ·
  “Không đặt secret vào biến `VITE_*`.” · “Allow-list, không deny-list.” · “Mọi giới hạn đếm phải atomic.” · “Một bug một commit.”
- **Không chi tiết lỗ hổng đang mở** (luật 10). Chỉ dạng chung `BUG-xxx`; bộ dựng chặn mẫu `BUG-` + 3 số. **Không đọc `buglogs/`.**
- Không chép số liệu dự án như chân lý (số test, số endpoint, ngưỡng): dạy cách `grep` ra và ghi “lúc viết bài là …”.
- Không khoá/bí mật thật, không dữ liệu cán bộ thật, không thông tin cá nhân của người dùng. Ví dụ: example.com, 203.0.113.10,
  198.51.100.7, 2001:db8::7; số điện thoại hợp lệ 0938 271 645 (0901234567 chỉ làm ví dụ bị từ chối).
- Không trích từ ngữ thô tục có trong chú thích của security.js / noi-dung-nham.js; nói chung là “danh sách từ cấm”.
- Tiếng Việt có dấu, câu ngắn, giải nghĩa thuật ngữ tiếng Anh lần đầu. Trả lời người dùng bằng tiếng Việt.

## Đăng lên trang và bản tải về

- Đăng: trang https://claude.ai/artifact/7qaXg3TK3QBFayy6vg5VSe, slug `375f3220-5b8f-4b28-a6ad-72e204168b2f`.
  Máy chủ claude-artifacts: `get_artifact` (lấy version) → `list_files` → `publish_files` với `slug`, `base_version`, mọi tệp trong
  `dist/` theo đường tương đối (`index.html`, `bai/phan-01.json`…, `thu-vien/*.js`, `hinh/khu-pho.svg`, `tu-dien.json`,
  `video/phan-NN.mp4|jpg|json`, `video/phan-NN-doc.mp3|json`). Chỉ đăng tệp đổi: so sha256 trong `list_files` với tệp ở dist/. Khả năng đã khai (`read_declaration` để xem): `{db:{}, user:{}, sample:{}, tts:{}}`; đăng lại không cần khai lại.
  `index.html` phải là tài liệu HTML đầy đủ (khung/1-dau.html mở bằng `<!DOCTYPE html>`, charset, viewport, `claude:search`).
- Bản tải về máy (người dùng muốn có ở các mốc; bản cuối là 90 ngày):

```bash
node v2/xuat-tai-ve.js hoc-lap-trinh-web-90-ngay
```

```bash
node v2/kiem/thu-tai-ve.js "$PWD/tai-ve/hoc-lap-trinh-web-90-ngay" 90
```

  rồi gửi `tai-ve/<tên>.zip` cho người dùng.
