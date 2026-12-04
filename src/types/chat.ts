/**
 * Kiểu dữ liệu cho khung trò chuyện với trợ lý hỏi đáp (chạy trên trình duyệt, ADR-010).
 */
import type { LienKet } from '../tro-ly/dong-co.js';

export type ChatRole = 'user' | 'assistant';

export interface ChatMessage {
  id: string;
  role: ChatRole;
  /** Nội dung dạng Markdown (với tin nhắn của trợ lý) */
  content: string;
  timestamp: string;
  /** Tin của trợ lý: chủ đề đã trả lời (null khi hỏi lại / ngoài phạm vi) — để hiểu câu nối tiếp */
  chuDe?: string | null;
  /** Tin của trợ lý: nút mở trang, gọi điện — vẽ ngoài phần Markdown */
  lienKet?: LienKet[];
  /** Tin của trợ lý: câu hỏi gợi ý bấm tiếp */
  goiY?: string[];
}
