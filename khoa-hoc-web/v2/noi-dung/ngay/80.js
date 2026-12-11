'use strict';
const { ma } = require('../../cong-cu');

const M1 = 'b3f1c2d4-5e6f-4a7b-8c9d-0e1f2a3b4c5d';
const M2 = '6a2e9f10-3c4b-4d5e-9f60-7182a3b4c5d6';
const M3 = 'c0ffee00-1111-4222-8333-944455556666';
const KIOSK = 'a1b2c3d4-e5f6-4a1b-9c2d-3e4f5a6b7c8d';
const BAY = 1767225600;

const KHOA = [
  { identifier: M1, kind: 'device', loai_don: 'co_ten', expires_at: BAY + 3600, reason: 'Cán bộ đánh dấu tin giả' },
  { identifier: M1, kind: 'device', loai_don: 'an_danh', expires_at: BAY + 3600, reason: 'Dòng cũ' },
  { identifier: M2, kind: 'device', loai_don: 'khong_ro', expires_at: BAY + 3600, reason: 'Dòng cũ' },
  { identifier: M3, kind: 'device', loai_don: 'co_ten', expires_at: BAY - 60, reason: 'Đã hết hạn' },
  { identifier: '203.0.113.10', kind: 'ip', loai_don: 'co_ten', expires_at: BAY + 3600, reason: 'Dòng cũ' },
  { identifier: KIOSK, kind: 'device', loai_don: 'co_ten', expires_at: BAY + 3600, reason: 'Ai đó gửi rác ở kiosk' },
  { identifier: KIOSK, kind: 'trusted_device', loai_don: null, expires_at: null, reason: 'Máy kiosk trụ sở' }
];

const GIAI_80T = ma`
  const DANG_MA = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  function layMaThietBi(tho) {
    if (typeof tho !== 'string') return '';              // chỉ nhận chuỗi
    const id = tho.trim().toLowerCase();
    return DANG_MA.test(id) ? id : '';
  }

  /* MỘT cửa duy nhất, mặc định từ chối: chỉ tin có tên mới chịu hậu quả theo máy */
  function loaiDonChiuKhoa(anDanh) {
    return anDanh === false ? 'co_ten' : null;
  }

  function kiemBiKhoa(than, khoa, bayGio) {
    const id = layMaThietBi(than?.deviceId);
    if (!id) return { biKhoa: false, lyDo: '' };
    const loai = loaiDonChiuKhoa(than?.anDanh);
    if (!loai) return { biKhoa: false, lyDo: '' };
    const ds = Array.isArray(khoa) ? khoa : [];
    if (ds.some((k) => k.kind === 'trusted_device' && k.identifier === id)) return { biKhoa: false, lyDo: '' };
    const k = ds.find((x) => x.kind === 'device' && x.identifier === id && x.loai_don === loai && x.expires_at > bayGio);
    return k ? { biKhoa: true, lyDo: k.reason || 'không ghi lý do' } : { biKhoa: false, lyDo: '' };
  }
`;

const GIAI_80T2 = ma`
  const NGUONG = 3;
  const DA_DUYET = ['processing', 'resolved', 'rejected'];

  function xetTaiPham(dsDon, anDanh) {
    if (anDanh !== false) return { taiPham: false, soLan: 0 };   // tin ẩn danh không bao giờ tái phạm
    const quyetDinh = (Array.isArray(dsDon) ? dsDon : [])
      .filter((d) => d.anDanh === false)
      .filter((d) => (d.status === 'spam' && d.canBoBam === true && d.khongTinh !== true) || DA_DUYET.includes(d.status))
      .slice(0, NGUONG);
    const soLan = quyetDinh.filter((d) => d.status === 'spam').length;
    return { taiPham: quyetDinh.length === NGUONG && soLan === NGUONG, soLan };
  }
`;

const LOI_NGAN = 'Nội dung quá ngắn.';
const LOI_SDT = 'Mỗi số điện thoại chỉ được gửi tối đa 2 ý kiến trong 1 giờ.';
const LOI_TRAN = 'Mạng bà con đang dùng đã gửi quá nhiều ý kiến trong 1 giờ. Bà con vui lòng gửi lại sau. Việc khẩn cấp xin gọi ngay 113.';
const LOI_CAN_THEM = 'Mạng bà con đang dùng vừa có nhiều ý kiến gửi lên. Bà con bấm xác minh "không phải người máy" thêm một lần để gửi.';
const LOI_KHONG_QUA = 'Bước xác minh thêm chưa thành công. Bà con chờ vài phút rồi bấm gửi lại.';

const NEN_80U = ma`
  const express = require('express');
  // ---- có sẵn, giữ nguyên ----
  /* Cloudflare giả: tt-1 … tt-5 đạt MỘT lần; mọi thứ khác không đạt */
  const daDung = new Set();
  async function xacMinhNghiemNgat(token) {
    await Promise.resolve();
    if (typeof token !== 'string' || !token || token.length > 2048) return false;
    if (/^tt-[1-5]$/.test(token) && !daDung.has(token)) { daDung.add(token); return true; }
    return false;
  }
  let soDon = 0;
  async function luu(don) { await Promise.resolve(); soDon += 1; return 'HT' + String(soDon).padStart(4, '0'); }
  const MEM = 2, TRAN = 4, TOI_DA_SDT = 2;   // ngưỡng bài tập, mỗi giờ
  // ---- hết phần có sẵn ----
`;

