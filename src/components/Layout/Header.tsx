/**
 * Header cố định: logo, menu điều hướng, nút dark mode, menu mobile.
 */
import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, Moon, Shield, Sun, ShieldCheck, Type } from 'lucide-react';
import NutNgonNgu from '../common/NutNgonNgu';
import { useNgonNgu } from '../../i18n/useNgonNgu';
import Sidebar from './Sidebar';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { NAV_LINKS, STORAGE_KEYS, UNIT } from '../../utils/constants';
import { useAdminAuth } from '../../hooks/useAdminAuth';
import { cn } from '../../utils/helpers';

export default function Header() {
  const { t } = useNgonNgu();
  // Header CO LẠI + đổ bóng sâu khi người dùng cuộn xuống
  // -> tiết kiệm chỗ trên màn hình, tạo cảm giác "phản hồi" với thao tác
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const { staff } = useAdminAuth();
  const [theme, setTheme] = useLocalStorage<'light' | 'dark'>(STORAGE_KEYS.theme, 'light');
  /* Chế độ chữ lớn — bật một chạm, nhớ lại cho lần sau. Việc ÁP class lên
     <html> do AppShell lo (một chỗ duy nhất, vì nút này còn có bản sao trong
     menu mobile). Ở đây chỉ ghi localStorage rồi bắn sự kiện để AppShell cập
     nhật ngay trong cùng tab. */
  const [chuLon, setChuLon] = useLocalStorage<boolean>(STORAGE_KEYS.chuLon, false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Đồng bộ class `dark` trên thẻ <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  function toggleChuLon() {
    setChuLon((v) => !v);
    /* Bắn sau khi state đã lên hàng đợi — dùng setTimeout 0 để localStorage kịp
       ghi trước khi AppShell đọc lại. */
    setTimeout(() => window.dispatchEvent(new Event('htans-tro-nang')), 0);
  }

  return (
    <>
      <header
        className={`glass sticky top-0 z-40 transition-all duration-300 ${
          scrolled ? 'shadow-lg shadow-primary-900/5 backdrop-blur-xl' : 'shadow-sm'
        }`}
      >
        <div
          className={`container-page flex items-center justify-between gap-3 transition-all duration-300 ${
            scrolled ? 'h-14' : 'h-16'
          }`}
        >
          {/* Logo + tên hệ thống */}
          {/* ND-108: min-w-0 cho khối tên co lại được — trước đây tên xuống 2–3 dòng và lòi
              khỏi thanh trên điện thoại 360–414 px */}
          <Link to="/" className="flex min-w-0 items-center gap-2 sm:gap-2.5" aria-label="Về trang chủ">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl min-[380px]:h-9 min-[380px]:w-9 sm:h-10 sm:w-10 bg-gradient-to-br from-primary-600 to-secondary-500 text-white shadow-soft">
              <Shield className="h-5 w-5" aria-hidden />
            </span>
            <span className="min-w-0">
              {/* Dùng chữ viết hoa ĐẦU TỪ thay vì IN HOA TOÀN BỘ:
                  chữ in hoa có dấu 2 tầng (Ố = Ô + sắc) rất dễ bị cắt/vẽ xấu
                  tuỳ font. Chữ thường "ố" thấp hơn nhiều -> dấu luôn nằm gọn
                  trong dòng, hiển thị đúng trên MỌI font, mọi thiết bị. */}
              {/* Một dòng (ND-108). Không thu nhỏ NÚT (đã 40 px, dưới mức 44 px khuyên dùng cho
                  người lớn tuổi) — bớt chỗ ở ô biểu tượng, khoảng cách và cỡ chữ trên máy hẹp.
                  Đo: 360 px thiếu 24 px, 375 px thiếu 9 px, 390 px vừa chạm (bản 15 px) */}
              <span className="block whitespace-nowrap text-[13px] font-extrabold leading-normal tracking-wide text-primary-700 min-[380px]:text-[14px] sm:text-[15px] dark:text-primary-300">
                Điểm Chạm An Ninh
              </span>
              <span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">{UNIT.name}</span>
            </span>
          </Link>

          {/* Menu desktop */}
          <nav className="hidden items-center gap-1 md:flex" aria-label="Điều hướng chính">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  cn(
                    /* whitespace-nowrap: chặn nhãn tự xuống dòng khi thanh
                       chật. Không có nó thì "Trang chủ" bị bẻ thành hai dòng,
                       thanh menu cao gấp đôi, trông rối. Nhãn đã rút ngắn
                       trong NAV_LINKS nên vẫn đủ chỗ. */
                    'whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium transition',
                    isActive
                      ? 'bg-primary-600 text-white shadow-soft'
                      : 'text-slate-600 hover:bg-primary-50 hover:text-primary-700 dark:text-slate-300 dark:hover:bg-slate-800'
                  )
                }
              >
                {t(link.khoa)}
              </NavLink>
            ))}
            {staff && (
              <Link
                to="/quan-tri"
                className="ml-1 flex items-center gap-1.5 rounded-xl bg-accent-500 px-3.5 py-2 text-sm font-bold text-white transition hover:bg-accent-600"
              >
                <ShieldCheck className="h-4 w-4" /> Quản trị
              </Link>
            )}
          </nav>

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            {/* Nút CHỮ LỚN — đặt cạnh nút sáng/tối, luôn thấy trên mọi trang.
                Người lớn tuổi không phải đi tìm trong phần cài đặt. Nền đổi màu
                khi bật để thấy rõ đang ở chế độ nào. */}
            <button
              onClick={toggleChuLon}
              aria-label={chuLon ? 'Tắt chế độ chữ lớn' : 'Bật chế độ chữ lớn'}
              aria-pressed={chuLon}
              title={chuLon ? 'Tắt chữ lớn' : 'Chữ lớn'}
              className={cn(
                'rounded-xl p-2.5 transition',
                chuLon
                  ? 'bg-primary-600 text-white hover:bg-primary-700'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              )}
            >
              <Type className="h-5 w-5" />
            </button>

            {/* Nút đổi ngôn ngữ — đặt cạnh nút chế độ tối. Địa bàn có người
                nước ngoài sinh sống và làm việc; họ cũng có quyền báo tin cho
                công an, nhưng trang toàn tiếng Việt thì không dùng được. */}
            <NutNgonNgu />

            {/* Nút chuyển dark mode — CHỈ máy tính. Điện thoại: nằm trong menu ba gạch (ND-108,
                người vận hành chọn) để tên trang đủ chỗ một dòng; ít người lớn tuổi dùng nút này */}
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label={theme === 'dark' ? 'Chuyển giao diện sáng' : 'Chuyển giao diện tối'}
              className="hidden rounded-xl p-2.5 text-slate-500 md:inline-flex transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            {/* Nút mở menu mobile */}
            <button
              onClick={() => setSidebarOpen(true)}
              aria-label="Mở menu"
              className="rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Chủ đề do thanh tiêu đề giữ (class `dark` gắn ở đây) — truyền xuống, không để menu
          tự đọc localStorage riêng: hook không đồng bộ giữa hai thành phần */}
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)}
        cheDoToi={theme === 'dark'} onDoiCheDo={() => setTheme(theme === 'dark' ? 'light' : 'dark')} />
    </>
  );
}
