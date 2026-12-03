/**
 * Phân loại nội dung ý kiến + trợ lý hỏi đáp. Tên tệp giữ từ thời còn dùng AI;
 * từ P148 (ADR-010) không còn gọi dịch vụ AI nào.
 * - analyzeContent: phân loại bằng bộ từ khoá nghiệp vụ ở máy chủ (/api/ai/analyze,
 *   chạy nội bộ). Không có máy chủ / mất mạng / máy chủ lỗi thì phân loại rút gọn ngay
 *   trên máy.
 * - getChatReply: trợ lý hỏi đáp chạy NGAY TRÊN TRÌNH DUYỆT (src/tro-ly/). Câu hỏi
 *   không rời máy bà con — bà con hay gõ vào ô trò chuyện đúng những gì sắp tố giác.
 *
 * ⚠️ KHÔNG ĐẶT KHOÁ API NÀO Ở FRONTEND: Vite nhúng nguyên văn mọi biến VITE_* vào
 * file JavaScript tĩnh, mở DevTools là đọc được.
 */
import type { AIAnalysisResult, FeedbackCategory } from '../types/feedback';
import type { KetQuaTroLy, TroLy } from '../tro-ly/dong-co.js';
import type { DonVi } from '../tro-ly/tri-thuc.js';
import { CATEGORY_KEYWORDS, KEYWORD_DISPLAY } from '../utils/mockData';
import { UNIT } from '../utils/constants';
import { EN, VI } from '../i18n/chu';
import { delay, stripDiacritics, capitalize } from '../utils/helpers';
import { apiFetch, hasBackend, dangMatMang, hanCho } from './api';

/* Máy chủ AI quá chừng này chưa trả lời thì phân tích trên máy — mạng "treo" không được
   giữ bà con ở bước Phân tích (P92) */
const HAN_PHAN_TICH_MS = 10_000;

/** Tiền tố diễn đạt lại nội dung theo nhóm phân loại */
const CATEGORY_PREFIX: Record<FeedbackCategory, string> = {
  to_giac: 'Tố giác/tin báo về vụ việc',
  khieu_nai: 'Khiếu nại/tố cáo về nội dung',
  phan_anh: 'Phản ánh về tình hình',
  de_xuat: 'Đề xuất/thắc mắc về nội dung',
};

/**
 * Phân tích nội dung công dân gửi:
 * - Khớp từ khoá (đã bỏ dấu) để hiểu được cả văn bản viết thiếu dấu/sai chính tả
 * - Gợi ý nhóm xử lý + độ tin cậy + từ khoá nhận diện được
 */
export async function analyzeContent(raw: string): Promise<AIAnalysisResult> {
  /* Ưu tiên bộ phân loại đầy đủ ở máy chủ. Trước P148 chỉ gọi khi máy chủ báo "có AI" — tức
     có khoá Gemini — nên gỡ khoá là âm thầm rơi về bản rút gọn bên dưới (ADR-010). */
  if (hasBackend && !dangMatMang()) {
    try {
      return await apiFetch<AIAnalysisResult>('/api/ai/analyze', {
        method: 'POST',
        body: JSON.stringify({ content: raw }),
        signal: hanCho(HAN_PHAN_TICH_MS),
      });
    } catch (e) {
      console.warn('Backend analyze lỗi, dùng phân tích cục bộ:', e);
    }
  }
  // Giả lập thời gian AI "suy nghĩ"
  await delay(1400 + Math.random() * 800);

  const plain = stripDiacritics(raw.toLowerCase());
  const scores: Record<FeedbackCategory, number> = { to_giac: 0, khieu_nai: 0, phan_anh: 0, de_xuat: 0 };
  const matched: string[] = [];

  (Object.keys(CATEGORY_KEYWORDS) as FeedbackCategory[]).forEach((cat) => {
    CATEGORY_KEYWORDS[cat].forEach((kw) => {
      if (plain.includes(kw)) {
        scores[cat] += 1;
        matched.push(KEYWORD_DISPLAY[kw] ?? kw);
      }
    });
  });

  // Chọn nhóm có điểm cao nhất; mặc định là "Phản ánh, kiến nghị"
  let best: FeedbackCategory = 'phan_anh';
  let bestScore = 0;
  (Object.keys(scores) as FeedbackCategory[]).forEach((cat) => {
    if (scores[cat] > bestScore) {
      best = cat;
      bestScore = scores[cat];
    }
  });

  const confidence = bestScore === 0 ? 0.62 : Math.min(0.6 + bestScore * 0.12, 0.97);

  // "Chuẩn hoá": làm sạch khoảng trắng, viết hoa đầu câu, thêm dấu câu kết thúc
  const cleaned = capitalize(raw.trim().replace(/\s+/g, ' '));
  const ending = /[.!?]$/.test(cleaned) ? '' : '.';
  const normalizedContent = `${CATEGORY_PREFIX[best]}: “${cleaned}${ending}”`;

  return {
    normalizedContent,
    suggestedCategory: best,
    confidence,
    keywords: [...new Set(matched)].slice(0, 5),
  };
}

/* ------------------------------------------------------------------ */
/* Trợ lý hỏi đáp — chạy ngay trên trình duyệt (ADR-010)                */
/* ------------------------------------------------------------------ */

/** Thông tin đơn vị cho tri thức. Tên, số điện thoại, địa chỉ đều lấy từ UNIT — tri thức
 *  không gõ thẳng thứ gì, đổi đơn vị chỉ sửa UNIT. */
function donViChoTroLy(): DonVi {
  return {
    name: UNIT.name,
    shortName: UNIT.shortName,
    communeName: UNIT.communeName,
    province: UNIT.province,
    address: UNIT.address,
    hotline: UNIT.hotline,
    emergency: UNIT.emergency,
    email: UNIT.email,
    facebookUrl: UNIT.facebookUrl,
    zaloGroupName: UNIT.zaloGroupName,
    zaloJoinUrl: UNIT.zaloJoinUrl,
    khuPho: UNIT.khuPho,
    diaDanhCu: UNIT.diaDanhCu,
    lichSuDiaBan: UNIT.lichSuDiaBan,
    /* Giờ làm việc lấy đúng chữ trang Giới thiệu đang hiện: một nguồn, hai nơi không lệch nhau */
    gioLamViec: VI['ab.thu2Thu6'],
    gioLamViecEn: EN['ab.thu2Thu6'],
  };
}

let dangNap: Promise<TroLy> | null = null;

/**
 * Nạp bộ máy + tri thức. Nạp động (đoạn mã riêng) nên trang chỉ tải phần này khi bà con
 * mở khung trò chuyện — không làm nặng lần mở trang đầu.
 */
export function napTroLy(): Promise<TroLy> {
  if (!dangNap) {
    dangNap = Promise.all([import('../tro-ly/dong-co.js'), import('../tro-ly/tri-thuc.js')])
      .then(([dongCo, triThuc]) => dongCo.taoTroLy(triThuc.taoTriThuc(donViChoTroLy())))
      .catch((e: unknown) => {
        dangNap = null;   // tải hỏng giữa chừng (mất mạng): lần hỏi sau tải lại, không kẹt lỗi cũ
        throw e;
      });
  }
  return dangNap;
}

/**
 * Trả lời một câu hỏi. chuDeTruoc: chủ đề của câu trả lời ngay trước — để hiểu câu nối
 * tiếp kiểu "thế còn gửi ẩn danh?".
 */
export async function getChatReply(cauHoi: string, chuDeTruoc?: string | null): Promise<KetQuaTroLy> {
  const troLy = await napTroLy();
  return troLy.hoi(cauHoi, { chuDeTruoc });
}
