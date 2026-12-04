/**
 * DANH BẠ CẢNH SÁT KHU VỰC TỪNG KHU PHỐ (P151)
 * ============================================================================
 *
 * VÌ SAO: bà con cần biết ai là cảnh sát khu vực (CSKV) phụ trách khu phố mình và gọi
 * số nào — việc ở khu phố (mâu thuẫn hàng xóm, tạm trú, nghi vấn) gọi CSKV nhanh hơn
 * đi vòng qua trực ban. Người vận hành chọn thêm mục này ở P150.
 *
 * RỦI RO giống số trực ban (P150, ADR-011): bà con tin số này là của công an. Tài khoản
 * lãnh đạo bị chiếm đổi số CSKV sang số lừa đảo thì bà con gọi, kể việc, kể cả danh
 * tính vào đó. Nên:
 *   · Chỉ lãnh đạo sửa; mỗi lần đổi một khu phố ghi nhật ký cũ -> mới TRƯỚC khi lưu
 *     (routes/admin/canh-sat-khu-vuc.js).
 *   · Allow-list ở đây (luật 5): họ tên chỉ chữ (ít nhất hai tiếng), cấp bậc trong
 *     danh sách cố định, số điện thoại Việt Nam (cùng hàm kiểm với số trực ban).
 *     Không ô nào nhận đường dẫn hay ký hiệu Markdown — chatbox đọc danh bạ này.
 *   · Danh bạ KHÔNG nối với tài khoản cán bộ: trang công khai không thành đường dò ra
 *     tài khoản đăng nhập của ai.
 *
 * Đọc ra cũng kiểm lại: dòng sửa tay trong CSDL sai dạng không hiện cho người dân.
 */
import { kiemSoDienThoai } from './thong-tin-don-vi.js';
import { taoNhoTam } from './nho-tam.js';

/** Cấp bậc sĩ quan — CSKV cấp phường thường từ Thiếu úy đến Trung tá; để rộng tới Đại tá */
export const CAP_BAC = Object.freeze(['Thiếu úy', 'Trung úy', 'Thượng úy', 'Đại úy', 'Thiếu tá', 'Trung tá', 'Thượng tá', 'Đại tá']);

/* Một tiếng trong họ tên: chữ (cả dấu); cho phép ' và - bên trong cho tên đồng bào
   (vd K'Lơi). Không số, không dấu câu khác — không thành số điện thoại, đường dẫn hay
   Markdown được. */
