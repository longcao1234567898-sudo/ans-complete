'use strict';
const { ma } = require('../../cong-cu');

/* ---------- 84t: nhận diện tố giác mật ---------- */
const CO_SAN_84T = ma`
  // Có sẵn: danh sách rút gọn cho bài tập (dự án có danh sách dài hơn)
  const CHUC_DANH = ['cong an', 'canh sat', 'can bo', 'chu tich', 'dia chinh', 'thue', 'truong thon', 'bao ve dan pho'];
  const HANH_VI = ['nhan tien', 'voi tien', 'thu tien', 'bao ke', 'lam ngo', 'danh nguoi', 'de doa'];
  const DOC_LAP = ['tham nhung', 'nhan hoi lo', 'chay an', 'lam dung chuc vu'];

  const boDau = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
`;

const GIAI_84T = ma`
  /* Khớp TRỌN từ: câu đã đệm một khoảng trắng hai đầu */
  const coTu = (cau, tu) => cau.includes(' ' + tu + ' ');

  function nhanDien(noiDung) {
    const cacCau = boDau(noiDung)
      .split(/[.!?;\n\r]+/)                                        // phẩy không tách câu
      .map((c) => ' ' + c.replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ');
    const lyDo = new Set();
    for (const cau of cacCau) {
      for (const tu of DOC_LAP) if (coTu(cau, tu)) lyDo.add(tu);
      const chucDanh = CHUC_DANH.filter((t) => coTu(cau, t));      // theo thứ tự danh sách
      if (chucDanh.length === 0) continue;
      for (const hv of HANH_VI) if (coTu(cau, hv)) lyDo.add(chucDanh[0] + ' + ' + hv);
    }
    return { mat: lyDo.size > 0, lyDo: [...lyDo].slice(0, 6) };
  }
`;

/* ---------- 84t2: ghi trước, có gộp ---------- */
const CO_SAN_84T2 = ma`
  // Có sẵn: chạy một chuỗi việc trên một nhật ký mới, trả lại những dòng đã ghi
  function thu(dsViec) {
    const nhatKy = [];
    const kq = dsViec.map(([viec, bayGio]) => ghiNhatKyTruoc(nhatKy, viec, bayGio));
    return { kq, nhatKy };
  }
  // Có sẵn: nhật ký "hỏng" (không ghi thêm được) để thử hai cách ghi
  function thuHong(viec) {
    const hong = Object.freeze([]);
    let truoc, thuong;
    try { ghiNhatKyTruoc(hong, viec, 1000); truoc = 'khong-nem'; } catch { truoc = 'nem'; }
    try { ghiNhatKy(hong, viec, 1000); thuong = 'khong-nem'; } catch { thuong = 'nem'; }
    return { truoc, thuong };
  }
`;

const GIAI_84T2 = ma`
  const cungDoiTuong = (a, b) => (a ?? null) === (b ?? null);

  function ghiNhatKyTruoc(nhatKy, viec, bayGio) {
    const { staffId = null, hanhDong, doiTuongId = null, chiTiet = null, gopPhut = 0 } = viec;
    const ma = String(hanhDong).slice(0, 50);
    if (gopPhut > 0 && staffId != null) {
      const daCo = nhatKy.some((d) => d.staffId === staffId && d.hanhDong === ma
        && cungDoiTuong(d.doiTuongId, doiTuongId) && d.luc > bayGio - gopPhut * 60);
      if (daCo) return 'gop';
    }
    let ct = null;
    if (chiTiet) {
      const s = JSON.stringify(chiTiet);
      ct = s.length <= 2000 ? s : JSON.stringify({ _catBot: true, tomTat: s.slice(0, 1800) });
    }
    nhatKy.push({ staffId, hanhDong: ma, doiTuongId: doiTuongId ?? null, chiTiet: ct, luc: bayGio });   // hỏng thì ném
    return 'da_ghi';
  }

  function ghiNhatKy(nhatKy, viec, bayGio) {
    try {
      return ghiNhatKyTruoc(nhatKy, viec, bayGio);
    } catch {
      return 'loi';                                                  // việc thường: không chặn
    }
  }
`;

const XEM = (staffId, doiTuongId, them = {}) => Object.assign({ staffId, hanhDong: 'view_submission', doiTuongId, gopPhut: 10 }, them);
const DONG = (staffId, hanhDong, doiTuongId, luc, chiTiet = null) => ({ staffId, hanhDong, doiTuongId, chiTiet, luc });

/* ---------- 84u: xem danh tính, ghi trước ---------- */
const NEN_84U = ma`
  // ---- phần có sẵn, không cần sửa ----
  const express = require('express');

  const PHIEN = {
    'phien-lanh-dao': { id: 1, role: 'manager' },
    'phien-can-bo': { id: 2, role: 'officer' }
  };
  const LANH_DAO = ['admin', 'manager'];

  const HO_SO = {
    1: { noi_dung: 'Đèn đường hẻm 12 hỏng nhiều ngày.', an_danh: false, to_giac_mat: 0, ngoai_tham_quyen: 0, ho_ten: 'Nguyễn Văn An', sdt: '0938271645' },
    2: { noi_dung: 'Phản ánh cán bộ địa chính nhận tiền khi làm sổ.', an_danh: false, to_giac_mat: 1, ngoai_tham_quyen: 0, ho_ten: 'Trần Văn Bình', sdt: '0938271645' },
    3: { noi_dung: 'Có người lạ đứng ở đầu hẻm nhiều đêm.', an_danh: true, to_giac_mat: 0, ngoai_tham_quyen: 0, ho_ten: null, sdt: null },
    4: { noi_dung: 'Tin cũ, chưa rõ cờ.', an_danh: false, to_giac_mat: null, ngoai_tham_quyen: 0, ho_ten: 'Lê Thị Hoa', sdt: '0938271645' }
  };

  /* Nhật ký giả: chỉ chứa được 4 dòng, sau đó ghi là ném lỗi (như CSDL đầy, mất kết nối) */
  const nhatKy = [];
  async function ghiNhatKyTruoc(viec) {
    await Promise.resolve();
    if (nhatKy.length >= 4) throw new Error('Không ghi được nhật ký');
    nhatKy.push(viec);
  }
  // ---- hết phần có sẵn ----
`;

