/**
 * Hằng số dùng chung toàn ứng dụng.
 * >>> Khi triển khai cho xã/phường khác: chỉ cần sửa hằng số UNIT bên dưới. <<<
 */
import type { CategoryInfo, FeedbackCategory } from '../types/feedback';
import type { StatusInfo, TrackingStatus } from '../types/tracking';
import type { NewsTag } from '../types/news';

/** Thông tin đơn vị vận hành hệ thống */
/* --------------------------------------------------------------------------
   BẬT/TẮT XÁC THỰC EMAIL

   Đặt false: bà con gửi ý kiến có danh tính KHÔNG phải chờ mã gửi về email.
   Toàn bộ mã xử lý OTP vẫn còn nguyên trong hệ thống — cả giao diện lẫn máy
   chủ — chỉ là không chạy tới. Muốn bật lại sau này thì đổi thành true, không
   phải viết lại gì.

   Vì sao tắt: khâu này thêm một bước chờ đợi, mà nhiều bà con lớn tuổi không
   quen mở hộp thư trên điện thoại. Chống người máy đã có Turnstile lo, chống
   spam đã có chặn theo thiết bị.
   -------------------------------------------------------------------------- */
export const BAT_XAC_THUC_EMAIL = false;

export const UNIT = {
  /* ⚠️ ĐỊA GIỚI HÀNH CHÍNH HIỆN HÀNH.

     Từ 01/7/2025, theo Nghị quyết 202/2025/QH15, toàn bộ tỉnh Bình Dương sáp
     nhập vào Thành phố Hồ Chí Minh. Tỉnh Bình Dương KHÔNG CÒN TỒN TẠI.

     Phường Chánh Hiệp được lập từ toàn bộ phường Định Hoà và phường Tương Bình
     Hiệp cũ của thành phố Thủ Dầu Một, nay trực thuộc Thành phố Hồ Chí Minh.

     Ghi "tỉnh Bình Dương" là sai địa giới hiện hành — với hệ thống mang tên cơ
     quan công an thì đó là lỗi nặng. */
  name: 'Công an phường Chánh Hiệp',
  /** Tên rút gọn — dùng ở chỗ hẹp: nút gọi khẩn cấp, chân phiếu mã tra cứu */
  shortName: 'Công an phường Chánh Hiệp',
  communeName: 'phường Chánh Hiệp',
  province: 'Thành phố Hồ Chí Minh',
  address: 'Trụ sở Công an phường Chánh Hiệp, Thành phố Hồ Chí Minh',
  hotline: '0274 3827 132',
  emergency: '113',
  email: 'conganphuongchanhhiep@tphcm.gov.vn',
  facebookUrl: 'https://www.facebook.com/profile.php?id=61569502381565',
  websiteUrl: 'https://congan.tphcm.gov.vn',
  /* ==========================================================================
     NHÓM ZALO CỦA ĐỊA BÀN — ba trường, một nguồn duy nhất

       zaloQrImage — ảnh mã QR để bà con quét vào nhóm
       zaloGroupName — tên nhóm, hiện phía trên mã
       zaloJoinUrl — đường dẫn mời; có thì khối thành nút bấm được, tiện cho
                     người xem trên máy tính vì không giơ camera lên màn hình
                     của chính mình được. Để rỗng thì khối chỉ hiện mã QR.

     ⚠️ TRƯỚC ĐÂY CÓ HAI BỘ TRƯỜNG SONG SONG cho cùng một nhóm Zalo:
     zaloQrImage/zaloGroupName (chân trang dùng) và zaloQrUrl/zaloName/
     zaloJoinUrl (không nơi nào dùng) — di chứng của khối Zalo bị nhân đôi.
     Hai bộ trỏ về HAI đường dẫn ảnh KHÁC NHAU, nên ai sửa nhầm bộ không dùng
     thì trang vẫn hiện mã cũ mà không hiểu vì sao. Nay gộp còn một bộ.

     Ảnh mã QR đặt tại public/media/zalo-qr.png — nằm cùng hệ thống, không phụ
     thuộc trang chia sẻ ảnh bên thứ ba.

     ⚠️ Đường dẫn cũ 'https://i.ibb.co/LhQPys0h/zalo-qr.jpg' đã bị gỡ. Kiểm tra
     thực tế cho thấy nó KHÔNG trả về mã QR mà trả về một tấm ảnh chân dung
     người lạ 83x83 — cả hai đường dẫn cũ đều ra đúng tấm đó vì ibb.co bỏ qua
     phần tên tệp và chỉ đọc mã LhQPys0h. Trang web của Công an từng hiện mặt
     một người lạ ngay chỗ ghi "quét mã để vào nhóm". Đừng dùng lại link ngoài.

     zaloJoinUrl lấy bằng cách GIẢI MÃ chính ảnh QR ở trên, nên hai thứ luôn
     trỏ về cùng một nơi. Thay ảnh QR mới thì phải giải mã lại và cập nhật
     đường dẫn này, không thì bấm một đằng quét một nẻo.

     ⚠️ Mã QR nhóm Zalo THƯỜNG CÓ HẠN (khoảng 30 ngày). Hết hạn thì quét ra
     trang báo lỗi — bà con tưởng nhóm giải tán. Đơn vị nên đặt lịch xem lại
     hằng tháng, tạo mã mới rồi thay cả ảnh lẫn đường dẫn.

     Để rỗng zaloQrImage thì cả khối tự ẩn. Để rỗng zaloJoinUrl thì khối vẫn
     hiện nhưng không bấm được, chỉ quét.
     ========================================================================== */
  zaloQrImage: '/media/zalo-qr.png',
  zaloGroupName: 'Nhóm Zalo An ninh trật tự',
  zaloJoinUrl: 'https://zaloapp.com/qr/p/61u8420l88fk',
  /* ==========================================================================
     THAM SỐ ĐỊA BÀN CHO TRỢ LÝ ẢO (src/tro-ly/tri-thuc.js)

     Trợ lý không gõ thẳng tên địa danh nào: đổi đơn vị thì sửa ở đây, không
     sửa tri thức.
       khuPho       — tên khu phố trong địa bàn, khớp bảng wards
                      (database/thiet_lap_chanh_hiep.sql). Câu hỏi nhắc tên này
                      thì trợ lý hiểu là việc TRONG địa bàn, không khuyên đi
                      báo nơi khác.
       diaDanhCu    — tên đơn vị hành chính cũ bà con còn quen gọi: hỏi tới thì
                      trợ lý giải thích địa giới hiện hành, cũng không coi là
                      ngoài địa bàn.
       lichSuDiaBan — một câu về việc lập phường, trợ lý đọc khi được hỏi
                      "trang phục vụ địa bàn nào". Ghi đúng số hiệu văn bản.
     ========================================================================== */
  khuPho: ['Tương Bình Hiệp', 'Chánh Thiện', 'Chánh Lộc', 'Định Hoà', 'Hoà Long', 'Bình Hoà', 'Bình Đức', 'Bình Hiệp'],
  diaDanhCu: ['Bình Dương', 'Thủ Dầu Một', 'Định Hoà', 'Tương Bình Hiệp'],
  lichSuDiaBan: 'Phường được lập từ ngày 01/7/2025 trên cơ sở phường Định Hoà và phường Tương Bình Hiệp cũ (thành phố Thủ Dầu Một, tỉnh Bình Dương cũ), theo Nghị quyết 1685/NQ-UBTVQH15; cùng ngày, tỉnh Bình Dương nhập vào Thành phố Hồ Chí Minh theo Nghị quyết 202/2025/QH15.',
};

