/**
 * App gốc: bọc ErrorBoundary, React Query, Router; dựng layout Header/Footer,
 * hiệu ứng chuyển trang mượt mà và gắn các thành phần toàn cục (chat AI, toast).
 */
import { useEffect, type ReactNode } from 'react';
import CongVao from './components/common/CongVao';
import HangChoGuiNgam from './components/common/HangChoGuiNgam';
import TheoDoiMayChu from './components/common/TheoDoiMayChu';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import ErrorBoundary from './components/common/ErrorBoundary';
import CanTrang from './components/admin/CanTrang';
import AppToaster from './components/common/Toast';
import { ghiNhanTruyCap } from './services/thongKeService';
import HuongDanBanDau from './components/common/HuongDanBanDau';
import Header from './components/Layout/Header';
import Footer from './components/Layout/Footer';
import MobileTabBar from './components/Layout/MobileTabBar';
import { STORAGE_KEYS } from './utils/constants';
/* Chỉ cần import tệp này là nó tự lắng nghe sự kiện giọng sẵn sàng và nạp danh
   sách giọng vào cache từ khi trang tải — để lần bấm loa đầu tiên đã có giọng
   tiếng Việt, không đọc bằng giọng ngoại. */
import './utils/tiengNoi';
import ScrollProgress from './components/common/ScrollProgress';
import ChatWidget from './components/AIChat/ChatWidget';
import EmergencyButton from './components/common/EmergencyButton';
import HomePage from './pages/HomePage';
import SendFeedbackPage from './pages/SendFeedbackPage';
import TrackingPage from './pages/TrackingPage';
import NewsPage from './pages/NewsPage';
import BanDoAnNinhPage from './pages/BanDoAnNinhPage';
import DiemDenGiaoThongPage from './pages/DiemDenGiaoThongPage';
import AboutPage from './pages/AboutPage';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminSubmissionsPage from './pages/admin/AdminSubmissionsPage';
import AdminSubmissionDetailPage from './pages/admin/AdminSubmissionDetailPage';
import AdminReportsPage from './pages/admin/AdminReportsPage';
import AdminMapPage from './pages/admin/AdminMapPage';
import AdminLogsPage from './pages/admin/AdminLogsPage';
import AdminReviewPage from './pages/admin/AdminReviewPage';
import AdminKioskPage from './pages/admin/AdminKioskPage';
import AdminTrashPage from './pages/admin/AdminTrashPage';
import AdminQrPage from './pages/admin/AdminQrPage';
import AdminNewsPage from './pages/admin/AdminNewsPage';
import AdminDiemDenPage from './pages/admin/AdminDiemDenPage';
import AdminBlacklistPage from './pages/admin/AdminBlacklistPage';
import AdminGuiMaPage from './pages/admin/AdminGuiMaPage';
import AdminThongTinDonViPage from './pages/admin/AdminThongTinDonViPage';
import AdminCanhSatKhuVucPage from './pages/admin/AdminCanhSatKhuVucPage';
import PrivacyPage from './pages/PrivacyPage';
import { AdminAuthProvider } from './hooks/useAdminAuth';

/* Bọc mọi trang /quan-tri: chờ khôi phục phiên và kiểm vai trò TRƯỚC khi trang
   dựng (ND-046) — xem components/admin/CanTrang.tsx */
const can = (trang: ReactNode) => <CanTrang>{trang}</CanTrang>;

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false },
  },
});

/** Tự động cuộn lên đầu trang mỗi khi chuyển route */
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

