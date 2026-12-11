'use strict';
const { ma } = require('../../cong-cu');

const NEN_61T = ma`
  const express = require('express');

  // ---- có sẵn, giữ nguyên ----
  const CUA_SO_MS = 15 * 60_000;
  function cacRoute(app) {
    app.get('/api/tin', (req, res) => res.json([{ id: 1 }, { id: 2 }]));
    app.post('/api/y-kien', (req, res) => res.status(201).json({ ok: true }));
    app.use((req, res) => res.status(404).json({ error: 'Endpoint không tồn tại.' }));
  }
  // ---- hết phần có sẵn ----
`;

const NEN_61T2 = ma`
  const express = require('express');

  // ---- có sẵn, giữ nguyên ----
  const HO_SO = [
    { id: 1, ma: 'ABC234', pin: '482913' },
    { id: 2, ma: 'HN4QX7', pin: '730561' },
  ];
  const SAI = { error: 'Mã tra cứu hoặc PIN không đúng.' };
  const QUA_NHIEU = { error: 'Bà con đã thử sai quá nhiều lần. Vui lòng chờ 15 phút.' };
  // ---- hết phần có sẵn ----
`;

const THU_61U = ma`
  // ---- phần giả lập cơ sở dữ liệu và hàm thử, giữ nguyên ----
  const kho = new Map();                        // khoá -> số lượt đã dùng
  let soTinDaGui = 0;
  function nghi(ms) { return new Promise((r) => setTimeout(r, ms)); }

  async function docDem(khoa) {                 // như SELECT so FROM dem WHERE khoa = ?
    await nghi(10);
    return kho.get(khoa) || 0;
  }
  async function ghiDem(khoa, so) {             // như UPDATE dem SET so = ? WHERE khoa = ?
    await nghi(10);
    kho.set(khoa, so);
  }
  async function giuLuot(khoa, toiDa) {         // như MỘT câu UPDATE … WHERE so < toiDa
    await nghi(10);
    const so = kho.get(khoa) || 0;
    if (so >= toiDa) return false;
    kho.set(khoa, so + 1);
    return true;
  }
  async function guiTinNhan(soDienThoai) {      // mỗi tin nhắn là tiền thật
    await nghi(30);
    soTinDaGui++;
  }

  async function thuMotSo() {                   // 10 yêu cầu CÙNG LÚC cho một số, một thiết bị
    kho.clear(); soTinDaGui = 0;
    const kq = await Promise.all(Array.from({ length: 10 }, () => guiMa('0938271645', 'tb-1')));
    return { soTinDaGui, duoc: kq.filter((x) => x === 'da-gui').length, biChan: kq.filter((x) => x === 'qua-gioi-han').length };
  }
  async function thuMotThietBi() {              // một thiết bị, bốn số, mỗi số hai lần, cùng lúc
    kho.clear(); soTinDaGui = 0;
    const so = ['0938271645', '0938271646', '0938271647', '0938271648'];
    const kq = await Promise.all([...so, ...so].map((s) => guiMa(s, 'tb-2')));
    return { soTinDaGui, duoc: kq.filter((x) => x === 'da-gui').length, biChan: kq.filter((x) => x === 'qua-gioi-han').length };
  }
`;

