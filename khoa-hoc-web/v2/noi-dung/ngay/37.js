'use strict';
const { ma } = require('../../cong-cu');

/* Mã dùng chung cho các bài hôm nay: viết một lần, chép vào mau/giai */
const BO_DAU = ma`
  const boDau = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
`;

const DOC_TIN_GIAI = ma`
  const DAU_SO = /^0(3[2-9]|5[25689]|70|7[6-9]|8[1-9]|9\d)\d{7}$/;

  function chuanHoaSo(raw) {
    let s = String(raw).replace(/[\s.\-()]/g, '');
    if (s.startsWith('+84')) s = '0' + s.slice(3);
    else if (s.startsWith('84') && s.length >= 11) s = '0' + s.slice(2);
    return s;
  }

  function docTin(chuoi) {
    let v;
    try { v = JSON.parse(chuoi); } catch { return { ok: false, loi: 'json' }; }
    if (typeof v !== 'object' || v === null || Array.isArray(v)) return { ok: false, loi: 'hinh-dang' };

    if (typeof v.noiDung !== 'string') return { ok: false, loi: 'noi-dung' };
    const noiDung = v.noiDung.normalize('NFC').trim().slice(0, 2000);
    if (noiDung.length < 20) return { ok: false, loi: 'ngan' };

    if (typeof v.maMay !== 'string' || !/^[a-z0-9-]{8,64}$/.test(v.maMay)) return { ok: false, loi: 'ma-may' };

    let sdt = null;
    if (v.sdt !== undefined && v.sdt !== null && v.sdt !== '') {
      if (typeof v.sdt !== 'string') return { ok: false, loi: 'sdt' };
      const so = chuanHoaSo(v.sdt);
      if (!DAU_SO.test(so)) return { ok: false, loi: 'sdt' };
      sdt = so;
    }

    if (!Number.isFinite(v.luc) || v.luc <= 0) return { ok: false, loi: 'luc' };

    return { ok: true, tin: { noiDung, maMay: v.maMay, sdt, luc: v.luc } };
  }
`;

const CHAM_37T = ma`
  // --- Dùng để chấm, giữ nguyên ---
  function thuCat() {
    const nd = 'Có người lạ đi lại nhiều lần trước cổng nhà. '.repeat(60);
    return docTin(JSON.stringify({ noiDung: nd, maMay: 'may-ab12cd34', luc: 1 })).tin.noiDung.length;
  }
  function thuNfc() {
    const nd = 'Phường 1 có ổ gà rất to ở đường Lê Lợi'.normalize('NFD');
    const r = docTin(JSON.stringify({ noiDung: nd, maMay: 'may-ab12cd34', luc: 1 }));
    return r.tin.noiDung === nd.normalize('NFC') && r.tin.noiDung !== nd;
  }
  console.log(docTin('{hỏng'));
`;

const TUONG_DONG = ma`
  // Có sẵn từ Ngày 36
  const chuanHoaManh = (t) => boDau(t).replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const tapTu = (t) => new Set(chuanHoaManh(t).split(' ').filter((w) => w.length >= 2));
  function doTuongDong(a, b) {
    const A = tapTu(a), B = tapTu(b);
    if (A.size === 0 || B.size === 0) return 0;
    let chung = 0;
    for (const w of A) if (B.has(w)) chung++;
    const j = chung / (A.size + B.size - chung);
    const nho = Math.min(A.size, B.size);
    if (nho >= 10 && chung / nho >= 0.9) return Math.max(j, chung / nho);
    return j;
  }
`;

const CHAM_37T2 = ma`
  // --- Dùng để chấm, giữ nguyên ---
  function kichBan() {
    const boLoc = taoBoLoc({ toiDa: 3, cuaSoMs: 60_000 });
    const t0 = 1_796_664_600_000;
    const dua = 'Có nhóm thanh niên tụ tập đua xe ở đường Lê Lợi mỗi tối';
    const trom = 'Trộm cắp xe máy ở chợ phường 2, kẻ gian đi xe màu đen';
    const hoi = 'Xin hỏi thủ tục đăng ký tạm trú cho người thuê nhà';
    return [
      boLoc.xet({ noiDung: dua, maMay: 'may-aaaa1111', luc: t0 }),
      boLoc.xet({ noiDung: dua + '!!!', maMay: 'may-aaaa1111', luc: t0 + 1_000 }),
      boLoc.xet({ noiDung: dua, maMay: 'may-bbbb2222', luc: t0 + 2_000 }),
      boLoc.xet({ noiDung: trom, maMay: 'may-aaaa1111', luc: t0 + 3_000 }),
      boLoc.xet({ noiDung: hoi, maMay: 'may-aaaa1111', luc: t0 + 4_000 }),
      boLoc.xet({ noiDung: hoi, maMay: 'may-aaaa1111', luc: t0 + 61_000 }),
      boLoc.xet({ noiDung: dua, maMay: 'may-aaaa1111', luc: t0 + 25 * 3_600_000 }),
    ];
  }
  console.log(kichBan());
`;

const KHOP_TIENG = ma`
  // Có sẵn từ Ngày 36: khớp trọn tiếng, chưa xét dấu
  const tachTieng = (s) => boDau(s).split(/[^a-z0-9]+/).filter(Boolean);
  function coTuKhoa(vanBan, tuKhoa) {
    const tu = tachTieng(vanBan), k = tachTieng(tuKhoa);
    if (k.length === 0) return false;
    for (let i = 0; i + k.length <= tu.length; i++) if (k.every((x, j) => tu[i + j] === x)) return true;
    return false;
  }

  const KHAN_CAP = ['hoa hoan', 'cuop giat', 'dam chem', 'bat coc', 'co sung'];
  const QUAN_TRONG = ['trom cap', 'lua dao', 'ma tuy', 'danh bac', 'tin dung den'];
`;

const MUC_KHAN_GIAI = ma`
  function mucKhan(noiDung) {
    if (KHAN_CAP.some((k) => coTuKhoa(noiDung, k))) return 'khan-cap';
    if (QUAN_TRONG.some((k) => coTuKhoa(noiDung, k))) return 'quan-trong';
    return 'thuong';
  }
`;

const CHAM_37T3 = ma`
  // --- Dùng để chấm, giữ nguyên ---
  function khongDoiGoc() {
    const ds = [
      { ma: 'A1', noiDung: 'Xin hỏi thủ tục đăng ký tạm trú', luc: 300 },
      { ma: 'B2', noiDung: 'Có cướp giật ở ngã tư', luc: 200 },
      { ma: 'C3', noiDung: 'Trộm cắp xe đạp ở trường', luc: 100 },
    ];
    xepHang(ds);
    return ds.map((t) => t.ma);
  }
  console.log(khongDoiGoc());
`;

