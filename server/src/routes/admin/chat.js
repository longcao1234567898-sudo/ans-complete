/**
 * CHAT VÀ DANH SÁCH KHOÁ — PHÍA CÁN BỘ
 * ============================================================================
 * Đường dẫn gắn dưới /api/admin nên đã qua requireAuth ở routes/admin/index.js.
 * Vẫn gắn thêm requireAuth ở đây làm lớp thứ hai — phòng khi router này được
 * dùng ở chỗ khác. Bài học từ lần trash.js và kiosk.js quên chặn.
 */

import { Router } from 'express';
import { pool } from '../../db.js';
import { ghiNhatKy } from '../../lib/helpers.js';
import { requireAuth } from '../../middleware/auth.js';
import { authorize } from '../../middleware/authorize.js';
import { LANH_DAO } from '../../lib/vai-tro.js';
import { sanitizeText } from '../../lib/security.js';
import { goKhoa } from '../../lib/chan-spam.js';
import { layIpThat } from '../../lib/helpers.js';
import { dieuKienXem } from '../../lib/pham-vi-ho-so.js';
import { trangThaiDoPin } from '../../lib/khoa-mo-phong.js';
import { baoTinMoi } from '../../lib/thong-bao-day.js';

const router = Router();
router.use(requireAuth);

const MAX_DAI_TIN = 1000;

/* Trạng thái nào thì còn chat được — PHẢI khớp với routes/chat.js.
   Lệch nhau thì cán bộ gửi được mà người dân không trả lời được, hoặc ngược lại. */
const TRANG_THAI_DUOC_CHAT = ['received', 'processing', 'pending_review'];
const chatDaDong = (st) => !TRANG_THAI_DUOC_CHAT.includes(st);

/* ==========================================================================
   XEM TIN NHẮN CỦA MỘT HỒ SƠ
   ========================================================================== */
router.get('/:id/messages', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Mã hồ sơ không hợp lệ.' });
  }

  try {
    /* Hồ sơ ngoài phạm vi cấp độ: 404 y như không tồn tại (BUG-009) */
    const phamVi = await dieuKienXem(req.staff, '');
    const [[don]] = await pool.query(
      `SELECT status, is_anonymous FROM submissions WHERE id = ? AND ${phamVi.sql} LIMIT 1`,
      [id, ...phamVi.params]
    );
    if (!don) return res.status(404).json({ error: 'Không tìm thấy hồ sơ.' });

    const [tin] = await pool.query(
      `SELECT m.id, m.sender_type, m.message, m.created_at, st.full_name AS staff_name
         FROM report_messages m
         LEFT JOIN staff st ON st.id = m.staff_id
        WHERE m.submission_id = ?
        ORDER BY m.created_at ASC
        LIMIT 200`,
      [id]
    );

    /* Đánh dấu cán bộ đã đọc hết tin của người dân -> tắt chấm đỏ */
    await pool.query(
      `UPDATE report_messages SET read_by_staff = 1
        WHERE submission_id = ? AND sender_type = 'reporter' AND read_by_staff = 0`,
      [id]
    ).catch(() => {});

    res.json({
      messages: tin,
      status: don.status,
      daDong: chatDaDong(don.status),
      isAnonymous: Boolean(don.is_anonymous),
      /* Hồ sơ đang bị dò PIN (BUG-040): người dân tạm không vào được phòng —
         cán bộ cần biết để không chờ câu trả lời, và báo lãnh đạo nếu cần */
      doPin: await trangThaiDoPin(pool, id),
    });
  } catch (err) {
    console.error('Đọc tin nhắn (cán bộ) lỗi:', err.message);
    res.status(500).json({ error: 'Không tải được tin nhắn.' });
  }
});

/* ==========================================================================
   CÁN BỘ GỬI TIN NHẮN
   ========================================================================== */
