/**
 * MÁY CHỦ CÁN BỘ — chỉ phục vụ cán bộ xử lý.
 * ============================================================================
 *
 * Dùng khi BÀN GIAO. Đây là máy chủ đưa vào MẠNG NỘI BỘ của cơ quan: chứa toàn
 * bộ chức năng quản trị (duyệt hồ sơ, xem danh tính, thống kê, xuất dữ liệu).
 * Không lộ ra Internet — chỉ mạng nội bộ hoặc dải IP cơ quan chạm tới được.
 *
 * Chạy:  node src/may-chu-can-bo.js
 * Cổng:  ADMIN_PORT (mặc định 4001) — khác cổng máy chủ công khai để chạy song
 *        song trên cùng một máy nếu cần.
 *
 * HAI LỚP BẢO VỆ ĐƯỜNG VÀO:
 *   1. Giới hạn IP (chanTheoIp) — chặn ngay ở cửa nếu không thuộc dải IP cơ
 *      quan. Bật bằng cách khai biến ADMIN_ALLOWED_IPS. Để trống thì không chặn
 *      (lúc demo). Khi vào nội bộ có IP tĩnh thì khai vào.
 *   2. Đăng nhập + phân quyền — nằm sẵn trong adminRouter (requireAuth).
 *
 * Lúc DEMO không cần chạy tệp này — index.js gộp đã có sẵn phần cán bộ.
 * ============================================================================
 */
import 'dotenv/config';
import { pool } from './db.js';
import { batTuDonDauNoi } from './lib/vong-doi-dau-noi.js';
import { batGiuThuc } from './lib/giu-thuc.js';
import { batThongBaoDay } from './lib/thong-bao-day.js';
import { errorHandler } from './middleware/errorHandler.js';
import { layIpThat } from './lib/helpers.js';
import { taoApp, ganDuoi, ganDocThan, chanTheoIp, diaChiNghe, canhBaoChanIpKhongAnToan, inTrangThaiKhoiDong } from './nen-tang.js';

import adminRouter from './routes/admin/index.js';
/* Máy chủ cán bộ vẫn cần route đăng nhập để cán bộ lấy phiên. */
import authRouter from './routes/auth.js';
import congVaoRouter from './routes/cong-vao.js';
import { kiemKhoaTurnstileKhiKhoiDong } from './lib/turnstile.js';
import { batKiemGioKho, chanKhiChuaKiemGio } from './lib/gio-vn.js';
import { batKiemTriggerNhatKy, chanKhiChuaKiemTrigger } from './lib/trigger-nhat-ky.js';

/* CORS: chỉ cho origin của TRANG CÁN BỘ, khai riêng qua biến ADMIN_CORS_ORIGIN
   — tách khỏi origin trang công khai. Trang cán bộ khi vào nội bộ sẽ có địa chỉ
   riêng (vd http://10.0.0.5 trong LAN), khai vào biến này. */
const adminOrigins = (process.env.ADMIN_CORS_ORIGIN || '')
  .split(',').map((s) => s.trim()).filter(Boolean);

const app = taoApp({ ten: 'can-bo', corsThem: adminOrigins });
const PORT = process.env.ADMIN_PORT || 4001;

/* LỚP 1: giới hạn IP — áp cho TẤT CẢ route của máy chủ này, kể cả đăng nhập. */
app.use(chanTheoIp(layIpThat));
/* Đọc thân yêu cầu SAU chặn IP (BUG-048): IP ngoài dải bị từ chối trước khi tốn bộ nhớ đọc gói.
   Không đường nào ở máy chủ này cần gói lớn -> danh sách rỗng, mọi đường tối đa 1 MB. */
ganDocThan(app, { duongGoiLon: [] });

