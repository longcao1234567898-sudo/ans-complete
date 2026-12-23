/**
 * Ngày Việt Nam dạng 'YYYY-MM-DD' của một thời điểm (mặc định: bây giờ).
 *
 * Máy chủ hiểu mọi tham số ngày (from/to của Báo cáo, tu/den của Nhật ký) là NGÀY VIỆT
 * NAM (BUG-068). Đừng dùng toISOString().slice(0, 10): đó là ngày UTC — từ 00:00 tới 07:00
 * giờ Việt Nam nó còn là hôm qua, và trang mặc định "tới hôm nay" sẽ bỏ sót mọi thứ của
 * hôm nay. Ghim múi giờ thay vì theo máy người xem: cán bộ mở trang ở đâu cũng cùng ngày.
 */
const DINH_DANG = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit',
});

export const ngayVN = (moc: number | Date = Date.now()): string =>
  DINH_DANG.format(typeof moc === 'number' ? new Date(moc) : moc);
