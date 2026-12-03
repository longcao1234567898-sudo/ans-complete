/**
 * Mock data cho toàn bộ hệ thống (AI, tra cứu, tin tức, chat).
 * Khi có backend thật, thay các mock này bằng lời gọi API tương ứng trong src/services/.
 */
import type { FeedbackCategory } from '../types/feedback';
import type { TrackingResult, TrackingStatus, TrackingStep } from '../types/tracking';
import type { NewsArticle } from '../types/news';
import { STATUS_MAP, UNIT } from './constants';

/* ------------------------------------------------------------------ */
/* 1. Từ khoá phân loại (đã bỏ dấu để khớp cả khi người dân viết thiếu dấu) */
/* ------------------------------------------------------------------ */
export const CATEGORY_KEYWORDS: Record<FeedbackCategory, string[]> = {
  to_giac: ['danh nhau', 'trom', 'cuop', 'ma tuy', 'danh bac', 'lua dao', 'hanh hung', 'chem', 'bao hanh', 'to giac'],
  khieu_nai: ['khieu nai', 'to cao', 'can bo', 'sai pham', 'thai do', 'nhung nhieu', 'cham tre ho so'],
  phan_anh: ['phan anh', 'on ao', 'tieng on', 'mat trat tu', 'tu tap', 'lan chiem', 'xa rac', 'dua xe', 'kien nghi'],
  de_xuat: ['de xuat', 'thac mac', 'hoi', 'thu tuc', 'huong dan', 'lam the nao', 'cccd', 'can cuoc', 'tam tru', 'tam vang', 'ho khau'],
};

/** Bản hiển thị có dấu của từ khoá (cho phần "AI nhận diện từ khoá") */
export const KEYWORD_DISPLAY: Record<string, string> = {
  'danh nhau': 'đánh nhau',
  trom: 'trộm',
  cuop: 'cướp',
  'ma tuy': 'ma tuý',
  'danh bac': 'đánh bạc',
  'lua dao': 'lừa đảo',
  'hanh hung': 'hành hung',
  chem: 'chém',
  'bao hanh': 'bạo hành',
  'to giac': 'tố giác',
  'khieu nai': 'khiếu nại',
  'to cao': 'tố cáo',
  'can bo': 'cán bộ',
  'sai pham': 'sai phạm',
  'thai do': 'thái độ',
  'nhung nhieu': 'nhũng nhiễu',
  'cham tre ho so': 'chậm trễ hồ sơ',
  'phan anh': 'phản ánh',
  'on ao': 'ồn ào',
  'tieng on': 'tiếng ồn',
  'mat trat tu': 'mất trật tự',
  'tu tap': 'tụ tập',
  'lan chiem': 'lấn chiếm',
  'xa rac': 'xả rác',
  'dua xe': 'đua xe',
  'kien nghi': 'kiến nghị',
  'de xuat': 'đề xuất',
  'thac mac': 'thắc mắc',
  hoi: 'hỏi',
  'thu tuc': 'thủ tục',
  'huong dan': 'hướng dẫn',
  'lam the nao': 'làm thế nào',
  cccd: 'CCCD',
  'can cuoc': 'căn cước',
  'tam tru': 'tạm trú',
  'tam vang': 'tạm vắng',
  'ho khau': 'hộ khẩu',
};

/* ------------------------------------------------------------------ */
/* 2. Dữ liệu tra cứu mẫu                                              */
/* ------------------------------------------------------------------ */

/** Dựng timeline các bước xử lý theo trạng thái hiện tại */
export function buildSteps(status: TrackingStatus, createdAt: string): TrackingStep[] {
  const base = new Date(createdAt).getTime();
  const at = (hours: number) => new Date(base + hours * 3_600_000).toISOString();

  const steps: TrackingStep[] = [
    {
      status: 'received',
      label: STATUS_MAP.received.label,
      timestamp: at(0),
      done: true,
      note: 'Hệ thống đã ghi nhận ý kiến và cấp mã tra cứu.',
    },
  ];

  if (status === 'received') {
    steps.push({ status: 'processing', label: STATUS_MAP.processing.label, timestamp: '', done: false });
    steps.push({ status: 'resolved', label: STATUS_MAP.resolved.label, timestamp: '', done: false });
    return steps;
  }

  steps.push({
    status: 'processing',
    label: STATUS_MAP.processing.label,
    timestamp: at(4),
    done: true,
    note: 'Cán bộ phụ trách đã tiếp nhận và đang xác minh.',
  });

  if (status === 'processing') {
    steps.push({ status: 'resolved', label: STATUS_MAP.resolved.label, timestamp: '', done: false });
    return steps;
  }

  steps.push({
    status,
    label: STATUS_MAP[status].label,
    timestamp: at(30),
    done: true,
    note:
      status === 'resolved'
        ? 'Vụ việc đã được giải quyết. Kết quả đã gửi đến công dân qua thông tin liên hệ.'
        : undefined,
  });
  return steps;
}

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

