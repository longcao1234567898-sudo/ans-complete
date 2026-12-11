'use strict';
const { ma } = require('../../cong-cu');

/* ---------- 82t: đọc cấu hình kênh ---------- */
const CO = ['thu', 'zalo', 'sms', 'speedsms'];
const ENV_THAT = { KENH_XAC_MINH_SDT: 'zalo,sms', NODE_ENV: 'production', TURNSTILE_SECRET_KEY: 'khoa-vi-du' };
const TAT = (lyDo) => ({ bat: false, danhSach: [], tran: null, lyDo });
const BAT = (danhSach, tran = 500) => ({ bat: true, danhSach, tran, lyDo: '' });

const GIAI_82T = ma`
  const TEN_HOP_LE = /^[a-z][a-z0-9_]{0,19}$/;
  const MAY_THU = ['development', 'test'];            // allow-list: chỉ máy GHI RÕ là máy thử
  const TRAN_MAC_DINH = 500;
  const tat = (lyDo) => ({ bat: false, danhSach: [], tran: null, lyDo });

  function tranNgay(env) {
    const tho = String(env.XAC_MINH_TRAN_NGAY ?? '').trim();
    if (!tho) return TRAN_MAC_DINH;
    return /^\d+$/.test(tho) && Number(tho) > 0 ? Number(tho) : null;   // sai dạng: không đoán
  }

  function trangThai(env, coKenh) {
    const e = env || {};
    const tho = String(e.KENH_XAC_MINH_SDT || '').trim();
    if (!tho) return tat('chua_khai');

    const danhSach = tho.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
    for (const ten of danhSach) {
      if (!TEN_HOP_LE.test(ten) || !coKenh.includes(ten)) return tat('kenh_la');   // tắt hết, không bỏ qua
    }
    const mayThu = MAY_THU.includes(e.NODE_ENV);
    if (danhSach.includes('thu') && !mayThu) return tat('kenh_thu');
    if (!mayThu && !String(e.TURNSTILE_SECRET_KEY || '').trim()) return tat('thieu_turnstile');

    const tran = tranNgay(e);
    if (tran === null) return tat('tran_sai');
    return { bat: true, danhSach, tran, lyDo: '' };
  }
`;

/* ---------- 82t2: gửi lần lượt và đọc trả lời ---------- */
const CO_SAN_82T2 = ma`
  // Có sẵn: mã SpeedSMS nghĩa là lệnh CHẮC CHẮN chưa gửi (theo tài liệu nhà cung cấp)
  const MA_CHUA_GUI = new Set(['007', '008', '009', '101', '105', '110', '113', '300']);

  // Có sẵn: bộ kết nối giả và hàm thử, không cần sửa
  function taoBo(daGoi) {
    const bo = (ten, hanh) => ({ guiMa: async () => { daGoi.push(ten); return hanh(); } });
    return {
      'zalo-ok': bo('zalo-ok', () => ({ ok: true })),
      'zalo-tu-choi': bo('zalo-tu-choi', () => ({ ok: false, lyDo: 'esms_103' })),
      'zalo-loi': bo('zalo-loi', () => { throw new Error('Hết giờ chờ'); }),
      'zalo-rong': bo('zalo-rong', () => undefined),
      'sms-ok': bo('sms-ok', () => ({ ok: true })),
      'sms-tu-choi': bo('sms-tu-choi', () => ({ ok: false, lyDo: 'speedsms_300' }))
    };
  }
  async function thu(danhSach, tran) {
    const daGoi = [];
    let con = tran;
    const truocMoiKenh = async () => { if (con <= 0) return false; con -= 1; return true; };
    const ket = await guiQuaKenh(danhSach, taoBo(daGoi), truocMoiKenh);
    return { ket, daGoi, conTran: con };
  }
`;

const GIAI_82T2 = ma`
  async function guiQuaKenh(danhSach, boKetNoi, truocMoiKenh) {
    for (let i = 0; i < danhSach.length; i++) {
      const ten = danhSach[i];
      if (!Object.hasOwn(boKetNoi, ten)) continue;              // không có bộ kết nối: không tốn lượt
      if (!(await truocMoiKenh(i))) return { ok: false, lyDo: 'het_tran' };
      let kq;
      try {
        kq = await boKetNoi[ten].guiMa();
      } catch {
        return { ok: false, lyDo: 'map_mo' };                   // có thể đã tính tiền: dừng
      }
      if (kq?.ok) return { ok: true, kenh: ten };
    }
    return { ok: false, lyDo: 'tu_choi' };
  }

  function docTraLoi(httpOk, j) {
    const ma = String(j?.code ?? '').trim().slice(0, 10);
    if (!httpOk) throw new Error('Nhà cung cấp lỗi máy chủ');
    if (j?.status === 'success' && ma === '00') return { ok: true };
    if (j?.status === 'error' && MA_CHUA_GUI.has(ma)) return { ok: false, lyDo: 'speedsms_' + ma };
    throw new Error('Trả lời mập mờ');                         // mã lạ, 500, không đọc được
  }
`;

/* ---------- 82u: đường xin mã, thứ tự lớp ---------- */
const LOI_SO = 'Chỉ gửi mã được tới số di động Việt Nam 10 số.';
const NEN_82U = ma`
  // ---- phần có sẵn, không cần sửa ----
  const express = require('express');

  /** Số di động Việt Nam 10 số -> chuỗi số; không thì null (không bao giờ gửi ra số quốc tế) */
  function soDiDong(raw) {
    const p = String(raw ?? '').replace(/[\s.]/g, '');
    return /^0[35789]\d{8}$/.test(p) ? p : null;
  }

  /** Gửi lần lượt; gọi truocMoiKenh TRƯỚC mỗi kênh. Zalo từ chối rõ ràng số tận cùng 5 */
  async function guiQuaKenh(danhSach, so, truocMoiKenh) {
    for (let i = 0; i < danhSach.length; i++) {
      const ten = danhSach[i];
      if (ten !== 'zalo' && ten !== 'sms') continue;
      if (!(await truocMoiKenh(i))) return { ok: false, lyDo: 'het_tran' };
      if (ten === 'zalo' && so.endsWith('5')) continue;
      return { ok: true, kenh: ten };
    }
    return { ok: false, lyDo: 'tu_choi' };
  }

  /** Bộ đếm atomic giả: còn chỗ thì giữ một lượt và trả true; hết thì false, không đếm thêm */
  function giuLuot(bo, khoa, toiDa) {
    const n = bo.get(khoa) || 0;
    if (n >= toiDa) return false;
    bo.set(khoa, n + 1);
    return true;
  }

  const KENH_MO = ['zalo', 'sms'];
  const MANG = 3, SO = 2, TRAN = 7;   // ngưỡng bài tập: mỗi mạng, mỗi số, cả hệ thống mỗi ngày
  // ---- hết phần có sẵn ----
`;

