/**
 * DANH BẠ CẢNH SÁT KHU VỰC — CÔNG KHAI (P151)
 *   GET /api/canh-sat-khu-vuc -> [{ khuPho, hoTen, capBac, soDienThoai }], theo thứ tự khu phố
 *
 * Chỉ khu phố lãnh đạo đã nhập và còn hợp lệ (lib/canh-sat-khu-vuc.js kiểm lại khi đọc).
 * Không trả mã khu phố, ai sửa, lúc nào. Nhớ 60 giây ở máy chủ (đọc CSDL tối đa mỗi phút
 * một lần dù bao nhiêu người mở trang). Lỗi gì cũng không làm hỏng trang Giới thiệu: tệ
 * nhất là trả [] và trang không hiện mục này.
 */
import { Router } from 'express';
import { pool } from '../db.js';
import { danhBaCongKhai } from '../lib/canh-sat-khu-vuc.js';

const router = Router();

router.get('/', async (_req, res) => {
  let ds = [];
  try {
    ds = await danhBaCongKhai(pool);
  } catch (e) {
    console.error('Danh bạ cảnh sát khu vực lỗi:', e.message);
  }
  res.set('Cache-Control', 'public, max-age=60');
  res.json(ds);
});

export default router;
