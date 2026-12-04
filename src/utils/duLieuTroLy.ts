/**
 * DỮ LIỆU CÔNG KHAI CHO CHATBOX (P152) — kiểm dạng từng nguồn, dựng dữ liệu lúc hỏi
 * ============================================================================
 *
 * Chatbox đọc đúng những gì các trang công khai đang hiện: dự báo mưa, đường ngập, điểm
 * đen (trang Điểm đen), tổng số tin từng khu phố (trang Bản đồ), tin tức, bốn con số
 * trang chủ, danh bạ cảnh sát khu vực (trang Giới thiệu). Không có nguồn nào mới.
 *
 * Kiểm theo allow-list: mỗi nguồn chỉ giữ đúng ô chatbox đọc; mục sai dạng bị bỏ hẳn,
 * không đoán, không sửa. Chữ có ký tự điều khiển, ký tự vô hình, ký tự đổi chiều chữ
 * cũng bỏ cả mục — đổi chiều chữ làm tên tuyến đường hiện thành chữ khác hẳn.
 *
 * KHÔNG phải lớp bảo vệ (luật 2): máy chủ kiểm thật khi cán bộ nhập. Ở đây để một lỗi
 * phía máy chủ không thành chữ lạ trong câu trả lời của chatbox công an. Lớp cuối là
 * tri thức (src/tro-ly/tri-thuc.js): mọi chữ dữ liệu đều được thoát Markdown khi ghép.
 *
 * Chỉ import tệp .ts cùng thư mục, không thư viện: test chạy thẳng tệp này bằng Node
 * (server/tests/tro-ly-du-lieu-giao-dien.test.js).
 */
import { chuanDuBao, gioCapNhat, khoangGio, type DuBaoMua } from './duBaoMua.ts';
import { capBacTiengAnh, locDanhBa, type CanhSatKhuVuc } from './canhSatKhuVucSong.ts';
import type { DuLieuTroLy } from '../tro-ly/tri-thuc.js';

/**
 * Nguồn nạp quá chừng này mà chưa làm mới được (mất mạng giữa chừng): bỏ. Thà trả lời
 * chung chung còn hơn đọc "đang ngập" của mấy tiếng trước như chuyện đang xảy ra.
 */
export const HAN_DU_LIEU_MS = 30 * 60_000;
/* Máy chủ giữ dự báo cũ khi Open-Meteo lỗi (cờ `cu`). Cũ quá nửa ngày thì "24 giờ tới"
   đã là chuyện khác hẳn — không đọc nữa, kể cả khi vừa nạp từ máy chủ. */
const HAN_DU_BAO_MS = 12 * 3600_000;

const TOI_DA_DIEM = 50;
const TOI_DA_KHU = 100;
const TOI_DA_TIN = 20;

export interface DiemDenLoc {
  ten: string;
  diaBan: string | null;
  loai: 'tai_nan' | 'ngap';
  dangNgap: boolean;
  /** Giờ cán bộ xác nhận đang ngập — chỉ khi đang ngập */
  ngapLuc: string | null;
  soVu: number;
  soTuVong: number;
  soBiThuong: number;
  kyThongKe: string | null;
}

export interface BanDoLoc {
  ngay: number;
  /** tong null: khu chưa đủ dữ liệu hoặc chưa có tin — chatbox không đọc số nào */
  diaBan: { ten: string; tong: number | null }[];
}

export type LoaiTin = 'an_ninh' | 'canh_giac' | 'thu_tuc' | 'van_ban';
export interface TinLoc { tieuDe: string; luc: string; loai: LoaiTin }

export interface ThongKeLoc { tongYKien: number; yKienDaXuLy: number; luotTruyCap: number; ngayHoatDong: number }

/* -------------------------------------------------------------------------- */

type DoiTuong = Record<string, unknown>;
const laDoiTuong = (x: unknown): x is DoiTuong => Boolean(x) && typeof x === 'object' && !Array.isArray(x);
const laSoNguyen = (x: unknown): x is number => Number.isSafeInteger(x) && (x as number) >= 0;
const laGio = (x: unknown): x is string => typeof x === 'string' && x.length <= 40 && !Number.isNaN(Date.parse(x));

/* Ký tự điều khiển (trừ xuống dòng, tab — gộp thành dấu cách), ký tự vô hình, ký tự đổi
   chiều chữ, chữ "trống" của bảng chữ Hangul, ký tự thẻ ẩn */
// eslint-disable-next-line no-control-regex
const KY_TU_LA = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F­؜ᅟᅠ᠎​-‏‪-‮⁠-⁯ㅤ﻿ﾠ￹-￻\u{E0000}-\u{E007F}]/u;

