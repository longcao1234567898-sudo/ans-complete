/** Thống kê tổng quan cho dashboard cán bộ */
import { Router } from 'express';
import { pool } from '../../db.js';
import { requireAuth } from '../../middleware/auth.js';
import { decrypt, maskName } from '../../lib/crypto.js';
import { dieuKienXem, dieuKienNhomXem } from '../../lib/pham-vi-ho-so.js';
import { laLanhDao } from '../../lib/vai-tro.js';
import { PHUT_CUA_SO } from '../../lib/dot-bien.js';
/* BUG-065: xuất / thống kê được chờ kho lâu hơn yêu cầu web thường (lib/han-cho-kho.js) */
import { choKhoLau } from '../../lib/han-cho-kho.js';
import { dauHomNayVN, soNgayVNSql } from '../../lib/gio-vn.js';

const router = Router();
router.use(requireAuth);

/** Nhóm sự kiện chưa xem cho bảng điều hành. Cùng luật với trang nhóm sự kiện:
 *  nhóm chứa hồ sơ người xem không được đọc thì ẩn cả nhóm (BUG-009). */
async function nhomChuaXem(staff) {
  const phamVi = await dieuKienNhomXem(staff);
  const [rows] = await pool.query(
    `SELECT g.id, g.submission_count, g.last_reported_at,
            w.name AS ward_name, c.name AS category_name,
            LEFT(s.original_content, 90) AS preview
     FROM incident_groups g
     LEFT JOIN wards w ON w.id = g.ward_id
     LEFT JOIN categories c ON c.id = g.category_id
     LEFT JOIN submissions s ON s.id = g.first_submission_id
     WHERE g.acknowledged = FALSE AND g.submission_count >= 2
       AND ${phamVi.sql}
     ORDER BY g.submission_count DESC, g.last_reported_at DESC
     LIMIT 5`,
    phamVi.params
  );
  return rows;
}

