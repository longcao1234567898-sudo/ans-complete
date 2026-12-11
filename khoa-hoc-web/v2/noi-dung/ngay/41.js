'use strict';
const { ma } = require('../../cong-cu');

const KHO_GIA = ma`
  // ---- hàm chấm, giữ nguyên: kho giả giống localStorage, có thể bị chặn ----
  function taoKho(duLieu, chan) {
    const m = new Map(Object.entries(duLieu));
    const kiem = () => { if (chan) throw new Error('SecurityError: lưu trữ bị chặn'); };
    return {
      getItem: (k) => { kiem(); return m.has(k) ? m.get(k) : null; },
      setItem: (k, v) => { kiem(); m.set(k, String(v)); },
      removeItem: (k) => { kiem(); m.delete(k); },
      coKhoa: (k) => m.has(k),
      doc: (k) => (m.has(k) ? m.get(k) : null)
    };
  }
`;

const CHAM_41T = KHO_GIA + ma`
  const laDanhSachMa = (x) => Array.isArray(x) && x.every((m) => typeof m === 'string' && /^[A-Z0-9]{6}$/.test(m));
  function thuDoc(tho, chan) {
    const kho = taoKho(tho === null ? {} : { lich_su: tho }, chan);
    const gt = docJson(kho, 'lich_su', laDanhSachMa, []);
    return [gt, chan ? 'bị chặn' : kho.coKhoa('lich_su')];
  }
  function thuGhi(chan) {
    const kho = taoKho({}, chan);
    const ok = ghiJson(kho, 'lich_su', ['K7MX4P']);
    return [ok, kho.doc('lich_su')];
  }
`;

const CHAM_41T3 = KHO_GIA + ma`
  function thuMa(tho, chan) {
    const kho = taoKho(tho === null ? {} : { htans_device_id: tho }, chan);
    let soLanSinh = 0;
    const sinh = () => { soLanSinh++; return '3f2b8c1e-9a4d-4e7f-b6c5-1d2e3f4a5b6c'; };
    const ma = layMaThietBi(kho, sinh);
    return [ma, kho.doc('htans_device_id'), soLanSinh];
  }
`;

const CHAM_41U = ma`
  // ---- hàm chấm, giữ nguyên: nhập mã ở các mốc (tính bằng phút) ----
  function thuNhap(cacPhut) {
    let d = null;
    const kq = [];
    for (const ph of cacPhut) {
      const bay = ph * 60000;
      const moi = capNhatDem(d, bay);
      if (!moi) { kq.push('khoa'); continue; }
      d = moi;
      kq.push(moi.khoaDen > bay ? 'khoa ' + Math.round((moi.khoaDen - bay) / 60000) + ' phut' : 'thu, con ' + (5 - moi.lan));
    }
    return kq;
  }
`;

