/** Xác thực cán bộ: đăng nhập, làm mới token, đăng xuất, xem thông tin bản thân */
import { Router } from 'express';
import { layIpThat, ghiNhatKy, khoaIp } from '../lib/helpers.js';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import rateLimit from 'express-rate-limit';
import { pool } from '../db.js';
import { verifyTurnstile } from '../lib/turnstile.js';
import { quaCongVao } from '../lib/cong-vao.js';
import { thuDuongDuPhong, xoaDemDuPhongTheoTen, LOI_HET_LUOT_DU_PHONG } from '../lib/dang-nhap-du-phong.js';
import { requireAuth } from '../middleware/auth.js';
import {
  signAccessToken, generateRefreshToken, hashRefreshToken,
} from '../lib/token.js';

const router = Router();

/* HASH GIẢ để so sánh khi KHÔNG tìm thấy tài khoản — chống dò tên đăng nhập
   bằng cách đo thời gian phản hồi.

   ⚠️ PHẢI LÀ BCRYPT THẬT, HỢP LỆ. Bản trước dùng chuỗi tự gõ
   '$2a$12$0000...' — chỉ dài 59 ký tự, sai định dạng, nên bcrypt.compare()
   phát hiện hỏng và trả về false NGAY LẬP TỨC (~0.4ms) thay vì tính toán
   ~200ms như với hash thật. Kết quả: sai-tên-tài-khoản trả lời nhanh hơn hẳn
   sai-mật-khẩu -> kẻ tấn công đo thời gian là liệt kê được tài khoản nào có
   thật, đúng thứ mà lớp phòng thủ này sinh ra để ngăn.

   Sinh lúc nạp module: tốn ~200ms một lần duy nhất, đổi lại luôn đúng định
   dạng và luôn khớp chi phí (cost) với hash thật trong database. */
export const DUMMY_HASH = bcrypt.hashSync('khong-bao-gio-trung-mat-khau-that', 12);

// Chống dò mật khẩu: tối đa 5 lần đăng nhập / 15 phút / IP
const loginLimiter = rateLimit({
  keyGenerator: (req) => khoaIp(req),   // IPv6 gom /64 (P87)
  windowMs: 15 * 60_000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Bạn đã thử đăng nhập quá nhiều lần. Vui lòng chờ 15 phút.' },
});

const refreshLimiter = rateLimit({
  keyGenerator: (req) => khoaIp(req),
  windowMs: 15 * 60_000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Thao tác làm mới phiên quá nhanh. Vui lòng thử lại sau ít phút.' },
});

/* LỖI ĐÃ SỬA: trước đây dùng `secure: process.env.NODE_ENV === 'production'`.
   Nhưng Render KHÔNG tự đặt biến NODE_ENV, nên nó luôn undefined -> cờ secure
   luôn FALSE ngay cả khi chạy thật. Hậu quả: vé đăng nhập của cán bộ có thể
   bị gửi qua kết nối HTTP không mã hoá.

   Cách sửa: mặc định BẬT secure, chỉ tắt khi chạy ở máy cá nhân (localhost).
   Nguyên tắc: an toàn là mặc định, nới lỏng phải khai báo tường minh. */
const CHAY_O_MAY_CA_NHAN =
  (process.env.CLIENT_URL || '').includes('localhost') ||
  (process.env.CLIENT_URL || '').includes('127.0.0.1');

const COOKIE_OPTS = {
  httpOnly: true,                    // JavaScript không đọc được -> chống XSS đánh cắp vé
  secure: !CHAY_O_MAY_CA_NHAN,       // BẬT mặc định, chỉ tắt khi chạy localhost
  sameSite: 'lax',
  maxAge: 30 * 86400_000,            // 30 ngày
  path: '/api/auth',
};

