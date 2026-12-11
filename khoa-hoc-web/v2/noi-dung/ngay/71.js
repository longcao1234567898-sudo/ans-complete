'use strict';
const { ma } = require('../../cong-cu');

const CO_SAN_71 = ma`
  // ---- có sẵn, giữ nguyên ----
  const NHOM = ['to-giac', 'phan-anh', 'gop-y'];
  const TRANG_THAI = ['moi', 'dang-xu-ly', 'da-xu-ly'];
  /* Giả lập cách mysql2 (bản 3.17 trở lên) ghép giá trị vào dấu ? (rút gọn): chỉ để bạn console.log xem câu cuối.
     Mảng bung thành danh sách; đối tượng ngoài mệnh đề SET thành '[object Object]'. */
  function thoat(gt) {
    if (gt === null || gt === undefined) return 'NULL';
    if (typeof gt === 'number') return String(gt);
    if (Array.isArray(gt)) return gt.map(thoat).join(', ');
    if (typeof gt === 'object') return thoat(String(gt));
    return "'" + String(gt).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
  }
  function dinhDang(sql, params) { let i = 0; return sql.replace(/\?/g, () => thoat(params[i++])); }
  // ---- hết phần có sẵn ----
`;

const GIAI_71T = ma`
  function traCuu(ma) {
    return {
      sql: 'SELECT trang_thai, ngay_gui FROM submissions WHERE ma_tra_cuu = ? AND deleted_at IS NULL',
      params: [String(ma ?? '')],
    };
  }

  function theoCanBo(id) {
    const s = String(id ?? '').trim();
    if (!/^[0-9]{1,10}$/.test(s)) return null;
    return { sql: 'SELECT id FROM submissions WHERE can_bo_id = ?', params: [Number(s)] };
  }

  function theoNhom(ds) {
    if (!Array.isArray(ds)) return null;
    const hop = [...new Set(ds.filter((x) => typeof x === 'string' && NHOM.includes(x)))];
    if (hop.length === 0) return null;
    return {
      sql: \`SELECT id FROM submissions WHERE loai IN (\${hop.map(() => '?').join(', ')})\`,
      params: hop,
    };
  }
`;

const GIAI_71U = ma`
  const CACH_SAP_XEP = {
    moi_nhat: 'ORDER BY ngay_gui DESC, id DESC',
    cu_nhat: 'ORDER BY ngay_gui ASC, id ASC',
  };

  function locHoSo(loc) {
    const l = loc && typeof loc === 'object' && !Array.isArray(loc) ? loc : {};
    const where = ['deleted_at IS NULL'];
    const params = [];

    if (l.trang_thai !== undefined) {
      if (typeof l.trang_thai !== 'string' || !TRANG_THAI.includes(l.trang_thai)) return null;
      where.push('trang_thai = ?');
      params.push(l.trang_thai);
    }
    if (l.khu_vuc !== undefined) {
      if (typeof l.khu_vuc !== 'string' || l.khu_vuc.length === 0 || l.khu_vuc.length > 50) return null;
      where.push('khu_vuc = ?');
      params.push(l.khu_vuc);
    }
    if (l.tu_ngay !== undefined) {
      if (typeof l.tu_ngay !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(l.tu_ngay)) return null;
      where.push('ngay_gui >= ?');
      params.push(l.tu_ngay);
    }
    const k = String(l.sap_xep ?? '');
    const thuTu = Object.hasOwn(CACH_SAP_XEP, k) ? CACH_SAP_XEP[k] : CACH_SAP_XEP.moi_nhat;

    return {
      sql: 'SELECT id, ma_tra_cuu FROM submissions WHERE ' + where.join(' AND ') + ' ' + thuTu + ' LIMIT 20',
      params,
    };
  }
`;

