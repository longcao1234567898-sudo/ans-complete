'use strict';
const { ma } = require('../../cong-cu');

/* ---------- 85t: nhận dạng tệp theo chữ ký ---------- */
const CO_SAN_85T = ma`
  // Có sẵn: đuôi tệp Office có macro (chặn theo tên trước khi đọc nội dung)
  const DUOI_CAM = ['.docm', '.dotm', '.xlsm', '.xlsb', '.pptm'];
  // Có sẵn: đổi chuỗi thành mảng byte để thử (mỗi ký tự một byte)
  const byteCua = (s) => Array.from(s, (c) => c.charCodeAt(0));
`;

const GIAI_85T = ma`
  const chu = (b, tu, den) => String.fromCharCode(...b.slice(tu, den));

  /* Allow-list theo NỘI DUNG: tên tệp không quyết định loại */
  const LOAI = [
    { ten: 'JPEG', khop: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
    { ten: 'PNG', khop: (b) => [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((x, i) => b[i] === x) },
    { ten: 'GIF', khop: (b) => chu(b, 0, 4) === 'GIF8' },
    { ten: 'WebP', khop: (b) => chu(b, 0, 4) === 'RIFF' && chu(b, 8, 12) === 'WEBP' },
    { ten: 'PDF', khop: (b) => chu(b, 0, 4) === '%PDF' },
    { ten: 'Word (docx)', khop: (b) => b[0] === 0x50 && b[1] === 0x4b && (b[2] === 0x03 || b[2] === 0x05) && (b[3] === 0x04 || b[3] === 0x06) },
    { ten: 'Word (doc)', khop: (b) => b[0] === 0xd0 && b[1] === 0xcf && b[2] === 0x11 && b[3] === 0xe0 }
  ];

  function nhanDang(byte, tenTep) {
    const ten = String(tenTep ?? '').toLowerCase();
    if (DUOI_CAM.some((d) => ten.endsWith(d))) return { hopLe: false, lyDo: 'Không nhận tệp Office có macro.' };
    if (!Array.isArray(byte) || byte.length < 8) return { hopLe: false, lyDo: 'Không đọc được tệp.' };
    const loai = LOAI.find((l) => l.khop(byte));
    if (!loai) return { hopLe: false, lyDo: 'Không đúng định dạng được nhận.' };
    return { hopLe: true, loai: loai.ten };
  }
`;

const B = (s) => Array.from(Buffer.from(s, 'latin1'));
const DEM = '\0'.repeat(24);

/* ---------- 85t2: soi PDF theo tên ---------- */
const CO_SAN_85T2 = ma`
  // Có sẵn: tên tự chạy hoặc mở thứ bên ngoài (rút gọn từ dự án)
  const TEN_NGUY = new Set(['JavaScript', 'JS', 'Launch', 'AA', 'EmbeddedFile', 'EmbeddedFiles',
    'RichMedia', 'SubmitForm', 'ImportData', 'GoToR', 'GoToE', 'XFA']);
  // Có sẵn: tên được phép bên trong /OpenAction (chỉ dẫn "mở ở trang nào, cỡ nào")
  const TEN_DICH = new Set(['XYZ', 'Fit', 'FitH', 'FitV', 'FitR', 'FitB', 'FitBH', 'FitBV']);
  const TEN_GOTO = new Set([...TEN_DICH, 'Type', 'Action', 'S', 'GoTo', 'D']);

  // Có sẵn: cắt phần ngoặc cân bằng mở bằng mo ở đầu chu; không đóng thì null
  function catNgoac(chu, mo, dong) {
    let sau = 0;
    for (let i = 0; i < chu.length; i += 1) {
      if (chu.startsWith(mo, i)) { sau += 1; i += mo.length - 1; } else if (chu.startsWith(dong, i)) {
        sau -= 1; i += dong.length - 1;
        if (sau === 0) return chu.slice(0, i + 1);
      }
    }
    return null;
  }
  // Có sẵn: chỉ lấy phần tên, để thử cacTen
  const tenThoi = (chu) => cacTen(chu).map((t) => t.ten);
`;

const GIAI_85T2 = ma`
  /* Tên PDF: dấu / rồi tới ký tự phân cách hoặc khoảng trắng (ISO 32000-1 §7.2.2) */
  const TEN_PDF = /\/([^\0\t\n\f\r ()<>[\]{}/%]*)/g;
  const giaiTen = (t) => t.replace(/#([0-9A-Fa-f]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));

  function cacTen(chu) {
    const ra = [];
    for (const m of String(chu).matchAll(TEN_PDF)) ra.push({ ten: giaiTen(m[1]), cuoi: m.index + m[0].length });
    return ra;
  }

  function openActionAnToan(giaTri) {
    const v = giaTri.replace(/^[\0\t\n\f\r ]+/, '');
    if (v.startsWith('[')) {
      const mang = catNgoac(v, '[', ']');
      return mang !== null && cacTen(mang).every((t) => TEN_DICH.has(t.ten));
    }
    if (v.startsWith('<<')) {
      const dict = catNgoac(v, '<<', '>>');
      if (dict === null) return false;
      const ten = cacTen(dict);
      return ten.every((t) => TEN_GOTO.has(t.ten)) && ten.some((t, i) => t.ten === 'S' && ten[i + 1]?.ten === 'GoTo');
    }
    return false;                                  // tham chiếu hay thứ lạ: không tự xét được thì chặn
  }

  function soiPdf(chu) {
    const s = String(chu);
    for (const t of cacTen(s)) {
      if (TEN_NGUY.has(t.ten)) return 'nguy';
      if (t.ten === 'OpenAction' && !openActionAnToan(s.slice(t.cuoi))) return 'nguy';
    }
    return null;
  }
`;

/* ---------- 85u: nhận tệp đính kèm ---------- */
const NEN_85U = ma`
  // ---- phần có sẵn, không cần sửa ----
  const express = require('express');

  const GIOI_HAN_BYTE = 3000;        // bài tập để nhỏ cho dễ thử; dự án tính bằng MB
  const SO_TEP_TOI_DA = 3;
  const DUOI_CAM = ['.docm', '.dotm', '.xlsm', '.xlsb', '.pptm'];

  /* Allow-list theo chữ ký nhị phân; anh: true là ảnh */
  const LOAI = [
    { ten: 'JPEG', mime: 'image/jpeg', anh: true, khop: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
    { ten: 'PNG', mime: 'image/png', anh: true, khop: (b) => [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((x, i) => b[i] === x) },
    { ten: 'PDF', mime: 'application/pdf', anh: false, khop: (b) => b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 },
    { ten: 'Word (docx)', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', anh: false,
      khop: (b) => b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04 }
  ];

  const DON = [];
  // ---- hết phần có sẵn ----
`;

