'use strict';
const { ma } = require('../../cong-cu');

/* Lời giải 62t, dùng lại làm phần có sẵn ở 62u. */
const LAM_SACH = ma`
  function sanitizeText(text, maxLength = 2000) {
    return String(text ?? '')
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')   // ký tự điều khiển (giữ tab, xuống dòng)
      .replace(/[\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g, '')          // ký tự vô hình, ký tự đảo chiều
      .replace(/[ \t]{4,}/g, '   ')
      .trim()
      .slice(0, maxLength);
  }
`;

/* Lời giải 62t2. */
const SO_DT = ma`
  const DAU_SO_DI_DONG = /^(03[2-9]|05[25689]|070|07[6-9]|08[1-9]|09\d)/;   // lúc viết bài

  function chuanHoaSo(raw) {
    let so = String(raw ?? '').replace(/[\s.\-()]/g, '');
    if (so.startsWith('+84')) so = '0' + so.slice(3);
    else if (so.startsWith('84') && so.length >= 11) so = '0' + so.slice(2);
    return so;
  }

  function coDayLienTiep(so, doDai) {
    let tang = 1, giam = 1;
    for (let i = 1; i < so.length; i++) {
      const truoc = so.charCodeAt(i - 1), nay = so.charCodeAt(i);
      tang = nay - truoc === 1 ? tang + 1 : 1;
      giam = truoc - nay === 1 ? giam + 1 : 1;
      if (tang >= doDai || giam >= doDai) return true;
    }
    return false;
  }

  function loiSoDienThoai(raw) {
    const p = chuanHoaSo(raw);
    if (!p) return 'Vui lòng nhập số điện thoại';
    if (!/^\d+$/.test(p)) return 'Số điện thoại chỉ được chứa chữ số';
    if (p.length === 11) {
      if (!p.startsWith('02')) return 'Số 11 chữ số phải là số cố định bắt đầu bằng 02';
    } else if (p.length === 10) {
      if (!DAU_SO_DI_DONG.test(p)) return 'Đầu số di động không tồn tại tại Việt Nam';
    } else {
      return 'Số điện thoại phải có 10 số (di động) hoặc 11 số (cố định 02xx)';
    }
    if (/(\d)\1{4,}/.test(p)) return 'Số có chuỗi chữ số lặp bất thường';
    if (coDayLienTiep(p, 8)) return 'Số theo dãy liên tiếp bất thường';
    return '';
  }
`;

const THU_62T = ma`
  // ---- hàm thử, giữ nguyên ----
  function thuKyTuAn() {
    const DAO_CHIEU = '\u202E', KHONG_RONG = '\u200B', BOM = '\uFEFF', NUL = '\u0000', CHUONG = '\u0007';
    return [
      sanitizeText('Nhà số 12' + KHONG_RONG + ' hẻm 5'),
      sanitizeText(BOM + 'Tố giác ' + DAO_CHIEU + 'abc'),
      sanitizeText('Dòng 1\nDòng 2\tcó tab' + NUL + CHUONG),
      sanitizeText(KHONG_RONG + KHONG_RONG + '   '),
    ];
  }
`;

const NEN_62U = ma`
  const express = require('express');

  // ---- có sẵn, giữ nguyên (lời giải 62t, 62t2 và vài thứ khác) ----
` + '\n' + LAM_SACH + '\n' + SO_DT + '\n' + ma`
  const LOAI = { to_giac: 1, khieu_nai: 2, phan_anh: 3, de_xuat: 4 };
  const DS = [];                                       // "cơ sở dữ liệu"
  function danhGiaMucKhan(noiDung) {                   // máy chủ tự đánh giá, rất thô
    const t = noiDung.toLowerCase();
    return ['có súng', 'đang đánh nhau', 'cháy'].some((c) => t.includes(c)) ? 'khan' : 'thuong';
  }
  // ---- hết phần có sẵn ----
`;

const DAI_62 = 'Tối nay khoảng 22 giờ có nhóm người tụ tập ở bãi đất trống cuối hẻm 7, có súng tự chế, nghi chuẩn bị đánh nhau.';

