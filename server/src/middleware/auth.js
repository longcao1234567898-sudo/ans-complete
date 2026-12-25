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
 *
 * MỐC THU HỒI PHIÊN (staff.sessions_valid_from, nang_cap_v9.sql — BUG-077): đọc CÙNG câu
 * hỏi trạng thái ở trên, cùng đệm 30 giây. Vé cấp trước mốc -> 401. Trước đây cột này có
 * trong CSDL, chú thích v9 hứa "mọi vé cấp trước mốc đều mất hiệu lực", mà không mã nào
 * đọc: người vận hành đặt mốc khi nghi lộ tài khoản, không phiên nào bị cắt.
 */
import { verifyAccessToken } from '../lib/token.js';
import { laCanBoHopLe } from './authorize.js';
import { pool } from '../db.js';
import { laLoiKhoTamNgung, traLoiKhoTamNgung } from '../lib/han-cho-kho.js';

const HAN_DEM_MS = 30_000;
const demTrangThai = new Map();   // staffId -> { conHoatDong, role, luc, moc, lech }

/* Vé cấp trong 1 giây ngay sau mốc cũng tính là TRƯỚC mốc. Mốc (DATETIME) và iat của JWT
   đều tính theo giây chẵn: đặt mốc bằng NOW() lúc 10:00:00,7 thì cột ghi 10:00:00, nên vé
   cấp lúc 10:00:00,3 — trước khi người vận hành bấm — mang cùng con số với mốc. Phép bù
   lệch giờ bên dưới còn sai thêm tới 1 giây vì cũng làm tròn theo giây. Nghiêng về phía
   chặn: phiên mới trong ~2 giây đầu sau mốc có thể bị từ chối (đăng nhập lại là được),
   còn vé cấp trước khi bấm thì không lọt. Đăng nhập chặn tới mốc + 2 giây cho khớp
   (routes/auth.js). */
export const BIEN_MOC_GIAY = 1;

/** Vé (iat theo giờ máy ứng dụng) có bị mốc thu hồi không. Thiếu số liệu -> coi là bị
 *  (luật 1): mọi phép so với NaN đều sai, nên viết "không lớn hơn" thay vì "nhỏ hơn". */
export function veTruocMoc(iat, { moc, lech }) {
  if (moc === null || moc === undefined) return false;
  return !(Number(iat) + lech > moc + BIEN_MOC_GIAY);
}

async function trangThaiTaiKhoan(staffId) {
  const d = demTrangThai.get(staffId);
  if (d && Date.now() - d.luc < HAN_DEM_MS) return d;

  try {
    /* Mốc và giờ kho tính ra giây Unix NGAY TRONG KHO (BUG-077): không phụ thuộc múi giờ của
       mysql2 hay của máy ứng dụng. Cột là TIMESTAMP từ nang_cap_v45.sql — thời điểm tuyệt
       đối, NOW() từ phiên múi giờ nào ghi vào cũng đúng (cột DATETIME cũ thì chỉ đúng khi
       người đặt mốc cùng múi giờ phiên với máy chủ). UNIX_TIMESTAMP() (giờ kho lúc này) đem so với giờ máy
       ứng dụng ra độ lệch, để đổi iat (ký theo giờ máy ứng dụng) sang giờ kho. Đo giờ máy
       SAU khi kho trả lời: độ trễ truy vấn làm giờ kho ước lượng sớm hơn thật, tức là vé
       trông CŨ hơn — nghiêng về phía chặn. Không thêm truy vấn: cùng câu hỏi is_active. */
    const [rows] = await pool.query(
      'SELECT is_active, UNIX_TIMESTAMP(sessions_valid_from) AS moc_thu_hoi, UNIX_TIMESTAMP() AS gio_kho FROM staff WHERE id = ?',
      [staffId]);
    const gioMay = Math.floor(Date.now() / 1000);
    const ok = Array.isArray(rows) && rows.length > 0 && Boolean(rows[0].is_active);
    const mocTho = ok ? rows[0].moc_thu_hoi : null;
    const moc = mocTho === null || mocTho === undefined ? null : Number(mocTho);
    const lech = ok ? Number(rows[0].gio_kho) - gioMay : NaN;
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
    const kq = { conHoatDong: ok, role, luc: Date.now(), moc, lech };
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

  /* BUG-077: vé cấp trước mốc thu hồi phiên của cán bộ này -> 401 (giao diện xoá phiên, bắt
     đăng nhập lại). Mốc NULL thì bỏ qua — hành vi cũ. */
  if (veTruocMoc(payload.iat, tt)) {
    return res.status(401).json({ error: 'Phiên đăng nhập đã bị thu hồi. Vui lòng đăng nhập lại.' });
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
