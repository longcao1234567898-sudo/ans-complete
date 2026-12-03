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

export function taoTriThuc(DV: DonVi): TriThuc;
