'use strict';
const { ma } = require('../../cong-cu');

const LOI_CHUNG = 'Mã tra cứu hoặc mã PIN không đúng.';
const LOI_MA = 'Mã tra cứu gồm 6 ký tự.';
const LOI_PIN = 'Mã PIN gồm 6 chữ số.';
const LOI_KHONG_PIN = 'Hồ sơ này không có mã PIN. Bà con liên hệ trực ban.';
const LOI_KHOA = 'Phòng trao đổi của hồ sơ này đang tạm khoá vì mã PIN bị nhập sai nhiều lần. Bà con vẫn tra cứu tiến độ bình thường.';
const LOI_503 = 'Phòng trao đổi tạm ngừng do sự cố kỹ thuật. Bà con vẫn tra cứu tiến độ bằng mã tra cứu.';
const LOI_500 = 'Lỗi máy chủ. Bà con thử lại sau.';
const LOI_NHANH = 'Bà con tra cứu quá nhanh. Vui lòng thử lại sau một phút.';
const LOI_KHONG_THAY = 'Không tìm thấy mã tra cứu.';

const NEN_78T = ma`
  const express = require('express');
  // ---- có sẵn, giữ nguyên ----
  /* Hồ sơ giả. PIN để chữ trơn cho gọn bài; máy chủ thật chỉ giữ bản băm scrypt (76). */
  const HO_SO = {
    K7M2QX: { id: 1, pin: '482915' },
    P4N8RT: { id: 2, pin: '730264' },
    W6D4KC: { id: 3, pin: null },        // hồ sơ cũ, gửi trước khi có phòng trao đổi
    T8J6PB: { id: 4, pin: '615083' },    // giả lập: hồ sơ này nằm ở CSDL chưa có bảng đếm
  };
  async function timHoSo(ma) {
    await Promise.resolve();
    const h = HO_SO[ma];
    return h ? { id: h.id, coPin: h.pin !== null } : null;
  }
  async function kiemPin(id, pin) {
    await Promise.resolve();
    const h = Object.values(HO_SO).find((x) => x.id === id);
    return Boolean(h && h.pin !== null && h.pin === pin);
  }
  /* Bộ đếm THEO HỒ SƠ, giống khoa-mo-phong.js nhưng ngưỡng bài tập là 3 */
  const NGUONG = 3;
  const demSai = new Map();
  async function datLuotThu(id) {
    await Promise.resolve();
    if (id === 4) { const e = new Error("Table 'khoa_mo_phong' doesn't exist"); e.code = 'ER_NO_SUCH_TABLE'; throw e; }
    const n = demSai.get(id) || 0;
    if (n >= NGUONG) return false;
    demSai.set(id, n + 1);
    return true;
  }
  async function traLuotThu(id) {
    await Promise.resolve();
    const n = demSai.get(id) || 0;
    if (n > 0) demSai.set(id, n - 1);
  }
  const kyVe = (id) => 've-' + id;
  // ---- hết phần có sẵn ----
`;

const GIAI_78T = ma`
  const app = express();
  app.use(express.json());

  app.post('/api/phong/mo', async (req, res, next) => {
    const maTra = String(req.body?.ma || '').trim().toUpperCase();
    const pin = String(req.body?.pin || '').trim();
    if (!/^[A-Z0-9]{6}$/.test(maTra)) return res.status(400).json({ error: '${LOI_MA}' });
    if (!/^\d{6}$/.test(pin)) return res.status(400).json({ error: '${LOI_PIN}' });
    try {
      const loiChung = { error: '${LOI_CHUNG}' };
      const hs = await timHoSo(maTra);
      if (!hs) return res.status(401).json(loiChung);
      if (!hs.coPin) return res.status(400).json({ error: '${LOI_KHONG_PIN}' });

      let duocThu;
      try {
        duocThu = await datLuotThu(hs.id);          // giành lượt TRƯỚC khi kiểm PIN
      } catch (e) {
        if (e.code !== 'ER_NO_SUCH_TABLE') throw e;
        console.error('Không mở phòng: thiếu bảng đếm lần thử');
        return res.status(503).json({ error: '${LOI_503}' });
      }
      if (!duocThu) return res.status(429).json({ error: '${LOI_KHOA}' });

      if (!(await kiemPin(hs.id, pin))) return res.status(401).json(loiChung);
      await traLuotThu(hs.id);                       // mở đúng: trả lại lượt
      res.json({ ve: kyVe(hs.id) });
    } catch (err) {
      next(err);
    }
  });

  app.use((err, req, res, next) => {
    console.error('Mở phòng lỗi:', err.message);
    res.status(500).json({ error: '${LOI_500}' });
  });

  app.listen(4000);
`;

const GIAI_78T2 = ma`
  function soToHop(bangChu, doDai) {
    return new Set([...String(bangChu)]).size ** doDai;
  }

  function gioDo(soKhaNang, luotMoiGio) {
    if (!(luotMoiGio > 0)) return null;
    const gio = Math.round(soKhaNang / 2 / luotMoiGio);   // trung bình thử nửa không gian là trúng
    return { gio, nam: Math.round((gio / 8760) * 10) / 10 };
  }
`;

