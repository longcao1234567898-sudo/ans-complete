/**
 * THÙNG RÁC — nơi chứa tin đã bị đánh dấu "Tin rác".
 *
 * VÌ SAO CẦN: cán bộ lỡ tay bấm nhầm là mất luôn tin báo của bà con.
 * Tin vào thùng rác được GIỮ 7 NGÀY, trong thời gian đó khôi phục lại được.
 * Quá 7 ngày hệ thống tự xoá vĩnh viễn NỘI DUNG + DANH TÍNH (đỡ phình database);
 * khung hồ sơ, ghi chú nội bộ, lịch sử trạng thái giữ lại (BUG-076, SEC-DEC-076).
 *
 * Route nằm sau requireAuth -> chỉ cán bộ đăng nhập mới gọi được.
 */
import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { ghiNhatKy, ghiNhatKyTruoc } from '../../lib/helpers.js';
import { pool } from '../../db.js';
import { dieuKienXem } from '../../lib/pham-vi-ho-so.js';
import { laLanhDao } from '../../lib/vai-tro.js';
import { coCotSangLoc } from '../../lib/sang-loc.js';
import { soNgayVNSql } from '../../lib/gio-vn.js';
import {
  coCotXoaHan, xoaVinhVienGiuDauVet, donConCuaKhung, LOI_THIEU_V44,
} from '../../lib/xoa-vinh-vien.js';

const router = Router();

/* 🔒 Bắt buộc đăng nhập.
   Trước đây file này import requireAuth nhưng KHÔNG BAO GIỜ GỌI, khiến toàn bộ
   đường dẫn ở đây mở cho bất kỳ ai trên Internet. /api/admin đã chặn chung ở
   routes/admin/index.js, dòng này là lớp thứ hai — phòng khi router được gắn
   ở chỗ khác. */
router.use(requireAuth);

const GIU_NGAY = 7; // số ngày giữ trong thùng rác trước khi xoá hẳn

/**
 * Tự dọn tin quá hạn giữ. Gọi mỗi lần cán bộ mở thùng rác —
 * đơn giản hơn dựng cron job, mà vẫn bảo đảm dữ liệu không tồn mãi.
 *
 * BUG-076: "dọn" là xoá NỘI DUNG + DANH TÍNH, giữ khung, ghi chú nội bộ, lịch sử
 * (lib/xoa-vinh-vien.js). Mỗi hồ sơ một dòng nhật ký, ghi TRƯỚC — ghi không được thì
 * hồ sơ đó không bị dọn (ADR-003). Người mở thùng rác là người kích hoạt nên đứng tên
 * dòng nhật ký; người đưa tin vào thùng rác ghi ở chi tiết.
 *
 * Tin TỐ GIÁC không bao giờ tự dọn, dù vào thùng rác bằng nút nào (Tin rác ở bảng xử lý,
 * ở hàng sàng lọc, ở hàng kiểm duyệt ẩn danh, Tin giả) hay từ trước bản vá: chờ lãnh đạo
 * khôi phục hoặc xoá tay (ADR-003 — một lần bấm không được làm mất tố giác thật). Xét
 * theo lĩnh vực LÚC DỌN, không chỉ theo cờ giu_cho_lanh_dao đặt lúc bấm.
 */
