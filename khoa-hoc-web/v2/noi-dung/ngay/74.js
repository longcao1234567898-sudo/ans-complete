'use strict';
const { ma } = require('../../cong-cu');

/* CSDL giả dùng chung cho 74t2 và 74u */
const CSDL_74 = ma`
  // ---- có sẵn, giữ nguyên ----
  /* CSDL giả của hộp thư mini. Mỗi hàm đứng thay MỘT câu SQL (ghi ở chú thích) và "đi mạng"
     một nhịp: trong lúc chờ, yêu cầu khác chạy tiếp được, như với MySQL thật. Thời gian tính bằng giây. */
  const LOAI = ['to-giac', 'phan-anh', 'gop-y'];
  const TOI_DA = 3, CUA_SO = 900;                  // 3 lượt gửi mỗi mạng mỗi 15 phút
  const nhip = () => Promise.resolve();
  function loi(code) { const e = new Error(code); e.code = code; return e; }
  function taoCsdl() {
    const y_kien = [{ id: 1, ma: 'HT0900', loai: 'gop-y', noi_dung: 'Tin đã vào thùng rác.', trang_thai: 'moi', deleted_at: '2026-12-01 08:00:00' }];
    const dem = new Map();                          // khoa -> { so, het_han }
    return {
      /* INSERT INTO dem_gioi_han (khoa, so, het_han) VALUES (?, 0, ?) ON DUPLICATE KEY UPDATE khoa = khoa */
      async taoDem(khoa, hetHan) { await nhip(); if (!dem.has(khoa)) dem.set(khoa, { so: 0, het_han: hetHan }); },
      /* UPDATE dem_gioi_han SET so = CASE WHEN het_han <= ? THEN 1 ELSE so + 1 END,
                                 het_han = CASE WHEN het_han <= ? THEN ? ELSE het_han END
          WHERE khoa = ? AND (so < ? OR het_han <= ?)                    -> { affectedRows } */
      async giuLuot(khoa, toiDa, bayGio, hetHanMoi) {
        await nhip();
        const d = dem.get(khoa);
        if (!d || !(d.so < toiDa || d.het_han <= bayGio)) return { affectedRows: 0 };
        if (d.het_han <= bayGio) { d.so = 1; d.het_han = hetHanMoi; } else d.so += 1;
        return { affectedRows: 1 };
      },
      /* SELECT so, het_han FROM dem_gioi_han WHERE khoa = ?   (chỉ để báo, đừng dùng để quyết định) */
      async docDem(khoa) { await nhip(); const d = dem.get(khoa); return d ? { ...d } : null; },
      /* INSERT INTO y_kien (ma_tra_cuu, loai, noi_dung) VALUES (?, ?, ?)      -- ma_tra_cuu UNIQUE */
      async them(ma, loai, noiDung) {
        await nhip();
        if (String(noiDung).includes('[gay-loi-kho]')) throw loi('ECONNRESET');   // giả lập mất kết nối
        if (y_kien.some((h) => h.ma === ma)) throw loi('ER_DUP_ENTRY');
        y_kien.push({ id: y_kien.length + 1, ma, loai, noi_dung: noiDung, trang_thai: 'moi', deleted_at: null });
        return { insertId: y_kien.length };
      },
      /* SELECT ma_tra_cuu, trang_thai, deleted_at FROM y_kien WHERE ma_tra_cuu = ? */
      async tim(ma) {
        await nhip();
        const h = y_kien.find((x) => x.ma === ma);
        return h ? { ma_tra_cuu: h.ma, trang_thai: h.trang_thai, deleted_at: h.deleted_at } : null;
      },
      soTin: () => y_kien.filter((h) => h.deleted_at === null).length,
    };
  }
  /* Sinh mã tra cứu. Cho sẵn danh sách thì trả lần lượt (để thử mã trùng). */
  function taoSinhMa(ds) {
    let i = 0;
    return () => (ds ? ds[Math.min(i++, ds.length - 1)] : 'HT' + String(++i).padStart(4, '0'));
  }
`;

