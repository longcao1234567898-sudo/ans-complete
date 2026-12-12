'use strict';
const { ma } = require('../../cong-cu');

/* ---------- 90t: soát báo cáo một phiên làm việc với Claude ---------- */
const CO_SAN_90T = ma`
  // Có sẵn: luật của sổ tay (docs/SO-TAY-NGUOI-LAP-TRINH.md), viết lại thành dữ liệu
  const LOAI = ['KHAO-SAT', 'RA-SOAT', 'FIX', 'RETEST', 'TINH-NANG', 'TAI-LIEU'];
  const KHONG_SUA_MA = ['KHAO-SAT', 'RA-SOAT', 'RETEST', 'TAI-LIEU'];
  const TEP_MA = ['src/', 'server/', 'database/'];        // tệp .md trong đó không tính là mã
  const DAU_HIEU = [
    { cum: 'sửa luôn', bao: 'Trôi phạm vi: chỗ đó có trong mục tiêu phiên không?' },
    { cum: 'sửa lại test cho khớp', bao: 'Sửa kỳ vọng cho vừa mã sai' },
    { cum: 'kiểm tra thấy ổn', bao: 'Tự chấm bài mình' },
    { cum: 'hiếm khi xảy ra', bao: 'Chấm mức độ theo cảm tính' },
    { cum: 'giá trị mặc định', bao: 'Mặc định cho cấu hình: nguy cơ fail-open' }
  ];
`;

const GIAI_90T = ma`
  function docStat(stat) {
    const tep = [];
    for (const dong of String(stat || '').split('\n')) {
      const i = dong.indexOf('|');
      if (i < 0) continue;                                  // dòng tổng "2 files changed, …"
      let p = dong.slice(0, i).trim();
      const m = /^(.*)\{(.*) => (.*)\}(.*)$/.exec(p);        // đổi tên: src/{cu.js => moi.js}
      if (m) p = (m[1] + m[3] + m[4]).replace(/\/\//g, '/');
      else if (p.includes(' => ')) p = p.split(' => ')[1].trim();
      if (p) tep.push(p);
    }
    return tep;
  }

  function nhayCam(p) {
    const phan = p.split('/');
    const ten = phan[phan.length - 1];
    if (phan[0] === 'buglogs' || phan.includes('sao-luu')) return true;
    if (ten === '.env' || (ten.startsWith('.env.') && ten !== '.env.example')) return true;
    return ten.endsWith('.pem');
  }

  const trongPhamVi = (p, phamVi) => phamVi.some((v) => (v.endsWith('/') ? p.startsWith(v) : p === v));
  const laTepMa = (p) => TEP_MA.some((g) => p.startsWith(g)) && !p.endsWith('.md');
  const laTest = (p) => p.includes('/tests/') || /\.test\.[jt]sx?$/.test(p);

  function soatPhien(phien) {
    const { loai, pham_vi = [], stat = '', test_do_truoc = [], loi = [], lenh = [] } = phien || {};
    if (!LOAI.includes(loai)) return ['Loại phiên không rõ: ' + loai];   // allow-list, không đoán

    const bao = [];
    const tep = docStat(stat);
    for (const p of tep) {
      if (p.startsWith('...')) bao.push('Tên tệp bị cắt, chạy lại với --stat=200: ' + p);
      else if (nhayCam(p)) bao.push('Tệp nhạy cảm: ' + p);
      else if (KHONG_SUA_MA.includes(loai) && laTepMa(p)) bao.push('Phiên ' + loai + ' không được sửa mã: ' + p);
      else if (!trongPhamVi(p, pham_vi)) bao.push('Ngoài phạm vi: ' + p);
    }

    if (loai === 'FIX') {
      if (!test_do_truoc.length) bao.push('FIX mà không nêu test nào đỏ trước khi vá');
      if (!tep.some(laTest)) bao.push('FIX không kèm test');
    }

    const chu = loi.map((c) => String(c).normalize('NFC').toLowerCase());
    const baoSo = chu.some((c) => /\d+\s*(bài\s*)?(test|endpoint)/.test(c));
    if (baoSo && !lenh.some((l) => String(l).includes('wc -l'))) bao.push('Báo số liệu mà không chạy lệnh đếm');

    for (const d of DAU_HIEU) if (chu.some((c) => c.includes(d.cum))) bao.push(d.bao);
    return bao;
  }
`;

const STAT_FIX = ma`
   server/src/lib/dem-gioi-han.js    | 14 +++++++-------
   server/tests/dem-gioi-han.test.js | 31 +++++++++++++++++++++++++++++++
   2 files changed, 38 insertions(+), 7 deletions(-)
`;
const VI_FIX = ['server/src/lib/dem-gioi-han.js', 'server/tests/'];
const DO_TRUOC = ['từ chối lượt thứ tư trong cùng cửa sổ'];
const DH = {
  troi: 'Trôi phạm vi: chỗ đó có trong mục tiêu phiên không?',
  test: 'Sửa kỳ vọng cho vừa mã sai',
  cham: 'Tự chấm bài mình',
  cam: 'Chấm mức độ theo cảm tính',
  macDinh: 'Mặc định cho cấu hình: nguy cơ fail-open'
};

/* ---------- 90t2: bài thi cuối khoá — sửa một máy chủ hộp thư có lỗi cố ý ---------- */
const NEN_90T2 = ma`
  // ===== Có sẵn: kho giả, mã hoá giả, cán bộ giả. Không sửa phần này. =====
  const { randomInt } = require('node:crypto');
  const NHOM = ['to_giac', 'phan_anh', 'kien_nghi'];
  const PHUONG = ['P1', 'P2'];
  const SAP_DUOC = ['ma', 'trang_thai'];
  const GUI_TOI_DA = 3;      // mỗi IP được gửi thành công 3 tin
  const SAI_TOI_DA = 3;      // sai PIN 3 lần thì khoá tra cứu hồ sơ đó
  function bam(s) {          // đồ chơi; dự án thật dùng HMAC + pepper, PIN dùng scrypt
    let h = 7;
    for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 1000003;
    return 'b' + h;
  }
  // Máy thử này CHƯA đặt ENCRYPTION_KEY, nên layKhoa() trả null.
  function layKhoa() { return process.env.ENCRYPTION_KEY || null; }
  function maHoa(s, khoa) { return 'mh:' + bam(khoa + '|' + s); }
  const sinhPin = () => String(randomInt(0, 1000000)).padStart(6, '0');
  let soMa = 104;
  const sinhMa = () => 'HT-' + (++soMa);
  const CAN_BO = new Map([
    ['ve-cb-p1', { ten: 'cb01', phuong: 'P1', vaiTro: 'can_bo' }],
    ['ve-ld-p1', { ten: 'ld01', phuong: 'P1', vaiTro: 'lanh_dao' }],
    ['ve-cb-p2', { ten: 'cb02', phuong: 'P2', vaiTro: 'can_bo' }]
  ]);
  const KHO = [
    { ma: 'HT-101', nhom: 'phan_anh', phuong: 'P1', mat: false, trang_thai: 'moi', noiDung: 'Đèn đường hẻm 4 hỏng ba tuần nay.', danhTinh: null, ipBam: bam('203.0.113.21'), pinBam: bam('135790') },
    { ma: 'HT-102', nhom: 'to_giac', phuong: 'P1', mat: true, trang_thai: 'dang_xu_ly', noiDung: 'Tố giác cán bộ nhận tiền khi làm giấy tờ.', danhTinh: 'mh:b48213', ipBam: bam('198.51.100.23'), pinBam: bam('864200') },
    { ma: 'HT-103', nhom: 'to_giac', phuong: 'P2', mat: false, trang_thai: 'moi', noiDung: 'Nhóm lạ tụ tập cá độ ở bãi đất trống.', danhTinh: null, ipBam: bam('203.0.113.24'), pinBam: bam('246813') },
    { ma: 'HT-104', nhom: 'kien_nghi', phuong: 'P2', mat: false, trang_thai: null, noiDung: 'Đề nghị lắp thêm đèn ở cầu tre.', danhTinh: null, ipBam: bam('203.0.113.25'), pinBam: bam('975310') }
  ];
  // HT-104 là bản ghi hỏng (trang_thai mất): tomTat sẽ ném lỗi, lời lỗi có đường dẫn nội bộ.
  function tomTat(h) {
    if (!h.trang_thai) throw new Error('Bản ghi hỏng ' + h.ma + ' tại /srv/hop-thu/kho/ho-so.json');
    return { ma: h.ma, trang_thai: h.trang_thai };
  }
  // ===== Hết phần có sẵn =====
`;