/* HỌ TOKEN (BUG-081). Mọi refresh token sinh ra từ CÙNG MỘT lần đăng nhập, qua các lần xoay vòng,
   mang cùng refresh_tokens.ho_token. Trước đây đăng xuất chỉ thu hồi đúng token trình duyệt đang
   cầm: kẻ có bản sao cookie làm mới trước thì giữ token mới của chuỗi, cán bộ đăng xuất bằng
   token cũ (đã bị xoay) — máy chủ báo xong mà phiên của kẻ gian sống tiếp tới 30 ngày.
   Nay: đăng xuất bằng BẤT KỲ token nào của họ thu hồi cả họ; token đã bị xoay mà vẫn đem đi làm
   mới (ngoài khoảng ân hạn) là DÙNG LẠI — thu hồi cả họ, ghi nhật ký. Họ khác (thiết bị khác của
   cùng cán bộ) không bị đụng: đây KHÔNG phải "đăng xuất mọi nơi" — việc đó là mốc thu hồi phiên
   (staff.sessions_valid_from, BUG-077).

   ÂN HẠN CHO TOKEN VỪA BỊ XOAY: hai tab cùng trình duyệt dùng chung hộp cookie; mỗi tab tự làm
   mới, nên hai lượt có thể mang cùng một token gần như cùng lúc. Lượt tới sau thấy token đã bị
   xoay — coi là dùng lại thì hai tab tự đá nhau. Trong GIAY_AN_HAN_XOAY giây sau khi xoay, lượt
   mang token đó nhận 409 PHIEN_VUA_XOAY: KHÔNG cấp gì (không vé, không cookie) và không thu hồi;
   giao diện thử lại bằng cookie mới mà tab kia vừa nhận. Đánh đổi đã chấp nhận: kẻ gian dùng lại
   token trong đúng khoảng đó không bị phát hiện ở lượt đó — nhưng cũng không được gì, và lượt
   dùng lại nào sau ân hạn (của kẻ gian, hoặc của nạn nhân khi kẻ gian xoay trước — giao diện thử
   lại lần cuối SAU ân hạn) vẫn thu hồi cả họ. Ân hạn tính bằng giờ KHO cả hai đầu. */
const GIAY_AN_HAN_XOAY = 10;
const LOI_VUA_XOAY = {
  error: 'Phiên vừa được làm mới ở một cửa sổ khác. Vui lòng thử lại.',
  code: 'PHIEN_VUA_XOAY',
  thuLaiSauGiay: GIAY_AN_HAN_XOAY,
};

/** Mã họ mới cho một lần đăng nhập */
const hoMoi = () => crypto.randomBytes(32).toString('hex');

/* Họ của token có từ trước v46 (hoặc do mã cũ ghi sau khi chạy v46): MỘT họ cho mỗi cán bộ, vì
   bảng cũ không ghi chuỗi xoay vòng. Công thức phải khớp database/nang_cap_v46.sql. */
const hoTruocV46 = (staffId) => crypto.createHash('sha256').update(`ho-truoc-v46:${staffId}`).digest('hex');

/** Họ của dòng token; dòng chưa có họ thì gán họ trước-v46 cho mọi dòng chưa có họ của cán bộ đó */
async function hoCua(dong) {
  if (dong.ho_token) return dong.ho_token;
  const ho = hoTruocV46(dong.staff_id);
  await pool.query('UPDATE refresh_tokens SET ho_token = ? WHERE staff_id = ? AND ho_token IS NULL',
    [ho, dong.staff_id]);
  return ho;
}

/* Thu hồi CẢ HỌ trong một câu (luật 6): đặt cờ họ trên MỌI dòng, kể cả dòng đã thu hồi — câu ghi
   token mới ở /refresh soi cờ này trên token gốc, nên một lượt làm mới đang chạy dở không ghi thêm
   được token sống vào họ đã chết. Trả số dòng đổi: 0 nghĩa là họ đã bị thu hồi từ trước. */
async function thuHoiHo(ho) {
  const [kq] = await pool.query(
    'UPDATE refresh_tokens SET revoked = TRUE, ho_da_thu_hoi = TRUE WHERE ho_token = ? AND ho_da_thu_hoi = FALSE',
    [ho]
  );
  return kq.affectedRows;
}

/* CHỐNG DÒ MẬT KHẨU — KHÔNG KHOÁ TÀI KHOẢN

   VÌ SAO KHÔNG KHOÁ:
   Khoá tài khoản nghe có vẻ an toàn nhưng lại tạo ra lỗ hổng khác nguy hiểm
   hơn: kẻ xấu chỉ cần cố ý gõ sai liên tục là KHOÁ ĐƯỢC cán bộ thật ra khỏi
   hệ thống. Cứ hết hạn khoá lại gõ sai tiếp — cán bộ vĩnh viễn không vào được.
   Với hệ thống tiếp nhận tin báo khẩn cấp, hậu quả đó nặng hơn cả việc bị dò
   mật khẩu.

   CÁCH LÀM THAY THẾ — BẮT XÁC MINH CAPTCHA:
   Sai từ 3 lần trở lên thì yêu cầu qua ô "Tôi không phải người máy".
     - Máy tự động dò mật khẩu -> KHÔNG vượt được captcha -> bị chặn
     - Cán bộ thật -> tích một cái là vào được ngay, KHÔNG bị khoá
   Bảo vệ đúng thứ cần bảo vệ mà không tạo cửa phá hoại mới. */
