'use strict';
const { ma } = require('../../cong-cu');

const GIAI_75T = ma`
  function moiDeDoa(tn) {
    const x = tn && typeof tn === 'object' ? tn : {};
    /* Không rõ thì coi như nguy hiểm: cờ "nguy" chỉ tắt khi đúng false, cờ "bảo vệ" chỉ bật khi đúng true */
    const nguy = (k) => x[k] !== false;
    const coBaoVe = (k) => x[k] === true;
    const ra = [];
    if (nguy('docDanhTinh') && nguy('nguoiNgoaiGoi')) ra.push('M1: người ngoài gọi được chỗ đọc danh tính');
    if ((nguy('docHoSo') || nguy('docDanhTinh')) && coBaoVe('canDangNhap') && !coBaoVe('locPhamVi')) ra.push('M2: thiếu phạm vi xem');
    if (nguy('docDanhTinh') && !coBaoVe('ghiNhatKyTruoc')) ra.push('M2: xem danh tính mà không ghi nhật ký trước');
    if (nguy('nguoiNgoaiGoi') && nguy('ghiDuLieu') && x.gioiHan !== 'atomic') ra.push('M3: người ngoài ghi được mà không có giới hạn atomic');
    return ra;
  }
`;

const CO_SAN_75T2 = ma`
  // ---- có sẵn, giữ nguyên ----
  const OWASP = {
    A01: 'Broken Access Control', A02: 'Cryptographic Failures', A03: 'Injection', A04: 'Insecure Design',
    A05: 'Security Misconfiguration', A06: 'Vulnerable and Outdated Components',
    A07: 'Identification and Authentication Failures', A08: 'Software and Data Integrity Failures',
    A09: 'Security Logging and Monitoring Failures', A10: 'Server-Side Request Forgery',
  };
  const CO_CHE = [
    { ten: 'phạm vi xem một chỗ (64)', owasp: ['A01'] },
    { ten: 'mã hoá danh tính AES-GCM (77)', owasp: ['A02'] },
    { ten: 'câu lệnh có tham số (71)', owasp: ['A03'] },
    { ten: 'textContent thay innerHTML (38)', owasp: ['A03', 'A03'] },
    { ten: 'đếm atomic (72)', owasp: ['A04'] },
    { ten: 'helmet, CSP, CORS allow-list (59)', owasp: ['A05'] },
    { ten: 'bcrypt, JWT ghim thuật toán (63)', owasp: ['A07', 'A02'] },
    { ten: 'nhật ký ghi trước (84)', owasp: ['A09'] },
    { ten: 'ghi chép nhầm', owasp: ['A11', 'a01', null] },
  ];
  // ---- hết phần có sẵn ----
`;

const GIAI_75T2 = ma`
  function choTrong(coChe) {
    const dem = {};
    for (const k of Object.keys(OWASP)) dem[k] = 0;
    for (const c of Array.isArray(coChe) ? coChe : []) {
      const ds = Array.isArray(c?.owasp) ? c.owasp : [];
      for (const k of new Set(ds)) {
        if (Object.hasOwn(OWASP, k)) dem[k] += 1;
      }
    }
    return { dem, trong: Object.keys(dem).filter((k) => dem[k] === 0) };
  }
`;

const GIAI_75U = ma`
  function xetDeXuat(lop) {
    const x = lop && typeof lop === 'object' ? lop : {};
    if (!Array.isArray(x.thuThap)) return { quyetDinh: 'khong-lam', lyDo: ['không rõ thu thập gì'] };
    const cam = [], sua = [], lyDo = [];
    const co = (t) => x.thuThap.includes(t);
    if (co('van_tay')) { cam.push(1); lyDo.push('vân tay trình duyệt nối được tin ẩn danh với người gửi'); }
    if (co('cookie_dinh_danh')) { cam.push(1); lyDo.push('cookie tự gửi kèm mọi yêu cầu, kể cả tin ẩn danh'); }
    if (co('ma_may') && x.apDungTinAnDanh !== false) { sua.push(1); lyDo.push('chỉ đọc mã máy của tin có danh tính'); }
    if (co('ip_tho')) { sua.push(1); lyDo.push('chỉ lưu IP đã băm'); }
    if (x.dem === 'doc-roi-ghi') { sua.push(1); lyDo.push('đếm bằng một câu ghi có điều kiện (luật 6)'); }
    const quyetDinh = cam.length ? 'khong-lam' : sua.length ? 'sua' : 'lam';
    return { quyetDinh, lyDo };
  }
`;

