'use strict';
const vm = require('vm');
const { ma } = require('../../cong-cu');

/* Bộ ký GIẢ LẬP dùng chung: chạy trong trình duyệt khi chấm, và chạy ở đây (Node) để tính sẵn vé mẫu */
const KY_GIA = ma`
  /* Chữ ký GIẢ LẬP cho bài tập. Máy chủ thật dùng JWT ký HMAC-SHA256 bằng JWT_SECRET (63). */
  const BI_MAT = 'bi-mat-gia-lap-chi-de-hoc';
  function bamGia(s) {
    let h = 2166136261;
    for (const c of BI_MAT + s) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; }
    return h.toString(16);
  }
  function ky(duLieu) {
    const t = btoa(JSON.stringify(duLieu));
    return t + '.' + bamGia(t);
  }
  /* Trả dữ liệu đã ký; chữ ký sai hay chuỗi hỏng thì NÉM LỖI */
  function docChuKy(chuoi) {
    const [t, c, du] = String(chuoi).split('.');
    if (!t || !c || du !== undefined || bamGia(t) !== c) throw new Error('chữ ký sai');
    return JSON.parse(atob(t));
  }
`;

const hop = { btoa: (s) => Buffer.from(s, 'binary').toString('base64'), atob: (s) => Buffer.from(s, 'base64').toString('binary') };
vm.createContext(hop);
vm.runInContext(KY_GIA + '\nthis.ky = ky;', hop);
const ky = hop.ky;

const BAY = 1767225600;
const P = {
  cham: ky({ purpose: 'mo_form', iat: BAY - 125, jti: 'p1' }),
  nhanh: ky({ purpose: 'mo_form', iat: BAY - 4, jti: 'p2' }),
  bien: ky({ purpose: 'mo_form', iat: BAY - 15, jti: 'p3' }),
  satBien: ky({ purpose: 'mo_form', iat: BAY - 14, jti: 'p4' }),
  tuongLai: ky({ purpose: 'mo_form', iat: BAY + 30, jti: 'p5' }),
  cu: ky({ purpose: 'mo_form', iat: BAY - 90000, jti: 'p6' }),
  khac: ky({ purpose: 'cong_vao', iat: BAY - 100, jti: 'p7' })
};
/* Bot sửa iat cho trông như điền lâu, giữ nguyên chữ ký cũ */
P.sua = Buffer.from(JSON.stringify({ purpose: 'mo_form', iat: BAY - 400, jti: 'p2' })).toString('base64') + '.' + P.nhanh.split('.')[1];

const VE1 = ky({ purpose: 'cong_vao', jti: 've1' });
const VE2 = ky({ purpose: 'cong_vao', jti: 've2' });
const VE_KHAC = ky({ purpose: 'mo_form', jti: 've1' });
const VE1_SUA = Buffer.from(JSON.stringify({ purpose: 'cong_vao', jti: 've9' })).toString('base64') + '.' + VE1.split('.')[1];

const LOI_XAC_MINH = 'Xác minh không thành công, bà con tải lại trang và thử lại.';
const LOI_CAN_VE = 'Phiên xác minh đã hết hạn. Bà con tải lại trang để xác minh lại.';
const LOI_NHIEU_MA = 'Lượt xác minh này đã xin đủ số mã. Bà con xác minh lại để xin tiếp.';

const CO_SAN_79T = ma`
  // ---- có sẵn, giữ nguyên ----
  /* Cloudflare giả: mỗi kịch bản là một kiểu trả lời của siteverify */
  function taoCloudflare(kichBan, soLan) {
    return async function goi(token) {
      soLan.n += 1;
      await Promise.resolve();
      if (kichBan === 'dung') return { success: true };
      if (kichBan === 'chuoi') return { success: 'true' };
      if (kichBan === 'so') return { success: 1 };
      if (kichBan === 'rong') return {};
      if (kichBan === 'null') return null;
      if (kichBan === 'het-gio') throw new Error('The operation was aborted due to timeout');
      if (kichBan === 'html') throw new SyntaxError('Unexpected token < in JSON');
      return { success: false, 'error-codes': ['invalid-input-response'] };
    };
  }
  async function thu(token, kichBan) {
    const soLan = { n: 0 };
    const ketQua = await kiemTurnstile(token, taoCloudflare(kichBan, soLan));
    return { ketQua, soLanGoi: soLan.n };
  }
  const thuDai = (doDai, kichBan) => thu('x'.repeat(doDai), kichBan);
  // ---- hết phần có sẵn ----
`;

const GIAI_79T = ma`
  async function kiemTurnstile(token, goi) {
    if (typeof token !== 'string' || !token || token.length > 2048) return { ok: false, ly: 'thieu' };
    let data;
    try {
      data = await goi(token);
    } catch {
      return { ok: false, ly: 'khong-kiem-duoc' };   // không kiểm được thì KHÔNG cho qua
    }
    if (data?.success === true) return { ok: true };  // allow-list: đúng boolean true
    return { ok: false, ly: 'that-bai' };
  }
`;

const CO_SAN_79T2 = '// ---- có sẵn, giữ nguyên ----\n' + KY_GIA + ma`
  const docThoiGian = (giay) => (giay >= 60 ? \`\${Math.floor(giay / 60)} phút \${giay % 60} giây\` : \`\${giay} giây\`);
  // ---- hết phần có sẵn ----
`;