module.exports = {
  n: 61,
  muc_tieu: [
    'Đọc được cấu hình `express-rate-limit` của dự án: cửa sổ, số lượt, khoá đếm, tiêu đề chuẩn, câu báo 429',
    'Hiểu vì sao dự án tách giới hạn **xem** và **gửi**, và vì sao mỗi route nhạy cảm có giới hạn riêng chặt hơn',
    'Thấy giới hạn theo IP chỉ là một lớp: thêm lớp đếm theo **hồ sơ**, giành lượt **trước** khi kiểm, trả lại lượt khi đúng',
    'Hiểu luật “Mọi giới hạn đếm phải atomic.” bằng một ví dụ đốt tiền thật: gửi tin nhắn mã xác minh'
  ],
  hoc: [
    { k: 'p', t: 'Mô hình đe doạ thứ ba của dự án là tin rác và máy tự động làm nghẽn kênh tiếp nhận. Thêm vào đó: kẻ dò mật khẩu cán bộ, kẻ dò PIN phòng trao đổi, và những đường gọi tốn tiền (gửi tin nhắn mã xác minh, đọc thành tiếng). Hôm [[34]] bạn đã tự viết bộ đếm cửa sổ cố định và cửa sổ trượt bằng JavaScript thuần. Hôm nay xem chúng được gắn vào máy chủ thật ra sao.' },

    { k: 'h', t: 'Một bộ giới hạn của dự án' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/routes/auth.js
      // Chống dò mật khẩu: tối đa 5 lần đăng nhập / 15 phút / IP
      const loginLimiter = rateLimit({
        keyGenerator: (req) => khoaIp(req),   // IPv6 gom /64
        windowMs: 15 * 60_000,
        max: 5,
        standardHeaders: true,
        legacyHeaders: false,
        message: { error: 'Bạn đã thử đăng nhập quá nhiều lần. Vui lòng chờ 15 phút.' },
      });

      router.post('/login', loginLimiter, async (req, res) => { … });
    ` },
    { k: 'ds', t: [
      '`keyGenerator`: đếm theo cái gì. Dự án luôn dùng `khoaIp(req)` ([[60]]): IPv4 nguyên, IPv6 gom /64. Mặc định của thư viện là `req.ip`; viết rõ để mọi bộ đếm cùng một cách.',
      '`windowMs` và `max`: bao nhiêu lượt trong bao lâu. Thư viện đếm theo **cửa sổ cố định** như bạn viết ở [[34]].',
      '`standardHeaders: true`: mỗi câu trả lời mang tiêu đề `RateLimit-…` (còn bao nhiêu lượt, bao lâu nữa thì đặt lại); câu 429 mang thêm `Retry-After`. `legacyHeaders: false` tắt kiểu tiêu đề cũ `X-RateLimit-…`.',
      '`message`: thân câu 429. Một đối tượng thì thư viện trả JSON, đúng dạng `{ error }` như mọi lỗi khác ([[58]]).',
      'Gắn vào **đúng một route**: `router.post(\'/login\', loginLimiter, …)`. Giới hạn chặt chỉ áp cho chỗ cần chặt.'
    ] },

    { k: 'h', t: 'Mỗi chỗ một mức' },
    { k: 'bang', dau: ['Chỗ', 'Mức lúc viết bài', 'Vì sao chặt hay lỏng'], dong: [
      ['Chung, **xem** (GET, HEAD, OPTIONS)', '1.500 / 15 phút', 'Lỏng: một IP có thể là hàng trăm người (CGNAT)'],
      ['Chung, **gửi** (mọi phương thức khác)', '300 / 15 phút', 'Chống tin rác, không nới'],
      ['Đăng nhập cán bộ', '5 / 15 phút', 'Chống dò mật khẩu'],
      ['Làm mới phiên cán bộ', '30 / 15 phút', 'Gọi tự động, cần rộng hơn đăng nhập'],
      ['Tra cứu mã', '30 / phút', 'Chống dò mã tra cứu'],
      ['Mở phòng trao đổi bằng PIN', '5 / 15 phút mỗi IP, cộng lớp theo hồ sơ', 'Chống dò PIN (xem dưới)'],
      ['Gửi tin trong phòng trao đổi', '20 / 5 phút', 'Chống làm ngập phòng']
    ] },
    { k: 'meo', t: 'Bảng trên là **lúc viết bài**. Con số đổi theo thời gian; muốn biết hiện giờ, hỏi mã: `grep -rn -A6 "rateLimit({" server/src | grep -E "windowMs|max:"`. Và `grep -n "TOI_DA" server/src/lib/gioi-han-chung.js` cho hai mức chung.' },

    { k: 'h', t: 'Tách xem và gửi' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/gioi-han-chung.js (rút gọn)
      const PHUONG_THUC_XEM = new Set(['GET', 'HEAD', 'OPTIONS']);
      const laXem = (req) => PHUONG_THUC_XEM.has(req.method);

      export function gioiHanChung() {
        const chung = { windowMs: CUA_SO_MS, standardHeaders: true, legacyHeaders: false };
        return [
          rateLimit({ ...chung, keyGenerator: (req) => khoaIp(req), max: TOI_DA_XEM, skip: (req) => !laXem(req) }),
          rateLimit({ ...chung, keyGenerator: (req) => khoaIp(req), max: TOI_DA_GUI, skip: laXem }),
        ];
      }
      // dùng: app.use(...gioiHanChung());
    ` },
    { k: 'ds', t: [
      'Trước đây chỉ có **một** bộ đếm chung cho mọi yêu cầu. Chú thích ghi lại phép đo: 100 người chung một IP 4G cùng mở trang lúc có chuyện (mưa ngập, tin nóng) thì gần một nửa bị 429, dù họ chỉ **xem**.',
      'Nay hai bộ đếm riêng nhờ tuỳ chọn `skip`: bộ thứ nhất bỏ qua mọi yêu cầu không phải xem, bộ thứ hai bỏ qua mọi yêu cầu xem. Xem nhiều không ăn vào lượt gửi và ngược lại.',
      '`OPTIONS` (trình duyệt “hỏi trước” cho CORS, [[59]]) xếp vào bên xem, để một lần bấm Gửi không tốn hai lượt gửi.',
      'Nới bên xem không nới những chỗ xem **nhạy cảm**: tra cứu mã, đọc thành tiếng, bản đồ… đã có giới hạn riêng chặt hơn ngay ở route.'
    ] },

    { k: 'h', t: 'Đổi IP thì sao: đếm theo hồ sơ' },
    { k: 'p', t: 'Giới hạn mở phòng trao đổi bằng PIN từng chỉ đếm theo IP. Chú thích trong `server/src/lib/khoa-mo-phong.js` làm phép tính: kẻ đã biết mã tra cứu của một hồ sơ thuê 1.000 IP thì thử được khoảng 20.000 PIN mỗi giờ, chưa tới một ngày là ra. Bật IPv6 thì mỗi máy có hàng tỷ địa chỉ. Cách chữa: đếm thêm theo **hồ sơ**. Đổi bao nhiêu IP cũng chung một bộ đếm.' },
    { k: 'ds', t: [
      '**Giành lượt trước, kiểm PIN sau.** Kiểm PIN tốn thời gian. Nếu kiểm trước rồi mới đếm lần sai, 1.000 yêu cầu gửi dồn cùng lúc đều thấy “chưa tới ngưỡng” và đều được kiểm.',
      '**Mở đúng thì trả lại lượt**: chỉ lần sai mới bị tính, bà con mở phòng nhiều lần trong ngày không tự khoá mình.',
      '**Đánh đổi đã chấp nhận**, ghi ngay trong chú thích: người biết mã tra cứu cố tình nhập sai nhiều lần là khoá được phòng của người thật, có thời hạn. Không phân biệt được người thật với kẻ dò (cùng chỉ có mã và PIN), mà để kẻ dò thử tiếp thì nguy hơn. Tra cứu tiến độ vẫn chạy, cán bộ thấy cảnh báo và vẫn nhắn vào được.',
      '**Fail-safe**: chưa chạy tệp nâng cấp cơ sở dữ liệu tạo bảng đếm thì **không** mở phòng. Không đếm được lần thử thì không cho thử.'
    ] },

    { k: 'h', t: 'Đếm phải atomic' },
    { k: 'ma', ngon: 'js', t: ma`
      // SAI: đọc rồi mới ghi. Giữa hai câu, 1.000 yêu cầu khác cùng đọc thấy "chưa đủ".
      const [[{ so }]] = await pool.query('SELECT so FROM dem_gioi_han WHERE khoa = ?', [khoa]);
      if (so >= toiDa) return false;
      await pool.query('UPDATE dem_gioi_han SET so = so + 1 WHERE khoa = ?', [khoa]);

      // ĐÚNG (server/src/lib/dem-gioi-han.js, rút gọn): MỘT câu có điều kiện, MySQL khoá dòng
      const [kq] = await pool.query(
        \`UPDATE dem_gioi_han SET so = so + 1 … WHERE khoa = ? AND (so < ? OR het_han <= NOW())\`,
        [khoa, toiDa]);
      return kq.affectedRows === 1;   // giành được lượt hay không
    ` },
    { k: 'luat', t: '“Mọi giới hạn đếm phải atomic.” `SELECT COUNT` rồi `INSERT` là sai, lách được bằng request song song. Chú thích của `dem-gioi-han.js` nói thẳng giá phải trả: với mã gửi qua tin nhắn, đó là **tiền thật bị đốt**. Cách viết câu SQL atomic học kỹ ở [[72]].' },
    { k: 'ds', t: [
      'Bộ đếm của `express-rate-limit` mặc định nằm trong **bộ nhớ** tiến trình: khởi động lại là về 0, hai tiến trình là hai bộ đếm. Đủ cho lớp **hãm tốc độ** theo IP.',
      'Những bộ đếm **quan trọng** (tin nhắn tốn tiền, lần thử PIN theo hồ sơ) nằm trong cơ sở dữ liệu, giành bằng một câu `UPDATE` có điều kiện, sống qua khởi động lại.',
      'Nhiều bộ đếm nối nhau thì lượt bị chặn ở bộ **sau** vẫn đã tính ở bộ **trước**: đếm dư, không bao giờ đếm thiếu. Với chống phá, dư là phía an toàn.'
    ] },
    { k: 'du-an', t: 'Chạy lệnh `grep` ở mẹo trên để có bảng mức hiện tại. Rồi mở `server/src/routes/tracking.js`: bộ giới hạn tra cứu gắn ở đâu, khoá đếm là gì, câu 429 nói gì với bà con? Cuối cùng đọc khối chú thích đầu `server/src/lib/dem-gioi-han.js` và tìm câu nói về “đếm dư”.' }
  ],
  lam: [
    { k: 'thu', id: '61t', loai: 'express',
      de: 'Tự viết `taoGioiHan({ toiDa, boQua })` trả về một trạm giới hạn **cửa sổ cố định** `CUA_SO_MS` (có sẵn), đếm theo `req.ip`. Trong trạm: `boQua(req)` đúng thì đi tiếp, không đếm. Khoá chưa có hoặc cửa sổ đã hết thì mở cửa sổ mới (đếm 0, hết hạn sau `CUA_SO_MS`). Đã đủ `toiDa` thì đặt `Retry-After` là số **giây** còn lại (làm tròn lên) và trả **429** `{ error: \'Bạn thao tác quá nhanh. Vui lòng thử lại sau.\' }`. Còn lượt thì cộng 1, đặt `RateLimit-Limit` là `toiDa`, `RateLimit-Remaining` là số lượt còn lại, rồi đi tiếp. Gắn **hai** trạm như dự án: xem (GET, HEAD, OPTIONS) tối đa **4**, gửi (mọi phương thức khác) tối đa **2**; rồi gọi `cacRoute(app)`.',
      mau: NEN_61T + '\n' + ma`
        const app = express();
        app.use(express.json());

        const dem = new Map();
        app.use((req, res, next) => {
          const n = (dem.get(req.ip) || 0) + 1;
          dem.set(req.ip, n);
          if (n > 4) return res.status(429).json({ error: 'Bạn thao tác quá nhanh. Vui lòng thử lại sau.' });
          next();
        });

        cacRoute(app);
        app.listen(4000);
      `,
      giai: NEN_61T + '\n' + ma`
        const app = express();
        app.use(express.json());

        function taoGioiHan({ toiDa, boQua }) {
          const dem = new Map();                       // mỗi trạm một bộ đếm riêng
          return function gioiHan(req, res, next) {
            if (boQua(req)) return next();
            const bayGio = Date.now();
            let o = dem.get(req.ip);
            if (!o || o.hetHan <= bayGio) {
              o = { so: 0, hetHan: bayGio + CUA_SO_MS };
              dem.set(req.ip, o);
            }
            if (o.so >= toiDa) {
              res.set('Retry-After', String(Math.ceil((o.hetHan - bayGio) / 1000)));
              return res.status(429).json({ error: 'Bạn thao tác quá nhanh. Vui lòng thử lại sau.' });
            }
            o.so += 1;
            res.set('RateLimit-Limit', String(toiDa));
            res.set('RateLimit-Remaining', String(toiDa - o.so));
            next();
          };
        }

        const XEM = new Set(['GET', 'HEAD', 'OPTIONS']);
        app.use(taoGioiHan({ toiDa: 4, boQua: (req) => !XEM.has(req.method) }));
        app.use(taoGioiHan({ toiDa: 2, boQua: (req) => XEM.has(req.method) }));

        cacRoute(app);
        app.listen(4000);
      `,
      giai_thich: 'Bộ đếm `dem` khai **trong** `taoGioiHan` nên mỗi lần gọi là một bộ đếm riêng: lượt xem và lượt gửi không ăn của nhau. Đó đúng là điều hai lời gọi `rateLimit({ … skip })` của dự án làm. `Retry-After` tính bằng giây và làm tròn **lên**: bảo chờ 0 giây khi thật ra còn 400 ms là mời trình duyệt gửi lại ngay. Bản mẫu: một bộ đếm chung, không cửa sổ (đếm mãi không đặt lại), không tiêu đề, nên hết lượt gửi là hết luôn lượt xem.',
      goi_y: ['Khung: `function taoGioiHan({ toiDa, boQua }) { const dem = new Map(); return (req, res, next) => { … }; }`.', 'Mở cửa sổ mới khi `!o || o.hetHan <= bayGio`.', 'Gắn: `app.use(taoGioiHan({ toiDa: 4, boQua: (req) => !XEM.has(req.method) }));` và một dòng tương tự cho bên gửi.'],
      mau_yc: [
        { method: 'POST', url: '/api/y-kien', body: {}, ten: 'gửi' },
        { method: 'GET', url: '/api/tin', ten: 'xem' }
      ],
      kiem: [
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: {}, ip: '198.51.100.7' }, trang_thai: 201, tieu_de: { 'ratelimit-limit': '2', 'ratelimit-remaining': '1' } },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: {}, ip: '198.51.100.7' }, trang_thai: 201, tieu_de: { 'ratelimit-remaining': '0' } },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: {}, ip: '198.51.100.7' }, trang_thai: 429, json_co: { error: 'Bạn thao tác quá nhanh. Vui lòng thử lại sau.' }, tieu_de: { 'retry-after': '*' } },
        { yeu_cau: { method: 'GET', url: '/api/tin', ip: '198.51.100.7' }, trang_thai: 200, tieu_de: { 'ratelimit-limit': '4', 'ratelimit-remaining': '3' }, bao: 'Hết lượt gửi không ăn vào lượt xem.' },
        { yeu_cau: { method: 'GET', url: '/api/tin', ip: '198.51.100.7' }, trang_thai: 200 },
        { yeu_cau: { method: 'GET', url: '/api/tin', ip: '198.51.100.7' }, trang_thai: 200 },
        { yeu_cau: { method: 'GET', url: '/api/tin', ip: '198.51.100.7' }, trang_thai: 200, tieu_de: { 'ratelimit-remaining': '0' } },
        { yeu_cau: { method: 'GET', url: '/api/tin', ip: '198.51.100.7' }, trang_thai: 429, tieu_de: { 'retry-after': '*' } },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: {}, ip: '203.0.113.10' }, trang_thai: 201, bao: 'IP khác: lượt riêng.' }
      ] },
    { k: 'thu', id: '61t2', loai: 'express',
      de: 'Viết `POST /api/phong/mo` với thân `{ ma, pin }`, hai lớp như dự án. **Lớp 1 (theo IP)**: mỗi `req.ip` tối đa **5** lượt (mọi lượt đều tính, tính ngay khi tới); lượt thứ 6 trở đi trả **429** `QUA_NHIEU`. **Lớp 2 (theo hồ sơ)**: tìm hồ sơ theo `ma`; không có thì **401** `SAI` (đúng câu như sai PIN). Có thì **giành lượt trước**: hồ sơ đã giữ **3** lượt thì **429** `QUA_NHIEU` (kể cả khi PIN lần này đúng); còn chỗ thì giữ thêm một lượt, rồi mới so PIN. Đúng: **trả lại** lượt vừa giữ và trả `{ ok: true }`. Sai: giữ nguyên lượt đã tính, trả **401** `SAI`.',
      mau: NEN_61T2 + '\n' + ma`
        const app = express();
        app.use(express.json());

        const soLanSai = new Map();
        app.post('/api/phong/mo', (req, res) => {
          const hs = HO_SO.find((h) => h.ma === req.body.ma);
          if (!hs) return res.status(404).json({ error: 'Mã tra cứu không tồn tại.' });
          if (hs.pin === req.body.pin) return res.json({ ok: true });
          soLanSai.set(hs.id, (soLanSai.get(hs.id) || 0) + 1);
          if (soLanSai.get(hs.id) > 3) return res.status(429).json(QUA_NHIEU);
          res.status(401).json({ error: 'PIN không đúng.' });
        });

        app.listen(4000);
      `,
      giai: NEN_61T2 + '\n' + ma`
        const app = express();
        app.use(express.json());

        const theoIp = new Map();
        function gioiHanIp(req, res, next) {           // lớp 1: hãm tốc độ
          const n = (theoIp.get(req.ip) || 0) + 1;
          theoIp.set(req.ip, n);
          if (n > 5) return res.status(429).json(QUA_NHIEU);
          next();
        }

        const daGiu = new Map();                       // lớp 2: lượt thử theo hồ sơ
        app.post('/api/phong/mo', gioiHanIp, (req, res) => {
          const { ma, pin } = req.body || {};
          const hs = HO_SO.find((h) => h.ma === ma);
          if (!hs) return res.status(401).json(SAI);

          const so = daGiu.get(hs.id) || 0;
          if (so >= 3) return res.status(429).json(QUA_NHIEU);
          daGiu.set(hs.id, so + 1);                    // giành lượt TRƯỚC khi kiểm

          if (typeof pin === 'string' && pin === hs.pin) {
            daGiu.set(hs.id, daGiu.get(hs.id) - 1);    // đúng: trả lại lượt
            return res.json({ ok: true });
          }
          res.status(401).json(SAI);
        });

        app.use((req, res) => res.status(404).json({ error: 'Endpoint không tồn tại.' }));
        app.listen(4000);
      `,
      giai_thich: 'Lớp theo IP hãm một máy thử nhiều mã; lớp theo hồ sơ chặn nhiều máy cùng thử **một** mã. Hồ sơ đã hết lượt thì cả PIN đúng cũng bị từ chối: nếu không, kẻ dò chỉ việc thử tiếp, tới lần đúng là vào. Mã không có trả **đúng** câu như sai PIN, để không ai dùng chỗ này dò xem mã nào có thật ([[58]]). Ở dự án, bước so PIN là băm chậm và bộ đếm nằm trong cơ sở dữ liệu ([[78]]). Bản mẫu: kiểm rồi mới đếm, chỉ đếm theo hồ sơ sau khi so, không có lớp IP, và 404 riêng cho mã không có.',
      goi_y: ['Lớp 1 là một trạm riêng gắn cho route: `app.post(\'/api/phong/mo\', gioiHanIp, (req, res) => …)`.', 'Thứ tự trong route: tìm hồ sơ → đã đủ 3 thì 429 → `daGiu.set(id, so + 1)` → so PIN.', 'Đúng PIN: `daGiu.set(hs.id, daGiu.get(hs.id) - 1)` trước khi trả `{ ok: true }`.'],
      kiem: [
        { yeu_cau: { method: 'POST', url: '/api/phong/mo', body: { ma: 'ABC234', pin: '000001' }, ip: '198.51.100.1' }, trang_thai: 401, json_co: { error: 'Mã tra cứu hoặc PIN không đúng.' } },
        { yeu_cau: { method: 'POST', url: '/api/phong/mo', body: { ma: 'ABC234', pin: '000002' }, ip: '198.51.100.2' }, trang_thai: 401 },
        { yeu_cau: { method: 'POST', url: '/api/phong/mo', body: { ma: 'ABC234', pin: '000003' }, ip: '198.51.100.3' }, trang_thai: 401 },
        { yeu_cau: { method: 'POST', url: '/api/phong/mo', body: { ma: 'ABC234', pin: '482913' }, ip: '198.51.100.4' }, trang_thai: 429, json_co: { error: 'Bà con đã thử sai quá nhiều lần. Vui lòng chờ 15 phút.' }, bao: 'Đổi IP không thoát: hồ sơ đã hết lượt thử, kể cả PIN đúng.' },
        { yeu_cau: { method: 'POST', url: '/api/phong/mo', body: { ma: 'HN4QX7', pin: '730561' }, ip: '198.51.100.5' }, trang_thai: 200, json_co: { ok: true } },
        { yeu_cau: { method: 'POST', url: '/api/phong/mo', body: { ma: 'HN4QX7', pin: '730561' }, ip: '198.51.100.5' }, trang_thai: 200 },
        { yeu_cau: { method: 'POST', url: '/api/phong/mo', body: { ma: 'HN4QX7', pin: '730561' }, ip: '198.51.100.5' }, trang_thai: 200 },
        { yeu_cau: { method: 'POST', url: '/api/phong/mo', body: { ma: 'HN4QX7', pin: '730561' }, ip: '198.51.100.5' }, trang_thai: 200, bao: 'Mở đúng thì trả lại lượt: bà con mở phòng nhiều lần không tự khoá mình.' },
        { yeu_cau: { method: 'POST', url: '/api/phong/mo', body: { ma: 'ZZZZZZ', pin: '123456' }, ip: '198.51.100.5' }, trang_thai: 401, json_co: { error: 'Mã tra cứu hoặc PIN không đúng.' }, bao: 'Mã không có: đúng câu như sai PIN.' },
        { yeu_cau: { method: 'POST', url: '/api/phong/mo', body: { ma: 'HN4QX7', pin: '730561' }, ip: '198.51.100.5' }, trang_thai: 429, bao: 'Lớp theo IP: lượt thứ 6 của cùng một IP.' }
      ] },
    { k: 'may', tieu: 'Giới hạn thật trên máy bạn', buoc: [
      'Trong máy chủ của bạn: `npm install express-rate-limit`, rồi `const rateLimit = require(\'express-rate-limit\');`.',
      'Gắn `app.use(\'/api/\', rateLimit({ windowMs: 60_000, max: 3, standardHeaders: true, legacyHeaders: false, message: { error: \'Chậm lại một chút.\' } }));` trước các route.',
      'Gõ `curl -i http://localhost:4000/api/health` bốn lần liền. Đọc các tiêu đề `RateLimit-…` ở ba lần đầu và `Retry-After` ở lần thứ tư.',
      'Khởi động lại máy chủ, gõ lại ngay: bộ đếm về 0. Đó là lý do bộ đếm quan trọng phải nằm trong cơ sở dữ liệu.'
    ] }
  ],
  kiem: [
    { id: '61a', hoi: 'Vì sao dự án tách giới hạn chung thành hai bộ đếm “xem” và “gửi”?', chon: ['Một IP 4G có thể là hàng trăm người (CGNAT): đếm chung thì lúc có tin nóng, người chỉ xem cũng bị 429', 'Để máy chủ nhanh hơn', 'Vì thư viện bắt buộc', 'Để chặn tin rác lỏng hơn'], dung: 0, giai: 'Bên gửi giữ nguyên mức, chống tin rác không lỏng ra.' },
    { id: '61b', hoi: 'Tuỳ chọn `standardHeaders: true` làm gì?', chon: ['Bật HTTPS', 'Đổi mã 429 thành 503', 'Thêm tiêu đề `RateLimit-…` cho mọi câu trả lời và `Retry-After` cho câu 429', 'Ghi nhật ký vào tệp'], dung: 2, giai: 'Giao diện đọc `Retry-After` để biết chờ bao lâu ([[55]]).' },
    { id: '61c', hoi: 'Giới hạn mở phòng bằng PIN chỉ theo IP thì vì sao chưa đủ?', chon: ['Vì IP luôn giả được bằng tiêu đề', 'Kẻ biết mã tra cứu thuê nhiều IP (hay đổi địa chỉ IPv6) là thử tiếp được trên cùng một hồ sơ', 'Vì PIN quá dài', 'Vì Express không đếm được'], dung: 1, giai: 'Đếm thêm theo hồ sơ: đổi bao nhiêu IP cũng chung bộ đếm.' },
    { id: '61d', hoi: 'Vì sao giành lượt **trước** khi kiểm PIN, không kiểm trước rồi mới đếm lần sai?', chon: ['Cho mã ngắn hơn', 'Vì kiểm PIN không tốn gì', 'Để PIN đúng cũng bị tính', 'Kiểm tốn thời gian: kiểm trước thì nhiều yêu cầu gửi dồn cùng lúc đều thấy “chưa tới ngưỡng” và đều được kiểm'], dung: 3, giai: 'Mở đúng thì trả lại lượt, nên chỉ lần sai bị tính.' },
    { id: '61e', hoi: 'Đoạn nào vi phạm luật “Mọi giới hạn đếm phải atomic.”?', chon: ['Một câu `UPDATE … WHERE so < ?` rồi xem `affectedRows`', 'Đếm trong bộ nhớ bằng một hàm không có `await` giữa lúc so và lúc cộng', 'Gắn `rateLimit` vào route', '`SELECT so` rồi `if (so < toiDa)` rồi `UPDATE … so = so + 1` ở câu sau'], dung: 3, giai: 'Giữa hai câu, các yêu cầu song song cùng đọc thấy “chưa đủ”.' },
    { id: '61f', hoi: 'Bộ đếm mặc định của `express-rate-limit` nằm trong bộ nhớ tiến trình. Hệ quả?', chon: ['Không có hệ quả gì', 'Khởi động lại là về 0, nhiều tiến trình là nhiều bộ đếm: đủ để hãm tốc độ, không đủ cho bộ đếm tốn tiền', 'Bộ đếm sống mãi', 'Không đếm được theo IP'], dung: 1, giai: 'Bộ đếm quan trọng nằm trong cơ sở dữ liệu ([[72]]).' },
    { id: '61g', hoi: 'Chưa chạy tệp nâng cấp tạo bảng đếm lần thử PIN. Dự án làm gì với yêu cầu mở phòng?', chon: ['Cho mở, không đếm', 'Tự tạo bảng', 'Không mở phòng: không đếm được lần thử thì không cho thử', 'Trả 200 rỗng'], dung: 2, giai: '“Fail-safe, không fail-open.”' },
    { id: '61h', hoi: 'Lượt bị chặn ở bộ đếm sau vẫn đã tính ở bộ đếm trước. Dự án coi đó là gì?', chon: ['Đếm dư, chấp nhận được: với chống phá, dư là phía an toàn', 'Một lỗi phải sửa ngay', 'Đếm thiếu', 'Lý do bỏ bộ đếm trước'], dung: 0, giai: 'Không bao giờ đếm thiếu.' }
  ],
  them: [
    { k: 'thu', id: '61u', loai: 'js', cao: true,
      de: 'Gửi mã xác minh qua tin nhắn: mỗi tin là tiền thật. Viết `async function guiMa(soDienThoai, thietBi)` trả `\'da-gui\'` hoặc `\'qua-gioi-han\'`: mỗi số tối đa **3** tin (khoá `\'sdt:\' + soDienThoai`), mỗi thiết bị tối đa **5** tin (khoá `\'tb:\' + thietBi`). Dùng các hàm giả có sẵn ở cuối: `docDem`, `ghiDem` (đọc và ghi rời nhau, như hai câu SQL), `giuLuot(khoa, toiDa)` (một bước có điều kiện, như một câu `UPDATE … WHERE so < ?`), `guiTinNhan`. Phải giành đủ lượt **trước** khi gọi `guiTinNhan`. Hai hàm thử `thuMotSo` và `thuMotThietBi` gửi nhiều yêu cầu **cùng lúc** để xem bạn có đốt tiền không.',
      mau: ma`
        async function guiMa(soDienThoai, thietBi) {
          const khoa = 'sdt:' + soDienThoai;
          const daGui = await docDem(khoa);
          if (daGui >= 3) return 'qua-gioi-han';
          await ghiDem(khoa, daGui + 1);
          await guiTinNhan(soDienThoai);
          return 'da-gui';
        }
      ` + '\n' + THU_61U,
      giai: ma`
        async function guiMa(soDienThoai, thietBi) {
          if (!(await giuLuot('sdt:' + soDienThoai, 3))) return 'qua-gioi-han';
          if (!(await giuLuot('tb:' + thietBi, 5))) return 'qua-gioi-han';   // đếm dư bên số: chấp nhận
          await guiTinNhan(soDienThoai);
          return 'da-gui';
        }
      ` + '\n' + THU_61U,
      giai_thich: 'Bản mẫu đọc, `await`, rồi mới ghi: trong lúc chờ, chín yêu cầu kia cũng đọc thấy `0`, nên cả mười đều gửi tin. Đó là “SELECT COUNT rồi INSERT” viết bằng JavaScript. `giuLuot` so và cộng trong **một** bước không có `await` ở giữa, nên chỉ đúng 3 lượt qua, giống câu `UPDATE` có điều kiện được MySQL khoá dòng. Ở bài thứ hai, lượt bị thiết bị chặn vẫn đã tính bên số điện thoại: đếm dư, không đếm thiếu.',
      goi_y: ['Không dùng `docDem` và `ghiDem` chút nào.', '`if (!(await giuLuot(\'sdt:\' + soDienThoai, 3))) return \'qua-gioi-han\';`', 'Giành cả hai lượt xong mới `await guiTinNhan(soDienThoai)`.'],
      kiem: [
        { goi: 'thuMotSo', vao: [], ra: { soTinDaGui: 3, duoc: 3, biChan: 7 }, bao: 'Mười yêu cầu cùng lúc cho một số: chỉ đúng 3 tin được gửi.' },
        { goi: 'thuMotThietBi', vao: [], ra: { soTinDaGui: 5, duoc: 5, biChan: 3 }, bao: 'Một thiết bị, nhiều số: chỉ đúng 5 tin.' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'express-rate-limit: tài liệu', url: 'https://express-rate-limit.mintlify.app/', loai: 'doc' },
      { ten: 'MDN: 429 Too Many Requests', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Status/429', loai: 'doc' },
      { ten: 'MDN: Retry-After', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Retry-After', loai: 'doc' },
      { ten: 'OWASP: Blocking Brute Force Attacks', url: 'https://owasp.org/www-community/controls/Blocking_Brute_Force_Attacks', loai: 'doc' },
      { ten: 'YouTube: rate limiting giải thích (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=rate+limiting+explained+fixed+window+sliding+window', loai: 'video' }
    ] }
  ]
};
