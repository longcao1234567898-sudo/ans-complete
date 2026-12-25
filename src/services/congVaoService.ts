/**
 * Đổi mã Turnstile lấy VÉ "không phải người máy" (server/src/lib/cong-vao.js).
 *
 * Dùng chung cho hai chỗ lấy vé: ô xác minh ở bước chọn nhóm của trang gửi ý
 * kiến (P90) và màn hình xác minh trước khi đăng nhập cán bộ. Máy chủ mới là nơi
 * kiểm vé — ở đây chỉ lấy rồi cất (luật 2).
 *
 * BUG-066: lúc máy chủ không tới được Cloudflare, ô của NGƯỜI DÂN có thêm đường thử
 * thách dự phòng (components/common/GiaiThuThachDuPhong.tsx). Lời giải đi dưới dạng
 * chuỗi "du-phong:<lời giải>:<thử thách>" — cùng đường với mã Turnstile, nên các nơi
 * đang chuyền mã (lấy vé, xác minh thêm, hàng chờ gửi) không phải đổi. Máy chủ tự dò
 * sự cố và tự quyết có nhận hay không; dạng chuỗi chỉ chọn cách kiểm.
 */
import { apiFetch, hasBackend } from './api';
import { captchaEnabled } from '../components/common/Turnstile';
import { luuVe } from '../utils/veVaoCua';

/** Có máy chủ VÀ có khoá Turnstile thì mới cần vé; thiếu một trong hai thì không chặn gì */
export const canVeVaoCua = hasBackend && captchaEnabled;

export const TIEN_TO_DU_PHONG = 'du-phong:';

export async function layVeMoi(captchaToken: string): Promise<void> {
  if (captchaToken.startsWith(TIEN_TO_DU_PHONG)) {
    const [loiGiai, thuThach] = captchaToken.slice(TIEN_TO_DU_PHONG.length).split(':');
    const kq = await apiFetch<{ ve: string; hetHanGio: number }>('/api/cong-vao/xac-minh-du-phong', {
      method: 'POST',
      body: JSON.stringify({ thuThach, loiGiai }),
    });
    luuVe(kq.ve, kq.hetHanGio);
    return;
  }
  const kq = await apiFetch<{ ve: string; hetHanGio: number }>('/api/cong-vao/xac-minh', {
    method: 'POST',
    body: JSON.stringify({ captchaToken }),
  });
  luuVe(kq.ve, kq.hetHanGio);
}

export interface ThuThachDuPhong { thuThach: string; doKho: number; hetHanGiay: number }

/** Xin thử thách dự phòng. Máy chủ thấy Cloudflare vẫn trả lời thì từ chối (409 KHONG_CAN_DU_PHONG) */
export function xinThuThachDuPhong(): Promise<ThuThachDuPhong> {
  return apiFetch<ThuThachDuPhong>('/api/cong-vao/thu-thach', { method: 'POST', body: '{}' });
}
