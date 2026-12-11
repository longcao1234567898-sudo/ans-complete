'use strict';
const { ma } = require('../../cong-cu');

module.exports = {
  n: 53,
  muc_tieu: [
    'Tự viết hook (`useXxx`) để gom state và hiệu ứng dùng lại được; biết hai thành phần gọi cùng một hook **không** chung state',
    'Dùng `useRef` cho giá trị không cần vẽ lại, và Context (`createContext`, `useContext`) để cả cây thành phần dùng chung một dữ liệu như phiên đăng nhập',
    'Đọc cách dự án chia trang bằng React Router: `Routes`, `Route`, tham số `:id`, `Navigate`, và lớp canh `CanTrang`',
    'Hiểu vì sao lớp canh đường dẫn ở giao diện **không** phải lớp bảo vệ, và vì sao so đường dẫn phải theo **từng đoạn**'
  ],
  hoc: [
    { k: 'p', t: 'Trang gửi ý kiến của dự án dài vài trăm dòng, có hàng chục `useState`. Khi một thành phần phình to, có ba cách gọt: **tách thành phần con** (đã làm ở [[49]]–[[51]]), **tách hook** (gom một cụm state và hiệu ứng thành một hàm riêng), và **tách trang** (mỗi đường dẫn một trang). Hôm nay học hai cách sau, cộng hai công cụ mới: `useRef` và Context.' },

    { k: 'h', t: 'Tự viết hook' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/hooks/useTrackingHistory.ts (rút gọn)
      /* Chỉ lưu MÃ + nhóm + thời điểm — KHÔNG lưu nội dung ý kiến hay danh tính (an toàn nếu máy chung). */
      export function useTrackingHistory() {
        const [items, setItems] = useState<TrackingHistoryItem[]>([]);

        useEffect(() => { setItems(read()); }, []);           // đọc kho một lần khi xuất hiện

        const addCode = useCallback((code: string, category?: string) => {
          if (!code) return;
          const now = read().filter((x) => x.code !== code);  // bỏ trùng, đưa lên đầu
          const next = [{ code, category, savedAt: Date.now() }, ...now];
          write(next);
          setItems(next);
        }, []);

        const removeCode = useCallback((code: string) => { … }, []);
        const clearAll = useCallback(() => { … }, []);

        return { items, addCode, removeCode, clearAll };
      }
    ` },
    { k: 'ds', t: [
      'Một **hook tự viết** chỉ là một hàm tên bắt đầu bằng `use`, bên trong gọi các hook khác. Nó trả về bất cứ thứ gì: một giá trị (`useMatMang` trả `boolean`), hay một đối tượng gồm dữ liệu và hàm thao tác.',
      'Trang Tra cứu và trang Gửi xong đều dùng `useTrackingHistory()`. Luật cất gì, giữ bao nhiêu, bỏ trùng thế nào nằm ở **một** tệp. Sửa một chỗ, hai trang theo.',
      'Hai thành phần gọi cùng một hook thì mỗi cái có **state riêng**. Hook chia sẻ **cách làm**, không chia sẻ **dữ liệu**. Ở đây hai trang vẫn thấy cùng danh sách vì cả hai đọc chung một khoá `localStorage`, chứ không phải nhờ hook.',
      '`useCallback(fn, [])` giữ **cùng một hàm** qua các lần vẽ, thay vì tạo hàm mới mỗi lần. Cần khi hàm đó nằm trong mảng phụ thuộc của một hiệu ứng ở nơi khác. Mới học thì có thể bỏ qua; đọc thấy thì biết nó không đổi gì về logic.',
      'Luật hook áp dụng cho cả hook tự viết: chỉ gọi ở đầu thân thành phần hay ở đầu thân một hook khác, không trong `if`, vòng lặp, hàm xử lý sự kiện.'
    ] },

    { k: 'h', t: 'useRef: nhớ mà không vẽ lại' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/hooks/useAdminAuth.tsx (rút gọn)
      /* ⚠️ "Đã hỏi" là ref, KHÔNG phải state nằm trong phụ thuộc của effect: đổi
         state đó ngay trong effect làm effect huỷ chính lượt hỏi đang chạy, kết quả
         bị bỏ qua và trang cán bộ treo mãi ở "Đang kiểm tra phiên". */
      const daHoi = useRef(false);

      useEffect(() => {
        if (daHoi.current || !(khuCanBo || coDauPhien())) return;
        daHoi.current = true;
        restoreSession().then(…);
      }, [khuCanBo]);

      // src/components/FeedbackForm/ContentInput.tsx
      const fileInputRef = useRef<HTMLInputElement>(null);
      <input ref={fileInputRef} type="file" hidden />
      <button onClick={() => fileInputRef.current?.click()}>Chọn ảnh</button>
    ` },
    { k: 'ds', t: [
      '`useRef(x)` trả về một hộp `{ current: x }` sống suốt đời thành phần. Đổi `current` **không** làm vẽ lại, và đổi **ngay** (không chờ lần vẽ sau như state). [[52]] dùng nó để chặn gửi hai lần.',
      'Dùng thứ hai: gắn `ref={…}` vào một thẻ để cầm **phần tử DOM thật**. Ô chọn tệp gốc của trình duyệt khó trang trí, nên dự án ẩn nó đi và cho một nút đẹp gọi `.click()` lên nó.',
      'Chú thích của `useAdminAuth` là một bài học trả giá bằng lỗi thật: dùng state làm cờ “đã hỏi”, đổi nó trong hiệu ứng, hiệu ứng chạy lại và tự dọn chính lượt hỏi đang chờ (cờ `con` của [[52]] bỏ kết quả). Cờ không cần hiện lên màn hình thì để ở ref.'
    ] },

    { k: 'h', t: 'Context: dữ liệu cho cả cây' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/hooks/useAdminAuth.tsx (rút gọn)
      const Ctx = createContext<AuthCtx | null>(null);

      export function AdminAuthProvider({ children }: { children: ReactNode }) {
        const [staff, setStaff] = useState<StaffInfo | null>(null);
        // … khôi phục phiên, đăng nhập, đăng xuất …
        return <Ctx.Provider value={{ staff, loading, login, logout }}>{children}</Ctx.Provider>;
      }

      export function useAdminAuth() {
        const c = useContext(Ctx);
        if (!c) throw new Error('useAdminAuth phải nằm trong AdminAuthProvider');
        return c;
      }
    ` },
    { k: 'p', t: 'Thông tin “cán bộ nào đang đăng nhập” cần ở thanh trên cùng, ở menu, ở từng trang quản trị, ở lớp canh đường dẫn. Truyền qua props thì phải đi qua mười tầng thành phần không cần đến nó. **Context** cho phép một thành phần ở trên cao (`AdminAuthProvider`, bọc cả ứng dụng trong `App.tsx`) **cung cấp** một giá trị, và mọi thành phần bên dưới **đọc** bằng `useContext`. Hook `useAdminAuth` bọc lại, và ném lỗi rõ ràng nếu ai đó dùng nó ngoài nhà cung cấp: lỗi ồn ào lúc phát triển tốt hơn một `null` âm thầm lúc chạy.' },

    { k: 'h', t: 'Nhiều trang: React Router' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/App.tsx (rút gọn)
      const can = (trang: ReactNode) => <CanTrang>{trang}</CanTrang>;

      <BrowserRouter>
        <AdminAuthProvider>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/gui-y-kien" element={<SendFeedbackPage />} />
            <Route path="/tra-cuu" element={<TrackingPage />} />
            <Route path="/dang-nhap" element={<CongVao><AdminLoginPage /></CongVao>} />
            <Route path="/quan-tri" element={can(<AdminDashboardPage />)} />
            <Route path="/quan-tri/y-kien/:id" element={can(<AdminSubmissionDetailPage />)} />
            <Route path="/quan-tri/nhat-ky" element={can(<AdminLogsPage />)} />
          </Routes>
        </AdminAuthProvider>
      </BrowserRouter>
    ` },
    { k: 'ds', t: [
      'Đây là **ứng dụng một trang** (SPA, single-page application): trình duyệt chỉ tải một `index.html`. Bấm liên kết thì React Router đổi địa chỉ trên thanh địa chỉ (History API) và vẽ trang tương ứng, **không** tải lại.',
      '`<Route path="…" element={…} />`: đường dẫn nào thì vẽ thành phần nào. `:id` là **tham số**: `/quan-tri/y-kien/42` thì trang đọc `id` bằng `useParams()` và nhận chuỗi `"42"`. Máy chủ vẫn phải kiểm `id` là số và hồ sơ đó thuộc phạm vi cán bộ ([[64]]).',
      'Vì không tải lại, máy chủ web phải trả **cùng** `index.html` cho mọi đường dẫn (`/tra-cuu`, `/quan-tri/nhat-ky`…). Tệp `netlify.toml`, `vercel.json` và cấu hình Nginx ([[88]]) lo việc đó; thiếu nó, người dân mở thẳng một đường dẫn sẽ gặp lỗi 404.',
      '`<Navigate to="/dang-nhap" replace />` là chuyển trang bằng JSX. `replace` thay mục hiện tại trong lịch sử, để bấm “Quay lại” không bị đá ngược vào trang vừa chặn.'
    ] },

    { k: 'h', t: 'Lớp canh đường dẫn: tiện, không phải bảo vệ' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/components/admin/CanTrang.tsx (rút gọn)
      /* Lớp này quyết TRƯỚC khi trang dựng … ⚠️ Không phải lớp bảo vệ (luật 2): chặn thật vẫn ở máy chủ. */
      export default function CanTrang({ children }: { children: ReactNode }) {
        const { staff, loading } = useAdminAuth();
        const location = useLocation();
        if (loading) return <div>Đang kiểm tra phiên đăng nhập…</div>;
        if (!staff) return <Navigate to="/dang-nhap" replace state={{ from: location.pathname + location.search }} />;
        if (!duocVaoTrang(location.pathname, staff.role)) return <AdminLayout>Trang này chỉ dành cho lãnh đạo…</AdminLayout>;
        return <>{children}</>;
      }

      // src/utils/quyenTrang.ts
      /** So theo TỪNG ĐOẠN: /quan-tri/to-giac không bị nhầm là /quan-tri/to-giac-mat. */
      export function duocVaoTrang(duong: string, vaiTro: string | null | undefined): boolean {
        if (laLanhDao(vaiTro)) return true;
        return !TRANG_CHI_LANH_DAO.some((t) => duong === t || duong.startsWith(\`\${t}/\`));
      }
    ` },
    { k: 'ds', t: [
      'Ba nhánh theo thứ tự: **chưa biết** (đang hỏi máy chủ) thì chờ, đừng vội kết luận; **chưa đăng nhập** thì về trang đăng nhập, nhớ chỗ đang làm (`state.from`) để quay lại; **sai vai trò** thì nói rõ trang này dành cho ai. Thứ tự này quan trọng: nếu kiểm “chưa đăng nhập” trong lúc **đang hỏi**, cán bộ vừa tải lại trang sẽ bị đá ra ngoài oan.',
      'Chú thích ghi rõ lý do có lớp này: trước đây trang dựng xong, gọi API, **rồi** mới biết không có quyền. Cán bộ thấy khung trang, nút “Xuất Excel”, rồi lỗi 403. Lớp canh làm giao diện **nói đúng sự thật** sớm hơn, và bớt một loạt yêu cầu thừa.',
      'Nhưng ai mở DevTools cũng sửa được biến `staff.role` trên máy mình, hay gọi thẳng API. Mọi API chỉ dành cho lãnh đạo **tự kiểm** vai trò ở máy chủ, ở mỗi yêu cầu ([[64]]). Có cả test canh hai danh sách khớp nhau (`server/tests/canh-trang-chi-lanh-dao.test.js`).',
      'So bằng `duong.startsWith(t)` thì `/quan-tri/to-giac-mat` (chỉ lãnh đạo) sẽ “bắt đầu bằng” `/quan-tri/to-giac` (cán bộ được vào): hai trang khác nhau bị nhầm. So **bằng đúng**, hoặc **bắt đầu bằng `t + \'/\'`**, là so theo từng đoạn.'
    ] },
    { k: 'luat', t: '“Kiểm ở backend, luôn luôn.” Lớp canh ở giao diện, ẩn nút theo vai trò, khoá đường dẫn: tất cả để **dễ dùng** và **nói thật**. Không một dòng nào trong số đó ngăn được người cố ý.' },
    { k: 'du-an', t: 'Đếm số trang của khu cán bộ lúc bạn đọc: `grep -c "path=\\"/quan-tri" src/App.tsx`. So danh sách `TRANG_CHI_LANH_DAO` trong `src/utils/quyenTrang.ts` với các tệp `server/src/routes/admin/*.js`: mỗi trang chỉ lãnh đạo có API tương ứng tự kiểm vai trò không? (Chỉ đọc.)' }
  ],
  lam: [
    { k: 'thu', id: '53t', loai: 'react',
      de: 'Viết hook `useDanhSachMa(banDau: string[])` trả về `{ ds, them, xoa, xoaHet }`: `them(ma)` viết hoa mã, bỏ khoảng trắng hai đầu, chỉ nhận mã khớp `/^[A-Z0-9]{6}$/`, bỏ bản trùng cũ và đặt mã lên **đầu**, giữ tối đa **5** mã; `xoa(ma)` bỏ một mã; `xoaHet()` bỏ tất cả. Dùng dạng hàm của `setState`. Trong `App`: gọi hook với `[\'Q2WN8R\']`, có `<input id="o">`, nút `#them` (thêm chữ trong ô rồi xoá ô), danh sách `<ul id="ds">` mỗi mã một `<li>` kèm nút `<button className="xoa" data-ma={ma}>`, và nút `#xoa-het`.',
      mau: ma`
        function App() {
          const [ds, setDs] = useState(['Q2WN8R']);
          const [o, setO] = useState('');
          return (
            <div>
              <input id="o" value={o} onChange={(e) => setO(e.target.value)} />
              <button id="them" onClick={() => setDs([...ds, o])}>Thêm</button>
              <ul id="ds">{ds.map((m, i) => <li key={i}>{m}</li>)}</ul>
            </div>
          );
        }
      `,
      giai: ma`
        const TOI_DA = 5;

        function useDanhSachMa(banDau: string[]) {
          const [ds, setDs] = useState<string[]>(banDau);

          function them(tho: string) {
            const ma = tho.trim().toUpperCase();
            if (!/^[A-Z0-9]{6}$/.test(ma)) return;
            setDs((cu) => [ma, ...cu.filter((x) => x !== ma)].slice(0, TOI_DA));
          }
          function xoa(ma: string) {
            setDs((cu) => cu.filter((x) => x !== ma));
          }
          function xoaHet() {
            setDs([]);
          }
          return { ds, them, xoa, xoaHet };
        }

        function App() {
          const { ds, them, xoa, xoaHet } = useDanhSachMa(['Q2WN8R']);
          const [o, setO] = useState('');
          return (
            <div>
              <input id="o" aria-label="Mã tra cứu" value={o} onChange={(e) => setO(e.target.value)} />
              <button type="button" id="them" onClick={() => { them(o); setO(''); }}>Thêm</button>
              <ul id="ds">
                {ds.map((m) => (
                  <li key={m}>{m} <button type="button" className="xoa" data-ma={m} onClick={() => xoa(m)}>Xoá</button></li>
                ))}
              </ul>
              <button type="button" id="xoa-het" onClick={xoaHet}>Xoá hết</button>
            </div>
          );
        }
      `,
      giai_thich: 'Mọi luật của danh sách (dạng mã, bỏ trùng, đưa lên đầu, trần 5) nằm trong hook; `App` chỉ nối giao diện vào. Trang khác cần danh sách mã thì gọi lại hook, không chép luật. Kiểm dạng mã ngay trong `them` là allow-list cho thứ sẽ được cất: chuỗi lạ (`<img>`, mã thiếu ký tự) không bao giờ lọt vào. Bản mẫu thêm cả chuỗi rỗng, chữ thường, bản trùng, và không có trần.',
      goi_y: ['Hook: `function useDanhSachMa(banDau: string[]) { const [ds, setDs] = useState(banDau); … return { ds, them, xoa, xoaHet }; }`', '`them`: chuẩn hoá, kiểm `/^[A-Z0-9]{6}$/`, rồi `setDs((cu) => [ma, ...cu.filter((x) => x !== ma)].slice(0, 5))`.', 'Trong `App`: `const { ds, them, xoa, xoaHet } = useDanhSachMa([\'Q2WN8R\']);`'],
      kiem: [
        { nhap: '#o', gia_tri: ' k7mx4p ' },
        { bam: '#them' },
        { chu: '#ds li:nth-child(1)', co_chu: 'K7MX4P', bao: 'Mã mới phải viết hoa và nằm đầu danh sách.' },
        { nhap: '#o', gia_tri: '<img>' },
        { bam: '#them' },
        { khong_co: '#ds li:nth-child(3)', bao: 'Mã sai dạng không được thêm.' },
        { nhap: '#o', gia_tri: 'Q2WN8R' },
        { bam: '#them' },
        { chu: '#ds li:nth-child(1)', co_chu: 'Q2WN8R', bao: 'Mã trùng: bỏ bản cũ, đưa lên đầu.' },
        { khong_co: '#ds li:nth-child(3)' },
        { nhap: '#o', gia_tri: 'A2B3C4' }, { bam: '#them' },
        { nhap: '#o', gia_tri: 'D5E6F7' }, { bam: '#them' },
        { nhap: '#o', gia_tri: 'G8H9J2' }, { bam: '#them' },
        { nhap: '#o', gia_tri: 'H5TZ3D' }, { bam: '#them' },
        { co: '#ds li:nth-child(5)' },
        { khong_co: '#ds li:nth-child(6)', bao: 'Tối đa 5 mã.' },
        { bam: 'button.xoa[data-ma="H5TZ3D"]' },
        { khong_co: 'button.xoa[data-ma="H5TZ3D"]' },
        { bam: '#xoa-het' },
        { khong_co: '#ds li' },
        { ma_co: 'function useDanhSachMa', ten: 'có hook useDanhSachMa' }
      ] },
    { k: 'thu', id: '53t2', loai: 'ts',
      de: 'Viết lại `duocVaoTrang(duong, vaiTro)` của `src/utils/quyenTrang.ts`. Lãnh đạo (`admin`, `manager`) vào mọi trang. Vai trò khác (kể cả `null`, `undefined`, chuỗi lạ) **không** được vào trang nằm trong danh sách `CHI_LANH_DAO`, **so theo từng đoạn**: trùng đúng đường dẫn, hoặc bắt đầu bằng đường dẫn đó cộng dấu `/`. Bản mẫu dùng `startsWith` thô nên nhầm `/quan-tri/to-giac` (cán bộ được vào) với `/quan-tri/to-giac-mat` (chỉ lãnh đạo), và còn coi vai trò `\'Admin\'` viết hoa là lãnh đạo.',
      mau: ma`
        const CHI_LANH_DAO = ['/quan-tri/to-giac-mat', '/quan-tri/nhat-ky', '/quan-tri/bao-cao'];

        function duocVaoTrang(duong, vaiTro) {
          if (String(vaiTro).toLowerCase() === 'admin') return true;
          return !CHI_LANH_DAO.some((t) => t.startsWith(duong));
        }
      `,
      giai: ma`
        const LANH_DAO = ['admin', 'manager'] as const;
        const CHI_LANH_DAO: readonly string[] = ['/quan-tri/to-giac-mat', '/quan-tri/nhat-ky', '/quan-tri/bao-cao'];

        function laLanhDao(vaiTro: string | null | undefined): boolean {
          return (LANH_DAO as readonly string[]).includes(vaiTro ?? '');
        }

        function duocVaoTrang(duong: string, vaiTro: string | null | undefined): boolean {
          if (laLanhDao(vaiTro)) return true;
          return !CHI_LANH_DAO.some((t) => duong === t || duong.startsWith(t + '/'));
        }
      `,
      giai_thich: '`includes` so **đúng từng ký tự** với allow-list vai trò: `\'Admin\'`, `\' admin\'` không phải lãnh đạo. Hạ chữ thường trước khi so (như bản mẫu) nghe có vẻ “dễ dãi cho tiện”, nhưng là nới allow-list mà không ai quyết định. So theo từng đoạn: `/quan-tri/to-giac` không bằng `/quan-tri/to-giac-mat` và cũng không bắt đầu bằng `/quan-tri/to-giac-mat/`, nên cán bộ vào được; còn `/quan-tri/nhat-ky/5` thì bị chặn. Nhắc lại: đây là để giao diện nói thật; máy chủ vẫn kiểm.',
      goi_y: ['`laLanhDao`: `[\'admin\', \'manager\'].includes(vaiTro ?? \'\')`, không đổi hoa thường.', 'So theo từng đoạn: `duong === t || duong.startsWith(t + \'/\')`.', 'Kết quả cho người không phải lãnh đạo: `!CHI_LANH_DAO.some(…)`.'],
      kiem: [
        { goi: 'duocVaoTrang', vao: ['/quan-tri/to-giac', 'officer'], ra: true, bao: '/quan-tri/to-giac không phải /quan-tri/to-giac-mat.' },
        { goi: 'duocVaoTrang', vao: ['/quan-tri/to-giac-mat', 'officer'], ra: false },
        { goi: 'duocVaoTrang', vao: ['/quan-tri/nhat-ky/5', 'officer'], ra: false, bao: 'Trang con của trang chỉ lãnh đạo cũng bị chặn.' },
        { goi: 'duocVaoTrang', vao: ['/quan-tri/nhat-kyx', 'officer'], ra: true },
        { goi: 'duocVaoTrang', vao: ['/quan-tri/bao-cao', 'manager'], ra: true },
        { goi: 'duocVaoTrang', vao: ['/quan-tri/bao-cao', 'admin'], ra: true },
        { goi: 'duocVaoTrang', vao: ['/quan-tri/bao-cao', 'Admin'], ra: false, bao: 'Allow-list so đúng từng ký tự.' },
        { goi: 'duocVaoTrang', vao: ['/quan-tri/bao-cao', null], ra: false },
        { goi: 'duocVaoTrang', vao: ['/quan-tri', 'officer'], ra: true },
        { ma_co: "+ '/'", ten: 'so theo từng đoạn (cộng dấu /)' }
      ] },
    { k: 'may', tieu: 'Đi qua các trang của dự án', buoc: [
      'Chạy giao diện dự án (`npm run dev`), bấm qua các mục trên thanh điều hướng. Mở tab **Network**: khi chuyển trang có tải lại `index.html` không?',
      'Gõ thẳng `http://localhost:3000/quan-tri/nhat-ky` vào thanh địa chỉ khi chưa đăng nhập: trang đưa bạn đi đâu? Bấm nút “Quay lại” của trình duyệt.',
      'Mở React DevTools, tìm `AdminAuthProvider` và xem giá trị Context nó cung cấp. Tìm một thành phần dùng `useAdminAuth()`: `grep -rln "useAdminAuth()" src | head`.',
      'Đọc `src/utils/quyenTrang.ts` và `server/tests/canh-trang-chi-lanh-dao.test.js` (nếu có). Test kiểm điều gì giữa danh sách giao diện và quyền máy chủ?',
      'Mở `netlify.toml` và `vercel.json` ở gốc kho: tìm dòng chuyển mọi đường dẫn về `index.html`. Vì sao ứng dụng một trang cần dòng đó?'
    ] }
  ],
  kiem: [
    { id: '53a', hoi: 'Trang A và trang B cùng gọi `useTrackingHistory()`. Chúng có chung state không?', chon: ['Có, hook tự chia state', 'Có, nếu cùng tệp', 'Có, nhờ useCallback', 'Không: mỗi lần gọi hook có state riêng; hai trang thấy cùng danh sách vì cùng đọc một khoá localStorage'], dung: 3, giai: 'Hook chia sẻ cách làm, không chia sẻ dữ liệu. Muốn chung dữ liệu thì nâng state lên cha hoặc dùng Context.' },
    { id: '53b', hoi: 'Đổi `ref.current` có làm thành phần vẽ lại không?', chon: ['Không; và giá trị đổi ngay, không chờ lần vẽ sau', 'Có, như setState', 'Có, nhưng chậm hơn', 'Chỉ khi ref gắn vào thẻ DOM'], dung: 0, giai: 'Dùng ref cho cờ, bộ đếm, phần tử DOM: thứ cần nhớ mà không cần hiện lên.' },
    { id: '53c', hoi: 'Vì sao `useAdminAuth` dùng ref `daHoi` thay vì state làm cờ “đã hỏi máy chủ”?', chon: ['Vì ref nhỏ hơn', 'Vì state không lưu được boolean', 'Đổi state đó trong hiệu ứng làm hiệu ứng chạy lại và dọn chính lượt hỏi đang chờ; trang treo ở “Đang kiểm tra phiên”', 'Vì ref được lưu localStorage'], dung: 2, giai: 'Lỗi thật đã ghi trong chú thích. Cờ không cần hiện lên thì để ở ref.' },
    { id: '53d', hoi: 'Context (`createContext`/`useContext`) giải quyết việc gì?', chon: ['Lưu dữ liệu lên máy chủ', 'Cho mọi thành phần bên dưới nhà cung cấp đọc chung một giá trị, không phải truyền props qua từng tầng', 'Mã hoá dữ liệu', 'Thay thế useState'], dung: 1, giai: 'Ví dụ: phiên đăng nhập cán bộ, dùng ở thanh trên, menu, lớp canh, từng trang.' },
    { id: '53e', hoi: 'Trong `CanTrang`, vì sao kiểm `loading` TRƯỚC khi kiểm `!staff`?', chon: ['Đang hỏi máy chủ thì chưa biết đăng nhập hay chưa; kết luận vội là đá cán bộ vừa tải lại trang ra ngoài oan', 'Cho đẹp mã', 'Vì loading luôn đúng', 'Vì TypeScript bắt buộc'], dung: 0, giai: 'Ba trạng thái: chưa biết, chưa đăng nhập, đã đăng nhập. Đừng gộp “chưa biết” vào “chưa đăng nhập”.' },
    { id: '53f', hoi: 'So `duong.startsWith(\'/quan-tri/to-giac\')` để chặn trang tố giác mật `/quan-tri/to-giac-mat` có vấn đề gì?', chon: ['Không vấn đề gì', 'startsWith chậm', 'startsWith không chạy với dấu gạch ngang', 'Hai trang khác nhau bị nhầm vì một chuỗi là tiền tố của chuỗi kia; phải so trùng đúng hoặc bắt đầu bằng đường dẫn + "/"'], dung: 3, giai: 'So theo từng đoạn, như `duocVaoTrang`.' },
    { id: '53g', hoi: 'Lớp canh `CanTrang` có ngăn được cán bộ thường đọc dữ liệu chỉ dành cho lãnh đạo không?', chon: ['Có, chắc chắn', 'Không: ai cũng sửa được biến trên máy mình hay gọi thẳng API; chặn thật nằm ở máy chủ, mỗi yêu cầu', 'Có, nếu bật HTTPS', 'Có, nhờ TypeScript'], dung: 1, giai: 'Lớp canh giúp giao diện nói thật và bớt yêu cầu thừa. “Kiểm ở backend, luôn luôn.”' },
    { id: '53h', hoi: 'Ứng dụng một trang (SPA). Người dân mở thẳng `https://example.com/tra-cuu` thì máy chủ web phải trả gì?', chon: ['Lỗi 404, vì không có tệp tra-cuu', 'Một tệp tra-cuu.html riêng', 'Cùng tệp index.html; React Router đọc địa chỉ rồi vẽ trang Tra cứu', 'Chuyển về trang chủ'], dung: 2, giai: 'Vì vậy cấu hình Netlify, Vercel, Nginx đều có luật đưa mọi đường dẫn về index.html.' }
  ],
  them: [
    { k: 'thu', id: '53u', loai: 'react', cao: true,
      de: 'Tự làm một bộ định tuyến mini để hiểu React Router làm gì. (1) Hook `useDuong(dau)` trả `[duong, diToi]`. (2) `khopDuong(mau, duong)`: tách cả hai theo `/`; số đoạn khác nhau thì `null`; đoạn mẫu bắt đầu bằng `:` thì lấy đoạn tương ứng làm tham số; đoạn khác thì phải bằng đúng; khớp thì trả đối tượng tham số (`{}` nếu không có). (3) `App` giữ `dangNhap` (state, ban đầu `false`) và vai trò `officer`. Có các nút `button[data-den]` (đi tới đường trong `data-den`) và nút `#dang-nhap`. Vẽ vào `<main id="trang">` theo thứ tự: `/` → `Trang chủ`; `/quan-tri/y-kien/:id` → `Hồ sơ số <id>`; `/quan-tri/nhat-ky` → `Nhật ký`; không khớp → `Không tìm thấy trang`. Mọi trang bắt đầu bằng `/quan-tri` đi qua lớp canh: chưa đăng nhập thì hiện `Mời đăng nhập`; trang `/quan-tri/nhat-ky` mà vai trò không phải lãnh đạo thì hiện `Trang này chỉ dành cho lãnh đạo`.',
      mau: ma`
        function App() {
          const [duong, setDuong] = useState('/');
          let noiDung = 'Trang chủ';
          if (duong.startsWith('/quan-tri/y-kien')) noiDung = 'Hồ sơ';
          if (duong === '/quan-tri/nhat-ky') noiDung = 'Nhật ký';      // không canh gì cả
          return (
            <div>
              <button data-den="/quan-tri/y-kien/42" onClick={() => setDuong('/quan-tri/y-kien/42')}>Hồ sơ 42</button>
              <button data-den="/quan-tri/nhat-ky" onClick={() => setDuong('/quan-tri/nhat-ky')}>Nhật ký</button>
              <main id="trang">{noiDung}</main>
            </div>
          );
        }
      `,
      giai: ma`
        function useDuong(dau: string): [string, (d: string) => void] {
          const [duong, setDuong] = useState(dau);
          return [duong, setDuong];
        }

        function khopDuong(mau: string, duong: string): Record<string, string> | null {
          const a = mau.split('/'), b = duong.split('/');
          if (a.length !== b.length) return null;
          const thamSo: Record<string, string> = {};
          for (let i = 0; i < a.length; i++) {
            if (a[i].startsWith(':')) {
              if (!b[i]) return null;
              thamSo[a[i].slice(1)] = b[i];
            } else if (a[i] !== b[i]) return null;
          }
          return thamSo;
        }

        const CHI_LANH_DAO = ['/quan-tri/nhat-ky'];
        const laLanhDao = (v: string) => v === 'admin' || v === 'manager';

        function veTrang(duong: string): string {
          if (khopDuong('/', duong)) return 'Trang chủ';
          const hs = khopDuong('/quan-tri/y-kien/:id', duong);
          if (hs) return 'Hồ sơ số ' + hs.id;
          if (khopDuong('/quan-tri/nhat-ky', duong)) return 'Nhật ký';
          return 'Không tìm thấy trang';
        }

        function App() {
          const [duong, diToi] = useDuong('/');
          const [dangNhap, setDangNhap] = useState(false);
          const vaiTro = 'officer';

          let noiDung = veTrang(duong);
          if (duong === '/quan-tri' || duong.startsWith('/quan-tri/')) {
            if (!dangNhap) noiDung = 'Mời đăng nhập';
            else if (!laLanhDao(vaiTro) && CHI_LANH_DAO.some((t) => duong === t || duong.startsWith(t + '/'))) noiDung = 'Trang này chỉ dành cho lãnh đạo';
          }

          return (
            <div>
              {['/', '/quan-tri/y-kien/42', '/quan-tri/nhat-ky', '/khong-co'].map((d) => (
                <button key={d} type="button" data-den={d} onClick={() => diToi(d)}>{d}</button>
              ))}
              <button type="button" id="dang-nhap" onClick={() => setDangNhap(true)}>Đăng nhập</button>
              <main id="trang">{noiDung}</main>
            </div>
          );
        }
      `,
      giai_thich: 'React Router thật làm đúng mấy việc này, chỉ kỹ hơn: giữ đường dẫn hiện tại (lấy từ thanh địa chỉ thay vì state), so mẫu theo từng đoạn để lấy tham số, và vẽ thành phần khớp. Lớp canh chạy **sau** khi biết trang nào và **trước** khi vẽ nội dung trang: chưa đăng nhập thì không vẽ, sai vai trò thì nói rõ. Bản mẫu dùng `startsWith` nên `/quan-tri/y-kien` khớp cả những đường lạ, không lấy được `id`, và trang nhật ký mở cho bất kỳ ai.',
      goi_y: ['`khopDuong`: `split(\'/\')` cả hai, so độ dài, rồi đi từng đoạn: `:ten` thì gán tham số, còn lại phải `===`.', 'Tách hàm `veTrang(duong)` trả chữ của trang; rồi lớp canh ghi đè chữ nếu là khu `/quan-tri`.', 'Nút: `<button data-den={d} onClick={() => diToi(d)}>` cho các đường `/`, `/quan-tri/y-kien/42`, `/quan-tri/nhat-ky`, `/khong-co`.'],
      kiem: [
        { chu: '#trang', co_chu: 'Trang chủ' },
        { bam: 'button[data-den="/quan-tri/y-kien/42"]' },
        { chu: '#trang', co_chu: 'Mời đăng nhập', bao: 'Chưa đăng nhập thì không vẽ trang cán bộ.' },
        { bam: '#dang-nhap' },
        { chu: '#trang', co_chu: 'Hồ sơ số 42' },
        { bam: 'button[data-den="/quan-tri/nhat-ky"]' },
        { chu: '#trang', co_chu: 'Trang này chỉ dành cho lãnh đạo' },
        { bam: 'button[data-den="/khong-co"]' },
        { chu: '#trang', co_chu: 'Không tìm thấy trang' },
        { bam: 'button[data-den="/"]' },
        { chu: '#trang', co_chu: 'Trang chủ' },
        { ma_co: 'function khopDuong', ten: 'có hàm khopDuong' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'react.dev: Reusing Logic with Custom Hooks', url: 'https://react.dev/learn/reusing-logic-with-custom-hooks', loai: 'doc' },
      { ten: 'react.dev: Referencing Values with Refs', url: 'https://react.dev/learn/referencing-values-with-refs', loai: 'doc' },
      { ten: 'react.dev: Passing Data Deeply with Context', url: 'https://react.dev/learn/passing-data-deeply-with-context', loai: 'doc' },
      { ten: 'MDN: History API (pushState)', url: 'https://developer.mozilla.org/en-US/docs/Web/API/History_API', loai: 'doc' },
      { ten: 'YouTube: React Router cơ bản (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=react+router+c%C6%A1+b%E1%BA%A3n', loai: 'video' }
    ] }
  ]
};