async function donRacQuaHan(req) {
  let soDaDon = 0;
  try {
    if (!(await coCotXoaHan(pool))) {
      console.warn(`🗑️  Chưa tự dọn thùng rác: ${LOI_THIEU_V44}`);
      return 0;
    }
    await donConCuaKhung(pool);
    const [ds] = await pool.query(
      `SELECT s.id, s.tracking_code, s.deleted_by, s.deleted_at, c.code AS nhom
         FROM submissions s
         LEFT JOIN categories c ON c.id = s.category_id
        WHERE s.deleted_at IS NOT NULL
          AND s.xoa_han_luc IS NULL
          AND s.deleted_at < NOW() - INTERVAL ? DAY
          AND s.giu_cho_lanh_dao = 0
          AND COALESCE(c.code, '') <> 'to_giac'
        ORDER BY s.deleted_at
        LIMIT 200`,
      [GIU_NGAY]
    );
    for (const hs of ds) {
      try {
        await ghiNhatKyTruoc(pool, req, {
          hanhDong: 'trash_auto_purge', loaiDoiTuong: 'submission', doiTuongId: Number(hs.id),
          chiTiet: { maTraCuu: hs.tracking_code, nhom: hs.nhom ?? null, nguoiDanhRac: hs.deleted_by ?? null },
        });
      } catch (e) {
        console.warn(`Không ghi được nhật ký tự dọn hồ sơ #${hs.id} — KHÔNG dọn hồ sơ này:`, e.message);
        continue;
      }
      if (await xoaVinhVienGiuDauVet(pool, Number(hs.id))) soDaDon += 1;
    }
    if (soDaDon > 0) {
      console.log(`🗑️  Đã tự xoá nội dung ${soDaDon} tin quá ${GIU_NGAY} ngày trong thùng rác (giữ ghi chú, lịch sử)`);
    }
  } catch (err) {
    console.warn('Dọn thùng rác lỗi:', err.message);
  }
  return soDaDon;
}

/** GET /api/admin/trash — danh sách tin trong thùng rác */
router.get('/', async (req, res) => {
  try {
    const autoDeleted = await donRacQuaHan(req);
    /* Khung đã xoá vĩnh viễn (BUG-076) không còn là "tin trong thùng rác" */
    const boKhung = (await coCotXoaHan(pool)) ? 'AND s.xoa_han_luc IS NULL' : '';

    /* Vào thùng rác không làm hồ sơ Mật hết Mật (BUG-009) */
    const phamVi = await dieuKienXem(req.staff);
    const [rows] = await pool.query(
      `SELECT s.id, s.tracking_code, s.original_content, s.ai_processed_content,
              s.is_anonymous, s.created_at, s.deleted_at,
              st.full_name AS deleted_by_name,
              c.name AS category_name, c.code AS category_code,
              ${soNgayVNSql('s.deleted_at', 'NOW()')} + ? AS days_left
       FROM submissions s
       LEFT JOIN staff st ON st.id = s.deleted_by
       LEFT JOIN categories c ON c.id = s.category_id
       WHERE s.deleted_at IS NOT NULL ${boKhung}
         AND ${phamVi.sql}
       ORDER BY s.deleted_at DESC
       LIMIT 200`,
      [GIU_NGAY, ...phamVi.params]
    );

    res.json({
      items: rows.map((r) => {
        const toanVan = String(r.ai_processed_content || r.original_content || '');
        return {
          ...r,
          // Nội dung rút gọn để hiện trong danh sách
          preview: toanVan.slice(0, 200),
          /* Toàn văn để cán bộ bấm "Xem chi tiết" đọc ngay tại chỗ, khỏi phải
             khôi phục tin ra mới đọc được. Giới hạn 5000 ký tự cho nhẹ — dài
             hơn thế thì khôi phục rồi mở trang chi tiết. */
          noiDungDayDu: toanVan.slice(0, 5000),
          coBiCat: toanVan.length > 5000,
          daysLeft: Math.max(0, Number(r.days_left) || 0),
        };
      }),
      keepDays: GIU_NGAY,
      autoDeleted,
    });
  } catch (err) {
    /* ---------------------------------------------------------------------
       BÁO RÕ LỖI GÌ, KHÔNG CHỈ "Lỗi máy chủ"

       Câu "Lỗi máy chủ" chung chung khiến không ai lần ra được nguyên nhân —
       cán bộ chỉ biết hỏng, quản trị viên cũng không biết sửa từ đâu.

       Hai nguyên nhân hay gặp nhất đều đoán được từ nội dung lỗi:
         · Thiếu bảng/cột  -> chưa chạy tệp nâng cấp SQL
         · Ràng buộc khoá ngoại -> có lệnh xoá hồ sơ đi vòng lib/xoa-vinh-vien.js
           (ghi chú, lịch sử giữ khoá RESTRICT — BUG-076)
       --------------------------------------------------------------------- */
    const m = String(err.message || '');
    console.error('Lỗi thùng rác:', m);
    res.status(500).json({ error: 'Lỗi máy chủ khi tải thùng rác.' });
  }
});