const SO_LAN_SAI_BAT_CAPTCHA = 3;

/* ĐẾM LẦN SAI THEO TÊN ĐÃ GÕ, KHÔNG THEO TÀI KHOẢN (BUG-054).

   Trước: chỉ tài khoản CÓ THẬT có bộ đếm (staff.failed_attempts), tên không có thật luôn 0 —
   cùng một chuỗi thao tác cho ra phản hồi khác nhau (canCaptcha ở lần sai thứ 3, lời "tích vào ô
   xác minh" ở lần thứ 4), kẻ dò biết tên nào là cán bộ thật. Nay đếm theo tên đã gõ (cắt khoảng
   trắng, chữ thường — MySQL so tên không phân biệt hoa thường) trong dem_gioi_han, NHƯ NHAU cho
   tên có và không có. Câu tăng là một câu (luật 6).

   Cửa sổ TRƯỢT 30 ngày: mỗi lần sai đẩy hạn ra thêm 30 ngày, nên bộ đếm chỉ về 0 khi đăng nhập
   đúng hoặc 30 ngày liền không ai gõ sai tên đó. Bộ đếm cũ không bao giờ tự về 0 — đây là nới
   nhỏ đã chấp nhận: kẻ dò được thêm 3 lần thử sau MỖI 30 ngày im lặng, đổi lại bảng không giữ mãi
   tên rác người ta gõ. Lưu bản băm của tên, không lưu tên. */
const GIAY_NHO_LAN_SAI = 30 * 86400;

/* KHOÁ BỘ ĐẾM tính từ tenChuan (xem chỗ tra tài khoản ở /login — BUG-056, BUG-057). gopTen gộp
   THÊM dấu, ký tự định dạng, vài chữ ghép: chỉ làm các cách viết na ná cộng chung một bộ đếm
   (bắt ô xác minh sớm hơn). An toàn không dựa vào việc gộp này đủ hay thiếu: cùng tenChuan thì
   cùng khoá, và chỉ đúng tenChuan mới vào được tài khoản. */
function gopTen(ten) {
  return String(ten).normalize('NFKD').replace(/[\p{M}\p{Cf}]/gu, '').toLowerCase()
    .replace(/đ/g, 'd').replace(/ß/g, 'ss').replace(/æ/g, 'ae').replace(/œ/g, 'oe')
    .replace(/ø/g, 'o').replace(/ł/g, 'l').replace(/ı/g, 'i')
    .replace(/\s+/g, ' ').trim();
}
const bamTen = (ten) => crypto.createHash('sha256').update(gopTen(ten)).digest('hex');
const khoaLanSai = (ten) => 'dang-nhap-sai:' + bamTen(ten);

/* GIÀNH LƯỢT TRƯỚC KHI SO MẬT KHẨU (BUG-052 lần 2, luật 6). Mỗi lượt đăng nhập TĂNG bộ đếm trước,
   rồi đọc lại để biết mình là lần thử thứ mấy; đúng mật khẩu thì xoá bộ đếm. Trước đây đọc số lần
   sai -> so bcrypt (~200 ms) -> mới tăng: N lượt song song cùng đọc thấy "chưa tới 3", cùng được so
   mật khẩu không qua ô xác minh (RETEST đo: 12 lượt thì 6 lọt). Đọc lại sau khi tăng có thể thấy cả
   lượt song song khác -> đếm DƯ, bắt ô xác minh sớm hơn: phía an toàn.
   Gán `so` TRƯỚC `het_han`: phép so het_han <= NOW() đọc hạn CŨ (như lib/dem-gioi-han.js). */
async function giuLanThu(ten) {
  const khoa = khoaLanSai(ten);
  await pool.query(
    `INSERT INTO dem_gioi_han (khoa, so, het_han) VALUES (?, 1, NOW() + INTERVAL ? SECOND)
     ON DUPLICATE KEY UPDATE so = CASE WHEN het_han <= NOW() THEN 1 ELSE so + 1 END,
                             het_han = NOW() + INTERVAL ? SECOND`,
    [khoa, GIAY_NHO_LAN_SAI, GIAY_NHO_LAN_SAI]
  );
  const [rows] = await pool.query('SELECT so FROM dem_gioi_han WHERE khoa = ?', [khoa]);
  return Number(rows[0]?.so || 1);
}

