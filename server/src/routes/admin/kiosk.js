/**
 * CHẾ ĐỘ KI-ỐT — cán bộ nhập hộ ý kiến cho bà con TẠI TRỤ SỞ.
 *
 * VÌ SAO CẦN: nhiều bà con (lớn tuổi, không có điện thoại thông minh, không
 * có mạng, không biết chữ) đến thẳng trụ sở trình bày. Cán bộ mở máy tính ở
 * quầy tiếp dân, nghe và nhập hộ, in phiếu có mã tra cứu đưa bà con cầm về.
 *
 * KHÁC GÌ SO VỚI GỬI TRỰC TUYẾN:
 *   • KHÔNG cần OTP email — cán bộ đã gặp mặt, xác minh trực tiếp
 *   • KHÔNG áp hạn mức chống spam (cán bộ đang ngồi trước máy)
 *   • GHI NHẬT KÝ ai là người nhập hộ (truy trách nhiệm)
 *   • Ý kiến vào thẳng quy trình 'received', không qua kiểm duyệt
 *
 * Route này nằm sau requireAuth -> chỉ cán bộ đăng nhập mới gọi được.
 */
import { Router } from 'express';
import crypto from 'node:crypto';
import { requireAuth } from '../../middleware/auth.js';
import { pool } from '../../db.js';
import { generateTrackingCode, sha256, ghiNhatKy, ghiNhatKyTruoc } from '../../lib/helpers.js';
import { encrypt, hashPhone, encryptionEnabled, encryptionProblem } from '../../lib/crypto.js';
import { bamPin } from '../../lib/bam-pin.js';
import {
  sanitizeText, normalizePhone, getPhoneError, scanTextForThreats, containsProfanity,
} from '../../lib/security.js';
import { kiemTraNoiDungNham } from '../../lib/noi-dung-nham.js';
import { danhGiaMucKhan } from '../../lib/phan-loai.js';
import { nhanDienToGiacMat } from '../../lib/to-giac-mat.js';
import { coCotCo } from '../../lib/pham-vi-ho-so.js';
import { laLoiKhoTamNgung, traLoiKhoTamNgung } from '../../lib/han-cho-kho.js';
import {
  docMaLanGui, bamMaLanGui, pinTuMaLanGui, dauVanLanGui, coCotLanGui, xoaMaLanGuiCu, trungMaLanGui, SONG_GIO,
} from '../../lib/lan-gui.js';

const router = Router();

/* 🔒 Bắt buộc đăng nhập.
   Trước đây file này import requireAuth nhưng KHÔNG BAO GIỜ GỌI, khiến toàn bộ
   đường dẫn ở đây mở cho bất kỳ ai trên Internet. /api/admin đã chặn chung ở
   routes/admin/index.js, dòng này là lớp thứ hai — phòng khi router được gắn
   ở chỗ khác. */
router.use(requireAuth);

const CAT_CODE_TO_ID = { to_giac: 1, khieu_nai: 2, phan_anh: 3, de_xuat: 4 };

/* ---------------------------------------------------------------------------
   GỬI LẠI CÙNG MỘT LẦN Ở KI-ỐT (BUG-067)
   ---------------------------------------------------------------------------
   Hạn chờ kho (lib/han-cho-kho.js, BUG-065) cắt câu INSERT ở máy ứng dụng nhưng KHÔNG
   dừng được câu đó trong kho: kho chậm vì khoá thì đơn vẫn ghi xong sau khi cán bộ đã
   thấy lỗi. Nhập lại thành đơn mới là ra đơn thứ hai — đơn đầu mất mã tra cứu, mất PIN
   (chỉ lưu băm), mất dấu ai nhập hộ. Cùng cách đường người dân gửi ý kiến (lib/lan-gui.js,
   P91): mỗi lần nhập ở giao diện mang `maLanGui` (UUID v4), máy chủ ghi BĂM của nó ngay
   trong câu INSERT đơn (cột UNIQUE lan_gui_bam — đơn và mã cùng có hoặc cùng không). Lần
   gửi lại cùng mã trả lại ĐÚNG đơn đó.

   Băm gắn với CÁN BỘ ("kiosk:<staff id>:<mã>"): cán bộ khác cầm được mã cũng chỉ tạo đơn
   mới của chính họ, không đọc lại được mã tra cứu / PIN đơn người khác nhập (B3). Khác miền
   với đơn người dân (mã người dân là UUID trần), không bao giờ trùng nhau.

   PIN = HMAC(pepper, khoá) như P91 — gửi lại trả ĐÚNG PIN đã cấp mà không phải lưu PIN
   thô ở đâu. Không đoán được: cần cả mã 122 bit chỉ máy ki-ốt biết lẫn bí mật máy chủ.

   Đã cân nhắc và KHÔNG chọn "ki-ốt dùng hạn chờ dài hơn": chỉ dời ngưỡng (kho khoá lâu hơn
   hạn mới vẫn ra đơn thứ hai) và nới BUG-065 (cán bộ ngồi chờ treo). */
