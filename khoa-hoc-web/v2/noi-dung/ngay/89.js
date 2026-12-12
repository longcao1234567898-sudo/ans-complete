'use strict';
const { ma } = require('../../cong-cu');

/* ---------- 89t: một route nhận tin, đúng thứ tự trạm ---------- */
function bam(s) {
  let h = 7;
  for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 1000003;
  return 'b' + h;
}
const mh = (s) => 'mh:' + [...String(s)].reverse().join('');

const CO_SAN_89T = ma`
  // Có sẵn: môi trường giả của máy chủ (kho, bộ đếm, mã hoá, vé, sinh mã)
  function bam(s) {
    let h = 7;
    for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 1000003;
    return 'b' + h;
  }
  const NHOM = ['to_giac', 'phan_anh', 'kien_nghi'];
  function taoMoiTruong({ khoaHong = false } = {}) {
    let so = 0;
    const m = {
      kho: [], dem: new Map(), lanGui: new Map(), khoaHong, soMaHoa: 0,
      bam,
      maHoa: (s) => { m.soMaHoa += 1; return 'mh:' + [...String(s)].reverse().join(''); },
      veHopLe: (ve) => ve === 've-tot',
      sinhMa: () => 'HT-' + String(++so).padStart(3, '0')
    };
    return m;
  }
  // Chạy lần lượt các yêu cầu trên CÙNG một môi trường
  function chay(ds, tuyChon) {
    const m = taoMoiTruong(tuyChon);
    const tra = ds.map((yc) => { const r = nhanTin(yc, m); return [r.trang_thai, r.json]; });
    return { tra, kho: m.kho, dem: Object.fromEntries(m.dem), soMaHoa: m.soMaHoa };
  }
  function tom(ds, tuyChon) {
    const m = taoMoiTruong(tuyChon);
    const ma = ds.map((yc) => nhanTin(yc, m).trang_thai);
    return { ma, dem: Object.fromEntries(m.dem), soDon: m.kho.length, soMaHoa: m.soMaHoa };
  }
`;

const GIAI_89T = ma`
  function nhanTin(yc, m) {
    const b = yc.body || {};
    const tra = (trang_thai, json) => ({ trang_thai, json });

    // 1. Gửi lại cùng mã lần gửi: trả lại đơn cũ, trước cả cổng vé và giới hạn
    const maLan = typeof b.maLanGui === 'string' && b.maLanGui !== '' ? b.maLanGui : null;
    if (maLan && m.lanGui.has(maLan)) return tra(200, { ma: m.lanGui.get(maLan), gui_lai: true });

    // 2. Cổng vào
    if (!m.veHopLe(b.ve)) return tra(403, { loi: 'Cần xác minh không phải người máy.' });

    // 3. Kiểm chữ: rẻ, và nằm TRƯỚC mọi phép đếm
    const noiDung = typeof b.noiDung === 'string' ? b.noiDung.trim() : '';
    if (!noiDung) return tra(400, { loi: 'Thiếu nội dung.' });
    if (!NHOM.includes(b.nhom)) return tra(400, { loi: 'Nhóm không hợp lệ.' });
    const anDanh = b.anDanh === true;
    let hoTen = null, sdt = null;
    if (anDanh) {
      if (b.nhom !== 'to_giac') return tra(400, { loi: 'Ẩn danh chỉ dành cho tố giác.' });
      if (noiDung.length < 50) return tra(400, { loi: 'Tin ẩn danh cần ít nhất 50 ký tự.' });
    } else {
      // Khoá hỏng: từ chối trước khi lưu bất cứ thứ gì
      if (m.khoaHong) return tra(503, { loi: 'Tạm không nhận tin có danh tính. Việc gấp gọi 113.' });
      hoTen = typeof b.hoTen === 'string' ? b.hoTen.trim() : '';
      if (!hoTen) return tra(400, { loi: 'Thiếu họ tên.' });
      sdt = typeof b.sdt === 'string' ? b.sdt.trim() : '';
      if (!/^0\d{9}$/.test(sdt)) return tra(400, { loi: 'Số điện thoại không hợp lệ.' });
    }

    // 4. Đếm: tin bị từ chối ở trên không ăn lượt của ai
    const khoa = m.bam(yc.ip);
    const da = m.dem.get(khoa) || 0;
    if (da >= 3) return tra(429, { loi: 'Mạng này gửi nhiều quá, chờ chút.' });
    m.dem.set(khoa, da + 1);

    // 5. Lưu: IP chỉ ở dạng băm, danh tính mã hoá, tin ẩn danh không giữ gì nối về người gửi
    const ma = m.sinhMa();
    m.kho.push({
      ma, ipBam: khoa, nhom: b.nhom, noiDung, anDanh,
      hoTen: anDanh ? null : m.maHoa(hoTen),
      sdt: anDanh ? null : m.maHoa(sdt),
      trangThai: anDanh ? 'cho_duyet' : 'moi'
    });
    if (maLan) m.lanGui.set(maLan, ma);
    return tra(201, { ma });
  }
`;

const IP_A = '198.51.100.7';
const IP_B = '203.0.113.10';
const IP_C = '2001:db8::7';
const CO_TEN = { ve: 've-tot', nhom: 'phan_anh', noiDung: 'Đèn đường ở đầu hẻm 12 tắt đã ba hôm nay.', hoTen: 'Nguyễn Văn An', sdt: '0938271645' };
const AN = { ve: 've-tot', nhom: 'to_giac', anDanh: true, noiDung: 'Tối thứ bảy khoảng 22 giờ có nhóm người tụ tập đánh bạc trong nhà kho cuối hẻm 7.', hoTen: 'Không được lưu', sdt: '0938271645' };
const DONG_1 = { ma: 'HT-001', ipBam: bam(IP_A), nhom: 'phan_anh', noiDung: CO_TEN.noiDung, anDanh: false, hoTen: mh('Nguyễn Văn An'), sdt: mh('0938271645'), trangThai: 'moi' };
const LOI_KHOA = { loi: 'Tạm không nhận tin có danh tính. Việc gấp gọi 113.' };
const yc = (ip, body) => ({ ip, body });

/* ---------- 89t2: đồ thị nạp mô-đun ---------- */
const DT = {
  'may-chu-cong-khai.js': ['nen-tang.js', 'routes/submissions.js', 'routes/tracking.js'],
  'may-chu-can-bo.js': ['nen-tang.js', 'routes/auth.js', 'routes/admin/index.js'],
  'nen-tang.js': ['lib/gioi-han-chung.js', 'lib/kiem-kho.js'],
  'routes/submissions.js': ['lib/crypto.js', 'lib/chan-spam.js', 'lib/to-giac-mat.js', 'db.js'],
  'routes/tracking.js': ['lib/crypto.js', 'lib/bam-pin.js', 'db.js'],
  'routes/auth.js': ['lib/mat-khau.js', 'lib/token.js', 'db.js'],
  'routes/admin/index.js': ['routes/admin/ho-so.js', 'lib/pham-vi-ho-so.js'],
  'routes/admin/ho-so.js': ['lib/crypto.js', 'lib/danh-muc-nhat-ky.js', 'db.js'],
  'lib/chan-spam.js': ['lib/crypto.js', 'db.js'],
  'lib/kiem-kho.js': ['db.js'],
  'lib/danh-muc-nhat-ky.js': ['db.js'],
  'lib/crypto.js': [],
  'db.js': []
};
const DT_LOI = { ...DT, 'lib/to-giac-mat.js': ['routes/admin/ho-so.js'] };
const QUAN_TRI = ['routes/admin/', 'routes/auth.js'];