function AppShell() {
  const location = useLocation();

  /* Ghi nhận một lượt truy cập, gọi ĐÚNG MỘT LẦN khi ứng dụng khởi động.
     Chỉ đếm số, không gửi thông tin nhận dạng nào — xem chú thích dài ở
     services/thongKeService.ts về lý do. */
  useEffect(() => { ghiNhanTruyCap(); }, []);

  /* ĐỒNG BỘ CLASS CHỮ LỚN Ở MỘT CHỖ DUY NHẤT.

     Nút bật chữ lớn có ở cả Header và menu mobile. Nếu mỗi nơi tự áp class lên
     <html> thì bật ở nơi này, nơi kia không biết, class bị ghi đè lộn xộn. Đặt
     ở AppShell — nơi cha chung — đọc thẳng localStorage và áp một lần. Các nút
     chỉ việc ghi localStorage rồi lắng nghe cùng khoá đó.

     Nghe sự kiện 'storage' để khi đổi ở tab khác cũng cập nhật, và một sự kiện
     tự phát khi bấm nút trong cùng tab (storage chỉ bắn cho tab khác). */
  useEffect(() => {
    const apDung = () => {
      try {
        document.documentElement.classList.toggle(
          'chu-lon',
          localStorage.getItem(STORAGE_KEYS.chuLon) === 'true'
        );
      } catch { /* localStorage bị chặn -> bỏ qua */ }
    };
    apDung();
    window.addEventListener('storage', apDung);
    window.addEventListener('htans-tro-nang', apDung);
    return () => {
      window.removeEventListener('storage', apDung);
      window.removeEventListener('htans-tro-nang', apDung);
    };
  }, []);

  // Ẩn chatbox AI ở khu vực cán bộ (chỉ dành cho công dân)
  const isAdminArea = location.pathname === '/dang-nhap' || location.pathname.startsWith('/quan-tri');

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 font-sans text-slate-800 dark:bg-slate-950 dark:text-slate-100">
      <ScrollProgress />
      <ScrollToTop />
      {/* Liên kết "nhảy thẳng vào nội dung" — ẩn bình thường, hiện khi bấm Tab.
          Giúp người dùng bàn phím và trình đọc màn hình bỏ qua cả thanh điều
          hướng thay vì phải Tab qua từng mục ở mọi trang. Yêu cầu trợ năng cơ
          bản của một trang dịch vụ công. */}
      <a
        href="#noi-dung-chinh"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:bg-primary-700 focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Bỏ qua điều hướng, vào thẳng nội dung
      </a>

      <Header />
      {/* relative z-10: nội dung + footer phải nổi TRÊN lớp nền ảnh
          (PageBackground dùng fixed inset-0 -z-10 phủ toàn màn hình) */}
      <main id="noi-dung-chinh" tabIndex={-1} className="relative z-10 flex-1">
        {/* ⚠️ KHÔNG dùng transform (translateY/scale) để chuyển trang!
            Phần tử có transform trở thành KHUNG THAM CHIẾU MỚI cho position:fixed
            -> PageBackground (nền ảnh TP. Hồ Chí Minh, dùng fixed inset-0) sẽ MẤT HẾT.
            Chỉ dùng opacity: vẫn mượt, mà nền ảnh giữ nguyên. */}
        <div key={location.pathname} className="animate-page">
          <Routes location={location}>
            <Route path="/" element={<HomePage />} />
            <Route path="/gui-y-kien" element={<SendFeedbackPage />} />
            <Route path="/tra-cuu" element={<TrackingPage />} />
            <Route path="/tin-tuc" element={<NewsPage />} />
            <Route path="/ban-do" element={<BanDoAnNinhPage />} />
            <Route path="/diem-den" element={<DiemDenGiaoThongPage />} />
            <Route path="/gioi-thieu" element={<AboutPage />} />
            <Route path="/chinh-sach-bao-mat" element={<PrivacyPage />} />

            {/* Khu vực cán bộ — nay nằm CHUNG một trang với khu công dân */}
            {/* Máy chủ đòi vé "không phải người máy" khi đăng nhập — lấy vé ngay tại đây
                (P90: web không còn màn hình xác minh chặn cả trang lúc vào) */}
            <Route path="/dang-nhap" element={<CongVao><AdminLoginPage /></CongVao>} />
            <Route path="/quan-tri" element={can(<AdminDashboardPage />)} />
            {/* Các phần danh sách (ADR-003). `key` riêng: cùng một trang dùng cho
                năm phần, không có key thì đổi phần mà bộ lọc của phần trước còn nguyên. */}
            <Route path="/quan-tri/sang-loc" element={can(<AdminSubmissionsPage key="sang_loc" phan="sang_loc" />)} />
            <Route path="/quan-tri/y-kien" element={can(<AdminSubmissionsPage key="xu_ly" phan="xu_ly" />)} />
            <Route path="/quan-tri/to-giac" element={can(<AdminSubmissionsPage key="to_giac" phan="to_giac" />)} />
            <Route path="/quan-tri/to-giac-mat" element={can(<AdminSubmissionsPage key="to_giac_mat" phan="to_giac_mat" />)} />
            <Route path="/quan-tri/ngoai-tham-quyen" element={can(<AdminSubmissionsPage key="ngoai_tham_quyen" phan="ngoai_tham_quyen" />)} />
            <Route path="/quan-tri/y-kien/:id" element={can(<AdminSubmissionDetailPage />)} />
            <Route path="/quan-tri/bao-cao" element={can(<AdminReportsPage />)} />
            <Route path="/quan-tri/ban-do" element={can(<AdminMapPage />)} />
            <Route path="/quan-tri/nhat-ky" element={can(<AdminLogsPage />)} />
            <Route path="/quan-tri/kiem-duyet" element={can(<AdminReviewPage />)} />
            <Route path="/quan-tri/ki-ot" element={can(<AdminKioskPage />)} />
            <Route path="/quan-tri/thung-rac" element={can(<AdminTrashPage />)} />
            <Route path="/quan-tri/ma-qr" element={can(<AdminQrPage />)} />
            <Route path="/quan-tri/tin-tuc" element={can(<AdminNewsPage />)} />
            <Route path="/quan-tri/diem-den" element={can(<AdminDiemDenPage />)} />
            <Route path="/quan-tri/danh-sach-khoa" element={can(<AdminBlacklistPage />)} />
            <Route path="/quan-tri/gui-ma-xac-minh" element={can(<AdminGuiMaPage />)} />
            <Route path="/quan-tri/thong-tin-don-vi" element={can(<AdminThongTinDonViPage />)} />
            <Route path="/quan-tri/canh-sat-khu-vuc" element={can(<AdminCanhSatKhuVucPage />)} />
          </Routes>
        </div>
      </main>
      <Footer />
      {/* Thanh chức năng dưới chân màn hình điện thoại.
          Cuộn LÊN thì hiện, cuộn XUỐNG thì thu lại nhường chỗ đọc nội dung.
          Khi hiện, nó đặt biến --tab-bar-h để nút SOS và nút trợ lý tự đẩy
          lên, không đè lên nhau. */}
      {!isAdminArea && <MobileTabBar />}
      {!isAdminArea && <ChatWidget />}
      {!isAdminArea && <EmergencyButton />}
      {/* P92: tin cất lúc mất mạng — tự gửi khi có mạng, hiện mã tra cứu khi xong */}
      {!isAdminArea && <HangChoGuiNgam />}
      <AppToaster />
      {/* Hướng dẫn 8 bước cho người vào lần đầu. Tự ẩn nếu đã xem hoặc đã bỏ qua. */}
      <HuongDanBanDau />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AdminAuthProvider>
            {/* Máy chủ không phản hồi -> chuyển sang trang dự phòng (ADR-003 việc 28).
                Đặt NGOÀI cổng xác minh: máy chủ sập thì cổng cũng không cấp được vé. */}
            <TheoDoiMayChu />
            {/* Không còn cổng xác minh chặn cả web (ADR-007, P90): người dân xác minh ở
                bước chọn nhóm khi gửi ý kiến, cán bộ ở trang đăng nhập. Máy chủ vẫn kiểm vé. */}
            <AppShell />
          </AdminAuthProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
