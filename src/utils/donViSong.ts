/**
 * GỘP THÔNG TIN ĐƠN VỊ LÃNH ĐẠO ĐÃ SỬA LÊN THÔNG TIN GỐC CỦA BẢN BUILD (P150)
 * ============================================================================
 *
 * Máy chủ (GET /api/don-vi) chỉ trả các ô lãnh đạo đã đặt trên trang cán bộ, đã kiểm
 * bằng allow-list (server/src/lib/thong-tin-don-vi.js — lớp chặn thật, luật 2). Ở đây
 * kiểm lại cùng dạng trước khi đưa vào href / tel: — để một lỗi phía máy chủ không biến
 * thành đường dẫn lạ trên trang công an. Ô nào thiếu hoặc sai dạng: giữ thông tin gốc.
 *
 * Không import gì: test chạy thẳng tệp này bằng Node (server/tests/
 * thong-tin-don-vi-giao-dien.test.js).
 */

export interface DonViGoc {
  name: string;
  shortName?: string;
  communeName: string;
  province: string;
  address: string;
  hotline: string;
  emergency: string;
  email: string;
  facebookUrl: string;
  websiteUrl: string;
  zaloQrImage: string;
  zaloGroupName: string;
  zaloJoinUrl: string;
}

export type DonViSong<T extends DonViGoc = DonViGoc> = T & {
  /** Giờ làm việc lãnh đạo đặt; không có thì trang dùng chữ gốc trong src/i18n/chu.ts */
  gioLamViec?: string;
  gioLamViecEn?: string;
  /** Lịch tiếp công dân — chỉ có khi lãnh đạo đặt */
  lichTiepDan?: string;
  /** Đường dẫn nhóm Zalo khác bản build: ảnh mã QR tĩnh không còn khớp, phải vẽ mã từ đường dẫn */
  zaloQrTuLienKet: boolean;
};

const MAY_FACEBOOK = ['facebook.com', 'www.facebook.com', 'm.facebook.com', 'web.facebook.com', 'fb.com', 'www.fb.com'];
const MAY_ZALO = ['zalo.me', 'www.zalo.me', 'chat.zalo.me', 'zaloapp.com', 'www.zaloapp.com'];
const KY_TU_DUONG_DAN = /^https:\/\/[A-Za-z0-9\-._~:/?#=&%+]+$/;

function laDuongDan(v: string, may: string[] | null, canDuong: boolean): boolean {
  if (v.length > 255 || !KY_TU_DUONG_DAN.test(v)) return false;
  try {
    const u = new URL(v);
    if (u.protocol !== 'https:' || u.username || u.password || u.port) return false;
    const host = u.hostname.toLowerCase();
    if (!(may ? may.includes(host) : /^([a-z0-9-]+\.)+gov\.vn$/.test(host))) return false;
    return !canDuong || (u.pathname !== '/' && u.pathname !== '');
  } catch {
    return false;
  }
}

/* Dùng chung với danh bạ cảnh sát khu vực (utils/canhSatKhuVucSong.ts, P151): cùng một luật số */
export const laSoDienThoai = (v: string) => /^\+?[0-9][0-9 .-]{5,20}[0-9]$/.test(v)
  && /^(0[1-9]\d{8,9}|\+84[1-9]\d{8,9}|1[89]00\d{4,6})$/.test(v.replace(/[^0-9+]/g, ''));
const laEmail = (v: string) => v.length <= 100 && /^[a-z0-9._%+-]{1,64}@([a-z0-9-]+\.)+gov\.vn$/.test(v);
/* Ô chữ: chữ, số 0-9, dấu câu thường — không ký hiệu Markdown / thẻ, không xuống dòng,
   không mã ký tự HTML (&colon; …: chatbox giải mã thành ký tự thật) */
const laChu = (v: string) => v.length >= 2 && v.length <= 200 && /^[\p{L}\p{M}0-9 ,.:;/()'&\-–—]+$/u.test(v)
  && !/&[\p{L}0-9]+;/u.test(v);

type TenSong = keyof DonViGoc | 'gioLamViec' | 'gioLamViecEn' | 'lichTiepDan';
const BANG: ReadonlyArray<[string, TenSong, (v: string) => boolean]> = [
  ['trucBan', 'hotline', laSoDienThoai],
  ['diaChi', 'address', laChu],
  ['email', 'email', laEmail],
  ['facebook', 'facebookUrl', (v) => laDuongDan(v, MAY_FACEBOOK, true)],
  ['webThanhPho', 'websiteUrl', (v) => laDuongDan(v, null, false)],
  ['zaloTen', 'zaloGroupName', laChu],
  ['zaloLienKet', 'zaloJoinUrl', (v) => laDuongDan(v, MAY_ZALO, true)],
  ['gioLamViec', 'gioLamViec', laChu],
  ['gioLamViecEn', 'gioLamViecEn', laChu],
  ['lichTiepDan', 'lichTiepDan', laChu],
];

/**
 * Gộp phần máy chủ trả lên thông tin gốc. Không bao giờ đổi tên đơn vị, tỉnh hay số khẩn
 * cấp — những ô đó không có trong bảng trên. Không sửa vào `macDinh`.
 */
export function hopNhatDonVi<T extends DonViGoc>(macDinh: T, tuMayChu: unknown): DonViSong<T> {
  const kq = { ...macDinh } as unknown as Record<string, unknown>;
  if (tuMayChu && typeof tuMayChu === 'object' && !Array.isArray(tuMayChu)) {
    const nguon = tuMayChu as Record<string, unknown>;
    for (const [tenMayChu, tenGiaoDien, hopLe] of BANG) {
      /* Chỉ thuộc tính của chính đối tượng — không đọc lên chuỗi prototype (lib ES2020: chưa có Object.hasOwn) */
      const v = Object.prototype.hasOwnProperty.call(nguon, tenMayChu) ? nguon[tenMayChu] : undefined;
      if (typeof v === 'string' && hopLe(v)) kq[tenGiaoDien] = v;
    }
  }
  kq.zaloQrTuLienKet = kq.zaloJoinUrl !== macDinh.zaloJoinUrl;
  return kq as unknown as DonViSong<T>;
}

/** Tên miền để hiện cạnh nút web (vd "congan.tphcm.gov.vn"); hỏng thì chuỗi rỗng */
export function tenMien(duongDan: string): string {
  try {
    return new URL(duongDan).hostname;
  } catch {
    return '';
  }
}
