/**
 * API báo cáo thống kê + dữ liệu bản đồ điểm nóng.
 * Bảo vệ bởi requireAuth gắn ở routes/admin/index.js -> chỉ cán bộ đăng nhập gọi được.
 */
import { Router } from 'express';
import { pool } from '../../db.js';
import { decrypt, maskName } from '../../lib/crypto.js';
import { authorize } from '../../middleware/authorize.js';
import { LANH_DAO } from '../../lib/vai-tro.js';
import { ghiNhatKy, ghiNhatKyTruoc } from '../../lib/helpers.js';
import { dieuKienXem } from '../../lib/pham-vi-ho-so.js';
/* BUG-065: xuất / thống kê được chờ kho lâu hơn yêu cầu web thường (lib/han-cho-kho.js) */
import { choKhoLau } from '../../lib/han-cho-kho.js';
import { dauNgayVN, ngayVNSql, gioVNSql, thuVNSql } from '../../lib/gio-vn.js';

const router = Router();

/* CHỈ LÃNH ĐẠO ĐƯỢC XEM BÁO CÁO.
   /details xuất tới 2000 dòng nội dung tin báo, /summary + /map cho thấy toàn
   cảnh số liệu địa bàn. Trước đây mọi cán bộ handler đều tải được — một lần
   tải là mang đi được gần như toàn bộ dữ liệu nghiệp vụ, mà nhật ký lại chỉ
   admin/manager mới xem (logs.js), nên hành vi đó gần như vô hình.
   Chốt ở tầng router để endpoint báo cáo thêm mới sau này cũng được bảo vệ. */
/* ⚠️ NGOẠI LỆ MỞ QUYỀN: bản đồ điểm nóng khai TRƯỚC dòng chốt quyền bên dưới,
   nên MỌI vai trò cán bộ đều xem được.

   Lý do: bản đồ chỉ trả về SỐ LƯỢNG tin theo địa bàn — không có nội dung tin,
   không có danh tính, không có dữ liệu cá nhân. Đây là công cụ nắm tình hình
   địa bàn mà cán bộ cơ sở cần hằng ngày, khác hẳn /details vốn xuất tới 2000
   dòng nội dung, hay /summary cho thấy hiệu suất từng cán bộ. */
router.get('/map', banDoDiemNong);

router.use(authorize(...LANH_DAO));

