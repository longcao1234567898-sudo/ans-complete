'use strict';
const { ma } = require('../../cong-cu');

const GIA_52T2 = ma`
  // ---- máy chủ giả, giữ nguyên: K7MX4P trả lời CHẬM, Q2WN8R trả lời NHANH ----
  function traCuuGia(ma: string): Promise<string> {
    const cham = ma === 'K7MX4P' ? 600 : 100;
    return new Promise((ok) => setTimeout(() => ok(ma + ': ' + (ma === 'K7MX4P' ? 'Đang xử lý' : 'Đã tiếp nhận')), cham));
  }

`;

const GIA_52U = ma`
  // ---- máy chủ giả, giữ nguyên: đếm số lần nhận tin, trả mã sau 300 ms ----
  let soLanNhan = 0;
  function guiLenMayChu(noiDung: string): Promise<{ ma: string; lan: number }> {
    soLanNhan += 1;
    const lan = soLanNhan;
    return new Promise((ok) => setTimeout(() => ok({ ma: 'K7MX4P', lan }), 300));
  }

`;

module.exports = {
  n: 52,
  muc_tieu: [
    'Dùng `useEffect` cho việc nằm **ngoài** React (gọi API, nghe sự kiện cửa sổ, hẹn giờ); đọc đúng mảng phụ thuộc',
    'Viết hàm **dọn dẹp**: gỡ sự kiện, bỏ kết quả trả về muộn (cờ `con`), huỷ yêu cầu treo (`AbortController`)',
    'Vẽ đủ ba trạng thái của một lần gọi API: đang chờ, lỗi, có dữ liệu; và không bao giờ gửi một tin **hai lần**',
    'Đọc `useMatMang.ts`, `useTracking.ts` (React Query) và đoạn kiểm “máy bị khoá” trong `SendFeedbackPage.tsx`'
  ],
  hoc: [
    { k: 'p', t: 'Tới giờ, thành phần của bạn chỉ **tính** giao diện từ props và state. Nhưng trang thật phải làm những việc nằm ngoài React: hỏi máy chủ máy này có đang bị khoá không, nghe lúc điện thoại mất sóng, hẹn giờ đếm ngược gửi lại mã. Những việc đó gọi là **tác dụng phụ** (side effect), và chỗ của chúng là `useEffect`.' },

    { k: 'h', t: 'useEffect: chạy sau khi vẽ' },
    { k: 'ma', ngon: 'jsx', t: ma`
      useEffect(() => {
        document.title = 'Bước ' + buoc + '/5 · Gửi ý kiến';   // việc ngoài React
      }, [buoc]);                                             // chỉ chạy lại khi buoc đổi
    ` },
    { k: 'bang', dau: ['Mảng phụ thuộc', 'Hiệu ứng chạy khi', 'Dùng cho'], dong: [
      ['Không có mảng', 'Sau **mọi** lần vẽ', 'Hiếm khi đúng; dễ thành vòng lặp gọi máy chủ liên tục'],
      ['`[]`', 'Một lần, sau lần vẽ đầu', 'Nghe sự kiện cửa sổ, hỏi máy chủ một lần khi mở trang'],
      ['`[ma]`', 'Lần đầu, và mỗi khi `ma` đổi', 'Tra cứu theo mã người dân vừa nhập']
    ] },
    { k: 'p', t: 'React vẽ xong, trình duyệt hiện ra, **rồi** mới chạy hiệu ứng: trang không bị khựng chờ máy chủ. Mảng phụ thuộc liệt kê **mọi** giá trị từ props, state mà hiệu ứng đọc. Thiếu một giá trị là hiệu ứng nhìn thấy “tấm ảnh chụp” cũ của nó mãi ([[49]]). Đừng gọi `setState` vô điều kiện trong một hiệu ứng không có mảng: đặt state, vẽ lại, hiệu ứng chạy lại, đặt state… vòng lặp không dừng.' },

    { k: 'h', t: 'Dọn dẹp: gỡ những gì mình đã gắn' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/hooks/useMatMang.ts
      export function useMatMang(): boolean {
        const [mat, setMat] = useState(() => typeof navigator !== 'undefined' && navigator.onLine === false);
        useEffect(() => {
          const doi = () => setMat(navigator.onLine === false);
          window.addEventListener('online', doi);
          window.addEventListener('offline', doi);
          return () => { window.removeEventListener('online', doi); window.removeEventListener('offline', doi); };
        }, []);
        return mat;
      }
    ` },
    { k: 'ds', t: [
      'Hàm mà hiệu ứng **trả về** là hàm dọn dẹp. React gọi nó khi thành phần bị gỡ khỏi trang, và trước mỗi lần chạy lại hiệu ứng.',
      'Không gỡ thì mỗi lần thành phần xuất hiện lại là thêm một bộ nghe nữa, và các bộ nghe cũ vẫn gọi `setMat` của một thành phần đã chết. Với `setInterval` thì đồng hồ chạy nhanh gấp đôi, gấp ba.',
      'Chú thích đầu tệp nói một điều đáng nhớ: trình duyệt báo “có mạng” chưa chắc là máy chủ trả lời được (wifi quán cà phê chưa đăng nhập, sóng rất yếu). Hook này chỉ để giao diện đổi cách cư xử; chỗ gửi tin tự xử lý trường hợp còn lại bằng hàng chờ ([[43]]).'
    ] },

    { k: 'h', t: 'Gọi API trong hiệu ứng, bỏ kết quả muộn' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/pages/SendFeedbackPage.tsx (rút gọn)
      const [biKhoa, setBiKhoa] = useState<{ biKhoa: boolean; conLaiPhut?: number } | null>(null);
      useEffect(() => {
        let con = true;                                  // "thành phần này còn sống"
        kiemTraBiKhoa().then((kq) => { if (con) setBiKhoa(kq); });
        return () => { con = false; };                   // rời trang: kết quả về sau thì bỏ
      }, []);
    ` },
    { k: 'p', t: 'Máy chủ trả lời sau vài trăm mili giây, hoặc vài giây khi sóng yếu. Trong lúc đó người dân có thể đã rời trang, hoặc (với hiệu ứng có phụ thuộc `[ma]`) đã gõ mã khác. Cờ `con` bảo đảm chỉ kết quả của **lần chạy mới nhất, còn sống** được đặt vào state. Không có cờ, kết quả của mã cũ (chậm hơn) có thể về **sau** và đè lên kết quả của mã mới: người dân tra mã của mình mà thấy trạng thái của mã khác. Gọi là **tranh chấp thứ tự trả lời** (race condition).' },
    { k: 'p', t: 'Còn trường hợp máy chủ **không bao giờ** trả lời: điện thoại bắt wifi mà không ra được internet, `fetch` không báo lỗi mà chờ mãi. Dự án từng bị “kẹt ở bước Phân tích” vì vậy. `src/services/api.ts` có hàm `hanCho(ms)` tạo một `AbortController` tự huỷ sau `ms` mili giây; truyền `signal` của nó vào `fetch` thì yêu cầu bị huỷ và nhánh lỗi chạy, màn hình không kẹt. Chú thích ghi vì sao tự viết thay vì dùng `AbortSignal.timeout`: Safari đời cũ chưa có.' },

    { k: 'h', t: 'Ba trạng thái, không thiếu cái nào' },
    { k: 'ma', ngon: 'jsx', t: ma`
      const [dang, setDang] = useState(true);
      const [loi, setLoi] = useState('');
      const [tin, setTin] = useState<Tin[]>([]);

      if (dang) return <p aria-live="polite">Đang tải…</p>;
      if (loi) return <p role="alert">{loi}</p>;
      if (tin.length === 0) return <p>Chưa có tin nào.</p>;
      return <ul>{tin.map((t) => <li key={t.id}>{t.tieu_de}</li>)}</ul>;
    ` },
    { k: 'ds', t: [
      '**Đang chờ**: luôn có chữ hoặc vòng xoay. Màn hình trắng vài giây thì người dân bấm lại, tải lại, hoặc bỏ đi.',
      '**Lỗi**: kiểm `res.ok` ([[40]]). `fetch` chỉ báo lỗi khi **mất mạng**; máy chủ trả 500 vẫn là “thành công” với `fetch`. Câu báo lỗi cho tin tố giác phải chỉ đường 113 (`loiGuiDeHieu`, [[47]]).',
      '**Rỗng** khác **lỗi**: “chưa có tin nào” là kết quả bình thường, đừng tô đỏ.',
      '`finally` ([[33]]) là chỗ tắt cờ `dang`, để dù thành công hay hỏng nút cũng mở lại.'
    ] },

    { k: 'h', t: 'Không gửi một tin hai lần' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/pages/SendFeedbackPage.tsx (rút gọn)
      /* Một lần gửi một lúc — chặn cả lần bấm chen vào trước khi isPending kịp đổi */
      const dangGui = useRef(false);

      async function guiTin() {
        if (dangGui.current) return;
        dangGui.current = true;
        try { … await gửi … } finally { dangGui.current = false; }
      }
    ` },
    { k: 'p', t: 'Khoá nút bằng state (`disabled={dangGui}`) là cần, nhưng **chưa đủ**: hai lần chạm thật nhanh có thể cùng chạy trước khi React kịp vẽ lại cái nút đã khoá, và cả hai đều đọc state cũ “chưa gửi”. `useRef` ([[53]] học kỹ) giữ một giá trị **đổi ngay lập tức**, không chờ vẽ lại, nên lần chạm thứ hai thấy cờ đã bật. Chú thích gần đó kể chuyện thật: một lần gửi tự động chen với lần bấm tay, “lần sau bị chặn trùng, lần trước mất mã tra cứu + PIN”. Người tố giác mất mã thì không theo dõi được tin của mình nữa. Máy chủ còn một lớp chặn trùng riêng ([[81]]); hai lớp không thay nhau.' },

    { k: 'h', t: 'React Query: thư viện lo phần lặp lại' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/hooks/useTracking.ts
      export function useTracking(code: string | null) {
        return useQuery({
          queryKey: ['tracking', code],
          queryFn: () => lookupTracking(code as string),
          enabled: Boolean(code && code.trim().length >= 6),   // chưa đủ mã thì không hỏi
          retry: false,                                         // mã sai thì hỏi lại cũng vô ích
          staleTime: 30_000,                                    // trong 30 giây dùng lại kết quả cũ
        });
      }
    ` },
    { k: 'p', t: 'Dự án dùng `@tanstack/react-query` cho các lần đọc dữ liệu: nó tự lo cờ đang chờ (`isLoading`), lỗi (`error`), bỏ kết quả muộn, nhớ đệm theo `queryKey`. Hiểu cách tự viết bằng `useEffect` như trên thì đọc được thư viện. Để ý `retry: false`: mặc định thư viện hỏi lại 3 lần khi lỗi. Với tra cứu, mã không có là lỗi 404, hỏi lại chỉ tốn lượt của giới hạn tần suất máy chủ ([[61]]) mà không đổi được kết quả.' },
    { k: 'meo', t: 'Tab **Network** của DevTools có ô chọn **Throttling** (“Slow 3G”, “Offline”). Bật lên rồi đi qua trang gửi ý kiến: thấy rõ trạng thái chờ, và thấy chỗ nào trang trắng mà không báo gì.' },
    { k: 'du-an', t: 'Đếm hiệu ứng và chỗ dùng React Query lúc bạn đọc: `grep -rn "useEffect(" src | wc -l` và `grep -rln "useQuery\\|useMutation" src`. Tìm các hiệu ứng có cờ dọn dẹp: `grep -rn "let con = true\\|let conSong" src`.' }
  ],
  lam: [
    { k: 'thu', id: '52t', loai: 'react',
      de: 'Viết `DanhSach({ url })` tải dữ liệu từ `url` khi xuất hiện (và khi `url` đổi). Đang chờ: `<p className="dang">Đang tải…</p>`. Máy chủ trả mã lỗi (`res.ok` sai) hoặc mất mạng: `<p className="loi" role="alert">Không tải được tin tức. Việc khẩn gọi 113.</p>`. Có dữ liệu: `<ul>` mỗi tin một `<li key={t.id}>` chữ là `t.tieu_de`. Dùng cờ `con` để bỏ kết quả về muộn. `App` vẽ `<div id="a"><DanhSach url="/api/tin-tuc" /></div>` và `<div id="b"><DanhSach url="/api/loi" /></div>` (đường thứ hai luôn trả 500).',
      mau: ma`
        function DanhSach({ url }) {
          const [tin, setTin] = useState([]);
          useEffect(() => {
            fetch(url).then((r) => r.json()).then((d) => setTin(Array.isArray(d) ? d : []));   // không chờ, không báo lỗi
          }, [url]);
          return <ul>{tin.map((t) => <li key={t.id}>{t.tieu_de}</li>)}</ul>;
        }

        function App() {
          return (
            <div>
              <div id="a"><DanhSach url="/api/tin-tuc" /></div>
              <div id="b"><DanhSach url="/api/loi" /></div>
            </div>
          );
        }
      `,
      giai: ma`
        interface Tin { id: number; tieu_de: string; }

        function DanhSach({ url }: { url: string }) {
          const [dang, setDang] = useState(true);
          const [loi, setLoi] = useState('');
          const [tin, setTin] = useState<Tin[]>([]);

          useEffect(() => {
            let con = true;
            setDang(true);
            setLoi('');
            fetch(url)
              .then((r) => {
                if (!r.ok) throw new Error('HTTP ' + r.status);
                return r.json();
              })
              .then((d) => { if (con) setTin(d); })
              .catch(() => { if (con) setLoi('Không tải được tin tức. Việc khẩn gọi 113.'); })
              .finally(() => { if (con) setDang(false); });
            return () => { con = false; };
          }, [url]);

          if (dang) return <p className="dang" aria-live="polite">Đang tải…</p>;
          if (loi) return <p className="loi" role="alert">{loi}</p>;
          return <ul>{tin.map((t) => <li key={t.id}>{t.tieu_de}</li>)}</ul>;
        }

        function App() {
          return (
            <div>
              <div id="a"><DanhSach url="/api/tin-tuc" /></div>
              <div id="b"><DanhSach url="/api/loi" /></div>
            </div>
          );
        }
      `,
      giai_thich: 'Ba trạng thái, ba nhánh `return`. `fetch` không ném lỗi khi máy chủ trả 500, nên phải tự kiểm `r.ok` và ném lỗi để rơi vào `catch`. Bản mẫu im lặng biến lỗi thành danh sách rỗng: người dân thấy một khoảng trắng, tưởng không có tin, không biết hệ thống đang hỏng và không được chỉ đường 113. (Đặt thẳng đối tượng lỗi vào `tin` còn tệ hơn: `.map` trên đối tượng làm vỡ cả thành phần.) Cờ `con` chặn mọi lần đặt state sau khi hiệu ứng đã được dọn (rời trang, hoặc `url` đổi). `finally` tắt cờ chờ ở cả hai đường.',
      goi_y: ['Ba state: `dang` (bắt đầu `true`), `loi`, `tin`.', 'Trong `.then` đầu: `if (!r.ok) throw new Error(\'HTTP \' + r.status); return r.json();`', 'Mọi `setX` bên trong đều bọc `if (con)`; hiệu ứng trả về `() => { con = false; }`.'],
      kiem: [
        { co: '#a .dang', bao: 'Lúc đầu phải hiện “Đang tải…”.' },
        { co: '#b .dang' },
        { doi: 1000 },
        { khong_co: '#a .dang' },
        { co: '#a li:nth-child(3)', bao: 'Phải vẽ đủ 3 tin.' },
        { chu: '#a li:nth-child(1)', co_chu: 'Cảnh giác cuộc gọi giả danh công an' },
        { khong_co: '#a .loi' },
        { khong_co: '#b .dang' },
        { chu: '#b .loi', co_chu: 'Không tải được tin tức', bao: 'Máy chủ trả 500 thì phải báo lỗi, không được vỡ trang.' },
        { chu: '#b .loi', co_chu: '113' },
        { khong_co: '#b li' }
      ] },
    { k: 'thu', id: '52t2', loai: 'react',
      de: 'Tra cứu theo mã đang chọn, bỏ kết quả về muộn. Hàm `traCuuGia(ma)` cho sẵn: mã `K7MX4P` trả lời sau 600 ms, mã khác sau 100 ms. `App` có `<select id="ma">` (`K7MX4P`, `Q2WN8R`, giá trị đầu là `K7MX4P`) và `<p id="kq">`. Mỗi khi mã đổi, hiệu ứng gọi `traCuuGia(ma)`; trong lúc chờ `#kq` hiện `Đang tra…`; có kết quả thì hiện kết quả. Người dân đổi sang `Q2WN8R` ngay lúc `K7MX4P` chưa trả lời: `#kq` cuối cùng phải là kết quả của `Q2WN8R`, **không** bị kết quả chậm của `K7MX4P` đè lên.',
      mau: GIA_52T2 + ma`
        function App() {
          const [ma, setMa] = useState('K7MX4P');
          const [kq, setKq] = useState('');
          useEffect(() => {
            setKq('Đang tra…');
            traCuuGia(ma).then(setKq);              // kết quả nào về sau thì đè lên
          }, [ma]);
          return (
            <div>
              <select id="ma" value={ma} onChange={(e) => setMa(e.target.value)}>
                <option value="K7MX4P">K7MX4P</option>
                <option value="Q2WN8R">Q2WN8R</option>
              </select>
              <p id="kq">{kq}</p>
            </div>
          );
        }
      `,
      giai: GIA_52T2 + ma`
        function App() {
          const [ma, setMa] = useState('K7MX4P');
          const [kq, setKq] = useState('');
          useEffect(() => {
            let con = true;
            setKq('Đang tra…');
            traCuuGia(ma).then((x) => { if (con) setKq(x); });
            return () => { con = false; };          // mã đổi: lần chạy cũ thôi không được đặt kết quả
          }, [ma]);
          return (
            <div>
              <select id="ma" value={ma} onChange={(e) => setMa(e.target.value)}>
                <option value="K7MX4P">K7MX4P</option>
                <option value="Q2WN8R">Q2WN8R</option>
              </select>
              <p id="kq" aria-live="polite">{kq}</p>
            </div>
          );
        }
      `,
      giai_thich: 'Khi `ma` đổi, React gọi hàm dọn dẹp của lần chạy **cũ** (đặt `con = false` của lần đó) rồi mới chạy lần mới. Kết quả chậm của `K7MX4P` về sau đó, thấy `con` của mình là `false`, nên bị bỏ. Mỗi lần chạy hiệu ứng có biến `con` **riêng** nhờ bao đóng ([[30]]). Với hộp thư tố giác, lỗi này không chỉ là sai chữ: người dân thấy trạng thái của **một tin khác**, có thể của người khác.',
      goi_y: ['Đầu hiệu ứng: `let con = true;`', '`traCuuGia(ma).then((x) => { if (con) setKq(x); });`', 'Cuối hiệu ứng: `return () => { con = false; };`'],
      kiem: [
        { chu: '#kq', co_chu: 'Đang tra…' },
        { chon_gt: '#ma', gia_tri: 'Q2WN8R' },
        { doi: 300 },
        { chu: '#kq', co_chu: 'Q2WN8R: Đã tiếp nhận' },
        { doi: 600 },
        { chu: '#kq', co_chu: 'Q2WN8R: Đã tiếp nhận', bao: 'Kết quả chậm của mã cũ không được đè lên kết quả mã mới.' },
        { ma_co: 'return () =>', ten: 'hiệu ứng có hàm dọn dẹp' }
      ] },
    { k: 'may', tieu: 'Thấy trạng thái chờ và lỗi trên trang thật', buoc: [
      'Chạy giao diện dự án (`npm run dev`). Mở DevTools → Network → Throttling chọn **Slow 3G**. Vào trang tra cứu, nhập mã mẫu của chế độ ngoại tuyến (ví dụ trong `src/utils/mockData.ts`, tìm bằng `grep -n "code:" src/utils/mockData.ts | head`). Quan sát chữ “đang chờ”.',
      'Chọn **Offline**, rồi tải lại trang và thử gửi một ý kiến: trang nói gì? Đọc `src/hooks/useMatMang.ts` và tìm nơi dùng nó: `grep -rn "useMatMang()" src`.',
      'Mở `src/services/api.ts`, đọc hàm `hanCho` và chú thích của nó. Tìm những chỗ dùng: `grep -rn "hanCho(" src`.',
      'Trong ứng dụng tập `~/thu-react`, viết một hiệu ứng `setInterval` đếm giây **không** có hàm dọn dẹp, kèm một nút ẩn hiện thành phần đó. Ẩn hiện vài lần rồi xem đồng hồ chạy nhanh dần. Thêm `return () => clearInterval(id)` rồi thử lại.'
    ] }
  ],
  kiem: [
    { id: '52a', hoi: '`useEffect(() => { … }, [])` chạy khi nào?', chon: ['Trước khi vẽ lần đầu', 'Một lần, sau lần vẽ đầu tiên', 'Sau mọi lần vẽ', 'Không bao giờ'], dung: 1, giai: 'Mảng rỗng: không phụ thuộc gì nên không cần chạy lại.' },
    { id: '52b', hoi: 'Hàm mà hiệu ứng trả về (hàm dọn dẹp) được gọi khi nào?', chon: ['Ngay sau khi hiệu ứng chạy', 'Chỉ khi có lỗi', 'Khi thành phần bị gỡ khỏi trang, và trước mỗi lần hiệu ứng chạy lại', 'Khi người dùng bấm F5'], dung: 2, giai: 'Gỡ sự kiện, xoá hẹn giờ, đặt cờ con = false đều làm ở đây.' },
    { id: '52c', hoi: 'Tra cứu theo `[ma]` mà không có cờ `con`. Người dân đổi mã khi mã cũ chưa trả lời. Điều tệ nhất có thể xảy ra?', chon: ['Trang chạy chậm hơn', 'React báo lỗi đỏ', 'Không gì cả', 'Kết quả chậm của mã cũ về sau và đè lên: người dân thấy trạng thái của một tin khác'], dung: 3, giai: 'Tranh chấp thứ tự trả lời. Cờ con bỏ kết quả của lần chạy đã bị dọn.' },
    { id: '52d', hoi: 'Máy chủ trả mã 500. `fetch(url)` làm gì?', chon: ['Trả về một Response có `ok` là false; không ném lỗi, bạn phải tự kiểm', 'Ném lỗi TypeError', 'Treo mãi', 'Tự thử lại'], dung: 0, giai: '`fetch` chỉ ném lỗi khi không nói chuyện được với máy chủ (mất mạng, bị chặn).' },
    { id: '52e', hoi: 'Vì sao nút Gửi của dự án dùng thêm `useRef` (`dangGui`) dù đã có `disabled` theo state?', chon: ['Vì useRef nhanh hơn useState khi vẽ', 'Vì hai lần chạm thật nhanh có thể chạy trước khi React vẽ lại nút đã khoá; ref đổi ngay nên lần thứ hai thấy cờ đã bật', 'Vì disabled không chạy trên điện thoại', 'Vì TypeScript bắt buộc'], dung: 1, giai: 'Gửi hai lần từng làm người dân mất mã tra cứu và PIN của lần gửi đầu.' },
    { id: '52f', hoi: 'Điện thoại bắt wifi nhưng không ra được internet. Không có `hanCho`, `fetch` làm gì?', chon: ['Báo lỗi ngay', 'Tự chuyển sang 4G', 'Có thể chờ rất lâu không báo gì, màn hình kẹt ở trạng thái chờ', 'Trả về dữ liệu cũ'], dung: 2, giai: '`hanCho(ms)` dùng AbortController huỷ yêu cầu sau một thời gian để nhánh lỗi chạy.' },
    { id: '52g', hoi: 'Vì sao `useTracking` đặt `retry: false`?', chon: ['Mã không tồn tại thì hỏi lại cũng vô ích, chỉ tốn lượt giới hạn tra cứu của máy chủ', 'Vì React Query không hỗ trợ retry', 'Để trang chậm hơn', 'Vì máy chủ cấm hỏi lại'], dung: 0, giai: 'Mặc định thư viện thử lại 3 lần; với tra cứu theo mã, lỗi thường không tự hết.' },
    { id: '52h', hoi: 'Trong một hiệu ứng KHÔNG có mảng phụ thuộc, bạn gọi `setTin(await layTin())`. Chuyện gì xảy ra?', chon: ['Chạy đúng một lần', 'Không chạy', 'React tự thêm mảng rỗng', 'Vòng lặp: đặt state → vẽ lại → hiệu ứng chạy lại → gọi máy chủ… không dừng'], dung: 3, giai: 'Gọi API khi mở trang: dùng `[]`, hoặc liệt kê đúng phụ thuộc.' }
  ],
  them: [
    { k: 'thu', id: '52u', loai: 'react', cao: true,
      de: 'Không gửi hai lần. Hàm `guiLenMayChu(noiDung)` cho sẵn, đếm số lần được gọi và trả `{ ma, lan }` sau 300 ms. `App` có nút `#gui` (chữ `Gửi`, đang gửi thì chữ `Đang gửi…` và `disabled`) và nút `#cham-doi` mô phỏng bà con chạm nhanh hai lần: trong **một** lần bấm, gọi hàm gửi **hai lần liền**. Gửi xong hiện `<p id="ket-qua">Mã tra cứu: <ma> (máy chủ nhận <lan> lần)</p>`. Máy chủ chỉ được nhận **đúng một lần** dù chạm đôi. Dùng `useRef` làm cờ đang gửi; gửi xong (kể cả lỗi) thì hạ cờ trong `finally`.',
      mau: GIA_52U + ma`
        function App() {
          const [dangGui, setDangGui] = useState(false);
          const [kq, setKq] = useState(null);

          async function gui() {
            if (dangGui) return;                  // state: lần chạm thứ hai vẫn đọc false
            setDangGui(true);
            const r = await guiLenMayChu('Có người lạ đứng trước cổng');
            setKq(r);
            setDangGui(false);
          }

          return (
            <div>
              <button id="gui" disabled={dangGui} onClick={gui}>{dangGui ? 'Đang gửi…' : 'Gửi'}</button>
              <button id="cham-doi" onClick={() => { gui(); gui(); }}>Chạm đôi</button>
              {kq && <p id="ket-qua">Mã tra cứu: {kq.ma} (máy chủ nhận {kq.lan} lần)</p>}
            </div>
          );
        }
      `,
      giai: GIA_52U + ma`
        function App() {
          const dangGuiRef = useRef(false);
          const [dangGui, setDangGui] = useState(false);
          const [kq, setKq] = useState<{ ma: string; lan: number } | null>(null);

          async function gui() {
            if (dangGuiRef.current) return;       // ref đổi ngay, không chờ vẽ lại
            dangGuiRef.current = true;
            setDangGui(true);
            try {
              const r = await guiLenMayChu('Có người lạ đứng trước cổng');
              setKq(r);
            } finally {
              dangGuiRef.current = false;
              setDangGui(false);
            }
          }

          return (
            <div>
              <button type="button" id="gui" disabled={dangGui} onClick={gui}>{dangGui ? 'Đang gửi…' : 'Gửi'}</button>
              <button type="button" id="cham-doi" onClick={() => { gui(); gui(); }}>Chạm đôi</button>
              {kq && <p id="ket-qua">Mã tra cứu: {kq.ma} (máy chủ nhận {kq.lan} lần)</p>}
            </div>
          );
        }
      `,
      giai_thich: 'Hai lời gọi `gui()` trong cùng một lần bấm chạy trước khi React kịp vẽ lại, nên cả hai đều đọc `dangGui` (state) là `false`: máy chủ nhận hai tin. `dangGuiRef.current` đổi **ngay** trong lời gọi thứ nhất, lời gọi thứ hai thấy `true` và dừng. State `dangGui` vẫn cần, nhưng để **vẽ** (chữ “Đang gửi…”, nút khoá); ref để **chặn**. `finally` hạ cờ cả khi gửi hỏng, không thì nút khoá vĩnh viễn và người dân không gửi lại được nữa.',
      goi_y: ['`const dangGuiRef = useRef(false);` và kiểm `if (dangGuiRef.current) return;` ở dòng đầu hàm gửi.', 'Bật cờ ngay: `dangGuiRef.current = true;` trước mọi `await`.', '`try { … } finally { dangGuiRef.current = false; setDangGui(false); }`'],
      kiem: [
        { chu: '#gui', co_chu: 'Gửi' },
        { bam: '#cham-doi' },
        { thuoc_tinh: '#gui', ten_tt: 'disabled' },
        { chu: '#gui', co_chu: 'Đang gửi…' },
        { doi: 700 },
        { chu: '#ket-qua', co_chu: 'Mã tra cứu: K7MX4P (máy chủ nhận 1 lần)', bao: 'Chạm đôi mà máy chủ nhận hai lần: cờ phải đổi ngay, dùng useRef.' },
        { khong_co: '#gui[disabled]', bao: 'Gửi xong phải mở lại nút.' },
        { ma_co: 'useRef', ten: 'dùng useRef làm cờ' },
        { ma_co: 'finally', ten: 'hạ cờ trong finally' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'react.dev: Synchronizing with Effects', url: 'https://react.dev/learn/synchronizing-with-effects', loai: 'doc' },
      { ten: 'react.dev: You Might Not Need an Effect', url: 'https://react.dev/learn/you-might-not-need-an-effect', loai: 'doc' },
      { ten: 'react.dev: useEffect (mục Fetching data, cờ ignore)', url: 'https://react.dev/reference/react/useEffect', loai: 'doc' },
      { ten: 'MDN: AbortController', url: 'https://developer.mozilla.org/en-US/docs/Web/API/AbortController', loai: 'doc' },
      { ten: 'Chrome DevTools: giả lập mạng chậm (Throttling)', url: 'https://developer.chrome.com/docs/devtools/network', loai: 'doc' }
    ] }
  ]
};