module.exports = {
  n: 62,
  muc_tieu: [
    'Hiểu vì sao máy chủ phải kiểm **lại** mọi thứ giao diện đã kiểm, và kiểm theo thứ tự nào: làm sạch, bắt buộc, allow-list, rồi tới các bộ lọc',
    'Làm sạch chữ như `sanitizeText`: bỏ ký tự điều khiển, ký tự vô hình, ký tự đảo chiều; gom khoảng trắng; cắt độ dài',
    'Kiểm số điện thoại Việt Nam như `getPhoneError`: chuẩn hoá trước, allow-list đầu số, chặn số lặp và dãy liên tiếp',
    'Chỉ lấy đúng các trường được phép từ thân yêu cầu; những thứ người gửi không được quyết (trạng thái, mức khẩn) thì máy chủ tự đặt'
  ],
  hoc: [
    { k: 'p', t: 'Hôm [[19]] bạn đã thấy: kiểm trên trình duyệt **không** phải bảo vệ. Ai cũng mở DevTools sửa được mã giao diện, hay bỏ hẳn giao diện mà gọi thẳng API bằng curl. Hôm nay là nửa còn lại: máy chủ kiểm những gì, theo thứ tự nào. Đầu tệp `server/src/lib/security.js` ghi đúng một ý đó: kiểm tra **lại** toàn bộ dữ liệu dù giao diện đã kiểm.' },
    { k: 'luat', t: '“Kiểm ở backend, luôn luôn.” Sửa giao diện chỉ để trải nghiệm tốt hơn (bà con thấy lỗi sớm, không phải chờ máy chủ), không bao giờ tính là một lớp bảo vệ.' },

    { k: 'h', t: 'Thứ tự ở route gửi ý kiến' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/routes/submissions.js (rút gọn rất nhiều)
      const body = req.body || {};
      const content = sanitizeText(body.content);            // 1. làm sạch, cắt độ dài
      const fullName = sanitizeText(body.fullName, 100);
      const phone = normalizePhone(body.phone);
      const isAnonymous = body.isAnonymous === true;          // 2. chỉ đúng true mới là ẩn danh
      const rawWardId = Number(body.wardId);
      const wardId = Number.isInteger(rawWardId) && rawWardId > 0 ? rawWardId : null;
      /* MỨC KHẨN DO HỆ THỐNG TỰ ĐÁNH GIÁ. Trường urgency gửi lên bị bỏ qua: chọn tay thì
         kẻ phá tự gắn "khẩn cấp" cho tin rác để chen lên đầu hàng chờ của cán bộ. */
      const urgency = danhGiaMucKhan(content).muc;

      if (!content) return res.status(400).json({ error: 'Nội dung ý kiến không được để trống.' });
      // … nhóm xử lý phải thuộc danh sách; ẩn danh chỉ cho nhóm tố giác, và phải đủ dài …
      const scan = scanTextForThreats(content);              // 3. các bộ lọc
      // … từ cấm, nội dung gõ bừa, số điện thoại …
    ` },
    { k: 'ds', t: [
      '**Làm sạch trước**, rồi mọi bước sau làm việc trên bản sạch. Kiểm trên bản thô rồi lưu bản sạch (hay ngược lại) là hai thứ khác nhau.',
      '**Chỉ nhặt đúng các trường mình cần** từ `body`, từng trường một. Không bao giờ `{ ...req.body }` vào bản ghi: người gửi sẽ tự đặt `trang_thai`, `id`, hay bất cứ cột nào (bài 62u bên dưới).',
      '**Những gì người gửi không được quyết**, máy chủ tự đặt: mức khẩn tính từ nội dung, trạng thái luôn bắt đầu là “mới”.',
      '**Cờ đúng/sai so bằng `=== true`**: chuỗi `\'true\'`, số `1` không phải `true`. Số thì đổi kiểu rồi kiểm (`Number.isInteger`, `> 0`); sai thì rơi về giá trị an toàn (`null`), không đoán.',
      'Nội dung “đã chuẩn hoá” mà trình duyệt gửi kèm cũng đến từ người gửi, nên cũng bị quét như nội dung chính.'
    ] },

    { k: 'h', t: 'Làm sạch chữ' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/security.js
      export function sanitizeText(text, maxLength = CONTENT_MAX_LENGTH) {
        return String(text ?? '')
          .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
          .replace(/[\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g, '')
          .replace(/[ \t]{4,}/g, '   ')
          .trim()
          .slice(0, maxLength);
      }
    ` },
    { k: 'ds', t: [
      '`String(text ?? \'\')`: thân yêu cầu có thể gửi `null`, số, mảng, đối tượng. Đổi về chuỗi trước, không thì `.replace` ném lỗi và yêu cầu thành 500.',
      'Dòng thứ hai bỏ **ký tự điều khiển** (mã 0 tới 31, trừ tab, xuống dòng, về đầu dòng): chúng không có nghĩa trong một ý kiến và có thể làm rối nhật ký, tệp xuất.',
      'Dòng thứ ba bỏ **ký tự vô hình** (khoảng trắng không rộng, dấu BOM) và **ký tự điều khiển chiều chữ** (`\\u202A`…`\\u202E`). Ký tự đảo chiều chèn giữa câu làm phần sau **hiện ngược** trên màn hình cán bộ; ký tự vô hình chèn giữa một từ làm bộ lọc từ không nhận ra từ đó.',
      '`[ \\t]{4,}` gom một dãy dài khoảng trắng còn ba. Rồi `trim` và cắt độ dài. Lúc viết bài, nội dung tối đa `CONTENT_MAX_LENGTH` = 2000 ký tự; kiểm lại bằng `grep -n "CONTENT_MAX_LENGTH =" server/src/lib/security.js`.'
    ] },

    { k: 'h', t: 'Allow-list ở đâu, bộ lọc ở đâu' },
    { k: 'bang', dau: ['Dữ liệu', 'Cách kiểm', 'Vì sao'], dong: [
      ['Nhóm xử lý', 'Allow-list: bốn mã biết trước', 'Tập giá trị hữu hạn: liệt kê cái được phép là xong'],
      ['Địa bàn', 'Số nguyên dương, không thì `null`', 'Sai thì rơi về “không chọn”, không lỗi'],
      ['Ẩn danh', '`=== true`', 'Chỉ đúng một giá trị'],
      ['Số điện thoại', 'Chuẩn hoá, rồi allow-list đầu số và độ dài', 'Định dạng biết trước'],
      ['Nội dung tự do', 'Làm sạch, độ dài, rồi các **bộ lọc**: mẫu tấn công, từ cấm, gõ bừa', 'Không liệt kê được mọi câu hợp lệ']
    ] },
    { k: 'luat', t: '“Allow-list, không deny-list.” Với những gì liệt kê được (nhóm, đầu số, tên cột sắp xếp, loại tệp), liệt kê cái được phép. Nội dung tự do thì không liệt kê được, nên mới cần bộ lọc; nhưng bộ lọc chỉ là lớp phụ.' },
    { k: 'ds', t: [
      '`scanTextForThreats` tìm các mẫu như `<script`, `javascript:`, `onerror=`, `union … select`. Đó là một danh sách mẫu **xấu**, và không danh sách nào đủ. Chống XSS thật là thoát ký tự khi **hiển thị** ([[38]]); chống SQL injection thật là dấu `?` giữ chỗ ([[71]]). Bộ quét chỉ bớt rác và báo sớm.',
      'Bộ lọc **danh sách từ cấm** đọc thêm từ bảng `banned_words`. Nó có một danh sách **cụm hợp lệ** chứa từ cấm (để không chặn nhầm), và chú thích ghi rõ thái độ: thà bỏ lọt còn hơn chặn nhầm một tố giác. Nhiều cách mô tả nạn nhân, con vật, địa danh trông giống từ cấm.',
      'Bộ lọc **nội dung gõ bừa** đặt ở mức dễ dãi: phải có ít nhất hai dấu hiệu mạnh mới chặn ([[36]]).',
      'Danh sách từ cấm có **hai bản**: ở máy chủ và ở giao diện (để báo sớm). Một test soi hai bên phải giống nhau. Hai bản chép mà không có test soi thì sớm muộn cũng lệch, như bạn thấy ở [[59]].'
    ] },

    { k: 'h', t: 'Số điện thoại' },
    { k: 'ds', t: [
      '**Chuẩn hoá trước**: bỏ khoảng trắng, dấu chấm, gạch, ngoặc; `+84…` và `84…` (đủ dài) thành `0…`. Bà con gõ `0938 271 645`, `0938.271.645` hay `+84 938 271 645` đều là một số.',
      '10 chữ số: di động, đầu số phải thuộc **allow-list** (biểu thức `VN_MOBILE_PREFIX`). 11 chữ số: chỉ số cố định bắt đầu `02`.',
      'Chặn số “bịa”: một chữ số lặp từ 5 lần liền (`(\\d)\\1{4,}`), hoặc dãy tăng/giảm liên tiếp từ 8 chữ số. Vì vậy `0901234567` bị từ chối: trong đó có dãy `01234567`.',
      'Allow-list đầu số có giá: nhà mạng mở đầu số mới thì phải sửa danh sách, không thì số thật bị từ chối. Biểu thức trong bài là **lúc viết bài**; xem bản hiện tại bằng `grep -n "VN_MOBILE_PREFIX =" server/src/lib/security.js`.'
    ] },
    { k: 'du-an', t: 'Mở `server/src/routes/submissions.js`, tìm `router.post(\'/\'`. Đánh số các bước kiểm từ trên xuống, ghi bên cạnh mỗi bước mã trạng thái nó trả. Bước nào chạy **trước** cả kiểm nội dung trống? (Gợi ý: gửi lại cùng một lần, và cổng xác minh người thật.) Vì sao hợp lý?' }
  ],
  lam: [
    { k: 'thu', id: '62t', loai: 'js',
      de: 'Viết `sanitizeText(text, maxLength = 2000)` như dự án: đổi về chuỗi (`null`, `undefined` thành chuỗi rỗng); bỏ ký tự điều khiển `\\u0000`–`\\u0008`, `\\u000B`, `\\u000C`, `\\u000E`–`\\u001F`, `\\u007F` (giữ tab, xuống dòng, về đầu dòng); bỏ `\\u200B`–`\\u200F`, `\\u202A`–`\\u202E`, `\\u2060`, `\\uFEFF`; thay mỗi dãy từ 4 khoảng trắng hoặc tab trở lên bằng đúng 3 khoảng trắng; bỏ khoảng trắng hai đầu; cuối cùng cắt còn `maxLength` ký tự. Hàm thử `thuKyTuAn` có sẵn ở cuối tạo các chuỗi chứa ký tự vô hình.',
      mau: ma`
        function sanitizeText(text, maxLength = 2000) {
          return text.trim().slice(0, maxLength);
        }
      ` + '\n' + THU_62T,
      giai: LAM_SACH + '\n' + THU_62T,
      giai_thich: 'Bốn bước theo đúng thứ tự: bỏ ký tự lạ **trước** khi gom khoảng trắng và `trim`, vì một ký tự vô hình đứng giữa hai dãy khoảng trắng làm chúng không liền nhau. Cắt độ dài **sau cùng**, trên bản đã sạch. Trong biểu thức chính quy, `\\u200B` viết thẳng trong lớp ký tự `[…]` là đủ. Bản mẫu: `null` làm hàm ném lỗi, và mọi ký tự vô hình lọt qua, nên “Nhà số 12” với một ký tự vô hình chen giữa không còn khớp bộ lọc nào.',
      goi_y: ['Bắt đầu bằng `String(text ?? \'\')`.', 'Hai lớp ký tự: `/[\\u0000-\\u0008\\u000B\\u000C\\u000E-\\u001F\\u007F]/g` và `/[\\u200B-\\u200F\\u202A-\\u202E\\u2060\\uFEFF]/g`, thay bằng `\'\'`.', 'Rồi `.replace(/[ \\t]{4,}/g, \'   \').trim().slice(0, maxLength)`.'],
      kiem: [
        { goi: 'sanitizeText', vao: ['  Xin chào  '], ra: 'Xin chào' },
        { goi: 'sanitizeText', vao: ['Nhà        tôi'], ra: 'Nhà   tôi' },
        { goi: 'sanitizeText', vao: ['Nhà  tôi'], ra: 'Nhà  tôi', bao: 'Hai khoảng trắng: giữ nguyên.' },
        { goi: 'sanitizeText', vao: [null], ra: '' },
        { goi: 'sanitizeText', vao: [12345], ra: '12345' },
        { goi: 'sanitizeText', vao: ['abcdefgh', 5], ra: 'abcde' },
        { goi: 'thuKyTuAn', vao: [], ra: ['Nhà số 12 hẻm 5', 'Tố giác abc', 'Dòng 1\nDòng 2\tcó tab', ''], bao: 'Ký tự vô hình, đảo chiều, điều khiển đều bị bỏ; tab và xuống dòng giữ lại.' }
      ] },
    { k: 'thu', id: '62t2', loai: 'js',
      de: 'Viết hai hàm như `security.js`. `chuanHoaSo(raw)`: đổi về chuỗi, bỏ khoảng trắng, `.`, `-`, `(`, `)`; bắt đầu `+84` thì thay bằng `0`; bắt đầu `84` **và** dài từ 11 ký tự thì thay `84` bằng `0`. `loiSoDienThoai(raw)` trả chuỗi rỗng nếu hợp lệ, không thì câu báo **đúng như sau**, xét theo thứ tự trên bản đã chuẩn hoá: rỗng → `Vui lòng nhập số điện thoại`; có ký tự không phải chữ số → `Số điện thoại chỉ được chứa chữ số`; 11 số không bắt đầu `02` → `Số 11 chữ số phải là số cố định bắt đầu bằng 02`; 10 số mà đầu số không khớp `DAU_SO_DI_DONG` (có sẵn trong mẫu) → `Đầu số di động không tồn tại tại Việt Nam`; độ dài khác 10, 11 → `Số điện thoại phải có 10 số (di động) hoặc 11 số (cố định 02xx)`; một chữ số lặp từ 5 lần liền → `Số có chuỗi chữ số lặp bất thường`; dãy tăng hoặc giảm liên tiếp từ 8 chữ số → `Số theo dãy liên tiếp bất thường`.',
      mau: ma`
        const DAU_SO_DI_DONG = /^(03[2-9]|05[25689]|070|07[6-9]|08[1-9]|09\d)/;   // lúc viết bài

        function chuanHoaSo(raw) {
          return raw.replace(/ /g, '');
        }

        function loiSoDienThoai(raw) {
          const p = chuanHoaSo(raw);
          if (!/^0\d{9}$/.test(p)) return 'Số điện thoại phải có 10 số (di động) hoặc 11 số (cố định 02xx)';
          return '';
        }
      `,
      giai: SO_DT,
      giai_thich: 'Chuẩn hoá trước khi kiểm thì mọi cách gõ của cùng một số cho cùng một kết quả, và **cùng một bản băm** khi máy chủ đếm giới hạn theo số ([[76]]). Dãy liên tiếp đếm bằng hai biến `tang`, `giam`: chữ số sau hơn chữ số trước đúng 1 thì cộng, không thì về 1. `(\\d)\\1{4,}` nghĩa là một chữ số, rồi chính nó lặp thêm ít nhất 4 lần. Bản mẫu nhận `0901234567` và `0911111234`, từ chối `+84 938 271 645` hợp lệ và mọi số cố định.',
      goi_y: ['Chuẩn hoá: `String(raw ?? \'\').replace(/[\\s.\\-()]/g, \'\')` rồi xử lý `+84`, `84`.', 'Hai nhánh độ dài: `if (p.length === 11) {…} else if (p.length === 10) {…} else return \'…\'`.', 'Dãy liên tiếp: so `so.charCodeAt(i) - so.charCodeAt(i - 1)` với `1` (tăng) và `-1` (giảm).'],
      kiem: [
        { goi: 'chuanHoaSo', vao: ['+84 938.271-645'], ra: '0938271645' },
        { goi: 'chuanHoaSo', vao: ['84938271645'], ra: '0938271645' },
        { goi: 'chuanHoaSo', vao: ['(028) 3827 1645'], ra: '02838271645' },
        { goi: 'loiSoDienThoai', vao: ['0938 271 645'], ra: '' },
        { goi: 'loiSoDienThoai', vao: ['+84 938 271 645'], ra: '' },
        { goi: 'loiSoDienThoai', vao: ['02838 271 645'], ra: '' },
        { goi: 'loiSoDienThoai', vao: ['0901234567'], ra: 'Số theo dãy liên tiếp bất thường' },
        { goi: 'loiSoDienThoai', vao: ['0911111234'], ra: 'Số có chuỗi chữ số lặp bất thường' },
        { goi: 'loiSoDienThoai', vao: ['0123456780'], ra: 'Đầu số di động không tồn tại tại Việt Nam' },
        { goi: 'loiSoDienThoai', vao: ['09382716a5'], ra: 'Số điện thoại chỉ được chứa chữ số' },
        { goi: 'loiSoDienThoai', vao: ['093827164'], ra: 'Số điện thoại phải có 10 số (di động) hoặc 11 số (cố định 02xx)' },
        { goi: 'loiSoDienThoai', vao: ['09382716450'], ra: 'Số 11 chữ số phải là số cố định bắt đầu bằng 02' },
        { goi: 'loiSoDienThoai', vao: [null], ra: 'Vui lòng nhập số điện thoại' },
        { goi: 'loiSoDienThoai', vao: ['0987654321'], ra: 'Số theo dãy liên tiếp bất thường', bao: 'Dãy giảm cũng bị chặn.' }
      ] },
    { k: 'may', tieu: 'Gọi thẳng API, bỏ qua giao diện', buoc: [
      'Mở trang gửi ý kiến của dự án khi chạy ở máy bạn (`npm run dev`), DevTools → **Network**. Gửi một ý kiến thử, bấm vào yêu cầu `submissions`, xem tab **Payload**: các trường giao diện gửi lên tên là gì?',
      'Chuột phải vào yêu cầu đó → **Copy** → **Copy as cURL**. Dán vào một tệp chữ (đừng chạy vội). Đây chính là thứ kẻ phá dùng: một lệnh gọi thẳng API, không có giao diện nào kiểm gì nữa.',
      'Đọc lệnh đó: tìm chỗ `--data-raw`. Nếu bạn sửa `"isAnonymous":true` thành `"isAnonymous":"true"`, máy chủ sẽ coi là gì? (Đối chiếu dòng `body.isAnonymous === true`.)',
      'Không chạy lệnh vào máy chủ thật. Nếu muốn thử, chạy máy chủ ở máy bạn (`cd server && npm run dev`) và gọi vào `http://localhost:4000`.'
    ] }
  ],
  kiem: [
    { id: '62a', hoi: 'Giao diện đã kiểm độ dài nội dung. Máy chủ còn phải kiểm lại không?', chon: ['Không, kiểm hai lần là thừa', 'Có: kẻ phá gọi thẳng API, bỏ qua giao diện; kiểm ở giao diện chỉ để bà con thấy lỗi sớm', 'Chỉ khi chạy ở máy thật', 'Chỉ với tin ẩn danh'], dung: 1, giai: '“Kiểm ở backend, luôn luôn.”' },
    { id: '62b', hoi: '`sanitizeText` bỏ các ký tự `\\u202A`…`\\u202E`. Để làm gì?', chon: ['Để chuỗi ngắn hơn', 'Vì MySQL không lưu được', 'Chúng điều khiển chiều chữ: chèn vào là làm phần sau hiện ngược trên màn hình cán bộ, và chen vào giữa từ thì né được bộ lọc', 'Vì là chữ Trung Quốc'], dung: 2, giai: 'Ký tự vô hình cũng bị bỏ vì cùng lý do né bộ lọc.' },
    { id: '62c', hoi: 'Trình duyệt gửi kèm `urgency: \'khan\'`. Máy chủ dự án làm gì?', chon: ['Bỏ qua, tự đánh giá mức khẩn từ nội dung: chọn tay thì kẻ phá gắn “khẩn cấp” cho tin rác để chen lên đầu hàng chờ', 'Lưu nguyên', 'Trả 400', 'Hỏi lại người gửi'], dung: 0, giai: 'Thứ người gửi không được quyết thì máy chủ tự đặt.' },
    { id: '62d', hoi: 'Vì sao không viết `const banGhi = { ...req.body, trang_thai: \'moi\' }`?', chon: ['Vì dấu ba chấm chậm', 'Vì `req.body` luôn rỗng', 'Không sao, `trang_thai` đã ghi đè', 'Người gửi tự đặt được mọi trường khác: `id`, mức khẩn, người phụ trách, hay một cột bạn chưa nghĩ tới'], dung: 3, giai: 'Nhặt từng trường được phép.' },
    { id: '62e', hoi: 'Vì sao kiểm nhóm bằng `Object.hasOwn(LOAI, loai)` thay vì `loai in LOAI`?', chon: ['Nhanh hơn', '`in` không dùng được với chuỗi', '`in` thấy cả khoá có sẵn của mọi đối tượng như `constructor`, `toString`', 'Hai cách như nhau'], dung: 2, giai: 'Như `nhanTrangThai` ở [[55]].' },
    { id: '62f', hoi: 'Vì sao `0901234567` bị bộ kiểm của dự án từ chối?', chon: ['Có dãy tăng liên tiếp từ 8 chữ số (`01234567`)', 'Đầu số 090 không tồn tại', 'Có chữ số lặp 5 lần', 'Thiếu một chữ số'], dung: 0, giai: 'Vì vậy bài học dùng `0938 271 645` làm số hợp lệ.' },
    { id: '62g', hoi: '`scanTextForThreats` tìm `<script`, `union … select`… Vì sao vẫn chưa đủ chống tấn công?', chon: ['Vì nó chậm', 'Vì nó chỉ chạy trên giao diện', 'Vì không quét tiếng Việt', 'Danh sách mẫu xấu không bao giờ đủ; chống thật là thoát ký tự khi hiển thị và dấu `?` trong SQL, bộ quét chỉ là lớp phụ'], dung: 3, giai: 'Nội dung tự do không allow-list được, nên mới cần bộ lọc; nhưng không dựa vào nó.' },
    { id: '62h', hoi: 'Danh sách đầu số di động là allow-list. Cái giá là gì?', chon: ['Không có giá gì', 'Nhà mạng mở đầu số mới thì phải sửa danh sách, không thì số thật bị từ chối', 'Số giả lọt qua', 'Máy chủ chậm'], dung: 1, giai: 'Allow-list an toàn hơn, đổi lại phải bảo trì.' }
  ],
  them: [
    { k: 'thu', id: '62u', loai: 'express', cao: true,
      de: 'Viết `POST /api/y-kien` kiểm như máy chủ dự án, dùng các hàm có sẵn. Thân có thể gồm `noi_dung`, `loai`, `an_danh`, `ho_ten`, `so_dien_thoai`, `phuong_id` (và bất cứ thứ gì kẻ phá thêm vào). Xét theo thứ tự, mỗi lỗi trả **400** `{ error }`: (1) `sanitizeText(noi_dung)` rỗng → `Nội dung ý kiến không được để trống.` (2) `loai` không phải khoá **riêng** của `LOAI` → `Nhóm xử lý không hợp lệ.` (3) ẩn danh (chỉ khi `an_danh === true`) mà nhóm khác `to_giac` → `Gửi ẩn danh chỉ áp dụng cho nhóm tố giác.` (4) ẩn danh mà nội dung dưới 50 ký tự → `Gửi ẩn danh cần mô tả chi tiết ít nhất 50 ký tự.` (5) không ẩn danh: `sanitizeText(ho_ten, 100)` rỗng → `Vui lòng nhập họ và tên.`; `loiSoDienThoai` khác rỗng → `Số điện thoại: ` + câu lỗi viết thường + `.`. Hợp lệ: `phuong_id` là số nguyên dương thì giữ, không thì `null`; thêm vào `DS` một bản ghi **chỉ** gồm các trường bạn tự đặt (`id` = số thứ tự, `trang_thai: \'moi\'`, `muc_khan` = `danhGiaMucKhan(noiDung)`…) và trả **201** `{ id, loai, an_danh, phuong_id, muc_khan, trang_thai }`.',
      mau: NEN_62U + '\n' + ma`
        const app = express();
        app.use(express.json());

        app.post('/api/y-kien', (req, res) => {
          const b = req.body;
          if (!b.noi_dung) return res.status(400).json({ error: 'Nội dung ý kiến không được để trống.' });
          if (!(b.loai in LOAI)) return res.status(400).json({ error: 'Nhóm xử lý không hợp lệ.' });
          const banGhi = { id: DS.length + 1, trang_thai: 'moi', muc_khan: 'thuong', ...b };
          DS.push(banGhi);
          const { id, loai, an_danh, phuong_id, muc_khan, trang_thai } = banGhi;
          res.status(201).json({ id, loai, an_danh, phuong_id, muc_khan, trang_thai });
        });

        app.listen(4000);
      `,
      giai: NEN_62U + '\n' + ma`
        const app = express();
        app.use(express.json());
        const sai = (res, loi) => res.status(400).json({ error: loi });

        app.post('/api/y-kien', (req, res) => {
          const b = req.body || {};
          const noiDung = sanitizeText(b.noi_dung);
          const loai = b.loai;
          const anDanh = b.an_danh === true;

          if (!noiDung) return sai(res, 'Nội dung ý kiến không được để trống.');
          if (typeof loai !== 'string' || !Object.hasOwn(LOAI, loai)) return sai(res, 'Nhóm xử lý không hợp lệ.');
          if (anDanh && loai !== 'to_giac') return sai(res, 'Gửi ẩn danh chỉ áp dụng cho nhóm tố giác.');
          if (anDanh && noiDung.length < 50) return sai(res, 'Gửi ẩn danh cần mô tả chi tiết ít nhất 50 ký tự.');

          let hoTen = null, soDienThoai = null;
          if (!anDanh) {
            hoTen = sanitizeText(b.ho_ten, 100);
            if (!hoTen) return sai(res, 'Vui lòng nhập họ và tên.');
            const loiSo = loiSoDienThoai(b.so_dien_thoai);
            if (loiSo) return sai(res, 'Số điện thoại: ' + loiSo.toLowerCase() + '.');
            soDienThoai = chuanHoaSo(b.so_dien_thoai);
          }

          const so = Number(b.phuong_id);
          const phuongId = Number.isInteger(so) && so > 0 ? so : null;

          const banGhi = {                         // chỉ những trường máy chủ tự đặt
            id: DS.length + 1,
            loai,
            an_danh: anDanh,
            noi_dung: noiDung,
            ho_ten: hoTen,
            so_dien_thoai: soDienThoai,
            phuong_id: phuongId,
            muc_khan: danhGiaMucKhan(noiDung),
            trang_thai: 'moi',
          };
          DS.push(banGhi);
          const { id, an_danh, phuong_id, muc_khan, trang_thai } = banGhi;
          res.status(201).json({ id, loai, an_danh, phuong_id, muc_khan, trang_thai });
        });

        app.use((req, res) => res.status(404).json({ error: 'Endpoint không tồn tại.' }));
        app.listen(4000);
      `,
      giai_thich: 'Bản ghi được dựng **từng trường một**, nên `trang_thai: \'da-xong\'`, `muc_khan: \'khan\'` hay `id: 99` trong thân yêu cầu không có đường nào chạm tới nó. `Object.hasOwn` cùng `typeof … === \'string\'` chặn cả `constructor`, `__proto__` lẫn một mảng. Số điện thoại lưu ở dạng **đã chuẩn hoá**; ở dự án nó còn được mã hoá trước khi lưu ([[77]]). Bản mẫu: `{ ...b }` cho người gửi tự đặt trạng thái, mức khẩn, cả `id`; `\'constructor\' in LOAI` là `true`; `\'true\'` dạng chuỗi được lưu như ẩn danh.',
      goi_y: ['Ẩn danh: `const anDanh = b.an_danh === true;`', 'Nhóm: `typeof loai === \'string\' && Object.hasOwn(LOAI, loai)`.', 'Dựng `banGhi` bằng một đối tượng mới viết tay từng khoá; không dùng `...b`.'],
      kiem: [
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { loai: 'phan_anh', noi_dung: 'Đèn đường hẻm 12 hỏng đã hai tuần, tối rất nguy hiểm.', ho_ten: 'Trần Văn Ba', so_dien_thoai: '0938 271 645', phuong_id: '3', trang_thai: 'da-xong', muc_khan: 'khan', id: 99 } }, trang_thai: 201, json_co: { id: 1, loai: 'phan_anh', an_danh: false, phuong_id: 3, muc_khan: 'thuong', trang_thai: 'moi' }, bao: 'Trạng thái, mức khẩn, id do máy chủ đặt, không theo thân yêu cầu.' },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { loai: 'constructor', noi_dung: 'Nội dung thử đủ dài để qua bước đầu.', ho_ten: 'A', so_dien_thoai: '0938271645' } }, trang_thai: 400, json_co: { error: 'Nhóm xử lý không hợp lệ.' }, bao: 'Khoá có sẵn của mọi đối tượng không phải nhóm hợp lệ.' },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { loai: '__proto__', noi_dung: 'Nội dung thử đủ dài để qua bước đầu.', ho_ten: 'A', so_dien_thoai: '0938271645' } }, trang_thai: 400, json_co: { error: 'Nhóm xử lý không hợp lệ.' } },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { loai: 'khieu_nai', an_danh: true, noi_dung: DAI_62 } }, trang_thai: 400, json_co: { error: 'Gửi ẩn danh chỉ áp dụng cho nhóm tố giác.' } },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { loai: 'to_giac', an_danh: true, noi_dung: 'Có người bán ma tuý ở quán nước.' } }, trang_thai: 400, json_co: { error: 'Gửi ẩn danh cần mô tả chi tiết ít nhất 50 ký tự.' } },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { loai: 'to_giac', an_danh: true, noi_dung: DAI_62, phuong_id: 'abc' } }, trang_thai: 201, json_co: { id: 2, an_danh: true, muc_khan: 'khan', phuong_id: null, trang_thai: 'moi' } },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { loai: 'to_giac', an_danh: 'true', noi_dung: DAI_62 } }, trang_thai: 400, json_co: { error: 'Vui lòng nhập họ và tên.' }, bao: 'Chỉ đúng giá trị true mới là ẩn danh.' },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { loai: 'phan_anh', noi_dung: 'Ống nước vỡ trước nhà văn hoá.', ho_ten: 'Lê Thị Hoa', so_dien_thoai: '0901234567' } }, trang_thai: 400, json_co: { error: 'Số điện thoại: số theo dãy liên tiếp bất thường.' } },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { loai: 'phan_anh', noi_dung: '\u200B\u200B      ', ho_ten: 'A', so_dien_thoai: '0938271645' } }, trang_thai: 400, json_co: { error: 'Nội dung ý kiến không được để trống.' }, bao: 'Chỉ có ký tự vô hình và khoảng trắng: coi như trống.' },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { loai: 'de_xuat', noi_dung: 'Đề nghị lắp thêm đèn ở ngã ba.', ho_ten: '   ', so_dien_thoai: '0938271645' } }, trang_thai: 400, json_co: { error: 'Vui lòng nhập họ và tên.' } }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'OWASP: Input Validation Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html', loai: 'doc' },
      { ten: 'OWASP: Mass Assignment Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Mass_Assignment_Cheat_Sheet.html', loai: 'doc' },
      { ten: 'MDN: Object.hasOwn()', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/hasOwn', loai: 'doc' },
      { ten: 'Wikipedia: Bidirectional text (ký tự điều khiển chiều chữ)', url: 'https://en.wikipedia.org/wiki/Bidirectional_text', loai: 'doc' },
      { ten: 'YouTube: input validation server side (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=server+side+input+validation+node+express', loai: 'video' }
    ] }
  ]
};