/** GET /api/admin/reports/summary?from=&to= — số liệu tổng hợp để xem + xuất Excel */
router.get('/summary', choKhoLau, async (req, res) => {
  const from = req.query.from || '1970-01-01';
  const to = req.query.to || '2999-12-31';
  /* BUG-068: from/to là NGÀY VIỆT NAM cán bộ chọn; cột lưu giờ UTC -> đổi mốc ở đây.
     Trọn ngày cuối: tới 23:59:59 giờ VN. */
  const dau = dauNgayVN(from);
  const dauNgayCuoi = dauNgayVN(to);
  if (!dau || !dauNgayCuoi) return res.status(400).json({ error: 'Ngày phải theo dạng YYYY-MM-DD.' });
  const range = [dau, new Date(dauNgayCuoi.getTime() + 86_400_000 - 1000)];

  try {
    // Tổng quan (loại bỏ tin rác & tin trong thùng rác để phản ánh đúng số liệu thật)
    const [[overview]] = await pool.query(
      `SELECT COUNT(*) AS total,
              SUM(status='received')   AS received,
              SUM(status='processing') AS processing,
              SUM(status='resolved')   AS resolved,
              SUM(status='rejected')   AS rejected,
              SUM(status IN ('received','processing') AND deadline_at < NOW()) AS overdue
       FROM submissions
       WHERE created_at BETWEEN ? AND ?
         AND deleted_at IS NULL
         AND (is_spam IS NULL OR is_spam = 0)
         AND status <> 'spam'`, range
    );

    // Theo nhóm
    const [byCategory] = await pool.query(
      `SELECT c.name AS category, COUNT(s.id) AS total,
              SUM(s.status='resolved') AS resolved,
              SUM(s.status IN ('received','processing') AND s.deadline_at < NOW()) AS overdue,
              ROUND(AVG(CASE WHEN s.status='resolved'
                    THEN TIMESTAMPDIFF(HOUR, s.created_at, s.resolved_at) END), 1) AS avg_hours
       FROM categories c LEFT JOIN submissions s
         ON s.category_id = c.id
        AND s.created_at BETWEEN ? AND ?
        AND s.deleted_at IS NULL
        AND (s.is_spam IS NULL OR s.is_spam = 0)
        AND s.status <> 'spam'
       GROUP BY c.id, c.name ORDER BY c.display_order`, range
    );

    // Theo ngày (biểu đồ đường)
    const [byDay] = await pool.query(
      `SELECT ${ngayVNSql('created_at')} AS day, COUNT(*) AS total
       FROM submissions
       WHERE created_at BETWEEN ? AND ?
         AND deleted_at IS NULL
         AND (is_spam IS NULL OR is_spam = 0)
         AND status <> 'spam'
       GROUP BY day ORDER BY day`, range
    );

    /* Theo khung giờ trong ngày (0-23h) — phục vụ bố trí ca trực.
       Khung giờ theo giờ Việt Nam — kho lưu giờ UTC (BUG-068, lib/gio-vn.js) —
       khớp với cách "Theo ngày" ở trên đang làm. */
    const [byHour] = await pool.query(
      `SELECT ${gioVNSql('created_at')} AS hour, COUNT(*) AS total
       FROM submissions
       WHERE created_at BETWEEN ? AND ?
         AND deleted_at IS NULL
         AND (is_spam IS NULL OR is_spam = 0)
         AND status <> 'spam'
       GROUP BY hour ORDER BY hour`, range
    );

    /* Theo thứ trong tuần (ngày VN) — 1=Chủ nhật...7=Thứ bảy (chuẩn DAYOFWEEK của MySQL) */
    const [byWeekday] = await pool.query(
      `SELECT ${thuVNSql('created_at')} AS weekday, COUNT(*) AS total
       FROM submissions
       WHERE created_at BETWEEN ? AND ?
         AND deleted_at IS NULL
         AND (is_spam IS NULL OR is_spam = 0)
         AND status <> 'spam'
       GROUP BY weekday ORDER BY weekday`, range
    );

    // Theo địa bàn
    const [byWard] = await pool.query(
      `SELECT w.name AS ward, COUNT(s.id) AS total
       FROM wards w LEFT JOIN submissions s
         ON s.ward_id = w.id
        AND s.created_at BETWEEN ? AND ?
        AND s.deleted_at IS NULL
        AND (s.is_spam IS NULL OR s.is_spam = 0)
        AND s.status <> 'spam'
       GROUP BY w.id, w.name ORDER BY total DESC`, range
    );

    // Hiệu suất cán bộ
    const [byStaff] = await pool.query(
      `SELECT st.full_name AS staff, COUNT(s.id) AS assigned,
              SUM(s.status='resolved') AS resolved
       FROM staff st LEFT JOIN submissions s
         ON s.assigned_to = st.id
        AND s.created_at BETWEEN ? AND ?
        AND s.deleted_at IS NULL
        AND (s.is_spam IS NULL OR s.is_spam = 0)
        AND s.status <> 'spam'
       WHERE st.is_active = TRUE
       GROUP BY st.id, st.full_name ORDER BY assigned DESC`, range
    );

    res.json({ from, to, overview, byCategory, byDay, byHour, byWeekday, byWard, byStaff });
  } catch (err) {
    console.error('Lỗi báo cáo:', err.message);
    res.status(500).json({ error: 'Lỗi máy chủ khi tổng hợp báo cáo.' });
  }
});