const TIENG = /^[\p{L}\p{M}][\p{L}\p{M}'’-]*$/u;

export function kiemHoTen(v) {
  const loi = { ok: false, loi: 'Họ và tên đầy đủ, chỉ chữ (vd Nguyễn Văn An).' };
  if (typeof v !== 'string') return loi;
  const s = v.normalize('NFC').replace(/\s+/g, ' ').trim();
  const tieng = s.split(' ');
  if (s.length < 4 || s.length > 60 || tieng.length < 2 || !tieng.every((t) => TIENG.test(t))) return loi;
  return { ok: true, giaTri: s };
}

export function kiemCapBac(v) {
  /* "uý" (kiểu bỏ dấu cũ) và "úy" là một — trang dùng ô chọn, nhưng API nhận cả hai */
  const s = typeof v === 'string' ? v.normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase().replace(/uý/g, 'úy') : '';
  const dung = CAP_BAC.find((c) => c.toLowerCase() === s);
  return dung ? { ok: true, giaTri: dung } : { ok: false, loi: `Cấp bậc là một trong: ${CAP_BAC.join(', ')}.` };
}

const O_CANH_SAT = Object.freeze(['hoTen', 'capBac', 'soDienThoai']);

/**
 * Kiểm cả ba ô. Trả { ok: true, giaTri: { hoTen, capBac, soDienThoai } } hoặc
 * { ok: false, loi: { tenO: câu báo } }.
 */
export function kiemCanhSat(vao) {
  const loi = {};
  const giaTri = {};
  const kiem = { hoTen: kiemHoTen, capBac: kiemCapBac, soDienThoai: (v) => (typeof v === 'string' ? kiemSoDienThoai(v) : { ok: false, loi: 'Số điện thoại phải là chữ.' }) };
  for (const o of O_CANH_SAT) {
    const kq = kiem[o](vao?.[o]);
    if (kq.ok) giaTri[o] = kq.giaTri;
    else loi[o] = kq.loi;
  }
  return Object.keys(loi).length ? { ok: false, loi } : { ok: true, giaTri };
}
export const laOCanhSat = (ten) => O_CANH_SAT.includes(ten);

/* Chỉ lỗi thiếu ĐÚNG bảng này — thiếu bảng khác (nhật ký, wards) là lỗi khác */
export const thieuBangCanhSat = (e) => (e?.code === 'ER_NO_SUCH_TABLE' || e?.errno === 1146
  || /no such table|doesn't exist/i.test(String(e?.message || ''))) && /canh_sat_khu_vuc/i.test(String(e?.message || ''));

/**
 * Cả danh sách khu phố kèm CSKV (null = chưa nhập hoặc dòng trong CSDL sai dạng).
 * Trả { coBang, khuPho: [{ wardId, ten, cskv, suaLuc, suaBoi, saiDang }] }.
 * Lỗi CSDL khác (mất kết nối) thì ném — nơi gọi quyết.
 */
export async function docDanhBa(pool) {
  try {
    const [rows] = await pool.query(
      `SELECT w.id AS ward_id, w.name AS ten, c.ho_ten, c.cap_bac, c.so_dien_thoai, c.sua_luc,
              s.full_name AS ten_nguoi_sua
         FROM wards w
         LEFT JOIN canh_sat_khu_vuc c ON c.ward_id = w.id
         LEFT JOIN staff s ON s.id = c.sua_boi
        ORDER BY w.display_order, w.name`
    );
    return {
      coBang: true,
      khuPho: rows.map((r) => {
        const coDong = r.ho_ten != null;
        const kq = coDong ? kiemCanhSat({ hoTen: r.ho_ten, capBac: r.cap_bac, soDienThoai: r.so_dien_thoai }) : null;
        return {
          wardId: Number(r.ward_id),
          ten: String(r.ten),
          cskv: kq?.ok ? kq.giaTri : null,
          suaLuc: coDong ? (r.sua_luc ?? null) : null,
          suaBoi: coDong ? (r.ten_nguoi_sua ?? null) : null,
          saiDang: coDong && !kq.ok,
        };
      }),
    };
  } catch (e) {
    if (!thieuBangCanhSat(e)) throw e;
    const [rows] = await pool.query('SELECT id, name FROM wards ORDER BY display_order, name');
    return {
      coBang: false,
      khuPho: rows.map((r) => ({ wardId: Number(r.id), ten: String(r.name), cskv: null, suaLuc: null, suaBoi: null, saiDang: false })),
    };
  }
}

/* Trang công khai: nhớ 60 giây, các yêu cầu đến cùng lúc chờ chung một lần đọc (P145). */
const nhoTam = taoNhoTam({ hanMs: 60_000 });
let banCuoi = [];

/**
 * Danh bạ cho trang người dân: chỉ khu phố đã có CSKV hợp lệ, không id, không ai sửa.
 * Chưa có bảng -> []. Lỗi CSDL tạm -> bản đọc được gần nhất.
 */
export async function danhBaCongKhai(pool) {
  try {
    banCuoi = await nhoTam.lay('ds', async () => {
      const { khuPho } = await docDanhBa(pool);
      return khuPho.filter((k) => k.cskv).map((k) => ({
        khuPho: k.ten, hoTen: k.cskv.hoTen, capBac: k.cskv.capBac, soDienThoai: k.cskv.soDienThoai,
      }));
    });
  } catch (e) {
    console.error('🔴 Không đọc được danh bạ cảnh sát khu vực — giữ bản đang có:', e.message);
  }
  return banCuoi.map((d) => ({ ...d }));
}

/** Nơi gọi đã kiểm và đã ghi nhật ký. Lưu xong bỏ bản nhớ để tiến trình này thấy ngay. */
export async function luuCanhSat(pool, wardId, cskv, staffId) {
  await pool.query(
    `INSERT INTO canh_sat_khu_vuc (ward_id, ho_ten, cap_bac, so_dien_thoai, sua_boi, sua_luc) VALUES (?, ?, ?, ?, ?, NOW())
     ON DUPLICATE KEY UPDATE ho_ten = VALUES(ho_ten), cap_bac = VALUES(cap_bac), so_dien_thoai = VALUES(so_dien_thoai),
                             sua_boi = VALUES(sua_boi), sua_luc = VALUES(sua_luc)`,
    [wardId, cskv.hoTen, cskv.capBac, cskv.soDienThoai, staffId ?? null]
  );
  nhoTam.xoa();
}

export async function xoaCanhSat(pool, wardId) {
  await pool.query('DELETE FROM canh_sat_khu_vuc WHERE ward_id = ?', [wardId]);
  nhoTam.xoa();
}

/* ---- Chỉ cho test ---------------------------------------------------------- */
export function _datLaiChoTest() { nhoTam.xoa(); banCuoi = []; }
/** Như hết hạn nhớ: lần đọc sau phải vào CSDL, còn bản đọc được gần nhất thì giữ */
export function _boNhoTamChoTest() { nhoTam.xoa(); }
