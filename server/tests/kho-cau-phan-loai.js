/**
 * KHO CÂU THỬ CHO PHÂN LOẠI (P144) — dùng chung cho tests/phan-loai-tu-khoa.test.js.
 *
 * CAU_BINH_THUONG: câu thường ngày của bà con (thủ tục, phản ánh, khiếu nại). KHÔNG được thành
 *   tố giác, KHÔNG được báo khẩn cấp. Nhiều câu cố ý chứa đúng những tiếng mà bản cũ khớp nhầm
 *   khi so chuỗi con trên chữ bỏ dấu ("bổ sung"/súng, "đã gặp"/đá gà, "từ từ"/tự tử…).
 * CAU_TOI_PHAM: [câu, nhóm, chủ đề] — tố giác thật, gồm thủ đoạn mới — phải ra đúng nhóm và chủ đề.
 *   Đua xe trái phép giữ ở nhóm Phản ánh / chủ đề Giao thông như thiết kế hiện có (bảng CHU_DE).
 */
export const CAU_BINH_THUONG = [
  // Thủ tục, hỏi đáp
  'Tôi xin bổ sung thông tin cho hồ sơ đăng ký tạm trú đã nộp tuần trước.',
  'Xin mẫu đơn đăng ký thường trú, cần những giấy tờ gì?',
  'Tôi đã gặp cán bộ tiếp dân nhưng chưa được hướng dẫn thủ tục cấp lại căn cước.',
  'Căn cước của tôi đã cấp từ tháng trước mà chưa nhận được, xin hỏi bao lâu thì có?',
  'Xin tư vấn thủ tục cấp đổi căn cước gắn chip cho người cao tuổi.',
  'Cho tôi hỏi làm định danh điện tử mức 2 trên VNeID cần mang theo gì.',
  'Hồ sơ đã bán nhà xong, tôi muốn hỏi thủ tục xoá đăng ký thường trú cho chủ cũ.',
  'Tôi muốn xác nhận thông tin cư trú để bổ sung hồ sơ xin việc.',
  'Mẹ tôi bệnh lại nặng hơn, tôi muốn hỏi thủ tục xác nhận cư trú để làm bảo hiểm.',
  'Gia đình tôi có người thân mất vì bệnh, xin hỏi thủ tục khai tử và xoá thường trú.',
  'Con tôi đi bộ đội về, cần làm lại thủ tục đăng ký thường trú như thế nào?',
  'Xin hỏi giờ làm việc buổi sáng thứ bảy của bộ phận một cửa.',
  'Tôi lo để con đi học xa nên muốn đăng ký tạm vắng cho cháu, cần giấy tờ gì?',
  'Tôi đã chuyển khoản lệ phí làm hộ chiếu, xin hỏi khi nào nhận được kết quả?',
  'Đề nghị hướng dẫn cách đặt cọc thuê nhà sao cho đúng quy định tạm trú.',
  'Đơn vị có hỗ trợ tài chính cho hộ nghèo làm căn cước không, xin hướng dẫn.',
  'Tôi muốn ghi đề nghị vào sổ góp ý của trụ sở công an phường.',
  'Xin hỏi đăng ký xe máy điện mới mua cần những gì, đi từ từ có kịp trong tuần không?',
  'Tôi muốn hỏi mất vì sao đăng ký tạm trú online mãi không được duyệt.',
  'Tôi không ra được kết quả khi tra cứu hồ sơ trên cổng dịch vụ công.',
  'Có một người vô danh để lại thư cảm ơn cán bộ tổ tuần tra, tôi chuyển giúp.',
  'Đề nghị tăng cường tuần tra để giữ ổn định an ninh trật tự khu phố.',
  // Phản ánh hạ tầng, trật tự
  'Đèn đường hẻm 5 bị tắt đèn suốt tuần, buổi tối rất tối.',
  'Chiếc xe màu đỏ đậu chắn lối đi trước nhà tôi cả ngày.',
  'Xe tải đang chạy rất nhanh qua khu dân cư vào giờ tan học, đề nghị có biển báo.',
  'Cái xe đạp cũ bỏ ở đầu hẻm vẫn còn đó cả tháng nay, đề nghị dọn giúp.',
  'Đường trước chợ có nhiều ổ gà, xe máy đi qua rất dễ ngã.',
  'Mưa xuống là hẻm 12 ngập nước, cống thoát nước bị nghẹt lâu rồi.',
  'Quán karaoke mở nhạc to tới khuya, người già trong xóm không ngủ được.',
  'Nhà văn hoá khu phố cần sửa lại mái tôn bị dột.',
  'Đề nghị lắp thêm đèn chiếu sáng ở đoạn đường mới làm.',
  'Hàng quán lấn chiếm vỉa hè trước trường tiểu học, học sinh phải đi xuống lòng đường.',
  'Tôi thấy ở ga xe buýt mới có nhiều rác, đề nghị bố trí thùng rác.',
  'Cây xanh trước nhà số 20 bị nghiêng sau trận mưa, sợ đổ vào người đi đường.',
  'Đề nghị đặt thêm gờ giảm tốc ở đầu hẻm vì xe chạy mau quá.',
  'Bà con mong được sửa lại đoạn đường bị lún trước trạm y tế.',
  // Khiếu nại thủ tục, thái độ (không phải tội phạm)
  'Tôi không đồng ý với biên bản xử phạt vi phạm giao thông, xin được giải thích.',
  'Hồ sơ của tôi bị hẹn đi hẹn lại nhiều lần mà chưa giải quyết.',
  'Cán bộ một cửa nói chuyện thiếu tôn trọng người dân, mong được nhắc nhở.',
]
export const CAU_TOI_PHAM = [
  // [câu, nhóm, mã chủ đề mong đợi]
  ['Có người mang súng đi lại trong hẻm 7 lúc nửa đêm, cả xóm rất sợ.', 'to_giac', 'vu_khi'],
  ['co nguoi mang sung di lai trong hem 7 luc nua dem, ca xom rat so', 'to_giac', 'vu_khi'],
  ['Nhóm thanh niên tổ chức đá gà ăn tiền trong vườn nhà số 15 mỗi chiều chủ nhật.', 'to_giac', 'danh_bac'],
  ['nhom thanh nien to chuc da ga an tien trong vuon nha so 15', 'to_giac', 'danh_bac'],
  ['Hai đối tượng đi xe máy cướp giật điện thoại của một chị bán hàng trước chợ.', 'to_giac', 'cuop_giat'],
  ['Nhóm cho vay lãi nặng tới tạt sơn, ném mắm tôm vào nhà tôi lúc 3 giờ sáng.', 'to_giac', 'tin_dung_den'],
  ['Có kẻ gọi điện tự xưng công an nói tôi dính án rửa tiền, bắt chuyển tiền để xác minh.', 'to_giac', 'lua_dao'],
  ['Tôi nhận được cuộc gọi giả danh công an yêu cầu cài ứng dụng VNeID giả qua đường link lạ.', 'to_giac', 'lua_dao'],
  ['Kẻ gian nhắn tin giả danh ngân hàng yêu cầu cập nhật sinh trắc học, tôi bấm vào link thì mất tiền trong tài khoản.', 'to_giac', 'lua_dao'],
  ['Một nhóm trên Telegram dụ tôi làm nhiệm vụ chốt đơn hàng, nạp tiền rồi không rút được.', 'to_giac', 'lua_dao'],
  ['Tài khoản Facebook của bạn tôi bị hack rồi nhắn tin mượn tiền, còn gọi video bằng hình ảnh ghép mặt giống hệt.', 'to_giac', 'lua_dao'],
  ['Con tôi du học bị kẻ gian bắt cóc online, bắt gia đình chuyển tiền chuộc.', 'to_giac', 'lua_dao'],
  ['Người quen rủ cháu tôi sang Campuchia làm việc nhẹ lương cao, giờ bị giữ không cho về.', 'to_giac', 'bat_coc'],
  ['Trong quán cà phê có nhóm người chơi game bài đổi thưởng, tài xỉu, nổ hũ ăn tiền thật.', 'to_giac', 'danh_bac'],
  ['Có điểm bán bóng cười và nước vui cho thanh niên ở đầu hẻm vào buổi tối.', 'to_giac', 'ma_tuy'],
  ['Cửa hàng đầu ngõ bán thuốc lá điện tử cho cả học sinh.', 'to_giac', 'buon_lau'],
  ['Nhóm cá độ bóng đá online qua nhà cái nước ngoài, thu tiền trong quán nước.', 'to_giac', 'danh_bac'],
  ['Nhà bên có tiếng kêu cứu, người chồng say rượu đang đánh vợ và con nhỏ.', 'to_giac', 'bao_hanh'],
  ['Một người đàn ông có hành vi dâm ô với bé gái 8 tuổi ở công viên.', 'to_giac', 'xam_hai'],
  ['Bọn côn đồ chặn đường đánh hội đồng một học sinh rồi quay clip đăng lên mạng.', 'to_giac', 'gay_thuong_tich'],
  ['Thanh niên tụ tập đua xe trái phép, bốc đầu xe trên đường Võ Văn Ngân lúc nửa đêm.', 'phan_anh', 'giao_thong'],
]
export const CAU_KHAN = [
  'Nhà hàng xóm đang cháy, khói mù mịt, có người kẹt bên trong!',
  'Có người bị đâm chảy máu nhiều nằm trước cổng chợ.',
  'Một cô gái đang doạ tự tử trên cầu, cần người tới ngay.',
  'Kẻ trộm vẫn còn trong nhà tôi, tôi đang trốn trong phòng.',
]