const NAP_71T2 = "INSERT INTO submissions (ma_tra_cuu, loai, noi_dung, an_danh, trang_thai, khu_vuc, can_bo_id, ngay_gui) VALUES " +
  "('L1A5UV','gop-y','Đề nghị giảm 50% phí gửi xe cho người cao tuổi.',1,'moi','Khu phố 1',NULL,'2026-11-29')," +
  "('L2B6WX','phan-anh','Bãi xe thu 500 nghìn mỗi tháng, cao hơn giá niêm yết.',1,'moi','Khu phố 2',NULL,'2026-11-30')," +
  "('L3C7YZ','phan-anh','Biển ghi sai mã ô đỗ A_12, người dân không tìm thấy.',1,'moi','Khu phố 3',NULL,'2026-12-01')," +
  "('L4D8ZA','phan-anh','Ô đỗ A512 bị chiếm làm chỗ bán hàng.',1,'moi','Khu phố 1',NULL,'2026-12-02');\n";
const CAU_TRA = 'SELECT trang_thai, ngay_gui FROM submissions WHERE ma_tra_cuu = ? AND deleted_at IS NULL';
const DAU_71U = 'SELECT id, ma_tra_cuu FROM submissions WHERE ';

module.exports = {
  n: 71,
  muc_tieu: [
    'Hiểu **SQL injection**: chữ người dùng gõ bị CSDL đọc thành lệnh, và vì sao một ô “Mã tra cứu” đủ để lộ danh tính người tố giác',
    'Viết mọi truy vấn bằng dấu `?` và mảng tham số; biết dấu `?` thay được gì (giá trị) và không thay được gì (tên cột, chiều sắp xếp)',
    'Biết các bẫy còn lại: mysql2 biến mảng thành danh sách và đối tượng thành cặp `cột = giá trị`; không bao giờ bật chạy nhiều câu một lần',
    'Phân biệt đoạn SQL **do mã sinh ra** (được ghép) với **giá trị từ người dùng** (chỉ qua `?`)'
  ],
  hoc: [
    { k: 'p', t: 'Trang tra cứu nhận một mã 6 ký tự rồi hỏi CSDL. Giả sử ai đó viết câu hỏi bằng cách **nối chuỗi**:' },
    { k: 'ma', ngon: 'js', t: ma`
      // ĐỪNG BAO GIỜ VIẾT THẾ NÀY
      const sql = "SELECT trang_thai FROM submissions WHERE ma_tra_cuu = '" + req.query.ma + "'";
      const [rows] = await pool.query(sql);
    ` },
    { k: 'p', t: 'Người gõ `K7M2QX` thì câu đúng như ý. Người gõ `\' OR \'1\'=\'1` thì dấu nháy của họ **đóng** chuỗi của bạn, phần còn lại thành lệnh: `WHERE ma_tra_cuu = \'\' OR \'1\'=\'1\'`, đúng với mọi hàng. Gõ khéo hơn với `UNION SELECT` là kéo được cả bảng danh tính ra trang tra cứu. Thử ngay:' },
    { k: 'widget', ten: 'sql-tiem' },
    { k: 'ds', t: [
      'Gốc lỗi: **dữ liệu** và **lệnh** đi chung một chuỗi, CSDL không phân biệt được chữ nào của bạn, chữ nào của người gõ.',
      'Đây là lỗi kinh điển, đứng đầu danh sách OWASP nhiều năm. Với hệ thống này, hậu quả là danh tính người tố giác: không hoàn tác được.',
      'Chặn bằng cách lọc dấu nháy, chữ `UNION`, `--`… là **deny-list**: luôn có cách viết bạn chưa nghĩ tới (mã hoá khác, chú thích kiểu khác). Luật 5 nói: “Allow-list, không deny-list.”'
    ] },

    { k: 'h', t: 'Câu lệnh có tham số' },
    { k: 'ma', ngon: 'js', t: ma`
      // cách dự án viết ở mọi chỗ
      const [rows] = await pool.query(
        'SELECT trang_thai FROM submissions WHERE ma_tra_cuu = ? AND deleted_at IS NULL',
        [String(req.query.ma ?? '')]
      );
    ` },
    { k: 'ds', t: [
      'Câu SQL là **hằng**, viết sẵn trong mã. Giá trị đi riêng trong mảng. Thư viện `mysql2` thoát giá trị (bọc nháy, thêm `\\` trước nháy bên trong) trước khi ghép: `\' OR \'1\'=\'1` thành **một chuỗi** để so, không thành lệnh.',
      '`pool.query(sql, params)` thoát ở phía máy chủ Node; `pool.execute(sql, params)` gửi câu và giá trị riêng cho MySQL (prepared statement thật). Cả hai đều an toàn với giá trị. Dự án dùng `query`: đếm bằng `grep -rn "pool.query" server/src | wc -l` và `grep -rn "pool.execute" server/src | wc -l`.',
      '**Đừng tự viết hàm thoát chuỗi.** Thư viện đã xử lý những ca bạn không nghĩ ra (dấu `\\`, bảng mã, kiểu dữ liệu).'
    ] },

    { k: 'h', t: 'Dấu ? thay được gì, không thay được gì' },
    { k: 'bang', dau: ['Thứ cần đưa vào câu', 'Cách đúng'], dong: [
      ['Giá trị: mã, số, ngày, từ khoá tìm', 'Dấu `?` + mảng tham số'],
      ['Danh sách giá trị cho `IN (…)`', 'Sinh đúng số dấu `?`: `ds.map(() => \'?\').join(\', \')`, rồi `params.push(...ds)`'],
      ['Tên cột, chiều sắp xếp, tên bảng', 'Chọn trong bảng cố định do mã viết sẵn ([[68]]), không bao giờ chép chữ người gọi'],
      ['Đoạn điều kiện phạm vi, đoạn sắp xếp', 'Mã sinh ra rồi ghép bằng `${…}`; giá trị bên trong (nếu có) vẫn đi qua `params`']
    ] },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/routes/admin/submissions.js (rút gọn): IN với số dấu ? đúng bằng số phần tử
      where.push(\`s.status IN (\${phan.trangThai.map(() => '?').join(', ')})\`);
      params.push(...phan.trangThai);

      // ghép đoạn DO MÃ SINH (phạm vi hồ sơ, ngày 64), giá trị của nó đi theo params
      const phamVi = await dieuKienXem(req.staff);
      where.push(phamVi.sql);
      params.push(...phamVi.params);
    ` },
    { k: 'luat', t: 'Câu hỏi để soát một dòng `${…}` trong câu SQL: “Chuỗi này có chứa **bất cứ chữ nào** người ngoài gửi tới không?” Nếu có, dù chỉ một ký tự, chuyển nó sang `?`. Nếu không thể (tên cột), chuyển sang bảng cố định.' },

    { k: 'h', t: 'Bẫy còn lại: kiểu dữ liệu' },
    { k: 'ds', t: [
      'Express 4 hiểu `?ma[]=a&ma[]=b` thành **mảng** và `?ma[x]=1` thành **đối tượng**; thân JSON cũng chứa được mảng, đối tượng.',
      '**Mảng**: `mysql2` không ném lỗi, nó bung mảng thành danh sách. `WHERE can_bo_id = ?` với `[\'1\', \'2\']` thành `WHERE can_bo_id = \'1\', \'2\'`: lỗi cú pháp, người gọi nhận 500. Trong `IN (?)` thì không lỗi mà lọc theo cả danh sách người gọi tự chọn.',
      '**Đối tượng**: bản `mysql2` cũ (trước 3.17.0, dùng thư viện `sqlstring`) bung đối tượng thành cặp `cột = giá trị`. `{ can_bo_id: 1 }` biến `WHERE can_bo_id = ?` thành một biểu thức so cột với chính nó, đúng với mọi hàng có cán bộ. Lỗ hổng này được công bố năm 2022. Từ 3.17.0, `mysql2` dùng `sql-escaper`: đối tượng nằm ngoài mệnh đề `SET` thành chuỗi `\'[object Object]\'`.',
      'Xem bản dự án đang khoá: `grep -A1 \'"node_modules/mysql2"\' server/package-lock.json` (lúc viết bài là 3.24.6). Nhưng đừng để an toàn phụ thuộc phiên bản thư viện: kiểm kiểu trước ([[62]]: `typeof x === \'string\'`), hoặc ép kiểu tường minh (`String(x)`, `Number(x)` sau khi kiểm bằng biểu thức chính quy) trước khi đẩy vào `params`.',
      'Không bao giờ bật `multipleStatements: true` khi tạo bể kết nối. Mặc định `mysql2` chỉ chạy **một** câu mỗi lần gọi, nên một chuỗi lọt có `; DROP TABLE …` cũng không chạy được câu thứ hai. Bể kết nối trong `server/src/db.js` không bật nó.'
    ] },
    { k: 'h', t: 'Ký tự đại diện trong LIKE' },
    { k: 'p', t: 'Ô tìm kiếm thường viết `noi_dung LIKE ?` với tham số `\'%\' + q + \'%\'`. Không có tiêm (chữ vẫn nằm trong params), nhưng trong mẫu `LIKE` thì `%` nghĩa là “chuỗi bất kỳ” và `_` nghĩa là “một ký tự bất kỳ”. Người gõ `50%` sẽ khớp cả “500 nghìn”; gõ `A_12` khớp cả “A512”; một mẫu dài toàn `%_%_%_` bắt CSDL dò rất nặng.' },
    { k: 'ma', ngon: 'js', t: ma`
      function mauTim(q) {
        const sach = String(q ?? '').slice(0, 100)      // giới hạn độ dài trước
          .replace(/[\\%_]/g, '\\$&');                  // \  %  _  mang nghĩa đen
        return { sql: 'SELECT id FROM submissions WHERE noi_dung LIKE ?', params: ['%' + sach + '%'] };
      }
      // MySQL lấy \ làm ký tự thoát mặc định của LIKE. SQLite thì không: phải viết ESCAPE.
    ` },
    { k: 'meo', t: 'Trong SQLite (bài thử bên dưới), chọn một ký tự thoát rồi khai báo: `LIKE \'%50!%%\' ESCAPE \'!\'` nghĩa là `!%` là dấu phần trăm thật.' },
    { k: 'canh', t: 'Câu lệnh có tham số chặn được tiêm qua **giá trị**. Nó không cứu được câu viết sai ý (quên `deleted_at IS NULL`, quên phạm vi), cũng không cứu được tên cột ghép từ chữ người gọi. Ba lớp đi cùng nhau: tham số cho giá trị, bảng cố định cho cấu trúc, kiểm kiểu trước khi vào.' },
    { k: 'du-an', t: 'Tìm các chỗ ghép đoạn phạm vi: `grep -rn "phamVi.sql" server/src/routes | head`. Mở `dieuKienXem` trong `server/src/lib/pham-vi-ho-so.js` ([[64]]) và trả lời câu hỏi trong khung luật: chuỗi `phamVi.sql` có chứa chữ nào người ngoài gửi không, còn giá trị của nó đi đâu? Soát rộng hơn (mọi dòng `${…}` trong route) là việc của một phiên `RA-SOAT` theo quy trình dự án: thấy chỗ nghi ngờ thì ghi lại, không tự sửa, không đăng chi tiết lên chỗ công khai (CLAUDE.md, luật 9 và 10).' }
  ],
  lam: [
    { k: 'thu', id: '71t', loai: 'js',
      de: 'Viết ba hàm trả `{ sql, params }` (hoặc `null` khi đầu vào không hợp lệ) để đưa vào `pool.query(sql, params)`. Có sẵn `NHOM`, và `dinhDang(sql, params)` để bạn `console.log` câu cuối như mysql2 sẽ ghép. (1) `traCuu(ma)`: `sql` đúng bằng `\'' + CAU_TRA + '\'`, `params` là `[String(ma ?? \'\')]`. (2) `theoCanBo(id)`: `id` (ép chuỗi, cắt khoảng trắng) phải là 1–10 chữ số, không thì `null`; `sql` là `\'SELECT id FROM submissions WHERE can_bo_id = ?\'`, `params` là `[số]`. (3) `theoNhom(ds)`: `ds` phải là mảng, không thì `null`; giữ các phần tử là chuỗi nằm trong `NHOM`, bỏ trùng, giữ thứ tự gặp đầu; không còn gì thì `null`; `sql` là `\'SELECT id FROM submissions WHERE loai IN (?, ?)\'` với đúng số dấu `?`, `params` là các nhóm đã giữ.',
      mau: CO_SAN_71 + '\n' + ma`
        function traCuu(ma) {
          return { sql: "SELECT trang_thai, ngay_gui FROM submissions WHERE ma_tra_cuu = '" + ma + "' AND deleted_at IS NULL", params: [] };
        }

        function theoCanBo(id) {
          return { sql: 'SELECT id FROM submissions WHERE can_bo_id = ?', params: [id] };
        }

        function theoNhom(ds) {
          return { sql: "SELECT id FROM submissions WHERE loai IN ('" + ds.join("', '") + "')", params: [] };
        }

        console.log(dinhDang(theoCanBo('3').sql, theoCanBo('3').params));
      `,
      giai: CO_SAN_71 + '\n' + GIAI_71T + '\n' + ma`
        console.log(dinhDang(traCuu("' OR '1'='1").sql, traCuu("' OR '1'='1").params));
      `,
      giai_thich: 'Bản mẫu nối chuỗi ở `traCuu` và `theoNhom`: một dấu nháy là đổi được ý câu. `theoCanBo` có dùng `?` nhưng đẩy thẳng giá trị chưa kiểm: `[\'1\', \'2\']` thành `can_bo_id = \'1\', \'2\'` (lỗi cú pháp, 500); với `mysql2` cũ, `{ can_bo_id: 1 }` còn thành điều kiện đúng với mọi hàng có cán bộ. Dấu `?` chỉ an toàn khi giá trị đúng là một chuỗi hay một số.',
      goi_y: ['`traCuu`: câu là hằng, giá trị đi trong `params`.', '`theoCanBo`: `/^[0-9]{1,10}$/.test(s)` rồi `Number(s)`.', '`theoNhom`: `[...new Set(ds.filter((x) => typeof x === \'string\' && NHOM.includes(x)))]`, rồi `hop.map(() => \'?\').join(\', \')`.'],
      kiem: [
        { goi: 'traCuu', vao: ['K7M2QX'], ra: { sql: CAU_TRA, params: ['K7M2QX'] } },
        { goi: 'traCuu', vao: ["' OR '1'='1"], ra: { sql: CAU_TRA, params: ["' OR '1'='1"] }, bao: 'Câu SQL không đổi; chữ người gõ chỉ nằm trong params.' },
        { goi: 'traCuu', vao: [['K7M2QX', 'P4N8RT']], ra: { sql: CAU_TRA, params: ['K7M2QX,P4N8RT'] }, bao: 'Mảng bị ép thành một chuỗi, không thành danh sách.' },
        { goi: 'traCuu', vao: [{ ma_tra_cuu: 1 }], ra: { sql: CAU_TRA, params: ['[object Object]'] } },
        { goi: 'theoCanBo', vao: ['3'], ra: { sql: 'SELECT id FROM submissions WHERE can_bo_id = ?', params: [3] } },
        { goi: 'theoCanBo', vao: [' 12 '], ra: { sql: 'SELECT id FROM submissions WHERE can_bo_id = ?', params: [12] } },
        { goi: 'theoCanBo', vao: ['3 OR 1=1'], ra: null },
        { goi: 'theoCanBo', vao: [['1', '2']], ra: null },
        { goi: 'theoCanBo', vao: [{ can_bo_id: 1 }], ra: null, bao: 'Đối tượng không phải một số.' },
        { goi: 'theoNhom', vao: [['to-giac', 'gop-y']], ra: { sql: 'SELECT id FROM submissions WHERE loai IN (?, ?)', params: ['to-giac', 'gop-y'] } },
        { goi: 'theoNhom', vao: [['gop-y', 'gop-y', 'constructor', 7]], ra: { sql: 'SELECT id FROM submissions WHERE loai IN (?)', params: ['gop-y'] } },
        { goi: 'theoNhom', vao: [["to-giac') OR ('1'='1"]], ra: null },
        { goi: 'theoNhom', vao: ['to-giac'], ra: null },
        { goi: 'theoNhom', vao: [[]], ra: null }
      ] },
    { k: 'thu', id: '71t2', loai: 'sql',
      de: 'Bốn hồ sơ mới đã được nạp vào `submissions`. Viết **một** câu `SELECT ma_tra_cuu` liệt kê các hồ sơ có `noi_dung` chứa **đúng nguyên văn** chuỗi `50%` hoặc chuỗi `A_12`, xếp theo `id`. Dùng `LIKE` kèm `ESCAPE` để `%` và `_` mang nghĩa đen.',
      nap: NAP_71T2,
      mau: ma`
        SELECT ma_tra_cuu FROM submissions
        WHERE noi_dung LIKE '%50%%' OR noi_dung LIKE '%A_12%'
        ORDER BY id;
      `,
      giai: ma`
        SELECT ma_tra_cuu FROM submissions
        WHERE noi_dung LIKE '%50!%%' ESCAPE '!'
           OR noi_dung LIKE '%A!_12%' ESCAPE '!'
        ORDER BY id;
      `,
      giai_thich: 'Bản mẫu trả 4 hàng: `%50%%` khớp cả “500 nghìn” vì `%` sau `50` là “chuỗi bất kỳ”; `%A_12%` khớp cả “A512” vì `_` là “một ký tự bất kỳ”. Có `ESCAPE \'!\'` thì `!%` và `!_` là ký tự thật. Đây là cùng một ý với câu có tham số: tách **chữ** khỏi **cú pháp**, chỉ là cú pháp của mẫu LIKE.',
      goi_y: ['Mẫu cho `50%`: `\'%50!%%\'`: `%` đầu và cuối là “bất kỳ”, `!%` ở giữa là dấu phần trăm.', 'Mỗi `LIKE` cần một `ESCAPE \'!\'` riêng.'],
      kiem: [
        { ra: [['L1A5UV'], ['L3C7YZ']] },
        { ma_co: 'ESCAPE', bao: 'Dùng ESCAPE để % và _ mang nghĩa đen.' }
      ] }
  ],
  kiem: [
    { id: '71a', hoi: 'Gốc của SQL injection là gì?', chon: ['Mật khẩu yếu', 'Chữ người dùng gõ và lệnh SQL đi chung một chuỗi, CSDL không phân biệt được', 'Thiếu HTTPS', 'CSDL cũ'], dung: 1, giai: 'Tách giá trị ra khỏi câu.' },
    { id: '71b', hoi: 'Cách chặn nào đúng?', chon: ['Xoá dấu nháy khỏi chữ người gõ', 'Chặn chữ UNION và --', 'Câu SQL là hằng, giá trị đi qua dấu `?` và mảng tham số', 'Giới hạn độ dài ô nhập ở giao diện'], dung: 2, giai: 'Ba cách còn lại là deny-list hay chỉ ở giao diện.' },
    { id: '71c', hoi: 'Muốn cho chọn cột sắp xếp. Viết `ORDER BY ?` được không?', chon: ['Không: dấu `?` chỉ thay giá trị; tên cột chọn từ bảng cố định do mã viết', 'Được, an toàn', 'Được nếu bọc nháy', 'Được nếu dùng execute'], dung: 0, giai: '[[68]].' },
    { id: '71d', hoi: '`pool.query(\'… WHERE can_bo_id = ?\', [req.query.cb])` với `?cb=1&cb=2` (Express 4 hiểu thành mảng). Chuyện gì xảy ra?', chon: ['Thư viện báo lỗi kiểu trước khi gửi', 'Không tìm thấy gì', 'mysql2 ép mảng thành một chuỗi an toàn', 'mysql2 bung mảng: câu thành `can_bo_id = \'1\', \'2\'`, lỗi cú pháp, người gọi nhận 500'], dung: 3, giai: 'Mảng bị bung ở mọi bản mysql2; đối tượng thì tuỳ bản. Kiểm hay ép kiểu trước khi vào params.' },
    { id: '71e', hoi: 'Vì sao không bật `multipleStatements: true`?', chon: ['Chạy chậm', 'Để một chuỗi lọt có `; DROP TABLE …` cũng không chạy được câu thứ hai', 'Vì MySQL không hỗ trợ', 'Vì tốn kết nối'], dung: 1, giai: 'Mặc định chỉ một câu mỗi lần gọi.' },
    { id: '71f', hoi: 'Viết `IN (…)` cho một danh sách nhóm người dùng chọn. Cách đúng?', chon: ['Nối các nhóm bằng dấu phẩy vào câu', 'Một dấu `?` cho cả chuỗi `\'a,b\'`', 'Lọc theo allow-list rồi sinh đúng số dấu `?`, đẩy từng nhóm vào params', 'Dùng LIKE'], dung: 2, giai: '`ds.map(() => \'?\').join(\', \')`.' },
    { id: '71g', hoi: 'Một dòng ghép `${phamVi.sql}` vào câu SQL. Khi nào ổn?', chon: ['Khi chuỗi đó do mã sinh ra, không chứa chữ nào người ngoài gửi; giá trị của nó đi qua params', 'Luôn ổn', 'Không bao giờ ổn', 'Khi chuỗi ngắn'], dung: 0, giai: 'Câu hỏi soát trong khung luật.' },
    { id: '71h', hoi: 'Đã dùng tham số ở mọi chỗ. Còn phải lo gì?', chon: ['Không gì cả', 'Đổi sang CSDL khác', 'Tắt ORDER BY', 'Câu viết sai ý (quên phạm vi, quên lọc thùng rác) và cấu trúc ghép từ chữ người gọi: tham số không cứu được'], dung: 3, giai: 'Ba lớp đi cùng nhau.' }
  ],
  them: [
    { k: 'thu', id: '71u', loai: 'js', cao: true,
      de: 'Viết lại một hàm lọc cũ cho trang cán bộ. `locHoSo(loc)` nhận đối tượng lọc (không phải đối tượng thì coi như `{}`), trả `{ sql, params }` hoặc `null`. Điều kiện ghép bằng `\' AND \'`, theo đúng thứ tự: luôn có `deleted_at IS NULL`; `trang_thai` có mặt (khác `undefined`) thì phải là chuỗi trong `TRANG_THAI` → `trang_thai = ?`; `khu_vuc` có mặt thì phải là chuỗi dài 1–50 → `khu_vuc = ?`; `tu_ngay` có mặt thì phải là chuỗi dạng `YYYY-MM-DD` → `ngay_gui >= ?`. Sai bất kỳ điều nào → `null`. `sap_xep` chọn bằng `Object.hasOwn` trong `{ moi_nhat: \'ORDER BY ngay_gui DESC, id DESC\', cu_nhat: \'ORDER BY ngay_gui ASC, id ASC\' }`, mặc định `moi_nhat`. `sql` là `\'' + DAU_71U + '\' + where + \' \' + thứ tự + \' LIMIT 20\'`.',
      mau: CO_SAN_71 + '\n' + ma`
        function locHoSo(loc) {
          let sql = 'SELECT id, ma_tra_cuu FROM submissions WHERE deleted_at IS NULL';
          if (loc.trang_thai) sql += " AND trang_thai = '" + loc.trang_thai + "'";
          if (loc.khu_vuc) sql += " AND khu_vuc = '" + loc.khu_vuc + "'";
          if (loc.tu_ngay) sql += " AND ngay_gui >= '" + loc.tu_ngay + "'";
          sql += ' ORDER BY ' + (loc.sap_xep || 'ngay_gui DESC, id DESC') + ' LIMIT 20';
          return { sql, params: [] };
        }
      `,
      giai: CO_SAN_71 + '\n' + GIAI_71U,
      giai_thich: 'Bản mẫu có đủ ba lối tiêm: giá trị nối chuỗi ở ba bộ lọc, và chữ của `sap_xep` chép thẳng vào `ORDER BY`. Nó còn nhận `trang_thai` bất kỳ (deny-list cũng không có), và `if (loc.trang_thai)` coi chuỗi rỗng là “không lọc”. Bản đúng: cấu trúc câu do mã sinh theo thứ tự cố định, mỗi giá trị một dấu `?`, cấu trúc người gọi được chọn nằm trong bảng.',
      goi_y: ['Bắt đầu `const where = [\'deleted_at IS NULL\']; const params = [];`.', 'Mỗi bộ lọc: `if (l.x !== undefined) { kiểm; where.push(\'… = ?\'); params.push(l.x); }`.', 'Ngày: `/^\\d{4}-\\d{2}-\\d{2}$/`.'],
      kiem: [
        { goi: 'locHoSo', vao: [{}], ra: { sql: DAU_71U + 'deleted_at IS NULL ORDER BY ngay_gui DESC, id DESC LIMIT 20', params: [] } },
        { goi: 'locHoSo', vao: [{ trang_thai: 'moi', khu_vuc: 'Khu phố 2' }], ra: { sql: DAU_71U + 'deleted_at IS NULL AND trang_thai = ? AND khu_vuc = ? ORDER BY ngay_gui DESC, id DESC LIMIT 20', params: ['moi', 'Khu phố 2'] } },
        { goi: 'locHoSo', vao: [{ khu_vuc: "Khu phố 1' OR '1'='1", tu_ngay: '2026-11-15', sap_xep: 'cu_nhat' }], ra: { sql: DAU_71U + 'deleted_at IS NULL AND khu_vuc = ? AND ngay_gui >= ? ORDER BY ngay_gui ASC, id ASC LIMIT 20', params: ["Khu phố 1' OR '1'='1", '2026-11-15'] }, bao: 'Chữ người gõ chỉ nằm trong params.' },
        { goi: 'locHoSo', vao: [{ sap_xep: 'ngay_gui; DROP TABLE submissions' }], ra: { sql: DAU_71U + 'deleted_at IS NULL ORDER BY ngay_gui DESC, id DESC LIMIT 20', params: [] } },
        { goi: 'locHoSo', vao: [{ sap_xep: 'constructor' }], ra: { sql: DAU_71U + 'deleted_at IS NULL ORDER BY ngay_gui DESC, id DESC LIMIT 20', params: [] } },
        { goi: 'locHoSo', vao: [{ trang_thai: 'spam' }], ra: null },
        { goi: 'locHoSo', vao: [{ trang_thai: '' }], ra: null, bao: 'Chuỗi rỗng là giá trị lạ, không phải “không lọc”.' },
        { goi: 'locHoSo', vao: [{ trang_thai: ['moi'] }], ra: null },
        { goi: 'locHoSo', vao: [{ khu_vuc: { ten: 'x' } }], ra: null },
        { goi: 'locHoSo', vao: [{ tu_ngay: "2026-11-01' OR '1'='1" }], ra: null },
        { goi: 'locHoSo', vao: [null], ra: { sql: DAU_71U + 'deleted_at IS NULL ORDER BY ngay_gui DESC, id DESC LIMIT 20', params: [] } }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'OWASP: SQL Injection Prevention Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html', loai: 'doc' },
      { ten: 'OWASP: Query Parameterization Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Query_Parameterization_Cheat_Sheet.html', loai: 'doc' },
      { ten: 'OWASP Top 10: A03 Injection', url: 'https://owasp.org/Top10/A03_2021-Injection/', loai: 'doc' },
      { ten: 'MySQL 8.0: Prepared Statements', url: 'https://dev.mysql.com/doc/refman/8.0/en/sql-prepared-statements.html', loai: 'doc' },
      { ten: 'YouTube: SQL injection explained (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=sql+injection+explained+parameterized+queries', loai: 'video' }
    ] }
  ]
};