const GIAI_85U = ma`
  const app = express();
  app.use(express.json());

  const DAU_DATA = /^data:[\w.+\/-]+;base64,/;

  function kiemMot(t, i) {
    const ten = typeof t?.ten === 'string' && t.ten ? t.ten.slice(0, 100) : 'Tệp ' + (i + 1);
    const data = t?.data;
    const bo = (lyDo) => ({ ok: false, ten, lyDo });
    if (typeof data !== 'string' || !DAU_DATA.test(data)) return bo('Không phải tệp hợp lệ.');

    /* 1. Kích thước: ước từ độ dài base64, TRƯỚC khi giải mã (rẻ nhất) */
    const phay = data.indexOf(',');
    if (Math.floor((data.length - phay - 1) * 0.75) > GIOI_HAN_BYTE) return bo('Tệp quá lớn.');

    /* 2. Đuôi có macro: chặn theo tên để báo đúng lý do */
    if (DUOI_CAM.some((d) => ten.toLowerCase().endsWith(d))) return bo('Tệp Office có macro không được nhận.');

    /* 3. Chữ ký: chỉ giải mã đoạn đầu */
    let b;
    try {
      b = Array.from(atob(data.slice(phay + 1, phay + 1 + 24)), (c) => c.charCodeAt(0));
    } catch {
      return bo('Không đọc được tệp.');
    }
    if (b.length < 8) return bo('Không đọc được tệp.');
    const loai = LOAI.find((l) => l.khop(b));
    if (!loai) return bo('Không đúng định dạng được nhận.');
    return { ok: true, ten, loai };
  }

  app.post('/api/gui', (req, res) => {
    const body = req.body || {};
    if (typeof body.noiDung !== 'string' || !body.noiDung.trim()) {
      return res.status(400).json({ error: 'Thiếu nội dung.' });
    }
    const nhan = [];
    const khongNhan = [];
    let tep = [];
    if (Array.isArray(body.tep)) tep = body.tep;
    else if (body.tep !== undefined && body.tep !== null) khongNhan.push({ ten: 'Tệp đính kèm', lyDo: 'Sai dạng.' });

    let coAnhNghi = false;
    tep.slice(0, SO_TEP_TOI_DA).forEach((t, i) => {
      const kq = kiemMot(t, i);
      if (!kq.ok) { khongNhan.push({ ten: kq.ten, lyDo: kq.lyDo }); return; }
      /* Tài liệu luôn chờ cán bộ xem; ảnh chờ xem khi trình duyệt báo nghi */
      const choXem = !kq.loai.anh || body.anhNghiNgo === true;
      if (kq.loai.anh && choXem) coAnhNghi = true;
      nhan.push({ ten: kq.ten, loai: kq.loai.ten, mime: kq.loai.mime, trang_thai: choXem ? 'cho_xem' : 'an_toan' });
    });
    if (tep.length > SO_TEP_TOI_DA) {
      khongNhan.push({ ten: 'Tệp thừa', lyDo: 'Chỉ nhận ' + SO_TEP_TOI_DA + ' tệp, bỏ ' + (tep.length - SO_TEP_TOI_DA) + ' tệp.' });
    }

    const don = { ma: DON.length + 1, trang_thai: coAnhNghi ? 'cho_duyet' : 'moi', nhan };
    DON.push(don);
    res.status(201).json({ ma: don.ma, trang_thai: don.trang_thai, nhan, khong_nhan: khongNhan });
  });

  app.listen(4000);
`;

