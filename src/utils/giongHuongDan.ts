/**
 * GIỌNG THẬT CHO VÒNG HƯỚNG DẪN LẦN ĐẦU (P137)
 * ============================================================================
 *
 * Người vận hành tự thu 15 đoạn đọc lời hướng dẫn (hd.b1 … hd.b16, trừ hd.b15 trùng
 * nguyên văn hd.b9). Giọng người thật dễ nghe hơn giọng máy với bà con lớn tuổi, và
 * không phụ thuộc máy có sẵn giọng đọc tiếng Việt hay không.
 *
 * Bản ghi gửi lên không ghi đoạn nào ứng với bước nào. Ghép theo thứ tự khoá: số
 * tiếng của từng đoạn so với thời gian nói thật của từng bản ghi tương quan 0,86,
 * xếp ngẫu nhiên 100.000 lần chỉ 1 lần đạt bằng; tốc độ đọc đều 3,1 tiếng/giây.
 * Đã chuyển sang MP3 đơn kênh (mọi trình duyệt phát được), cắt lặng hai đầu, cân âm lượng, XOÁ siêu dữ liệu
 * (ứng dụng ghi âm điện thoại tự ghi giờ và tên nơi thu).
 *
 * ⚠️ MỖI BẢN GHI CHỈ ĐÚNG VỚI CÂU CHỮ LÚC THU. Chép nguyên văn câu chữ đó ở đây;
 * câu trong i18n/chu.ts bị sửa thì ghiAmCho() trả null và trang quay về giọng máy —
 * không bao giờ phát lời lệch với chữ đang hiện. Sửa câu thì thu lại rồi cập nhật.
 * Chỉ tiếng Việt; tiếng Anh vẫn đọc bằng giọng máy.
 */
import type { KhoaChu } from '../i18n/chu';

interface BanGhi { tep: string; tieuDe: string; noiDung: string }

