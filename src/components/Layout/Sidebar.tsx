/**
 * Menu trượt cho mobile (drawer bên phải).
 */
import { AnimatePresence, motion } from 'framer-motion';
import { NavLink } from 'react-router-dom';
import { Shield, X, Type, Moon, Sun } from 'lucide-react';
import NutNgonNgu from '../common/NutNgonNgu';
import { NAV_LINKS, STORAGE_KEYS } from '../../utils/constants';
import { useDonVi } from '../../services/donViService';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { cn } from '../../utils/helpers';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  /** Giao diện tối (ND-108: trên điện thoại nút này chỉ còn ở menu) */
  cheDoToi?: boolean;
  onDoiCheDo?: () => void;
}

export default function Sidebar({ open, onClose, cheDoToi = false, onDoiCheDo }: SidebarProps) {
  /* Số trực ban lãnh đạo đặt trên trang cán bộ (P150) */
  const dv = useDonVi();
  /* Công tắc chữ lớn dùng chung khoá lưu trữ với nút trên Header — bật ở đâu
     cũng đồng bộ, vì cùng đọc/ghi một chỗ trong localStorage. */
  const [chuLon, setChuLon] = useLocalStorage<boolean>(STORAGE_KEYS.chuLon, false);
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 md:hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {/* Nền mờ */}
          <div className="absolute inset-0 bg-slate-900/55" onClick={onClose} />

          {/* Drawer */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            className="absolute right-0 top-0 h-full w-72 max-w-[85vw] bg-white p-5 shadow-xl dark:bg-slate-900"
            aria-label="Menu di động"
          >
            <div className="mb-6 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary-600 to-secondary-500 text-white">
                  <Shield className="h-4 w-4" />
                </span>
                <div className="text-sm font-bold text-primary-700 dark:text-primary-300">{dv.name}</div>
              </div>
              <button
                onClick={onClose}
                aria-label="Đóng menu"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex flex-col gap-1.5" aria-label="Điều hướng di động">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  onClick={onClose}
                  className={({ isActive }) =>
                    cn(
                      'rounded-xl px-4 py-3 text-sm font-medium transition',
                      isActive
                        ? 'bg-primary-600 text-white'
                        : 'text-slate-600 hover:bg-primary-50 dark:text-slate-300 dark:hover:bg-slate-800'
                    )
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>

            {/* ================================================================
                TRỢ NĂNG — công tắc chữ lớn và ít dữ liệu, đặt trong menu mobile

                Header đã có nút chữ lớn, nhưng trên điện thoại Header hẹp không
                đủ chỗ giải thích. Ở đây có chỗ ghi rõ công tắc làm gì bằng lời,
                cho người lớn tuổi hiểu trước khi bật. Ít dữ liệu chỉ đặt ở đây
                vì ít dùng hơn, không cần chiếm chỗ trên Header.
                ================================================================ */}
            {/* ĐỔI NGÔN NGỮ trên điện thoại.

                Đầu trang trên điện thoại chỉ đủ chỗ cho biểu tượng, nên đặt
                nút đầy đủ ở đây, cùng khu với chữ lớn — đều là những thứ giúp
                người dùng đọc được trang theo cách của mình. */}
            <div className="mt-6 space-y-2">
              <p className="px-1 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                Language / Ngôn ngữ
              </p>
              <div className="rounded-xl border-2 border-slate-200 dark:border-slate-700">
                <NutNgonNgu kieu="day-du" />
              </div>
            </div>

            <div className="mt-6 space-y-2">
              <p className="px-1 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                Dễ đọc hơn
              </p>
              <button
                type="button"
                onClick={() => { setChuLon((v) => !v); setTimeout(() => window.dispatchEvent(new Event('htans-tro-nang')), 0); }}
                aria-pressed={chuLon}
                className={cn(
                  'flex w-full items-center gap-3 rounded-xl border-2 p-3 text-left transition',
                  chuLon
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/25'
                    : 'border-slate-200 dark:border-slate-700'
                )}
              >
                <Type className="h-5 w-5 shrink-0 text-primary-600 dark:text-primary-300" />
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-slate-700 dark:text-slate-200">
                    Chữ lớn {chuLon ? '· đang bật' : ''}
                  </span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">
                    Phóng to toàn bộ chữ cho dễ đọc
                  </span>
                </span>
              </button>
              {onDoiCheDo && (
                <button
                  type="button"
                  onClick={onDoiCheDo}
                  aria-pressed={cheDoToi}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-xl border-2 p-3 text-left transition',
                    cheDoToi ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/25' : 'border-slate-200 dark:border-slate-700'
                  )}
                >
                  {cheDoToi
                    ? <Sun className="h-5 w-5 shrink-0 text-primary-600 dark:text-primary-300" />
                    : <Moon className="h-5 w-5 shrink-0 text-primary-600 dark:text-primary-300" />}
                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-slate-700 dark:text-slate-200">
                      Giao diện tối {cheDoToi ? '· đang bật' : ''}
                    </span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400">
                      Nền tối, đỡ chói mắt khi dùng ban đêm
                    </span>
                  </span>
                </button>
              )}
            </div>

            <div className="mt-6 rounded-xl bg-primary-50 p-4 text-xs leading-relaxed text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <p className="font-semibold text-primary-700 dark:text-primary-300">Khẩn cấp gọi {dv.emergency}</p>
              <p className="mt-1">Hotline: {dv.hotline}</p>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