/* BUG-068: chưa kiểm xong giờ kho (kho lên sau máy chủ) -> 503, không phục vụ cán bộ */
app.use(['/api/auth', '/api/cong-vao', '/api/admin'], chanKhiChuaKiemGio);
/* BUG-069: chưa kiểm xong trigger nhật ký chỉ ghi thêm (kho lên sau máy chủ) -> 503 */
app.use(['/api/auth', '/api/cong-vao', '/api/admin'], chanKhiChuaKiemTrigger);
app.use('/api/auth', authRouter);
/* Cổng vào (ADR-003 việc 23) — vé xác minh cho đăng nhập cán bộ */
app.use('/api/cong-vao', congVaoRouter);
app.use('/api/admin', adminRouter);

ganDuoi(app, errorHandler);

async function start() {
  /* BUG-002: máy chạy thật thiếu TURNSTILE_SECRET_KEY -> NÉM LỖI, không khởi động.
     Kiểm ĐẦU TIÊN — trước việc nền, trước khi nghe cổng. development: chỉ cảnh báo. */
  const cbTurnstile = kiemKhoaTurnstileKhiKhoiDong();
  if (cbTurnstile) console.error(cbTurnstile);
  /* Dấu nối (mã máy, IP đã băm) tự xoá sau 30 ngày — không chờ ai mở trang
     nào. Bật TRƯỚC khi kiểm kết nối: CSDL chưa lên thì lượt đầu ghi lỗi, các
     chu kỳ sau tự thử lại. Xem lib/vong-doi-dau-noi.js. */
  batTuDonDauNoi(pool);
  /* Render gói miễn phí: tự gọi chính mình để không ngủ sau 15 phút vắng — chỉ khi GIU_THUC=1 (lib/giu-thuc.js). */
  batGiuThuc();
  /* Web Push tự chọn bật (ADR-009): báo cấu hình VAPID, tự xoá địa chỉ nhận thông báo hết
     dùng mỗi giờ — chạy cả khi tính năng tắt. Xem lib/thong-bao-day.js. */
  batThongBaoDay(pool);
  try {
    await pool.query('SELECT 1');
    console.log('✅ [cán bộ] Kết nối MySQL thành công');
  } catch (err) {
    console.error('❌ [cán bộ] KHÔNG kết nối được MySQL:', err.message);
  }
  /* BUG-068: đồng hồ / múi giờ kho sai thì hạn xử lý, "quá hạn", thống kê theo ngày cán bộ
     đọc đều sai -> TỪ CHỐI chạy (luật 1). Kho chưa lên: tự kiểm lại tới khi kho trả lời. */
  await batKiemGioKho(pool, { ten: 'cán bộ', tuChoi: true });
  /* BUG-069: trigger nhật ký chỉ ghi thêm (ADR-003) thiếu hoặc không còn chặn thì cán bộ xoá
     được dấu vết của mình -> TỪ CHỐI chạy (luật 1). Kho chưa lên: tự kiểm lại như trên. */
  await batKiemTriggerNhatKy(pool, { ten: 'cán bộ', tuChoi: true });
  const dsIp = (process.env.ADMIN_ALLOWED_IPS || '').trim();
  console.log(dsIp
    ? `🔒 Giới hạn IP: BẬT (chỉ cho ${dsIp})`
    : '🔓 Giới hạn IP: TẮT (chưa khai ADMIN_ALLOWED_IPS — dùng cho demo)');
  const cbIp = canhBaoChanIpKhongAnToan();
  if (cbIp) console.error(cbIp);
  app.listen(PORT, diaChiNghe(), () => {
    console.log(`🏢 Máy chủ CÁN BỘ chạy ở cổng ${PORT}`);
    inTrangThaiKhoiDong();   // BUG-049: chi tiết ở nhật ký, không ở /api/health
  });
}

/* BUG-002: start() ném lỗi (thiếu khoá bắt buộc...) -> THOÁT mã 1, tường minh — không
   trông vào cách Node xử lý unhandledRejection mặc định (cờ --unhandled-rejections=warn
   sẽ để tiến trình sống mà không phục vụ, không ai biết vì sao). */
const dungKhiLoiKhoiDong = (e) => { console.error(e?.stack || e); process.exit(1); };
start().catch(dungKhiLoiKhoiDong);