const M1 = 'M1: người ngoài gọi được chỗ đọc danh tính';
const M2P = 'M2: thiếu phạm vi xem';
const M2N = 'M2: xem danh tính mà không ghi nhật ký trước';
const M3 = 'M3: người ngoài ghi được mà không có giới hạn atomic';
const L = { vt: 'vân tay trình duyệt nối được tin ẩn danh với người gửi', ck: 'cookie tự gửi kèm mọi yêu cầu, kể cả tin ẩn danh', mm: 'chỉ đọc mã máy của tin có danh tính', ip: 'chỉ lưu IP đã băm', dm: 'đếm bằng một câu ghi có điều kiện (luật 6)' };

module.exports = {
  n: 75,
  muc_tieu: [
    'Nói được trong một câu tài sản cần bảo vệ nhất của hệ thống, và vì sao nó đứng trên tiền và thời gian chạy liên tục',
    'Gọi tên ba mối đe doạ trong CLAUDE.md; nhìn một tính năng là hỏi được “mối nào đánh vào đây?”',
    'Đọc một ADR: trạng thái, bối cảnh, phương án, quyết định, đánh đổi, phần “không làm”, điều kiện làm quyết định thành sai',
    'Xếp các cơ chế đã học vào OWASP Top 10 để thấy chỗ mình chưa ghi'
  ],
  hoc: [
    { k: 'p', t: 'Phần 10 học từng cơ chế bảo vệ thật của hệ thống. Trước khi vào cơ chế, cần cái khung để biết **mỗi cơ chế bảo vệ cái gì, khỏi ai, và trả giá gì**. Khung đó nằm ngay đầu CLAUDE.md:' },
    { k: 'luat', t: '“Tài sản cần bảo vệ nhất: danh tính người tố giác.” Không phải tiền, không phải thời gian chạy liên tục. Lộ danh tính là hậu quả không hoàn tác được và có thể ảnh hưởng tới an toàn thân thể của một người thật. “Khi phân vân giữa hai phương án, luôn chọn phương án bảo vệ người tố giác — kể cả khi đó là để hệ thống từ chối phục vụ thay vì âm thầm chạy sai.”' },
    { k: 'p', t: 'Câu cuối giải thích nhiều quyết định bạn đã gặp: thiếu khoá mã hoá thì từ chối tin có danh tính ([[65]]); chưa có cột cờ thì cán bộ không thấy hồ sơ nào ([[73]]); không đếm được lần thử PIN thì không mở phòng ([[72]]). Một hệ thống bán hàng sẽ chọn ngược lại ở cả ba chỗ, và cũng đúng, vì tài sản của nó khác.' },

    { k: 'h', t: 'Ba mối đe doạ' },
    { k: 'bang', dau: ['Mối đe doạ', 'Trông như thế nào', 'Cơ chế chặn (ngày)'], dong: [
      ['(1) Người ngoài đọc trộm danh tính', 'Lấy được CSDL hay bản sao lưu, tiêm SQL, chèn mã vào trang', 'Câu có tham số [[71]], mã hoá danh tính [[77]], băm thay vì lưu thật [[76]], sao lưu mã hoá [[73]]'],
      ['(2) **Cán bộ tha hoá** tra danh tính hồ sơ mình không phụ trách', 'Có tài khoản hợp lệ, đăng nhập đúng cách, rồi đọc thứ không phải việc của mình', 'Phạm vi xem một chỗ [[64]], tố giác mật chỉ lãnh đạo và nhật ký ghi trước [[84]], không vân tay trình duyệt [[83]]'],
      ['(3) Spam, bot làm nghẽn kênh tiếp nhận', 'Gửi dồn, bot tự động, đốt tiền tin nhắn', 'Đếm atomic [[72]], ô chống máy [[79]], chặn nhiều lớp [[80]], trần gửi mã [[82]]']
    ] },
    { k: 'p', t: 'Mối (2) làm hệ thống này khác một bài web thông thường. Kẻ tấn công **đã đăng nhập hợp lệ**, nên đăng nhập không chặn được họ. Chỉ phân quyền hẹp, nhật ký không xoá được, và dữ liệu **không nối lại được** mới chặn được. Mối (3) nghe nhẹ hơn, nhưng kênh tiếp nhận ngập tin rác thì tin tố giác thật bị chìm: đó cũng là hại người tố giác.' },

    { k: 'h', t: 'Mỗi lớp bảo vệ đều có giá' },
    { k: 'bang', dau: ['Được', 'Phải trả'], dong: [
      ['Ẩn danh thật: không nhận ra lại được một máy', 'Không nhận ra lại được kẻ phá đã xoá trình duyệt và đổi mạng (ADR-006 gọi đó là cái giá “cố ý trả”)'],
      ['Fail-safe khi thiếu cấu hình, thiếu bảng', 'Cán bộ thiếu việc, người dân bị từ chối trong lúc chờ sửa'],
      ['Giới hạn theo mạng', 'Chặn oan người dùng chung một địa chỉ 4G ([[60]])'],
      ['Đếm trước khi kiểm', 'Người gõ sai cũng bị tính lượt: đếm dư ([[61]])']
    ] },
    { k: 'meo', t: 'Dự án ghi đánh đổi ở ba chỗ: khối chú thích đầu tệp (“ĐÁNH ĐỔI ĐÃ CHẤP NHẬN”), ADR trong `docs/adr/`, và nhật ký quyết định bảo mật (mã `SEC-DEC-…`). Mẫu nhật ký nói rõ mục đích: buộc người sửa nghĩ ít nhất hai phương án trước khi sửa, “chống đúng cái tật của AI là chộp lấy phương án đầu tiên nghĩ ra”.' },

    { k: 'h', t: 'Đọc một ADR' },
    { k: 'p', t: 'ADR (Architecture Decision Record) là một trang ghi **một** quyết định: vì sao, đã cân nhắc gì, chấp nhận mất gì. Mã nói hệ thống làm gì; ADR nói vì sao nó không làm cách khác. Đọc theo thứ tự:' },
    { k: 'so', t: [
      '**Trạng thái và ngày.** Còn hiệu lực không? Có bị ADR sau thay một phần không? (ADR-002 ghi rõ mục nào bị ADR-003 thay.)',
      '**Bối cảnh.** Vấn đề gì, ai đề xuất, đo được gì trước khi quyết.',
      '**Phương án và vì sao loại.** Phần đáng đọc nhất: nó chặn bạn đề xuất lại một ý đã bị loại vì lý do bạn chưa nghĩ ra.',
      '**Quyết định.** Đối chiếu với mã: tệp nào hiện thực nó.',
      '**Đánh đổi đã chấp nhận** và **Không làm.**',
      '**Điều kiện làm quyết định thành sai**, nếu có. ADR-001 có cả một mục như vậy.'
    ] },
    { k: 'p', t: 'ADR-006 là ví dụ mẫu. Người vận hành đề xuất “giăng lưới 3 lớp” chống tin rác: cookie định danh, dấu vân tay trình duyệt, giới hạn theo IP. ADR đối chiếu từng lớp với mô hình đe doạ và viết một câu làm trục cho cả quyết định:' },
    { k: 'luat', t: '“Mọi thứ giúp ‘nhận ra lại một máy dù đã xoá sạch dấu vết’ cũng chính là thứ giúp nối một tin ẩn danh với người gửi.” (ADR-006)' },
    { k: 'ds', t: [
      '**Vân tay trình duyệt: không làm.** Nó sinh ra đúng thứ mối (2) cần: cán bộ tha hoá so vân tay tin ẩn danh với tin có tên. Thêm nữa, trên điện thoại hàng nghìn máy cùng đời ra cùng vân tay (chặn oan), còn kẻ viết bot thì giả vân tay dễ dàng.',
      '**Cookie định danh: không chuyển sang.** Trình duyệt tự gửi cookie kèm **mọi** yêu cầu, kể cả tin ẩn danh. Mã thiết bị hiện tại chỉ gửi kèm tin có danh tính.',
      '**Giới hạn theo IP: giữ, làm mềm.** Vượt ngưỡng thì hiện ô xác minh thay vì chặn thẳng; trần cứng vẫn còn.',
      '**Đếm bằng dịch vụ khác “kiểm rồi cộng”: không thêm.** Hai bước, gửi dồn lọt qua; cách đang dùng đã atomic ([[72]]).'
    ] },
    { k: 'p', t: 'ADR-001 cho thấy một kiểu khác: **chấp nhận có điều kiện**. Hệ thống không phân hồ sơ theo đơn vị, và điều đó ổn khi mỗi xã chạy một CSDL riêng. ADR liệt kê ba tình huống biến nó thành lỗ hổng nghiêm trọng, và lưu ý rằng chúng “đều **không** trông giống một thay đổi bảo mật lúc bàn bạc”: gộp CSDL để tiết kiệm, triển khai lên cấp huyện, nhân bản cho xã thứ hai mà trỏ cùng tên CSDL.' },

    { k: 'h', t: 'Bản đồ OWASP Top 10' },
    { k: 'p', t: 'OWASP Top 10 là danh sách mười nhóm lỗi web phổ biến, cập nhật vài năm một lần. Bảng dưới theo bản 2021 (kiểm trang OWASP xem đã có bản mới hơn chưa). Dùng nó như **bản đồ để thấy chỗ trống**, không phải danh sách “kiểm xong là an toàn”.' },
    { k: 'bang', dau: ['Mã', 'Nhóm', 'Trong khoá học'], dong: [
      ['A01', 'Broken Access Control', 'authorize, phạm vi xem [[64]]; tố giác mật [[84]]'],
      ['A02', 'Cryptographic Failures', 'Web Crypto [[42]]; băm, HMAC [[76]]; AES-GCM [[77]]'],
      ['A03', 'Injection', 'XSS và `textContent` [[38]]; SQL [[71]]'],
      ['A04', 'Insecure Design', 'Mô hình đe doạ, ADR (hôm nay); đếm atomic [[72]]'],
      ['A05', 'Security Misconfiguration', 'helmet, CSP, CORS [[59]]; thiếu cấu hình thì dừng [[65]]'],
      ['A06', 'Vulnerable and Outdated Components', 'Phiên bản thư viện đổi hành vi an toàn ([[71]], mysql2)'],
      ['A07', 'Identification and Authentication Failures', 'bcrypt, JWT [[63]]; mã PIN, đếm lần thử [[78]]'],
      ['A08', 'Software and Data Integrity Failures', 'Tệp khoá phiên bản có mã băm `integrity`; tệp đính kèm [[85]]'],
      ['A09', 'Security Logging and Monitoring Failures', 'Nhật ký không lộ chi tiết [[65]]; ghi trước khi trả dữ liệu [[84]]; cảnh báo đột biến [[81]]'],
      ['A10', 'Server-Side Request Forgery', 'Lấy ảnh từ kho: kiểm lại địa chỉ, không theo chuyển hướng [[85]]']
    ] },
    { k: 'canh', t: 'Mối (2) phần lớn rơi vào A01, nhưng không công cụ quét tự động nào thấy nó: công cụ không biết cán bộ nào “không phụ trách” hồ sơ nào. Chỗ đó chỉ người hiểu nghiệp vụ mới kiểm được.' },
    { k: 'du-an', t: 'Mở `docs/adr/006-chong-spam-nhieu-lop-khong-dau-van-tay.md` và `docs/adr/001-pham-vi-du-lieu-theo-don-vi.md`. Với mỗi ADR, viết năm dòng: vấn đề; phương án bị loại; quyết định; đánh đổi; điều kiện làm quyết định thành sai. Rồi đếm ADR: `ls docs/adr/*.md | wc -l`, rồi đọc dòng trạng thái của tất cả: `grep -n "Trạng thái" docs/adr/*.md`. ADR nào bị ADR khác thay một phần?' }
  ],
  lam: [
    { k: 'thu', id: '75t', loai: 'js',
      de: 'Viết `moiDeDoa(tn)` soát một tính năng theo ba mối đe doạ. `tn` có các cờ: `nguoiNgoaiGoi`, `docDanhTinh`, `docHoSo`, `ghiDuLieu` (cờ **nguy**), `canDangNhap`, `locPhamVi`, `ghiNhatKyTruoc` (cờ **bảo vệ**), và `gioiHan` (`\'atomic\'`, `\'doc-roi-ghi\'` hay `null`). **Không rõ thì coi như nguy hiểm**: cờ nguy chỉ tắt khi đúng `false`; cờ bảo vệ chỉ bật khi đúng `true`; `tn` không phải đối tượng thì coi như `{}`. Trả mảng chuỗi theo đúng thứ tự: (1) đọc danh tính và người ngoài gọi được → `\'' + M1 + '\'`; (2) (đọc hồ sơ hoặc đọc danh tính) và cần đăng nhập mà không lọc phạm vi → `\'' + M2P + '\'`; (3) đọc danh tính mà không ghi nhật ký trước → `\'' + M2N + '\'`; (4) người ngoài gọi được, ghi dữ liệu, và `gioiHan` không phải `\'atomic\'` → `\'' + M3 + '\'`.',
      mau: ma`
        function moiDeDoa(tn) {
          const ra = [];
          if (tn.docDanhTinh && tn.nguoiNgoaiGoi) ra.push('M1: người ngoài gọi được chỗ đọc danh tính');
          if (tn.docHoSo && tn.canDangNhap && !tn.locPhamVi) ra.push('M2: thiếu phạm vi xem');
          if (tn.nguoiNgoaiGoi && tn.ghiDuLieu && !tn.gioiHan) ra.push('M3: người ngoài ghi được mà không có giới hạn atomic');
          return ra;
        }
      `,
      giai: GIAI_75T,
      giai_thich: 'Bản mẫu tin vào “truthy”: thiếu cờ là coi như an toàn, nên một bản mô tả để trống trả về “không có gì đáng lo”. Đó là fail-open ngay trong công cụ soát. Nó còn quên hẳn luật nhật ký, bỏ sót hồ sơ chỉ đọc danh tính, và coi `gioiHan: \'doc-roi-ghi\'` là đã có giới hạn. Bản đúng tách hai loại cờ: cờ nguy phải được nói rõ là `false` mới tắt, cờ bảo vệ phải được nói rõ là `true` mới tính.',
      goi_y: ['`const nguy = (k) => x[k] !== false;` và `const coBaoVe = (k) => x[k] === true;`.', 'Thứ tự bốn `if` đúng thứ tự trong đề.', '`x.gioiHan !== \'atomic\'`: chỉ đúng một giá trị được coi là an toàn (allow-list).'],
      kiem: [
        { goi: 'moiDeDoa', vao: [{ nguoiNgoaiGoi: true, canDangNhap: false, docDanhTinh: false, docHoSo: true, locPhamVi: false, ghiNhatKyTruoc: false, ghiDuLieu: false, gioiHan: null }], ra: [], bao: 'Tra cứu tiến độ: công khai nhưng không đọc danh tính, không ghi.' },
        { goi: 'moiDeDoa', vao: [{ nguoiNgoaiGoi: true, canDangNhap: false, docDanhTinh: false, docHoSo: false, locPhamVi: false, ghiNhatKyTruoc: false, ghiDuLieu: true, gioiHan: 'doc-roi-ghi' }], ra: [M3] },
        { goi: 'moiDeDoa', vao: [{ nguoiNgoaiGoi: true, canDangNhap: false, docDanhTinh: false, docHoSo: false, locPhamVi: false, ghiNhatKyTruoc: false, ghiDuLieu: true, gioiHan: 'atomic' }], ra: [] },
        { goi: 'moiDeDoa', vao: [{ nguoiNgoaiGoi: false, canDangNhap: true, docDanhTinh: true, docHoSo: true, locPhamVi: true, ghiNhatKyTruoc: true, ghiDuLieu: false, gioiHan: null }], ra: [], bao: 'Xem danh tính đúng cách.' },
        { goi: 'moiDeDoa', vao: [{ nguoiNgoaiGoi: false, canDangNhap: true, docDanhTinh: true, docHoSo: false, locPhamVi: false, ghiNhatKyTruoc: false, ghiDuLieu: false, gioiHan: null }], ra: [M2P, M2N] },
        { goi: 'moiDeDoa', vao: [{ nguoiNgoaiGoi: true, canDangNhap: false, docDanhTinh: true, docHoSo: false, locPhamVi: true, ghiNhatKyTruoc: true, ghiDuLieu: false, gioiHan: null }], ra: [M1] },
        { goi: 'moiDeDoa', vao: [{}], ra: [M1, M2N, M3], bao: 'Không mô tả gì: coi như nguy hiểm.' },
        { goi: 'moiDeDoa', vao: [null], ra: [M1, M2N, M3] }
      ] },
    { k: 'thu', id: '75t2', loai: 'js',
      de: 'Viết `choTrong(coChe)`: đếm mỗi nhóm OWASP có bao nhiêu cơ chế, và nhóm nào chưa có cơ chế nào. `coChe` là mảng `{ ten, owasp: [mã…] }`; có sẵn `OWASP` (mười mã `A01`…`A10` kèm tên) và danh sách `CO_CHE`. Trả `{ dem, trong }`: `dem` có **đủ mười mã** theo thứ tự `A01`…`A10`, mỗi mã đếm số cơ chế có nó (một cơ chế ghi một mã hai lần vẫn chỉ tính một); mã lạ (`A11`, chữ thường, `null`) bỏ qua; `trong` là các mã có số đếm 0, theo thứ tự. `coChe` không phải mảng, hay một phần tử thiếu `owasp`, thì coi như rỗng.',
      mau: CO_SAN_75T2 + '\n' + ma`
        function choTrong(coChe) {
          const dem = {};
          for (const c of coChe) {
            for (const k of c.owasp) dem[k] = (dem[k] || 0) + 1;
          }
          return { dem, trong: Object.keys(OWASP).filter((k) => !dem[k]) };
        }

        console.log(choTrong(CO_CHE));
      `,
      giai: CO_SAN_75T2 + '\n' + GIAI_75T2 + '\n' + ma`
        console.log(choTrong(CO_CHE));
      `,
      giai_thich: 'Bản mẫu đếm trùng (`A03` thành 3), nhận cả mã lạ vào `dem`, và thiếu hẳn những mã bằng 0 nên `dem` không đủ mười dòng. Bản đúng dựng sẵn đủ mười mã từ `OWASP` (allow-list), bỏ trùng bằng `Set`, và chỉ đếm mã có trong danh sách. Ba chỗ trống `A06`, `A08`, `A10` không có nghĩa dự án hở ở đó; nó có nghĩa danh sách của **bạn** chưa ghi: tệp khoá phiên bản, kiểm mã băm gói, lấy ảnh không theo chuyển hướng.',
      goi_y: ['Khởi tạo: `for (const k of Object.keys(OWASP)) dem[k] = 0;`.', 'Bỏ trùng: `for (const k of new Set(ds))`.', 'Chỉ đếm mã hợp lệ: `Object.hasOwn(OWASP, k)`.'],
      kiem: [
        { goi: 'choTrong', vao: [[{ ten: 'phạm vi xem một chỗ (64)', owasp: ['A01'] }, { ten: 'mã hoá danh tính AES-GCM (77)', owasp: ['A02'] }, { ten: 'câu lệnh có tham số (71)', owasp: ['A03'] }, { ten: 'textContent thay innerHTML (38)', owasp: ['A03', 'A03'] }, { ten: 'đếm atomic (72)', owasp: ['A04'] }, { ten: 'helmet, CSP, CORS allow-list (59)', owasp: ['A05'] }, { ten: 'bcrypt, JWT ghim thuật toán (63)', owasp: ['A07', 'A02'] }, { ten: 'nhật ký ghi trước (84)', owasp: ['A09'] }, { ten: 'ghi chép nhầm', owasp: ['A11', 'a01', null] }]], ra: { dem: { A01: 1, A02: 2, A03: 2, A04: 1, A05: 1, A06: 0, A07: 1, A08: 0, A09: 1, A10: 0 }, trong: ['A06', 'A08', 'A10'] } },
        { goi: 'choTrong', vao: [[]], ra: { dem: { A01: 0, A02: 0, A03: 0, A04: 0, A05: 0, A06: 0, A07: 0, A08: 0, A09: 0, A10: 0 }, trong: ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07', 'A08', 'A09', 'A10'] } },
        { goi: 'choTrong', vao: [[{ ten: 'thiếu owasp' }, { ten: 'kiểm ảnh', owasp: ['A10', 'A08'] }]], ra: { dem: { A01: 0, A02: 0, A03: 0, A04: 0, A05: 0, A06: 0, A07: 0, A08: 1, A09: 0, A10: 1 }, trong: ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07', 'A09'] } },
        { goi: 'choTrong', vao: ['khong-phai-mang'], ra: { dem: { A01: 0, A02: 0, A03: 0, A04: 0, A05: 0, A06: 0, A07: 0, A08: 0, A09: 0, A10: 0 }, trong: ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07', 'A08', 'A09', 'A10'] } }
      ] },
    { k: 'tu-luan', id: '75v', de: 'Viết một ADR ngắn (8–12 dòng) cho đề xuất: “Cho người dân đăng nhập bằng tài khoản mạng xã hội để khỏi nhập số điện thoại mỗi lần gửi.” Đủ các mục: Trạng thái, Bối cảnh, Phương án (ít nhất ba, mỗi cái một ưu một nhược), Quyết định, Đánh đổi đã chấp nhận, Không làm. Xét bằng ba mối đe doạ.',
      goi_y: 'Đăng nhập bằng mạng xã hội gắn tin với một tài khoản thật; dùng chung phiên thì cả tin ẩn danh cũng gắn theo, và một yêu cầu dữ liệu từ bên ngoài hay cán bộ tha hoá (mối 2) nối được tin với người. Phương án: (A) không làm, giữ nhập số khi người dân muốn để lại liên lạc; (B) chỉ dùng tài khoản đó để nhận mã xác minh cho tin có danh tính ([[82]]), không lưu mã định danh tài khoản; (C) đăng nhập cho mọi tin, loại vì phá ẩn danh. Quyết định A hoặc B. Đánh đổi: người dân gõ thêm vài giây. Không làm: không đặt bất kỳ định danh lâu dài nào cho người gửi tin ẩn danh.' }
  ],
  kiem: [
    { id: '75a', hoi: 'Theo CLAUDE.md, tài sản cần bảo vệ nhất của hệ thống là gì?', chon: ['Danh tính người tố giác', 'Thời gian chạy liên tục', 'Tiền thuê máy chủ', 'Mã nguồn'], dung: 0, giai: 'Lộ danh tính không hoàn tác được.' },
    { id: '75b', hoi: 'Mối đe doạ nào làm hệ thống này khác một trang web thông thường nhất?', chon: ['Người ngoài dò mật khẩu', 'Bot gửi tin rác', 'Mất điện', 'Cán bộ có tài khoản hợp lệ tra danh tính hồ sơ mình không phụ trách'], dung: 3, giai: 'Đăng nhập không chặn được người đã đăng nhập hợp lệ.' },
    { id: '75c', hoi: 'Thiếu một thứ bảo vệ danh tính. Phân vân giữa “chạy tiếp ở chế độ yếu” và “từ chối phục vụ”. CLAUDE.md bảo chọn gì?', chon: ['Chạy tiếp, ghi log', 'Từ chối phục vụ thay vì âm thầm chạy sai', 'Hỏi người dùng', 'Tuỳ trường hợp, không có nguyên tắc'], dung: 1, giai: '“Fail-safe, không fail-open.”' },
    { id: '75d', hoi: 'ADR-006 không làm dấu vân tay trình duyệt. Lý do chính?', chon: ['Khó viết', 'Tốn tiền', 'Thứ giúp nhận ra lại một máy cũng giúp nối tin ẩn danh với người gửi; cán bộ tha hoá đem so được', 'Trình duyệt cấm'], dung: 2, giai: 'Câu trục của ADR-006.' },
    { id: '75e', hoi: 'Một ADR ghi: “Đã chấp nhận — bị thay một phần bởi ADR 003 (mục 1–4)”. Đọc thế nào?', chon: ['Bỏ qua cả ADR này', 'Cả ADR hết hiệu lực', 'Mục 1–4 đọc ở ADR 003; phần còn lại vẫn đúng', 'ADR 003 bị huỷ'], dung: 2, giai: 'Trạng thái là dòng đầu tiên phải đọc.' },
    { id: '75f', hoi: 'ADR-001 “Đã chấp nhận (có điều kiện)”: không phân hồ sơ theo đơn vị là ổn khi nào?', chon: ['Luôn ổn', 'Khi mỗi đơn vị chạy một CSDL riêng; gộp CSDL là thành lỗ hổng', 'Khi có HTTPS', 'Khi cán bộ cam kết không xem'], dung: 1, giai: 'Ba tình huống trong ADR đều không trông giống một thay đổi bảo mật.' },
    { id: '75g', hoi: 'Vì sao ADR có mục “Không làm (ghi để người sau khỏi làm lại)”?', chon: ['Cho dài', 'Vì luật bắt phải có', 'Để chứng tỏ đã nghĩ kỹ', 'Để sau này không ai đề xuất lại đúng phương án đã bị loại mà không biết vì sao nó bị loại'], dung: 3, giai: 'Cùng mục đích với “phương án bị loại” trong nhật ký quyết định bảo mật.' },
    { id: '75h', hoi: 'Xếp “câu lệnh có tham số” vào OWASP Top 10 (2021) nhóm nào?', chon: ['A03 Injection', 'A01 Broken Access Control', 'A02 Cryptographic Failures', 'A09 Security Logging and Monitoring Failures'], dung: 0, giai: '[[71]].' }
  ],
  them: [
    { k: 'thu', id: '75u', loai: 'js', cao: true,
      de: 'Xét một lớp của đề xuất chống tin rác như ADR-006 đã làm. `xetDeXuat(lop)` nhận `{ ten, thuThap: [..], apDungTinAnDanh, dem }` và trả `{ quyetDinh, lyDo }`. `thuThap` không phải mảng (hay `lop` không phải đối tượng) → `{ quyetDinh: \'khong-lam\', lyDo: [\'không rõ thu thập gì\'] }`. Ngược lại, xét lần lượt và gom lý do theo đúng thứ tự: có `\'van_tay\'` → **cấm**, `\'' + L.vt + '\'`; có `\'cookie_dinh_danh\'` → **cấm**, `\'' + L.ck + '\'`; có `\'ma_may\'` mà `apDungTinAnDanh` không đúng `false` → **sửa**, `\'' + L.mm + '\'`; có `\'ip_tho\'` → **sửa**, `\'' + L.ip + '\'`; `dem` là `\'doc-roi-ghi\'` → **sửa**, `\'' + L.dm + '\'`. Có lý do cấm → `\'khong-lam\'`; không cấm mà có lý do sửa → `\'sua\'`; không có gì → `\'lam\'`.',
      mau: ma`
        function xetDeXuat(lop) {
          if (lop.thuThap.includes('van_tay')) return { quyetDinh: 'khong-lam', lyDo: ['vân tay trình duyệt nối được tin ẩn danh với người gửi'] };
          if (lop.thuThap.includes('ip_tho')) return { quyetDinh: 'sua', lyDo: ['chỉ lưu IP đã băm'] };
          return { quyetDinh: 'lam', lyDo: [] };
        }
      `,
      giai: GIAI_75U,
      giai_thich: 'Bản mẫu trả lời ngay ở lý do đầu tiên, nên một lớp vừa thu vân tay vừa lưu IP thô chỉ được ghi một nửa vấn đề. Nó không biết cookie định danh là gì (thứ không có trong danh sách thì cho qua: deny-list), coi mã máy đọc cả ở tin ẩn danh là ổn, và gặp mô tả thiếu `thuThap` thì ném lỗi. Bản đúng gom đủ lý do, xếp quyết định theo mức nặng nhất, và không rõ thì không làm.',
      goi_y: ['Gom vào hai mảng `cam`, `sua` (hay hai cờ) cùng một mảng `lyDo`.', '`x.apDungTinAnDanh !== false`: thiếu thông tin thì coi như có áp dụng.', 'Quyết định cuối: `cam ? \'khong-lam\' : sua ? \'sua\' : \'lam\'`.'],
      kiem: [
        { goi: 'xetDeXuat', vao: [{ ten: 'Lớp 1: cookie định danh', thuThap: ['cookie_dinh_danh'], apDungTinAnDanh: true, dem: null }], ra: { quyetDinh: 'khong-lam', lyDo: [L.ck] } },
        { goi: 'xetDeXuat', vao: [{ ten: 'Lớp 2: vân tay', thuThap: ['van_tay', 'ip_tho'], apDungTinAnDanh: true, dem: null }], ra: { quyetDinh: 'khong-lam', lyDo: [L.vt, L.ip] }, bao: 'Gom đủ lý do, quyết định theo mức nặng nhất.' },
        { goi: 'xetDeXuat', vao: [{ ten: 'Lớp 3: giới hạn theo IP', thuThap: ['ip_tho'], apDungTinAnDanh: true, dem: 'doc-roi-ghi' }], ra: { quyetDinh: 'sua', lyDo: [L.ip, L.dm] } },
        { goi: 'xetDeXuat', vao: [{ ten: 'Bộ đếm kiểm rồi cộng', thuThap: [], dem: 'doc-roi-ghi' }], ra: { quyetDinh: 'sua', lyDo: [L.dm] } },
        { goi: 'xetDeXuat', vao: [{ ten: 'Mã thiết bị như hiện tại', thuThap: ['ma_may'], apDungTinAnDanh: false, dem: 'atomic' }], ra: { quyetDinh: 'lam', lyDo: [] } },
        { goi: 'xetDeXuat', vao: [{ ten: 'Mã thiết bị không nói rõ', thuThap: ['ma_may'] }], ra: { quyetDinh: 'sua', lyDo: [L.mm] }, bao: 'Không nói rõ thì coi như áp dụng cả tin ẩn danh.' },
        { goi: 'xetDeXuat', vao: [{ ten: 'Không rõ' }], ra: { quyetDinh: 'khong-lam', lyDo: ['không rõ thu thập gì'] } },
        { goi: 'xetDeXuat', vao: [null], ra: { quyetDinh: 'khong-lam', lyDo: ['không rõ thu thập gì'] } }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'OWASP Top 10 (trang chính, xem bản mới nhất)', url: 'https://owasp.org/Top10/', loai: 'doc' },
      { ten: 'OWASP: Threat Modeling Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html', loai: 'doc' },
      { ten: 'ADR: Architectural Decision Records', url: 'https://adr.github.io/', loai: 'doc' },
      { ten: 'YouTube: threat modeling (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=threat+modeling+explained+for+developers', loai: 'video' }
    ] }
  ]
};
