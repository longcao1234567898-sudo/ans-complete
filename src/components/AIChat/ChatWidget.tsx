/**
 * Widget trợ lý ảo: nút nổi + khung trò chuyện. Trả lời cách dùng trang web theo bộ
 * tri thức soạn sẵn, chạy ngay trên trình duyệt (src/tro-ly/, ADR-010) — câu hỏi không
 * rời máy bà con, không gọi dịch vụ AI nào.
 */
import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SendHorizonal, Trash2, X } from 'lucide-react';
import PoliceAvatar from '../common/PoliceAvatar';
import ChatBubble from './ChatBubble';
import MessageList from './MessageList';
import { useChat } from '../../hooks/useChat';
import { napTroLy } from '../../services/aiService';
import { useNgonNgu } from '../../i18n/useNgonNgu';
import { UNIT } from '../../utils/constants';

export default function ChatWidget() {
  const [open, setOpen] = useState(false);

  /* ------------------------------------------------------------------------
     HOÃN HIỆN NÚT TRỢ LÝ CHO TỚI KHI TRANG ĐÃ ỔN ĐỊNH

     Vấn đề đã gặp: nút trợ lý nhảy ra TRƯỚC cả khi trang chủ kịp hiện. Lý do
     là nút này rất nhẹ nên vẽ xong ngay, còn trang chủ phải chờ tải nền video
     và ảnh. Kết quả: người dùng thấy một nút tròn xanh lơ lửng trên nền trắng
     vài giây rồi trang mới hiện ra — trông như lỗi.

     Chờ tới khi trình duyệt báo tải xong ('load'), rồi thêm 600ms cho phần
     hoạt ảnh mở đầu chạy hết. Nếu trang đã tải xong từ trước (chuyển trang
     bằng React Router) thì chỉ chờ 600ms.
     ------------------------------------------------------------------------ */
  const [hienNut, setHienNut] = useState(false);
  useEffect(() => {
    let t: number | undefined;
    const batDauDem = () => { t = window.setTimeout(() => setHienNut(true), 600); };

    if (document.readyState === 'complete') {
      batDauDem();
    } else {
      window.addEventListener('load', batDauDem, { once: true });
    }
    return () => {
      if (t) window.clearTimeout(t);
      window.removeEventListener('load', batDauDem);
    };
  }, []);
  const [input, setInput] = useState('');
  const { t, laTiengAnh } = useNgonNgu();
  const { messages, isTyping, sendMessage, clearChat } = useChat(laTiengAnh);

  /* Câu gợi ý lúc mới mở lấy từ chính bộ tri thức — mỗi câu chắc chắn dẫn tới đúng một chủ
     đề (test tro-ly-hoi-dap kiểm). Mở khung là bắt đầu nạp trợ lý, câu hỏi đầu trả lời ngay. */
  const [goiYDau, setGoiYDau] = useState<string[]>([]);
  useEffect(() => {
    if (!open) return;
    let huy = false;
    napTroLy()
      .then((troLy) => { if (!huy) setGoiYDau(troLy.goiYMoDau(laTiengAnh)); })
      .catch(() => { /* mất mạng: gửi câu hỏi sẽ nhận lời báo kèm số trực ban (useChat) */ });
    return () => { huy = true; };
  }, [open, laTiengAnh]);

  const handleSend = (text?: string) => {
    const value = text ?? input;
    if (!value.trim() || isTyping) return;
    sendMessage(value);
    setInput('');
  };

  if (!hienNut) return null;

  return (
    <>
      <ChatBubble open={open} onClick={() => setOpen((o) => !o)} />

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ type: 'spring', damping: 26, stiffness: 320 }}
            /* ND-133 — ĐIỆN THOẠI: khung đứng TRÊN hàng nút nổi (SOS bên trái, nút chatbox bên
               phải: đáy ở 1.25rem + --tab-bar-h, cao 3.5rem). Trước đây đáy cố định 6rem nên
               thanh dưới hiện là nút SOS (z-50) trùm góc trái ô nhập, bấm gõ lại mở bảng SOS.
               Nhấc khung chứ không dời/ẩn SOS — nút khẩn cấp phải luôn thấy và bấm được.
               Chiều cao trừ thêm phần đầu trang để khung không lấn lên che đầu trang.
               Máy tính (sm:) giữ nguyên như cũ. tro-ly-giao-dien.test.js canh công thức. */
            className="glass fixed bottom-[calc(5.5rem_+_var(--tab-bar-h,0rem))] right-5 z-40 flex h-[32rem] max-h-[min(75vh,calc(100vh_-_10.5rem_-_var(--tab-bar-h,0rem)))] w-[calc(100vw-2.5rem)] max-w-sm flex-col overflow-hidden rounded-2xl shadow-xl transition-[bottom] duration-300 sm:bottom-24 sm:right-6 sm:max-h-[75vh]"
            role="dialog"
            aria-label={t('tl.ten')}
          >
            {/* Header */}
            <div className="flex items-center justify-between bg-gradient-to-r from-primary-600 to-secondary-500 px-4 py-3 text-white">
              <div className="flex items-center gap-2">
                <PoliceAvatar className="h-9 w-9 ring-2 ring-white/60" />
                <div>
                  <p className="text-sm font-bold leading-tight">{t('tl.ten')}</p>
                  <p className="text-[11px] leading-tight text-white/80">{UNIT.name}</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={clearChat}
                  aria-label={t('tl.xoaHoiThoai')}
                  className="rounded-lg p-1.5 transition hover:bg-white/15"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                {/* NÚT ĐÓNG NẰM NGAY TRONG KHUNG CHAT.

                    Vì sao cần: nút nổi trợ lý kéo thả được trên điện thoại. Kéo
                    nút đi rồi mở chat thì khung chat che mất nút nổi — mà nút
                    nổi lại chính là chỗ duy nhất để đóng. Bà con bị kẹt trong
                    khung chat, không biết thoát bằng cách nào.

                    Nút đóng ở đây luôn thấy được, không phụ thuộc nút nổi đang
                    nằm chỗ nào. */}
                <button
                  onClick={() => setOpen(false)}
                  aria-label={t('tl.dong')}
                  className="rounded-lg p-1.5 transition hover:bg-white/15"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Nội dung */}
            {messages.length === 0 ? (
              /* Căn giữa bằng m-auto ở khối trong, KHÔNG dùng justify-center: nội dung dài hơn
                 khung (điện thoại nhỏ, chữ lớn) thì justify-center đẩy phần đầu ra ngoài mép
                 trên, cuộn không tới được — đã thấy hình đại diện bị cắt mất nửa. */
              <div className="flex flex-1 flex-col overflow-y-auto px-5 py-4">
                <div className="m-auto flex flex-col items-center gap-3 text-center">
                  <PoliceAvatar className="h-16 w-16 shrink-0 shadow-soft" />
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    {t('tl.chao').replace('{xa}', UNIT.communeName)}
                  </p>
                  {/* Nói rõ ngay từ đầu: gõ lời trình báo vào đây KHÔNG phải là đã báo */}
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    {t('tl.khongNhanTin').replace('{khan}', UNIT.emergency)}
                  </p>
                  <p className="text-xs text-slate-400 dark:text-slate-500">{t('tl.riengTu')}</p>
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {goiYDau.map((s) => (
                      <button
                        key={s}
                        onClick={() => handleSend(s)}
                        className="rounded-full border border-primary-200 bg-primary-50 px-3 py-1.5 text-xs font-medium text-primary-700 transition hover:bg-primary-100 dark:border-primary-800 dark:bg-primary-900/20 dark:text-primary-300"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <MessageList
                messages={messages}
                isTyping={isTyping}
                onChonGoiY={(cau) => handleSend(cau)}
                onMoTrang={() => setOpen(false)}
              />
            )}

            {/* Ô nhập */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2 border-t border-slate-200 p-3 dark:border-slate-700"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t('tl.oNhap')}
                aria-label={t('tl.nhapCauHoi')}
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
              />
              <button
                type="submit"
                disabled={!input.trim() || isTyping}
                aria-label={t('tl.guiCauHoi')}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-600 text-white transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <SendHorizonal className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
