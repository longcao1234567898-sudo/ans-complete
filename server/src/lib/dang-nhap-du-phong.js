/**
 * ĐƯỜNG ĐĂNG NHẬP DỰ PHÒNG CHO CÁN BỘ Ở MẠNG CƠ QUAN (BUG-063, hướng H2, SEC-DEC-063)
 * ============================================================================
 *
 * VẤN ĐỀ: từ BUG-002, Cloudflare không trả lời thì đăng nhập bị TỪ CHỐI (vé cổng vào và ô
 * xác minh sau 3 lần sai). Lập luận "Cloudflare sập thì người dùng cũng không lấy được mã"
 * không phủ sự cố CHỈ Ở PHÍA MÁY CHỦ — đường ra quốc tế của máy chủ đứt, tường lửa chặn nhầm
 * — khi đó cán bộ không còn đường vào để xử lý tin.
 *
 * CÁCH GỠ (chỉ đúng chừng này):
 *   Được bỏ qua bước Turnstile của MỘT lượt đăng nhập khi CẢ BỐN điều cùng đúng:
 *     1. Đã khai TURNSTILE_SECRET_KEY (thiếu khoá là chuyện BUG-002, không phải sự cố mạng — B5).
 *     2. Lớp chặn IP cán bộ đang thật sự có hiệu lực: ADMIN_ALLOWED_IPS có ít nhất một IP, và
 *        không có cảnh báo BUG-047 (HOST là loopback — không ai nối thẳng cổng app để tự đặt
 *        X-Forwarded-For). Trống -> không nới gì (B4).
 *     3. IP lấy từ req.ip (qua trust proxy, luật 3) thuộc ADMIN_ALLOWED_IPS. Route tự kiểm lại,
 *        không trông vào lớp chặn IP phía trước có được gắn hay không.
 *     4. CHÍNH MÁY CHỦ vừa tự dò thấy Cloudflare không trả lời (turnstile.js,
 *        cloudflareKhongTraLoi — gói cố định, client không chạm được — B1, B2).
 *   rồi GIÀNH được một chỗ ở hai bộ đếm atomic (luật 6, lib/dem-gioi-han.js) — lớp thay thế cho
 *   Turnstile trong lúc sự cố (B3):
 *     · theo TÊN ĐÃ GÕ (cùng khoá băm với bộ đếm lần sai của routes/auth.js): DU_PHONG_MOI_TEN
 *       lượt / GIAY_DU_PHONG_TEN, cửa sổ TRƯỢT — như nhau cho tên có thật và không có (không lộ tên, BUG-054).
 *       CÙNG cửa sổ 30 ngày với bộ đếm lần sai, và cùng được xoá khi đăng nhập đúng: lúc Turnstile
 *       chạy, máy dò có vé được 3 lần thử một tên rồi kẹt tới khi chủ tài khoản đăng nhập đúng
 *       hoặc 30 ngày im lặng. Trần "mỗi giờ" (bản đầu) hồi lại mỗi giờ — sự cố 24 giờ cho ~120
 *       lần thử một tên (trọng tài bước 5 đo được);
 *     · theo MẠNG (khoaIp): DU_PHONG_MOI_IP lượt / GIAY_DU_PHONG_IP — chặt hơn loginLimiter.
 *
 * ĐÁNH ĐỔI ĐÃ CHẤP NHẬN (chi tiết ở SEC-DEC-063):
 *   · Trong lúc sự cố, một máy dò ĐANG Ở TRONG mạng cơ quan được thêm tối đa DU_PHONG_MOI_TEN lần
 *     thử một tên (cộng với 3 lần "miễn phí" nếu nó đã có vé từ trước) trong 30 ngày. Lúc
 *     Cloudflare chạy, máy dò có vé được 3 lần; không vé thì 0. Không thể bằng 0 mà vẫn cho cán bộ
 *     đã gõ sai 3 lần vào được (A4).
 *   · Hết lượt dự phòng thì đăng nhập đúng mật khẩu cũng bị từ chối: kẻ trong mạng cơ quan cố ý gõ
 *     sai tên một đồng nghiệp 3 lần làm người đó không vào được qua đường dự phòng SUỐT sự cố
 *     (tới 30 ngày) — Cloudflare trả lời lại là đường thường mở ngay, và đường thường không dùng
 *     bộ đếm này.
 *   · Mỗi lượt cần dò thêm một lần (tới 8 giây khi gói tin bị nuốt).
 *   · Đường người dân (cổng vào, xác minh thêm dưới CGNAT) có đường dự phòng RIÊNG từ BUG-066
 *     (lib/cong-du-phong.js); vé cấp ở đường đó KHÔNG dùng được để đăng nhập (quaCongVao mặc định).
 */
import { khoaIp, layIpThat } from './helpers.js';
import { turnstileEnabled, cloudflareKhongTraLoi } from './turnstile.js';
import { giuLuot } from './dem-gioi-han.js';
import { canhBaoChanIpKhongAnToan } from '../nen-tang.js';

