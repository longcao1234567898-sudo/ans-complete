/**
 * Phân loại nội dung ý kiến + trợ lý hỏi đáp. Tên tệp giữ từ thời còn dùng AI;
 * từ P148 (ADR-010) không còn gọi dịch vụ AI nào.
 * - analyzeContent: phân loại bằng bộ từ khoá nghiệp vụ ở máy chủ (/api/ai/analyze,
 *   chạy nội bộ). Không có máy chủ / mất mạng / máy chủ lỗi thì phân loại rút gọn ngay
 *   trên máy.
 * - getChatReply: trợ lý hỏi đáp chạy NGAY TRÊN TRÌNH DUYỆT (src/tro-ly/). Câu hỏi
 *   không rời máy bà con — bà con hay gõ vào ô trò chuyện đúng những gì sắp tố giác.
 *   Dữ liệu công khai (dự báo mưa, đường ngập, tin tức…) nạp trước bằng GET cố định
 *   khi mở khung, không theo câu hỏi (P152 — services/duLieuTroLyService.ts).
 *
 * ⚠️ KHÔNG ĐẶT KHOÁ API NÀO Ở FRONTEND: Vite nhúng nguyên văn mọi biến VITE_* vào
 * file JavaScript tĩnh, mở DevTools là đọc được.
 */
import type { AIAnalysisResult, FeedbackCategory } from '../types/feedback';
import type { KetQuaTroLy, TroLy } from '../tro-ly/dong-co.js';
import type { DonVi } from '../tro-ly/tri-thuc.js';
import { CATEGORY_KEYWORDS, KEYWORD_DISPLAY } from '../utils/mockData';
import { donViHienTai, napDonVi, type DonViHienTai } from './donViService';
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

/** Thông tin đơn vị cho tri thức — tri thức không gõ thẳng thứ gì. Số trực ban, email,
 *  địa chỉ, đường dẫn, giờ làm việc: giá trị lãnh đạo đã sửa trên trang cán bộ (P150),
 *  dự phòng thông tin gốc của bản build (UNIT) — cùng nguồn với chân trang, nút SOS. */
function donViChoTroLy(): DonVi {
  const dv = donViHienTai();
  return {
    name: dv.name,
    shortName: dv.shortName,
    communeName: dv.communeName,
    province: dv.province,
    address: dv.address,
    hotline: dv.hotline,
    emergency: dv.emergency,
    email: dv.email,
    facebookUrl: dv.facebookUrl,
    websiteUrl: dv.websiteUrl,
    zaloGroupName: dv.zaloGroupName,
    zaloJoinUrl: dv.zaloJoinUrl,
    khuPho: dv.khuPho,
    diaDanhCu: dv.diaDanhCu,
    lichSuDiaBan: dv.lichSuDiaBan,
    /* Giờ làm việc: đúng chữ trang Giới thiệu đang hiện (cùng quy tắc: lãnh đạo đặt giờ mới
       mà chưa ghi tiếng Anh thì dùng bản tiếng Việt) */
    gioLamViec: dv.gioLamViec ?? VI['ab.thu2Thu6'],
    gioLamViecEn: dv.gioLamViec ? (dv.gioLamViecEn ?? dv.gioLamViec) : EN['ab.thu2Thu6'],
    lichTiepDan: dv.lichTiepDan,
  };
}

type MoDunTroLy = [typeof import('../tro-ly/dong-co.js'), typeof import('../tro-ly/tri-thuc.js')];
let dangNapMoDun: Promise<MoDunTroLy> | null = null;
let banDangDung: { dv: DonViHienTai; troLy: TroLy } | null = null;
/* Lần đầu mở khung mà thông tin đơn vị, dữ liệu công khai chưa về: chờ chừng này rồi trả
   lời bằng thông tin gốc, không số liệu — lượt hỏi sau đã có */
const HAN_CHO_DON_VI_MS = 1500;

type MoDunDuLieu = typeof import('./duLieuTroLyService');
let moDunDuLieu: MoDunDuLieu | null = null;
let dangNapDuLieu: Promise<MoDunDuLieu | null> | null = null;

/** Dữ liệu công khai cho tri thức (P152), đọc lúc trả lời: dữ liệu về muộn hay vừa làm mới
 *  thì lượt hỏi sau dùng luôn, không phải dựng lại bộ tri thức. Không nhận câu hỏi. */
const layDuLieuTroLy = () => (moDunDuLieu ? moDunDuLieu.layDuLieuTroLy() : null);

/** Nạp service dữ liệu (đoạn mã riêng — trang đầu không nặng thêm) rồi nạp / làm mới dữ
 *  liệu. Không bao giờ ném lỗi: hỏng thì chatbox trả lời như khi không có dữ liệu. */
function napDuLieu(): Promise<void> {
  if (!dangNapDuLieu) {
    dangNapDuLieu = import('./duLieuTroLyService')
      .then((m) => { moDunDuLieu = m; return m; })
      .catch(() => {
        dangNapDuLieu = null;   // tải hỏng giữa chừng: lần hỏi sau tải lại
        return null;
      });
  }
  return dangNapDuLieu.then((m) => m?.napDuLieuTroLy()).catch(() => undefined);
}

/**
 * Nạp bộ máy + tri thức. Nạp động (đoạn mã riêng) nên trang chỉ tải phần này khi bà con
 * mở khung trò chuyện — không làm nặng lần mở trang đầu.
 * Tri thức dựng theo thông tin đơn vị đang dùng; thông tin lãnh đạo sửa về muộn (P150)
 * thì lượt hỏi sau dựng lại — chatbox không đọc số trực ban cũ trong khi chân trang đã
 * hiện số mới. Mỗi lượt cũng làm mới dữ liệu công khai khi tới hạn (chỉ lần đầu phải chờ).
 */
export async function napTroLy(): Promise<TroLy> {
  if (!dangNapMoDun) {
    dangNapMoDun = Promise.all([import('../tro-ly/dong-co.js'), import('../tro-ly/tri-thuc.js')])
      .catch((e: unknown) => {
        dangNapMoDun = null;   // tải hỏng giữa chừng (mất mạng): lần hỏi sau tải lại, không kẹt lỗi cũ
        throw e;
      });
  }
  await Promise.race([Promise.all([napDonVi(), napDuLieu()]), new Promise((xong) => setTimeout(xong, HAN_CHO_DON_VI_MS))]);
  const [dongCo, triThuc] = await dangNapMoDun;
  const dv = donViHienTai();
  if (!banDangDung || banDangDung.dv !== dv) {
    banDangDung = { dv, troLy: dongCo.taoTroLy(triThuc.taoTriThuc(donViChoTroLy(), layDuLieuTroLy)) };
  }
  return banDangDung.troLy;
}

/**
 * Trả lời một câu hỏi. chuDeTruoc: chủ đề của câu trả lời ngay trước — để hiểu câu nối
 * tiếp kiểu "thế còn gửi ẩn danh?".
 */
export async function getChatReply(cauHoi: string, chuDeTruoc?: string | null): Promise<KetQuaTroLy> {
  const troLy = await napTroLy();
  return troLy.hoi(cauHoi, { chuDeTruoc });
}
