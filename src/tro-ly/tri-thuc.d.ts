/**
 * Kiểu cho tri-thuc.js — tệp tri thức viết bằng JS thuần để kiểm thử phía máy
 * chủ (node --test) nhập thẳng được, không cần biên dịch. Tệp này chỉ để phía
 * TypeScript (aiService.ts) biết hình dạng; sửa tri thức thì không phải sửa ở đây
 * trừ khi đổi hình dạng tham số.
 */

/** Thông tin đơn vị — dựng từ UNIT ở src/utils/constants.ts. Tri thức không gõ thẳng thứ gì ở đây. */
export interface DonVi {
  name: string;
  shortName?: string;
  communeName: string;
  province: string;
  address: string;
  hotline: string;
  emergency: string;
  email: string;
  facebookUrl?: string;
  /** Trang web Công an tỉnh/thành phố (lãnh đạo đặt ở trang cán bộ — P150): nút trong câu trả lời Liên hệ */
  websiteUrl?: string;
  zaloGroupName?: string;
  zaloJoinUrl?: string;
  /** Tên khu phố trong địa bàn — câu hỏi nhắc tới thì hiểu là việc trong địa bàn */
  khuPho?: readonly string[];
  /** Tên đơn vị hành chính cũ bà con còn quen gọi */
  diaDanhCu?: readonly string[];
  /** Một câu về việc lập đơn vị, đọc khi được hỏi về địa bàn */
  lichSuDiaBan?: string;
  /** Giờ tiếp dân, đọc nguyên văn */
  gioLamViec?: string;
  /** Như trên, bản tiếng Anh — thiếu thì câu trả lời tiếng Anh nói chung chung, không chèn chữ Việt */
  gioLamViecEn?: string;
  /** Lịch tiếp công dân, đọc nguyên văn — chỉ có khi lãnh đạo đặt */
  lichTiepDan?: string;
}

/**
 * Dữ liệu công khai đang hiện trên các trang (P152): đã kiểm dạng ở src/utils/duLieuTroLy.ts,
 * giờ đã viết sẵn theo giờ Việt Nam ("10:20 hôm nay"). Mục nào vắng = chưa nạp / mất mạng /
 * đã cũ: tri thức trả lời như khi không có dữ liệu. Tri thức vẫn kiểm lại kiểu và thoát
 * Markdown mọi chữ — không tin chỗ dựng dữ liệu.
 */
export interface DuLieuTroLy {
  duBao?: {
    muc: 0 | 1 | 2 | 3;
    /** Máy chủ chưa làm mới được, đang dùng bản lấy lúc capNhat */
    cu: boolean;
    capNhat: string;
    /** Khoảng mưa nhiều nhất, null khi không có */
    dinhMua: string | null;
    /** Tuyến hay ngập có nguy cơ theo dự báo (máy chủ kết luận); khung: giờ nguy cơ của riêng tuyến */
    duongNguyCo: { ten: string; khung: string | null }[];
  };
  /** Tuyến hay ngập; dangNgap chỉ đúng khi cán bộ đã xác nhận, tuLuc là giờ xác nhận */
  duongNgap?: { ten: string; diaBan: string | null; dangNgap: boolean; tuLuc: string | null }[];
  diemDen?: { ten: string; diaBan: string | null; soVu: number; soTuVong: number; soBiThuong: number; kyThongKe: string | null }[];
  /** Tổng số tin `ngay` ngày gần nhất từng khu phố; tong null = chưa đủ dữ liệu (không đọc số) */
  banDo?: { ngay: number; diaBan: { ten: string; tong: number | null }[] };
  /** Mới nhất trước; ngay dạng dd/mm/yyyy */
  tinTuc?: { tieuDe: string; ngay: string; loai: 'an_ninh' | 'canh_giac' | 'thu_tuc' | 'van_ban' }[];
  thongKe?: { tongYKien: number; yKienDaXuLy: number; luotTruyCap: number; ngayHoatDong: number };
  canhSat?: { khuPho: string; hoTen: string; capBac: string; capBacEn: string; soDienThoai: string }[];
}

/** Câu hỏi đã qua bộ đọc của dong-co.js — tri thức chỉ dùng qua các hàm của nó */
export type CauDaDoc = unknown;

export interface LienKetTriThuc {
  nhan: string;
  nhanEn?: string;
  /** Đường dẫn trong trang ("/tra-cuu"), "tel:…", hoặc trang ngoài trong danh sách cho phép */
  duong: string;
}

export interface ChuDe {
  id: string;
  /** Câu hỏi tiêu biểu — cũng là chữ trên nút gợi ý */
  hoi: string;
  hoiEn?: string;
  /** Cụm nhận diện: chữ thường, hoặc [cụm, trọng số]. "a + b" = có cả hai; "!x" = phải gõ đúng dấu */
  tu: ReadonlyArray<string | readonly [string, number]>;
  /** Có cụm này trong câu thì điểm chủ đề bị hạ */
  tru?: readonly string[];
  /** Câu mẫu — so độ giống với câu hỏi */
  mau?: readonly string[];
  dap: string | ((cau: CauDaDoc) => string);
  dapEn?: string | ((cau: CauDaDoc) => string);
  link?: readonly LienKetTriThuc[] | ((cau: CauDaDoc) => LienKetTriThuc[]);
  /** Mã chủ đề liên quan — hiện thành nút gợi ý */
  them?: readonly string[];
  /** Khẩn cấp, tự hại: thắng mọi chủ đề khác khi trúng cụm từ */
  uuTien?: boolean;
  /** Đúng thì chọn chủ đề này bất kể điểm (mã tra cứu, mã PIN gõ trong câu) */
  batBuoc?: (cau: CauDaDoc) => boolean;
}

export interface TriThuc {
  chuDe: ChuDe[];
  goiYMoDau: string[];
  goiYMoDauEn: string[];
  hoiLaiMoDau: string;
  hoiLaiMoDauEn: string;
  ngoaiPhamVi: string;
  ngoaiPhamViEn: string;
}

/**
 * @param layDuLieu — gọi mỗi lần trả lời (P152). Vắng, trả null, ném lỗi: trả lời như khi
 *   không có dữ liệu. Hàm không nhận câu hỏi: câu hỏi không đi đâu khỏi bộ máy trên máy.
 */
export function taoTriThuc(DV: DonVi, layDuLieu?: () => DuLieuTroLy | null | undefined): TriThuc;
