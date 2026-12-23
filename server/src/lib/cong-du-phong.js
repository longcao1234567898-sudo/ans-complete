/**
 * CỔNG VÀO DỰ PHÒNG CHO NGƯỜI DÂN KHI MÁY CHỦ KHÔNG TỚI ĐƯỢC CLOUDFLARE (BUG-066, hướng H1, SEC-DEC-066)
 * ============================================================================
 *
 * VẤN ĐỀ: từ BUG-002, Cloudflare không trả lời thì cổng vào TỪ CHỐI — không vé thì không gửi được ý
 * kiến, kể cả tố giác ẩn danh. Sự cố chỉ ở phía MÁY CHỦ (đường ra quốc tế đứt, tường lửa chặn nhầm)
 * là đủ để chặn kênh tố giác, dù trình duyệt người dân vẫn lấy được mã Turnstile.
 *
 * CÁCH GỠ: chỉ khi CHÍNH MÁY CHỦ dò thấy Cloudflare không trả lời (turnstile.js, cloudflareKhongTraLoi
 * — phép dò của BUG-063, gói cố định, client không chạm được), cổng vào cấp một THỬ THÁCH
 * PROOF-OF-WORK do máy chủ tự cấp, tự ký, tự kiểm — không phụ thuộc bên thứ ba:
 *   · Thử thách = JWT ký bằng JWT_SECRET, mục đích riêng `thu_thach_du_phong`, mang chuỗi ngẫu nhiên
 *     128 bit + jti, sống HAN_THU_THACH_GIAY. Khoá chỉ ở máy chủ -> không giả được; chuỗi ngẫu nhiên
 *     do máy chủ cấp -> không tính trước được (B3).
 *   · Lời giải = số nguyên thập phân `x` sao cho SHA-256("<thử thách>:<x>") có ≥ DO_KHO_BIT bit 0 đầu.
 *     Kiểm một lần băm; độ khó đọc từ thử thách ĐÃ KÝ và không được thấp hơn mức hiện hành.
 *   · Dùng MỘT LẦN: giành chỗ duy nhất ở bộ đếm atomic (lib/dem-gioi-han.js, luật 6) theo jti —
 *     gửi song song cùng một lời giải chỉ một lần qua. Lời giải SAI không tiêu thử thách.
 *   · Giải xong -> VÉ DỰ PHÒNG: mục đích `cong_vao_du_phong` (KHÁC vé thường), sống HAN_VE_DU_PHONG_PHUT.
 *     Chỉ nơi gọi nói rõ `choPhepDuPhong` (gửi ý kiến, gửi mã xác minh số) mới nhận — đăng nhập cán
 *     bộ KHÔNG nhận (B7): máy dò mật khẩu ở đâu cũng giải được PoW, nhận vé này ở đăng nhập là mở lại
 *     BUG-002. Đăng nhập cán bộ trong sự cố giữ đúng đường H2 (lib/dang-nhap-du-phong.js).
 *   · Hạn mức CHẶT HƠN đường thường, atomic, đếm theo MẠNG đã băm (miền riêng) và theo VÉ (jti):
 *       VE_MOI_MANG_GIO vé / mạng / giờ · LUOT_MOI_VE lượt dùng / vé · LUOT_MOI_MANG_GIO lượt / mạng / giờ.
 *   · Đơn đi qua đường này mang GHI_CHU_DU_PHONG ở cột có sẵn từ lược đồ gốc (is_flagged, flag_reason)
 *     — không cần tệp nâng cấp, nên không có trạng thái "chưa chạy nâng cấp thì âm thầm mất dấu" (B10).
 *
 * KHÔNG THÊM DẤU VẾT DANH TÍNH (B5, nguyên tắc BUG-014): thử thách và vé không mang IP hay mã máy; khoá
 * đếm theo mạng là HMAC có pepper trên chuỗi "cong-du-phong|<mạng>" — miền riêng, không trùng bản băm
 * IP ở bảng submissions, nên không đối chiếu được hai bảng với nhau; jti ngẫu nhiên không ghi vào đơn.
 *
 * ĐÁNH ĐỔI ĐÃ CHẤP NHẬN (chi tiết và số đo ở SEC-DEC-066):
 *   · PoW không chặn được kẻ có nhiều máy: máy chủ tính sẵn nhanh hơn điện thoại cũ hàng chục lần. Lớp
 *     chặn chính trong sự cố là HẠN MỨC; PoW làm mỗi vé tốn công thật, và trạng thái sự cố hiếm, ngắn.
 *   · Mạng 4G dùng chung (CGNAT) trong lúc sự cố: người thứ VE_MOI_MANG_GIO+1 cùng IP trong giờ đó không
 *     lấy được vé dự phòng — vẫn còn 113 và số trực ban.
 *   · Kết quả phép dò được nhớ HAN_NHO_DO_MS: sự cố bắt đầu thì tới chừng đó giây sau mới mở dự phòng; hết
 *     sự cố thì tới chừng đó giây sau mới đóng. Đổi lại người ngoài không bắt máy chủ dò Cloudflare mỗi
 *     lượt gọi được.
 */
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { cloudflareKhongTraLoi, turnstileEnabled } from './turnstile.js';
import { giuLuot } from './dem-gioi-han.js';
import { khoaIp } from './helpers.js';
import { hashIdentifier } from './crypto.js';

