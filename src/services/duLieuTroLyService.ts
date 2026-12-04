/**
 * NẠP DỮ LIỆU CÔNG KHAI CHO CHATBOX (P152)
 * ============================================================================
 *
 * Chatbox chạy trên trình duyệt (ADR-010): câu hỏi của bà con KHÔNG rời máy — bà con hay
 * gõ vào ô trò chuyện đúng những gì sắp tố giác. Để trả lời "hôm nay có mưa không",
 * "khu phố tôi ai là cảnh sát khu vực", chatbox đọc dữ liệu công khai các trang đang hiện:
 *
 *   · Nạp TRƯỚC, đủ mọi nguồn, khi bà con mở khung trò chuyện — không nạp theo câu hỏi.
 *     Nạp theo câu hỏi thì máy chủ nhìn thứ tự yêu cầu là đoán được bà con đang hỏi gì.
 *   · Bảng nguồn CỐ ĐỊNH, chỉ GET: đường dẫn viết sẵn, không ghép từ thứ gì, không gửi gì
 *     lên. Service này không biết câu hỏi.
 *   · Mỗi nguồn có hạn chờ, hỏng nguồn nào bỏ nguồn đó — không kéo nguồn khác, không làm
 *     chatbox kẹt. Không có máy chủ (chạy ngoại tuyến): không nạp gì, chatbox trả lời như
 *     trước P152.
 *   · Làm mới nhiều nhất mỗi 5 phút (máy chủ cũng chỉ làm mới dự báo, bản đồ theo nhịp
 *     riêng); nguồn hỏng thì thử lại sau 30 giây. Dữ liệu quá 30 phút chưa làm mới được
 *     thì tự bỏ (utils/duLieuTroLy.ts — HAN_DU_LIEU_MS).
 *
 * Danh bạ cảnh sát khu vực dùng chung service của trang Giới thiệu (P151): một yêu cầu
 * mỗi lần mở trang, cùng bộ kiểm.
 */
import type { DuLieuTroLy } from '../tro-ly/tri-thuc.js';
import {
  locBanDo, locDiemDen, locDuBao, locThongKe, locTinTuc, xayDuLieuTroLy, HAN_DU_LIEU_MS, type NguonTroLy,
} from '../utils/duLieuTroLy';
import { danhBaCanhSatHienTai, napDanhBaCanhSat } from './canhSatKhuVucService';
import { apiFetch, dangMatMang, hanCho, hasBackend } from './api';

type TenNguon = 'duBao' | 'diemDen' | 'banDo' | 'tinTuc' | 'thongKe';

/* Bảng nguồn cố định — thêm nguồn là thêm một dòng ở đây (test tro-ly-du-lieu-giao-dien
   canh đúng danh sách này) */
const NGUON: ReadonlyArray<readonly [string, (x: unknown) => unknown, TenNguon]> = [
  ['/api/diem-den/du-bao-mua', locDuBao, 'duBao'],
  ['/api/diem-den', locDiemDen, 'diemDen'],
  ['/api/ban-do?ngay=30', locBanDo, 'banDo'],
  ['/api/news?limit=10', locTinTuc, 'tinTuc'],
  ['/api/thong-ke', locThongKe, 'thongKe'],
];

const LAM_MOI_MS = 5 * 60_000;
const THU_LAI_MS = 30_000;

const daNap: { [K in TenNguon]?: { gt: unknown; luc: number } } = {};
const lanGoi: Partial<Record<TenNguon, { luc: number; hong: boolean }>> = {};
let dangNap: Promise<void> | null = null;

/** Còn nguồn nào dùng được (đã nạp, chưa quá hạn) — có thì lượt hỏi không phải chờ */
const coDuLieu = () => Object.values(daNap).some((n) => n && n.gt !== null && Date.now() - n.luc <= HAN_DU_LIEU_MS);

function napMotNguon(duong: string, loc: (x: unknown) => unknown, ten: TenNguon): Promise<void> {
  lanGoi[ten] = { luc: Date.now(), hong: false };
  return apiFetch<unknown>(duong, { signal: hanCho(8000) })
    .then((duLieu) => { daNap[ten] = { gt: loc(duLieu), luc: Date.now() }; })
    .catch(() => { lanGoi[ten] = { luc: Date.now(), hong: true }; });   // giữ bản cũ (nếu có) tới khi quá hạn
}

/**
 * Nạp / làm mới những nguồn tới hạn. Chưa có dữ liệu nào: trả lời hứa chờ lượt nạp này
 * (lần hỏi đầu chờ, có hạn — xem aiService). Đã có: làm mới ngầm, trả về ngay.
 */
export function napDuLieuTroLy(): Promise<void> {
  if (!hasBackend || dangMatMang()) return Promise.resolve();
  if (!dangNap) {
    const bayGio = Date.now();
    const toiHan = NGUON.filter(([, , ten]) => {
      const lan = lanGoi[ten];
      return !lan || bayGio - lan.luc >= (lan.hong ? THU_LAI_MS : LAM_MOI_MS);
    });
    if (toiHan.length > 0) {
      dangNap = Promise.all([...toiHan.map(([duong, loc, ten]) => napMotNguon(duong, loc, ten)), napDanhBaCanhSat().catch(() => undefined)])
        .then(() => undefined)
        .finally(() => { dangNap = null; });
    }
  }
  return dangNap && !coDuLieu() ? dangNap : Promise.resolve();
}

/** Dữ liệu cho tri thức, dựng lúc hỏi (giờ "hôm nay" tính theo lúc hỏi). Không nhận câu hỏi. */
export function layDuLieuTroLy(): DuLieuTroLy {
  /* Mỗi nguồn đã qua đúng hàm lọc của nó trong bảng NGUON */
  return xayDuLieuTroLy({ ...(daNap as Omit<NguonTroLy, 'canhSat'>), canhSat: danhBaCanhSatHienTai() });
}