const GIAI_82U = ma`
  const app = express();
  app.use(express.json());
  const dem = new Map();

  app.post('/api/gui-ma', async (req, res) => {
    const b = req.body || {};
    const so = soDiDong(b.soDienThoai);
    if (!so) return res.status(400).json({ error: '${LOI_SO}' });

    /* Allow-list kênh: không nhận kiểu lạ, không tự đổi chữ hoa */
    let danhSach = KENH_MO;
    if (b.kenh !== undefined && b.kenh !== null) {
      if (typeof b.kenh !== 'string' || !KENH_MO.includes(b.kenh)) {
        return res.status(400).json({ error: 'Kênh gửi mã này chưa mở.', code: 'KENH_CHUA_MO' });
      }
      danhSach = [b.kenh];
    }

    const nhieu = { error: 'Số này đã yêu cầu nhiều mã. Vui lòng thử lại sau.', code: 'QUA_NHIEU_MA' };
    /* Theo mạng TRƯỚC, theo số SAU: lượt bị chặn ở mạng không ăn hạn mức của số */
    if (!giuLuot(dem, 'mang:' + req.ip, MANG)) return res.status(429).json(nhieu);
    if (!giuLuot(dem, 'so:' + so, SO)) return res.status(429).json(nhieu);

    /* Trần ngày: trừ cho TỪNG tin có thể bị tính tiền */
    const gui = await guiQuaKenh(danhSach, so, async () => giuLuot(dem, 'tran-ngay', TRAN));
    if (!gui.ok) {
      if (gui.lyDo === 'het_tran') {
        return res.status(503).json({ error: 'Hệ thống tạm thời chưa gửi được mã. Bà con vẫn gửi ý kiến bình thường.', code: 'XAC_MINH_TAT' });
      }
      return res.status(502).json({ error: 'Chưa gửi được mã tới số này.', code: 'CHUA_GUI_DUOC' });
    }
    res.json({ ok: true, kenh: gui.kenh });
  });

  app.listen(4000);
`;

const V = '0938271648';
const GM = (than, ip, them = {}) => Object.assign({ method: 'POST', url: '/api/gui-ma', body: than }, ip ? { ip } : {}, them);
const B = '198.51.100.7';
const C = '198.51.100.8';