/** Các mã tra cứu demo — dùng để trình diễn 4 trạng thái */
export const MOCK_TRACKING: TrackingResult[] = [
  {
    code: 'DEMO01',
    status: 'received',
    category: 'phan_anh',
    summary: 'Phản ánh về tình hình: "Tụ tập gây ồn ào ban đêm tại khu phố Tương Bình Hiệp, phường Long Thạnh."',
    createdAt: hoursAgo(2),
    steps: buildSteps('received', hoursAgo(2)),
  },
  {
    code: 'DEMO02',
    status: 'processing',
    category: 'to_giac',
    summary: 'Tố giác/tin báo về vụ việc: "Có người đánh nhau gần chợ Tương Bình Hiệp."',
    createdAt: hoursAgo(26),
    steps: buildSteps('processing', hoursAgo(26)),
  },
  {
    code: 'DEMO03',
    status: 'resolved',
    category: 'de_xuat',
    summary: 'Đề xuất/thắc mắc về nội dung: "Hỏi thủ tục đăng ký tạm trú cho người thuê trọ."',
    createdAt: hoursAgo(80),
    steps: buildSteps('resolved', hoursAgo(80)),
  },
  {
    code: 'DEMO04',
    status: 'rejected',
    category: 'khieu_nai',
    summary: 'Khiếu nại/tố cáo về nội dung: "Tranh chấp ranh giới đất giữa hai hộ liền kề."',
    createdAt: hoursAgo(100),
    steps: buildSteps('rejected', hoursAgo(100)),
    rejectionReason:
      'Nội dung tranh chấp đất đai không thuộc thẩm quyền giải quyết của Công an cấp xã. Đã hướng dẫn công dân gửi đơn đến UBND xã để được thụ lý theo quy định.',
  },
];

/* ------------------------------------------------------------------ */
/* 3. Tin tức & pháp luật (mock)                                       */
/* ------------------------------------------------------------------ */
const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();

