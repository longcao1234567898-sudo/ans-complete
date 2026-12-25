/**
 * XOÁ VĨNH VIỄN MỘT HỒ SƠ TRONG THÙNG RÁC — XOÁ NỘI DUNG, GIỮ DẤU VẾT (BUG-076, SEC-DEC-076)
 * ============================================================================
 *
 * "Xoá vĩnh viễn" (lãnh đạo xoá tay, dọn sạch thùng rác, tự dọn sau 7 ngày) từng là
 * `DELETE FROM submissions`: khoá ngoại ON DELETE CASCADE kéo theo ghi chú nội bộ "chỉ ghi
 * thêm" và lịch sử trạng thái — MySQL không chạy trigger cho dòng bị xoá theo khoá ngoại, nên
 * lời hứa ADR-003 "không ai xoá được ghi chú" bị đi vòng. Kẻ muốn xoá dấu vết chỉ cần đưa
 * hồ sơ vào thùng rác rồi chờ.
 *
 * Nay (người vận hành chọn "Giữ ghi chú", 2026-12-24):
 *   · XOÁ: mọi thứ người dân gửi hay chứa danh tính — nội dung, bản AI, toạ độ, cột danh tính,
 *     mã máy, PIN phòng trao đổi, lời trả người dân; bảng con: tin trao đổi, bổ sung, tệp
 *     đính kèm, chữ trích từ tệp, tệp không nhận, đăng ký thông báo, đếm thử PIN.
 *   · GIỮ: khung hồ sơ (id, mã tra cứu, lĩnh vực, ngày giờ, người xử lý, người đưa vào thùng
 *     rác), ghi chú nội bộ, lịch sử trạng thái. Hồ sơ mang cờ đã xoá danh tính (mọi lớp che
 *     danh tính coi nó như hồ sơ đã xoá danh tính) và cột xoa_han_luc.
 *   · Không còn câu DELETE FROM submissions nào trong máy chủ. Kho chặn câu gõ tay bằng khoá
 *     ngoại RESTRICT (database/nang_cap_v44.sql).
 *
 * THỨ TỰ — đánh dấu TRƯỚC, xoá bảng con SAU:
 *   Câu UPDATE đánh dấu chỉ chạm hồ sơ còn trong thùng rác và chưa xoá; nó là "giành quyền":
 *   ai khôi phục hồ sơ cùng lúc thì UPDATE chạm 0 dòng và không bảng con nào bị xoá. Bảng con
 *   xoá sau; hỏng giữa chừng thì phần còn sót được donConCuaKhung() dọn lại ở lần mở thùng rác
 *   sau (tự lành). Đánh đổi: không dùng giao dịch — pool chỉ mở giao dịch cho việc nền
 *   (lib/han-cho-kho.js chayRieng); khoảng hở giữa hai bước chỉ để sót nội dung trong bảng con
 *   của một khung đã khoá (không ai mở lại được), không bao giờ xoá nhầm hồ sơ đang dùng.
 *
 * Tệp trên kho ảnh Cloudinary (nếu có) KHÔNG xoá ở đây — như trước bản vá (CASCADE cũng chỉ xoá
 * dòng). Xoá trên kho cần gọi mạng, kiểm mã ảnh, kiểm ảnh còn nơi khác dùng (lib/tep-sau-xoa-
 * danh-tinh.js); ghi ở docs/NO-KY-THUAT.md ND-151.
 */
import { xoaMaLanGuiCuaDon } from './lan-gui.js';
import { laLoiKhoTamNgung } from './han-cho-kho.js';

/** Bảng con chứa nội dung người dân gửi / danh tính — xoá khi xoá vĩnh viễn.
 *  trich_chu_tep trước submission_images (chữ trích là bản sao nội dung tệp).
 *  Câu SQL viết sẵn từng bảng (không ghép tên bảng vào chuỗi — bài quét G8). */
