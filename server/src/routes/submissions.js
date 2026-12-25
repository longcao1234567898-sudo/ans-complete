/** POST /api/submissions — nhận ý kiến mới, kiểm tra toàn bộ phía máy chủ */
import crypto from 'node:crypto';
import { Router } from 'express';
import { pool } from '../db.js';
import { generateTrackingCode, sha256, layIpThat, khoaIp } from '../lib/helpers.js';
import {
  sanitizeText, scanTextForThreats, containsProfanity, getPhoneError, normalizePhone,
} from '../lib/security.js';
import { encrypt, hashPhone, hashIdentifier, encryptionEnabled, encryptionProblem } from '../lib/crypto.js';
import { locDanhSachAnh, SO_ANH_TOI_DA } from '../lib/anh-an-toan.js';
import { locDanhSachTaiLieu, MAX_SO_TAI_LIEU } from '../lib/tai-lieu-an-toan.js';
import { ghiTepKhongNhan, choNguoiDan, LY_DO_LUU_LOI, moTaThua, moTaSaiDang } from '../lib/tep-khong-nhan.js';
import { xetTruocKhiNhan, layMaThietBi } from '../lib/chan-spam.js';
import { danhGiaMucKhan } from '../lib/phan-loai.js';
import { nhanDienToGiacMat } from '../lib/to-giac-mat.js';
import { coCotCo } from '../lib/pham-vi-ho-so.js';
import { kiemTraNoiDungNham, kiemTraHoTenNham } from '../lib/noi-dung-nham.js';
import { quaCongVao } from '../lib/cong-vao.js';
import { turnstileEnabled, xacMinhNghiemNgat } from '../lib/turnstile.js';
import {
  tachXacMinhThem, xacMinhThemQuaDuPhong, giuLuotDuPhong, GHI_CHU_DU_PHONG, LOI_HET_LUOT_DU_PHONG,
} from '../lib/cong-du-phong.js';
import { capPhieuMoForm, danhGiaThoiGianDien } from '../lib/phieu-mo-form.js';
import { xetDotBien } from '../lib/dot-bien.js';
import { ghiChamTran } from '../lib/cham-tran-mang.js';
import { giuLuot } from '../lib/dem-gioi-han.js';
import { verifyOtpToken, verifyAnonToken } from './otp.js';
import { veSdtHopLe, chanTinChuaXacMinh } from './xac-minh-sdt.js';
import { kiemTraTrungLapGanDung, timSuKienTrung } from '../lib/duplicate.js';
import { giuCho, khoaCuaLanGui } from '../lib/giu-cho-gui.js';
import { bamPin } from '../lib/bam-pin.js';
import {
  docMaLanGui, lanGuiCua, pinTuMaLanGui, coCotLanGui, timDonTheoMaLanGui, trungMaLanGui, xoaMaLanGuiCu,
  danhDauXongLanGui, docTepKhongNhanChac,
} from '../lib/lan-gui.js';
import { laLoiKhoTamNgung } from '../lib/han-cho-kho.js';

const router = Router();

/* Cột toạ độ vụ việc chỉ có sau khi chạy database/nang_cap_v16.sql.
   Kiểm MỘT lần rồi nhớ kết quả, tránh hỏi database mỗi lần gửi ý kiến. */
let _coCotToaDo = null;
async function kiemCotToaDo() {
  if (_coCotToaDo !== null) return _coCotToaDo;
  try {
    const [r] = await pool.query(
      `SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = 'submissions'
          AND column_name = 'incident_lat' LIMIT 1`
    );
    _coCotToaDo = r.length > 0;
  } catch (err) {
    /* BUG-065: kho tạm ngưng KHÔNG có nghĩa "chưa nâng cấp" — ném (503), không nhớ nhầm là thiếu */
    if (laLoiKhoTamNgung(err)) throw err;
    _coCotToaDo = false;
  }
  return _coCotToaDo;
}

/* Cột nhãn "đã xác minh số" chỉ có sau nang_cap_v39.sql (P89). Chưa có thì vẫn
   nhận ý kiến, chỉ không lưu nhãn. Chỉ nhớ khi ĐÃ có — chạy v39 lúc máy đang chạy
   thì lần gửi sau tự dùng, không phải khởi động lại. */
let _coCotSdtXacMinh = false;
async function kiemCotSdtXacMinh() {
  if (_coCotSdtXacMinh) return true;
  try {
    await pool.query('SELECT sdt_xac_minh FROM submissions LIMIT 0');
    _coCotSdtXacMinh = true;
  } catch (err) {
    /* BUG-065: kho tạm ngưng KHÔNG có nghĩa "chưa nâng cấp" — ném (503), không nhớ nhầm là thiếu */
    if (laLoiKhoTamNgung(err)) throw err;
    /* chưa chạy v39 */
  }
  return _coCotSdtXacMinh;
}

const COOLDOWN_MS = 2 * 60_000;
const MAX_PER_HOUR = 5;

/* ===== HẠN MỨC NGẶT HƠN CHO Ý KIẾN ẨN DANH =====
 * Ẩn danh không có SĐT/email để chặn -> kẻ xấu đổi IP là spam được.
 * Nên siết chặt hơn hẳn, và bắt buộc CAPTCHA (không cho tắt).
 */
const ANON_COOLDOWN_MS = 10 * 60_000;  // chờ 10 phút giữa 2 lần gửi (thường: 2 phút)
const ANON_MAX_PER_DAY = 2;            // tối đa 2 ý kiến/ngày   (thường: 5/giờ)
const ANON_MIN_LENGTH = 50;            // nội dung tối thiểu 50 ký tự (chống gửi "aaaa")

/* ===== CHẶN MỀM THEO MẠNG (P88, ADR-006) =====
 * Trên 4G hàng trăm thuê bao dùng chung một IP — các ngưỡng theo MẠNG ở trên
 * (chờ giữa hai lần gửi, 5 tin/giờ, 2 tin ẩn danh/ngày) đếm cả người lạ chung IP.
 * Vượt ngưỡng mạng thì không chặn ngay mà đòi xác minh "không phải người máy" THÊM
 * MỘT LẦN (mã Turnstile tươi, dùng một lần, kiểm nghiêm ngặt). Ngưỡng theo SỐ ĐIỆN
 * THOẠI vẫn cứng — đó là cùng một người. Chưa bật Turnstile thì không có lối mở
 * thêm: ngưỡng mạng cứng như cũ.
 *
 * BUG-071: TRẦN theo mạng không còn chặn hẳn. Dưới CGNAT, một IP công cộng của 4G
 * chung cho rất nhiều thuê bao — sau 6 tố giác ẩn danh trong ngày từ một IP nhà
 * mạng, mọi người dùng IP đó bị từ chối tới hết 24 giờ. Chạm trần thì vẫn chỉ đòi
 * xác minh thêm (mỗi tin một mã tươi — bot vẫn phải qua xác minh mỗi lần), và ĐẾM
 * lượt chạm (lib/cham-tran-mang.js) để người vận hành biết trần có hợp địa bàn không.
 * Chặn hẳn chỉ còn ở TRẦN LŨ, đặt xa trên mức CGNAT bình thường: tới đó thì một mạng
 * đã gửi lượng tin mà không địa bàn cấp xã nào có thật, và mỗi tin trên trần đã phải
 * giải một lần xác minh — còn tới nữa là lũ có người giải hộ, không phải bà con.
 */
const MANG_TRAN_GIO = 20;              // mốc đếm chạm trần theo mạng / giờ (BUG-071: không chặn)
const ANON_MANG_TRAN_NGAY = 6;         // mốc đếm chạm trần tin ẩn danh theo mạng / ngày (không chặn)
const MANG_LU_GIO = 120;               // trần lũ: chặn hẳn theo mạng / giờ (6 lần trần cũ)
const ANON_MANG_LU_NGAY = 200;         // trần lũ: chặn hẳn tin ẩn danh theo mạng / ngày
const HAN_MA_XAC_MINH_THEM_GIAY = 15 * 60;  // mã Turnstile sống 5 phút; giữ dấu "đã dùng" lâu hơn
/**
 * BUG-071 (A3): giành quyền dùng DUY NHẤT của một mã Turnstile "xác minh thêm" TRƯỚC khi hỏi
 * Cloudflare — atomic (luật 6), không dựa vào phía Cloudflare tự từ chối lần thứ hai. N yêu cầu
 * song song cùng một mã: đúng một yêu cầu được hỏi tiếp, các yêu cầu khác XAC_MINH_THEM_KHONG_QUA.
 * Khoá là bản băm của mã (không có IP, không có mã thô). Mã quá dài / không phải chuỗi thì
 * không tốn một dòng — xacMinhNghiemNgat cũng sẽ từ chối.
 */