/** Ghi vết mọi lần đăng nhập thất bại — để phát hiện tấn công đang diễn ra */
async function ghiThatBai(staffId, username, ip) {
  try {
    await pool.query(
      `INSERT INTO staff_activity_logs (staff_id, action, ip_address, attempted_username)
       VALUES (?, 'login_failed', ?, ?)`,
      [staffId, ip, String(username || '').slice(0, 50)]
    );
  } catch {
    /* Bảng chưa nâng cấp v9 -> bỏ qua, KHÔNG làm hỏng luồng đăng nhập.
       Ghi nhật ký hỏng không được cản người dùng hợp lệ vào hệ thống. */
  }
}

/** POST /api/auth/login */
router.post('/login', loginLimiter, async (req, res) => {
  const { username, password } = req.body || {};
  /* Chỉ nhận chuỗi, có trần độ dài: mảng/đối tượng làm bcryptjs ném lỗi -> 500 (BUG-054) */
  if (typeof username !== 'string' || typeof password !== 'string' || !username.trim() || !password
      || username.length > 100 || password.length > 200) {
    return res.status(400).json({ error: 'Vui lòng nhập tên đăng nhập và mật khẩu.' });
  }

  try {
    const ip = (layIpThat(req) || '').trim();
    /* Lần đăng nhập SAI ghi KHOÁ MẠNG (IPv6 gom /64): màn hình cảnh báo dò mật
       khẩu (admin/logs.js /canh-bao) gom theo cột này — ghi địa chỉ đầy đủ thì kẻ
       dò đổi địa chỉ trong cùng dải là không bao giờ hiện cảnh báo (rà soát P87). */
    const ipKhoa = khoaIp(req);

    /* TÊN CHUẨN — xem giải thích ở chỗ tra tài khoản bên dưới. Tính trước cổng vào vì đường
       dự phòng (BUG-063) đếm theo tên đã gõ. */
    const tenChuan = username.trim().normalize('NFC').toLowerCase();

    /* ĐƯỜNG DỰ PHÒNG (BUG-063, SEC-DEC-063): Turnstile không qua được VÀ chính máy chủ tự dò thấy
       Cloudflare không trả lời VÀ IP thuộc mạng cơ quan đang được chặn thật -> lượt này được bỏ
       qua bước Turnstile, đổi lại phải giành chỗ ở bộ đếm dự phòng (lib/dang-nhap-du-phong.js).
       Thử NHIỀU NHẤT MỘT LẦN mỗi lượt: cổng vào đã dùng dự phòng thì ô xác minh bên dưới dùng lại
       kết quả đó, không dò và không đếm lần hai. */
    let duPhong = null;
    const thuDuPhong = async () => (duPhong ??= await thuDuongDuPhong(pool, req, bamTen(tenChuan)));

    /* CỔNG VÀO (ADR-003 việc 23): vé xác minh "không phải người máy" lấy khi
       vào trang. Kiểm TRƯỚC khi đụng tới tài khoản — máy dò mật khẩu gọi thẳng
       API thì dừng ở đây, không tốn một lần so bcrypt nào. Ô xác minh sau
       nhiều lần sai (bên dưới) vẫn giữ: vé sống vài giờ, dò mật khẩu cần chặn
       riêng theo tài khoản. */
    const cong = await quaCongVao(req.body, ip);
    if (!cong.ok) {
      const dp = await thuDuPhong();
      if (dp.hetLuot) return res.status(429).json({ error: LOI_HET_LUOT_DU_PHONG });
      if (!dp.ok) return res.status(403).json({ error: cong.error, code: cong.code });
    }

    /* TÊN CHUẨN — MỘT chuỗi dùng cho CẢ việc tra tài khoản LẪN khoá bộ đếm lần sai (BUG-057).
       Tra bằng LOWER(username) so TỪNG BYTE (utf8mb4_bin) với tên đã cắt khoảng trắng, NFC, chữ
       thường — KHÔNG để collation utf8mb4_unicode_ci của cột quyết định. Collation đó coi 'cánbo9',
       'canbo9' + U+0001, 'canbo٩'… là một với 'canbo9': mỗi cách viết vào được tài khoản mà bộ đếm
       lại khác (BUG-056), và mọi lần bắt chước collation bằng JavaScript đều hụt một nhóm ký tự —
       chỗ hụt làm tên có thật và tên không có phản hồi khác nhau (BUG-057, RETEST đo trên MariaDB).
       Nay hai chuỗi gõ vào được cùng một tài khoản thì CHẮC CHẮN cùng tenChuan, nên cùng bộ đếm;
       và đường đi giống hệt cho tên có và tên không có. Vẫn không phân biệt hoa thường.
       So với CẢ dạng NFC lẫn NFD của tenChuan: tên LƯU dạng dấu tổ hợp (NFD — vài bộ gõ sinh ra)
       mới đăng nhập được (hồi quy của bản vá này, RETEST đo trên MariaDB). Hai dạng đều suy ra từ
       cùng tenChuan nên khoá bộ đếm không đổi. Tên chứa chữ mà LOWER() của MySQL và toLowerCase()
       của JS hạ khác nhau (İ, Σ cuối từ…) thì không đăng nhập được — từ chối, không mở (ND-104). */

    /* Lấy thêm failed_attempts và locked_until. Dùng COALESCE để vẫn chạy
       được khi database chưa nâng cấp v9 — không làm sập đăng nhập.
       dang_thu_hoi_phien (BUG-077): mốc thu hồi phiên chưa qua (tính theo giờ KHO, cộng 2 giây
       cho khớp biên làm tròn của middleware/auth.js) -> chưa cho đăng nhập. Vé cấp lúc này
       mang iat trước mốc, requireAuth sẽ từ chối ngay — cấp ra chỉ để giao diện báo đăng nhập
       xong rồi đá ra. Đọc chung câu này, không thêm truy vấn. */
    let staff;
    try {
      const [rows] = await pool.query(
        `SELECT id, full_name, username, password_hash, role, is_active,
                COALESCE(failed_attempts, 0) AS failed_attempts, locked_until,
                (sessions_valid_from IS NOT NULL AND sessions_valid_from >= NOW() - INTERVAL 2 SECOND)
                  AS dang_thu_hoi_phien
         FROM staff WHERE LOWER(username) COLLATE utf8mb4_bin IN (?, ?)`,
        [tenChuan, tenChuan.normalize('NFD')]
      );
      staff = rows[0];
    } catch {
      // Chưa chạy v9 -> dùng truy vấn cũ
      const [rows] = await pool.query(
        'SELECT id, full_name, username, password_hash, role, is_active FROM staff WHERE LOWER(username) COLLATE utf8mb4_bin IN (?, ?)',
        [tenChuan, tenChuan.normalize('NFD')]
      );
      staff = rows[0];
    }

    /* ĐÃ SAI NHIỀU LẦN -> BẮT QUA CAPTCHA (không khoá tài khoản). Đếm theo TÊN ĐÃ GÕ, như nhau
       cho tên có thật và không có (BUG-054) — không đọc staff.failed_attempts ở đây. */
    const soLanThu = await giuLanThu(tenChuan);         // BUG-052 lần 2: giành lượt TRƯỚC
    const soLanSaiHienTai = soLanThu - 1;               // số lần sai trước lượt này
    if (soLanSaiHienTai >= SO_LAN_SAI_BAT_CAPTCHA) {
      const kq = duPhong?.ok ? duPhong : await verifyTurnstile(req.body?.captchaToken, ip);
      const dp = kq.ok ? kq : await thuDuPhong();
      if (!dp.ok) {
        await ghiThatBai(staff?.id ?? null, username, ipKhoa);
        if (dp.hetLuot) return res.status(429).json({ error: LOI_HET_LUOT_DU_PHONG });
        return res.status(401).json({
          error: 'Vui lòng tích vào ô xác minh "Tôi không phải là người máy" rồi đăng nhập lại.',
          canCaptcha: true,   // báo giao diện hiện ô captcha
        });
      }
    }

    // Luôn so sánh bcrypt kể cả khi không tìm thấy user -> chống dò tài khoản qua thời gian phản hồi
    const ok = await bcrypt.compare(password, staff?.password_hash || DUMMY_HASH);

    if (!staff || !ok) {
      // GHI VẾT — trước đây chỉ ghi lần đăng nhập THÀNH CÔNG, nên không
      // phát hiện được khi hệ thống đang bị dò mật khẩu.
      await ghiThatBai(staff?.id ?? null, username, ipKhoa);
      /* Bộ đếm theo tên đã tăng ở giuLanThu — không tăng lần nữa */

      /* staff.failed_attempts: giữ để ghi nhận theo tài khoản. Lớp CHẶN là bộ đếm theo tên đã gõ
         ở trên (BUG-054) — cũng không theo IP, kẻ đổi IP vẫn không vượt được. */
      const soLanSai = soLanThu;
      if (staff) {
        /* TĂNG TRONG CSDL, không ghi đè số đã đọc (BUG-052, luật 6): đọc ở trên rồi so bcrypt
           ~80 ms mới ghi, nên N lần sai song song cùng đọc một số cũ, cùng ghi "cũ + 1" —
           bộ đếm chỉ tăng 1, kẻ dò nhiều IP lách được ngưỡng bắt ô xác minh. */
        try {
          await pool.query('UPDATE staff SET failed_attempts = COALESCE(failed_attempts, 0) + 1 WHERE id = ?',
            [staff.id]);
        } catch { /* chưa nâng cấp v9 -> bỏ qua */ }
      }

      // Thông báo GIỐNG NHAU cho sai tên và sai mật khẩu -> không lộ tài khoản nào có thật.
      // Kèm cờ báo giao diện hiện ô captcha cho lần thử sau.
      return res.status(401).json({
        error: 'Tên đăng nhập hoặc mật khẩu không đúng.',
        canCaptcha: soLanSai >= SO_LAN_SAI_BAT_CAPTCHA,
      });
    }

    if (!staff.is_active) {
      await ghiThatBai(staff.id, username, ipKhoa);
      return res.status(403).json({ error: 'Tài khoản đã bị khoá.' });
    }

    if (Number(staff.dang_thu_hoi_phien)) {
      await ghiThatBai(staff.id, username, ipKhoa);
      return res.status(403).json({
        error: 'Phiên đăng nhập của tài khoản này đang bị thu hồi. Vui lòng thử lại sau hoặc liên hệ quản trị viên.',
      });
    }

    // Đăng nhập đúng -> xoá bộ đếm sai (cả bộ đếm theo tên đã gõ, BUG-054)
    await pool.query('DELETE FROM dem_gioi_han WHERE khoa = ?', [khoaLanSai(tenChuan)]);
    await xoaDemDuPhongTheoTen(pool, bamTen(tenChuan));   // BUG-063: cùng nhịp với bộ đếm lần sai
    try {
      await pool.query(
        'UPDATE staff SET failed_attempts = 0 WHERE id = ?',
        [staff.id]
      );
    } catch { /* chưa nâng cấp v9 -> bỏ qua */ }

    // Cấp access token + refresh token
    const accessToken = signAccessToken(staff);
    const { raw, hash, expiresAt } = generateRefreshToken();
    await pool.query(
      'INSERT INTO refresh_tokens (staff_id, token_hash, expires_at, ho_token) VALUES (?,?,?,?)',
      [staff.id, hash, expiresAt, hoMoi()]   // mỗi lần đăng nhập một họ mới (BUG-081)
    );
    await pool.query('UPDATE staff SET last_login = NOW() WHERE id = ?', [staff.id]);
    await pool.query(
      'INSERT INTO staff_activity_logs (staff_id, action, ip_address) VALUES (?,?,?)',
      [staff.id, 'login', ip]
    );

    res.cookie('refreshToken', raw, COOKIE_OPTS);
    res.json({
      accessToken,
      staff: { id: staff.id, name: staff.full_name, username: staff.username, role: staff.role },
    });
  } catch (err) {
    console.error('Lỗi đăng nhập:', err.message);
    res.status(500).json({ error: 'Lỗi máy chủ khi đăng nhập.' });
  }
});

