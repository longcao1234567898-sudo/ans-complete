/**
 * GỬI LẠI ĐÚNG LẦN NHẬP Ở KI-ỐT (BUG-067)
 *
 * Kho dữ liệu chậm thì máy chủ cắt câu lưu ở hạn chờ và báo lỗi, nhưng đơn vẫn có thể đã
 * được lưu. Mỗi đơn nhập ở ki-ốt mang một `maLanGui` (UUID v4), GIỮ NGUYÊN qua mọi lần bấm
 * "Tiếp nhận" của đơn đó: máy chủ nhận ra lần gửi lại và trả đúng mã tra cứu + PIN đã cấp,
 * không tạo đơn thứ hai. Chỉ bắt đầu đơn mới ("Nhập cho người tiếp theo") hoặc gửi xong
 * mới đổi mã.
 *
 * Đây chỉ là trải nghiệm (luật 2): máy chủ tự kiểm, giao diện cũ không gửi mã vẫn chạy.
 */

export interface KioskResult {
  trackingCode: string;
  chatPin?: string;
  slaDays: number;
  deadlineAt: string;
}

/**
 * UUID v4 ngẫu nhiên. Máy ki-ốt mở trang qua http:// trong mạng nội bộ — không phải ngữ
 * cảnh an toàn nên KHÔNG có crypto.randomUUID; crypto.getRandomValues thì có ở mọi nơi.
 */
export function taoMaLanGui(): string {
  const c = globalThis.crypto;
  if (typeof c?.randomUUID === 'function') return c.randomUUID();
  const b = new Uint8Array(16);
  c.getRandomValues(b);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** Mã cho lần bấm này: đơn đang nhập dở đã có mã thì dùng lại, chưa có thì sinh mới */
export function maChoLanGui(hienTai: string | null): string {
  return hienTai || taoMaLanGui();
}

const CAU_MAT_MANG = 'Không nhận được trả lời từ máy chủ — ý kiến có thể đã được lưu. Đồng chí giữ nguyên nội dung, '
  + 'kiểm tra kết nối rồi bấm "Gửi lại đơn này": hệ thống nhận ra lần gửi này, không tạo đơn thứ hai.';

interface LoiMayChu {
  status?: number;
  message?: string;
}

/**
 * Lỗi khi gửi -> lời báo, và đơn có đang CHỜ XÁC NHẬN không (máy chủ có thể đã lưu).
 *   · Đang chờ (mọi lỗi trừ 4xx kiểm dữ liệu): giữ mã, khoá form — bấm lại chỉ được gửi lại
 *     ĐÚNG đơn này; muốn nhập đơn khác thì "Bỏ đơn đang chờ" (đổi mã, dặn kiểm danh sách).
 *   · Không bao giờ biến một lỗi thành màn "đã tiếp nhận" (trọng tài P172: 409 lệch nội dung
 *     từng hiện mã tra cứu của đơn người khác).
 */
export function xuLyLoiKiosk(e: unknown): { dangCho: boolean; thongBao: string } {
  const loi = (e && typeof e === 'object' ? e : {}) as LoiMayChu;
  /* fetch ném TypeError khi mất mạng — không có mã trạng thái nào */
  if (typeof loi.status !== 'number') return { dangCho: true, thongBao: CAU_MAT_MANG };
  const thongBao = String(loi.message || 'Gửi thất bại, cán bộ thử lại giúp.');
  /* 4xx khác 409: máy chủ từ chối TRƯỚC khi lưu (thiếu ô, nội dung không hợp lệ, hết phiên) */
  const dangCho = loi.status >= 500 || loi.status === 409;
  return { dangCho, thongBao };
}

/* ---------------------------------------------------------------------------
   ĐƠN ĐANG CHỜ XÁC NHẬN SỐNG QUA TẢI LẠI TRANG (trọng tài P172)
   ---------------------------------------------------------------------------
   Mã chỉ ở bộ nhớ thì tải lại trang / phiên hết hạn phải đăng nhập lại là mất: nhập lại thành
   đơn thứ hai. Giữ ở sessionStorage (mất khi đóng thẻ) CHỈ mã + giờ — KHÔNG họ tên, số điện
   thoại, nội dung: máy quầy tiếp dân dùng chung, trình duyệt không phải chỗ giữ danh tính. */
const KHOA_DANG_CHO = 'kiosk-don-dang-cho';
const SONG_MS = 24 * 3600_000;   // máy chủ nhớ mã 24 giờ (lib/lan-gui.js SONG_GIO)
const DANG_MA = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

type KhoLuu = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function luuMaDangCho(kho: Pick<KhoLuu, 'setItem'>, ma: string, luc = Date.now()): void {
  try { kho.setItem(KHOA_DANG_CHO, JSON.stringify({ ma, luc })); } catch { /* chặn lưu trữ: chỉ mất phần tiện */ }
}

export function docMaDangCho(kho: Pick<KhoLuu, 'getItem'>, bayGio = Date.now()): { ma: string; luc: number } | null {
  try {
    const v = JSON.parse(kho.getItem(KHOA_DANG_CHO) || 'null') as { ma?: unknown; luc?: unknown } | null;
    if (!v || typeof v.ma !== 'string' || !DANG_MA.test(v.ma) || typeof v.luc !== 'number') return null;
    if (bayGio - v.luc > SONG_MS) return null;
    return { ma: v.ma, luc: v.luc };
  } catch {
    return null;
  }
}

export function xoaMaDangCho(kho: Pick<KhoLuu, 'removeItem'>): void {
  try { kho.removeItem(KHOA_DANG_CHO); } catch { /* như trên */ }
}