module.exports = {
  n: 41,
  muc_tieu: [
    'Biết các chỗ cất dữ liệu trên trình duyệt (biến, sessionStorage, localStorage, IndexedDB, cookie httpOnly): sống bao lâu, ai đọc được',
    'Đọc ghi an toàn: mọi thứ là chuỗi, lưu trữ có thể bị chặn, dữ liệu đọc ra phải kiểm dạng như dữ liệu người lạ',
    'Biết điều KHÔNG được lưu: token đăng nhập, danh tính, nội dung tố giác lâu dài; nghĩ theo người dùng sau trên máy dùng chung',
    'Hiểu mã thiết bị: vì sao không khoá theo IP, và vì sao một mã ngẫu nhiên vẫn có thể thành khoá nối lộ danh tính'
  ],
  hoc: [
    { k: 'p', t: 'Trang web có mấy chỗ cất đồ ngay trên máy người dùng. Chọn chỗ nào là câu hỏi về **thời gian sống** và **ai đọc được**, và với hộp thư tố giác còn thêm câu thứ ba: **người dùng sau** trên cùng chiếc máy đó thấy được gì? Máy ở tiệm net, máy cơ quan, điện thoại mượn của người nhà, đều là chuyện thường.' },
    { k: 'bang', dau: ['Chỗ cất', 'Sống tới khi', 'Ai đọc được', 'Dự án cất gì ở đây (lúc viết bài)'], dong: [
      ['Biến JavaScript (RAM)', 'Tải lại hay đóng trang', 'Mã đang chạy trên trang', 'Token truy cập của cán bộ; mã phiên của trang soạn tin'],
      ['`sessionStorage`', 'Đóng tab (mở lại tab vừa đóng thì trình duyệt có thể khôi phục)', 'Mọi mã JS cùng nguồn gốc, trong tab đó', 'Lịch sử trò chuyện với trợ lý, vé cổng vào, vé phòng trao đổi, dấu đã đếm lượt truy cập'],
      ['`localStorage`', 'Người dùng hay trang tự xoá', 'Mọi mã JS cùng nguồn gốc, mọi tab', 'Mã thiết bị, bản nháp (tự bỏ sau 24 giờ), danh sách mã tra cứu, ngôn ngữ, cỡ chữ, đã xem hướng dẫn'],
      ['IndexedDB', 'Người dùng hay trang tự xoá', 'Mã JS cùng nguồn gốc, cả service worker', 'Hàng chờ gửi ngầm, đã mã hoá ([[42]], [[43]])'],
      ['Cookie `httpOnly`', 'Hạn máy chủ đặt', '**Không** mã JS nào; trình duyệt tự gửi kèm yêu cầu', 'Vé làm mới phiên đăng nhập của cán bộ']
    ] },
    { k: 'p', t: '“Cùng nguồn gốc” (origin) là cùng giao thức, tên miền và cổng: `https://example.com` không đọc được kho của `https://example.net`. Nhưng **mọi** mã chạy trên trang của bạn đều đọc được, kể cả mã lọt vào qua một lỗ XSS ([[38]]). Đó là lý do quan trọng nhất của bài hôm nay.' },

    { k: 'h', t: 'Đọc ghi: mọi thứ là chuỗi, và có thể hỏng' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/hooks/useDraftAutosave.ts (rút gọn)
      const KEY = 'htans_draft_v1';
      const EXPIRE_HOURS = 24;

      export function readDraft(): Draft | null {
        try {
          const raw = localStorage.getItem(KEY);       // chưa có thì null
          if (!raw) return null;
          const d = JSON.parse(raw) as Draft;           // chuỗi -> đối tượng; chuỗi hỏng thì ném lỗi
          if (!d.savedAt || Date.now() - d.savedAt > EXPIRE_HOURS * 3600_000) {
            localStorage.removeItem(KEY);               // quá hạn: bỏ
            return null;
          }
          return d;
        } catch {
          return null;                                  // bị chặn, hỏng, đầy: coi như không có
        }
      }
    ` },
    { k: 'ds', t: [
      '`setItem` chỉ cất **chuỗi**. Cất đối tượng thì `JSON.stringify` trước, đọc ra thì `JSON.parse` ([[32]]). Quên thì bạn cất được chuỗi `"[object Object]"`.',
      'Lưu trữ **có thể bị chặn**: chế độ riêng tư của vài trình duyệt, người dùng tắt, kho đầy. Khi đó `getItem` hay `setItem` **ném lỗi**. Dự án bọc mọi lần đọc ghi trong `try/catch` và trang vẫn chạy, chỉ “mất phần tiện” (chú thích trong `adminService.ts`).',
      'Dữ liệu đọc ra là dữ liệu **người lạ**: người dùng sửa được bằng DevTools, phiên bản cũ của trang có thể đã cất theo dạng khác. `useTrackingHistory.ts` kiểm `Array.isArray`; `deviceId.ts` kiểm đúng dạng UUID trước khi dùng.',
      'Có **hạn**: nháp quá 24 giờ thì bỏ. Thứ gì cất trên máy người dân đều nên có ngày hết.'
    ] },

    { k: 'h', t: 'Điều không được lưu: vé đăng nhập' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/services/adminService.ts
      /* Access token và thông tin cán bộ giữ trong RAM, KHÔNG lưu sessionStorage.
         VÌ SAO: sessionStorage đọc/ghi được bằng JavaScript, nên
           - một lỗ XSS là mất trắng vé đăng nhập của cán bộ;
           - và chỉ cần một dòng trong Console
               sessionStorage.setItem('htans_admin_staff', '{"role":"admin",...}')
             là vào được toàn bộ giao diện quản trị (AdminLayout chỉ chặn bằng \`if (!staff)\`).
         Mất token khi F5 không sao: restoreSession() lấy lại được từ cookie refresh
         httpOnly, cán bộ không thấy khác biệt. */
      let accessToken: string | null = null;
      let currentStaff: StaffInfo | null = null;
    ` },
    { k: 'ds', t: [
      'Vé truy cập sống ngắn, nằm trong **biến**: tải lại trang là mất, mã lạ phải chạy đúng lúc mới lấy được.',
      'Vé **làm mới** sống lâu hơn, nằm trong cookie `httpOnly`: JavaScript, kể cả mã độc, không đọc được; trình duyệt tự gửi kèm khi gọi `/api/auth/refresh` ([[40]]).',
      'Câu thứ hai của chú thích là bài học về luật 2: giao diện **đọc** vai trò từ kho thì ai cũng tự phong mình làm quản trị được. Giao diện có ẩn hiện nút theo vai trò thì chỉ là trải nghiệm; máy chủ kiểm vai trò ở **mỗi** yêu cầu.',
      'Dự án có cất một **dấu** “trình duyệt này từng có phiên cán bộ” trong `localStorage`, chỉ để biết có nên hỏi máy chủ khôi phục phiên hay không. Chú thích ghi rõ: dấu không cấp quyền gì, không chứa tên hay vai trò; ai tự đặt cũng chỉ làm trình duyệt hỏi thêm một lần.'
    ] },

    { k: 'h', t: 'Điều không được lưu: dấu vết người tố giác' },
    { k: 'p', t: 'Đọc chú thích các tệp lưu trữ của dự án, bạn sẽ thấy một người được nhắc nhiều lần dù không bao giờ xuất hiện: **người dùng sau** trên cùng chiếc máy.' },
    { k: 'ds', t: [
      '`src/hooks/useChat.ts`: lịch sử trò chuyện với trợ lý ở `sessionStorage`, “bà con hay gõ vào ô trò chuyện đúng những gì sắp tố giác: tên người, địa chỉ, số điện thoại”. Bản cũ để ở `localStorage`; bản mới **xoá** kho cũ khi khung trò chuyện được nạp.',
      '`src/hooks/useDraftAutosave.ts`: nháp chỉ giữ nội dung, nhóm, mức khẩn; **không** lưu danh tính, số điện thoại, email.',
      '`src/hooks/useTrackingHistory.ts`: danh sách mã tra cứu chỉ có mã, nhóm, thời điểm; không nội dung, không danh tính.',
      '`src/utils/veVaoCua.ts`: vé “không phải người máy” ở `sessionStorage`, người sau ở tiệm net phải tự xác minh lại.',
      '`src/services/hangChoGui.ts`: tin chờ gửi của **trang khác** không hiện gì cả, “để người dùng sau không biết máy này vừa có người báo công an”. Lời báo khi đầy hàng chờ cũng **không nêu số**: đếm chung cả máy rồi báo “đang giữ 3 tin” là lộ máy có tin của người khác.'
    ] },
    { k: 'luat', t: 'Mỗi thứ cất trên máy người dân là một thứ người dùng sau có thể đọc. Cất **ít nhất**, **ngắn nhất**, và không bao giờ cất danh tính. Không chắc có cần cất không thì đừng cất.' },

    { k: 'h', t: 'Mã thiết bị: chặn rác mà không khoá oan' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/utils/deviceId.ts (rút gọn)
      export function layMaThietBi(): string {
        try {
          const cu = localStorage.getItem(KHOA);
          if (cu && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cu)) return cu;
          const moi = sinhMa();           // crypto.randomUUID(), không có thì getRandomValues, cuối cùng mới Math.random
          localStorage.setItem(KHOA, moi);
          return moi;
        } catch {
          return sinhMa();                // bị chặn lưu trữ: vẫn có mã cho lần gửi này
        }
      }
    ` },
    { k: 'p', t: 'Vì sao không khoá theo địa chỉ IP? Chú thích trả lời: nhà mạng di động Việt Nam dùng **CGNAT**, hàng trăm thuê bao chung một IP công cộng. Khoá IP là khoá oan cả vùng, mà bà con ở quê phần lớn vào bằng 4G. Mã thiết bị là một mã ngẫu nhiên sinh cho từng trình duyệt; cán bộ đánh dấu tin rác thì khoá đúng máy đó. Ai xoá bộ nhớ trình duyệt thì có mã mới: chấp nhận, vì đây là lớp giảm rác, không phải lớp chống kẻ quyết tâm (máy chủ còn giới hạn lượt, [[34]]).' },
    { k: 'canh', t: 'Chú thích có một đoạn đánh dấu cảnh báo: “một mã đơn lẻ không nói lên ai, **nhưng nó là khoá nối**”. Mã sống qua mọi lần gửi từ cùng trình duyệt, nên hai đơn cùng mã là hai đơn cùng một máy. Một tố giác **ẩn danh** nối được với một ý kiến **có tên** người đó từng gửi trước đây. Vì vậy máy chủ không bao giờ trả mã thiết bị kèm hồ sơ cho cán bộ, “kể cả băm hay cắt ngắn, vì cùng đầu vào vẫn cho cùng đầu ra”. Đây là mối đe doạ (2): cán bộ tha hoá tìm ra người tố giác bằng cách ghép dữ liệu, không cần đọc trộm danh tính nào.' },

    { k: 'h', t: 'IndexedDB: kho lớn, có cấu trúc, bất đồng bộ' },
    { k: 'ma', ngon: 'js', t: ma`
      const yc = indexedDB.open('htans-hang-cho', 1);            // mở (hoặc tạo) kho, phiên bản 1
      yc.onupgradeneeded = () => {
        yc.result.createObjectStore('tin', { keyPath: 'id' });  // tạo "bảng" lần đầu
      };
      yc.onsuccess = () => {
        const db = yc.result;
        const gd = db.transaction('tin', 'readwrite');           // mọi đọc ghi nằm trong một giao dịch
        gd.objectStore('tin').put({ id: 'a1', taoLuc: Date.now(), duLieu: '…đã mã hoá…' });
        gd.oncomplete = () => console.log('đã cất');
      };
    ` },
    { k: 'p', t: '`localStorage` nhỏ (thường vài MB), chỉ chứa chuỗi, và **chặn** trang trong lúc đọc ghi. IndexedDB chứa được đối tượng, tệp nhị phân, hàng trăm MB, chạy bất đồng bộ, có **giao dịch** (nhiều tab cùng ghi không giẫm lên nhau), và service worker đọc được khi trang đã đóng. Hàng chờ gửi ngầm cần cả bốn điều đó, nên nằm ở đây. API gốc dài dòng như trên; dự án bọc nó trong mấy hàm nhỏ trả về lời hứa.' },
    { k: 'meo', t: 'Xem tất cả bằng mắt: F12 → tab **Application** (Chrome, Edge) hay **Storage** (Firefox). Bên trái có Local Storage, Session Storage, IndexedDB, Cookies. Sửa được, xoá được ngay tại đó, và đó chính là lý do không tin dữ liệu đọc ra.' }
  ],
  lam: [
    { k: 'thu', id: '41t', loai: 'js',
      de: 'Viết hai hàm đọc ghi an toàn trên một kho kiểu `localStorage` (`kho` có `getItem`, `setItem`, `removeItem`). `docJson(kho, khoa, kiemDang, macDinh)`: không có khoá thì trả `macDinh`; chuỗi không phân tích được JSON, hoặc giá trị không qua `kiemDang`, thì **xoá khoá đó** rồi trả `macDinh`; kho bị chặn (ném lỗi) thì trả `macDinh`, không được ném lỗi ra ngoài. `ghiJson(kho, khoa, giaTri)`: cất dạng JSON, trả `true`; bị chặn thì trả `false`. Phần cuối là hàm chấm, giữ nguyên.',
      mau: ma`
        function docJson(kho, khoa, kiemDang, macDinh) {
          return JSON.parse(kho.getItem(khoa));     // không kiểm gì
        }

        function ghiJson(kho, khoa, giaTri) {
          kho.setItem(khoa, giaTri);                // quên JSON.stringify, không bắt lỗi
          return true;
        }

      ` + CHAM_41T,
      giai: ma`
        function docJson(kho, khoa, kiemDang, macDinh) {
          let tho;
          try {
            tho = kho.getItem(khoa);
          } catch {
            return macDinh;                         // bị chặn: không đụng gì thêm
          }
          if (tho === null) return macDinh;
          let gt;
          try {
            gt = JSON.parse(tho);
          } catch {
            gt = undefined;
          }
          if (gt === undefined || !kiemDang(gt)) {
            try { kho.removeItem(khoa); } catch { /* bỏ qua */ }
            return macDinh;
          }
          return gt;
        }

        function ghiJson(kho, khoa, giaTri) {
          try {
            kho.setItem(khoa, JSON.stringify(giaTri));
            return true;
          } catch {
            return false;
          }
        }

      ` + CHAM_41T,
      giai_thich: 'Ba lỗi khác nhau, ba cách xử lý. **Bị chặn**: trả mặc định và thôi, vì gọi `removeItem` cũng sẽ ném lỗi. **Hỏng** (JSON lỗi, sai dạng): xoá đi, để lần sau khỏi vấp lại và để rác cũ không nằm mãi trên máy người dân. **Không có**: trả mặc định. Hàm `kiemDang` là allow-list cho dạng dữ liệu: `{"role":"admin"}` là JSON hợp lệ nhưng không phải danh sách mã, nên bị bỏ. Ghi mà quên `JSON.stringify` thì mảng `[\'K7MX4P\']` thành chuỗi `K7MX4P`, đọc lại không ra mảng.',
      goi_y: ['Bọc riêng `kho.getItem(khoa)` trong `try/catch`; lỗi thì `return macDinh`.', 'Bọc `JSON.parse` trong `try/catch` riêng; hỏng hoặc `!kiemDang(gt)` thì `kho.removeItem(khoa)` rồi trả `macDinh`.', '`ghiJson`: `try { kho.setItem(khoa, JSON.stringify(giaTri)); return true; } catch { return false; }`'],
      kiem: [
        { goi: 'thuDoc', vao: ['["K7MX4P","Q2WN8R"]', false], ra: [['K7MX4P', 'Q2WN8R'], true] },
        { goi: 'thuDoc', vao: [null, false], ra: [[], false] },
        { goi: 'thuDoc', vao: ['{hỏng', false], ra: [[], false], bao: 'JSON hỏng: xoá khoá rồi trả mặc định.' },
        { goi: 'thuDoc', vao: ['{"role":"admin"}', false], ra: [[], false], bao: 'JSON hợp lệ nhưng sai dạng: cũng bỏ.' },
        { goi: 'thuDoc', vao: ['["K7MX4P","<img>"]', false], ra: [[], false] },
        { goi: 'thuDoc', vao: ['null', false], ra: [[], false] },
        { goi: 'thuDoc', vao: ['["K7MX4P"]', true], ra: [[], 'bị chặn'], bao: 'Kho bị chặn: không được ném lỗi ra ngoài.' },
        { goi: 'thuGhi', vao: [false], ra: [true, '["K7MX4P"]'] },
        { goi: 'thuGhi', vao: [true], ra: [false, null] }
      ] },
    { k: 'thu', id: '41t2', loai: 'js',
      de: 'Viết `themMa(ds, kq, bay, toiDa = 30)` cập nhật danh sách mã tra cứu cất trên máy, giống `useTrackingHistory.ts`. `kq` là kết quả gửi tin, có `trackingCode`, có thể có `category` và **cả những trường không được cất** (nội dung, số điện thoại…). Trả về danh sách **mới** (không sửa `ds`): `trackingCode` không phải chuỗi khớp `/^[A-Z0-9]{6}$/` thì trả bản sao của `ds`; không thì bỏ mục cùng mã cũ, đặt mục mới lên **đầu** dạng `{ code, category, savedAt: bay }` (`category` không phải chuỗi thì là `null`), và giữ tối đa `toiDa` mục.',
      mau: ma`
        function themMa(ds, kq, bay, toiDa = 30) {
          ds.unshift(kq);        // cất nguyên kết quả, kể cả nội dung, số điện thoại; sửa luôn ds gốc
          return ds;
        }

        console.log(themMa([], { trackingCode: 'K7MX4P', category: 'an_ninh', content: '…', phone: '0938271645' }, 1000));
      `,
      giai: ma`
        function themMa(ds, kq, bay, toiDa = 30) {
          const ma = kq && kq.trackingCode;
          if (typeof ma !== 'string' || !/^[A-Z0-9]{6}$/.test(ma)) return ds.slice();
          const moi = { code: ma, category: typeof kq.category === 'string' ? kq.category : null, savedAt: bay };
          return [moi, ...ds.filter((x) => x.code !== ma)].slice(0, toiDa);
        }

        console.log(themMa([], { trackingCode: 'K7MX4P', category: 'an_ninh', content: '…', phone: '0938271645' }, 1000));
      `,
      giai_thich: 'Dựng mục mới **từng trường một** thay vì chép cả `kq` là allow-list cho dữ liệu cất trên máy: kết quả gửi tin sau này có thêm trường gì (tên người gửi, ghi chú) cũng không tự nhiên lọt xuống kho. Bỏ trùng rồi đặt lên đầu: tra lại một mã cũ thì nó nổi lên trên. Trần `toiDa` giữ kho nhỏ và giữ lịch sử không kéo dài mãi. Không sửa `ds` gốc: React so sánh danh sách cũ và mới để biết có cần vẽ lại không ([[49]]).',
      goi_y: ['Kiểm mã: `typeof ma !== \'string\' || !/^[A-Z0-9]{6}$/.test(ma)` thì `return ds.slice()`.', 'Mục mới chỉ có ba trường: `{ code: ma, category: ..., savedAt: bay }`.', '`[moi, ...ds.filter((x) => x.code !== ma)].slice(0, toiDa)`'],
      kiem: [
        { goi: 'themMa', vao: [[], { trackingCode: 'K7MX4P', category: 'an_ninh', content: 'Có người lạ…', phone: '0938271645' }, 1000], ra: [{ code: 'K7MX4P', category: 'an_ninh', savedAt: 1000 }], bao: 'Chỉ cất mã, nhóm, thời điểm: không nội dung, không số điện thoại.' },
        { goi: 'themMa', vao: [[{ code: 'Q2WN8R', category: null, savedAt: 5 }, { code: 'K7MX4P', category: 'an_ninh', savedAt: 1 }], { trackingCode: 'K7MX4P', category: 'an_ninh' }, 9], ra: [{ code: 'K7MX4P', category: 'an_ninh', savedAt: 9 }, { code: 'Q2WN8R', category: null, savedAt: 5 }] },
        { goi: 'themMa', vao: [[{ code: 'Q2WN8R', category: null, savedAt: 5 }], { trackingCode: 'H5TZ3D' }, 7], ra: [{ code: 'H5TZ3D', category: null, savedAt: 7 }, { code: 'Q2WN8R', category: null, savedAt: 5 }] },
        { goi: 'themMa', vao: [[{ code: 'A2B3C4', category: null, savedAt: 3 }, { code: 'D5E6F7', category: null, savedAt: 2 }, { code: 'G8H9J2', category: null, savedAt: 1 }], { trackingCode: 'K7MX4P' }, 4, 3], ra: [{ code: 'K7MX4P', category: null, savedAt: 4 }, { code: 'A2B3C4', category: null, savedAt: 3 }, { code: 'D5E6F7', category: null, savedAt: 2 }] },
        { goi: 'themMa', vao: [[{ code: 'Q2WN8R', category: null, savedAt: 5 }], { trackingCode: '<img>' }, 7], ra: [{ code: 'Q2WN8R', category: null, savedAt: 5 }] },
        { goi: 'themMa', vao: [[], { category: 'an_ninh' }, 7], ra: [] },
        { goi: 'themMa', vao: [[], { trackingCode: 'k7mx4p' }, 7], ra: [] }
      ] },
    { k: 'thu', id: '41t3', loai: 'js',
      de: 'Viết `layMaThietBi(kho, sinh)` giống `deviceId.ts`, nhưng nhận kho và hàm sinh mã làm tham số. Khoá là `htans_device_id`. Mã cũ khớp dạng UUID (8-4-4-4-12 chữ số thập lục phân, không phân biệt hoa thường) thì trả nó, **không** gọi `sinh`. Không có hoặc sai dạng: gọi `sinh()` một lần, cất vào kho, trả mã mới. Kho bị chặn (ném lỗi ở bất kỳ bước nào): vẫn trả một mã từ `sinh()`, không ném lỗi.',
      mau: ma`
        function layMaThietBi(kho, sinh) {
          return kho.getItem('htans_device_id') || sinh();   // không kiểm dạng, không cất, không bắt lỗi
        }

      ` + CHAM_41T3,
      giai: ma`
        const KHOA = 'htans_device_id';
        const DANG_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

        function layMaThietBi(kho, sinh) {
          try {
            const cu = kho.getItem(KHOA);
            if (cu && DANG_UUID.test(cu)) return cu;
            const moi = sinh();
            kho.setItem(KHOA, moi);
            return moi;
          } catch {
            return sinh();
          }
        }

      ` + CHAM_41T3,
      giai_thich: 'Kiểm dạng trước khi dùng: ai đó sửa mã thành một chuỗi dài 10 000 ký tự hay chèn ký tự lạ, giao diện không gửi thứ đó lên. Máy chủ **vẫn kiểm lại** (luật 2); kiểm ở đây chỉ để khỏi gửi rác lên mạng. Kho bị chặn thì vẫn có mã cho **lần gửi này**: không có mã thì cán bộ không khoá được gì, nên một mã dùng một lần vẫn hơn rỗng. Truyền `sinh` vào làm tham số để thử được: bản thật dùng `crypto.randomUUID()` ([[42]] nói vì sao không dùng `Math.random` cho thứ cần ngẫu nhiên thật).',
      goi_y: ['Bọc cả thân hàm trong một `try { ... } catch { return sinh(); }`.', 'Dạng UUID: `/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i`', 'Mã mới: `const moi = sinh(); kho.setItem(KHOA, moi); return moi;`'],
      kiem: [
        { goi: 'thuMa', vao: ['9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d', false], ra: ['9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d', '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d', 0] },
        { goi: 'thuMa', vao: ['9B1DEB4D-3B7D-4BAD-9BDD-2B0D7B3DCB6D', false], ra: ['9B1DEB4D-3B7D-4BAD-9BDD-2B0D7B3DCB6D', '9B1DEB4D-3B7D-4BAD-9BDD-2B0D7B3DCB6D', 0] },
        { goi: 'thuMa', vao: [null, false], ra: ['3f2b8c1e-9a4d-4e7f-b6c5-1d2e3f4a5b6c', '3f2b8c1e-9a4d-4e7f-b6c5-1d2e3f4a5b6c', 1] },
        { goi: 'thuMa', vao: ['abc', false], ra: ['3f2b8c1e-9a4d-4e7f-b6c5-1d2e3f4a5b6c', '3f2b8c1e-9a4d-4e7f-b6c5-1d2e3f4a5b6c', 1], bao: 'Mã sai dạng thì sinh mã mới và cất đè.' },
        { goi: 'thuMa', vao: ['9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d<script>', false], ra: ['3f2b8c1e-9a4d-4e7f-b6c5-1d2e3f4a5b6c', '3f2b8c1e-9a4d-4e7f-b6c5-1d2e3f4a5b6c', 1] },
        { goi: 'thuMa', vao: [null, true], ra: ['3f2b8c1e-9a4d-4e7f-b6c5-1d2e3f4a5b6c', null, 1], bao: 'Kho bị chặn: vẫn trả mã cho lần này, không ném lỗi.' }
      ] },
    { k: 'may', tieu: 'Mở kho của trình duyệt ra xem', buoc: [
      'Mở một trang bất kỳ bạn hay dùng, F12 → tab **Application** (Firefox: **Storage**). Xem Local Storage, Session Storage, IndexedDB, Cookies của trang đó. Trang ấy đang cất gì về bạn?',
      'Ở tab **Console** của `https://example.com`, gõ `localStorage.setItem(\'thu\', JSON.stringify({ a: 1 }))`, rồi `localStorage.getItem(\'thu\')`, rồi `JSON.parse(localStorage.getItem(\'thu\')).a`. Mở tab Application thấy khoá `thu` vừa tạo; xoá nó bằng chuột phải → Delete.',
      'Gõ `localStorage.setItem(\'x\', { a: 1 })` rồi `localStorage.getItem(\'x\')`: thấy chuỗi `[object Object]`. Đó là lý do phải `JSON.stringify`.',
      'Trong dự án, chạy `grep -rn "localStorage.setItem\\|sessionStorage.setItem" src`. Lập một bảng: khoá nào, kho nào, cất gì, có hạn không. Đối chiếu với bảng trong bài (có thể đã khác lúc viết bài).',
      'Mở `src/utils/deviceId.ts`, đọc đoạn chú thích có dấu cảnh báo. Rồi chạy `grep -rn "device_id\\|deviceId" server/src/routes` và xem các route trả gì cho cán bộ: có chỗ nào trả nguyên mã thiết bị kèm hồ sơ không?'
    ] },
    { k: 'tu-luan', id: '41-may-dung-chung', de: 'Dự án cất danh sách mã tra cứu trong `localStorage` để bà con không phải nhớ mã. Nhưng trên máy dùng chung, người sau mở trang Tra cứu cũng thấy danh sách đó, tức là biết máy này **từng gửi tin cho công an**. (1) Nêu cái lợi và cái hại của việc cất danh sách này, với từng nhóm người dùng (người dân dùng điện thoại riêng, người dùng máy tiệm net, người tố giác ẩn danh). (2) Đề xuất ít nhất hai cách giảm hại mà vẫn giữ phần lớn cái lợi. (3) Với mỗi đề xuất, nói nó đổi lại cái gì.',
      goi_y: 'Ý đúng: (1) lợi: không cần nhớ mã 6 ký tự, người lớn tuổi tra lại dễ, không cần tài khoản; hại: lộ sự kiện “đã báo công an” trên máy dùng chung, người trong nhà dùng chung điện thoại biết; mã tra cứu kèm PIN có thể mở phòng trao đổi nếu PIN cũng bị lộ. (2) cho bà con chọn “không lưu trên máy này” lúc gửi (mặc định theo thiết bị? ghi đánh đổi); tự hết hạn sau một thời gian; chỉ hiện danh sách sau một thao tác chủ động (bấm “mã đã lưu trên máy này”) thay vì hiện sẵn; nút xoá toàn bộ rõ ràng; với tin ẩn danh thì mặc định không lưu; phiếu mã dạng ảnh để bà con tự cất ([[45]] hay receipt.ts); không bao giờ lưu PIN. (3) đổi lại: thêm một bước, bà con quên mã nhiều hơn, cuộc gọi hỏi lại mã tới trực ban tăng; mặc định “không lưu” bảo vệ người yếu thế nhất nhưng làm khổ người dùng điện thoại riêng. Thêm điểm: nhận ra đây là đánh đổi phải ghi thành quyết định (ADR), không phải chuyện một người tự sửa; hàng chờ của dự án đã chọn cách “trang khác không thấy gì”, có thể tham khảo.' }
  ],
  kiem: [
    { id: '41a', hoi: 'Bạn chạy `localStorage.setItem(\'x\', { a: 1 })` rồi đọc lại. Được gì?', chon: ['Đối tượng { a: 1 }', 'Lỗi TypeError', 'null', 'Chuỗi "[object Object]"'], dung: 3, giai: 'Kho chỉ cất chuỗi; đối tượng bị đổi sang chuỗi theo cách mặc định. Phải JSON.stringify khi ghi, JSON.parse khi đọc.' },
    { id: '41b', hoi: 'Vì sao token truy cập của cán bộ nằm trong biến (RAM) thay vì sessionStorage?', chon: ['Vì sessionStorage quá nhỏ', 'Vì mọi mã JS trên trang đọc được sessionStorage: một lỗ XSS là mất vé; và giao diện đọc vai trò từ kho thì ai cũng tự đặt được', 'Vì RAM nhanh hơn', 'Vì sessionStorage không chạy trên điện thoại'], dung: 1, giai: 'Tải lại trang thì mất token, nhưng cookie httpOnly lấy lại được, cán bộ không thấy khác biệt.' },
    { id: '41c', hoi: 'Lịch sử trò chuyện với trợ lý được cất ở đâu, và vì sao?', chon: ['localStorage, để lần sau vào còn đọc lại', 'Máy chủ, để cán bộ xem', 'sessionStorage: bà con hay gõ đúng điều sắp tố giác; máy dùng chung thì đóng tab là mất', 'Cookie, để gửi kèm mỗi yêu cầu'], dung: 2, giai: 'Bản cũ để localStorage; bản mới còn xoá kho cũ khi khung trò chuyện được nạp.' },
    { id: '41d', hoi: 'Vì sao dự án chặn rác bằng mã thiết bị thay vì địa chỉ IP?', chon: ['Nhà mạng di động dùng CGNAT: hàng trăm thuê bao chung một IP; khoá IP là khoá oan cả vùng', 'Vì IP là bí mật', 'Vì máy chủ không đọc được IP', 'Vì mã thiết bị không xoá được'], dung: 0, giai: 'Mã thiết bị xoá được, nên nó là lớp giảm rác, không phải lớp chống kẻ quyết tâm; máy chủ vẫn có giới hạn lượt.' },
    { id: '41e', hoi: 'Mã thiết bị là một mã ngẫu nhiên, không chứa tên ai. Vì sao máy chủ vẫn không trả nó kèm hồ sơ cho cán bộ, kể cả dạng băm?', chon: ['Vì nó là khoá nối: hai đơn cùng mã là cùng một máy, nối được tố giác ẩn danh với ý kiến có tên; băm cùng đầu vào vẫn ra cùng đầu ra', 'Vì mã quá dài, khó hiện', 'Vì cán bộ không cần chặn rác', 'Vì băm chậm'], dung: 0, giai: 'Mối đe doạ (2): ghép dữ liệu để lần ra người tố giác, không cần đọc trộm danh tính nào.' },
    { id: '41f', hoi: 'Đọc một khoá trong localStorage ra chuỗi `{"role":"admin"}` trong khi bạn mong một danh sách mã. Nên làm gì?', chon: ['Dùng luôn, vì là JSON hợp lệ', 'Báo lỗi và dừng trang', 'Coi là sai dạng: xoá khoá đó và dùng giá trị mặc định', 'Gửi lên máy chủ để kiểm'], dung: 2, giai: 'Dữ liệu đọc từ kho là dữ liệu người lạ. Kiểm dạng theo allow-list, sai thì bỏ.' },
    { id: '41g', hoi: 'Hàng chờ có trần số tin mỗi trang và cả máy. Khi cả máy đầy, lời báo của dự án viết thế nào?', chon: ['“Máy đang giữ 20 tin”', 'Một câu chung không nêu số, để không lộ máy đang giữ tin của trang (người) khác', 'Liệt kê các tin đang chờ', 'Không báo gì, im lặng bỏ tin'], dung: 1, giai: 'Đếm chung cả máy rồi nêu số là cho người dùng sau biết máy này vừa có người báo công an.' },
    { id: '41h', hoi: 'Hàng chờ gửi ngầm dùng IndexedDB thay vì localStorage. Lý do nào KHÔNG đúng?', chon: ['Chứa được dữ liệu lớn và nhị phân', 'Có giao dịch, nhiều tab cùng ghi không giẫm lên nhau', 'Service worker đọc được khi trang đã đóng', 'IndexedDB tự mã hoá dữ liệu nên không cần mã hoá thêm'], dung: 3, giai: 'IndexedDB không tự mã hoá. Dự án tự mã hoá tin trước khi cất ([[42]]).' }
  ],
  them: [
    { k: 'thu', id: '41u', loai: 'js', cao: true,
      de: 'Trên trang Tra cứu có một ô cố định để người soạn nhập **mã nhận kết quả** (6 chữ số) xem lại tin chờ của mình. Ô luôn hiện, nên người lạ cũng thử được: phải giới hạn. Viết `capNhatDem(d, bay)` nhận bộ đếm cũ `d` (có thể `null`) dạng `{ lan, tu, dot, khoaDen }` và thời điểm `bay` (ms), trả bộ đếm mới, hoặc `null` nếu **đang khoá**. Luật, theo đúng thứ tự: (1) `d` không có hoặc `d.lan` không phải số thì coi như `{ lan: 0, tu: bay, dot: 0, khoaDen: 0 }`. (2) `khoaDen > bay`: trả `null`. (3) Đã từng khoá (`khoaDen` khác 0) và đã yên hơn 24 giờ kể từ lúc hết khoá: `dot` về 0. (4) `bay - tu` hơn 1 giờ, hoặc `tu > bay` (đồng hồ bị chỉnh lùi): `lan` về 0, `tu` thành `bay`. (5) Tăng `lan` thêm 1; nếu vượt 5 thì trả `{ lan: 0, tu: bay, dot: dot + 1, khoaDen: bay + min(30 phút × 2 mũ dot, 24 giờ) }`; không thì trả bộ đếm với `lan` mới. Mọi lần nhập đều đi qua hàm này, **kể cả lần nhập đúng**. Hàm chấm nhập ở các mốc tính bằng phút, giữ nguyên.',
      mau: ma`
        // Chỉ đếm, không có cửa sổ thời gian, không khoá, không giãn.
        function capNhatDem(d, bay) {
          const lan = (d ? d.lan : 0) + 1;
          return { lan: Math.min(lan, 5), tu: 0, dot: 0, khoaDen: 0 };
        }

      ` + CHAM_41U,
      giai: ma`
        const GIO = 3_600_000;
        const SAI_MOI_DOT = 5;
        const KHOA_DAU_MS = 30 * 60_000;
        const KHOA_TOI_DA_MS = 24 * GIO;
        const DOT_NGUOI_MS = 24 * GIO;

        function capNhatDem(d, bay) {
          let dem = d && typeof d.lan === 'number' ? d : { lan: 0, tu: bay, dot: 0, khoaDen: 0 };
          if (dem.khoaDen > bay) return null;                                            // đang khoá: không ghi
          if (dem.khoaDen && bay - dem.khoaDen > DOT_NGUOI_MS) dem = { ...dem, dot: 0 };  // yên lâu: mức khoá về đầu
          if (bay - dem.tu > GIO || dem.tu > bay) dem = { ...dem, lan: 0, tu: bay };      // cửa sổ mới
          const lan = dem.lan + 1;
          if (lan > SAI_MOI_DOT) {
            return { lan: 0, tu: bay, dot: dem.dot + 1, khoaDen: bay + Math.min(KHOA_DAU_MS * 2 ** dem.dot, KHOA_TOI_DA_MS) };
          }
          return { ...dem, lan };
        }

      ` + CHAM_41U,
      giai_thich: 'Đây là bộ đếm thật trong `nhanLaiBangMa` của `src/services/hangChoGui.ts`. Chi tiết đáng học nhất nằm ngoài hàm: dự án đếm **mọi** lần nhập, kể cả lần đúng. Nếu chỉ đếm lần sai, kẻ dò có sẵn mã đúng của chính mình (vừa gửi một tin) sẽ xen mã đúng vào giữa các lần dò để xoá bộ đếm, và thử được vô hạn mã của người khác. Mã 6 chữ số chỉ có một triệu khả năng; 5 lần mỗi giờ, khoá giãn gấp đôi thì dò hết phải mất rất nhiều năm. Bộ đếm còn được ghi trong **một giao dịch** IndexedDB, nên mở mười tab cùng dò vẫn chung một bộ đếm (luật 6: giới hạn đếm phải atomic, kể cả trên trình duyệt). Đánh đổi đã ghi trong ADR: người lạ cũng có thể cố tình gây khoá để làm chậm người soạn, nhưng khoá không xoá gì.',
      goi_y: ['Bước 1, 2: `let dem = d && typeof d.lan === \'number\' ? d : {...};` rồi `if (dem.khoaDen > bay) return null;`', 'Bước 3, 4 tạo bản mới bằng `{ ...dem, dot: 0 }` và `{ ...dem, lan: 0, tu: bay }`, không sửa `d` gốc.', 'Bước 5: `Math.min(30 * 60000 * 2 ** dem.dot, 24 * 3600000)`; lưu ý dùng `dem.dot` **trước khi** tăng.'],
      kiem: [
        { goi: 'thuNhap', vao: [[0, 1, 2, 3, 4, 5]], ra: ['thu, con 4', 'thu, con 3', 'thu, con 2', 'thu, con 1', 'thu, con 0', 'khoa 30 phut'] },
        { goi: 'thuNhap', vao: [[0, 1, 2, 3, 4, 5, 10, 36]], ra: ['thu, con 4', 'thu, con 3', 'thu, con 2', 'thu, con 1', 'thu, con 0', 'khoa 30 phut', 'khoa', 'thu, con 4'] },
        { goi: 'thuNhap', vao: [[0, 1, 2, 3, 4, 5, 36, 37, 38, 39, 40, 41]], ra: ['thu, con 4', 'thu, con 3', 'thu, con 2', 'thu, con 1', 'thu, con 0', 'khoa 30 phut', 'thu, con 4', 'thu, con 3', 'thu, con 2', 'thu, con 1', 'thu, con 0', 'khoa 60 phut'], bao: 'Đợt khoá liền sau gấp đôi.' },
        { goi: 'thuNhap', vao: [[0, 1, 2, 3, 4, 70]], ra: ['thu, con 4', 'thu, con 3', 'thu, con 2', 'thu, con 1', 'thu, con 0', 'thu, con 4'], bao: 'Quá 1 giờ kể từ đầu cửa sổ: đếm lại từ đầu.' },
        { goi: 'thuNhap', vao: [[0, 1, 2, 3, 4, 5, 1476, 1477, 1478, 1479, 1480, 1481]], ra: ['thu, con 4', 'thu, con 3', 'thu, con 2', 'thu, con 1', 'thu, con 0', 'khoa 30 phut', 'thu, con 4', 'thu, con 3', 'thu, con 2', 'thu, con 1', 'thu, con 0', 'khoa 30 phut'], bao: 'Yên hơn 24 giờ sau khi hết khoá: mức khoá về đầu.' },
        { goi: 'thuNhap', vao: [[100, 101, 50, 51]], ra: ['thu, con 4', 'thu, con 3', 'thu, con 4', 'thu, con 3'], bao: 'Đồng hồ bị chỉnh lùi (tu > bay): mở cửa sổ mới.' },
        { goi: 'capNhatDem', vao: [{ lan: 0, tu: 0, dot: 6, khoaDen: 0 }, 0], ra: { lan: 1, tu: 0, dot: 6, khoaDen: 0 } },
        { goi: 'capNhatDem', vao: [{ lan: 5, tu: 0, dot: 7, khoaDen: 0 }, 60000], ra: { lan: 0, tu: 60000, dot: 8, khoaDen: 86460000 }, bao: 'Khoá không quá 24 giờ.' },
        { goi: 'capNhatDem', vao: [{ lan: 'hỏng' }, 500], ra: { lan: 1, tu: 500, dot: 0, khoaDen: 0 } }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'javascript.info: LocalStorage, sessionStorage', url: 'https://javascript.info/localstorage', loai: 'bai' },
      { ten: 'javascript.info: IndexedDB', url: 'https://javascript.info/indexeddb', loai: 'bai' },
      { ten: 'OWASP: HTML5 Security Cheat Sheet (mục Local Storage)', url: 'https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html', loai: 'doc' },
      { ten: 'MDN: Storage quotas and eviction criteria', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria', loai: 'doc' }
    ] }
  ]
};
