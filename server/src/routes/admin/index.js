/**
 * Gom toàn bộ route quản trị dưới /api/admin
 *
 * 🔒 CHẶN XÁC THỰC TẠI ĐÂY — TUYẾN PHÒNG THỦ CHÍNH
 *
 * Trước đây mỗi router con tự gọi requireAuth. Cách đó phụ thuộc vào việc
 * người viết KHÔNG QUÊN. Và đã quên thật: trash.js và kiosk.js import
 * requireAuth nhưng không bao giờ gọi, trong khi chú thích đầu file vẫn ghi
 * "Route nằm sau requireAuth". Hậu quả:
 *
 *   GET    /api/admin/trash          bất kỳ ai đọc được toàn bộ tin báo đã xoá,
 *                                    kèm danh tính người tố giác
 *   DELETE /api/admin/trash          bất kỳ ai xoá sạch vĩnh viễn thùng rác
 *   POST   /api/admin/kiosk/submit   bất kỳ ai chèn tin báo giả vào hệ thống
 *
 * Nay chặn ngay tại chỗ gắn router: MỌI đường dẫn dưới /api/admin đều phải
 * qua requireAuth, kể cả router thêm mới sau này. Quên gắn ở file con cũng
 * không còn hở.
 */
import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import submissionsRouter from './submissions.js';
import sangLocRouter from './sang-loc.js';
import trichChuRouter from './trich-chu.js';
import tepSauXoaDanhTinhRouter from './tep-sau-xoa-danh-tinh.js';
import suKienManHinhRouter from './su-kien-man-hinh.js';
import dashboardRouter from './dashboard.js';
import bannedWordsRouter from './banned-words.js';
import staffRouter from './staff.js';
import reportsRouter from './reports.js';
import logsRouter from './logs.js';
import kioskRouter from './kiosk.js';
import trashRouter from './trash.js';
import chatRouter from './chat.js';
import qrPointsRouter from './qr-points.js';
import adminNewsRouter from './news.js';
import diemDenAdminRouter from './diem-den.js';
import incidentGroupsRouter from './incident-groups.js';
import cauHinhGuiMaRouter from './cau-hinh-gui-ma.js';
import thongTinDonViRouter from './thong-tin-don-vi.js';
import canhSatKhuVucRouter from './canh-sat-khu-vuc.js';

const router = Router();

/* ĐẶT TRƯỚC MỌI router con — thứ tự này quan trọng.
   Express chạy middleware theo đúng thứ tự khai báo. */
router.use(requireAuth);

/* Sàng lọc, ngoài thẩm quyền, ghi chú (ADR-003) — đường dẫn con của hồ sơ, tách tệp cho gọn */
router.use('/submissions', sangLocRouter);
/* Trích chữ tệp đính kèm (OCR nội bộ, ADR-005) — đọc / tìm chữ trong Word, PDF, ảnh */
router.use('/submissions', trichChuRouter);
/* Tệp của hồ sơ đã xoá danh tính — chỉ lãnh đạo mở / xoá hẳn, ghi nhật ký trước (BUG-029) */
router.use('/submissions', tepSauXoaDanhTinhRouter);
router.use('/submissions', submissionsRouter);
router.use('/dashboard', dashboardRouter);
/* Truy vết chụp / in màn hình trang cán bộ (ADR-003 việc 26) */
router.use('/su-kien-man-hinh', suKienManHinhRouter);
router.use('/banned-words', bannedWordsRouter);
router.use('/staff', staffRouter);
router.use('/reports', reportsRouter);
router.use('/logs', logsRouter);
router.use('/kiosk', kioskRouter);
router.use('/trash', trashRouter);
/* Chat với người tố giác + quản lý danh sách khoá thiết bị */
router.use('/chat', chatRouter);
router.use('/qr-points', qrPointsRouter);
/* Quản lý tin tức — mọi vai trò đọc, chỉ lãnh đạo viết sửa xoá. */
router.use('/news', adminNewsRouter);
/* Điểm đen giao thông — mọi vai trò đọc, chỉ lãnh đạo viết sửa ẩn. */
router.use('/diem-den', diemDenAdminRouter);
router.use('/incident-groups', incidentGroupsRouter);
/* Kênh gửi mã xác minh số + trần tin/ngày — chỉ lãnh đạo (P136) */
router.use('/gui-ma', cauHinhGuiMaRouter);
/* P150 — chỉ lãnh đạo: số trực ban, giờ làm việc, đường dẫn Zalo / Facebook / web */
router.use('/thong-tin-don-vi', thongTinDonViRouter);
/* P151 — chỉ lãnh đạo: danh bạ cảnh sát khu vực từng khu phố */
router.use('/canh-sat-khu-vuc', canhSatKhuVucRouter);

export default router;