/** GET /api/admin/reports/map — dữ liệu bản đồ điểm nóng */
async function banDoDiemNong(req, res) {
  try {
    /* ------------------------------------------------------------------
       KHUNG THỜI GIAN

       Trước đây bản đồ gộp TOÀN BỘ lịch sử. Một địa bàn có nhiều vụ từ năm
       ngoái, đã giải quyết xong hết, vẫn hiện đỏ y như địa bàn đang có vụ
       việc tuần này. Như vậy không còn là "điểm nóng" mà chỉ là bảng cộng
       dồn — lãnh đạo nhìn vào không biết nên dồn lực vào đâu.

       Nay lọc theo số ngày gần nhất. Mặc định 30 ngày.
       ngay = 0 nghĩa là xem toàn bộ lịch sử (giữ cách xem cũ).
       ------------------------------------------------------------------ */
    const ngay = Math.min(Math.max(parseInt(req.query.ngay, 10) || 30, 0), 3650);
    const haiKy = ngay * 2;
    const loc = ngay > 0 ? 'AND s.created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)' : '';
    const phamVi = await dieuKienXem(req.staff, 's');

    const [rows] = await pool.query(
      `SELECT w.id, w.name, w.lat, w.lng,
              COUNT(s.id) AS total,
              SUM(s.status IN ('received','processing')) AS pending,
              SUM(s.status IN ('received','processing') AND s.deadline_at < NOW()) AS overdue,
              SUM(c.code = 'to_giac')   AS to_giac,
              SUM(c.code = 'khieu_nai') AS khieu_nai,
              SUM(c.code = 'phan_anh')  AS phan_anh,
              SUM(c.code = 'de_xuat')   AS de_xuat,
              SUM(s.urgency = 'urgent') AS khan_cap,
              MAX(s.created_at)         AS gan_nhat,
              /* Kỳ liền trước — áp cùng điều kiện xem (dieuKienXem) & loại rác/thùng rác
                 để cán bộ thường không đoán được sự xuất hiện của tố giác mật theo địa bàn. */
              (SELECT COUNT(*) FROM submissions s
                WHERE s.ward_id = w.id
                  AND s.deleted_at IS NULL
                  AND (s.is_spam IS NULL OR s.is_spam = 0)
                  AND s.status <> 'spam'
                  AND ${phamVi.sql}
                  AND ? > 0
                  AND s.created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
                  AND s.created_at <  DATE_SUB(NOW(), INTERVAL ? DAY)
              ) AS ky_truoc
       FROM wards w
       LEFT JOIN submissions s
              ON s.ward_id = w.id
             AND s.deleted_at IS NULL
             AND (s.is_spam IS NULL OR s.is_spam = 0)
             AND s.status <> 'spam'
             AND ${phamVi.sql}
             ${loc}
       LEFT JOIN categories c ON c.id = s.category_id
       GROUP BY w.id, w.name, w.lat, w.lng
       ORDER BY total DESC`,
      [
        ...phamVi.params,
        ...(ngay > 0 ? [ngay, haiKy, ngay] : [0, 0, 0]),
        ...phamVi.params,
        ...(ngay > 0 ? [ngay] : []),
      ]
    );
    res.json(rows.map((r) => ({
      ...r,
      lat: Number(r.lat),
      lng: Number(r.lng),
      total: Number(r.total),
      pending: Number(r.pending || 0),
      overdue: Number(r.overdue || 0),
      to_giac: Number(r.to_giac || 0),
      khieu_nai: Number(r.khieu_nai || 0),
      phan_anh: Number(r.phan_anh || 0),
      de_xuat: Number(r.de_xuat || 0),
      khan_cap: Number(r.khan_cap || 0),
      gan_nhat: r.gan_nhat || null,
      ky_truoc: Number(r.ky_truoc || 0),
    })));
    /* Nhật ký: xem bản đồ điểm nóng lộ toàn cảnh phân bố vụ việc theo địa bàn
       — thao tác nhạy cảm, ghi lại ai xem, khoảng thời gian nào. */
    ghiNhatKy(pool, req, {
      hanhDong: 'view_map',
      chiTiet: { soNgay: ngay, tuNgay: req.query.from || null, denNgay: req.query.to || null },
    });
  } catch (err) {
    console.error('Lỗi bản đồ:', err.message);
    res.status(500).json({ error: 'Lỗi máy chủ khi tải bản đồ điểm nóng.' });
  }
}