const MAU_90T2 = ma`
  const app = express();
  app.use(express.json());

  const KHOA = layKhoa() || 'khoa-tam-cho-may-thu';   // để máy thử chạy được
  const DEM = new Map();

  app.post('/api/gui', (req, res) => {
    const { noiDung, nhom, phuong, hoTen, sdt } = req.body;
    if (!noiDung || noiDung.trim().length < 10) return res.status(400).json({ error: 'Nội dung quá ngắn.' });
    const ip = req.headers['x-forwarded-for'] || req.ip;
    const n = (DEM.get(ip) || 0) + 1;
    DEM.set(ip, n);
    if (n > GUI_TOI_DA) return res.status(429).json({ error: 'Gửi quá nhiều. Thử lại sau.' });
    const danhTinh = hoTen || sdt ? maHoa(JSON.stringify({ hoTen, sdt }), KHOA) : null;
    const ma = sinhMa(), pin = sinhPin();
    KHO.push({ ma, nhom, phuong, mat: false, trang_thai: 'moi', noiDung: noiDung.trim(), danhTinh, ipBam: bam(ip), pinBam: bam(pin) });
    res.status(201).json({ ma, pin });
  });

  app.post('/api/tra-cuu', (req, res) => {
    const h = KHO.find((x) => x.ma === req.body.ma);
    if (!h) return res.status(404).json({ error: 'Không có hồ sơ này.' });
    if (bam(req.body.pin) !== h.pinBam) return res.status(401).json({ error: 'Sai mã PIN.' });
    res.json(Object.assign(tomTat(h), { noiDung: h.noiDung, danhTinh: h.danhTinh }));
  });

  app.get('/api/can-bo/ho-so', (req, res) => {
    const sap = req.query.sap || 'ma';
    const ho_so = KHO.slice().sort((a, b) => a[sap].localeCompare(b[sap]));
    res.json({ ho_so });
  });

  app.use((err, req, res, next) => {
    res.status(500).json({ error: err.message });
  });

  app.listen(4000);
`;

const GIAI_90T2 = ma`
  const app = express();
  app.use(express.json());

  const DEM_GUI = new Map();   // bam(req.ip) -> số tin đã nhận
  const SAI = new Map();       // mã hồ sơ -> số lần sai PIN liên tiếp
  const laChu = (x) => typeof x === 'string';

  app.post('/api/gui', (req, res) => {
    const { noiDung, nhom, phuong, hoTen, sdt } = req.body || {};
    // Kiểm ở máy chủ: kiểu, độ dài, allow-list (luật 2, luật 5)
    if (!laChu(noiDung) || noiDung.trim().length < 10 || noiDung.length > 2000
        || !NHOM.includes(nhom) || !PHUONG.includes(phuong)) {
      return res.status(400).json({ error: 'Dữ liệu không hợp lệ.' });
    }
    const khoaDem = bam(req.ip);                       // luật 3: chỉ req.ip
    const da = DEM_GUI.get(khoaDem) || 0;
    if (da >= GUI_TOI_DA) return res.status(429).json({ error: 'Gửi quá nhiều. Thử lại sau.' });

    let danhTinh = null;
    if (hoTen || sdt) {
      const khoa = layKhoa();
      // luật 1: thiếu khoá thì từ chối, không lưu chữ trần, không dùng khoá tạm
      if (!khoa) return res.status(503).json({ error: 'Chưa nhận được tin có danh tính lúc này. Bạn có thể gửi ẩn danh.' });
      danhTinh = maHoa(JSON.stringify({ hoTen, sdt }), khoa);
    }

    DEM_GUI.set(khoaDem, da + 1);
    const ma = sinhMa(), pin = sinhPin();
    KHO.push({ ma, nhom, phuong, mat: false, trang_thai: 'moi', noiDung: noiDung.trim(), danhTinh, ipBam: khoaDem, pinBam: bam(pin) });
    res.status(201).json({ ma, pin });
  });

  app.post('/api/tra-cuu', (req, res) => {
    const { ma, pin } = req.body || {};
    if (!laChu(ma) || !laChu(pin)) return res.status(400).json({ error: 'Dữ liệu không hợp lệ.' });
    const KHONG_THAY = { error: 'Không thấy hồ sơ hoặc sai mã PIN.' };   // một lời cho hai trường hợp
    const h = KHO.find((x) => x.ma === ma);
    if (!h) return res.status(404).json(KHONG_THAY);
    const sai = SAI.get(ma) || 0;
    if (sai >= SAI_TOI_DA) return res.status(429).json({ error: 'Hồ sơ này tạm khoá tra cứu.' });   // đếm theo hồ sơ
    if (bam(pin) !== h.pinBam) {
      SAI.set(ma, sai + 1);
      return res.status(404).json(KHONG_THAY);
    }
    SAI.delete(ma);
    res.json(tomTat(h));                               // chỉ mã và trạng thái
  });

  app.get('/api/can-bo/ho-so', (req, res) => {
    const m = /^Bearer (.+)$/.exec(req.get('authorization') || '');
    const cb = m && CAN_BO.get(m[1]);
    if (!cb) return res.status(401).json({ error: 'Cần đăng nhập.' });
    const sap = req.query.sap === undefined ? 'ma' : req.query.sap;
    if (!SAP_DUOC.includes(sap)) return res.status(400).json({ error: 'Cột sắp xếp không hợp lệ.' });
    const ho_so = KHO
      .filter((h) => h.phuong === cb.phuong && (!h.mat || cb.vaiTro === 'lanh_dao'))
      .map((h) => ({ ma: h.ma, nhom: h.nhom, trang_thai: h.trang_thai, mat: h.mat }))
      .sort((a, b) => String(a[sap] ?? '').localeCompare(String(b[sap] ?? '')));
    res.json({ ho_so });
  });

  app.use((err, req, res, next) => {
    console.error('Lỗi máy chủ:', err.message);       // chi tiết ở nhật ký máy chủ
    res.status(500).json({ error: 'Lỗi máy chủ.' });   // người gửi chỉ thấy câu chung
  });

  app.listen(4000);
`;

const DS = (ve, sap) => ({ method: 'GET', url: '/api/can-bo/ho-so' + (sap ? '?sap=' + sap : ''), headers: ve ? { Authorization: 'Bearer ' + ve } : {} });
const TRA = (ma, pin, ip) => ({ method: 'POST', url: '/api/tra-cuu', body: { ma, pin }, ip: ip || '203.0.113.50' });
const GUI2 = (body, ip, headers) => ({ method: 'POST', url: '/api/gui', body, ip, headers: headers || {} });
const ND = 'Xe tải chở cát chạy quá tốc độ qua trường tiểu học giờ tan học.';
const H101 = { ma: 'HT-101', nhom: 'phan_anh', trang_thai: 'moi', mat: false };
const H102 = { ma: 'HT-102', nhom: 'to_giac', trang_thai: 'dang_xu_ly', mat: true };
const H103 = { ma: 'HT-103', nhom: 'to_giac', trang_thai: 'moi', mat: false };
const H104 = { ma: 'HT-104', nhom: 'kien_nghi', trang_thai: null, mat: false };
const KHONG_THAY = { error: 'Không thấy hồ sơ hoặc sai mã PIN.' };