/** Menu điều hướng chính */
/* ⚠️ NHÃN PHẢI NGẮN. Thanh menu chỉ đủ chỗ cho MỘT dòng; nhãn dài như
   "Bản đồ an ninh" hay "Điểm đen giao thông" đẩy thanh xuống hai dòng, trông
   rối và đẩy nội dung trang xuống thấp.

   Nhãn ngắn vẫn hiểu được vì trang nào cũng có tiêu đề đầy đủ ở trên cùng.
   Thêm mục mới thì rút nhãn về một hoặc hai từ, đừng nới thanh. */
export const NAV_LINKS = [
  /* khoa: mã tra bản dịch trong src/i18n/chu.ts. label giữ lại làm bản dự
     phòng cho chỗ nào chưa nối vào hệ đa ngữ. */
  { to: '/', label: 'Trang chủ', khoa: 'nav.home' },
  { to: '/gui-y-kien', label: 'Gửi ý kiến', khoa: 'nav.send' },
  { to: '/tra-cuu', label: 'Tra cứu', khoa: 'nav.track' },
  { to: '/tin-tuc', label: 'Tin tức', khoa: 'nav.news' },
  { to: '/ban-do', label: 'Bản đồ', khoa: 'nav.map' },
  { to: '/diem-den', label: 'Điểm đen', khoa: 'nav.blackspot' },
  { to: '/gioi-thieu', label: 'Giới thiệu', khoa: 'nav.about' },
] as const;