router.post('/:id/messages', async (req, res) => {
  const id = Number(req.params.id);
  const noiDung = sanitizeText(req.body?.message || '', MAX_DAI_TIN);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Mã hồ sơ không hợp lệ.' });
  }
  if (!noiDung || noiDung.trim().length < 2) {
    return res.status(400).json({ error: 'Chưa nhập nội dung.' });
  }

  try {
    /* Chặn GỬI cùng phạm vi với đọc (BUG-009): không xem được hồ sơ Mật thì
       cũng không được nhắn cho người tố giác của nó dưới danh nghĩa công an. */
    const phamVi = await dieuKienXem(req.staff, '');
    const [[don]] = await pool.query(
      `SELECT status FROM submissions WHERE id = ? AND ${phamVi.sql} LIMIT 1`,
      [id, ...phamVi.params]
    );
    if (!don) return res.status(404).json({ error: 'Không tìm thấy hồ sơ.' });

    /* Cùng luật với phía người dân: hồ sơ đóng thì không ai chat thêm được,
       kể cả cán bộ. Nếu chỉ chặn một bên thì bên kia nhắn vào khoảng không. */
    if (chatDaDong(don.status)) {
      return res.status(403).json({
        error: 'Hồ sơ đã đóng. Muốn trao đổi tiếp, cần chuyển hồ sơ về trạng thái đang xử lý.',
      });
    }

    await pool.query(
      `INSERT INTO report_messages (submission_id, sender_type, staff_id, message, read_by_staff)
       VALUES (?, 'staff', ?, ?, 1)`,
      [id, req.staff?.id || null, noiDung]
    );

    /* Ghi nhật ký: cán bộ nào hỏi thêm gì, lúc nào. Cần cho việc kiểm tra
       nội bộ — chat với người tố giác là việc nhạy cảm. */
    await pool.query(
      `INSERT INTO staff_activity_logs (staff_id, action, target_id, ip_address)
       VALUES (?, 'chat_message', ?, ?)`,
      [req.staff?.id || null, id, layIpThat(req)]
    ).catch(() => {});

    /* Báo người dân nếu họ đã TỰ BẬT thông báo khi đóng trang (ADR-009). KHÔNG chờ:
       máy chủ thông báo chậm, hay máy chủ cán bộ trong mạng nội bộ không ra được
       Internet, thì tin vẫn lưu và bà con vẫn thấy khi mở trang. Không có đường nào
       ở đây đọc địa chỉ ra cho cán bộ — chỉ lib/thong-bao-day.js chạm bảng đó. */
    baoTinMoi(pool, id).catch((e) => console.warn('[THÔNG BÁO ĐẨY] lỗi:', e.message));

    res.status(201).json({ ok: true });
  } catch (err) {
    console.error('Gửi tin nhắn (cán bộ) lỗi:', err.message);
    res.status(500).json({ error: 'Không gửi được tin nhắn.' });
  }
});

/* ==========================================================================
   DANH SÁCH KHOÁ — chỉ admin và manager
   ========================================================================== */
/* MỞ CHO MỌI VAI TRÒ CÁN BỘ (bỏ authorize).

   Cán bộ cơ sở cần xem để biết vì sao bà con gọi lên nói "tôi không gửi
   được". Việc GỠ khoá vẫn giữ chốt admin/manager ở route delete bên dưới —
   xem thì ai cũng xem được, nhưng quyết định gỡ là của lãnh đạo.

   ⚠️ KHÔNG TRẢ MÃ MÁY / ĐỊA CHỈ (identifier) — liệt kê cột, không SELECT *.
   Từng mã đơn lẻ không nói lên ai, nhưng cùng mã đó đứng ở khiếu nại mở khoá
   (thường ký tên thật) — đối chiếu hai danh sách là biết người ký tên kia bị
   khoá vì đơn nào, kể cả đơn tố giác ẩn danh (BUG-014). Gỡ khoá đi theo id.
   Người dân không nhìn thấy mã máy của mình, nên tra theo mã cũng không phục
   vụ ai. */