const du = (mime, s) => `data:${mime};base64,${Buffer.from(s, 'latin1').toString('base64')}`;
const PDF = du('application/pdf', '%PDF-1.7\n1 0 obj << /Type /Catalog >> endobj\n');
const JPG = du('image/jpeg', '\xff\xd8\xff\xe0\0\x10JFIF' + '\0'.repeat(40));
const PNG_KHAI_JPG = du('image/jpeg', '\x89PNG\r\n\x1a\n' + '\0'.repeat(40));
const DOCX = du('application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'PK\x03\x04\x14\0' + '\0'.repeat(40));
const EXE_PDF = du('application/pdf', 'MZ\x90\0\x03\0\0\0' + '\0'.repeat(40));
const SVG_PNG = du('image/png', '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
const LON = du('image/png', '\x89PNG\r\n\x1a\n' + '\0'.repeat(3100));
const NGAN = du('image/png', '\x89PNG');
const HONG = 'data:image/png;base64,!!!!@@@@####$$$$%%%%^^^^';
const ND = 'Khiếu nại quyết định xử phạt, kèm giấy tờ.';
const GUI = (body) => ({ method: 'POST', url: '/api/gui', body });
const NHAN_PDF = (ten = 'quyet-dinh.pdf') => ({ ten, loai: 'PDF', mime: 'application/pdf', trang_thai: 'cho_xem' });

module.exports = {
  n: 85,
  muc_tieu: [
    'Nhận dạng tệp theo chữ ký nhị phân (allow-list theo nội dung), không theo đuôi tên hay kiểu tệp trình duyệt khai',
    'Hiểu vì sao tài liệu nguy hiểm hơn ảnh: macro trong Word, phần tự chạy trong PDF; soi PDF theo tên chứ không theo chuỗi con',
    'Dùng ba mức kết luận (an toàn, chờ xem, chặn) và không bao giờ mở tài liệu lạ trong phiên đăng nhập xem được danh tính',
    'Thấy vì sao việc đọc tệp lạ chạy trong tiến trình con không cầm khoá bí mật nào'
  ],
  hoc: [
    { k: 'p', t: 'Người tố giác thường có bằng chứng: ảnh hiện trường, đơn đã nộp, quyết định bị khiếu nại. Kênh tiếp nhận phải nhận được tệp. Nhưng mỗi tệp là **byte do người lạ chọn**, đi thẳng tới máy của cán bộ, đúng chỗ đang mở được danh tính người tố giác. Nên dự án kiểm tệp ở máy chủ, dù trình duyệt đã kiểm trước. Chú thích đầu `server/src/lib/anh-an-toan.js` ghi:' },
    { k: 'luat', t: '“Kiểm tra ở trình duyệt là để bà con biết sớm mà sửa. Kiểm tra ở máy chủ mới là thứ thật sự bảo vệ hệ thống.” Cùng ý với luật “Kiểm ở backend, luôn luôn.”: ai cũng gọi thẳng được API bằng một công cụ dòng lệnh, bỏ qua mọi lớp ở trình duyệt.' },

    { k: 'h', t: 'Ba mức kết luận' },
    { k: 'bang', dau: ['Mức', 'Khi nào', 'Hệ thống làm gì'], dong: [
      ['an toàn', 'đúng định dạng, không có dấu hiệu lạ', 'lưu bình thường'],
      ['chờ xem', 'nghi về **nội dung** (trình duyệt báo ảnh nhạy cảm), hoặc là tài liệu', 'vẫn lưu, đánh dấu chờ cán bộ xem, không hiện ra ngoài'],
      ['chặn', 'chắc chắn về **kỹ thuật**: tệp giả mạo, có mã thực thi, quá cỡ', 'không lưu, báo lý do cho người gửi']
    ] },
    { k: 'p', t: 'Vì sao không chỉ có “chặn” và “cho qua”? Máy không phán đoán chắc được nội dung một tấm ảnh. Chú thích nói thẳng cái giá: chặn nhầm ảnh bằng chứng của người tố giác còn tai hại hơn cho lọt một ảnh xấu, vì mất luôn nguồn tin. Nên máy chỉ tự chặn khi chắc về kỹ thuật; còn nghi ngờ về nội dung thì để người quyết. Tệp bị chặn không biến mất trong im lặng: người gửi được báo lý do từng tệp ([[83]]).' },

    { k: 'h', t: 'Chữ ký tệp: nội dung quyết định, không phải tên' },
    { k: 'p', t: 'Đổi `virus.exe` thành `don.pdf` là mẹo cũ nhất mà vẫn hiệu quả. Đuôi tên do người gửi đặt; kiểu tệp trong `data:image/png;base64,…` cũng do trình duyệt (hay kẻ gửi) khai. Thứ duy nhất khó giả là **vài byte đầu tệp**, gọi là chữ ký (magic bytes): mỗi định dạng mở đầu bằng một dãy cố định.' },
    { k: 'bang', dau: ['Định dạng', 'Byte đầu (hex)', 'Nhìn như chữ'], dong: [
      ['JPEG', '`FF D8 FF`', '—'],
      ['PNG', '`89 50 4E 47 0D 0A 1A 0A`', '`.PNG....`'],
      ['GIF', '`47 49 46 38`', '`GIF8`'],
      ['WebP', '`52 49 46 46` … byte 8–11 là `57 45 42 50`', '`RIFF....WEBP`'],
      ['PDF', '`25 50 44 46`', '`%PDF`'],
      ['Word .docx (thực chất là ZIP)', '`50 4B 03 04`', '`PK..`'],
      ['Word .doc đời cũ', '`D0 CF 11 E0 A1 B1 1A E1`', '—']
    ] },
    { k: 'ds', t: [
      '“Allow-list, không deny-list.”: dự án **liệt kê định dạng được nhận**, cái gì không khớp thì chặn. Không cố liệt kê mọi định dạng xấu.',
      '**Không có SVG** trong danh sách ảnh: SVG là XML, chứa được thẻ `<script>` và chạy mã khi mở trực tiếp.',
      'Chữ ký cần đủ dài: `RIFF` một mình còn là tệp âm thanh WAV, video AVI. WebP phải khớp cả `WEBP` ở byte 8.',
      'Kiểu tệp lưu xuống lấy từ **chữ ký**, không lấy từ thứ trình duyệt khai. Tệp khai `image/jpeg` mà nội dung là PNG thì lưu là PNG.'
    ] },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/anh-an-toan.js (rút gọn)
      const DINH_DANG = [
        { ten: 'JPEG', mime: 'image/jpeg', khop: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
        { ten: 'PNG',  mime: 'image/png',  khop: (b) => b[0] === 0x89 && b[1] === 0x50 && /* … đủ 8 byte */ b[7] === 0x0a },
        { ten: 'WebP', mime: 'image/webp', khop: (b) => chuoi(b, 0, 4) === 'RIFF' && chuoi(b, 8, 12) === 'WEBP' },
        // …
      ];
      const dd = DINH_DANG.find((d) => d.khop(buf));
      if (!dd) return { trangThai: 'blocked', lyDo: 'Nội dung tệp không khớp bất kỳ định dạng ảnh nào — nghi tệp giả mạo đuôi ảnh.' };
    ` },
    { k: 'p', t: 'Sau chữ ký, ảnh còn qua hai lớp phụ: quét đoạn đầu và đoạn cuối tệp tìm dấu vết mã (`<script`, `<?php`, `onerror=`…), và tìm gói nén nối đuôi (`PK`, `Rar!`, `7z`). Một tệp vừa là ảnh hợp lệ vừa là trang HTML hay tệp nén gọi là **polyglot**. Để ý: lớp quét dấu vết là một danh sách cấm. Nó chỉ là lớp **thêm**, đứng sau allow-list chữ ký; tự nó không đủ.' },
    { k: 'meo', t: 'Trình duyệt của người dân còn vẽ lại ảnh qua `canvas` rồi nén thành JPEG trước khi gửi. Vẽ lại chỉ giữ điểm màu, nên phần chú thích nhét mã hay đuôi nối thêm rơi mất. Đó là tiện ích (ảnh nhẹ hơn, sạch hơn), **không** phải lớp bảo vệ: kẻ xấu không đi qua trang của bạn.' },

    { k: 'h', t: 'Tài liệu nguy hiểm hơn ảnh nhiều' },
    { k: 'p', t: 'Ảnh chỉ là điểm màu. PDF chạy được JavaScript, mở được trang web, nhúng được tệp khác. Word chạy được macro VBA, đường lây mã độc phổ biến nhất vào máy cơ quan suốt nhiều năm. `server/src/lib/tai-lieu-an-toan.js` kiểm theo thứ tự này:' },
    { k: 'so', t: [
      '**Kích thước**, ước từ độ dài chuỗi base64, trước khi giải mã. Kiểm trước vì rẻ nhất.',
      '**Đuôi có macro** (`.docm`, `.xlsm`…), chặn theo tên **trước** khi đọc nội dung. Lý do ghi trong mã: đặt sau thì tệp `.docm` ngắn bị báo “không đọc được tệp”, bà con tưởng tệp hỏng.',
      '**Chữ ký nhị phân**: chỉ PDF, `.docx`, `.doc`.',
      '**Word có macro**: `.docx` là tệp nén; liệt kê mục lục, không phân biệt hoa thường; phải có `word/document.xml` (không thì là tệp nén đổi tên); có `vbaProject.bin` hay thư mục macro là chặn. `.doc` đời cũ cất macro trong kho tên `Macros`, nên đọc thư mục của tệp; **đọc không được thì chặn**.',
      '**PDF có phần tự chạy**: soi theo tên (mục dưới).'
    ] },
    { k: 'p', t: 'Tài liệu nhận rồi vẫn lưu ở mức **chờ xem**: máy không bao giờ kết luận một tài liệu là “an toàn”.' },

    { k: 'h', t: 'Soi PDF theo tên, không theo chuỗi con' },
    { k: 'p', t: 'Trong PDF, mọi khoá và hành động là một **tên**: dấu `/` rồi tới ký tự phân cách. `/S /JavaScript /JS (…)` là “chạy đoạn mã này”; `/OpenAction` là “làm gì khi mở tệp”; `/AA` là hành động tự chạy theo sự kiện; `/Launch` mở chương trình khác. Bản kiểm cũ của dự án tìm **chuỗi con** `"/AA"`, `"/OpenAction"` trên byte thô. Chú thích ghi lại hai cái sai cùng một gốc:' },
    { k: 'bang', dau: ['Sai', 'Ví dụ', 'Hậu quả'], dong: [
      ['chặn nhầm', '`/AA` khớp tên phông `/AAAAAA+Times` mà Chrome, LibreOffice đặt cho mọi PDF có chữ; `/OpenAction [1 0 R /XYZ …]` chỉ là “mở ở trang 1”', 'gần như mọi đơn bà con lưu PDF bị bỏ'],
      ['lọt', 'tên viết bằng mã `#xx`: `/J#61vaScript` chính là `/JavaScript`; khoá nằm trong luồng đối tượng **nén** (PDF 1.5 trở lên) không hiện ra ở byte thô', 'tệp có mã tự chạy đi qua']
    ] },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/tai-lieu-an-toan.js (rút gọn)
      /* Ký tự phân cách và khoảng trắng của PDF — tên kết thúc ở đây */
      const TEN_PDF = /\/([^\0\t\n\f\r ()<>[\]{}/%]*)/g;
      const giaiTen = (t) => t.replace(/#([0-9A-Fa-f]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));

      const TEN_NGUY = new Set(['JavaScript', 'JS', 'Launch', 'AA', 'EmbeddedFile', /* … */]);
      /* /OpenAction chỉ được là "mở ở trang nào, cỡ nào" — allow-list tên được phép bên trong */
      const TEN_DICH = new Set(['XYZ', 'Fit', 'FitH', 'FitV', 'FitR', 'FitB', 'FitBH', 'FitBV']);
    ` },
    { k: 'ds', t: [
      '**Tách đúng đơn vị rồi so trọn**: tách từng tên, giải mã `#xx`, so trùng cả tên. Cùng bài học với khớp trọn từ ở [[36]] và [[84]].',
      '**Giải nén để soi bên trong** luồng đối tượng nén, có trần dung lượng giải nén chống **bom nén** (vài trăm KB nở ra hàng GB).',
      '**Không soi được thì chặn**: tệp mã hoá, bộ lọc nén lạ, giải nén lỗi đều bị từ chối với lời nhắn “máy không soi được bên trong tệp này”. “Fail-safe, không fail-open.”',
      '**Lời nhắn cho bà con có lối ra**: “in ra rồi chụp lại, hoặc lưu thành PDF mới bằng máy in ảo”. Bản in lại không còn phần tự chạy.'
    ] },
    { k: 'canh', t: 'Kiểm theo chuỗi con thường **vừa** chặn nhầm **vừa** để lọt. Hai lỗi đó không bù trừ cho nhau: chặn nhầm làm người ta tắt bộ kiểm hoặc nới nó ra, còn chỗ lọt thì vẫn nằm nguyên.' },

    { k: 'h', t: 'Không mở tài liệu trong phiên xem được danh tính' },
    { k: 'p', t: 'Kiểm kỹ mấy cũng có ngày lọt. Nên lớp cuối là **không chạy tài liệu ở chỗ nguy hiểm nhất**. Trang cán bộ không hiện, không mở tài liệu ở tab mới, chỉ cho **tải về** để mở bằng phần mềm của máy, nơi có phần mềm diệt virus canh. Mở thẳng trên trình duyệt là đưa mã độc vào đúng phiên đăng nhập có quyền xem danh tính người tố giác.' },
    { k: 'p', t: 'Để cán bộ vẫn đọc được nội dung, máy chủ **trích chữ** từ Word, PDF, ảnh chụp giấy tờ (ADR-005) và trang chỉ hiện chữ thuần. React vẽ chữ như chữ, không chèn HTML ([[48]]), nên đọc ở đây an toàn hơn tải về mở.' },

    { k: 'h', t: 'Trích chữ trong tiến trình con' },
    { k: 'p', t: 'Đọc tệp lạ (giải nén Word, phân tích PDF, nhận dạng chữ OCR) là việc có rủi ro nhất của máy chủ: thư viện đọc tệp có thể có lỗi, tệp có thể là bom. ADR-005 chọn chạy nó ở máy chủ của đơn vị (không gửi tệp ra dịch vụ OCR bên ngoài, vì tệp có thể chứa chính danh tính người tố giác) và trong một **tiến trình con**:' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/trich-chu/index.js (rút gọn)
      function moiTruongCon() {
        /* Liệt kê CÁI ĐƯỢC ĐI (allow-list), không lọc cái cấm: thêm khoá mới vào
           .env sau này cũng không tự lọt sang tiến trình đọc tệp lạ */
        const env = { NODE_ENV: process.env.NODE_ENV || 'production' };
        if (process.env.TMPDIR) env.TMPDIR = process.env.TMPDIR;
        return env;
      }

      const c = fork(DUONG_CON, [], {
        env: moiTruongCon(),
        execArgv: ['--max-old-space-size=384'],
        stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
      });
    ` },
    { k: 'ds', t: [
      '**Không cầm khoá nào**: tiến trình con không có `JWT_SECRET`, `ENCRYPTION_KEY`, `HASH_PEPPER`, mật khẩu CSDL, không kết nối CSDL. Nhận byte, trả chữ. Lỗi trong thư viện đọc tệp có bị khai thác thì cũng không lấy được khoá giải mã danh tính ([[77]]).',
      '**Môi trường là allow-list**: hai biến được đi; thêm biến mới vào `.env` không tự lọt sang.',
      '**Chết trước**: tiến trình con tự đặt `oom_score_adj = 1000`, máy hết bộ nhớ thì hệ điều hành giết nó trước, kênh tiếp nhận tin của người dân vẫn sống.',
      '**Một việc một lúc, quá giờ thì giết**, lượt sau dựng tiến trình mới; rảnh một lúc thì tắt để trả bộ nhớ.',
      '**Chỉ cán bộ bấm mới có việc**: người dân gửi tin không kích OCR. Không cho người ngoài đẩy việc nặng vào máy chủ (mối đe doạ thứ ba, [[75]]).',
      'Chú thích tự nhận giới hạn: đây **không** phải hộp cát đầy đủ (cùng người dùng hệ điều hành với máy chủ). Là thêm một lớp, không thay việc giữ thư viện đọc tệp luôn mới.'
    ] },
    { k: 'p', t: 'Ảnh lưu ở kho ảnh của đơn vị thì máy chủ phải tải về mới trích được. Đường dẫn đã kiểm lúc nhận tin, nhưng lúc tải về vẫn **kiểm lại bằng đúng hàm đó**, và `fetch` đặt `redirect: \'error\'`: kho có chuyển hướng đi đâu thì dừng, không theo ([[82]]). Kiểu nội dung trả về phải là ảnh; cỡ tệp kiểm cả theo tiêu đề lẫn theo byte thật đã nhận.' },
    { k: 'du-an', t: 'Chạy `grep -n "khop:" server/src/lib/anh-an-toan.js server/src/lib/tai-lieu-an-toan.js` để thấy hai allow-list chữ ký. Rồi `grep -n "redirect\\|AbortSignal\\|BYTE_TOI_DA" server/src/lib/hang-doi-trich-chu.js`: đọc hàm `layByte` và đếm xem tệp tải từ kho ảnh phải qua mấy lớp kiểm trước khi tới tiến trình con. Cuối cùng tìm `xemMoiTruongCon` trong `server/tests`: bài kiểm thử nào xác nhận tiến trình con không thấy khoá bí mật ([[86]])?' }
  ],
  lam: [
    { k: 'thu', id: '85t', loai: 'js',
      de: 'Viết `nhanDang(byte, tenTep)` trả `{ hopLe: true, loai }` hoặc `{ hopLe: false, lyDo }`. `byte` là mảng số (các byte đầu tệp). Có sẵn `DUOI_CAM` và `byteCua(chuoi)` để thử.\n\n1. Tên tệp (chữ thường) kết thúc bằng một đuôi trong `DUOI_CAM`: `\'Không nhận tệp Office có macro.\'`\n2. `byte` không phải mảng hoặc ít hơn 8 byte: `\'Không đọc được tệp.\'`\n3. So chữ ký theo thứ tự: `JPEG` (`FF D8 FF`), `PNG` (đủ 8 byte), `GIF` (`GIF8`), `WebP` (`RIFF` ở byte 0–3 **và** `WEBP` ở byte 8–11), `PDF` (`%PDF`), `Word (docx)` (`50 4B`, rồi `03` hoặc `05`, rồi `04` hoặc `06`), `Word (doc)` (`D0 CF 11 E0`). Khớp thì trả tên loại.\n4. Không khớp: `\'Không đúng định dạng được nhận.\'`\n\nTên tệp **không** quyết định loại.',
      mau: CO_SAN_85T + '\n' + ma`
        function nhanDang(byte, tenTep) {
          const duoi = String(tenTep).split('.').pop().toLowerCase();
          const THEO_DUOI = { jpg: 'JPEG', jpeg: 'JPEG', png: 'PNG', gif: 'GIF', webp: 'WebP', pdf: 'PDF', docx: 'Word (docx)', doc: 'Word (doc)' };
          if (THEO_DUOI[duoi]) return { hopLe: true, loai: THEO_DUOI[duoi] };
          return { hopLe: false, lyDo: 'Không đúng định dạng được nhận.' };
        }
      `,
      giai: CO_SAN_85T + '\n' + GIAI_85T,
      giai_thich: 'Bản mẫu tin **đuôi tên**: `virus.exe` đổi thành `don.pdf` là qua, ảnh SVG đặt tên `.png` cũng qua, còn PDF thật mà tên `.PDF.` lạ thì bị từ chối. Tra `THEO_DUOI[duoi]` còn trả hàm có sẵn của đối tượng khi đuôi là `constructor`. Bản giải đọc **nội dung**: một allow-list chữ ký, tên tệp chỉ dùng để chặn đuôi macro sớm cho đúng lý do.',
      goi_y: ['Đổi một đoạn byte ra chữ để so: `String.fromCharCode(...b.slice(0, 4))`.', 'Mỗi loại là `{ ten, khop: (b) => ... }`; dùng `LOAI.find((l) => l.khop(byte))`.', 'WebP: `chu(b, 0, 4) === \'RIFF\' && chu(b, 8, 12) === \'WEBP\'`.'],
      kiem: [
        { goi: 'nhanDang', vao: [B('%PDF-1.7\n%\xe2\xe3\xcf\xd3'), 'don-khieu-nai.pdf'], ra: { hopLe: true, loai: 'PDF' } },
        { goi: 'nhanDang', vao: [B('MZ\x90\0\x03\0\0\0\x04\0'), 'don-khieu-nai.pdf'], ra: { hopLe: false, lyDo: 'Không đúng định dạng được nhận.' }, bao: 'Tệp chạy được của Windows đổi đuôi thành .pdf.' },
        { goi: 'nhanDang', vao: [B('<svg xmlns="http://www.w3.org/2000/svg">'), 'anh.png'], ra: { hopLe: false, lyDo: 'Không đúng định dạng được nhận.' }, bao: 'SVG không có trong allow-list.' },
        { goi: 'nhanDang', vao: [B('%PDF-1.4\n' + DEM), 'tai-lieu.exe'], ra: { hopLe: true, loai: 'PDF' }, bao: 'Nội dung là PDF thì là PDF, tên không quyết định.' },
        { goi: 'nhanDang', vao: [B('\xff\xd8\xff\xe0\0\x10JFIF'), 'IMG_2041.JPG'], ra: { hopLe: true, loai: 'JPEG' } },
        { goi: 'nhanDang', vao: [B('\x89PNG\r\n\x1a\n' + DEM), 'anh.jpg'], ra: { hopLe: true, loai: 'PNG' }, bao: 'Khai jpg mà nội dung PNG: lưu là PNG.' },
        { goi: 'nhanDang', vao: [B('\x89PNG\r\n\x1a\x0b' + DEM), 'anh.png'], ra: { hopLe: false, lyDo: 'Không đúng định dạng được nhận.' }, bao: 'PNG phải khớp đủ 8 byte.' },
        { goi: 'nhanDang', vao: [B('GIF89a\x01\0\x01\0'), 'a.gif'], ra: { hopLe: true, loai: 'GIF' } },
        { goi: 'nhanDang', vao: [B('RIFF\x24\0\0\0WEBPVP8 '), 'a.webp'], ra: { hopLe: true, loai: 'WebP' } },
        { goi: 'nhanDang', vao: [B('RIFF\x24\0\0\0WAVEfmt '), 'a.webp'], ra: { hopLe: false, lyDo: 'Không đúng định dạng được nhận.' }, bao: 'RIFF mà không phải WEBP: tệp âm thanh.' },
        { goi: 'nhanDang', vao: [B('PK\x03\x04\x14\0\x06\0'), 'bien-ban.docx'], ra: { hopLe: true, loai: 'Word (docx)' } },
        { goi: 'nhanDang', vao: [B('\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1'), 'don-cu.doc'], ra: { hopLe: true, loai: 'Word (doc)' } },
        { goi: 'nhanDang', vao: [B('PK\x03\x04\x14\0\x06\0'), 'Bao-Cao.DOCM'], ra: { hopLe: false, lyDo: 'Không nhận tệp Office có macro.' }, bao: 'Đuôi macro, không phân biệt hoa thường.' },
        { goi: 'nhanDang', vao: [B('%PDF'), 'ngan.pdf'], ra: { hopLe: false, lyDo: 'Không đọc được tệp.' } },
        { goi: 'nhanDang', vao: ['%PDF-1.7 không phải mảng', 'a.pdf'], ra: { hopLe: false, lyDo: 'Không đọc được tệp.' } },
        { goi: 'nhanDang', vao: [B('%PDF-1.7\n' + DEM), 'constructor'], ra: { hopLe: true, loai: 'PDF' } },
        { goi: 'nhanDang', vao: [B('%PDF-1.7\n' + DEM)], ra: { hopLe: true, loai: 'PDF' }, bao: 'Không có tên tệp.' }
      ] },
    { k: 'thu', id: '85t2', loai: 'js',
      de: 'Viết ba hàm (bài rút gọn, chỉ soi phần chữ của từ điển PDF):\n\n**`cacTen(chu)`** trả mảng `{ ten, cuoi }`: mỗi tên là dấu `/` rồi các ký tự **không** thuộc `\\0 \\t \\n \\f \\r`, dấu cách, `( ) < > [ ] { } / %`. `ten` đã giải mã `#xx` (hai chữ số hex) thành ký tự; `cuoi` là vị trí ngay sau tên trong `chu`.\n\n**`openActionAnToan(giaTri)`**, với `giaTri` là phần chữ ngay sau `/OpenAction`. Bỏ khoảng trắng đầu, rồi:\n- mở bằng `[`: cắt mảng bằng `catNgoac(v, \'[\', \']\')`; an toàn khi cắt được và **mọi** tên trong đó thuộc `TEN_DICH`;\n- mở bằng `<<`: cắt bằng `catNgoac(v, \'<<\', \'>>\')`; an toàn khi cắt được, **mọi** tên thuộc `TEN_GOTO`, và có tên `S` đứng **ngay trước** tên `GoTo`;\n- thứ khác (kể cả tham chiếu `5 0 R`): không an toàn.\n\n**`soiPdf(chu)`**: đi qua các tên theo thứ tự; tên thuộc `TEN_NGUY` thì trả `\'nguy\'`; tên `OpenAction` mà phần sau nó không an toàn thì trả `\'nguy\'`. Không thấy gì: `null`.',
      mau: CO_SAN_85T2 + '\n' + ma`
        function cacTen(chu) {
          return String(chu).split('/').slice(1).map((p) => ({ ten: p.split(' ')[0], cuoi: 0 }));
        }

        function openActionAnToan(giaTri) {
          return giaTri.includes('/XYZ') || giaTri.includes('/Fit');
        }

        function soiPdf(chu) {
          for (const tu of ['/JavaScript', '/JS', '/AA', '/Launch', '/OpenAction']) {
            if (String(chu).includes(tu)) return 'nguy';
          }
          return null;
        }
      `,
      giai: CO_SAN_85T2 + '\n' + GIAI_85T2,
      giai_thich: 'Bản mẫu tìm **chuỗi con**: chặn nhầm tên phông `/AAAAAA+Times`, `/JSMincho` và mọi `/OpenAction` chỉ để mở trang 1, nhưng để lọt `/J#61vaScript`. Nó tách tên bằng dấu cách nên `/S/JavaScript` dính thành một khúc. Bản giải tách từng tên theo đúng ký tự phân cách của PDF, giải mã `#xx`, so **trọn tên** với danh sách, và cho `/OpenAction` qua chỉ khi bên trong toàn tên thuộc allow-list. Dự án còn tra được tham chiếu `5 0 R` tới đối tượng thật và soi cả luồng nén; bài rút gọn thì gặp thứ không tự xét được là chặn.',
      goi_y: ['Duyệt mọi chỗ khớp: `for (const m of String(chu).matchAll(TEN_PDF))`; `m.index + m[0].length` là `cuoi`.', 'Biểu thức tên: dấu `/` rồi `[^\\0\\t\\n\\f\\r ()<>[\\]{}/%]*`, nhớ cờ `g`.', 'Phần sau một tên: `chu.slice(t.cuoi)`. Kiểm `S` đứng ngay trước `GoTo`: `ten.some((t, i) => t.ten === \'S\' && ten[i + 1]?.ten === \'GoTo\')`.'],
      kiem: [
        { goi: 'tenThoi', vao: ['/Type /Page /MediaBox [0 0 595 842]'], ra: ['Type', 'Page', 'MediaBox'] },
        { goi: 'tenThoi', vao: ['/S/JavaScript/JS(app.alert(1))'], ra: ['S', 'JavaScript', 'JS'], bao: 'Tên kết thúc ở dấu / và dấu ngoặc.' },
        { goi: 'tenThoi', vao: ['/J#61vaScript /A#41 /F1<</X 1>>'], ra: ['JavaScript', 'AA', 'F1', 'X'] },
        { goi: 'cacTen', vao: ['<</OpenAction [3 0 R /Fit]>>'], ra: [{ ten: 'OpenAction', cuoi: 13 }, { ten: 'Fit', cuoi: 25 }] },
        { goi: 'soiPdf', vao: ['<< /Type /Font /BaseFont /AAAAAA+Times-Roman >>'], ra: null, bao: 'Tên phông có trong mọi PDF có chữ.' },
        { goi: 'soiPdf', vao: ['<< /Type /Font /BaseFont /JSMincho >>'], ra: null },
        { goi: 'soiPdf', vao: ['<< /Type /Catalog /OpenAction [3 0 R /XYZ 0 792 0] >>'], ra: null, bao: '“Mở ở trang 1”.' },
        { goi: 'soiPdf', vao: ['<</OpenAction[3 0 R/Fit]/Pages 2 0 R>>'], ra: null },
        { goi: 'soiPdf', vao: ['<< /OpenAction << /S /GoTo /D [3 0 R /FitH 800] >> >>'], ra: null },
        { goi: 'soiPdf', vao: ['<< /OpenAction << /S /JavaScript /JS (app.alert(1)) >> >>'], ra: 'nguy' },
        { goi: 'soiPdf', vao: ['<< /OpenAction << /S /J#61vaScript /J#53 (x) >> >>'], ra: 'nguy', bao: 'Tên viết bằng mã #xx.' },
        { goi: 'soiPdf', vao: ['<< /Names << /JavaScript 9 0 R >> >>'], ra: 'nguy' },
        { goi: 'soiPdf', vao: ['<< /Type /Annot /A << /S/Launch /F (cmd.exe) >> >>'], ra: 'nguy' },
        { goi: 'soiPdf', vao: ['<< /Type /Page /A#41 << /O 7 0 R >> >>'], ra: 'nguy' },
        { goi: 'soiPdf', vao: ['<< /OpenAction 5 0 R >>'], ra: 'nguy', bao: 'Tham chiếu: bài rút gọn không tự xét được thì chặn.' },
        { goi: 'soiPdf', vao: ['<< /OpenAction [3 0 R /XYZ 0 792 0 >>'], ra: 'nguy', bao: 'Mảng không đóng.' },
        { goi: 'soiPdf', vao: ['<< /OpenAction [3 0 R /GoTo] >>'], ra: 'nguy' },
        { goi: 'soiPdf', vao: ['<< /OpenAction << /S /GoTo /D [3 0 R /Fit] /Next 8 0 R >> >>'], ra: 'nguy', bao: 'Có tên ngoài allow-list.' },
        { goi: 'soiPdf', vao: ['<< /OpenAction << /D [3 0 R /Fit] /S /XYZ /GoTo >> >>'], ra: 'nguy', bao: 'S phải đứng ngay trước GoTo.' }
      ] },
    { k: 'tu-luan', id: '85v', de: 'Một cán bộ đề nghị: “Tải tài liệu về rồi mở mất công lắm. Cho xem PDF ngay trong trang hồ sơ bằng một khung nhúng, tệp đã qua bộ kiểm rồi mà.” Phản biện đề nghị này. Nêu ít nhất hai lý do, và cách dự án đáp nhu cầu “đọc nhanh nội dung tệp” mà không mở tệp trong trình duyệt cán bộ. (6–10 dòng.)',
      goi_y: 'Bộ kiểm không tuyệt đối: nó soi những gì nó biết, thư viện đọc PDF của trình duyệt có thể có lỗi chưa ai biết, và một tệp lọt chỉ cần mở **một lần** đúng chỗ nguy hiểm nhất. Trang hồ sơ là phiên đăng nhập xem được danh tính người tố giác: mã chạy trong đó (hoặc khai thác trình đọc PDF) có thể đọc dữ liệu của phiên. Hai lớp (kiểm lúc nhận, không mở trong phiên nhạy cảm) độc lập với nhau, bỏ lớp sau là để mọi thứ trông vào lớp trước. Tải về mở bằng phần mềm của máy thì có phần mềm diệt virus canh và tách khỏi phiên trình duyệt. Nhu cầu đọc nhanh được đáp bằng **trích chữ ở máy chủ**: đọc tệp trong tiến trình con không cầm khoá, trang chỉ hiện chữ thuần (React không chèn HTML), có ghi cách lấy chữ và độ tin cậy, nhắc đối chiếu bản gốc khi dùng làm căn cứ.' }
  ],
  kiem: [
    { id: '85a', hoi: 'Vì sao không dựa vào đuôi tên tệp để biết loại tệp?', chon: ['Vì đuôi tên quá dài', 'Vì trình duyệt không gửi tên tệp', 'Vì đuôi tên viết hoa', 'Tên do người gửi đặt, đổi `.exe` thành `.pdf` là xong; vài byte đầu tệp mới khó giả'], dung: 3, giai: 'Kiểu tệp lưu xuống lấy theo chữ ký nội dung. Tên chỉ dùng để chặn sớm đuôi có macro, cho bà con biết đúng lý do.' },
    { id: '85b', hoi: 'Vì sao danh sách ảnh được nhận **không** có SVG?', chon: ['SVG là XML, chứa được thẻ `<script>` và chạy mã khi mở trực tiếp', 'Vì SVG quá nặng', 'Vì điện thoại không chụp được SVG', 'Vì SVG không nén được'], dung: 0, giai: 'Allow-list chỉ gồm định dạng thuần điểm ảnh. SVG cũng bị chặn ở đường dẫn ảnh theo đuôi.' },
    { id: '85c', hoi: 'Khi nào máy **tự chặn** một ảnh, thay vì để chờ cán bộ xem?', chon: ['Khi ảnh mờ', 'Khi chắc chắn về kỹ thuật: tệp giả mạo, có mã thực thi, quá cỡ', 'Khi trình duyệt báo ảnh nhạy cảm', 'Khi ảnh chụp ban đêm'], dung: 1, giai: 'Nghi ngờ về nội dung thì để người quyết (mức chờ xem). Chặn nhầm ảnh bằng chứng là mất nguồn tin.' },
    { id: '85d', hoi: 'Bản kiểm PDF cũ tìm chuỗi con `"/AA"` trên byte thô. Chuyện gì xảy ra?', chon: ['Chạy đúng nhưng chậm', 'Chỉ chặn nhầm, không lọt gì', 'Vừa chặn nhầm (tên phông `/AAAAAA+Times` có trong mọi PDF có chữ) vừa để lọt (`/J#61vaScript`, khoá trong luồng nén)', 'Chỉ lọt, không chặn nhầm'], dung: 2, giai: 'Sửa gốc: tách từng tên PDF, giải mã `#xx`, so trọn tên; giải nén luồng đối tượng để soi bên trong.' },
    { id: '85e', hoi: 'PDF có luồng đối tượng nén bằng một bộ lọc lạ, máy không giải được. Bộ kiểm làm gì?', chon: ['Chặn, báo “máy không soi được bên trong tệp này” và gợi ý in ra rồi chụp lại', 'Cho qua vì không thấy gì nguy hiểm', 'Cho qua nhưng đánh dấu', 'Xoá phần nén rồi nhận'], dung: 0, giai: '“Fail-safe, không fail-open.” Không thấy gì vì không nhìn được thì không phải là an toàn.' },
    { id: '85f', hoi: 'Vì sao trang cán bộ chỉ cho **tải về** tài liệu, không mở ở tab mới?', chon: ['Vì tab mới chậm', 'Vì trình duyệt không đọc được PDF', 'Vì tệp quá lớn', 'Mở trong trình duyệt là chạy tài liệu lạ trong đúng phiên đăng nhập xem được danh tính người tố giác'], dung: 3, giai: 'Kiểm lúc nhận có thể lọt; lớp cuối là không chạy tệp ở chỗ nguy hiểm nhất. Đọc nội dung thì dùng chữ đã trích.' },
    { id: '85g', hoi: 'Tiến trình con trích chữ nhận biến môi trường thế nào?', chon: ['Toàn bộ biến của máy chủ', 'Toàn bộ trừ các khoá có chữ SECRET', 'Chỉ vài biến được liệt kê (allow-list); không có khoá bí mật, không mật khẩu CSDL', 'Không có biến nào, kể cả NODE_ENV'], dung: 2, giai: 'Lọc cái cấm thì khoá mới thêm vào `.env` sẽ tự lọt sang. Liệt kê cái được đi thì không.' },
    { id: '85h', hoi: 'Vì sao người dân gửi tin **không** tự kích việc trích chữ?', chon: ['Vì người dân không cần', 'OCR rất nặng; để người ngoài kích được là cho họ đẩy việc nặng vào máy chủ', 'Vì OCR chỉ đọc được tiếng Anh', 'Vì tệp chưa được kiểm'], dung: 1, giai: 'Chỉ cán bộ bấm mới có việc, có giới hạn tần suất. Đó là cách chống mối đe doạ thứ ba: làm nghẽn kênh tiếp nhận.' }
  ],
  them: [
    { k: 'thu', id: '85u', loai: 'express', cao: true,
      de: 'Viết `POST /api/gui` nhận `{ noiDung, tep, anhNghiNgo }`, với `tep` là mảng `{ ten, data }` và `data` là chuỗi `data:<kiểu>;base64,<…>`. Có sẵn `GIOI_HAN_BYTE`, `SO_TEP_TOI_DA`, `DUOI_CAM`, `LOAI` (allow-list chữ ký, có `mime` và `anh`) và mảng `DON`.\n\n- `noiDung` không phải chuỗi có chữ: 400.\n- `tep` thiếu hoặc `null`: không có tệp. Có mà không phải mảng: thêm `{ ten: \'Tệp đính kèm\', lyDo: \'Sai dạng.\' }` vào danh sách không nhận.\n- Chỉ xét 3 tệp đầu. Thừa thì cuối danh sách không nhận có `{ ten: \'Tệp thừa\', lyDo: \'Chỉ nhận 3 tệp, bỏ N tệp.\' }`.\n- Tên: `ten` là chuỗi khác rỗng thì lấy (tối đa 100 ký tự), không thì `\'Tệp <thứ tự>\'`.\n\n**Mỗi tệp, theo thứ tự:**\n1. `data` không phải chuỗi khớp `/^data:[\\w.+\\/-]+;base64,/`: `\'Không phải tệp hợp lệ.\'`\n2. Ước cỡ `Math.floor((độ dài sau dấu phẩy) * 0.75)` lớn hơn `GIOI_HAN_BYTE`: `\'Tệp quá lớn.\'` (chưa giải mã).\n3. Tên kết thúc bằng đuôi macro (không phân biệt hoa thường): `\'Tệp Office có macro không được nhận.\'`\n4. Giải mã 24 ký tự base64 đầu bằng `atob`; lỗi hoặc ra ít hơn 8 byte: `\'Không đọc được tệp.\'`\n5. Không khớp `LOAI`: `\'Không đúng định dạng được nhận.\'`\n\nTệp nhận: `{ ten, loai, mime, trang_thai }`, `mime` lấy từ `LOAI`. Tài liệu luôn `\'cho_xem\'`; ảnh `\'cho_xem\'` khi `anhNghiNgo === true`, không thì `\'an_toan\'`. Đơn `\'cho_duyet\'` nếu có **ảnh** chờ xem, không thì `\'moi\'`.\n\nTrả 201 `{ ma, trang_thai, nhan, khong_nhan }`; mỗi dòng không nhận là `{ ten, lyDo }`.',
      mau: NEN_85U + '\n' + ma`
        const app = express();
        app.use(express.json());

        app.post('/api/gui', (req, res) => {
          const { noiDung, tep = [], anhNghiNgo } = req.body;
          if (!noiDung) return res.status(400).json({ error: 'Thiếu nội dung.' });
          const nhan = [];
          for (const t of tep) {
            const mime = t.data.slice(5, t.data.indexOf(';'));
            nhan.push({ ten: t.ten, loai: mime, mime, trang_thai: anhNghiNgo ? 'cho_xem' : 'an_toan' });
          }
          const don = { ma: DON.length + 1, trang_thai: anhNghiNgo ? 'cho_duyet' : 'moi', nhan };
          DON.push(don);
          res.status(201).json({ ma: don.ma, trang_thai: don.trang_thai, nhan, khong_nhan: [] });
        });

        app.listen(4000);
      `,
      giai: NEN_85U + '\n' + GIAI_85U,
      giai_thich: 'Bản mẫu tin **kiểu tệp do người gửi khai**: tệp chạy được khai `application/pdf` là được nhận như PDF, SVG khai `image/png` là ảnh “an toàn”. Nó không giới hạn cỡ hay số tệp, coi tài liệu như ảnh, và một phần tử `null` trong mảng làm cả lượt gửi thành lỗi 500, mất luôn nội dung tố giác. Bản giải kiểm từng tệp riêng, rẻ trước đắt sau, chỉ giải mã đoạn đầu, lấy kiểu tệp từ chữ ký, và báo lý do cho **từng** tệp bị bỏ.',
      goi_y: ['Viết `kiemMot(t, i)` trả `{ ok: true, ten, loai }` hoặc `{ ok: false, ten, lyDo }`; route chỉ gom kết quả.', 'Giải mã đoạn đầu: `Array.from(atob(data.slice(phay + 1, phay + 25)), (c) => c.charCodeAt(0))` bọc trong `try`.', 'Đơn chờ duyệt chỉ khi có **ảnh** chờ xem: tài liệu luôn chờ xem nhưng không đổi trạng thái đơn.'],
      mau_yc: [
        { method: 'POST', url: '/api/gui', body: { noiDung: ND, tep: [{ ten: 'quyet-dinh.pdf', data: PDF }, { ten: 'anh-hien-truong.jpg', data: JPG }] }, ten: 'gửi PDF và ảnh' },
        { method: 'POST', url: '/api/gui', body: { noiDung: ND, tep: [{ ten: 'quyet-dinh.pdf', data: EXE_PDF }] }, ten: 'tệp chạy được giả PDF' }
      ],
      kiem: [
        { yeu_cau: GUI({ noiDung: '   ', tep: [] }), trang_thai: 400 },
        { yeu_cau: GUI({ noiDung: ND, tep: [{ ten: 'quyet-dinh.pdf', data: PDF }, { ten: 'anh-hien-truong.jpg', data: JPG }] }), trang_thai: 201,
          json_co: { trang_thai: 'moi', nhan: [NHAN_PDF(), { ten: 'anh-hien-truong.jpg', loai: 'JPEG', mime: 'image/jpeg', trang_thai: 'an_toan' }], khong_nhan: [] } },
        { yeu_cau: GUI({ noiDung: ND, tep: [{ ten: 'quyet-dinh.pdf', data: EXE_PDF }] }), trang_thai: 201, json_co: { nhan: [], khong_nhan: [{ ten: 'quyet-dinh.pdf', lyDo: 'Không đúng định dạng được nhận.' }] }, bao: 'Tệp chạy được khai là PDF.' },
        { yeu_cau: GUI({ noiDung: ND, tep: [{ ten: 'anh.png', data: SVG_PNG }] }), trang_thai: 201, json_co: { nhan: [], khong_nhan: [{ ten: 'anh.png', lyDo: 'Không đúng định dạng được nhận.' }] }, bao: 'SVG khai là PNG.' },
        { yeu_cau: GUI({ noiDung: ND, tep: [{ ten: 'anh.jpg', data: PNG_KHAI_JPG }, { ten: 'don.EXE', data: PDF }] }), trang_thai: 201, json_co: { nhan: [{ ten: 'anh.jpg', loai: 'PNG', mime: 'image/png', trang_thai: 'an_toan' }, NHAN_PDF('don.EXE')] }, bao: 'Kiểu tệp lấy từ chữ ký, không từ thứ được khai.' },
        { yeu_cau: GUI({ noiDung: ND, tep: [{ ten: 'Bien-Ban.DOCM', data: DOCX }, { ten: 'bien-ban.docx', data: DOCX }] }), trang_thai: 201,
          json_co: { nhan: [{ ten: 'bien-ban.docx', loai: 'Word (docx)', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', trang_thai: 'cho_xem' }], khong_nhan: [{ ten: 'Bien-Ban.DOCM', lyDo: 'Tệp Office có macro không được nhận.' }] } },
        { yeu_cau: GUI({ noiDung: ND, tep: [{ ten: 'anh-lon.png', data: LON }, { ten: 'lon.docm', data: LON }] }), trang_thai: 201, json_co: { nhan: [], khong_nhan: [{ ten: 'anh-lon.png', lyDo: 'Tệp quá lớn.' }, { ten: 'lon.docm', lyDo: 'Tệp quá lớn.' }] }, bao: 'Cỡ kiểm trước tiên.' },
        { yeu_cau: GUI({ noiDung: ND, tep: [{ ten: 'hong.png', data: HONG }, { ten: 'ngan.png', data: NGAN }] }), trang_thai: 201, json_co: { nhan: [], khong_nhan: [{ ten: 'hong.png', lyDo: 'Không đọc được tệp.' }, { ten: 'ngan.png', lyDo: 'Không đọc được tệp.' }] } },
        { yeu_cau: GUI({ noiDung: ND, tep: [null, { ten: 123, data: 456 }, { ten: 'x', data: 'javascript:alert(1)' }] }), trang_thai: 201,
          json_co: { nhan: [], khong_nhan: [{ ten: 'Tệp 1', lyDo: 'Không phải tệp hợp lệ.' }, { ten: 'Tệp 2', lyDo: 'Không phải tệp hợp lệ.' }, { ten: 'x', lyDo: 'Không phải tệp hợp lệ.' }] }, bao: 'Phần tử dựng tay không làm hỏng cả lượt gửi.' },
        { yeu_cau: GUI({ noiDung: ND, tep: [{ ten: 'a.pdf', data: PDF }, { ten: 'b.pdf', data: PDF }, { ten: 'c.pdf', data: PDF }, { ten: 'd.pdf', data: PDF }, { ten: 'e.pdf', data: PDF }] }), trang_thai: 201,
          json_co: { nhan: [NHAN_PDF('a.pdf'), NHAN_PDF('b.pdf'), NHAN_PDF('c.pdf')], khong_nhan: [{ ten: 'Tệp thừa', lyDo: 'Chỉ nhận 3 tệp, bỏ 2 tệp.' }] } },
        { yeu_cau: GUI({ noiDung: ND, anhNghiNgo: true, tep: [{ ten: 'anh.jpg', data: JPG }] }), trang_thai: 201, json_co: { trang_thai: 'cho_duyet', nhan: [{ ten: 'anh.jpg', loai: 'JPEG', mime: 'image/jpeg', trang_thai: 'cho_xem' }] } },
        { yeu_cau: GUI({ noiDung: ND, anhNghiNgo: true, tep: [{ ten: 'quyet-dinh.pdf', data: PDF }] }), trang_thai: 201, json_co: { trang_thai: 'moi', nhan: [NHAN_PDF()] }, bao: 'Không có ảnh chờ xem thì đơn không đổi trạng thái.' },
        { yeu_cau: GUI({ noiDung: ND, tep: 'abc' }), trang_thai: 201, json_co: { trang_thai: 'moi', nhan: [], khong_nhan: [{ ten: 'Tệp đính kèm', lyDo: 'Sai dạng.' }] } },
        { yeu_cau: GUI({ noiDung: ND }), trang_thai: 201, json_co: { nhan: [], khong_nhan: [] } }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'OWASP: File Upload Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html', loai: 'doc' },
      { ten: 'Wikipedia: List of file signatures (chữ ký tệp)', url: 'https://en.wikipedia.org/wiki/List_of_file_signatures', loai: 'doc' },
      { ten: 'Wikipedia: Zip bomb (bom nén)', url: 'https://en.wikipedia.org/wiki/Zip_bomb', loai: 'doc' },
      { ten: 'Node.js: child_process.fork', url: 'https://nodejs.org/api/child_process.html#child_processforkmodulepath-args-options', loai: 'doc' },
      { ten: 'YouTube: malicious PDF analysis (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=malicious+pdf+analysis', loai: 'video' }
    ] }
  ]
};