/** POST /api/admin/trash/:id/restore — khôi phục về hàng chờ kiểm duyệt */
router.post('/:id/restore', async (req, res) => {
  try {
    const phamVi = await dieuKienXem(req.staff, '');   // BUG-009
    /* Khung đã xoá vĩnh viễn không khôi phục được — nội dung không còn (BUG-076) */
    const boKhung = (await coCotXoaHan(pool)) ? 'AND xoa_han_luc IS NULL' : '';
    const [rows] = await pool.query(
      `SELECT id, is_anonymous FROM submissions WHERE id = ? AND deleted_at IS NOT NULL ${boKhung} AND ${phamVi.sql}`,
      [req.params.id, ...phamVi.params]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Không tìm thấy tin trong thùng rác (có thể đã bị xoá hẳn).' });
    }

    // Tin ẩn danh -> trả về hàng chờ kiểm duyệt để xét lại
    // Tin thường  -> trả về trạng thái đã tiếp nhận
    const newStatus = rows[0].is_anonymous ? 'pending_review' : 'received';

    /* Khôi phục phải gỡ cờ is_spam = 0 (và giu_cho_lanh_dao = 0 nếu có) để hồ sơ
       hiện lại trên hàng sàng lọc / bảng xử lý. Lịch sử + nhật ký vẫn ghi giữ
       dấu vết để xetDonGayKhoa không cho làm mới khoá khi đánh rác lại (R7/D5/N2). */
    /* Điều kiện "còn trong thùng rác, chưa xoá vĩnh viễn" nhắc lại NGAY TRONG câu UPDATE
       (BUG-076): xoá vĩnh viễn chạy xen giữa câu SELECT trên và câu này thì câu này chạm
       0 dòng — không làm "sống lại" một khung hồ sơ đã bị xoá nội dung. */
    let r;
    if (await coCotSangLoc()) {
      [r] = await pool.query(
        `UPDATE submissions
         SET deleted_at = NULL, deleted_by = NULL, status = ?, is_spam = 0, giu_cho_lanh_dao = 0
         WHERE id = ? AND deleted_at IS NOT NULL ${boKhung}`,
        [newStatus, req.params.id]
      );
    } else {
      try {
        [r] = await pool.query(
          `UPDATE submissions
           SET deleted_at = NULL, deleted_by = NULL, status = ?, is_spam = 0
           WHERE id = ? AND deleted_at IS NOT NULL ${boKhung}`,
          [newStatus, req.params.id]
        );
      } catch (e) {
        if (!/is_spam/i.test(String(e?.message || ''))) throw e;
        [r] = await pool.query(
          `UPDATE submissions
           SET deleted_at = NULL, deleted_by = NULL, status = ?
           WHERE id = ? AND deleted_at IS NOT NULL ${boKhung}`,
          [newStatus, req.params.id]
        );
      }
    }
    if (!r || r.affectedRows === 0) {
      return res.status(404).json({ error: 'Không tìm thấy tin trong thùng rác (có thể đã bị xoá hẳn).' });
    }

    /* Ghi nhật ký qua ghiNhatKy: cột details là JSON, ghi chuỗi trần thì MySQL
       từ chối cả câu — lỗi bị nuốt, nhật ký mất dòng (trước đây vẫn thế).
       req.staff LUÔN tồn tại (requireAuth ở router cha) -> ghi được đích danh. */
    await ghiNhatKy(pool, req, {
      hanhDong: 'trash_restore', loaiDoiTuong: 'submission', doiTuongId: Number(req.params.id),
      chiTiet: { trangThaiMoi: newStatus },
    });

    res.json({ ok: true, status: newStatus, message: 'Đã khôi phục tin báo.' });
  } catch (err) {
    console.error('Lỗi khôi phục:', err.message);
    res.status(500).json({ error: 'Lỗi máy chủ khi khôi phục.' });
  }
});

