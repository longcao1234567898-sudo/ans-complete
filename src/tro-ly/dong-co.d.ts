/**
 * Kiểu cho dong-co.js — bộ máy nhận ra câu hỏi đang nói về chủ đề nào của tri
 * thức. Viết bằng JS thuần để kiểm thử phía máy chủ nhập thẳng được; tệp này
 * chỉ để phía TypeScript biết hình dạng.
 */
import type { TriThuc } from './tri-thuc.js';

export interface LienKet {
  nhan: string;
  duong: string;
}

export interface KetQuaTroLy {
  /** tra_loi: đủ chắc để trả lời · hoi_lai: đưa vài chủ đề gần nhất cho bấm · ngoai_pham_vi: không đoán */
  loai: 'tra_loi' | 'hoi_lai' | 'ngoai_pham_vi';
  chuDe: string | null;
  /** Markdown */
  noiDung: string;
  lienKet: LienKet[];
  /** Câu hỏi của các chủ đề nên bấm tiếp — gửi lại nguyên câu là ra đúng chủ đề đó */
  goiY: string[];
  diem: number;
  ngonNgu: 'vi' | 'en';
  /** Chỉ khi hoi_lai: mã các chủ đề ứng viên */
  ungVien?: string[];
}

export interface NguCanh {
  /** Chủ đề của câu trả lời trước — để hiểu câu nối tiếp ("thế còn mã PIN?") */
  chuDeTruoc?: string | null;
}

export interface DiemChuDe {
  id: string;
  diem: number;
  cum: number;
  mau: number;
}

export interface TroLy {
  hoi(cauHoi: string, nguCanh?: NguCanh): KetQuaTroLy;
  /** Câu gợi ý lúc mới mở khung trò chuyện */
  goiYMoDau(en?: boolean): string[];
  soChuDe: number;
  /** Chỉ cho kiểm thử */
  _chamDiem(cauHoi: string, chuDeTruoc?: string | null): DiemChuDe[];
  /** Chỉ cho kiểm thử */
  _chuanHoaDayDu(cauHoi: string): string;
  /** Chỉ cho kiểm thử: câu hỏi đã qua bộ đọc */
  _doc(cauHoi: string): unknown;
  /** Chỉ cho kiểm thử và người sửa tri thức */
  _giaiThich(cauHoi: string, chuDeTruoc?: string | null): Array<DiemChuDe & { cumKhop: string[]; chuNgoai: string[] }>;
}

export function taoTroLy(triThuc: TriThuc): TroLy;
export function boDau(s: string): string;
export function chuanHoa(s: string): string;
export function laTiengAnh(cauGoc: string, cauChuanHoa: string): boolean;
export const NGUONG: { readonly traLoi: number; readonly hoiLai: number; readonly sat: number };
