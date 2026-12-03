/**
 * Danh sách tin nhắn hội thoại: render Markdown cho tin nhắn trợ lý, nút mở trang /
 * gọi điện, câu hỏi gợi ý bấm tiếp; chỉ báo "đang soạn trả lời"; tự cuộn xuống cuối.
 */
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { ArrowRight, ExternalLink, Phone, User } from 'lucide-react';
import PoliceAvatar from '../common/PoliceAvatar';
import type { ChatMessage } from '../../types/chat';
import type { LienKet } from '../../tro-ly/dong-co.js';
import { useNgonNgu } from '../../i18n/useNgonNgu';
import { cn } from '../../utils/helpers';

interface MessageListProps {
  messages: ChatMessage[];
  isTyping: boolean;
  /** Bấm một câu gợi ý: gửi nguyên câu đó như bà con tự gõ */
  onChonGoiY: (cau: string) => void;
  /** Bấm nút mở một trang trong web — khung trò chuyện đóng lại để bà con thấy trang */
  onMoTrang: () => void;
}

/** Dấu 3 chấm nhấp nhô mềm mại kiểu Messenger */
function TypingDots({ nhan }: { nhan: string }) {
  return (
    <div className="flex h-5 items-end gap-1 px-1" role="status" aria-label={nhan}>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="h-2 w-2 animate-typing-dot rounded-full bg-slate-400 will-change-transform dark:bg-slate-500"
          style={{ animationDelay: `${i * 0.18}s` }}
        />
      ))}
    </div>
  );
}

const LOP_NUT =
  'inline-flex max-w-full items-center gap-1.5 rounded-lg border border-primary-200 bg-white px-2.5 py-1.5 text-left text-xs font-semibold text-primary-700 transition hover:bg-primary-50 dark:border-primary-800 dark:bg-slate-900 dark:text-primary-300 dark:hover:bg-primary-900/30';

/**
 * Nút đi kèm câu trả lời. Chỉ vẽ ba dạng (allow-list): trang trong web, gọi điện, trang
 * https bên ngoài. Tri thức do mình soạn, nhưng đường tra cứu ghép mã bà con gõ trong câu
 * hỏi — dạng nào lạ (javascript:, //trang-khac…) thì không vẽ.
 */
function NutLienKet({ lk, onMoTrang }: { lk: LienKet; onMoTrang: () => void }) {
  const d = lk.duong;
  if (/^\/(?![/\\])/.test(d)) {
    return (
      <Link to={d} onClick={onMoTrang} className={LOP_NUT}>
        <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
        {lk.nhan}
      </Link>
    );
  }
  if (/^tel:\+?\d{3,15}$/.test(d)) {
    return (
      <a href={d} className={LOP_NUT}>
        <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden />
        {lk.nhan}
      </a>
    );
  }
  if (/^https:\/\/\S+$/.test(d)) {
    return (
      <a href={d} target="_blank" rel="noopener noreferrer" className={LOP_NUT}>
        <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden />
        {lk.nhan}
      </a>
    );
  }
  return null;
}

export default function MessageList({ messages, isTyping, onChonGoiY, onMoTrang }: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const { t } = useNgonNgu();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, isTyping]);

  return (
    /* role="log": trình đọc màn hình đọc tin mới tới mà không đọc lại cả khung */
    <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4" role="log">
      {messages.map((msg, i) => {
        const isUser = msg.role === 'user';
        /* Câu gợi ý chỉ hiện dưới câu trả lời MỚI NHẤT — gợi ý cũ bấm lại dễ lạc mạch */
        const hienGoiY = !isUser && !isTyping && i === messages.length - 1 && !!msg.goiY?.length;
        return (
          <div key={msg.id} className="space-y-2">
            <div className={cn('flex items-end gap-2', isUser && 'flex-row-reverse')}>
              <span
                className={cn(
                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
                  isUser ? 'bg-secondary-500 text-white' : 'bg-primary-100 text-primary-600 dark:bg-primary-900/40 dark:text-primary-300'
                )}
              >
                {isUser ? <User className="h-3.5 w-3.5" /> : <PoliceAvatar className="h-7 w-7" />}
              </span>
              <div
                className={cn(
                  'max-w-[78%] rounded-2xl px-3.5 py-2.5 text-sm',
                  isUser
                    ? 'rounded-br-sm bg-secondary-500 text-white'
                    : 'chat-markdown rounded-bl-sm bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
                )}
              >
                {isUser ? msg.content : <ReactMarkdown>{msg.content}</ReactMarkdown>}
                {!isUser && !!msg.lienKet?.length && (
                  <div className="mt-2.5 flex flex-col items-start gap-1.5">
                    {msg.lienKet.map((lk) => (
                      <NutLienKet key={`${lk.duong}|${lk.nhan}`} lk={lk} onMoTrang={onMoTrang} />
                    ))}
                  </div>
                )}
              </div>
            </div>
            {hienGoiY && (
              <div className="flex flex-wrap gap-1.5 pl-9" role="group" aria-label={t('tl.goiY')}>
                {msg.goiY!.map((cau) => (
                  <button
                    key={cau}
                    type="button"
                    onClick={() => onChonGoiY(cau)}
                    className="rounded-full border border-primary-200 bg-primary-50 px-3 py-1.5 text-left text-xs font-medium text-primary-700 transition hover:bg-primary-100 dark:border-primary-800 dark:bg-primary-900/20 dark:text-primary-300"
                  >
                    {cau}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}

      {isTyping && (
        <div className="flex items-end gap-2">
          <PoliceAvatar className="h-7 w-7 shrink-0" />
          <div className="rounded-2xl rounded-bl-sm bg-slate-100 px-3.5 py-2.5 dark:bg-slate-800">
            <TypingDots nhan={t('tl.dangSoan')} />
          </div>
        </div>
      )}
      <div ref={bottomRef} />
    </div>
  );
}