const khoaKiosk = (staffId, ma) => `kiosk:${staffId}:${ma}`;
export const pinKiosk = (staffId, ma) => pinTuMaLanGui(khoaKiosk(staffId, ma));

/* Câu ghi bị cắt có thể ĐÃ ghi -> không mời "thử lại" mù như người dân (câu cố định, B4 BUG-065) */
const CAU_CO_THE_DA_LUU_NHAN_RA = 'Hệ thống dữ liệu đang chậm nên chưa xác nhận được việc lưu — ý kiến CÓ THỂ ĐÃ ĐƯỢC LƯU. '
  + 'Đồng chí GIỮ NGUYÊN nội dung, chờ ít phút rồi bấm "Tiếp nhận" lại: hệ thống nhận ra lần gửi này và trả đúng '
  + 'mã tra cứu, không tạo đơn thứ hai. KHÔNG nhập lại thành đơn mới. Đã đóng hoặc tải lại trang thì kiểm tra danh sách '
  + 'hồ sơ (nguồn ki-ốt, vài phút gần nhất) trước khi nhập lại.';
const CAU_CO_THE_DA_LUU_KHONG_NHAN_RA = 'Hệ thống dữ liệu đang chậm nên chưa xác nhận được việc lưu — ý kiến CÓ THỂ ĐÃ '
  + 'ĐƯỢC LƯU. Trước khi nhập lại, đồng chí kiểm tra danh sách hồ sơ (nguồn ki-ốt, vài phút gần nhất) để không tạo đơn trùng.';

async function coNhatKyKiosk(submissionId) {
  const [r] = await pool.query(
    "SELECT 1 FROM staff_activity_logs WHERE action = 'kiosk_submit' AND target_id = ? LIMIT 1", [submissionId]
  );
  return r.length > 0;
}

/** Lần gửi lại tìm thấy đơn mà lần đầu bị cắt trước khi kịp ghi kiosk_submit -> ghi bù */
async function ghiBuNhatKy(req, submissionId, trackingCode) {
  if (await coNhatKyKiosk(submissionId)) return;
  await ghiNhatKy(pool, req, {
    hanhDong: 'kiosk_submit', loaiDoiTuong: 'submission', doiTuongId: submissionId,
    chiTiet: { maTraCuu: trackingCode, ghiBu: true },
  });
}

async function laySla(catId) {
  try {
    const [[cat]] = await pool.query('SELECT sla_days FROM categories WHERE id=?', [catId]);
    if (cat?.sla_days) return cat.sla_days;
  } catch (e) {
    if (laLoiKhoTamNgung(e)) throw e;
    /* chưa nâng cấp v2 -> mặc định */
  }
  return 15;
}

/**
 * Lần gửi này đã thành đơn chưa. Có -> trả lời luôn, trả true: cùng dấu vân thì 200 với
 * ĐÚNG mã tra cứu + ĐÚNG PIN; lệch dấu vân thì 409, không kèm mã.
 */