const GIAI_84U = ma`
  const app = express();
  app.use(express.json());

  /* Việc thường: ghi nếu được, lỗi nhật ký không chặn việc xử lý */
  async function ghiNhatKy(viec) {
    try { await ghiNhatKyTruoc(viec); } catch { /* ghi log máy chủ */ }
  }

  function canPhien(req, res, next) {
    const canBo = Object.hasOwn(PHIEN, String(req.headers['x-phien'])) ? PHIEN[req.headers['x-phien']] : null;
    if (!canBo) return res.status(401).json({ error: 'Chưa đăng nhập.' });
    req.canBo = canBo;
    next();
  }
  const laLanhDao = (cb) => LANH_DAO.includes(cb.role);

  /* Cờ NULL coi như CÓ cờ: không chắc thì chỉ lãnh đạo thấy */
  const chiLanhDao = (h) => (h.to_giac_mat ?? 1) !== 0 || (h.ngoai_tham_quyen ?? 1) !== 0;

  /* Phạm vi: ngoài phạm vi thì 404, không 403 (403 là xác nhận hồ sơ tồn tại) */
  function timTrongPhamVi(canBo, id) {
    const h = Object.hasOwn(HO_SO, id) ? HO_SO[id] : null;
    if (!h) return null;
    if (chiLanhDao(h) && !laLanhDao(canBo)) return null;
    return h;
  }

  app.get('/api/admin/ho-so/:id', canPhien, async (req, res) => {
    const h = timTrongPhamVi(req.canBo, req.params.id);
    if (!h) return res.status(404).json({ error: 'Không tìm thấy ý kiến.' });
    const viec = { staffId: req.canBo.id, doiTuongId: Number(req.params.id) };
    if (chiLanhDao(h)) {
      try {
        await ghiNhatKyTruoc({ ...viec, hanhDong: 'view_flagged_submission' });
      } catch {
        return res.status(503).json({ error: 'Không ghi được nhật ký nên chưa mở được tin này.' });
      }
    } else {
      await ghiNhatKy({ ...viec, hanhDong: 'view_submission' });
    }
    res.json({ noi_dung: h.noi_dung });
  });

  app.post('/api/admin/ho-so/:id/danh-tinh', canPhien, async (req, res) => {
    if (!laLanhDao(req.canBo)) return res.status(403).json({ error: 'Chỉ lãnh đạo xem được danh tính.' });
    const h = timTrongPhamVi(req.canBo, req.params.id);
    if (!h) return res.status(404).json({ error: 'Không tìm thấy ý kiến.' });
    if (h.an_danh) return res.status(400).json({ error: 'Ý kiến này được gửi ẩn danh, không có danh tính để xem.' });
    try {
      await ghiNhatKyTruoc({ staffId: req.canBo.id, hanhDong: 'reveal_identity', doiTuongId: Number(req.params.id) });
    } catch {
      return res.status(503).json({ error: 'Không ghi được nhật ký nên không trả danh tính.' });
    }
    res.json({ ho_ten: h.ho_ten, sdt: h.sdt, canh_bao: 'Lượt xem danh tính này đã được ghi vào nhật ký.' });
  });

  app.listen(4000);
`;

const LD = { 'x-phien': 'phien-lanh-dao' };
const CB = { 'x-phien': 'phien-can-bo' };
const YC = (method, url, headers) => ({ method, url, headers });