const GIAI_80U = ma`
  const app = express();
  app.use(express.json());

  const theoMang = new Map(), theoSo = new Map();   // bài tập: coi như cùng một giờ

  app.post('/api/y-kien', async (req, res) => {
    const b = req.body || {};
    if (typeof b.noi_dung !== 'string' || b.noi_dung.trim().length < 5) return res.status(400).json({ error: '${LOI_NGAN}' });
    const mang = req.ip;                                     // chỉ req.ip
    const sdt = typeof b.sdt === 'string' && b.sdt ? b.sdt : null;

    /* THEO SỐ: cứng. Kiểm trước để không tốn lượt hỏi Cloudflare */
    if (sdt && (theoSo.get(sdt) || 0) >= TOI_DA_SDT) return res.status(429).json({ error: '${LOI_SDT}' });

    /* THEO MẠNG: mềm tới trần, rồi cứng */
    const soMang = theoMang.get(mang) || 0;
    if (soMang >= TRAN) return res.status(429).json({ error: '${LOI_TRAN}' });
    if (soMang >= MEM) {
      const coMa = typeof b.xacMinhThem === 'string' && b.xacMinhThem !== '';
      if (!coMa) return res.status(429).json({ error: '${LOI_CAN_THEM}', code: 'CAN_XAC_MINH_THEM' });
      if (!(await xacMinhNghiemNgat(b.xacMinhThem))) {
        return res.status(429).json({ error: '${LOI_KHONG_QUA}', code: 'XAC_MINH_THEM_KHONG_QUA' });
      }
    }

    const maTra = await luu({ noi_dung: b.noi_dung });
    theoMang.set(mang, soMang + 1);
    if (sdt) theoSo.set(sdt, (theoSo.get(sdt) || 0) + 1);
    res.status(201).json({ ma: maTra });
  });

  app.listen(4000);
`;

const DU = 'Đèn đường hẻm 12 hỏng nhiều ngày.';
const YK = (than, ip, them = {}) => Object.assign({ method: 'POST', url: '/api/y-kien', body: Object.assign({ noi_dung: DU }, than) }, ip ? { ip } : {}, them);
const DON = (status, canBoBam, khongTinh = false, anDanh = false) => ({ status, canBoBam, khongTinh, anDanh });

