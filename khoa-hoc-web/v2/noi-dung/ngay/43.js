'use strict';
const { ma } = require('../../cong-cu');

const CHAM_43T3 = ma`
  // ---- hàm chấm, giữ nguyên: chạy một chuỗi yêu cầu qua máy chủ giả ----
  function kichBan(dsYc) {
    const kho = new Map();
    let dem = 0;
    const taoMa = () => ['K7MX4P', 'Q2WN8R', 'H5TZ3D', 'A2B3C4'][dem++];
    return dsYc.map((yc) => {
      const r = nhan(kho, yc, taoMa);
      return r.status + ' ' + (r.ma || '-');
    });
  }
`;

const DAU_43U = ma`
  // ---- cho sẵn, giữ nguyên (giống public/sw.js) ----
  const GIO = 3_600_000, GIAN_DAU = 20_000, GIAN_TOI_DA = 15 * 60_000, THU_TOI_DA = 12;
  const HAN_GUI_LAI_GIO = 20, HAN_TIN_GIO = 72;
  const gianLuc = (n, bay) => bay + Math.min(GIAN_DAU * 2 ** (n - 1), GIAN_TOI_DA);
  const nangCo = (b, bay) => ({ coTheDaToi: true, coTheDaToiLuc: b.coTheDaToiLuc ?? bay });
  const quaHanGui = (b, bay) => {
    const tuoi = (moc) => Math.max(0, bay - moc) / GIO;
    return (b.coTheDaToi && tuoi(b.coTheDaToiLuc ?? b.taoLuc) > HAN_GUI_LAI_GIO) || tuoi(b.taoLuc) > HAN_TIN_GIO;
  };

`;

const CHAM_43U = ma`
  // ---- hàm chấm, giữ nguyên ----
  const BAY = 100 * 3_600_000;
  function taoKho(dsTin, hongKetQua) {
    const tin = new Map(dsTin.map((b) => [b.id, { trangThai: 'cho', taoLuc: BAY - 3_600_000, than: b.id, ...b }]));
    const kq = new Map();
    return {
      ds: () => [...tin.values()].map((b) => ({ ...b })),
      doc: (id) => (tin.has(id) ? { ...tin.get(id) } : undefined),
      sua: (id, doi) => { if (tin.has(id)) tin.set(id, { ...tin.get(id), ...doi }); },
      xoa: async (id) => { tin.delete(id); },
      catKetQua: async (id, ma) => {
        if (hongKetQua) throw new Error('máy tắt giữa chừng');
        kq.set(id, ma);
      },
      anh: () => ({
        tin: [...tin.values()].map((b) => [b.id, b.trangThai, (b.soLanMang || 0) + '/' + (b.soLanThu || 0),
          b.henLuc ? b.henLuc - BAY : '-', b.coTheDaToi ? 'co' : 'khong'].join(':')),
        kq: [...kq].map(([id, m]) => id + ':' + m)
      })
    };
  }
  async function mot(phanHoi, them) {
    const kho = taoKho([{ id: 'a', ...(them || {}) }]);
    const conViec = await guiLuot(kho, async () => {
      if (phanHoi === 'mat-mang') throw new TypeError('Failed to fetch');
      return phanHoi;
    }, BAY);
    return { ...kho.anh(), conViec };
  }
  async function thuTu(dsTin, xoaKhiGui) {
    const kho = taoKho(dsTin.map((b) => ({ ...b, taoLuc: BAY - 3_600_000 + b.taoLuc })));   // taoLuc tính từ 1 giờ trước
    const daGui = [];
    await guiLuot(kho, async (than) => {
      daGui.push(than);
      if (xoaKhiGui) await kho.xoa(xoaKhiGui);        // bà con bấm xoá tin khác đúng lúc này
      return { status: 503, body: {} };
    }, BAY);
    return daGui;
  }
  async function sapGiuaChung() {
    const kho = taoKho([{ id: 'a' }], true);
    try {
      await guiLuot(kho, async () => ({ status: 201, body: { trackingCode: 'K7MX4P' } }), BAY);
    } catch { /* máy tắt */ }
    return kho.anh();
  }
`;

