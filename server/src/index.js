/**
 * Backend Điểm Chạm An Ninh (bản nâng cấp bảo mật cao).
 * Chạy: npm install && npm run dev  (cần MySQL đã import database)
 */
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { gioiHanChung } from './lib/gioi-han-chung.js';
import { pool } from './db.js';
import { diaChiNghe, chanTheoIpPhanCanBo, chanTheoIp, ganDocThan, canhBaoChanIpKhongAnToan, xuLyHealth, inTrangThaiKhoiDong } from './nen-tang.js';
import { requireAuth } from './middleware/auth.js';
import { authorize } from './middleware/authorize.js';
import { layIpThat } from './lib/helpers.js';
import { batTuDonDauNoi } from './lib/vong-doi-dau-noi.js';
import { batGiuThuc } from './lib/giu-thuc.js';
import { batThongBaoDay } from './lib/thong-bao-day.js';
import { batNapCauHinhGuiMa } from './lib/cau-hinh-gui-ma.js';
import { batNapThongTinDonVi } from './lib/thong-tin-don-vi.js';
import { loadBannedWords } from './lib/security.js';
import { errorHandler } from './middleware/errorHandler.js';
import { ganHanChoKho } from './lib/han-cho-kho.js';
import { batKiemGioKho, chanKhiChuaKiemGio } from './lib/gio-vn.js';
import { batKiemTriggerNhatKy, chanKhiChuaKiemTrigger } from './lib/trigger-nhat-ky.js';
import authRouter from './routes/auth.js';
import congVaoRouter from './routes/cong-vao.js';
import { kiemKhoaTurnstileKhiKhoiDong } from './lib/turnstile.js';
import trackingRouter from './routes/tracking.js';
import chatRouter from './routes/chat.js';
import newsRouter from './routes/news.js';
import banDoRouter from './routes/ban-do.js';
import khieuNaiRouter from './routes/khieu-nai.js';
import thongKeRouter from './routes/thong-ke.js';
import diemDenRouter from './routes/diem-den.js';
import donViRouter from './routes/don-vi.js';
import canhSatKhuVucRouter from './routes/canh-sat-khu-vuc.js';
import ttsRouter from './routes/tts.js';
import submissionsRouter from './routes/submissions.js';
import otpRouter from './routes/otp.js';
import xacMinhSdtRouter, { moTaXacMinhSdt } from './routes/xac-minh-sdt.js';
import { moTaCheDoEmail } from './lib/mailer.js';
import aiRouter from './routes/ai.js';
import adminRouter from './routes/admin/index.js';

const app = express();
/* BUG-065: hạn chờ kho — gắn ĐẦU TIÊN để mọi middleware dùng CSDL phía sau (giới hạn
   lượt, chặn IP, route) cùng nằm trong hạn; kho treo thì 503 nhanh, không treo yêu cầu.
   Cùng một hàm cho cả ba điểm khởi động (ND-010). */
ganHanChoKho(app);
const PORT = process.env.PORT || 4000;

app.set('trust proxy', 1); // tin proxy (Render/Nginx) để lấy đúng IP thật

// Helmet: tự thêm các HTTP security header cho API
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    // API trả JSON, không phục vụ HTML -> CSP tối giản, chặn mọi thứ
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'none'"],
        // Đặt TƯỜNG MINH scriptSrc và objectSrc — công cụ quét bảo mật yêu cầu
        // khai báo rõ ràng, không chấp nhận suy ra từ default-src.
        // API chỉ trả JSON nên khoá hết là đúng.
        scriptSrc: ["'none'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        baseUri: ["'none'"],
      },
    },
    // Ép HTTPS 2 năm (chống hạ cấp, nghe lén)
    hsts: { maxAge: 63072000, includeSubDomains: true, preload: true },
    // Không rò rỉ referrer
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    // Chống nhúng iframe
    frameguard: { action: 'deny' },
  })
);

// Permissions-Policy (helmet không đặt sẵn) — khoá quyền nhạy cảm
app.use((_req, res, next) => {
  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=(), usb=()'
  );
  next();
});

// CORS: cho phép origin dev + origin production, kèm credentials cho cookie refresh token
/* Nguồn dev (localhost) CHỈ khi máy khai tường minh development/test (BUG-053): trước đây
   luôn có, kèm credentials — trang bất kỳ chạy ở localhost trên máy cán bộ thành nguồn được
   tin của máy chủ thật. Không dựa vào "khác production": Render không đặt NODE_ENV. */