module.exports = {
  n: 80,
  muc_tieu: [
    'Giải thích vì sao dự án không khoá theo IP ở bất kỳ đâu, mà khoá theo mã thiết bị, có hạn',
    'Hiểu chặn ngầm: được gì, mất gì, và vì sao tin ẩn danh không bao giờ bị chặn ngầm',
    'Viết đúng cửa “mặc định từ chối” cho hậu quả theo máy, và luật tái phạm “liên tiếp chứ không cộng dồn”',
    'Dựng chặn mềm theo mạng (mời xác minh thêm) và chặn cứng theo số điện thoại'
  ],
  hoc: [
    { k: 'p', t: 'Chống tin rác ở đây khó hơn một trang web thường, vì có **ba** yêu cầu kéo ngược nhau: chặn được kẻ phá (mối đe doạ 3), **không chặn oan** người tố giác thật, và **không để chính cơ chế chặn làm lộ người gửi** (mối đe doạ 2). Đầu tệp `server/src/lib/chan-spam.js` là một bài giảng về cả ba.' },

    { k: 'h', t: 'Không khoá theo IP, ở bất kỳ đâu' },
    { k: 'ma', ngon: 'js', t: ma`
       * VÌ SAO KHÔNG KHOÁ THEO ĐỊA CHỈ IP:
       * Nhà mạng di động Việt Nam dùng CGNAT — hàng trăm, có khi hàng nghìn thuê bao
       * cùng ra Internet bằng MỘT địa chỉ IP công cộng. Khoá IP là khoá oan cả vùng
       * thuê bao. Bà con ở quê phần lớn vào bằng 4G — đúng nhóm bị chặn oan nhiều
       * nhất, mà cũng đúng nhóm cần kênh tố giác nhất.
    ` },
    { k: 'p', t: 'Chú thích kể tiếp một chuyện đáng nhớ: từng có một lớp “dự phòng” khoá IP 2 giờ. Lớp đó **chưa từng chạy**: nó lưu IP đã băm nhưng kiểm bằng IP thô, nên không bao giờ khớp. Vậy mà cán bộ vẫn được báo “đã khoá”. Sửa cho nó chạy thì một cú bấm lên đơn gửi qua 4G sẽ chặn ngầm cả vùng thuê bao. Nên dự án **gỡ hẳn**, và ghi lại để không ai thêm lại.' },
    { k: 'canh', t: 'Một lớp bảo vệ âm thầm không làm gì còn tệ hơn không có: mọi người tin là có. Khi viết một lớp chặn, viết luôn **test chứng minh nó chặn được** ([[86]]).' },
    { k: 'p', t: 'IP (đã băm) chỉ còn dùng cho **giới hạn tần suất**: quá ngưỡng thì trả 429 **thẳng** cho người gửi, ai cũng biết mình bị giới hạn và vì sao. Không có chuyện chặn ngầm theo IP.' },

    { k: 'h', t: 'Mã thiết bị và chặn ngầm' },
    { k: 'ma', ngon: 'js', t: ma`
      /** Mã thiết bị hợp lệ: UUID v4 do trình duyệt sinh bằng crypto.randomUUID() */
      const DANG_MA_THIET_BI = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

      export function layMaThietBi(req) {
        /* Chỉ nhận chuỗi: String(['<mã>']) cũng ra đúng dạng mã, mà mảng hay object
           không phải thứ giao diện nào gửi — nhận kiểu lạ là mở thêm đường đi vòng. */
        const tho = req?.body?.deviceId;
        if (typeof tho !== 'string') return '';
        const id = tho.trim().toLowerCase();
        return DANG_MA_THIET_BI.test(id) ? id : '';
      }
    ` },
    { k: 'p', t: 'Trình duyệt tự sinh mã, cất trong máy. Kẻ cố tình vẫn bịa được mã mới cho mỗi lần gửi; lớp này chỉ đóng đường “không có gì để khoá”. Khi cán bộ bấm “Tin rác” trên một tin có tên, máy gửi tin đó bị khoá. Lần sau máy đó gửi, nó **vẫn thấy “Gửi thành công”**:' },
    { k: 'ma', ngon: 'js', t: ma`
       * VÌ SAO CHẶN NGẦM CHỨ KHÔNG BÁO THẲNG:
       * Báo thẳng "bạn đã bị khoá" là mách nước cho kẻ phá hoại. Họ biết ngay mà
       * xoá bộ nhớ trình duyệt, đổi máy, đổi mạng — vòng lặp không hồi kết.
       *
       * Chặn ngầm thì họ vẫn thấy "Gửi thành công", vẫn nhận mã tra cứu, tưởng mọi
       * thứ bình thường. Đơn được lưu nhưng đánh dấu is_spam = 1, không vào hàng chờ
       * của cán bộ. Họ mất hứng dần vì thấy gửi mãi chẳng ai xử lý.
       *
       * ⚠️ ĐÁNH ĐỔI PHẢI NÓI RÕ:
       * Chặn ngầm cũng có thể chặn oan người vô can — máy ở tiệm net, điện thoại
       * mượn của người thân. Vì vậy:
       *   · Khoá LUÔN CÓ HẠN (24 giờ), không bao giờ vĩnh viễn
       *   · Đơn bị chặn VẪN ĐƯỢC LƯU, cán bộ xem lại được ở màn hình riêng
       *   · Cán bộ gỡ khoá được bất cứ lúc nào
    ` },
    { k: 'p', t: 'Tra cứu mã của một tin bị chặn ngầm cũng hiện “Đã tiếp nhận”, không lộ gì ([[78]]). Máy kiosk ở trụ sở, máy dùng chung ở nhà văn hoá được đánh dấu **tin cậy** và không bao giờ bị khoá tự động: một người gửi rác không được làm mất kênh của mọi người dùng chung máy đó, những người không có điện thoại riêng.' },

    { k: 'h', t: 'Khi chính việc chặn làm lộ người gửi' },
    { k: 'p', t: 'Phần sâu nhất của tệp. Lúc đầu một khoá chặn **mọi** loại tin. Chú thích tả lại đường lộ:' },
    { k: 'ma', ngon: 'js', t: ma`
       * Khoá do đơn loại nào gây ra thì CHỈ chặn đơn loại đó. Trước đây một khoá
       * chặn mọi loại, và đó là đường lộ người tố giác: cán bộ đánh rác một đơn có
       * tên của ông P là khoá máy của P; tố giác ẩn danh P gửi sau đó bị chặn ngầm,
       * nằm trong danh sách nghi rác, tạo sau giờ khoá. Ít máy bị khoá thì đơn đó
       * gần như chắc chắn là của P. Chiều ngược lại cũng vậy.
    ` },
    { k: 'p', t: 'Tách theo loại vẫn chưa đủ: hai tin **ẩn danh** của cùng một người cũng nối được qua cùng con đường (tin thứ hai bị chặn ngầm ngay sau khi tin thứ nhất bị đánh rác). Nên quyết định cuối cùng là: **tin ẩn danh không chịu hậu quả nào theo máy hay theo mạng**. Không lưu mã máy, không khoá, không đếm tái phạm, không bao giờ bị chặn ngầm. Mọi hàm đi qua một cửa:' },
    { k: 'ma', ngon: 'js', t: ma`
      function loaiDonChiuKhoa(anDanh, viec) {
        if (anDanh === false) return 'co_ten';
        if (anDanh !== true) console.error(\`[chặn spam] \${viec} bị gọi thiếu cờ anDanh — bỏ qua\`);
        return null;
      }
    ` },
    { k: 'ds', t: [
      '**Một cửa, mặc định từ chối.** Chỉ đúng `false` mới mở. Quên truyền cờ (`undefined`) thì không khoá gì, và ghi nhật ký để người sửa biết.',
      '**Đánh đổi đã chấp nhận:** kẻ rải rác ẩn danh không bị khoá máy. Bù lại còn Turnstile, giới hạn theo mạng (tin ẩn danh chặt hơn nhiều), chặn trùng, và hàng kiểm duyệt ẩn danh. “Khoá máy vốn không chặn được người mở tab ẩn danh.”',
      '**Bài học chung:** mỗi khi hệ thống phản ứng **khác đi** với một người (chặn, chậm, cảnh báo), hỏi: người đọc CSDL có nhìn thấy phản ứng đó không? Nếu thấy, nó có nối được hai việc của cùng một người không?'
    ] },

    { k: 'h', t: 'Tái phạm: liên tiếp, không cộng dồn' },
    { k: 'p', t: 'Khoá thường 24 giờ. Máy bị cán bộ đánh rác **ba lần liên tiếp** trong một tháng thì khoá một tháng (lúc viết bài). Ba quy tắc giữ cho luật này không thành công cụ hại người:' },
    { k: 'so', t: [
      '**Liên tiếp, không cộng dồn.** Chỉ xét ba quyết định gần nhất của cán bộ với máy đó; xen giữa một tin được duyệt là chuỗi đứt. Cộng dồn thì người báo tin tích cực, gửi năm mươi tin thật và lỡ bị đánh nhầm ba lần, cũng bị khoá.',
      '**Chỉ đếm cú bấm của cán bộ trên chính tin đó.** Tin bị **máy** tự chặn ngầm (vì máy đang bị khoá) không phải bằng chứng gì mới; đếm nó thì một lần khoá 24 giờ tự đẻ ra chuỗi ba lần và leo thang lên một tháng mà không ai bấm nút nào.',
      '**Không dọn theo lô.** Từng có chức năng: một cú “Tin rác” cuốn luôn mọi tin cùng máy trong 24 giờ. Một cú bấm thành “ba lần”. Đã gỡ.',
      '**Khoá dài vẫn có hạn.** Một tháng, không vĩnh viễn: mã thiết bị đổi chủ được.'
    ] },

    { k: 'h', t: 'Hỏng thì nghiêng về phía nào' },
    { k: 'bang', dau: ['Thiếu bảng hay CSDL lỗi khi…', 'Làm gì', 'Vì sao'], dong: [
      ['Kiểm máy có bị khoá không', '**Không chặn ai**', '“Thà để lọt spam còn hơn chặn oan toàn bộ người dân vì thiếu một bảng.”'],
      ['Xét tái phạm, xét tin có gây khoá không', '**Không khoá**', '“Khoá thiếu một lần nhẹ hơn khoá oan vô hạn.”'],
      ['Đếm lần thử PIN ([[78]])', '**Không mở phòng**', 'Không đếm được thì không cho thử'],
      ['Mã hoá danh tính ([[77]])', '**Từ chối tin có tên**', 'Không lưu danh tính chữ trần']
    ] },
    { k: 'luat', t: '“Fail-safe, không fail-open” nghĩa là hỏng thì nghiêng về phía **an toàn cho người tố giác**, không phải “hỏng thì chặn hết”. Chặn hết mọi tin khi một bảng chống rác hỏng là cắt kênh tố giác. Mỗi chỗ phải tự hỏi: hỏng ở đây thì ai bị hại?' },

    { k: 'h', t: 'Chặn mềm theo mạng, chặn cứng theo số' },
    { k: 'p', t: 'Giới hạn theo mạng vẫn cần, nhưng CGNAT làm nó chặn oan. ADR-006 chọn **chặn mềm**: mạng vượt ngưỡng thì không chặn ngay, mà mời người gửi xác minh “không phải người máy” thêm một lần bằng một mã **tươi** (dùng một lần, khác vé vào cửa). Có trần cứng phía trên: vượt trần thì chặn hẳn. Còn giới hạn theo **số điện thoại** thì cứng: cùng một số là cùng một người, xác minh thêm không mở được.' },
    { k: 'ds', t: [
      '**Hai mã lỗi khác nhau.** `CAN_XAC_MINH_THEM` (chưa có mã: giao diện mở ô xác minh) và `XAC_MINH_THEM_KHONG_QUA` (có mã mà không qua: báo lỗi). Dùng chung một mã thì giao diện mở lại ô, gửi lại, mãi mãi.',
      '**Kiểm số trước, hỏi Cloudflare sau.** Số đã hết lượt thì không tốn một lượt hỏi Cloudflare.',
      '**Hỏi Cloudflare trước khi giữ chỗ** ([[72]]): gọi ra ngoài có thể mất vài giây; làm trong lúc giữ chỗ thì cả mạng 4G chung bị chờ theo.',
      '**Kiểm nghiêm ngặt:** hàm xác minh thêm từ chối cả khi chưa bật Turnstile, kể cả ở máy `development`. Đây là lối **mở thêm**; không kiểm được thì giữ nguyên giới hạn.'
    ] },
    { k: 'p', t: 'Sau mọi lớp đó, tin có tên vào hàng **sàng lọc**, tin ẩn danh vào hàng **kiểm duyệt**. Cán bộ phân biệt “Tin giả” (vào thùng rác, **không** khoá máy: người báo nhầm không phải kẻ phá) với “Tin rác” (vào thùng rác **và** khoá máy).' },
    { k: 'du-an', t: 'Đếm số lần hàm cửa được gọi: `grep -n "loaiDonChiuKhoa(" server/src/lib/chan-spam.js`. Mỗi hàm gây hậu quả theo máy có đi qua nó không? Rồi tìm hai mã lỗi chặn mềm: `grep -rn "CAN_XAC_MINH_THEM\\|XAC_MINH_THEM_KHONG_QUA" server/src src --include=*.js --include=*.ts --include=*.tsx`. Giao diện xử lý mỗi mã thế nào?' }
  ],
  lam: [
    { k: 'thu', id: '80t', loai: 'js',
      de: 'Viết `kiemBiKhoa(than, khoa, bayGio)`. `than` có `deviceId` (thô, như trình duyệt gửi) và `anDanh`; `khoa` là các dòng `{ identifier, kind, loai_don, expires_at, reason }`; `bayGio` tính bằng giây. Trả `{ biKhoa, lyDo }`. Theo thứ tự: mã máy phải là **chuỗi**, cắt khoảng trắng, đổi chữ thường, khớp dạng UUID `/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i`, không thì không khoá; chỉ tin có `anDanh === false` mới xét (loại `\'co_ten\'`), còn lại không khoá; có dòng `kind === \'trusted_device\'` cho máy này thì không khoá; chặn khi có dòng `kind === \'device\'`, đúng máy, `loai_don === \'co_ten\'`, `expires_at > bayGio`, khi đó `lyDo` là `reason`. Dòng `kind === \'ip\'` không bao giờ chặn ai. Không chặn thì `lyDo` là `\'\'`.',
      mau: ma`
        function kiemBiKhoa(than, khoa, bayGio) {
          const id = String(than.deviceId || '');
          const k = khoa.find((x) => x.identifier === id && x.expires_at > bayGio);
          return k ? { biKhoa: true, lyDo: k.reason } : { biKhoa: false, lyDo: '' };
        }
      `,
      giai: GIAI_80T,
      giai_thich: 'Bản mẫu khoá mọi thứ khớp mã: tin ẩn danh bị chặn ngầm theo dòng khoá cũ (đúng đường lộ người tố giác), dòng `khong_ro` chặn bừa, máy kiosk tin cậy bị khoá, mã viết hoa không nhận ra, và nhận cả mảng. Bản đúng đi qua **một cửa** `loaiDonChiuKhoa` mặc định từ chối, miễn trừ máy tin cậy trước mọi thứ, chỉ đọc dòng `device` cùng loại còn hạn. Để ý: đầu vào không rõ (`anDanh` thiếu) thì kết quả là **không khoá**, vì khoá nhầm ở đây có thể làm lộ người.',
      goi_y: ['Tách hàm nhỏ: `layMaThietBi(tho)` và `loaiDonChiuKhoa(anDanh)`.', 'Máy tin cậy: `khoa.some((k) => k.kind === \'trusted_device\' && k.identifier === id)`.', 'Dòng chặn phải khớp **cả bốn**: `kind`, `identifier`, `loai_don`, `expires_at > bayGio`.'],
      kiem: [
        { goi: 'kiemBiKhoa', vao: [{ deviceId: M1, anDanh: false }, KHOA, BAY], ra: { biKhoa: true, lyDo: 'Cán bộ đánh dấu tin giả' } },
        { goi: 'kiemBiKhoa', vao: [{ deviceId: '  ' + M1.toUpperCase() + ' ', anDanh: false }, KHOA, BAY], ra: { biKhoa: true, lyDo: 'Cán bộ đánh dấu tin giả' }, bao: 'Chuẩn hoá mã máy.' },
        { goi: 'kiemBiKhoa', vao: [{ deviceId: M1, anDanh: true }, KHOA, BAY], ra: { biKhoa: false, lyDo: '' }, bao: 'Tin ẩn danh không bao giờ bị chặn ngầm, kể cả còn dòng khoá cũ.' },
        { goi: 'kiemBiKhoa', vao: [{ deviceId: M1 }, KHOA, BAY], ra: { biKhoa: false, lyDo: '' }, bao: 'Không nói rõ loại tin: không khoá.' },
        { goi: 'kiemBiKhoa', vao: [{ deviceId: M2, anDanh: false }, KHOA, BAY], ra: { biKhoa: false, lyDo: '' }, bao: 'Dòng khong_ro không chặn gì.' },
        { goi: 'kiemBiKhoa', vao: [{ deviceId: M3, anDanh: false }, KHOA, BAY], ra: { biKhoa: false, lyDo: '' }, bao: 'Khoá đã hết hạn.' },
        { goi: 'kiemBiKhoa', vao: [{ deviceId: KIOSK, anDanh: false }, KHOA, BAY], ra: { biKhoa: false, lyDo: '' }, bao: 'Máy tin cậy không bị khoá.' },
        { goi: 'kiemBiKhoa', vao: [{ deviceId: [M1], anDanh: false }, KHOA, BAY], ra: { biKhoa: false, lyDo: '' }, bao: 'Mảng không phải mã máy.' },
        { goi: 'kiemBiKhoa', vao: [{ deviceId: '203.0.113.10', anDanh: false }, KHOA, BAY], ra: { biKhoa: false, lyDo: '' }, bao: 'Không có khoá theo IP.' },
        { goi: 'kiemBiKhoa', vao: [null, KHOA, BAY], ra: { biKhoa: false, lyDo: '' } }
      ] },
    { k: 'thu', id: '80t2', loai: 'js',
      de: 'Viết `xetTaiPham(dsDon, anDanh)` quyết định khoá dài. `dsDon` là các tin của **một** máy trong 30 ngày, **mới nhất trước**, mỗi tin `{ status, canBoBam, khongTinh, anDanh }`; `anDanh` là loại của tin vừa bị đánh rác. `anDanh` không đúng `false` → `{ taiPham: false, soLan: 0 }`. Chỉ xét tin có `anDanh === false`. Một tin là **quyết định** khi: `status === \'spam\'` **và** `canBoBam === true` **và** `khongTinh !== true`; hoặc `status` là `\'processing\'`, `\'resolved\'`, `\'rejected\'` (đã duyệt). Tin khác (đang chờ, bị máy tự chặn) bỏ qua. Lấy **ba quyết định đầu tiên**; `soLan` là số tin rác trong đó; `taiPham` khi lấy đủ ba **và** cả ba là rác.',
      mau: ma`
        function xetTaiPham(dsDon, anDanh) {
          const soLan = dsDon.filter((d) => d.status === 'spam').length;
          return { taiPham: soLan >= 3, soLan };
        }
      `,
      giai: GIAI_80T2,
      giai_thich: 'Bản mẫu đếm **cộng dồn** mọi tin rác: người báo tin tích cực lỡ bị đánh nhầm ba lần trong tháng cũng bị khoá một tháng. Nó đếm cả tin máy tự chặn ngầm (`canBoBam: false`), nên một lần khoá 24 giờ tự leo thang; đếm cả tin ẩn danh, mở lại đường nối người gửi. Bản đúng lọc ra **quyết định thật** của cán bộ trên đúng loại tin, lấy ba cái gần nhất, và chỉ khoá khi chuỗi liền mạch.',
      goi_y: ['Hai bước `filter` (đúng loại, là quyết định) rồi `slice(0, 3)`.', 'Quyết định rác: `d.status === \'spam\' && d.canBoBam === true && d.khongTinh !== true`.', '`taiPham: quyetDinh.length === 3 && soLan === 3`.'],
      kiem: [
        { goi: 'xetTaiPham', vao: [[DON('spam', true), DON('spam', true), DON('spam', true)], false], ra: { taiPham: true, soLan: 3 } },
        { goi: 'xetTaiPham', vao: [[DON('spam', true), DON('processing', true), DON('spam', true), DON('spam', true)], false], ra: { taiPham: false, soLan: 2 }, bao: 'Xen một tin được duyệt: chuỗi đứt.' },
        { goi: 'xetTaiPham', vao: [[DON('spam', true), DON('spam', false), DON('spam', false), DON('spam', true)], false], ra: { taiPham: false, soLan: 2 }, bao: 'Tin máy tự chặn ngầm không phải quyết định của cán bộ.' },
        { goi: 'xetTaiPham', vao: [[DON('spam', true), DON('spam', true, true), DON('spam', true), DON('resolved', true)], false], ra: { taiPham: false, soLan: 2 }, bao: 'Tin ghi chú “không tính tái phạm” bị loại.' },
        { goi: 'xetTaiPham', vao: [[DON('spam', true), DON('received', false), DON('pending_review', false), DON('spam', true), DON('spam', true)], false], ra: { taiPham: true, soLan: 3 }, bao: 'Tin đang chờ chưa nói lên điều gì.' },
        { goi: 'xetTaiPham', vao: [[DON('spam', true), DON('spam', true, false, true), DON('spam', true)], false], ra: { taiPham: false, soLan: 2 }, bao: 'Tin ẩn danh không được đếm vào chuỗi tin có tên.' },
        { goi: 'xetTaiPham', vao: [[DON('spam', true, false, true), DON('spam', true, false, true), DON('spam', true, false, true)], true], ra: { taiPham: false, soLan: 0 }, bao: 'Tin ẩn danh không bao giờ tái phạm.' },
        { goi: 'xetTaiPham', vao: [[DON('spam', true), DON('spam', true)], false], ra: { taiPham: false, soLan: 2 } },
        { goi: 'xetTaiPham', vao: [[DON('spam', true), DON('spam', true), DON('spam', true)], undefined], ra: { taiPham: false, soLan: 0 }, bao: 'Không rõ loại: không khoá.' }
      ] },
    { k: 'tu-luan', id: '80v', de: 'Cán bộ đề nghị: “Khi một máy bị khoá, hiện cho người gửi dòng *Thiết bị của bạn đã bị tạm khoá do gửi tin rác* thay vì chặn ngầm, cho minh bạch.” Xét đề nghị này theo cả ba mối đe doạ. Có cách nào minh bạch hơn mà không mách nước kẻ phá, và không làm lộ người gửi? (6–10 dòng.)',
      goi_y: 'Báo thẳng: kẻ phá biết ngay để đổi mã máy, đổi trình duyệt (mối 3). Người bị oan (máy mượn, tiệm net) thì biết mà tìm cách khác, đó là điểm cộng. Mối 2: bản thân dòng báo không làm lộ ai, nhưng nếu tin vẫn được lưu kèm cờ thì cán bộ vẫn thấy như cũ. Cách dung hoà: giữ chặn ngầm cho tin có tên; trên **mọi** trang xác nhận (bị chặn hay không) đều in cùng một dòng hướng dẫn chung “Nếu việc gấp, xin gọi 113 hoặc đến trực ban” để người bị oan có lối ra mà không phân biệt được mình có bị chặn; khoá có hạn và cán bộ gỡ được. Tin ẩn danh vẫn không bao giờ bị chặn ngầm.' }
  ],
  kiem: [
    { id: '80a', hoi: 'Vì sao dự án không khoá theo địa chỉ IP?', chon: ['Vì đọc IP khó', 'CGNAT: hàng trăm thuê bao chung một IP; khoá IP là khoá oan cả vùng, đúng nhóm cần kênh tố giác nhất', 'Vì IP đổi liên tục nên khoá vô ích', 'Vì luật cấm lưu IP'], dung: 1, giai: 'IP chỉ dùng cho giới hạn tần suất trả 429 thẳng.' },
    { id: '80b', hoi: 'Chặn ngầm là gì?', chon: ['Báo một lỗi khó hiểu', 'Xoá tin ngay', 'Chặn mà không ghi nhật ký', 'Máy bị khoá vẫn thấy “gửi thành công” và nhận mã; tin vẫn lưu nhưng không vào hàng chờ của cán bộ'], dung: 3, giai: 'Báo thẳng là mách nước kẻ phá.' },
    { id: '80c', hoi: 'Vì sao khoá thiết bị luôn có hạn?', chon: ['Cho CSDL nhẹ', 'Vì Express không lưu lâu được', 'Mã thiết bị đổi chủ được (máy tiệm net, điện thoại mượn); khoá vĩnh viễn là chặn oan người sau mà không ai nhớ gỡ', 'Vì kẻ phá sẽ tự bỏ cuộc'], dung: 2, giai: 'Khoá dài vì tái phạm cũng có hạn.' },
    { id: '80d', hoi: 'Vì sao tin ẩn danh không bao giờ bị chặn ngầm theo máy?', chon: ['Tin bị chặn ngầm nằm trong danh sách nghi rác, tạo sau giờ khoá; cán bộ gộp lại là nối được tin ẩn danh với người gửi', 'Cho công bằng', 'Vì tin ẩn danh không có nội dung', 'Vì luật bắt buộc'], dung: 0, giai: 'Chính phản ứng của hệ thống thành dấu vết.' },
    { id: '80e', hoi: 'Tái phạm xét “ba lần **liên tiếp**” chứ không “ba lần cộng dồn”. Vì sao?', chon: ['Cộng dồn thì người báo tin tích cực lỡ bị đánh nhầm ba lần trong tháng cũng bị khoá', 'Cho câu SQL nhanh hơn', 'Vì không đếm được cộng dồn', 'Vì cán bộ hay quên'], dung: 0, giai: 'Một tin được duyệt xen giữa là chuỗi đứt.' },
    { id: '80f', hoi: 'Thiếu bảng danh sách khoá, hàm kiểm máy bị khoá làm gì?', chon: ['Chặn mọi tin', 'Trả 503', 'Không chặn ai: thà lọt rác còn hơn chặn oan mọi người dân', 'Tự tạo bảng'], dung: 2, giai: 'Fail-safe là an toàn cho người tố giác, không phải chặn hết.' },
    { id: '80g', hoi: 'Mạng 4G chung vượt ngưỡng mềm. Người gửi thấy gì?', chon: ['Bị khoá 24 giờ', 'Bị chặn ngầm', 'Bị khoá IP', 'Được mời xác minh “không phải người máy” thêm một lần để gửi; vượt trần cứng mới bị chặn hẳn'], dung: 3, giai: 'ADR-006: chặn mềm.' },
    { id: '80h', hoi: 'Vì sao giới hạn theo số điện thoại là chặn cứng?', chon: ['Vì số đã băm', 'Cùng một số là cùng một người; mở mềm chỉ cần cho mạng chung nhiều người', 'Vì tin nhắn đắt', 'Vì Turnstile không chạy với số'], dung: 1, giai: 'Chặn mềm sinh ra để giảm chặn oan do CGNAT.' }
  ],
  them: [
    { k: 'thu', id: '80u', loai: 'express', cao: true,
      de: 'Dựng `POST /api/y-kien` với chặn mềm theo mạng, chặn cứng theo số. Có sẵn `xacMinhNghiemNgat(token)` (mã `tt-1`…`tt-5` đạt **một** lần), `luu(don)` → mã tra cứu, và ngưỡng `MEM = 2`, `TRAN = 4`, `TOI_DA_SDT = 2` (coi như cùng một giờ). Theo thứ tự: `noi_dung` không phải chuỗi dài ít nhất 5 ký tự (sau khi cắt) → 400 `{ error: \'' + LOI_NGAN + '\' }`. Mạng là `req.ip`. Có `sdt` (chuỗi khác rỗng) mà số đó đã được nhận `TOI_DA_SDT` tin → 429 `{ error: \'' + LOI_SDT + '\' }` (**không** hỏi Cloudflare). Mạng đã có `TRAN` tin → 429 `{ error: \'' + LOI_TRAN + '\' }`. Mạng đã có từ `MEM` tin: không có `xacMinhThem` (chuỗi khác rỗng) → 429 `{ error: \'' + LOI_CAN_THEM + '\', code: \'CAN_XAC_MINH_THEM\' }`; có mà không qua → 429 `{ error: \'' + LOI_KHONG_QUA + '\', code: \'XAC_MINH_THEM_KHONG_QUA\' }`. Nhận: lưu, **rồi** mới cộng bộ đếm mạng và số, trả 201 `{ ma }`.',
      mau: NEN_80U + '\n' + ma`
        const app = express();
        app.use(express.json());
        const dem = new Map();   // gộp mạng và số vào một bộ đếm

        app.post('/api/y-kien', async (req, res) => {
          const b = req.body;
          const khoa = req.headers['x-forwarded-for'] || req.ip;
          const n = (dem.get(khoa) || 0) + (b.sdt ? dem.get(b.sdt) || 0 : 0);
          if (n >= MEM) return res.status(429).json({ error: '${LOI_TRAN}' });
          const maTra = await luu(b);
          dem.set(khoa, (dem.get(khoa) || 0) + 1);
          if (b.sdt) dem.set(b.sdt, (dem.get(b.sdt) || 0) + 1);
          res.status(201).json({ ma: maTra });
        });

        app.listen(4000);
      `,
      giai: NEN_80U + '\n' + GIAI_80U,
      giai_thich: 'Bản mẫu là cách đếm cũ: mạng và số cộng chung, vượt ngưỡng là chặn cứng ngay. Trên một mạng 4G đông người, người thứ ba bị chặn dù chưa từng gửi gì; không có lối mở mềm, không có hai mã lỗi cho giao diện; lại tin `X-Forwarded-For`. Bản đúng tách hai bộ đếm và hai cách xử lý: số là một người, chặn cứng, kiểm **trước** để khỏi tốn lượt Cloudflare; mạng là nhiều người, mời xác minh thêm tới trần. Mã tươi dùng một lần: gửi lại đúng mã cũ là không qua.',
      goi_y: ['Hai `Map`: `theoMang` khoá bằng `req.ip`, `theoSo` khoá bằng số.', 'Thứ tự: 400, số (cứng), trần mạng, ngưỡng mềm (chưa có mã → `CAN_XAC_MINH_THEM`; có mà không qua → `XAC_MINH_THEM_KHONG_QUA`).', 'Chỉ cộng bộ đếm sau khi `luu` xong.'],
      mau_yc: [
        { method: 'POST', url: '/api/y-kien', body: { noi_dung: DU }, ten: 'gửi' },
        { method: 'POST', url: '/api/y-kien', body: { noi_dung: DU, xacMinhThem: 'tt-1' }, ten: 'gửi kèm xác minh thêm' }
      ],
      kiem: [
        { yeu_cau: YK({}), trang_thai: 201, json_co: { ma: 'HT0001' } },
        { yeu_cau: YK({}), trang_thai: 201, json_co: { ma: 'HT0002' } },
        { yeu_cau: YK({}), trang_thai: 429, json_co: { code: 'CAN_XAC_MINH_THEM' }, bao: 'Vượt ngưỡng mềm: mời xác minh thêm, không chặn hẳn.' },
        { yeu_cau: YK({ xacMinhThem: 'bia' }), trang_thai: 429, json_co: { code: 'XAC_MINH_THEM_KHONG_QUA' }, bao: 'Có mã mà không qua: mã lỗi khác.' },
        { yeu_cau: YK({ xacMinhThem: 'tt-1' }), trang_thai: 201, json_co: { ma: 'HT0003' } },
        { yeu_cau: YK({ xacMinhThem: 'tt-1' }), trang_thai: 429, json_co: { code: 'XAC_MINH_THEM_KHONG_QUA' }, bao: 'Mã tươi chỉ dùng một lần.' },
        { yeu_cau: YK({ xacMinhThem: 'tt-2' }), trang_thai: 201, json_co: { ma: 'HT0004' } },
        { yeu_cau: YK({ xacMinhThem: 'tt-3' }), trang_thai: 429, json_co: { error: LOI_TRAN }, bao: 'Chạm trần cứng: xác minh cũng không mở.' },
        { yeu_cau: YK({}, null, { headers: { 'x-forwarded-for': '198.51.100.99' } }), trang_thai: 429, json_co: { error: LOI_TRAN }, bao: 'Đổi tiêu đề không có bộ đếm mới.' },
        { yeu_cau: YK({ sdt: '0938271645' }, '198.51.100.7'), trang_thai: 201, json_co: { ma: 'HT0005' } },
        { yeu_cau: YK({ sdt: '0938271645' }, '198.51.100.7'), trang_thai: 201, json_co: { ma: 'HT0006' } },
        { yeu_cau: YK({ sdt: '0938271645', xacMinhThem: 'tt-4' }, '198.51.100.8'), trang_thai: 429, json_co: { error: LOI_SDT }, bao: 'Số đã đủ: chặn cứng, mạng khác hay có mã xác minh cũng vậy.' },
        { yeu_cau: YK({}, '198.51.100.8'), trang_thai: 201, json_co: { ma: 'HT0007' }, bao: 'Cùng mạng đó, không kèm số: vẫn gửi được.' },
        { yeu_cau: YK({ noi_dung: 'abc' }, '198.51.100.9'), trang_thai: 400, json_co: { error: LOI_NGAN } }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'Wikipedia: Carrier-grade NAT', url: 'https://en.wikipedia.org/wiki/Carrier-grade_NAT', loai: 'doc' },
      { ten: 'Wikipedia: Shadow banning', url: 'https://en.wikipedia.org/wiki/Shadow_banning', loai: 'doc' },
      { ten: 'OWASP: Credential Stuffing Prevention (chặn mềm, CAPTCHA theo rủi ro)', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Credential_Stuffing_Prevention_Cheat_Sheet.html', loai: 'doc' },
      { ten: 'YouTube: CGNAT explained (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=CGNAT+explained', loai: 'video' }
    ] }
  ]
};