/** 4 nhóm phân loại ý kiến */
export const CATEGORIES: CategoryInfo[] = [
  {
    id: 'to_giac',
    label: 'Tố giác tin báo',
    description: 'Tố giác, tin báo về tội phạm và hành vi vi phạm pháp luật',
    colorClass: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
  },
  {
    id: 'khieu_nai',
    label: 'Khiếu nại, tố cáo',
    description: 'Khiếu nại, tố cáo liên quan đến cán bộ, quy trình, thủ tục',
    colorClass: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  },
  {
    id: 'phan_anh',
    label: 'Phản ánh, kiến nghị',
    description: 'Phản ánh tình hình an ninh trật tự, kiến nghị tại địa phương',
    colorClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  },
  {
    id: 'de_xuat',
    label: 'Đề xuất, thắc mắc',
    description: 'Đề xuất giải pháp, thắc mắc về thủ tục hành chính',
    colorClass: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  },
];

/** Tra nhanh CategoryInfo theo id */
export const CATEGORY_MAP = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c])
) as Record<FeedbackCategory, CategoryInfo>;

/** Thông tin hiển thị các trạng thái xử lý */
export const STATUS_MAP: Record<TrackingStatus, StatusInfo> = {
  pending_review: {
    id: 'pending_review',
    label: 'Chờ kiểm duyệt',
    description: 'Tin báo ẩn danh đang được cán bộ sàng lọc trước khi đưa vào xử lý',
    colorClass: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  },
  spam: {
    id: 'spam',
    label: 'Không tiếp nhận',
    description: 'Nội dung không đủ căn cứ để thụ lý',
    colorClass: 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
  },
  received: {
    id: 'received',
    label: 'Đã tiếp nhận',
    description: 'Hệ thống đã ghi nhận ý kiến và cấp mã tra cứu',
    colorClass: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  },
  processing: {
    id: 'processing',
    label: 'Đang xử lý',
    description: 'Cán bộ phụ trách đang xác minh, giải quyết',
    colorClass: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  },
  resolved: {
    id: 'resolved',
    label: 'Đã giải quyết',
    description: 'Ý kiến đã được giải quyết và có kết quả trả lời',
    colorClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  },
  rejected: {
    id: 'rejected',
    label: 'Từ chối',
    description: 'Ý kiến không đủ điều kiện thụ lý (kèm lý do cụ thể)',
    colorClass: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
  },
};

/** Nhãn + màu cho các tag tin tức */
export const NEWS_TAGS: Record<NewsTag, { label: string; colorClass: string }> = {
  an_ninh: { label: 'Tin an ninh', colorClass: 'bg-primary-100 text-primary-700 dark:bg-primary-900/50 dark:text-primary-300' },
  canh_giac: { label: 'Cảnh giác', colorClass: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' },
  thu_tuc: { label: 'Hướng dẫn thủ tục', colorClass: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300' },
  van_ban: { label: 'Văn bản mới', colorClass: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' },
};

/** Khoá localStorage */
export const STORAGE_KEYS = {
  submissions: 'htans_submissions',
  theme: 'htans_theme',
  /* Lịch sử trò chuyện CŨ (trước P148) — chỉ còn để xoá khỏi máy bà con. Trợ lý mới giữ
     lịch sử ở sessionStorage (hooks/useChat.ts): đóng tab là mất. */
  chatCu: 'htans_chat_history',
  submitTimes: 'htans_submit_times',
  /* Chế độ chữ lớn cho người lớn tuổi, người mắt kém. Lưu lại để lần sau vào
     vẫn giữ — người cần nó thì luôn cần, không phải bật lại mỗi lần. */
  chuLon: 'htans_chu_lon',
  /* Đã xem hướng dẫn lần đầu chưa. Bỏ qua cũng ghi vào đây — hỏi đi hỏi lại
     một người đã từ chối là phiền, và với người lớn tuổi thì mỗi lần hiện lại
     là một lần họ tưởng mình bấm sai gì đó. Vẫn mở lại được từ trang Giới thiệu. */
  daXemHuongDan: 'htans_da_xem_huong_dan',
};

/** Độ dài mã tra cứu */
export const TRACKING_CODE_LENGTH = 6;

/** Số ảnh minh chứng tối đa đính kèm mỗi ý kiến */
export const MAX_FEEDBACK_IMAGES = 3;

/** Cấu hình chống spam gửi ý kiến liên tục (áp dụng theo từng trình duyệt) */
export const ANTI_SPAM = {
  /** Thời gian chờ tối thiểu giữa 2 lần gửi */
  cooldownMs: 2 * 60_000,
  /** Số ý kiến tối đa trong 1 giờ */
  maxPerHour: 5,
  /** Khoảng thời gian chặn nội dung trùng lặp */
  duplicateWindowMs: 60 * 60_000,
};