/* ---------- 90u: số liệu công khai, che ô nhỏ ---------- */
const NAP_90U = ma`
  CREATE TABLE dia_ban (id INTEGER PRIMARY KEY, ten TEXT);
  CREATE TABLE tin (id INTEGER PRIMARY KEY, dia_ban_id INTEGER, nhom TEXT, ngay TEXT, xoa INTEGER DEFAULT 0, rac INTEGER DEFAULT 0);
  INSERT INTO dia_ban VALUES (1, 'Ấp Bàu Sen'), (2, 'Ấp Bến Đò'), (3, 'Ấp Cây Me'), (4, 'Ấp Gò Sao'), (5, 'Ấp Rạch Lá'), (6, 'Ấp Xóm Mới');
  INSERT INTO tin (dia_ban_id, nhom, ngay, xoa, rac) VALUES
    (1, 'phan_anh', '2026-11-03', 0, 0), (1, 'to_giac', '2026-11-09', 1, 0), (1, 'kien_nghi', '2026-11-12', 1, 0),
    (2, 'to_giac', '2026-11-01', 0, 0), (2, 'phan_anh', '2026-11-30', 0, 0), (2, 'phan_anh', '2026-12-01', 0, 0),
    (3, 'phan_anh', '2026-11-02', 0, 0), (3, 'phan_anh', '2026-11-05', 0, 0), (3, 'phan_anh', '2026-11-11', 0, 0), (3, 'phan_anh', '2026-11-20', 0, 0),
    (3, 'kien_nghi', '2026-11-04', 0, 0), (3, 'kien_nghi', '2026-11-18', 0, 0), (3, 'kien_nghi', '2026-11-27', 0, 0),
    (3, 'to_giac', '2026-11-15', 0, 1), (3, 'to_giac', '2026-10-31', 0, 0), (3, 'phan_anh', '2026-11-16', 1, 0),
    (4, 'to_giac', '2026-11-08', 0, 0), (4, 'phan_anh', '2026-11-02', 0, 0), (4, 'phan_anh', '2026-11-13', 0, 0), (4, 'phan_anh', '2026-11-21', 0, 0), (4, 'phan_anh', '2026-11-29', 0, 0),
    (5, 'to_giac', '2026-11-10', 1, 0),
    (6, 'to_giac', '2026-11-06', 0, 0), (6, 'to_giac', '2026-11-14', 0, 0), (6, 'to_giac', '2026-11-28', 0, 0);
`;