/* Độ khó: kỳ vọng 2^20 ≈ 1 triệu lần băm. Số đo trên máy yếu ghi ở SEC-DEC-066 */
export const DO_KHO_BIT = 20;
let doKhoHienHanh = DO_KHO_BIT;
/** CHỈ cho bộ test (chạy nhanh). Không có đường nào từ HTTP hay biến môi trường chạm được hàm này. */
export function datDoKhoChoTest(bit) { doKhoHienHanh = bit; }

export const HAN_THU_THACH_GIAY = 10 * 60;
export const HAN_VE_DU_PHONG_PHUT = 30;          // vé thường: 6 giờ (lib/cong-vao.js)
export const VE_MOI_MANG_GIO = 6;                // đường thường: 30 lượt xác minh / 15 phút / mạng
export const LUOT_MOI_VE = 3;
export const LUOT_MOI_MANG_GIO = 10;             // đường thường: trần lũ 120 tin / giờ / mạng (BUG-071)
const DO_DAI_LOI_GIAI_TOI_DA = 16;
const DO_DAI_THU_THACH_TOI_DA = 1024;

const MUC_DICH_THU_THACH = 'thu_thach_du_phong';
export const MUC_DICH_VE_DU_PHONG = 'cong_vao_du_phong';
export const TIEN_TO_XAC_MINH_THEM = 'du-phong:';

/* Ghi vào flag_reason (VARCHAR 255) — để ĐẦU chuỗi ghi chú, cắt bớt thì phần này còn nguyên */
export const GHI_CHU_DU_PHONG = 'Gửi qua cổng dự phòng (máy chủ không kiểm được Turnstile) — sàng lọc kỹ';

/* ---------------- Phép dò sự cố, có nhớ ---------------- */
const HAN_NHO_DO_MS = 30_000;
let nhoDo = { luc: 0, suCo: false };
let dangDo = null;

/**
 * Cloudflare có đang không trả lời không — DÙNG LẠI phép dò của BUG-063, chỉ thêm nhớ kết quả và gộp
 * các lượt dò cùng lúc thành một. Không khai khoá -> false (BUG-002: thiếu khoá không phải sự cố).
 */
export async function suCoCloudflare() {
  if (!turnstileEnabled()) return false;
  if (Date.now() - nhoDo.luc < HAN_NHO_DO_MS) return nhoDo.suCo;
  if (!dangDo) {
    dangDo = cloudflareKhongTraLoi()
      .then((suCo) => { nhoDo = { luc: Date.now(), suCo }; return suCo; })
      .finally(() => { dangDo = null; });
  }
  return dangDo;
}
/** Bỏ kết quả dò đang nhớ (bộ test đổi kiểu sự cố giữa các lượt) */
export function datLaiDoDuong() { nhoDo = { luc: 0, suCo: false }; dangDo = null; }

/* ---------------- Thử thách ---------------- */
export function capThuThach() {
  const thuThach = jwt.sign(
    { purpose: MUC_DICH_THU_THACH, d: doKhoHienHanh, n: crypto.randomBytes(16).toString('hex') },
    process.env.JWT_SECRET,
    { expiresIn: HAN_THU_THACH_GIAY, jwtid: crypto.randomUUID() },
  );
  return { thuThach, doKho: doKhoHienHanh, hetHanGiay: HAN_THU_THACH_GIAY };
}

function soBitKhongDau(buf) {
  let n = 0;
  for (const b of buf) {
    if (b === 0) { n += 8; continue; }
    return n + Math.clz32(b) - 24;
  }
  return n;
}

/**
 * Kiểm lời giải rồi GIÀNH quyền dùng duy nhất của thử thách. Thứ tự cố ý: kiểm chữ ký và phép băm
 * (rẻ, không chạm CSDL) TRƯỚC — lời giải sai không tiêu thử thách, không tốn một câu SQL.
 * @returns {Promise<boolean>}
 */