const GIAI_79T2 = ma`
  const NGUONG_GIAY = 15, HAN_PHIEU = 86400;

  function danhGia(than, bayGio) {
    const phieu = than?.phieuMoForm;                 // KHÔNG đọc thời gian trình duyệt tự báo
    if (typeof phieu !== 'string' || !phieu) return { nghiMay: true, giay: null, ghiChu: 'Không có phiếu mở form' };
    let p;
    try { p = docChuKy(phieu); } catch { return { nghiMay: true, giay: null, ghiChu: 'Phiếu không hợp lệ' }; }
    if (p?.purpose !== 'mo_form' || !Number.isFinite(p.iat)) return { nghiMay: true, giay: null, ghiChu: 'Phiếu không hợp lệ' };
    if (bayGio - p.iat > HAN_PHIEU) return { nghiMay: true, giay: null, ghiChu: 'Phiếu đã hết hạn' };
    const giay = Math.max(0, bayGio - p.iat);
    if (giay < NGUONG_GIAY) return { nghiMay: true, giay, ghiChu: 'Điền xong trong ' + docThoiGian(giay) + ' — nghi máy tự động' };
    return { nghiMay: false, giay, ghiChu: '' };
  }
`;

const NEN_79U = ma`
  const express = require('express');
  // ---- có sẵn, giữ nguyên ----
` + KY_GIA + ma`
  /* Cloudflare giả: mỗi token tt-1, tt-2, tt-3 dùng được MỘT lần; tt-loi làm Cloudflare hết giờ */
  const daDung = new Set();
  async function xacMinhCloudflare(token) {
    await Promise.resolve();
    if (token === 'tt-loi') throw new Error('The operation was aborted due to timeout');
    if (['tt-1', 'tt-2', 'tt-3'].includes(token) && !daDung.has(token)) { daDung.add(token); return { success: true }; }
    return { success: false };
  }
  let soVe = 0;
  const capVe = () => ky({ purpose: 'cong_vao', jti: 've' + (++soVe) });
  // ---- hết phần có sẵn ----
`;

const GIAI_79U = ma`
  const app = express();
  app.use(express.json());

  app.post('/api/cong-vao', async (req, res) => {
    const token = req.body?.turnstile;
    const loi = { error: '${LOI_XAC_MINH}' };
    if (typeof token !== 'string' || !token || token.length > 2048) return res.status(400).json(loi);
    let data;
    try { data = await xacMinhCloudflare(token); } catch { return res.status(400).json(loi); }
    if (data?.success !== true) return res.status(400).json(loi);
    res.json({ ve: capVe() });
  });

  /* Vé hợp lệ: đúng chữ ký VÀ đúng mục đích. Trả dữ liệu vé hay null */
  function docVe(ve) {
    if (typeof ve !== 'string' || !ve) return null;
    try {
      const p = docChuKy(ve);
      return p?.purpose === 'cong_vao' && typeof p.jti === 'string' ? p : null;
    } catch {
      return null;
    }
  }

  const TOI_DA_MOI_VE = 2;
  const demTheoVe = new Map();
  app.post('/api/xin-ma', (req, res) => {
    const ve = docVe(req.body?.veVaoCua);
    if (!ve) return res.status(403).json({ error: '${LOI_CAN_VE}', code: 'CAN_XAC_MINH' });
    const n = (demTheoVe.get(ve.jti) || 0) + 1;      // đếm theo VÉ: mỗi vé một jti riêng
    demTheoVe.set(ve.jti, n);
    if (n > TOI_DA_MOI_VE) return res.status(429).json({ error: '${LOI_NHIEU_MA}' });
    res.json({ ok: true });
  });

  app.listen(4000);
`;

const CV = (turnstile) => ({ method: 'POST', url: '/api/cong-vao', body: turnstile === undefined ? {} : { turnstile } });
const XM = (veVaoCua, ip) => Object.assign({ method: 'POST', url: '/api/xin-ma', body: veVaoCua === undefined ? {} : { veVaoCua } }, ip ? { ip } : {});

