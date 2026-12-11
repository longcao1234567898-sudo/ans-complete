'use strict';
const { ma } = require('../../cong-cu');

const NEN_45 = ma`
  // ---- cho sẵn, giữ nguyên: ba bước bạn đã viết ở 45t, 45t2, 45t3 ----
  function boDau(s) {
    return String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  }
  function tach(s) { return boDau(s).split(/[^a-z0-9]+/).filter(Boolean); }
  const VIET_TAT = { ko: 'khong', k: 'khong', dc: 'duoc', dk: 'dang ky', sdt: 'so dien thoai', ntn: 'nhu the nao', j: 'gi' };
  function chuanHoa(cau) {
    return tach(cau).flatMap((w) => (Object.hasOwn(VIET_TAT, w) ? VIET_TAT[w].split(' ') : [w]));
  }
  function coCum(tieng, cum) {
    if (cum.length === 0) return false;
    for (let i = 0; i + cum.length <= tieng.length; i++) if (cum.every((w, j) => tieng[i + j] === w)) return true;
    return false;
  }
  function chamDiem(tieng, chuDe) {
    const khop = chuDe.tu.map((c) => (Array.isArray(c) ? c : [c, null]))
      .filter(([cum]) => coCum(tieng, tach(cum)))
      .map(([cum, d]) => d ?? tach(cum).length)
      .sort((a, b) => b - a);
    let diem = khop.reduce((s, d, i) => s + d * 0.6 ** i, 0);
    if ((chuDe.tru || []).some((c) => coCum(tieng, tach(c)))) diem *= 0.35;
    return Math.round(diem * 100) / 100;
  }

  const NGUONG = { traLoi: 2, hoiLai: 1.05 };
  const HOI_LAI = 'Bà con muốn hỏi về việc nào dưới đây? Bấm một nút, hoặc gõ rõ hơn một chút.';
  const NGOAI = 'Câu này nằm ngoài những gì trợ lý biết. Bà con gọi trực ban hoặc gửi ý kiến để cán bộ trả lời. Việc khẩn cấp gọi ngay 113.';
  const TRI_THUC = [
    { id: 'khan-cap', uuTien: true, hoi: 'Đang gặp nguy hiểm, cần giúp ngay',
      tu: [['cứu tôi', 4], ['cứu với', 4], ['đang cháy', 4], ['đang bị đánh', 4], ['cầm dao', 3]], tru: ['số khẩn cấp'],
      dap: 'Bà con gọi ngay 113 (cảnh sát), 114 (cứu hoả), 115 (cấp cứu). Đừng chờ nhắn tin trên trang web.' },
    { id: 'an-danh', hoi: 'Gửi ẩn danh được không?', tu: ['ẩn danh', ['giấu tên', 2], 'không ghi tên'],
      dap: 'Được. Ở bước gửi, bà con chọn gửi ẩn danh: không cần tên, không cần số điện thoại.' },
    { id: 'tra-cuu', hoi: 'Tra cứu kết quả ở đâu?', tu: ['tra cứu', 'mã tra cứu', 'xem kết quả', ['kết quả', 1.2]],
      dap: 'Vào mục Tra cứu, nhập mã tra cứu bà con nhận được khi gửi.' },
    { id: 'gui-anh', hoi: 'Gửi kèm ảnh được không?', tu: ['kèm ảnh', 'đính kèm', 'hình ảnh', ['video', 1.2]], tru: ['ảnh đại diện'],
      dap: 'Được. Ở bước nội dung có ô đính kèm ảnh và tài liệu.' },
    { id: 'so-khan-cap', hoi: 'Số khẩn cấp là gì?', tu: ['số khẩn cấp', ['113', 2]],
      dap: '113 là cảnh sát, 114 là cứu hoả, 115 là cấp cứu.' }
  ];

`;

const HTML_45U = `<form id="hoi-dap">
  <ul id="khung"></ul>
  <label for="cau">Bà con hỏi gì?</label><br>
  <input id="cau" autocomplete="off">
  <button>Hỏi</button>
</form>`;