const GIAI_89T2 = ma`
  // Chỉ đọc khoá RIÊNG của đồ thị: tên tệp là dữ liệu, 'constructor' không được trúng nguyên mẫu
  function nhapCua(doThi, tep) {
    return Object.hasOwn(doThi, tep) && Array.isArray(doThi[tep]) ? doThi[tep] : [];
  }

  function cacTepNap(doThi, goc) {
    const da = new Set([goc]);
    const cho = [goc];
    while (cho.length) {
      const tep = cho.pop();
      for (const t of nhapCua(doThi, tep)) if (!da.has(t)) { da.add(t); cho.push(t); }
    }
    return [...da].sort();
  }

  // Tìm theo bề rộng: chuỗi ngắn nhất, gặp hoà thì theo thứ tự nhập trong tệp
  function duongNap(doThi, goc, dich) {
    const truoc = new Map([[goc, null]]);
    const hang = [goc];
    while (hang.length) {
      const tep = hang.shift();
      if (tep === dich) {
        const duong = [];
        for (let t = tep; t !== null; t = truoc.get(t)) duong.unshift(t);
        return duong;
      }
      for (const t of nhapCua(doThi, tep)) if (!truoc.has(t)) { truoc.set(t, tep); hang.push(t); }
    }
    return null;
  }

  function kiemTach(doThi, goc, tienTo) {
    return cacTepNap(doThi, goc)
      .filter((t) => tienTo.some((p) => t.startsWith(p)))
      .map((t) => t + ': ' + duongNap(doThi, goc, t).join(' → '));
  }
`;

/* ---------- 89u: đường đi của hồ sơ trong bảng lịch sử ---------- */
const NAP_89U = ma`
  CREATE TABLE ho_so (id INTEGER PRIMARY KEY, ma TEXT, an_danh INTEGER, mat INTEGER, nhan_phut INTEGER, han_phut INTEGER);
  CREATE TABLE lich_su (id INTEGER PRIMARY KEY, ho_so_id INTEGER, trang_thai TEXT, phut INTEGER);
  INSERT INTO ho_so VALUES
    (1, 'HT-001', 0, 0, 0, 1000),
    (2, 'HT-002', 0, 0, 100, 1100),
    (3, 'HT-003', 0, 0, 200, 1200),
    (4, 'HT-004', 1, 0, 300, 1300),
    (5, 'HT-005', 0, 1, 400, 1400),
    (6, 'HT-006', 0, 0, 500, 900),
    (7, 'HT-007', 0, 0, 600, 1600);
  INSERT INTO lich_su (ho_so_id, trang_thai, phut) VALUES
    (1, 'tiep_nhan', 0), (1, 'dang_xu_ly', 30), (1, 'da_xu_ly', 400),
    (2, 'tiep_nhan', 100), (2, 'dang_xu_ly', 700), (2, 'tra_lai', 900), (2, 'dang_xu_ly', 1000), (2, 'da_xu_ly', 1300),
    (3, 'tiep_nhan', 200),
    (4, 'cho_duyet', 300), (4, 'tiep_nhan', 500), (4, 'dang_xu_ly', 560), (4, 'da_xu_ly', 1300),
    (5, 'tiep_nhan', 400), (5, 'dang_xu_ly', 410),
    (7, 'tiep_nhan', 600), (7, 'dang_xu_ly', 650), (7, 'da_xu_ly', 900), (7, 'dang_xu_ly', 1700), (7, 'da_xu_ly', 1800);
`;