export const DU_PHONG_MOI_TEN = 3;
export const GIAY_DU_PHONG_TEN = 30 * 86400;   // = GIAY_NHO_LAN_SAI của routes/auth.js
export const DU_PHONG_MOI_IP = 10;
export const GIAY_DU_PHONG_IP = 3600;

export const khoaDuPhongTheoTen = (bamTen) => `dang-nhap-du-phong-ten:${bamTen}`;
export const khoaDuPhongTheoIp = (mang) => `dang-nhap-du-phong-ip:${mang}`;

export const LOI_HET_LUOT_DU_PHONG = 'Máy chủ tạm thời không kiểm được bước xác minh "không phải người máy" '
  + 'và đã hết số lần đăng nhập dự phòng. Vui lòng báo quản trị viên kiểm đường mạng của máy chủ, hoặc thử lại khi bước xác minh hoạt động trở lại.';

/**
 * Giành một lượt ở bộ đếm CỬA SỔ TRƯỢT — cùng kiểu giuLanThu của routes/auth.js: mỗi lượt (kể cả lượt
 * bị từ chối) TĂNG rồi đẩy hạn ra thêm `giay`, rồi đọc lại. Chỉ về 0 khi đăng nhập đúng hoặc `giay`
 * giây liền không ai thử tên đó. giuLuot (cửa sổ cố định) thì cứ hết cửa sổ lại hồi đủ lượt dù máy dò
 * chưa từng ngừng — trọng tài vòng 2 đo: 12 lượt / ~200 ngày thay vì 3.
 * Tăng là MỘT câu (luật 6); đọc lại có thể thấy lượt song song khác -> đếm dư, phía an toàn.
 * Gán `so` TRƯỚC `het_han`: phép so het_han <= NOW() đọc hạn CŨ. Không đọc được dòng -> từ chối.
 */
async function giuLuotTruot(pool, khoa, toiDa, giay) {
  await pool.query(
    `INSERT INTO dem_gioi_han (khoa, so, het_han) VALUES (?, 1, NOW() + INTERVAL ? SECOND)
     ON DUPLICATE KEY UPDATE so = CASE WHEN het_han <= NOW() THEN 1 ELSE so + 1 END,
                             het_han = NOW() + INTERVAL ? SECOND`,
    [khoa, giay, giay]
  );
  const [rows] = await pool.query('SELECT so FROM dem_gioi_han WHERE khoa = ?', [khoa]);
  const so = Number(rows?.[0]?.so);
  return Number.isFinite(so) && so >= 1 && so <= toiDa;
}

/** Đăng nhập ĐÚNG -> xoá bộ đếm dự phòng theo tên (như bộ đếm lần sai). Theo IP thì giữ. */
export async function xoaDemDuPhongTheoTen(pool, bamTen) {
  await pool.query('DELETE FROM dem_gioi_han WHERE khoa = ?', [khoaDuPhongTheoTen(bamTen)]);
}

/** Điều 1–3: được phép xét đường dự phòng cho yêu cầu này không (chưa dò mạng, chưa đếm). */
export function ipCoQuanDuocXetDuPhong(req) {
  if (!turnstileEnabled()) return false;
  const dsIp = (process.env.ADMIN_ALLOWED_IPS || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (dsIp.length === 0) return false;
  if (canhBaoChanIpKhongAnToan() !== null) return false;
  const ip = layIpThat(req);
  return Boolean(ip) && dsIp.includes(ip);
}

/**
 * Thử đường dự phòng cho MỘT lượt đăng nhập. Gọi nhiều nhất một lần mỗi lượt (routes/auth.js
 * giữ kết quả) — mỗi lần gọi thành công tiêu một chỗ ở cả hai bộ đếm.
 * @param {string} bamTen - bản băm tên đã gõ (cùng khoá với bộ đếm lần sai)
 * @returns {Promise<{ ok: true } | { ok: false, hetLuot?: true }>}
 */
export async function thuDuongDuPhong(pool, req, bamTen) {
  if (!ipCoQuanDuocXetDuPhong(req)) return { ok: false };
  if (!(await cloudflareKhongTraLoi())) return { ok: false };
  /* Theo mạng TRƯỚC, theo tên SAU: lượt bị từ chối ở bộ đếm sau vẫn đã tính ở bộ đếm trước —
     đếm dư, không đếm thiếu (lib/dem-gioi-han.js). */
  if (!(await giuLuot(pool, khoaDuPhongTheoIp(khoaIp(req)), DU_PHONG_MOI_IP, GIAY_DU_PHONG_IP))) {
    return { ok: false, hetLuot: true };
  }
  if (!(await giuLuotTruot(pool, khoaDuPhongTheoTen(bamTen), DU_PHONG_MOI_TEN, GIAY_DU_PHONG_TEN))) {
    return { ok: false, hetLuot: true };
  }
  console.warn(`🟠 [BUG-063] đăng nhập cán bộ qua ĐƯỜNG DỰ PHÒNG (máy chủ không tới được Cloudflare) từ ${layIpThat(req)}`);
  return { ok: true };
}