const CHAM_37U = ma`
  // --- Dùng để chấm, giữ nguyên ---
  const goc = (noiDung) => JSON.stringify({ noiDung, maMay: 'may-ab12cd34', luc: 1_796_664_600_000 });
  const traLoi = (...ds) => { let i = 0; return { xet: () => ds[Math.min(i++, ds.length - 1)] }; };
  const hong = { xet: () => { throw new Error('CSDL bận'); } };
  const thuong = 'Đèn đường ở hẻm 12 bị hỏng mấy hôm nay, tối rất tối';
  function kichBan() {
    const ra = [
      locTin('{hỏng', traLoi({ ketQua: 'nhan' })),
      locTin(goc('asdfghjkl asdfghjkl qwerty zxcvbnm aaaa'), traLoi({ ketQua: 'nhan' })),
      locTin(goc(thuong), traLoi({ ketQua: 'chan', lyDo: 'trung' })),
      locTin(goc(thuong), traLoi({ ketQua: 'danh-dau', soGiong: 2 })),
      locTin(goc(thuong), hong),
      locTin(goc(thuong), traLoi({ ketQua: 'nhan' }), () => { throw new TypeError('lỗi bộ chấm'); }),
      locTin(goc('Vừa có cướp giật ở ngã tư Lê Lợi, kẻ gian chạy về hướng chợ'), traLoi({ ketQua: 'nhan' })),
    ];
    return ra.map((r) => [r.status, r.nhatKy]);
  }
  function kichBanCau() {
    return [
      locTin('[1,2]', traLoi({ ketQua: 'nhan' })).nguoiDan,
      locTin(goc(thuong), traLoi({ ketQua: 'chan', lyDo: 'qua-nhanh' })).nguoiDan,
      locTin(goc(thuong), traLoi({ ketQua: 'chan', lyDo: 'la-hoac-moi' })).nguoiDan,
      locTin(goc(thuong), traLoi({ ketQua: 'nhan' })).nguoiDan,
    ];
  }
  console.log(kichBan());
`;

const CO_SAN_37U = ma`
  const CAU_LOI = {
    'json': 'Gửi chưa được do dữ liệu bị hỏng trên đường truyền. Bà con bấm Gửi lại.',
    'hinh-dang': 'Gửi chưa được do dữ liệu bị hỏng trên đường truyền. Bà con bấm Gửi lại.',
    'noi-dung': 'Vui lòng nhập nội dung ý kiến.',
    'ngan': 'Nội dung hơi ngắn. Bà con mô tả thêm: sự việc gì, ở đâu, khi nào.',
    'ma-may': 'Trình duyệt gửi thiếu thông tin. Bà con tải lại trang rồi gửi lại.',
    'sdt': 'Số điện thoại chưa đúng. Bà con kiểm tra lại, hoặc để trống.',
    'luc': 'Trình duyệt gửi thiếu thông tin. Bà con tải lại trang rồi gửi lại.',
  };
  const CAU_GO_BUA = 'Nội dung chưa đọc được thành câu tiếng Việt. Bà con vui lòng viết rõ: sự việc gì, ở đâu, khi nào.';
  const CAU_429 = {
    'qua-nhanh': 'Bà con gửi hơi nhanh. Vui lòng thử lại sau ít phút. Việc khẩn cấp, gọi 113.',
    'trung': 'Nội dung này gần giống ý kiến bà con vừa gửi. Vui lòng dùng mã tra cứu đã cấp để theo dõi.',
    'chung': 'Hệ thống tạm chưa nhận thêm từ máy này. Vui lòng thử lại sau. Việc khẩn cấp, gọi 113.',
  };
  const CAU_NHAN = 'Đã nhận ý kiến của bà con.';

  function diemGoBua(t) {
    const s = boDau(t);
    let diem = 0;
    if (/([a-wyz])\1{3,}/.test(s)) diem += 40;
    if (['qwert', 'asdfg', 'zxcvb'].some((d) => s.includes(d))) diem += 40;
    const chu = s.replace(/[^a-z]/g, '');
    if (chu.length >= 8 && (chu.match(/[aeiouy]/g) || []).length / chu.length < 0.2) diem += 35;
    return diem;
  }
`;

const LOC_TIN_GIAI = ma`
  function locTin(chuoi, boLoc, chamGoBua = diemGoBua) {
    // 1. Đọc, kiểm hình dạng: lỗi ở đây là lỗi của dữ liệu, không cho qua
    const d = docTin(chuoi);
    if (!d.ok) return { status: 400, nguoiDan: CAU_LOI[d.loi], nhatKy: { loi: d.loi } };

    const canhBao = [];

    // 2. Gõ bừa: rẻ, chạy trong bộ nhớ. Bộ chấm lỗi thì cho qua, ghi lại
    let diem = 0;
    try { diem = chamGoBua(d.tin.noiDung); } catch { canhBao.push('go-bua-loi'); }
    if (diem >= 60) return { status: 400, nguoiDan: CAU_GO_BUA, nhatKy: { loi: 'go-bua', diem } };

    // 3. Tần suất và trùng lặp: đắt hơn (ở bản thật là hỏi CSDL). Lỗi thì cho qua, ghi lại
    let kq = { ketQua: 'nhan' };
    try { kq = boLoc.xet(d.tin); } catch { canhBao.push('bo-loc-loi'); }
    if (kq.ketQua === 'chan') {
      return { status: 429, nguoiDan: CAU_429[kq.lyDo] ?? CAU_429.chung, nhatKy: { loi: kq.lyDo } };
    }

    // 4. Nhận: nhật ký ghi quyết định, không chép nội dung
    return {
      status: 201,
      nguoiDan: CAU_NHAN,
      nhatKy: { muc: mucKhan(d.tin.noiDung), danhDau: kq.ketQua === 'danh-dau', canhBao },
    };
  }
`;

