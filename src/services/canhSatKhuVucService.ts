/**
 * DANH BẠ CẢNH SÁT KHU VỰC ĐANG DÙNG (P151) — trang Giới thiệu; chatbox đọc ở P152
 *
 * Nạp GET /api/canh-sat-khu-vuc một lần mỗi lần mở trang, kiểm lại từng mục
 * (utils/canhSatKhuVucSong.ts). Không có máy chủ, mất mạng, máy chủ lỗi: danh bạ rỗng —
 * trang không hiện mục này. Bản build KHÔNG mang danh bạ gốc: số CSKV đổi theo người,
 * hiện một số cũ còn tệ hơn không hiện.
 *
 * Component dùng useDanhBaCanhSat() (tự vẽ lại khi có dữ liệu); hàm thường dùng
 * danhBaCanhSatHienTai().
 */
import { useSyncExternalStore } from 'react';
import { locDanhBa, type CanhSatKhuVuc } from '../utils/canhSatKhuVucSong';
import { apiFetch, hasBackend, hanCho } from './api';

let hienTai: readonly CanhSatKhuVuc[] = [];
const nguoiNghe = new Set<() => void>();
let dangNap: Promise<readonly CanhSatKhuVuc[]> | null = null;

/** Nạp một lần mỗi lần mở trang; gọi nhiều lần vẫn chỉ một yêu cầu. */
export function napDanhBaCanhSat(): Promise<readonly CanhSatKhuVuc[]> {
  if (!hasBackend) return Promise.resolve(hienTai);
  if (!dangNap) {
    dangNap = apiFetch<unknown>('/api/canh-sat-khu-vuc', { signal: hanCho(8000) })
      .then((duLieu) => {
        hienTai = locDanhBa(duLieu);
        nguoiNghe.forEach((bao) => bao());
        return hienTai;
      })
      .catch(() => hienTai);
  }
  return dangNap;
}

export const danhBaCanhSatHienTai = (): readonly CanhSatKhuVuc[] => hienTai;

function dangKy(bao: () => void) {
  nguoiNghe.add(bao);
  void napDanhBaCanhSat();
  return () => { nguoiNghe.delete(bao); };
}

export function useDanhBaCanhSat(): readonly CanhSatKhuVuc[] {
  return useSyncExternalStore(dangKy, danhBaCanhSatHienTai, danhBaCanhSatHienTai);
}
