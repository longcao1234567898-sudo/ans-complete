/**
 * CỔNG VÀO (ADR-003 việc 23) — xem lib/cong-vao.js.
 *
 * POST /api/cong-vao/xac-minh  { captchaToken } -> { ve, hetHanGio }
 *
 * ĐƯỜNG DỰ PHÒNG (BUG-066, lib/cong-du-phong.js) — CHỈ mở khi CHÍNH MÁY CHỦ dò thấy Cloudflare
 * không trả lời; không trường, tiêu đề hay tham số nào của client bật được nó:
 * POST /api/cong-vao/thu-thach            {}                     -> { thuThach, doKho, hetHanGiay }
 * POST /api/cong-vao/xac-minh-du-phong    { thuThach, loiGiai }  -> { ve, hetHanGio, duPhong: true }
 * Vé dự phòng chỉ dùng cho đường người dân — đăng nhập cán bộ không nhận (B7).
 *
 * Gắn ở CẢ BA biến thể khởi động (index.js, may-chu-cong-khai.js,
 * may-chu-can-bo.js): trang công khai cần vé để gửi tin, trang cán bộ cần vé
 * để đăng nhập.
 */
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { verifyTurnstile, turnstileEnabled } from '../lib/turnstile.js';
import { layIpThat, khoaIp } from '../lib/helpers.js';
import { capVe } from '../lib/cong-vao.js';
import { pool } from '../db.js';
import {
  suCoCloudflare, capThuThach, kiemVaDungLoiGiai, capVeDuPhong, giuLuotCapVe, HAN_VE_DU_PHONG_PHUT,
} from '../lib/cong-du-phong.js';

const router = Router();

/* Mỗi lượt xác minh là một lần gọi sang Cloudflare — chặn dội lệnh */
const gioiHan = rateLimit({
  keyGenerator: (req) => khoaIp(req),   // IPv6 gom /64 (P87)
  windowMs: 15 * 60_000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Thử xác minh quá nhiều lần. Bà con chờ ít phút rồi tải lại trang. Việc khẩn cấp xin gọi ngay 113.' },
});

router.post('/xac-minh', gioiHan, async (req, res) => {
  const token = req.body?.captchaToken;
  if (turnstileEnabled()) {
    if (typeof token !== 'string' || !token) {
      return res.status(400).json({ error: 'Chưa hoàn tất bước xác minh. Việc khẩn cấp xin gọi ngay 113.' });
    }
    const kq = await verifyTurnstile(token, layIpThat(req));
    if (!kq.ok) {
      return res.status(400).json({ error: 'Xác minh không thành công, bà con tải lại trang và thử lại. Việc khẩn cấp xin gọi ngay 113.' });
    }
  }
  res.json({ ve: capVe(), hetHanGio: 6, batBuoc: turnstileEnabled() });
});

/* ---------------------------------------------------------------------------
   ĐƯỜNG DỰ PHÒNG (BUG-066)
   --------------------------------------------------------------------------- */
const LOI_KHONG_CAN = 'Bước xác minh thường vẫn đang hoạt động. Bà con tải lại trang và làm lại bước xác minh. '
  + 'Việc khẩn cấp xin gọi ngay 113.';

/* Chặn dội lệnh trước cả phép dò (phép dò có nhớ 30 giây, nhưng vẫn không để ai gọi không giới hạn).
   Hạn mức THẬT của đường dự phòng là bộ đếm atomic giuLuotCapVe — lớp này chỉ là chặn thô. */
const gioiHanDuPhong = rateLimit({
  keyGenerator: (req) => khoaIp(req),
  windowMs: 15 * 60_000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Thử xác minh quá nhiều lần. Bà con chờ ít phút rồi tải lại trang. Việc khẩn cấp xin gọi ngay 113.' },
});

/* Chỉ phép dò của máy chủ quyết định (B2) — router không đọc gì từ req ngoài IP để đếm */
async function chiKhiSuCo(_req, res, next) {
  try {
    if (await suCoCloudflare()) return next();
  } catch (e) {
    console.error('[cổng dự phòng] lỗi phép dò:', e?.message);
  }
  return res.status(409).json({ error: LOI_KHONG_CAN, code: 'KHONG_CAN_DU_PHONG' });
}

router.post('/thu-thach', gioiHanDuPhong, chiKhiSuCo, (_req, res) => {
  res.json(capThuThach());
});

router.post('/xac-minh-du-phong', gioiHanDuPhong, chiKhiSuCo, async (req, res) => {
  try {
    const { thuThach, loiGiai } = req.body || {};
    if (!(await kiemVaDungLoiGiai(pool, thuThach, loiGiai))) {
      return res.status(400).json({
        error: 'Bước xác minh dự phòng chưa thành công hoặc đã hết hạn. Bà con bấm làm lại. Việc khẩn cấp xin gọi ngay 113.',
        code: 'DU_PHONG_KHONG_QUA',
      });
    }
    if (!(await giuLuotCapVe(pool, req))) {
      return res.status(429).json({
        error: 'Mạng bà con đang dùng đã xác minh dự phòng quá nhiều lần trong giờ này. Bà con thử lại sau. '
          + 'Việc khẩn cấp xin gọi ngay 113.',
        code: 'HET_LUOT_DU_PHONG',
      });
    }
    console.warn('🟠 [BUG-066] cấp vé cổng vào DỰ PHÒNG (máy chủ không tới được Cloudflare)');
    res.json({ ve: capVeDuPhong(), hetHanGio: HAN_VE_DU_PHONG_PHUT / 60, duPhong: true, batBuoc: true });
  } catch (e) {
    console.error('[cổng dự phòng]', e?.message);
    res.status(503).json({ error: 'Hệ thống đang bận, bà con thử lại sau ít phút. Việc khẩn cấp xin gọi ngay 113.' });
  }
});

export default router;