/**
 * GET /api/admin/reports/details?from=&to=
 * DANH SÁCH Ý KIẾN CHI TIẾT trong khoảng thời gian — cho sheet Excel nộp lãnh đạo.
 * Danh tính CHE SẴN (không xuất tên/SĐT đầy đủ ra file).
 */
router.get('/details', choKhoLau, async (req, res) => {
  try {
    const from = req.query.from || '2000-01-01';
    const to = req.query.to || '2100-01-01';
    /* BUG-068: ngày Việt Nam -> mốc 00:00 giờ VN (cột lưu giờ UTC) */
    const dau = dauNgayVN(from);
    const dauNgayCuoi = dauNgayVN(to);
    if (!dau || !dauNgayCuoi) return res.status(400).json({ error: 'Ngày phải theo dạng YYYY-MM-DD.' });

    /* Chỉ lãnh đạo mới tới được đây, và lãnh đạo xem được mọi hồ sơ (ADR-003
       §1). Vẫn AND điều kiện phạm vi: tệp xuất là đường rò lớn nhất — phải
       cùng phạm vi với trang chi tiết dù chính sách đổi thế nào (BUG-009). */
    const phamVi = await dieuKienXem(req.staff);
    const [rows] = await pool.query(
      `SELECT s.tracking_code, s.status, s.is_anonymous, s.created_at, s.deadline_at,
              s.ai_processed_content, s.original_content, s.sender_name,
              c.name AS category_name, w.name AS ward_name, st.full_name AS staff_name
       FROM submissions s
       LEFT JOIN categories c ON c.id = s.category_id
       LEFT JOIN wards w      ON w.id = s.ward_id
       LEFT JOIN staff st     ON st.id = s.assigned_to
       WHERE s.created_at BETWEEN ? AND DATE_ADD(?, INTERVAL 1 DAY)
         AND s.deleted_at IS NULL
         AND (s.is_spam IS NULL OR s.is_spam = 0)
         AND s.status NOT IN ('spam')
         AND ${phamVi.sql}
       ORDER BY s.created_at DESC
       LIMIT 2000`,
      [dau, dauNgayCuoi, ...phamVi.params]
    );

    const STATUS_VN = {
      pending_review: 'Chờ kiểm duyệt',
      received: 'Đã tiếp nhận',
      processing: 'Đang xử lý',
      resolved: 'Đã giải quyết',
      rejected: 'Từ chối',
    };

    /* Nhật ký TRƯỚC khi trả (ADR-003 việc 9): một lần tải mang gần như toàn bộ
       dữ liệu nghiệp vụ ra ngoài. Ghi không được thì không xuất — trước đây ghi
       SAU khi đã trả, lỗi ghi thì dữ liệu đã ra mà không có dấu vết. */
    await ghiNhatKyTruoc(pool, req, {
      hanhDong: 'export_data',
      chiTiet: { tuNgay: req.query.from || null, denNgay: req.query.to || null, soDong: rows.length },
    });

    res.json(
      rows.map((r) => ({
        trackingCode: r.tracking_code,
        content: String(r.ai_processed_content || r.original_content || '').slice(0, 300),
        category: r.category_name || '',
        ward: r.ward_name || '',
        status: STATUS_VN[r.status] || r.status,
        sender: r.is_anonymous ? 'Ẩn danh' : maskName(decrypt(r.sender_name)),
        staff: r.staff_name || '(chưa phân công)',
        createdAt: r.created_at,
        deadlineAt: r.deadline_at,
        overdue: r.deadline_at && ['received', 'processing'].includes(r.status)
          ? new Date(r.deadline_at) < new Date() : false,
      }))
    );
  } catch (err) {
    console.error('Lỗi báo cáo chi tiết:', err.message);
    res.status(500).json({ error: 'Lỗi máy chủ khi tải danh sách chi tiết.' });
  }
});

export default router;
