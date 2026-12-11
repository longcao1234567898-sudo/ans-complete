'use strict';
const { ma } = require('../../cong-cu');

const CHAM_44T = ma`
  // ---- hàm chấm, giữ nguyên: thử độ dài ----
  function thuDai(n) {
    const goc = 'https://fcm.googleapis.com/';
    return kiemDiaChiDay(goc + 'a'.repeat(n - goc.length)) !== null;
  }
`;

const HTML_44U = `<section id="khung">
  <button id="bat" type="button">Báo cho tôi khi có tin nhắn mới</button>
  <div id="giai-thich" hidden>
    <p>Trước khi bật, bà con đọc ba điều:</p>
    <ol>
      <li>Máy chủ sẽ lưu một địa chỉ nhận thông báo của trình duyệt này (mã hoá, tự xoá sau 30 ngày, tắt lúc nào cũng được).</li>
      <li>Thông báo đi qua máy chủ của hãng trình duyệt (Google, Apple, Mozilla, Microsoft).</li>
      <li>Điện thoại vẫn hiện tên trang web. Người khác có thể cầm máy thì đừng bật.</li>
    </ol>
    <label><input type="checkbox" id="hieu"> Tôi đã đọc và hiểu</label><br>
    <button id="dong-y" type="button">Bật thông báo</button>
    <button id="thoi" type="button">Thôi, không bật</button>
  </div>
  <p id="trang-thai"></p>
  <p>Máy chủ đã lưu <span id="so-dia-chi">0</span> địa chỉ.</p>
  <button id="gia-chan" type="button">(giả lập: trình duyệt chặn thông báo)</button>
</section>`;

const CHAM_44U = ma`
  // ---- hàm chấm, giữ nguyên: trình duyệt và máy chủ giả ----
  let quyen = 'default';
  let soDiaChi = 0;
  function nghi(ms) { return new Promise((r) => setTimeout(r, ms)); }
  async function xinQuyen() { await nghi(100); if (quyen === 'default') quyen = 'granted'; return quyen; }
  async function layDiaChiMoi() { await nghi(100); return 'https://fcm.googleapis.com/fcm/send/' + Math.random().toString(36).slice(2); }
  async function guiLenMayChu(diaChi) {
    await nghi(200);
    soDiaChi++;
    document.querySelector('#so-dia-chi').textContent = String(soDiaChi);
  }
  document.querySelector('#gia-chan').addEventListener('click', () => { quyen = 'denied'; });
`;

