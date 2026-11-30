/**
 * THÔNG BÁO TRÌNH DUYỆT KHI CÁN BỘ NHẮN (P133, ADR-009)
 * ============================================================================
 *
 * Hai đường, bà con tự bật:
 *   1. Trang CÒN MỞ (kể cả chạy nền): trang tự xem tin mỗi 15 giây, thấy tin mới
 *      của cán bộ thì hiện thông báo hệ thống. Không lưu gì ở máy chủ.
 *   2. Trang ĐÃ ĐÓNG (Web Push): máy chủ giữ địa chỉ nhận thông báo của trình duyệt
 *      (mã hoá, tự xoá) — chỉ bật sau khi bà con đọc lời nói rõ đánh đổi.
 *
 * CÂU CHỮ CỐ Ý TRUNG TÍNH: không có "Công an", "cán bộ", "tố giác", không có nội
 * dung tin. Thông báo hiện trên màn hình khoá — người nhà, người mượn máy, hay chính
 * kẻ bị tố cầm máy đều đọc được (cùng lý do với tin SMS mã xác minh, lib/kenh-gui-ma.js).
 * ⚠️ public/sw.js chép lại đúng hai câu dưới — sửa ở đây thì sửa cả ở đó.
 * Không đặt `icon`: biểu tượng trang có thể là phù hiệu, lộ hơn câu chữ.
 */
export const TIEU_DE_THONG_BAO = 'Tin nhắn mới';
export const NOI_DUNG_THONG_BAO = 'Bạn có một tin nhắn mới. Mở trang để xem.';
/* Cùng tag với service worker: nhiều tin dồn lại chỉ thành một thông báo */
const TAG = 'tin-moi';

export type QuyenThongBao = NotificationPermission | 'khong_ho_tro';

export function quyenThongBao(): QuyenThongBao {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'khong_ho_tro';
  return Notification.permission;
}

/** Xin quyền — CHỈ gọi từ một lần bấm của bà con (trình duyệt chặn lời xin tự bật lên). */
export async function xinQuyenThongBao(): Promise<QuyenThongBao> {
  if (quyenThongBao() === 'khong_ho_tro') return 'khong_ho_tro';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

/** Service worker đang điều khiển trang (chỉ có ở bản build — main.tsx chỉ đăng ký khi PROD). */
async function layDangKySw(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null;
  try {
    return (await navigator.serviceWorker.getRegistration()) ?? null;
  } catch {
    return null;
  }
}

/**
 * Hiện một thông báo "có tin mới". Android Chrome không cho `new Notification()`
 * — phải đi qua service worker; máy tính không có service worker (bản dev) thì
 * dùng `new Notification()`. Lỗi nào cũng nuốt: thông báo là phần thêm, không
 * được làm hỏng phòng trao đổi.
 */
export async function hienThongBaoTinMoi(): Promise<void> {
  if (quyenThongBao() !== 'granted') return;
  /* renotify: false — bà con bật cả Web Push thì cùng một tin có thể tới hai đường
     (thông báo đẩy + lượt xem 15 giây). Cùng tag, không kêu lần hai. */
  const opts: NotificationOptions = { body: NOI_DUNG_THONG_BAO, tag: TAG };
  try {
    const reg = await layDangKySw();
    if (reg) { await reg.showNotification(TIEU_DE_THONG_BAO, opts); return; }
    const tb = new Notification(TIEU_DE_THONG_BAO, opts);
    tb.onclick = () => { window.focus(); tb.close(); };
  } catch { /* bỏ qua */ }
}

/* ---------------------------------------------------------------------------
   WEB PUSH — báo cả khi đã đóng trang
   --------------------------------------------------------------------------- */

/** iPhone/iPad chỉ nhận Web Push khi trang đã "Thêm vào Màn hình chính" và mở từ đó. */
export function laIosChuaCaiDat(): boolean {
  const ua = navigator.userAgent || '';
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const daCai = window.matchMedia?.('(display-mode: standalone)').matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return ios && !daCai;
}

export function hoTroDay(): boolean {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

function tuBase64Url(s: string): Uint8Array {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=');
  const nhiPhan = atob(b64);
  return Uint8Array.from(nhiPhan, (c) => c.charCodeAt(0));
}

/**
 * Tạo MỘT ĐỊA CHỈ MỚI nhận thông báo cho trình duyệt này và trả về địa chỉ đó —
 * KHÔNG gửi khoá p256dh/auth lên máy chủ (thông báo không mang nội dung).
 * Ném Error với câu dễ hiểu khi không làm được.
 *
 * ⚠️ LUÔN HUỶ ĐỊA CHỈ CŨ RỒI TẠO MỚI, kể cả khi địa chỉ cũ còn dùng được.
 * Một trình duyệt chỉ có một địa chỉ đẩy. Dùng lại thì một người gửi tin CÓ TÊN và một
 * tố giác ẨN DANH trên cùng điện thoại, bật thông báo cả hai, sẽ để lại CÙNG một địa
 * chỉ ở hai hồ sơ — ai giữ bản sao CSDL + khoá mã hoá nối được tố giác ẩn danh với tên
 * người (trọng tài /security-review P133). Đánh đổi: mỗi trình duyệt chỉ được báo cho
 * MỘT ý kiến một lúc; hồ sơ cũ mất địa chỉ, máy chủ tự xoá khi hãng báo 404/410.
 */
export async function layDiaChiDay(khoaCongKhai: string): Promise<string> {
  const reg = await layDangKySw();
  if (!reg) throw new Error('Trình duyệt chưa sẵn sàng nhận thông báo. Bà con tải lại trang rồi thử lại.');
  const cu = await reg.pushManager.getSubscription();
  if (cu) await cu.unsubscribe().catch(() => false);
  const dk = await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: tuBase64Url(khoaCongKhai) as BufferSource,
  });
  return dk.endpoint;
}