const mayCaNhan = ['development', 'test'].includes(process.env.NODE_ENV || '');
const devOrigins = mayCaNhan ? ['http://localhost:3000', 'http://localhost:4173', 'http://localhost:5173'] : [];
const envOrigins = (process.env.CORS_ORIGIN || '').split(',').map((s) => s.trim()).filter(Boolean);
const allowed = [...envOrigins, ...devOrigins];
app.use(
  cors({
    origin(origin, cb) {
      if (!origin || allowed.includes(origin)) return cb(null, true);
      cb(new Error('CORS không cho phép origin này'));
    },
    credentials: true,
  })
);

app.use(cookieParser());

// Giới hạn chung: XEM 1.500 / GỬI 300 mỗi 15 phút mỗi IP, đếm riêng (lib/gioi-han-chung.js, ND-063)
app.use(...gioiHanChung());

/* PHIÊN BẢN BACKEND — tăng số này mỗi lần có thay đổi quan trọng.
   Dùng để KIỂM TRA NHANH backend đã deploy bản mới chưa: in ở nhật ký khởi động
   ("Phiên bản backend: ...") — không còn ở /api/health công khai (BUG-049). */
const BACKEND_VERSION = 'v8-2026-07';

/* /api/health công khai chỉ {ok, db} — dùng chung handler với hai máy tách (nen-tang.js, BUG-049) */
app.get('/api/health', xuLyHealth());

// Public API
/* ND-086: bản gộp cũng áp giới hạn IP cho PHẦN CÁN BỘ như may-chu-can-bo.js — người vận
   hành đang chạy chung một máy chủ (chi phí). Chỉ /api/auth (đăng nhập cán bộ) và
   /api/admin; phần công dân phải mở cho mọi người. ADMIN_ALLOWED_IPS trống = không chặn. */
app.use(chanTheoIpPhanCanBo(layIpThat));
/* BUG-068: chưa kiểm xong giờ kho (kho lên sau máy chủ) -> phần cán bộ trả 503. Phần công
   dân (gửi tin) không chặn — như máy chủ công khai, kênh nhận tin không tắt vì lỗi giờ. */
app.use(['/api/auth', '/api/admin'], chanKhiChuaKiemGio);
/* BUG-069: chưa kiểm xong trigger nhật ký chỉ ghi thêm -> phần cán bộ trả 503 */
app.use(['/api/auth', '/api/admin'], chanKhiChuaKiemTrigger);
/* Đọc thân yêu cầu SAU giới hạn lượt chung và chặn IP phần cán bộ, TRƯỚC mọi route (BUG-048) */
ganDocThan(app);

/* ===== CHẨN ĐOÁN CƠ SỞ DỮ LIỆU (CHỈ QUẢN TRỊ VIÊN + DẢI IP CƠ QUAN) =====
   Không công khai thông tin tên database hay danh sách bảng/cột ra Internet. */