export const MOCK_NEWS: NewsArticle[] = [
  {
    id: 'n1',
    title: 'Công an phường Chánh Hiệp ra quân cao điểm bảo đảm ANTT địa bàn giáp ranh',
    summary:
      'Lực lượng Công an thị xã phối hợp Đồn Biên phòng cửa khẩu quốc tế Vĩnh Xương tuần tra khép kín tuyến biên giới, phòng chống buôn lậu, xuất nhập cảnh trái phép và tội phạm ma tuý.',
    thumbnail: 'https://picsum.photos/seed/htans-bien-gioi/640/400',
    publishedAt: daysAgo(1),
    tag: 'an_ninh',
    externalUrl: 'https://congan.tphcm.gov.vn',
    source: 'congan.tphcm.gov.vn',
  },
  {
    id: 'n2',
    title: 'Tuần tra đêm khép kín địa bàn các khu phố Định Hoà, Tương Bình Hiệp',
    summary:
      'Tổ tuần tra 161 Công an phường Chánh Hiệp duy trì tuần tra vũ trang ban đêm, kịp thời phát hiện, ngăn chặn các nhóm thanh thiếu niên tụ tập gây rối trật tự công cộng.',
    thumbnail: 'https://picsum.photos/seed/htans-tuantra/640/400',
    publishedAt: daysAgo(3),
    tag: 'an_ninh',
    externalUrl: UNIT.facebookUrl,
    source: 'Fanpage Công an phường Chánh Hiệp',
  },
  {
    id: 'n3',
    title: 'Cảnh giác chiêu trò "việc nhẹ lương cao" dụ dỗ xuất cảnh trái phép sang Campuchia',
    summary:
      'Địa bàn phường Chánh Hiệp là điểm nóng của thủ đoạn lôi kéo lao động vượt biên rồi cưỡng bức làm việc trong các cơ sở lừa đảo trực tuyến. Người dân tuyệt đối không tin lời mời chào trên mạng xã hội.',
    thumbnail: 'https://picsum.photos/seed/htans-canhgiac1/640/400',
    publishedAt: daysAgo(4),
    tag: 'canh_giac',
    externalUrl: 'https://bocongan.gov.vn',
    source: 'bocongan.gov.vn',
  },
  {
    id: 'n4',
    title: 'Giả danh công an gọi điện yêu cầu cài ứng dụng, chuyển tiền — thủ đoạn cũ, nạn nhân mới',
    summary:
      'Đối tượng mạo danh cán bộ điều tra đe doạ nạn nhân liên quan vụ án rồi yêu cầu chuyển tiền vào "tài khoản tạm giữ". Công an không bao giờ làm việc qua điện thoại kèm yêu cầu chuyển tiền, đọc mã OTP.',
    thumbnail: 'https://picsum.photos/seed/htans-canhgiac2/640/400',
    publishedAt: daysAgo(6),
    tag: 'canh_giac',
    externalUrl: 'https://luatvietnam.vn',
    source: 'luatvietnam.vn',
  },
  {
    id: 'n5',
    title: 'Hướng dẫn đăng ký cư trú trực tuyến trên ứng dụng VNeID',
    summary:
      'Từng bước khai báo tạm trú, tạm vắng ngay trên điện thoại: chuẩn bị giấy tờ, điền tờ khai điện tử, theo dõi kết quả — không cần đến trụ sở công an.',
    thumbnail: 'https://picsum.photos/seed/htans-thutuc1/640/400',
    publishedAt: daysAgo(8),
    tag: 'thu_tuc',
    externalUrl: 'https://dichvucong.gov.vn',
    source: 'dichvucong.gov.vn',
  },
  {
    id: 'n6',
    title: 'Công an phường Chánh Hiệp cấp căn cước lưu động cho người già yếu, bệnh tật tại nhà',
    summary:
      'Tổ công tác mang thiết bị thu nhận sinh trắc học đến tận nhà phục vụ người cao tuổi, người khuyết tật trên địa bàn các phường, xã — bảo đảm không ai bị bỏ lại phía sau trong Đề án 06.',
    thumbnail: 'https://picsum.photos/seed/htans-thutuc2/640/400',
    publishedAt: daysAgo(10),
    tag: 'thu_tuc',
    externalUrl: 'https://congan.tphcm.gov.vn',
    source: 'congan.tphcm.gov.vn',
  },
  {
    id: 'n7',
    title: 'Nghị quyết 57-NQ/TW: đột phá phát triển khoa học, công nghệ, đổi mới sáng tạo và chuyển đổi số quốc gia',
    summary:
      'Bộ Chính trị xác định khoa học công nghệ, đổi mới sáng tạo và chuyển đổi số là đột phá quan trọng hàng đầu — nền tảng để hiện đại hoá quản trị quốc gia, trong đó có chuyển đổi số ngành Công an.',
    thumbnail: 'https://picsum.photos/seed/htans-nq57/640/400',
    publishedAt: daysAgo(12),
    tag: 'van_ban',
    externalUrl: 'https://xaydungchinhsach.chinhphu.vn',
    source: 'xaydungchinhsach.chinhphu.vn',
  },
  {
    id: 'n8',
    title: 'Nghị quyết 66-NQ/TW về đổi mới công tác xây dựng và thi hành pháp luật trong kỷ nguyên mới',
    summary:
      'Hoàn thiện thể chế, đưa pháp luật đi vào cuộc sống — cơ sở chính trị quan trọng để các mô hình tiếp nhận ý kiến công dân như Điểm Chạm An Ninh hoạt động minh bạch, đúng quy định.',
    thumbnail: 'https://picsum.photos/seed/htans-nq66/640/400',
    publishedAt: daysAgo(15),
    tag: 'van_ban',
    externalUrl: 'https://vbpl.vn',
    source: 'vbpl.vn',
  },
];