module.exports = {
  n: 82,
  muc_tieu: [
    'Thấy vì sao mỗi mã xác minh là tiền thật, và kẻ phá có thể đốt tiền hay quấy một số điện thoại mà không cần đọc được gì',
    'Phân biệt lớp chặn chi phí với lớp giữ người dùng thật; đặt các bộ đếm đúng thứ tự để lượt bị chặn không khoá oan số của người khác',
    'Chỉ chuyển kênh khi nhà cung cấp từ chối rõ ràng; coi mọi trả lời mập mờ là “có thể đã tính tiền”',
    'Đọc cấu hình theo lối fail-safe: kênh lạ thì tắt cả tính năng, kênh thử chỉ ở máy ghi rõ là máy thử, trần máy chủ là trần cứng'
  ],
  hoc: [
    { k: 'p', t: 'Tin có tên cho điền số điện thoại của bất kỳ ai. Để biết người gửi có cầm số đó thật không, hệ thống gửi một mã 6 số qua Zalo hoặc SMS. SIM ở Việt Nam đăng ký chính chủ, nên nhập đúng mã là đúng người cầm số. Tin qua bước này mang nhãn “Đã xác minh số điện thoại” cho cán bộ.' },
    { k: 'p', t: 'Cái giá: **mỗi mã gửi đi là tiền thật**. Kẻ phá không cần đọc được gì. Bấm “gửi mã” một triệu lần cho một triệu số là đốt hết tiền của đơn vị; bấm năm chục lần cho một số là quấy người cầm số đó cả ngày. OWASP xếp loại này vào “tiêu thụ tài nguyên không giới hạn”, với ví dụ đúng là tin nhắn tốn tiền.' },
    { k: 'luat', t: 'Tố giác **ẩn danh không bao giờ** bị đòi xác minh số. Chú thích đầu tệp ghi lý do: số điện thoại cộng giờ nhận mã nằm ở nhà mạng và nhà cung cấp tin nhắn, là dấu vết ngoài tầm kiểm soát của hệ thống.' },

    { k: 'h', t: 'Bảy lớp, và lớp nào thật sự chặn chi phí' },
    { k: 'bang', dau: ['Lớp', 'Chặn gì', 'Chặn chi phí?'], dong: [
      ['1. Cổng “không phải người máy” ([[79]])', 'máy tự động', 'có'],
      ['2. Phiếu mở form đủ 15 giây; mỗi phiếu, mỗi vé xin tối đa vài mã', 'gọi thẳng API, không điền form', 'có'],
      ['3a. Theo máy', 'người bấm lặp', '**không**: mã máy do trình duyệt tự sinh, máy tự động đổi mỗi lượt'],
      ['3b. Theo số: 1 mã/phút, vài mã/giờ, vài mã/ngày ([[34]])', 'quấy một số', 'bảo vệ người nhận'],
      ['4. Theo mạng (đã băm)', 'một mạng bắn nhiều số', 'có'],
      ['5. Chỉ số di động Việt Nam 10 số', 'số quốc tế, cước đắt', 'có'],
      ['6. Trần tin cả hệ thống mỗi ngày', 'mọi thứ lọt qua năm lớp trên', 'có, chốt cuối'],
      ['7. Gói trả trước ở nhà cung cấp', 'lỗi trong chính phần mềm', 'có, nằm ngoài mã']
    ] },
    { k: 'p', t: 'Các con số là lúc viết bài. Tự đọc: `grep -n "giuLuot(" server/src/routes/xac-minh-sdt.js` cho từng lớp đếm, và chú thích đầu tệp cho trần mặc định.' },
    { k: 'p', t: 'Chú thích của dự án tự nói thẳng: lớp theo máy “giữ người dùng thật, KHÔNG phải lớp chặn chi phí”. Viết rõ một lớp **không** làm được gì cũng quan trọng như viết nó làm được gì: người sau không dựa nhầm vào nó.' },
    { k: 'canh', t: 'Máy thật thiếu khoá Turnstile thì cổng vào cho qua hết (đã học ở [[79]]). Lúc đó lớp 1 coi như không có, nên dự án **tắt hẳn** gửi mã thay vì gửi tin tốn tiền cho máy tự động. Một lớp tự mở khi thiếu cấu hình không được dùng làm chỗ dựa cho lớp khác.' },

    { k: 'h', t: 'Thứ tự đếm: đếm dư, không đếm thiếu, và đếm số sau cùng' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/routes/xac-minh-sdt.js (rút gọn)
      // Lớp 4 — theo mạng
      if (!(await giuLuot(pool, \`ip-gio:\${bamRieng('ip', khoaIp(req)).slice(0, 32)}\`, 10, 3600))) return res.status(429).json(loiNhieu);
      // Lớp 2 — một phiếu mở form / một vé vào cửa chỉ xin được vài mã
      if (!(await giuLuot(pool, \`phieu:\${bamRieng('phieu', body.phieuMoForm).slice(0, 40)}\`, 3, 86400))) return res.status(429).json(loiNhieu);
      // Lớp 3 — theo máy, TRƯỚC theo số
      if (!(await giuLuot(pool, \`thiet-bi-gio:\${bamRieng('tb', maMay).slice(0, 40)}\`, 3, 3600))) { /* 429 */ }
      // Lớp 3 — theo số
      if (!(await giuLuot(pool, \`sdt-phut:\${sdtBam}\`, 1, 60))) return res.status(429).json(loiCho);
      if (!(await giuLuot(pool, \`sdt-gio:\${sdtBam}\`, 3, 3600))) return res.status(429).json(loiNhieu);
      if (!(await giuLuot(pool, \`sdt-ngay:\${sdtBam}\`, 5, 86400))) return res.status(429).json(loiNhieu);
    ` },
    { k: 'ds', t: [
      '`giuLuot` là bộ đếm atomic ([[72]]): còn chỗ thì giữ một lượt, hết thì từ chối. Không có “đếm rồi mới ghi”.',
      '**Đếm dư, không đếm thiếu:** lượt bị chặn ở lớp sau vẫn đã tính ở lớp trước. Kẻ bắn dồn tự làm cạn hạn mức của chính mạng mình.',
      '**Số đứng sau cùng.** Đảo lại thì sao? Một kẻ đã hết lượt mạng bấm năm lần cho số của **người khác**: mỗi lần bị chặn ở lớp mạng, nhưng nếu lớp số đứng trước thì đã kịp tính năm lượt vào số đó. Người cầm số bị khoá 24 giờ mà kẻ phá không tốn một tin nào.',
      'Mọi khoá đếm đều băm riêng miền `xac-minh-sdt:` ([[76]]): bảng đếm không nối được với bảng tin gửi.'
    ] },
    { k: 'p', t: 'Trần cả hệ thống không trừ theo **yêu cầu** mà theo **từng tin có thể bị tính tiền**. Zalo từ chối rồi chuyển sang SMS là hai lượt. Khoá trần theo ngày giờ Việt Nam ([[34]]).' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/routes/xac-minh-sdt.js (rút gọn)
      const truTran = async () => {
        if (await giuLuot(pool, \`tran-ngay:\${ngay}\`, tran, 26 * 3600)) return true;
        if (!daBaoTran.has(ngay)) {
          daBaoTran.add(ngay);
          console.error(\`🔴 [gửi mã] CHẠM TRẦN \${tran} tin hôm \${ngay} — ngừng gửi mã tới hết ngày. Ý kiến vẫn nhận bình thường. Xem có bị phá không.\`);
        }
        return false;
      };
    ` },
    { k: 'ds', t: [
      'Chạm trần: **ngừng gửi mã, không ngừng nhận ý kiến.** Kẻ phá đốt hết trần chỉ làm mất nhãn “đã xác minh”, không đóng được kênh tố giác.',
      'Báo **một lần** mỗi ngày, kèm lời nhắc “xem có bị phá không”. Một dòng lặp nghìn lần là dòng không ai đọc.',
      'Cửa sổ 26 giờ cho một khoá theo ngày: dư ra cho chắc, khoá ngày mai đã là khoá khác.'
    ] },

    { k: 'h', t: 'Chuyển kênh: chỉ khi bị từ chối rõ ràng' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/kenh-gui-ma.js
      export async function guiQuaKenh(danhSach, { soDienThoai, noiDung, ma }, truocMoiKenh = async () => true) {
        for (let i = 0; i < danhSach.length; i++) {
          const ten = danhSach[i];
          const bo = BO_KET_NOI.get(ten);
          if (!bo) continue;
          if (!(await truocMoiKenh(i))) return { ok: false, lyDo: 'het_tran' };
          let kq;
          try {
            kq = await bo.guiMa({ soDienThoai, noiDung, ma });
          } catch (err) {
            console.error(\`[gửi mã] kênh \${ten} lỗi, không thử kênh sau (có thể đã tính tiền):\`, String(err?.message || err).slice(0, 120));
            return { ok: false, lyDo: 'map_mo' };
          }
          if (kq?.ok) return { ok: true, kenh: ten };
        }
        return { ok: false, lyDo: 'tu_choi' };
      }
    ` },
    { k: 'bang', dau: ['Nhà cung cấp trả lời', 'Nghĩa là', 'Làm gì'], dong: [
      ['Mã “đã nhận lệnh”', 'đã nhận, sẽ tính tiền', 'dừng, báo đã gửi'],
      ['Mã trong danh sách “chắc chắn chưa gửi” (hết tiền, số sai, khoá sai…)', 'chưa tốn đồng nào', 'thử kênh sau'],
      ['Hết giờ, đứt mạng, HTTP 5xx, mã lạ, không đọc được', '**mập mờ**: có thể đã nhận và tính tiền', '**dừng**, không gửi tin thứ hai']
    ] },
    { k: 'p', t: 'Đó là “Allow-list, không deny-list.” áp vào mã trả lời: liệt kê những mã **chắc chắn** chưa gửi, mọi thứ khác là mập mờ. Liệt kê ngược (“mã lỗi thì thử kênh khác”) thì một mã lạ nhà cung cấp mới thêm sẽ thành hai tin bị tính tiền.' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/kenh/speedsms.js (rút gọn)
      const MA_CHUA_GUI = new Set(['007', '008', '009', '101', '105', '110', '113', '300']);

      const r = await fetch('https://api.speedsms.vn/index.php/sms/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: \`Basic \${Buffer.from(\`\${token}:x\`).toString('base64')}\`,
        },
        body: JSON.stringify(than),
        redirect: 'error',
        signal: AbortSignal.timeout(HET_GIO_MS),
      });
      const j = await r.json().catch(() => null);
      const ma = mien(j?.code).slice(0, 10);
      if (!r.ok) throw new Error(\`SpeedSMS lỗi máy chủ (HTTP \${r.status}\${ma ? \`, mã \${ma}\` : ''})\`);
      if (j?.status === 'success' && ma === '00') return { ok: true };
      if (j?.status === 'error' && MA_CHUA_GUI.has(ma)) return { ok: false, lyDo: \`speedsms_\${ma}\` };
      throw new Error(\`SpeedSMS trả lời mập mờ (\${ma ? \`mã \${ma}\` : 'không đọc được'}, HTTP \${r.status})\`);
    ` },
    { k: 'ds', t: [
      '**Khoá chỉ đi trong tiêu đề, không bao giờ trên địa chỉ.** Chú thích ghi rõ ví dụ của nhà cung cấp đặt khoá trên địa chỉ (`?access-token=`), và dự án cố ý không làm theo: địa chỉ lọt vào nhật ký proxy, máy chủ trung gian.',
      '`redirect: \'error\'`: không đi theo chuyển hướng. Khoá nằm trong yêu cầu, đi theo chuyển hướng là có thể gửi khoá tới một nơi khác.',
      '`AbortSignal.timeout(...)`: không chờ mãi. Hết giờ thì ném, và ném là **mập mờ**.',
      'Lời lỗi không mang số điện thoại, mã hay khoá. Nhật ký là chỗ nhiều người đọc ([[84]]).'
    ] },
    { k: 'meo', t: 'Nhà cung cấp **nhận lệnh** chưa có nghĩa người dân **nhận tin**. Zalo có thể nhận rồi thất bại sau đó (số không dùng Zalo) mà máy chủ không biết. Vì vậy không tự chuyển sang SMS sau khi Zalo đã nhận; giao diện có nút “Không nhận được mã qua Zalo? Gửi qua SMS” để **người dân** tự chọn. Máy chủ chỉ nhận đúng tên một kênh đang mở cho trường đó.' },

    { k: 'h', t: 'Nội dung tin: trung tính và không dấu' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/kenh-gui-ma.js
      export const NOI_DUNG_MA = (ma, phut) =>
        \`Ma xac nhan cua ban: \${ma}. Het han sau \${phut} phut. Khong chia se ma nay cho bat ky ai.\`;
    ` },
    { k: 'ds', t: [
      '**Không có chữ “Công an”, “tố giác”, “phản ánh”.** Tin hiện trên màn hình khoá. Người nhà, người mượn máy, hay chính kẻ bị tố cầm máy đều đọc được.',
      '**Không dấu:** tin SMS có dấu tính giá gấp đôi.',
      'Người gửi hiện là tên dùng chung “Verify”, không phải tên đơn vị. Giao diện đã nói với bà con điều đó thì máy chủ phải **giữ lời**: kênh đó từ chối thì không được rơi sang kênh hiện tên đơn vị trên màn hình khoá. Lời hứa của giao diện là một ràng buộc của máy chủ.'
    ] },

    { k: 'h', t: 'Kênh thử, và cấu hình hai tầng' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/kenh-gui-ma.js (rút gọn)
      for (const ten of danhSach) {
        if (!TEN_HOP_LE.test(ten) || !BO_KET_NOI.has(ten)) {
          return { bat: false, danhSach: [], lyDo: \`kênh "\${ten}" chưa có bộ kết nối — TẮT gửi mã\` };
        }
      }
      /* Allow-list: chỉ máy GHI RÕ là máy cá nhân/máy test mới dùng kênh thử. Quên
         đặt NODE_ENV trên máy thật thì vẫn bị chặn (không so "khác production"). */
      if (danhSach.includes('thu') && !['development', 'test'].includes(env.NODE_ENV)) {
        return { bat: false, danhSach: [], lyDo: 'kênh "thu" trả mã ra màn hình — chỉ dùng khi NODE_ENV=development/test' };
      }
    ` },
    { k: 'ds', t: [
      '**Kênh lạ thì tắt cả tính năng**, không bỏ qua kênh đó. Bỏ qua thì người vận hành tưởng đang gửi Zalo mà thật ra không gửi gì. “Fail-safe, không fail-open.”',
      '**Kênh “thu”** không gửi đi đâu, trả mã ngay trong câu trả lời để lập trình viên bấm thử. Trên máy thật, đó là ai cũng “xác minh” được số của người khác. Điều kiện viết bằng allow-list `development`/`test`: quên đặt `NODE_ENV` là bị chặn.',
      '**Trần sai dạng thì tắt**: chữ, số 0, số âm đều không được đoán thành “không giới hạn”.'
    ] },
    { k: 'p', t: 'Người vận hành muốn đổi kênh và trần ngay trên trang cán bộ, không sửa tệp `.env` rồi khởi động lại. Dự án làm **hai tầng**: biến môi trường do người giữ máy chủ đặt là **giới hạn** (các kênh được phép, trần tối đa); lãnh đạo chọn **một** kênh trong số được phép và đặt trần trong khoảng 0 tới trần máy chủ.' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/cau-hinh-gui-ma.js
      export function chonKenh(danhSachMayChu) {
        return nho.kenh && danhSachMayChu.includes(nho.kenh) ? [nho.kenh] : danhSachMayChu;
      }
      export function tranHieuLuc(tranMayChu) {
        if (tranMayChu === null || tranMayChu === undefined) return tranMayChu;
        return nho.tran === null ? tranMayChu : Math.min(nho.tran, tranMayChu);
      }
    ` },
    { k: 'ds', t: [
      'Tài khoản cán bộ bị chiếm cũng **không mở được kênh mới**, không đốt quá trần máy chủ. Khoá nhà cung cấp chỉ nằm ở máy chủ.',
      'Trần 0 là tạm dừng gửi mã. Vì 0 là giá trị hợp lệ, phải phân biệt “chưa đặt” (`null`) với 0: đó là bài `??` và `||` ở [[27]].',
      'Kênh “thu” không bao giờ chọn được từ trang cán bộ. Giá trị hỏng trong CSDL (ai đó sửa tay) bị bỏ qua, không đoán.',
      'Không đọc được bảng cấu hình thì chạy theo biến môi trường: đó là cấu hình người vận hành đã duyệt, **không** phải chế độ yếu hơn.'
    ] },

    { k: 'h', t: 'Bắt buộc xác minh, và khi kênh hỏng' },
    { k: 'p', t: 'Người vận hành có thể bật “tin có tên **bắt buộc** xác minh số”. Nếu bật mà kênh gửi mã đang hỏng (hết tiền, chạm trần, thiếu cấu hình) thì sao? Dự án **từ chối tin có tên**, mời gửi ẩn danh hoặc gọi 113. Không tự cho qua: tự cho qua thì kẻ muốn gửi tin mạo danh số người khác chỉ cần làm kênh hỏng, ví dụ đốt hết trần ngày, là lớp bắt buộc biến mất.' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/routes/xac-minh-sdt.js
      export function cheDoBatBuoc(env = process.env) {
        const tho = String(env.XAC_MINH_SDT_BAT_BUOC ?? '').trim();
        if (tho === '' || tho === '0') return { batBuoc: false, giaTriLa: false };
        return { batBuoc: true, giaTriLa: tho !== '1' };
      }
    ` },
    { k: 'p', t: 'Giá trị lạ (`true`, `tat`…) thì coi như **bật** và báo lúc khởi động: gõ nhầm không được âm thầm nới lỏng. Muốn cho tin có tên đi qua lúc kênh hỏng, người vận hành đặt `0` rồi khởi động lại: một quyết định có chủ đích, có người chịu trách nhiệm, không phải máy tự quyết.' },
    { k: 'du-an', t: 'So hai bộ kết nối: `grep -n "MA_CHUA_GUI\\|redirect\\|timeout" server/src/lib/kenh/*.js`. Mỗi bộ coi những mã nào là “chắc chắn chưa gửi”? Rồi đọc chú thích đầu `server/src/lib/kenh/esms.js` về câu “nhà cung cấp nhận lệnh khác người dân nhận tin”.' }
  ],
  lam: [
    { k: 'thu', id: '82t', loai: 'js',
      de: 'Viết `trangThai(env, coKenh)` đọc cấu hình gửi mã. `env` là object biến môi trường; `coKenh` là mảng tên kênh đã có bộ kết nối. Trả `{ bat, danhSach, tran, lyDo }`; tắt thì `{ bat: false, danhSach: [], tran: null, lyDo }`. Xét theo thứ tự:\n\n1. `KENH_XAC_MINH_SDT` cắt khoảng trắng mà rỗng: `chua_khai`.\n2. Tách theo dấu phẩy, cắt khoảng trắng, chữ thường, bỏ phần rỗng. Có tên nào không khớp `/^[a-z][a-z0-9_]{0,19}$/` hoặc không có trong `coKenh`: `kenh_la` (tắt **cả** tính năng).\n3. Có `thu` mà `NODE_ENV` không phải đúng `development` hay `test`: `kenh_thu`.\n4. `NODE_ENV` không phải `development`/`test` mà `TURNSTILE_SECRET_KEY` cắt khoảng trắng rỗng: `thieu_turnstile`.\n5. `XAC_MINH_TRAN_NGAY` cắt khoảng trắng: rỗng thì 500; toàn chữ số và lớn hơn 0 thì là số đó; còn lại: `tran_sai`.\n6. Bật: `{ bat: true, danhSach, tran, lyDo: \'\' }`.',
      mau: ma`
        function trangThai(env, coKenh) {
          const danhSach = String(env.KENH_XAC_MINH_SDT || '').split(',').filter((t) => coKenh.includes(t));
          if (!danhSach.length) return { bat: false, danhSach: [], tran: null, lyDo: 'chua_khai' };
          if (danhSach.includes('thu') && env.NODE_ENV === 'production') return { bat: false, danhSach: [], tran: null, lyDo: 'kenh_thu' };
          return { bat: true, danhSach, tran: Number(env.XAC_MINH_TRAN_NGAY) || 500, lyDo: '' };
        }
      `,
      giai: GIAI_82T,
      giai_thich: 'Bản mẫu **bỏ qua** kênh lạ thay vì tắt: khai `zalo,viber` mà chưa có bộ kết nối Viber thì vẫn “bật”, người vận hành tưởng đang gửi qua Viber. Nó so “khác production”, nên quên đặt `NODE_ENV` trên máy thật là kênh thử trả mã ra màn hình. Nó không đòi Turnstile, và `Number(\'abc\') || 500` biến trần sai dạng thành 500, trần `0` cũng thành 500. Bản giải tắt cả tính năng ở mọi chỗ mơ hồ và nói lý do.',
      goi_y: ['Tách: `tho.split(\',\').map((s) => s.trim().toLowerCase()).filter(Boolean)`.', 'Allow-list máy thử: `[\'development\', \'test\'].includes(env.NODE_ENV)`; đừng viết `!== \'production\'`.', 'Trần: `/^\\d+$/.test(tho) && Number(tho) > 0`. Dùng `??` cho giá trị thiếu, đừng dùng `||` với số.'],
      kiem: [
        { goi: 'trangThai', vao: [{}, CO], ra: TAT('chua_khai') },
        { goi: 'trangThai', vao: [{ ...ENV_THAT, KENH_XAC_MINH_SDT: '   ' }, CO], ra: TAT('chua_khai') },
        { goi: 'trangThai', vao: [ENV_THAT, CO], ra: BAT(['zalo', 'sms']) },
        { goi: 'trangThai', vao: [{ ...ENV_THAT, KENH_XAC_MINH_SDT: ' Zalo , SMS ,' }, CO], ra: BAT(['zalo', 'sms']), bao: 'Cắt khoảng trắng, chữ thường, bỏ phần rỗng.' },
        { goi: 'trangThai', vao: [{ ...ENV_THAT, KENH_XAC_MINH_SDT: 'zalo,viber' }, CO], ra: TAT('kenh_la'), bao: 'Kênh chưa có bộ kết nối: tắt cả tính năng, không bỏ qua.' },
        { goi: 'trangThai', vao: [{ ...ENV_THAT, KENH_XAC_MINH_SDT: 'zalo;sms' }, CO], ra: TAT('kenh_la') },
        { goi: 'trangThai', vao: [{ ...ENV_THAT, KENH_XAC_MINH_SDT: 'thu' }, CO], ra: TAT('kenh_thu') },
        { goi: 'trangThai', vao: [{ KENH_XAC_MINH_SDT: 'thu', TURNSTILE_SECRET_KEY: 'k' }, CO], ra: TAT('kenh_thu'), bao: 'Quên đặt NODE_ENV: vẫn chặn kênh thử.' },
        { goi: 'trangThai', vao: [{ KENH_XAC_MINH_SDT: 'thu', NODE_ENV: 'Development' }, CO], ra: TAT('kenh_thu'), bao: 'Allow-list so đúng từng chữ.' },
        { goi: 'trangThai', vao: [{ KENH_XAC_MINH_SDT: 'thu', NODE_ENV: 'development' }, CO], ra: BAT(['thu']), bao: 'Máy thử: không cần Turnstile.' },
        { goi: 'trangThai', vao: [{ KENH_XAC_MINH_SDT: 'sms', NODE_ENV: 'production' }, CO], ra: TAT('thieu_turnstile') },
        { goi: 'trangThai', vao: [{ ...ENV_THAT, TURNSTILE_SECRET_KEY: '   ' }, CO], ra: TAT('thieu_turnstile') },
        { goi: 'trangThai', vao: [{ ...ENV_THAT, XAC_MINH_TRAN_NGAY: ' 200 ' }, CO], ra: BAT(['zalo', 'sms'], 200) },
        { goi: 'trangThai', vao: [{ ...ENV_THAT, XAC_MINH_TRAN_NGAY: 'abc' }, CO], ra: TAT('tran_sai') },
        { goi: 'trangThai', vao: [{ ...ENV_THAT, XAC_MINH_TRAN_NGAY: '0' }, CO], ra: TAT('tran_sai'), bao: 'Trần 0 ở biến môi trường là sai dạng, không phải “không giới hạn”.' },
        { goi: 'trangThai', vao: [{ ...ENV_THAT, XAC_MINH_TRAN_NGAY: '1e3' }, CO], ra: TAT('tran_sai') },
        { goi: 'trangThai', vao: [{ ...ENV_THAT, XAC_MINH_TRAN_NGAY: '-5' }, CO], ra: TAT('tran_sai') }
      ] },
    { k: 'thu', id: '82t2', loai: 'js',
      de: 'Hai hàm.\n\n**`async guiQuaKenh(danhSach, boKetNoi, truocMoiKenh)`**: `boKetNoi` là object thường, tên kênh → `{ guiMa }`. Đi lần lượt: tên không phải khoá **của chính** `boKetNoi` thì bỏ qua, không tốn lượt; gọi `await truocMoiKenh(i)`, ra `false` thì trả `{ ok: false, lyDo: \'het_tran\' }`; gọi `await guiMa()`: **ném lỗi** thì trả `{ ok: false, lyDo: \'map_mo\' }` ngay, trả `{ ok: true }` thì trả `{ ok: true, kenh: ten }`, còn lại sang kênh sau. Hết danh sách: `{ ok: false, lyDo: \'tu_choi\' }`.\n\n**`docTraLoi(httpOk, j)`** đọc trả lời của SpeedSMS. Mã là `String(j?.code ?? \'\')` cắt khoảng trắng. HTTP lỗi: ném. `status` là `success` và mã `00`: `{ ok: true }`. `status` là `error` và mã nằm trong `MA_CHUA_GUI` (có sẵn): `{ ok: false, lyDo: \'speedsms_\' + mã }`. Mọi trường hợp khác: ném.\n\nHàm thử `thu(danhSach, tran)` và các bộ kết nối giả có sẵn.',
      mau: CO_SAN_82T2 + '\n' + ma`
        async function guiQuaKenh(danhSach, boKetNoi, truocMoiKenh) {
          for (const ten of danhSach) {
            try {
              const kq = await boKetNoi[ten].guiMa();
              if (kq.ok) return { ok: true, kenh: ten };
            } catch {
              // lỗi thì thử kênh sau
            }
          }
          return { ok: false, lyDo: 'tu_choi' };
        }

        function docTraLoi(httpOk, j) {
          if (j && j.code === '00') return { ok: true };
          return { ok: false, lyDo: 'speedsms_' + (j ? j.code : '') };
        }
      `,
      giai: CO_SAN_82T2 + '\n' + GIAI_82T2,
      giai_thich: 'Bản mẫu gặp lỗi (hết giờ) thì **thử kênh sau**: Zalo có thể đã nhận và tính tiền, giờ thêm một tin SMS nữa. Nó không trừ trần trước mỗi kênh, và tra `boKetNoi[ten]` nên tên `constructor` cũng “có”. `docTraLoi` của bản mẫu coi mọi thứ không phải `00` là “chưa gửi”: mã 500 hay mã lạ sẽ làm hệ thống gửi thêm tin. Bản giải chỉ tin danh sách mã chắc chắn, còn lại ném.',
      goi_y: ['Tra khoá an toàn: `Object.hasOwn(boKetNoi, ten)`.', 'Thứ tự trong vòng lặp: kiểm có bộ kết nối, trừ trần, rồi mới gọi. `try … catch` chỉ bọc lời gọi `guiMa`.', '`docTraLoi`: kiểm `httpOk` trước; chỉ hai nhánh trả về, mọi thứ khác `throw new Error(...)`.'],
      kiem: [
        { goi: 'thu', vao: [['zalo-ok', 'sms-ok'], 5], ra: { ket: { ok: true, kenh: 'zalo-ok' }, daGoi: ['zalo-ok'], conTran: 4 } },
        { goi: 'thu', vao: [['zalo-tu-choi', 'sms-ok'], 5], ra: { ket: { ok: true, kenh: 'sms-ok' }, daGoi: ['zalo-tu-choi', 'sms-ok'], conTran: 3 }, bao: 'Từ chối rõ ràng: sang kênh sau, mỗi kênh một lượt trần.' },
        { goi: 'thu', vao: [['zalo-loi', 'sms-ok'], 5], ra: { ket: { ok: false, lyDo: 'map_mo' }, daGoi: ['zalo-loi'], conTran: 4 }, bao: 'Ném lỗi là mập mờ: dừng, không gửi tin thứ hai.' },
        { goi: 'thu', vao: [['zalo-tu-choi', 'sms-ok'], 1], ra: { ket: { ok: false, lyDo: 'het_tran' }, daGoi: ['zalo-tu-choi'], conTran: 0 }, bao: 'Trừ trần trước MỖI kênh.' },
        { goi: 'thu', vao: [['zalo-tu-choi', 'sms-tu-choi'], 5], ra: { ket: { ok: false, lyDo: 'tu_choi' }, daGoi: ['zalo-tu-choi', 'sms-tu-choi'], conTran: 3 } },
        { goi: 'thu', vao: [['viber', 'sms-ok'], 5], ra: { ket: { ok: true, kenh: 'sms-ok' }, daGoi: ['sms-ok'], conTran: 4 }, bao: 'Không có bộ kết nối: bỏ qua, không tốn lượt.' },
        { goi: 'thu', vao: [['constructor', 'sms-ok'], 5], ra: { ket: { ok: true, kenh: 'sms-ok' }, daGoi: ['sms-ok'], conTran: 4 }, bao: 'Tên lấy từ ngoài: chỉ nhận khoá của chính object.' },
        { goi: 'thu', vao: [['zalo-rong', 'sms-ok'], 5], ra: { ket: { ok: true, kenh: 'sms-ok' }, daGoi: ['zalo-rong', 'sms-ok'], conTran: 3 }, bao: 'Không trả gì: không phải đã gửi.' },
        { goi: 'thu', vao: [['zalo-ok'], 0], ra: { ket: { ok: false, lyDo: 'het_tran' }, daGoi: [], conTran: 0 } },
        { goi: 'thu', vao: [[], 5], ra: { ket: { ok: false, lyDo: 'tu_choi' }, daGoi: [], conTran: 5 } },
        { goi: 'docTraLoi', vao: [true, { status: 'success', code: '00' }], ra: { ok: true } },
        { goi: 'docTraLoi', vao: [true, { status: 'error', code: '300', message: 'không đủ tiền' }], ra: { ok: false, lyDo: 'speedsms_300' } },
        { goi: 'docTraLoi', vao: [true, { status: 'error', code: 105 }], ra: { ok: false, lyDo: 'speedsms_105' }, bao: 'Mã dạng số vẫn đọc được.' },
        { goi: 'docTraLoi', vao: [true, { status: 'error', code: ' 113 ' }], ra: { ok: false, lyDo: 'speedsms_113' } },
        { nem: 'docTraLoi', vao: [true, { status: 'error', code: '500' }], bao: 'Lỗi nội bộ của nhà cung cấp là mập mờ.' },
        { nem: 'docTraLoi', vao: [true, { status: 'error', code: '999' }], bao: 'Mã lạ là mập mờ.' },
        { nem: 'docTraLoi', vao: [false, { status: 'success', code: '00' }], bao: 'HTTP lỗi: ném.' },
        { nem: 'docTraLoi', vao: [false, { status: 'error', code: '300' }], bao: 'HTTP lỗi kèm mã chưa gửi: vẫn ném.' },
        { nem: 'docTraLoi', vao: [true, null], bao: 'Không đọc được: ném.' },
        { nem: 'docTraLoi', vao: [true, { status: 'success', code: '01' }] }
      ] },
    { k: 'tu-luan', id: '82v', de: 'Đang bật “tin có tên bắt buộc xác minh số”. Một buổi sáng nhà cung cấp tin nhắn báo hết tiền. Hai cách: (a) tự cho tin có tên đi qua không cần xác minh tới khi nạp tiền; (b) từ chối tin có tên, mời gửi ẩn danh hoặc gọi 113. Dự án chọn (b). Lập luận theo mô hình đe doạ. Ai được quyền gạt công tắc cho tin có tên đi qua, và vì sao không để máy tự gạt? (6–10 dòng.)',
      goi_y: '(a) là fail-open, và tấn công nó rất rẻ: kẻ muốn gửi tin mạo danh số người khác chỉ cần làm kênh hỏng, ví dụ bấm xin mã tới khi chạm trần ngày, là lớp bắt buộc biến mất. Tin mạo danh mang tên, số của một người thật là hại người đó. (b) là fail-safe mà không đóng kênh tố giác: tố giác ẩn danh không bao giờ bị đòi xác minh nên vẫn nhận, việc khẩn có 113. Gạt công tắc là việc của người vận hành máy chủ (đặt `XAC_MINH_SDT_BAT_BUOC=0` rồi khởi động lại): một quyết định có chủ đích, có người chịu trách nhiệm và có thời điểm rõ ràng. Máy tự gạt thì quyết định đó nằm trong tay kẻ đốt trần. Lời báo lúc đang bắt buộc không được mời “gửi không cần xác minh”, vì đó là lời hứa máy chủ không giữ.' }
  ],
  kiem: [
    { id: '82a', hoi: 'Vì sao tin nhắn chứa mã không có chữ “Công an” hay “tố giác”?', chon: ['Cho tin ngắn hơn', 'Vì nhà mạng cấm', 'Vì Zalo không duyệt', 'Tin hiện trên màn hình khoá; người nhà, người mượn máy, kẻ bị tố cầm máy đều đọc được'], dung: 3, giai: 'Nội dung trung tính bảo vệ người tố giác ngay trên màn hình điện thoại của chính họ. Người gửi hiện “Verify” cũng vì lý do đó.' },
    { id: '82b', hoi: 'Vì sao tin nhắn mã viết không dấu?', chon: ['Vì điện thoại cũ không hiện dấu', 'Tin SMS có dấu tính giá gấp đôi', 'Cho khó đọc', 'Vì mã hoá không nhận dấu'], dung: 1, giai: 'Mỗi tin là tiền thật; không dấu là một nửa chi phí cho cùng một nội dung.' },
    { id: '82c', hoi: 'Gọi Zalo bị hết giờ, không biết Zalo đã nhận lệnh chưa. Hệ thống làm gì?', chon: ['Dừng, không gửi SMS: có thể Zalo đã nhận và tính tiền', 'Gửi ngay qua SMS', 'Thử lại Zalo ba lần', 'Báo người dân là đã gửi'], dung: 0, giai: 'Trả lời mập mờ thì dừng. Chỉ khi nhà cung cấp từ chối rõ ràng bằng một mã trong danh sách “chắc chắn chưa gửi” mới thử kênh sau.' },
    { id: '82d', hoi: 'Vì sao bộ đếm theo **số điện thoại** đứng sau bộ đếm theo mạng, theo phiếu, theo máy?', chon: ['Cho nhanh hơn', 'Vì số đã băm', 'Lượt bị chặn ở lớp trước không được ăn hạn mức của số; không thì kẻ xấu khoá số người khác mà không tốn tin nào', 'Vì đếm theo số tốn tiền'], dung: 2, giai: 'Đếm dư thì chấp nhận được, nhưng phần dư phải rơi vào chính kẻ bắn dồn (mạng, phiếu, máy của họ), không rơi vào số của một người vô can.' },
    { id: '82e', hoi: 'Hệ thống chạm trần tin nhắn trong ngày. Điều gì ngừng lại?', chon: ['Cả trang web', 'Mọi ý kiến có tên', 'Chỉ việc gửi mã; ý kiến vẫn được nhận', 'Mọi ý kiến cho tới sáng mai'], dung: 2, giai: 'Kẻ phá đốt hết trần chỉ làm mất nhãn “đã xác minh số”. Riêng khi đang bật bắt buộc xác minh, tin có tên bị từ chối có lời mời gửi ẩn danh; tố giác ẩn danh vẫn nhận.' },
    { id: '82f', hoi: 'Máy chủ đặt trần 500 tin/ngày. Lãnh đạo nhập 2000 trên trang cán bộ. Trần có hiệu lực là bao nhiêu?', chon: ['500', '2000', '2500', 'Không giới hạn'], dung: 0, giai: 'Trần máy chủ là trần cứng: `Math.min(tranLuu, tranMayChu)`. Tài khoản cán bộ bị chiếm cũng không đốt quá được.' },
    { id: '82g', hoi: 'Vì sao kênh thử được mở bằng điều kiện `NODE_ENV` là `development` hoặc `test`, chứ không phải `NODE_ENV !== \'production\'`?', chon: ['Viết ngắn hơn', 'Vì `production` viết dài', 'Vì Node không có `production`', 'Quên đặt `NODE_ENV` trên máy thật thì vẫn bị chặn: allow-list, không deny-list'], dung: 3, giai: 'Kênh thử trả mã ra màn hình. Trên máy thật đó là ai cũng xác minh được số của người khác. Điều kiện phải đúng khi người vận hành quên một biến.' },
    { id: '82h', hoi: 'Lớp “mỗi máy 3 mã/giờ” có chặn được kẻ đốt tiền không?', chon: ['Có, đó là lớp chính', 'Không: mã máy do trình duyệt tự sinh, máy tự động đổi mỗi lượt; lớp này giữ người dùng thật', 'Có, vì mã máy đã băm', 'Không, vì nó đứng sau lớp số'], dung: 1, giai: 'Chặn chi phí là việc của cổng vào, phiếu mở form, giới hạn theo mạng và trần ngày. Chú thích dự án ghi rõ điều đó để không ai dựa nhầm.' }
  ],
  them: [
    { k: 'thu', id: '82u', loai: 'express', cao: true,
      de: 'Dựng `POST /api/gui-ma` nhận `{ soDienThoai, kenh? }`. Có sẵn `soDiDong`, `guiQuaKenh(danhSach, so, truocMoiKenh)` (giả: Zalo từ chối rõ ràng số tận cùng 5), `giuLuot(bo, khoa, toiDa)`, `KENH_MO` và ngưỡng `MANG = 3`, `SO = 2`, `TRAN = 7`. Theo thứ tự:\n\n1. Số không hợp lệ: 400 `{ error: \'' + LOI_SO + '\' }`.\n2. Có `kenh` (khác `undefined`, `null`): phải là chuỗi nằm **đúng** trong `KENH_MO`, không thì 400 `code: \'KENH_CHUA_MO\'`; hợp lệ thì chỉ gửi qua kênh đó.\n3. Giữ lượt theo **mạng** (`req.ip`), rồi theo **số**. Hết lượt: 429 `code: \'QUA_NHIEU_MA\'`.\n4. Gửi, trừ trần cho **từng** kênh thử (`truocMoiKenh`). Chạm trần: 503 `code: \'XAC_MINH_TAT\'`; không gửi được vì lý do khác: 502 `code: \'CHUA_GUI_DUOC\'`.\n5. Được: 200 `{ ok: true, kenh }`.',
      mau: NEN_82U + '\n' + ma`
        const app = express();
        app.use(express.json());
        const dem = new Map();

        app.post('/api/gui-ma', async (req, res) => {
          const b = req.body || {};
          const so = soDiDong(b.soDienThoai);
          if (!so) return res.status(400).json({ error: '${LOI_SO}' });
          const danhSach = b.kenh ? [String(b.kenh).toLowerCase()] : KENH_MO;
          const nhieu = { error: 'Số này đã yêu cầu nhiều mã.', code: 'QUA_NHIEU_MA' };
          if (!giuLuot(dem, 'so:' + so, SO)) return res.status(429).json(nhieu);
          if (!giuLuot(dem, 'mang:' + (req.headers['x-forwarded-for'] || req.ip), MANG)) return res.status(429).json(nhieu);
          if (!giuLuot(dem, 'tran-ngay', TRAN)) return res.status(503).json({ code: 'XAC_MINH_TAT' });
          const gui = await guiQuaKenh(danhSach, so, async () => true);
          if (!gui.ok) return res.status(502).json({ code: 'CHUA_GUI_DUOC' });
          res.json({ ok: true, kenh: gui.kenh });
        });

        app.listen(4000);
      `,
      giai: NEN_82U + '\n' + GIAI_82U,
      giai_thich: 'Bản mẫu đếm **số trước, mạng sau**: kẻ đã hết lượt mạng bấm hai lần cho số của người khác là số đó bị khoá, người thật xin mã từ mạng nhà mình cũng bị từ chối. Nó trừ trần theo yêu cầu chứ không theo từng tin (Zalo từ chối rồi sang SMS là hai tin bị tính tiền), tin tiêu đề `x-forwarded-for` do người gửi tự đặt, và tự đổi `SMS` thành `sms`. Bản giải giữ đúng thứ tự lớp như dự án.',
      goi_y: ['Hai lần `giuLuot` theo thứ tự: `\'mang:\' + req.ip` rồi `\'so:\' + so`.', 'Trừ trần trong `truocMoiKenh`: `async () => giuLuot(dem, \'tran-ngay\', TRAN)`.', 'Kiểm `kenh`: `typeof b.kenh !== \'string\' || !KENH_MO.includes(b.kenh)`.'],
      mau_yc: [
        { method: 'POST', url: '/api/gui-ma', body: { soDienThoai: '0938271642' }, ten: 'xin mã' },
        { method: 'POST', url: '/api/gui-ma', body: { soDienThoai: '0938271645' }, ten: 'số không dùng Zalo' }
      ],
      kiem: [
        { yeu_cau: GM({ soDienThoai: '0938271642' }), trang_thai: 200, json_co: { ok: true, kenh: 'zalo' } },
        { yeu_cau: GM({ soDienThoai: '0938 271 645' }), trang_thai: 200, json_co: { ok: true, kenh: 'sms' }, bao: 'Zalo từ chối rõ ràng: sang SMS (tốn hai lượt trần).' },
        { yeu_cau: GM({ soDienThoai: '+12025550123' }), trang_thai: 400, json_co: { error: LOI_SO }, bao: 'Không gửi ra số quốc tế.' },
        { yeu_cau: GM({ soDienThoai: '0938271642', kenh: 'SMS' }), trang_thai: 400, json_co: { code: 'KENH_CHUA_MO' }, bao: 'Không tự đổi chữ hoa.' },
        { yeu_cau: GM({ soDienThoai: '0938271642', kenh: 'thu' }), trang_thai: 400, json_co: { code: 'KENH_CHUA_MO' } },
        { yeu_cau: GM({ soDienThoai: '0938271642', kenh: ['sms'] }), trang_thai: 400, json_co: { code: 'KENH_CHUA_MO' }, bao: 'Không nhận kiểu lạ.' },
        { yeu_cau: GM({ soDienThoai: '0938271643', kenh: 'sms' }), trang_thai: 200, json_co: { ok: true, kenh: 'sms' } },
        { yeu_cau: GM({ soDienThoai: V }), trang_thai: 429, json_co: { code: 'QUA_NHIEU_MA' }, bao: 'Mạng này đã hết lượt.' },
        { yeu_cau: GM({ soDienThoai: V }), trang_thai: 429, json_co: { code: 'QUA_NHIEU_MA' } },
        { yeu_cau: GM({ soDienThoai: '0938271646' }, null, { headers: { 'x-forwarded-for': '198.51.100.99' } }), trang_thai: 429, json_co: { code: 'QUA_NHIEU_MA' }, bao: 'Đổi tiêu đề không có bộ đếm mới.' },
        { yeu_cau: GM({ soDienThoai: V }, B), trang_thai: 200, json_co: { ok: true, kenh: 'zalo' }, bao: 'Lượt bị chặn ở lớp mạng không được ăn hạn mức của số người khác.' },
        { yeu_cau: GM({ soDienThoai: V }, B), trang_thai: 200, json_co: { ok: true, kenh: 'zalo' } },
        { yeu_cau: GM({ soDienThoai: V }, B), trang_thai: 429, json_co: { code: 'QUA_NHIEU_MA' }, bao: 'Số đã đủ lượt.' },
        { yeu_cau: GM({ soDienThoai: '0938271655' }, C), trang_thai: 503, json_co: { code: 'XAC_MINH_TAT' }, bao: 'Zalo lấy lượt trần cuối, SMS không còn lượt: chạm trần.' },
        { yeu_cau: GM({ soDienThoai: '0938271642' }, C), trang_thai: 503, json_co: { code: 'XAC_MINH_TAT' } }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'OWASP API4:2023 Unrestricted Resource Consumption (ví dụ tin nhắn tốn tiền)', url: 'https://owasp.org/API-Security/editions/2023/en/0xa4-unrestricted-resource-consumption/', loai: 'doc' },
      { ten: 'OWASP API6:2023 Unrestricted Access to Sensitive Business Flows', url: 'https://owasp.org/API-Security/editions/2023/en/0xa6-unrestricted-access-to-sensitive-business-flows/', loai: 'doc' },
      { ten: 'MDN: AbortSignal.timeout()', url: 'https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static', loai: 'doc' },
      { ten: 'YouTube: SMS pumping fraud (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=SMS+pumping+fraud', loai: 'video' }
    ] }
  ]
};