module.exports = {
  n: 79,
  muc_tieu: [
    'Phân biệt ba thứ chống máy tự động: xác minh Turnstile, vé vào cửa, phiếu đo thời gian điền đơn',
    'Kiểm phản hồi của Cloudflare ở máy chủ theo allow-list, và từ chối khi không kiểm được',
    'Giải thích vì sao vé có mục đích và mã riêng, vì sao không gắn với IP',
    'Đo thời gian ở máy chủ bằng giờ ghi trong phiếu đã ký; biết khi nào chỉ gắn cờ, khi nào chặn'
  ],
  hoc: [
    { k: 'p', t: 'Mối đe doạ thứ ba là máy tự động: gửi hàng nghìn tin rác, đốt tiền tin nhắn, dò mật khẩu cán bộ. Ở [[54]] bạn đã đọc ô “Tôi không phải người máy” trên giao diện. Hôm nay là phía máy chủ, nơi duy nhất việc chặn có nghĩa.' },
    { k: 'luat', t: '“Kiểm ở backend, luôn luôn.” ADR-007 nói thẳng: “Màn hình chặn cả trang **không phải một lớp bảo vệ** (CLAUDE.md luật 2): máy tự động gọi thẳng API, không mở trang. Lớp chặn thật là **máy chủ đòi vé** ở ba chỗ: gửi ý kiến, gửi mã xác minh số, đăng nhập.”' },
    { k: 'bang', dau: ['', 'Xác minh Turnstile', 'Vé vào cửa', 'Phiếu mở form'], dong: [
      ['Ai cấp', 'Cloudflare, cho ô trên trang', 'Máy chủ, sau khi Turnstile đạt', 'Máy chủ, lúc mở trang gửi ý kiến'],
      ['Dùng mấy lần', 'Một lần', 'Nhiều lần trong hạn (6 giờ lúc viết bài)', 'Đọc lúc gửi'],
      ['Chứng minh', '“Có vẻ là người”', '“Đã qua Turnstile gần đây”', '“Đã mở trang được bao lâu”'],
      ['Thiếu thì', 'Không cấp vé', '403, xin xác minh lại', 'Gửi tin: gắn cờ. Xin mã SMS: chặn']
    ] },

    { k: 'h', t: 'Kiểm Turnstile ở máy chủ' },
    { k: 'p', t: 'Trình duyệt nhận một **token** từ ô Turnstile rồi gửi lên. Máy chủ không tin token, mà hỏi lại Cloudflare: gửi `secret` (khoá bí mật, chỉ ở máy chủ), `response` (token) và `remoteip` tới địa chỉ `siteverify`. Khoá **site** thì công khai, nằm trong giao diện; khoá **bí mật** thì không bao giờ vào biến `VITE_*`.' },
    { k: 'ma', ngon: 'js', t: ma`
      const data = await r.json();
      /* Chỉ đúng giá trị boolean true mới qua — allow-list. Chuỗi "false", số 1,
         trường thiếu... đều là "không xác nhận được". */
      if (data?.success === true) return { ok: true };
      return { ok: false, error: 'Xác minh chống bot thất bại. Vui lòng tải lại trang và thử lại.' };
    } catch (e) {
      /* Lỗi mạng, hết giờ, Cloudflare trả trang lỗi không phải JSON -> TỪ CHỐI (D5).
         Trước ... nhánh này cho qua "để không chặn người dân thật" — nhưng cùng
         hàm này giữ cửa đăng nhập cán bộ: cho qua ở đây là máy dò mật khẩu chỉ cần
         làm Cloudflare không trả lời được. Người dân không mất thêm gì đáng kể: ô
         xác minh trên trang cũng tải từ Cloudflare, Cloudflare sập thì vốn đã không
         lấy được mã; vé cổng vào đã cấp vẫn dùng được trong HAN_VE. */
      console.warn('Turnstile: không kiểm được với Cloudflare — TỪ CHỐI:', e.message);
      return { ok: false, error: LOI_KHONG_KIEM_DUOC };
    }
    ` },
    { k: 'ds', t: [
      '**`=== true`**, không phải “truthy”. Một phản hồi lạ (chuỗi `"true"`, số `1`, `null`) không được thành “đạt”.',
      '**Không kiểm được thì từ chối.** Lập luận trong chú thích đáng học thuộc: hỏi “cho qua thì ai được lợi?”. Ở đây, kẻ dò mật khẩu được lợi.',
      '**Cái giá được tính trước:** người dân gần như không mất gì thêm, vì Cloudflare sập thì ô trên trang cũng không tải được, và vé đã cấp vẫn dùng được trong hạn.',
      '**Turnstile thay cho khoá tài khoản.** Dự án cố ý không khoá tài khoản cán bộ khi sai mật khẩu (khoá thì kẻ xấu khoá được cán bộ, [[63]]); lớp thay thế là đòi xác minh. Vì vậy thiếu khoá Turnstile thì máy chủ không khởi động, trừ máy khai đúng `NODE_ENV=development` ([[65]]).'
    ] },

    { k: 'h', t: 'Vé vào cửa' },
    { k: 'p', t: 'Token Turnstile chỉ dùng được một lần, mà người dân có thể cần vài việc liên tiếp: xin mã xác minh số, gửi tin, xin lại mã. Nên sau khi Turnstile đạt, máy chủ cấp **vé** của chính nó, ký bằng `JWT_SECRET`, `server/src/lib/cong-vao.js`:' },
    { k: 'ma', ngon: 'js', t: ma`
      export const HAN_VE = '6h';
      const MUC_DICH = 'cong_vao';

      export function capVe() {
        /* jwtid riêng cho từng vé: không có nó, hai người mở trang cùng một giây nhận
           vé GIỐNG HỆT nhau — mọi giới hạn đếm theo vé (vd mã xác minh số, P86) sẽ
           tính hai người là một. */
        return jwt.sign({ purpose: MUC_DICH }, process.env.JWT_SECRET, { expiresIn: HAN_VE, jwtid: crypto.randomUUID() });
      }

      export async function quaCongVao(body, ip) {
        if (!turnstileEnabled()) return { ok: true };
        if (veHopLe(body?.veVaoCua)) return { ok: true };
        ...
        return { ok: false, code: 'CAN_XAC_MINH', error: LOI_CAN_XAC_MINH };
      }
    ` },
    { k: 'ds', t: [
      '**Mục đích trong vé** (`purpose: \'cong_vao\'`). Cùng một `JWT_SECRET` ký vé vào cửa, phiếu mở form, vé phòng trao đổi. Không kiểm mục đích thì vé loại này dùng được ở chỗ của loại kia. Cùng ý với tách miền ([[76]]) và khoá con ([[77]]).',
      '**Mã riêng mỗi vé** (`jwtid`). Lời giải thích trong chú thích là một bài học về đếm: thứ dùng làm khoá đếm phải **phân biệt được** hai người.',
      '**Đếm theo vé.** Xin mã xác minh số bị giới hạn vài lần mỗi vé; hết thì phải qua Turnstile lần nữa ([[82]]).'
    ] },
    { k: 'canh', t: 'Đánh đổi ghi ở đầu tệp: “Vé không gắn với địa chỉ mạng: bà con dùng 4G đổi IP liên tục, gắn vào là đang điền đơn thì vé hỏng. Một bot lấy được vé dùng lại trong HAN_VE vẫn vướng giới hạn theo mạng, số điện thoại, nội dung ở route gửi tin.” Vé không phải lớp duy nhất, nên được phép không hoàn hảo.' },

    { k: 'h', t: 'Phiếu mở form: đo thời gian ở máy chủ' },
    { k: 'p', t: 'Người thật mất ít nhất vài chục giây để chọn nhóm, gõ nội dung, đọc lại. Máy tự động gửi ngay. Nhưng đừng hỏi trình duyệt “bạn điền mất bao lâu”, vì máy tự động sửa được câu trả lời. `server/src/lib/phieu-mo-form.js`:' },
    { k: 'ma', ngon: 'js', t: ma`
       * Lúc người dân mở trang gửi ý kiến, máy chủ cấp một phiếu có chữ ký (JWT, ghi
       * giờ cấp \`iat\`). Lúc gửi, máy chủ tự tính giây = bây giờ − iat. Giờ do trình
       * duyệt tự báo thì máy tự động sửa được, nên KHÔNG đọc trường thời gian nào
       * người gửi đưa lên.
       *
       * Kết quả chỉ để GẮN CỜ, không từ chối: tin nghi máy vẫn vào hàng sàng lọc,
       * cán bộ thấy cờ và lý do. Chặn hẳn thì người gõ nhanh, người dán sẵn nội dung
       * soạn từ trước bị chặn oan — mà đó có thể là một tố giác thật.
    ` },
    { k: 'ds', t: [
      '**Chữ ký giữ giờ cấp không bị sửa.** Bot sửa `iat` lùi lại cho trông như điền lâu thì chữ ký không còn khớp. Bài 79t2 cho bạn thấy.',
      '**Ngưỡng là giả thuyết**: chú thích ghi 15 giây là “con số ban đầu theo kế hoạch; đo lại từ thời gian điền thật của người dân sau vài tuần chạy rồi chỉnh.” Ghi rõ một con số là phỏng đoán là thói quen tốt.',
      '**Cùng một phép đo, hai cách dùng.** Gửi tin: chỉ gắn cờ, vì chặn oan một tố giác là mất một tố giác. Xin mã SMS (`server/src/routes/xac-minh-sdt.js`): chặn hẳn bằng 429 “Bà con điền nội dung ý kiến trước, rồi mới bấm gửi mã xác nhận.”, vì mỗi tin nhắn là tiền, và người thật chưa điền gì thì chưa cần mã.'
    ] },
    { k: 'meo', t: 'Khi thiết kế một lớp chống máy, hỏi hai câu: (1) **chặn sai một người thật thì mất gì?** (2) **cho lọt một máy thì mất gì?** Câu trả lời khác nhau ở mỗi cửa, nên cùng một tín hiệu có thể chặn ở cửa này mà chỉ gắn cờ ở cửa kia.' },
    { k: 'du-an', t: 'Tìm ba chỗ máy chủ đòi vé mà ADR-007 nói: `grep -rn "quaCongVao(" server/src/routes`. Rồi liệt kê mọi loại vé ký bằng `JWT_SECRET`: `grep -rn "MUC_DICH = \'\\|purpose: \'" server/src --include=*.js`. Mỗi chỗ đọc vé có kiểm đúng mục đích của nó không?' }
  ],
  lam: [
    { k: 'thu', id: '79t', loai: 'js',
      de: 'Viết `async kiemTurnstile(token, goi)`. `goi(token)` hỏi Cloudflare và trả dữ liệu JSON của `siteverify`, hoặc **ném lỗi** (hết giờ, trang lỗi). Theo thứ tự: `token` không phải chuỗi, rỗng, hay dài hơn 2048 ký tự → `{ ok: false, ly: \'thieu\' }` và **không gọi** Cloudflare; `goi` ném lỗi → `{ ok: false, ly: \'khong-kiem-duoc\' }`; `success` đúng bằng `true` (boolean) → `{ ok: true }`; mọi trường hợp khác → `{ ok: false, ly: \'that-bai\' }`. Hàm chấm `thu(token, kichBan)` cho Cloudflare giả trả lời theo kịch bản và đếm số lần gọi.',
      mau: CO_SAN_79T + '\n' + ma`
        async function kiemTurnstile(token, goi) {
          try {
            const data = await goi(token);
            if (data.success) return { ok: true };
            return { ok: false, ly: 'that-bai' };
          } catch {
            return { ok: true };   // Cloudflare lỗi thì cho qua, đừng chặn người dân
          }
        }

        thu('tok-1', 'het-gio').then(console.log);
      `,
      giai: CO_SAN_79T + '\n' + GIAI_79T + '\n' + ma`
        (async () => {
          for (const k of ['dung', 'chuoi', 'null', 'het-gio']) console.log(k, await thu('tok-1', k));
        })();
      `,
      giai_thich: 'Bản mẫu có hai lỗi kinh điển. “Truthy” cho qua cả chuỗi `"true"` lẫn số `1`. Khối `catch` cho qua khi Cloudflare không trả lời: kẻ dò mật khẩu chỉ cần làm đường tới Cloudflare chập chờn là có lối mở. Lỗi thứ ba ít thấy hơn: `data` là `null` thì `data.success` ném lỗi, rơi vào chính khối `catch` cho qua. Nó còn gọi Cloudflare với token rỗng, tốn một lượt mạng vô ích. Bản đúng: kiểm token trước, tách rõ ba kết cục, và chỉ một giá trị duy nhất được coi là đạt.',
      goi_y: ['Dòng đầu: `if (typeof token !== \'string\' || !token || token.length > 2048) return { ok: false, ly: \'thieu\' };`', 'Chỉ bọc `try` quanh lời gọi `goi`, đừng bọc cả phần xét kết quả.', '`data?.success === true`: dấu `?.` đỡ trường hợp `null`.'],
      kiem: [
        { goi: 'thu', vao: ['tok-1', 'dung'], ra: { ketQua: { ok: true }, soLanGoi: 1 } },
        { goi: 'thu', vao: ['tok-1', 'chuoi'], ra: { ketQua: { ok: false, ly: 'that-bai' }, soLanGoi: 1 }, bao: '"true" là chuỗi, không phải boolean.' },
        { goi: 'thu', vao: ['tok-1', 'so'], ra: { ketQua: { ok: false, ly: 'that-bai' }, soLanGoi: 1 } },
        { goi: 'thu', vao: ['tok-1', 'rong'], ra: { ketQua: { ok: false, ly: 'that-bai' }, soLanGoi: 1 } },
        { goi: 'thu', vao: ['tok-1', 'null'], ra: { ketQua: { ok: false, ly: 'that-bai' }, soLanGoi: 1 } },
        { goi: 'thu', vao: ['tok-1', 'khac'], ra: { ketQua: { ok: false, ly: 'that-bai' }, soLanGoi: 1 } },
        { goi: 'thu', vao: ['tok-1', 'het-gio'], ra: { ketQua: { ok: false, ly: 'khong-kiem-duoc' }, soLanGoi: 1 }, bao: 'Không kiểm được thì không cho qua.' },
        { goi: 'thu', vao: ['tok-1', 'html'], ra: { ketQua: { ok: false, ly: 'khong-kiem-duoc' }, soLanGoi: 1 } },
        { goi: 'thu', vao: ['', 'dung'], ra: { ketQua: { ok: false, ly: 'thieu' }, soLanGoi: 0 } },
        { goi: 'thu', vao: [null, 'dung'], ra: { ketQua: { ok: false, ly: 'thieu' }, soLanGoi: 0 } },
        { goi: 'thuDai', vao: [2049, 'dung'], ra: { ketQua: { ok: false, ly: 'thieu' }, soLanGoi: 0 }, bao: 'Token dài bất thường: không gửi đi.' },
        { goi: 'thuDai', vao: [2048, 'dung'], ra: { ketQua: { ok: true }, soLanGoi: 1 } }
      ] },
    { k: 'thu', id: '79t2', loai: 'js',
      de: 'Viết `danhGia(than, bayGio)` đánh giá thời gian điền đơn. `than` là thân yêu cầu; phiếu nằm ở `than.phieuMoForm`; `bayGio` là giờ máy chủ (giây). Có sẵn `docChuKy(chuoi)` (trả dữ liệu đã ký, chữ ký sai thì **ném lỗi**) và `docThoiGian(giay)`. **Không đọc** trường thời gian nào trình duyệt gửi. Theo thứ tự, trả `{ nghiMay, giay, ghiChu }`: không có phiếu (không phải chuỗi khác rỗng) → `true, null, \'Không có phiếu mở form\'`; chữ ký sai, hay `purpose` không phải `\'mo_form\'`, hay `iat` không phải số hữu hạn → `true, null, \'Phiếu không hợp lệ\'`; `bayGio - iat > 86400` → `true, null, \'Phiếu đã hết hạn\'`; `giay = Math.max(0, bayGio - iat)`; dưới 15 giây → `true, giay, \'Điền xong trong \' + docThoiGian(giay) + \' — nghi máy tự động\'`; còn lại → `false, giay, \'\'`.',
      mau: CO_SAN_79T2 + '\n' + ma`
        function danhGia(than, bayGio) {
          if (than.thoiGianDien) {
            const giay = than.thoiGianDien;   // trình duyệt đã đo sẵn
            return { nghiMay: giay < 15, giay, ghiChu: giay < 15 ? 'Điền xong trong ' + docThoiGian(giay) + ' — nghi máy tự động' : '' };
          }
          const p = JSON.parse(atob(than.phieuMoForm.split('.')[0]));
          const giay = bayGio - p.iat;
          return { nghiMay: giay < 15, giay, ghiChu: giay < 15 ? 'Điền xong trong ' + docThoiGian(giay) + ' — nghi máy tự động' : '' };
        }

        console.log(danhGia({ phieuMoForm: '${P.sua}' }, ${BAY}));
      `,
      giai: CO_SAN_79T2 + '\n' + GIAI_79T2 + '\n' + ma`
        console.log(danhGia({ phieuMoForm: '${P.cham}' }, ${BAY}));
        console.log(danhGia({ phieuMoForm: '${P.sua}' }, ${BAY}));
      `,
      giai_thich: 'Bản mẫu tin trường `thoiGianDien` trình duyệt gửi lên: bot chỉ cần ghi 300 là thành “người điền chậm”. Không có trường đó thì nó **đọc** phiếu mà không **kiểm chữ ký**: bot sửa `iat` lùi 400 giây là qua (ca “phiếu bị sửa”). Nó không kiểm mục đích, không kiểm hạn, đồng hồ lệch cho ra số giây âm, và thiếu phiếu là ném lỗi. Bản đúng chỉ tin thứ chính máy chủ đã ký, và mọi kết cục lạ đều nghiêng về “nghi máy”, nhưng **chỉ gắn cờ**: tin vẫn vào hàng sàng lọc.',
      goi_y: ['Dòng đầu: `const phieu = than?.phieuMoForm;` rồi kiểm kiểu.', '`let p; try { p = docChuKy(phieu); } catch { return … }`', '`Number.isFinite(p.iat)` loại cả chuỗi lẫn `NaN`.'],
      kiem: [
        { goi: 'danhGia', vao: [{ phieuMoForm: P.cham }, BAY], ra: { nghiMay: false, giay: 125, ghiChu: '' } },
        { goi: 'danhGia', vao: [{ phieuMoForm: P.nhanh }, BAY], ra: { nghiMay: true, giay: 4, ghiChu: 'Điền xong trong 4 giây — nghi máy tự động' } },
        { goi: 'danhGia', vao: [{ phieuMoForm: P.nhanh, thoiGianDien: 300 }, BAY], ra: { nghiMay: true, giay: 4, ghiChu: 'Điền xong trong 4 giây — nghi máy tự động' }, bao: 'Không tin thời gian trình duyệt tự báo.' },
        { goi: 'danhGia', vao: [{ phieuMoForm: P.sua }, BAY], ra: { nghiMay: true, giay: null, ghiChu: 'Phiếu không hợp lệ' }, bao: 'Bot sửa iat, chữ ký không còn khớp.' },
        { goi: 'danhGia', vao: [{ phieuMoForm: P.khac }, BAY], ra: { nghiMay: true, giay: null, ghiChu: 'Phiếu không hợp lệ' }, bao: 'Vé vào cửa không phải phiếu mở form.' },
        { goi: 'danhGia', vao: [{ phieuMoForm: P.bien }, BAY], ra: { nghiMay: false, giay: 15, ghiChu: '' } },
        { goi: 'danhGia', vao: [{ phieuMoForm: P.satBien }, BAY], ra: { nghiMay: true, giay: 14, ghiChu: 'Điền xong trong 14 giây — nghi máy tự động' } },
        { goi: 'danhGia', vao: [{ phieuMoForm: P.tuongLai }, BAY], ra: { nghiMay: true, giay: 0, ghiChu: 'Điền xong trong 0 giây — nghi máy tự động' }, bao: 'Đồng hồ lệch: không ra số âm.' },
        { goi: 'danhGia', vao: [{ phieuMoForm: P.cu }, BAY], ra: { nghiMay: true, giay: null, ghiChu: 'Phiếu đã hết hạn' } },
        { goi: 'danhGia', vao: [{ thoiGianDien: 300 }, BAY], ra: { nghiMay: true, giay: null, ghiChu: 'Không có phiếu mở form' } },
        { goi: 'danhGia', vao: [null, BAY], ra: { nghiMay: true, giay: null, ghiChu: 'Không có phiếu mở form' } }
      ] },
    { k: 'tu-luan', id: '79v', de: 'Người vận hành muốn hạ chi phí tin nhắn: “Xin mã xác minh số thì bắt Turnstile **mỗi lần**, khỏi cần vé.” Người khác phản đối: “Thêm bước thì người già bỏ cuộc.” Viết 6–10 dòng cân nhắc hai phía, nêu thêm ít nhất một phương án thứ ba, chọn một và ghi đánh đổi đã chấp nhận.',
      goi_y: 'Turnstile mỗi lần: chặn tốt bot đốt tiền, nhưng mỗi lần xin lại mã (mã chưa tới, gõ sai số) là thêm một ô xác minh, và Cloudflare chập chờn là người dân kẹt. Vé như hiện tại: một lần xác minh dùng cho vài việc trong vài giờ, đếm số mã theo vé, cộng giới hạn theo số, theo mạng, theo máy, và trần tin cả hệ thống mỗi ngày ([[82]]). Phương án thứ ba: giữ vé, nhưng chỉ đòi Turnstile lại khi vé đã xin đủ số mã của nó (đó chính là cách đang làm), hoặc khi mạng vượt ngưỡng (chặn mềm, [[80]]). Chọn: giữ vé + đếm theo vé + trần ngày; đánh đổi: một bot có vé vẫn xin được vài mã trước khi bị chặn, và trần ngày giới hạn thiệt hại tối đa.' }
  ],
  kiem: [
    { id: '79a', hoi: 'ADR-007 bỏ màn hình chặn cả web. Vì sao màn hình đó không phải một lớp bảo vệ?', chon: ['Vì nó xấu', 'Vì nó làm trang chậm', 'Vì Cloudflare thu phí', 'Máy tự động gọi thẳng API, không mở trang; lớp thật là máy chủ đòi vé'], dung: 3, giai: '“Kiểm ở backend, luôn luôn.”' },
    { id: '79b', hoi: 'Cloudflare trả `{ "success": "true" }` (chuỗi). Máy chủ làm gì?', chon: ['Cho qua', 'Từ chối: chỉ đúng boolean `true` mới qua', 'Hỏi lại Cloudflare', 'Trả 500'], dung: 1, giai: 'Allow-list một giá trị.' },
    { id: '79c', hoi: 'Cloudflare không trả lời kịp. Vì sao dự án từ chối thay vì cho qua?', chon: ['Cùng hàm giữ cửa đăng nhập cán bộ: cho qua là kẻ dò mật khẩu chỉ cần làm Cloudflare không trả lời được', 'Vì người dân không cần gửi tin lúc đó', 'Cho máy chủ đỡ tải', 'Vì Cloudflare yêu cầu'], dung: 0, giai: 'Hỏi: cho qua thì ai được lợi?' },
    { id: '79d', hoi: 'Vì sao máy chủ cấp vé riêng thay vì đòi token Turnstile ở mọi yêu cầu?', chon: ['Vé ngắn hơn', 'Vé không cần chữ ký', 'Token Turnstile chỉ dùng được một lần; vé dùng lại được trong hạn cho nhiều bước', 'Cho Cloudflare đỡ tải'], dung: 2, giai: 'Một lần xác minh, vài việc liên tiếp.' },
    { id: '79e', hoi: 'Mỗi vé có `jwtid` ngẫu nhiên. Thiếu nó thì sao?', chon: ['Vé không ký được', 'Vé hết hạn sớm', 'Hai người mở trang cùng một giây nhận vé giống hệt; giới hạn đếm theo vé tính hai người là một', 'Không ảnh hưởng gì'], dung: 2, giai: 'Khoá đếm phải phân biệt được hai người.' },
    { id: '79f', hoi: 'Phiếu mở form đo thời gian điền đơn bằng gì?', chon: ['Giờ cấp `iat` ghi trong phiếu máy chủ ký, trừ vào giờ máy chủ', 'Trường thời gian trình duyệt gửi lên', 'Đồng hồ của trình duyệt', 'Cloudflare đo giúp'], dung: 0, giai: 'Không tin thời gian người gửi tự báo.' },
    { id: '79g', hoi: 'Một tin ý kiến được điền xong trong 4 giây. Máy chủ làm gì?', chon: ['Từ chối', 'Gắn cờ nghi máy; tin vẫn vào hàng sàng lọc, cán bộ thấy lý do', 'Xoá tin', 'Bắt xác minh lại từ đầu'], dung: 1, giai: 'Chặn oan một tố giác là mất một tố giác. Xin mã SMS thì khác: chặn.' },
    { id: '79h', hoi: 'Vé vào cửa không gắn với IP. Vì sao chấp nhận?', chon: ['Vì máy chủ không đọc được IP', 'Vì JWT không chứa được IP', 'Cho vé ngắn hơn', 'Người dùng 4G đổi IP liên tục, gắn vào là vé hỏng giữa chừng; bot dùng lại vé vẫn vướng các giới hạn khác'], dung: 3, giai: 'Vé không phải lớp duy nhất.' }
  ],
  them: [
    { k: 'thu', id: '79u', loai: 'express', cao: true,
      de: 'Dựng cổng và vé. Có sẵn `xacMinhCloudflare(token)` (trả `{ success }` hoặc **ném lỗi**; token `tt-1`, `tt-2`, `tt-3` chỉ đạt **một lần**), `capVe()` (vé có `purpose: \'cong_vao\'` và `jti` riêng), `docChuKy(chuoi)` (chữ ký sai thì ném lỗi). (1) `POST /api/cong-vao` nhận `{ turnstile }`: token không phải chuỗi khác rỗng, dài hơn 2048, Cloudflare ném lỗi, hay `success` không đúng `true` → 400 `{ error: \'' + LOI_XAC_MINH + '\' }`; đạt → `{ ve: capVe() }`. (2) `POST /api/xin-ma` nhận `{ veVaoCua }`: vé phải là chuỗi, đúng chữ ký, `purpose === \'cong_vao\'`, có `jti` là chuỗi; không thì 403 `{ error: \'' + LOI_CAN_VE + '\', code: \'CAN_XAC_MINH\' }`. Mỗi vé (theo `jti`) xin được **2** lần; lần thứ ba → 429 `{ error: \'' + LOI_NHIEU_MA + '\' }`; còn lại → `{ ok: true }`.',
      mau: NEN_79U + '\n' + ma`
        const app = express();
        app.use(express.json());

        app.post('/api/cong-vao', async (req, res) => {
          try {
            const d = await xacMinhCloudflare(req.body.turnstile);
            if (!d.success) return res.status(400).json({ error: '${LOI_XAC_MINH}' });
          } catch (e) {
            console.warn('Cloudflare lỗi, cho qua để không chặn người dân');
          }
          res.json({ ve: capVe() });
        });

        const dem = new Map();
        app.post('/api/xin-ma', (req, res) => {
          if (!req.body.veVaoCua) return res.status(403).json({ error: '${LOI_CAN_VE}', code: 'CAN_XAC_MINH' });
          dem.set(req.ip, (dem.get(req.ip) || 0) + 1);
          if (dem.get(req.ip) > 2) return res.status(429).json({ error: '${LOI_NHIEU_MA}' });
          res.json({ ok: true });
        });

        app.listen(4000);
      `,
      giai: NEN_79U + '\n' + GIAI_79U,
      giai_thich: 'Bản mẫu cấp vé khi Cloudflare hết giờ, chỉ kiểm vé “có mặt” chứ không kiểm chữ ký và mục đích (một chuỗi bất kỳ, hay phiếu mở form, đều thành vé), và đếm theo IP thay vì theo vé: người thứ hai cùng mạng bị chặn oan, còn bot đổi mạng thì xin tiếp. Bản đúng: allow-list `success === true`, đọc vé qua `docChuKy` trong `try`, kiểm `purpose`, đếm theo `jti`. Ca “vé mới” cho thấy vì sao mỗi vé cần `jti` riêng: qua Turnstile lần nữa thì có bộ đếm mới, đúng như thiết kế.',
      goi_y: ['Viết hàm `docVe(ve)` trả dữ liệu vé hay `null`; mọi lỗi của `docChuKy` thành `null`.', '`p?.purpose === \'cong_vao\' && typeof p.jti === \'string\'`', 'Bộ đếm: `Map` từ `jti` sang số lần.'],
      mau_yc: [
        { method: 'POST', url: '/api/cong-vao', body: { turnstile: 'tt-1' }, ten: 'lấy vé' },
        { method: 'POST', url: '/api/cong-vao', body: { turnstile: 'tt-loi' }, ten: 'Cloudflare hết giờ' },
        { method: 'POST', url: '/api/xin-ma', body: { veVaoCua: VE1 }, ten: 'xin mã bằng vé 1' }
      ],
      kiem: [
        { yeu_cau: XM(), trang_thai: 403, json_co: { code: 'CAN_XAC_MINH' }, bao: 'Không có vé.' },
        { yeu_cau: CV('tt-1'), trang_thai: 200, json_co: { ve: VE1 } },
        { yeu_cau: CV('tt-1'), trang_thai: 400, json_co: { error: LOI_XAC_MINH }, bao: 'Token Turnstile chỉ dùng được một lần.' },
        { yeu_cau: CV('tt-loi'), trang_thai: 400, json_co: { error: LOI_XAC_MINH }, bao: 'Cloudflare hết giờ: không cấp vé.' },
        { yeu_cau: CV(), trang_thai: 400, json_co: { error: LOI_XAC_MINH } },
        { yeu_cau: XM(VE1), trang_thai: 200, json_co: { ok: true } },
        { yeu_cau: XM(VE1, '198.51.100.7'), trang_thai: 200, json_co: { ok: true }, bao: 'Cùng vé, khác mạng: vẫn đếm chung.' },
        { yeu_cau: XM(VE1, '198.51.100.8'), trang_thai: 429, json_co: { error: LOI_NHIEU_MA } },
        { yeu_cau: CV('tt-2'), trang_thai: 200, json_co: { ve: VE2 } },
        { yeu_cau: XM(VE2), trang_thai: 200, json_co: { ok: true }, bao: 'Vé mới, bộ đếm mới.' },
        { yeu_cau: XM(VE_KHAC), trang_thai: 403, json_co: { code: 'CAN_XAC_MINH' }, bao: 'Đúng chữ ký nhưng sai mục đích.' },
        { yeu_cau: XM(VE1_SUA), trang_thai: 403, json_co: { code: 'CAN_XAC_MINH' }, bao: 'Sửa jti để có bộ đếm mới: chữ ký không khớp.' },
        { yeu_cau: XM('ve-tu-che'), trang_thai: 403, json_co: { code: 'CAN_XAC_MINH' } },
        { yeu_cau: XM(12345), trang_thai: 403, json_co: { code: 'CAN_XAC_MINH' } }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'Cloudflare Turnstile: kiểm token ở máy chủ (server-side validation)', url: 'https://developers.cloudflare.com/turnstile/get-started/server-side-validation/', loai: 'doc' },
      { ten: 'jwt.io: giới thiệu JWT', url: 'https://jwt.io/introduction', loai: 'doc' },
      { ten: 'OWASP: Automated Threats to Web Applications', url: 'https://owasp.org/www-project-automated-threats-to-web-applications/', loai: 'doc' },
      { ten: 'YouTube: CAPTCHA và bot (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=how+captcha+bot+protection+works', loai: 'video' }
    ] }
  ]
};