module.exports = {
  n: 43,
  muc_tieu: [
    'Hiểu service worker: một đoạn mã chạy giữa trang và mạng, vòng đời cài, kích hoạt, chặn yêu cầu',
    'Chọn đúng cách dùng bộ nhớ đệm: mạng trước cho HTML/JS, bộ nhớ đệm trước cho ảnh; có trang dự phòng có số 113',
    'Hiểu hàng chờ gửi ngầm: khi nào cất, khi nào gửi, cất kết quả trước rồi mới xoá tin',
    'Hiểu “gửi lại không trùng” bằng mã lần gửi: máy chủ nhận ra lần gửi lại và trả đúng mã cũ'
  ],
  hoc: [
    { k: 'p', t: 'Bà con ở xóm ven sông, sóng 4G lúc có lúc không, soạn xong một tin tố giác dài rồi bấm Gửi đúng lúc mất sóng. Trang web thường sẽ báo lỗi và tin mất. Hộp thư của dự án thì cất tin lại (đã mã hoá, [[42]]) và tự gửi khi có mạng. Hôm nay ta xem nó làm thế nào, và vì sao phần khó nhất không phải “gửi lại” mà là “gửi lại **không thành hai đơn**”.' },

    { k: 'h', t: 'Service worker là gì' },
    { k: 'p', t: 'Service worker là một tệp JavaScript (dự án: `public/sw.js`) mà trình duyệt cài cho trang web của bạn. Nó chạy **tách khỏi** trang, không có `document`, không đụng được giao diện. Nhưng nó đứng **giữa trang và mạng**: mọi yêu cầu của trang đi qua nó trước, và nó quyết định lấy từ mạng, từ bộ nhớ đệm, hay tự dựng câu trả lời. Nó còn thức dậy được khi trang **đã đóng**, để nhận thông báo đẩy ([[44]]) hay gửi tin chờ.' },
    { k: 'bang', dau: ['Sự kiện', 'Xảy ra khi', 'Dự án làm gì'], dong: [
      ['`install`', 'Bản service worker mới được tải lần đầu', 'Lưu sẵn trang dự phòng (có số 113) và vỏ ứng dụng; `skipWaiting()` để không phải chờ'],
      ['`activate`', 'Bản mới nhận quyền', 'Xoá sạch mọi bộ nhớ đệm của bản cũ; `clients.claim()` chiếm quyền các tab đang mở'],
      ['`fetch`', 'Trang gửi một yêu cầu', 'Chọn mạng trước hay bộ nhớ đệm trước; mất mạng thì trả bản đã lưu'],
      ['`sync`', 'Có mạng trở lại (Background Sync, Android/Chrome)', 'Gửi tin chờ kể cả khi trang đã đóng'],
      ['`push`, `notificationclick`', 'Máy chủ đẩy thông báo; người dùng bấm vào', 'Hiện câu trung tính, mở trang Tra cứu ([[44]])']
    ] },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/main.tsx (rút gọn): chỉ đăng ký ở bản build thật
      if (import.meta.env.PROD && 'serviceWorker' in navigator) {
        window.addEventListener('load', () => {
          navigator.serviceWorker.register('/sw.js').then((reg) => {
            reg.update().catch(() => {});        // ép kiểm bản mới ngay, không chờ tới 24 giờ
            reg.addEventListener('updatefound', () => {
              const moi = reg.installing;
              moi?.addEventListener('statechange', () => {
                if (moi.state === 'installed' && navigator.serviceWorker.controller) window.location.reload();
              });
            });
          }).catch(() => { /* đăng ký hỏng không ảnh hưởng chức năng chính */ });
        });
      }
    ` },
    { k: 'meo', t: 'Service worker chỉ chạy trên `https://` hay `localhost`, giống Web Crypto. Xem nó ở F12 → Application → Service Workers: thấy trạng thái, nút “Update”, “Unregister”, và ô “Offline” để giả mất mạng.' },

    { k: 'h', t: 'Bộ nhớ đệm: chọn sai là kẹt bản cũ mãi' },
    { k: 'p', t: 'Chú thích đầu `sw.js` kể một chuyện thật: bản đầu dùng “bộ nhớ đệm trước” cho mọi thứ, nên người dùng **kẹt ở bản cũ**, phải bấm F5 mới thấy giao diện mới (“chỉ hiện 2 tab”). Bản hiện tại chia hai:' },
    { k: 'ds', t: [
      '**Mạng trước** cho HTML, JS, CSS: luôn thử lấy bản mới; chỉ khi mất mạng mới dùng bản đã lưu.',
      '**Bộ nhớ đệm trước** cho ảnh, phông chữ, video: nặng mà không đổi nội dung (tên tệp đổi khi nội dung đổi).',
      'Không đụng yêu cầu **khác `GET`** (gửi tin là `POST`: không bao giờ được trả một câu trả lời cũ cho việc gửi) và yêu cầu **khác nguồn gốc** (API ở máy khác, CDN).',
      'Chỉ lưu phản hồi **200 đầy đủ**: `res.ok` đúng cả với 206 (một đoạn video khi tua), mà Cache API từ chối lưu 206 và ném lỗi.',
      '`respondWith` mà nhận `undefined` thì cả tab trắng. Chuỗi dự phòng của dự án: bản đã lưu → vỏ ứng dụng → trang dự phòng có số 113 → trang “Không có kết nối mạng” **dựng ngay trong mã**, không cần bộ nhớ đệm nào.'
    ] },
    { k: 'ma', ngon: 'js', t: ma`
      // public/sw.js (rút gọn)
      self.addEventListener('fetch', (event) => {
        const { request } = event;
        if (request.method !== 'GET') return;                 // POST... đi thẳng ra mạng
        const url = new URL(request.url);
        if (url.origin !== self.location.origin) return;      // khác nguồn gốc: để nguyên

        if (isStaticAsset(url)) {                             // .webp .png .woff2 .mp4 ...
          event.respondWith(caches.match(request).then((c) => c || fetch(request)));
          return;
        }
        event.respondWith(
          fetch(request)
            .catch(() => caches.match(request, { ignoreVary: true })
              .then((c) => c || (request.mode === 'navigate' ? caches.match('/du-phong.html') : undefined))
              .then((c) => c || traVeTrangMatMang()))         // không bao giờ để undefined
        );
      });
    ` },
    { k: 'luat', t: 'Trang dự phòng được lưu ngay lúc **cài**, không đợi người dùng mở nó: người đã từng vào trang một lần, lúc mất mạng hay lúc máy chủ sập, vẫn thấy số **113** và số trực ban. Với hộp thư tố giác, “trang trắng” không chỉ là trải nghiệm xấu, đó là một người cần giúp mà không biết gọi ai.' },

    { k: 'h', t: 'Hàng chờ: cất khi nào, gửi khi nào' },
    { k: 'ds', t: [
      '**Cất** khi: máy báo đang mất mạng (`navigator.onLine === false`), mạng đứt giữa chừng, hết hạn chờ, hay máy chủ trả 5xx không kèm mã lỗi. Máy chủ **từ chối hẳn** (400, 403…) thì **không** cất: gửi lại cũng bị từ chối.',
      '**Gửi** khi: mở trang; có sự kiện `online` (gửi ngay, rồi thêm lần ở giây thứ 3 và 10, vì “online” thường báo trước khi mạng dùng được thật); đều đặn mỗi 20 giây; và khi trang đã đóng, nhờ Background Sync trên Android/Chrome. iPhone không có Background Sync: trang tự gửi khi mở lại.',
      'Trang và service worker **không gửi cùng lúc**: cả hai xin cùng một khoá `navigator.locks` tên `gui-tin-cho`; ai đang giữ thì bên kia hẹn lượt sau.',
      'Service worker gửi tới địa chỉ do **trang** ghi lại (bản đang chạy), kiểm đường dẫn phải đúng `/api/submissions`; không tin địa chỉ nằm trong tin đã cất.',
      'Ngay trước khi gửi mỗi tin, **đọc lại** từ kho: bà con vừa bấm xoá thì không gửi.'
    ] },
    { k: 'p', t: 'Và chi tiết nhỏ mà quan trọng nhất: gửi được thì **cất kết quả trước, xoá tin sau**. Ngược lại, máy tắt đúng giữa hai bước là mất cả tin lẫn mã tra cứu và PIN. Theo đúng thứ tự thì tệ nhất là gửi lại một lần nữa, và lần đó không thành đơn trùng nhờ phần dưới đây.' },

    { k: 'h', t: 'Gửi lại không trùng: mã lần gửi' },
    { k: 'p', t: 'Chuyện đã xảy ra trước P91: mạng đứt **đúng lúc** máy chủ đã lưu đơn mà chưa kịp trả lời. Trình duyệt tưởng hỏng, gửi lại; máy chủ chặn “nội dung vừa gửi”. Người dân mất mã tra cứu và PIN phòng trao đổi, mà PIN chỉ được trả **một lần**. Cách chữa là một khái niệm có tên chung trong nghề: **khoá idempotent** (gửi bao nhiêu lần cũng như một).' },
    { k: 'ds', t: [
      'Mỗi bản đơn mang một `maLanGui`: UUID v4 do trình duyệt sinh, đi theo đúng bản đơn đó tới khi gửi được. Soạn đơn khác thì mã khác.',
      'Máy chủ lưu **băm HMAC** của mã ngay trong dòng đơn (cột UNIQUE), ghi bằng chính câu `INSERT` đơn: đơn và mã cùng có hoặc cùng không ([[72]]).',
      'Gửi lại cùng mã, cùng “dấu vân” (nội dung, nhóm, danh tính, tệp…): trả **200** với đúng mã tra cứu và đúng PIN đã cấp (PIN tính lại từ mã bằng HMAC, không lưu PIN gốc).',
      'Cùng mã mà **khác** dấu vân (lần đầu có tên, lần sau ẩn danh): **409**, không trả mã tra cứu. Không bao giờ báo “đã nhận” cho một thứ khác với cái đã lưu.',
      'Máy chủ chỉ nhớ mã `SONG_GIO` = 24 giờ (rồi bộ dọn xoá dấu nối, [[83]]). Vì vậy tin **có thể đã tới** (đã đi mà không có trả lời chắc chắn) chỉ được gửi lại trong 20 giờ tính từ lần không chắc đầu tiên, chừa biên cho đồng hồ máy lệch. Tin **chắc chưa tới** được gửi tới 72 giờ.'
    ] },
    { k: 'canh', t: 'Cờ “có thể đã tới” là cờ **một chiều**: một khi đã bật thì không tắt, và mốc tính giờ là lần **đầu tiên**. Mất mạng trước khi đi (fetch ném lỗi vì không có mạng) và đứt giữa chừng trông giống hệt nhau với trình duyệt, nên mọi lần “đã thử mà không có trả lời chắc” đều phải coi như có thể đã tới. Chỉ 429 (máy chủ trả lời rõ là chưa nhận) mới không bật cờ.' }
  ],
  lam: [
    { k: 'thu', id: '43t', loai: 'js',
      de: 'Viết hai hàm giống trình xử lý `fetch` của `sw.js`. `cachLay(yc, goc)`: `yc` có `method` và `url` (địa chỉ đầy đủ), `goc` là nguồn gốc của trang. Trả `\'bo-qua\'` nếu không phải `GET` hoặc khác nguồn gốc; `\'dem-truoc\'` nếu **đường dẫn** (không tính `?...`) kết thúc bằng `.webp .png .jpg .jpeg .gif .svg .ico .woff .woff2 .ttf .mp4` (không phân biệt hoa thường); còn lại `\'mang-truoc\'`. `coTheLuu(res)`: `true` chỉ khi `res.status === 200` và `res.type` khác `\'opaque\'`.',
      mau: ma`
        function cachLay(yc, goc) {
          if (/\.(png|jpg)$/.test(yc.url)) return 'dem-truoc';
          return 'mang-truoc';
        }

        function coTheLuu(res) {
          return res.status >= 200 && res.status < 300;     // giống res.ok
        }
      `,
      giai: ma`
        function cachLay(yc, goc) {
          if (yc.method !== 'GET') return 'bo-qua';
          const url = new URL(yc.url);
          if (url.origin !== goc) return 'bo-qua';
          if (/\.(webp|png|jpe?g|gif|svg|ico|woff2?|ttf|mp4)$/i.test(url.pathname)) return 'dem-truoc';
          return 'mang-truoc';
        }

        function coTheLuu(res) {
          return Boolean(res) && res.status === 200 && res.type !== 'opaque';
        }
      `,
      giai_thich: 'Dùng `new URL(...).pathname` thay vì thử regex trên cả địa chỉ: `/anh.webp?v=2` có đuôi thật là `.webp`, còn `/tai?f=x.png` là một trang, không phải ảnh. Không đụng `POST`: gửi tin mà service worker trả một câu trả lời đã lưu thì người dân tưởng đã gửi. Không đụng khác nguồn gốc: API có thể nằm ở máy khác, và phản hồi khác nguồn gốc kiểu “opaque” không đọc được mã trạng thái, lưu vào là lưu mù. 206 là một đoạn video: `res.ok` đúng nhưng Cache API từ chối lưu.',
      goi_y: ['Đầu hàm: `if (yc.method !== \'GET\') return \'bo-qua\';`', '`const url = new URL(yc.url); if (url.origin !== goc) return \'bo-qua\';`', 'Regex trên `url.pathname`: `/\\.(webp|png|jpe?g|gif|svg|ico|woff2?|ttf|mp4)$/i`'],
      kiem: [
        { goi: 'cachLay', vao: [{ method: 'POST', url: 'https://example.com/api/submissions' }, 'https://example.com'], ra: 'bo-qua', bao: 'Gửi tin (POST) không bao giờ đi qua bộ nhớ đệm.' },
        { goi: 'cachLay', vao: [{ method: 'GET', url: 'https://cdn.example.net/thu-vien.js' }, 'https://example.com'], ra: 'bo-qua' },
        { goi: 'cachLay', vao: [{ method: 'GET', url: 'https://example.com/media/nen.webp' }, 'https://example.com'], ra: 'dem-truoc' },
        { goi: 'cachLay', vao: [{ method: 'GET', url: 'https://example.com/media/GIOI-THIEU.MP4' }, 'https://example.com'], ra: 'dem-truoc' },
        { goi: 'cachLay', vao: [{ method: 'GET', url: 'https://example.com/anh.webp?v=2' }, 'https://example.com'], ra: 'dem-truoc' },
        { goi: 'cachLay', vao: [{ method: 'GET', url: 'https://example.com/tai?f=x.png' }, 'https://example.com'], ra: 'mang-truoc', bao: 'Xét đuôi của đường dẫn, không xét chuỗi truy vấn.' },
        { goi: 'cachLay', vao: [{ method: 'GET', url: 'https://example.com/assets/index-a1b2.js' }, 'https://example.com'], ra: 'mang-truoc' },
        { goi: 'cachLay', vao: [{ method: 'GET', url: 'https://example.com/tra-cuu' }, 'https://example.com'], ra: 'mang-truoc' },
        { goi: 'coTheLuu', vao: [{ status: 200, type: 'basic' }], ra: true },
        { goi: 'coTheLuu', vao: [{ status: 206, type: 'basic' }], ra: false, bao: '206 là một đoạn video: Cache API không lưu.' },
        { goi: 'coTheLuu', vao: [{ status: 0, type: 'opaque' }], ra: false },
        { goi: 'coTheLuu', vao: [{ status: 404, type: 'basic' }], ra: false }
      ] },
    { k: 'thu', id: '43t2', loai: 'js',
      de: 'Viết `quyetDinh(ban, bay)` cho một tin trong hàng chờ ở thời điểm `bay` (ms). Trả `\'bo-qua\'` nếu không có tin hoặc `trangThai` khác `\'cho\'`; `\'qua-han\'` nếu quá hạn gửi; `\'cho-hen\'` nếu có `henLuc` và `bay < henLuc < bay + 15 phút`; còn lại `\'gui\'`. **Quá hạn**: tuổi tính bằng giờ = `max(0, bay - mốc) / 3600000`. Tin có cờ `coTheDaToi` mà tuổi tính từ `coTheDaToiLuc` (không có thì từ `taoLuc`) hơn 20 giờ; hoặc tuổi tính từ `taoLuc` hơn 72 giờ.',
      mau: ma`
        function quyetDinh(ban, bay) {
          if (ban.henLuc > bay) return 'cho-hen';
          return 'gui';
        }

        const GIO = 3600000;
        console.log(quyetDinh({ trangThai: 'cho', taoLuc: 0, coTheDaToi: true }, 21 * GIO));
      `,
      giai: ma`
        const GIO = 3600000;
        const HAN_GUI_LAI_GIO = 20;
        const HAN_TIN_GIO = 72;
        const GIAN_TOI_DA = 15 * 60000;

        function quaHanGui(b, bay) {
          const tuoi = (moc) => Math.max(0, bay - moc) / GIO;
          return (b.coTheDaToi && tuoi(b.coTheDaToiLuc ?? b.taoLuc) > HAN_GUI_LAI_GIO) || tuoi(b.taoLuc) > HAN_TIN_GIO;
        }

        function quyetDinh(ban, bay) {
          if (!ban || ban.trangThai !== 'cho') return 'bo-qua';
          if (quaHanGui(ban, bay)) return 'qua-han';
          if (ban.henLuc && ban.henLuc > bay && ban.henLuc < bay + GIAN_TOI_DA) return 'cho-hen';
          return 'gui';
        }

        console.log(quyetDinh({ trangThai: 'cho', taoLuc: 0, coTheDaToi: true }, 21 * GIO));
      `,
      giai_thich: 'Hai hạn khác nhau vì hai rủi ro khác nhau. Tin **có thể đã tới**: máy chủ chỉ nhớ mã lần gửi 24 giờ, gửi sau đó có thể thành đơn thứ hai, nên dừng ở 20 giờ (chừa biên đồng hồ lệch). Tin **chắc chưa tới**: không có rủi ro trùng, được gửi tới 72 giờ. Còn điều kiện `henLuc < bay + 15 phút` là để phòng **đồng hồ bị chỉnh**: hẹn gửi lúc nào cũng không quá 15 phút (trần giãn), nên thấy hẹn xa hơn thế nghĩa là đồng hồ máy vừa bị lùi, gửi luôn thay vì kẹt tin hàng giờ. `Math.max(0, ...)` lo trường hợp ngược lại: đồng hồ chạy lùi làm tuổi âm.',
      goi_y: ['Viết riêng `quaHanGui(b, bay)` với `tuoi = (moc) => Math.max(0, bay - moc) / GIO`.', 'Mốc của tin có cờ: `b.coTheDaToiLuc ?? b.taoLuc`.', 'Thứ tự: bỏ qua → quá hạn → chờ hẹn → gửi.'],
      kiem: [
        { goi: 'quyetDinh', vao: [null, 0], ra: 'bo-qua' },
        { goi: 'quyetDinh', vao: [{ trangThai: 'loi', taoLuc: 0 }, 3600000], ra: 'bo-qua' },
        { goi: 'quyetDinh', vao: [{ trangThai: 'cho', taoLuc: 0 }, 3600000], ra: 'gui' },
        { goi: 'quyetDinh', vao: [{ trangThai: 'cho', taoLuc: 0, coTheDaToi: true, coTheDaToiLuc: 0 }, 75600000], ra: 'qua-han', bao: 'Có thể đã tới, quá 20 giờ: dừng, gửi nữa có thể thành đơn thứ hai.' },
        { goi: 'quyetDinh', vao: [{ trangThai: 'cho', taoLuc: 0 }, 75600000], ra: 'gui', bao: 'Chắc chưa tới: được gửi tới 72 giờ.' },
        { goi: 'quyetDinh', vao: [{ trangThai: 'cho', taoLuc: 0 }, 262800000], ra: 'qua-han' },
        { goi: 'quyetDinh', vao: [{ trangThai: 'cho', taoLuc: 0, coTheDaToi: true }, 75600000], ra: 'qua-han' },
        { goi: 'quyetDinh', vao: [{ trangThai: 'cho', taoLuc: 0, coTheDaToi: true, coTheDaToiLuc: 36000000 }, 75600000], ra: 'gui', bao: 'Mốc là lần không chắc đầu tiên, không phải lúc tạo tin.' },
        { goi: 'quyetDinh', vao: [{ trangThai: 'cho', taoLuc: 0, henLuc: 3660000 }, 3600000], ra: 'cho-hen' },
        { goi: 'quyetDinh', vao: [{ trangThai: 'cho', taoLuc: 0, henLuc: 10800000 }, 3600000], ra: 'gui', bao: 'Hẹn xa hơn 15 phút: đồng hồ vừa bị chỉnh, gửi luôn.' },
        { goi: 'quyetDinh', vao: [{ trangThai: 'cho', taoLuc: 0, henLuc: 3599999 }, 3600000], ra: 'gui' },
        { goi: 'quyetDinh', vao: [{ trangThai: 'cho', taoLuc: 7200000 }, 3600000], ra: 'gui' }
      ] },
    { k: 'thu', id: '43t3', loai: 'js',
      de: 'Viết phía máy chủ: `nhan(kho, yc, taoMa)` với `kho` là một `Map`, `yc` có `maLanGui` (có thể thiếu hay sai dạng) và `noiDung`. Mã lần gửi hợp lệ là chuỗi UUID v4: sau `trim()` và đổi chữ thường phải khớp `/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/`. Không hợp lệ: coi như **không có mã**, luôn tạo đơn mới `{ status: 201, ma: taoMa() }` và không ghi gì vào kho. Hợp lệ mà kho đã có: cùng `noiDung` thì `{ status: 200, ma: <mã cũ> }`, khác thì `{ status: 409, ma: null }`. Hợp lệ mà chưa có: tạo mã, ghi `{ ma, noiDung }` vào kho theo mã đã chuẩn hoá, trả `{ status: 201, ma }`.',
      mau: ma`
        function nhan(kho, yc, taoMa) {
          if (kho.has(yc.maLanGui)) return { status: 409, ma: null };   // chặn luôn: người dân mất mã tra cứu
          const ma = taoMa();
          kho.set(yc.maLanGui, { ma, noiDung: yc.noiDung });
          return { status: 201, ma };
        }

      ` + CHAM_43T3,
      giai: ma`
        const DANG_MA = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

        function docMa(tho) {
          if (typeof tho !== 'string') return '';
          const m = tho.trim().toLowerCase();
          return DANG_MA.test(m) ? m : '';
        }

        function nhan(kho, yc, taoMa) {
          const k = docMa(yc.maLanGui);
          if (!k) return { status: 201, ma: taoMa() };
          const cu = kho.get(k);
          if (cu) return cu.noiDung === yc.noiDung ? { status: 200, ma: cu.ma } : { status: 409, ma: null };
          const ma = taoMa();
          kho.set(k, { ma, noiDung: yc.noiDung });
          return { status: 201, ma };
        }

      ` + CHAM_43T3,
      giai_thich: 'Ba nhánh là ba lời hứa. **200 cùng mã**: lần gửi lại của chính đơn đó nhận lại đúng thứ đã cấp, người dân không mất gì. **409**: cùng mã mà khác nội dung là có gì đó sai (lỗi giao diện, hay ai đó dùng lại mã), không bao giờ báo “đã nhận” cho một thứ khác với cái đã lưu. **Không có mã**: vẫn nhận đơn như cũ, tính năng này không bao giờ được làm mất tin. Bản thật khác ở hai điểm: kho lưu **băm HMAC** của mã chứ không lưu mã (lộ CSDL cũng không lộ mã), và so “dấu vân” gồm nội dung, nhóm, danh tính, tệp, chứ không chỉ nội dung.',
      goi_y: ['Viết `docMa(tho)`: không phải chuỗi thì `\'\'`; `trim().toLowerCase()` rồi kiểm regex.', 'Không có mã: `return { status: 201, ma: taoMa() };` và không đụng kho.', 'Có trong kho: so `cu.noiDung === yc.noiDung`.'],
      kiem: [
        { goi: 'kichBan', vao: [[{ maLanGui: '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d', noiDung: 'a' }, { maLanGui: '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d', noiDung: 'a' }]], ra: ['201 K7MX4P', '200 K7MX4P'], bao: 'Gửi lại cùng lần: trả đúng mã cũ, không tạo đơn mới.' },
        { goi: 'kichBan', vao: [[{ maLanGui: '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d', noiDung: 'a' }, { maLanGui: '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d', noiDung: 'b' }]], ra: ['201 K7MX4P', '409 -'] },
        { goi: 'kichBan', vao: [[{ maLanGui: '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d', noiDung: 'a' }, { maLanGui: ' 9B1DEB4D-3B7D-4BAD-9BDD-2B0D7B3DCB6D ', noiDung: 'a' }]], ra: ['201 K7MX4P', '200 K7MX4P'], bao: 'Chuẩn hoá (trim, chữ thường) trước khi tra.' },
        { goi: 'kichBan', vao: [[{ noiDung: 'a' }, { noiDung: 'a' }]], ra: ['201 K7MX4P', '201 Q2WN8R'], bao: 'Không có mã: vẫn nhận như đơn mới, không bao giờ chặn tin.' },
        { goi: 'kichBan', vao: [[{ maLanGui: 'abc', noiDung: 'a' }, { maLanGui: 'abc', noiDung: 'a' }]], ra: ['201 K7MX4P', '201 Q2WN8R'] },
        { goi: 'kichBan', vao: [[{ maLanGui: '9b1deb4d-3b7d-1bad-9bdd-2b0d7b3dcb6d', noiDung: 'a' }, { maLanGui: '9b1deb4d-3b7d-1bad-9bdd-2b0d7b3dcb6d', noiDung: 'a' }]], ra: ['201 K7MX4P', '201 Q2WN8R'], bao: 'Không phải UUID v4 (chữ số phiên bản là 1): coi như không có mã.' },
        { goi: 'kichBan', vao: [[{ maLanGui: '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d', noiDung: 'a' }, { maLanGui: '3f2b8c1e-9a4d-4e7f-b6c5-1d2e3f4a5b6c', noiDung: 'a' }]], ra: ['201 K7MX4P', '201 Q2WN8R'] },
        { goi: 'kichBan', vao: [[{ maLanGui: 42, noiDung: 'a' }]], ra: ['201 K7MX4P'] }
      ] },
    { k: 'may', tieu: 'Giả mất mạng và xem hàng chờ', buoc: [
      'Chạy bản build của dự án (`npm run build` rồi `npx vite preview`; service worker chỉ đăng ký ở bản build). Mở trang, F12 → Application → Service Workers: thấy `sw.js` đang chạy.',
      'Application → Cache Storage: mở cache tên `htans-v...`, thấy `/du-phong.html` đã lưu sẵn dù bạn chưa mở trang đó.',
      'Tích ô **Offline** (cùng trang Service Workers) rồi tải lại: trang vẫn lên từ vỏ ứng dụng đã lưu. Mở thẳng một đường dẫn chưa từng vào: thấy trang dự phòng hoặc trang “Không có kết nối mạng”.',
      'Vẫn Offline, soạn một tin thử (đừng dùng thông tin thật) và bấm Gửi. Xem Application → IndexedDB → `htans-hang-cho` → `tin`: có một bản ghi với `iv` và `duLieu` là byte, không đọc được nội dung.',
      'Bỏ tích Offline. Trong vài giây tin tự gửi; bản ghi trong `tin` biến mất, một bản ghi xuất hiện trong `ket_qua`. Mở tab Network để thấy yêu cầu `POST /api/submissions` kèm `maLanGui`.',
      'Đọc `server/src/lib/lan-gui.js` phần chú thích đầu tệp: đếm xem bản 1 có mấy lỗi bị tìm ra và bản 2 sửa bằng những ý nào.'
    ] },
    { k: 'tu-luan', id: '43-thu-tu', de: 'Một người sửa mã đề xuất: trong lượt gửi ngầm, khi máy chủ trả mã tra cứu, hãy **xoá tin trước** rồi mới cất kết quả, “vì xoá trước thì không bao giờ gửi trùng”. (1) Đi qua từng trường hợp máy tắt hay trang đóng đúng giữa hai bước, với cả hai thứ tự. Mỗi trường hợp người dân mất gì? (2) Vì sao thứ tự hiện tại không gây đơn trùng dù có gửi lại? (3) Còn trường hợp nào mà kể cả thứ tự đúng vẫn có thể thành hai đơn, và dự án chặn nó bằng gì?',
      goi_y: 'Ý đúng: (1) xoá trước, cất sau: tắt giữa chừng thì tin đã xoá mà kết quả chưa cất, người dân mất mã tra cứu và PIN (PIN chỉ trả một lần), không còn gì để gửi lại, đơn nằm trên máy chủ mà người gửi không theo dõi được; cất trước, xoá sau: tắt giữa chừng thì còn cả tin lẫn kết quả, lần sau gửi lại tin. (2) tin mang cùng maLanGui, máy chủ nhận ra và trả lại đúng mã tra cứu và PIN (200), không tạo đơn mới. (3) gửi lại sau khi máy chủ đã quên mã (quá SONG_GIO 24 giờ) hoặc dấu nối bị dọn: dự án dừng gửi tin “có thể đã tới” sau 20 giờ tính từ lần không chắc đầu tiên, tin chuyển trạng thái quá hạn và chỉ còn dấu không nội dung; thêm: khi cùng mã mà khác dấu vân thì 409, không báo nhận nhầm.' }
  ],
  kiem: [
    { id: '43a', hoi: 'Service worker KHÔNG làm được việc nào?', chon: ['Chặn và trả lời yêu cầu của trang', 'Sửa trực tiếp nội dung trang (document)', 'Chạy khi trang đã đóng để nhận thông báo đẩy', 'Lưu tệp vào Cache Storage'], dung: 1, giai: 'Service worker chạy tách khỏi trang, không có document. Muốn báo trang thì gửi tin nhắn (postMessage).' },
    { id: '43b', hoi: 'Vì sao dự án dùng “mạng trước” cho HTML và JS?', chon: ['Vì mạng luôn nhanh hơn', 'Vì Cache API không lưu được JS', 'Vì HTML không bao giờ đổi', 'Vì “bộ nhớ đệm trước” làm người dùng kẹt ở bản cũ, phải F5 mới thấy bản mới'], dung: 3, giai: 'Ảnh, phông chữ thì ngược lại: nặng, không đổi nội dung, nên bộ nhớ đệm trước.' },
    { id: '43c', hoi: 'Vì sao service worker bỏ qua mọi yêu cầu POST?', chon: ['Gửi tin mà trả một câu trả lời đã lưu thì người dân tưởng đã gửi trong khi máy chủ chưa nhận gì', 'Vì POST không có địa chỉ', 'Vì POST luôn lỗi khi mất mạng', 'Vì service worker không đọc được POST'], dung: 0, giai: 'Việc gửi lại khi mất mạng do hàng chờ đảm nhận, có luật riêng.' },
    { id: '43d', hoi: 'Trang dự phòng có số 113 được lưu vào bộ nhớ đệm lúc nào?', chon: ['Khi người dùng mở trang đó lần đầu', 'Khi mất mạng', 'Ngay lúc service worker được cài (install)', 'Không bao giờ'], dung: 2, giai: 'Người đã vào trang một lần, lúc mất mạng hay máy chủ sập vẫn thấy số khẩn cấp.' },
    { id: '43e', hoi: 'Lượt gửi ngầm nhận được mã tra cứu. Thứ tự đúng là gì?', chon: ['Cất kết quả trước, xoá tin sau', 'Xoá tin trước, cất kết quả sau', 'Làm hai việc song song', 'Chỉ xoá tin, không cần cất kết quả'], dung: 0, giai: 'Máy tắt giữa chừng: theo thứ tự đúng thì tệ nhất là gửi lại một lần, mà lần đó máy chủ trả lại đúng mã cũ.' },
    { id: '43f', hoi: 'Máy chủ nhận lại một đơn cùng maLanGui và cùng dấu vân. Nó trả gì?', chon: ['409 vì trùng', '200 với đúng mã tra cứu và đúng PIN đã cấp lần đầu', '201 với mã mới', '429'], dung: 1, giai: 'Cùng mã mà khác dấu vân mới là 409, không trả mã tra cứu.' },
    { id: '43g', hoi: 'Vì sao tin “có thể đã tới” chỉ được gửi lại trong 20 giờ, trong khi máy chủ nhớ mã 24 giờ?', chon: ['Vì 20 là số đẹp', 'Vì pin điện thoại', 'Để chừa biên cho đồng hồ máy người dùng lệch so với máy chủ', 'Vì sau 20 giờ mã tra cứu hết hạn'], dung: 2, giai: 'Gửi sau khi máy chủ đã quên mã là thành đơn thứ hai.' },
    { id: '43h', hoi: 'Trang và service worker cùng muốn gửi hàng chờ. Dự án tránh gửi trùng lượt bằng gì?', chon: ['setTimeout lệch nhau', 'Kiểm navigator.onLine', 'Mỗi bên dùng một kho riêng', 'Cùng xin khoá navigator.locks “gui-tin-cho”; bên đang giữ khoá gửi, bên kia hẹn lượt sau'], dung: 3, giai: 'Khoá dùng chung giữa các tab và service worker của cùng nguồn gốc.' }
  ],
  them: [
    { k: 'thu', id: '43u', loai: 'js', cao: true,
      de: 'Viết `guiLuot(kho, gui, bay)` (bất đồng bộ), một lượt gửi hàng chờ như `guiTinChoNgam` của `sw.js`. Phần đầu cho sẵn hằng số và `gianLuc`, `nangCo`, `quaHanGui`. `kho` có `ds()`, `doc(id)`, `sua(id, doi)`, `xoa(id)` (lời hứa), `catKetQua(id, ma)` (lời hứa). `gui(than)` trả lời hứa `{ status, body }` hoặc ném lỗi (mất mạng). Luật: đi theo `taoLuc` tăng dần; với mỗi tin **đọc lại** `kho.doc(id)`; bỏ qua nếu không còn, `trangThai !== \'cho\'`, quá hạn, hoặc `henLuc` trong khoảng `(bay, bay + GIAN_TOI_DA)`. **Ném lỗi**: `n = soLanMang + 1`, sửa `{ ...nangCo, soLanMang: n, henLuc: gianLuc(n, bay) }`. **Nhận** (200/201 và `body.trackingCode` khớp `/^[A-Z0-9]{4,20}$/`): `catKetQua` **rồi** `xoa`. **Thử lại** (200/201 sai dạng, 429, 5xx, hay 409 với `body.code === \'DANG_GUI\'`): `n = soLanThu + 1`; cờ `nangCo` trừ khi 429; `n >= THU_TOI_DA` thì `trangThai: \'loi\'`, không thì `{ soLanThu: n, henLuc: gianLuc(n, bay) }`. **Còn lại**: `trangThai: \'loi\'`. Trả `true` nếu sau lượt còn tin `\'cho\'` chưa quá hạn.',
      mau: DAU_43U + ma`
        async function guiLuot(kho, gui, bay) {
          for (const ban of kho.ds()) {                    // không theo thứ tự, không đọc lại
            try {
              const r = await gui(ban.than);
              if (r.status === 201) {
                await kho.xoa(ban.id);                     // xoá trước...
                await kho.catKetQua(ban.id, r.body.trackingCode);
              } else {
                kho.sua(ban.id, { soLanThu: (ban.soLanThu || 0) + 1 });
              }
            } catch {
              kho.sua(ban.id, { soLanMang: (ban.soLanMang || 0) + 1 });
            }
          }
          return false;
        }

      ` + CHAM_43U,
      giai: DAU_43U + ma`
        async function guiLuot(kho, gui, bay) {
          const thuTu = kho.ds().sort((a, b) => a.taoLuc - b.taoLuc).map((b) => b.id);
          for (const id of thuTu) {
            const ban = kho.doc(id);                       // đọc lại: bà con có thể vừa xoá
            if (!ban || ban.trangThai !== 'cho' || quaHanGui(ban, bay)) continue;
            if (ban.henLuc && ban.henLuc > bay && ban.henLuc < bay + GIAN_TOI_DA) continue;
            let r;
            try {
              r = await gui(ban.than);
            } catch {
              const n = (ban.soLanMang || 0) + 1;
              kho.sua(id, { ...nangCo(ban, bay), soLanMang: n, henLuc: gianLuc(n, bay) });
              continue;
            }
            const { status } = r;
            const body = r.body || {};
            if ((status === 200 || status === 201) && /^[A-Z0-9]{4,20}$/.test(String(body.trackingCode ?? ''))) {
              await kho.catKetQua(id, body.trackingCode);  // cất kết quả TRƯỚC
              await kho.xoa(id);                           // xoá tin SAU
              continue;
            }
            const thuLai = status === 200 || status === 201 || status === 429 || status >= 500
              || (status === 409 && body.code === 'DANG_GUI');
            if (!thuLai) {
              kho.sua(id, { trangThai: 'loi' });
              continue;
            }
            const n = (ban.soLanThu || 0) + 1;
            const co = status !== 429 ? nangCo(ban, bay) : {};
            kho.sua(id, n >= THU_TOI_DA ? { ...co, trangThai: 'loi' } : { ...co, soLanThu: n, henLuc: gianLuc(n, bay) });
          }
          return kho.ds().some((b) => b.trangThai === 'cho' && !quaHanGui(b, bay));
        }

      ` + CHAM_43U,
      giai_thich: 'Mỗi dòng ở đây có một chuyện thật phía sau. **Đọc lại trước khi gửi**: bà con bấm xoá một tin trong lúc tin trước đang gửi; danh sách lấy từ đầu lượt đã cũ. **Bật cờ khi mất mạng**: trình duyệt không phân biệt được “chưa đi” với “đi rồi đứt”, nên coi như có thể đã tới, đồng hồ 20 giờ bắt đầu chạy. **Không bật cờ với 429**: máy chủ trả lời rõ là chưa nhận. **200 mà sai dạng** vẫn thử lại và bật cờ: máy chủ có thể đã lưu, một proxy ở giữa trả trang lỗi có mã 200. **Cất rồi mới xoá**: kịch bản “máy tắt giữa chừng” trong hàm chấm cho thấy tin vẫn còn nguyên để gửi lại, và lần gửi lại đó nhờ mã lần gửi mà không thành đơn trùng (43t3). Trả `true` khi còn việc: service worker ném lỗi để trình duyệt hẹn lượt Background Sync sau.',
      goi_y: ['Lấy danh sách id đã sắp theo `taoLuc` trước, rồi trong vòng lặp gọi `kho.doc(id)` lấy bản mới nhất.', 'Bọc riêng `await gui(...)` trong `try/catch`; phần xử lý phản hồi nằm ngoài `catch`.', 'Nhánh nhận: `await kho.catKetQua(id, ...)` rồi mới `await kho.xoa(id)`.', 'Cuối hàm: `return kho.ds().some((b) => b.trangThai === \'cho\' && !quaHanGui(b, bay));`'],
      kiem: [
        { goi: 'mot', vao: [{ status: 201, body: { trackingCode: 'K7MX4P' } }], ra: { tin: [], kq: ['a:K7MX4P'], conViec: false } },
        { goi: 'mot', vao: ['mat-mang'], ra: { tin: ['a:cho:1/0:20000:co'], kq: [], conViec: true }, bao: 'Mất mạng: bật cờ có thể đã tới, hẹn 20 giây.' },
        { goi: 'mot', vao: [{ status: 503, body: {} }], ra: { tin: ['a:cho:0/1:20000:co'], kq: [], conViec: true } },
        { goi: 'mot', vao: [{ status: 429, body: {} }], ra: { tin: ['a:cho:0/1:20000:khong'], kq: [], conViec: true }, bao: '429: máy chủ nói rõ chưa nhận, không bật cờ.' },
        { goi: 'mot', vao: [{ status: 400, body: { error: 'Nội dung quá ngắn' } }], ra: { tin: ['a:loi:0/0:-:khong'], kq: [], conViec: false } },
        { goi: 'mot', vao: [{ status: 201, body: { trackingCode: '<b>' } }], ra: { tin: ['a:cho:0/1:20000:co'], kq: [], conViec: true }, bao: '201 mà mã sai dạng: thử lại, máy chủ có thể đã lưu.' },
        { goi: 'mot', vao: [{ status: 409, body: { code: 'DANG_GUI' } }], ra: { tin: ['a:cho:0/1:20000:co'], kq: [], conViec: true } },
        { goi: 'mot', vao: [{ status: 409, body: { code: 'LAN_GUI_KHAC' } }], ra: { tin: ['a:loi:0/0:-:khong'], kq: [], conViec: false } },
        { goi: 'mot', vao: [{ status: 503, body: {} }, { soLanThu: 11 }], ra: { tin: ['a:loi:0/11:-:co'], kq: [], conViec: false }, bao: 'Lần thứ 12: dừng tự gửi.' },
        { goi: 'mot', vao: [{ status: 503, body: {} }, { soLanThu: 2, henLuc: 360060000 }], ra: { tin: ['a:cho:0/2:60000:khong'], kq: [], conViec: true }, bao: 'Còn trong giờ hẹn: không gửi.' },
        { goi: 'mot', vao: [{ status: 201, body: { trackingCode: 'K7MX4P' } }, { coTheDaToi: true, coTheDaToiLuc: 284400000 }], ra: { tin: ['a:cho:0/0:-:co'], kq: [], conViec: false }, bao: 'Có thể đã tới, quá 20 giờ: không gửi nữa.' },
        { goi: 'mot', vao: [{ status: 201, body: { trackingCode: 'K7MX4P' } }, { trangThai: 'can_xac_minh' }], ra: { tin: ['a:can_xac_minh:0/0:-:khong'], kq: [], conViec: false } },
        { goi: 'thuTu', vao: [[{ id: 'a', taoLuc: 2 }, { id: 'b', taoLuc: 1 }]], ra: ['b', 'a'], bao: 'Gửi theo thứ tự tạo, tin cũ trước.' },
        { goi: 'thuTu', vao: [[{ id: 'a', taoLuc: 2 }, { id: 'b', taoLuc: 1 }], 'a'], ra: ['b'], bao: 'Tin bị xoá giữa lượt thì không gửi.' },
        { goi: 'sapGiuaChung', vao: [], ra: { tin: ['a:cho:0/0:-:khong'], kq: [] }, bao: 'Máy tắt khi đang cất kết quả: tin phải còn nguyên.' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'web.dev: Service workers', url: 'https://web.dev/learn/pwa/service-workers', loai: 'bai' },
      { ten: 'web.dev: Caching strategies', url: 'https://web.dev/learn/pwa/caching', loai: 'bai' },
      { ten: 'MDN: Background Synchronization API', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Background_Synchronization_API', loai: 'doc' },
      { ten: 'MDN: Web Locks API', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API', loai: 'doc' },
      { ten: 'Stripe: Idempotent requests', url: 'https://docs.stripe.com/api/idempotent_requests', loai: 'doc' }
    ] }
  ]
};