app.get('/api/health/schema', chanTheoIp(layIpThat), requireAuth, authorize('admin'), async (_req, res) => {
  try {
    const canCo = [
      ['submissions', 'identity_erased'],
      ['submissions', 'identity_erased_at'],
      ['submissions', 'deleted_at'],
      ['submissions', 'urgency'],
      ['data_deletion_requests', 'requester_ip'],
      ['data_deletion_requests', 'handled_at'],
      ['data_deletion_requests', 'handled_by'],
      ['data_deletion_requests', 'reason'],
    ];

    const ketQua = [];
    for (const [bang, cot] of canCo) {
      const [[r]] = await pool.query(
        `SELECT COUNT(*) AS n FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
        [bang, cot]
      );
      ketQua.push({ bang, cot, co: r.n > 0 });
    }

    const thieu = ketQua.filter((x) => !x.co);

    res.json({
      day_du: thieu.length === 0,
      thieu: thieu.map((x) => `${x.bang}.${x.cot}`),
      chi_tiet: ketQua,
    });
  } catch (err) {
    console.error('Lỗi kiểm tra lược đồ:', err.message);
    res.status(500).json({ error: 'Không kiểm tra được cơ sở dữ liệu.' });
  }
});
app.use('/api/auth', authRouter);
/* Cổng vào (ADR-003 việc 23) — cấp vé xác minh cho gửi tin và đăng nhập */
app.use('/api/cong-vao', congVaoRouter);
app.use('/api/tracking', trackingRouter);
/* Kênh trao đổi hai chiều với người gửi ý kiến (vào bằng mã tra cứu + PIN) */
app.use('/api/chat', chatRouter);
app.use('/api/news', newsRouter);
/* Bản đồ an ninh CÔNG KHAI cho người dân — số liệu tổng hợp, che số nhỏ. */
app.use('/api/ban-do', banDoRouter);
/* Khiếu nại mở khoá — KHÔNG cần đăng nhập, vì người bị khoá không có tài khoản. */
app.use('/api/khieu-nai', khieuNaiRouter);
/* Đếm lượt truy cập — CHỈ đếm số, không lưu dấu vết người dùng. */
app.use('/api/thong-ke', thongKeRouter);
/* Điểm đen giao thông — công khai, số liệu càng nhiều người biết càng tốt. */
app.use('/api/diem-den', diemDenRouter);
/* Số trực ban, giờ làm việc, đường dẫn Zalo / Facebook / web do lãnh đạo sửa (P150) */
app.use('/api/don-vi', donViRouter);
/* Danh bạ cảnh sát khu vực từng khu phố do lãnh đạo nhập (P151) */
app.use('/api/canh-sat-khu-vuc', canhSatKhuVucRouter);
/* Đọc tiếng Việt qua máy chủ — cho máy người dùng không cài giọng Việt */
app.use('/api/tts', ttsRouter);
app.use('/api/otp', otpRouter);
/* Mã xác minh số điện thoại qua Zalo/SMS (P86) — tắt khi chưa khai KENH_XAC_MINH_SDT */
app.use('/api/xac-minh-sdt', xacMinhSdtRouter);
app.use('/api/submissions', submissionsRouter);
app.use('/api/ai', aiRouter);

// Admin API (bên trong tự yêu cầu đăng nhập + phân quyền)
app.use('/api/admin', adminRouter);

app.use((_req, res) => res.status(404).json({ error: 'Endpoint không tồn tại.' }));
app.use(errorHandler);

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
  /* P136: kênh gửi mã / trần tin/ngày lãnh đạo đặt trên trang cán bộ — đọc lại mỗi 30 giây */
  batNapCauHinhGuiMa(pool);
  /* P150: thông tin liên hệ lãnh đạo sửa trên trang cán bộ — đọc lại mỗi 30 giây */
  batNapThongTinDonVi(pool);
  try {
    await pool.query('SELECT 1');
    console.log('✅ Kết nối MySQL thành công');
    await loadBannedWords(pool).catch((e) => console.warn('Không nạp được banned_words:', e.message));
  } catch (err) {
    console.error('❌ KHÔNG kết nối được MySQL:', err.message);
    console.error('   → Kiểm tra MySQL đã chạy chưa và thông tin trong server/.env');
  }
  /* BUG-068: đồng hồ / múi giờ kho sai thì hạn xử lý và "quá hạn" sai — máy chủ này phục
     vụ cả cán bộ nên TỪ CHỐI chạy (luật 1). Kho chưa lên: tự kiểm lại tới khi kho trả lời. */
  await batKiemGioKho(pool, { ten: 'máy chủ gộp', tuChoi: true });
  /* BUG-069: trigger nhật ký chỉ ghi thêm (ADR-003) thiếu hoặc không còn chặn -> máy chủ này
     phục vụ cả cán bộ nên TỪ CHỐI chạy (luật 1). Kho chưa lên: tự kiểm lại tới khi trả lời. */
  await batKiemTriggerNhatKy(pool, { ten: 'máy chủ gộp', tuChoi: true });
  app.listen(PORT, diaChiNghe(), () => {
  console.log(moTaCheDoEmail());
  console.log(moTaXacMinhSdt());
  const cbIp = canhBaoChanIpKhongAnToan();
  if (cbIp) console.error(cbIp);
    console.log(`🚀 Server chạy tại http://localhost:${PORT}`);
    inTrangThaiKhoiDong(BACKEND_VERSION);
  });
}

/* Không tự chạy khi đang chạy test: nạp module này sẽ MỞ CỔNG và KẾT NỐI MySQL,
   trong khi bộ test phải chạy được trên máy không có MySQL. Test nạp file để
   kiểm tra toàn bộ router liên kết được (đúng loại lỗi đã làm chết backend:
   routes/ai.js import một export không tồn tại -> SyntaxError lúc khởi động). */
/* BUG-002: start() ném lỗi (thiếu khoá bắt buộc...) -> THOÁT mã 1, tường minh — không
   trông vào cách Node xử lý unhandledRejection mặc định (cờ --unhandled-rejections=warn
   sẽ để tiến trình sống mà không phục vụ, không ai biết vì sao). */
const dungKhiLoiKhoiDong = (e) => { console.error(e?.stack || e); process.exit(1); };
if (process.env.NODE_ENV !== 'test') start().catch(dungKhiLoiKhoiDong);

export default app;