export async function kiemVaDungLoiGiai(pool, thuThach, loiGiai) {
  if (typeof thuThach !== 'string' || !thuThach || thuThach.length > DO_DAI_THU_THACH_TOI_DA) return false;
  if (typeof loiGiai !== 'string' || !/^\d{1,16}$/.test(loiGiai) || loiGiai.length > DO_DAI_LOI_GIAI_TOI_DA) return false;
  let p;
  try {
    p = jwt.verify(thuThach, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return false;
  }
  if (p?.purpose !== MUC_DICH_THU_THACH || typeof p.jti !== 'string' || !p.jti) return false;
  if (!Number.isInteger(p.d) || p.d < doKhoHienHanh || p.d > 32) return false;
  const bam = crypto.createHash('sha256').update(`${thuThach}:${loiGiai}`).digest();
  if (soBitKhongDau(bam) < p.d) return false;
  /* Một lần (luật 6): toiDa = 1, cửa sổ dài hơn hạn thử thách -> dòng không thể hết hạn rồi mở lại
     trong lúc thử thách còn hiệu lực */
  return giuLuot(pool, `thu-thach-da-dung:${p.jti}`, 1, HAN_THU_THACH_GIAY + 300);
}

/** Lời giải đi trong trường xacMinhThem: "du-phong:<lời giải>:<thử thách>" (thử thách là JWT, không có ':') */
export function tachXacMinhThem(chuoi) {
  if (typeof chuoi !== 'string' || !chuoi.startsWith(TIEN_TO_XAC_MINH_THEM)) return null;
  const phan = chuoi.slice(TIEN_TO_XAC_MINH_THEM.length).split(':');
  if (phan.length !== 2) return null;
  return { loiGiai: phan[0], thuThach: phan[1] };
}

/**
 * Xác minh thêm (CAN_XAC_MINH_THEM) bằng thử thách dự phòng — A5. Cần CẢ HAI: máy chủ đang thấy sự cố
 * VÀ lời giải hợp lệ chưa dùng. Cloudflare trả lời lại thì đường này đóng (B1).
 */
export async function xacMinhThemQuaDuPhong(pool, chuoi) {
  const t = tachXacMinhThem(chuoi);
  if (!t) return { ok: false };
  if (!(await suCoCloudflare())) return { ok: false };
  return { ok: await kiemVaDungLoiGiai(pool, t.thuThach, t.loiGiai), duPhong: true };
}

/* ---------------- Vé dự phòng ---------------- */
export function capVeDuPhong() {
  return jwt.sign({ purpose: MUC_DICH_VE_DU_PHONG }, process.env.JWT_SECRET,
    { expiresIn: `${HAN_VE_DU_PHONG_PHUT}m`, jwtid: crypto.randomUUID() });
}

/** jti của vé dự phòng hợp lệ, hoặc null */
export function docVeDuPhong(ve) {
  if (typeof ve !== 'string' || !ve) return null;
  try {
    const p = jwt.verify(ve, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    return p?.purpose === MUC_DICH_VE_DU_PHONG && typeof p.jti === 'string' && p.jti ? p.jti : null;
  } catch {
    return null;
  }
}

/* ---------------- Hạn mức ---------------- */
/** Khoá theo mạng: HMAC có pepper, miền riêng — không trùng bản băm IP ở bảng submissions (B5) */
const khoaMang = (req) => hashIdentifier(`cong-du-phong|${khoaIp(req)}`).slice(0, 32);

/** Giành một suất cấp vé dự phòng cho mạng này (atomic) */
export function giuLuotCapVe(pool, req) {
  return giuLuot(pool, `du-phong-ve:${khoaMang(req)}`, VE_MOI_MANG_GIO, 3600);
}

/**
 * Giành một lượt dùng đường dự phòng (gửi tin / gửi mã) — theo mạng TRƯỚC, theo vé SAU; lượt bị từ chối
 * ở bộ đếm sau vẫn đã tính ở bộ đếm trước (đếm dư, phía an toàn — lib/dem-gioi-han.js).
 * `maVe`: jti của vé dự phòng; không có (đơn dùng vé thường + xác minh thêm dự phòng) thì chỉ đếm theo mạng.
 */
export async function giuLuotDuPhong(pool, req, maVe) {
  if (!(await giuLuot(pool, `du-phong-mang:${khoaMang(req)}`, LUOT_MOI_MANG_GIO, 3600))) return false;
  if (maVe && !(await giuLuot(pool, `du-phong-luot-ve:${maVe}`, LUOT_MOI_VE, HAN_VE_DU_PHONG_PHUT * 60 + 300))) return false;
  return true;
}

export const LOI_HET_LUOT_DU_PHONG = 'Hệ thống đang chạy chế độ dự phòng và mạng bà con đang dùng đã gửi đủ số tin cho phép '
  + 'trong lúc này. Bà con vui lòng thử lại sau. Việc khẩn cấp xin gọi ngay 113.';