/** GET /api/admin/dashboard/stats */
router.get('/stats', choKhoLau, async (req, res) => {
  try {
    /* Mọi khối liệt kê hồ sơ, và các thẻ điều hành bấm sang danh sách, chỉ đếm
       và hiện hồ sơ người xem được đọc (BUG-009). Bỏ ở thẻ thì thẻ nói "3 việc
       chưa phân công" mà bấm vào danh sách chỉ ra 1. */
    const phamVi = await dieuKienXem(req.staff);
    /* BUG-068: "hôm nay" là ngày Việt Nam — so cột thô với 00:00 giờ VN hôm nay */
    const homNay = dauHomNayVN();
    let overview;
    try {
      const [[ov]] = await pool.query(
        `SELECT COUNT(*) AS total_submissions,
                COALESCE(SUM(s.status = 'received'), 0) AS pending_count,
                COALESCE(SUM(s.status = 'processing'), 0) AS processing_count,
                COALESCE(SUM(s.status = 'resolved'), 0) AS resolved_count,
                COALESCE(SUM(s.status = 'rejected'), 0) AS rejected_count,
                COALESCE(SUM(s.is_flagged = 1), 0) AS flagged_count,
                COALESCE(SUM(s.created_at >= ?), 0) AS today_count
           FROM submissions s
          WHERE s.deleted_at IS NULL
            AND (s.is_spam IS NULL OR s.is_spam = 0)
            AND s.status <> 'spam'
            AND ${phamVi.sql}`,
        [homNay, ...phamVi.params]
      );
      const [[stCount]] = await pool.query('SELECT COUNT(*) AS active_staff_count FROM staff WHERE is_active = TRUE');
      overview = { ...ov, active_staff_count: Number(stCount?.active_staff_count || 0) };
    } catch {
      const [[ov2]] = await pool.query(
        `SELECT COUNT(*) AS total_submissions,
                COALESCE(SUM(s.status = 'received'), 0) AS pending_count,
                COALESCE(SUM(s.status = 'processing'), 0) AS processing_count,
                COALESCE(SUM(s.status = 'resolved'), 0) AS resolved_count,
                COALESCE(SUM(s.status = 'rejected'), 0) AS rejected_count,
                COALESCE(SUM(s.is_flagged = 1), 0) AS flagged_count,
                COALESCE(SUM(s.created_at >= ?), 0) AS today_count
           FROM submissions s
          WHERE s.deleted_at IS NULL
            AND s.status <> 'spam'
            AND ${phamVi.sql}`,
        [homNay, ...phamVi.params]
      );
      const [[stCount]] = await pool.query('SELECT COUNT(*) AS active_staff_count FROM staff WHERE is_active = TRUE');
      overview = { ...ov2, active_staff_count: Number(stCount?.active_staff_count || 0) };
    }

    /* ---------------------------------------------------------------------
       BA CON SỐ ĐIỀU HÀNH — thứ trưởng phòng cần biết ngay khi mở máy

       View vw_dashboard_stats chỉ đếm theo TRẠNG THÁI (đã tiếp nhận, đang xử
       lý, đã giải quyết...). Nhưng câu hỏi thật của người chỉ huy không phải
       "có bao nhiêu đơn đang xử lý" mà là:
           · Có việc nào ĐÃ TRỄ HẠN chưa?          -> phải giải trình
           · Có việc nào SẮP TRỄ trong 3 ngày tới?  -> còn kịp cứu
           · Có việc nào CHƯA AI NHẬN?             -> đang rơi vào khoảng trống

       Con số thứ ba quan trọng nhất mà hay bị bỏ quên: đơn đã tiếp nhận nhưng
       chưa phân công cho ai thì không ai thấy mình có trách nhiệm, cứ nằm đó
       tới lúc quá hạn mới lộ ra.
       --------------------------------------------------------------------- */
    let dieuHanh = { qua_han: 0, sap_han: 0, chua_phan_cong: 0 };
    try {
      const [[dh]] = await pool.query(
        `SELECT
           SUM(s.status IN ('received','processing')
               AND s.deadline_at IS NOT NULL
               AND s.deadline_at < NOW())                        AS qua_han,
           SUM(s.status IN ('received','processing')
               AND s.deadline_at IS NOT NULL
               AND s.deadline_at >= NOW()
               AND s.deadline_at <= DATE_ADD(NOW(), INTERVAL 3 DAY)) AS sap_han,
           SUM(s.status IN ('received','processing')
               AND s.assigned_to IS NULL)                        AS chua_phan_cong,
           SUM(s.status IN ('received','processing')
               AND s.urgency = 'urgent')                         AS khan_cap
         FROM submissions s
         WHERE s.deleted_at IS NULL
           AND (s.is_spam IS NULL OR s.is_spam = 0)
           AND ${phamVi.sql}`,
        phamVi.params
      );
      dieuHanh = {
        qua_han: Number(dh?.qua_han || 0),
        sap_han: Number(dh?.sap_han || 0),
        chua_phan_cong: Number(dh?.chua_phan_cong || 0),
        khan_cap: Number(dh?.khan_cap || 0),
      };
    } catch (e) {
      /* Cột is_spam chưa có (chưa chạy nang_cap_v12.sql) -> thử lại không lọc.
         Thà thiếu một điều kiện còn hơn cả khối số liệu trắng trơn. */
      try {
        const [[dh2]] = await pool.query(
          `SELECT
             SUM(status IN ('received','processing') AND deadline_at < NOW())     AS qua_han,
             SUM(status IN ('received','processing') AND deadline_at >= NOW()
                 AND deadline_at <= DATE_ADD(NOW(), INTERVAL 3 DAY))              AS sap_han,
             SUM(status IN ('received','processing') AND assigned_to IS NULL)     AS chua_phan_cong,
             SUM(status IN ('received','processing') AND urgency = 'urgent')      AS khan_cap
           FROM submissions s WHERE deleted_at IS NULL AND ${phamVi.sql}`,
          phamVi.params
        );
        dieuHanh = {
          qua_han: Number(dh2?.qua_han || 0),
          sap_han: Number(dh2?.sap_han || 0),
          chua_phan_cong: Number(dh2?.chua_phan_cong || 0),
          khan_cap: Number(dh2?.khan_cap || 0),
        };
      } catch { /* để mặc định 0 */ }
    }
    let byCategory = [];
    try {
      const [rowsCat] = await pool.query(
        `SELECT c.id, c.code, c.name,
                COUNT(s.id) AS total_count,
                COALESCE(SUM(CASE WHEN s.status = 'received' THEN 1 ELSE 0 END), 0) AS received_count,
                COALESCE(SUM(CASE WHEN s.status = 'processing' THEN 1 ELSE 0 END), 0) AS processing_count,
                COALESCE(SUM(CASE WHEN s.status = 'resolved' THEN 1 ELSE 0 END), 0) AS resolved_count,
                COALESCE(SUM(CASE WHEN s.status = 'rejected' THEN 1 ELSE 0 END), 0) AS rejected_count
           FROM categories c
           LEFT JOIN submissions s
                  ON s.category_id = c.id
                 AND s.deleted_at IS NULL
                 AND (s.is_spam IS NULL OR s.is_spam = 0)
                 AND s.status <> 'spam'
                 AND ${phamVi.sql}
          GROUP BY c.id, c.code, c.name`,
        phamVi.params
      );
      byCategory = rowsCat;
    } catch {
      const [rowsCat] = await pool.query(
        `SELECT c.id, c.code, c.name,
                COUNT(s.id) AS total_count,
                COALESCE(SUM(CASE WHEN s.status = 'received' THEN 1 ELSE 0 END), 0) AS received_count,
                COALESCE(SUM(CASE WHEN s.status = 'processing' THEN 1 ELSE 0 END), 0) AS processing_count,
                COALESCE(SUM(CASE WHEN s.status = 'resolved' THEN 1 ELSE 0 END), 0) AS resolved_count,
                COALESCE(SUM(CASE WHEN s.status = 'rejected' THEN 1 ELSE 0 END), 0) AS rejected_count
           FROM categories c
           LEFT JOIN submissions s
                  ON s.category_id = c.id
                 AND s.deleted_at IS NULL
                 AND s.status <> 'spam'
                 AND ${phamVi.sql}
          GROUP BY c.id, c.code, c.name`,
        phamVi.params
      );
      byCategory = rowsCat;
    }
    const [recent] = await pool.query(
      `SELECT s.tracking_code, s.status, s.sender_name, c.name AS category_name, s.created_at
       FROM submissions s LEFT JOIN categories c ON s.category_id = c.id
       WHERE s.deleted_at IS NULL
         AND (s.is_spam IS NULL OR s.is_spam = 0)
         AND s.status <> 'spam'
         AND ${phamVi.sql}
       ORDER BY s.created_at DESC LIMIT 8`,
      phamVi.params
    );
    /* DANH SÁCH VIỆC QUÁ HẠN / SẮP HẠN — hiện thẳng trên dashboard.
       Trước đây chỉ đếm số rồi bắt cán bộ bấm sang trang khác mới xem được.
       Giờ mở dashboard là thấy ngay việc nào cần làm gấp.
       Sắp xếp: khẩn cấp trước, rồi tới quá hạn lâu nhất. */
    let canGap = [];
    try {
      const [rows] = await pool.query(
        `SELECT s.id, s.tracking_code, s.original_content, s.urgency, s.status,
                s.deadline_at, c.name AS category_name,
                st.full_name AS assigned_name,
                ${soNgayVNSql('NOW()', 's.deadline_at')} AS so_ngay_qua_han
         FROM submissions s
         LEFT JOIN categories c ON c.id = s.category_id
         LEFT JOIN staff st ON st.id = s.assigned_to
         WHERE s.status IN ('received','processing')
           AND s.deleted_at IS NULL
           AND (s.is_spam IS NULL OR s.is_spam = 0)
           AND s.deadline_at IS NOT NULL
           AND s.deadline_at < NOW() + INTERVAL 3 DAY
           AND ${phamVi.sql}
         ORDER BY FIELD(s.urgency,'urgent','important','normal'), s.deadline_at ASC
         LIMIT 10`,
        phamVi.params
      );
      canGap = rows.map((r) => ({
        ...r,
        // Rút gọn nội dung, cán bộ chỉ cần nhìn lướt là biết việc gì
        preview: String(r.original_content || '').slice(0, 90),
        quaHan: Number(r.so_ngay_qua_han) > 0,
        soNgay: Math.abs(Number(r.so_ngay_qua_han) || 0),
      }));
    } catch (e) {
      console.warn('Bỏ qua danh sách việc cần gấp:', e.message);
    }

    /* NHÓM SỰ KIỆN TRÙNG LẶP CHƯA XEM — "nhiều người cùng báo 1 vụ việc".
       Xem server/src/lib/duplicate.js -> timSuKienTrung() để biết cách gộp. */
    let nhomTrungLap = [];
    try {
      nhomTrungLap = await nhomChuaXem(req.staff);
    } catch (e) {
      console.warn('Bỏ qua nhóm sự kiện trùng lặp:', e.message); // chưa chạy nang_cap_v11.sql
    }

    // SLA — cảnh báo quá hạn / sắp hết hạn / chưa phân công theo đúng phạm vi người xem
    let sla = { overdue_count: 0, near_due_count: 0, unassigned_count: 0, pending_review_count: 0 };
    try {
      const [[row]] = await pool.query(
        `SELECT
           COALESCE(SUM(s.status IN ('received','processing') AND s.deadline_at IS NOT NULL AND s.deadline_at < NOW()), 0) AS overdue_count,
           COALESCE(SUM(s.status IN ('received','processing') AND s.deadline_at IS NOT NULL AND s.deadline_at >= NOW() AND s.deadline_at < NOW() + INTERVAL 3 DAY), 0) AS near_due_count,
           COALESCE(SUM(s.status IN ('received','processing') AND s.assigned_to IS NULL), 0) AS unassigned_count,
           COALESCE(SUM(s.status = 'pending_review'), 0) AS pending_review_count
         FROM submissions s
         WHERE s.deleted_at IS NULL
           AND (s.is_spam IS NULL OR s.is_spam = 0)
           AND s.status <> 'spam'
           AND ${phamVi.sql}`,
        phamVi.params
      );
      if (row) sla = row;
    } catch { /* bỏ qua nếu thiếu cột */ }

    // Che tên người gửi ở danh sách gần đây
    const recentSafe = recent.map((r) => ({ ...r, sender_name: maskName(decrypt(r.sender_name)) }));

    res.json({ overview, byCategory, recent: recentSafe, sla, dieuHanh, canGap, nhomTrungLap });
  } catch (err) {
    console.error('Lỗi thống kê:', err.message);
    res.status(500).json({ error: 'Lỗi máy chủ.' });
  }
});