const THU_74T2 = ma`
  /* Các phép thử máy chấm gọi */
  const TOT = { loai: 'phan-anh', noi_dung: 'Đèn đường hẻm 12 hỏng nhiều ngày.' };
  async function guiDon(n) {                        // n yêu cầu hợp lệ CÙNG LÚC từ một mạng
    const db = taoCsdl(), gio = { bay: 1000 };
    const hop = taoHopThu(db, gio, taoSinhMa());
    const kq = await Promise.all(Array.from({ length: n }, () => hop.gui('203.0.113.10', TOT)));
    return { trangThai: kq.map((x) => x.trangThai).sort(), soTin: db.soTin() };
  }
  async function kichBan() {                        // tuần tự, đồng hồ chạy
    const db = taoCsdl(), gio = { bay: 1000 };
    const hop = taoHopThu(db, gio, taoSinhMa());
    const ip = '203.0.113.10', ra = [];
    ra.push((await hop.gui(ip, { loai: 'spam', noi_dung: 'Nội dung đủ dài để qua.' })).trangThai);
    ra.push((await hop.gui(ip, TOT)).trangThai);
    ra.push((await hop.gui(ip, TOT)).trangThai);
    const bi = await hop.gui(ip, TOT);
    ra.push(bi.trangThai, bi.sauGiay);
    ra.push((await hop.gui('198.51.100.7', TOT)).trangThai);
    gio.bay += 600;
    const bi2 = await hop.gui(ip, TOT);
    ra.push(bi2.trangThai, bi2.sauGiay);
    gio.bay += 300;
    ra.push((await hop.gui(ip, TOT)).trangThai);
    return ra;
  }
  async function kiemDauVao() {                     // mỗi lần một mạng khác
    const db = taoCsdl(), gio = { bay: 1000 };
    const hop = taoHopThu(db, gio, taoSinhMa());
    const thu = [null, [], 'chuoi', { loai: 'gop-y' }, { loai: 'gop-y', noi_dung: '   ngắn   ' },
      { loai: 'gop-y', noi_dung: 12345678901 }, { loai: ['gop-y'], noi_dung: 'Nội dung đủ dài để qua.' },
      { loai: 'constructor', noi_dung: 'Nội dung đủ dài để qua.' }, { loai: 'gop-y', noi_dung: 'x'.repeat(2001) }];
    const ra = [];
    for (const [i, than] of thu.entries()) ra.push((await hop.gui('198.51.100.' + (i + 1), than)).trangThai);
    return { ra, soTin: db.soTin() };
  }
  async function maTrung(dsMa) {
    const db = taoCsdl(), gio = { bay: 1000 };
    const hop = taoHopThu(db, gio, taoSinhMa(dsMa));
    const ra = [];
    for (let i = 1; i <= 2; i += 1) {
      try { ra.push((await hop.gui('198.51.100.' + i, TOT)).ma); } catch (e) { ra.push('nem:' + e.code); }
    }
    return { ra, soTin: db.soTin() };
  }
  async function loiKho() {
    const db = taoCsdl(), gio = { bay: 1000 };
    const hop = taoHopThu(db, gio, taoSinhMa());
    try {
      await hop.gui('203.0.113.10', { loai: 'gop-y', noi_dung: 'Thử mất kết nối [gay-loi-kho]' });
      return 'khong-nem';
    } catch (e) {
      return 'nem:' + e.code;
    }
  }
  // ---- hết phần có sẵn ----
`;

const GIAI_74T2 = ma`
  function taoHopThu(db, gio, sinhMa) {
    /* Trả 0 nếu giành được lượt, không thì số giây phải chờ */
    async function giuLuotGui(ip) {
      const khoa = 'gui:' + ip;
      await db.taoDem(khoa, gio.bay + CUA_SO);
      const r = await db.giuLuot(khoa, TOI_DA, gio.bay, gio.bay + CUA_SO);
      if (r.affectedRows === 1) return 0;
      const d = await db.docDem(khoa);              // chỉ để báo phải chờ bao lâu
      return Math.max(1, d.het_han - gio.bay);
    }

    function docThan(than) {
      if (!than || typeof than !== 'object' || Array.isArray(than)) return null;
      if (typeof than.loai !== 'string' || !LOAI.includes(than.loai)) return null;
      if (typeof than.noi_dung !== 'string') return null;
      const noiDung = than.noi_dung.trim();
      if (noiDung.length < 10 || noiDung.length > 2000) return null;
      return { loai: than.loai, noiDung };
    }

    async function gui(ip, than) {
      const cho = await giuLuotGui(ip);             // 1. giành lượt TRƯỚC, đếm cả yêu cầu sai dạng
      if (cho > 0) return { trangThai: 429, sauGiay: cho };
      const hopLe = docThan(than);                  // 2. allow-list
      if (!hopLe) return { trangThai: 400 };
      for (let lan = 1; ; lan += 1) {               // 3. ghi; mã trùng thì sinh mã khác
        const ma = sinhMa();
        try {
          await db.them(ma, hopLe.loai, hopLe.noiDung);
          return { trangThai: 201, ma };
        } catch (e) {
          if (e.code !== 'ER_DUP_ENTRY' || lan >= 3) throw e;
        }
      }
    }

    return { gui };
  }
`;

const NEN_74U = ma`
  const express = require('express');
` + CSDL_74 + '\n' + ma`
  /* Lời giải 74t2 */
` + GIAI_74T2 + '\n' + ma`
  const db = taoCsdl(), gio = { bay: 1000 };
  const hop = taoHopThu(db, gio, taoSinhMa());
  // ---- hết phần có sẵn ----
`;

const LOI_429 = 'Bà con gửi nhiều quá. Vui lòng thử lại sau ít phút.';
const LOI_400 = 'Dữ liệu gửi lên không hợp lệ.';
const LOI_404 = 'Không tìm thấy mã này.';
const LOI_500 = 'Máy chủ đang bận, vui lòng thử lại sau.';
const DU = 'Nội dung đủ dài để qua.';

const SAI = (ma, loai, noiDung, cot = '') => "INSERT OR IGNORE INTO y_kien (ma_tra_cuu, loai, noi_dung" + (cot ? ', ' + cot.split('=')[0] : '') + ") VALUES ('" + ma + "', " + loai + ', ' + noiDung + (cot ? ', ' + cot.split('=')[1] : '') + '); SELECT COUNT(*) FROM y_kien';