/** Chữ một dòng, có nội dung, không quá `toiDa` ký tự; không thì null */
function chuSach(v: unknown, toiDa: number): string | null {
  if (typeof v !== 'string' || KY_TU_LA.test(v)) return null;
  const s = v.replace(/\s+/g, ' ').trim();
  return s && s.length <= toiDa ? s : null;
}

/** Ô chữ không bắt buộc: vắng/null -> null; có mà sai dạng -> undefined (bỏ cả mục) */
function chuTuyChon(v: unknown, toiDa: number): string | null | undefined {
  if (v === null || v === undefined) return null;
  return chuSach(v, toiDa) ?? undefined;
}

/* --------------------------------- Từng nguồn -------------------------------- */

/** GET /api/diem-den/du-bao-mua — qua đúng bộ kiểm trang Điểm đen đang dùng; chỉ nhận khi có dữ liệu */
export function locDuBao(x: unknown): DuBaoMua | null {
  const d = chuanDuBao(x);
  return d.trangThai === 'co_du_lieu' ? d : null;
}

/** GET /api/diem-den — điểm tai nạn và tuyến hay ngập (máy chủ xếp tuyến đang ngập lên đầu) */
export function locDiemDen(x: unknown): DiemDenLoc[] | null {
  if (!Array.isArray(x)) return null;
  const kq: DiemDenLoc[] = [];
  for (const m of x) {
    if (kq.length >= TOI_DA_DIEM) break;
    if (!laDoiTuong(m)) continue;
    const ten = chuSach(m.ten, 200);
    const diaBan = chuTuyChon(m.diaBan, 100);
    const kyThongKe = chuTuyChon(m.kyThongKe, 100);
    /* Máy chủ chưa nâng cấp CSDL (thiếu cột loai) — trang Điểm đen cũng coi là điểm tai nạn */
    const loai = m.loai === undefined || m.loai === 'tai_nan' ? 'tai_nan' : m.loai === 'ngap' ? 'ngap' : null;
    const dangNgap = m.dangNgap === undefined ? false : m.dangNgap;
    if (!ten || diaBan === undefined || kyThongKe === undefined) continue;
    if (!loai || typeof dangNgap !== 'boolean') continue;
    if (!laSoNguyen(m.soVu) || !laSoNguyen(m.soTuVong) || !laSoNguyen(m.soBiThuong)) continue;
    kq.push({
      ten, diaBan, loai, dangNgap,
      ngapLuc: dangNgap && laGio(m.ngapLuc) ? m.ngapLuc : null,
      soVu: m.soVu, soTuVong: m.soTuVong, soBiThuong: m.soBiThuong, kyThongKe,
    });
  }
  return kq;
}

/**
 * GET /api/ban-do?ngay=30 — chỉ giữ tên khu phố và tổng số tin đã công bố (lớn hơn 0).
 * Không giữ ngưỡng che số, số theo nhóm việc, toạ độ. Khu chưa đủ dữ liệu và khu 0 tin
 * cùng thành "không có số": chatbox nói "chưa đủ dữ liệu" cho cả hai, không đọc số nhỏ.
 */
export function locBanDo(x: unknown): BanDoLoc | null {
  if (!laDoiTuong(x) || !Array.isArray(x.diaBan)) return null;
  if (!Number.isSafeInteger(x.ngay) || (x.ngay as number) < 1 || (x.ngay as number) > 365) return null;
  const diaBan: BanDoLoc['diaBan'] = [];
  for (const d of x.diaBan) {
    if (diaBan.length >= TOI_DA_KHU) break;
    if (!laDoiTuong(d)) continue;
    const ten = chuSach(d.ten, 100);
    if (!ten) continue;
    if (d.duLieuIt !== undefined && typeof d.duLieuIt !== 'boolean') continue;
    if (d.tong !== null && d.tong !== undefined && !laSoNguyen(d.tong)) continue;
    diaBan.push({ ten, tong: d.duLieuIt === true || !d.tong ? null : (d.tong as number) });
  }
  return { ngay: x.ngay as number, diaBan };
}

const LOAI_TIN: readonly LoaiTin[] = ['an_ninh', 'canh_giac', 'thu_tuc', 'van_ban'];

/**
 * GET /api/news?limit=10 — tiêu đề, ngày, loại; mới nhất trước. Không giữ đường dẫn nguồn,
 * tóm tắt, ảnh: chatbox chỉ chỉ sang trang Tin tức, không đưa đường dẫn ra ngoài.
 */
export function locTinTuc(x: unknown): TinLoc[] | null {
  if (!Array.isArray(x)) return null;
  const kq: TinLoc[] = [];
  for (const t of x.slice(0, 100)) {
    if (!laDoiTuong(t)) continue;
    const tieuDe = chuSach(t.title, 300);
    if (!tieuDe || !laGio(t.publishedAt) || !LOAI_TIN.includes(t.tag as LoaiTin)) continue;
    kq.push({ tieuDe, luc: new Date(t.publishedAt).toISOString(), loai: t.tag as LoaiTin });
  }
  return kq.sort((a, b) => Date.parse(b.luc) - Date.parse(a.luc)).slice(0, TOI_DA_TIN);
}