async function traLaiNeuDaNhan(req, res, lanGui) {
  const [rows] = await pool.query(
    `SELECT id, tracking_code, deadline_at, lan_gui_dau, (chat_pin_hash IS NOT NULL) AS co_pin, category_id
       FROM submissions
      WHERE lan_gui_bam = ? AND created_at > NOW() - INTERVAL ? HOUR`,
    [lanGui.bam, SONG_GIO]
  );
  const cu = rows[0];
  if (!cu) return false;
  if (cu.lan_gui_dau !== lanGui.dau) {
    /* Lệch nội dung KHÔNG trả mã tra cứu / PIN (trọng tài P172): sau lỗi, cán bộ có thể đã xoá
       form và nhập CÔNG DÂN KHÁC — trả mã + PIN đơn đã lưu là đưa người sau chìa khoá hồ sơ
       người trước, còn đơn người sau thì không được lưu. Gửi lại đúng bản đã lưu thì lấy được mã. */
    res.status(409).json({
      code: 'KIOSK_KHAC_BAN_DA_LUU',
      error: 'Lần gửi này KHÁC với ý kiến đang chờ xác nhận ở máy này — ý kiến trước đó ĐÃ ĐƯỢC LƯU, phần khác CHƯA được '
        + 'lưu. Đồng chí kiểm tra danh sách hồ sơ (nguồn ki-ốt, vài phút gần nhất), rồi bấm "Bỏ đơn đang chờ" để nhập đơn mới.',
    });
    return true;
  }
  await ghiBuNhatKy(req, Number(cu.id), cu.tracking_code);
  const slaDays = await laySla(Number(cu.category_id));
  const chung = {
    trackingCode: cu.tracking_code,
    ...(Number(cu.co_pin) === 1 ? { chatPin: lanGui.pin } : {}),
    deadlineAt: cu.deadline_at,
    slaDays,
    daNhanTruoc: true,
  };
  res.status(200).json({ ...chung, message: 'Ý kiến này đã được tiếp nhận ở lần gửi trước. Bà con giữ mã tra cứu để theo dõi tiến độ.' });
  return true;
}

/**
 * POST /api/admin/kiosk/submit
 * Cán bộ nhập hộ ý kiến cho công dân đến trực tiếp trụ sở.
 */
