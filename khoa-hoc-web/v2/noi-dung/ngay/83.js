'use strict';
const { ma } = require('../../cong-cu');

const M1 = 'b3f1c2d4-5e6f-4a7b-8c9d-0e1f2a3b4c5d';
const UA = 'Mozilla/5.0 (Linux; Android 14; SM-A155F) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36';

const GIAI_83T = ma`
  const DANG_MA = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
  const TRAN_TEP = 20;

  function layMaThietBi(tho) {
    if (typeof tho !== 'string') return null;
    const id = tho.trim().toLowerCase();
    return DANG_MA.test(id) ? id : null;
  }

  /* Phần trong ngoặc kép là chữ người gửi tự khai: người gửi thấy, cán bộ thì không */
  const lyDoChoCanBo = (lyDo) => String(lyDo).replace(/"[^"]*"/g, '"…"').slice(0, 300);

  function banGhi(than, ipBam) {
    const b = than || {};
    const anDanh = b.isAnonymous === true;            // MỘT biểu thức cho loại đơn, dùng mọi nơi
    const tep = Array.isArray(b.tepLoi) ? b.tepLoi : [];
    return {
      an_danh: anDanh,
      device_id: anDanh ? null : layMaThietBi(b.deviceId),            // tin ẩn danh: không đọc
      user_agent: anDanh ? null : String(b.userAgent || '').slice(0, 255),
      ip_address: ipBam,                                               // đã băm từ trước
      tep_khong_nhan: tep.slice(0, TRAN_TEP).map((t) => ({ loai: t.loai, ly_do: lyDoChoCanBo(t.lyDo) }))
    };
  }
`;

const DUONG = (duoi) => 'https://res.cloudinary.com/hopthu/' + duoi;
const TOT = DUONG('image/upload/v1767225600/ho-so/abc123.jpg');

const GIAI_83T2 = ma`
  const DANG_DUONG = /^\/([A-Za-z0-9_-]+)\/(image|video)\/upload\/v[0-9]{1,12}\/([A-Za-z0-9_\-/]{1,255})\.[A-Za-z0-9]{1,5}$/;

  function maAnhTuDuongDan(duongDan, kho) {
    let u;
    try { u = new URL(String(duongDan)); } catch { return null; }
    if (u.protocol !== 'https:' || u.hostname !== 'res.cloudinary.com') return null;
    if (u.search || u.hash || u.username || u.password) return null;
    const m = DANG_DUONG.exec(u.pathname);
    if (!m || m[1] !== kho) return null;
    if (m[3].split('/').some((p) => p === '')) return null;          // không nhận đoạn rỗng
    return { loai: m[2], maAnh: m[3] };
  }

  function maAnhDeXoa(tep, kho) {
    if (tep.storage !== 'cloudinary') return null;                    // không nằm trên kho
    const anh = maAnhTuDuongDan(tep.image_url, kho);
    if (!anh) throw new Error('Đường dẫn không đúng dạng ảnh của kho, máy không tự xoá');
    /* Cột mã ảnh do trình duyệt tự khai: chỉ dùng để SO, không bao giờ dùng để xoá */
    if (tep.cloudinary_id && String(tep.cloudinary_id) !== anh.maAnh) {
      throw new Error('Mã ảnh khai trong hồ sơ không khớp đường dẫn, nghi bị khai sai');
    }
    return anh;
  }
`;

const NAP_83U = ma`
  CREATE TABLE don (
    id INT PRIMARY KEY,
    an_danh INT,
    da_xoa_danh_tinh INT NOT NULL DEFAULT 0,
    tuoi_ngay INT NOT NULL,
    device_id VARCHAR(40),
    ip_bam VARCHAR(40)
  );
  INSERT INTO don VALUES
    (1, 0, 0, 2, 'M1', 'ipA'),
    (2, 1, 0, 2, 'M1', 'ipA'),
    (3, NULL, 0, 5, 'M2', 'ipB'),
    (4, 0, 1, 10, 'M3', NULL),
    (5, 0, 0, 31, 'M4', 'ipC'),
    (6, 1, 0, 45, NULL, 'ipC'),
    (7, 0, 0, 30, 'M5', 'ipD'),
    (8, 0, 0, 1, 'M2', 'ipB');

  CREATE TABLE khoa (
    id INT PRIMARY KEY,
    kind VARCHAR(20) NOT NULL,
    identifier VARCHAR(40) NOT NULL,
    loai_don VARCHAR(20),
    het_han_ngay INT
  );
  INSERT INTO khoa VALUES
    (1, 'device', 'M1', 'co_ten', 1),
    (2, 'device', 'M2', 'co_ten', -1),
    (3, 'ip', 'ipA', 'co_ten', 1),
    (4, 'device', 'M3', 'khong_ro', 5),
    (5, 'trusted_device', 'K1', 'khong_ro', NULL),
    (6, 'device', 'M4', 'an_danh', 3),
    (7, 'ip', 'ipB', 'an_danh', 2),
    (8, 'trusted_device', 'K2', NULL, NULL);
`;

