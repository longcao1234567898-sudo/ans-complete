'use strict';
const { ma } = require('../../cong-cu');

/* Phần có sẵn của bài 54t: ô xác minh giả và máy chủ giả. Chép nguyên vào cả mau lẫn giai. */
const CO_SAN_T = ma`
  /* ---- Có sẵn: đừng sửa ---- */
  // Ô xác minh giả: gõ mã rồi bấm "Xong". Mỗi ô chỉ dùng được MỘT lần, như Turnstile.
  function OGia({ onToken }) {
    const [ma, setMa] = useState('');
    const [daDung, setDaDung] = useState(false);
    return (
      <div className="o-gia">
        <input id="ma-o" aria-label="Mã xác minh" value={ma} disabled={daDung} onChange={(e) => setMa(e.target.value)} />
        <button type="button" id="xong" disabled={daDung} onClick={() => { if (!ma) return; setDaDung(true); onToken(ma); }}>Xong</button>
        {daDung && <span id="da-dung">Mã này đã dùng</span>}
      </div>
    );
  }
  // Máy chủ giả: mã "tot" đổi được vé, mã khác bị từ chối.
  async function layVeMoi(token) {
    await new Promise((r) => setTimeout(r, 5));
    if (token !== 'tot') throw new Error('Xác minh không thành công.');
  }
  const NHOM = ['to-giac', 'phan-anh', 'gop-y', 'khac'];
  /* ---- Hết phần có sẵn ---- */
`;

/* Phần có sẵn của bài 54u */
const CO_SAN_U = ma`
  /* ---- Có sẵn: đừng sửa ---- */
  function OGia({ onToken }) {
    const [ma, setMa] = useState('');
    const [daDung, setDaDung] = useState(false);
    return (
      <div className="o-gia">
        <input id="ma-o" aria-label="Mã xác minh" value={ma} disabled={daDung} onChange={(e) => setMa(e.target.value)} />
        <button type="button" id="xong" disabled={daDung} onClick={() => { if (!ma) return; setDaDung(true); onToken(ma); }}>Xong</button>
        {daDung && <span id="da-dung">Mã này đã dùng</span>}
      </div>
    );
  }
  // Máy chủ giả.
  //  "tot":  cấp vé thật.
  //  "ket":  nhận mã, nhưng vé cấp ra vẫn bị coi là hết hạn (ví dụ đồng hồ máy chủ lệch).
  //  "cham": cấp vé thật, nhưng trả lời chậm (200 ms).
  // Để thử được nhiều lượt trong một bài, mỗi vé ở máy giả chỉ dùng cho MỘT lần gửi.
  const mayChu = { coVe: false, daNhan: 0 };
  const MA_TRA_CUU = ['K7MX4P', 'Q2WN8R', 'H5TZ3D'];
  async function layVeMoi(token) {
    await new Promise((r) => setTimeout(r, token === 'cham' ? 200 : 5));
    if (!['tot', 'ket', 'cham'].includes(token)) throw new Error('Xác minh không thành công.');
    mayChu.coVe = token !== 'ket';
  }
  async function guiTin(noiDung) {
    await new Promise((r) => setTimeout(r, 5));
    if (!mayChu.coVe) throw Object.assign(new Error('Phiên xác minh đã hết hạn.'), { code: 'CAN_XAC_MINH' });
    mayChu.coVe = false;
    return { ma: MA_TRA_CUU[mayChu.daNhan++] };
  }
  /* ---- Hết phần có sẵn ---- */
`;