/**
 * GET /api/admin/dashboard/canh-bao-dot-bien — CẢNH BÁO SỐ ĐƠN ĐỘT BIẾN (ADR-003 việc 25)
 * Cảnh báo trong 24 giờ qua, mỗi cảnh báo kèm các tin của địa bàn đó trong
 * khung 30 phút trước lúc báo.
 *
 * PHẠM VI: danh sách tin AND điều kiện xem; số đếm là số tin NGƯỜI XEM thấy.
 * Cán bộ chỉ thấy cảnh báo khi riêng số tin mình xem được đã chạm ngưỡng —
 * ngưỡng tối thiểu là số công khai, hiện một cảnh báo mà mình chỉ đọc được dưới
 * ngưỡng là nói "có tin bạn không được xem" (kiểu rò của BUG-009).
 */
router.get('/canh-bao-dot-bien', async (req, res) => {
  try {
    const [ds] = await pool.query(
      `SELECT cb.id, cb.ward_id, cb.so_tin, cb.nguong, cb.created_at, w.name AS ward_name
         FROM canh_bao_dot_bien cb LEFT JOIN wards w ON w.id = cb.ward_id
        WHERE cb.created_at > NOW() - INTERVAL 24 HOUR
        ORDER BY cb.created_at DESC
        LIMIT 20`
    );
    const phamVi = await dieuKienXem(req.staff);
    const lanhDao = laLanhDao(req.staff);
    const data = [];
    for (const cb of ds) {
      const [tin] = await pool.query(
        `SELECT s.id, s.tracking_code, s.status, s.urgency, s.created_at, LEFT(s.original_content, 120) AS xem_truoc
           FROM submissions s
          WHERE s.ward_id = ?
            AND s.deleted_at IS NULL
            AND (s.is_spam IS NULL OR s.is_spam = 0)
            AND s.status <> 'spam'
            AND s.created_at > DATE_SUB(?, INTERVAL ? MINUTE) AND s.created_at <= ?
            AND ${phamVi.sql}
          ORDER BY s.created_at ASC
          LIMIT 100`,
        [cb.ward_id, cb.created_at, PHUT_CUA_SO, cb.created_at, ...phamVi.params]
      );
      if (!lanhDao && tin.length < Number(cb.nguong)) continue;
      data.push({ ...cb, so_tin: lanhDao ? Number(cb.so_tin) : tin.length, tin });
    }
    res.json({ data });
  } catch (err) {
    /* Chưa chạy nang_cap_v30.sql: không có cảnh báo nào, trang tổng quan vẫn chạy */
    if (/canh_bao_dot_bien/.test(String(err.message))) return res.json({ data: [] });
    console.error('Lỗi cảnh báo đột biến:', err.message);
    res.status(500).json({ error: 'Lỗi máy chủ.' });
  }
});

export default router;