router.post('/submit', async (req, res) => {
  const b = req.body || {};
  const content = sanitizeText(b.content, 5000);
  const category = String(b.category || '').trim();
  const fullName = sanitizeText(b.fullName, 100);
  const phone = normalizePhone(b.phone);
  const rawWard = Number(b.wardId);
  const wardId = Number.isInteger(rawWard) && rawWard > 0 ? rawWard : null;
  /* Cùng luật với tin người dân tự gửi (ADR-003 việc 10): mức khẩn theo nội dung */
  const urgency = danhGiaMucKhan(content).muc;

  // 🔒 Ki-ốt LUÔN có danh tính (cán bộ nhập hộ tại trụ sở) -> khoá hỏng là chặn ngay.
  if (!encryptionEnabled()) {
    console.error('🔴 TỪ CHỐI nhận ý kiến ki-ốt —', encryptionProblem());
    return res.status(503).json({
      error:
        'Không lưu được ý kiến: chức năng mã hoá danh tính đang gặp sự cố. '
        + 'Đề nghị đồng chí báo quản trị viên kiểm tra ENCRYPTION_KEY trước khi tiếp tục nhập.',
      code: 'ENCRYPTION_UNAVAILABLE',
    });
  }

  // Kiểm tra tối thiểu & lá chắn đầu vào như luồng công khai
  if (content.length < 20) {
    return res.status(400).json({ error: 'Nội dung ý kiến phải từ 20 ký tự trở lên.' });
  }
  const scan = scanTextForThreats(content);
  if (!scan.safe) {
    return res.status(400).json({ error: `Nội dung chứa yếu tố không an toàn (${scan.reasons.join(', ')}).` });
  }
  if (containsProfanity(content) || containsProfanity(fullName)) {
    return res.status(400).json({ error: 'Nội dung chứa ngôn từ không phù hợp. Vui lòng diễn đạt lịch sự.' });
  }
  const nham = kiemTraNoiDungNham(content);
  if (nham.nham) {
    return res.status(400).json({
      error: 'Nội dung chưa rõ ràng. Đề nghị đồng chí ghi cụ thể sự việc: xảy ra ở đâu, khi nào, ai liên quan.',
    });
  }
  if (!CAT_CODE_TO_ID[category]) {
    return res.status(400).json({ error: 'Chưa chọn nhóm xử lý.' });
  }
  if (fullName.length < 2) {
    return res.status(400).json({ error: 'Chưa nhập họ tên công dân.' });
  }
  const phoneErr = getPhoneError(phone);
  if (phoneErr) {
    return res.status(400).json({ error: `Số điện thoại: ${phoneErr.toLowerCase()}.` });
  }

  /* Mã lần gửi (BUG-067). Sai dạng / thiếu (giao diện cũ) / kho chưa chạy nang_cap_v40.sql:
     nhận đơn như trước, chỉ không nhận ra lần gửi lại — báo cán bộ kiểm danh sách khi lỗi. */
  let lanGui = null;
  let trackingCode = null;
  try {
    const maLanGui = docMaLanGui(b);
    if (maLanGui && (await coCotLanGui(pool))) {
      const khoa = khoaKiosk(req.staff.id, maLanGui);
      lanGui = { bam: bamMaLanGui(khoa), dau: dauVanLanGui(b), pin: pinTuMaLanGui(khoa) };
      if (await traLaiNeuDaNhan(req, res, lanGui)) return;
    }

    // Sinh mã tra cứu không trùng
    trackingCode = generateTrackingCode();
    for (let i = 0; i < 5; i++) {
      const [exist] = await pool.query('SELECT 1 FROM submissions WHERE tracking_code=?', [trackingCode]);
      if (exist.length === 0) break;
      trackingCode = generateTrackingCode();
    }

    // Mã PIN 6 số để người nộp tại trụ sở dùng được phòng trao đổi / bổ sung.
    // Có mã lần gửi: PIN suy từ mã (gửi lại trả đúng PIN này); không có: ngẫu nhiên như cũ.
    const chatPin = lanGui ? lanGui.pin : String(crypto.randomInt(100000, 1_000_000));
    const chatPinHash = await bamPin(chatPin);

    // Hạn xử lý theo SLA của nhóm
    const catId = CAT_CODE_TO_ID[category];
    const slaDays = await laySla(catId);
    const deadlineAt = new Date(Date.now() + slaDays * 24 * 60 * 60 * 1000);

    /* Tố cáo cán bộ, người nhà nước -> gắn cờ ngay trong câu INSERT, như tin
       người dân tự gửi (ADR-003 việc 12): người nhập hộ cũng có thể là người
       bị tố cáo, hoặc đồng nghiệp của người đó. */
    const coCotMat = await coCotCo();
    const toGiacMat = nhanDienToGiacMat(content).mat;

    // Lưu — danh tính MÃ HOÁ như mọi ý kiến khác
    const giaTriCoBan = [
      trackingCode, content, content, catId, catId,
      sha256(content.trim().toLowerCase().replace(/\s+/g, ' ')),
      encrypt(fullName),
      encrypt(phone),
      hashPhone(phone),
      null,
      'received',                       // vào thẳng quy trình, không qua kiểm duyệt
      'KIOSK',                          // đánh dấu nguồn: nhập tại trụ sở
      'Ki-ot tai tru so',
      deadlineAt,
      wardId,
      true,                             // cán bộ đã xác minh trực tiếp
      false,
      urgency,
    ];
    /* Băm mã lần gửi đi CÙNG câu INSERT (cột UNIQUE): đơn và mã cùng có hoặc cùng không.
       Không ghi lan_gui_xong: cột đó chỉ đường người dân đọc (chờ lưu tệp), băm ki-ốt không
       bao giờ khớp băm người dân. Đường thường chỉ có MỘT câu ghi (câu INSERT): thêm câu ghi
       đứng trước là thêm một chỗ bị cắt giữa chừng. */
    const giaTriLan = lanGui ? [lanGui.bam, lanGui.dau] : [];
    let daLuuPin = true;
    const chenDon = async () => {
      try {
        const [kq] = await pool.query(
          `INSERT INTO submissions
           (tracking_code, original_content, ai_processed_content, category_id, ai_suggested_category_id,
            content_hash, sender_name, sender_phone, sender_phone_hash, sender_email,
            status, ip_address, user_agent, deadline_at, ward_id, is_verified_otp, is_anonymous, urgency, chat_pin_hash${coCotMat ? ', to_giac_mat' : ''}${lanGui ? ', lan_gui_bam, lan_gui_dau' : ''})
           VALUES (?,?,?,?,?, ?,?,?,?,?, ?,?,?,?,?, ?,?,?,?${coCotMat ? ', ?' : ''}${lanGui ? ', ?, ?' : ''})`,
          [...giaTriCoBan, chatPinHash, ...(coCotMat ? [toGiacMat ? 1 : 0] : []), ...giaTriLan]
        );
        return kq;
      } catch (e) {
        if (!/chat_pin_hash/i.test(String(e?.message || ''))) throw e;
        daLuuPin = false;
        const [kq] = await pool.query(
          `INSERT INTO submissions
           (tracking_code, original_content, ai_processed_content, category_id, ai_suggested_category_id,
            content_hash, sender_name, sender_phone, sender_phone_hash, sender_email,
            status, ip_address, user_agent, deadline_at, ward_id, is_verified_otp, is_anonymous, urgency${coCotMat ? ', to_giac_mat' : ''}${lanGui ? ', lan_gui_bam, lan_gui_dau' : ''})
           VALUES (?,?,?,?,?, ?,?,?,?,?, ?,?,?,?,?, ?,?,?${coCotMat ? ', ?' : ''}${lanGui ? ', ?, ?' : ''})`,
          [...giaTriCoBan, ...(coCotMat ? [toGiacMat ? 1 : 0] : []), ...giaTriLan]
        );
        return kq;
      }
    };
    /* DẤU AI NHẬP HỘ, GHI TRƯỚC câu INSERT (trọng tài P172): câu INSERT bị cắt vẫn có thể ghi xong
       sau đó rất lâu (khoá bảng lúc sao lưu: lock_wait_timeout mặc định một năm) — không có
       lúc nào "xem lại rồi ghi bù" chắc chắn đủ. Dấu này nối cán bộ với MÃ TRA CỨU sắp lưu;
       kiosk_submit (gắn id đơn) vẫn ghi sau khi lưu xong / khi gửi lại. Không có danh tính.
       Kho tạm ngưng -> 503 như mọi câu khác (chưa gửi INSERT); lỗi khác của nhật ký thì cảnh
       báo rồi vẫn nhận đơn, như ghiNhatKy (không chặn tiếp dân vì bảng nhật ký). */
    try {
      await ghiNhatKyTruoc(pool, req, { hanhDong: 'kiosk_bat_dau', chiTiet: { maTraCuu: trackingCode } });
    } catch (e) {
      if (laLoiKhoTamNgung(e)) throw e;
      console.warn('[nhật ký] không ghi được dấu bắt đầu lưu ki-ốt:', e.message);
    }

    let result;
    try {
      result = await chenDon();
    } catch (e) {
      if (!lanGui || !trungMaLanGui(e)) throw e;
      /* Cùng mã đã INSERT trước (bấm hai lần, lần đầu bị cắt vừa ghi xong) -> trả lại đơn đó */
      if (await traLaiNeuDaNhan(req, res, lanGui)) return;
      /* Không có đơn trong SONG_GIO giờ: băm QUÁ HẠN của chính mã này (bộ dọn chưa kịp xoá) —
         gỡ rồi lưu lại một lần. Vẫn trùng = lần gửi cùng mã khác đang lưu dở. */
      await xoaMaLanGuiCu(pool, lanGui.bam);
      try {
        result = await chenDon();
      } catch (e2) {
        if (!trungMaLanGui(e2)) throw e2;
        if (await traLaiNeuDaNhan(req, res, lanGui)) return;
        return res.status(409).json({ error: 'Ý kiến này đang được lưu. Đồng chí chờ vài giây rồi bấm lại — không nhập lại.', code: 'DANG_GUI' });
      }
    }

    // GHI NHẬT KÝ: ai là cán bộ nhập hộ (truy trách nhiệm khi cần)
    /* req.staff LUÔN tồn tại (requireAuth ở router cha). Ghi staff_id = NULL
       như bản cũ là mất khả năng truy trách nhiệm ai đã nhập hộ. Đi qua
       ghiNhatKy: cột details là JSON, chuỗi trần bị MySQL từ chối. */
    await ghiNhatKy(pool, req, {
      hanhDong: 'kiosk_submit', loaiDoiTuong: 'submission', doiTuongId: result.insertId,
      chiTiet: { maTraCuu: trackingCode },
    });

    res.status(201).json({
      trackingCode,
      ...(daLuuPin ? { chatPin } : {}),
      deadlineAt,
      slaDays,
      message: 'Đã tiếp nhận ý kiến. Bà con giữ mã tra cứu để theo dõi tiến độ.',
    });
  } catch (err) {
    console.error('Lỗi ki-ốt:', err.message);
    if (laLoiKhoTamNgung(err)) {
      return traLoiKhoTamNgung(res, {
        error: lanGui ? CAU_CO_THE_DA_LUU_NHAN_RA : CAU_CO_THE_DA_LUU_KHONG_NHAN_RA,
        code: 'KIOSK_CO_THE_DA_LUU',
        nhanRaLanGuiLai: Boolean(lanGui),
      });
    }
    res.status(500).json({ error: 'Lỗi máy chủ khi lưu ý kiến. Cán bộ thử lại giúp.' });
  }
});

export default router;