module.exports = {
  n: 54,
  muc_tieu: [
    'Đọc một ADR (bản ghi quyết định kiến trúc): bối cảnh, quyết định, đánh đổi; biết vì sao ô “không phải người máy” được dời từ cửa web vào bước chọn nhóm',
    'Hiểu luồng **vé**: giao diện lấy mã Turnstile, đổi lấy vé ở máy chủ, cất ở `sessionStorage`, gửi kèm; máy chủ mới là nơi kiểm vé',
    'Dùng bốn kỹ thuật React đọc được trong `OXacMinhNguoiMay.tsx`, `CongVao.tsx`, `Turnstile.tsx`: trả sớm theo nhánh, đổi `key` để dựng lại thành phần, bọc trang bằng `children`, nghe sự kiện của cửa sổ có dọn dẹp',
    'Xử lý “vé hết hạn lúc bấm gửi”: xác minh lại một lần rồi tự gửi tiếp, **không** lặp vô tận, và luôn còn đường gọi 113'
  ],
  hoc: [
    { k: 'p', t: 'Hôm nay đọc một quyết định thật của dự án: ô Cloudflare Turnstile (“tôi không phải người máy”) nên đặt ở đâu. Trước đây ai mở web cũng gặp ngay màn hình xác minh chặn cả trang. Phiên P90, người vận hành yêu cầu dời nó vào **bước chọn 1 trong 4 nhóm** của trang gửi ý kiến. Quyết định đó được ghi thành ADR-007, và đọc nó trước khi đọc mã sẽ giúp bạn hiểu mã nhanh hơn nhiều.' },

    { k: 'h', t: 'Đọc ADR trước khi đọc mã' },
    { k: 'ma', ngon: 'text', t: ma`
      docs/adr/007-o-chong-may-tu-dong-o-buoc-chon-nhom.md (trích)

      Trạng thái: Đã chấp nhận — thay mục 5 của ADR-003 (vị trí ô xác minh)

      Bối cảnh
        Màn hình chặn cả trang không phải một lớp bảo vệ (CLAUDE.md luật 2): máy tự động
        gọi thẳng API, không mở trang. Lớp chặn thật là máy chủ đòi vé ở ba chỗ: gửi ý kiến,
        gửi mã xác minh số, đăng nhập.

      Quyết định
        1. Máy chủ không đổi. Vẫn đòi vé ở ba chỗ trên.
        2. Người dân: ô Turnstile nằm ở bước 3 — chọn nhóm. Nút "Tiếp tục" mở khi đã chọn
           nhóm VÀ đã có vé. Các trang khác không còn bị chặn.
        3. Vé hết hạn lúc bấm gửi: máy chủ trả CAN_XAC_MINH. Trang hiện ô "Xác minh lại một
           lần" ngay trên đơn; xác minh xong thì đơn tự gửi tiếp, không phải điền lại.
        4. Cán bộ: trang đăng nhập giữ màn hình xác minh riêng (common/CongVao.tsx).

      Đánh đổi đã chấp nhận
        - Bot đọc được các trang công khai mà không vướng Turnstile. Các trang đó vốn công khai…
        - Người không qua được Turnstile (máy cũ, mạng chặn Cloudflare) bị kẹt ở bước 3…
          ô xác minh luôn hiện số 113 và số trực ban.
    ` },
    { k: 'ds', t: [
      '**ADR** (Architecture Decision Record) là một tệp ngắn trả lời ba câu: *tình hình lúc đó ra sao* (bối cảnh), *chọn gì* (quyết định), *chấp nhận mất gì* (đánh đổi). Dự án để chúng trong `docs/adr/`, đánh số tăng dần: `ls docs/adr/`.',
      'ADR không bị xoá khi quyết định đổi. ADR-007 ghi “thay mục 5 của ADR-003”: người đọc ADR-003 sau này biết mục đó đã hết hiệu lực, và biết vì sao.',
      'Phần đáng đọc nhất là **đánh đổi**. Nó nói thẳng cái mất: bot đọc được trang công khai; người không qua được Turnstile bị kẹt ở bước 3. Một quyết định không ghi cái mất thường là quyết định chưa nghĩ kỹ.',
      'Câu quan trọng nhất về bảo mật nằm ở bối cảnh: màn hình chặn cả web **chưa bao giờ** là lớp bảo vệ. Bot không mở trang, bot gọi thẳng `POST /api/…`. Dời màn hình đi không làm hệ thống yếu hơn, vì chỗ chặn thật (máy chủ đòi vé) giữ nguyên.'
    ] },
    { k: 'luat', t: '“Kiểm ở backend, luôn luôn.” Ô xác minh ở giao diện chỉ là **nơi lấy vé**. Máy chủ đòi vé ở từng yêu cầu gửi tin, gửi mã, đăng nhập; không có vé hợp lệ thì từ chối, dù trang có hiện gì đi nữa.' },

    { k: 'h', t: 'Luồng vé: lấy ở giao diện, kiểm ở máy chủ' },
    { k: 'so', t: [
      'Trình duyệt tải kịch bản Turnstile từ `challenges.cloudflare.com` và vẽ ô xác minh. Người dân tích ô.',
      'Cloudflare trả cho trang một **mã** (token). Mã này dùng được **một lần**.',
      'Trang gửi mã lên máy chủ dự án: `POST /api/cong-vao/xac-minh` với thân `{ captchaToken }` (`src/services/congVaoService.ts`).',
      'Máy chủ hỏi lại Cloudflare bằng **khoá bí mật** của mình xem mã có thật không. Thật thì cấp một **vé** có hạn (một JWT, học ở [[63]] và [[79]]) và trả `{ ve, hetHanGio }`.',
      'Trang cất vé vào `sessionStorage` và gửi kèm mỗi lần gửi tin, đăng nhập. Máy chủ kiểm vé ở từng yêu cầu.'
    ] },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/utils/veVaoCua.ts (rút gọn)
      /* Cất ở sessionStorage: đóng trình duyệt là mất — máy dùng chung (tiệm net,
         máy kiosk) thì người sau phải tự xác minh lại. Hạn ghi kèm chỉ để giao diện
         biết lúc nào cần hiện lại màn hình xác minh; máy chủ mới là nơi kiểm hạn thật. */
      const KHOA = 'htans_ve_vao_cua';
      export const SU_KIEN_CAN_XAC_MINH = 'htans-can-xac-minh';

      export function layVe(): string {
        try {
          const tho = sessionStorage.getItem(KHOA);
          if (!tho) return '';
          const { ve, hetHan } = JSON.parse(tho) as { ve: string; hetHan: number };
          return typeof ve === 'string' && hetHan > Date.now() ? ve : '';
        } catch {
          return '';
        }
      }

      export function luuVe(ve: string, soGio: number) {
        try {
          /* Trừ 5 phút để không gửi một vé sắp hết hạn giữa chừng */
          sessionStorage.setItem(KHOA, JSON.stringify({ ve, hetHan: Date.now() + soGio * 3_600_000 - 300_000 }));
        } catch { /* trình duyệt chặn bộ nhớ: lần sau xác minh lại */ }
      }

      /** Máy chủ trả CAN_XAC_MINH -> bỏ vé, báo màn hình cổng vào hiện lại */
      export function veHetHan() {
        try { sessionStorage.removeItem(KHOA); } catch { /* bỏ qua */ }
        window.dispatchEvent(new Event(SU_KIEN_CAN_XAC_MINH));
      }
    ` },
    { k: 'ds', t: [
      '`sessionStorage` giống `localStorage` ([[41]]) nhưng **mất khi đóng thẻ hoặc trình duyệt**. Với máy dùng chung ở tiệm net, người sau không thừa hưởng vé của người trước.',
      'Mọi chỗ chạm bộ nhớ đều bọc `try/catch`. Trình duyệt có thể chặn bộ nhớ (chế độ riêng tư của vài trình duyệt cũ), chuỗi cất có thể hỏng. Hỏng thì trả `\'\'`, nghĩa là “chưa có vé”, nghĩa là người dân xác minh lại. Lỗi đẩy về phía **an toàn hơn**, không phải về phía “cứ coi như có vé”.',
      'Hạn cất ở máy bị **trừ 5 phút**: vé còn 2 phút thì giao diện coi như hết, để không gửi một vé sẽ hết hạn đúng lúc máy chủ đang xử lý.',
      'Hạn ở máy chỉ để giao diện biết khi nào hiện lại ô. Người dùng sửa được `sessionStorage` trên máy mình; sửa hạn thành năm 2099 cũng chẳng được gì, vì máy chủ tự kiểm hạn trong vé.',
      'Thời hạn vé do máy chủ quyết. Đừng nhớ con số, hãy tìm: `grep -n "HAN_VE" server/src/lib/cong-vao.js` (lúc viết bài là `\'6h\'`, khớp với ADR).'
    ] },
    { k: 'canh', t: 'Turnstile có **hai khoá đi thành cặp**. *Site key* nằm ở trình duyệt (`VITE_TURNSTILE_SITE_KEY`): nó **sinh ra để công khai**, ai xem trang cũng thấy, nên để trong biến `VITE_*` là đúng. *Secret key* nằm ở máy chủ (`TURNSTILE_SECRET_KEY`), không bao giờ vào bundle. Đây chính là luật “Không đặt secret vào biến `VITE_*`.” áp vào thực tế: phân biệt được khoá nào là bí mật. Chú thích trong `Turnstile.tsx` còn ghi một lỗi đã gặp: hai khoá lệch tài khoản Cloudflare thì người dân tích thấy xanh nhưng máy chủ luôn báo sai, không ai gửi được ý kiến.' },

    { k: 'h', t: 'Một thành phần, bốn nhánh' },
    { k: 'ma', ngon: 'tsx', t: ma`
      // src/components/FeedbackForm/OXacMinhNguoiMay.tsx (rút gọn)
      export default function OXacMinhNguoiMay({ coVe, onCoVe }: { coVe: boolean; onCoVe: () => void }) {
        const dv = useDonVi();                      // số 113, số trực ban của đơn vị
        const [dangGui, setDangGui] = useState(false);
        const [loi, setLoi] = useState('');
        const [khoaO, setKhoaO] = useState(0);
        const matMang = useMatMang();

        if (!canVeVaoCua) return null;              // 1. không có máy chủ / chưa cấu hình: không cần vé
        if (coVe) return <p>✓ Đã xác minh</p>;      // 2. đã có vé còn hạn
        if (matMang) return <p>Mất mạng…</p>;       // 3. cho đi tiếp, máy chủ vẫn đòi vé lúc nhận

        async function nhanToken(token: string) {
          if (!token) return;
          setDangGui(true);
          setLoi('');
          try {
            await layVeMoi(token);
            onCoVe();
          } catch (e) {
            setLoi((e as Error).message || t('xnm.khongQua'));
            setKhoaO((k) => k + 1);   // mã Turnstile chỉ dùng được một lần: dựng ô mới
          } finally {
            setDangGui(false);
          }
        }

        return (                                     // 4. hiện ô xác minh
          <div>
            <Turnstile key={khoaO} onToken={nhanToken} />
            {dangGui && <p>Đang xác minh…</p>}
            {loi && <p role="alert">{loi}</p>}
            <p>Gấp: <a href={\`tel:\${dv.emergency}\`}>{dv.emergency}</a>
               · Trực ban: <a href={\`tel:\${dv.hotline.replace(/[^0-9+]/g, '')}\`}>{dv.hotline}</a></p>
          </div>
        );
      }
    ` },
    { k: 'ds', t: [
      '**Trả sớm theo nhánh**: mỗi `if (…) return …` loại một trường hợp, phần còn lại chỉ lo trường hợp chính. Đọc từ trên xuống là thấy đủ bốn tình huống.',
      'Để ý: mọi `useState`, `useDonVi()`, `useMatMang()` đều nằm **trên** dòng `return null` đầu tiên. Luật hook ([[53]]): số hook gọi ở mỗi lần vẽ phải như nhau. Đặt `useState` dưới một `if … return` thì lần vẽ này gọi 3 hook, lần sau gọi 5, React báo lỗi.',
      'Nhánh 3 (mất mạng) cho người dân đi tiếp mà chưa có vé. Nghe như nới lỏng, nhưng không: tin sẽ nằm trong hàng chờ trên máy ([[43]]), và khi có mạng, máy chủ vẫn đòi vé lúc nhận. Giao diện chỉ không bắt người dân đứng chờ một ô không thể tải được.',
      'Ba trạng thái quen thuộc ([[52]]): đang chờ (`dangGui`), lỗi (`loi`, có `role="alert"` để trình đọc màn hình đọc lên), xong (gọi `onCoVe` để thành phần cha biết).'
    ] },

    { k: 'h', t: 'Đổi key để dựng lại thành phần' },
    { k: 'p', t: 'Mã Turnstile chỉ dùng được một lần. Máy chủ từ chối mã đó thì ô cũ thành vô dụng: nó đã “tích xanh” rồi, không cho tích lại. Cách của dự án là `<Turnstile key={khoaO} … />` và tăng `khoaO` mỗi khi thất bại.' },
    { k: 'ds', t: [
      '`key` không chỉ dùng cho danh sách ([[50]]). Với một thành phần đơn lẻ, **đổi key nghĩa là “đây là một thành phần khác”**: React gỡ cái cũ (chạy hàm dọn dẹp, bỏ toàn bộ state bên trong) và dựng cái mới từ đầu.',
      'Cha không cần biết bên trong `Turnstile` có những state gì để “đặt lại” chúng. Đổi một con số là đủ.',
      '`CongVao.tsx` dùng đúng mẹo này ở hai chỗ: khi xác minh thất bại, và khi máy chủ báo vé hết hạn giữa chừng (`setKhoaO((k) => k + 1)` trong hàm nghe sự kiện).'
    ] },

    { k: 'h', t: 'Nghe sự kiện của cả cửa sổ' },
    { k: 'ma', ngon: 'ts', t: ma`
      // cũng trong OXacMinhNguoiMay.tsx
      /** Đã có vé còn hạn chưa (hoặc không cần vé). Máy chủ báo vé hết hạn thì tự về false */
      export function useCoVe() {
        const [coVe, setCoVe] = useState(() => !canVeVaoCua || Boolean(layVe()));
        useEffect(() => {
          if (!canVeVaoCua) return undefined;
          const nghe = () => setCoVe(false);
          window.addEventListener(SU_KIEN_CAN_XAC_MINH, nghe);
          return () => window.removeEventListener(SU_KIEN_CAN_XAC_MINH, nghe);
        }, []);
        return { coVe, daCoVe: () => setCoVe(true) };
      }
    ` },
    { k: 'ds', t: [
      'Chỗ phát hiện vé hết hạn là lớp gọi API, không phải một thành phần React; nó không có `setCoVe` trong tay. Nó gọi `veHetHan()`, hàm này phát một **sự kiện tự đặt tên** trên `window`. Thành phần nào quan tâm thì nghe. Hai bên không cần biết nhau.',
      'Khởi tạo lười `useState(() => …)` ([[49]]): đọc `sessionStorage` một lần lúc đầu, không đọc lại ở mỗi lần vẽ.',
      'Hàm dọn dẹp gỡ **đúng hàm** đã gắn (cùng biến `nghe`). Quên gỡ thì mỗi lần thành phần xuất hiện lại gắn thêm một hàm nghe, và hàm cũ vẫn gọi `setCoVe` của một thành phần đã biến mất.',
      'Hook này được dùng ở hai nơi: bước chọn nhóm (`CategorySelect.tsx`) và hàng chờ gửi ngầm (`HangChoGuiNgam.tsx`). Kiểm: `grep -rn "useCoVe" src`.'
    ] },

    { k: 'h', t: 'Bọc một trang bằng children' },
    { k: 'ma', ngon: 'tsx', t: ma`
      // src/App.tsx
      <Route path="/dang-nhap" element={<CongVao><AdminLoginPage /></CongVao>} />

      // src/components/common/CongVao.tsx (rút gọn)
      export default function CongVao({ children }: { children: ReactNode }) {
        const canCong = hasBackend && captchaEnabled;
        const [coVe, setCoVe] = useState(() => !canCong || Boolean(layVe()));
        // … nhanToken, hàm nghe sự kiện như trên …
        if (coVe) return <>{children}</>;
        return (
          <div>
            <h1>Xác minh trước khi đăng nhập</h1>
            <Turnstile key={khoaO} onToken={nhanToken} />
            <p>Không qua được bước này mà có việc gấp? Gọi ngay 113 · Trực ban …</p>
          </div>
        );
      }
    ` },
    { k: 'ds', t: [
      'Thứ nằm giữa `<CongVao>` và `</CongVao>` đến tay thành phần qua prop `children`. `CongVao` quyết định vẽ nó hay vẽ màn hình xác minh. Cùng dạng với lớp canh `CanTrang` ở [[53]].',
      'Sau ADR-007, `CongVao` chỉ bọc trang đăng nhập cán bộ. Ở đó nó chặn **giao diện** dò mật khẩu bằng tay; còn bot dò mật khẩu thì bị máy chủ chặn vì `routes/auth.js` đòi vé.',
      'Thiếu máy chủ hoặc thiếu site key (chế độ chạy một mình) thì `canCong` là `false`, màn hình không chặn gì. Ở giao diện, như vậy không trái luật “Fail-safe, không fail-open.”, vì giao diện không phải lớp bảo vệ. Câu hỏi đúng là: máy chủ thiếu khoá Turnstile thì làm gì? Ngày [[65]] và [[79]] đọc câu trả lời trong mã máy chủ.'
    ] },

    { k: 'h', t: 'Nạp kịch bản bên thứ ba, giữ hàm mới nhất trong ref' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/components/common/Turnstile.tsx (rút gọn)
      /* GIỮ onToken TRONG REF — CHỐNG VÒNG LẶP DỰNG LẠI
         cha vẽ lại -> onToken mới -> dungLen mới -> useEffect chạy lại
         -> dựng lại ô CAPTCHA -> gọi onToken -> cha vẽ lại -> ...  Vòng lặp vô tận. */
      const onTokenRef = useRef(onToken);
      useEffect(() => { onTokenRef.current = onToken; }, [onToken]);

      useEffect(() => {
        if (!captchaEnabled) return;
        if (window.turnstile) { dungLen(); return; }
        const sc = document.createElement('script');
        sc.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        sc.async = true;
        sc.onload = dungLen;
        /* Tải kịch bản thất bại thường do CSP chặn hoặc mạng bị chặn Cloudflare */
        sc.onerror = () => { setLoi('Không tải được ô xác minh từ Cloudflare. Kiểm tra kết nối mạng.'); };
        document.head.appendChild(sc);
        return () => { /* DỌN Ô KHI RỜI TRANG: turnstile.remove(widgetId) */ };
      }, [dungLen]);
    ` },
    { k: 'ds', t: [
      'Cha truyền `onToken` bằng một hàm viết thẳng trong JSX, nên mỗi lần cha vẽ lại là một **hàm mới**. Nếu hiệu ứng dựng ô phụ thuộc vào `onToken`, mỗi lần cha vẽ lại ô bị dựng lại, ô dựng lại gọi `onToken`, cha lại vẽ lại… Chú thích ghi biểu hiện thật: ô xác minh xoay rồi ẩn hiện liên tục.',
      'Cách gỡ: cất hàm vào `useRef`. Hiệu ứng dựng ô không phụ thuộc gì nên chạy một lần; lúc cần gọi thì gọi `onTokenRef.current(token)`, luôn là hàm mới nhất.',
      'Kịch bản bên thứ ba được nạp bằng tay (`createElement(\'script\')`) và chỉ nạp khi ô xuất hiện. Tải hỏng thì có `onerror`; tải quá lâu thì sau 15 giây báo lỗi, không để người dân chờ vô tận.',
      'Trang được phép tải kịch bản từ `challenges.cloudflare.com` vì tiêu đề CSP liệt kê tên miền đó. Kiểm: `grep -n "challenges.cloudflare.com" public/_headers`. Allow-list ở tiêu đề CSP học tiếp ở [[59]].'
    ] },

    { k: 'h', t: 'Luôn còn đường gọi 113' },
    { k: 'p', t: 'Cả `OXacMinhNguoiMay` lẫn `CongVao` đều có dòng số 113 và số trực ban, hiện **cùng lúc** với ô xác minh. Lý do ghi ngay đầu tệp: người không qua được bước này (máy cũ, mạng chặn Cloudflare) vẫn phải có đường báo tin. Một lớp chống bot không được phép cắt mất đường khẩn cấp của người thật.' },
    { k: 'ds', t: [
      '`<a href="tel:113">` trên điện thoại mở thẳng trình gọi số.',
      'Số trực ban hiển thị có khoảng trắng cho dễ đọc (`0938 271 645`), nhưng trong `href` thì bỏ hết ký tự không phải số và dấu `+`: `hotline.replace(/[^0-9+]/g, \'\')`. Một số máy không quay được số có khoảng trắng.',
      'Số trực ban không viết cứng trong mã: lãnh đạo đặt trên trang cán bộ, giao diện đọc qua `useDonVi()`.'
    ] },

    { k: 'h', t: 'Vé hết hạn lúc bấm gửi' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/components/FeedbackForm/CategorySelect.tsx
      <Button onClick={onNext} disabled={!value || (!coVe && !matMang)}>Tiếp tục</Button>

      // src/pages/SendFeedbackPage.tsx (rút gọn)
      /* Trọng tài P90: từ lúc tích ô tới lúc đơn đã gửi đi, ô GIỮ NGUYÊN và nút Gửi bị
         khoá — trước đây ô đóng ngay, bấm Gửi tay trong lúc chờ là hai lần gửi (lần
         sau bị chặn trùng, lần trước mất mã tra cứu + PIN). Đóng ô hay rời trang trong
         lúc chờ thì KHÔNG tự gửi nữa. */
      onError: (err) => {
        /* Chỉ mở ô xác minh khi lần gửi này CHƯA kèm mã. Đã kèm mã mà vẫn bị đòi
           thì báo lỗi — mở lại là tự lặp gửi mãi */
        const code = err?.code;
        if (code === 'CAN_XAC_MINH' && !daLayVeMoi) { setCanVeMoi(true); return; }
        toast.error(err.message, { duration: 10_000 });   // câu có số 113 phải đọc kịp
      }
    ` },
    { k: 'ds', t: [
      'Nút “Tiếp tục” mở khi **đã chọn nhóm** và **(có vé hoặc đang mất mạng)**. Đọc biểu thức `disabled` từ trong ra: `!coVe && !matMang` là “không có vé mà cũng không mất mạng”.',
      'Vé có thể còn hạn lúc chọn nhóm nhưng hết hạn khi người dân viết xong một tin dài. Máy chủ trả mã `CAN_XAC_MINH` ([[40]]). Trang không vứt đơn đi mà mở ô “Xác minh lại” ngay trên đơn; xong thì tự gửi tiếp với nội dung cũ.',
      '**Cờ `daLayVeMoi`** chặn vòng lặp: lần gửi này đã đi kèm vé mới mà máy chủ vẫn đòi, thì có gì đó sai mà xác minh thêm không chữa được (đồng hồ lệch, cấu hình hỏng). Mở lại ô thì người dân xác minh, gửi, bị đòi, xác minh, gửi… mãi mãi. Báo lỗi kèm số 113 là lối thoát.',
      '**Trọng tài P90** ghi một lỗi thật: ô đóng ngay khi tích, người dân bấm Gửi tay trong lúc trang đang tự gửi, thành ra hai lần gửi. Lần sau bị chặn trùng, lần trước mất mã tra cứu và PIN. Cách sửa: ô giữ nguyên và nút Gửi khoá cho tới khi đơn đã đi; người dân **đóng ô** trong lúc chờ thì coi như đổi ý, không tự gửi nữa.'
    ] },
    { k: 'meo', t: 'ADR-007 còn ghi một đánh đổi về quyền riêng tư: kịch bản Turnstile giờ chỉ tải cho người đang soạn tin, nên Cloudflare phân biệt được “người sắp gửi tin” với “người chỉ đọc”. ADR ghi rằng Cloudflare không nằm trong mô hình đe doạ và tiêu đề `Referrer-Policy` không lộ đường dẫn trang, rồi viết “Ghi lại để người sau biết.” Viết ra cả những điều mình đã cân nhắc và chấp nhận là thói quen tốt.' },
    { k: 'du-an', t: 'Tìm ba chỗ máy chủ đòi vé mà ADR nhắc tới: `grep -rln "cong-vao" server/src/routes`. Mở từng tệp, tìm dòng gọi hàm kiểm vé (chỉ đọc). Sau đó đọc `src/components/common/HangChoGuiNgam.tsx` chỗ dùng `useCoVe()`: hàng chờ gửi ngầm làm gì khi có mạng trở lại mà chưa có vé?' }
  ],
  lam: [
    { k: 'thu', id: '54t', loai: 'react',
      de: 'Làm bước chọn nhóm có ô xác minh, dùng ô giả `OGia` và máy chủ giả `layVeMoi` có sẵn (giữ nguyên phần có sẵn). Trong `App`: bốn nút `button.nhom` với `data-id` lấy từ `NHOM`; khi **chưa có vé** thì hiện `<OGia>` và dòng có hai liên kết `<a href="tel:113">` và `<a href="tel:0938271645">0938 271 645</a>` (số hiển thị có khoảng trắng, `href` chỉ còn chữ số); xác minh thất bại thì hiện `<p id="loi" role="alert">` và **dựng ô mới** (mã chỉ dùng được một lần); xác minh lại thành công thì lỗi cũ mất và thay ô bằng `<p id="da-xong">Đã xác minh</p>`. Nút `#tiep` chỉ mở khi đã chọn nhóm **và** đã có vé.',
      mau: CO_SAN_T + '\n' + ma`
        function App() {
          const [nhom, setNhom] = useState('');
          const [coVe, setCoVe] = useState(false);
          const [loi, setLoi] = useState('');
          async function nhanToken(t) {
            try { await layVeMoi(t); setCoVe(true); } catch (e) { setLoi(e.message); }
          }
          return (
            <div>
              {NHOM.map((n) => <button type="button" key={n} className="nhom" data-id={n} onClick={() => setNhom(n)}>{n}</button>)}
              {coVe ? <p id="da-xong">Đã xác minh</p> : <OGia onToken={nhanToken} />}
              {loi && <p id="loi">{loi}</p>}
              <button type="button" id="tiep" disabled={!nhom}>Tiếp tục</button>
            </div>
          );
        }
      `,
      giai: CO_SAN_T + '\n' + ma`
        const TRUC_BAN = '0938 271 645';

        function App() {
          const [nhom, setNhom] = useState('');
          const [coVe, setCoVe] = useState(false);
          const [dangGui, setDangGui] = useState(false);
          const [loi, setLoi] = useState('');
          const [khoaO, setKhoaO] = useState(0);

          async function nhanToken(token) {
            if (!token) return;
            setDangGui(true);
            setLoi('');
            try {
              await layVeMoi(token);
              setCoVe(true);
            } catch (e) {
              setLoi(e.message || 'Xác minh không thành công.');
              setKhoaO((k) => k + 1);   // mã chỉ dùng được một lần: dựng ô mới
            } finally {
              setDangGui(false);
            }
          }

          return (
            <div>
              {NHOM.map((n) => (
                <button type="button" key={n} className="nhom" data-id={n} aria-pressed={nhom === n} onClick={() => setNhom(n)}>{n}</button>
              ))}
              {coVe ? (
                <p id="da-xong">Đã xác minh</p>
              ) : (
                <div>
                  <OGia key={khoaO} onToken={nhanToken} />
                  {dangGui && <p>Đang xác minh…</p>}
                  {loi && <p id="loi" role="alert">{loi}</p>}
                  <p>
                    Gấp: <a href="tel:113">113</a> · Trực ban:{' '}
                    <a href={'tel:' + TRUC_BAN.replace(/[^0-9+]/g, '')}>{TRUC_BAN}</a>
                  </p>
                </div>
              )}
              <button type="button" id="tiep" disabled={!nhom || !coVe}>Tiếp tục</button>
            </div>
          );
        }
      `,
      giai_thich: 'Ô giả, như Turnstile, khoá lại sau một lần dùng. Không đổi `key` thì sau lần thất bại đầu tiên người dân bị kẹt với một ô đã dùng: không gõ được, không bấm được. Tăng `khoaO` làm React gỡ ô cũ và dựng ô mới, state bên trong về ban đầu. Nút Tiếp tục kiểm cả hai điều kiện; bản mẫu chỉ kiểm nhóm, và cũng không có số 113 cho người không qua được bước này. Nhớ: dù giao diện làm đúng hết, máy chủ vẫn phải đòi vé.',
      goi_y: ['Thêm state `khoaO` (số), viết `<OGia key={khoaO} onToken={nhanToken} />`, và trong `catch` gọi `setKhoaO((k) => k + 1)`.', 'Đầu `nhanToken` gọi `setLoi(\'\')` để lần thử lại xoá lỗi cũ.', '`disabled={!nhom || !coVe}`; số trong `href`: `\'tel:\' + so.replace(/[^0-9+]/g, \'\')`.'],
      kiem: [
        { co: 'a[href="tel:113"]', bao: 'Ô xác minh luôn kèm số 113.' },
        { co: 'a[href="tel:0938271645"]', bao: 'Số trực ban trong href chỉ còn chữ số.' },
        { co: '#tiep:disabled' },
        { bam: '.nhom[data-id="to-giac"]' },
        { co: '#tiep:disabled', bao: 'Đã chọn nhóm nhưng chưa có vé: nút Tiếp tục vẫn khoá.' },
        { nhap: '#ma-o', gia_tri: 'sai' },
        { bam: '#xong' },
        { doi: 40 },
        { chu: '#loi', co_chu: 'không thành công' },
        { thuoc_tinh: '#loi', ten_tt: 'role', la: 'alert' },
        { khong_co: '#da-dung', bao: 'Mã đã dùng thì phải dựng ô mới (đổi key).' },
        { nhap: '#ma-o', gia_tri: 'tot' },
        { bam: '#xong' },
        { doi: 40 },
        { co: '#da-xong' },
        { khong_co: '#loi', bao: 'Xác minh lại thành công thì lỗi cũ phải mất.' },
        { co: '#tiep:enabled', bao: 'Đã chọn nhóm và có vé: nút Tiếp tục mở.' },
        { ma_co: 'key={', ten: 'dựng lại ô bằng key' }
      ] },
    { k: 'thu', id: '54t2', loai: 'ts',
      de: 'Viết hai hàm thuần (không chạm `sessionStorage`, nhận thời điểm qua tham số để dễ thử), theo `src/utils/veVaoCua.ts`. `taoBanGhi(ve, soGio, bayGio)` trả chuỗi JSON `{"ve":…,"hetHan":…}` với `hetHan = bayGio + soGio giờ − 5 phút` (tính bằng mili giây). `docVe(tho, bayGio)` trả vé nếu `tho` là JSON đọc được, `ve` là chuỗi và `hetHan` **lớn hơn hẳn** `bayGio`; mọi trường hợp khác (kể cả `null`, chuỗi hỏng, `\'null\'`) trả `\'\'` và **không ném lỗi**.',
      mau: ma`
        function taoBanGhi(ve, soGio, bayGio) {
          return JSON.stringify({ ve, hetHan: bayGio + soGio * 3600000 });
        }

        function docVe(tho, bayGio) {
          const { ve, hetHan } = JSON.parse(tho);
          return ve;
        }
      `,
      giai: ma`
        const MOT_GIO = 3_600_000;
        const DU_PHONG = 300_000;   // 5 phút: không gửi vé sắp hết hạn giữa chừng

        function taoBanGhi(ve: string, soGio: number, bayGio: number): string {
          return JSON.stringify({ ve, hetHan: bayGio + soGio * MOT_GIO - DU_PHONG });
        }

        function docVe(tho: string | null, bayGio: number): string {
          if (!tho) return '';
          try {
            const { ve, hetHan } = JSON.parse(tho) as { ve: unknown; hetHan: number };
            return typeof ve === 'string' && hetHan > bayGio ? ve : '';
          } catch {
            return '';
          }
        }
      `,
      giai_thich: '`JSON.parse(\'null\')` trả `null`, và tách `{ ve, hetHan }` từ `null` ném lỗi; `try/catch` bắt cả hai loại hỏng (chuỗi hỏng, giá trị lạ) và đưa về `\'\'`. Trả rỗng nghĩa là “chưa có vé”, người dân xác minh lại: lỗi đẩy về phía an toàn. Dấu `>` (không phải `>=`) làm đúng thời điểm hết hạn bị coi là hết. Trừ 5 phút khi tạo bản ghi để giao diện đòi vé mới trước khi vé thật hết hạn ở máy chủ.',
      goi_y: ['`taoBanGhi`: `JSON.stringify({ ve, hetHan: bayGio + soGio * 3600000 - 300000 })`.', '`docVe`: `if (!tho) return \'\'`, rồi bọc `JSON.parse` trong `try { … } catch { return \'\'; }`.', 'Kiểm `typeof ve === \'string\' && hetHan > bayGio`.'],
      kiem: [
        { goi: 'taoBanGhi', vao: ['abc', 6, 1000], ra: '{"ve":"abc","hetHan":21301000}', bao: '6 giờ trừ 5 phút, cộng thời điểm hiện tại.' },
        { goi: 'taoBanGhi', vao: ['abc', 1, 0], ra: '{"ve":"abc","hetHan":3300000}' },
        { goi: 'docVe', vao: ['{"ve":"abc","hetHan":5000}', 1000], ra: 'abc' },
        { goi: 'docVe', vao: ['{"ve":"abc","hetHan":5000}', 5000], ra: '', bao: 'Đúng lúc hết hạn là đã hết hạn.' },
        { goi: 'docVe', vao: ['{"ve":"abc","hetHan":5000}', 9000], ra: '' },
        { goi: 'docVe', vao: [null, 1000], ra: '' },
        { goi: 'docVe', vao: ['{hỏng', 1000], ra: '', bao: 'Chuỗi hỏng: trả rỗng, không ném lỗi.' },
        { goi: 'docVe', vao: ['null', 1000], ra: '' },
        { goi: 'docVe', vao: ['{"ve":123,"hetHan":5000}', 1000], ra: '', bao: 'Vé phải là chuỗi.' },
        { ma_co: 'catch', ten: 'có try/catch' }
      ] },
    { k: 'may', tieu: 'Xem ô xác minh trong dự án', buoc: [
      'Mở `src/components/FeedbackForm/OXacMinhNguoiMay.tsx` và đánh số bốn nhánh trả về. Mỗi nhánh ứng với tình huống nào của người dân?',
      'Mở DevTools → **Application** → **Session Storage** trên trang dự án đang chạy có máy chủ và có site key. Xác minh xong, tìm khoá `htans_ve_vao_cua`. Sửa `hetHan` thành một số rất lớn rồi thử gửi: máy chủ có tin không? (Nếu bạn chạy giao diện một mình, không có máy chủ, ô xác minh không hiện: đúng như nhánh 1.)',
      'Tìm nơi phát sự kiện hết hạn và nơi nghe: `grep -rn "SU_KIEN_CAN_XAC_MINH\\|veHetHan" src | head`.',
      'Đọc lại phần “Đánh đổi đã chấp nhận” của ADR-007. Viết một câu cho mỗi đánh đổi: ai bị ảnh hưởng, và vì sao dự án vẫn chấp nhận.',
      'Đếm số ADR lúc bạn đọc: `ls docs/adr/ | wc -l`. Chọn một ADR khác và tìm phần đánh đổi của nó.'
    ] },
    { k: 'tu-luan', id: '54v', de: 'Một đồng nghiệp đề xuất: “Đưa màn hình xác minh chặn cả web trở lại cho chắc ăn.” Dựa vào ADR-007, viết 4–6 câu trả lời: màn hình đó chặn được ai, không chặn được ai, và chỗ chặn thật nằm ở đâu.', goi_y: 'Bot gọi thẳng API, không mở trang. Màn hình chặn cả web chỉ làm phiền người đọc tin, tra cứu. Máy chủ đòi vé ở ba chỗ: gửi ý kiến, gửi mã xác minh số, đăng nhập. Nhắc luật 2.' }
  ],
  kiem: [
    { id: '54a', hoi: 'Vì sao màn hình xác minh chặn cả web lúc vào **không** phải một lớp bảo vệ?', chon: ['Vì Turnstile hay hỏng', 'Vì máy tự động không mở trang mà gọi thẳng API; chặn thật phải là máy chủ đòi vé ở từng yêu cầu', 'Vì người dân không thích', 'Vì nó chạy chậm trên điện thoại'], dung: 1, giai: 'ADR-007, phần bối cảnh. “Kiểm ở backend, luôn luôn.”' },
    { id: '54b', hoi: 'Trong một ADR, phần nào cho bạn biết quyết định đã **chấp nhận mất** điều gì?', chon: ['Đánh đổi', 'Trạng thái', 'Tên tệp', 'Ngày'], dung: 0, giai: 'ADR-007 ghi rõ: bot đọc được trang công khai; người không qua được Turnstile bị kẹt ở bước 3 (nhưng luôn thấy số 113).' },
    { id: '54c', hoi: 'Vì sao vé được cất ở `sessionStorage` chứ không phải `localStorage`?', chon: ['sessionStorage chứa được nhiều hơn', 'sessionStorage được mã hoá', 'Đóng trình duyệt là mất: máy dùng chung thì người sau không thừa hưởng vé của người trước', 'Máy chủ chỉ đọc được sessionStorage'], dung: 2, giai: 'Chú thích đầu `veVaoCua.ts` nêu đúng trường hợp tiệm net, máy kiosk.' },
    { id: '54d', hoi: 'Người dùng sửa `hetHan` của vé trong `sessionStorage` thành năm 2099. Chuyện gì xảy ra?', chon: ['Vé dùng được tới năm 2099', 'Máy chủ cấp vé mới', 'Trang bị lỗi trắng', 'Giao diện tưởng còn vé, nhưng máy chủ tự kiểm hạn trong vé nên vẫn từ chối khi hết hạn thật'], dung: 3, giai: 'Hạn ở máy chỉ để giao diện biết lúc nào hiện lại ô xác minh.' },
    { id: '54e', hoi: '`<Turnstile key={khoaO} />`, khi `khoaO` tăng từ 1 lên 2 thì React làm gì?', chon: ['Gỡ ô cũ (chạy dọn dẹp, bỏ state bên trong) và dựng một ô mới từ đầu', 'Không làm gì vì props không đổi', 'Chỉ đổi thuộc tính key trên thẻ HTML', 'Báo lỗi vì key chỉ dùng trong danh sách'], dung: 0, giai: 'Mã Turnstile chỉ dùng được một lần, nên thất bại thì cần một ô mới tinh.' },
    { id: '54f', hoi: '`VITE_TURNSTILE_SITE_KEY` nằm trong biến `VITE_*`. Có trái luật “Không đặt secret vào biến `VITE_*`.” không?', chon: ['Có, phải chuyển sang máy chủ ngay', 'Không, vì site key sinh ra để công khai; khoá bí mật (`TURNSTILE_SECRET_KEY`) nằm ở máy chủ', 'Có, nhưng chấp nhận được vì tiện', 'Không, vì Vite tự mã hoá biến VITE_*'], dung: 1, giai: 'Luật nói về **bí mật**. Phân biệt được khoá công khai và khoá bí mật là một phần của việc tuân luật.' },
    { id: '54g', hoi: 'Lần gửi đã kèm vé **vừa lấy** mà máy chủ vẫn trả `CAN_XAC_MINH`. Trang nên làm gì?', chon: ['Mở lại ô xác minh', 'Tự gửi lại mỗi giây', 'Xoá đơn', 'Báo lỗi kèm số 113, không mở lại ô: mở lại là người dân bị cuốn vào vòng xác minh, gửi, bị đòi… mãi'], dung: 3, giai: 'Đó là vai trò của cờ `daLayVeMoi` trong `SendFeedbackPage.tsx`.' },
    { id: '54h', hoi: 'Vì sao `Turnstile.tsx` cất `onToken` vào `useRef` thay vì để hiệu ứng phụ thuộc vào `onToken`?', chon: ['Vì ref nhanh hơn', 'Vì TypeScript bắt buộc', 'Cha truyền hàm mới ở mỗi lần vẽ; phụ thuộc vào nó làm ô bị dựng lại, gọi onToken, cha vẽ lại… thành vòng lặp vô tận', 'Để onToken được lưu vào localStorage'], dung: 2, giai: 'Hiệu ứng dựng ô không phụ thuộc gì nên chạy một lần; lúc gọi thì dùng `onTokenRef.current`, luôn là hàm mới nhất.' }
  ],
  them: [
    { k: 'thu', id: '54u', loai: 'react', cao: true,
      de: 'Làm nút Gửi xử lý vé hết hạn như trang gửi ý kiến của dự án, dùng `OGia`, `layVeMoi`, `guiTin` có sẵn. Có `<textarea id="nd">` và nút `#gui`. Bấm Gửi gọi `guiTin(nd)`: thành công thì hiện `<p id="ket-qua">` chứa mã tra cứu. Máy chủ trả lỗi có `code === \'CAN_XAC_MINH\'` thì mở ô `#o-ve-lai` (chứa `OGia` và nút `#dong`); **trong lúc ô mở, nút `#gui` bị khoá**. Lấy vé xong thì **tự gửi lại** với nội dung cũ. Lần gửi lại đó (đã kèm vé mới) mà vẫn bị đòi vé thì **đóng ô** và hiện `<p id="loi">` có số **113**, không mở lại ô. Bấm `#dong` trong lúc đang chờ lấy vé thì **không tự gửi** nữa. Mỗi lần bấm Gửi mới xoá lỗi cũ.',
      mau: CO_SAN_U + '\n' + ma`
        function App() {
          const [nd, setNd] = useState('');
          const [moO, setMoO] = useState(false);
          const [loi, setLoi] = useState('');
          const [ketQua, setKetQua] = useState('');
          async function guiDon() {
            try { const kq = await guiTin(nd); setKetQua(kq.ma); setMoO(false); }
            catch (e) { if (e.code === 'CAN_XAC_MINH') setMoO(true); else setLoi(e.message); }
          }
          async function nhanToken(t) { await layVeMoi(t); guiDon(); }
          return (
            <div>
              <textarea id="nd" value={nd} onChange={(e) => setNd(e.target.value)} />
              <button type="button" id="gui" onClick={guiDon}>Gửi</button>
              {moO && (
                <div id="o-ve-lai">
                  <OGia onToken={nhanToken} />
                  <button type="button" id="dong" onClick={() => setMoO(false)}>Đóng</button>
                </div>
              )}
              {loi && <p id="loi">{loi}</p>}
              {ketQua && <p id="ket-qua">Mã tra cứu: {ketQua}</p>}
            </div>
          );
        }
      `,
      giai: CO_SAN_U + '\n' + ma`
        function App() {
          const [nd, setNd] = useState('');
          const [moO, setMoO] = useState(false);      // ô "xác minh lại" đang mở = đang lấy vé
          const [loi, setLoi] = useState('');
          const [loiO, setLoiO] = useState('');
          const [khoaO, setKhoaO] = useState(0);
          const [ketQua, setKetQua] = useState('');
          const dangGui = useRef(false);              // một lần gửi một lúc
          const huy = useRef(false);                  // người dân đã đóng ô trong lúc chờ

          async function guiDon(daLayVeMoi = false) {
            if (dangGui.current) return;
            dangGui.current = true;
            setLoi('');
            try {
              const kq = await guiTin(nd);
              setKetQua(kq.ma);
              setMoO(false);
            } catch (e) {
              /* Chỉ mở ô khi lần gửi này CHƯA kèm vé mới; đã kèm mà vẫn bị đòi thì báo lỗi */
              if (e.code === 'CAN_XAC_MINH' && !daLayVeMoi) {
                huy.current = false;
                setLoiO('');
                setMoO(true);
                return;
              }
              setMoO(false);
              setLoi(e.message + ' Có việc gấp, gọi ngay 113.');
            } finally {
              dangGui.current = false;
            }
          }

          async function nhanToken(token) {
            if (!token) return;
            setLoiO('');
            try {
              await layVeMoi(token);
            } catch (e) {
              setLoiO(e.message);
              setKhoaO((k) => k + 1);
              return;
            }
            if (huy.current) return;                  // đã đóng ô: đổi ý, không tự gửi
            await guiDon(true);
          }

          function dongO() {
            huy.current = true;
            setMoO(false);
          }

          return (
            <div>
              <textarea id="nd" aria-label="Nội dung" value={nd} onChange={(e) => setNd(e.target.value)} />
              <button type="button" id="gui" disabled={moO} onClick={() => guiDon()}>Gửi</button>
              {moO && (
                <div id="o-ve-lai" role="dialog" aria-label="Xác minh lại">
                  <p>Phiên xác minh đã hết hạn. Xác minh lại một lần, đơn sẽ tự gửi tiếp.</p>
                  <OGia key={khoaO} onToken={nhanToken} />
                  {loiO && <p role="alert">{loiO}</p>}
                  <button type="button" id="dong" onClick={dongO}>Đóng</button>
                </div>
              )}
              {loi && <p id="loi" role="alert">{loi}</p>}
              {ketQua && <p id="ket-qua">Mã tra cứu: {ketQua}</p>}
            </div>
          );
        }
      `,
      giai_thich: 'Ba lỗi của bản mẫu đều là lỗi thật của dự án đã ghi trong chú thích. (1) Mở ô ở **mọi** lần bị đòi vé: vé mới vẫn bị từ chối thì người dân bị cuốn vào vòng lặp, không bao giờ thấy lời khuyên gọi 113. Tham số `daLayVeMoi` phân biệt lần gửi đầu với lần gửi lại. (2) Nút Gửi không khoá khi ô mở: bấm tay trong lúc trang đang tự gửi là hai lần gửi. (3) Đóng ô vẫn tự gửi: người dân đã đổi ý. Cờ `huy` là ref vì hàm `nhanToken` đang chờ cần đọc giá trị **mới nhất**, không phải giá trị lúc nó bắt đầu chạy.',
      goi_y: ['`guiDon(daLayVeMoi = false)`: trong `catch`, chỉ `setMoO(true)` khi `e.code === \'CAN_XAC_MINH\' && !daLayVeMoi`; còn lại `setMoO(false)` và `setLoi(… + \' gọi 113\')`.', '`nhanToken`: `await layVeMoi(token)`, rồi `if (huy.current) return;`, rồi `await guiDon(true)`.', 'Nút: `disabled={moO}`. Nút `#dong`: `huy.current = true; setMoO(false)`. Khi mở ô: `huy.current = false`.'],
      kiem: [
        { nhap: '#nd', gia_tri: 'Có xe không biển số chở hàng vào hẻm lúc nửa đêm' },
        { bam: '#gui' },
        { doi: 20 },
        { co: '#o-ve-lai', bao: 'Máy chủ đòi vé: mở ô xác minh lại.' },
        { co: '#gui:disabled', bao: 'Ô đang mở thì khoá nút Gửi.' },
        { nhap: '#ma-o', gia_tri: 'ket' },
        { bam: '#xong' },
        { doi: 40 },
        { khong_co: '#o-ve-lai', bao: 'Đã kèm vé mới mà vẫn bị đòi: đóng ô, không mở lại (tránh lặp mãi).' },
        { chu: '#loi', co_chu: '113', bao: 'Lỗi phải kèm số 113.' },
        { co: '#gui:enabled' },
        { bam: '#gui' },
        { doi: 20 },
        { khong_co: '#loi', bao: 'Lần gửi mới: xoá lỗi cũ.' },
        { co: '#o-ve-lai' },
        { nhap: '#ma-o', gia_tri: 'tot' },
        { bam: '#xong' },
        { doi: 40 },
        { chu: '#ket-qua', co_chu: 'K7MX4P', bao: 'Lấy vé xong thì tự gửi lại.' },
        { khong_co: '#o-ve-lai' },
        { chu: '#nd', co_chu: 'không biển số', bao: 'Không bắt người dân gõ lại.' },
        { bam: '#gui' },
        { doi: 20 },
        { co: '#o-ve-lai' },
        { nhap: '#ma-o', gia_tri: 'cham' },
        { bam: '#xong' },
        { bam: '#dong' },
        { doi: 300 },
        { chu: '#ket-qua', co_chu: 'K7MX4P', bao: 'Đóng ô trong lúc chờ thì không tự gửi.' },
        { co: '#gui:enabled' },
        { bam: '#gui' },
        { doi: 40 },
        { chu: '#ket-qua', co_chu: 'Q2WN8R', bao: 'Vé lấy được vẫn dùng cho lần bấm Gửi sau.' },
        { ma_co: 'useRef', ten: 'dùng useRef cho cờ' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'react.dev: Preserving and Resetting State (đổi key để đặt lại)', url: 'https://react.dev/learn/preserving-and-resetting-state', loai: 'doc' },
      { ten: 'Cloudflare Turnstile: kiểm mã ở máy chủ', url: 'https://developers.cloudflare.com/turnstile/get-started/server-side-validation/', loai: 'doc' },
      { ten: 'MDN: Window.sessionStorage', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Window/sessionStorage', loai: 'doc' },
      { ten: 'MDN: Tạo và phát sự kiện tự đặt tên', url: 'https://developer.mozilla.org/en-US/docs/Web/Events/Creating_and_triggering_events', loai: 'doc' },
      { ten: 'ADR: Architecture Decision Records', url: 'https://adr.github.io/', loai: 'doc' }
    ] }
  ]
};