async function giuMaXacMinhThem(ma) {
  if (typeof ma !== 'string' || !ma || ma.length > 2048) return false;
  const bam = crypto.createHash('sha256').update(`xac-minh-them|${ma}`).digest('hex').slice(0, 40);
  try {
    return await giuLuot(pool, `xmt-da-dung:${bam}`, 1, HAN_MA_XAC_MINH_THEM_GIAY);
  } catch (e) {
    /* Không giữ được dấu "một lần" -> không mở (fail-safe) */
    console.warn('[xác minh thêm] không ghi được dấu đã dùng — giữ nguyên giới hạn:', e.message);
    return false;
  }
}

const CAT_CODE_TO_ID = { to_giac: 1, khieu_nai: 2, phan_anh: 3, de_xuat: 4 };

/** GET /api/submissions/wards — danh sách địa bàn cho ô chọn ở form */
router.get('/wards', async (_req, res) => {
  try {
    const [rows] = await pool.query('SELECT id, name FROM wards ORDER BY display_order, name');
    res.json(rows);
  } catch {
    res.json([]); // chưa chạy nâng cấp v2 -> trả rỗng, form vẫn dùng được
  }
});

/**
 * GET /api/submissions/qr-points/:code — bà con quét mã QR dán tại hiện
 * trường, form gửi ý kiến gọi API này để tự điền sẵn địa bàn.
 * KHÔNG cần đăng nhập — đây là mã công khai in trên giấy dán ở nơi công cộng.
 */
router.get('/qr-points/:code', async (req, res) => {
  try {
    const code = String(req.params.code || '').toUpperCase().slice(0, 8);
    const [[point]] = await pool.query(
      `SELECT p.name, p.ward_id, w.name AS ward_name
       FROM qr_points p JOIN wards w ON w.id = p.ward_id
       WHERE p.code = ? AND p.is_active = TRUE`,
      [code]
    );
    if (!point) return res.status(404).json({ error: 'Mã QR không hợp lệ hoặc đã ngừng dùng.' });
    res.json(point);
  } catch {
    // Chưa chạy nang_cap_v10.sql -> coi như không có, form vẫn dùng được bình thường
    res.status(404).json({ error: 'Mã QR không hợp lệ.' });
  }
});

/**
 * GET /api/submissions/phieu-mo-form — phiếu có chữ ký ghi giờ mở form (ADR-003
 * việc 24). Trang gửi ý kiến lấy khi mở; lúc gửi máy chủ tự đo thời gian điền.
 */
router.get('/phieu-mo-form', (_req, res) => {
  res.json({ phieu: capPhieuMoForm() });
});

/**
 * Lần gửi này đã thành đơn chưa (P91, lib/lan-gui.js). Đã có -> trả lời luôn và
 * trả true: cùng dấu vân thì 200 với ĐÚNG mã tra cứu + ĐÚNG PIN đã cấp (PIN tính
 * lại từ mã, không ghi gì lên đơn); lệch dấu vân thì 409, không trả mã tra cứu.
 * Chưa có -> false, đi tiếp như đơn mới.
 */
const LY_DO_CHUA_CHAC = 'Hệ thống chưa xác nhận được đã nhận tệp này. Bà con gửi lại tệp qua mục Bổ sung thông tin '
  + '(dùng mã tra cứu), hoặc mang tới trụ sở.';

async function traLaiNeuDaNhan(res, lanGui, { category, content, normalizedContent, fullName, phone, email, soAnh, soTaiLieu }) {
  const cu = await timDonTheoMaLanGui(pool, lanGui.bam);
  if (!cu) return false;
  if (cu.lan_gui_dau !== lanGui.dau) {
    res.status(409).json({
      /* Người dân có thể CHƯA có mã tra cứu của lần trước (mất câu trả lời) — không
         bảo "dùng mã tra cứu" suông; chỉ đường hỏi trực ban */
      error: 'Lần gửi này khác với ý kiến bà con đã gửi trước đó. Ý kiến trước đã được nhận. Nếu bà con chưa có mã '
        + 'tra cứu của lần đó, xin gọi trực ban để được hỗ trợ. Việc khẩn cấp xin gọi ngay 113.',
      code: 'LAN_GUI_KHAC',
    });
    return true;
  }
  /* Lần đầu chưa lưu xong tệp: đơn còn mới -> đang lưu, thử lại sau (không báo "đủ") */
  const xong = Number(cu.lan_gui_xong) === 1;
  if (!xong && Number(cu.vua_tao) === 1) {
    res.status(409).json({ error: 'Ý kiến này đang được gửi. Bà con chờ vài giây rồi thử lại — không cần điền lại.', code: 'DANG_GUI' });
    return true;
  }
  const anDanh = Number(cu.is_anonymous) === 1;
  /* Tệp không nhận được ở lần đầu — CSDL không lưu tên tệp, chỉ báo loại + lý do.
     Lần đầu chết giữa chừng, hoặc không đọc được dấu tệp: KHÔNG báo rỗng ("đủ cả") —
     báo mọi tệp đã gửi là chưa chắc (lỗi kiểu BUG-035) */
  const dau = xong ? await docTepKhongNhanChac(pool, Number(cu.id)) : null;
  const tepKhongNhan = dau
    ? dau.map((t) => ({ ten: t.loai === 'anh' ? 'Ảnh' : 'Tài liệu', lyDo: t.ly_do }))
    : [
      ...Array.from({ length: soAnh }, (_, i) => ({ ten: `Ảnh ${i + 1}`, lyDo: LY_DO_CHUA_CHAC })),
      ...Array.from({ length: soTaiLieu }, (_, i) => ({ ten: `Tài liệu ${i + 1}`, lyDo: LY_DO_CHUA_CHAC })),
    ];
  res.status(200).json({
    trackingCode: cu.tracking_code,
    chatPin: pinTuMaLanGui(lanGui.ma),
    daNhanTruoc: true,
    pendingReview: anDanh,
    tepKhongNhan: choNguoiDan(tepKhongNhan),
    content,
    normalizedContent,
    category,
    contact: anDanh ? { fullName: 'Ẩn danh', phone: '' } : { fullName, phone, ...(email ? { email } : {}) },
    createdAt: new Date(cu.created_at).toISOString(),
  });
  return true;
}