const NEN_78U = ma`
  const express = require('express');
  // ---- có sẵn, giữ nguyên ----
  /* Khoá đếm theo mạng: IPv4 giữ nguyên; IPv6 gom về dải /64 (như khoaIp của dự án) */
  function khoaIp(req) {
    const ip = String(req.ip || '');
    if (!ip.includes(':')) return ip;
    const [dau, cuoi = ''] = ip.split('::');
    const a = dau ? dau.split(':') : [];
    const b = cuoi ? cuoi.split(':') : [];
    const du = ip.includes('::') ? [...a, ...Array(8 - a.length - b.length).fill('0'), ...b] : a;
    return du.slice(0, 4).map((x) => parseInt(x, 16).toString(16)).join(':') + '::/64';
  }
  const HO_SO = {
    K7M2QX: { trangThai: 'dang-xu-ly', daXoa: false },
    P4N8RT: { trangThai: 'da-xu-ly', daXoa: false },
    C4X9PW: { trangThai: 'moi', daXoa: true },     // đang trong thùng rác
  };
  async function tim(ma) { await Promise.resolve(); const h = HO_SO[ma]; return h && !h.daXoa ? h : null; }
  // ---- hết phần có sẵn ----
`;

const GIAI_78U = ma`
  const app = express();
  app.use(express.json());

  /* MỘT bộ đếm cho cả hai cửa: 3 lượt / 60 giây / mạng */
  const TOI_DA = 3, CUA_SO_MS = 60_000;
  const dem = new Map();
  function gioiHanTraCuu(req, res, next) {
    const khoa = khoaIp(req);                       // không đọc tiêu đề người gọi tự đặt
    const bayGio = Date.now();
    let o = dem.get(khoa);
    if (!o || bayGio - o.tu >= CUA_SO_MS) { o = { so: 0, tu: bayGio }; dem.set(khoa, o); }
    o.so += 1;
    if (o.so > TOI_DA) {
      res.set('Retry-After', '60');
      return res.status(429).json({ error: '${LOI_NHANH}' });
    }
    next();
  }

  const chuan = (s) => String(s || '').trim().toUpperCase();
  const dungDang = (m) => /^[A-Z0-9]{6}$/.test(m);

  app.get('/api/tra-cuu/:ma', gioiHanTraCuu, async (req, res) => {
    const m = chuan(req.params.ma);
    if (!dungDang(m)) return res.status(400).json({ error: '${LOI_MA}' });
    const h = await tim(m);
    if (!h) return res.status(404).json({ error: '${LOI_KHONG_THAY}' });
    res.json({ ma: m, trangThai: h.trangThai });
  });

  app.post('/api/tra-cuu/:ma/xin-xoa', gioiHanTraCuu, async (req, res) => {
    const m = chuan(req.params.ma);
    if (!dungDang(m)) return res.status(400).json({ error: '${LOI_MA}' });
    const h = await tim(m);
    if (!h) return res.status(404).json({ error: '${LOI_KHONG_THAY}' });
    res.json({ trangThai: 'pending' });
  });

  app.listen(4000);
`;

const YC = (ma, pin, ip, them = {}) => Object.assign({ method: 'POST', url: '/api/phong/mo', body: { ma, pin } }, ip ? { ip } : {}, them);
const GET = (m, ip, them = {}) => Object.assign({ method: 'GET', url: '/api/tra-cuu/' + m }, ip ? { ip } : {}, them);
const XOA = (m, ip, them = {}) => Object.assign({ method: 'POST', url: '/api/tra-cuu/' + m + '/xin-xoa' }, ip ? { ip } : {}, them);

