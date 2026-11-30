/**
 * CẤU HÌNH GỬI MÃ XÁC MINH SỐ DO LÃNH ĐẠO ĐỔI TRÊN TRANG CÁN BỘ (P136)
 * ============================================================================
 *
 * VÌ SAO: người vận hành muốn chỉ dùng MỘT kênh (Zalo hoặc SMS), đổi qua lại bằng
 * nút trên trang cán bộ, và tự sửa trần tổng số tin mỗi ngày — không phải sửa tệp
 * .env rồi khởi động lại máy chủ mỗi lần.
 *
 * HAI TẦNG, MÁY CHỦ LÀ TRẦN CỨNG:
 *   · Biến môi trường (người vận hành máy chủ đặt) là GIỚI HẠN: KENH_XAC_MINH_SDT =
 *     các kênh ĐƯỢC PHÉP (khoá nhà cung cấp nằm ở máy chủ); XAC_MINH_TRAN_NGAY =
 *     trần tối đa.
 *   · Lãnh đạo (trang cán bộ) chọn MỘT kênh trong số được phép và đặt trần trong
 *     0..trần máy chủ. Tài khoản cán bộ bị chiếm cũng không mở được kênh mới, không
 *     đốt quá trần máy chủ.
 *   Trần 0 = tạm dừng gửi mã.
 *
 * Lưu ở bảng cau_hinh (database/nang_cap_v42.sql) để HAI máy chủ (cán bộ ghi, công
 * khai gửi mã) cùng thấy. Máy chủ công khai đọc lại mỗi CHU_KY_MS; cùng tiến trình
 * (bản gộp) thì có hiệu lực ngay lúc lưu.
 *
 * KHÔNG ĐỌC ĐƯỢC (chưa chạy v42, mất kết nối CSDL): chạy theo biến môi trường như
 * trước P136 — đó là cấu hình người vận hành đã duyệt, không phải chế độ yếu hơn.
 * Giá trị hỏng trong CSDL (sửa tay) bị bỏ qua, không đoán.
 */
export const KHOA_KENH = 'xac_minh_sdt.kenh';
export const KHOA_TRAN = 'xac_minh_sdt.tran_ngay';
const CHU_KY_MS = 30_000;
const TEN_KENH = /^[a-z][a-z0-9_]{0,19}$/;

const thieuBang = (e) => e?.code === 'ER_NO_SUCH_TABLE' || e?.errno === 1146
  || /no such table|doesn't exist/i.test(String(e?.message || ''));

/* kenh: null = theo thứ tự máy chủ; tran: null = trần máy chủ; coBang: null = chưa đọc */
let nho = { kenh: null, tran: null, coBang: null };
let daBaoThieuBang = false;

/** Kênh "thu" trả mã ra màn hình — không bao giờ để trang cán bộ chọn */
export const kenhChonDuoc = (ten) => typeof ten === 'string' && TEN_KENH.test(ten) && ten !== 'thu';

function docDong(rows) {
  const m = new Map(rows.map((r) => [r.khoa, String(r.gia_tri)]));
  const k = m.get(KHOA_KENH);
  const t = m.get(KHOA_TRAN);
  return {
    kenh: kenhChonDuoc(k) ? k : null,
    tran: t !== undefined && /^\d{1,7}$/.test(t) ? Number(t) : null,
  };
}

export async function napLaiCauHinhGuiMa(pool) {
  try {
    const [rows] = await pool.query('SELECT khoa, gia_tri FROM cau_hinh WHERE khoa IN (?)', [[KHOA_KENH, KHOA_TRAN]]);
    nho = { ...docDong(rows), coBang: true };
  } catch (e) {
    if (thieuBang(e)) {
      nho = { kenh: null, tran: null, coBang: false };
      if (!daBaoThieuBang) {
        daBaoThieuBang = true;
        console.warn('🟠 Chưa có bảng cau_hinh (database/nang_cap_v42.sql) — gửi mã chạy theo biến môi trường, trang cán bộ chưa đổi được kênh / trần');
      }
      return;
    }
    /* Lỗi tạm (mất kết nối): giữ cấu hình đang có, lượt sau đọc lại */
    console.error('🔴 Không đọc được cấu hình gửi mã — giữ cấu hình đang có:', e.message);
  }
}

/** Kênh sẽ dùng: kênh lãnh đạo chọn nếu máy chủ còn cho phép; không thì danh sách máy chủ */
export function chonKenh(danhSachMayChu) {
  return nho.kenh && danhSachMayChu.includes(nho.kenh) ? [nho.kenh] : danhSachMayChu;
}

/** Trần có hiệu lực: không bao giờ vượt trần máy chủ */
export function tranHieuLuc(tranMayChu) {
  if (tranMayChu === null || tranMayChu === undefined) return tranMayChu;
  return nho.tran === null ? tranMayChu : Math.min(nho.tran, tranMayChu);
}

export const cauHinhDaLuu = () => ({ ...nho });

/** Lưu (một hoặc cả hai khoá) rồi áp ngay cho tiến trình này. Nơi gọi đã kiểm giá trị. */
export async function luuCauHinhGuiMa(pool, { kenh, tran }, staffId) {
  const ghi = [];
  if (kenh !== undefined) ghi.push([KHOA_KENH, kenh]);
  if (tran !== undefined) ghi.push([KHOA_TRAN, String(tran)]);
  for (const [khoa, giaTri] of ghi) {
    await pool.query(
      `INSERT INTO cau_hinh (khoa, gia_tri, sua_boi, sua_luc) VALUES (?, ?, ?, NOW())
       ON DUPLICATE KEY UPDATE gia_tri = VALUES(gia_tri), sua_boi = VALUES(sua_boi), sua_luc = VALUES(sua_luc)`,
      [khoa, giaTri, staffId ?? null]
    );
  }
  if (kenh !== undefined) nho.kenh = kenh;
  if (tran !== undefined) nho.tran = tran;
  nho.coBang = true;
}

/**
 * Gọi ở máy chủ GỬI MÃ (index.js gộp, may-chu-cong-khai.js): đọc ngay rồi đọc lại
 * mỗi 30 giây. Máy chủ cán bộ không gửi mã nên không cần — trang cán bộ đọc thẳng CSDL.
 */
export function batNapCauHinhGuiMa(pool, { chuKyMs = CHU_KY_MS } = {}) {
  const motLuot = () => napLaiCauHinhGuiMa(pool).catch(() => {});
  motLuot();
  const hen = setInterval(motLuot, chuKyMs);
  hen.unref?.();
  return { dung: () => clearInterval(hen) };
}

/* ---- Chỉ cho test ---------------------------------------------------------- */
export function _datLaiChoTest() { nho = { kenh: null, tran: null, coBang: null }; daBaoThieuBang = false; }
