# Bản đồ tài liệu — Hộp Thư An Ninh Số

Vào đây trước. Mỗi tệp trong `docs/` có đúng một việc; bảng dưới nói tệp nào làm việc gì.

---

## Bạn là ai, đọc gì trước

| Bạn là | Đọc theo thứ tự này |
|---|---|
| **Người mới, muốn hiểu hệ thống** | [TONG-QUAN-HE-THONG.md](TONG-QUAN-HE-THONG.md) → [../README.md](../README.md) (cách chạy) |
| **Người đưa hệ thống lên mạng** (tất cả ở Viettel: máy chủ + kho dữ liệu vDBS, sao lưu Bizfly) | [SO-TAY-TRIEN-KHAI.md](SO-TAY-TRIEN-KHAI.md) (từng chặng, cho người không biết lập trình) → [HUONG-DAN-TRIEN-KHAI.md](HUONG-DAN-TRIEN-KHAI.md) (lệnh chi tiết). Làm cùng Claude: [KICH-BAN-DONG-HANH-TRIEN-KHAI.md](KICH-BAN-DONG-HANH-TRIEN-KHAI.md) (máy chủ trước, kho sau, bật khi cần; điểm kiểm, đường lùi). Mọi biến phải đặt: [PHIEU-BIEN-TRIEN-KHAI.md](PHIEU-BIEN-TRIEN-KHAI.md) |
| **Người lập trình, sắp làm việc với Claude** | [SO-TAY-NGUOI-LAP-TRINH.md](SO-TAY-NGUOI-LAP-TRINH.md) → [TIEN-DO.md](TIEN-DO.md) |
| **Người muốn biết dự án đang ở đâu** | [TIEN-DO.md](TIEN-DO.md) → [NO-KY-THUAT.md](NO-KY-THUAT.md) |
| **Người trình bày, tập huấn, bàn giao** (bộ tài liệu Word) | [tai-lieu-word/README.md](tai-lieu-word/README.md) → `0_MUC_LUC.docx` |
| **Người làm đợt kiểm thử bảo mật** | [kiem-thu-bao-mat/README.md](kiem-thu-bao-mat/README.md) |
| **Claude, mở một phiên làm việc** | [../CLAUDE.md](../CLAUDE.md) → [QUY-TRINH-LAM-VIEC.md](QUY-TRINH-LAM-VIEC.md) |

**Một tệp duy nhất đọc được thay cho tất cả nếu bạn vội:** [SO-TAY-NGUOI-LAP-TRINH.md](SO-TAY-NGUOI-LAP-TRINH.md).

---

## Cây thư mục

```
docs/
├── README.md                    ← bạn đang ở đây
│
├── SO-TAY-NGUOI-LAP-TRINH.md    CHO NGƯỜI: gõ lệnh gì, khi nào,
│                                 và làm sao biết Claude đang đi chệch
├── QUY-TRINH-LAM-VIEC.md        CHO CLAUDE: quy trình đầy đủ, 6 loại phiên,
│                                 luật retest độc lập, cổng chặn trước commit
├── tep-nhay-cam-da-soat.txt     Allow-list của mục 8 cổng chặn: tệp đã soát,
│                                 ghim theo nội dung. Chỉ thêm khi người vận hành duyệt
│
├── TONG-QUAN-HE-THONG.md        Hệ thống này là gì, gồm những phần nào
├── SO-TAY-TRIEN-KHAI.md        Sổ tay triển khai từng chặng, cho người không biết lập trình
├── KICH-BAN-DONG-HANH-TRIEN-KHAI.md  Claude hướng dẫn dựng sẵn rồi bật: điểm kiểm, điểm dừng, đường lùi
├── HUONG-DAN-TRIEN-KHAI.md      Đưa lên mạng từng bước cho người mới: giao diện
│                                 + hai máy chủ trên Viettel, kho vDBS, sao lưu Bizfly
├── adr/                         Quyết định kiến trúc, mỗi quyết định một tệp
├── tai-lieu-word/               Bộ tài liệu Word để trình bày, tập huấn, bàn giao
│
├── TIEN-DO.md                   Nhật ký phiên — đang làm tới đâu   ← cập nhật liên tục
├── NO-KY-THUAT.md               Nợ đã biết nhưng cố ý chưa sửa      ← cập nhật liên tục
├── CHANGELOG-BAO-MAT.md         Các đợt vá bảo mật ĐÃ xong
├── BAO-CAO-KIEM-TAI-P141.md     Đo tải 80.000 người/ngày trên bản sao chạy thật (P141)
├── GHI-CHU-TAI-LIEU-DOT-SUA-2026-12.md  Ghi chú tạm cho phiên TAI-LIEU: đợt vá 21–24/12 (xoá khi đã gom)
│
└── kiem-thu-bao-mat/            Đợt kiểm thử bảo mật đang chạy
    ├── README.md                ← bản đồ riêng + tình trạng thật
    ├── KE-HOACH.md              Kế hoạch đang chạy, chia theo phiên
    ├── phuong-phap/             CÁCH LÀM — không đổi theo từng đợt
    ├── bieu-mau/                BIỂU MẪU để điền
    └── ket-qua/                 SẢN PHẨM từng phiên đã làm ra
```

Ba thư mục con của `kiem-thu-bao-mat/` chia theo **loại nội dung**, không theo thứ tự đọc:
`phuong-phap/` dạy cách làm, `bieu-mau/` là form trống, `ket-qua/` là thứ đã làm ra. Trước
đây cả ba nằm lẫn trong một thư mục phẳng và không ai phân biệt được.

---

## Tệp nào ở ngoài `docs/`

| Ở đâu | Chứa gì | Lên GitHub? |
|---|---|---|
| [`../CLAUDE.md`](../CLAUDE.md) | Bản rút gọn luôn được Claude nạp đầu mỗi phiên. 11 luật bất di bất dịch | Có |
| [`../README.md`](../README.md) | Cách cài, cách chạy, cách deploy | Có |
| `../.claude/commands/` | Năm lệnh mở và đóng phiên | Có |
| [`../kiem-tai/`](../kiem-tai/README.md) | Bộ công cụ dựng bản sao chạy thật và giả lập 80.000 người/ngày — **chỉ chạy trên máy thử** | Có |
| `../buglogs/` | **Lỗ hổng đang mở**, kịch bản khai thác, Bug Log đầy đủ | **Không** — đã gitignore |

**Luật vàng:** tài liệu trong `docs/` chỉ được nhắc **mã** `BUG-xxx`, không bao giờ mô tả
lỗ hổng đang mở. Đây là hệ thống giữ dữ liệu tố giác tội phạm và repo này public; danh sách
lỗ hổng chưa vá là bản đồ tấn công.

---

## Hai quy ước đọc tài liệu này

**1. Không tin con số chép trong tài liệu.** Số lượng test, số endpoint — luôn chạy lệnh đếm:

```bash
ls server/tests/*.test.js | wc -l
grep -rnoE "router\.(get|post|put|patch|delete)\(" server/src/routes | wc -l
```

Dự án đã ba lần có ba con số khác nhau cho cùng một thứ. Tài liệu giờ chỉ ghi **lệnh**, không
ghi số. Thấy con số cứng ở đâu trong `docs/` là thấy một lỗi cần sửa.

**2. Mọi tài liệu đều có ngày và có chủ.** Bảng nào không nói nó được cập nhật ở phiên nào
thì đừng tin nó phản ánh mã hiện tại. `TIEN-DO.md` là nguồn sự thật về "đang ở đâu".