router.post('/', async (req, res) => {
  /* Chỗ giữ cho các khoá đếm (lib/giu-cho-gui.js) — trả lại ở finally */
  let giu = null;
  try {
    const body = req.body || {};
    const content = sanitizeText(body.content);
    const fullName = sanitizeText(body.fullName, 100);
    const phone = normalizePhone(body.phone);
    const email = sanitizeText(body.email || '', 100);
    const category = body.category;
    const rawNormalized = sanitizeText(body.normalizedContent || '', 2500);
    const normalizedContent = rawNormalized.trim().length >= 10 ? rawNormalized : content;
    const anhGui = Array.isArray(body.images) ? body.images : [];
    const images = anhGui.slice(0, SO_ANH_TOI_DA);
    const rawWardId = Number(body.wardId);
    const wardId = Number.isInteger(rawWardId) && rawWardId > 0 ? rawWardId : null;
    const isAnonymous = body.isAnonymous === true;
    /* MỨC KHẨN DO HỆ THỐNG TỰ ĐÁNH GIÁ (ADR-003 việc 10). Trường urgency gửi
       lên bị bỏ qua: chọn tay thì kẻ phá tự gắn "khẩn cấp" cho tin rác để chen
       lên đầu hàng chờ của cán bộ. */
    const urgency = danhGiaMucKhan(content).muc;

    const ip = layIpThat(req);

    /* GỬI LẠI CÙNG MỘT LẦN (P91): mã này đã thành đơn -> trả lại đơn đó, TRƯỚC cổng
       vé / giới hạn — lần gửi lại không tạo gì mới, chỉ đọc một dòng theo chỉ mục */
    const maLanGui = docMaLanGui(body);
    const lanGui = maLanGui && (await coCotLanGui(pool)) ? lanGuiCua(maLanGui, body) : null;
    const dongDon = {
      category, content, normalizedContent, fullName, phone, email,
      soAnh: Math.min(images.length, SO_ANH_TOI_DA),
      soTaiLieu: Array.isArray(body.taiLieu) ? Math.min(body.taiLieu.length, MAX_SO_TAI_LIEU) : 0,
    };
    if (lanGui && (await traLaiNeuDaNhan(res, lanGui, dongDon))) return;

    /* ===== KHÔNG LƯU IP THÔ CỦA NGƯỜI GỬI =====
       Với một tin ẩn danh, bộ ba ip_address + user_agent + created_at là đủ để
       định danh người tố giác: ở địa bàn xã, một dải IP cộng một chuỗi
       user-agent hiếm gần như trỏ đích danh một hộ dân. Lưu chữ trần thì toàn
       bộ công sức mã hoá AES-256-GCM cho tên/SĐT thành vô nghĩa.

       Băm cho MỌI tin, không riêng tin ẩn danh -> mọi phép so sánh hạn mức đều
       là hash-với-hash, nhất quán, không phải nhớ chỗ nào băm chỗ nào không.
       Cắt 32 ký tự (vẫn 128 bit, xác suất trùng không đáng kể) để vừa cột
       VARCHAR(45) sẵn có -> KHÔNG cần ALTER TABLE.

       IP thô (biến `ip`) vẫn dùng được cho việc gọi ra ngoài như Turnstile,
       nhưng TUYỆT ĐỐI không ghi vào database. */
    /* Băm KHOÁ ĐẾM theo mạng (IPv6 gom /64 — P87), IPv4 giữ nguyên như cũ */
    const ipHash = hashIdentifier(khoaIp(req)).slice(0, 32);

    // 0) CỔNG VÀO: vé xác minh "không phải người máy" (ADR-003 việc 23).
    //    Mọi tin, có danh tính lẫn ẩn danh. Kiểm ở máy chủ: máy tự động gọi
    //    thẳng API, không đi qua màn hình xác minh.
    /*    BUG-066: nhận cả VÉ DỰ PHÒNG (cấp qua thử thách proof-of-work lúc máy chủ không tới được
          Cloudflare — lib/cong-du-phong.js). Đơn đi đường này bị đếm hạn mức riêng và mang dấu
          "dự phòng" (quaDuPhong) tới tận cán bộ. */
    const cong = await quaCongVao(body, ip, { choPhepDuPhong: true });
    if (!cong.ok) return res.status(403).json({ error: cong.error, code: cong.code });
    let quaDuPhong = cong.duPhong === true;

    // 1) Ràng buộc cơ bản
    if (!content) return res.status(400).json({ error: 'Nội dung ý kiến không được để trống.' });

    // ẨN DANH: bắt mô tả chi tiết (cán bộ không thể gọi lại hỏi thêm)
    if (isAnonymous && content.trim().length < ANON_MIN_LENGTH) {
      return res.status(400).json({
        error: `Gửi ẩn danh cần mô tả chi tiết ít nhất ${ANON_MIN_LENGTH} ký tự (thời gian, địa điểm, đối tượng) vì cán bộ không thể liên hệ lại để hỏi thêm.`,
      });
    }
    if (!CAT_CODE_TO_ID[category]) return res.status(400).json({ error: 'Nhóm xử lý không hợp lệ.' });
    // ẨN DANH: CHỈ áp dụng cho TỐ GIÁC TỘI PHẠM.
    // Các nhóm khác (khiếu nại, phản ánh, đề xuất) BẮT BUỘC có danh tính:
    //  - Khiếu nại/tố cáo: Luật Khiếu nại yêu cầu người khiếu nại có danh tính
    //  - Phản ánh/đề xuất: cán bộ cần liên hệ lại để phản hồi kết quả
    // Thu hẹp cửa ẩn danh cũng làm giảm mạnh nguy cơ bị lợi dụng gửi tin rác.
    if (isAnonymous && category !== 'to_giac') {
      return res.status(400).json({
        error: 'Gửi ẩn danh chỉ áp dụng cho nhóm "Tố giác tin báo tội phạm". Các nhóm khác cần có danh tính để cán bộ phản hồi kết quả.',
      });
    }

    /* ẨN DANH: KHÔNG còn đòi "vé" xác thực 6 số.

       Trước đây bà con gửi ẩn danh phải bấm lấy mã, chờ mã hiện ra rồi gõ lại
       6 số. Bước đó KHÔNG bảo vệ được gì — mã hiện ngay trên màn hình chính
       máy đang gửi, ai cũng chép lại được — mà lại là một chỗ để người lớn
       tuổi và người vùng sâu bỏ cuộc giữa chừng.

       Việc chống người máy đã có Turnstile lo (kiểm ở trên, dòng 117), chống
       spam với đơn ẩn danh là giới hạn theo IP lo (không khoá máy — BUG-017).
       Ẩn danh cũng đã bị siết bằng hai điều kiện khác: nội dung phải đủ dài
       (ANON_MIN_LENGTH) và chỉ áp dụng cho nhóm tố giác tội phạm.

       ⚠️ VẪN NHẬN otpToken nếu trình duyệt cũ còn gửi lên — chỉ là không bắt
       buộc nữa. Bỏ hẳn việc đọc trường này sẽ làm hỏng các phiên đang mở dở. */

    if (!isAnonymous) {
      // 🔒 CHẶN SỚM: ý kiến này có danh tính, mà danh tính thì BẮT BUỘC phải mã hoá.
      // Khoá hỏng -> từ chối nhận luôn, KHÔNG lưu gì vào database.
      // Thà bà con phải gửi lại sau, còn hơn tên và số điện thoại người tố giác
      // nằm dạng chữ trần trong database mà không ai hay biết.
      if (!encryptionEnabled()) {
        console.error('🔴 TỪ CHỐI nhận ý kiến có danh tính —', encryptionProblem());
        return res.status(503).json({
          error:
            'Hệ thống tạm thời không tiếp nhận ý kiến có thông tin liên hệ do sự cố kỹ thuật về bảo mật. '
            + 'Nếu việc gấp, bà con có thể gửi TỐ GIÁC ẨN DANH (vẫn hoạt động bình thường) '
            + 'hoặc gọi ngay 113 nếu vấn đề khẩn cấp. Mong bà con thông cảm.',
          code: 'ENCRYPTION_UNAVAILABLE',
        });
      }

      if (!fullName) return res.status(400).json({ error: 'Vui lòng nhập họ và tên.' });

      /* MÃ THIẾT BỊ BẮT BUỘC (ADR-003 §6). Nút "Tin rác" khoá đúng máy đã gửi
         bằng mã này; đơn có tên mà không có mã thì không khoá được gì, một đoạn
         mã tự động chỉ cần bỏ trường deviceId là gửi tiếp mãi. Giao diện luôn
         gửi mã (kể cả khi trình duyệt chặn bộ nhớ), nên chỉ yêu cầu dựng tay mới
         thiếu. Đánh đổi đã biết: mã do trình duyệt tự sinh, kẻ cố tình vẫn bịa
         được mã mới cho mỗi lần gửi — lớp này chỉ đóng đường "không có gì để
         khoá"; giới hạn theo mạng và số điện thoại vẫn là lớp chặn chính.
         Đơn ẩn danh không đi qua đây: không đọc mã máy của đơn ẩn danh (BUG-014). */
      if (!layMaThietBi(req)) {
        return res.status(400).json({
          error: 'Gửi thất bại: trình duyệt chưa cấp được mã thiết bị. Bà con vui lòng tải lại trang '
            + 'rồi gửi lại, hoặc dùng trình duyệt khác. Vấn đề khẩn cấp xin liên hệ ngay 113.',
          code: 'THIEU_MA_THIET_BI',
        });
      }

      /* --------------------------------------------------------------------
         XÁC THỰC EMAIL — TẠM TẮT

         Đặt BAT_XAC_THUC_EMAIL=true trong biến môi trường để bật lại. Toàn bộ
         mã xử lý OTP vẫn còn nguyên (routes/otp.js, lib/mailer.js) — chỉ là
         không chạy tới.

         Vì sao tắt: thêm một bước chờ đợi, mà nhiều bà con lớn tuổi không
         quen mở hộp thư trên điện thoại. Chống người máy đã có Turnstile lo,
         chống spam đã có chặn theo thiết bị.

         ⚠️ Phải khớp với cờ BAT_XAC_THUC_EMAIL bên giao diện. Lệch nhau thì
         giao diện cho qua mà máy chủ chặn — bà con điền xong bấm gửi lại báo
         lỗi, không hiểu vì sao.
         -------------------------------------------------------------------- */
      if (String(process.env.BAT_XAC_THUC_EMAIL || 'false') === 'true') {
        if (!email) return res.status(400).json({ error: 'Vui lòng nhập email để nhận mã xác thực.' });
        const otpCheck = verifyOtpToken(body.otpToken, email);
        if (!otpCheck.ok) return res.status(401).json({ error: otpCheck.error });
      }
    }

    // 2) Lá chắn văn bản — quét cả content và normalizedContent do trình duyệt gửi
    const scan = scanTextForThreats(content);
    if (!scan.safe) return res.status(400).json({ error: `Nội dung chứa yếu tố không an toàn (${scan.reasons.join(', ')}).` });
    if (normalizedContent !== content) {
      const scanNorm = scanTextForThreats(normalizedContent);
      if (!scanNorm.safe) {
        return res.status(400).json({ error: `Nội dung chứa yếu tố không an toàn (${scanNorm.reasons.join(', ')}).` });
      }
    }
    if (containsProfanity(content) || containsProfanity(normalizedContent) || containsProfanity(fullName)) {
      return res.status(400).json({ error: 'Nội dung chứa ngôn từ không phù hợp. Vui lòng diễn đạt lịch sự.' });
    }

    /* 2b) CHẶN NỘI DUNG NHẢM
       Ô nội dung bắt tối thiểu 20 ký tự để bà con mô tả cho rõ. Nhưng người
       muốn nghịch chỉ cần gõ bừa cho đủ 20 ký tự ("Aaaabdjiwma...") là gửi
       được. Mỗi ý kiến rác đều tốn công cán bộ mở ra đọc rồi mới xoá.

       Bộ lọc đặt ở mức DỄ DÃI, phải có ít nhất hai dấu hiệu mạnh mới chặn —
       thà bỏ lọt vài ý kiến rác còn hơn chặn nhầm một tố giác thật. */
    const nham = kiemTraNoiDungNham(content);
    if (nham.nham) {
      console.warn(`Chặn nội dung nhảm (${nham.diem}đ): ${nham.chiTiet.join(' · ')}`);
      return res.status(400).json({ error: nham.lyDo, code: 'NOI_DUNG_KHONG_RO' });
    }
    if (!isAnonymous) {
      const tenNham = kiemTraHoTenNham(fullName);
      if (tenNham.nham) return res.status(400).json({ error: tenNham.lyDo });
    }

    // 3) Số điện thoại nghiêm ngặt
    const phoneErr = isAnonymous ? null : getPhoneError(phone);
    if (phoneErr) return res.status(400).json({ error: `Số điện thoại: ${phoneErr.toLowerCase()}.` });

    /* 3b) XÁC MINH SỐ BẮT BUỘC VỚI TIN CÓ TÊN (P134) — chỉ khi bật XAC_MINH_SDT_BAT_BUOC.
       Chặn TRƯỚC giữ chỗ / đếm / ghi: tin bị từ chối không ăn hạn mức của số đó.
       Tin ẩn danh không bao giờ bị đòi (xem routes/xac-minh-sdt.js). */
    const chanXacMinh = chanTinChuaXacMinh({ isAnonymous, veSdt: body.veSdt, phone });
    if (chanXacMinh) return res.status(chanXacMinh.status).json(chanXacMinh.body);

    // 4) Chống spam — dò theo IP và BĂM SĐT (băm dựa trên content chuẩn hoá ở máy chủ)
    const contentHash = sha256(content.trim().toLowerCase().replace(/\s+/g, ' '));
    const phoneHash = isAnonymous ? null : hashPhone(phone);

    /* GIỮ CHỖ TRƯỚC KHI ĐẾM (luật 6, ADR-003 việc 1). Mọi phép đếm bên dưới
       và câu INSERT chạy trong lúc giữ chỗ, nên hai yêu cầu cùng mạng, cùng số
       điện thoại hay cùng nội dung không thể cùng đếm "chưa đủ" rồi cùng ghi. */
    /* XÁC MINH THÊM (P88): kiểm mã tươi TRƯỚC khi giữ chỗ. Gọi Cloudflare có thể
       mất tới 8 giây — làm trong lúc giữ chỗ thì cả mạng 4G chung bị khoá theo
       (người khác cùng mạng nhận "đang nhận một ý kiến khác"). Chỉ gọi khi đơn có
       kèm mã — đơn thường không tốn lượt hỏi Cloudflare nào. */
    /* BUG-066 (A5): lúc máy chủ không tới được Cloudflare, mã xác minh thêm có thể là lời giải thử
       thách dự phòng ("du-phong:..."). Dạng mã chỉ chọn CÁCH KIỂM; mở hay không là do phép dò của
       máy chủ (xacMinhThemQuaDuPhong) — Cloudflare trả lời thì lời giải không qua (B1, B2). */
    const coMaThem = typeof body.xacMinhThem === 'string' && body.xacMinhThem !== '';
    const xacMinhThem = !coMaThem ? { ok: false }
      : tachXacMinhThem(body.xacMinhThem) ? await xacMinhThemQuaDuPhong(pool, body.xacMinhThem)
        : (await giuMaXacMinhThem(body.xacMinhThem)) ? await xacMinhNghiemNgat(body.xacMinhThem, ip)
          : { ok: false };

    giu = await giuCho(pool, khoaCuaLanGui({ ipHash, phoneHash, contentHash }));
    if (!giu.ok) {
      return res.status(429).json({
        error: 'Hệ thống đang nhận một ý kiến khác gửi từ cùng thiết bị hoặc cùng mạng. '
          + 'Bà con vui lòng chờ vài giây rồi bấm gửi lại. Việc khẩn cấp xin gọi ngay 113.',
      });
    }
    /* Tra lại sau khi giữ chỗ: lần gửi lại chen vào lúc lần đầu đang lưu thì chờ ở
       chỗ giữ, tới đây lần đầu đã lưu xong -> trả lại thay vì báo trùng */
    if (lanGui && (await traLaiNeuDaNhan(res, lanGui, dongDon))) return;

    /* Đếm TÁCH RIÊNG theo mạng và theo số điện thoại: hai loại giới hạn xử lý
       khác nhau (mạng: chặn mềm; số: chặn cứng) — P88 */
    const sdt = phoneHash || '__none__';
    const [spam] = await pool.query(
      `SELECT COUNT(*) AS cnt,
              SUM(ip_address = ?) AS cnt_mang,
              MAX(CASE WHEN ip_address = ? THEN created_at END) AS last_mang,
              SUM(sender_phone_hash IS NOT NULL AND sender_phone_hash = ?) AS cnt_sdt,
              MAX(CASE WHEN sender_phone_hash IS NOT NULL AND sender_phone_hash = ? THEN created_at END) AS last_sdt,
              EXISTS(SELECT 1 FROM submissions WHERE content_hash=? AND created_at > NOW()-INTERVAL 1 HOUR) AS dup
       FROM submissions
       WHERE (ip_address=? OR (sender_phone_hash IS NOT NULL AND sender_phone_hash=?)) AND created_at > NOW()-INTERVAL 1 HOUR`,
      [ipHash, ipHash, sdt, sdt, contentHash, ipHash, sdt]
    );
    const info = spam[0];
    if (info.dup) return res.status(429).json({ error: 'Nội dung này bà con vừa gửi rồi. Vui lòng dùng mã tra cứu đã cấp để theo dõi.' });

    /* CHỐNG TRÙNG GẦN ĐÚNG — bắt cả khi nội dung bị sửa nhẹ để né.
       Băm chính xác ở trên chỉ bắt bản giống hệt; đổi dấu câu hay chèn
       vài chữ là qua. Lớp này so độ tương đồng nên bắt được.
       Cùng IP + giống >=75% -> chặn. Khác IP -> không chặn (có thể là
       nhiều người dân cùng phản ánh một vụ thật) mà ĐÁNH DẤU cho cán bộ xem. */
    const trungLap = await kiemTraTrungLapGanDung(pool, content, ipHash);
    if (trungLap.chan) {
      return res.status(429).json({ error: trungLap.lyDo });
    }

    // Chờ giữa 2 lần gửi — ẩn danh phải chờ LÂU HƠN (10 phút thay vì 2 phút)
    const cooldown = isAnonymous ? ANON_COOLDOWN_MS : COOLDOWN_MS;
    const conCho = (luc) => (luc ? cooldown - (Date.now() - new Date(luc).getTime()) : 0);
    const loiCho = (ms) => (isAnonymous
      ? `Gửi ẩn danh được giới hạn chặt để chống tin rác. Vui lòng chờ thêm ${Math.ceil(ms / 60_000)} phút.`
      : `Bà con vừa gửi một ý kiến. Vui lòng chờ thêm ${Math.ceil(ms / 1000)} giây.`);

    /* THEO SỐ ĐIỆN THOẠI — CỨNG. Cùng một số là cùng một người, xác minh thêm
       không mở được (P88). Kiểm trước để không tốn lượt hỏi Cloudflare. */
    if (!isAnonymous) {
      const choSdt = conCho(info.last_sdt);
      if (choSdt > 0) return res.status(429).json({ error: loiCho(choSdt) });
      if (Number(info.cnt_sdt) >= MAX_PER_HOUR) {
        return res.status(429).json({ error: `Mỗi số điện thoại chỉ được gửi tối đa ${MAX_PER_HOUR} ý kiến trong 1 giờ.` });
      }
    }

    /* THEO MẠNG — MỀM khi có Turnstile (P88). Ẩn danh: tối đa 2 ý kiến / NGÀY /
       mạng (ý kiến thường: 5 / giờ). */
    let anDanhTrongNgay = 0;
    if (isAnonymous) {
      const [[anonStat]] = await pool.query(
        `SELECT COUNT(*) AS cnt FROM submissions
         WHERE is_anonymous = TRUE AND ip_address = ? AND created_at > NOW() - INTERVAL 1 DAY`,
        [ipHash]
      );
      anDanhTrongNgay = Number(anonStat.cnt);
    }
    /* Chưa bật Turnstile: giữ NGUYÊN cách đếm cũ — tổng tin "cùng mạng HOẶC cùng
       số" trong giờ (3 tin cùng mạng + 3 tin cùng số ở mạng khác vẫn là 6) */
    if (!turnstileEnabled() && Number(info.cnt) >= MAX_PER_HOUR) {
      return res.status(429).json({ error: `Mỗi thiết bị chỉ được gửi tối đa ${MAX_PER_HOUR} ý kiến trong 1 giờ.` });
    }
    const choMang = conCho(info.last_mang);
    const soMang = Number(info.cnt_mang);
    const loiMang = choMang > 0 ? loiCho(choMang)
      : isAnonymous && anDanhTrongNgay >= ANON_MAX_PER_DAY
        ? `Mỗi thiết bị chỉ được gửi tối đa ${ANON_MAX_PER_DAY} ý kiến ẩn danh trong 24 giờ. Nếu vụ việc gấp, bà con vui lòng gửi có danh tính hoặc gọi 113.`
        : soMang >= MAX_PER_HOUR ? `Mỗi thiết bị chỉ được gửi tối đa ${MAX_PER_HOUR} ý kiến trong 1 giờ.` : null;
    if (loiMang) {
      /* Không có Turnstile: chặn cứng như cũ */
      if (!turnstileEnabled()) return res.status(429).json({ error: loiMang });
      /* BUG-071: chạm trần -> chỉ đếm, vẫn đi đường xác minh thêm như ngưỡng mềm */
      const tran = isAnonymous && anDanhTrongNgay >= ANON_MANG_TRAN_NGAY ? 'an_danh_ngay'
        : soMang >= MANG_TRAN_GIO ? 'gio' : null;
      /* Trần lũ: chặn hẳn, kể cả có mã. Mã lỗi riêng: giao diện KHÔNG mở ô xác minh (mở là lặp) */
      const luAnDanh = isAnonymous && anDanhTrongNgay >= ANON_MANG_LU_NGAY;
      if (luAnDanh || soMang >= MANG_LU_GIO) {
        await ghiChamTran(pool, tran, 'chan_lu');
        return res.status(429).json({
          error: (luAnDanh
            ? 'Mạng bà con đang dùng đang có lượng ý kiến ẩn danh gửi lên bất thường trong 24 giờ qua, '
            : 'Mạng bà con đang dùng đang có lượng ý kiến gửi lên bất thường trong 1 giờ qua, ')
            + 'hệ thống tạm ngừng nhận từ mạng này. Bà con thử lại sau, hoặc đổi sang mạng khác (wifi, 4G khác), '
            + 'hoặc tới trụ sở Công an. Việc khẩn cấp xin gọi ngay 113.',
          code: 'MANG_QUA_TAI',
        });
      }
      /* Mã tươi đi trong trường RIÊNG (xacMinhThem) — không lẫn với vé cổng vào
         (veVaoCua sống 6 giờ, dùng lại được) hay captchaToken của cổng. Hai mã lỗi
         KHÁC nhau: "chưa có mã" thì giao diện mở ô xác minh; "có mã mà không qua"
         thì báo lỗi — dùng chung một mã là giao diện mở lại ô, gửi lại, mãi mãi. */
      if (!coMaThem) {
        if (tran) await ghiChamTran(pool, tran, 'doi');
        return res.status(429).json({
          error: 'Mạng bà con đang dùng vừa có nhiều ý kiến gửi lên (thường do dùng chung mạng 4G hoặc wifi '
            + 'công cộng). Bà con bấm xác minh "không phải người máy" thêm một lần để gửi. '
            + 'Việc khẩn cấp xin gọi ngay 113.',
          code: 'CAN_XAC_MINH_THEM',
        });
      }
      if (!xacMinhThem.ok) {
        return res.status(429).json({
          error: 'Bước xác minh thêm chưa thành công hoặc hệ thống chưa kiểm được lúc này. Bà con chờ vài phút '
            + 'rồi bấm gửi lại. Việc khẩn cấp xin gọi ngay 113.',
          code: 'XAC_MINH_THEM_KHONG_QUA',
        });
      }
      if (xacMinhThem.duPhong) quaDuPhong = true;
      if (tran) await ghiChamTran(pool, tran, 'qua');
    }

    /* BUG-066 (B4): đơn đi qua đường dự phòng giành một lượt ở bộ đếm RIÊNG, atomic (theo mạng đã
       băm miền riêng, theo vé). Đặt SAU mọi ngưỡng thường — lượt bị các ngưỡng đó chặn không tốn
       hạn mức dự phòng — và TRƯỚC câu INSERT. */
    if (quaDuPhong && !(await giuLuotDuPhong(pool, req, cong.maVe))) {
      return res.status(429).json({ error: LOI_HET_LUOT_DU_PHONG, code: 'HET_LUOT_DU_PHONG' });
    }

    // 5) Sinh mã tra cứu không trùng
    let trackingCode = generateTrackingCode();
    for (let i = 0; i < 5; i++) {
      const [exist] = await pool.query('SELECT 1 FROM submissions WHERE tracking_code=?', [trackingCode]);
      if (exist.length === 0) break;
      trackingCode = generateTrackingCode();
    }

    // 6) Tính HẠN XỬ LÝ (SLA) theo quy định của từng nhóm
    const catId = CAT_CODE_TO_ID[category];
    let slaDays = 15;
    try {
      const [[cat]] = await pool.query('SELECT sla_days FROM categories WHERE id=?', [catId]);
      if (cat?.sla_days) slaDays = cat.sla_days;
    } catch { /* chưa nâng cấp v2 -> dùng mặc định */ }
    const deadlineAt = new Date(Date.now() + slaDays * 24 * 60 * 60 * 1000);

    /* 6b) GỘP SỰ KIỆN TRÙNG LẶP — "nhiều người cùng báo 1 vụ việc".
       Tìm TRƯỚC khi lưu, vì cần so với các ý kiến ĐÃ có trong database.
       Không chặn gì cả — chỉ để nối vào cùng 1 nhóm sau khi lưu xong. */
    const suKienTrung = await timSuKienTrung(pool, { noiDung: content, wardId, categoryId: catId });

    /* ---------------------------------------------------------------------
       6b) XÉT CHẶN NGẦM (shadow ban)

       Thiết bị hoặc IP đang bị khoá thì VẪN nhận đơn, VẪN cấp mã tra cứu, màn
       hình VẪN báo thành công — nhưng đánh dấu is_spam = 1 để đơn không vào
       hàng chờ của cán bộ.

       Vì sao không báo thẳng "bạn bị khoá": báo thẳng là mách nước, kẻ phá
       hoại xoá bộ nhớ trình duyệt đổi máy ngay. Chặn ngầm thì họ tưởng bình
       thường, gửi mãi chẳng ai xử lý rồi mất hứng.
       --------------------------------------------------------------------- */
    const { chanNgam, deviceId } = await xetTruocKhiNhan(pool, req);
    const thoiGianDien = danhGiaThoiGianDien(body.phieuMoForm);

    /* ---------------------------------------------------------------------
       6c) SINH MÃ PIN VÀO PHÒNG CHAT

       Cấp MỘT LẦN duy nhất, trả về cho bà con ngay màn hình xác nhận. Database
       chỉ giữ bản băm (scrypt, lib/bam-pin.js) — quản trị viên cũng không đọc lại được,
       đúng nguyên tắc đã áp dụng cho mật khẩu cán bộ.

       Mất PIN thì không vào phòng chat được nữa, nhưng vẫn tra cứu tiến độ
       bình thường bằng mã tra cứu. Đánh đổi này chấp nhận được: chat chứa câu
       hỏi nghiệp vụ của cán bộ, lộ ra là lộ hướng xác minh.

       Bộ sinh số AN TOÀN (crypto.randomInt), như mã tra cứu — KHÔNG Math.random:
       trạng thái của nó suy ra được từ các kết quả trước (BUG-039).
       --------------------------------------------------------------------- */
    /* Đơn có mã lần gửi: PIN tính từ mã (HMAC có pepper, mã là UUID 122 bit chỉ trình
       duyệt người gửi biết) để gửi lại trả ĐÚNG PIN này — P91 */
    const chatPin = lanGui ? pinTuMaLanGui(lanGui.ma) : String(crypto.randomInt(100000, 1_000_000));
    const chatPinHash = await bamPin(chatPin); // luồng phụ, không chặn người khác (ND-064)

    /* TOẠ ĐỘ VỤ VIỆC — người dân tự nguyện gửi, có thể không có.

       Kiểm chặt: phải là số, phải nằm trong khoảng hợp lệ của toạ độ địa cầu.
       Sai thì bỏ qua chứ KHÔNG từ chối cả ý kiến — toạ độ chỉ là thông tin
       thêm, không đáng để làm hỏng việc gửi tin của bà con. */
    let viTriLat = null;
    let viTriLng = null;
    {
      const v = body.viTri;
      if (v && typeof v === 'object') {
        const la = Number(v.lat);
        const lo = Number(v.lng);
        if (Number.isFinite(la) && Number.isFinite(lo)
            && la >= -90 && la <= 90 && lo >= -180 && lo <= 180) {
          viTriLat = la;
          viTriLng = lo;
        }
      }
    }

    /* Cột toạ độ chỉ có sau khi chạy nang_cap_v16.sql. Kiểm một lần rồi nhớ,
       để máy chủ chưa nâng cấp database vẫn nhận được ý kiến bình thường —
       chỉ là không lưu toạ độ. Thà thiếu toạ độ còn hơn chặn cả việc gửi tin. */
    const coCotToaDo = await kiemCotToaDo();
    /* TIN TỐ GIÁC MẬT (ADR-003 việc 12): tố cáo cán bộ, người nhà nước thì gắn
       cờ NGAY TRONG câu INSERT — không UPDATE sau: giữa hai câu có một khoảng
       cán bộ thấy được tin, và UPDATE lỗi thì tin nằm lại luồng thường. Chưa
       có cột (chưa chạy v26) thì cán bộ vốn không thấy hồ sơ nào (fail-safe). */
    const coCotMat = await coCotCo();
    const toGiacMat = nhanDienToGiacMat(content).mat;
    /* NHÃN "ĐÃ XÁC MINH SỐ" (P89): vé từ /api/xac-minh-sdt/xac-nhan phải đúng là của
       SỐ GHI TRONG TIN. Thiếu/sai/hết hạn -> 0, vẫn nhận tin (không bao giờ chặn).
       Tin ẩn danh: NULL, không đọc vé — không để lại gì nối tin với một số. */
    const coCotSdt = await kiemCotSdtXacMinh();
    const sdtXacMinh = isAnonymous ? null : (veSdtHopLe(body.veSdt, phone) ? 1 : 0);

    // 7) Lưu ý kiến — DANH TÍNH ĐƯỢC MÃ HOÁ (trigger tự ghi lịch sử "Đã tiếp nhận")
    /* P91: băm mã lần gửi đi CÙNG câu INSERT (cột UNIQUE) — đơn và mã cùng có hoặc
       cùng không; hai lần gửi dồn cùng mã chỉ một câu INSERT qua */
    let result;
    try {
    /* Băm cũ quá hạn của chính mã này (bộ dọn chưa kịp xoá) không được chặn lần lưu mới */
    if (lanGui) await xoaMaLanGuiCu(pool, lanGui.bam);
    [result] = await pool.query(
      `INSERT INTO submissions
       (tracking_code, original_content, ai_processed_content, category_id, ai_suggested_category_id,
        content_hash, sender_name, sender_phone, sender_phone_hash, sender_email,
        status, ip_address, user_agent, deadline_at, ward_id, is_verified_otp, is_anonymous, urgency,
        is_flagged, flag_reason, device_id, is_spam, chat_pin_hash${coCotToaDo ? ', incident_lat, incident_lng' : ''}${coCotMat ? ', to_giac_mat' : ''}${coCotSdt ? ', sdt_xac_minh' : ''}${lanGui ? ', lan_gui_bam, lan_gui_dau' : ''})
       VALUES (?,?,?,?,?, ?,?,?,?,?, ?,?,?,?,?, ?,?,?, ?,?, ?,?,?${coCotToaDo ? ', ?,?' : ''}${coCotMat ? ', ?' : ''}${coCotSdt ? ', ?' : ''}${lanGui ? ', ?, ?' : ''})`,
      [
        // 1-5
        trackingCode, content, normalizedContent, catId, catId,
        // 6-10  (danh tính: ẩn danh -> NULL)
        contentHash,
        isAnonymous ? null : encrypt(fullName),
        isAnonymous ? null : encrypt(phone),
        phoneHash,
        isAnonymous || !email ? null : encrypt(email),
        // 11-15
        // ẨN DANH -> vào HÀNG CHỜ KIỂM DUYỆT (cán bộ duyệt mới vào quy trình chính,
        // giống cách cơ quan thật sàng lọc tin báo nặc danh)
        // Bị chặn ngầm -> 'spam' ngay, không vào hàng chờ làm phiền cán bộ
        chanNgam ? 'spam' : (isAnonymous ? 'pending_review' : 'received'),
        ipHash,
        // User-Agent của người gửi ẨN DANH: KHÔNG lưu. Chuỗi UA hiếm cộng với
        // thời điểm gửi là một dấu vân tay đủ hẹp để lần ra người tố giác.
        isAnonymous ? null : (req.headers['user-agent'] || '').slice(0, 255),
        deadlineAt,
        wardId,
        // 16-17
        !isAnonymous,
        isAnonymous,
        urgency,
        // Cờ nghi gửi hàng loạt (lớp chống trùng gần đúng phát hiện)
        /* Cờ: nghi gửi hàng loạt (chống trùng gần đúng) HOẶC nghi máy tự động
           (thời gian điền đơn do máy chủ đo — ADR-003 việc 24). Chỉ gắn cờ,
           không từ chối; cán bộ thấy lý do ở trang chi tiết. */
        /* BUG-066: đơn qua cổng dự phòng luôn gắn cờ, ghi chú dự phòng đứng ĐẦU — cột VARCHAR(255)
           cắt bớt thì phần đó còn nguyên. Hai cột có từ lược đồ gốc: không phụ thuộc tệp nâng cấp. */
        trungLap.danhDau || thoiGianDien.nghiMay || quaDuPhong ? 1 : 0,
        [quaDuPhong ? GHI_CHU_DU_PHONG : null, trungLap.ghiChu, thoiGianDien.ghiChu]
          .filter(Boolean).join(' · ').slice(0, 255) || null,
        // 21-23: chặn spam theo thiết bị + mã PIN vào phòng chat.
        // Đơn ẩn danh KHÔNG mang mã máy (BUG-017, SEC-DEC-008 M-B): xetTruocKhiNhan
        // đã không đọc nó; chặn thêm ở đây vì đây là chỗ GHI vào CSDL.
        isAnonymous ? null : (deviceId || null),
        chanNgam ? 1 : 0,
        chatPinHash,
        /* Toạ độ chỉ thêm vào khi database đã có cột — thứ tự phải khớp với
           phần dựng câu lệnh ở trên. */
        ...(coCotToaDo ? [viTriLat, viTriLng] : []),
        ...(coCotMat ? [toGiacMat ? 1 : 0] : []),
        ...(coCotSdt ? [sdtXacMinh] : []),
        ...(lanGui ? [lanGui.bam, lanGui.dau] : []),
      ]
    );
    } catch (err) {
      /* Lần gửi cùng mã khác đã INSERT trước (chen qua chỗ giữ, vd khác normalizedContent) */
      if (lanGui && trungMaLanGui(err)) {
        if (await traLaiNeuDaNhan(res, lanGui, dongDon)) return;
        return res.status(409).json({ error: 'Ý kiến này đang được gửi. Bà con chờ vài giây rồi thử lại — không cần điền lại.', code: 'DANG_GUI' });
      }
      throw err;
    }

    /* Đã ghi xong: trả chỗ ngay, không giữ trong lúc lưu ảnh và tài liệu */
    await giu.nha();

    /* Đột biến số đơn theo địa bàn (ADR-003 việc 25) — chỉ cảnh báo, không
       chặn; hàm không ném lỗi nên không làm hỏng việc nhận tin */
    await xetDotBien(pool, wardId);

    // 7b) Nối ý kiến vừa lưu vào nhóm sự kiện (nếu tìm thấy ở bước 6b).
    // Làm SAU khi đã lưu xong, và bọc try/catch riêng — lỗi ở đây không
    // được phép làm hỏng việc bà con đã gửi thành công.
    if (suKienTrung) {
      try {
        let groupId = suKienTrung.incident_group_id;
        if (!groupId) {
          // Ý kiến khớp chưa thuộc nhóm nào -> tạo nhóm mới gồm cả 2
          const [g] = await pool.query(
            `INSERT INTO incident_groups
             (ward_id, category_id, first_submission_id, submission_count, first_reported_at, last_reported_at)
             VALUES (?,?,?,2,?,NOW())`,
            [wardId, catId, suKienTrung.id, suKienTrung.created_at]
          );
          groupId = g.insertId;
          await pool.query('UPDATE submissions SET incident_group_id=? WHERE id=?', [groupId, suKienTrung.id]);
        } else {
          // Nhóm đã có sẵn -> chỉ cần cộng thêm 1
          await pool.query(
            'UPDATE incident_groups SET submission_count = submission_count + 1, last_reported_at = NOW(), acknowledged = FALSE WHERE id = ?',
            [groupId]
          );
        }
        await pool.query('UPDATE submissions SET incident_group_id=? WHERE id=?', [groupId, result.insertId]);
      } catch (e) {
        console.warn('Không gộp được vào nhóm sự kiện (bỏ qua):', e.message);
      }
    }

    /* TỆP KHÔNG NHẬN ĐƯỢC (BUG-035, hướng B): bị chặn, thừa số lượng, hay lưu lỗi thì
       ý kiến vẫn nhận, nhưng phải BÁO — phản hồi kèm danh sách cho người dân, bảng
       tep_khong_nhan cho cán bộ (lib/tep-khong-nhan.js). Trước đây chỉ console.warn:
       người tố giác tưởng chứng cứ đã tới, cán bộ không biết từng có tệp. */
    const khongNhan = [];
    if (body.images !== undefined && body.images !== null && !Array.isArray(body.images)) khongNhan.push(moTaSaiDang('anh'));
    /* Phần thừa gộp MỘT mục — mỗi phần tử một mục thì mảng dựng tay dài là hàng triệu câu INSERT */
    if (anhGui.length > SO_ANH_TOI_DA) khongNhan.push(moTaThua('anh', anhGui.length - SO_ANH_TOI_DA, SO_ANH_TOI_DA));

    // 8) Lưu ảnh — lỗi không chặn ý kiến, nhưng được báo (BUG-035)
    if (images.length > 0) {
      let ketQuaAnh = null;
      try {
        /* ---------------------------------------------------------------
           KIỂM TRA AN TOÀN ẢNH NGAY TẠI MÁY CHỦ.

           Trước đây mọi ảnh gửi lên đều được ghi thẳng với trạng thái
           'safe' mà không kiểm gì. Các lá chắn chỉ nằm ở trình duyệt —
           tức là ở máy của người gửi, họ toàn quyền bỏ qua. Gọi thẳng API
           bằng công cụ dòng lệnh là nạp được tệp bất kỳ vào hệ thống.

           Nay máy chủ tự kiểm lại: chữ ký nhị phân, dấu vết mã thực thi,
           gói nén nối ở đuôi tệp, và với ảnh dạng link thì bắt buộc phải
           thuộc kho ảnh của đơn vị.
           --------------------------------------------------------------- */
        ketQuaAnh = locDanhSachAnh(images, {
          cloudName: (process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
          // Trình duyệt báo có ảnh nghi nhạy cảm -> đánh dấu chờ cán bộ xem
          canhBaoNoiDung: body.anhNghiNgo === true,
        });
      } catch (e) {
        console.error(`[ẢNH] Không kiểm được ảnh của ${trackingCode}:`, e.message);
        for (let i = 0; i < images.length; i += 1) khongNhan.push({ ten: `Ảnh ${i + 1}`, loai: 'anh', lyDo: LY_DO_LUU_LOI });
      }
      if (ketQuaAnh) {
        const { hopLe, biChan, canDuyet } = ketQuaAnh;
        if (biChan.length > 0) {
          console.warn(
            `[ẢNH] Chặn ${biChan.length} ảnh của ${trackingCode}: `
            + biChan.map((b) => `#${b.viTri} ${b.lyDo}`).join(' | ')
          );
          for (const b of biChan) khongNhan.push({ ten: `Ảnh ${b.viTri}`, loai: 'anh', lyDo: b.lyDo });
        }

        /* Có ảnh cần cán bộ xem -> cả ý kiến chuyển sang hàng chờ duyệt, ảnh không
           hiện ra ngoài cho tới khi được duyệt. Chuyển không được thì KHÔNG lưu ảnh
           (như trước), nhưng báo — mỗi ảnh đúng một lần (trọng tài P58) */
        let luuDuoc = true;
        if (canDuyet && !chanNgam) {
          try {
            await pool.query(
              `UPDATE submissions SET status = 'pending_review' WHERE id = ?`,
              [result.insertId]
            );
          } catch (e) {
            console.error(`[ẢNH] Không chuyển ${trackingCode} sang chờ duyệt:`, e.message);
            luuDuoc = false;
          }
        }

        /* Từng ảnh một: một ảnh lưu lỗi không kéo các ảnh còn lại mất theo */
        for (const { anh, trangThai, viTri } of hopLe) {
          if (!luuDuoc) { khongNhan.push({ ten: `Ảnh ${viTri}`, loai: 'anh', lyDo: LY_DO_LUU_LOI }); continue; }
          const laLink = typeof anh === 'object' && anh?.url;
          try {
            await pool.query(
              `INSERT INTO submission_images
               (submission_id, image_url, cloudinary_id, storage, mime_type, is_verified, moderation_status)
               VALUES (?,?,?,?,?,?,?)`,
              laLink
                ? [result.insertId, String(anh.url), anh.publicId || null, 'cloudinary', 'image/jpeg', true, trangThai]
                : [result.insertId, String(anh), null, 'base64', 'image/jpeg', true, trangThai]
            );
          } catch (e) {
            console.error(`[ẢNH] Lưu ảnh của ${trackingCode} lỗi:`, e.message);
            khongNhan.push({ ten: `Ảnh ${viTri}`, loai: 'anh', lyDo: LY_DO_LUU_LOI });
          }
        }
      }
    }

    /* 8b) LƯU TÀI LIỆU ĐÍNH KÈM (PDF, Word) — bỏ qua nếu lỗi, không chặn ý kiến.

       Người gửi khiếu nại, tố cáo hầu như luôn có giấy tờ: đơn đã nộp, quyết
       định hành chính bị khiếu nại, biên bản. Trước đây họ phải chụp ảnh từng
       trang, vừa khó đọc vừa dễ sót.

       ⚠️ TÀI LIỆU NGUY HIỂM HƠN ẢNH NHIỀU — PDF chạy được JavaScript, Word
       chạy được macro. Bộ kiểm ở lib/tai-lieu-an-toan.js soi bốn lớp: chữ ký
       nhị phân, macro, phần tự chạy trong PDF, và kích thước. Xem chú thích
       dài ở tệp đó. */
    if (body.taiLieu !== undefined && body.taiLieu !== null && !Array.isArray(body.taiLieu)) khongNhan.push(moTaSaiDang('tai_lieu'));
    if (Array.isArray(body.taiLieu) && body.taiLieu.length > 0) {
      /* Tên chỉ nhận chuỗi — đối tượng dựng tay làm String() ném lỗi ngay trong nhánh báo lỗi */
      const tenTL = (t, i) => (typeof t?.ten === 'string' && t.ten ? t.ten : `Tài liệu ${i + 1}`).slice(0, 150);
      if (body.taiLieu.length > MAX_SO_TAI_LIEU) {
        khongNhan.push(moTaThua('tai_lieu', body.taiLieu.length - MAX_SO_TAI_LIEU, MAX_SO_TAI_LIEU));
      }
      try {
        const { hopLe, biChan } = locDanhSachTaiLieu(body.taiLieu);
        /* Từng tệp một: một tệp lưu lỗi không kéo các tệp sau mất theo */
        for (const t of hopLe) {
          try {
            await pool.query(
              `INSERT INTO submission_images
               (submission_id, image_url, storage, mime_type, is_verified, moderation_status)
               VALUES (?,?,?,?,?,?)`,
              [result.insertId, t.data, 'base64', t.mime, false, 'suspicious']
            );
          } catch (e) {
            console.error(`[TÀI LIỆU] Lưu tệp của ${trackingCode} lỗi:`, e.message);
            khongNhan.push({ ten: t.ten, loai: 'tai_lieu', lyDo: LY_DO_LUU_LOI });
          }
        }
        if (biChan.length) {
          console.warn(`[TÀI LIỆU] ${trackingCode}: chặn ${biChan.length} tệp —`,
            biChan.map((x) => x.lyDo).join(' | '));
          for (const b of biChan) khongNhan.push({ ten: b.ten || 'Tài liệu', loai: 'tai_lieu', lyDo: b.lyDo });
        }
      } catch (e) {
        console.error(`[TÀI LIỆU] Không kiểm được tài liệu của ${trackingCode}:`, e.message);
        body.taiLieu.slice(0, MAX_SO_TAI_LIEU).forEach((t, i) => khongNhan.push({ ten: tenTL(t, i), loai: 'tai_lieu', lyDo: LY_DO_LUU_LOI }));
      }
    }
    await ghiTepKhongNhan(result.insertId, khongNhan);
    /* P91: đã lưu xong mọi tệp + dấu — lần gửi lại từ đây mới báo được danh sách thật */
    if (lanGui) {
      await danhDauXongLanGui(pool, result.insertId)
        .catch((e) => console.error('[gửi lại] không đánh dấu được "đã lưu xong tệp":', e.message));
    }

    res.status(201).json({
      trackingCode,
      /* MÃ PIN VÀO PHÒNG CHAT — trả về ĐÚNG MỘT LẦN duy nhất.
         Database chỉ giữ bản băm nên không cấp lại được. Màn hình xác
         nhận phải nhắc bà con lưu lại cùng mã tra cứu. */
      chatPin,
      pendingReview: isAnonymous,   // ẩn danh -> đang chờ cán bộ duyệt
      /* Tệp không nhận được + lý do — giao diện phải báo rõ (BUG-035). Có tên tệp vì
         chỉ trả về đúng trình duyệt người gửi; CSDL không lưu tên. */
      tepKhongNhan: choNguoiDan(khongNhan),
      content,
      normalizedContent,
      category,
      contact: isAnonymous ? { fullName: 'Ẩn danh', phone: '' } : { fullName, phone, ...(email ? { email } : {}) },
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Lỗi gửi ý kiến:', err);
    /* Cùng câu với giao diện (src/utils/loiGui.ts): gửi hỏng thì việc gấp
       phải biết gọi 113 ngay, không chờ "thử lại sau" (ADR-003 việc 7) */
    res.status(500).json({ error: 'Gửi thất bại — Vấn đề khẩn cấp liên hệ ngay 113 để được giải quyết.' });
  } finally {
    if (giu) await giu.nha();
  }
});

/* ==========================================================================
   KIỂM TRA THIẾT BỊ CÓ ĐANG BỊ KHOÁ KHÔNG — NAY LUÔN TRẢ "KHÔNG" (BUG-015)

   Trước đây giao diện gọi khi mở trang Gửi ý kiến, bị khoá thì thay cả biểu
   mẫu bằng màn hình khoá.

   ⚠️ VÌ SAO KHÔNG CÒN BÁO KHOÁ. Khoá tách theo loại đơn (lib/chan-spam.js).
   Báo khoá theo bất kỳ quy tắc nào có dính tới khoá LOẠI ẨN DANH là cho cán bộ
   một phép thử danh tính: đánh rác tố giác ẩn danh B, đánh rác một đơn có tên
   của ông P, rồi xem P có gặp màn hình khoá không — gặp thì B gửi từ máy của
   P. Còn báo khoá theo khoá loại CÓ TÊN thì màn hình thay cả biểu mẫu, chặn
   luôn kênh tố giác ẩn danh bằng một khoá do đơn có tên gây ra.
   Nên biểu mẫu luôn mở; đơn gửi vào loại đang khoá bị chặn ngầm — đúng thiết
   kế gốc "chặn ngầm chứ không báo thẳng". Máy bị khoá loại có tên thấy ô khiếu
   nại phía trên biểu mẫu (routes/khieu-nai.js chỉ đọc khoá loại có tên).
   Đánh đổi đã chấp nhận (Loc, SEC-DEC-005): người bị khoá oan không còn màn
   hình giải thích "tạm dừng tiếp nhận, việc gấp gọi 113".

   Giữ đường dẫn để trình duyệt còn bản giao diện cũ không gặp lỗi. KHÔNG đọc
   danh sách khoá ở đây — để không ai "sửa lại cho đúng" mà mở lại phép thử.
   ========================================================================== */
router.post('/kiem-tra-khoa', (_req, res) => {
  res.json({ biKhoa: false });
});

export default router;