const XOA_BANG_CON = Object.freeze([
  {
    bang: 'report_messages',
    thuBang: 'SELECT 1 FROM report_messages LIMIT 0',
    motHoSo: 'DELETE FROM report_messages WHERE submission_id = ?',
    khung: 'DELETE FROM report_messages WHERE submission_id IN (SELECT id FROM submissions WHERE xoa_han_luc IS NOT NULL)',
  },
  {
    bang: 'bo_sung_thong_tin',
    thuBang: 'SELECT 1 FROM bo_sung_thong_tin LIMIT 0',
    motHoSo: 'DELETE FROM bo_sung_thong_tin WHERE submission_id = ?',
    khung: 'DELETE FROM bo_sung_thong_tin WHERE submission_id IN (SELECT id FROM submissions WHERE xoa_han_luc IS NOT NULL)',
  },
  {
    bang: 'trich_chu_tep',
    thuBang: 'SELECT 1 FROM trich_chu_tep LIMIT 0',
    motHoSo: 'DELETE FROM trich_chu_tep WHERE submission_id = ?',
    khung: 'DELETE FROM trich_chu_tep WHERE submission_id IN (SELECT id FROM submissions WHERE xoa_han_luc IS NOT NULL)',
  },
  {
    bang: 'submission_images',
    thuBang: 'SELECT 1 FROM submission_images LIMIT 0',
    motHoSo: 'DELETE FROM submission_images WHERE submission_id = ?',
    khung: 'DELETE FROM submission_images WHERE submission_id IN (SELECT id FROM submissions WHERE xoa_han_luc IS NOT NULL)',
  },
  {
    bang: 'tep_khong_nhan',
    thuBang: 'SELECT 1 FROM tep_khong_nhan LIMIT 0',
    motHoSo: 'DELETE FROM tep_khong_nhan WHERE submission_id = ?',
    khung: 'DELETE FROM tep_khong_nhan WHERE submission_id IN (SELECT id FROM submissions WHERE xoa_han_luc IS NOT NULL)',
  },
  {
    bang: 'dang_ky_thong_bao',
    thuBang: 'SELECT 1 FROM dang_ky_thong_bao LIMIT 0',
    motHoSo: 'DELETE FROM dang_ky_thong_bao WHERE submission_id = ?',
    khung: 'DELETE FROM dang_ky_thong_bao WHERE submission_id IN (SELECT id FROM submissions WHERE xoa_han_luc IS NOT NULL)',
  },
  {
    bang: 'khoa_mo_phong',
    thuBang: 'SELECT 1 FROM khoa_mo_phong LIMIT 0',
    motHoSo: 'DELETE FROM khoa_mo_phong WHERE submission_id = ?',
    khung: 'DELETE FROM khoa_mo_phong WHERE submission_id IN (SELECT id FROM submissions WHERE xoa_han_luc IS NOT NULL)',
  },
]);
export const BANG_CON_XOA = Object.freeze(XOA_BANG_CON.map((x) => x.bang));

export const LOI_THIEU_V44 = 'CSDL chưa chạy database/nang_cap_v44.sql — máy chủ chưa xoá vĩnh viễn được '
  + '(xoá theo cách cũ là mất cả ghi chú nội bộ). Tin vẫn nằm trong thùng rác. Chạy tệp đó rồi thử lại.';

let daCoCot = false;
/** Kho đã có cột xoa_han_luc (nang_cap_v44.sql) chưa. Chỉ nhớ khi CÓ — chạy v44 lúc máy đang chạy là dùng được ngay. */
export async function coCotXoaHan(pool) {
  if (daCoCot) return true;
  try {
    await pool.query('SELECT xoa_han_luc FROM submissions LIMIT 0');
    daCoCot = true;
  } catch (e) {
    /* Kho tạm ngưng (BUG-065) KHÔNG có nghĩa "chưa chạy v44" — ném (503). Lỗi khác coi như
       thiếu cột: không xoá vĩnh viễn (fail-safe), tin ở lại thùng rác. */
    if (laLoiKhoTamNgung(e)) throw e;
  }
  return daCoCot;
}

/* Bảng con nào đã có trong kho (bảng của tệp nâng cấp chưa chạy thì bỏ qua). Chỉ nhớ khi CÓ. */
const bangDaCo = new Set();
async function coBang(pool, x) {
  if (bangDaCo.has(x.bang)) return true;
  try {
    await pool.query(x.thuBang);
    bangDaCo.add(x.bang);
    return true;
  } catch (e) {
    /* Kho tạm ngưng không có nghĩa "chưa có bảng" (BUG-065) — ném. Lỗi khác: coi như chưa có bảng */
    if (laLoiKhoTamNgung(e)) throw e;
    return false;
  }
}

/** Xoá các dòng bảng con của MỘT hồ sơ (hoặc của mọi khung đã xoá, khi id = null). Lỗi khi xoá thì ném. */
async function xoaBangCon(pool, id) {
  for (const x of XOA_BANG_CON) {
    if (!(await coBang(pool, x))) continue;
    if (id == null) await pool.query(x.khung);
    else await pool.query(x.motHoSo, [id]);
  }
}

/**
 * Xoá vĩnh viễn nội dung + danh tính của hồ sơ `id` đang nằm trong thùng rác. Người gọi đã
 * kiểm quyền, kiểm coCotXoaHan và GHI NHẬT KÝ TRƯỚC (ADR-003).
 * @returns {Promise<boolean>} false = hồ sơ không còn trong thùng rác / đã xoá rồi (không làm gì)
 */
export async function xoaVinhVienGiuDauVet(pool, id) {
  const [r] = await pool.query(
    `UPDATE submissions
        SET original_content = '', ai_processed_content = NULL, ai_keywords = NULL, ai_confidence = NULL,
            content_hash = NULL,
            sender_name = NULL, sender_phone = NULL, sender_phone_hash = NULL, sender_email = NULL,
            ip_address = NULL, user_agent = NULL, device_id = NULL, chat_pin_hash = NULL,
            incident_lat = NULL, incident_lng = NULL,
            rejection_reason = NULL, resolution_note = NULL, flag_reason = NULL,
            identity_erased = 1, identity_erased_at = COALESCE(identity_erased_at, NOW()),
            xoa_han_luc = NOW()
      WHERE id = ? AND deleted_at IS NOT NULL AND xoa_han_luc IS NULL`,
    [id]
  );
  if (r.affectedRows === 0) return false;
  await xoaMaLanGuiCuaDon(pool, id);
  await xoaBangCon(pool, id);
  return true;
}

/** Dọn bảng con còn sót của các khung đã xoá (bước xoá bảng con từng hỏng giữa chừng) */
export async function donConCuaKhung(pool) {
  await xoaBangCon(pool, null);
}