module.exports = {
  n: 89,
  muc_tieu: [
    'Lần được một yêu cầu trong dự án lớn: từ nút bấm ở giao diện, tới nơi gắn đường, tới từng cửa ra của hàm xử lý',
    'Kể lại đường đi của một tin tố giác qua các trạm, mỗi trạm gắn với tệp và ngày đã học',
    'Nhận ra năm nếp chạy suốt dự án: rẻ trước đắt sau, từ chối trước khi tốn hạn mức, không giữ khoá khi chờ, một câu thay vì hai, phụ không làm hỏng chính',
    'Kiểm được bằng đồ thị nạp mô-đun rằng máy chủ công khai không chạm mã quản trị'
  ],
  hoc: [
    { k: 'p', t: 'Mười bốn ngày của phần này, mỗi ngày một lớp bảo vệ. Hôm nay ghép chúng lại: theo **một tin tố giác** từ lúc bà con bấm Gửi trên điện thoại tới lúc cán bộ mở ra đọc. Mỗi trạm ghi tệp nào, ngày nào đã học. Cùng lúc học một kỹ năng dùng mãi: lần một yêu cầu trong một dự án lớn mà không lạc.' },
    { k: 'luat', t: 'Luật 11 của dự án: “**Kiểm lệch nhánh trước khi đọc mã.**” `git fetch origin` rồi `git rev-list --left-right --count HEAD...origin/master`. Đọc một bản mã cũ thì bản đồ vẽ ra là của một dự án khác ([[14]]).' },

    { k: 'h', t: 'Cách lần một yêu cầu' },
    { k: 'so', t: [
      'Bắt đầu từ thứ người dùng bấm. `grep -rn "api/submissions" src/services` dẫn tới `submitFeedback` trong `src/services/feedbackService.ts`.',
      'Tìm nơi gắn đường: `grep -n "/api/submissions" server/src/*.js` ra ba tệp khởi động ([[56]]).',
      'Tìm hàm xử lý: `grep -n "router.post" server/src/routes/submissions.js`.',
      'Đọc từ trên xuống, coi mỗi `return res.status(…)` là **một cửa ra**. Gặp hàm lạ thì xem dòng `import` ở đầu tệp để biết nó ở tệp nào.',
      'Đọc chú thích trước mã: dự án viết “vì sao” ngay trên dòng quan trọng. Đó là bản đồ có sẵn.'
    ] },
    { k: 'meo', t: 'Vừa đọc vừa kẻ một bảng ba cột: **trạm**, **chặn thì trả gì**, **vì sao**. Hàm dài vài trăm dòng (đếm bằng `wc -l`) thu lại còn một trang giấy.' },

    { k: 'h', t: 'Chặng 1: trên điện thoại' },
    { k: 'p', t: 'Bà con điền form nhiều bước ([[51]]). Bấm Gửi, `submitFeedback` kiểm lại nội dung, số điện thoại, từ cấm, để báo lỗi sớm và dễ hiểu. Đó không phải lớp bảo vệ: “Kiểm ở backend, luôn luôn.” ([[19]]) Rồi nó dựng thân yêu cầu:' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/services/feedbackService.ts (rút gọn)
      than = {
        content,
        category: draft.category,
        fullName,
        phone: draft.contact.phone.trim(),
        images: await prepareImages(draft.images),
        taiLieu: draft.taiLieu ?? [],
        viTri: draft.viTri ?? null,            // người dân tự nguyện bấm gửi vị trí
        veVaoCua: veDaGui,                      // vé "không phải người máy"
        phieuMoForm,                            // phiếu máy chủ ký lúc mở form
        isAnonymous: draft.contact.isAnonymous === true,
        /* Không gửi mức khẩn: máy chủ tự đánh giá theo nội dung */
        maLanGui: taoMaLanGui(),                // gửi lại cùng mã thì không thành đơn thứ hai
      };
    ` },
    { k: 'ds', t: [
      '`veVaoCua`: vé lấy một lần ở cổng vào; `phieuMoForm`: để **chính máy chủ** đo thời gian điền đơn ([[79]]).',
      '`maLanGui`: mạng đứt lúc chờ trả lời thì gửi lại cùng mã, máy chủ trả lại đúng mã tra cứu cũ ([[81]]).',
      'Không có trường mức khẩn: chọn tay thì tin rác tự gắn “khẩn cấp” để chen lên đầu hàng chờ.',
      'Mất mạng: thân yêu cầu được mã hoá bằng khoá không xuất được và cất vào hàng chờ, có mạng thì tự gửi, gửi được là xoá ngay ([[42]], [[43]]). Máy dùng chung không hiện gì về tin của trang khác.'
    ] },

    { k: 'h', t: 'Chặng 2: đường truyền và cửa máy chủ' },
    { k: 'p', t: 'Yêu cầu đi bằng HTTPS ([[6]]) tới Nginx; Nginx ghi đè `X-Forwarded-For` rồi chuyển vào `127.0.0.1:4000` ([[88]]). Trong Express, các trạm chung ở `server/src/nen-tang.js` chạy theo thứ tự ([[59]]):' },
    { k: 'so', t: [
      '`trust proxy 1`: `req.ip` là IP thật của người gửi ([[60]]).',
      'helmet: tiêu đề bảo mật cho mọi phản hồi.',
      'CORS allow-list: chỉ trang của đơn vị được gọi kèm cookie.',
      'Giới hạn lượt chung theo IP, đếm riêng lượt xem và lượt gửi ([[61]]).',
      'Đọc thân yêu cầu, **sau** giới hạn lượt: 32 MB chỉ cho hai đường nhận tệp (allow-list), còn lại 1 MB. Đọc trước giới hạn thì một IP đã bị chặn vẫn được đọc trọn 32 MB vào bộ nhớ; vài chục yêu cầu song song là tràn máy.',
      'Route `/api/submissions`.'
    ] },
    { k: 'p', t: 'Máy chủ công khai không gắn `/api/auth` hay `/api/admin`: kẻ chọc thủng nó cũng không chạm được chức năng cán bộ. Bài 89t2 kiểm điều đó bằng đồ thị nạp mô-đun.' },

    { k: 'h', t: 'Chặng 3: route nhận tin, từng cửa một' },
    { k: 'p', t: '`router.post(\'/\')` trong `server/src/routes/submissions.js` rất dài, nhưng đọc theo cửa ra thì thành một danh sách:' },
    { k: 'bang', dau: ['Trạm', 'Chặn thì', 'Ngày'], dong: [
      ['Gửi lại cùng mã lần gửi: trả lại đơn đã có', '200, đơn cũ', '[[81]]'],
      ['Băm IP thành khoá đếm (IPv6 gom /64); IP thô không vào kho', '—', '[[60]], [[76]]'],
      ['Cổng vào: vé không phải người máy', '403', '[[79]]'],
      ['Có nội dung, nhóm hợp lệ; ẩn danh chỉ cho tố giác và phải đủ dài', '400', '[[62]]'],
      ['Có danh tính mà khoá mã hoá hỏng', '503, không lưu gì', '[[77]]'],
      ['Có danh tính: họ tên, mã thiết bị', '400', '[[80]]'],
      ['Lá chắn văn bản, danh sách từ cấm, nội dung gõ bừa', '400', '[[36]]'],
      ['Số điện thoại; xác minh số nếu đơn vị bật', '400', '[[35]], [[82]]'],
      ['Xác minh thêm (gọi Cloudflare), làm **trước** khi giữ chỗ', '—', '[[79]]'],
      ['Giữ chỗ: hai yêu cầu cùng mạng, cùng số, cùng nội dung không cùng đếm', '429', '[[72]]'],
      ['Trùng hệt, trùng gần đúng, chờ giữa hai lần, trần theo số (cứng), trần theo mạng (mềm)', '429', '[[80]], [[81]]'],
      ['Chặn ngầm thiết bị đang bị khoá: vẫn báo thành công, không vào hàng chờ', '—', '[[80]]'],
      ['PIN phòng trò chuyện: số ngẫu nhiên an toàn, kho chỉ giữ bản băm', '—', '[[78]]'],
      ['Nhận diện tố giác mật', '—', '[[84]]'],
      ['INSERT có tham số: danh tính mã hoá, ẩn danh để trống', '—', '[[71]], [[83]]'],
      ['Nhả chỗ giữ; cảnh báo đột biến theo địa bàn', '—', '[[81]]'],
      ['Ảnh, tài liệu: kiểm ở máy chủ, từng tệp, tệp bị bỏ được báo lại', '—', '[[85]]'],
      ['Trả 201: mã tra cứu và PIN (đúng một lần)', '—', '[[78]]']
    ] },
    { k: 'p', t: 'Đây là trạm “khoá hỏng”, đọc nguyên văn để thấy cách dự án viết chú thích:' },
    { k: 'ma', ngon: 'js', t: ma`
      if (!isAnonymous) {
        // 🔒 CHẶN SỚM: ý kiến này có danh tính, mà danh tính thì BẮT BUỘC phải mã hoá.
        // Khoá hỏng -> từ chối nhận luôn, KHÔNG lưu gì vào database.
        // Thà bà con phải gửi lại sau, còn hơn tên và số điện thoại người tố giác
        // nằm dạng chữ trần trong database mà không ai hay biết.
        if (!encryptionEnabled()) {
          console.error('🔴 TỪ CHỐI nhận ý kiến có danh tính —', encryptionProblem());
          return res.status(503).json({ error: '… gửi TỐ GIÁC ẨN DANH … hoặc gọi ngay 113 …', code: 'ENCRYPTION_UNAVAILABLE' });
        }
      }
    ` },
    { k: 'p', t: 'Và phần danh tính của câu INSERT:' },
    { k: 'ma', ngon: 'js', t: ma`
      isAnonymous ? null : encrypt(fullName),
      isAnonymous ? null : encrypt(phone),
      phoneHash,
      // …
      chanNgam ? 'spam' : (isAnonymous ? 'pending_review' : 'received'),
      ipHash,
      // User-Agent của người gửi ẨN DANH: KHÔNG lưu.
      isAnonymous ? null : (req.headers['user-agent'] || '').slice(0, 255),
    ` },
    { k: 'p', t: 'Đọc hết bảng thì thấy năm nếp chạy suốt dự án:' },
    { k: 'ds', t: [
      '**Rẻ trước, đắt sau.** Kiểm chữ trước, hỏi kho sau, gọi ra ngoài sau cùng.',
      '**Từ chối trước khi tốn hạn mức.** Mọi cửa 400 nằm trước giữ chỗ và đếm: tin bị từ chối không ăn lượt của ai. Chú thích ở trạm xác minh số nói thẳng điều đó.',
      '**Không giữ khoá khi chờ người khác.** Lời gọi Cloudflare có thể mất vài giây, nên làm trước khi giữ chỗ; ghi xong là nhả chỗ ngay, không giữ trong lúc lưu ảnh.',
      '**Một câu, không hai.** Cờ tố giác mật và mã lần gửi đi cùng câu INSERT; giữa hai câu là một khe hở ([[84]]).',
      '**Phụ không làm hỏng chính.** Toạ độ sai thì bỏ toạ độ, vẫn nhận tin; một ảnh lỗi không kéo ảnh khác mất theo. Ngược lại, thứ bảo vệ người tố giác hỏng là dừng: khoá hỏng thì 503 (“Fail-safe, không fail-open.”).'
    ] },

    { k: 'h', t: 'Chặng 4: trong kho, rồi tới tay người dân' },
    { k: 'p', t: 'Câu INSERT chạy xong, trigger tự ghi dòng lịch sử “Đã tiếp nhận”. Tin ẩn danh vào hàng chờ duyệt, tin bị chặn ngầm vào `spam`, còn lại vào luồng xử lý. Mỗi đêm một bản sao mã hoá rời máy ([[73]], [[88]]). Bài 89u đọc đường đi của hồ sơ trong chính bảng lịch sử.' },
    { k: 'p', t: 'Màn hình xác nhận nhắc bà con lưu mã tra cứu và PIN. Tra cứu tiến độ dùng mã khó đoán, đếm lần thử sai theo từng hồ sơ ([[78]]); phòng trò chuyện đòi PIN, so với bản băm. Cán bộ nhắn thì người dân có thể nhận thông báo đẩy kể cả khi đã đóng trang, với cái giá về riêng tư đã bàn ở [[44]].' },

    { k: 'h', t: 'Chặng 5: tới tay cán bộ' },
    { k: 'so', t: [
      'Trang cán bộ gọi **máy chủ cán bộ**: chỉ nghe nội bộ sau Nginx, có thể chặn theo dải IP cơ quan, chặn trước cả khi đọc thân yêu cầu ([[84]], [[88]]).',
      'Đăng nhập: mật khẩu băm chậm, xác minh không phải người máy, JWT ngắn hạn và phiên làm mới ([[63]]).',
      'Danh sách hồ sơ: lớp phạm vi nằm ở **một chỗ**, mặc định là cấm; tố giác mật đi luồng riêng ([[64]], [[84]]).',
      'Mở danh tính: ghi nhật ký **trước**, ghi không được thì không giải mã ([[84]]).',
      'Tệp đính kèm: chỉ tải về, không mở trong trình duyệt ([[85]]).',
      'Trả lời, đổi trạng thái: thêm một dòng lịch sử, người dân thấy khi tra cứu.'
    ] },

    { k: 'h', t: 'Máy chủ công khai có chạm mã quản trị không?' },
    { k: 'p', t: 'Test của dự án đọc tệp khởi động công khai và kiểm các tệp route nó nạp. Muốn chắc hơn thì dò **cả chuỗi nhập**: một tệp `lib/` lỡ nạp một tệp quản trị là mã quản trị đã vào máy chủ công khai, dù tệp khởi động trông vẫn sạch. Viết xong ba hàm của bài 89t2, dán chúng vào cuối đoạn mã dưới, lưu ở ngoài kho rồi chạy từ thư mục `server/src`:' },
    { k: 'ma', ngon: 'js', t: ma`
      // do-thi.mjs — chạy: cd server/src && node /duong-dan/do-thi.mjs
      import fs from 'node:fs';
      import path from 'node:path';

      function cacTep(thuMuc) {
        return fs.readdirSync(thuMuc, { withFileTypes: true }).flatMap((m) =>
          m.isDirectory() ? cacTep(path.join(thuMuc, m.name))
            : m.name.endsWith('.js') ? [path.join(thuMuc, m.name)] : []);
      }
      const doThi = {};
      for (const tep of cacTep('.')) {
        const chu = fs.readFileSync(tep, 'utf8');
        doThi[path.normalize(tep)] = [...chu.matchAll(/(?:from|import\()\s*(['"])(\.[^'"]+)\1/g)]
          .map((k) => path.normalize(path.join(path.dirname(tep), k[2])));
      }
      console.log(cacTepNap(doThi, 'may-chu-cong-khai.js').length, 'tệp được nạp');
      console.log(kiemTach(doThi, 'may-chu-cong-khai.js', ['routes/admin/', 'routes/auth.js']));
    ` },
    { k: 'p', t: 'Lúc viết bài, dòng thứ hai in ra một mảng rỗng. Đoạn mã chỉ thấy lệnh nạp tĩnh với đường dẫn tương đối; ai nạp bằng một biến thì nó không thấy. Một công cụ kiểm phải nói rõ nó **không** thấy gì.' },

    { k: 'h', t: 'Bản đồ để mang theo' },
    { k: 'bang', dau: ['Muốn biết', 'Mở'], dong: [
      ['tin vào bằng đường nào', '`server/src/may-chu-cong-khai.js`, `routes/submissions.js`'],
      ['vì sao một tin bị chặn', 'các dòng `return res.status(` trong route, rồi tệp `lib/` tương ứng'],
      ['danh tính được giữ ở đâu', '`lib/crypto.js`, `lib/danh-muc-nhat-ky.js`'],
      ['ai thấy hồ sơ nào', '`lib/pham-vi-ho-so.js`, `lib/to-giac-mat.js`'],
      ['đếm giới hạn ở đâu', '`lib/giu-cho-gui.js`, `lib/dem-gioi-han.js`, `lib/gioi-han-chung.js`'],
      ['vì sao lại quyết như thế', '`docs/adr/`, `docs/CHANGELOG-BAO-MAT.md`']
    ] },
    { k: 'du-an', t: 'Tự lần một đường khác: `POST /api/chat/bo-sung`, nơi người dân gửi thêm chứng cứ vào hồ sơ đã có. Làm đúng năm bước ở đầu bài: tìm hàm gọi ở `src/services`, nơi gắn `/api/chat`, rồi `grep -n "router.post(\'/bo-sung\'" server/src/routes/chat.js`. Kẻ bảng **trạm · chặn thì trả gì · ngày đã học**. So với bảng của `/api/submissions`: trạm nào giống, trạm nào không có, và vì sao một đường bổ sung vào hồ sơ có sẵn lại cần ít trạm hơn?' }
  ],
  lam: [
    { k: 'thu', id: '89t', loai: 'js',
      de: 'Viết `nhanTin(yc, m)`, một route nhận tin thu nhỏ, trả `{ trang_thai, json }`. `yc = { ip, body }`; `m` là môi trường do `taoMoiTruong` có sẵn tạo ra (`kho`, `dem`, `lanGui`, `khoaHong`, `bam`, `maHoa`, `veHopLe`, `sinhMa`). Đúng thứ tự:\n\n1. `body.maLanGui` là chuỗi khác rỗng và đã có trong `m.lanGui`: `200 { ma: <mã đã cấp>, gui_lai: true }`.\n2. `m.veHopLe(body.ve)` sai: `403 { loi: \'Cần xác minh không phải người máy.\' }`\n3. `noiDung` = `body.noiDung` đã `trim` nếu là chuỗi, không thì rỗng. Rỗng: `400 { loi: \'Thiếu nội dung.\' }`. `body.nhom` không thuộc `NHOM` (có sẵn): `400 { loi: \'Nhóm không hợp lệ.\' }`\n4. Ẩn danh (`body.anDanh === true`): nhóm khác `\'to_giac\'` → `400 { loi: \'Ẩn danh chỉ dành cho tố giác.\' }`; `noiDung` dưới 50 ký tự → `400 { loi: \'Tin ẩn danh cần ít nhất 50 ký tự.\' }`\n5. Có danh tính: `m.khoaHong` → `503 { loi: \'Tạm không nhận tin có danh tính. Việc gấp gọi 113.\' }`; `hoTen` (chuỗi, `trim`) rỗng → `400 { loi: \'Thiếu họ tên.\' }`; `sdt` (chuỗi, `trim`) không khớp `/^0\\d{9}$/` → `400 { loi: \'Số điện thoại không hợp lệ.\' }`\n6. Khoá đếm `m.bam(yc.ip)`; đã có 3 tin → `429 { loi: \'Mạng này gửi nhiều quá, chờ chút.\' }`; không thì cộng 1.\n7. Đẩy vào `m.kho`: `{ ma: m.sinhMa(), ipBam, nhom, noiDung, anDanh, hoTen, sdt, trangThai }`. Tin có danh tính: `hoTen`, `sdt` là `m.maHoa(...)` của giá trị đã `trim`, `trangThai: \'moi\'`. Tin ẩn danh: hai trường `null` (kể cả khi thân có gửi), `trangThai: \'cho_duyet\'`.\n8. Có `maLanGui` thì nhớ nó với mã vừa cấp. Trả `201 { ma }`.\n\nHàm thử `chay(ds, tuyChon)` và `tom(ds, tuyChon)` có sẵn.',
      mau: CO_SAN_89T + '\n' + ma`
        function nhanTin(yc, m) {
          const b = yc.body;
          const da = m.dem.get(yc.ip) || 0;
          if (da >= 3) return { trang_thai: 429, json: { loi: 'Mạng này gửi nhiều quá, chờ chút.' } };
          m.dem.set(yc.ip, da + 1);
          if (!m.veHopLe(b.ve)) return { trang_thai: 403, json: { loi: 'Cần xác minh không phải người máy.' } };
          if (!b.noiDung) return { trang_thai: 400, json: { loi: 'Thiếu nội dung.' } };
          const ma = m.sinhMa();
          m.kho.push({ ma, ipBam: yc.ip, nhom: b.nhom, noiDung: b.noiDung, anDanh: !!b.anDanh,
            hoTen: b.hoTen ?? null, sdt: b.sdt ?? null, trangThai: 'moi' });
          return { trang_thai: 201, json: { ma } };
        }
      `,
      giai: CO_SAN_89T + '\n' + GIAI_89T,
      giai_thich: 'Bản mẫu có đủ các mảnh nhưng sai **thứ tự** và sai **chỗ lưu**: nó đếm trước khi kiểm, nên ba yêu cầu hỏng là mạng đó hết lượt; nó lưu IP thô và lưu họ tên, số điện thoại của tin ẩn danh dạng chữ trần; nó không có trạm khoá hỏng; lần gửi lại thành đơn thứ hai. Bản giải đi đúng nếp của route thật: gửi lại → cổng vé → kiểm chữ → khoá → đếm → lưu.',
      goi_y: ['Viết các bước theo đúng số thứ tự trong đề, mỗi bước một `return` sớm.', 'Đếm **sau** mọi kiểm tra: `const khoa = m.bam(yc.ip)` rồi mới đọc, cộng `m.dem`.', 'Tin ẩn danh: không gọi `m.maHoa` gì cả. Hàm thử đếm số lần mã hoá.'],
      kiem: [
        { goi: 'chay', vao: [[yc(IP_A, CO_TEN)]], ra: { tra: [[201, { ma: 'HT-001' }]], kho: [DONG_1], dem: { [bam(IP_A)]: 1 }, soMaHoa: 2 }, bao: 'IP chỉ ở dạng băm; danh tính mã hoá.' },
        { goi: 'chay', vao: [[yc(IP_B, AN)]], ra: { tra: [[201, { ma: 'HT-001' }]], kho: [{ ma: 'HT-001', ipBam: bam(IP_B), nhom: 'to_giac', noiDung: AN.noiDung, anDanh: true, hoTen: null, sdt: null, trangThai: 'cho_duyet' }], dem: { [bam(IP_B)]: 1 }, soMaHoa: 0 }, bao: 'Tin ẩn danh không giữ họ tên, số điện thoại, kể cả khi thân có gửi.' },
        { goi: 'tom', vao: [[yc(IP_A, { ...CO_TEN, ve: 'het-han' }), yc(IP_A, { ...CO_TEN, noiDung: '   ' }), yc(IP_A, { ...CO_TEN, sdt: '938271645' }), yc(IP_A, CO_TEN), yc(IP_A, CO_TEN), yc(IP_A, CO_TEN), yc(IP_A, CO_TEN)]], ra: { ma: [403, 400, 400, 201, 201, 201, 429], dem: { [bam(IP_A)]: 3 }, soDon: 3, soMaHoa: 6 }, bao: 'Yêu cầu bị từ chối không ăn lượt.' },
        { goi: 'chay', vao: [[yc(IP_A, CO_TEN)], { khoaHong: true }], ra: { tra: [[503, LOI_KHOA]], kho: [], dem: {}, soMaHoa: 0 } },
        { goi: 'tom', vao: [[yc(IP_A, CO_TEN), yc(IP_A, AN)], { khoaHong: true }], ra: { ma: [503, 201], dem: { [bam(IP_A)]: 1 }, soDon: 1, soMaHoa: 0 }, bao: 'Khoá hỏng: tố giác ẩn danh vẫn chạy.' },
        { goi: 'chay', vao: [[yc(IP_A, { ...CO_TEN, maLanGui: 'lan-1' }), yc(IP_A, { ...CO_TEN, maLanGui: 'lan-1', ve: 'het-han' })]], ra: { tra: [[201, { ma: 'HT-001' }], [200, { ma: 'HT-001', gui_lai: true }]], kho: [DONG_1], dem: { [bam(IP_A)]: 1 }, soMaHoa: 2 }, bao: 'Gửi lại: trả đơn cũ, trước cả cổng vé.' },
        { goi: 'chay', vao: [[yc(IP_B, { ...AN, nhom: 'phan_anh' }), yc(IP_B, { ...AN, noiDung: 'Có đánh bạc ở hẻm 7.' })]], ra: { tra: [[400, { loi: 'Ẩn danh chỉ dành cho tố giác.' }], [400, { loi: 'Tin ẩn danh cần ít nhất 50 ký tự.' }]], kho: [], dem: {}, soMaHoa: 0 } },
        { goi: 'chay', vao: [[yc(IP_A, { ...CO_TEN, nhom: 'constructor' })]], ra: { tra: [[400, { loi: 'Nhóm không hợp lệ.' }]], kho: [], dem: {}, soMaHoa: 0 } },
        { goi: 'tom', vao: [[yc(IP_A, { ...CO_TEN, nhom: undefined }), yc(IP_A, { ...CO_TEN, noiDung: 12345 }), yc(IP_A, { ...CO_TEN, hoTen: '   ' }), yc(IP_A, { ...CO_TEN, ve: '', noiDung: '' })]], ra: { ma: [400, 400, 400, 403], dem: {}, soDon: 0, soMaHoa: 0 } },
        { goi: 'chay', vao: [[yc(IP_A, { ...CO_TEN, noiDung: '  Đèn hỏng ở hẻm 3.  ', hoTen: '  Trần Thị Bình  ', sdt: ' 0938271645 ' })]], ra: { tra: [[201, { ma: 'HT-001' }]], kho: [{ ...DONG_1, noiDung: 'Đèn hỏng ở hẻm 3.', hoTen: mh('Trần Thị Bình') }], dem: { [bam(IP_A)]: 1 }, soMaHoa: 2 } },
        { goi: 'tom', vao: [[yc(IP_A, CO_TEN), yc(IP_A, CO_TEN), yc(IP_A, CO_TEN), yc(IP_B, CO_TEN), yc(IP_C, CO_TEN)]], ra: { ma: [201, 201, 201, 201, 201], dem: { [bam(IP_A)]: 3, [bam(IP_B)]: 1, [bam(IP_C)]: 1 }, soDon: 5, soMaHoa: 10 } },
        { goi: 'chay', vao: [[yc(IP_A, { ...CO_TEN, hoTen: '' })], { khoaHong: true }], ra: { tra: [[503, LOI_KHOA]], kho: [], dem: {}, soMaHoa: 0 }, bao: 'Trạm khoá đứng trước các kiểm tra khác của tin có danh tính.' }
      ] },
    { k: 'thu', id: '89t2', loai: 'js',
      de: 'Đồ thị nạp mô-đun là đối tượng `{ tệp: [các tệp nó nạp] }`. Tệp không có khoá **riêng** trong đồ thị (hoặc giá trị không phải mảng) thì coi như không nạp gì. Viết:\n\n1. `cacTepNap(doThi, goc)`: mọi tệp được nạp, trực tiếp hay gián tiếp, kể cả `goc`, xếp theo `sort()` mặc định. Đồ thị có thể có vòng.\n2. `duongNap(doThi, goc, dich)`: chuỗi nạp **ngắn nhất** `[goc, …, dich]`; nhiều chuỗi cùng độ dài thì ưu tiên theo thứ tự các tệp được liệt kê. Không tới được: `null`. `goc === dich`: `[goc]`.\n3. `kiemTach(doThi, goc, tienTo)`: với mỗi tệp được nạp (theo thứ tự của `cacTepNap`) mà bắt đầu bằng một tiền tố trong mảng `tienTo`, một dòng `\'<tệp>: \' + duongNap(...).join(\' → \')`.',
      mau: ma`
        function cacTepNap(doThi, goc) {
          return [goc, ...(doThi[goc] || [])].sort();
        }
        function duongNap(doThi, goc, dich) {
          if (goc === dich) return [goc];
          return (doThi[goc] || []).includes(dich) ? [goc, dich] : null;
        }
        function kiemTach(doThi, goc, tienTo) {
          return cacTepNap(doThi, goc)
            .filter((t) => tienTo.some((p) => t.startsWith(p)))
            .map((t) => t + ': ' + duongNap(doThi, goc, t).join(' → '));
        }
      `,
      giai: GIAI_89T2,
      giai_thich: 'Bản mẫu chỉ nhìn **một tầng**, như cách liếc danh sách import ở đầu tệp khởi động: một tệp `lib/` nạp mã quản trị là nó không thấy. Nó còn đọc `doThi[goc]` thẳng, nên tệp tên `constructor` trả về hàm có sẵn của đối tượng và vòng lặp vỡ. Bản giải đi hết đồ thị bằng một tập “đã thăm” (chịu được vòng), tìm chuỗi ngắn nhất bằng hàng đợi theo bề rộng, và chỉ đọc khoá riêng bằng `Object.hasOwn`.',
      goi_y: ['`cacTepNap`: một `Set` đã thăm và một mảng chờ; lấy ra một tệp, đẩy vào các tệp nó nạp mà chưa thăm.', '`duongNap`: hàng đợi (`shift`) cộng một `Map` nhớ “tệp này được thấy từ tệp nào”; gặp đích thì lần ngược.', 'Hàm phụ `nhapCua(doThi, tep)` trả `[]` khi `!Object.hasOwn(doThi, tep)`.'],
      kiem: [
        { goi: 'cacTepNap', vao: [DT, 'may-chu-cong-khai.js'], ra: ['db.js', 'lib/bam-pin.js', 'lib/chan-spam.js', 'lib/crypto.js', 'lib/gioi-han-chung.js', 'lib/kiem-kho.js', 'lib/to-giac-mat.js', 'may-chu-cong-khai.js', 'nen-tang.js', 'routes/submissions.js', 'routes/tracking.js'] },
        { goi: 'cacTepNap', vao: [{ 'a.js': ['b.js'], 'b.js': ['c.js', 'a.js'], 'c.js': ['b.js'] }, 'a.js'], ra: ['a.js', 'b.js', 'c.js'], bao: 'Đồ thị có vòng.' },
        { goi: 'cacTepNap', vao: [{}, 'x.js'], ra: ['x.js'] },
        { goi: 'cacTepNap', vao: [{ 'a.js': ['constructor', 'toString'] }, 'a.js'], ra: ['a.js', 'constructor', 'toString'], bao: 'Tên tệp là dữ liệu: chỉ đọc khoá riêng.' },
        { goi: 'duongNap', vao: [DT, 'may-chu-can-bo.js', 'lib/crypto.js'], ra: ['may-chu-can-bo.js', 'routes/admin/index.js', 'routes/admin/ho-so.js', 'lib/crypto.js'] },
        { goi: 'duongNap', vao: [DT, 'may-chu-cong-khai.js', 'db.js'], ra: ['may-chu-cong-khai.js', 'routes/submissions.js', 'db.js'], bao: 'Chuỗi ngắn nhất.' },
        { goi: 'duongNap', vao: [{ a: ['b', 'c'], b: ['d'], c: ['d'] }, 'a', 'd'], ra: ['a', 'b', 'd'] },
        { goi: 'duongNap', vao: [DT, 'may-chu-cong-khai.js', 'routes/auth.js'], ra: null },
        { goi: 'duongNap', vao: [DT, 'db.js', 'db.js'], ra: ['db.js'] },
        { goi: 'duongNap', vao: [{ 'a.js': ['constructor'] }, 'a.js', 'hasOwnProperty'], ra: null },
        { goi: 'kiemTach', vao: [DT, 'may-chu-cong-khai.js', QUAN_TRI], ra: [] },
        { goi: 'kiemTach', vao: [DT_LOI, 'may-chu-cong-khai.js', QUAN_TRI], ra: ['routes/admin/ho-so.js: may-chu-cong-khai.js → routes/submissions.js → lib/to-giac-mat.js → routes/admin/ho-so.js'], bao: 'Một tệp lib nạp mã quản trị.' },
        { goi: 'kiemTach', vao: [DT, 'may-chu-can-bo.js', QUAN_TRI], ra: ['routes/admin/ho-so.js: may-chu-can-bo.js → routes/admin/index.js → routes/admin/ho-so.js', 'routes/admin/index.js: may-chu-can-bo.js → routes/admin/index.js', 'routes/auth.js: may-chu-can-bo.js → routes/auth.js'] },
        { goi: 'kiemTach', vao: [{ 'm.js': ['routes/administration.js'] }, 'm.js', ['routes/admin/']], ra: [] }
      ] },
    { k: 'tu-luan', id: '89v', de: 'Đơn vị muốn thêm vào form một ô “địa chỉ nơi xảy ra vụ việc” (chữ tự do). Đi theo đường của một tin, liệt kê **mọi trạm** phải sửa hoặc phải nghĩ lại, mỗi trạm một dòng nói vì sao. Có ít nhất một trạm về riêng tư của tin ẩn danh. (8–12 dòng.)',
      goi_y: '(1) Giao diện: thêm ô, kiểm độ dài ở trình duyệt chỉ để báo sớm. (2) `submitFeedback`: đưa vào thân yêu cầu; tin cũ đang nằm trong hàng chờ mất mạng không có trường này, máy chủ phải chịu được thiếu; xem trường mới có thuộc dấu vân lần gửi không, để gửi lại vẫn khớp. (3) Máy chủ: chỉ nhận chuỗi, cắt độ dài, làm sạch, quét như nội dung (lá chắn văn bản, danh sách từ cấm); sai thì bỏ trường đó chứ không từ chối cả tin, vì nó là thông tin phụ. (4) Riêng tư: địa chỉ cụ thể cộng thời điểm có thể trỏ tới chính người báo (nhiều người tả vụ việc ngay cạnh nhà mình); với tin ẩn danh phải nói rõ trên form và cân nhắc có lưu không; với tin có danh tính, cân nhắc mã hoá như họ tên. (5) Kho: tệp nâng cấp thêm cột, máy chủ chưa chạy tệp đó thì vẫn nhận tin như cách làm với toạ độ ([[73]]). (6) Câu INSERT: thêm cột và tham số đúng thứ tự, luôn có tham số ([[71]]). (7) Cán bộ: hiện ở trang chi tiết, qua lớp phạm vi; nếu xếp vào loại định danh thì đi qua bước ghi nhật ký trước khi xem ([[84]]). (8) Nhật ký máy chủ: không in giá trị trường. (9) Test: viết test đỏ trước cho các nhánh thiếu, quá dài, tin ẩn danh ([[86]]). (10) Tài liệu: cập nhật trang chính sách riêng tư.' }
  ],
  kiem: [
    { id: '89a', hoi: 'Vì sao trạm “gửi lại cùng mã lần gửi” đứng **trước** cổng vé và giới hạn?', chon: ['Vì nó chạy nhanh nhất', 'Lần gửi lại không tạo gì mới, chỉ trả lại đơn đã có: bắt nó qua cổng vé hay ăn hạn mức là làm khó người vừa bị đứt mạng giữa chừng', 'Vì cổng vé hay lỗi', 'Để tiết kiệm bộ nhớ'], dung: 1, giai: 'Vé có thể đã hết hạn trong lúc tin nằm chờ mạng. Đơn thì đã có, chỉ cần trả lại đúng mã tra cứu cũ.' },
    { id: '89b', hoi: 'Tin có danh tính tới đúng lúc khoá mã hoá hỏng. Máy chủ làm gì?', chon: ['Lưu chữ trần, sửa khoá rồi mã hoá sau', 'Cất vào một hàng chờ trên đĩa', 'Từ chối 503 trước khi lưu bất cứ thứ gì, chỉ đường sang tố giác ẩn danh hoặc 113', 'Bỏ họ tên rồi lưu như tin ẩn danh'], dung: 2, giai: '“Thà bà con phải gửi lại sau, còn hơn tên và số điện thoại người tố giác nằm dạng chữ trần.”' },
    { id: '89c', hoi: 'Vì sao lời gọi Cloudflare để xác minh thêm được làm **trước** khi giữ chỗ?', chon: ['Vì Cloudflare yêu cầu thế', 'Để kết quả chính xác hơn', 'Để không mất phí', 'Lời gọi có thể mất vài giây; làm trong lúc giữ chỗ thì mọi người cùng mạng bị báo “đang nhận một ý kiến khác” theo'], dung: 3, giai: 'Nếp chung: không giữ khoá trong lúc chờ một bên khác trả lời.' },
    { id: '89d', hoi: 'Các cửa trả 400 đều nằm trước bước giữ chỗ và đếm. Được gì?', chon: ['Tin bị từ chối không ăn hạn mức của mạng hay số điện thoại nào', 'Máy chủ dùng ít RAM hơn', 'Số điện thoại được mã hoá sớm hơn', 'Không được gì, chỉ là thói quen'], dung: 0, giai: 'Bài 89t kiểm đúng điều này: ba yêu cầu hỏng rồi ba yêu cầu đúng vẫn qua hết.' },
    { id: '89e', hoi: 'Tin tố giác cán bộ được gắn cờ “mật” lúc nào?', chon: ['Bằng một câu UPDATE ngay sau INSERT', 'Khi cán bộ mở tin lần đầu', 'Ở trình duyệt của người gửi', 'Ngay trong câu INSERT: giữa hai câu là một khoảng cán bộ thường thấy được tin, và UPDATE lỗi thì tin nằm lại luồng thường'], dung: 3, giai: 'Nếp “một câu, không hai”.' },
    { id: '89f', hoi: 'Toạ độ bà con gửi kèm bị sai dạng. Máy chủ làm gì?', chon: ['Từ chối cả tin', 'Bỏ toạ độ, vẫn nhận tin: thông tin phụ không được làm hỏng việc chính', 'Đoán toạ độ gần nhất', 'Trả về cho trình duyệt sửa'], dung: 1, giai: 'Ngược lại, thứ bảo vệ người tố giác (khoá mã hoá) hỏng thì dừng hẳn.' },
    { id: '89g', hoi: 'Vì sao PIN phòng trò chuyện chỉ được trả về đúng một lần?', chon: ['Kho chỉ giữ bản băm, nên không ai đọc lại được PIN, kể cả quản trị viên', 'Để tiết kiệm băng thông', 'Vì PIN hết hạn sau một phút', 'Vì trình duyệt không lưu được số'], dung: 0, giai: 'Mất PIN thì không vào phòng trò chuyện được nữa, nhưng vẫn tra cứu tiến độ bằng mã tra cứu.' },
    { id: '89h', hoi: 'Muốn chắc máy chủ công khai không nạp mã quản trị, cách nào đủ chắc?', chon: ['Liếc danh sách import ở đầu tệp khởi động', 'Hỏi người viết mã', 'Dò cả chuỗi nhập: một tệp lib nạp một tệp quản trị là mã quản trị đã vào máy chủ công khai', 'Đếm số dòng của tệp khởi động'], dung: 2, giai: 'Và nói rõ công cụ không thấy gì: lệnh nạp động bằng biến thì đọc chữ không bắt được.' }
  ],
  them: [
    { k: 'thu', id: '89u', loai: 'sql', cao: true,
      de: 'Bảng `ho_so(id, ma, an_danh, mat, nhan_phut, han_phut)` và `lich_su(id, ho_so_id, trang_thai, phut)`; thời gian tính bằng phút. Mỗi lần đổi trạng thái là một dòng lịch sử (`tiep_nhan`, `cho_duyet`, `dang_xu_ly`, `tra_lai`, `da_xu_ly`); một hồ sơ có thể quay lại xử lý nhiều lần.\n\nIn danh sách cho cán bộ thường, **không có tin tố giác mật** (`mat = 1`). Mỗi hồ sơ một dòng, đúng bốn cột:\n- `ma`;\n- `so_buoc`: số dòng lịch sử của hồ sơ (không có dòng nào thì `0`);\n- `cho_phut`: phút từ `nhan_phut` tới lần **đầu tiên** `dang_xu_ly`; chưa từng xử lý thì `NULL`;\n- `tre`: `0` nếu có một dòng `da_xu_ly` với `phut <= han_phut`, không thì `1`.\n\nXếp theo `tre` giảm dần, rồi `ma`.',
      nap: NAP_89U,
      mau: ma`
        SELECT h.ma,
               COUNT(*) AS so_buoc,
               MAX(CASE WHEN l.trang_thai = 'dang_xu_ly' THEN l.phut END) - h.nhan_phut AS cho_phut,
               CASE WHEN MAX(CASE WHEN l.trang_thai = 'da_xu_ly' THEN l.phut END) > h.han_phut THEN 1 ELSE 0 END AS tre
        FROM ho_so h
        JOIN lich_su l ON l.ho_so_id = h.id
        GROUP BY h.id
        ORDER BY tre DESC, h.ma;
      `,
      giai: ma`
        SELECT h.ma,
               (SELECT COUNT(*) FROM lich_su l WHERE l.ho_so_id = h.id) AS so_buoc,
               (SELECT MIN(l.phut) FROM lich_su l
                 WHERE l.ho_so_id = h.id AND l.trang_thai = 'dang_xu_ly') - h.nhan_phut AS cho_phut,
               CASE WHEN EXISTS (SELECT 1 FROM lich_su l
                                  WHERE l.ho_so_id = h.id AND l.trang_thai = 'da_xu_ly'
                                    AND l.phut <= h.han_phut)
                    THEN 0 ELSE 1 END AS tre
        FROM ho_so h
        WHERE h.mat = 0
        ORDER BY tre DESC, h.ma;
      `,
      giai_thich: 'Bản mẫu sai bốn chỗ, mỗi chỗ một hồ sơ trong dữ liệu bắt được: `JOIN` thường làm mất HT-006 (chưa có dòng lịch sử nào); thiếu `WHERE mat = 0` nên tin tố giác mật HT-005 hiện trong danh sách cán bộ thường ([[84]]); `MAX` lấy lần xử lý **cuối** chứ không phải lần đầu (HT-002 được tính 900 phút thay vì 600); và “trễ” chỉ xét lần xong cuối cùng, nên HT-003 chưa xong lại thành đúng hạn, HT-007 xong đúng hạn rồi mở lại thành trễ. Bản giải hỏi từng câu bằng truy vấn con gắn với hồ sơ, nên mỗi câu hỏi có đúng một nghĩa.',
      goi_y: ['Mỗi cột là một câu hỏi riêng về lịch sử của **một** hồ sơ: dùng truy vấn con `(SELECT … FROM lich_su l WHERE l.ho_so_id = h.id …)`.', '`NULL - 30` vẫn là `NULL`: hồ sơ chưa xử lý tự ra `cho_phut` rỗng.', '`CASE WHEN EXISTS (…) THEN 0 ELSE 1 END` cho cột `tre`.'],
      kiem: [
        { cot: ['ma', 'so_buoc', 'cho_phut', 'tre'] },
        { ra: [['HT-002', 5, 600, 1], ['HT-003', 1, null, 1], ['HT-006', 0, null, 1], ['HT-001', 3, 30, 0], ['HT-004', 4, 260, 0], ['HT-007', 5, 50, 0]] }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'Express: định tuyến (routing)', url: 'https://expressjs.com/en/guide/routing.html', loai: 'doc' },
      { ten: 'Express: dùng middleware và thứ tự của chúng', url: 'https://expressjs.com/en/guide/using-middleware.html', loai: 'doc' },
      { ten: 'Node.js: ES modules (import, import động)', url: 'https://nodejs.org/api/esm.html', loai: 'doc' },
      { ten: 'Wikipedia: tìm kiếm theo chiều rộng (BFS)', url: 'https://en.wikipedia.org/wiki/Breadth-first_search', loai: 'doc' },
      { ten: 'SQLite: câu SELECT và truy vấn con', url: 'https://www.sqlite.org/lang_select.html', loai: 'doc' },
      { ten: 'YouTube: cách đọc một dự án lớn (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=how+to+read+a+large+codebase', loai: 'video' }
    ] }
  ]
};
