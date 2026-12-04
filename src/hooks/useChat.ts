/**
 * Hook hội thoại với trợ lý hỏi đáp (chạy ngay trên trình duyệt, ADR-010).
 *
 * LỊCH SỬ GIỮ Ở sessionStorage, KHÔNG PHẢI localStorage. Bà con hay gõ vào ô trò
 * chuyện đúng những gì sắp tố giác — tên người, địa chỉ, số điện thoại. Máy dùng
 * chung (tiệm net, máy cơ quan, máy mượn) mà lưu lâu dài thì người dùng sau mở
 * khung trò chuyện là đọc được. sessionStorage mất khi đóng tab.
 * Bản cũ (trước P148) lưu ở localStorage: xoá khi khung trò chuyện được nạp.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChatMessage } from '../types/chat';
import { getChatReply } from '../services/aiService';
import { STORAGE_KEYS } from '../utils/constants';
import { donViHienTai } from '../services/donViService';
import { delay, randomId } from '../utils/helpers';
import { sanitizeText } from '../utils/security';

const KHOA_PHIEN = 'htans_tro_ly_phien';
/** Giữ chừng này tin gần nhất — đủ đọc lại, bộ nhớ phiên không phình mãi */
const TOI_DA_TIN = 60;
/* Trợ lý trả lời gần như tức thì; chờ một nhịp ngắn để chấm "đang soạn" kịp hiện,
   bà con thấy rõ có câu trả lời mới chứ không phải chữ tự nhảy ra */
const NHIP_TRA_LOI_MS = 350;

function laTinHopLe(m: unknown): m is ChatMessage {
  const x = m as ChatMessage | null;
  return !!x && typeof x.id === 'string' && typeof x.content === 'string'
    && (x.role === 'user' || x.role === 'assistant');
}

function docPhien(): ChatMessage[] {
  try {
    const v: unknown = JSON.parse(sessionStorage.getItem(KHOA_PHIEN) || '[]');
    return Array.isArray(v) ? v.filter(laTinHopLe) : [];
  } catch {
    return [];
  }
}

function ghiPhien(ds: ChatMessage[]) {
  try {
    if (ds.length) sessionStorage.setItem(KHOA_PHIEN, JSON.stringify(ds));
    else sessionStorage.removeItem(KHOA_PHIEN);
  } catch { /* bộ nhớ đầy / bị chặn: chỉ mất lịch sử, trò chuyện vẫn chạy */ }
}

/** Trợ lý không tải được (mất mạng đúng lúc mở lần đầu): vẫn chỉ đường cho người cần gấp */
function tinKhongTaiDuoc(en: boolean): Pick<ChatMessage, 'content' | 'lienKet'> {
  /* Số trực ban lãnh đạo đặt trên trang cán bộ (P150), chưa nạp được thì số gốc */
  const dv = donViHienTai();
  const trucBan = dv.hotline;
  return {
    content: en
      ? `The support chatbox could not load — please check your connection and try again. To talk to an officer, call the duty desk **${trucBan}**. Emergencies: **${dv.emergency}**.`
      : `Chưa tải được chatbox hỗ trợ — bà con kiểm tra mạng rồi hỏi lại. Cần người trả lời ngay: gọi trực ban **${trucBan}**. Khẩn cấp: **${dv.emergency}**.`,
    lienKet: [
      { nhan: en ? 'Call the duty desk' : 'Gọi trực ban', duong: `tel:${trucBan.replace(/[^0-9+]/g, '')}` },
      { nhan: en ? `Call ${dv.emergency}` : `Gọi ${dv.emergency}`, duong: `tel:${dv.emergency}` },
    ],
  };
}

/** @param en Giao diện đang ở tiếng Anh — chỉ dùng cho câu báo lỗi tải; câu trả lời theo ngôn ngữ câu hỏi */
export function useChat(en = false) {
  const [messages, setMessagesState] = useState<ChatMessage[]>(docPhien);
  const [isTyping, setIsTyping] = useState(false);
  /* Đọc danh sách mới nhất trong lúc gửi mà không phải dựng lại hàm gửi sau mỗi tin */
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  useEffect(() => {
    try { localStorage.removeItem(STORAGE_KEYS.chatCu); } catch { /* bỏ qua */ }
  }, []);

  const setMessages = useCallback((doi: (truoc: ChatMessage[]) => ChatMessage[]) => {
    setMessagesState((truoc) => {
      const sau = doi(truoc).slice(-TOI_DA_TIN);
      ghiPhien(sau);
      return sau;
    });
  }, []);

  const sendMessage = useCallback(
    async (text: string) => {
      // Làm sạch ký tự điều khiển/tàng hình
      const trimmed = sanitizeText(text, 1000);
      if (!trimmed) return;

      /* Chủ đề câu trả lời ngay trước — để hiểu câu nối tiếp ("thế còn gửi ẩn danh?") */
      const tinTruoc = [...messagesRef.current].reverse().find((m) => m.role === 'assistant');
      const chuDeTruoc = tinTruoc?.chuDe ?? null;

      const userMsg: ChatMessage = {
        id: randomId(),
        role: 'user',
        content: trimmed,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setIsTyping(true);

      let botMsg: ChatMessage;
      try {
        const [kq] = await Promise.all([getChatReply(trimmed, chuDeTruoc), delay(NHIP_TRA_LOI_MS)]);
        botMsg = {
          id: randomId(),
          role: 'assistant',
          content: kq.noiDung,
          timestamp: new Date().toISOString(),
          chuDe: kq.chuDe,
          lienKet: kq.lienKet,
          goiY: kq.goiY,
        };
      } catch (e) {
        console.warn('Không tải được trợ lý hỏi đáp:', e);
        botMsg = { id: randomId(), role: 'assistant', timestamp: new Date().toISOString(), chuDe: null, ...tinKhongTaiDuoc(en) };
      } finally {
        setIsTyping(false);
      }
      setMessages((prev) => [...prev, botMsg]);
    },
    [en, setMessages]
  );

  const clearChat = useCallback(() => setMessages(() => []), [setMessages]);

  return { messages, isTyping, sendMessage, clearChat };
}