module.exports = {
  n: 78,
  muc_tieu: [
    'Phân biệt mã tra cứu và mã PIN: mỗi thứ mở được gì, sinh ra thế nào, cất thế nào',
    'Tự tính số tổ hợp và thời gian dò từ mã nguồn, không chép con số trong chú thích',
    'Viết luồng mở phòng: cùng một câu lỗi, giành lượt theo hồ sơ trước khi kiểm PIN, mở đúng thì trả lượt',
    'Cho hai cửa cùng lộ một thông tin dùng chung một bộ đếm theo mạng'
  ],
  hoc: [
    { k: 'p', t: 'Gửi ý kiến xong, người dân cầm hai thứ: **mã tra cứu** 6 ký tự để xem tiến độ, và **mã PIN** 6 số để vào phòng trao đổi với cán bộ. Vì sao hai? Chú thích đầu `server/src/routes/chat.js`:' },
    { k: 'ma', ngon: 'js', t: ma`
       * VÌ SAO VÀO PHÒNG CHAT CẦN THÊM MÃ PIN:
       * Mã tra cứu chỉ 6 ký tự và dùng để XEM tiến độ — lộ ra cũng chỉ biết đơn đang
       * ở bước nào. Phòng chat thì khác: trong đó có câu hỏi nghiệp vụ của cán bộ,
       * lộ ra là lộ hướng xác minh, và kẻ bị tố giác có thể mạo danh người báo tin
       * để đánh lạc hướng.
       *
       * Nên phải có THÊM mã PIN 6 số, cấp một lần lúc gửi đơn, database chỉ giữ bản
       * băm (scrypt; ...).
    ` },
    { k: 'p', t: 'Đó là nguyên tắc **bảo vệ theo mức thiệt hại**: thứ lộ ra ít hại thì một lớp, thứ lộ ra hại nhiều thì thêm lớp.' },
    { k: 'bang', dau: ['', 'Mã tra cứu', 'Mã PIN'], dong: [
      ['Dạng', '6 ký tự chữ và số', '6 chữ số'],
      ['Sinh bằng', '`crypto.randomInt` trên một bảng chữ riêng', '`crypto.randomInt(100000, 1_000_000)`'],
      ['Cất trong CSDL', 'Nguyên văn, cột `UNIQUE` (phải tìm theo nó)', 'Chỉ bản băm scrypt có muối ([[76]])'],
      ['Mở được', 'Tiến độ, tóm tắt, xin xoá danh tính', 'Phòng trao đổi với cán bộ'],
      ['Chặn dò', 'Giới hạn theo mạng, dùng chung cho mọi cửa nhận mã', 'Theo mạng **và** theo hồ sơ']
    ] },

    { k: 'h', t: 'Sinh mã tra cứu' },
    { k: 'ma', ngon: 'js', t: ma`
      const CHARSET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

      /** Sinh mã tra cứu 6 ký tự (bỏ 0/O, 1/I/L) */
      export function generateTrackingCode(len = 6) {
        let code = '';
        for (let i = 0; i < len; i++) code += CHARSET[crypto.randomInt(CHARSET.length)];
        return code;
      }
    ` },
    { k: 'ds', t: [
      '**Bỏ ký tự dễ nhầm.** Người dân đọc mã qua điện thoại, chép tay lên giấy: `0` với `O`, `1` với `I` với `L` là nguồn lỗi thật.',
      '**`crypto.randomInt`, không `Math.random`.** Mã là thứ duy nhất đứng giữa người lạ và hồ sơ, nên phải đến từ bộ sinh ngẫu nhiên an toàn, và không lệch modulo ([[42]]).',
      '**Trùng thì CSDL chặn.** Cột `UNIQUE` là lớp cuối; gặp trùng thì sinh lại ([[74]]).'
    ] },
    { k: 'h', t: 'Tự đếm, đừng chép' },
    { k: 'p', t: 'Chú thích trong `server/src/routes/tracking.js` viết: “Mã tra cứu 6 ký tự cho khoảng 2 tỷ tổ hợp, nên dò mù toàn bộ là không thực tế.” Hãy tự đếm. `CHARSET` có bao nhiêu ký tự **khác nhau**? Mũ 6 lên được bao nhiêu? Con số 2 tỷ khớp với bảng chữ nào: bảng chữ dùng để **sinh** mã, hay biểu thức `[A-Z0-9]{6}` dùng để **kiểm dạng** mã người dân gõ vào?' },
    { k: 'p', t: 'Kết luận của chú thích vẫn đúng (dò mù không thực tế), nhưng con số thì phải tự tính lại mỗi lần dùng. Đó là lý do khoá học này không chép số liệu dự án như chân lý: chú thích viết một lần, mã sửa nhiều lần. Bài 78t2 cho bạn tính cả hai.' },
    { k: 'p', t: 'Còn một điểm tinh tế: kẻ dò không cần trúng **một** mã định trước. Trúng mã **bất kỳ** đã là đọc được tiến độ hồ sơ của người khác. Hệ thống đã cấp càng nhiều mã thì mỗi lần đoán càng dễ trúng. Bức tường thật là **giới hạn số lần thử**, không phải độ dài mã.' },
    { k: 'ma', ngon: 'js', t: ma`
      const gioiHanTraCuu = rateLimit({
        windowMs: 60_000,
        max: 30,
        standardHeaders: true,
        legacyHeaders: false,
        keyGenerator: (req) => khoaIp(req),   // IPv6 gom /64 (P87)
        message: { error: 'Bạn tra cứu quá nhanh. Vui lòng thử lại sau một phút.' },
      });

      router.get('/:code', gioiHanTraCuu, async (req, res) => { ... });
      router.post('/:code/request-deletion', gioiHanTraCuu, async (req, res) => { ... });
    ` },
    { k: 'ds', t: [
      '**Khoá theo mạng đã chuẩn hoá**: `khoaIp` lấy từ `req.ip` và gom IPv6 về dải /64 ([[60]]). “IP chỉ lấy từ `req.ip`.”',
      '**Hai cửa, một bộ đếm.** Xin xoá cũng trả lời được câu “mã này có thật không” (404 hay không). Chú thích ghi: “Dùng chung MỘT bộ đếm để hai cửa cộng lại vẫn chỉ 30 lượt/phút/mạng, không thành 60.” Mỗi cửa mới lộ cùng một thông tin là phải gắn vào **cùng** bộ đếm.',
      '**Câu trả lời như nhau.** Hồ sơ trong thùng rác trả cùng câu 404 với mã không có.'
    ] },

    { k: 'h', t: 'Mở phòng bằng PIN: hai lớp đếm' },
    { k: 'p', t: 'PIN chỉ có chín trăm nghìn khả năng (từ 100000 tới 999999). Băm chậm chỉ để lỡ lộ bảng thì không dò ra ngay; chặn dò trực tuyến là việc của **bộ đếm**. Route mở phòng bắt đầu bằng một luật về câu trả lời:' },
    { k: 'ma', ngon: 'js', t: ma`
      /* Trả về CÙNG MỘT thông báo cho cả "không có mã" lẫn "sai PIN".
         Nếu tách riêng, kẻ xấu dò được mã tra cứu nào có thật rồi mới tập trung
         dò PIN cho mã đó. */
      const loiChung = { error: 'Mã tra cứu hoặc mã PIN không đúng.' };
    ` },
    { k: 'p', t: 'Lớp 1 là 5 lần thử mỗi 15 phút cho mỗi mạng (lúc viết bài). Một mình lớp này không đủ, chú thích đầu `server/src/lib/khoa-mo-phong.js` giải thích:' },
    { k: 'ma', ngon: 'js', t: ma`
       * VÌ SAO: giới hạn cũ chỉ theo IP (5 lần/15 phút). Kẻ đã biết mã tra cứu của
       * một hồ sơ thuê 1.000 IP là thử ~20.000 PIN mỗi giờ, trung bình chưa tới một
       * ngày ra PIN — vào phòng là đọc câu hỏi nghiệp vụ của cán bộ và mạo danh người
       * tố giác. Bật IPv6 thì mỗi máy có hàng tỷ địa chỉ. Đếm theo HỒ SƠ thì đổi bao
       * nhiêu IP cũng chung một bộ đếm: 10 lần/24 giờ -> dò hết 900.000 PIN mất hàng
       * trăm năm.
    ` },
    { k: 'p', t: 'Lớp 2 đếm theo **hồ sơ**: giành lượt trước, kiểm PIN sau, mở đúng thì trả lượt.' },
    { k: 'ma', ngon: 'js', t: ma`
      export async function datLuotThu(pool, submissionId) {
        await pool.query(
          \`INSERT INTO khoa_mo_phong (submission_id, so_lan, dem_tu) VALUES (?, 0, NOW())
           ON DUPLICATE KEY UPDATE submission_id = submission_id\`,
          [submissionId]
        );
        const [kq] = await pool.query(
          \`UPDATE khoa_mo_phong
              SET so_lan = CASE WHEN dem_tu <= NOW() - INTERVAL ? HOUR THEN 1 ELSE so_lan + 1 END,
                  dem_tu = CASE WHEN dem_tu <= NOW() - INTERVAL ? HOUR THEN NOW() ELSE dem_tu END
            WHERE submission_id = ? AND (so_lan < ? OR dem_tu <= NOW() - INTERVAL ? HOUR)\`,
          [CUA_SO_GIO, CUA_SO_GIO, submissionId, NGUONG_THU_SAI, CUA_SO_GIO]
        );
        return kq.affectedRows === 1;
      }

      /** Mở đúng PIN: trả lại lượt vừa giành — chỉ lần sai mới bị tính. */
      export async function traLuotThu(pool, submissionId) {
        await pool.query(
          'UPDATE khoa_mo_phong SET so_lan = so_lan - 1 WHERE submission_id = ? AND so_lan > 0',
          [submissionId]
        );
      }
    ` },
    { k: 'ds', t: [
      '**Giành trước, kiểm sau.** Kiểm PIN tốn vài chục mili giây; nếu kiểm trước rồi mới cộng lần sai thì một nghìn yêu cầu gửi dồn đều thấy “chưa tới ngưỡng”. Ở đây mỗi lượt phải giành được chỗ bằng **một** câu `UPDATE` có điều kiện, rồi đọc `affectedRows` ([[72]]).',
      '**Cửa sổ hết hạn thì mở cửa sổ mới ngay trong cùng câu.** Tách thành câu “đặt lại” riêng thì hai lượt song song có thể cùng đặt lại, xoá mất lượt của nhau. (Thứ tự gán trái sang phải của MySQL: [[72]].)',
      '**Mở đúng thì trả lượt.** Không trả thì người dân mở phòng nhiều lần trong ngày tự khoá chính mình.',
      '**Thiếu bảng thì không mở phòng** (503), nhưng tra cứu tiến độ vẫn chạy: không đếm được lần thử thì không cho thử ([[72]], [[73]]).'
    ] },
    { k: 'luat', t: '“Mọi giới hạn đếm phải atomic.” Và đếm theo **thứ kẻ tấn công không đổi được**: đổi IP thì dễ, đổi hồ sơ mình muốn vào thì không.' },
    { k: 'canh', t: 'Đánh đổi đã chấp nhận: ai biết mã tra cứu cố tình nhập sai đủ ngưỡng là khoá được phòng của người thật, tối đa một cửa sổ (24 giờ lúc viết bài). Hệ thống không phân biệt được người thật với kẻ dò, vì cả hai chỉ có mã tra cứu và PIN. Để kẻ dò thử tiếp thì lộ hướng xác minh; khoá có hạn thì chỉ phiền. Bù lại: tra cứu tiến độ vẫn chạy, cán bộ thấy cảnh báo trong khung trao đổi và vẫn nhắn vào được.' },
    { k: 'p', t: 'Đúng PIN thì máy chủ cấp một **vé** JWT ngắn hạn, ghim thuật toán `HS256` và mục đích `chat_reporter` ([[63]]). Mọi việc trong phòng (nhắn tin, bổ sung thông tin) kiểm vé chứ không hỏi lại PIN; vé hết hạn thì vào lại bằng PIN.' },
    { k: 'du-an', t: 'Đọc các giới hạn của hai tệp, ghi “lúc viết bài là …” cho từng con số: `grep -n "rateLimit({" -A6 server/src/routes/tracking.js server/src/routes/chat.js`. Rồi tự đếm bảng chữ: `node -e "console.log(new Set(\'ABCDEFGHJKMNPQRSTUVWXYZ23456789\').size)"` và so với chú thích trong `tracking.js`.' }
  ],
  lam: [
    { k: 'thu', id: '78t', loai: 'express',
      de: 'Viết `POST /api/phong/mo` nhận `{ ma, pin }`. Có sẵn `timHoSo(ma)` → `{ id, coPin }` hay `null`; `kiemPin(id, pin)`; `datLuotThu(id)` → `true`/`false` (ngưỡng bài tập 3 lần sai), có thể ném lỗi `code === \'ER_NO_SUCH_TABLE\'`; `traLuotThu(id)`; `kyVe(id)`. Theo thứ tự: `ma` cắt khoảng trắng, đổi chữ hoa, không khớp `/^[A-Z0-9]{6}$/` → 400 `{ error: \'' + LOI_MA + '\' }`; `pin` cắt khoảng trắng, không khớp `/^\\d{6}$/` → 400 `{ error: \'' + LOI_PIN + '\' }`; không có hồ sơ → 401 `{ error: \'' + LOI_CHUNG + '\' }`; hồ sơ không có PIN → 400 `{ error: \'' + LOI_KHONG_PIN + '\' }`; **giành lượt** (thiếu bảng → 503 `{ error: \'' + LOI_503 + '\' }`; hết lượt → 429 `{ error: \'' + LOI_KHOA + '\' }`); **rồi mới** kiểm PIN: sai → 401 cùng câu chung; đúng → `traLuotThu`, trả 200 `{ ve }`. Lỗi khác → 500 `{ error: \'' + LOI_500 + '\' }`.',
      mau: NEN_78T + '\n' + ma`
        const app = express();
        app.use(express.json());
        const thuSai = new Map();   // đếm lần sai theo IP

        app.post('/api/phong/mo', async (req, res) => {
          const { ma, pin } = req.body;
          const hs = await timHoSo(ma);
          if (!hs) return res.status(404).json({ error: 'Không có mã tra cứu này.' });
          if ((thuSai.get(req.ip) || 0) >= 3) return res.status(429).json({ error: '${LOI_KHOA}' });
          if (!(await kiemPin(hs.id, pin))) {
            thuSai.set(req.ip, (thuSai.get(req.ip) || 0) + 1);
            return res.status(401).json({ error: 'Sai mã PIN.' });
          }
          res.json({ ve: kyVe(hs.id) });
        });

        app.listen(4000);
      `,
      giai: NEN_78T + '\n' + GIAI_78T,
      giai_thich: 'Bản mẫu đếm lần sai theo **IP**: kẻ dò đổi mạng là có lượt mới, nên sau ba lần sai từ ba mạng, lần thứ tư vẫn được thử. Nó trả 404 “không có mã” khác hẳn 401 “sai PIN”, nên kẻ dò biết ngay mã nào có thật. Nó kiểm PIN **trước** rồi mới cộng: gửi dồn cùng lúc là cùng đọc “chưa tới ngưỡng”. Không chuẩn hoá mã người dân gõ, không xử lý hồ sơ không có PIN, và thiếu bảng thì treo. Bản đúng: kiểm dạng, một câu lỗi chung, giành lượt theo **hồ sơ** trước khi kiểm, mở đúng thì trả lượt. Để ý ca cuối: mở đúng lần thứ tư vẫn được, vì mỗi lần mở đúng đã trả lượt.',
      goi_y: ['Tách bước giành lượt vào `try { duocThu = await datLuotThu(hs.id); } catch (e) { if (e.code !== \'ER_NO_SUCH_TABLE\') throw e; return res.status(503)… }`.', 'Đặt `const loiChung = { error: … }` một lần, dùng cho cả “không có hồ sơ” và “sai PIN”.', 'Bọc cả route trong `try/catch` và chuyển lỗi lạ cho `next(err)`; trạm lỗi bốn tham số trả 500.'],
      mau_yc: [
        { method: 'POST', url: '/api/phong/mo', body: { ma: 'k7m2qx ', pin: '482915' }, ten: 'mở đúng' },
        { method: 'POST', url: '/api/phong/mo', body: { ma: 'P4N8RT', pin: '000000' }, ten: 'sai PIN' },
        { method: 'POST', url: '/api/phong/mo', body: { ma: 'ZZZZZZ', pin: '000000' }, ten: 'mã không có' },
        { method: 'POST', url: '/api/phong/mo', body: { ma: 'T8J6PB', pin: '615083' }, ten: 'thiếu bảng' }
      ],
      kiem: [
        { yeu_cau: YC('k7m2qx ', '482915'), trang_thai: 200, json_co: { ve: 've-1' }, bao: 'Chuẩn hoá mã người dân gõ.' },
        { yeu_cau: YC('K7M2QX', '12345'), trang_thai: 400, json_co: { error: LOI_PIN } },
        { yeu_cau: { method: 'POST', url: '/api/phong/mo' }, trang_thai: 400, json_co: { error: LOI_MA }, bao: 'Không có thân yêu cầu.' },
        { yeu_cau: YC('ZZZZZZ', '000000'), trang_thai: 401, json_co: { error: LOI_CHUNG }, bao: 'Mã không có: cùng câu với sai PIN.' },
        { yeu_cau: YC('P4N8RT', '000001', '198.51.100.1'), trang_thai: 401, json_co: { error: LOI_CHUNG } },
        { yeu_cau: YC('P4N8RT', '000002', '198.51.100.2'), trang_thai: 401, json_co: { error: LOI_CHUNG } },
        { yeu_cau: YC('P4N8RT', '000003', '198.51.100.3'), trang_thai: 401, json_co: { error: LOI_CHUNG } },
        { yeu_cau: YC('P4N8RT', '730264', '198.51.100.4'), trang_thai: 429, json_co: { error: LOI_KHOA }, bao: 'Ba lần sai từ ba mạng khác nhau: hồ sơ đã hết lượt, kể cả với PIN đúng.' },
        { yeu_cau: YC('W6D4KC', '111111'), trang_thai: 400, json_co: { error: LOI_KHONG_PIN } },
        { yeu_cau: YC('T8J6PB', '615083'), trang_thai: 503, json_co: { error: LOI_503 }, khong_co_chu: 'khoa_mo_phong', bao: 'Không đếm được thì không cho thử; không lộ tên bảng.' },
        { yeu_cau: YC('K7M2QX', '482915', '203.0.113.20'), trang_thai: 200, json_co: { ve: 've-1' } },
        { yeu_cau: YC('K7M2QX', '482915', '203.0.113.21'), trang_thai: 200, json_co: { ve: 've-1' } },
        { yeu_cau: YC('K7M2QX', '482915', '203.0.113.22'), trang_thai: 200, json_co: { ve: 've-1' }, bao: 'Lần mở đúng thứ tư vẫn được: mở đúng thì trả lượt.' }
      ] },
    { k: 'thu', id: '78t2', loai: 'js',
      de: 'Tự tính thay vì chép. Viết hai hàm. `soToHop(bangChu, doDai)`: số ký tự **khác nhau** trong `bangChu`, mũ `doDai`. `gioDo(soKhaNang, luotMoiGio)`: trung bình phải thử **một nửa** số khả năng mới trúng; trả `{ gio, nam }` với `gio = Math.round(soKhaNang / 2 / luotMoiGio)` và `nam` là `gio / 8760` làm tròn **một** chữ số thập phân; `luotMoiGio` không phải số dương thì trả `null` (không dò được). Ca kiểm dùng chính các con số trong mã: bảng chữ `CHARSET`, biểu thức kiểm dạng `[A-Z0-9]`, PIN từ `randomInt(100000, 1_000_000)`.',
      mau: ma`
        function soToHop(bangChu, doDai) {
          return bangChu.length ** doDai;
        }

        function gioDo(soKhaNang, luotMoiGio) {
          const gio = Math.round(soKhaNang / luotMoiGio);
          return { gio, nam: gio / 8760 };
        }

        console.log(soToHop('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 6));
      `,
      giai: GIAI_78T2 + '\n' + ma`
        const sinh = soToHop('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 6);
        const kiemDang = soToHop('ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', 6);
        console.log('mã có thể được cấp:', sinh.toLocaleString('vi-VN'));
        console.log('chuỗi qua được kiểm dạng:', kiemDang.toLocaleString('vi-VN'));
        console.log('PIN, 1000 mạng x 20 lượt/giờ:', gioDo(900000, 20000));
        console.log('PIN, 10 lượt mỗi 24 giờ theo hồ sơ:', gioDo(900000, 10 / 24));
      `,
      giai_thich: 'Bản mẫu đếm cả ký tự lặp (bảng chữ `AAB` thành 3 thay vì 2), quên rằng trung bình chỉ cần thử nửa không gian, và không làm tròn năm. Kết quả của lời giải: mã có thể được cấp là 31 mũ 6, chưa tới chín trăm triệu; con số “khoảng 2 tỷ” trong chú thích là 36 mũ 6, số chuỗi qua được biểu thức kiểm dạng. Với PIN: một nghìn mạng, mỗi mạng 5 lần mỗi 15 phút, chỉ cần khoảng một ngày; đếm theo hồ sơ thì hơn một trăm năm. Hai lớp đếm khác nhau ở **chỗ đặt bộ đếm**, không ở độ dài mã.',
      goi_y: ['`new Set([...bangChu]).size` đếm ký tự khác nhau.', '`Math.round((gio / 8760) * 10) / 10` làm tròn một chữ số thập phân.', '`if (!(luotMoiGio > 0)) return null;` bắt cả 0, số âm, `NaN`.'],
      kiem: [
        { goi: 'soToHop', vao: ['ABCDEFGHJKMNPQRSTUVWXYZ23456789', 6], ra: 887503681, bao: 'Bảng chữ sinh mã (31 ký tự).' },
        { goi: 'soToHop', vao: ['ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', 6], ra: 2176782336, bao: 'Bảng chữ của biểu thức kiểm dạng (36 ký tự).' },
        { goi: 'soToHop', vao: ['AAB', 2], ra: 4, bao: 'Ký tự lặp chỉ tính một lần.' },
        { goi: 'gioDo', vao: [900000, 20000], ra: { gio: 23, nam: 0 } },
        { goi: 'gioDo', vao: [900000, 10 / 24], ra: { gio: 1080000, nam: 123.3 } },
        { goi: 'gioDo', vao: [887503681, 1800], ra: { gio: 246529, nam: 28.1 } },
        { goi: 'gioDo', vao: [2176782336, 1800], ra: { gio: 604662, nam: 69 } },
        { goi: 'gioDo', vao: [100, 0], ra: null }
      ] },
    { k: 'tu-luan', id: '78v', de: 'Người vận hành đề nghị: “Người dân hay quên PIN. Cho phép mở phòng chỉ bằng mã tra cứu, nhưng giới hạn 3 lần mỗi ngày theo IP.” Xét đề nghị này theo ba mối đe doạ và theo những gì phòng trao đổi chứa. Đề xuất một cách giúp người quên PIN mà không hạ lớp bảo vệ (6–10 dòng).',
      goi_y: 'Bỏ PIN thì mã tra cứu (thứ được thiết kế để lộ cũng ít hại) thành chìa khoá phòng chứa câu hỏi nghiệp vụ: người bị tố giác thấy phiếu tiếp nhận là vào đọc hướng xác minh và mạo danh người báo. Giới hạn theo IP không cứu: đổi mạng là có lượt mới. Cách giúp người quên PIN: cán bộ chủ động nhắn qua kênh đã xác minh (số điện thoại đã xác minh, với tin có danh tính), hoặc người dân đến trực ban; với tin ẩn danh thì chấp nhận mất kênh trao đổi, vì không có cách xác minh nào không làm lộ người gửi. Ghi rõ đánh đổi.' }
  ],
  kiem: [
    { id: '78a', hoi: 'Vì sao vào phòng trao đổi phải có thêm PIN dù đã có mã tra cứu?', chon: ['Phòng chứa câu hỏi nghiệp vụ của cán bộ: lộ là lộ hướng xác minh và bị mạo danh; mã tra cứu chỉ để xem tiến độ', 'Cho mã dài thêm', 'Vì người dân hay quên mã tra cứu', 'Vì luật bắt buộc'], dung: 0, giai: 'Bảo vệ theo mức thiệt hại.' },
    { id: '78b', hoi: 'Bảng chữ sinh mã tra cứu bỏ `0`, `O`, `1`, `I`, `L` để làm gì?', chon: ['Tăng số tổ hợp', 'Giấu mã khỏi kẻ dò', 'Người dân đọc, chép lại không nhầm', 'Cho mã ngắn hơn'], dung: 2, giai: 'Bỏ bớt ký tự còn làm **giảm** số tổ hợp.' },
    { id: '78c', hoi: 'Mở phòng: mã không có và PIN sai trả cùng một câu. Vì sao?', chon: ['Cho gọn mã', 'Tách ra thì kẻ dò biết mã nào có thật rồi tập trung dò PIN cho mã đó', 'Vì máy chủ không phân biệt được hai lỗi', 'Để cán bộ dễ đọc nhật ký'], dung: 1, giai: 'Không cho kẻ dò một lời gợi ý nào.' },
    { id: '78d', hoi: 'Đã giới hạn số lần thử theo IP, vì sao còn cần đếm theo hồ sơ?', chon: ['Cho chắc ăn', 'Vì IP tính sai', 'Vì giới hạn theo IP không atomic', 'Thuê nhiều IP hay đổi địa chỉ IPv6 là có lượt mới trên cùng hồ sơ; đếm theo hồ sơ thì đổi IP không thêm lượt'], dung: 3, giai: 'Đếm theo thứ kẻ tấn công không đổi được.' },
    { id: '78e', hoi: 'Vì sao phải giành lượt **trước** khi kiểm PIN?', chon: ['Kiểm PIN nhanh hơn giành lượt', 'Cho dễ viết', 'Để ít câu SQL hơn', 'Kiểm trước, cộng sau thì các yêu cầu gửi dồn cùng lúc đều thấy “chưa tới ngưỡng” và đều được kiểm'], dung: 3, giai: '“Mọi giới hạn đếm phải atomic.”' },
    { id: '78f', hoi: 'Bỏ bước “mở đúng thì trả lượt” thì sao?', chon: ['Không sao', 'Người dân mở phòng nhiều lần trong ngày tự khoá chính mình', 'Kẻ dò có thêm lượt', 'PIN bị lộ'], dung: 1, giai: 'Chỉ lần sai mới đáng bị tính.' },
    { id: '78g', hoi: 'Kẻ biết mã tra cứu cố tình nhập sai đủ ngưỡng. Dự án chấp nhận hậu quả nào?', chon: ['Không có hậu quả gì', 'Phòng bị khoá vĩnh viễn', 'Phòng của người thật bị khoá tối đa một cửa sổ; tra cứu vẫn chạy, cán bộ thấy cảnh báo', 'PIN của người thật bị đổi'], dung: 2, giai: 'Để kẻ dò thử tiếp còn tệ hơn.' },
    { id: '78h', hoi: 'Tra cứu và xin xoá dùng chung **một** bộ đếm theo mạng. Vì sao?', chon: ['Cả hai cửa đều trả lời được “mã này có thật không”; hai bộ đếm riêng là kẻ dò được gấp đôi lượt', 'Cho tiết kiệm bộ nhớ', 'Vì Express không cho hai bộ đếm', 'Để người dân khỏi nhầm'], dung: 0, giai: 'Mỗi cửa mới lộ cùng một thông tin thì gắn vào cùng bộ đếm.' }
  ],
  them: [
    { k: 'thu', id: '78u', loai: 'express', cao: true,
      de: 'Hai cửa, một bộ đếm. Có sẵn `khoaIp(req)` (IPv4 giữ nguyên, IPv6 gom về dải /64) và `tim(ma)` → hồ sơ hay `null` (hồ sơ trong thùng rác cũng `null`). Viết middleware `gioiHanTraCuu`: **3 lượt mỗi 60 giây** cho mỗi khoá `khoaIp(req)`; vượt thì tiêu đề `Retry-After: 60` và 429 `{ error: \'' + LOI_NHANH + '\' }`. Gắn **cùng** middleware đó vào hai route, trước mọi việc khác. `GET /api/tra-cuu/:ma`: cắt khoảng trắng, đổi chữ hoa; sai dạng `/^[A-Z0-9]{6}$/` → 400 `{ error: \'' + LOI_MA + '\' }`; không thấy → 404 `{ error: \'' + LOI_KHONG_THAY + '\' }`; thấy → `{ ma, trangThai }`. `POST /api/tra-cuu/:ma/xin-xoa`: kiểm như trên; thấy → `{ trangThai: \'pending\' }`.',
      mau: NEN_78U + '\n' + ma`
        const app = express();
        app.use(express.json());

        function taoGioiHan() {
          const dem = new Map();
          return (req, res, next) => {
            const ip = req.headers['x-forwarded-for'] || req.ip;
            dem.set(ip, (dem.get(ip) || 0) + 1);
            if (dem.get(ip) > 3) return res.status(429).json({ error: '${LOI_NHANH}' });
            next();
          };
        }

        app.get('/api/tra-cuu/:ma', taoGioiHan(), async (req, res) => {
          const h = await tim(req.params.ma);
          if (!h) return res.status(404).json({ error: '${LOI_KHONG_THAY}' });
          res.json({ ma: req.params.ma, trangThai: h.trangThai });
        });

        app.post('/api/tra-cuu/:ma/xin-xoa', taoGioiHan(), async (req, res) => {
          const h = await tim(req.params.ma);
          if (!h) return res.status(404).json({ error: '${LOI_KHONG_THAY}' });
          res.json({ trangThai: 'pending' });
        });

        app.listen(4000);
      `,
      giai: NEN_78U + '\n' + GIAI_78U,
      giai_thich: 'Bản mẫu gọi `taoGioiHan()` **hai lần**, tạo hai bộ đếm: tra cứu 3 lần, xin xoá thêm 3 lần, mỗi mạng được 6 lần hỏi “mã này có thật không”. Nó tin `X-Forwarded-For`, nên đổi tiêu đề là có bộ đếm mới. Nó đếm IPv6 theo địa chỉ đầy đủ: điện thoại đổi địa chỉ trong dải /64 là thoát. Và không có `Retry-After`. Bản đúng tạo **một** middleware, gắn vào cả hai route, khoá bằng `khoaIp(req)`.',
      goi_y: ['Một `Map` khoá → `{ so, tu }`; hết 60 giây thì mở cửa sổ mới.', 'Khai `function gioiHanTraCuu(req, res, next) { … }` một lần rồi viết `app.get(\'/api/tra-cuu/:ma\', gioiHanTraCuu, …)` và `app.post(…, gioiHanTraCuu, …)`.', '`res.set(\'Retry-After\', \'60\')` trước khi trả 429.'],
      mau_yc: [
        { method: 'GET', url: '/api/tra-cuu/k7m2qx', ten: 'tra cứu' },
        { method: 'POST', url: '/api/tra-cuu/K7M2QX/xin-xoa', ten: 'xin xoá' },
        { method: 'GET', url: '/api/tra-cuu/C4X9PW', ten: 'thùng rác' }
      ],
      kiem: [
        { yeu_cau: GET('k7m2qx', '203.0.113.10'), trang_thai: 200, json_co: { ma: 'K7M2QX', trangThai: 'dang-xu-ly' } },
        { yeu_cau: XOA('K7M2QX', '203.0.113.10'), trang_thai: 200, json_co: { trangThai: 'pending' } },
        { yeu_cau: GET('ZZZZZZ', '203.0.113.10'), trang_thai: 404, json_co: { error: LOI_KHONG_THAY } },
        { yeu_cau: GET('P4N8RT', '203.0.113.10'), trang_thai: 429, json_co: { error: LOI_NHANH }, tieu_de: { 'retry-after': '60' }, bao: 'Lượt thứ tư trên tổng hai cửa: bị chặn.' },
        { yeu_cau: XOA('P4N8RT', '203.0.113.10', { headers: { 'x-forwarded-for': '198.51.100.99' } }), trang_thai: 429, json_co: { error: LOI_NHANH }, bao: 'Đổi tiêu đề không có bộ đếm mới.' },
        { yeu_cau: GET('P4N8RT', '198.51.100.7'), trang_thai: 200, json_co: { ma: 'P4N8RT', trangThai: 'da-xu-ly' }, bao: 'Mạng khác: bộ đếm khác.' },
        { yeu_cau: GET('abc', '198.51.100.7'), trang_thai: 400, json_co: { error: LOI_MA } },
        { yeu_cau: GET('C4X9PW', '198.51.100.7'), trang_thai: 404, json_co: { error: LOI_KHONG_THAY }, bao: 'Thùng rác: trả như không có.' },
        { yeu_cau: XOA('K7M2QX', '198.51.100.7'), trang_thai: 429, json_co: { error: LOI_NHANH } },
        { yeu_cau: GET('K7M2QX', '2001:db8::7'), trang_thai: 200, json_co: { ma: 'K7M2QX' } },
        { yeu_cau: GET('K7M2QX', '2001:db8::8'), trang_thai: 200, json_co: { ma: 'K7M2QX' } },
        { yeu_cau: XOA('K7M2QX', '2001:db8:0:0:abcd::1'), trang_thai: 200, json_co: { trangThai: 'pending' } },
        { yeu_cau: GET('K7M2QX', '2001:db8::9'), trang_thai: 429, json_co: { error: LOI_NHANH }, bao: 'Bốn địa chỉ khác nhau nhưng cùng dải /64: cùng một bộ đếm.' },
        { yeu_cau: GET('K7M2QX', '2001:db8:0:1::7'), trang_thai: 200, json_co: { ma: 'K7M2QX' }, bao: 'Dải /64 khác.' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'OWASP: Authentication Cheat Sheet (chống dò, thông báo lỗi chung)', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html', loai: 'doc' },
      { ten: 'express-rate-limit: tài liệu', url: 'https://express-rate-limit.mintlify.app/', loai: 'doc' },
      { ten: 'Node.js: crypto.randomInt', url: 'https://nodejs.org/api/crypto.html#cryptorandomintmin-max-callback', loai: 'doc' },
      { ten: 'YouTube: brute force và rate limiting (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=brute+force+rate+limiting+explained', loai: 'video' }
    ] }
  ]
};