/** POST /api/auth/refresh — dùng refresh token trong cookie lấy access token mới và xoay vòng token */
router.post('/refresh', refreshLimiter, async (req, res) => {
  const raw = req.cookies?.refreshToken;
  if (!raw) return res.status(401).json({ error: 'Không có phiên đăng nhập.' });

  try {
    const hash = hashRefreshToken(raw);
    /* truoc_moc_thu_hoi (BUG-077): phiên tạo trước mốc thu hồi của cán bộ (cộng 1 giây, cùng
       biên với middleware/auth.js). So created_at với mốc NGAY TRONG KHO: cả hai đều ghi bằng
       giờ kho, không có lệch giờ nào. created_at NULL mà có mốc -> coi là trước mốc (luật 1). */
    /* Đọc cả token ĐÃ thu hồi (BUG-081): token đã bị xoay mà còn đem đi làm mới là dấu hiệu bản
       sao cookie đang được dùng — phải biết nó thuộc họ nào để thu hồi cả họ. */
    const [rows] = await pool.query(
      `SELECT rt.id, rt.expires_at, rt.revoked, rt.ho_token, rt.ho_da_thu_hoi,
              (rt.xoay_luc IS NOT NULL AND rt.xoay_luc >= NOW() - INTERVAL ? SECOND) AS vua_xoay,
              s.id AS staff_id, s.full_name, s.username, s.role, s.is_active,
              (s.sessions_valid_from IS NOT NULL
               AND COALESCE(rt.created_at <= DATE_ADD(s.sessions_valid_from, INTERVAL 1 SECOND), 1)) AS truoc_moc_thu_hoi
       FROM refresh_tokens rt JOIN staff s ON s.id = rt.staff_id
       WHERE rt.token_hash = ?`,
      [GIAY_AN_HAN_XOAY, hash]
    );
    const row = rows[0];
    if (!row) return res.status(401).json({ error: 'Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.' });
    const ho = await hoCua(row);
    if (Number(row.revoked)) {
      /* Token vừa bị xoay, họ còn sống: lượt đua của tab khác cùng trình duyệt — không cấp, không
         thu hồi (xem GIAY_AN_HAN_XOAY). */
      if (Number(row.vua_xoay) && !Number(row.ho_da_thu_hoi)) return res.status(409).json(LOI_VUA_XOAY);
      /* DÙNG LẠI: thu hồi cả họ. Chỉ ghi nhật ký khi câu này thật sự cắt một họ còn sống — token
         của họ đã đăng xuất đem đi thử lại thì không còn gì để báo. */
      if (await thuHoiHo(ho) > 0) {
        await ghiNhatKy(pool, req, { hanhDong: 'dung_lai_phien', staffId: row.staff_id });
      }
      return res.status(401).json({ error: 'Phiên đăng nhập đã bị thu hồi. Vui lòng đăng nhập lại.' });
    }
    /* Kiểm TRƯỚC hạn dùng và khoá tài khoản: phiên trước mốc bị THU HỒI hẳn ngay lần dùng
       đầu, nên người vận hành xoá mốc (hay mở khoá) sau đó cũng không làm nó sống lại. */
    if (row && Number(row.truoc_moc_thu_hoi)) {
      await pool.query('UPDATE refresh_tokens SET revoked = TRUE WHERE id = ?', [row.id]);
      return res.status(401).json({ error: 'Phiên đăng nhập đã bị thu hồi. Vui lòng đăng nhập lại.' });
    }
    if (new Date(row.expires_at) < new Date() || !row.is_active) {
      return res.status(401).json({ error: 'Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.' });
    }
    /* Thu hồi nguyên tử token cũ -> xoay vòng sang token mới (chống dùng lại refresh token bị lộ) */
    const [thuHoi] = await pool.query(
      'UPDATE refresh_tokens SET revoked = TRUE, xoay_luc = NOW() WHERE id = ? AND revoked = FALSE',
      [row.id]
    );
    /* Thua lượt đua với một lượt làm mới (hay đăng xuất) khác vừa chạy: báo thử lại, không cấp.
       Lượt thử lại đi đúng nhánh "đã thu hồi" ở trên. */
    if (thuHoi.affectedRows !== 1) return res.status(409).json(LOI_VUA_XOAY);

    /* GHI PHIÊN MỚI CÓ ĐIỀU KIỆN (BUG-077, trọng tài P188 vòng 2): mốc đặt SAU câu SELECT trên
       mà TRƯỚC câu này (kho chậm, lượt refresh đang chạy dở) thì phiên mới mang created_at sau
       mốc — chuỗi xoay vòng từ một phiên gốc trước mốc sẽ sống tiếp 30 ngày. Nên câu ghi tự so
       mốc HIỆN HÀNH với thời điểm tạo của phiên gốc, trong cùng một câu (đọc staff có khoá,
       không lách bằng thứ tự được). Không ghi được dòng nào -> phiên gốc đã thu hồi ở trên, 401.
       Không thêm truy vấn: vẫn là câu INSERT cũ.
       BUG-081: cùng câu đó soi cờ họ đã thu hồi trên token gốc — đăng xuất chen vào giữa câu xoay
       vòng và câu này thì không có token sống nào được ghi thêm vào họ đã chết. Token mới mang
       đúng họ của token gốc. */
    const { raw: rawMoi, hash: hashMoi, expiresAt } = generateRefreshToken();
    const [ghi] = await pool.query(
      `INSERT INTO refresh_tokens (staff_id, token_hash, expires_at, ho_token)
       SELECT s.id, ?, ?, ? FROM staff s
       WHERE s.id = ? AND NOT EXISTS (
         SELECT 1 FROM refresh_tokens g
         WHERE g.id = ? AND (g.ho_da_thu_hoi = TRUE OR (s.sessions_valid_from IS NOT NULL
           AND COALESCE(g.created_at <= DATE_ADD(s.sessions_valid_from, INTERVAL 1 SECOND), 1))))`,
      [hashMoi, expiresAt, ho, row.staff_id, row.id]
    );
    if (ghi.affectedRows !== 1) {
      return res.status(401).json({ error: 'Phiên đăng nhập đã bị thu hồi. Vui lòng đăng nhập lại.' });
    }

    const accessToken = signAccessToken({
      id: row.staff_id, full_name: row.full_name, username: row.username, role: row.role,
    });
    res.cookie('refreshToken', rawMoi, COOKIE_OPTS);
    res.json({
      accessToken,
      staff: { id: row.staff_id, name: row.full_name, username: row.username, role: row.role },
    });
  } catch (err) {
    console.error('Lỗi refresh:', err.message);
    res.status(500).json({ error: 'Lỗi máy chủ.' });
  }
});