router.get('/blacklist', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, kind, reason, created_at, expires_at, nguoi_khoa, con_lai_phut
         FROM vw_blacklist_active`
    );
    res.json(rows);
  } catch (err) {
    console.error('Đọc danh sách khoá lỗi:', err.message);
    res.status(500).json({ error: 'Không tải được danh sách khoá.' });
  }
});

/* Gỡ khoá — dùng khi biết đã chặn oan.
   Rất cần thiết vì mã thiết bị có thể đổi chủ: máy ở tiệm net, điện thoại
   mượn của người thân. */
router.delete('/blacklist/:id', authorize(...LANH_DAO), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Mã không hợp lệ.' });
  }
  try {
    const xong = await goKhoa(pool, id);
    if (!xong) return res.status(404).json({ error: 'Không tìm thấy mục khoá này.' });

    await pool.query(
      `INSERT INTO staff_activity_logs (staff_id, action, target_id, ip_address)
       VALUES (?, 'unblock_device', ?, ?)`,
      [req.staff?.id || null, id, layIpThat(req)]
    ).catch(() => {});

    res.json({ ok: true });
  } catch (err) {
    console.error('Gỡ khoá lỗi:', err.message);
    res.status(500).json({ error: 'Không gỡ khoá được.' });
  }
});

/* ============================================================================
   THIẾT BỊ TIN CẬY — miễn khoá tự động cho máy dùng chung

   Máy kiosk, máy tính bảng ở nhà văn hoá, máy tại điểm hỗ trợ lưu động: nhiều
   người dùng chung một device_id. Đánh dấu tin cậy để một người gửi tin rác
   không khoá cả máy, chặn oan mọi người sau đó. Chỉ admin/manager thao tác. */
router.get('/trusted-devices', authorize(...LANH_DAO), async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, identifier, reason, created_at
         FROM blacklists WHERE kind = 'trusted_device'
        ORDER BY created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    console.error('Đọc thiết bị tin cậy lỗi:', err.message);
    res.status(500).json({ error: 'Không tải được danh sách thiết bị tin cậy.' });
  }
});

router.post('/trusted-devices', authorize(...LANH_DAO), async (req, res) => {
  const deviceId = String(req.body?.deviceId || '').trim().toLowerCase();
  const ghiChu = String(req.body?.ghiChu || '').trim().slice(0, 200);
  if (deviceId.length < 8) {
    return res.status(400).json({ error: 'Mã thiết bị không hợp lệ (quá ngắn).' });
  }
  try {
    /* Dùng expires_at rất xa (100 năm) vì cột NOT NULL, nhưng bản chất là
       không hết hạn. kiemTraBiKhoa lọc theo kind nên không cần xét hạn ở đây. */
    await pool.query(
      `INSERT INTO blacklists (identifier, kind, reason, created_by, expires_at)
       VALUES (?, 'trusted_device', ?, ?, DATE_ADD(NOW(), INTERVAL 100 YEAR))
       ON DUPLICATE KEY UPDATE reason = VALUES(reason), created_by = VALUES(created_by)`,
      [deviceId, ghiChu || 'Máy dùng chung tại trụ sở/điểm hỗ trợ', req.staff?.id || null]
    );
    /* Chỉ ghi đầu mã: đủ để đối chiếu với danh sách thiết bị tin cậy, không
       chép nguyên mã máy sang một bảng nữa */
    await ghiNhatKy(pool, req, {
      hanhDong: 'trust_device', loaiDoiTuong: 'device', chiTiet: { dauMa: deviceId.slice(0, 12) },
    });
    res.status(201).json({ ok: true });
  } catch (err) {
    console.error('Thêm thiết bị tin cậy lỗi:', err.message);
    res.status(500).json({ error: 'Không thêm được. Đã chạy nang_cap_v36.sql chưa?' });
  }
});

router.delete('/trusted-devices/:id', authorize(...LANH_DAO), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Mã không hợp lệ.' });
  try {
    const [kq] = await pool.query(
      `DELETE FROM blacklists WHERE id = ? AND kind = 'trusted_device'`, [id]
    );
    if (!kq.affectedRows) return res.status(404).json({ error: 'Không tìm thấy.' });
    /* Bỏ tin cậy là mở lại khoá tự động cho máy dùng chung đó — ngược với
       trust_device, cũng phải biết ai làm */
    await ghiNhatKy(pool, req, { hanhDong: 'untrust_device', loaiDoiTuong: 'device', doiTuongId: id });
    res.json({ ok: true });
  } catch (err) {
    console.error('Bỏ thiết bị tin cậy lỗi:', err.message);
    res.status(500).json({ error: 'Không bỏ được.' });
  }
});

/* ============================================================================
   KHIẾU NẠI MỞ KHOÁ — cán bộ xem và quyết định

   MỌI vai trò cán bộ đều XEM được danh sách khiếu nại (để nắm tình hình và trả
   lời khi bà con gọi hỏi), nhưng chỉ admin/manager mới QUYẾT ĐỊNH gỡ hay từ
   chối. Xem thì mở, quyết thì siết. */

/** GET /api/admin/chat/khieu-nai — danh sách khiếu nại, mặc định chỉ tin chờ xử lý */
router.get('/khieu-nai', async (req, res) => {
  const tatCa = String(req.query.tatCa || '') === '1';
  try {
    const [rows] = await pool.query(
      `SELECT a.id, a.identifier, a.kind, a.content, a.status,
              a.created_at, a.handled_at, a.handler_note,
              s.full_name AS handled_by_name,
              /* Còn đang bị khoá thật không — khoá có thể đã tự hết hạn.
                 CHỈ KHOÁ LOẠI CÓ TÊN (BUG-015): khiếu nại chỉ gắn với loại đó
                 (xem routes/khieu-nai.js). Đếm cả loại ẩn danh thì cờ này còn
                 bật sau khi khoá có tên đã gỡ — tức là nói người ký tên này
                 đang bị khoá kênh ẩn danh. */
              /* Chỉ khoá THIẾT BỊ: không còn khoá theo địa chỉ mạng (BUG-016),
                 dòng kind = 'ip' còn sót không chặn ai nên không phải "còn khoá" */
              (SELECT COUNT(*) FROM blacklists b
                WHERE b.kind = 'device' AND b.kind = a.kind AND b.identifier = a.identifier
                  AND b.loai_don = 'co_ten'
                  AND b.expires_at > NOW()) AS con_bi_khoa
         FROM unlock_appeals a
         LEFT JOIN staff s ON s.id = a.handled_by
        WHERE (? = 1 OR a.status = 'cho_xu_ly')
        ORDER BY a.status = 'cho_xu_ly' DESC, a.created_at DESC
        LIMIT 200`,
      [tatCa ? 1 : 0]
    );
    /* GẮN KÈM CÁC Ý KIẾN BỊ ĐÁNH DẤU RÁC của chính thiết bị/địa chỉ đang khiếu
       nại. Cán bộ cần thấy NGAY người này đã gửi gì mới quyết định được: nếu
       toàn tin rác thật thì từ chối, nếu là tin báo nghiêm túc bị đánh nhầm
       thì gỡ khoá. Không có thông tin này thì cán bộ quyết định mò.

       ⚠️ KHÔNG MỘT DẤU VẾT NÀO CỦA ĐƠN ẨN DANH, KHÔNG TRẢ MÃ MÁY (BUG-014).
       Danh sách này là một NHÓM ĐƠN CÙNG MÁY, đặt cạnh lời khiếu nại mà bà con
       hay ký tên và số điện thoại. Đơn ẩn danh lọt vào nhóm — dưới dạng mã, nội
       dung, hay chỉ một con số đếm — là nói cho mọi cán bộ biết người ký tên kia
       từng dùng kênh ẩn danh, và thu hẹp được còn vài đơn trong thùng rác.
       Mã máy/địa chỉ (identifier) chỉ dùng để truy vấn ở đây, không trả ra:
       cùng mã đó đứng ở danh sách khoá cạnh lý do khoá, là khoá nối thứ hai.
       Xử lý khiếu nại đi theo id, không cần mã.
       Đánh đổi đã chấp nhận (SEC-DEC-005): máy chỉ có đơn ẩn danh bị đánh rác
       thì cán bộ xét khiếu nại chỉ bằng lời trình bày. */
    /* Tin liên quan cũng là nội dung hồ sơ: chỉ hồ sơ trong phạm vi (BUG-009) */
    const phamVi = await dieuKienXem(req.staff);
    const ketQua = [];
    for (const { identifier, ...r } of rows) {
      let tinLienQuan = [];
      try {
        const [tin] = await pool.query(
          `SELECT s.id, s.tracking_code, s.status, s.created_at,
                  LEFT(COALESCE(s.ai_processed_content, s.original_content), 200) AS trich
             FROM submissions s
            WHERE s.deleted_at IS NULL
              AND (s.is_spam = 1 OR s.status = 'spam')
              /* Chỉ ghép theo máy: khiếu nại cũ loại địa chỉ mạng (trước BUG-016)
                 không ghép theo IP — cùng IP 4G là hàng trăm thuê bao khác nhau */
              AND s.device_id = ?
              /* = 0 chứ không phải <> 1: cột cho phép NULL, không rõ thì coi là ẩn danh */
              AND s.is_anonymous = 0
              AND ${phamVi.sql}
            ORDER BY s.created_at DESC
            LIMIT 5`,
          [r.kind === 'device' ? identifier : null, ...phamVi.params]
        );
        tinLienQuan = tin;
      } catch (e) {
        /* Thiếu cột is_spam (chưa chạy nang_cap_v12.sql) -> bỏ qua phần này,
           khiếu nại vẫn xem và xử lý được bình thường. */
        console.warn('[khiếu nại] không lấy được tin liên quan:', e.message);
      }
      ketQua.push({ ...r, con_bi_khoa: Number(r.con_bi_khoa) > 0, tinLienQuan });
    }
    res.json(ketQua);
  } catch (err) {
    console.error('Đọc khiếu nại lỗi:', err.message);
    res.status(500).json({ error: 'Không tải được danh sách khiếu nại.' });
  }
});

/** POST /api/admin/chat/khieu-nai/:id/xu-ly — gỡ khoá hoặc từ chối
 *  body: { quyetDinh: 'go_khoa' | 'tu_choi', ghiChu?: string } */
router.post('/khieu-nai/:id/xu-ly', authorize(...LANH_DAO), async (req, res) => {
  const id = Number(req.params.id);
  const quyetDinh = String(req.body?.quyetDinh || '');
  const ghiChu = String(req.body?.ghiChu || '').trim().slice(0, 255);

  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Mã không hợp lệ.' });
  if (!['go_khoa', 'tu_choi'].includes(quyetDinh)) {
    return res.status(400).json({ error: 'Quyết định không hợp lệ.' });
  }

  try {
    const [[don]] = await pool.query(
      `SELECT id, identifier, kind, status FROM unlock_appeals WHERE id = ?`, [id]
    );
    if (!don) return res.status(404).json({ error: 'Không tìm thấy khiếu nại.' });
    if (don.status !== 'cho_xu_ly') {
      return res.status(409).json({ error: 'Khiếu nại này đã được xử lý rồi.' });
    }

    if (quyetDinh === 'go_khoa') {
      /* Gỡ khoá THẬT khỏi danh sách chặn — không chỉ đổi trạng thái khiếu nại,
         vì đổi trạng thái mà không gỡ thì bà con vẫn không gửi được tin, còn
         cán bộ tưởng đã xong.
         CHỈ GỠ KHOÁ LOẠI CÓ TÊN (BUG-015). Gỡ cả loại ẩn danh thì dòng khoá ẩn
         danh biến khỏi danh sách khoá đúng lúc xử lý một khiếu nại ký tên — cán
         bộ nhìn hai màn hình là nối được. Khoá ẩn danh tự hết hạn. */
      await pool.query(
        `DELETE FROM blacklists WHERE kind = ? AND identifier = ? AND loai_don = 'co_ten'`,
        [don.kind, don.identifier]
      );
    }

    await pool.query(
      `UPDATE unlock_appeals
          SET status = ?, handled_by = ?, handled_at = NOW(), handler_note = ?
        WHERE id = ?`,
      [quyetDinh === 'go_khoa' ? 'da_go_khoa' : 'tu_choi', req.staff?.id || null, ghiChu || null, id]
    );

    await ghiNhatKy(pool, req, {
      hanhDong: quyetDinh === 'go_khoa' ? 'unlock_appeal_accept' : 'unlock_appeal_reject',
      loaiDoiTuong: 'unlock_appeal',
      doiTuongId: id,
      chiTiet: { kind: don.kind, ghiChu: ghiChu || null },
    });

    res.json({
      ok: true,
      message: quyetDinh === 'go_khoa' ? 'Đã gỡ khoá.' : 'Đã từ chối khiếu nại.',
    });
  } catch (err) {
    console.error('Xử lý khiếu nại lỗi:', err.message);
    res.status(500).json({ error: 'Không xử lý được.' });
  }
});

export default router;