module.exports = {
  n: 37,
  muc_tieu: [
    'Ghép kiến thức Phần 5 thành một bộ lọc tin nhiều lớp, chạy được và chấm được',
    'Sắp các lớp theo thứ tự của route gửi tin thật: rẻ trước đắt sau, chặn trước khi ghi',
    'Viết kết quả cho hai người đọc: câu dặn cho người dân, nhật ký quyết định không chép nội dung',
    'Ôn lại 11 ngày của Phần 5 và nối mỗi ý với một tệp trong dự án thật'
  ],
  hoc: [
    { k: 'p', t: 'Mười ngày qua bạn đã đọc từng mảnh của máy chủ nhận tin: chuỗi tiếng Việt, lỗi, thời gian, regex, thuật toán chống rác. Hôm nay ghép chúng lại thành một **bộ lọc tin mini**: nhận một chuỗi JSON từ trình duyệt, trả về mã trạng thái, câu dặn cho người dân và một dòng nhật ký cho người vận hành. Ba bài thực hành là ba lớp của bộ lọc; bài thử thách ghép cả ba theo đúng thứ tự của route gửi tin thật.' },

    { k: 'h', t: 'Ôn tập Phần 5' },
    { k: 'bang', dau: ['Ngày', 'Ý chính phải nhớ', 'Gặp lại trong dự án'],
      dong: [
        ['[[27]] Biến, kiểu', '`const` trước, `===` không ép kiểu, `??` chỉ thay `null`/`undefined`', 'Giá trị từ biểu mẫu, biến môi trường, CSDL đều phải chuyển kiểu cẩn thận'],
        ['[[28]] Chuỗi tiếng Việt', 'NFC trước khi so, bỏ dấu là mất thông tin, `.length` đếm đơn vị UTF-16', '`sanitizeText`, `chuanHoaManh`'],
        ['[[29]] Rẽ nhánh, vòng lặp', 'Trả về sớm, `default` trong `switch`, máy chủ tự tính mức khẩn', '`doanMucKhan`, thử lại khi kẹt khoá'],
        ['[[30]] Hàm', 'Giá trị mặc định, closure, hàm thuần, tiêm `bayGio`', '`taoNhoTam`'],
        ['[[31]] Mảng', '`[...ds].sort`, `reduce` có giá trị đầu, giới hạn mảng từ ngoài vào', '`goiYNguong`, nhận ảnh đính kèm'],
        ['[[32]] Đối tượng, JSON', 'Trả từng trường, không trả cả hàng; khoá do người ngoài đặt dùng `Map`', 'Tra cứu theo mã, `docPhien`'],
        ['[[33]] Lỗi', 'Chỉ bắt lỗi mình hiểu, `finally` để dọn, một lỗi hai người đọc', '`errorHandler`, `LoiKhoAnh`'],
        ['[[34]] Thời gian', 'Mốc tuyệt đối, ngày ở Việt Nam, đơn vị trong tên, cửa sổ cố định', '`ngayVN`, `dem-gioi-han.js`'],
        ['[[35]] Regex', 'Neo khi kiểm, allow-list hình dạng, bảng chữ không gây nhầm', '`getPhoneError`, `generateTrackingCode`'],
        ['[[36]] Chống rác', 'Chuẩn hoá mạnh, Jaccard và bao hàm, chấm điểm, khớp trọn tiếng', '`duplicate.js`, `noi-dung-nham.js`, `khop-tu-khoa.js`']
      ] },

    { k: 'h', t: 'Thứ tự các lớp trong route gửi tin thật' },
    { k: 'p', t: 'Mở `server/src/routes/submissions.js`, tìm các chú thích đánh số (`// 1) Ràng buộc cơ bản`, `// 2) Lá chắn văn bản`…). Thứ tự lúc viết bài:' },
    { k: 'so', t: [
      '**Cổng vào**: vé xác minh “không phải người máy”. Không có thì trả 403 ([[79]]).',
      '**Ràng buộc cơ bản**: nội dung rỗng, quá ngắn, quá dài, nhóm xử lý không có trong danh sách. Trả 400.',
      '**Lá chắn văn bản**: mã độc trong chữ, ngôn từ không phù hợp, gõ bừa. Trả 400 kèm câu dặn theo đúng dấu hiệu.',
      '**Số điện thoại**: theo `getPhoneError`. Trả 400.',
      '**Chống rác**: giới hạn theo máy, theo số điện thoại, theo mạng; tin trùng. Trả 429.',
      '**Sinh mã tra cứu, tính hạn xử lý, lưu tin** (danh tính được mã hoá), rồi mới **lưu ảnh**.'
    ] },
    { k: 'ds', t: [
      '**Rẻ trước, đắt sau.** Các bước 2 tới 4 chỉ làm việc với chuỗi trong bộ nhớ. Bước 5 mới hỏi CSDL. Một tin gõ bừa bị chặn ở bước 3 không tốn câu truy vấn nào: kẻ phá dội hàng nghìn tin rác cũng không làm CSDL bận.',
      '**Chặn trước khi ghi.** Không lưu gì cho tới khi qua hết các bước kiểm. Ghi trước rồi mới kiểm thì lúc kiểm lỗi, rác đã nằm trong kho.',
      '**Mã trạng thái nói đúng loại lỗi.** 400 nghĩa là “sửa nội dung rồi gửi lại”; 429 nghĩa là “đừng gửi lại ngay”; 403 là “chưa qua cổng”. Trình duyệt dựa vào đó để hiện đúng hướng dẫn: gặp 400 thì giữ nguyên chữ người dân đã gõ để họ sửa, gặp 429 thì không tự gửi lại.'
    ] },

    { k: 'h', t: 'Bộ lọc mini hôm nay' },
    { k: 'ma', ngon: 'js', t: ma`
      chuỗi JSON từ trình duyệt
        │
        ├─ docTin       đọc, kiểm hình dạng, chép từng khoá được phép      → lỗi: 400
        ├─ diemGoBua    chấm điểm gõ bừa (trong bộ nhớ, rẻ)               → từ 60 điểm: 400
        ├─ boLoc.xet    tần suất theo máy, rồi trùng lặp 24 giờ            → chặn: 429
        └─ mucKhan      xếp mức khẩn bằng từ khoá trọn tiếng               → nhận: 201

      kết quả: { status, nguoiDan, nhatKy }
        nguoiDan  câu dặn để người dân làm tiếp
        nhatKy    quyết định và lý do, KHÔNG chép nội dung tin
    ` },
    { k: 'ds', t: [
      '`docTin` (bài 1) là lớp **không được phép cho qua khi lỗi**: dữ liệu sai hình dạng thì mọi lớp sau đều đọc sai. Nó dựng một đối tượng **mới** chỉ từ các khoá được phép, nên khoá lạ như `mucKhan` do trình duyệt tự đặt, hay `__proto__`, rơi lại phía sau (luật 5, [[32]]).',
      '`boLoc.xet` (bài 2) và bộ chấm gõ bừa là lớp **phụ**: lỗi thì cho tin qua và ghi một cảnh báo, như `duplicate.js` ([[36]]).',
      '`xepHang` (bài 3) dùng `mucKhan` để sắp hàng chờ cho cán bộ: khẩn trước, cùng mức thì tin cũ trước.'
    ] },
    { k: 'canh', t: 'Bộ lọc mini nhớ mọi thứ trong bộ nhớ của **một** tiến trình: máy chủ khởi động lại là quên hết, chạy hai tiến trình là mỗi cái đếm riêng một kiểu, và hai yêu cầu song song có thể cùng đọc “còn lượt”. Bản thật đếm trong CSDL bằng một câu UPDATE có điều kiện ([[72]], [[74]]). Hôm nay chỉ luyện phần logic.' },
    { k: 'luat', t: 'Kiểm ở backend, luôn luôn. Bộ lọc này đặt ở máy chủ. Trình duyệt có thể chạy một bản giống hệt để báo lỗi sớm, nhưng kẻ phá gửi thẳng tới API thì không đi qua bản đó.' },

    { k: 'h', t: 'Danh sách tự kiểm' },
    { k: 'ds', t: [
      'Chuỗi JSON hỏng, `null`, một mảng, một con số: bộ lọc trả 400, **không** ném lỗi ra ngoài.',
      'Khoá lạ (`mucKhan`, `laCanBo`, `__proto__`) không có mặt trong tin đã đọc.',
      'Nội dung ở biên: đúng 20 ký tự sau khi bỏ khoảng trắng hai đầu; dài hơn trần thì bị cắt, không bị từ chối.',
      'Chữ tiếng Việt dạng tổ hợp (NFD) được đưa về NFC trước khi làm gì khác.',
      'Số điện thoại viết có dấu cách, có `+84` vẫn qua; số rỗng nghĩa là “không để số”.',
      'Một máy gửi lại cùng nội dung chỉ thêm dấu chấm than: bị chặn. Máy khác gửi cùng nội dung: chỉ bị đánh dấu.',
      'Lượt bị chặn không được thêm vào lịch sử so trùng; tin cũ hơn 24 giờ không còn được đem ra so.',
      'Bộ lọc phụ ném lỗi: tin vẫn được nhận, nhật ký có cảnh báo.',
      'Nhật ký không có nội dung tin, không có số điện thoại.'
    ] }
  ],
  lam: [
    { k: 'thu', id: '37t', loai: 'js',
      de: 'Phần 1/3: viết `docTin(chuoi)`. Trả `{ ok: true, tin }` hoặc `{ ok: false, loi }`, kiểm **theo đúng thứ tự** sau:\n\n1. `JSON.parse` lỗi → `\'json\'`. Kết quả không phải đối tượng (là `null`, mảng, số, chuỗi) → `\'hinh-dang\'`.\n2. `noiDung` không phải chuỗi → `\'noi-dung\'`. Đưa về NFC, bỏ khoảng trắng hai đầu, cắt còn tối đa 2000 ký tự; ngắn hơn 20 → `\'ngan\'`.\n3. `maMay` phải là chuỗi khớp `/^[a-z0-9-]{8,64}$/`, không thì `\'ma-may\'`.\n4. `sdt` tuỳ chọn: không có, `null` hay chuỗi rỗng → `sdt: null`. Có thì phải là chuỗi; chuẩn hoá như [[35]] rồi phải khớp số di động `/^0(3[2-9]|5[25689]|70|7[6-9]|8[1-9]|9\\d)\\d{7}$/`, không thì `\'sdt\'`.\n5. `luc` phải là số hữu hạn lớn hơn 0, không thì `\'luc\'`.\n\n`tin` là một đối tượng **mới**, chỉ gồm đúng bốn khoá: `noiDung`, `maMay`, `sdt`, `luc`. Hai hàm `thuCat`, `thuNfc` ở cuối dùng để chấm: giữ nguyên.',
      mau: ma`
        function docTin(chuoi) {
          const v = JSON.parse(chuoi);
          return { ok: true, tin: v };
        }
      ` + '\n' + CHAM_37T,
      giai: DOC_TIN_GIAI + '\n' + CHAM_37T,
      giai_thich: 'Mã mẫu ném lỗi ngay với chuỗi hỏng (một yêu cầu rác làm hỏng cả route), và trả nguyên đối tượng người ngoài gửi: khoá `mucKhan: \'khan-cap\'` do trình duyệt tự đặt sẽ đi thẳng vào hồ sơ. Lời giải chép **từng khoá được phép** sang một đối tượng mới. Để ý ca `__proto__`: `JSON.parse` tạo một khoá **của riêng** đối tượng tên là `__proto__` chứ không đổi nguyên mẫu, nên `v.maMay` vẫn là `undefined` và tin bị từ chối đúng. Kiểm `typeof v.sdt` trước khi chuẩn hoá: một con số `938271645` không phải là cách trình duyệt của dự án gửi số.',
      goi_y: ['Bọc `JSON.parse` trong `try { … } catch { return { ok: false, loi: \'json\' }; }`.', 'Hình dạng: `typeof v !== \'object\' || v === null || Array.isArray(v)`.', 'Cuối cùng: `return { ok: true, tin: { noiDung, maMay: v.maMay, sdt, luc: v.luc } };`.'],
      kiem: [
        { goi: 'docTin', vao: ['{"noiDung":"Có nhóm thanh niên tụ tập đua xe ở đường Lê Lợi","maMay":"may-ab12cd34","luc":1796664600000}'], ra: { ok: true, tin: { noiDung: 'Có nhóm thanh niên tụ tập đua xe ở đường Lê Lợi', maMay: 'may-ab12cd34', sdt: null, luc: 1796664600000 } } },
        { goi: 'docTin', vao: ['{hỏng'], ra: { ok: false, loi: 'json' }, bao: 'JSON hỏng không được làm hàm ném lỗi.' },
        { goi: 'docTin', vao: ['[1,2]'], ra: { ok: false, loi: 'hinh-dang' } },
        { goi: 'docTin', vao: ['null'], ra: { ok: false, loi: 'hinh-dang' } },
        { goi: 'docTin', vao: ['{"noiDung":12345,"maMay":"may-ab12cd34","luc":1}'], ra: { ok: false, loi: 'noi-dung' } },
        { goi: 'docTin', vao: ['{"noiDung":"   ngắn quá   ","maMay":"may-ab12cd34","luc":1}'], ra: { ok: false, loi: 'ngan' } },
        { goi: 'docTin', vao: ['{"noiDung":"Có nhóm thanh niên tụ tập đua xe ở đường Lê Lợi","maMay":"may-1\'; DROP TABLE x","luc":1}'], ra: { ok: false, loi: 'ma-may' } },
        { goi: 'docTin', vao: ['{"noiDung":"Có nhóm thanh niên tụ tập đua xe ở đường Lê Lợi","maMay":"may-ab12cd34","sdt":"+84 938 271 645","luc":1}'], ra: { ok: true, tin: { noiDung: 'Có nhóm thanh niên tụ tập đua xe ở đường Lê Lợi', maMay: 'may-ab12cd34', sdt: '0938271645', luc: 1 } } },
        { goi: 'docTin', vao: ['{"noiDung":"Có nhóm thanh niên tụ tập đua xe ở đường Lê Lợi","maMay":"may-ab12cd34","sdt":"0412345678","luc":1}'], ra: { ok: false, loi: 'sdt' } },
        { goi: 'docTin', vao: ['{"noiDung":"Có nhóm thanh niên tụ tập đua xe ở đường Lê Lợi","maMay":"may-ab12cd34","sdt":"","luc":1}'], ra: { ok: true, tin: { noiDung: 'Có nhóm thanh niên tụ tập đua xe ở đường Lê Lợi', maMay: 'may-ab12cd34', sdt: null, luc: 1 } } },
        { goi: 'docTin', vao: ['{"noiDung":"Có nhóm thanh niên tụ tập đua xe ở đường Lê Lợi","maMay":"may-ab12cd34","luc":1,"mucKhan":"khan-cap","laCanBo":true}'], ra: { ok: true, tin: { noiDung: 'Có nhóm thanh niên tụ tập đua xe ở đường Lê Lợi', maMay: 'may-ab12cd34', sdt: null, luc: 1 } }, bao: 'Chỉ chép các khoá được phép; mucKhan do trình duyệt gửi phải rơi lại.' },
        { goi: 'docTin', vao: ['{"__proto__":{"maMay":"may-ab12cd34"},"noiDung":"Có nhóm thanh niên tụ tập đua xe ở đường Lê Lợi","luc":1}'], ra: { ok: false, loi: 'ma-may' }, bao: '__proto__ trong JSON chỉ là một khoá thường; maMay vẫn thiếu.' },
        { goi: 'docTin', vao: ['{"noiDung":"Có nhóm thanh niên tụ tập đua xe ở đường Lê Lợi","maMay":"may-ab12cd34","luc":"hôm nay"}'], ra: { ok: false, loi: 'luc' } },
        { goi: 'thuCat', vao: [], ra: 2000, bao: 'Dài hơn trần thì cắt, không từ chối.' },
        { goi: 'thuNfc', vao: [], ra: true, bao: 'Đưa nội dung về NFC.' }
      ] },
    { k: 'thu', id: '37t2', loai: 'js',
      de: 'Phần 2/3: viết `taoBoLoc({ toiDa, cuaSoMs })` trả về `{ xet(tin) }`, với `tin` là `{ noiDung, maMay, luc }`. Hàm `doTuongDong` có sẵn. `xet` làm theo thứ tự:\n\n1. **Tần suất** theo `maMay`, cửa sổ cố định như [[34]]: hết lượt → `{ ketQua: \'chan\', lyDo: \'qua-nhanh\' }`.\n2. **Trùng lặp** với các tin trong lịch sử có `luc` trong vòng 24 giờ trước (`h.luc > tin.luc - 86_400_000`): cùng `maMay` và độ giống từ `0.75` → `{ ketQua: \'chan\', lyDo: \'trung\' }`. Khác `maMay` và độ giống từ `0.85` thì đếm.\n3. Có ít nhất một tin khác máy giống → `{ ketQua: \'danh-dau\', soGiong: <số đếm được> }`, không thì `{ ketQua: \'nhan\' }`.\n4. Chỉ tin **không bị chặn** mới được thêm vào lịch sử.\n\nHàm `kichBan` ở cuối dùng để chấm: giữ nguyên.',
      mau: BO_DAU + '\n' + TUONG_DONG + '\n' + ma`
        function taoBoLoc({ toiDa, cuaSoMs }) {
          const lichSu = [];
          return {
            xet(tin) {
              lichSu.push(tin);
              return { ketQua: 'nhan' };
            },
          };
        }
      ` + '\n' + CHAM_37T2,
      giai: BO_DAU + '\n' + TUONG_DONG + '\n' + ma`
        function taoBoLoc({ toiDa, cuaSoMs }) {
          const dem = new Map();     // maMay -> { so, hetHan }
          const lichSu = [];         // { noiDung, maMay, luc } của tin đã nhận

          function conLuot(maMay, bayGio) {
            const o = dem.get(maMay);
            if (!o || o.hetHan <= bayGio) { dem.set(maMay, { so: 1, hetHan: bayGio + cuaSoMs }); return true; }
            if (o.so < toiDa) { o.so += 1; return true; }
            return false;
          }

          return {
            xet(tin) {
              if (!conLuot(tin.maMay, tin.luc)) return { ketQua: 'chan', lyDo: 'qua-nhanh' };

              let soGiong = 0;
              for (const h of lichSu) {
                if (h.luc <= tin.luc - 86_400_000) continue;
                const diem = doTuongDong(tin.noiDung, h.noiDung);
                if (h.maMay === tin.maMay && diem >= 0.75) return { ketQua: 'chan', lyDo: 'trung' };
                if (h.maMay !== tin.maMay && diem >= 0.85) soGiong++;
              }

              lichSu.push({ noiDung: tin.noiDung, maMay: tin.maMay, luc: tin.luc });
              return soGiong > 0 ? { ketQua: 'danh-dau', soGiong } : { ketQua: 'nhan' };
            },
          };
        }
      ` + '\n' + CHAM_37T2,
      giai_thich: 'Đọc kết quả của `kichBan` theo từng dòng: tin đầu nhận; cùng máy gửi lại chỉ thêm “!!!” thì chuẩn hoá mạnh ra y hệt, bị chặn vì trùng; máy khác gửi cùng nội dung chỉ bị đánh dấu (có thể là hàng xóm cùng thấy); lượt thứ tư của máy đầu trong một phút bị chặn vì quá nhanh, và vì bị chặn nên **không** vào lịch sử; sang cửa sổ mới, đúng nội dung đó được nhận vì không có bản nào trong lịch sử để trùng. Sau 25 giờ, mọi tin cũ đã ra khỏi khung so. Kiểm tần suất đứng trước vì nó rẻ (một lần tra `Map`), còn so trùng phải duyệt cả lịch sử. Bản thật còn giới hạn số dòng lấy ra để so.',
      goi_y: ['Phần tần suất chính là `taoBoDem` của [[34]], đặt trong một hàm `conLuot(maMay, bayGio)`.', 'Bỏ qua tin cũ: `if (h.luc <= tin.luc - 86_400_000) continue;`.', 'Chỉ `lichSu.push(...)` sau khi đã chắc không chặn.'],
      kiem: [
        { goi: 'kichBan', vao: [], ra: [
          { ketQua: 'nhan' },
          { ketQua: 'chan', lyDo: 'trung' },
          { ketQua: 'danh-dau', soGiong: 1 },
          { ketQua: 'nhan' },
          { ketQua: 'chan', lyDo: 'qua-nhanh' },
          { ketQua: 'nhan' },
          { ketQua: 'nhan' }
        ], bao: 'Thứ tự: tần suất, rồi trùng lặp 24 giờ; lượt bị chặn không vào lịch sử.' }
      ] },
    { k: 'thu', id: '37t3', loai: 'js',
      de: 'Phần 3/3: hàng chờ của cán bộ. `coTuKhoa` (khớp trọn tiếng) và hai danh sách từ khoá có sẵn. Viết:\n\n- `mucKhan(noiDung)`: có từ khoá trong `KHAN_CAP` → `\'khan-cap\'`; không thì có trong `QUAN_TRONG` → `\'quan-trong\'`; còn lại `\'thuong\'`.\n- `xepHang(dsTin)`: mỗi tin là `{ ma, noiDung, luc }`. Trả về mảng **mới** gồm `{ ma, muc }`, sắp: khẩn cấp trước, rồi quan trọng, rồi thường; cùng mức thì `luc` nhỏ hơn (tin cũ hơn) trước. **Không** được đổi thứ tự mảng truyền vào.\n\nHàm `khongDoiGoc` ở cuối dùng để chấm: giữ nguyên.',
      mau: BO_DAU + '\n' + KHOP_TIENG + '\n' + ma`
        function mucKhan(noiDung) {
          return boDau(noiDung).includes('cuop') ? 'khan-cap' : 'thuong';
        }

        function xepHang(dsTin) {
          return dsTin.sort((a, b) => a.luc - b.luc).map((t) => ({ ma: t.ma, muc: mucKhan(t.noiDung) }));
        }
      ` + '\n' + CHAM_37T3,
      giai: BO_DAU + '\n' + KHOP_TIENG + '\n' + MUC_KHAN_GIAI + '\n' + ma`
        const THU_TU = { 'khan-cap': 0, 'quan-trong': 1, 'thuong': 2 };

        function xepHang(dsTin) {
          return dsTin
            .map((t) => ({ ma: t.ma, muc: mucKhan(t.noiDung), luc: t.luc }))
            .sort((a, b) => THU_TU[a.muc] - THU_TU[b.muc] || a.luc - b.luc)
            .map(({ ma, muc }) => ({ ma, muc }));
        }
      ` + '\n' + CHAM_37T3,
      giai_thich: '`.map` trước đã tạo một mảng mới, nên `.sort` sau đó không chạm vào mảng gốc ([[31]]). Hàm so sánh dùng `||`: hiệu mức bằng 0 (cùng mức) thì mới xét tới hiệu thời gian. Đổi mức thành con số qua `THU_TU` để so được; so chuỗi `\'khan-cap\' < \'quan-trong\'` thì tình cờ đúng theo bảng chữ cái, nhưng thêm một mức mới là sai. Ca “hoa hoang”: tìm chuỗi con thì `hoa hoang` chứa `hoa hoan` và một bãi đất mọc hoa dại bị xếp lên trên cả tin cướp giật; khớp trọn tiếng thì không.',
      goi_y: ['`mucKhan`: `KHAN_CAP.some((k) => coTuKhoa(noiDung, k))`.', 'Sắp: `(a, b) => THU_TU[a.muc] - THU_TU[b.muc] || a.luc - b.luc`.', 'Giữ mảng gốc: `.map(...)` trước, `.sort(...)` sau.'],
      kiem: [
        { goi: 'mucKhan', vao: ['Đường tối, vừa có cướp giật túi xách'], ra: 'khan-cap' },
        { goi: 'mucKhan', vao: ['Có hoả hoạn ở dãy trọ cuối hẻm 12'], ra: 'khan-cap', bao: 'Bỏ dấu “hoả hoạn” thành “hoa hoan”.' },
        { goi: 'mucKhan', vao: ['Tôi bị lừa đảo qua mạng'], ra: 'quan-trong' },
        { goi: 'mucKhan', vao: ['Bãi đất trống mọc đầy hoa hoang, có người đổ rác'], ra: 'thuong', bao: '“hoa hoang” không phải “hoả hoạn”: khớp trọn tiếng.' },
        { goi: 'xepHang', vao: [[
          { ma: 'A1', noiDung: 'Xin hỏi thủ tục đăng ký tạm trú', luc: 100 },
          { ma: 'B2', noiDung: 'Có kẻ trộm cắp xe máy ở chợ', luc: 300 },
          { ma: 'C3', noiDung: 'Đang có cướp giật ở ngã tư, kẻ gian đi xe đen', luc: 400 },
          { ma: 'D4', noiDung: 'Tôi xin bổ sung thông tin về vụ lừa đảo qua mạng', luc: 200 },
          { ma: 'E5', noiDung: 'Có hoả hoạn ở dãy trọ cuối hẻm 12', luc: 500 },
          { ma: 'F6', noiDung: 'Tôi đã gặp cán bộ khu vực nhưng chưa rõ', luc: 50 }
        ]], ra: [
          { ma: 'C3', muc: 'khan-cap' },
          { ma: 'E5', muc: 'khan-cap' },
          { ma: 'D4', muc: 'quan-trong' },
          { ma: 'B2', muc: 'quan-trong' },
          { ma: 'F6', muc: 'thuong' },
          { ma: 'A1', muc: 'thuong' }
        ], bao: 'Khẩn trước; cùng mức thì tin cũ trước.' },
        { goi: 'khongDoiGoc', vao: [], ra: ['A1', 'B2', 'C3'], bao: 'Không được sắp trên mảng gốc.' }
      ] },
    { k: 'may', tieu: 'So bộ lọc mini với bản thật', buoc: [
      'Liệt kê các bước của route gửi tin: `grep -n "// [0-9])" server/src/routes/submissions.js`. Đối chiếu với sơ đồ bộ lọc mini: bước nào bản mini chưa có?',
      'Tìm những chỗ máy chủ quyết định “bộ lọc lỗi thì không chặn”: `grep -rn "KHÔNG được chặn\\|không chặn" server/src/lib/duplicate.js server/src/routes/submissions.js`. Đọc từng chỗ: lớp nào được cho qua khi lỗi, lớp nào không?',
      'Ghép ba bài hôm nay thành một tệp, tự nghĩ mười tin (có tin bình thường, tin gõ bừa, tin gửi lại, tin không dấu, tin có số điện thoại viết đủ kiểu) và chạy qua bộ lọc. Ghi lại tin nào bị xử lý khác điều bạn mong.',
      'Mở trang gửi phản ánh của dự án (bản chạy thử ở máy bạn), gõ một nội dung gõ bừa rồi bấm gửi. F12 → Network: mã trạng thái là gì, câu trả về là gì?'
    ] },
    { k: 'tu-luan', id: '37-adr-bo-loc', de: 'Viết một ADR ngắn (dưới 250 chữ) cho bộ lọc mini của bạn: (1) các lớp và thứ tự, kèm một câu lý do cho thứ tự đó; (2) với **mỗi** lớp: khi chính lớp đó gặp lỗi thì hệ thống làm gì (cho qua hay từ chối), và vì sao; (3) một tình huống chặn nhầm bạn lường trước, và cách bạn giảm thiệt hại cho người dân bị chặn nhầm.',
      goi_y: 'Đạt khi: (1) nêu đúng thứ tự đọc dữ liệu → kiểm rẻ trong bộ nhớ → kiểm đắt cần kho lưu → ghi, với lý do “rẻ trước đắt sau, chặn trước khi ghi”. (2) Phân biệt được: lớp đọc và kiểm hình dạng **không** được cho qua khi lỗi (dữ liệu sai thì mọi lớp sau đọc sai); các lớp chống rác là lớp phụ, lỗi thì cho qua và ghi cảnh báo, vì tài sản cần bảo vệ là kênh báo tin. (3) Ví dụ đạt: người dân gửi lại vì tưởng lần đầu chưa tới, bị chặn “trùng”: câu dặn nói rõ tin trước **đã** được nhận và dùng mã tra cứu nào để theo dõi; hay một tin tố giác lừa đảo đầy số tài khoản bị chấm gõ bừa: cần hai dấu hiệu mới chặn, và câu dặn nói đúng dấu hiệu để họ sửa. Điểm cộng: ghi rõ đánh đổi đã chấp nhận, như chú thích trong `chan-spam.js`.' }
  ],
  kiem: [
    { id: '37a', hoi: 'Thứ tự các bước trong route gửi tin thật theo nguyên tắc nào?', chon: ['Theo bảng chữ cái tên hàm', 'Bước nào viết trước thì chạy trước', 'Rẻ trước đắt sau, và chặn trước khi ghi: chưa qua hết kiểm thì chưa lưu gì', 'Ngẫu nhiên, để kẻ phá không đoán được'], dung: 2, giai: 'Tin rác bị chặn sớm không tốn câu truy vấn CSDL nào.' },
    { id: '37b', hoi: 'Vì sao `docTin` chép từng khoá được phép sang một đối tượng mới, thay vì dùng nguyên đối tượng từ `JSON.parse`?', chon: ['Để mọi khoá lạ (như `mucKhan` do trình duyệt tự đặt, hay `__proto__`) rơi lại: allow-list', 'Cho nhanh hơn', 'Vì `JSON.parse` trả về đối tượng chỉ đọc', 'Để đổi tên khoá cho đẹp'], dung: 0, giai: 'Luật 5: liệt kê cái được phép.' },
    { id: '37c', hoi: 'Tin gõ bừa và tin gửi quá nhanh lần lượt nhận mã trạng thái nào?', chon: ['500 và 500', '200 và 200', '403 và 404', '400 (sửa nội dung rồi gửi lại) và 429 (đừng gửi lại ngay)'], dung: 3, giai: 'Mã trạng thái nói đúng loại lỗi để trình duyệt hiện đúng hướng dẫn.' },
    { id: '37d', hoi: 'Hai máy khác nhau gửi cùng một nội dung. Bộ lọc mini làm gì?', chon: ['Chặn cả hai', 'Nhận tin thứ hai và đánh dấu cho cán bộ: có thể là hai người cùng thấy một vụ', 'Chặn tin thứ hai', 'Xoá tin thứ nhất'], dung: 1, giai: 'Cùng máy mới chặn.' },
    { id: '37e', hoi: '`boLoc.xet` ném lỗi giữa chừng (ở bản thật: CSDL bận). `locTin` làm gì?', chon: ['Trả 500', 'Cho tin qua, ghi `bo-loc-loi` vào cảnh báo của nhật ký', 'Thử lại mãi tới khi được', 'Chặn tin cho chắc'], dung: 1, giai: 'Lớp phụ lỗi thì không được chặn kênh báo tin.' },
    { id: '37f', hoi: 'Vì sao phần `nhatKy` không chép nội dung tin hay số điện thoại?', chon: ['Cho nhật ký ngắn', 'Vì nội dung quá dài', 'Vì cán bộ không cần', 'Nhật ký được nhiều người đọc và có thể lộ; nội dung tin có thể chứa danh tính người tố giác. Ghi quyết định và lý do là đủ để sửa lỗi'], dung: 3, giai: 'Tài sản cần bảo vệ nhất là danh tính người tố giác ([[65]]).' },
    { id: '37g', hoi: 'Vì sao `xepHang` không được gọi `.sort` thẳng trên mảng truyền vào?', chon: ['`.sort` đổi chính mảng gốc: nơi khác đang dùng mảng đó sẽ thấy thứ tự bị đổi ngầm', '`.sort` không chạy được trên mảng đối tượng', 'Vì `.sort` chậm', 'Không có lý do'], dung: 0, giai: '`.map` trước để có mảng mới, rồi mới `.sort`.' },
    { id: '37h', hoi: 'Bộ lọc mini đếm lượt trong bộ nhớ một tiến trình. Hạn chế so với bản thật?', chon: ['Không có hạn chế', 'Chạy chậm hơn', 'Khởi động lại là quên, nhiều tiến trình đếm riêng, hai yêu cầu song song có thể cùng lọt; bản thật đếm trong CSDL bằng một câu UPDATE có điều kiện', 'Không đếm được tiếng Việt'], dung: 2, giai: 'Luật 6: mọi giới hạn đếm phải atomic ([[72]]).' }
  ],
  them: [
    { k: 'thu', id: '37u', loai: 'js', cao: true,
      de: 'Thử thách: ghép cả ba lớp thành `locTin(chuoi, boLoc, chamGoBua = diemGoBua)`, trả `{ status, nguoiDan, nhatKy }`. Mọi hàm và câu chữ khác có sẵn. Theo đúng thứ tự:\n\n1. `docTin(chuoi)` lỗi → `{ status: 400, nguoiDan: CAU_LOI[loi], nhatKy: { loi } }`.\n2. `chamGoBua(noiDung)` từ 60 điểm → `{ status: 400, nguoiDan: CAU_GO_BUA, nhatKy: { loi: \'go-bua\', diem } }`. Nếu `chamGoBua` **ném lỗi**: coi như 0 điểm và thêm `\'go-bua-loi\'` vào danh sách cảnh báo.\n3. `boLoc.xet(tin)` trả `ketQua: \'chan\'` → `{ status: 429, nguoiDan: CAU_429[lyDo], nhatKy: { loi: lyDo } }`; `lyDo` lạ thì dùng `CAU_429.chung`. Nếu `xet` **ném lỗi**: coi như nhận, thêm `\'bo-loc-loi\'` vào cảnh báo.\n4. Còn lại → `{ status: 201, nguoiDan: CAU_NHAN, nhatKy: { muc, danhDau, canhBao } }`, với `muc = mucKhan(noiDung)`, `danhDau` là `ketQua === \'danh-dau\'`, `canhBao` là mảng cảnh báo (có thể rỗng).\n\n`nhatKy` **không bao giờ** chứa nội dung tin. Hai hàm `kichBan`, `kichBanCau` ở cuối dùng để chấm: giữ nguyên.',
      mau: BO_DAU + '\n' + DOC_TIN_GIAI + '\n' + KHOP_TIENG + '\n' + MUC_KHAN_GIAI + '\n' + CO_SAN_37U + '\n' + ma`
        function locTin(chuoi, boLoc, chamGoBua = diemGoBua) {
          const d = docTin(chuoi);
          const kq = boLoc.xet(d.tin);
          return { status: 200, nguoiDan: CAU_NHAN, nhatKy: { noiDung: d.tin.noiDung, kq } };
        }
      ` + '\n' + CHAM_37U,
      giai: BO_DAU + '\n' + DOC_TIN_GIAI + '\n' + KHOP_TIENG + '\n' + MUC_KHAN_GIAI + '\n' + CO_SAN_37U + '\n' + LOC_TIN_GIAI + '\n' + CHAM_37U,
      giai_thich: 'Mã mẫu có năm lỗi đáng giá: không xử lý `docTin` thất bại (đọc `d.tin.noiDung` của `undefined` là ném lỗi); bỏ qua lớp gõ bừa; để lỗi của bộ lọc phụ làm hỏng cả yêu cầu; trả 200 thay vì 201 cho việc **tạo mới**; và chép nội dung tin vào nhật ký. Lời giải phân biệt hai loại lớp: lớp đọc dữ liệu thất bại thì từ chối (dữ liệu sai thì không có gì để lọc tiếp), còn lớp chống rác thất bại thì cho qua và **ghi lại**. Tham số `chamGoBua` có giá trị mặc định là cách tiêm phụ thuộc của [[30]]: chạy thật dùng bộ chấm thật, kiểm thử truyền vào một bộ chấm hỏng để chứng minh đường lỗi chạy đúng. `?? CAU_429.chung`: bộ lọc sau này thêm một lý do mới thì người dân vẫn nhận một câu có nghĩa, không phải `undefined`.',
      goi_y: ['Bước 2: `let diem = 0; try { diem = chamGoBua(d.tin.noiDung); } catch { canhBao.push(\'go-bua-loi\'); }`.', 'Bước 3: `let kq = { ketQua: \'nhan\' }; try { kq = boLoc.xet(d.tin); } catch { canhBao.push(\'bo-loc-loi\'); }`.', 'Câu 429: `CAU_429[kq.lyDo] ?? CAU_429.chung`.'],
      kiem: [
        { goi: 'kichBan', vao: [], ra: [
          [400, { loi: 'json' }],
          [400, { loi: 'go-bua', diem: 80 }],
          [429, { loi: 'trung' }],
          [201, { muc: 'thuong', danhDau: true, canhBao: [] }],
          [201, { muc: 'thuong', danhDau: false, canhBao: ['bo-loc-loi'] }],
          [201, { muc: 'thuong', danhDau: false, canhBao: ['go-bua-loi'] }],
          [201, { muc: 'khan-cap', danhDau: false, canhBao: [] }]
        ], bao: 'Đúng thứ tự lớp; lớp phụ lỗi thì cho qua và ghi cảnh báo; nhật ký không chép nội dung.' },
        { goi: 'kichBanCau', vao: [], ra: [
          'Gửi chưa được do dữ liệu bị hỏng trên đường truyền. Bà con bấm Gửi lại.',
          'Bà con gửi hơi nhanh. Vui lòng thử lại sau ít phút. Việc khẩn cấp, gọi 113.',
          'Hệ thống tạm chưa nhận thêm từ máy này. Vui lòng thử lại sau. Việc khẩn cấp, gọi 113.',
          'Đã nhận ý kiến của bà con.'
        ], bao: 'Lý do chặn lạ vẫn phải có câu dặn có nghĩa.' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'OWASP: kiểm dữ liệu đầu vào (tiếng Anh)', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html', loai: 'doc' },
      { ten: 'javascript.info: kiểm thử tự động', url: 'https://javascript.info/testing-mocha', loai: 'bai' },
      { ten: 'MDN: mã trạng thái HTTP (tiếng Anh)', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Status', loai: 'doc' },
      { ten: 'Tìm video: “input validation pipeline JavaScript”', url: 'https://www.youtube.com/results?search_query=input+validation+javascript+server', loai: 'video' }
    ] }
  ]
};
