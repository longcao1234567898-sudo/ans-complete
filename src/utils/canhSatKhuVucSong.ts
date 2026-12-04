/**
 * KIỂM LẠI DANH BẠ CẢNH SÁT KHU VỰC TRƯỚC KHI HIỆN CHO NGƯỜI DÂN (P151)
 * ============================================================================
 *
 * Máy chủ (GET /api/canh-sat-khu-vuc) đã kiểm bằng allow-list (server/src/lib/
 * canh-sat-khu-vuc.js — lớp chặn thật, luật 2). Ở đây kiểm lại cùng luật trước khi đưa số
 * vào liên kết tel: — để một lỗi phía máy chủ không thành số lạ hay chữ lạ trên trang công
 * an. Mục nào sai dạng: bỏ hẳn, không đoán, không sửa.
 *
 * Chỉ import tệp .ts cùng thư mục, không thư viện: test chạy thẳng tệp này bằng Node
 * (server/tests/canh-sat-khu-vuc-giao-dien.test.js, so từng mẫu với luật máy chủ).
 */
import { laSoDienThoai } from './donViSong.ts';

export interface CanhSatKhuVuc {
  khuPho: string;
  hoTen: string;
  capBac: string;
  soDienThoai: string;
}

/** Cùng danh sách với máy chủ (lib/canh-sat-khu-vuc.js — CAP_BAC; test so hai bên) */
export const CAP_BAC: readonly string[] = ['Thiếu úy', 'Trung úy', 'Thượng úy', 'Đại úy', 'Thiếu tá', 'Trung tá', 'Thượng tá', 'Đại tá'];

/* Trang tiếng Anh (người nước ngoài): cấp bậc dịch, họ tên giữ nguyên */
const CAP_BAC_EN: Readonly<Record<string, string>> = {
  'Thiếu úy': 'Second Lieutenant', 'Trung úy': 'First Lieutenant', 'Thượng úy': 'Senior Lieutenant', 'Đại úy': 'Captain',
  'Thiếu tá': 'Major', 'Trung tá': 'Lieutenant Colonel', 'Thượng tá': 'Senior Colonel', 'Đại tá': 'Colonel',
};
export const capBacTiengAnh = (cb: string): string => CAP_BAC_EN[cb] ?? cb;

/* Họ tên: như máy chủ — mỗi tiếng chỉ chữ (cả dấu), ' và - chỉ ở bên trong; ít nhất hai tiếng.
   Máy chủ đã gộp khoảng trắng, nên ở đây khoảng trắng thừa cũng là lạ. */
const TIENG = /^[\p{L}\p{M}][\p{L}\p{M}'’-]*$/u;
function laHoTen(v: string): boolean {
  const tieng = v.split(' ');
  return v.length >= 4 && v.length <= 60 && tieng.length >= 2 && tieng.every((t) => TIENG.test(t));
}
/* Tên khu phố lấy từ bảng địa bàn (người vận hành đặt bằng tệp SQL, không ai gõ ở trang này).
   Vẫn chỉ nhận chữ, số và dấu câu thường — không ký hiệu Markdown, thẻ hay xuống dòng. */
const laTenKhuPho = (v: string) => v.length >= 2 && v.length <= 100 && /^[\p{L}\p{M}0-9 ,.()'/&\-–—]+$/u.test(v);

/** Địa bàn phường có vài chục khu phố là cùng — máy chủ lỗi trả cả nghìn dòng cũng không vẽ hết */
const TOI_DA = 100;

/** Chỉ giữ mục đúng dạng, đúng bốn trường. Không phải mảng: danh bạ rỗng. */
export function locDanhBa(duLieu: unknown): CanhSatKhuVuc[] {
  if (!Array.isArray(duLieu)) return [];
  const kq: CanhSatKhuVuc[] = [];
  for (const m of duLieu.slice(0, TOI_DA)) {
    if (!m || typeof m !== 'object' || Array.isArray(m)) continue;
    const { khuPho, hoTen, capBac, soDienThoai } = m as Record<string, unknown>;
    if (typeof khuPho !== 'string' || typeof hoTen !== 'string' || typeof capBac !== 'string' || typeof soDienThoai !== 'string') continue;
    if (!laTenKhuPho(khuPho) || !laHoTen(hoTen) || !CAP_BAC.includes(capBac) || !laSoDienThoai(soDienThoai)) continue;
    kq.push({ khuPho, hoTen, capBac, soDienThoai });
  }
  return kq;
}

/** Số cho liên kết tel: — chỉ chữ số và dấu + (số đã qua locDanhBa) */
export const soGoi = (so: string): string => so.replace(/[^0-9+]/g, '');