module.exports = {
  n: 84,
  muc_tieu: [
    'Thấy vì sao cán bộ tha hoá cần những lớp khác hẳn chống người ngoài: họ đã có tài khoản hợp lệ',
    'Nhận diện tin tố cáo cán bộ bằng quy tắc giải thích được, thà bắt dư hơn sót, và cho tin đó đi thẳng tới lãnh đạo',
    'Ghi nhật ký TRƯỚC khi trả thứ nhạy cảm, ghi không được thì không làm; giữ nhật ký chỉ ghi thêm ở tầng CSDL',
    'Hiểu vì sao máy chủ cán bộ chạy tách, chỉ nghe nội bộ, chặn IP trước cả khi đọc thân yêu cầu'
  ],
  hoc: [
    { k: 'p', t: 'Người ngoài phải vượt qua đăng nhập. Cán bộ tha hoá thì **đã ở trong**: có tài khoản thật, mật khẩu đúng, vai trò hợp lệ. Mọi lớp “chưa đăng nhập thì 401” không chạm tới họ. Với mối đe doạ này ([[75]]) dự án dùng ba thứ: không để tin đi qua tay người có thể bị tố; không để ai xem thứ nhạy cảm mà không để lại dấu; và dấu đó không xoá được.' },
    { k: 'p', t: 'ADR-003 cho **mọi** lãnh đạo xem danh tính mọi tin có danh tính, không cần được giao hồ sơ. Đó là lựa chọn của người vận hành, rủi ro được ghi lại. Khi không còn lớp phân công đứng giữa, chú thích ghi thẳng: “nhật ký là thứ duy nhất để lãnh đạo kiểm lẫn nhau”.' },

    { k: 'h', t: 'Tố giác mật: tin không đi qua tay người có thể bị tố' },
    { k: 'p', t: 'Tin có tên bình thường vào hàng **sàng lọc**: một cán bộ đọc, xác nhận rồi đưa vào xử lý. Nhưng nếu tin tố cáo chính cán bộ sàng lọc thì sao? `server/src/lib/to-giac-mat.js` nhận diện các tin tố cáo cán bộ, người làm việc trong cơ quan nhà nước, và cho chúng vào **thẳng** phần chỉ lãnh đạo xem, không qua hàng sàng lọc.' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/to-giac-mat.js (rút gọn; danh sách thật dài hơn nhiều)
      const CHUC_DANH = ['cong an', 'canh sat', 'can bo', 'chu tich', 'dia chinh', 'thue', /* … */];
      const HANH_VI   = ['nhan tien', 'voi tien', 'bao ke', 'lam ngo', 'de doa', /* … */];
      /* Tự nó đã là sai phạm công vụ — không cần chức danh đi kèm */
      const DOC_LAP   = ['tham nhung', 'nhan hoi lo', 'chay an', 'lam dung chuc vu', /* … */];

      const coTu = (cau, tu) => cau.includes(\` \${tu} \`);

      export function nhanDienToGiacMat(noiDung) {
        const cacCau = boDau(noiDung)
          .split(/[.!?;\n\r]+/)
          .map((c) => \` \${c.replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim()} \`);
        const lyDo = new Set();
        for (const cau of cacCau) {
          for (const tu of DOC_LAP) if (coTu(cau, tu)) lyDo.add(tu);
          const chucDanh = CHUC_DANH.filter((t) => coTu(cau, t));
          if (chucDanh.length === 0) continue;
          const hanhVi = HANH_VI.filter((t) => coTu(cau, t));
          for (const hv of hanhVi) lyDo.add(\`\${chucDanh[0]} + \${hv}\`);
        }
        return { mat: lyDo.size > 0, lyDo: [...lyDo].slice(0, 6) };
      }
    ` },
    { k: 'ds', t: [
      '**Chức danh và hành vi trong cùng một câu.** Ghép đôi để không bắt nhầm câu thường như “tôi muốn báo công an vụ trộm xe”.',
      '**Hoặc một hành vi tự nó đã là sai phạm công vụ** (tham nhũng, nhận hối lộ, chạy án…), không cần chức danh.',
      '**So trên chữ đã bỏ dấu**, vì nhiều bà con gõ không dấu: “cong an nhan tien”. Cái giá: bỏ dấu là mất thông tin ([[28]]). “Thuế” và “thuê” cùng thành `thue`, nên “chủ nhà cho thuê phòng thu tiền cọc” bị bắt dư.',
      '**Khớp trọn từ** bằng cách đệm khoảng trắng hai đầu câu và hai đầu từ: `cong anh` không khớp `cong an`. Cùng ý với “khớp trọn tiếng” ở [[36]].',
      '**Trả lý do**, không chỉ trả đúng sai: lãnh đạo thấy các cặp đã khớp và hiểu vì sao tin vào phần mật. Quy tắc tự đặt, giải thích được, không gửi nội dung ra một dịch vụ AI bên ngoài.'
    ] },
    { k: 'p', t: 'Chú thích ghi rõ đánh đổi: **thà bắt dư hơn sót**. Bắt dư thì tin vào phần lãnh đạo; lãnh đạo bấm “Đưa ra khỏi phần tố giác mật” là trả về luồng thường. Bắt sót thì tố cáo một cán bộ nằm trước mắt chính cán bộ đó. Kẻ cố tình viết lách từ khoá vẫn lọt; cán bộ thấy tin như vậy thì bấm “Chuyển vào tố giác mật”.' },
    { k: 'bang', dau: ['Hành động', 'Ai làm được', 'Vì sao'], dong: [
      ['Chuyển tin **vào** phần tố giác mật', 'mọi cán bộ', 'thêm một lớp che không hại ai'],
      ['Đưa tin **ra** khỏi phần tố giác mật', 'chỉ lãnh đạo', 'cán bộ bị tố không được tự đưa tin về trước mắt mình'],
      ['Chuyển vào mà tin đang giao cho một cán bộ', 'hệ thống tự bỏ giao', 'màn hình người đó không được hiện một việc họ không mở được']
    ] },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/sang-loc.js
      /* Hai cờ chỉ lãnh đạo xem: NULL coi là CÓ cờ (fail-safe, như pham-vi-ho-so) */
      const KHONG_CO = 'COALESCE(s.to_giac_mat, 1) = 0 AND COALESCE(s.ngoai_tham_quyen, 1) = 0';
    ` },
    { k: 'p', t: 'Một dòng cũ chưa có giá trị cờ (`NULL`) thì cán bộ **không** thấy. Không chắc thì nghiêng về phía người tố giác, cùng lối với `COALESCE(is_anonymous, 1)` ở [[83]]. Và mọi chỗ đọc cờ đi qua **một** lớp phạm vi ([[64]]), không route nào tự viết điều kiện riêng.' },

    { k: 'h', t: 'Nhật ký ghi trước: không có dấu vết thì không cho làm' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/routes/admin/submissions.js (rút gọn)
      router.post('/:id/reveal', authorize(...LANH_DAO), async (req, res) => {
        const phamVi = await dieuKienXem(req.staff, '');
        const [rows] = await pool.query(
          \`SELECT sender_name, sender_phone, sender_email, is_anonymous FROM submissions WHERE id = ? AND \${phamVi.sql}\`,
          [req.params.id, ...phamVi.params]
        );
        if (rows.length === 0) return res.status(404).json({ error: 'Không tìm thấy ý kiến.' });
        if (rows[0].is_anonymous) return res.status(400).json({ error: 'Ý kiến này được gửi ẨN DANH — không có danh tính để xem.' });

        // GHI NHẬT KÝ trước khi trả dữ liệu
        await pool.query('INSERT INTO staff_activity_logs (...) VALUES (?,?,?,?,?,?)', [/* ... */]);

        res.json({
          sender_name: decrypt(rows[0].sender_name),
          // ...
          warning: 'Lượt xem danh tính này đã được ghi vào nhật ký hệ thống.',
        });
      });
    ` },
    { k: 'ds', t: [
      '**Ngăn chặn trước, phát hiện sau.** `authorize(...LANH_DAO)` chặn cán bộ thường. Với lãnh đạo, lớp còn lại là nhật ký.',
      '**Ngoài phạm vi thì 404, không 403.** 403 là xác nhận hồ sơ tồn tại ([[64]]).',
      '**Ghi rồi mới trả.** Câu `INSERT` mà ném lỗi thì nhảy vào `catch`, trả 500: danh tính không bao giờ rời máy chủ mà không có dòng nhật ký đi trước.',
      '**Nói với người xem rằng họ đang bị ghi.** Dòng cảnh báo trong câu trả lời là một lớp răn đe rẻ tiền mà hiệu quả.'
    ] },
    { k: 'p', t: 'Dự án có hai hàm ghi, khác nhau đúng ở chỗ hỏng thì làm gì:' },
    { k: 'bang', dau: ['Hàm', 'Dùng cho', 'Ghi không được thì'], dong: [
      ['`ghiNhatKyTruoc`', 'xem hoặc mang ra thứ nhạy cảm (danh tính, tin chỉ lãnh đạo xem, xuất dữ liệu, mở nhật ký), việc không hoàn tác được (xoá vĩnh viễn)', '**ném lỗi**: route trả lỗi, không làm việc chính'],
      ['`ghiNhatKy`', 'việc thường (mở hồ sơ thường, đổi trạng thái…)', 'ghi cảnh báo vào log máy chủ, **việc vẫn chạy**']
    ] },
    { k: 'p', t: 'Cùng là “mở chi tiết hồ sơ”, route chọn hàm theo cờ: tin mật dùng `ghiNhatKyTruoc`, hồ sơ thường dùng `ghiNhatKy`. Chú thích nói vì sao: một tố giác nhắm vào chính một lãnh đạo thì nhật ký là thứ duy nhất cho người khác biết ai đã đọc nó. Còn với hồ sơ thường, một lỗi nhật ký không được làm đứng việc xử lý của cả đơn vị.' },
    { k: 'ds', t: [
      '**Gộp lượt xem 10 phút:** giao diện tải lại trang chi tiết mỗi lần chuyển tab. Ghi hết thì lượt mở thật chìm giữa hàng trăm dòng lặp. Lần mở **đầu tiên** vẫn luôn được ghi.',
      '**Chi tiết cắt ở 2000 ký tự**, quá thì giữ bản tóm tắt có đánh dấu `_catBot`. Nhật ký không được thành chỗ đổ dữ liệu.',
      '**IP của cán bộ thì ghi.** Với người dân, IP là dấu nối phải xoá ([[83]]). Với cán bộ đang xem danh tính, IP là trách nhiệm giải trình.'
    ] },
    { k: 'p', t: '`server/src/lib/danh-muc-nhat-ky.js` khai **mọi** mã hành động ở một chỗ, xếp nhóm theo câu hỏi người đọc nhật ký hay hỏi nhất: nhóm “Danh tính, tin mật, xuất dữ liệu” đứng đầu. Thêm một hành động mà quên khai thì một bài kiểm thử báo đỏ ([[86]]): dòng nhật ký hiện ra dạng mã khó hiểu là dòng lãnh đạo bỏ qua.' },
    { k: 'du-an', t: 'Liệt kê các việc bắt buộc ghi trước: `grep -rn "ghiNhatKyTruoc(" server/src/routes`. So với nhóm nhạy cảm trong `danh-muc-nhat-ky.js`. Có việc nào trong nhóm nhạy cảm mà bạn không thấy đi qua `ghiNhatKyTruoc` không? Đọc route đó để xem nó ghi trước bằng cách nào khác.' },

    { k: 'h', t: 'Chỉ ghi thêm: chặn ở tầng CSDL' },
    { k: 'p', t: 'Mã máy chủ không có câu nào sửa hay xoá nhật ký, và có bài kiểm thử canh điều đó. Nhưng ai cầm được tài khoản CSDL của ứng dụng thì vẫn chạy được `DELETE`. Nên `database/nang_cap_v27.sql` chặn ở chính CSDL:' },
    { k: 'ma', ngon: 'sql', t: ma`
      -- database/nang_cap_v27.sql (rút gọn)
      CREATE TRIGGER trg_nhat_ky_khong_sua BEFORE UPDATE ON staff_activity_logs
        FOR EACH ROW SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Nhat ky chi ghi them: khong duoc sua dong da ghi (ADR-003)';

      CREATE TRIGGER trg_nhat_ky_khong_xoa BEFORE DELETE ON staff_activity_logs
        FOR EACH ROW SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Nhat ky chi ghi them: khong duoc xoa dong da ghi (ADR-003)';

      ALTER TABLE staff_activity_logs ADD CONSTRAINT fk_nhat_ky_can_bo
        FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE RESTRICT ON UPDATE RESTRICT;
    ` },
    { k: 'ds', t: [
      '**Trigger `BEFORE UPDATE`, `BEFORE DELETE` báo lỗi** (`SIGNAL`): câu lệnh không chạy.',
      '**Khoá ngoại đổi từ `ON DELETE CASCADE` sang `RESTRICT`.** Lý do đáng nhớ: MySQL **không chạy trigger** cho thao tác dây chuyền của khoá ngoại. Với `CASCADE`, xoá một tài khoản cán bộ là CSDL tự xoá luôn mọi dòng nhật ký của người đó, đi vòng qua trigger. Nay cán bộ nghỉ thì **khoá** tài khoản, không xoá.',
      '**Giới hạn được ghi rõ** “để không ai tưởng là tuyệt đối”: người có quyền `DROP TRIGGER` hay `TRUNCATE` (lệnh này không chạy trigger) vẫn gỡ được. Tài khoản CSDL mà máy chủ ứng dụng dùng **không được** có quyền `TRIGGER`, `DROP`, `ALTER` trên bảng này; chỉ quản trị CSDL giữ ([[88]]).'
    ] },
    { k: 'meo', t: 'Một lớp bảo vệ nói rõ giới hạn của mình đáng tin hơn một lớp tự nhận là tuyệt đối. Người đọc biết phải canh tiếp ở đâu: ở đây là quyền của tài khoản CSDL.' },

    { k: 'h', t: 'Máy chủ cán bộ: tách riêng, chỉ nghe nội bộ' },
    { k: 'p', t: 'Dự án có ba cách khởi động máy chủ ([[56]]): bản gộp cho lúc demo, máy chủ công khai chỉ có phần người dân, và `server/src/may-chu-can-bo.js` chỉ có phần cán bộ. Bản cán bộ được đưa vào **mạng nội bộ** của cơ quan: từ Internet không chạm tới được trang xem danh tính, dù mật khẩu có lộ.' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/may-chu-can-bo.js (rút gọn)
      const app = taoApp({ ten: 'can-bo', corsThem: adminOrigins });

      /* LỚP 1: giới hạn IP — áp cho TẤT CẢ route của máy chủ này, kể cả đăng nhập. */
      app.use(chanTheoIp(layIpThat));
      /* Đọc thân yêu cầu SAU chặn IP: IP ngoài dải bị từ chối trước khi tốn bộ nhớ đọc gói. */
      ganDocThan(app, { duongGoiLon: [] });

      app.use('/api/auth', authRouter);
      app.use('/api/cong-vao', congVaoRouter);
      app.use('/api/admin', adminRouter);
    ` },
    { k: 'ds', t: [
      '**Thứ tự middleware là thứ tự bảo vệ** ([[59]]): chặn IP đứng trước cả việc đọc thân yêu cầu, trước cả đăng nhập.',
      'Danh sách IP so **đúng từng địa chỉ** (allow-list). Chưa khai danh sách thì không chặn, dành cho lúc demo, và lúc khởi động máy chủ in rõ dòng “Giới hạn IP: TẮT”.',
      'CORS của máy chủ cán bộ chỉ nhận origin của trang cán bộ, khai riêng, tách khỏi origin trang công khai.'
    ] },
    { k: 'canh', t: 'Chặn IP tin vào `req.ip`, mà `req.ip` đi qua `trust proxy` ([[60]]). Điều đó chỉ đúng khi ứng dụng nằm **sau** Nginx và không ai nối thẳng được vào cổng của nó. Nối thẳng kèm một tiêu đề `X-Forwarded-For` tự đặt thì `req.ip` là giá trị giả. Vì vậy ứng dụng nên nghe `HOST=127.0.0.1` và tường lửa chặn cổng ứng dụng từ ngoài ([[88]]); máy chủ in cảnh báo đỏ lúc khởi động khi bật chặn IP mà ứng dụng lại nghe mọi giao diện. “IP chỉ lấy từ `req.ip`” là luật của mã; để `req.ip` đúng là việc của triển khai.' }
  ],
  lam: [
    { k: 'thu', id: '84t', loai: 'js',
      de: 'Viết `nhanDien(noiDung)` trả `{ mat, lyDo }`. Có sẵn `CHUC_DANH`, `HANH_VI`, `DOC_LAP` (đã bỏ dấu) và `boDau`.\n\n1. Bỏ dấu, chữ thường; tách câu theo `.`, `!`, `?`, `;` và xuống dòng (dấu phẩy **không** tách câu).\n2. Trong mỗi câu, thay mọi chuỗi ký tự không phải chữ, số thành một khoảng trắng, rồi đệm một khoảng trắng hai đầu. Một từ khớp khi câu chứa nó **trọn từ**.\n3. Mỗi từ `DOC_LAP` khớp: thêm chính nó vào lý do.\n4. Câu có ít nhất một chức danh: với **mỗi** hành vi khớp trong câu đó, thêm `"<chức danh> + <hành vi>"`, với chức danh là chức danh khớp **đầu tiên theo thứ tự danh sách**.\n5. Lý do không trùng, giữ thứ tự thêm vào, tối đa 6. `mat` là có ít nhất một lý do.',
      mau: CO_SAN_84T + '\n' + ma`
        function nhanDien(noiDung) {
          const s = boDau(noiDung);
          const lyDo = [];
          for (const cd of CHUC_DANH) {
            for (const hv of HANH_VI) {
              if (s.includes(cd) && s.includes(hv)) lyDo.push(cd + ' + ' + hv);
            }
          }
          return { mat: lyDo.length > 0, lyDo };
        }
      `,
      giai: CO_SAN_84T + '\n' + GIAI_84T,
      giai_thich: 'Bản mẫu tìm chuỗi con trên **cả bài**: “tôi gặp công an. Hàng xóm nhận tiền cọc” thành tố cáo, “anh Công Anh nhận tiền” cũng thành tố cáo (vì `cong anh` chứa `cong an`). Nó bỏ sót hành vi tự nó là sai phạm, không giới hạn số lý do và có thể lặp. Bản giải đệm khoảng trắng để khớp trọn từ, xét **từng câu**, và dùng `Set` để lý do không trùng.',
      goi_y: ['Tách câu: `boDau(noiDung).split(/[.!?;\\n\\r]+/)`.', 'Chuẩn câu: `\' \' + c.replace(/[^a-z0-9]+/g, \' \').replace(/\\s+/g, \' \').trim() + \' \'`; khớp: `cau.includes(\' \' + tu + \' \')`.', 'Chức danh đầu tiên theo danh sách: `CHUC_DANH.filter((t) => coTu(cau, t))[0]`.'],
      kiem: [
        { goi: 'nhanDien', vao: ['Tôi muốn báo công an vụ trộm xe máy đêm qua.'], ra: { mat: false, lyDo: [] }, bao: 'Có chức danh mà không có hành vi.' },
        { goi: 'nhanDien', vao: ['Công an xã nhận tiền của chủ quán để làm ngơ cho đánh bạc.'], ra: { mat: true, lyDo: ['cong an + nhan tien', 'cong an + lam ngo'] } },
        { goi: 'nhanDien', vao: ['cong an nhan tien bao ke quan karaoke'], ra: { mat: true, lyDo: ['cong an + nhan tien', 'cong an + bao ke'] }, bao: 'Bà con gõ không dấu.' },
        { goi: 'nhanDien', vao: ['Tôi vừa gặp công an. Hàng xóm nhận tiền cọc rồi bỏ đi.'], ra: { mat: false, lyDo: [] }, bao: 'Chức danh và hành vi ở hai câu khác nhau.' },
        { goi: 'nhanDien', vao: ['Anh Công Anh nhận tiền cọc rồi bỏ đi.'], ra: { mat: false, lyDo: [] }, bao: 'Khớp trọn từ: “cong anh” không phải “cong an”.' },
        { goi: 'nhanDien', vao: ['Có dấu hiệu tham nhũng trong việc cấp phép xây dựng.'], ra: { mat: true, lyDo: ['tham nhung'] }, bao: 'Hành vi tự nó là sai phạm công vụ.' },
        { goi: 'nhanDien', vao: ['Trưởng thôn và cán bộ địa chính nhận tiền, đe doạ người dân'], ra: { mat: true, lyDo: ['can bo + nhan tien', 'can bo + de doa'] }, bao: 'Dấu phẩy không tách câu; chức danh đầu tiên theo thứ tự danh sách.' },
        { goi: 'nhanDien', vao: ['Chủ nhà cho thuê phòng thu tiền cọc rồi bỏ trốn.'], ra: { mat: true, lyDo: ['thue + thu tien'] }, bao: 'Bắt dư: bỏ dấu làm “thuê” thành “thue”. Đánh đổi đã chấp nhận.' },
        { goi: 'nhanDien', vao: ['Cán bộ nhận tiền! Cán bộ nhận tiền; chủ tịch nhận hối lộ.'], ra: { mat: true, lyDo: ['can bo + nhan tien', 'nhan hoi lo'] }, bao: 'Không lặp lý do.' },
        { goi: 'nhanDien', vao: ['Công an vòi tiền, nhận tiền, thu tiền, bảo kê, làm ngơ, đánh người, đe doạ dân.'], ra: { mat: true, lyDo: ['cong an + nhan tien', 'cong an + voi tien', 'cong an + thu tien', 'cong an + bao ke', 'cong an + lam ngo', 'cong an + danh nguoi'] }, bao: 'Tối đa 6 lý do.' },
        { goi: 'nhanDien', vao: [null], ra: { mat: false, lyDo: [] } }
      ] },
    { k: 'thu', id: '84t2', loai: 'js',
      de: 'Viết `ghiNhatKyTruoc(nhatKy, viec, bayGio)` và `ghiNhatKy(nhatKy, viec, bayGio)`. `nhatKy` là mảng dòng `{ staffId, hanhDong, doiTuongId, chiTiet, luc }`; `viec` là `{ staffId, hanhDong, doiTuongId?, chiTiet?, gopPhut? }`; `bayGio` tính bằng giây.\n\n**`ghiNhatKyTruoc`:**\n1. `hanhDong` lấy `String(...)` rồi cắt còn 50 ký tự.\n2. `gopPhut > 0` và `staffId` khác `null`: nếu đã có dòng cùng người, cùng hành động, cùng đối tượng (thiếu và `null` coi như nhau) với `luc > bayGio - gopPhut * 60` thì **không ghi**, trả `\'gop\'`.\n3. `chiTiet` có thì lưu `JSON.stringify(chiTiet)`; chuỗi dài hơn 2000 thì lưu `JSON.stringify({ _catBot: true, tomTat: <1800 ký tự đầu> })`. Không có thì `null`.\n4. `push` dòng mới (đối tượng thiếu thì `null`), trả `\'da_ghi\'`. Ghi không được thì **để lỗi ném ra**.\n\n**`ghiNhatKy`:** gọi hàm trên; ném lỗi thì trả `\'loi\'`, không ném.\n\nHàm thử `thu` và `thuHong` có sẵn.',
      mau: CO_SAN_84T2 + '\n' + ma`
        function ghiNhatKyTruoc(nhatKy, viec, bayGio) {
          try {
            nhatKy.push({ staffId: viec.staffId, hanhDong: viec.hanhDong, doiTuongId: viec.doiTuongId, chiTiet: viec.chiTiet ? JSON.stringify(viec.chiTiet) : null, luc: bayGio });
          } catch {
            // bỏ qua
          }
          return 'da_ghi';
        }

        function ghiNhatKy(nhatKy, viec, bayGio) {
          return ghiNhatKyTruoc(nhatKy, viec, bayGio);
        }
      `,
      giai: CO_SAN_84T2 + '\n' + GIAI_84T2,
      giai_thich: 'Bản mẫu **nuốt lỗi** ngay trong hàm ghi trước rồi báo đã ghi: route gọi nó sẽ trả danh tính dù nhật ký không có dòng nào. Đó là đúng điều “ghi trước” phải ngăn. Nó cũng ghi mọi lượt tải lại (lượt mở thật chìm giữa dòng lặp) và để chi tiết dài bao nhiêu cũng được. Bản giải tách rõ: hàm ghi trước để lỗi đi ra, hàm thường mới bắt lỗi.',
      goi_y: ['So đối tượng: `(a ?? null) === (b ?? null)`.', 'Còn trong cửa sổ gộp: `d.luc > bayGio - gopPhut * 60` (dấu lớn hơn hẳn).', '`ghiNhatKy`: `try { return ghiNhatKyTruoc(...); } catch { return \'loi\'; }`.'],
      kiem: [
        { goi: 'thu', vao: [[[XEM(7, 42), 1000]]], ra: { kq: ['da_ghi'], nhatKy: [DONG(7, 'view_submission', 42, 1000)] } },
        { goi: 'thu', vao: [[[XEM(7, 42), 1000], [XEM(7, 42), 1300]]], ra: { kq: ['da_ghi', 'gop'], nhatKy: [DONG(7, 'view_submission', 42, 1000)] }, bao: 'Tải lại trong 10 phút: gộp.' },
        { goi: 'thu', vao: [[[XEM(7, 42), 1000], [XEM(7, 42), 1600]]], ra: { kq: ['da_ghi', 'da_ghi'], nhatKy: [DONG(7, 'view_submission', 42, 1000), DONG(7, 'view_submission', 42, 1600)] }, bao: 'Đúng 10 phút sau: đã ra khỏi cửa sổ.' },
        { goi: 'thu', vao: [[[XEM(7, 42), 1000], [XEM(8, 42), 1010], [XEM(7, 43), 1020]]], ra: { kq: ['da_ghi', 'da_ghi', 'da_ghi'], nhatKy: [DONG(7, 'view_submission', 42, 1000), DONG(8, 'view_submission', 42, 1010), DONG(7, 'view_submission', 43, 1020)] }, bao: 'Khác người hoặc khác hồ sơ: ghi riêng.' },
        { goi: 'thu', vao: [[[{ staffId: 7, hanhDong: 'view_logs', gopPhut: 10 }, 1000], [{ staffId: 7, hanhDong: 'view_logs', doiTuongId: null, gopPhut: 10 }, 1100]]], ra: { kq: ['da_ghi', 'gop'], nhatKy: [DONG(7, 'view_logs', null, 1000)] }, bao: 'Thiếu đối tượng và null là một.' },
        { goi: 'thu', vao: [[[{ staffId: 7, hanhDong: 'reveal_identity', doiTuongId: 42 }, 1000], [{ staffId: 7, hanhDong: 'reveal_identity', doiTuongId: 42 }, 1010]]], ra: { kq: ['da_ghi', 'da_ghi'], nhatKy: [DONG(7, 'reveal_identity', 42, 1000), DONG(7, 'reveal_identity', 42, 1010)] }, bao: 'Không gộp thì lượt nào cũng ghi.' },
        { goi: 'thu', vao: [[[{ staffId: null, hanhDong: 'canh_bao_dot_bien', doiTuongId: 3, gopPhut: 10 }, 1000], [{ staffId: null, hanhDong: 'canh_bao_dot_bien', doiTuongId: 3, gopPhut: 10 }, 1010]]], ra: { kq: ['da_ghi', 'da_ghi'], nhatKy: [DONG(null, 'canh_bao_dot_bien', 3, 1000), DONG(null, 'canh_bao_dot_bien', 3, 1010)] }, bao: 'Dòng của hệ thống (không có người) không gộp.' },
        { goi: 'thu', vao: [[[{ staffId: 7, hanhDong: 'export_data', chiTiet: { soDong: 12 } }, 1000]]], ra: { kq: ['da_ghi'], nhatKy: [DONG(7, 'export_data', null, 1000, '{"soDong":12}')] } },
        { goi: 'thu', vao: [[[{ staffId: 7, hanhDong: 'export_data', chiTiet: { ghiChu: 'x'.repeat(2500) } }, 1000]]], ra: { kq: ['da_ghi'], nhatKy: [DONG(7, 'export_data', null, 1000, JSON.stringify({ _catBot: true, tomTat: JSON.stringify({ ghiChu: 'x'.repeat(2500) }).slice(0, 1800) }))] }, bao: 'Chi tiết quá dài: lưu bản tóm tắt có đánh dấu.' },
        { goi: 'thu', vao: [[[{ staffId: 7, hanhDong: 'a'.repeat(80) }, 1000]]], ra: { kq: ['da_ghi'], nhatKy: [DONG(7, 'a'.repeat(50), null, 1000)] } },
        { goi: 'thuHong', vao: [{ staffId: 7, hanhDong: 'reveal_identity', doiTuongId: 42 }], ra: { truoc: 'nem', thuong: 'khong-nem' }, bao: 'Nhật ký hỏng: hàm ghi trước phải ném, hàm thường thì không.' }
      ] },
    { k: 'tu-luan', id: '84v', de: 'ADR-003 cho mọi lãnh đạo xem danh tính mọi tin có danh tính, không cần được giao hồ sơ. Nhật ký “ghi trước, chỉ ghi thêm” bù lại được phần nào? Còn hở ở đâu: ai **đọc** nhật ký, ai giữ quyền quản trị CSDL? Đề xuất một thói quen vận hành (không phải thêm mã) để nhật ký thật sự răn đe được. (6–10 dòng.)',
      goi_y: 'Bù lại: không lãnh đạo nào xem danh tính, mở tin mật hay xuất dữ liệu mà không để lại dòng ghi tên mình, giờ và IP; dòng đó không sửa xoá được qua ứng dụng hay tài khoản CSDL của ứng dụng; người xem được nhắc ngay là mình đang bị ghi. Hở: nhật ký chỉ có tác dụng khi **có người đọc**; nếu không ai mở thì nó chỉ là kho lưu. Người giữ quyền root CSDL vẫn gỡ được trigger hay `TRUNCATE`; nên người đó không nên là một trong các lãnh đạo xem danh tính, và việc gỡ trigger nằm ngoài ứng dụng. Nhật ký cũng không nói **vì sao** một người xem. Thói quen gợi ý: định kỳ (ví dụ hằng tuần) một người khác vai trò, hoặc cấp trên, xuất nhóm “Danh tính, tin mật, xuất dữ liệu” ra và đối chiếu với việc thật; mọi lượt xem danh tính phải trả lời được “phục vụ hồ sơ nào, việc gì”; tách người giữ quyền root CSDL khỏi người dùng trang cán bộ; giữ một bản sao nhật ký ở nơi lãnh đạo không ghi được.' }
  ],
  kiem: [
    { id: '84a', hoi: 'Vì sao tin tố cáo cán bộ **không** qua hàng sàng lọc?', chon: ['Người sàng lọc có thể chính là người bị tố', 'Cho nhanh hơn', 'Vì tin mật luôn khẩn', 'Vì sàng lọc chỉ dành cho tin ẩn danh'], dung: 0, giai: 'Tin đó vào thẳng phần chỉ lãnh đạo xem ngay lúc nhận. Cán bộ thường không thấy tin mang cờ.' },
    { id: '84b', hoi: 'Vì sao quy tắc nhận diện đòi chức danh và hành vi **trong cùng một câu**?', chon: ['Cho mã ngắn hơn', 'Vì tiếng Việt không có dấu cách', 'Vì AI yêu cầu', 'Để không bắt nhầm câu thường như “tôi muốn báo công an vụ trộm xe”'], dung: 3, giai: 'Chức danh một mình không nói lên gì; ghép với hành vi sai phạm trong cùng câu mới là dấu hiệu tố cáo.' },
    { id: '84c', hoi: 'Dự án chọn bắt dư hay bắt sót tin tố giác mật?', chon: ['Bắt sót, cho cán bộ đỡ việc', 'Không chọn, để AI quyết', 'Thà bắt dư: bắt dư thì lãnh đạo trả về luồng thường; bắt sót thì tố cáo nằm trước mắt chính cán bộ bị tố', 'Bắt đúng tuyệt đối'], dung: 2, giai: 'Hai cái giá không ngang nhau. Bắt sót còn có nút “Chuyển vào tố giác mật” cho cán bộ, chỉ một chiều.' },
    { id: '84d', hoi: 'Lãnh đạo bấm “xem danh tính”, nhưng câu ghi nhật ký báo lỗi. Route làm gì?', chon: ['Trả danh tính rồi ghi lại sau', 'Trả lỗi, không trả danh tính', 'Trả danh tính kèm cảnh báo', 'Thử ghi lại tới khi được'], dung: 1, giai: 'Ghi trước, ghi không được thì không làm. Danh tính không bao giờ rời máy chủ mà không có dòng nhật ký đi trước.' },
    { id: '84e', hoi: 'Vì sao lượt mở **hồ sơ thường** ghi bằng `ghiNhatKy` (lỗi thì bỏ qua), còn tin chỉ lãnh đạo xem thì bắt buộc ghi trước?', chon: ['Vì hồ sơ thường không quan trọng', 'Lỗi nhật ký không được làm đứng việc xử lý hằng ngày; còn với tin mật, nhật ký là thứ duy nhất cho người khác biết ai đã đọc', 'Vì tin mật ít hơn', 'Vì ghi trước chậm hơn'], dung: 1, giai: 'Chọn cách hỏng theo cái giá: chặn nhầm việc thường thì hại dân; để lọt một lượt đọc tin mật không dấu vết thì hại người tố giác.' },
    { id: '84f', hoi: 'Vì sao khoá ngoại `staff_id` của nhật ký đổi từ `ON DELETE CASCADE` sang `RESTRICT`?', chon: ['Cho truy vấn nhanh hơn', 'Vì MySQL không hỗ trợ CASCADE', 'MySQL không chạy trigger cho thao tác dây chuyền của khoá ngoại: xoá tài khoản là xoá được nhật ký, đi vòng qua trigger', 'Vì cán bộ không bao giờ nghỉ'], dung: 2, giai: 'Nay cán bộ nghỉ thì khoá tài khoản, không xoá. Tài khoản còn dòng nhật ký thì CSDL từ chối xoá.' },
    { id: '84g', hoi: 'Trigger chặn sửa, xoá nhật ký có tuyệt đối không?', chon: ['Có, không ai gỡ được', 'Có, vì đã mã hoá', 'Không, vì trigger chạy sau câu lệnh', 'Không: ai có quyền DROP TRIGGER hay TRUNCATE vẫn gỡ được; tài khoản CSDL của ứng dụng không được có các quyền đó'], dung: 3, giai: 'Tệp nâng cấp ghi rõ giới hạn đó. Biết giới hạn mới biết phải canh tiếp ở đâu: quyền của tài khoản CSDL.' },
    { id: '84h', hoi: 'Máy chủ cán bộ đã bật chặn IP. Vì sao vẫn nên cho ứng dụng nghe `127.0.0.1` sau Nginx?', chon: ['Nối thẳng vào cổng ứng dụng kèm `X-Forwarded-For` tự đặt thì `req.ip` bị giả, lách được chặn IP', 'Cho nhanh hơn', 'Vì Nginx bắt buộc', 'Vì IPv6 không chạy'], dung: 0, giai: '`trust proxy` chỉ đúng khi mọi yêu cầu đều đi qua proxy. Đặt `HOST=127.0.0.1` và tường lửa chặn cổng ứng dụng thì không ai nối thẳng được.' }
  ],
  them: [
    { k: 'thu', id: '84u', loai: 'express', cao: true,
      de: 'Dựng hai đường cho trang cán bộ. Có sẵn `PHIEN` (tiêu đề `x-phien` → `{ id, role }`), `LANH_DAO`, `HO_SO` và `ghiNhatKyTruoc(viec)`: nhật ký giả chỉ chứa **4 dòng**, sau đó ghi là ném lỗi.\n\n- Thiếu phiên hợp lệ: 401.\n- Tin **chỉ lãnh đạo xem** khi `to_giac_mat` hoặc `ngoai_tham_quyen` khác 0, **kể cả `null`**. Cán bộ thường hỏi tin đó: 404 (không phải 403). Hồ sơ không có: 404.\n\n**`GET /api/admin/ho-so/:id`** → `{ noi_dung }`. Tin chỉ lãnh đạo xem: ghi `view_flagged_submission` **trước**, ghi lỗi thì 503. Hồ sơ thường: ghi `view_submission` nếu được, lỗi thì vẫn trả.\n\n**`POST /api/admin/ho-so/:id/danh-tinh`** → `{ ho_ten, sdt, canh_bao }`. Không phải lãnh đạo: 403. Ngoài phạm vi: 404. Ẩn danh: 400. Ghi `reveal_identity` **trước**; ghi lỗi thì 503 và không trả danh tính.',
      mau: NEN_84U + '\n' + ma`
        const app = express();
        app.use(express.json());

        app.get('/api/admin/ho-so/:id', async (req, res) => {
          if (!req.headers['x-phien']) return res.status(401).json({ error: 'Chưa đăng nhập.' });
          const h = HO_SO[req.params.id];
          if (!h) return res.status(404).json({ error: 'Không tìm thấy ý kiến.' });
          res.json({ noi_dung: h.noi_dung });
        });

        app.post('/api/admin/ho-so/:id/danh-tinh', async (req, res) => {
          const canBo = PHIEN[req.headers['x-phien']];
          if (!canBo) return res.status(401).json({ error: 'Chưa đăng nhập.' });
          const h = HO_SO[req.params.id];
          if (!h) return res.status(404).json({ error: 'Không tìm thấy ý kiến.' });
          res.json({ ho_ten: h.ho_ten, sdt: h.sdt, canh_bao: 'Lượt xem đã được ghi.' });
          try { await ghiNhatKyTruoc({ staffId: canBo.id, hanhDong: 'reveal_identity' }); } catch {}
        });

        app.listen(4000);
      `,
      giai: NEN_84U + '\n' + GIAI_84U,
      giai_thich: 'Bản mẫu trả danh tính **rồi mới** ghi, và nuốt lỗi ghi: nhật ký hỏng thì danh tính vẫn ra, không dấu vết. Cán bộ thường xem được cả tin tố cáo cán bộ lẫn danh tính, phiên giả nào cũng là “đã đăng nhập”. Bản giải đặt phạm vi ở một hàm (`null` coi như có cờ, ngoài phạm vi là 404), chọn cách ghi theo cờ, và chỉ trả danh tính sau khi `ghiNhatKyTruoc` thành công.',
      goi_y: ['Một hàm `chiLanhDao(h)`: `(h.to_giac_mat ?? 1) !== 0 || (h.ngoai_tham_quyen ?? 1) !== 0`.', 'Đường danh tính: 403 (vai trò), 404 (phạm vi), 400 (ẩn danh), rồi `try { await ghiNhatKyTruoc(...) } catch { return 503 }`, rồi mới `res.json`.', 'Tra `PHIEN`, `HO_SO` bằng `Object.hasOwn` cho chắc.'],
      mau_yc: [
        { method: 'GET', url: '/api/admin/ho-so/1', headers: CB, ten: 'cán bộ mở hồ sơ 1' },
        { method: 'POST', url: '/api/admin/ho-so/1/danh-tinh', headers: LD, ten: 'lãnh đạo xem danh tính' }
      ],
      kiem: [
        { yeu_cau: YC('GET', '/api/admin/ho-so/1', CB), trang_thai: 200, json_co: { noi_dung: 'Đèn đường hẻm 12 hỏng nhiều ngày.' } },
        { yeu_cau: YC('GET', '/api/admin/ho-so/2', CB), trang_thai: 404, khong_co_chu: 'địa chính', bao: 'Cán bộ thường không thấy tin tố cáo cán bộ, và không được biết nó tồn tại.' },
        { yeu_cau: YC('GET', '/api/admin/ho-so/4', CB), trang_thai: 404, bao: 'Cờ null coi như có cờ.' },
        { yeu_cau: YC('POST', '/api/admin/ho-so/1/danh-tinh', CB), trang_thai: 403, khong_co_chu: 'Nguyễn Văn An' },
        { yeu_cau: YC('GET', '/api/admin/ho-so/1', { 'x-phien': 'phien-gia' }), trang_thai: 401 },
        { yeu_cau: YC('GET', '/api/admin/ho-so/99', LD), trang_thai: 404 },
        { yeu_cau: YC('POST', '/api/admin/ho-so/3/danh-tinh', LD), trang_thai: 400, bao: 'Tin ẩn danh: không có danh tính để xem.' },
        { yeu_cau: YC('POST', '/api/admin/ho-so/1/danh-tinh', LD), trang_thai: 200, json_co: { ho_ten: 'Nguyễn Văn An', sdt: '0938271645' } },
        { yeu_cau: YC('GET', '/api/admin/ho-so/2', LD), trang_thai: 200, json_co: { noi_dung: 'Phản ánh cán bộ địa chính nhận tiền khi làm sổ.' } },
        { yeu_cau: YC('GET', '/api/admin/ho-so/4', LD), trang_thai: 200, json_co: { noi_dung: 'Tin cũ, chưa rõ cờ.' }, bao: 'Nhật ký giờ đã đủ 4 dòng.' },
        { yeu_cau: YC('POST', '/api/admin/ho-so/1/danh-tinh', LD), trang_thai: 503, khong_co_chu: 'Nguyễn Văn An', bao: 'Không ghi được nhật ký: không trả danh tính.' },
        { yeu_cau: YC('GET', '/api/admin/ho-so/2', LD), trang_thai: 503, khong_co_chu: 'địa chính', bao: 'Tin chỉ lãnh đạo xem: không ghi được thì không mở.' },
        { yeu_cau: YC('GET', '/api/admin/ho-so/1', LD), trang_thai: 200, json_co: { noi_dung: 'Đèn đường hẻm 12 hỏng nhiều ngày.' }, bao: 'Hồ sơ thường: lỗi nhật ký không chặn việc xử lý.' },
        { yeu_cau: YC('GET', '/api/admin/ho-so/1', CB), trang_thai: 200 }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'OWASP: Logging Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html', loai: 'doc' },
      { ten: 'OWASP Top 10: A09 Security Logging and Monitoring Failures', url: 'https://owasp.org/Top10/A09_2021-Security_Logging_and_Monitoring_Failures/', loai: 'doc' },
      { ten: 'MySQL: CREATE TRIGGER (trigger không chạy cho thao tác dây chuyền của khoá ngoại)', url: 'https://dev.mysql.com/doc/refman/8.0/en/create-trigger.html', loai: 'doc' },
      { ten: 'Express: chạy sau proxy (trust proxy)', url: 'https://expressjs.com/en/guide/behind-proxies.html', loai: 'doc' },
      { ten: 'YouTube: insider threat explained (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=insider+threat+explained', loai: 'video' }
    ] }
  ]
};
