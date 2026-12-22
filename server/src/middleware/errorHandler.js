import { laLoiKhoTamNgung, traLoiKhoTamNgung } from '../lib/han-cho-kho.js';

/** Bắt mọi lỗi chưa xử lý, trả về JSON thống nhất, giấu chi tiết nhạy cảm */
export function errorHandler(err, _req, res, next) {
  console.error('Lỗi không xử lý:', err?.message);
  /* Đã trả lời một phần thì không viết thêm — để Express đóng kết nối */
  if (res.headersSent) return next(err);
  /* Kho treo / mất đường nối / từ chối: 503 + câu cố định, trình duyệt "thử lại sau" (BUG-065) */
  if (laLoiKhoTamNgung(err)) return traLoiKhoTamNgung(res);
  if (err?.message?.includes('CORS')) return res.status(403).json({ error: 'Truy cập bị chặn (CORS).' });
  res.status(500).json({ error: 'Lỗi máy chủ. Vui lòng thử lại sau.' });
}
