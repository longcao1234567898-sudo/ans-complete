/**
 * THÔNG TIN ĐƠN VỊ ĐANG DÙNG — một nguồn cho mọi chỗ hiện số trực ban, email, địa chỉ,
 * Facebook, nhóm Zalo, web Công an Thành phố, giờ làm việc (P150).
 *
 * Bắt đầu bằng thông tin gốc của bản build (UNIT), nạp GET /api/don-vi một lần mỗi lần
 * mở trang rồi gộp các ô lãnh đạo đã sửa (utils/donViSong.ts). Không có máy chủ, mất
 * mạng, máy chủ lỗi: giữ thông tin gốc — trang không bao giờ mất số trực ban.
 *
 * Component dùng useDonVi() (tự vẽ lại khi có dữ liệu mới); hàm thường (vẽ phiếu, câu
 * báo lỗi, chatbox) dùng donViHienTai().
 * ⚠️ Đừng đọc thẳng UNIT.hotline / UNIT.email / ... ở chỗ khác: sửa số trên trang cán bộ
 * mà chỗ đó còn số cũ là "bấm một đằng gọi một nẻo" (test thong-tin-don-vi-giao-dien canh).
 */
import { useSyncExternalStore } from 'react';
import { UNIT } from '../utils/constants';
import { hopNhatDonVi, type DonViSong } from '../utils/donViSong';
import { apiFetch, hasBackend, hanCho } from './api';

export type DonViHienTai = DonViSong<typeof UNIT>;

let hienTai: DonViHienTai = hopNhatDonVi(UNIT, null);
const nguoiNghe = new Set<() => void>();
let dangNap: Promise<DonViHienTai> | null = null;

/** Nạp một lần mỗi lần mở trang; gọi nhiều lần vẫn chỉ một yêu cầu. */
export function napDonVi(): Promise<DonViHienTai> {
  if (!hasBackend) return Promise.resolve(hienTai);
  if (!dangNap) {
    dangNap = apiFetch<unknown>('/api/don-vi', { signal: hanCho(8000) })
      .then((duLieu) => {
        hienTai = hopNhatDonVi(UNIT, duLieu);
        nguoiNghe.forEach((bao) => bao());
        return hienTai;
      })
      .catch(() => hienTai);
  }
  return dangNap;
}

export const donViHienTai = (): DonViHienTai => hienTai;

function dangKy(bao: () => void) {
  nguoiNghe.add(bao);
  void napDonVi();
  return () => { nguoiNghe.delete(bao); };
}

export function useDonVi(): DonViHienTai {
  return useSyncExternalStore(dangKy, donViHienTai, donViHienTai);
}