/** POST /api/auth/logout — thu hồi refresh token */
router.post('/logout', async (req, res) => {
  const raw = req.cookies?.refreshToken;
  if (raw) {
    let phien;
    try {
      const bam = hashRefreshToken(raw);
      /* Đăng xuất không đi qua requireAuth (mã truy cập có thể đã hết hạn) —
         biết là ai nhờ phiên đăng nhập còn sống trong refresh_tokens */
      /* Kể cả token ĐÃ thu hồi (BUG-081): cán bộ cầm token đã bị xoay (kẻ có bản sao cookie làm
         mới trước) thì đăng xuất vẫn phải cắt được token mới nhất của họ — thu hồi CẢ HỌ của lần
         đăng nhập này. Họ khác (thiết bị khác) giữ nguyên. */
      const [dong] = await pool.query(
        'SELECT staff_id, ho_token FROM refresh_tokens WHERE token_hash = ?', [bam]
      );
      phien = dong.length > 0 && await thuHoiHo(await hoCua(dong[0])) > 0 ? dong : [];
    } catch (err) {
      /* BUG-075: CHƯA thu hồi được thì KHÔNG báo đăng xuất thành công (luật 1). Trước đây lỗi
         bị nuốt rồi vẫn trả ok + xoá cookie: cán bộ (thường đăng xuất vì nghi lộ phiên hoặc
         dùng máy chung) tin phiên đã chết, trong khi bản sao cookie refresh vẫn đổi được
         access token mới tới 30 ngày. Giữ nguyên cookie để giao diện bấm lại được khi kho
         lên lại; xoá cookie ở đây là mất luôn cách thu hồi phiên đó từ trình duyệt này.
         Đánh đổi: lúc kho lỗi cán bộ không "đăng xuất" được ở trình duyệt — giao diện nói
         rõ điều đó, thay vì nói dối là đã xong. */
      console.error('Lỗi đăng xuất — chưa thu hồi được phiên:', err.message);
      return res.status(503).json({
        error: 'Chưa đăng xuất được ở máy chủ: phiên đăng nhập vẫn còn hiệu lực. Vui lòng thử lại sau ít phút.',
        chuaThuHoi: true,
      });
    }
    /* Phiên đã thu hồi xong — nhật ký hỏng không đổi kết quả đó (ghiNhatKy tự nuốt lỗi) */
    if (phien.length > 0) {
      await ghiNhatKy(pool, req, { hanhDong: 'logout', staffId: phien[0].staff_id });
    }
  }
  const { maxAge: _bo, ...clearOpts } = COOKIE_OPTS;
  res.clearCookie('refreshToken', clearOpts);
  res.json({ ok: true });
});

/** GET /api/auth/me — thông tin cán bộ đang đăng nhập */
router.get('/me', requireAuth, (req, res) => res.json({ staff: req.staff }));

export default router;