module.exports = {
  n: 44,
  muc_tieu: [
    'Biết hai mức báo tin: khi trang còn mở (không cần máy chủ) và Web Push (cả khi trang đã đóng), mỗi mức đổi lại cái gì',
    'Hiểu đường đi một thông báo đẩy: đăng ký, địa chỉ của hãng, vé VAPID, service worker hiện thông báo',
    'Thấy địa chỉ nhận thông báo là một “dấu nối” và các cách dự án giới hạn nó: tự bật, thông báo rỗng, câu trung tính, mỗi lần bật một địa chỉ mới, tự xoá',
    'Chặn SSRF khi máy chủ phải gọi tới một địa chỉ do người dùng đưa lên: allow-list máy chủ, kiểm cả lúc nhận và lúc gửi'
  ],
  hoc: [
    { k: 'p', t: 'Cán bộ hỏi thêm người tố giác ẩn danh trong phòng trao đổi. Nhưng bà con đã đóng trang thì không biết có câu hỏi, và câu hỏi nằm đó hàng tuần. Không có số điện thoại hay email để báo, vì đó là thiết kế: tố giác ẩn danh. Đường báo duy nhất còn lại là **chính trình duyệt** của bà con. Bài hôm nay là một ca học đánh đổi trọn vẹn, ghi trong ADR-009.' },

    { k: 'h', t: 'Hai mức báo tin' },
    { k: 'bang', dau: ['', 'Mức một: trang còn mở', 'Mức hai: Web Push, cả khi đã đóng trang'], dong: [
      ['Cách làm', 'Trang tự xem tin mới mỗi 15 giây; thấy tin cán bộ mà trang đang ẩn thì hiện thông báo hệ thống, thêm “(n)” lên tiêu đề tab', 'Máy chủ gửi một yêu cầu tới máy chủ thông báo của hãng; hãng đánh thức service worker trên máy bà con'],
      ['Máy chủ lưu thêm', 'Không gì', '**Địa chỉ nhận thông báo** của trình duyệt: một mã định danh thiết bị do hãng cấp, gắn với tin tố giác'],
      ['Bên thứ ba', 'Không', 'Hãng biết máy nào nhận thông báo lúc nào (không thấy nội dung)'],
      ['iPhone', 'Như Android', 'Chỉ khi đã “Thêm vào Màn hình chính” (iOS 16.4 trở lên)']
    ] },
    { k: 'p', t: 'Phiên làm tính năng này (P133) **khuyến nghị chỉ làm mức một**, theo luật “phân vân thì chọn phương án bảo vệ người tố giác”. Người vận hành chọn làm cả hai, với mức hai do **người dân tự quyết** sau khi được nói rõ. Cả khuyến nghị lẫn lựa chọn cuối đều ghi trong ADR, cùng danh sách đánh đổi. Đó là cách một quyết định khó được ghi lại để người sau hiểu, không phải để đổ lỗi ([[75]]).' },

    { k: 'h', t: 'Xin quyền: chỉ từ một lần bấm' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/utils/thongBaoTinMoi.ts (rút gọn)
      export function quyenThongBao() {
        if (!('Notification' in window)) return 'khong_ho_tro';
        return Notification.permission;          // 'default' | 'granted' | 'denied'
      }

      /** CHỈ gọi từ một lần bấm của bà con (trình duyệt chặn lời xin tự bật lên). */
      export async function xinQuyenThongBao() {
        if (quyenThongBao() === 'khong_ho_tro') return 'khong_ho_tro';
        try { return await Notification.requestPermission(); }
        catch { return Notification.permission; }
      }
    ` },
    { k: 'ds', t: [
      'Trang hỏi quyền ngay khi vừa mở là trang khó chịu nhất trên mạng, và trình duyệt bây giờ chặn luôn kiểu đó. Hỏi khi người dùng **bấm** một nút có nói rõ để làm gì.',
      '`\'denied\'` là quyết định của người dùng: trang **không** hỏi lại được, chỉ hướng dẫn họ tự mở trong cài đặt trình duyệt nếu muốn.',
      'Android Chrome không cho `new Notification(...)` trên trang; phải đi qua service worker: `reg.showNotification(...)`. Dự án thử service worker trước.',
      'Mọi lỗi thông báo đều **nuốt**: thông báo là phần thêm, không được làm hỏng phòng trao đổi.'
    ] },

    { k: 'h', t: 'Đường đi một thông báo đẩy' },
    { k: 'so', t: [
      'Trình duyệt gọi `reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey })`. Khoá là **khoá công khai VAPID** của máy chủ dự án. Kết quả có một `endpoint`: một địa chỉ ở máy chủ của hãng, ví dụ `https://fcm.googleapis.com/fcm/send/...`.',
      'Trang gửi `endpoint` lên `/api/chat/thong-bao`. **Chỉ người cầm vé PIN** làm được: người chỉ có mã tra cứu, có thể là chính người bị tố giác, không gắn được máy mình vào hồ sơ để biết lúc nào công an hỏi thêm.',
      'Máy chủ kiểm địa chỉ theo allow-list, **mã hoá** bằng khoá con riêng, lưu vào bảng `dang_ky_thong_bao` (mỗi hồ sơ một dòng, có hạn 30 ngày).',
      'Cán bộ nhắn tin. Máy chủ gửi một `POST` **rỗng** tới `endpoint`, kèm vé VAPID (một JWT ký ES256, [[63]]) chứng minh “tôi là máy chủ đã đăng ký khoá công khai kia”, và `TTL: 86400` (hãng giữ tối đa một ngày nếu máy đang tắt).',
      'Hãng đánh thức service worker trên máy bà con: sự kiện `push`. Service worker hiện câu trung tính. Bà con bấm: `notificationclick` mở `/tra-cuu`.'
    ] },
    { k: 'ma', ngon: 'js', t: ma`
      // public/sw.js
      const TIEU_DE_THONG_BAO = 'Tin nhắn mới';
      const NOI_DUNG_THONG_BAO = 'Bạn có một tin nhắn mới. Mở trang để xem.';

      self.addEventListener('push', (event) => {
        /* Cùng tag: nhiều tin lúc máy tắt chỉ còn một thông báo.
           Không đặt icon: biểu tượng trang có thể lộ hơn câu chữ. */
        event.waitUntil(self.registration.showNotification(TIEU_DE_THONG_BAO, {
          body: NOI_DUNG_THONG_BAO, tag: 'tin-moi', renotify: true,
        }));
      });
    ` },

    { k: 'h', t: 'Năm lớp giới hạn một “dấu nối”' },
    { k: 'p', t: 'Địa chỉ nhận thông báo là đúng loại thứ dự án đã bỏ công xoá ở chỗ khác ([[41]] mã thiết bị, [[83]]): một mã sống lâu, gắn một máy, nối được nhiều hồ sơ với nhau. Hãng còn nối được nó với tài khoản trên máy. Dự án không giả vờ nó vô hại, mà xếp từng lớp giới hạn:' },
    { k: 'ds', t: [
      '**Thông báo rỗng.** Không có nội dung thì không có gì để hãng đọc, không phải mã hoá nội dung, và cũng không cần lưu hai khoá `p256dh`/`auth` của trình duyệt: bớt một thứ phải giữ.',
      '**Câu trung tính, không biểu tượng.** Thông báo hiện trên **màn hình khoá**. Người nhà, người mượn máy, hay chính người bị tố cầm máy đều đọc được. Không “Công an”, không “tố giác”, không mã tra cứu. Bấm vào mở `/tra-cuu` **trơn**, không kèm `?ma=`: địa chỉ có mã sẽ nằm lại trong lịch sử máy.',
      '**Mỗi lần bật là một địa chỉ mới.** Một trình duyệt chỉ có một địa chỉ đẩy. Nếu dùng lại, một ý kiến **có tên** và một tố giác **ẩn danh** từ cùng điện thoại sẽ mang cùng một địa chỉ ở hai hồ sơ, và ai giữ bản sao CSDL cùng khoá giải mã nối được tố giác ẩn danh với tên người. Đánh đổi chấp nhận: mỗi trình duyệt chỉ được báo cho một ý kiến một lúc.',
      '**Tự xoá.** Hồ sơ khép lại, vào thùng rác, đã xoá danh tính, hoặc quá 30 ngày; hãng trả 400/403/404/410 (bà con gỡ quyền, địa chỉ hỏng); bà con bấm Tắt. Không route cán bộ nào đọc bảng này, và nhật ký không bao giờ ghi địa chỉ.',
      '**Không chặn cán bộ.** Gửi thông báo chạy sau, không chờ: máy chủ của hãng treo thì tin vẫn lưu, bà con vẫn thấy khi mở trang.'
    ] },
    { k: 'meo', t: 'Đọc kỹ đoạn “mỗi lần bật là một địa chỉ mới”: lỗ này không phải phiên viết mã tự thấy, mà do bước `/security-review` cuối phiên tìm ra (“trọng tài”). Đó là lý do quy trình bắt buộc một vòng rà soát với con mắt khác, kể cả khi mã đã chạy đúng.' },

    { k: 'h', t: 'Máy chủ gọi ra ngoài: SSRF' },
    { k: 'p', t: 'Địa chỉ `endpoint` do trình duyệt đưa lên, tức là **người dùng tự đặt được**. Nếu máy chủ chịu `POST` tới bất kỳ địa chỉ nào được đưa, kẻ xấu đưa `http://10.0.0.5/admin` hay `http://169.254.169.254/...` (dịch vụ siêu dữ liệu của máy chủ đám mây) và biến máy chủ của bạn thành công cụ gọi vào **mạng nội bộ**. Lỗi này tên là **SSRF** (Server-Side Request Forgery), có hẳn một mục trong OWASP Top 10.' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/thong-bao-day.js
      const MAY_CHU_DAY = new Set(['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com']);
      const DUOI_MAY_CHU_DAY = ['.notify.windows.com'];

      export function kiemDiaChiDay(tho) {
        if (typeof tho !== 'string' || tho.length === 0 || tho.length > 2048) return null;
        let u;
        try { u = new URL(tho); } catch { return null; }
        if (u.protocol !== 'https:' || u.username || u.password || u.port) return null;
        const ten = u.hostname.toLowerCase();
        const hopLe = MAY_CHU_DAY.has(ten)
          || DUOI_MAY_CHU_DAY.some((d) => ten.endsWith(d) && /^[a-z0-9-]+$/.test(ten.slice(0, -d.length)));
        if (!hopLe) return null;
        if (u.pathname.length < 2) return null;
        return u.href;
      }
    ` },
    { k: 'ds', t: [
      '**Allow-list tên máy**, không phải kiểm “bắt đầu bằng” hay “chứa”: `https://fcm.googleapis.com.example.net/` bắt đầu đúng chữ mà là máy khác ([[62]]).',
      'Với đuôi `.notify.windows.com`, phần trước đuôi chỉ được là **một** nhãn chữ số gạch ngang: không cho thêm dấu chấm, để không ai tự đặt tên miền con lồng nhau.',
      'Không cổng, không tên đăng nhập trong địa chỉ, chỉ `https`.',
      'Kiểm **lúc nhận và lúc gửi**: dữ liệu đã nằm trong CSDL cũng không được tin (có thể vào từ một bản cũ có lỗi, hay ai đó sửa thẳng CSDL). Hàm gửi gọi `kiemDiaChiDay` lần nữa và **ném lỗi** nếu không qua, “kể cả khi nơi gọi quên kiểm”.',
      '`redirect: \'error\'`: máy chủ thông báo không có lý do gì để chuyển hướng; đi theo chuyển hướng là ra khỏi allow-list.'
    ] },
    { k: 'luat', t: 'Cấu hình VAPID theo luật 1: cả ba biến trống thì mức hai **tắt** (bình thường, mức một vẫn chạy). Khai **thiếu**, sai dạng, hay hai khoá **không cùng cặp** (máy chủ ký thử một chuỗi rồi kiểm bằng khoá công khai) thì cũng tắt và **báo đỏ lúc khởi động**. Tắt thì máy chủ **không nhận** địa chỉ (503): nhận địa chỉ mà không gửi được là lưu dấu nối vô ích. Khoá riêng VAPID chỉ nằm ở máy chủ, không bao giờ là biến `VITE_*`.' }
  ],
  lam: [
    { k: 'thu', id: '44t', loai: 'js',
      de: 'Viết lại `kiemDiaChiDay(tho)` theo đúng luật trong bài: không phải chuỗi, rỗng, dài hơn 2048 thì `null`; không đọc được bằng `new URL` thì `null`; không phải `https:`, hay có tên đăng nhập, mật khẩu, cổng thì `null`; tên máy (chữ thường) phải thuộc `fcm.googleapis.com`, `updates.push.services.mozilla.com`, `web.push.apple.com`, hoặc là **một** nhãn `[a-z0-9-]+` đứng trước `.notify.windows.com`; đường dẫn phải dài ít nhất 2 ký tự. Hợp lệ thì trả `u.href`. Phần cuối là hàm chấm, giữ nguyên.',
      mau: ma`
        function kiemDiaChiDay(tho) {
          if (tho.startsWith('https://fcm.googleapis.com') || tho.includes('notify.windows.com')) return tho;
          return null;
        }

      ` + CHAM_44T,
      giai: ma`
        const MAY_CHU_DAY = new Set(['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com']);
        const DUOI = '.notify.windows.com';

        function kiemDiaChiDay(tho) {
          if (typeof tho !== 'string' || tho.length === 0 || tho.length > 2048) return null;
          let u;
          try { u = new URL(tho); } catch { return null; }
          if (u.protocol !== 'https:' || u.username || u.password || u.port) return null;
          const ten = u.hostname.toLowerCase();
          const hopLe = MAY_CHU_DAY.has(ten) || (ten.endsWith(DUOI) && /^[a-z0-9-]+$/.test(ten.slice(0, -DUOI.length)));
          if (!hopLe) return null;
          if (u.pathname.length < 2) return null;
          return u.href;
        }

      ` + CHAM_44T,
      giai_thich: 'Để `new URL` làm phần khó: nó tách đúng tên máy dù có `@`, chữ hoa, cổng mặc định. Hai ca đáng nhớ. `https://x@fcm.googleapis.com/a` có tên máy đúng nhưng mang tên đăng nhập: từ chối, vì địa chỉ kiểu này hay dùng để đánh lừa người đọc (và không hãng nào cấp địa chỉ như vậy). `https://fcm.googleapis.com:443/x` **qua**: 443 là cổng mặc định của https, `URL` tự bỏ đi nên `u.port` rỗng; `u.href` trả dạng đã chuẩn hoá, và máy chủ lưu dạng chuẩn hoá đó, không lưu chuỗi gốc. Kiểm kiểu `startsWith` của mã mẫu để lọt `fcm.googleapis.com.example.net`, còn `includes` để lọt mọi thứ có chữ đó ở bất cứ đâu.',
      goi_y: ['Bọc `new URL(tho)` trong `try/catch`.', 'Kiểm `u.protocol !== \'https:\' || u.username || u.password || u.port`.', 'Đuôi Windows: `ten.endsWith(DUOI) && /^[a-z0-9-]+$/.test(ten.slice(0, -DUOI.length))`'],
      kiem: [
        { goi: 'kiemDiaChiDay', vao: ['https://fcm.googleapis.com/fcm/send/dAbc123'], ra: 'https://fcm.googleapis.com/fcm/send/dAbc123' },
        { goi: 'kiemDiaChiDay', vao: ['https://FCM.GoogleAPIs.com/fcm/send/dAbc123'], ra: 'https://fcm.googleapis.com/fcm/send/dAbc123', bao: 'Trả dạng đã chuẩn hoá.' },
        { goi: 'kiemDiaChiDay', vao: ['https://web.push.apple.com/QK9aZ'], ra: 'https://web.push.apple.com/QK9aZ' },
        { goi: 'kiemDiaChiDay', vao: ['https://wns2-par02p.notify.windows.com/w/?token=AbC'], ra: 'https://wns2-par02p.notify.windows.com/w/?token=AbC' },
        { goi: 'kiemDiaChiDay', vao: ['https://fcm.googleapis.com:443/x'], ra: 'https://fcm.googleapis.com/x', bao: '443 là cổng mặc định: URL tự bỏ, nên qua.' },
        { goi: 'kiemDiaChiDay', vao: ['http://fcm.googleapis.com/fcm/send/x'], ra: null },
        { goi: 'kiemDiaChiDay', vao: ['https://fcm.googleapis.com:8443/x'], ra: null },
        { goi: 'kiemDiaChiDay', vao: ['https://x@fcm.googleapis.com/a'], ra: null },
        { goi: 'kiemDiaChiDay', vao: ['https://fcm.googleapis.com.example.net/fcm/send/x'], ra: null, bao: 'Bắt đầu đúng chữ nhưng là máy khác.' },
        { goi: 'kiemDiaChiDay', vao: ['https://a.b.notify.windows.com/w'], ra: null, bao: 'Trước đuôi chỉ được một nhãn.' },
        { goi: 'kiemDiaChiDay', vao: ['https://notify.windows.com.example.net/w'], ra: null },
        { goi: 'kiemDiaChiDay', vao: ['https://169.254.169.254/latest/meta-data'], ra: null },
        { goi: 'kiemDiaChiDay', vao: ['http://10.0.0.5/admin'], ra: null },
        { goi: 'kiemDiaChiDay', vao: ['https://fcm.googleapis.com/'], ra: null },
        { goi: 'kiemDiaChiDay', vao: ['khong phai dia chi'], ra: null },
        { goi: 'kiemDiaChiDay', vao: [42], ra: null },
        { goi: 'thuDai', vao: [2048], ra: true },
        { goi: 'thuDai', vao: [2049], ra: false }
      ] },
    { k: 'thu', id: '44t2', loai: 'js',
      de: 'Viết hai hàm của vòng dọn. `canXoa(dk, hs, bay)`: `dk` là một đăng ký `{ hetHan }`, `hs` là hồ sơ của nó (có thể `null`) dạng `{ trangThai, daXoa, daXoaDanhTinh }`. Trả `true` nếu `dk.hetHan <= bay`, hoặc không có hồ sơ, hoặc hồ sơ `daXoa`, hoặc `daXoaDanhTinh`, hoặc `trangThai` không thuộc `received`, `processing`, `pending_review`. `sauKhiGui(ma)`: `ma` là mã HTTP máy chủ thông báo trả (hoặc `null` nếu đứt mạng); trả `\'xoa\'` với 400, 403, 404, 410; `\'xong\'` với 200 đến 299; còn lại `\'giu\'`.',
      mau: ma`
        function canXoa(dk, hs, bay) {
          return dk.hetHan < bay;                     // chỉ xét hạn
        }

        function sauKhiGui(ma) {
          return ma === 201 ? 'xong' : 'xoa';         // đứt mạng một lần cũng xoá
        }
      `,
      giai: ma`
        const CON_BAO = ['received', 'processing', 'pending_review'];

        function canXoa(dk, hs, bay) {
          if (dk.hetHan <= bay) return true;
          if (!hs || hs.daXoa || hs.daXoaDanhTinh) return true;
          return !CON_BAO.includes(hs.trangThai);
        }

        function sauKhiGui(ma) {
          if ([400, 403, 404, 410].includes(ma)) return 'xoa';
          if (typeof ma === 'number' && ma >= 200 && ma < 300) return 'xong';
          return 'giu';
        }
      `,
      giai_thich: 'Đây là allow-list theo **trạng thái**: liệt kê trạng thái còn được giữ địa chỉ (còn trao đổi), mọi trạng thái khác, kể cả trạng thái mới thêm sau này, tự động bị dọn. Viết ngược lại kiểu “xoá nếu đã đóng” thì thêm một trạng thái mới là địa chỉ nằm lì. Hồ sơ không còn (`null`) cũng dọn: dấu nối không còn chủ thì càng không có lý do giữ. Ở `sauKhiGui`, đứt mạng hay 5xx chỉ là chuyện thoáng qua: giữ, lần sau gửi lại. Còn 404/410 là bà con đã gỡ quyền: xoá ngay. Bản thật viết cùng điều kiện này thẳng trong câu SQL `DELETE ... WHERE het_han <= NOW() OR NOT EXISTS (...)`.',
      goi_y: ['`canXoa`: hạn trước (`<=`), rồi `!hs || hs.daXoa || hs.daXoaDanhTinh`, cuối cùng `!CON_BAO.includes(hs.trangThai)`.', '`sauKhiGui`: kiểm danh sách xoá trước, rồi dải 2xx, còn lại `\'giu\'`.'],
      kiem: [
        { goi: 'canXoa', vao: [{ hetHan: 1000 }, { trangThai: 'processing', daXoa: false, daXoaDanhTinh: false }, 500], ra: false },
        { goi: 'canXoa', vao: [{ hetHan: 1000 }, { trangThai: 'processing', daXoa: false, daXoaDanhTinh: false }, 1000], ra: true, bao: 'Đúng hạn là xoá (<=).' },
        { goi: 'canXoa', vao: [{ hetHan: 1000 }, null, 500], ra: true },
        { goi: 'canXoa', vao: [{ hetHan: 1000 }, { trangThai: 'received', daXoa: true, daXoaDanhTinh: false }, 500], ra: true },
        { goi: 'canXoa', vao: [{ hetHan: 1000 }, { trangThai: 'pending_review', daXoa: false, daXoaDanhTinh: true }, 500], ra: true },
        { goi: 'canXoa', vao: [{ hetHan: 1000 }, { trangThai: 'resolved', daXoa: false, daXoaDanhTinh: false }, 500], ra: true, bao: 'Hồ sơ đã khép: không còn ai nhắn.' },
        { goi: 'canXoa', vao: [{ hetHan: 1000 }, { trangThai: 'trang_thai_moi', daXoa: false, daXoaDanhTinh: false }, 500], ra: true, bao: 'Trạng thái lạ: không thuộc allow-list thì dọn.' },
        { goi: 'canXoa', vao: [{ hetHan: 1000 }, { trangThai: 'pending_review', daXoa: false, daXoaDanhTinh: false }, 999], ra: false },
        { goi: 'sauKhiGui', vao: [201], ra: 'xong' },
        { goi: 'sauKhiGui', vao: [410], ra: 'xoa' },
        { goi: 'sauKhiGui', vao: [403], ra: 'xoa' },
        { goi: 'sauKhiGui', vao: [503], ra: 'giu' },
        { goi: 'sauKhiGui', vao: [429], ra: 'giu' },
        { goi: 'sauKhiGui', vao: [null], ra: 'giu', bao: 'Đứt mạng một lần không phải lý do xoá.' }
      ] },
    { k: 'thu', id: '44t3', loai: 'js',
      de: 'Một JWT là ba phần base64url nối bằng dấu chấm: đầu, thân, chữ ký. Viết `b64url(s)`: đổi chuỗi sang byte UTF-8, sang base64 chuẩn (`btoa` trên chuỗi nhị phân), rồi thay `+` thành `-`, `/` thành `_`, bỏ mọi `=` ở cuối. Viết `phanVe(diaChi, chuThe, bayMs)` trả hai phần đầu của vé VAPID nối bằng dấu chấm: đầu là `b64url(JSON.stringify({ typ: \'JWT\', alg: \'ES256\' }))`, thân là `b64url(JSON.stringify({ aud, exp, sub }))` với `aud` là **gốc** (origin) của `diaChi`, `exp` = số giây của `bayMs` (làm tròn xuống) cộng 12 giờ, `sub` = `chuThe`. Giữ đúng thứ tự khoá.',
      mau: ma`
        function b64url(s) {
          return btoa(s);                          // btoa hỏng với chữ có dấu, chưa đổi + / =
        }

        function phanVe(diaChi, chuThe, bayMs) {
          const dau = b64url(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
          const than = b64url(JSON.stringify({ aud: diaChi, exp: bayMs + 12 * 3600, sub: chuThe }));
          return dau + '.' + than;
        }
      `,
      giai: ma`
        function b64url(s) {
          const byte = new TextEncoder().encode(s);
          let nhiPhan = '';
          for (const b of byte) nhiPhan += String.fromCharCode(b);
          return btoa(nhiPhan).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        }

        function phanVe(diaChi, chuThe, bayMs) {
          const dau = b64url(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
          const than = b64url(JSON.stringify({
            aud: new URL(diaChi).origin,
            exp: Math.floor(bayMs / 1000) + 12 * 3600,
            sub: chuThe
          }));
          return dau + '.' + than;
        }
      `,
      giai_thich: 'Ba lỗi của mã mẫu là ba lỗi kinh điển. `btoa` chỉ nhận ký tự 0–255: “Tố” làm nó ném lỗi, nên phải qua `TextEncoder` rồi dựng chuỗi nhị phân ([[42]]). JWT tính thời gian bằng **giây**, JavaScript tính bằng **mili giây**: quên chia 1000 là vé hết hạn sau năm mươi nghìn năm, hãng từ chối. `aud` phải là **gốc** (`https://fcm.googleapis.com`), không phải cả địa chỉ: một vé chỉ dùng được cho đúng một máy chủ thông báo. Hạn 12 giờ (trần là 24) giới hạn thiệt hại nếu một vé bị lộ. Phần thứ ba, chữ ký ES256, máy chủ làm bằng `crypto.sign` của Node; bạn sẽ gặp lại cách ký và kiểm vé ở [[63]].',
      goi_y: ['`new TextEncoder().encode(s)`, rồi ghép `String.fromCharCode(b)` từng byte thành chuỗi nhị phân, rồi `btoa`.', 'Ba lần `replace`: `/\\+/g` → `-`, `/\\//g` → `_`, `/=+$/` → rỗng.', '`exp: Math.floor(bayMs / 1000) + 12 * 3600`, `aud: new URL(diaChi).origin`.'],
      kiem: [
        { goi: 'b64url', vao: ['abc'], ra: 'YWJj' },
        { goi: 'b64url', vao: ['>>>'], ra: 'Pj4-' },
        { goi: 'b64url', vao: ['???'], ra: 'Pz8_' },
        { goi: 'b64url', vao: ['Tố'], ra: 'VOG7kQ', bao: 'Chữ có dấu: đổi sang byte UTF-8 trước; bỏ dấu = ở cuối.' },
        { goi: 'phanVe', vao: ['https://fcm.googleapis.com/fcm/send/abc', 'mailto:truc-ban@example.com', 1767225600000], ra: 'eyJ0eXAiOiJKV1QiLCJhbGciOiJFUzI1NiJ9.eyJhdWQiOiJodHRwczovL2ZjbS5nb29nbGVhcGlzLmNvbSIsImV4cCI6MTc2NzI2ODgwMCwic3ViIjoibWFpbHRvOnRydWMtYmFuQGV4YW1wbGUuY29tIn0' },
        { goi: 'phanVe', vao: ['https://updates.push.services.mozilla.com/wpush/v2/x?y=1', 'https://example.com/lien-he', 1767225600999], ra: 'eyJ0eXAiOiJKV1QiLCJhbGciOiJFUzI1NiJ9.eyJhdWQiOiJodHRwczovL3VwZGF0ZXMucHVzaC5zZXJ2aWNlcy5tb3ppbGxhLmNvbSIsImV4cCI6MTc2NzI2ODgwMCwic3ViIjoiaHR0cHM6Ly9leGFtcGxlLmNvbS9saWVuLWhlIn0', bao: 'Mili giây lẻ bị làm tròn xuống.' },
        { goi: 'phanVe', vao: ['https://web.push.apple.com/QK9a', 'mailto:a@example.com', 1767225601500], ra: 'eyJ0eXAiOiJKV1QiLCJhbGciOiJFUzI1NiJ9.eyJhdWQiOiJodHRwczovL3dlYi5wdXNoLmFwcGxlLmNvbSIsImV4cCI6MTc2NzI2ODgwMSwic3ViIjoibWFpbHRvOmFAZXhhbXBsZS5jb20ifQ' }
      ] },
    { k: 'may', tieu: 'Xem một thông báo đẩy từ bên trong', buoc: [
      'Mở bản build của dự án (cần service worker). F12 → Application → Service Workers. Ô **Push** cạnh `sw.js` cho gửi một thông báo thử: bấm **Push** và xem thông báo hiện câu trung tính.',
      'Application → **Notifications** (Chrome) hoặc vào cài đặt trang (biểu tượng ổ khoá trên thanh địa chỉ) để xem và đổi quyền thông báo của trang. Thử đặt “Chặn” rồi bấm nút bật thông báo trong trang: trang phải báo rõ, không hỏi lại.',
      'Đọc `docs/adr/009-bao-nguoi-dan-khi-can-bo-nhan-web-push.md`, mục “Đánh đổi đã chấp nhận”. Liệt kê những gì bên thứ ba (hãng trình duyệt) biết được khi bà con bật mức hai.',
      'Chạy `grep -rn "kiemDiaChiDay" server/src` để thấy hàm được gọi ở cả chỗ nhận lẫn chỗ gửi.',
      'Chạy `grep -rn "VAPID" server/.env.example`: xem hướng dẫn sinh cặp khoá và vì sao khoá riêng không bao giờ là biến `VITE_*`.'
    ] },
    { k: 'tu-luan', id: '44-chon-muc', de: 'Bạn là người vận hành, đang đọc lại ADR-009. (1) Viết lại bằng lời của bạn lý do phiên làm tính năng khuyến nghị **chỉ** làm mức một. (2) Viết lý do người vận hành vẫn chọn làm thêm mức hai. (3) Nếu là bạn, bạn chọn gì, và bạn sẽ thêm hay bớt lớp giới hạn nào? (4) Viết đúng câu bạn muốn hiện cho bà con ngay cạnh nút bật, sao cho một người lớn tuổi đọc là hiểu đánh đổi.',
      goi_y: 'Ý đúng: (1) mức hai thêm một mã định danh thiết bị gắn với tin tố giác, đúng loại dấu nối dự án đã cố xoá; hãng biết máy nào nhận thông báo lúc nào; luật “phân vân thì bảo vệ người tố giác”. (2) cán bộ hỏi thêm mà người tố giác không biết thì vụ việc có thể bị bỏ lỡ; không có kênh nào khác cho tố giác ẩn danh; người dân tự quyết khi được nói rõ. (3) bất kỳ lựa chọn nào có lý lẽ; ví dụ: giữ cả hai nhưng mặc định tắt, rút hạn 30 ngày xuống, không cho bật với tố giác mật, nhắc tắt khi hồ sơ có trả lời. (4) câu ngắn, không thuật ngữ, nói đủ ba ý: máy chủ lưu một địa chỉ của máy này, thông báo đi qua công ty làm trình duyệt, màn hình khoá vẫn hiện tên trang nên người khác cầm máy có thể thấy; có nút “Thôi, không bật”.' }
  ],
  kiem: [
    { id: '44a', hoi: 'Khi nào trang được gọi `Notification.requestPermission()`?', chon: ['Ngay khi trang vừa mở', 'Sau 30 giây', 'Chỉ khi người dùng bấm một nút có nói rõ để làm gì', 'Mỗi lần tải lại trang'], dung: 2, giai: 'Trình duyệt chặn lời xin tự bật lên; người dùng cũng ghét nó.' },
    { id: '44b', hoi: 'Vì sao thông báo đẩy của dự án là yêu cầu RỖNG?', chon: ['Không có nội dung thì hãng không đọc được gì, không phải mã hoá, không phải lưu khoá p256dh/auth', 'Vì Web Push không chở được nội dung', 'Vì nội dung làm chậm điện thoại', 'Vì FCM bắt buộc'], dung: 0, giai: 'Service worker tự hiện câu trung tính, không cần dữ liệu từ máy chủ.' },
    { id: '44c', hoi: 'Bấm vào thông báo thì mở trang nào?', chon: ['/tra-cuu?ma=K7MX4P để đỡ gõ', 'Trang chủ', 'Trang phòng trao đổi kèm PIN', '/tra-cuu trơn, không kèm mã, để địa chỉ có mã không nằm lại trong lịch sử máy'], dung: 3, giai: 'Thông báo cũng không biết hồ sơ nào: máy chủ gửi rỗng.' },
    { id: '44d', hoi: 'Vì sao mỗi lần bật thông báo, trình duyệt huỷ địa chỉ cũ rồi tạo địa chỉ mới?', chon: ['Vì địa chỉ cũ hết hạn sau mỗi lần dùng', 'Để một ý kiến có tên và một tố giác ẩn danh từ cùng máy không mang cùng địa chỉ, tránh bị nối với nhau', 'Vì hãng bắt buộc', 'Để nhanh hơn'], dung: 1, giai: 'Đánh đổi: mỗi trình duyệt chỉ được báo cho một ý kiến một lúc.' },
    { id: '44e', hoi: 'Người chỉ có mã tra cứu (không có PIN) có bật được thông báo cho hồ sơ không?', chon: ['Có, mã tra cứu là đủ', 'Không: chỉ người cầm vé PIN; người có mã tra cứu có thể là chính người bị tố giác', 'Có, nếu dùng cùng máy', 'Không ai bật được'], dung: 1, giai: 'Nếu không chặn, người bị tố gắn máy mình vào hồ sơ để biết lúc nào công an hỏi thêm.' },
    { id: '44f', hoi: 'Địa chỉ nào `kiemDiaChiDay` phải từ chối?', chon: ['https://fcm.googleapis.com/fcm/send/x', 'https://web.push.apple.com/abc', 'https://wns2-par02p.notify.windows.com/w/', 'https://fcm.googleapis.com.example.net/fcm/send/x'], dung: 3, giai: 'Bắt đầu đúng chữ nhưng tên máy là example.net: allow-list so cả tên máy, không so tiền tố.' },
    { id: '44g', hoi: 'SSRF là gì?', chon: ['Kẻ xấu làm máy chủ của bạn gửi yêu cầu tới địa chỉ họ chọn, thường là vào mạng nội bộ', 'Một kiểu XSS', 'Gửi quá nhiều yêu cầu', 'Đoán mật khẩu'], dung: 0, giai: 'Chặn bằng allow-list đích đến, kiểm cả lúc nhận lẫn lúc gửi, và không đi theo chuyển hướng.' },
    { id: '44h', hoi: 'Khai VAPID_PUBLIC_KEY và VAPID_PRIVATE_KEY nhưng hai khoá không cùng cặp. Máy chủ làm gì?', chon: ['Vẫn bật, để hãng báo lỗi', 'Tự sinh cặp khoá mới', 'Tắt mức hai, báo đỏ lúc khởi động, không nhận địa chỉ', 'Dừng cả máy chủ'], dung: 2, giai: 'Lệch cặp thì mọi thông báo bị hãng từ chối mà không ai biết vì sao. Tắt và báo to là fail-safe; mức một vẫn chạy.' }
  ],
  them: [
    { k: 'thu', id: '44u', loai: 'dom', cao: true,
      de: 'Dựng luồng bật thông báo **tự chọn** cho khung HTML có sẵn. Bấm `#bat`: hiện `#giai-thich` (bỏ `hidden`). `#dong-y` bị khoá (`disabled`) cho tới khi tích ô `#hieu`; bỏ tích thì khoá lại. Bấm `#thoi`: ẩn `#giai-thich`, `#trang-thai` ghi “Chưa bật. Bà con vẫn thấy tin mới khi mở trang.” Bấm `#dong-y`: khoá nút, ghi “Đang bật…”, `await xinQuyen()`; nếu không phải `\'granted\'` thì ghi “Trình duyệt đang chặn thông báo. Bà con có thể mở lại trong cài đặt trình duyệt.” và **không** gọi máy chủ; nếu được thì `await layDiaChiMoi()` rồi `await guiLenMayChu(diaChi)`, ghi “Đã bật thông báo.”, ẩn `#giai-thich`. Xong (dù được hay không) thì mở lại nút nếu ô vẫn tích. Bấm `#dong-y` hai lần liền chỉ được lưu **một** địa chỉ. Các hàm giả ở cuối, giữ nguyên.',
      html: HTML_44U,
      mau: ma`
        const bat = document.querySelector('#bat');
        const giaiThich = document.querySelector('#giai-thich');
        const dongY = document.querySelector('#dong-y');
        const tt = document.querySelector('#trang-thai');

        // xin quyền ngay khi mở trang, không giải thích gì
        xinQuyen().then(async (q) => {
          if (q === 'granted') await guiLenMayChu(await layDiaChiMoi());
        });

        bat.addEventListener('click', () => { giaiThich.hidden = false; });
        dongY.addEventListener('click', async () => {
          await guiLenMayChu(await layDiaChiMoi());
          tt.textContent = 'Đã bật thông báo.';
        });

      ` + CHAM_44U,
      giai: ma`
        const bat = document.querySelector('#bat');
        const giaiThich = document.querySelector('#giai-thich');
        const hieu = document.querySelector('#hieu');
        const dongY = document.querySelector('#dong-y');
        const thoi = document.querySelector('#thoi');
        const tt = document.querySelector('#trang-thai');
        let dangBat = false;

        const capNhatNut = () => { dongY.disabled = dangBat || !hieu.checked; };
        capNhatNut();

        bat.addEventListener('click', () => { giaiThich.hidden = false; });
        hieu.addEventListener('change', capNhatNut);

        thoi.addEventListener('click', () => {
          giaiThich.hidden = true;
          tt.textContent = 'Chưa bật. Bà con vẫn thấy tin mới khi mở trang.';
        });

        dongY.addEventListener('click', async () => {
          if (dangBat || !hieu.checked) return;
          dangBat = true;
          capNhatNut();
          tt.textContent = 'Đang bật…';
          try {
            const q = await xinQuyen();
            if (q !== 'granted') {
              tt.textContent = 'Trình duyệt đang chặn thông báo. Bà con có thể mở lại trong cài đặt trình duyệt.';
              return;
            }
            await guiLenMayChu(await layDiaChiMoi());
            tt.textContent = 'Đã bật thông báo.';
            giaiThich.hidden = true;
          } catch {
            tt.textContent = 'Chưa bật được. Bà con thử lại sau.';
          } finally {
            dangBat = false;
            capNhatNut();
          }
        });

      ` + CHAM_44U,
      giai_thich: 'Thứ tự trên màn hình là thứ tự của sự đồng ý: đọc, tích “đã hiểu”, rồi mới bấm. Lời xin quyền của trình duyệt chỉ hiện **sau** khi bà con đã hiểu đánh đổi, và chỉ từ một lần bấm. Bị chặn thì nói rõ cách tự mở lại, không gọi máy chủ: không có quyền mà vẫn lưu địa chỉ là lưu dấu nối vô ích. Cờ `dangBat` cùng việc khoá nút chặn bấm hai lần (giống cờ gửi ở [[39]]): mỗi lần bật là một địa chỉ mới, bấm đôi sẽ tạo hai địa chỉ trên máy chủ. `finally` mở lại nút cho mọi nhánh, kể cả nhánh `return` sớm khi bị chặn.',
      goi_y: ['Một hàm `capNhatNut()` đặt `dongY.disabled = dangBat || !hieu.checked`; gọi lúc đầu, khi ô đổi, và trong `finally`.', 'Đầu trình xử lý `#dong-y`: `if (dangBat || !hieu.checked) return; dangBat = true;`', 'Bị chặn: ghi lời báo rồi `return` ngay, trước khi gọi `layDiaChiMoi`.'],
      kiem: [
        { khong_co: '#giai-thich:not([hidden])', ten: 'Lúc đầu chưa hiện lời giải thích' },
        { doi: 400 },
        { chu: '#so-dia-chi', co_chu: '0', ten: 'Không xin quyền, không lưu gì khi vừa mở trang' },
        { bam: '#bat' },
        { co: '#giai-thich:not([hidden])', ten: 'Bấm “Báo cho tôi” thì hiện ba điều' },
        { co: '#dong-y[disabled]', ten: 'Chưa tích “đã hiểu” thì chưa bấm được' },
        { bam: '#hieu' },
        { khong_co: '#dong-y[disabled]', ten: 'Tích rồi thì mở nút' },
        { bam: '#hieu' },
        { co: '#dong-y[disabled]', ten: 'Bỏ tích thì khoá lại' },
        { bam: '#thoi' },
        { khong_co: '#giai-thich:not([hidden])' },
        { chu: '#trang-thai', co_chu: 'Chưa bật' },
        { bam: '#bat' },
        { bam: '#hieu' },
        { bam: '#dong-y' },
        { bam: '#dong-y' },
        { chu: '#trang-thai', co_chu: 'Đang bật' },
        { doi: 700 },
        { chu: '#trang-thai', co_chu: 'Đã bật thông báo' },
        { chu: '#so-dia-chi', co_chu: '1', ten: 'Bấm hai lần liền chỉ lưu một địa chỉ' },
        { khong_co: '#giai-thich:not([hidden])' },
        { bam: '#gia-chan' },
        { bam: '#bat' },
        { bam: '#dong-y' },
        { doi: 400 },
        { chu: '#trang-thai', co_chu: 'đang chặn', ten: 'Bị chặn thì nói rõ' },
        { chu: '#so-dia-chi', co_chu: '1', ten: 'Bị chặn thì không gọi máy chủ' },
        { khong_co: '#dong-y[disabled]', ten: 'Xong thì mở lại nút' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'web.dev: Push notifications overview', url: 'https://web.dev/articles/push-notifications-overview', loai: 'bai' },
      { ten: 'MDN: Push API', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Push_API', loai: 'doc' },
      { ten: 'RFC 8292: VAPID', url: 'https://www.rfc-editor.org/rfc/rfc8292', loai: 'doc' },
      { ten: 'OWASP: SSRF Prevention Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html', loai: 'doc' }
    ] }
  ]
};