/** GET /api/thong-ke — bốn con số trang chủ hiện; thiếu hay sai một số thì bỏ cả khối */
export function locThongKe(x: unknown): ThongKeLoc | null {
  if (!laDoiTuong(x)) return null;
  const { tongYKien, yKienDaXuLy, luotTruyCap, ngayHoatDong } = x;
  if (![tongYKien, yKienDaXuLy, luotTruyCap, ngayHoatDong].every(laSoNguyen)) return null;
  return { tongYKien, yKienDaXuLy, luotTruyCap, ngayHoatDong } as ThongKeLoc;
}

/* ------------------------------ Dựng lúc hỏi ------------------------------ */

/** Một nguồn đã nạp: giá trị đã lọc và lúc nạp (mili giây) */
export interface NguonDaNap<T> { gt: T | null; luc: number }

export interface NguonTroLy {
  duBao?: NguonDaNap<DuBaoMua>;
  diemDen?: NguonDaNap<DiemDenLoc[]>;
  banDo?: NguonDaNap<BanDoLoc>;
  tinTuc?: NguonDaNap<TinLoc[]>;
  thongKe?: NguonDaNap<ThongKeLoc>;
  /** Danh bạ đã qua locDanhBa ở service của trang Giới thiệu */
  canhSat?: readonly CanhSatKhuVuc[];
}

const ngayVN = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric' });

/**
 * Dữ liệu cho tri thức, dựng ngay lúc hỏi: giờ viết theo giờ Việt Nam bằng đúng hàm trang
 * Điểm đen đang dùng ("10:20 hôm nay"), nên "hôm nay" luôn là hôm nay của lúc hỏi. Nguồn
 * vắng hoặc quá cũ thì không có mục đó — tri thức trả lời như khi không có dữ liệu.
 */
export function xayDuLieuTroLy(nguon: NguonTroLy, bayGio: Date = new Date()): DuLieuTroLy {
  const moi = <T>(n: NguonDaNap<T> | undefined): T | null =>
    (n && n.gt !== null && n.gt !== undefined && bayGio.getTime() - n.luc <= HAN_DU_LIEU_MS ? n.gt : null);
  const kq: DuLieuTroLy = {};

  const duBao = moi(nguon.duBao);
  if (duBao?.trangThai === 'co_du_lieu' && duBao.muc !== undefined && duBao.capNhatLuc
    && bayGio.getTime() - Date.parse(duBao.capNhatLuc) <= HAN_DU_BAO_MS) {
    kq.duBao = {
      muc: duBao.muc,
      cu: duBao.cu === true,
      capNhat: gioCapNhat(duBao.capNhatLuc, bayGio),
      dinhMua: duBao.dinhMua ? khoangGio(duBao.dinhMua.tu, duBao.dinhMua.den, bayGio) : null,
      duongNguyCo: (duBao.duongNguyCo ?? []).flatMap((d) => {
        const ten = chuSach(d.ten, 200);
        return ten ? [{ ten, khung: d.khung ? khoangGio(d.khung.tu, d.khung.den, bayGio) : null }] : [];
      }),
    };
  }

  const diem = moi(nguon.diemDen);
  if (diem) {
    kq.duongNgap = diem.filter((d) => d.loai === 'ngap').map((d) => ({
      ten: d.ten, diaBan: d.diaBan, dangNgap: d.dangNgap, tuLuc: d.dangNgap && d.ngapLuc ? gioCapNhat(d.ngapLuc, bayGio) : null,
    }));
    kq.diemDen = diem.filter((d) => d.loai === 'tai_nan').map((d) => ({
      ten: d.ten, diaBan: d.diaBan, soVu: d.soVu, soTuVong: d.soTuVong, soBiThuong: d.soBiThuong, kyThongKe: d.kyThongKe,
    }));
  }

  const banDo = moi(nguon.banDo);
  if (banDo) kq.banDo = { ngay: banDo.ngay, diaBan: banDo.diaBan.map((d) => ({ ten: d.ten, tong: d.tong })) };

  const tin = moi(nguon.tinTuc);
  if (tin) kq.tinTuc = tin.map((t) => ({ tieuDe: t.tieuDe, ngay: ngayVN.format(new Date(t.luc)), loai: t.loai }));

  const thongKe = moi(nguon.thongKe);
  if (thongKe) kq.thongKe = { ...thongKe };

  if (nguon.canhSat) {
    kq.canhSat = locDanhBa(nguon.canhSat).map((c) => ({ ...c, capBacEn: capBacTiengAnh(c.capBac) }));
  }
  return kq;
}