/** DELETE /api/admin/trash/:id — xoá vĩnh viễn NGAY (không chờ hết 7 ngày).
 *  Xoá nội dung + danh tính, giữ khung, ghi chú nội bộ, lịch sử (BUG-076). */
router.delete('/:id', async (req, res) => {
  // Chỉ admin mới được xoá vĩnh viễn — tránh cán bộ thường xoá mất chứng cứ
  if (!laLanhDao(req.staff)) {
    return res.status(403).json({ error: 'Chỉ lãnh đạo mới được xoá vĩnh viễn.' });
  }

  try {
    if (!(await coCotXoaHan(pool))) return res.status(503).json({ error: LOI_THIEU_V44 });
    const [co] = await pool.query(
      'SELECT tracking_code FROM submissions WHERE id = ? AND deleted_at IS NOT NULL AND xoa_han_luc IS NULL',
      [req.params.id]
    );
    if (co.length === 0) {
      return res.status(404).json({ error: 'Không tìm thấy tin trong thùng rác.' });
    }
    /* Xoá vĩnh viễn không hoàn tác được: ghi TRƯỚC, ghi không được thì không
       xoá (ném lỗi -> 500 ở dưới). Ghi cả mã tra cứu — sau khi xoá, đó là thứ
       duy nhất còn lại để đối chiếu với người dân hay hồ sơ giấy. */
    await ghiNhatKyTruoc(pool, req, {
      hanhDong: 'trash_purge', loaiDoiTuong: 'submission', doiTuongId: Number(req.params.id),
      chiTiet: { maTraCuu: co[0].tracking_code },
    });
    if (!(await xoaVinhVienGiuDauVet(pool, Number(req.params.id)))) {
      return res.status(404).json({ error: 'Không tìm thấy tin trong thùng rác.' });
    }

    res.json({ ok: true, message: 'Đã xoá vĩnh viễn nội dung và danh tính. Ghi chú nội bộ, lịch sử xử lý được giữ lại.' });
  } catch (err) {
    console.error('Lỗi xoá vĩnh viễn:', err.message);
    res.status(500).json({ error: 'Lỗi máy chủ khi xoá.' });
  }
});

/** DELETE /api/admin/trash — dọn sạch toàn bộ thùng rác (chỉ lãnh đạo), cùng cách xoá như trên */
router.delete('/', async (req, res) => {
  if (!laLanhDao(req.staff)) {
    return res.status(403).json({ error: 'Chỉ lãnh đạo mới được dọn sạch thùng rác.' });
  }
  try {
    if (!(await coCotXoaHan(pool))) return res.status(503).json({ error: LOI_THIEU_V44 });
    /* Như xoá vĩnh viễn từng tin: ghi TRƯỚC, kèm danh sách mã tra cứu (khung còn giữ mã
       nên danh sách cắt 100 không làm mất dấu tin nào) */
    const [ds] = await pool.query(
      'SELECT id, tracking_code FROM submissions WHERE deleted_at IS NOT NULL AND xoa_han_luc IS NULL'
    );
    await ghiNhatKyTruoc(pool, req, {
      hanhDong: 'trash_empty', loaiDoiTuong: 'submission',
      chiTiet: { soTin: ds.length, maTraCuu: ds.slice(0, 100).map((d) => d.tracking_code) },
    });
    let soDaXoa = 0;
    for (const d of ds) {
      if (await xoaVinhVienGiuDauVet(pool, Number(d.id))) soDaXoa += 1;
    }
    res.json({ ok: true, deleted: soDaXoa });
  } catch (err) {
    console.error('Lỗi dọn thùng rác:', err.message);
    res.status(500).json({ error: 'Lỗi máy chủ.' });
  }
});

export default router;