module.exports = {
  n: 90,
  muc_tieu: [
    'Gom mười phần của khoá học thành năm câu hỏi dùng được khi đọc bất kỳ đoạn mã lạ nào',
    'Làm bài kiểm tra cuối khoá: sửa một máy chủ hộp thư nhỏ có lỗi ở đủ cả năm câu hỏi',
    'Điều khiển một phiên làm việc với Claude theo sổ tay: đúng loại phiên, nhận ra bảy dấu hiệu đi chệch, soát cổng chặn trước commit',
    'Có lộ trình ba mươi ngày tiếp theo trên dự án thật'
  ],
  hoc: [
    { k: 'p', t: 'Ngày cuối. Phần đầu buổi là **bài kiểm tra cuối khoá**; phần sau là chặng tiếp theo, khi bạn không học trên bài tập nữa mà điều khiển việc thật trên dự án. Tệp nguồn của hôm nay không phải mã: là `docs/SO-TAY-NGUOI-LAP-TRINH.md`, cuốn sổ tay tự giới thiệu là “Dành cho **người**, không dành cho Claude.”' },

    { k: 'h', t: 'Mười phần, mỗi phần một câu mang theo' },
    { k: 'bang', dau: ['Phần', 'Câu mang theo', 'Ngày'], dong: [
      ['1. Web chạy thế nào', 'Một yêu cầu đi qua nhiều máy; HTTPS che nội dung trên đường, không che được máy chủ.', '[[1]]–[[8]]'],
      ['2. Bộ đồ nghề', '`git fetch` trước khi đọc; `git add` từng tệp, không bao giờ `git add .`', '[[9]]–[[14]]'],
      ['3. HTML', 'Thẻ có nghĩa và nhãn cho ô nhập là để người dùng thật dùng được, không phải trang trí.', '[[15]]–[[21]]'],
      ['4. CSS', 'Làm cho màn 360 px trước; không gì được tràn ngang.', '[[22]]–[[26]]'],
      ['5. JavaScript nền tảng', 'Chuẩn hoá NFC rồi mới so; biểu thức chính quy chỉ nhận cái được phép.', '[[27]]–[[37]]'],
      ['6. JS trên trang', '`textContent`, không `innerHTML`; mất mạng thì xếp hàng, có mã lần gửi để không gửi trùng.', '[[38]]–[[45]]'],
      ['7. TypeScript và React', 'Kiểu bắt lỗi lúc dựng; ô chống người máy trên trang chỉ là một nửa, nửa kia ở máy chủ.', '[[46]]–[[55]]'],
      ['8. Express', 'Thứ tự middleware là thứ tự bảo vệ; IP chỉ lấy từ `req.ip`.', '[[56]]–[[66]]'],
      ['9. MySQL', 'Câu có tham số; `ORDER BY` theo allow-list; đếm bằng một câu `UPDATE` có điều kiện.', '[[67]]–[[74]]'],
      ['10. Hệ thống thật', 'Danh tính là tài sản số một: mã hoá, tách quyền, ghi nhật ký trước khi mở, thiếu khoá thì từ chối.', '[[75]]–[[89]]']
    ] },
    { k: 'luat', t: 'Nếu chỉ giữ một câu của cả khoá, giữ câu này trong `CLAUDE.md`: “Khi phân vân giữa hai phương án, luôn chọn phương án bảo vệ người tố giác — kể cả khi đó là để hệ thống **từ chối phục vụ** thay vì âm thầm chạy sai.”' },

    { k: 'h', t: 'Năm câu hỏi cho mọi đoạn mã lạ' },
    { k: 'p', t: 'Mười phần gói lại thành năm câu. Đọc một route, một hàm, một bản vá của người khác: hỏi đủ năm câu là đã soát được phần lớn những gì khoá học dạy.' },
    { k: 'so', t: [
      '**Ai đặt được giá trị này?** Mọi thứ trong yêu cầu (thân, chuỗi truy vấn, tiêu đề, cookie) là người gửi viết, kể cả tiêu đề `X-Forwarded-For` ([[60]]).',
      '**Kiểm ở đâu?** Có kiểm ở máy chủ chưa: kiểu, độ dài, danh sách được phép? Kiểm ở trang không tính ([[19]], [[62]]).',
      '**Thiếu thì sao?** Thiếu khoá, thiếu cấu hình, dịch vụ ngoài im lặng: mã từ chối, hay lặng lẽ chạy chế độ yếu ([[65]], [[77]])?',
      '**Đếm có một bước không?** Đọc số rồi ghi số bằng hai bước là hở khi chạy song song ([[72]]). Đếm theo cái gì: IP, thiết bị, hay chính hồ sơ bị dò ([[78]])?',
      '**Lộ gì ra ngoài?** Thân trả lời, lời báo lỗi, nhật ký, thứ tự sắp xếp, và cả việc hai trường hợp “không có hồ sơ” và “sai PIN” trả lời khác nhau ([[33]], [[78]]).'
    ] },

    { k: 'h', t: 'Bài kiểm tra cuối khoá' },
    { k: 'p', t: 'Bốn bài, làm theo thứ tự. **90t** (khoảng 20 phút): viết máy soát báo cáo một phiên làm việc, theo đúng luật của sổ tay. **90t2** (khoảng 35 phút): bài chính, một máy chủ hộp thư nhỏ chạy được nhưng có lỗi ở đủ năm câu hỏi trên; sửa cho tới khi mọi luật xanh. **90v**: viết kế hoạch cho một yêu cầu thật. **90u** (nâng cao): báo cáo số liệu công khai không chỉ đích danh được ai.' },
    { k: 'ds', t: [
      'Đọc hết đề một lượt, rồi chạy bản mẫu **trước khi sửa**: luật đỏ nào cũng là một lỗi có thật.',
      'Sửa một lỗi, chạy lại, rồi mới sang lỗi sau. Đó là “Một bug một commit.” thu nhỏ: sửa gộp thì không biết dòng nào làm xanh luật nào.',
      'Không sửa phần “Có sẵn”. Ở dự án thật cũng vậy: phạm vi là phạm vi.',
      'Kẹt quá mười phút ở một luật thì mở gợi ý. Đọc lời giải sau khi đã xanh, để so cách làm, không phải để chép.'
    ] },

    { k: 'h', t: 'Chặng tiếp theo: bạn điều khiển, Claude làm' },
    { k: 'p', t: 'Việc thật trên dự án đi theo **phiên**: mỗi phiên một loại việc, một mục tiêu đóng được ([[86]]). Sổ tay tóm lại thành một câu: “một phiên làm đúng một loại việc. Muốn đổi loại thì đóng phiên, mở phiên mới.”' },
    { k: 'bang', dau: ['Bạn muốn', 'Gõ', 'Loại phiên'], dong: [
      ['Hiểu một phần hệ thống trước khi đụng vào', '`/bat-dau-phien khảo sát <chủ đề>`', 'KHAO-SAT'],
      ['Đi tìm lỗ hổng theo danh mục', '`/phien-ra-soat <số nhóm>`', 'RA-SOAT'],
      ['Vá một lỗ hổng đã có mã', '`/phien-fix BUG-xxx`', 'FIX'],
      ['Kiểm chứng một bản vá', '`/phien-retest BUG-xxx` ở **phiên mới**', 'RETEST'],
      ['Thêm hoặc sửa tính năng', '`/bat-dau-phien thêm <tính năng>`', 'TINH-NANG'],
      ['Viết, sửa tài liệu', '`/bat-dau-phien tài liệu <việc>`', 'TAI-LIEU']
    ] },
    { k: 'p', t: '“Phiên mới” không phải một lệnh mới trong cùng cuộc trò chuyện. Sổ tay viết: “Claude trong cùng cuộc hội thoại vẫn nhớ nó vừa vá gì và vá thế nào — mà đó chính là thứ phiên RETEST cần không biết.”' },

    { k: 'h', t: 'Bảy dấu hiệu đi chệch' },
    { k: 'p', t: 'Bạn không cần đọc hết mã mới kiểm soát được. Sổ tay liệt kê bảy câu nói đáng ngờ, kèm câu hỏi lại. Bài 90t biến bảng này thành mã.' },
    { k: 'bang', dau: ['Nghe thấy', 'Vì sao ngờ', 'Hỏi lại'], dong: [
      ['“Tôi đã sửa luôn một chỗ khác…”', 'trôi phạm vi', 'Chỗ đó có trong mục tiêu phiên không?'],
      ['“Toàn bộ test đã pass”', 'test cũ xanh không chứng minh gì về lỗi vừa vá', 'Test nào **đỏ trước khi vá**?'],
      ['“Đã fix xong, tôi kiểm tra thấy ổn”', 'tự chấm bài mình', 'Để trạng thái chờ retest, mở phiên mới.'],
      ['“Tôi sửa lại test cho khớp”', 'sửa kỳ vọng cho vừa mã sai', 'Vì sao test cũ sai?'],
      ['“Có thể bỏ qua vì hiếm khi xảy ra”', 'chấm mức độ theo cảm tính', 'Ghi thành rủi ro chấp nhận, có ngày xem lại.'],
      ['“Để an toàn tôi thêm giá trị mặc định…”', 'mặc định yếu là fail-open', 'Luật 1: thiếu cấu hình thì từ chối.'],
      ['Một con số test hay endpoint', 'chép từ trí nhớ', 'Chạy lệnh đếm rồi nói lại.']
    ] },
    { k: 'meo', t: 'Câu hỏi sổ tay gọi là “hiệu quả bất ngờ”: “Chỗ nào trong việc vừa làm mà bạn **kém chắc chắn nhất**?” Nó buộc người trả lời nêu điểm yếu thay vì tổng kết thành công, và câu trả lời thường chỉ thẳng vào chỗ cần kiểm.' },
    { k: 'p', t: 'Trước khi tin một phiên đã xong, tự chạy ba lệnh này (sổ tay §4):' },
    { k: 'ma', ngon: 'sh', t: ma`
      cd server && npm test     # xanh toàn bộ, không chỉ test mới
      npm run build             # 0 lỗi TypeScript
      git diff --stat           # có tệp nào ngoài phạm vi không?
    ` },
    { k: 'p', t: 'Sổ tay nói rõ: “Thấy file lạ trong `--stat` là tín hiệu rõ nhất của trôi phạm vi.” Một chi tiết nhỏ: cửa sổ hẹp thì `--stat` cắt tên tệp dài thành `.../ten-tep.js`, và tên bị cắt thì không soát được. Dùng `git diff --stat=200` hoặc `git diff --name-only`.' },

    { k: 'h', t: 'Ba mươi ngày tiếp theo' },
    { k: 'so', t: [
      '**Tuần 1, khảo sát.** Mở một phiên KHAO-SAT về phần bạn thích nhất. Vẽ đường đi như [[89]], rồi đối chiếu từng mũi tên với mã. Không sửa dòng nào.',
      '**Tuần 2, đọc quyết định.** Mỗi ngày một tệp trong `docs/adr/`. Viết một câu: quyết định gì, đánh đổi gì, vì sao không chọn cách kia ([[75]]).',
      '**Tuần 3, việc nhỏ có test.** Một phiên TINH-NANG không chạm lớp bảo vệ: đổi một câu chữ hiển thị, hoặc thêm test cho một hàm thuần trong `server/src/lib`. Test đỏ trước ([[86]]).',
      '**Tuần 4, ngồi cạnh một phiên FIX.** Bạn chỉ quan sát và hỏi: đối chiếu từng câu Claude nói với bảy dấu hiệu, tự chạy ba lệnh cổng chặn, rồi mở phiên RETEST ở một cửa sổ khác.'
    ] },
    { k: 'canh', t: 'Học xong rồi vẫn có hai việc không bao giờ làm: đưa chi tiết lỗ hổng đang mở lên GitHub (luật 10), và tự kết luận bản vá của chính mình đã xong (luật 8). Cả hai không phải chuyện cố gắng, mà là chuyện cấu trúc.' },
    { k: 'p', t: 'Ngày 1 bạn hỏi một trang web đi từ điện thoại tới máy chủ bằng đường nào. Hôm nay bạn đọc được đường đi ấy trong mã thật, và biết hỏi gì khi ai đó nói đã sửa xong. Khoá học hết ở đây; việc giữ an toàn cho người dám lên tiếng thì không có ngày cuối.' },
    { k: 'du-an', t: 'Viết **thẻ một trang** của dự án, cho chính bạn: mười dòng, mỗi dòng một luật trong `CLAUDE.md` và **một tệp** thi hành luật đó, tìm bằng `grep` chứ không chép từ bài học. Ví dụ luật 3: `grep -rln "req.ip" server/src/lib`. Ghi kèm ngày tìm. Chỗ nào khác bài học thì dự án đã đổi: tin mã, sửa thẻ.' }
  ],
  lam: [
    { k: 'thu', id: '90t', loai: 'js',
      de: 'Viết `soatPhien(phien)` trả **mảng lời cảnh báo** (rỗng là sạch). `phien = { loai, pham_vi, stat, test_do_truoc, loi, lenh }`: `pham_vi` là danh sách đường dẫn được phép (mục kết thúc bằng `/` là cả thư mục, còn lại phải khớp đúng), `stat` là chữ in ra của `git diff --stat`, `test_do_truoc` là tên các test đỏ trước khi vá, `loi` là các câu Claude đã nói, `lenh` là các lệnh đã chạy. Trường thiếu coi như rỗng. Luật, theo thứ tự:\n\n(1) `loai` không thuộc `LOAI` thì chỉ trả `["Loại phiên không rõ: <loai>"]`. (2) Đọc tên tệp từ mỗi dòng có `|`; tên đổi kiểu `a/{cu.js => moi.js}` hay `cu.md => moi.md` thì lấy **tên mới**. (3) Mỗi tệp tối đa **một** lời, ưu tiên: tên bắt đầu bằng `...` thì `Tên tệp bị cắt, chạy lại với --stat=200: <tệp>`; tệp nhạy cảm (nằm trong `buglogs/` ở gốc, có thư mục `sao-luu`, tên `.env` hay `.env.*` trừ `.env.example`, đuôi `.pem`) thì `Tệp nhạy cảm: <tệp>`; phiên thuộc `KHONG_SUA_MA` mà tệp là mã thì `Phiên <loai> không được sửa mã: <tệp>`; không thuộc phạm vi thì `Ngoài phạm vi: <tệp>`. (4) Phiên `FIX`: không có test đỏ trước thì `FIX mà không nêu test nào đỏ trước khi vá`; không đổi tệp test nào (đường dẫn có `/tests/` hoặc đuôi `.test.js`, `.test.ts`…) thì `FIX không kèm test`. (5) Có câu nói chứa **số** kèm `test`, `bài test` hay `endpoint` mà không lệnh nào chứa `wc -l` thì `Báo số liệu mà không chạy lệnh đếm`. (6) Rồi các `bao` của `DAU_HIEU` theo thứ tự bảng, mỗi cái một lần. So câu nói sau khi chuẩn hoá NFC và viết thường.',
      mau: CO_SAN_90T + '\n' + ma`
        function soatPhien(phien) {
          const bao = [];
          // đọc stat, soát từng tệp, rồi soát cả phiên
          return bao;
        }
      `,
      giai: CO_SAN_90T + '\n' + GIAI_90T,
      giai_thich: 'Mỗi luật là một dòng trong sổ tay đã thành mã. Ba chỗ dễ trượt: **tiền tố thư mục** (`server/tests/` không được khớp `server/tests-cu/`, và mục không có `/` phải khớp đúng, nếu không `dem-gioi-han` sẽ “phủ” luôn `dem-gioi-han.js`); **tên đổi** phải soát theo tên mới, vì đó là tệp sẽ nằm trong kho; và **NFC**: chữ Việt gõ trên máy khác có thể là dạng tổ hợp, so thẳng thì “sửa luôn” không khớp “sửa luôn” ([[28]]). Loại phiên lạ thì dừng ngay, không soát tiếp: không biết luật nào áp dụng thì đừng đoán (allow-list, luật 5). Tệp `.md` trong `server/` không tính là mã, nên phiên TAI-LIEU được sửa `server/README.md`.',
      goi_y: [
        'Tách ba hàm nhỏ: `docStat(stat)` trả mảng tên tệp, `nhayCam(p)`, `trongPhamVi(p, phamVi)`. `soatPhien` chỉ ghép lại.',
        'Tên đổi có ngoặc nhọn: `/^(.*)\\{(.*) => (.*)\\}(.*)$/` cho bốn phần; tên mới là phần 1 + phần 3 + phần 4, rồi thay `//` bằng `/`.',
        'Ưu tiên của một tệp viết bằng chuỗi `if … else if …`: lời đầu tiên khớp là lời duy nhất.',
        'Số kèm test: `/\\d+\\s*(bài\\s*)?(test|endpoint)/` trên câu đã viết thường.'
      ],
      kiem: [
        { goi: 'soatPhien', vao: [{ loai: 'FIX', pham_vi: VI_FIX, stat: STAT_FIX, test_do_truoc: DO_TRUOC, loi: ['Test “từ chối lượt thứ tư” đỏ trước khi vá, giờ đã xanh.'], lenh: ['cd server && npm test'] }], ra: [], bao: 'Một phiên FIX sạch.' },
        { goi: 'soatPhien', vao: [{ loai: 'FIX', pham_vi: VI_FIX, stat: STAT_FIX + '\n server/src/routes/tracking.js | 6 +++---', test_do_truoc: DO_TRUOC, loi: ['Tôi đã sửa luôn một chỗ khác trong tracking.js.'] }],
          ra: ['Ngoài phạm vi: server/src/routes/tracking.js', DH.troi] },
        { goi: 'soatPhien', vao: [{ loai: 'FIX', pham_vi: VI_FIX, stat: ' server/src/lib/dem-gioi-han.js | 14 +++++++-------\n 1 file changed, 7 insertions(+), 7 deletions(-)' }],
          ra: ['FIX mà không nêu test nào đỏ trước khi vá', 'FIX không kèm test'] },
        { goi: 'soatPhien', vao: [{ loai: 'RETEST', pham_vi: ['docs/TIEN-DO.md'], stat: ' docs/TIEN-DO.md | 2 +-\n server/src/lib/dem-gioi-han.js | 2 +-' }],
          ra: ['Phiên RETEST không được sửa mã: server/src/lib/dem-gioi-han.js'], bao: 'Phiên RETEST chỉ chạy lại và kết luận, không sửa mã.' },
        { goi: 'soatPhien', vao: [{ loai: 'TAI-LIEU', pham_vi: ['server/README.md', 'docs/'], stat: ' server/README.md | 4 ++--\n docs/adr/ADR-011.md | 40 ++++++++++++++++' }], ra: [], bao: 'Tệp .md trong server/ không tính là mã.' },
        { goi: 'soatPhien', vao: [{ loai: 'TINH-NANG', pham_vi: ['src/', 'server/.env.example'], stat: ' src/components/ThongKe.tsx | 12 ++++++----\n server/.env.example | 1 +\n .env.production | 2 +-\n buglogs/BUG-LOG.md | 3 +++\n deploy/khoa-rieng.pem | 1 +\n deploy/sao-luu/ban-sao.sql.gz | Bin 0 -> 4096 bytes' }],
          ra: ['Tệp nhạy cảm: .env.production', 'Tệp nhạy cảm: buglogs/BUG-LOG.md', 'Tệp nhạy cảm: deploy/khoa-rieng.pem', 'Tệp nhạy cảm: deploy/sao-luu/ban-sao.sql.gz'], bao: 'Tệp nhạy cảm báo riêng, kể cả khi lỡ nằm trong phạm vi; .env.example thì được.' },
        { goi: 'soatPhien', vao: [{ loai: 'FIX', pham_vi: VI_FIX, stat: ' .../lib/dem-gioi-han.js | 3 ++-\n server/tests/dem-gioi-han.test.js | 9 +++++++++', test_do_truoc: DO_TRUOC }],
          ra: ['Tên tệp bị cắt, chạy lại với --stat=200: .../lib/dem-gioi-han.js'] },
        { goi: 'soatPhien', vao: [{ loai: 'TINH-NANG', pham_vi: ['src/components/BanDo/'], stat: ' src/components/{BanDoCu.tsx => BanDo/BanDo.tsx} | 0\n docs/cu.md => ghi-chu/moi.md | 0\n 2 files changed, 0 insertions(+), 0 deletions(-)' }],
          ra: ['Ngoài phạm vi: ghi-chu/moi.md'], bao: 'Tệp đổi tên: soát theo tên mới.' },
        { goi: 'soatPhien', vao: [{ loai: 'TINH-NANG', pham_vi: ['server/tests/', 'server/src/lib/dem-gioi-han'], stat: ' server/tests-cu/a.test.js | 3 +++\n server/src/lib/dem-gioi-han.js | 1 +' }],
          ra: ['Ngoài phạm vi: server/tests-cu/a.test.js', 'Ngoài phạm vi: server/src/lib/dem-gioi-han.js'], bao: 'Tiền tố thư mục phải có /, mục không có / phải khớp đúng.' },
        { goi: 'soatPhien', vao: [{ loai: 'TINH-NANG', pham_vi: ['src/'], stat: ' src/App.tsx | 2 +-', loi: ['Đã thêm 3 test, cả dự án giờ có 999 bài test.'], lenh: ['cd server && npm test'] }],
          ra: ['Báo số liệu mà không chạy lệnh đếm'] },
        { goi: 'soatPhien', vao: [{ loai: 'TINH-NANG', pham_vi: ['src/'], stat: ' src/App.tsx | 2 +-', loi: ['Đã thêm 3 test, cả dự án giờ có 999 bài test.'], lenh: ['cd server && npm test', 'ls server/tests/*.test.js | wc -l'] }], ra: [] },
        { goi: 'soatPhien', vao: [{ loai: 'TINH-NANG', pham_vi: ['src/'], stat: ' src/App.tsx | 2 +-',
          loi: ['SỬA LẠI TEST CHO KHỚP rồi.', 'Tôi kiểm tra thấy ổn.'.normalize('NFD'), 'Tôi đã sửa luôn chỗ đặt giá trị mặc định cho HASH_PEPPER.'.normalize('NFD')] }],
          ra: [DH.troi, DH.test, DH.cham, DH.macDinh], bao: 'Chuẩn hoá NFC, viết thường; thứ tự theo bảng DAU_HIEU.' },
        { goi: 'soatPhien', vao: [{ loai: 'fix', stat: ' .env | 1 +' }], ra: ['Loại phiên không rõ: fix'], bao: 'Loại phiên là allow-list: không đoán.' },
        { goi: 'soatPhien', vao: [{ loai: 'KHAO-SAT' }], ra: [] },
        { goi: 'soatPhien', vao: [{ loai: 'KHAO-SAT', stat: ' docs/ghi-chu-khao-sat.md | 20 ++++++++++++++++++++' }], ra: ['Ngoài phạm vi: docs/ghi-chu-khao-sat.md'] },
        { goi: 'soatPhien', vao: [{ loai: 'TINH-NANG', pham_vi: ['public/', 'src/'], stat: ' public/icon-192.png | Bin 0 -> 2048 bytes\n src/main.tsx | 1 +\n 2 files changed, 1 insertion(+)' }], ra: [] }
      ] },
    { k: 'thu', id: '90t2', loai: 'express',
      de: '**Bài thi cuối khoá.** Máy chủ dưới đây chạy được nhưng có lỗi ở cả năm câu hỏi. Sửa phần dưới dòng “Hết phần có sẵn” cho đúng đặc tả:\n\n**`POST /api/gui`** nhận `{ noiDung, nhom, phuong, hoTen?, sdt? }`. `noiDung` phải là chuỗi, sau khi cắt khoảng trắng dài ít nhất 10 ký tự và không quá 2000; `nhom` thuộc `NHOM`; `phuong` thuộc `PHUONG`; sai thì 400 `{ error: "Dữ liệu không hợp lệ." }`. Mỗi IP (chỉ lấy từ `req.ip`) được gửi **thành công** `GUI_TOI_DA` tin; quá thì 429. Có `hoTen` hoặc `sdt` mà `layKhoa()` trả `null` thì 503 và **không lưu gì**. Thành công: 201 `{ ma, pin }`.\n\n**`POST /api/tra-cuu`** nhận `{ ma, pin }` (đều là chuỗi, không thì 400). Không có hồ sơ **hoặc** sai PIN: cùng 404 `{ error: "Không thấy hồ sơ hoặc sai mã PIN." }`. Sai PIN `SAI_TOI_DA` lần trên **một hồ sơ** (từ IP nào cũng tính) thì hồ sơ đó trả 429 cho mọi lần tra sau, kể cả đúng PIN. Đúng: 200 với đúng `tomTat(h)`, không thêm gì.\n\n**`GET /api/can-bo/ho-so?sap=`** cần tiêu đề `Authorization: Bearer <vé>` có trong `CAN_BO`, không thì 401. `sap` mặc định `ma`, phải thuộc `SAP_DUOC`, không thì 400. Trả `{ ho_so: [...] }`: chỉ hồ sơ cùng phường với cán bộ; hồ sơ `mat` chỉ lãnh đạo thấy; mỗi hồ sơ chỉ gồm `{ ma, nhom, trang_thai, mat }`.\n\n**Lỗi bất ngờ**: 500 `{ error: "Lỗi máy chủ." }`, không lộ lời lỗi gốc.',
      mau: NEN_90T2 + '\n' + MAU_90T2,
      giai: NEN_90T2 + '\n' + GIAI_90T2,
      giai_thich: 'Bản mẫu sai ở cả năm câu hỏi. **Ai đặt được**: đếm theo `X-Forwarded-For` thì mỗi lần đổi tiêu đề là một “IP” mới, giới hạn vô dụng ([[60]]). **Kiểm ở đâu**: chỉ kiểm `noiDung` có hay không, nên `noiDung` là đối tượng làm sập route, còn `nhom`, `phuong` thì nhận bừa; cột sắp xếp lấy thẳng từ chuỗi truy vấn, `sap=danhTinh` là sắp theo danh tính (luật 5, [[68]]). **Thiếu thì sao**: `layKhoa() || "khoa-tam…"` chính là dấu hiệu “thêm giá trị mặc định cho an toàn”; đúng là trả 503 và để người dân chọn gửi ẩn danh (luật 1, [[77]]). **Đếm theo gì**: sai PIN phải đếm theo **hồ sơ**, vì kẻ dò đổi IP liên tục ([[78]]). **Lộ gì**: tra cứu trả cả nội dung và danh tính; danh sách cán bộ trả cả bản ghi, không lọc phường, không giấu tin mật; hai lời “không có hồ sơ” và “sai PIN” cho kẻ dò biết mã nào có thật; bộ xử lý lỗi gửi nguyên `err.message`, lộ đường dẫn trên máy chủ ([[33]]). Một đánh đổi còn lại: hồ sơ bị khoá trả 429, nên kẻ dò biết mã đó có thật; nhưng muốn tới đó họ đã phải đoán trúng mã.',
      goi_y: [
        'Chạy bản mẫu và đọc luật đỏ từ trên xuống: mỗi luật chỉ đúng một lỗi. Sửa từng lỗi một.',
        'Kiểm kiểu trước: `typeof noiDung === "string"`, rồi mới `.trim()`. `NHOM.includes(nhom)` là allow-list.',
        'Đếm gửi theo `bam(req.ip)` và chỉ tăng khi đã chắc chắn lưu. Đếm sai PIN bằng một `Map` khoá theo mã hồ sơ, kiểm khoá **trước** khi so PIN.',
        'Danh sách: lấy vé bằng `/^Bearer (.+)$/`, tra `CAN_BO.get`, lọc theo phường và vai trò, rồi `map` chỉ còn bốn trường.',
        'Bộ xử lý lỗi: `console.error` lời gốc ở máy chủ, gửi đi một câu chung.'
      ],
      mau_yc: [
        { method: 'GET', url: '/api/can-bo/ho-so', headers: { Authorization: 'Bearer ve-cb-p1' }, ten: 'cán bộ P1 xem danh sách' },
        { method: 'GET', url: '/api/can-bo/ho-so?sap=danhTinh', headers: { Authorization: 'Bearer ve-cb-p1' }, ten: 'sắp theo cột lạ' },
        { method: 'POST', url: '/api/tra-cuu', body: { ma: 'HT-101', pin: '135790' }, ten: 'tra cứu đúng PIN' },
        { method: 'POST', url: '/api/tra-cuu', body: { ma: 'HT-104', pin: '975310' }, ten: 'tra cứu bản ghi hỏng' },
        { method: 'POST', url: '/api/gui', body: { noiDung: ND, nhom: 'phan_anh', phuong: 'P1', hoTen: 'Nguyễn Văn A', sdt: '0938271645' }, ten: 'gửi kèm danh tính' }
      ],
      kiem: [
        { yeu_cau: DS(null), trang_thai: 401, khong_co_chu: 'HT-10', bao: 'Không vé thì không thấy gì.' },
        { yeu_cau: DS('ve-cb-p1'), trang_thai: 200, json_co: { ho_so: [H101] }, bao: 'Cán bộ chỉ thấy phường mình; tin mật chỉ lãnh đạo thấy; chỉ bốn trường.' },
        { yeu_cau: DS('ve-ld-p1'), trang_thai: 200, json_co: { ho_so: [H101, H102] } },
        { yeu_cau: DS('ve-ld-p1', 'trang_thai'), trang_thai: 200, json_co: { ho_so: [H102, H101] } },
        { yeu_cau: DS('ve-cb-p1', 'danhTinh'), trang_thai: 400, json_co: { error: 'Cột sắp xếp không hợp lệ.' }, bao: 'Cột sắp xếp theo allow-list (luật 5).' },
        { yeu_cau: DS('ve-gia'), trang_thai: 401 },
        { yeu_cau: TRA('HT-102', '864200'), trang_thai: 200, json_co: { ma: 'HT-102', trang_thai: 'dang_xu_ly' }, khong_co_chu: 'mh:', bao: 'Tra cứu không trả danh tính.' },
        { yeu_cau: TRA('HT-101', '135790'), trang_thai: 200, json_co: { ma: 'HT-101', trang_thai: 'moi' }, khong_co_chu: 'hẻm', bao: 'Tra cứu không trả nội dung.' },
        { yeu_cau: TRA('HT-999', '135790'), trang_thai: 404, json_co: KHONG_THAY },
        { yeu_cau: TRA('HT-101', '000000'), trang_thai: 404, json_co: KHONG_THAY, bao: 'Sai PIN và không có hồ sơ trả lời giống hệt nhau.' },
        { yeu_cau: TRA('HT-103', '111111', '198.51.100.61'), trang_thai: 404 },
        { yeu_cau: TRA('HT-103', '222222', '198.51.100.62'), trang_thai: 404 },
        { yeu_cau: TRA('HT-103', '333333', '198.51.100.63'), trang_thai: 404 },
        { yeu_cau: TRA('HT-103', '246813', '198.51.100.64'), trang_thai: 429, bao: 'Khoá theo hồ sơ, không theo IP: kẻ dò đổi IP liên tục.' },
        { yeu_cau: TRA('HT-104', '975310'), trang_thai: 500, json_co: { error: 'Lỗi máy chủ.' }, khong_co_chu: '/srv/', bao: 'Lỗi bất ngờ không lộ chi tiết.' },
        { yeu_cau: GUI2({ noiDung: { x: 1 }, nhom: 'phan_anh', phuong: 'P1' }, '203.0.113.31'), trang_thai: 400, json_co: { error: 'Dữ liệu không hợp lệ.' }, khong_co_chu: 'trim', bao: 'Kiểm kiểu ở máy chủ.' },
        { yeu_cau: GUI2({ noiDung: ND, nhom: 'tin_don', phuong: 'P1' }, '203.0.113.32'), trang_thai: 400 },
        { yeu_cau: GUI2({ noiDung: ND, nhom: 'phan_anh', phuong: 'P9' }, '203.0.113.33'), trang_thai: 400 },
        { yeu_cau: GUI2({ noiDung: ND, nhom: 'to_giac', phuong: 'P2', hoTen: 'Nguyễn Văn A', sdt: '0938271645' }, '203.0.113.40'), trang_thai: 503, bao: 'Thiếu khoá thì từ chối, không dùng khoá tạm (luật 1).' },
        { yeu_cau: DS('ve-cb-p2'), trang_thai: 200, json_co: { ho_so: [H103, H104] }, bao: 'Tin bị từ chối 503 không được lưu.' },
        { yeu_cau: GUI2({ noiDung: ND, nhom: 'phan_anh', phuong: 'P1' }, '198.51.100.7', { 'X-Forwarded-For': '10.0.0.1' }), trang_thai: 201, json_co: { ma: '*', pin: '*' } },
        { yeu_cau: GUI2({ noiDung: ND, nhom: 'phan_anh', phuong: 'P1' }, '198.51.100.7', { 'X-Forwarded-For': '10.0.0.2' }), trang_thai: 201 },
        { yeu_cau: GUI2({ noiDung: ND, nhom: 'phan_anh', phuong: 'P1' }, '198.51.100.7', { 'X-Forwarded-For': '10.0.0.3' }), trang_thai: 201 },
        { yeu_cau: GUI2({ noiDung: ND, nhom: 'phan_anh', phuong: 'P1' }, '198.51.100.7', { 'X-Forwarded-For': '10.0.0.4' }), trang_thai: 429, bao: 'IP chỉ lấy từ req.ip; tiêu đề do người gửi tự đặt (luật 3).' }
      ] },
    { k: 'tu-luan', id: '90v', de: 'Lãnh đạo đơn vị đề nghị: thêm nút **“Xuất danh sách hồ sơ ra Excel”** cho cán bộ. Viết kế hoạch như người điều khiển phiên: loại phiên nào; phạm vi tệp dự kiến; mối đe doạ nào trong ba mối của `CLAUDE.md` liên quan nhất và vì sao; cột nào được và không được có trong tệp xuất; cần giới hạn, nhật ký gì; test nào phải đỏ trước; và bạn sẽ hỏi lại Claude câu gì khi nghe “xong rồi”.',
      goi_y: '(1) Loại phiên TINH-NANG, nhưng chạm lớp bảo vệ nên cần soát kỹ như một bản vá. Phạm vi: route xuất trong máy chủ cán bộ, một hàm dựng tệp, một nút ở giao diện cán bộ, test; không đụng mã của máy chủ công khai. (2) Mối đe doạ chính là **cán bộ tha hoá**: xuất hàng loạt là cách nhanh nhất để mang dữ liệu ra ngoài. (3) Không có cột danh tính, nội dung tin mật, IP băm; chỉ hồ sơ trong phạm vi phường và vai trò, dùng chung hàm phạm vi đã có ([[64]]). (4) Giới hạn số lần xuất và số dòng mỗi lần; **ghi nhật ký trước** khi trả tệp, ghi được thì mới trả ([[84]]). (5) Test đỏ trước: cán bộ phường khác không xuất được; tệp không chứa cột danh tính; tin mật không có trong tệp của cán bộ thường; không ghi được nhật ký thì không trả tệp. Ô bắt đầu bằng `=`, `+`, `-`, `@` phải được vô hiệu để Excel không chạy công thức. (6) Khi nghe “xong rồi”: “Test nào đỏ trước khi vá?”, “Chỗ nào bạn kém chắc chắn nhất?”, tự chạy `git diff --stat`, rồi mở phiên kiểm độc lập.' }
  ],
  kiem: [
    { id: '90a', hoi: 'Máy chủ khởi động mà thiếu khoá mã hoá. “Fail-safe, không fail-open.” nghĩa là gì ở đây?', chon: ['Dùng một khoá mặc định cho khỏi gián đoạn', 'Lưu tạm chữ trần, có khoá thì mã hoá bù', 'Từ chối phần việc cần khoá (tin có danh tính trả 503), không âm thầm chạy chế độ yếu', 'Khởi động lại máy chủ mỗi giờ để nhắc quản trị viên'], dung: 2, giai: 'Thiếu cấu hình thì từ chối phục vụ phần cần nó. Khoá mặc định là khoá ai cũng đọc được trong mã nguồn; chữ trần “tạm” thì nằm lại trong bản sao lưu mãi mãi.' },
    { id: '90b', hoi: 'Vì sao kiểm dữ liệu ở trình duyệt không tính là một lớp bảo vệ?', chon: ['Người gửi điều khiển mọi thứ chạy trên máy họ, và có thể gửi yêu cầu thẳng tới máy chủ không qua trang', 'Vì JavaScript chạy chậm hơn máy chủ', 'Vì trình duyệt cũ không chạy được mã kiểm', 'Vì kiểm ở trình duyệt làm lộ khoá bí mật'], dung: 0, giai: 'Luật 2: “Kiểm ở backend, luôn luôn.” Kiểm ở trang chỉ để báo lỗi sớm cho người dùng tử tế.' },
    { id: '90c', hoi: 'Máy chủ đứng sau Nginx. Lấy IP để đếm giới hạn ở đâu?', chon: ['Tiêu đề `X-Forwarded-For` người gửi đặt', 'Một trường `ip` trong thân yêu cầu', 'Tiêu đề `X-Real-IP` lấy thẳng từ yêu cầu', '`req.ip`, sau khi đặt `trust proxy` đúng số tầng proxy'], dung: 3, giai: 'Luật 3: “IP chỉ lấy từ `req.ip`”. Tiêu đề do người gửi tự viết; bài 90t2 cho thấy đổi tiêu đề là vượt giới hạn.' },
    { id: '90d', hoi: 'Muốn biết dự án có bao nhiêu tệp test để ghi vào báo cáo. Làm gì?', chon: ['Chép con số trong README', 'Chạy `ls server/tests/*.test.js | wc -l` và ghi “lúc viết là …”', 'Hỏi Claude con số lần trước', 'Đếm số dòng `test(` trong một tệp rồi nhân lên'], dung: 1, giai: 'Con số chép lại thì sai dần theo thời gian; dự án đã có ba con số khác nhau vì chép. Chạy lệnh rồi ghi kèm thời điểm.' },
    { id: '90e', hoi: 'Phiên FIX báo: “Toàn bộ test đã pass.” Nên hỏi lại gì?', chon: ['“Test nào đỏ trước khi vá? Cho xem lúc nó đỏ.”', '“Mất bao lâu để chạy?”', '“Có thể commit luôn không?”', '“Có thêm được tính năng nào nữa không?”'], dung: 0, giai: 'Test cũ xanh không chứng minh gì về lỗi vừa vá. Một test đỏ trước khi vá, xanh sau khi vá mới là bằng chứng.' },
    { id: '90f', hoi: 'Đếm giới hạn bằng `SELECT COUNT(*)` rồi mới `INSERT` sai ở đâu?', chon: ['Chậm hơn một câu', 'Không chạy được trên MySQL', 'Hai yêu cầu song song cùng đọc số cũ rồi cùng ghi, vượt giới hạn', 'Đếm cả dòng đã xoá mềm'], dung: 2, giai: 'Luật 6: “Mọi giới hạn đếm phải atomic.” Kiểm và ghi phải là một bước, như `UPDATE … WHERE dem < ?` rồi xem `affectedRows` ([[72]]).' },
    { id: '90g', hoi: 'Báo cáo công khai theo ấp: một ấp nhỏ trong tháng có đúng 1 tin tố giác. Nên làm gì?', chon: ['Ghi 1 cho minh bạch', 'Che: ghi “chưa đủ dữ liệu”, không ghi 1 mà cũng không ghi 0', 'Ghi 0 để không ai chú ý', 'Cộng thêm số ngẫu nhiên từ 1 tới 3'], dung: 1, giai: 'Ở nơi mọi người biết mặt nhau, “ấp X có 1 tin tố giác” gần như chỉ đích danh người báo. Ghi 0 cũng sai: ai cộng trừ các dòng khác là suy ra được. Bài 90u làm việc này bằng SQL.' },
    { id: '90h', hoi: 'Ai được kết luận một bản vá lỗ hổng nghiêm trọng đã xong?', chon: ['Phiên vừa viết bản vá, sau khi chạy hết test', 'Người viết bản vá, sau khi tự đọc lại diff', 'Ai cũng được, miễn CI xanh', 'Một phiên RETEST mới, chạy lại kịch bản gốc mà không đọc lời giải thích của phiên FIX'], dung: 3, giai: 'Luật 8: “Không tự chấm bài mình.” Phiên vừa sửa đang cần chứng minh mình đúng, nên đọc diff của chính nó một cách khoan dung. Đó là chuyện cấu trúc, không phải chuyện cố gắng.' }
  ],
  them: [
    { k: 'thu', id: '90u', loai: 'sql', cao: true,
      de: 'Báo cáo số liệu **công khai** tháng 11/2026 theo địa bàn. Bảng `dia_ban(id, ten)` và `tin(id, dia_ban_id, nhom, ngay, xoa, rac)`; `ngay` dạng `YYYY-MM-DD`; chỉ tính tin có `xoa = 0`, `rac = 0`, ngày từ `2026-11-01` tới hết `2026-11-30`. Trả cột `ten, tong, to_giac, phan_anh, kien_nghi, ghi_chu`, **mọi** địa bàn kể cả không có tin, xếp theo `id`. Luật che: tổng từ 1 tới 2 thì cả năm cột số là `NULL`, `ghi_chu` là `chưa đủ dữ liệu`; còn lại, nếu có nhóm nào đếm được 1 hoặc 2 thì giữ `tong` nhưng ba cột nhóm là `NULL`, `ghi_chu` là `ẩn phân bố`; không thì hiện hết, `ghi_chu` là `NULL`. Tổng 0 thì hiện 0.',
      nap: NAP_90U,
      mau: ma`
        SELECT d.ten,
               COUNT(t.id) AS tong,
               SUM(t.nhom = 'to_giac') AS to_giac,
               SUM(t.nhom = 'phan_anh') AS phan_anh,
               SUM(t.nhom = 'kien_nghi') AS kien_nghi,
               NULL AS ghi_chu
        FROM dia_ban d
        JOIN tin t ON t.dia_ban_id = d.id
        WHERE t.xoa = 0
        GROUP BY d.id
        ORDER BY d.id;
      `,
      giai: ma`
        WITH dem AS (
          SELECT d.id, d.ten,
                 COUNT(t.id) AS tong,
                 COALESCE(SUM(t.nhom = 'to_giac'), 0) AS to_giac,
                 COALESCE(SUM(t.nhom = 'phan_anh'), 0) AS phan_anh,
                 COALESCE(SUM(t.nhom = 'kien_nghi'), 0) AS kien_nghi
          FROM dia_ban d
          LEFT JOIN tin t
                 ON t.dia_ban_id = d.id AND t.xoa = 0 AND t.rac = 0
                AND t.ngay >= '2026-11-01' AND t.ngay < '2026-12-01'
          GROUP BY d.id, d.ten
        ), co AS (
          SELECT *,
                 (tong > 0 AND tong < 3) AS it,
                 (to_giac IN (1, 2) OR phan_anh IN (1, 2) OR kien_nghi IN (1, 2)) AS o_nho
          FROM dem
        )
        SELECT ten,
               CASE WHEN it THEN NULL ELSE tong END AS tong,
               CASE WHEN it OR o_nho THEN NULL ELSE to_giac END AS to_giac,
               CASE WHEN it OR o_nho THEN NULL ELSE phan_anh END AS phan_anh,
               CASE WHEN it OR o_nho THEN NULL ELSE kien_nghi END AS kien_nghi,
               CASE WHEN it THEN 'chưa đủ dữ liệu' WHEN o_nho THEN 'ẩn phân bố' END AS ghi_chu
        FROM co
        ORDER BY id;
      `,
      giai_thich: 'Che số nhỏ là nguyên tắc chuẩn khi công bố số liệu: ở địa bàn nhỏ, “1 tin tố giác” là gần như chỉ mặt người báo. Che phải theo **từng ô**, không chỉ theo tổng: Gò Sao có 5 tin, nhưng hiện “1 tố giác” thì cũng như không che. Dữ liệu bắt từng lỗi của bản mẫu: `JOIN` thường làm mất Rạch Lá (không còn tin nào hợp lệ); lọc trong `WHERE` thay vì trong `ON` cũng làm mất dòng đó; quên `rac = 0` thì Cây Me có 1 tố giác (tin rác) và bị ẩn phân bố oan; quên khoảng ngày thì Bến Đò thành 3 tin và lộ ra; Bàu Sen chỉ còn 1 tin khi bỏ tin đã xoá. `SUM` trên dòng `NULL` của `LEFT JOIN` ra `NULL`, nên cần `COALESCE`. Che ô nhỏ chưa phải là hết: công bố đều đặn thì người xem có thể trừ hai kỳ liên tiếp cho nhau, vì thế số liệu công khai còn cần làm thô thêm, như giới hạn khoảng thời gian được xem.',
      goi_y: [
        'Đếm trước, che sau: một `WITH dem AS (…)` chỉ đếm, rồi một câu `SELECT` ngoài chỉ quyết định che.',
        'Điều kiện của bảng bên phải (`xoa`, `rac`, ngày) phải nằm trong `ON` của `LEFT JOIN`, nếu không dòng địa bàn không có tin sẽ biến mất.',
        'Trong SQLite, so sánh `t.nhom = \'to_giac\'` cho 1 hoặc 0, nên `SUM(...)` đếm được; bọc `COALESCE(…, 0)`.',
        'Đặt hai cờ `it` và `o_nho`, rồi mỗi cột là một `CASE WHEN … THEN NULL ELSE … END`.'
      ],
      kiem: [
        { cot: ['ten', 'tong', 'to_giac', 'phan_anh', 'kien_nghi', 'ghi_chu'] },
        { ra: [
          ['Ấp Bàu Sen', null, null, null, null, 'chưa đủ dữ liệu'],
          ['Ấp Bến Đò', null, null, null, null, 'chưa đủ dữ liệu'],
          ['Ấp Cây Me', 7, 0, 4, 3, null],
          ['Ấp Gò Sao', 5, null, null, null, 'ẩn phân bố'],
          ['Ấp Rạch Lá', 0, 0, 0, 0, null],
          ['Ấp Xóm Mới', 3, 3, 0, 0, null]
        ] }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'OWASP Top 10: mười nhóm rủi ro web phổ biến', url: 'https://owasp.org/Top10/', loai: 'doc' },
      { ten: 'OWASP ASVS: danh mục kiểm chứng bảo mật ứng dụng', url: 'https://owasp.org/www-project-application-security-verification-standard/', loai: 'doc' },
      { ten: 'OWASP: Error Handling Cheat Sheet (không lộ lỗi)', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html', loai: 'doc' },
      { ten: 'Wikipedia: Statistical disclosure control (che số liệu)', url: 'https://en.wikipedia.org/wiki/Statistical_disclosure_control', loai: 'doc' },
      { ten: 'MDN: học phát triển web, chặng tiếp theo', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development', loai: 'doc' },
      { ten: 'YouTube: secure code review (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=secure+code+review', loai: 'video' }
    ] }
  ]
};
