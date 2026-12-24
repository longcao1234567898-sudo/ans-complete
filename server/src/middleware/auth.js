/** Middleware: yêu cầu đã đăng nhập. Gắn req.staff nếu token hợp lệ.
 *
 * ⚠️ KIỂM TRẠNG THÁI KHOÁ Ở MỖI YÊU CẦU — không chỉ kiểm chữ ký phiên.
 *
 * Lỗ hổng cũ: phiên truy cập sống 8 giờ, và lớp này chỉ kiểm chữ ký phiên chứ
 * không hỏi cơ sở dữ liệu. Nên khoá một tài khoản xong — kể cả đã thu hồi phiên
 * làm mới và chặn đăng nhập lại — người đó VẪN DÙNG TIẾP ĐƯỢC tới 8 tiếng bằng
 * phiên đang cầm. Một cán bộ bị khoá vì vi phạm vẫn xem được danh tính người
 * tố giác suốt buổi làm việc hôm đó.
 *
 * Nay mỗi yêu cầu hỏi lại cơ sở dữ liệu tài khoản còn hoạt động không.
 *
 * Bộ nhớ đệm 30 giây: không hỏi lại ở MỌI yêu cầu, vì mở một trang quản trị
 * phát ra cả chục yêu cầu cùng lúc. 30 giây đủ ngắn để việc khoá có hiệu lực
 * gần như tức thì, đủ dài để không làm chậm hệ thống.
 */
import { verifyAccessToken } from '../lib/token.js';
import { laCanBoHopLe } from './authorize.js';
import { pool } from '../db.js';
import { laLoiKhoTamNgung, traLoiKhoTamNgung } from '../lib/han-cho-kho.js';

const HAN_DEM_MS = 30_000;
const demTrangThai = new Map();   // staffId -> { conHoatDong, role, luc }

async function trangThaiTaiKhoan(staffId) {
  const d = demTrangThai.get(staffId);
  if (d && Date.now() - d.luc < HAN_DEM_MS) return d;

  try {
    const [rows] = await pool.query('SELECT is_active FROM staff WHERE id = ?', [staffId]);
    const ok = Array.isArray(rows) && rows.length > 0 && Boolean(rows[0].is_active);
    let role = null;
    if (ok) {
      try {
        const [rRole] = await pool.query('SELECT role FROM staff WHERE id = ?', [staffId]);
        if (Array.isArray(rRole) && typeof rRole[0]?.role === 'string') {
          role = rRole[0].role;
        }
      } catch (err) {
        /* BUG-065: kho tạm ngưng thì KHÔNG giữ role trong JWT (rồi nhớ 30 s) — người vừa bị
           hạ quyền sẽ giữ quyền cũ. Ném ra nhánh chặn bên dưới. */
        if (laLoiKhoTamNgung(err)) throw err;
        /* bảng staff tối giản trong test cũ chưa có cột role -> giữ role từ JWT */
      }
    }
    const kq = { conHoatDong: ok, role, luc: Date.now() };
    demTrangThai.set(staffId, kq);
    return kq;
  } catch (err) {
    /* ⚠️ CƠ SỞ DỮ LIỆU HỎNG THÌ CHẶN, không cho qua.
       Cho qua khi không kiểm được là mở cửa cho tài khoản đã bị khoá. Cơ sở
       dữ liệu đã hỏng thì trang quản trị cũng không làm được gì, chặn luôn
       không mất gì thêm. */
    console.error('[auth] không kiểm được trạng thái tài khoản:', err.message);
    /* BUG-065: kho tạm ngưng -> vẫn CHẶN, nhưng báo 503 "thử lại sau" thay vì 401 "tài khoản
       bị khoá": 401 làm giao diện cán bộ xoá phiên, đăng xuất mọi người lúc kho chập chờn. */
    return { conHoatDong: false, role: null, luc: 0, khoTamNgung: laLoiKhoTamNgung(err) };
  }
}

/** Xoá bộ nhớ đệm của một tài khoản — gọi ngay sau khi khoá để có hiệu lực tức thì. */
export function xoaDemTrangThai(staffId) {
  if (staffId === undefined) demTrangThai.clear();
  else demTrangThai.delete(Number(staffId));
}

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Chưa đăng nhập.' });

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    return res.status(401).json({ error: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' });
  }

  /* Kiểm hình dạng vé TRƯỚC khi hỏi cơ sở dữ liệu (BUG-001). verifyAccessToken
     đã chặn vé không mang dấu cán bộ; đây là lớp thứ hai cho nhiều router con
     chỉ dựa vào requireAuth mà không gọi authorize(). Không dựa vào truy vấn
     is_active để loại vé lạ: nó từng chặn được vé OTP chỉ vì `WHERE id = NaN`
     làm MySQL báo lỗi — tai nạn, không phải kiểm tra. */
  if (!laCanBoHopLe({ id: payload.sub, role: payload.role })) {
    return res.status(401).json({ error: 'Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.' });
  }

  const tt = await trangThaiTaiKhoan(payload.sub);
  if (tt.khoTamNgung) return traLoiKhoTamNgung(res);
  if (!tt.conHoatDong) {
    return res.status(401).json({ error: 'Tài khoản đã bị khoá. Liên hệ quản trị viên.' });
  }

  /* Đọc lại vai trò hiện hành từ CSDL thay vì tin trọn role cũ trong JWT suốt 8 giờ:
     khi hạ quyền admin/manager -> handler thì có hiệu lực gần như tức thì (<= 30s). */
  const roleHienTai = tt.role ?? payload.role;
  if (!laCanBoHopLe({ id: payload.sub, role: roleHienTai })) {
    return res.status(401).json({ error: 'Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.' });
  }

  req.staff = { id: payload.sub, username: payload.username, role: roleHienTai, name: payload.name };
  next();
}
