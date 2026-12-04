/**
 * /api/ai — tên cũ giữ lại cho giao diện, nhưng KHÔNG còn gọi dịch vụ AI nào (P148, ADR-010).
 *   - /analyze: phân loại nội dung bằng bộ từ khoá nghiệp vụ (lib/phan-loai.js), chạy nội bộ.
 *   - /moderate-image: luôn trả "không chặn" (kiểm ảnh bằng AI ngoài đã gỡ từ trước).
 * Trợ lý hỏi đáp chạy trên trình duyệt (src/tro-ly/), không có đường nào ở máy chủ.
 */
import { Router } from 'express';
import { khoaIp } from '../lib/helpers.js';
import rateLimit from 'express-rate-limit';
import { phanLoaiNoiDung, kiemTraDuRo } from '../lib/phan-loai.js';
import { sanitizeText } from '../lib/security.js';

const router = Router();

// 30 lượt / 5 phút / IP: phân loại tốn CPU máy chủ, không để một máy gọi dồn dập
const aiLimiter = rateLimit({ keyGenerator: (req) => khoaIp(req), windowMs: 5 * 60_000, max: 30, standardHeaders: true, legacyHeaders: false });
router.use(aiLimiter);

router.post('/analyze', async (req, res) => {
  /* PHÂN LOẠI HOÀN TOÀN NỘI BỘ — không gọi AI bên ngoài. */
  const content = sanitizeText(req.body?.content || '', 2000);
  if (!content) return res.status(400).json({ error: 'Nội dung trống.' });
  try {
    /* Gắn thêm kết quả kiểm tra "đã đủ rõ chưa" để biểu mẫu quyết định có cho
       sang bước phân loại hay mời bà con viết lại. */
    res.json({ ...phanLoaiNoiDung(content), ...kiemTraDuRo(content) });
  } catch (err) {
    console.error('Phân loại lỗi:', err.message);
    res.status(500).json({ error: 'Không phân loại được nội dung.' });
  }
});

router.post('/moderate-image', async (_req, res) => {
  /* ĐÃ BỎ kiểm duyệt ảnh bằng AI ngoài.
     Lý do: ảnh người dân gửi kèm tố giác là dữ liệu nhạy cảm nhất — có thể
     chứa mặt người, biển số, địa chỉ. Gửi sang dịch vụ ngoài là rủi ro lớn
     hơn nhiều so với lợi ích lọc được vài ảnh xấu.
     Việc lọc nay do lớp heuristic ở trình duyệt (đo tỷ lệ màu da) và cán bộ
     duyệt thủ công đảm nhiệm. */
  res.json({ blocked: false, reason: 'Kiểm duyệt ảnh bằng AI ngoài đã được gỡ bỏ.' });
});

export default router;