module.exports = {
  n: 74,
  muc_tieu: [
    'Ôn cả Phần 9 bằng một câu hỏi tự soát cho mỗi ngày, dùng được khi đọc bất kỳ đoạn mã CSDL nào',
    'Viết lược đồ để **CSDL tự từ chối** dữ liệu sai (allow-list bằng `CHECK`, `UNIQUE`, `NOT NULL`), làm lớp cuối khi mã quên kiểm',
    'Ghép bộ đếm atomic, kiểm đầu vào và ghi có tham số thành một mô-đun gửi tin chịu được gửi dồn cùng lúc',
    'Bọc mô-đun đó thành route Express đúng luật: chỉ `req.ip`, `Retry-After`, 404 như nhau, lỗi CSDL thành 500 chung chung'
  ],
  hoc: [
    { k: 'p', t: 'Phần 9 đi từ một bảng trống tới bộ đếm chịu được một nghìn yêu cầu cùng lúc. Hôm nay gói lại bằng bảng dưới, rồi dựng tầng dữ liệu cho hộp thư mini của [[66]].' },
    { k: 'bang', dau: ['Ngày', 'Điều cốt lõi', 'Câu hỏi tự soát'], dong: [
      ['[[67]]', 'Bảng, kiểu, NULL, utf8mb4, ràng buộc', 'Mã quên kiểm thì CSDL có tự từ chối dữ liệu sai không?'],
      ['[[68]]', '`SELECT`, sắp xếp chọn trong bảng cố định, phân trang', 'Có chữ nào của người gọi đi vào **cấu trúc** câu không?'],
      ['[[69]]', 'Ghi, sửa, xoá mềm, thùng rác, nhật ký trước khi xoá thật', 'Mọi truy vấn đã lọc `deleted_at IS NULL` chưa?'],
      ['[[70]]', 'Khoá ngoại, `JOIN`, chỉ mục', 'Xoá dòng cha thì dòng con đi đâu?'],
      ['[[71]]', 'SQL injection, dấu `?`, kiểm kiểu trước `params`', 'Giá trị đi qua `?` chưa, và đúng là chuỗi hay số chưa?'],
      ['[[72]]', 'Đếm atomic: `UPDATE` có điều kiện, khoá chính, khoá duy nhất', 'Một nghìn yêu cầu đến cùng một mili giây thì sao?'],
      ['[[73]]', 'Nâng cấp chạy lại được, hạ cấp có chủ đích, sao lưu mã hoá', 'Thiếu bảng thì phía nào an toàn hơn cho người tố giác?']
    ] },
    { k: 'luat', t: 'Bốn luật của dự án đi xuyên Phần 9: “Allow-list, không deny-list.” (ràng buộc `CHECK`, bảng sắp xếp cố định, chuyển mức bảo mật cũ) · “Mọi giới hạn đếm phải atomic.” · “Fail-safe, không fail-open.” (dò cột, đếm PIN) · “Kiểm ở backend, luôn luôn.” (và kiểm lần cuối ở chính CSDL).' },

    { k: 'h', t: 'Dự án nhỏ: hộp thư mini có bộ đếm thật' },
    { k: 'p', t: 'Bộ đếm của hộp thư mini ở [[66]] nằm trong một `Map`: đúng trong một tiến trình, nhưng khởi động lại là về 0, chạy hai tiến trình là hai bộ đếm. Hôm nay chuyển nó vào CSDL, qua ba lớp, mỗi lớp một bài:' },
    { k: 'ds', t: [
      '**Lược đồ** (74t): hai bảng `y_kien`, `dem_gioi_han`, ràng buộc làm lớp chặn cuối.',
      '**Mô-đun gửi tin** (74t2): `taoHopThu(db, gio, sinhMa).gui(ip, than)`, không biết gì về HTTP, thử được bằng `Promise.all`.',
      '**Route** (74u): Express chỉ đọc `req.ip`, `req.body`, gọi mô-đun, đổi kết quả thành mã trạng thái.'
    ] },
    { k: 'p', t: 'Trình tự của `gui()`, mỗi bước một lý do:' },
    { k: 'so', t: [
      'Giành lượt cho khoá `gui:<ip>` bằng câu `UPDATE` có điều kiện ([[72]]). Hết lượt → 429; lúc đó mới đọc `het_han` để tính số giây phải chờ.',
      'Kiểm đầu vào theo allow-list ([[62]]): thân là đối tượng thường, `loai` nằm trong danh sách, `noi_dung` là chuỗi 10–2000 ký tự sau khi cắt khoảng trắng. Sai → 400. Lượt vẫn đã tính: đếm dư, không đếm thiếu ([[61]]).',
      'Ghi bằng câu có tham số, chỉ đúng các trường đã liệt kê. Mã tra cứu trùng (`ER_DUP_ENTRY`) → sinh mã khác, tối đa 3 lần; lỗi khác → ném lên để route trả 500 chung chung ([[65]]).'
    ] },
    { k: 'meo', t: 'Đọc `het_han` **sau** khi bị từ chối không phạm luật 6: quyết định đã nằm ở câu `UPDATE`, con số đọc ra chỉ để báo bà con chờ bao lâu. Lệch vài giây cũng không hại ai. Câu hỏi để phân biệt: kết quả của lần đọc có **quyết định** cho qua hay chặn không?' },
    { k: 'meo', t: 'Mã tra cứu không trùng là việc của ràng buộc `UNIQUE`. Mã chỉ cần bắt đúng lỗi trùng khoá và thử mã khác; mọi lỗi còn lại ném đi nguyên vẹn.' },
    { k: 'may', tieu: 'Thử bộ đếm với MySQL thật', buoc: [
      'Lấy máy chủ mini của [[66]] (thư mục `hop-thu-mini` ngoài kho dự án), cài thêm `npm install mysql2`, tạo một CSDL thử trên MySQL 8 của máy bạn.',
      'Chuyển lược đồ của 74t sang MySQL: `INT AUTO_INCREMENT`, `DATETIME DEFAULT CURRENT_TIMESTAMP`, giữ các `CHECK` (MySQL 8.0.16 trở lên mới thực thi `CHECK`).',
      'Viết lại từng hàm của `taoCsdl()` bằng đúng câu SQL ghi ở chú thích, qua `pool.query(sql, params)`; `affectedRows` nằm ở phần tử đầu của kết quả. Đồng hồ dùng `NOW()` của CSDL thay cho `gio.bay`.',
      'Bắn 20 yêu cầu cùng lúc: `seq 20 | xargs -P 20 -I{} curl -s -o /dev/null -w "%{http_code}\\n" -X POST localhost:4000/api/y-kien -H "Content-Type: application/json" -d \'{"loai":"gop-y","noi_dung":"Thử gửi dồn cùng lúc"}\' | sort | uniq -c`. Số dòng 201 **không được quá 3**.',
      'Thấy dòng 500 thì đọc log. Câu bị InnoDB huỷ vì kẹt khoá là chuyện có thật khi nhiều yêu cầu cùng tạo một dòng mới; đó là lý do `giu-cho-gui.js` thử lại khi gặp kẹt khoá ([[72]]). Ghi lại điều bạn thấy.',
      'Đổi tạm sang cách “đọc rồi ghi” (`docDem` rồi so với `TOI_DA`), bắn lại, đếm số 201. Xoá CSDL thử khi xong.'
    ] },
    { k: 'du-an', t: 'Hộp thư mini có ba lớp. Mở `server/src/routes/submissions.js` và chỉ đọc danh sách `import` ở đầu tệp: mỗi thư viện trong `../lib/` là một lớp bảo vệ hay một việc mà bản mini chưa có. Chọn năm cái, đoán mỗi cái làm gì từ tên, rồi mở khối chú thích đầu tệp tương ứng để kiểm đoán của mình.' }
  ],
  lam: [
    { k: 'thu', id: '74t', loai: 'sql',
      de: 'Viết lược đồ hộp thư mini. Bảng `y_kien`: `id INTEGER PRIMARY KEY AUTOINCREMENT`; `ma_tra_cuu TEXT NOT NULL UNIQUE`; `loai TEXT NOT NULL` chỉ nhận `to-giac`, `phan-anh`, `gop-y` (SQLite không có ENUM: dùng `CHECK (loai IN (…))`); `noi_dung TEXT NOT NULL` dài 10–2000 ký tự (`CHECK (length(noi_dung) BETWEEN 10 AND 2000)`); `trang_thai TEXT NOT NULL DEFAULT \'moi\'` chỉ nhận `moi`, `dang-xu-ly`, `da-xu-ly`; `ngay_gui TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP`; `deleted_at TEXT` (thùng rác, [[69]]). Chỉ mục `idx_y_kien_trang_thai` trên `(trang_thai, ngay_gui)` cho trang danh sách cán bộ. Bảng `dem_gioi_han (khoa TEXT PRIMARY KEY, so INTEGER NOT NULL, het_han INTEGER NOT NULL)` như [[72]]. Máy chấm sẽ thử ghi dữ liệu sai vào bảng của bạn.',
      mau: ma`
        CREATE TABLE y_kien (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          ma_tra_cuu VARCHAR(6) NOT NULL,
          loai VARCHAR(10) NOT NULL,
          noi_dung VARCHAR(2000) NOT NULL,
          trang_thai VARCHAR(12) DEFAULT 'moi',
          ngay_gui TEXT DEFAULT CURRENT_TIMESTAMP,
          deleted_at TEXT
        );

        CREATE TABLE dem_gioi_han (khoa TEXT, so INTEGER, het_han INTEGER);
      `,
      giai: ma`
        CREATE TABLE y_kien (
          id          INTEGER PRIMARY KEY AUTOINCREMENT,
          ma_tra_cuu  TEXT NOT NULL UNIQUE,
          loai        TEXT NOT NULL CHECK (loai IN ('to-giac', 'phan-anh', 'gop-y')),
          noi_dung    TEXT NOT NULL CHECK (length(noi_dung) BETWEEN 10 AND 2000),
          trang_thai  TEXT NOT NULL DEFAULT 'moi' CHECK (trang_thai IN ('moi', 'dang-xu-ly', 'da-xu-ly')),
          ngay_gui    TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          deleted_at  TEXT
        );
        CREATE INDEX idx_y_kien_trang_thai ON y_kien (trang_thai, ngay_gui);

        CREATE TABLE dem_gioi_han (
          khoa     TEXT PRIMARY KEY,
          so       INTEGER NOT NULL,
          het_han  INTEGER NOT NULL
        );
      `,
      giai_thich: 'SQLite không kiểm độ dài `VARCHAR`, không có ENUM ([[67]]): bản mẫu nhận nhóm `spam`, nhận nội dung 4 ký tự, nhận hai hồ sơ cùng mã. `dem_gioi_han` thiếu khoá chính thì `ON CONFLICT(khoa)` không có gì để bám, và hai yêu cầu song song tạo được hai dòng đếm cho cùng một khoá: bộ đếm bị chia đôi. Ràng buộc trong lược đồ là lớp chặn cuối, đứng giữa **mọi** đường ghi: route, tệp nâng cấp, câu SQL ai đó gõ tay.',
      goi_y: ['`CHECK (…)` viết ngay sau kiểu cột, như `NOT NULL`.', '`length()` của SQLite đếm ký tự, không đếm byte.', 'Chỉ mục nhiều cột: `CREATE INDEX tên ON bảng (cột1, cột2)`.'],
      kiem: [
        { sau: "INSERT INTO y_kien (ma_tra_cuu, loai, noi_dung) VALUES ('HT0001', 'phan-anh', 'Đèn đường hẻm 12 hỏng nhiều ngày.'); SELECT id, ma_tra_cuu, trang_thai, ngay_gui IS NOT NULL, deleted_at FROM y_kien", ra: [[1, 'HT0001', 'moi', 1, null]], ten: 'Tin hợp lệ ghi được; id, trạng thái, ngày gửi tự điền' },
        { sau: SAI('HT0002', "'spam'", "'" + DU + "'"), ra: [[1]], ten: 'Nhóm lạ bị từ chối (CHECK theo allow-list)' },
        { sau: SAI('HT0003', "'gop-y'", "'ngắn'"), ra: [[1]], ten: 'Nội dung dưới 10 ký tự bị từ chối' },
        { sau: SAI('HT0004', "'gop-y'", "substr(replace(hex(zeroblob(1001)), '0', 'x'), 1, 2001)"), ra: [[1]], ten: 'Nội dung quá 2000 ký tự bị từ chối' },
        { sau: SAI('HT0001', "'gop-y'", "'" + DU + "'"), ra: [[1]], ten: 'Trùng mã tra cứu bị từ chối (UNIQUE)' },
        { sau: SAI('HT0005', "'gop-y'", "'" + DU + "'", "trang_thai='xong'"), ra: [[1]], ten: 'Trạng thái lạ bị từ chối' },
        { sau: "INSERT OR IGNORE INTO y_kien (ma_tra_cuu, noi_dung) VALUES ('HT0006', '" + DU + "'); SELECT COUNT(*) FROM y_kien", ra: [[1]], ten: 'Thiếu nhóm bị từ chối (NOT NULL)' },
        { sau: "INSERT INTO dem_gioi_han (khoa, so, het_han) VALUES ('gui:203.0.113.10', 0, 1900) ON CONFLICT(khoa) DO NOTHING; INSERT INTO dem_gioi_han (khoa, so, het_han) VALUES ('gui:203.0.113.10', 0, 1900) ON CONFLICT(khoa) DO NOTHING; SELECT COUNT(*) FROM dem_gioi_han", ra: [[1]], ten: 'Tạo dòng đếm hai lần cho cùng khoá: vẫn một dòng (khoá chính)' },
        { sau: "SELECT name FROM pragma_index_info('idx_y_kien_trang_thai') ORDER BY seqno", ra: [['trang_thai'], ['ngay_gui']], ten: 'Chỉ mục trên (trang_thai, ngay_gui)' }
      ] },
    { k: 'thu', id: '74t2', loai: 'js',
      de: 'Viết `taoHopThu(db, gio, sinhMa)` trả `{ gui }`, với `async gui(ip, than)` trả `{ trangThai, … }`. Có sẵn CSDL giả (mỗi hàm là một câu SQL, xem chú thích), `LOAI`, `TOI_DA = 3`, `CUA_SO = 900` giây, đồng hồ `gio.bay` (giây). Trình tự: (1) khoá `\'gui:\' + ip`: `db.taoDem(khoa, gio.bay + CUA_SO)` rồi `db.giuLuot(khoa, TOI_DA, gio.bay, gio.bay + CUA_SO)`; `affectedRows` khác 1 → đọc `db.docDem(khoa)`, trả `{ trangThai: 429, sauGiay: het_han − gio.bay }` (ít nhất 1). (2) `than` phải là đối tượng thường (không null, không mảng), `loai` là chuỗi trong `LOAI`, `noi_dung` là chuỗi dài 10–2000 sau khi `trim()`; sai → `{ trangThai: 400 }`. (3) `ma = sinhMa()`, `db.them(ma, loai, noiDungDaCat)`; gặp lỗi `code === \'ER_DUP_ENTRY\'` thì sinh mã khác, tối đa 3 lần tất cả, hết lần thì ném lỗi đó; lỗi khác ném ngay. Thành công → `{ trangThai: 201, ma }`.',
      mau: CSDL_74 + THU_74T2 + '\n' + ma`
        function taoHopThu(db, gio, sinhMa) {
          async function gui(ip, than) {
            if (!than || !than.loai || !than.noi_dung) return { trangThai: 400 };
            const khoa = 'gui:' + ip;
            await db.taoDem(khoa, gio.bay + CUA_SO);
            const d = await db.docDem(khoa);                 // đọc rồi mới quyết định
            if (d.so >= TOI_DA) return { trangThai: 429, sauGiay: d.het_han - gio.bay };
            await db.giuLuot(khoa, TOI_DA, gio.bay, gio.bay + CUA_SO);
            const ma = sinhMa();
            await db.them(ma, than.loai, than.noi_dung);
            return { trangThai: 201, ma };
          }
          return { gui };
        }

        guiDon(6).then((x) => console.log(JSON.stringify(x)));
      `,
      giai: CSDL_74 + THU_74T2 + '\n' + GIAI_74T2 + '\n' + ma`
        guiDon(6).then((x) => console.log(JSON.stringify(x)));
      `,
      giai_thich: 'Bản mẫu đọc bộ đếm rồi mới quyết định: sáu yêu cầu cùng lúc đều đọc thấy 0 lượt, cả sáu được ghi. Nó có gọi `giuLuot` nhưng bỏ qua kết quả, nên câu atomic cũng vô ích. Nó còn kiểm sau khi đếm (yêu cầu sai dạng không tốn lượt, kẻ phá thử thoải mái), chỉ kiểm “có giá trị” chứ không kiểm allow-list (`spam` lọt vào), không xét cửa sổ đã hết, và không thử lại khi trùng mã. Bản đúng để câu `UPDATE` quyết định, kiểm đầu vào bằng allow-list, và chỉ ghi đúng các trường đã kiểm.',
      goi_y: ['Tách ba hàm nhỏ: `giuLuotGui(ip)`, `docThan(than)`, rồi `gui` gọi lần lượt.', 'Vòng thử lại: `for (let lan = 1; ; lan += 1) { … catch (e) { if (e.code !== \'ER_DUP_ENTRY\' || lan >= 3) throw e; } }`.', 'Thử `kichBan()` bằng `console.log` để thấy từng bước.'],
      kiem: [
        { goi: 'guiDon', vao: [6], ra: { trangThai: [201, 201, 201, 429, 429, 429], soTin: 3 }, bao: 'Sáu yêu cầu cùng lúc từ một mạng: đúng 3 tin được ghi.' },
        { goi: 'guiDon', vao: [2], ra: { trangThai: [201, 201], soTin: 2 } },
        { goi: 'kichBan', vao: [], ra: [400, 201, 201, 429, 900, 201, 429, 300, 201], bao: 'Yêu cầu sai dạng vẫn tính lượt; mạng khác có bộ đếm riêng; hết cửa sổ thì mở lại.' },
        { goi: 'kiemDauVao', vao: [], ra: { ra: [400, 400, 400, 400, 400, 400, 400, 400, 400], soTin: 0 }, bao: 'Allow-list cho thân, nhóm, nội dung.' },
        { goi: 'maTrung', vao: [['HT0001', 'HT0001', 'HT0002']], ra: { ra: ['HT0001', 'HT0002'], soTin: 2 }, bao: 'Mã trùng thì sinh mã khác.' },
        { goi: 'maTrung', vao: [['HT0001', 'HT0001', 'HT0001', 'HT0001']], ra: { ra: ['HT0001', 'nem:ER_DUP_ENTRY'], soTin: 1 }, bao: 'Tối đa 3 lần, rồi ném lỗi.' },
        { goi: 'loiKho', vao: [], ra: 'nem:ECONNRESET', bao: 'Lỗi khác trùng khoá: ném ngay, không thử lại.' }
      ] },
    { k: 'tu-luan', id: '74v', de: 'Chọn ba lỗi bạn nghĩ dễ mắc nhất khi tự viết tầng CSDL cho một hệ thống như hộp thư này. Với mỗi lỗi viết: hậu quả cụ thể với người tố giác, và một câu hỏi tự soát (như cột cuối của bảng ôn tập) để bắt nó khi đọc lại mã.',
      goi_y: 'Ví dụ: quên `deleted_at IS NULL` ở một truy vấn mới, tin đã xoá hiện lại (“mọi truy vấn đã lọc thùng rác chưa?”); nối chuỗi một giá trị vào câu SQL, lộ bảng danh tính (“có chữ nào của người gọi đi vào câu không?”); đọc rồi mới ghi ở bộ đếm, kẻ phá gửi dồn làm ngập kênh, tin thật chìm (“một nghìn yêu cầu cùng lúc thì sao?”); quên phạm vi xem ở một màn hình mới, cán bộ đọc được tin tố cáo cán bộ (“truy vấn này đã AND với điều kiện phạm vi chưa?”).' }
  ],
  kiem: [
    { id: '74a', hoi: 'Cột `loai` chỉ nhận ba giá trị. Trên SQLite, viết gì để CSDL tự từ chối giá trị lạ?', chon: ['`VARCHAR(10)`', '`ENUM(…)`', '`CHECK (loai IN (\'to-giac\', \'phan-anh\', \'gop-y\'))`', '`DEFAULT \'gop-y\'`'], dung: 2, giai: 'SQLite không kiểm độ dài VARCHAR, không có ENUM.' },
    { id: '74b', hoi: 'Trang danh sách cho chọn cách sắp xếp. Cách đúng?', chon: ['`ORDER BY ?`', 'Chọn đoạn `ORDER BY` trong một bảng cố định bằng `Object.hasOwn`, giá trị lạ thì dùng mặc định', 'Nối tên cột người gọi gửi lên', 'Lọc dấu nháy rồi nối'], dung: 1, giai: '[[68]], [[71]].' },
    { id: '74c', hoi: 'Cán bộ bấm “xoá” một hồ sơ. Dự án làm gì trước tiên?', chon: ['Đặt `deleted_at`, `deleted_by`: hồ sơ vào thùng rác, mọi truy vấn khác lọc `deleted_at IS NULL`', '`DELETE` ngay', 'Chép sang bảng khác rồi xoá', 'Không cho xoá'], dung: 0, giai: '[[69]]: xoá thật là việc của lãnh đạo, ghi nhật ký trước.' },
    { id: '74d', hoi: 'Liệt kê hồ sơ kèm tên cán bộ phụ trách, dùng `LEFT JOIN` thay vì `JOIN`. Vì sao?', chon: ['Chạy nhanh hơn', 'Vì `JOIN` bị cấm', 'Để bỏ hồ sơ chưa giao', 'Hồ sơ chưa giao cho ai (`can_bo_id` NULL) vẫn phải hiện'], dung: 3, giai: '[[70]].' },
    { id: '74e', hoi: '`pool.query(\'… WHERE loai = ?\', [req.query.nhom])` với `?nhom=a&nhom=b`. Thiếu gì?', chon: ['Không thiếu gì: đã có tham số', 'Thiếu `multipleStatements`', 'Thiếu `LIMIT`', 'Kiểm kiểu (chuỗi, trong allow-list) trước khi vào `params`: mảng bị bung thành danh sách'], dung: 3, giai: '[[71]].' },
    { id: '74f', hoi: 'Bộ đếm gửi tin của hộp thư mini. Cách nào đúng?', chon: ['Giành lượt **trước** bằng một câu `UPDATE` có điều kiện rồi xem `affectedRows`, sau đó mới kiểm nội dung', 'Kiểm nội dung trước, hợp lệ mới `SELECT COUNT` rồi `INSERT`', 'Đếm trong một biến JS', 'Đếm ở trình duyệt'], dung: 0, giai: '[[72]].' },
    { id: '74g', hoi: 'Mã tra cứu có ràng buộc `UNIQUE`. Mã vừa sinh bị trùng. Chỗ bảo đảm không trùng nằm ở đâu?', chon: ['Ở câu `SELECT` kiểm trước khi ghi', 'Ở bộ sinh mã ngẫu nhiên', 'Ở ràng buộc `UNIQUE`; mã chỉ cần bắt đúng lỗi trùng khoá, sinh mã khác thử lại vài lần, quá số lần thì báo lỗi', 'Ở `INSERT OR REPLACE`'], dung: 2, giai: '`SELECT` trước chỉ làm trùng hiếm hơn; không bắt lỗi trùng khoá thì lần trùng hiếm hoi thành lỗi 500.' },
    { id: '74h', hoi: 'Mã mới đã lên máy chủ nhưng chưa ai chạy tệp nâng cấp thêm cột cờ. Đúng tinh thần dự án là gì?', chon: ['Lỗi 500 cho tới khi chạy', 'Chạy thiếu theo phía an toàn đã ghi trong tệp nâng cấp: cán bộ không thấy hồ sơ nào cho tới khi chạy', 'Cho xem hết vì chưa có cờ', 'Mã tự chạy `ALTER TABLE` lúc khởi động'], dung: 1, giai: '[[73]].' }
  ],
  them: [
    { k: 'thu', id: '74u', loai: 'express', cao: true,
      de: 'Bọc mô-đun 74t2 (có sẵn: `db`, `hop`) thành hai route. `POST /api/y-kien`: `hop.gui(req.ip, req.body)`; 201 → `{ ma }`; 400 → `{ error: \'' + LOI_400 + '\' }`; 429 → tiêu đề `Retry-After` là `sauGiay` và `{ error: \'' + LOI_429 + '\' }`. IP **chỉ** lấy từ `req.ip`. `GET /api/tra-cuu/:ma`: cắt khoảng trắng, đổi chữ hoa, phải khớp `/^HT\\d{4}$/` mới hỏi `db.tim(ma)`; sai dạng, không có, hoặc đã vào thùng rác (`deleted_at` khác `null`) đều trả cùng 404 `{ error: \'' + LOI_404 + '\' }`; có thì `{ ma, trang_thai }`. Express 4 không tự bắt lỗi của hàm `async`: bọc `try … catch` rồi `next(err)`. Trạm lỗi cuối ghi `console.error` và trả 500 `{ error: \'' + LOI_500 + '\' }`, không lộ chi tiết.',
      mau: NEN_74U + '\n' + ma`
        const app = express();
        app.use(express.json());

        app.post('/api/y-kien', async (req, res) => {
          const ip = req.headers['x-forwarded-for'] || req.ip;    // lấy IP thật sau proxy
          const kq = await hop.gui(ip, req.body);
          if (kq.trangThai === 201) return res.status(201).json({ ma: kq.ma });
          if (kq.trangThai === 429) return res.status(429).json({ error: 'Bà con gửi nhiều quá. Vui lòng thử lại sau ít phút.' });
          res.status(400).json({ error: 'Dữ liệu gửi lên không hợp lệ.' });
        });

        app.get('/api/tra-cuu/:ma', async (req, res) => {
          if (!/^HT\d{4}$/.test(req.params.ma)) return res.status(400).json({ error: 'Mã sai dạng.' });
          const hs = await db.tim(req.params.ma);
          if (!hs) return res.status(404).json({ error: 'Không tìm thấy mã này.' });
          res.json({ ma: hs.ma_tra_cuu, trang_thai: hs.trang_thai });
        });

        app.use((err, req, res, next) => {
          res.status(500).json({ error: err.message });
        });

        app.listen(4000);
      `,
      giai: NEN_74U + '\n' + ma`
        const app = express();
        app.use(express.json());

        app.post('/api/y-kien', async (req, res, next) => {
          try {
            const kq = await hop.gui(req.ip, req.body);            // luật 3: chỉ req.ip
            if (kq.trangThai === 201) return res.status(201).json({ ma: kq.ma });
            if (kq.trangThai === 429) {
              res.set('Retry-After', String(kq.sauGiay));
              return res.status(429).json({ error: 'Bà con gửi nhiều quá. Vui lòng thử lại sau ít phút.' });
            }
            res.status(400).json({ error: 'Dữ liệu gửi lên không hợp lệ.' });
          } catch (err) {
            next(err);
          }
        });

        app.get('/api/tra-cuu/:ma', async (req, res, next) => {
          try {
            const maTra = String(req.params.ma).trim().toUpperCase();
            const hs = /^HT\d{4}$/.test(maTra) ? await db.tim(maTra) : null;
            if (!hs || hs.deleted_at !== null) return res.status(404).json({ error: 'Không tìm thấy mã này.' });
            res.json({ ma: hs.ma_tra_cuu, trang_thai: hs.trang_thai });
          } catch (err) {
            next(err);
          }
        });

        app.use((err, req, res, next) => {
          console.error('[hộp thư mini]', err.code || err.message);
          res.status(500).json({ error: 'Máy chủ đang bận, vui lòng thử lại sau.' });
        });

        app.listen(4000);
      `,
      giai_thich: 'Bản mẫu có năm lỗi đã gặp trong Phần 8–9. Tin `X-Forwarded-For` của người gọi: đổi tiêu đề là có bộ đếm mới (luật “IP chỉ lấy từ `req.ip`”). Thiếu `Retry-After`. Hàm `async` không bắt lỗi: CSDL hỏng là yêu cầu treo, không bao giờ có trả lời. Trạm lỗi trả `err.message` ra ngoài. Tra cứu trả hồ sơ trong thùng rác, và trả 400 khác 404 nên người dò biết mã nào đúng dạng. Bản đúng: mỗi đường đi đều kết thúc bằng một câu trả lời đã định trước.',
      goi_y: ['Mỗi route: `async (req, res, next) => { try { … } catch (err) { next(err); } }`.', 'Tra cứu: tính `maTra` trước, sai dạng thì không hỏi CSDL, gộp ba trường hợp vào một `if`.', 'Trạm lỗi có đủ 4 tham số `(err, req, res, next)`.'],
      mau_yc: [
        { method: 'POST', url: '/api/y-kien', body: { loai: 'phan-anh', noi_dung: 'Đèn đường hẻm 12 hỏng nhiều ngày.' }, ten: 'gửi' },
        { method: 'GET', url: '/api/tra-cuu/ht0001', ten: 'tra cứu' },
        { method: 'GET', url: '/api/tra-cuu/HT0900', ten: 'thùng rác' },
        { method: 'POST', url: '/api/y-kien', body: { loai: 'gop-y', noi_dung: 'Thử mất kết nối [gay-loi-kho]' }, ten: 'CSDL hỏng' }
      ],
      kiem: [
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { loai: 'phan-anh', noi_dung: 'Đèn đường hẻm 12 hỏng nhiều ngày.' } }, trang_thai: 201, json_co: { ma: 'HT0001' } },
        { yeu_cau: { method: 'GET', url: '/api/tra-cuu/ht0001' }, trang_thai: 200, json_co: { ma: 'HT0001', trang_thai: 'moi' }, bao: 'Cắt khoảng trắng, đổi chữ hoa trước khi kiểm dạng.' },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { loai: 'spam', noi_dung: DU } }, trang_thai: 400, json_co: { error: LOI_400 } },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { loai: 'to-giac', noi_dung: 'Có người lạ tụ tập gần cổng trường.' } }, trang_thai: 201, json_co: { ma: 'HT0002' } },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { loai: 'gop-y', noi_dung: 'Đổi tiêu đề để được đếm lại.' }, headers: { 'x-forwarded-for': '198.51.100.99' } }, trang_thai: 429, tieu_de: { 'retry-after': '900' }, json_co: { error: LOI_429 }, bao: 'Lần thứ tư từ cùng req.ip, dù đổi X-Forwarded-For.' },
        { yeu_cau: { method: 'GET', url: '/api/tra-cuu/HT0900' }, trang_thai: 404, json_co: { error: LOI_404 }, bao: 'Hồ sơ trong thùng rác: trả lời như không có.' },
        { yeu_cau: { method: 'GET', url: '/api/tra-cuu/HT9999' }, trang_thai: 404, json_co: { error: LOI_404 } },
        { yeu_cau: { method: 'GET', url: '/api/tra-cuu/abc' }, trang_thai: 404, json_co: { error: LOI_404 }, bao: 'Sai dạng cũng cùng một câu trả lời.' },
        { yeu_cau: { method: 'POST', url: '/api/y-kien', body: { loai: 'gop-y', noi_dung: 'Thử mất kết nối [gay-loi-kho]' }, ip: '198.51.100.7' }, trang_thai: 500, json_co: { error: LOI_500 }, khong_co_chu: 'ECONNRESET', bao: 'Lỗi CSDL thành 500 chung chung, không lộ chi tiết.' },
        { ma_co: 'req.ip' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'MySQL 8.0: CHECK constraints', url: 'https://dev.mysql.com/doc/refman/8.0/en/create-table-check-constraints.html', loai: 'doc' },
      { ten: 'SQLite: CREATE TABLE (ràng buộc cột, CHECK)', url: 'https://www.sqlite.org/lang_createtable.html', loai: 'doc' },
      { ten: 'OWASP: Database Security Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Database_Security_Cheat_Sheet.html', loai: 'doc' },
      { ten: 'SQLBolt: bài tập SQL tương tác', url: 'https://sqlbolt.com/', loai: 'doc' },
      { ten: 'YouTube: SQL constraints (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=sql+constraints+check+unique+not+null', loai: 'video' }
    ] }
  ]
};
