/**
 * VÉ "KHÔNG PHẢI NGƯỜI MÁY" (ADR-003 việc 23; vị trí lấy vé đổi ở ADR-007, P90)
 * ============================================================================
 *
 * Giao diện lấy vé ở bước chọn nhóm của trang gửi ý kiến và ở trang đăng nhập
 * (trước P90: màn hình chặn cả web lúc vào); xác minh xong máy chủ cấp VÉ ký bằng JWT_SECRET, sống
 * HAN_VE. Mọi lần gửi tin, đăng nhập phải trình vé — kiểm ở máy chủ, vì máy tự
 * động gọi thẳng API chứ không mở trang.
 *
 * ĐÁNH ĐỔI ĐÃ CHẤP NHẬN:
 *   · Vé không gắn với địa chỉ mạng: bà con dùng 4G đổi IP liên tục, gắn vào
 *     là đang điền đơn thì vé hỏng. Một bot lấy được vé dùng lại trong HAN_VE
 *     vẫn vướng giới hạn theo mạng, số điện thoại, nội dung ở route gửi tin.
 *   · Chưa khai TURNSTILE_SECRET_KEY: không bắt vé. Từ BUG-002 trạng thái này
 *     chỉ còn ở máy NODE_ENV=development — máy chạy thật thiếu khoá không khởi
 *     động (lib/turnstile.js, kiemKhoaTurnstileKhiKhoiDong).
 *   · Khoảng chuyển đổi: trình duyệt còn giữ giao diện cũ gửi captchaToken của
 *     từng form — vẫn nhận nếu Cloudflare xác nhận token đó.
 */
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { verifyTurnstile, turnstileEnabled } from './turnstile.js';
import { docVeDuPhong } from './cong-du-phong.js';

export const HAN_VE = '6h';
const MUC_DICH = 'cong_vao';

export const LOI_CAN_XAC_MINH = 'Phiên xác minh "không phải người máy" đã hết hạn. Bà con tải lại trang để xác minh lại. '
  + 'Việc khẩn cấp xin gọi ngay 113.';

export function capVe() {
  /* jwtid riêng cho từng vé: không có nó, hai người mở trang cùng một giây nhận
     vé GIỐNG HỆT nhau — mọi giới hạn đếm theo vé (vd mã xác minh số, P86) sẽ
     tính hai người là một. */
  return jwt.sign({ purpose: MUC_DICH }, process.env.JWT_SECRET, { expiresIn: HAN_VE, jwtid: crypto.randomUUID() });
}

/** Vé hợp lệ: đúng chữ ký, còn hạn, đúng mục đích. Chỉ nhận chuỗi. */
export function veHopLe(ve) {
  if (typeof ve !== 'string' || !ve) return false;
  try {
    return jwt.verify(ve, process.env.JWT_SECRET).purpose === MUC_DICH;
  } catch {
    return false;
  }
}

/**
 * Kiểm cổng cho một lần gửi tin / đăng nhập.
 *
 * `choPhepDuPhong` (BUG-066): nhận thêm VÉ DỰ PHÒNG (lib/cong-du-phong.js — cấp qua thử thách
 * proof-of-work lúc máy chủ không tới được Cloudflare). Chỉ đường của NGƯỜI DÂN được bật (gửi ý kiến,
 * gửi mã xác minh số). Mặc định TẮT: đăng nhập cán bộ gọi không kèm tuỳ chọn nên không bao giờ nhận
 * vé này (B7) — máy dò mật khẩu ở đâu cũng giải được PoW.
 * Trả `duPhong: true` + `maVe` (jti) để nơi gọi đếm hạn mức dự phòng và gắn dấu lên đơn.
 * @returns {Promise<{ ok: true, duPhong?: true, maVe?: string } | { ok: false, code: 'CAN_XAC_MINH', error: string }>}
 */
export async function quaCongVao(body, ip, { choPhepDuPhong = false } = {}) {
  if (!turnstileEnabled()) return { ok: true };
  if (veHopLe(body?.veVaoCua)) return { ok: true };
  if (choPhepDuPhong === true) {
    const maVe = docVeDuPhong(body?.veVaoCua);
    if (maVe) return { ok: true, duPhong: true, maVe };
  }
  /* Giao diện cũ (khoảng chuyển đổi): token Turnstile của form */
  if (typeof body?.captchaToken === 'string' && body.captchaToken) {
    const kq = await verifyTurnstile(body.captchaToken, ip);
    if (kq.ok) return { ok: true };
  }
  return { ok: false, code: 'CAN_XAC_MINH', error: LOI_CAN_XAC_MINH };
}