module.exports = {
  n: 45,
  muc_tieu: [
    'Ôn tập Phần 6 bằng cách dựng một sản phẩm thật nhỏ: trợ lý hỏi đáp chạy hoàn toàn trên trình duyệt',
    'Hiểu vì sao dự án bỏ dịch vụ AI bên ngoài: dữ liệu tố giác không được rời trình duyệt, và trợ lý của cơ quan công an không được nói sai mà nói chắc',
    'Tự viết đủ đường ống: chuẩn hoá chữ, mở viết tắt, chấm điểm cụm từ, quyết định trả lời / hỏi lại / ngoài phạm vi, và hiện ra trang an toàn',
    'Biết ưu tiên tình huống nguy hiểm trên mọi thứ khác'
  ],
  hoc: [
    { k: 'p', t: 'Cuối Phần 6 ta làm một sản phẩm thật, dùng hầu hết những gì đã học từ [[36]] tới [[44]]. Ô trò chuyện góc phải của dự án trước đây gọi một dịch vụ AI bên ngoài. Từ P148 nó được thay bằng một **bộ máy nhỏ chạy ngay trên máy bà con**: `src/tro-ly/dong-co.js` (bộ máy) và `src/tro-ly/tri-thuc.js` (câu trả lời soạn sẵn). Hôm nay bạn dựng một bản thu nhỏ của nó.' },

    { k: 'h', t: 'Vì sao không dùng AI' },
    { k: 'p', t: 'Chú thích đầu `dong-co.js` (và ADR-010) nêu ba lý do. Đọc kỹ, vì đây là kiểu lập luận bạn sẽ phải làm mỗi khi ai đó đề nghị “gắn AI vào cho xịn”:' },
    { k: 'ds', t: [
      '**Dữ liệu.** Bà con hay gõ vào ô trò chuyện **chính chuyện mình định báo**: “hàng xóm tôi bán ma tuý ở…”. Gửi câu đó sang máy chủ của hãng AI là đưa một tin tố giác ra khỏi đơn vị, đúng thứ cả hệ thống được dựng lên để bảo vệ.',
      '**Nói sai mà nói chắc.** Mô hình ngôn ngữ trả lời trôi chảy cả khi bịa: mức phạt, thời hạn, tính năng không có. Trợ lý của cơ quan công an nói sai mà nói chắc thì bà con làm theo, hậu quả đổ lên người dân.',
      '**Phụ thuộc.** Khoá API, hạn mức, mạng ra nước ngoài: hết hạn mức là trợ lý câm, và khoá API không được nằm trên trình duyệt (luật 4).'
    ] },
    { k: 'p', t: 'Cái giá: trợ lý chỉ biết những gì người vận hành soạn sẵn, và chỉ hiểu câu hỏi theo cụm từ. Đổi lại: không gì rời trình duyệt, mọi câu trả lời đều do người đọc duyệt, và không biết thì **nói không biết**, chỉ chỗ hỏi người thật.' },

    { k: 'h', t: 'Đường ống của bộ máy' },
    { k: 'so', t: [
      '**Tách tiếng, chuẩn hoá.** Giữ cả dạng bỏ dấu (để tra) lẫn dạng còn dấu (để so dấu). Chuẩn hoá NFC trước ([[42]]).',
      '**Mở viết tắt, gỡ Telex, sửa lỗi gõ.** “ko” thành “không”, “sdt” thành “số điện thoại”, “aanr danh” (gõ Telex khi chưa bật bộ gõ) thành “ẩn danh”. Sửa lỗi gõ chỉ khi chữ sửa ra tạo thành **một cặp chữ có thật** trong tri thức với chữ bên cạnh: tiếng Việt bỏ dấu có rất nhiều chữ cách nhau một ký tự (tinh, minh, ninh), sửa bừa còn tệ hơn để nguyên.',
      '**Chấm điểm cụm từ** của từng chủ đề. Cụm dài nặng hơn cụm ngắn; khớp nhiều cụm thì cộng dồn nhưng **giảm dần** (cụm thứ hai tính 60%, thứ ba 36%…), để một cụm thật trúng thắng ba chữ chung chung. Câu có cụm “trừ” của chủ đề thì điểm còn 35%.',
      '**Cộng điểm giống câu mẫu**: câu hỏi phủ được bao nhiêu phần bộ chữ của chủ đề, chữ hiếm nặng hơn chữ thường gặp.',
      '**Quyết định.** Chủ đề **nguy hiểm** đủ điểm thì thắng mọi thứ. Đứng đầu từ 2 điểm: trả lời. Từ 1,05 tới dưới 2: **hỏi lại** kèm vài chủ đề gần nhất cho bấm. Thấp hơn: nói thẳng là ngoài phạm vi, chỉ chỗ hỏi người thật. Không bao giờ đoán bừa cho có.'
    ] },
    { k: 'ma', ngon: 'js', t: ma`
      // src/tro-ly/dong-co.js
      export const NGUONG = {
        traLoi: 2,      // từ mức này trở lên: trả lời thẳng
        hoiLai: 1.05,   // từ mức này tới dưới traLoi: hỏi lại, đưa vài chủ đề gần nhất cho bấm
        sat: 0.8,       // chủ đề thứ hai đạt chừng này phần của chủ đề đứng đầu thì gợi ý kèm
      };
      const GIAM_DAN = 0.6;   // cụm khớp thứ hai tính 60%, thứ ba 36%…
      const HE_SO_TRU = 0.35; // câu có cụm "trừ" của chủ đề: điểm cụm còn 35%
    ` },
    { k: 'canh', t: 'Dấu tiếng Việt không phải trang trí. “Mua vé” là mua, không phải **mưa**; “tư vấn” không phải “tự vẫn”. Bộ máy thật có luật: câu gõ **có dấu** thì tiếng có dấu phải đúng dấu, và tiếng gõ thiếu dấu trong câu có dấu là **chữ thật**. Chỉ khi cả câu không dấu (bà con không bật bộ gõ) mới so theo dạng bỏ dấu. Bản thu nhỏ hôm nay so hoàn toàn theo dạng bỏ dấu cho gọn; hãy nhớ đó là một chỗ nó kém bản thật.' },

    { k: 'h', t: 'Tri thức là dữ liệu, có luật riêng' },
    { k: 'ma', ngon: 'js', t: ma`
      // src/tro-ly/tri-thuc.js (một chủ đề, rút gọn)
      {
        id: 'khan-cap',
        uuTien: true,                                 // nguy hiểm: đủ điểm là thắng, không so với chủ đề khác
        hoi: 'Đang gặp nguy hiểm, cần công an đến ngay',
        tu: [['cứu tôi', 4], ['đang cháy', 4], ['cầm dao', 3], /* … */],
        tru: ['số khẩn cấp', 'phòng cháy', /* … */], // có cụm này thì nhiều khả năng hỏi chủ đề khác
        mau: ['Nhà tôi đang bị trộm phá cửa vào', /* … */],
        dap: (ngu) => '**Bà con gọi ngay 113** …',
        them: ['so-khan-cap', 'nut-sos'],
      }
    ` },
    { k: 'p', t: 'Đầu tệp `tri-thuc.js` có sáu luật cho người sửa. Ba luật đáng chép ra giấy:' },
    { k: 'ds', t: [
      '**Chỉ mô tả thứ trang web thật sự có.** Đổi tính năng thì sửa câu trả lời; bộ kiểm thử `server/tests/tro-ly-hoi-dap.test.js` canh những chỗ dễ lệch (số ảnh tối đa, hạn bổ sung…).',
      '**Không ghi mức phạt, lệ phí, thời hạn, điều luật** khi không có nguồn chính thức kèm theo; thủ tục chỉ hướng dẫn **kênh** (Cổng dịch vụ công, VNeID, trụ sở, trực ban).',
      '**Không mô tả cách chống tin rác chạy bên trong.** Tệp này nằm **nguyên văn trong mã trang web**: ai mở DevTools cũng đọc được ([[38]], luật 4). Kẻ phá chỉ cần đọc là biết lách.'
    ] },
    { k: 'p', t: 'Bộ kiểm thử của trợ lý là một danh sách **câu hỏi thật** (viết tắt, thiếu dấu, gõ Telex, câu hỏi nối) kèm chủ đề mong đợi. Mỗi lần chỉnh một ngưỡng hay thêm một cụm, chạy lại cả bộ: sửa cho câu này đúng rất dễ làm câu khác sai. Ngưỡng `NGUONG` được chỉnh **theo** bộ câu đó, không phải theo cảm giác.' },

    { k: 'h', t: 'Ôn tập Phần 6 trong một sản phẩm' },
    { k: 'bang', dau: ['Phần của trợ lý', 'Bài đã học'], dong: [
      ['Chuẩn hoá chữ, bỏ dấu, NFC', '[[36]] chuỗi và regex, [[42]] byte và NFC'],
      ['Chấm điểm, sắp xếp, chọn', '[[37]] mảng và đối tượng'],
      ['Hiện câu trả lời an toàn, nút gợi ý', '[[38]] DOM và textContent, [[39]] sự kiện'],
      ['Lịch sử trò chuyện chỉ ở `sessionStorage`', '[[41]] lưu trữ và máy dùng chung'],
      ['Không gọi mạng, không khoá API', '[[40]] fetch (và lý do **không** dùng), luật 4'],
      ['Nút SOS, số 113 luôn có, kể cả khi mất mạng', '[[43]] trang dự phòng']
    ] },
    { k: 'du-an', t: 'Mở `src/tro-ly/dong-co.js`, tìm hàm `hoi(cauHoi, nguCanh)`. Đếm các nhánh quyết định theo thứ tự: rỗng → nguy hiểm → “bắt buộc” (mã tra cứu, mã PIN gõ trong câu) → trả lời → hỏi lại → ngoài phạm vi. Rồi mở `server/tests/tro-ly-hoi-dap.test.js`, chọn năm câu hỏi bất kỳ và đoán trước chủ đề, trước khi đọc đáp án của bộ test. Lần chạy bài 45u, bạn sẽ thấy cùng thứ tự nhánh đó trong bản thu nhỏ.' }
  ],
  lam: [
    { k: 'thu', id: '45t', loai: 'js',
      de: 'Viết `boDau(s)`: chuẩn hoá NFD, bỏ mọi dấu kết hợp (`\\u0300` tới `\\u036f`), đổi `đ`/`Đ` thành `d`/`D`, rồi về chữ thường. Viết `tach(s)`: bỏ dấu rồi tách theo mọi ký tự **không phải** `a-z0-9`, bỏ phần rỗng.',
      mau: ma`
        function boDau(s) {
          return s.toLowerCase();
        }

        function tach(s) {
          return boDau(s).split(' ');
        }

        console.log(tach('Đăng ký thế nào?'));
      `,
      giai: ma`
        function boDau(s) {
          return String(s ?? '')
            .normalize('NFD')
            .replace(/[̀-ͯ]/g, '')
            .replace(/đ/g, 'd')
            .replace(/Đ/g, 'D')
            .toLowerCase();
        }

        function tach(s) {
          return boDau(s).split(/[^a-z0-9]+/).filter(Boolean);
        }

        console.log(tach('Đăng ký thế nào?'));
      `,
      giai_thich: 'NFD tách mỗi chữ có dấu thành chữ gốc cộng các dấu đứng sau (“ố” thành o, dấu mũ, dấu sắc), nên một regex là bỏ được hết dấu, cả dấu móc của ư, ơ. Chỉ “đ” không tách: nó là một chữ riêng, phải đổi tay. Chuỗi đã ở dạng tách sẵn (ca cuối) cũng ra cùng kết quả, đó là lý do đi qua NFD chứ không tra bảng từng chữ. `split(/[^a-z0-9]+/)` coi mọi dấu câu, khoảng trắng liền nhau là một chỗ cắt; `filter(Boolean)` bỏ phần rỗng ở đầu, cuối.',
      goi_y: ['`s.normalize(\'NFD\').replace(/[\\u0300-\\u036f]/g, \'\')`', 'Đổi đ trước khi `toLowerCase`, hoặc đổi cả `đ` và `Đ`.', '`tach`: `boDau(s).split(/[^a-z0-9]+/).filter(Boolean)`'],
      kiem: [
        { goi: 'tach', vao: ['Đăng ký thế nào?'], ra: ['dang', 'ky', 'the', 'nao'] },
        { goi: 'tach', vao: ['Tra cứu mã K7MX4P!'], ra: ['tra', 'cuu', 'ma', 'k7mx4p'] },
        { goi: 'tach', vao: ['ĐƯỜNG Lê Lợi,  số 12'], ra: ['duong', 'le', 'loi', 'so', '12'] },
        { goi: 'tach', vao: ['Tố giác'], ra: ['to', 'giac'], bao: 'Chữ có dấu ở dạng tách sẵn cũng phải ra như thường.' },
        { goi: 'tach', vao: ['  ...  '], ra: [] },
        { goi: 'boDau', vao: ['Ưu tiên ở đây'], ra: 'uu tien o day' }
      ] },
    { k: 'thu', id: '45t2', loai: 'js',
      de: 'Viết `chuanHoa(cau)` trả danh sách tiếng đã chuẩn hoá. Dùng `tach` (đã cho), rồi với từng tiếng: nếu là `ca` và tiếng **ngay sau** thuộc `phuong`, `xa`, `tinh`, `quan`, `huyen` thì thành hai tiếng `cong`, `an`; nếu có trong bảng `VIET_TAT` (chỉ khoá **của chính** bảng, không lấy những thứ thừa kế như `constructor`) thì thay bằng các tiếng của nghĩa đầy đủ; còn lại giữ nguyên.',
      mau: ma`
        function boDau(s) { return String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase(); }
        function tach(s) { return boDau(s).split(/[^a-z0-9]+/).filter(Boolean); }
        const VIET_TAT = { ko: 'khong', k: 'khong', dc: 'duoc', dk: 'dang ky', sdt: 'so dien thoai', cccd: 'can cuoc cong dan', ntn: 'nhu the nao', j: 'gi' };

        function chuanHoa(cau) {
          return tach(cau).map((w) => VIET_TAT[w] || w);   // "dang ky" thành MỘT phần tử; "constructor" thành một hàm
        }
      `,
      giai: ma`
        function boDau(s) { return String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase(); }
        function tach(s) { return boDau(s).split(/[^a-z0-9]+/).filter(Boolean); }
        const VIET_TAT = { ko: 'khong', k: 'khong', dc: 'duoc', dk: 'dang ky', sdt: 'so dien thoai', cccd: 'can cuoc cong dan', ntn: 'nhu the nao', j: 'gi' };
        const SAU_CA = new Set(['phuong', 'xa', 'tinh', 'quan', 'huyen']);

        function chuanHoa(cau) {
          const t = tach(cau);
          const ra = [];
          t.forEach((w, i) => {
            if (w === 'ca' && SAU_CA.has(t[i + 1])) ra.push('cong', 'an');
            else if (Object.hasOwn(VIET_TAT, w)) ra.push(...VIET_TAT[w].split(' '));
            else ra.push(w);
          });
          return ra;
        }
      `,
      giai_thich: '“ca” đứng một mình là nước đôi (cá, cà, ca trực…), nên chỉ đổi khi ngay sau là tên cấp hành chính: “ca phường” chắc chắn là công an phường. Bộ máy thật cũng **không** mở “bn” (vừa là “bạn” vừa là “bao nhiêu”): đoán sai còn hại hơn để nguyên. `Object.hasOwn` thay vì `VIET_TAT[w]`: mọi đối tượng thừa kế `constructor`, `toString`…, nên bà con gõ chữ “constructor” (hay ai đó cố tình) sẽ lấy ra một **hàm**. Một cách khác là dùng `Map` như bản thật. Mở thành **nhiều tiếng** (dùng `split` rồi trải ra) để “dk” khớp được cụm “đăng ký” hai tiếng.',
      goi_y: ['Duyệt bằng `forEach((w, i) => ...)` để nhìn được `t[i + 1]`.', '`Object.hasOwn(VIET_TAT, w)` rồi `ra.push(...VIET_TAT[w].split(\' \'))`.'],
      kiem: [
        { goi: 'chuanHoa', vao: ['ko dk dc a?'], ra: ['khong', 'dang', 'ky', 'duoc', 'a'] },
        { goi: 'chuanHoa', vao: ['sdt cua ca phuong'], ra: ['so', 'dien', 'thoai', 'cua', 'cong', 'an', 'phuong'] },
        { goi: 'chuanHoa', vao: ['ca này ngon'], ra: ['ca', 'nay', 'ngon'], bao: '“ca” đứng một mình: để nguyên.' },
        { goi: 'chuanHoa', vao: ['K có CCCD thì sao'], ra: ['khong', 'co', 'can', 'cuoc', 'cong', 'dan', 'thi', 'sao'] },
        { goi: 'chuanHoa', vao: ['gửi ntn'], ra: ['gui', 'nhu', 'the', 'nao'] },
        { goi: 'chuanHoa', vao: ['constructor toString'], ra: ['constructor', 'tostring'], bao: 'Chỉ khoá của chính bảng, không lấy thứ thừa kế.' },
        { goi: 'chuanHoa', vao: [''], ra: [] }
      ] },
    { k: 'thu', id: '45t3', loai: 'js',
      de: 'Viết `coCum(tieng, cum)`: `true` nếu mảng `cum` xuất hiện **liền nhau, đúng thứ tự** trong mảng `tieng` (cụm rỗng là `false`). Viết `chamDiem(tieng, chuDe)`: `chuDe.tu` là danh sách cụm, mỗi cụm là chuỗi hoặc `[chuỗi, điểm]`; điểm mặc định là số tiếng của cụm. Lấy điểm các cụm khớp (so `tach(cụm)` với `tieng`), sắp **giảm dần**, cộng với hệ số `0.6` mũ thứ tự (cụm đầu ×1, thứ hai ×0,6, thứ ba ×0,36…). Nếu khớp bất kỳ cụm nào trong `chuDe.tru` (có thể không có) thì nhân `0.35`. Làm tròn 2 chữ số thập phân. `tach` đã cho.',
      mau: ma`
        function boDau(s) { return String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase(); }
        function tach(s) { return boDau(s).split(/[^a-z0-9]+/).filter(Boolean); }

        function coCum(tieng, cum) {
          return cum.every((w) => tieng.includes(w));   // không xét liền nhau, không xét thứ tự
        }

        function chamDiem(tieng, chuDe) {
          let diem = 0;
          for (const c of chuDe.tu) if (coCum(tieng, tach(c))) diem += 1;   // mọi cụm như nhau, cộng thẳng
          return diem;
        }
      `,
      giai: ma`
        function boDau(s) { return String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase(); }
        function tach(s) { return boDau(s).split(/[^a-z0-9]+/).filter(Boolean); }

        function coCum(tieng, cum) {
          if (cum.length === 0) return false;
          for (let i = 0; i + cum.length <= tieng.length; i++) {
            if (cum.every((w, j) => tieng[i + j] === w)) return true;
          }
          return false;
        }

        function chamDiem(tieng, chuDe) {
          const khop = chuDe.tu
            .map((c) => (Array.isArray(c) ? c : [c, null]))
            .filter(([cum]) => coCum(tieng, tach(cum)))
            .map(([cum, d]) => d ?? tach(cum).length)
            .sort((a, b) => b - a);
          let diem = khop.reduce((s, d, i) => s + d * 0.6 ** i, 0);
          if ((chuDe.tru || []).some((c) => coCum(tieng, tach(c)))) diem *= 0.35;
          return Math.round(diem * 100) / 100;
        }
      `,
      giai_thich: 'Khớp **liền nhau** là điều làm cụm từ có nghĩa: “dao cầm” hay “nhà cầm đồ” chứa chữ “cầm” mà không phải “cầm dao”. Sắp giảm dần rồi mới nhân hệ số để cụm **nặng nhất** luôn được tính đủ. Giảm dần theo cấp số (1; 0,6; 0,36…) làm tổng có trần: một câu dài lặp nhiều chữ chung chung không thể vượt một câu có một cụm thật trúng. Cụm “trừ” xử lý chữ nước đôi: “tra cứu biển số xe” có cụm “tra cứu” nhưng không hỏi về tra cứu hồ sơ trên trang.',
      goi_y: ['`coCum`: thử mọi vị trí bắt đầu `i` từ 0 tới `tieng.length - cum.length`.', 'Đưa mọi cụm về dạng `[chuỗi, điểm hoặc null]` trước, rồi `filter`, `map`, `sort`.', '`reduce((s, d, i) => s + d * 0.6 ** i, 0)`, nhân 0.35 nếu khớp cụm trừ, rồi `Math.round(x * 100) / 100`.'],
      kiem: [
        { goi: 'coCum', vao: [['co', 'nguoi', 'cam', 'dao'], ['cam', 'dao']], ra: true },
        { goi: 'coCum', vao: [['dao', 'cam'], ['cam', 'dao']], ra: false, bao: 'Phải đúng thứ tự.' },
        { goi: 'coCum', vao: [['cam', 'cai', 'dao'], ['cam', 'dao']], ra: false, bao: 'Phải liền nhau.' },
        { goi: 'coCum', vao: [['a'], []], ra: false },
        { goi: 'chamDiem', vao: [['xem', 'ket', 'qua', 'ma', 'tra', 'cuu', 'o', 'dau'], { tu: ['tra cứu', 'mã tra cứu', 'xem kết quả', ['kết quả', 1.2]], tru: ['tra cứu biển số'] }], ra: 5.78, bao: '3 + 3×0,6 + 2×0,36 + 1,2×0,216' },
        { goi: 'chamDiem', vao: [['tra', 'cuu'], { tu: ['tra cứu', 'mã tra cứu', 'xem kết quả', ['kết quả', 1.2]], tru: ['tra cứu biển số'] }], ra: 2 },
        { goi: 'chamDiem', vao: [['ket', 'qua'], { tu: ['tra cứu', 'mã tra cứu', 'xem kết quả', ['kết quả', 1.2]], tru: ['tra cứu biển số'] }], ra: 1.2 },
        { goi: 'chamDiem', vao: [['tra', 'cuu', 'bien', 'so', 'xe'], { tu: ['tra cứu', 'mã tra cứu', 'xem kết quả', ['kết quả', 1.2]], tru: ['tra cứu biển số'] }], ra: 0.7, bao: 'Khớp cụm trừ: còn 35%.' },
        { goi: 'chamDiem', vao: [['cuu', 'toi', 'voi', 'co', 'nguoi', 'cam', 'dao'], { tu: [['cứu tôi', 4], ['cứu với', 4], ['đang cháy', 4], ['cầm dao', 3]] }], ra: 5.8 },
        { goi: 'chamDiem', vao: [['nha', 'cam', 'do'], { tu: [['cứu tôi', 4], ['cầm dao', 3]] }], ra: 0 },
        { goi: 'chamDiem', vao: [[], { tu: ['tra cứu'] }], ra: 0 }
      ] },
    { k: 'may', tieu: 'Hỏi thử trợ lý thật và đọc bộ test', buoc: [
      'Chạy `npm run dev`, mở trang, mở ô trò chuyện. Hỏi lần lượt: “ko dk dc a”, “aanr danh”, “tra cuuu ma”, “mua ve tau”, “thời tiết”. Ghi lại câu nào được trả lời, câu nào bị hỏi lại, câu nào ngoài phạm vi.',
      'F12 → Network, hỏi thêm vài câu: không có yêu cầu mạng nào đi ra khi trợ lý trả lời. Application → Session Storage: lịch sử nằm ở đây, đóng tab là mất ([[41]]).',
      'Chạy `cd server && npm test -- --test-name-pattern="tro ly"` (hoặc chạy cả bộ) và mở `server/tests/tro-ly-hoi-dap.test.js` xem cách bộ test liệt kê câu hỏi và chủ đề mong đợi.',
      'Chạy `grep -n "uuTien: true" src/tro-ly/tri-thuc.js` để thấy những chủ đề được ưu tiên tuyệt đối.',
      'Thử sửa một ngưỡng trong `NGUONG` (ví dụ `traLoi: 1.5`), chạy lại bộ test, đếm số câu đổi kết quả, rồi **trả lại như cũ** (`git checkout src/tro-ly/dong-co.js`). Đây là cách hiểu vì sao ngưỡng không được chỉnh theo cảm giác.'
    ] },
    { k: 'tu-luan', id: '45-them-ai', de: 'Một cán bộ đề xuất: “Trợ lý soạn sẵn hay trả lời ‘ngoài phạm vi’ quá. Gắn lại AI đi, nhưng lần này chỉ gửi câu hỏi **sau khi đã xoá tên người và số điện thoại** ra.” (1) Đề xuất này giải quyết được lý do nào trong ba lý do bỏ AI, và chưa giải quyết được lý do nào? (2) Vì sao “xoá tên và số điện thoại” chưa đủ để câu hỏi không còn là một tin tố giác? Cho một ví dụ câu hỏi đã xoá tên mà vẫn nhận ra được người, nơi, việc. (3) Nêu ít nhất hai cách làm trợ lý soạn sẵn bớt trả lời “ngoài phạm vi” mà không đưa dữ liệu ra ngoài.',
      goi_y: 'Ý đúng: (1) có giảm phần dữ liệu cá nhân trực tiếp, nhưng không giải quyết “nói sai mà nói chắc” và phụ thuộc khoá, hạn mức; khoá không được ở trình duyệt nên phải qua máy chủ, thêm một đường dữ liệu ra ngoài. (2) nội dung tố giác tự nó đã nhận diện: địa chỉ, hẻm, biển số, mô tả, thời điểm (“nhà cuối hẻm 14 đường X có người bán ma tuý tối thứ bảy”); xoá tên tự động bỏ sót cách viết lạ, biệt danh; câu hỏi vẫn rời đơn vị. (3) xem lại các câu bị “ngoài phạm vi” (không lưu câu hỏi thật, chỉ dựa trên phản ánh của cán bộ, bộ test) để thêm chủ đề và cụm từ; thêm câu mẫu; thêm đồng nghĩa địa phương; nút gợi ý rõ hơn; câu trả lời ngoài phạm vi chỉ đường tới trực ban hoặc mục gửi ý kiến; chạy lại bộ test sau mỗi lần thêm.' }
  ],
  kiem: [
    { id: '45a', hoi: 'Lý do quan trọng nhất khiến dự án không gửi câu hỏi trong ô trò chuyện tới dịch vụ AI bên ngoài là gì?', chon: ['AI chậm', 'Bà con hay gõ chính chuyện định tố giác; gửi đi là đưa tin tố giác ra khỏi đơn vị', 'AI không hiểu tiếng Việt', 'AI đắt'], dung: 1, giai: 'Thêm hai lý do: nói sai mà nói chắc, và phụ thuộc khoá, hạn mức, mạng.' },
    { id: '45b', hoi: 'Bà con gõ “dao cầm tay”. Cụm “cầm dao” có khớp không?', chon: ['Có, vì có đủ hai chữ', 'Có, nếu không dấu', 'Tuỳ ngưỡng', 'Không: cụm phải liền nhau và đúng thứ tự'], dung: 3, giai: 'Khớp từng chữ rời rạc thì “nhà cầm đồ” cũng thành câu nguy hiểm.' },
    { id: '45c', hoi: 'Vì sao điểm của các cụm khớp được cộng theo hệ số giảm dần (1; 0,6; 0,36…)?', chon: ['Để tính nhanh hơn', 'Để điểm luôn là số nguyên', 'Để một cụm thật trúng thắng nhiều chữ chung chung; tổng có trần', 'Vì tiếng Việt có 6 thanh'], dung: 2, giai: 'Câu dài lặp chữ chung chung không thể vượt câu có một cụm đúng.' },
    { id: '45d', hoi: 'Chủ đề đứng đầu chỉ được 1,4 điểm (dưới ngưỡng trả lời 2, trên ngưỡng hỏi lại 1,05). Trợ lý làm gì?', chon: ['Hỏi lại, kèm vài chủ đề gần nhất cho bà con bấm', 'Trả lời chủ đề đứng đầu', 'Gửi câu hỏi cho cán bộ', 'Im lặng'], dung: 0, giai: 'Không đoán bừa cho có. Quá thấp thì nói thẳng là ngoài phạm vi, chỉ chỗ hỏi người thật.' },
    { id: '45e', hoi: 'Câu “Nhà đang cháy, tra cứu mã ở đâu” khớp chủ đề tra cứu nhiều điểm hơn chủ đề khẩn cấp. Trợ lý trả lời gì?', chon: ['Hướng dẫn gọi 113/114: chủ đề nguy hiểm đủ điểm thì thắng mọi thứ', 'Hướng dẫn tra cứu vì điểm cao hơn', 'Hỏi lại', 'Ngoài phạm vi'], dung: 0, giai: 'Sai về phía an toàn: thà nhắc gọi khẩn cấp thừa một lần còn hơn bỏ sót.' },
    { id: '45f', hoi: 'Vì sao `tri-thuc.js` cấm mô tả chi tiết cách chống tin rác?', chon: ['Vì dài quá', 'Vì cán bộ không cần biết', 'Vì tệp nằm nguyên văn trong mã trang web; ai cũng đọc được, kẻ phá đọc là biết lách', 'Vì sai chính tả'], dung: 2, giai: 'Luật 4 cùng gốc: mọi thứ trong bundle đều công khai.' },
    { id: '45g', hoi: 'Bảng viết tắt là một đối tượng thường. Vì sao dùng `Object.hasOwn(VIET_TAT, w)` thay vì `VIET_TAT[w]`?', chon: ['Nhanh hơn', 'Để chạy trên Internet Explorer', 'Để phân biệt chữ hoa', 'Đối tượng thừa kế constructor, toString…; gõ “constructor” sẽ lấy ra một hàm'], dung: 3, giai: 'Dùng Map, hoặc Object.create(null), cũng tránh được.' },
    { id: '45h', hoi: 'Ngưỡng trả lời (NGUONG.traLoi) nên được chỉnh dựa trên gì?', chon: ['Cảm giác của người lập trình', 'Bộ câu hỏi kiểm thử thật kèm chủ đề mong đợi; chạy lại cả bộ sau mỗi lần chỉnh', 'Số chủ đề trong tri thức', 'Ý kiến của dịch vụ AI'], dung: 1, giai: 'Sửa cho một câu đúng rất dễ làm câu khác sai.' }
  ],
  them: [
    { k: 'thu', id: '45u', loai: 'dom', cao: true,
      de: 'Dựng trợ lý thu nhỏ trọn vẹn. Phần đầu cho sẵn `chuanHoa`, `chamDiem`, `NGUONG`, `TRI_THUC`, hai câu `HOI_LAI`, `NGOAI`. Bạn viết `hoi(cau)` trả `{ loai, chuDe, ungVien }`: không có tiếng nào thì `hoi_lai` không ứng viên; chấm mọi chủ đề, sắp giảm dần; có chủ đề `uuTien` đạt `NGUONG.traLoi` thì trả lời **nó**, bất kể điểm chủ đề khác; đứng đầu đạt `traLoi` thì `tra_loi`; đạt `hoiLai` thì `hoi_lai` với tối đa 3 ứng viên có điểm từ `hoiLai × 0.8`; còn lại `ngoai_pham_vi`. Rồi nối vào trang: gửi biểu mẫu `#hoi-dap` thì (bỏ qua câu rỗng) thêm `li.ban` chứa câu hỏi và `li.tro-ly` chứa câu trả lời vào `#khung`, xoá ô `#cau`. Với `hoi_lai`, trong `li.tro-ly` thêm mỗi ứng viên một `button.goi-y` (chữ là `hoi` của chủ đề); bấm nút thì hỏi đúng câu đó. Không dùng `innerHTML`, không gọi mạng, không lưu gì.',
      html: HTML_45U,
      mau: NEN_45 + ma`
        // Bản vội: lấy chủ đề điểm cao nhất, không ưu tiên nguy hiểm, không hỏi lại, đưa chữ vào bằng innerHTML.
        function hoi(cau) {
          const t = chuanHoa(cau);
          const bang = TRI_THUC.map((c) => ({ c, diem: chamDiem(t, c) })).sort((a, b) => b.diem - a.diem);
          return { loai: 'tra_loi', chuDe: bang[0].c, ungVien: [] };
        }

        const khung = document.querySelector('#khung');
        document.querySelector('#hoi-dap').addEventListener('submit', (e) => {
          e.preventDefault();
          const o = document.querySelector('#cau');
          const kq = hoi(o.value);
          khung.innerHTML += '<li class="ban">' + o.value + '</li><li class="tro-ly">' + kq.chuDe.dap + '</li>';
        });
      `,
      giai: NEN_45 + ma`
        function hoi(cau) {
          const t = chuanHoa(cau);
          if (t.length === 0) return { loai: 'hoi_lai', chuDe: null, ungVien: [] };
          const bang = TRI_THUC.map((c) => ({ c, diem: chamDiem(t, c) })).sort((a, b) => b.diem - a.diem);
          const nguyHiem = bang.find((x) => x.c.uuTien && x.diem >= NGUONG.traLoi);
          if (nguyHiem) return { loai: 'tra_loi', chuDe: nguyHiem.c, ungVien: [] };
          const nhat = bang[0];
          if (nhat.diem >= NGUONG.traLoi) return { loai: 'tra_loi', chuDe: nhat.c, ungVien: [] };
          if (nhat.diem >= NGUONG.hoiLai) {
            const ungVien = bang.filter((x) => x.diem >= NGUONG.hoiLai * 0.8).slice(0, 3).map((x) => x.c);
            return { loai: 'hoi_lai', chuDe: null, ungVien };
          }
          return { loai: 'ngoai_pham_vi', chuDe: null, ungVien: [] };
        }

        const khung = document.querySelector('#khung');
        const o = document.querySelector('#cau');

        function themDong(lop, chu) {
          const li = document.createElement('li');
          li.className = lop;
          li.textContent = chu;
          khung.append(li);
          return li;
        }

        function hoiVaHien(cau) {
          if (!cau.trim()) return;
          themDong('ban', cau);
          const kq = hoi(cau);
          const chu = kq.loai === 'tra_loi' ? kq.chuDe.dap : kq.loai === 'hoi_lai' ? HOI_LAI : NGOAI;
          const li = themDong('tro-ly', chu);
          for (const c of kq.ungVien) {
            const nut = document.createElement('button');
            nut.type = 'button';
            nut.className = 'goi-y';
            nut.textContent = c.hoi;
            nut.addEventListener('click', () => hoiVaHien(c.hoi));
            li.append(nut);
          }
        }

        document.querySelector('#hoi-dap').addEventListener('submit', (e) => {
          e.preventDefault();
          hoiVaHien(o.value);
          o.value = '';
        });
      `,
      giai_thich: 'Thứ tự nhánh trong `hoi` là thứ tự ưu tiên của an toàn: nguy hiểm trước, rồi mới tới “ai điểm cao hơn”. Câu “Đang cháy, xem kết quả mã tra cứu ở đâu” cho chủ đề tra cứu 5,78 điểm, khẩn cấp chỉ 4, nhưng câu trả lời phải là 113/114. Nút gợi ý dùng `type="button"`: nút mặc định trong biểu mẫu là nút **gửi**, bấm vào sẽ gửi luôn nội dung đang gõ dở. Câu hỏi của bà con có thể chứa bất cứ gì, kể cả thẻ HTML: `textContent` hiện nó thành chữ ([[38]]). Và toàn bộ việc này không có một yêu cầu mạng nào: câu hỏi không rời máy.',
      goi_y: ['Trong `hoi`: tìm `uuTien` **trước** khi xét `bang[0]`.', 'Một hàm `themDong(lop, chu)` dùng `createElement` và `textContent`.', 'Nút gợi ý: `type = \'button\'`, `className = \'goi-y\'`, bấm thì gọi lại hàm hỏi với `c.hoi`.'],
      kiem: [
        { nhap: '#cau', gia_tri: 'cứu tôi với có người cầm dao' },
        { gui: '#hoi-dap' },
        { chu: '#khung li.tro-ly:last-child', co_chu: '113', ten: 'Câu nguy hiểm: nhắc gọi 113' },
        { nhap: '#cau', gia_tri: 'gui an danh dc ko' },
        { gui: '#hoi-dap' },
        { chu: '#khung li.tro-ly:last-child', co_chu: 'chọn gửi ẩn danh', ten: 'Câu không dấu, viết tắt vẫn hiểu' },
        { nhap: '#cau', gia_tri: 'video' },
        { gui: '#hoi-dap' },
        { chu: '#khung li.tro-ly:last-child', co_chu: 'muốn hỏi về việc nào', ten: 'Lưng chừng thì hỏi lại' },
        { co: '#khung li.tro-ly:last-child button.goi-y', ten: 'Có nút gợi ý để bấm' },
        { bam: '#khung li.tro-ly:last-child button.goi-y' },
        { chu: '#khung li.ban:nth-last-child(2)', co_chu: 'Gửi kèm ảnh được không', ten: 'Bấm gợi ý là hỏi đúng câu đó' },
        { chu: '#khung li.tro-ly:last-child', co_chu: 'đính kèm ảnh' },
        { nhap: '#cau', gia_tri: 'Đang cháy, xem kết quả mã tra cứu ở đâu' },
        { gui: '#hoi-dap' },
        { chu: '#khung li.tro-ly:last-child', co_chu: '114', ten: 'Nguy hiểm thắng cả chủ đề điểm cao hơn' },
        { nhap: '#cau', gia_tri: 'thời tiết mai thế nào' },
        { gui: '#hoi-dap' },
        { chu: '#khung li.tro-ly:last-child', co_chu: 'ngoài những gì trợ lý biết', ten: 'Không biết thì nói không biết' },
        { nhap: '#cau', gia_tri: '<img src=x onerror=alert(1)>' },
        { gui: '#hoi-dap' },
        { khong_co: '#khung img', ten: 'Câu hỏi có thẻ HTML vẫn chỉ là chữ' },
        { chu: '#khung', co_chu: '<img src=x' },
        { nhap: '#cau', gia_tri: '   ' },
        { gui: '#hoi-dap' },
        { khong_co: '#khung li:nth-child(15)', ten: 'Câu rỗng không thêm dòng nào' },
        { ma_khong: 'innerHTML' },
        { ma_khong: 'fetch(' },
        { ma_khong: 'localStorage' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'MDN: String.prototype.normalize', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/normalize', loai: 'doc' },
      { ten: 'MDN: Object.hasOwn', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/hasOwn', loai: 'doc' },
      { ten: 'OWASP: Top 10 for LLM Applications', url: 'https://genai.owasp.org/llm-top-10/', loai: 'doc' }
    ] }
  ]
};