const GHI_AM: Partial<Record<KhoaChu, BanGhi>> = {
  'hd.b1n': { tep: '/media/huong-dan/b1.mp3', tieuDe: "Chào mừng đến với Điểm Chạm An Ninh", noiDung: "Đây là nơi bà con gửi ý kiến, phản ánh hoặc tố giác tội phạm tới công an. Mục Gửi ý kiến trên thanh menu là chỗ bắt đầu. Bấm Tiếp tục để xem từng bước." },
  'hd.b2n': { tep: '/media/huong-dan/b2.mp3', tieuDe: "Ô kể sự việc", noiDung: "Bà con gõ vào ô này, kể ngắn gọn chuyện muốn báo. Không cần đúng chính tả hay dấu câu, cứ kể như nói chuyện bình thường." },
  'hd.b3n': { tep: '/media/huong-dan/b3.mp3', tieuDe: "Nút micro — nói thay vì gõ", noiDung: "Bà con ngại gõ phím thì bấm nút này rồi nói. Máy tự chuyển lời nói thành chữ. Nói xong bấm lại nút để dừng." },
  'hd.b4n': { tep: '/media/huong-dan/b4.mp3', tieuDe: "Nút chụp ảnh", noiDung: "Có hình ảnh làm bằng chứng thì bấm nút này, máy mở thẳng camera. Máy tự xoá thông tin nơi chụp lưu sẵn trong ảnh trước khi gửi." },
  'hd.b5n': { tep: '/media/huong-dan/b5.mp3', tieuDe: "Nút gửi vị trí vụ việc", noiDung: "Bà con đang đứng tại nơi xảy ra sự việc thì bấm nút này, cán bộ sẽ biết chính xác chỗ nào, khỏi phải dò hỏi. Không bắt buộc." },
  'hd.b6n': { tep: '/media/huong-dan/b6.mp3', tieuDe: "Bước 2 — Máy đọc lại cho bà con nghe", noiDung: "Hệ thống sắp xếp lại lời bà con vừa kể cho rõ ràng. Bà con xem có đúng ý không, bấm nút Nghe để nghe đọc to." },
  'hd.b7n': { tep: '/media/huong-dan/b7.mp3', tieuDe: "Bước 3 — Chọn loại việc", noiDung: "Bấm vào một trong bốn thẻ này. Máy đã gợi ý sẵn thẻ phù hợp, đúng rồi thì bà con chỉ việc bấm đi tiếp." },
  'hd.b8n': { tep: '/media/huong-dan/b8.mp3', tieuDe: "Bước 4 — Cho công an cách liên hệ", noiDung: "Bà con điền họ tên và số điện thoại để cán bộ gọi lại báo kết quả. Email không bắt buộc." },
  'hd.b9n': { tep: '/media/huong-dan/b9.mp3', tieuDe: "Ô gửi ẩn danh", noiDung: "Muốn giữ kín tên tuổi thì bà con bấm vào ô này. Không cần cho tên, không cần số điện thoại. Vẫn có mã tra cứu để xem kết quả. Chỉ có ở nhóm tố giác tội phạm." },
  'hd.b10n': { tep: '/media/huong-dan/b10.mp3', tieuDe: "Bước 5 — Nút gửi", noiDung: "Bà con đọc lại lần cuối rồi bấm nút này để gửi. Xong sẽ có mã tra cứu, nhớ lưu lại để xem tiến độ xử lý." },
  'hd.b11n': { tep: '/media/huong-dan/b11.mp3', tieuDe: "Mục Tra cứu và Tin tức", noiDung: "Mục Tra cứu để xem ý kiến đã gửi xử lý tới đâu. Mục Tin tức có tin cảnh giác lừa đảo. Bà con đã nắm được cách dùng rồi!" },
  'hd.b12n': { tep: '/media/huong-dan/b12.mp3', tieuDe: "Chào mừng đến với Điểm Chạm An Ninh", noiDung: "Đây là nơi bà con gửi ý kiến, phản ánh hoặc tố giác tội phạm tới công an. Thanh chức năng nằm ở dưới chân màn hình." },
  'hd.b13n': { tep: '/media/huong-dan/b13.mp3', tieuDe: "Nút Gửi ý kiến ở thanh dưới", noiDung: "Bà con bấm vào nút này ở thanh dưới chân màn hình để bắt đầu gửi." },
  'hd.b14n': { tep: '/media/huong-dan/b14.mp3', tieuDe: "Nút chụp ảnh", noiDung: "Có hình ảnh làm bằng chứng thì bấm nút này, máy mở thẳng camera của điện thoại. Máy tự xoá thông tin nơi chụp lưu sẵn trong ảnh trước khi gửi." },
  'hd.b15n': { tep: '/media/huong-dan/b9.mp3', tieuDe: "Ô gửi ẩn danh", noiDung: "Muốn giữ kín tên tuổi thì bà con bấm vào ô này. Không cần cho tên, không cần số điện thoại. Vẫn có mã tra cứu để xem kết quả. Chỉ có ở nhóm tố giác tội phạm." },
  'hd.b16n': { tep: '/media/huong-dan/b16.mp3', tieuDe: "Nút Tra cứu ở thanh dưới", noiDung: "Bấm nút này ở thanh dưới để xem ý kiến đã gửi xử lý tới đâu. Các mục khác nằm trong nút ba gạch ở góc trên. Bà con đã nắm được cách dùng rồi!" },
};

/** Địa chỉ bản ghi nếu câu chữ đang hiện đúng là câu đã thu; không thì null. */
export function ghiAmCho(khoaNoiDung: KhoaChu, tieuDe: string, noiDung: string, ngonNgu: 'vi' | 'en'): string | null {
  if (ngonNgu !== 'vi') return null;
  const b = GHI_AM[khoaNoiDung];
  return b && b.tieuDe === tieuDe && b.noiDung === noiDung ? b.tep : null;
}
