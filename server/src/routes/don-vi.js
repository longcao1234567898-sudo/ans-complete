/**
 * THÔNG TIN LIÊN HỆ CỦA ĐƠN VỊ — CÔNG KHAI (P150)
 *   GET /api/don-vi -> chỉ các ô lãnh đạo đã đặt và còn hợp lệ, vd { trucBan, facebook }
 *
 * Giao diện gộp lên thông tin gốc của bản build (src/utils/donViSong.ts): ô nào không có
 * ở đây thì dùng thông tin gốc. Đọc từ bộ nhớ (lib/thong-tin-don-vi.js nạp lại mỗi 30
 * giây) — không chạm CSDL mỗi lượt xem. Không trả ai sửa, lúc nào.
 * Lỗi gì cũng không làm trang người dân mất số trực ban: tệ nhất là trả {} và giao diện
 * dùng thông tin gốc.
 */
import { Router } from 'express';
import { pool } from '../db.js';
import { damBaoDaNap, thongTinCongKhai } from '../lib/thong-tin-don-vi.js';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    await damBaoDaNap(pool);
  } catch { /* giữ bản đang có */ }
  res.set('Cache-Control', 'public, max-age=60');
  res.json(thongTinCongKhai());
});

export default router;