module.exports = {
  n: 83,
  muc_tieu: [
    'Nhận ra “dấu nối”: những giá trị không chỉ ra ai, nhưng nối được một tin ẩn danh với một đơn có tên của cùng người',
    'Đọc một quyết định kiến trúc từ chối đề xuất: vì sao không dùng dấu vân tay trình duyệt, không đặt cookie định danh',
    'Giữ dữ liệu đúng bằng cửa sổ lâu nhất cần dùng rồi tự xoá, không chờ ai mở trang, không để lại dấu gom nhóm mới',
    'Xoá danh tính đúng nghĩa: bóc danh tính, giữ nội dung; tệp bị che chứ không xoá; nói thật với người dân phần còn giữ'
  ],
  hoc: [
    { k: 'p', t: '“Ẩn danh” không chỉ là không hỏi tên. Tin ẩn danh còn có thể bị gán tên theo đường vòng: **nối** nó với một đơn có tên của cùng người. Hai đơn gửi từ cùng một máy, cách nhau vài phút, một đơn ghi tên, một đơn ẩn danh: ai đặt hai dòng cạnh nhau là đoán ra.' },
    { k: 'p', t: 'Thứ dùng để nối gọi là **dấu nối**. Từng giá trị không chỉ ra ai cả, nhưng hai đơn cùng giá trị là hai đơn từ cùng một máy, một mạng, một người. Mô hình đe doạ số 2 ([[75]]), cán bộ tha hoá, chỉ cần đúng thứ này.' },
    { k: 'bang', dau: ['Dấu nối', 'Đơn có tên', 'Đơn ẩn danh', 'Sống bao lâu'], dong: [
      ['Mã thiết bị', 'lưu, để khoá máy gửi rác ([[80]])', '**không đọc**', '30 ngày; xoá ngay khi xoá danh tính'],
      ['IP', 'chỉ bản băm HMAC ([[76]])', 'chỉ bản băm HMAC', '30 ngày'],
      ['IP thô', 'không lưu', 'không lưu', '—'],
      ['Chuỗi user-agent', 'lưu', '**không lưu**', 'xoá khi xoá danh tính'],
      ['Tên tệp đính kèm', 'chỉ trả lại trình duyệt người gửi', 'như vậy', 'không vào CSDL'],
      ['Dấu vân lần gửi ([[81]])', 'băm', 'băm', '24 giờ']
    ] },
    { k: 'p', t: 'Chú thích trong đường gửi ý kiến nói vì sao user-agent và IP thô nguy hiểm: “ở địa bàn xã, một dải IP cộng một chuỗi user-agent hiếm gần như trỏ đích danh một hộ dân”. Một tin không có tên vẫn có thể có **địa chỉ**.' },

    { k: 'h', t: 'Không vân tay trình duyệt, không cookie định danh' },
    { k: 'p', t: '`docs/adr/006-chong-spam-nhieu-lop-khong-dau-van-tay.md` ghi lại một lần dự án **từ chối** phần lớn một đề xuất. Người vận hành đưa phương án “giăng lưới ba lớp”: cookie định danh, dấu vân tay trình duyệt (Canvas, WebGL, font…), giới hạn theo IP. ADR đối chiếu từng lớp với mô hình đe doạ, làm phần hợp, ghi rõ phần không làm. Câu then chốt:' },
    { k: 'ma', ngon: 'text', t: ma`
      Mọi thứ giúp "nhận ra lại một máy dù đã xoá sạch dấu vết" cũng chính là thứ giúp
      nối một tin ẩn danh với người gửi.
    ` },
    { k: 'ds', t: [
      '**Dấu vân tay trình duyệt: không làm.** Nó sinh ra đúng thứ cán bộ tha hoá cần: so vân tay tin ẩn danh với tin có tên là ra người tố giác, kể cả khi người đó mở tab ẩn danh, đổi mạng. ADR còn ghi: thu thập âm thầm đặc điểm thiết bị là xử lý dữ liệu cá nhân không có đồng ý; trên điện thoại thì hàng nghìn máy cùng đời ra cùng vân tay (chặn oan), còn kẻ viết bot thì giả vân tay dễ dàng.',
      '**Cookie định danh: không làm.** Cookie được trình duyệt **tự gửi kèm mọi yêu cầu**, kể cả tin ẩn danh. Mã thiết bị của dự án được trình duyệt gửi **bằng tay**, chỉ trong tin có tên.',
      '**Giới hạn theo mạng: giữ**, và làm thành chặn mềm ([[80]]).'
    ] },
    { k: 'p', t: 'Và cái giá, ADR viết thẳng: “Không nhận ra lại được kẻ phá đã xoá sạch trình duyệt và đổi mạng. Đây là cái giá **cố ý trả** để không bao giờ nhận ra lại được người tố giác.”' },
    { k: 'meo', t: 'ADR có mục **“Không làm (ghi để người sau khỏi làm lại)”**. Một lời từ chối không ghi lại sẽ được đề xuất lại sau sáu tháng, bởi một người không biết lý do. Mục đó cũng chặn kiểu thoả hiệp “chỉ thu vân tay cho tin có tên”: cùng một đoạn mã chạy trên trang gửi tin ẩn danh, và vân tay đã thu thì luôn có thể bị đem đi so.' },
    { k: 'luat', t: '“Kiểm ở backend, luôn luôn.” Giao diện không gửi mã máy kèm tin ẩn danh là tốt, nhưng máy chủ **không dựa vào điều đó**: nó tự bỏ qua mã máy của tin ẩn danh, dù trình duyệt có gửi.' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/chan-spam.js (rút gọn)
      export async function xetTruocKhiNhan(pool, req) {
        /* Cùng một biểu thức với routes/submissions.js (isAnonymous) — hai nơi đọc
           từ cùng một trường thì không thể lệch nhau về loại đơn. */
        const anDanh = req?.body?.isAnonymous === true;
        const deviceId = anDanh ? '' : layMaThietBi(req);
        // ...
      }

      // server/src/routes/submissions.js (rút gọn, trong câu INSERT)
      isAnonymous ? null : (req.headers['user-agent'] || '').slice(0, 255),
      // ...
      isAnonymous ? null : (deviceId || null),
    ` },

    { k: 'h', t: 'Vòng đời dấu nối: 30 ngày rồi tự xoá' },
    { k: 'p', t: 'Đơn có tên vẫn cần mã máy và IP đã băm: để khoá máy gửi rác, đếm giới hạn. Nhưng cần **bao lâu**? `server/src/lib/vong-doi-dau-noi.js` trả lời: mọi cửa sổ chống spam trong mã đều ngắn hơn 30 ngày (giới hạn giờ, ngày, chặn trùng 24 giờ, tái phạm 30 ngày). Giữ lâu hơn chỉ có lợi cho người đọc trộm.' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/vong-doi-dau-noi.js
      export async function xoaDauNoiQuaHan(pool) {
        const [kq] = await pool.query(
          \`UPDATE submissions
              SET device_id = NULL, ip_address = NULL, updated_at = updated_at
            WHERE created_at < DATE_SUB(NOW(), INTERVAL ? DAY)
              AND (device_id IS NOT NULL OR ip_address IS NOT NULL)\`,
          [SO_NGAY_GIU_DAU_NOI]
        );
        return kq?.affectedRows || 0;
      }
    ` },
    { k: 'ds', t: [
      '**`updated_at = updated_at`.** Cột này tự đóng giờ khi dòng bị sửa. Để nó đóng giờ thì mọi đơn bị dọn cùng lượt mang **cùng một giờ**: một dấu gom nhóm mới, sinh ra từ chính việc xoá dấu nối. Gán cột cho chính nó là cách bảo MySQL “đừng đóng giờ”.',
      '**Không chờ ai mở trang.** Dọn “khi có cán bộ mở thùng rác” nghĩa là đơn vị ít người dùng thì dấu nối sống mãi. Máy chủ tự dọn ngay lúc khởi động rồi mỗi giờ, ở **cả ba** điểm vào máy chủ.',
      '**Chạy lại bao nhiêu lần cũng ra một kết quả.** Hai máy chủ cùng dọn không sao: `WHERE … IS NOT NULL` làm lượt sau không có gì để làm.',
      '**Dọn lỗi thì ghi log, thử lại chu kỳ sau.** Chú thích ghi: dừng phục vụ không xoá được dấu nối nào, chỉ làm mất kênh tố giác.',
      '**Tìm mọi bản sao.** Mã máy còn nằm trong bảng khoá. Dòng khoá hết hạn không chặn gì nữa, nhưng vẫn giữ mã máy cùng giờ khoá và người khoá; ghép với lịch sử trạng thái là ra lại đơn nào gây khoá. Nên dòng khoá hết hạn cũng xoá, nhưng **chỉ** loại `device` và `ip`: dòng `trusted_device` là danh sách máy kiosk, xoá nhầm là máy dùng chung bị khoá oan.'
    ] },
    { k: 'p', t: 'Cùng một lượt dọn còn xoá: mã máy còn sót trên đơn ẩn danh và đơn đã xoá danh tính (do mã cũ ghi trong khoảng hở triển khai), băm mã lần gửi quá 24 giờ, IP thô mã cũ từng ghi, mã OTP quá 2 ngày. Mỗi việc kèm chú thích “vì sao không cần giữ nữa”.' },
    { k: 'canh', t: 'Đơn **không rõ loại** (cột ẩn danh là `NULL`) được dọn như đơn ẩn danh: câu SQL viết `COALESCE(is_anonymous, 1) <> 0`. Không chắc thì nghiêng về phía người tố giác.' },
    { k: 'du-an', t: 'Đếm chỗ dùng mẹo không đóng giờ: `grep -rn "updated_at = updated_at" server/src --include=*.js | wc -l`. Rồi kiểm lượt dọn có ở đủ ba điểm vào không: `grep -rn "batTuDonDauNoi(" server/src --include=*.js`.' },

    { k: 'h', t: 'Tên tệp không vào CSDL' },
    { k: 'p', t: 'Tệp đính kèm bị chặn hay lưu lỗi thì hệ thống **báo** cho người gửi và ghi một dấu cho cán bộ ([[85]]). Nhưng dấu cho cán bộ **không có tên tệp**:' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/tep-khong-nhan.js (rút gọn)
      /* Tên tệp CHỈ trả về cho trình duyệt người gửi, KHÔNG ghi vào CSDL: tên do máy
         người dân đặt, hay chứa họ tên — tin ẩn danh lộ tên qua đây là hỏng lời hứa ẩn danh. */

      /** Phần trong ngoặc kép của lý do là chữ người gửi tự khai — KHÔNG lưu cho cán bộ đọc */
      export const lyDoChoCanBo = (lyDo) => String(lyDo).replace(/"[^"]*"/g, '"…"').slice(0, 300);
    ` },
    { k: 'p', t: 'Một ảnh tên `Nguyen Van A - CCCD.heic` gửi kèm tin ẩn danh, bị chặn vì sai định dạng. Người gửi thấy tên tệp của chính mình trong lời báo; cán bộ thấy “Kiểu tệp \"…\" chưa được nhận”. Đó là chỗ rò mà không ai cố ý tạo ra, chỉ có thể chặn bằng thói quen hỏi: **chuỗi này do ai đặt?**' },

    { k: 'h', t: 'Xoá danh tính: bóc danh tính, giữ nội dung' },
    { k: 'p', t: 'Người dân cầm mã tra cứu có thể xin xoá danh tính khỏi hồ sơ của mình. “Xoá” ở đây là **ẩn danh hoá**: bóc họ tên, số, email và mọi dấu nối; giữ nội dung ý kiến cho thống kê nghiệp vụ.' },
    { k: 'bang', dau: ['Hồ sơ', 'Làm gì', 'Vì sao'], dong: [
      ['Gửi ẩn danh', 'báo “không có gì để xoá”', 'hệ thống vốn không lưu danh tính'],
      ['Đã xoá trước đó', 'báo “đã xoá”', 'không tạo yêu cầu trùng'],
      ['Đã đóng (giải quyết, từ chối)', '**xoá ngay**', 'không còn việc nào cần danh tính'],
      ['Đang xử lý', 'ghi nhận, **xoá ngay khi hồ sơ đóng**', 'chú thích dẫn ngoại lệ của quyền xoá: tin báo đang xử lý là chứng cứ, xoá giữa chừng thì cán bộ không xác minh được']
    ] },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/routes/tracking.js (rút gọn)
      await pool.query(
        \`UPDATE submissions
         SET sender_name = NULL, sender_phone = NULL, sender_phone_hash = NULL, sender_email = NULL,
             ip_address = NULL, user_agent = NULL,
             device_id = NULL,
             identity_erased = TRUE, identity_erased_at = NOW()
         WHERE id = ?\`,
        [sub.id]
      );
      /* Dấu vân lần gửi có danh tính đã băm — xoá cùng lúc */
      await xoaMaLanGuiCuaDon(pool, sub.id);
    ` },
    { k: 'ds', t: [
      '**Xoá cả dấu nối,** không chỉ cột tên: mã máy, IP đã băm, user-agent, dấu vân lần gửi. Bỏ sót mã máy thì đơn “đã xoá danh tính” vẫn nối được với đơn có tên cùng máy.',
      'Chú thích ghi “Cùng danh sách cột với routes/admin/submissions.js — sửa một nơi thì sửa cả hai”. Danh sách lặp ở hai nơi là chỗ dễ lệch; lượt dọn định kỳ quét lại cho chắc, và test nên giữ hai danh sách bằng nhau ([[86]]).',
      '**Không ghi IP của người xin xoá.** Ghi IP thô vào yêu cầu xoá, gắn đúng mã hồ sơ, là để lại dấu rõ nhất của chính người muốn biến mất.',
      'Cửa xin xoá dùng **chung bộ đếm** với cửa tra cứu: mã 6 ký tự là thứ duy nhất đứng giữa người lạ và hồ sơ, mà câu trả lời ở đây (không thấy, ẩn danh, đã xoá, đang chờ) cũng dò mã được. Hai cửa cộng lại vẫn chỉ một hạn mức ([[78]]).'
    ] },
    { k: 'p', t: 'Còn tệp gửi kèm? Đơn Word, ảnh căn cước thường mang chính họ tên, chữ ký, ảnh mặt. Người vận hành chọn **che chứ không xoá**, vì tệp có thể là chứng cứ: hồ sơ đã xoá danh tính thì không trả tệp nào cho bất kỳ ai; chỉ lãnh đạo mở được, bằng một lần bấm riêng, **ghi nhật ký trước** ([[84]]). Và người dân được nói thật điều đó lúc xin xoá: hứa “xoá toàn bộ” trong khi tệp còn là đánh lừa người tố giác.' },
    { k: 'p', t: 'Lãnh đạo xoá hẳn được một tệp chỉ chứa danh tính, kể cả bản trên kho ảnh. Hai nguyên tắc trong `server/src/lib/tep-sau-xoa-danh-tinh.js`:' },
    { k: 'ds', t: [
      '**Chưa xoá được bản trên kho thì không xoá dòng trong CSDL và không báo “đã xoá”.** Xoá dòng mà ảnh còn trên kho là mất luôn dấu để xoá tay, trong khi đường dẫn ảnh vẫn mở được từ Internet.',
      '**Mã ảnh lấy từ đường dẫn đã kiểm, không tin cột mã ảnh trong hồ sơ.** Cột đó do trình duyệt người gửi tự khai. Tin nó thì kẻ xấu gửi tin giả kèm ảnh của mình nhưng khai mã ảnh chứng cứ của hồ sơ khác, xin xoá danh tính, rồi nhờ lãnh đạo “xoá ảnh căn cước”: máy chủ ký lệnh xoá chứng cứ kia bằng khoá của đơn vị.',
      'Đường dẫn chỉ nhận **đúng một dạng**: `https://res.cloudinary.com/<kho>/<image|video>/upload/v<số>/<mã ảnh>.<đuôi>`. Có biến đổi ảnh, có `?`, có `#`, mã có dấu chấm thì không nhận. Chú thích giải thích: tính sai mã ảnh thì kho báo “không có” và máy sẽ báo nhầm “đã xoá”.'
    ] }
  ],
  lam: [
    { k: 'thu', id: '83t', loai: 'js',
      de: 'Viết `banGhi(than, ipBam)` trả về phần dấu vết máy chủ sẽ lưu cho một đơn: `{ an_danh, device_id, user_agent, ip_address, tep_khong_nhan }`.\n\n- `an_danh` là `than.isAnonymous === true`; `than` là `null` cũng không được hỏng.\n- Tin ẩn danh: `device_id` và `user_agent` là `null`, **dù** trình duyệt có gửi.\n- Tin có tên: `device_id` là `than.deviceId` nếu là **chuỗi** UUID (cắt khoảng trắng, chữ thường), không thì `null`; `user_agent` là `than.userAgent` (thiếu thì `\'\'`) cắt còn 255 ký tự.\n- `ip_address` là `ipBam` (đã băm sẵn).\n- `tep_khong_nhan`: từ mảng `than.tepLoi` (không phải mảng thì coi như rỗng), lấy tối đa 20 mục, mỗi mục chỉ còn `{ loai, ly_do }`: **không có tên tệp**, và mọi đoạn trong ngoặc kép của `lyDo` thay bằng `"…"`, rồi cắt còn 300 ký tự.',
      mau: ma`
        function banGhi(than, ipBam) {
          return {
            an_danh: than.isAnonymous === true,
            device_id: than.deviceId || null,
            user_agent: than.userAgent || '',
            ip_address: ipBam,
            tep_khong_nhan: (than.tepLoi || []).map((t) => ({ ten: t.ten, loai: t.loai, ly_do: t.lyDo }))
          };
        }
      `,
      giai: GIAI_83T,
      giai_thich: 'Bản mẫu lưu mã máy và user-agent của **tin ẩn danh** nếu trình duyệt lỡ gửi: dựa vào giao diện là sai luật “Kiểm ở backend, luôn luôn.” Nó còn ghi tên tệp (thường chứa họ tên) và chữ người gửi tự khai vào chỗ cán bộ đọc, không giới hạn số mục, không kiểm dạng mã máy. Bản giải quyết loại đơn bằng **một** biểu thức rồi dựa vào nó cho mọi cột.',
      goi_y: ['`const b = than || {}` rồi `const anDanh = b.isAnonymous === true`.', 'Thay đoạn trong ngoặc kép: `String(lyDo).replace(/"[^"]*"/g, \'"…"\').slice(0, 300)`.', 'Map tệp: `.slice(0, 20).map((t) => ({ loai: t.loai, ly_do: lyDoChoCanBo(t.lyDo) }))`.'],
      kiem: [
        { goi: 'banGhi', vao: [{ isAnonymous: false, deviceId: M1, userAgent: UA, tepLoi: [] }, 'ipbam-1'], ra: { an_danh: false, device_id: M1, user_agent: UA, ip_address: 'ipbam-1', tep_khong_nhan: [] } },
        { goi: 'banGhi', vao: [{ isAnonymous: true, deviceId: M1, userAgent: UA }, 'ipbam-1'], ra: { an_danh: true, device_id: null, user_agent: null, ip_address: 'ipbam-1', tep_khong_nhan: [] }, bao: 'Tin ẩn danh: không đọc mã máy, không lưu user-agent, dù trình duyệt có gửi.' },
        { goi: 'banGhi', vao: [{ isAnonymous: false, deviceId: '  ' + M1.toUpperCase() + ' ', userAgent: UA }, 'ipbam-2'], ra: { an_danh: false, device_id: M1, user_agent: UA, ip_address: 'ipbam-2', tep_khong_nhan: [] } },
        { goi: 'banGhi', vao: [{ isAnonymous: false, deviceId: 'abc', userAgent: UA }, 'ipbam-2'], ra: { an_danh: false, device_id: null, user_agent: UA, ip_address: 'ipbam-2', tep_khong_nhan: [] } },
        { goi: 'banGhi', vao: [{ isAnonymous: false, deviceId: [M1] }, 'ipbam-2'], ra: { an_danh: false, device_id: null, user_agent: '', ip_address: 'ipbam-2', tep_khong_nhan: [] }, bao: 'Chỉ nhận chuỗi.' },
        { goi: 'banGhi', vao: [{ isAnonymous: false, deviceId: M1, userAgent: 'U'.repeat(400) }, 'x'], ra: { an_danh: false, device_id: M1, user_agent: 'U'.repeat(255), ip_address: 'x', tep_khong_nhan: [] } },
        { goi: 'banGhi', vao: [{ isAnonymous: true, tepLoi: [{ ten: 'Nguyen Van A - CCCD.heic', loai: 'anh', lyDo: 'Kiểu tệp "heic" chưa được nhận.' }] }, 'x'], ra: { an_danh: true, device_id: null, user_agent: null, ip_address: 'x', tep_khong_nhan: [{ loai: 'anh', ly_do: 'Kiểu tệp "…" chưa được nhận.' }] }, bao: 'Không có tên tệp; chữ người gửi khai trong ngoặc kép bị che.' },
        { goi: 'banGhi', vao: [{ isAnonymous: true, tepLoi: [{ ten: 'a', loai: 'tai_lieu', lyDo: 'Link "tai.example.com" và kiểu "exe" không được nhận. ' + 'x'.repeat(400) }] }, 'x'], ra: { an_danh: true, device_id: null, user_agent: null, ip_address: 'x', tep_khong_nhan: [{ loai: 'tai_lieu', ly_do: ('Link "…" và kiểu "…" không được nhận. ' + 'x'.repeat(400)).slice(0, 300) }] } },
        { goi: 'banGhi', vao: [{ isAnonymous: true, tepLoi: Array.from({ length: 25 }, (_, i) => ({ ten: 'anh-' + i, loai: 'anh', lyDo: 'Lỗi' })) }, 'x'], ra: { an_danh: true, device_id: null, user_agent: null, ip_address: 'x', tep_khong_nhan: Array.from({ length: 20 }, () => ({ loai: 'anh', ly_do: 'Lỗi' })) }, bao: 'Tối đa 20 mục.' },
        { goi: 'banGhi', vao: [{ isAnonymous: true, tepLoi: 'abc' }, 'x'], ra: { an_danh: true, device_id: null, user_agent: null, ip_address: 'x', tep_khong_nhan: [] } },
        { goi: 'banGhi', vao: [null, 'x'], ra: { an_danh: false, device_id: null, user_agent: '', ip_address: 'x', tep_khong_nhan: [] } }
      ] },
    { k: 'thu', id: '83t2', loai: 'js',
      de: 'Hai hàm cho việc xoá hẳn một ảnh chỉ chứa danh tính.\n\n**`maAnhTuDuongDan(duongDan, kho)`** trả `{ loai, maAnh }` hoặc `null`. Chỉ nhận: `https:`, tên máy đúng `res.cloudinary.com`, không có `?`, `#`, tên đăng nhập hay mật khẩu; đường dẫn khớp `/<kho>/<image|video>/upload/v<1–12 chữ số>/<mã ảnh>.<đuôi 1–5 chữ, số>`, với mã ảnh gồm chữ, số, `_`, `-`, `/` (không dấu chấm, không đoạn rỗng) và `<kho>` đúng bằng tham số `kho`. Không đọc được thành URL thì `null`.\n\n**`maAnhDeXoa(tep, kho)`**: `tep` là `{ storage, image_url, cloudinary_id }`. `storage` khác `\'cloudinary\'`: trả `null`. Đường dẫn không nhận được: **ném lỗi**. Có `cloudinary_id` mà khác mã ảnh tính từ đường dẫn: **ném lỗi**. Còn lại trả `{ loai, maAnh }` tính từ đường dẫn.',
      mau: ma`
        function maAnhTuDuongDan(duongDan, kho) {
          const s = String(duongDan);
          if (!s.includes('res.cloudinary.com/' + kho)) return null;
          const sau = s.split('/upload/')[1] || '';
          const maAnh = sau.replace(/^v\d+\//, '').replace(/\.[^.]+$/, '');
          return { loai: s.includes('/video/') ? 'video' : 'image', maAnh };
        }

        function maAnhDeXoa(tep, kho) {
          if (tep.storage !== 'cloudinary') return null;
          if (tep.cloudinary_id) return { loai: 'image', maAnh: tep.cloudinary_id };
          return maAnhTuDuongDan(tep.image_url, kho);
        }
      `,
      giai: GIAI_83T2,
      giai_thich: 'Bản mẫu tìm chuỗi con: `http://`, máy `res.cloudinary.com.example.com`, đường dẫn có `?` hay biến đổi ảnh đều lọt, và mã ảnh tính sai thì kho báo “không có”, máy báo nhầm “đã xoá”. Tệ nhất, `maAnhDeXoa` **tin cột mã ảnh do trình duyệt khai**: kẻ gửi tin giả khai mã ảnh chứng cứ của hồ sơ khác là mượn tay lãnh đạo xoá chứng cứ đó. Bản giải phân tích bằng `new URL`, khớp nguyên dạng bằng một biểu thức neo hai đầu, và chỉ dùng cột tự khai để **so**.',
      goi_y: ['`let u; try { u = new URL(String(duongDan)); } catch { return null; }` rồi kiểm `u.protocol`, `u.hostname`, `u.search`, `u.hash`, `u.username`, `u.password`.', 'Biểu thức cho `u.pathname`: `/^\\/([A-Za-z0-9_-]+)\\/(image|video)\\/upload\\/v[0-9]{1,12}\\/([A-Za-z0-9_\\-/]{1,255})\\.[A-Za-z0-9]{1,5}$/`.', 'Đoạn rỗng: `m[3].split(\'/\').some((p) => p === \'\')`.'],
      kiem: [
        { goi: 'maAnhTuDuongDan', vao: [TOT, 'hopthu'], ra: { loai: 'image', maAnh: 'ho-so/abc123' } },
        { goi: 'maAnhTuDuongDan', vao: [DUONG('video/upload/v1/clip_01.mp4'), 'hopthu'], ra: { loai: 'video', maAnh: 'clip_01' } },
        { goi: 'maAnhTuDuongDan', vao: ['https://RES.CLOUDINARY.COM/hopthu/image/upload/v1/abc.jpg', 'hopthu'], ra: { loai: 'image', maAnh: 'abc' }, bao: 'Tên máy viết hoa vẫn là cùng một máy.' },
        { goi: 'maAnhTuDuongDan', vao: [TOT.replace('https:', 'http:'), 'hopthu'], ra: null },
        { goi: 'maAnhTuDuongDan', vao: ['https://res.cloudinary.com.example.com/hopthu/image/upload/v1/abc.jpg', 'hopthu'], ra: null, bao: 'So đúng tên máy, không tìm chuỗi con.' },
        { goi: 'maAnhTuDuongDan', vao: [TOT, 'khokhac'], ra: null, bao: 'Ảnh không thuộc kho của đơn vị.' },
        { goi: 'maAnhTuDuongDan', vao: [TOT + '?x=1', 'hopthu'], ra: null },
        { goi: 'maAnhTuDuongDan', vao: [TOT + '#a', 'hopthu'], ra: null },
        { goi: 'maAnhTuDuongDan', vao: [TOT.replace('https://', 'https://:mk@'), 'hopthu'], ra: null, bao: 'Có mật khẩu trong địa chỉ: không nhận.' },
        { goi: 'maAnhTuDuongDan', vao: [DUONG('image/upload/w_300/v1/abc.jpg'), 'hopthu'], ra: null, bao: 'Có biến đổi ảnh: không nhận.' },
        { goi: 'maAnhTuDuongDan', vao: [DUONG('image/upload/abc.jpg'), 'hopthu'], ra: null },
        { goi: 'maAnhTuDuongDan', vao: [DUONG('image/upload/v1/abc.def.jpg'), 'hopthu'], ra: null, bao: 'Mã ảnh có dấu chấm: không nhận.' },
        { goi: 'maAnhTuDuongDan', vao: [DUONG('image/upload/v1/ho-so//abc.jpg'), 'hopthu'], ra: null, bao: 'Đoạn rỗng.' },
        { goi: 'maAnhTuDuongDan', vao: [DUONG('raw/upload/v1/abc.pdf'), 'hopthu'], ra: null },
        { goi: 'maAnhTuDuongDan', vao: ['abc', 'hopthu'], ra: null },
        { goi: 'maAnhTuDuongDan', vao: [null, 'hopthu'], ra: null },
        { goi: 'maAnhDeXoa', vao: [{ storage: 'local', image_url: '/uploads/abc.jpg' }, 'hopthu'], ra: null },
        { goi: 'maAnhDeXoa', vao: [{ storage: 'cloudinary', image_url: TOT, cloudinary_id: 'ho-so/abc123' }, 'hopthu'], ra: { loai: 'image', maAnh: 'ho-so/abc123' } },
        { goi: 'maAnhDeXoa', vao: [{ storage: 'cloudinary', image_url: TOT, cloudinary_id: null }, 'hopthu'], ra: { loai: 'image', maAnh: 'ho-so/abc123' } },
        { nem: 'maAnhDeXoa', vao: [{ storage: 'cloudinary', image_url: TOT, cloudinary_id: 'ho-so/chung-cu-vu-khac' }, 'hopthu'], bao: 'Mã ảnh tự khai không khớp: nghi bị khai sai, không xoá.' },
        { nem: 'maAnhDeXoa', vao: [{ storage: 'cloudinary', image_url: 'https://anh.example.com/abc.jpg', cloudinary_id: 'abc' }, 'hopthu'], bao: 'Đường dẫn không đúng dạng: không tự xoá.' }
      ] },
    { k: 'tu-luan', id: '83v', de: 'Một đồng nghiệp đề xuất: “Chỉ thu dấu vân tay trình duyệt cho tin **có tên**, tin ẩn danh thì không. Như vậy vừa bắt được kẻ phá đổi trình duyệt, vừa không đụng người tố giác.” Phản biện đề xuất này: dựa vào mục “Không làm” của ADR-006 và mô hình đe doạ. Nếu cần chặn kẻ phá đổi trình duyệt, dự án đang dựa vào những lớp nào thay thế? (6–10 dòng.)',
      goi_y: 'Đoạn mã thu vân tay chạy trên **trang**, mà trang gửi tin ẩn danh là cùng một trang: chỉ cần một lỗi giao diện, một bản cập nhật vội, hay một người sửa điều kiện là vân tay của tin ẩn danh bị gửi đi. Kể cả đúng là chỉ tin có tên: vân tay đã thu luôn có thể bị đem đi so. Người tố giác từng gửi một tin có tên (báo ổ gà) từ cùng điện thoại; vân tay lưu ở tin đó, đem so với dấu vết khác (ví dụ nhật ký máy chủ web, nếu ai đó ghi) là ra người gửi tin ẩn danh. Đó là đúng thứ mối đe doạ 2 cần. Thêm nữa: thu âm thầm đặc điểm thiết bị là xử lý dữ liệu cá nhân không có đồng ý; điện thoại cùng đời ra cùng vân tay nên chặn oan; bot thì giả được. Thay thế: Turnstile ở cổng và chặn mềm theo mạng ([[79]], [[80]]), giới hạn cứng theo số điện thoại, khoá theo mã máy có hạn cho tin có tên, chặn trùng nội dung ([[81]]), và sàng lọc của cán bộ. Cái giá còn lại được chấp nhận có ghi chép: không nhận ra lại được kẻ phá đã xoá sạch trình duyệt và đổi mạng.' }
  ],
  kiem: [
    { id: '83a', hoi: '“Dấu nối” là gì?', chon: ['Khoá ngoại giữa hai bảng', 'Một giá trị không chỉ ra ai, nhưng hai đơn cùng giá trị là cùng một máy, một mạng, một người', 'Chữ ký số của đơn', 'Mã tra cứu'], dung: 1, giai: 'Mã máy, IP đã băm, user-agent, giờ gửi đều là dấu nối. Có chúng, người cầm bản sao CSDL nối được tin ẩn danh với đơn có tên của cùng người.' },
    { id: '83b', hoi: 'Vì sao dự án **không** đặt cookie định danh cho người dân?', chon: ['Vì cookie hết hạn nhanh', 'Vì trình duyệt chặn cookie', 'Trình duyệt tự gửi cookie kèm mọi yêu cầu, kể cả tin ẩn danh; máy chủ sẽ nhận mã máy của người tố giác', 'Vì cookie tốn băng thông'], dung: 2, giai: 'Mã thiết bị của dự án do trình duyệt gửi bằng tay, chỉ trong tin có tên; và máy chủ vẫn tự bỏ qua mã máy của tin ẩn danh.' },
    { id: '83c', hoi: 'Vì sao dấu nối được giữ 30 ngày, không lâu hơn?', chon: ['Cửa sổ chống spam dài nhất (tái phạm) là 30 ngày; giữ lâu hơn chỉ có lợi cho người đọc trộm', 'Vì luật bắt buộc 30 ngày', 'Vì CSDL đầy sau 30 ngày', 'Vì bản sao lưu xoay vòng 30 ngày'], dung: 0, giai: 'Giữ dữ liệu đúng bằng cửa sổ lâu nhất cần dùng. Đánh đổi được ghi lại: quá 30 ngày không đối chiếu được để truy kẻ phá nữa.' },
    { id: '83d', hoi: 'Câu dọn dấu nối viết thêm `updated_at = updated_at`. Để làm gì?', chon: ['Cho câu lệnh chạy nhanh hơn', 'Để MySQL ghi nhật ký', 'Bắt buộc theo cú pháp UPDATE', 'Không để mọi đơn bị dọn cùng lượt mang cùng một giờ sửa, thành một dấu gom nhóm mới'], dung: 3, giai: 'Cột tự đóng giờ khi dòng bị sửa. Gán cột cho chính nó là bảo MySQL đừng đóng giờ.' },
    { id: '83e', hoi: 'Tin ẩn danh, nhưng một bản giao diện lỗi vẫn gửi kèm mã máy. Máy chủ làm gì?', chon: ['Lưu, vì giao diện đã gửi', 'Từ chối tin', 'Lưu rồi dọn sau 30 ngày', 'Không đọc: mã máy của tin ẩn danh luôn là rỗng, cột lưu NULL'], dung: 3, giai: '“Kiểm ở backend, luôn luôn.” Loại đơn quyết định bằng một biểu thức duy nhất, và mọi cột dấu nối dựa vào nó.' },
    { id: '83f', hoi: 'Hồ sơ **đang xử lý**, người dân xin xoá danh tính. Hệ thống làm gì?', chon: ['Ghi nhận, xoá ngay khi hồ sơ đóng, và nói rõ điều đó với người dân', 'Xoá ngay', 'Từ chối', 'Xoá cả hồ sơ'], dung: 0, giai: 'Tin báo đang xử lý là chứng cứ; xoá danh tính giữa chừng thì cán bộ không xác minh được. Đóng hồ sơ là xoá.' },
    { id: '83g', hoi: 'Vì sao yêu cầu xoá danh tính **không** ghi IP của người xin?', chon: ['Vì IP đã băm', 'Vì không đọc được IP', 'Ghi IP thô gắn đúng mã hồ sơ là để lại dấu rõ nhất của chính người muốn biến mất', 'Vì IP đổi liên tục'], dung: 2, giai: 'Không việc nào cần IP đó. Lượt dọn định kỳ còn xoá phần IP thô mà mã cũ từng ghi.' },
    { id: '83h', hoi: 'Ảnh căn cước gửi kèm một hồ sơ đã xoá danh tính thì sao?', chon: ['Xoá tự động', 'Bị che: không trả cho ai; chỉ lãnh đạo mở bằng một lần bấm riêng, ghi nhật ký trước; người dân được nói thật', 'Vẫn hiện cho cán bộ thụ lý', 'Chuyển sang kho khác'], dung: 1, giai: 'Tệp có thể là chứng cứ nên che chứ không xoá. Lãnh đạo xoá hẳn được từng tệp, nhưng chưa xoá được bản trên kho thì không báo đã xoá.' }
  ],
  them: [
    { k: 'thu', id: '83u', loai: 'sql', cao: true,
      de: 'Viết lượt dọn dấu nối. Bảng `don(id, an_danh, da_xoa_danh_tinh, tuoi_ngay, device_id, ip_bam)`: `an_danh` là 0, 1 hoặc `NULL` (không rõ loại); `tuoi_ngay` là số ngày từ lúc gửi. Bảng `khoa(id, kind, identifier, loai_don, het_han_ngay)`: `het_han_ngay` âm là đã hết hạn.\n\n1. Đơn ẩn danh **hoặc không rõ loại**: xoá `device_id`.\n2. Đơn đã xoá danh tính: xoá `device_id`.\n3. Đơn **quá** 30 ngày (`tuoi_ngay > 30`): xoá cả `device_id` lẫn `ip_bam`. Đơn trong 30 ngày giữ `ip_bam` để còn đếm giới hạn.\n4. Bảng `khoa`: chỉ với `kind` là `device` hoặc `ip`, xoá dòng đã hết hạn, dòng `khong_ro` và dòng `an_danh`. Dòng `trusted_device` (máy kiosk) giữ nguyên.\n\n“Xoá” cột nghĩa là đặt `NULL`. Bài chấm sau khi chạy mã của bạn.',
      nap: NAP_83U,
      mau: ma`
        UPDATE don SET device_id = NULL, ip_bam = NULL WHERE an_danh = 1;
        DELETE FROM khoa WHERE het_han_ngay < 0 OR loai_don <> 'co_ten';
      `,
      giai: ma`
        UPDATE don SET device_id = NULL
         WHERE COALESCE(an_danh, 1) <> 0 AND device_id IS NOT NULL;
        UPDATE don SET device_id = NULL
         WHERE da_xoa_danh_tinh = 1 AND device_id IS NOT NULL;
        UPDATE don SET device_id = NULL, ip_bam = NULL
         WHERE tuoi_ngay > 30 AND (device_id IS NOT NULL OR ip_bam IS NOT NULL);
        DELETE FROM khoa
         WHERE kind IN ('device', 'ip')
           AND (het_han_ngay < 0 OR loai_don IN ('khong_ro', 'an_danh'));
      `,
      giai_thich: 'Bản mẫu viết `an_danh = 1` nên đơn không rõ loại (`NULL`) giữ nguyên mã máy và vẫn nối được với đơn có tên cùng máy. Nó xoá luôn IP của tin ẩn danh mới gửi, làm hỏng giới hạn theo mạng; bỏ sót đơn đã xoá danh tính và đơn quá 30 ngày; còn câu `DELETE` thì xoá mất máy kiosk tin cậy (dòng mang `khong_ro`). Bản giải viết mỗi việc một câu, điều kiện nghiêng về phía người tố giác (`COALESCE(an_danh, 1)`), và giới hạn câu xoá khoá bằng allow-list `kind`.',
      goi_y: ['Không rõ loại coi như ẩn danh: `WHERE COALESCE(an_danh, 1) <> 0`.', 'Quá 30 ngày là `tuoi_ngay > 30`, không phải `>= 30`.', 'Câu xoá khoá: `WHERE kind IN (\'device\', \'ip\') AND (het_han_ngay < 0 OR loai_don IN (\'khong_ro\', \'an_danh\'))`.'],
      kiem: [
        { sau: 'SELECT a.id, c.id FROM don a JOIN don c ON a.device_id = c.device_id WHERE COALESCE(a.an_danh, 1) <> 0 AND c.an_danh = 0 ORDER BY a.id', ra: [], ten: 'Không còn tin ẩn danh nào nối được qua mã máy' },
        { sau: 'SELECT a.id, c.id FROM don a JOIN don c ON a.ip_bam = c.ip_bam WHERE COALESCE(a.an_danh, 1) <> 0 AND c.an_danh = 0 AND (a.tuoi_ngay > 30 OR c.tuoi_ngay > 30) ORDER BY a.id', ra: [], ten: 'Đơn quá 30 ngày không còn nối được qua IP' },
        { sau: 'SELECT id, device_id FROM don WHERE device_id IS NOT NULL ORDER BY id', ra: [[1, 'M1'], [7, 'M5'], [8, 'M2']], ten: 'Đơn có tên trong 30 ngày giữ mã máy' },
        { sau: 'SELECT id FROM don WHERE ip_bam IS NOT NULL ORDER BY id', ra: [[1], [2], [3], [7], [8]], ten: 'Đơn trong 30 ngày giữ IP đã băm' },
        { sau: 'SELECT id, kind FROM khoa ORDER BY id', ra: [[1, 'device'], [3, 'ip'], [5, 'trusted_device'], [8, 'trusted_device']], ten: 'Bảng khoá: còn khoá có hiệu lực và máy kiosk' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'EFF: Cover Your Tracks (thử xem trình duyệt của bạn để lại vân tay gì)', url: 'https://coveryourtracks.eff.org/', loai: 'doc' },
      { ten: 'Wikipedia: Device fingerprint', url: 'https://en.wikipedia.org/wiki/Device_fingerprint', loai: 'doc' },
      { ten: 'Wikipedia: Data re-identification', url: 'https://en.wikipedia.org/wiki/Data_re-identification', loai: 'doc' },
      { ten: 'MDN: Cookie HTTP', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies', loai: 'doc' },
      { ten: 'YouTube: browser fingerprinting explained (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=browser+fingerprinting+explained', loai: 'video' }
    ] }
  ]
};
