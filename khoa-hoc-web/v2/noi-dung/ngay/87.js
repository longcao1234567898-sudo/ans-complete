'use strict';
const { ma } = require('../../cong-cu');

/* ---------- 87t: nhớ tạm có gộp yêu cầu ---------- */
const CO_SAN_87T = ma`
  // Có sẵn: đồng hồ giả và hàm chờ để thử
  let gio = 0;
  const dongHo = () => gio;
  const ngu = (ms) => new Promise((xong) => setTimeout(xong, ms));

  async function thuGop() {
    gio = 0; let dem = 0;
    const nt = taoNhoTam({ hanMs: 1000, bayGio: dongHo });
    const tinh = async () => { dem += 1; await ngu(10); return { so: dem }; };
    const kq = await Promise.all([1, 2, 3, 4, 5].map(() => nt.lay('trang-chu', tinh)));
    return { dem, kq: kq.map((x) => x.so) };
  }
  async function thuHan() {
    gio = 0; let dem = 0;
    const nt = taoNhoTam({ hanMs: 1000, bayGio: dongHo });
    const tinh = async () => { dem += 1; return dem; };
    const ra = [await nt.lay('a', tinh)];
    gio = 999; ra.push(await nt.lay('a', tinh));
    gio = 1000; ra.push(await nt.lay('a', tinh));
    gio = 1500; ra.push(await nt.lay('a', tinh));
    return ra;
  }
  async function thuLoi() {
    gio = 0; let dem = 0;
    const nt = taoNhoTam({ hanMs: 1000, bayGio: dongHo });
    const tinh = async () => { dem += 1; const so = dem; await ngu(5); if (so === 1) throw new Error('CSDL bận'); return 'ok' + so; };
    const ba = await Promise.allSettled([1, 2, 3].map(() => nt.lay('a', tinh)));
    const sau = await nt.lay('a', tinh);
    return { ba: ba.map((r) => (r.status === 'fulfilled' ? r.value : 'lỗi: ' + r.reason.message)), sau, dem };
  }
  async function thuKhoa() {
    gio = 0; let dem = 0;
    const nt = taoNhoTam({ hanMs: 1000, bayGio: dongHo });
    const tinh = (k) => async () => { dem += 1; const so = dem; await ngu(5); return k + so; };
    const kq = await Promise.all([nt.lay('a', tinh('a')), nt.lay('b', tinh('b')), nt.lay('a', tinh('a'))]);
    return { kq, dem };
  }
  async function thuToiDa() {
    gio = 0; const dem = {};
    const nt = taoNhoTam({ hanMs: 1000, toiDa: 2, bayGio: dongHo });
    const tinh = (k) => async () => { dem[k] = (dem[k] || 0) + 1; return k; };
    for (const k of ['a', 'b', 'c', 'b', 'c', 'a', 'b']) await nt.lay(k, tinh(k));
    return dem;
  }
  async function thuDoiCho() {
    gio = 0; const dem = {};
    const nt = taoNhoTam({ hanMs: 1000, toiDa: 2, bayGio: dongHo });
    const tinh = (k) => async () => { dem[k] = (dem[k] || 0) + 1; return k; };
    await nt.lay('a', tinh('a')); await nt.lay('b', tinh('b'));
    gio = 1000; await nt.lay('a', tinh('a'));   // a hết hạn, tính lại: phải thành khoá mới nhất
    await nt.lay('c', tinh('c'));               // bỏ b (cũ nhất), không bỏ a
    await nt.lay('a', tinh('a'));
    return dem;
  }
  async function thuXoa() {
    gio = 0; let dem = 0;
    const nt = taoNhoTam({ hanMs: 1000, bayGio: dongHo });
    const tinh = async () => { dem += 1; return dem; };
    await nt.lay('a', tinh); nt.xoa(); await nt.lay('a', tinh);
    return dem;
  }
`;

const GIAI_87T = ma`
  function taoNhoTam({ hanMs, toiDa = 100, bayGio = Date.now }) {
    if (!(hanMs > 0)) throw new Error('taoNhoTam: hanMs phải là số dương');
    const daNho = new Map();     // khoá -> { luc, giaTri }
    const dangTinh = new Map();  // khoá -> lời hứa của lần tính đang chạy

    async function lay(khoa, tinh) {
      const co = daNho.get(khoa);
      if (co && bayGio() - co.luc < hanMs) return co.giaTri;

      const dang = dangTinh.get(khoa);
      if (dang) return dang;                       // có người đang tính: chờ chung

      const lan = (async () => {
        try {
          const giaTri = await tinh();
          daNho.delete(khoa);                      // đưa xuống cuối thứ tự chèn
          daNho.set(khoa, { luc: bayGio(), giaTri });
          while (daNho.size > toiDa) daNho.delete(daNho.keys().next().value);
          return giaTri;
        } finally {
          dangTinh.delete(khoa);                   // lỗi thì không nhớ: lần sau tính lại
        }
      })();
      dangTinh.set(khoa, lan);                     // đặt NGAY, trước khi ai kịp hỏi lại
      return lan;
    }

    return { lay, xoa() { daNho.clear(); } };
  }
`;

/* ---------- 87t2: giữ máy chủ thức ---------- */
const CO_SAN_87T2 = ma`
  // Có sẵn: dựng mọi thứ bên ngoài bằng đồ giả, gọi lần lượt theo danh sách kết quả
  async function thu(env, ketQua = []) {
    const log = [];
    const goiDen = [];
    let hen = null;
    let i = 0;
    const fetchFn = async (url, tuyChon) => {
      goiDen.push({ url, ua: tuyChon?.headers?.['User-Agent'] ?? null, coHanCho: tuyChon?.signal instanceof AbortSignal });
      const k = ketQua[i++];
      if (k === 'loi') throw new Error('mất mạng');
      return { status: k };
    };
    const henGio = (fn, ms) => { hen = { fn, ms, unref: false }; return { unref() { hen.unref = true; } }; };
    const h = batGiuThuc({ env, fetchFn, henGio, ghiLog: (s) => log.push(s) });
    if (hen) for (let k = 0; k < ketQua.length; k += 1) await hen.fn();
    return { bat: h !== null && h !== undefined, chuKy: hen ? hen.ms : null, unref: hen ? hen.unref : false, goiDen, log };
  }
`;

const GIAI_87T2 = ma`
  const CHU_KY_MS = 10 * 60_000;   // dưới ngưỡng ngủ 15 phút, dư 5 phút
  const HET_GIO_MS = 20_000;

  function diaChiGoi(env) {
    const tho = String(env.GIU_THUC_URL || env.RENDER_EXTERNAL_URL || '').trim();
    let u;
    try { u = new URL(tho); } catch { return null; }
    if (u.protocol !== 'https:' || !u.hostname) return null;
    return u.origin + '/api/health';                // chỉ lấy gốc, đường cố định
  }

  function batGiuThuc({ env, fetchFn, henGio, ghiLog }) {
    if (String(env.GIU_THUC || '').trim() !== '1') return null;      // bật bằng tay, đúng '1'
    const url = diaChiGoi(env);
    if (!url) {
      ghiLog('Giữ thức: thiếu địa chỉ https, máy chủ vẫn sẽ ngủ.');
      return null;
    }
    let dangLoi = false;
    async function goi() {
      try {
        const r = await fetchFn(url, { signal: AbortSignal.timeout(HET_GIO_MS), headers: { 'User-Agent': 'giu-thuc' } });
        if (dangLoi) { ghiLog('Giữ thức: gọi lại được (' + r.status + ').'); dangLoi = false; }
      } catch (e) {
        if (!dangLoi) ghiLog('Giữ thức: chưa gọi được ' + url + ' (' + e?.message + ').');
        dangLoi = true;
      }
    }
    const h = henGio(goi, CHU_KY_MS);
    h?.unref?.();                                    // hẹn giờ không giữ tiến trình sống một mình
    ghiLog('Giữ thức: bật, gọi ' + url + ' mỗi 10 phút.');
    return h;
  }
`;

const URL_H = 'https://hop-thu.example.com/api/health';
const BAT = (url = URL_H) => `Giữ thức: bật, gọi ${url} mỗi 10 phút.`;
const THIEU = 'Giữ thức: thiếu địa chỉ https, máy chủ vẫn sẽ ngủ.';
const GOI = (url = URL_H) => ({ url, ua: 'giu-thuc', coHanCho: true });
const TAT = { bat: false, chuKy: null, unref: false, goiDen: [], log: [] };
const KHONG_URL = { bat: false, chuKy: null, unref: false, goiDen: [], log: [THIEU] };
const MO = (url = URL_H, them = []) => ({ bat: true, chuKy: 600000, unref: true, goiDen: them.map(() => GOI(url)), log: [BAT(url)] });

/* ---------- 87u: đọc kết quả kiểm tải ---------- */
const DONG_87U = [];
(function dungDuLieu() {
  let id = 0;
  const them = (khung, ms, maTT = 200, duong = '/api/thong-ke') => {
    const daCo = DONG_87U.filter((r) => Math.floor(r[1] / 10) === khung).length;
    DONG_87U.push([++id, khung * 10 + (daCo % 10), duong, maTT, ms]);
  };
  for (let i = 0; i < 20; i++) them(0, 80 + (i * 7) % 120);
  for (let i = 0; i < 19; i++) them(1, 100);
  them(1, 30000, 200, '/api/ban-do');
  for (let i = 0; i < 18; i++) them(2, 150);
  them(2, 2500, 200, '/api/ban-do'); them(2, 2500, 200, '/api/ban-do');
  for (let i = 0; i < 10; i++) them(3, 300);
  them(3, 1800, 201, '/api/submissions');
  for (let i = 0; i < 15; i++) them(4, 40 + i, i < 6 ? 429 : 200, '/api/auth/login');
  for (let i = 0; i < 10; i++) them(5, 120 + i * 20);
  them(5, 60, 0); them(5, 250, 503, '/api/submissions');
  them(7, 1500, 200, '/api/tracking/K7M2QX');
  for (let i = 0; i < 18; i++) them(8, 900);
  them(8, 1000); them(8, 1000);
})();
const NAP_87U = 'CREATE TABLE goi (id INTEGER PRIMARY KEY, giay INT, duong TEXT, ma INT, ms INT);\nINSERT INTO goi VALUES\n'
  + DONG_87U.map((r) => `(${r[0]}, ${r[1]}, '${r[2]}', ${r[3]}, ${r[4]})`).join(',\n') + ';';

module.exports = {
  n: 87,
  muc_tieu: [
    'Thấy “cơn dồn khi bộ nhớ đệm hết hạn” và chặn nó bằng cách gộp các yêu cầu đến cùng lúc vào một lần tính',
    'Biết bộ nhớ đệm dùng chung chỉ dành cho số liệu công khai, không bao giờ cho thứ phân quyền theo người xem',
    'Viết /api/health nói thật về kho dữ liệu mà không thành cửa dồn tải hay lộ cấu hình',
    'Đọc kết quả kiểm tải bằng p95 theo từng khung thời gian, không bằng trung bình'
  ],
  hoc: [
    { k: 'p', t: 'Một hệ thống đúng mà chậm tới mức người dân bỏ đi thì cũng như hỏng: tin tố giác không tới được. Dự án đã dựng một **bản sao chạy thật** và giả lập cả ngày người dân, cán bộ dùng web (báo cáo lúc viết bài đặt giả định 80.000 người mỗi ngày). Hôm nay học ba thứ lần đo đó dạy: gộp yêu cầu, health nói thật, và cách đọc con số.' },

    { k: 'h', t: 'Cơn dồn khi bộ nhớ đệm hết hạn' },
    { k: 'p', t: 'Trang chủ hiện số liệu tổng hợp, bản đồ an ninh gộp tin của nhiều ngày. Cả hai đếm trên cả bảng tin, mỗi lần đếm tốn vài trăm mili giây khi bảng lớn. Bản cũ có nhớ kết quả 60 giây, nhưng khi bản nhớ vừa hết hạn, **mọi** yêu cầu đến trong lúc đang đếm đều tự đếm lại: hàng chục câu nặng chồng lên nhau, MySQL bận hết, kéo chậm cả việc gửi tin tố giác. Hiện tượng này có tên: **cache stampede**.' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/nho-tam.js (rút gọn)
      export function taoNhoTam({ hanMs, toiDa = 100, bayGio = Date.now }) {
        if (!(hanMs > 0)) throw new Error('taoNhoTam: hanMs phải là số dương');
        const daNho = new Map();     // khoá -> { luc, giaTri }
        const dangTinh = new Map();  // khoá -> Promise của lần tính đang chạy

        async function lay(khoa, tinh) {
          const co = daNho.get(khoa);
          if (co && bayGio() - co.luc < hanMs) return co.giaTri;

          const dang = dangTinh.get(khoa);
          if (dang) return dang;

          const lan = (async () => {
            try {
              const giaTri = await tinh();
              daNho.delete(khoa);                 // đưa xuống cuối thứ tự chèn
              daNho.set(khoa, { luc: bayGio(), giaTri });
              while (daNho.size > toiDa) daNho.delete(daNho.keys().next().value);
              return giaTri;
            } finally {
              dangTinh.delete(khoa);
            }
          })();
          dangTinh.set(khoa, lan);
          return lan;
        }
        return { lay, xoa() { daNho.clear(); } };
      }
    ` },
    { k: 'ds', t: [
      '**Gộp yêu cầu** (single-flight): lần tính đang chạy được cất vào `dangTinh` **ngay** khi bắt đầu. Ai đến sau thì chờ chung lời hứa đó, không tự tính. JavaScript chạy một luồng, nên giữa `get` và `set` không ai chen vào được ([[40]]).',
      '**Không nhớ lỗi**: lần tính lỗi thì mọi người đang chờ cùng nhận lỗi đó, nhưng `finally` gỡ nó khỏi `dangTinh` và không ghi vào `daNho`. Yêu cầu sau tính lại. Nhớ lỗi là phát một lỗi thoáng qua cho mọi người tới hết hạn.',
      '**Có trần số khoá** (`toiDa`): `Map` giữ thứ tự chèn, nên xoá rồi ghi lại là đưa khoá xuống cuối; quá trần thì bỏ khoá đầu (cũ nhất). Không có trần, khoá do người ngoài chọn sẽ làm phình bộ nhớ.',
      '**Đồng hồ truyền vào được** (`bayGio`): để kiểm thử không phải chờ thật ([[86]]).'
    ] },
    { k: 'canh', t: 'Chú thích ghi rõ đánh đổi và giới hạn: số liệu cũ tối đa `hanMs`; **chỉ** dùng cho số liệu tổng hợp công khai, **không** dùng cho thứ gì phân quyền theo người xem. Một kết quả nhớ là dùng chung cho mọi người gọi: nhớ danh sách hồ sơ của lãnh đạo A rồi trả cho cán bộ B là phá đúng lớp phạm vi ở [[64]]. Giá trị trả về cũng dùng chung, người gọi không được sửa nó.' },
    { k: 'du-an', t: 'Chạy `grep -rn "taoNhoTam(" server/src`. Với mỗi chỗ dùng: nhớ dữ liệu gì, `hanMs` bao lâu, dữ liệu đó có khác nhau theo người xem không? Lúc viết bài có ba chỗ; đếm lại để biết hiện nay.' },

    { k: 'h', t: 'Health nói thật' },
    { k: 'p', t: '`/api/health` là đường để máy khác hỏi “còn sống không”. Bản cũ luôn trả `ok: true`, kể cả khi kho dữ liệu đã chết. Hậu quả: công cụ theo dõi im lặng, và giao diện không biết để đưa người dân sang **trang dự phòng có số 113**. Nhưng health lại là đường công khai, ai cũng gọi được. Nên nó phải nói thật mà vẫn rẻ:' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/kiem-kho.js
      const NHO_MS = 5000;
      const HAN_CHO_MS = 1500;

      export function taoKiemKho(pool, { nhoMs = NHO_MS, hanChoMs = HAN_CHO_MS } = {}) {
        let ketQua = null;
        let luc = 0;
        let dangHoi = null;
        return function kiemKho() {
          if (ketQua !== null && Date.now() - luc < nhoMs) return Promise.resolve(ketQua);
          if (dangHoi) return dangHoi;
          let hen;
          const het = new Promise((ok) => { hen = setTimeout(() => ok(false), hanChoMs); });
          dangHoi = Promise.race([pool.query('SELECT 1').then(() => true, () => false), het])
            .then((v) => { clearTimeout(hen); ketQua = v; luc = Date.now(); dangHoi = null; return v; });
          return dangHoi;
        };
      }

      // server/src/nen-tang.js
      export function xuLyHealth(kho = pool) {
        const kiemKho = taoKiemKho(kho);
        return async (_req, res) => {
          const db = await kiemKho();
          res.json({ ok: db, db });
        };
      }
    ` },
    { k: 'bang', dau: ['Quyết định', 'Vì sao'], dong: [
      ['nhớ kết quả vài giây, gộp các lời gọi chồng nhau', 'mỗi lần gọi mà hỏi kho thì ai cũng dồn tải được lên kho qua đường công khai này'],
      ['có hạn chờ, quá hạn coi như kho chết', 'kho treo không được làm treo health: nền tảng chạy máy chủ đợi health để quyết máy còn sống không'],
      ['luôn trả mã 200, cờ `db` nói về kho', 'trả 5xx thì nền tảng khởi động lại máy chủ mãi, mà khởi động lại không chữa được kho'],
      ['thân trả lời chỉ có `ok`, `db`', 'bản cũ trả thêm phiên bản, tên máy chủ, mã hoá danh tính đã bật chưa: kẻ tấn công nhìn là biết máy nào cấu hình yếu. “Allow-list, không deny-list.”: thêm khoá vào đây là đưa nó ra Internet'],
      ['không trả lời lỗi của kho', 'lời lỗi chứa tên máy, cổng, tài khoản ([[65]]); chi tiết in ở nhật ký khởi động, chỉ người quản trị máy đọc']
    ] },
    { k: 'p', t: 'Chú thích còn nói vì sao **không** có nhánh “trả chi tiết cho IP cơ quan”: ai nối thẳng được vào cổng ứng dụng thì tự khai `X-Forwarded-For` thành IP cơ quan ([[60]], [[84]]). Đừng mở một cửa dựa trên thứ người gọi tự khai.' },

    { k: 'h', t: 'Giữ máy chủ thức' },
    { k: 'p', t: 'Gói miễn phí của Render cho máy chủ **ngủ** sau 15 phút vắng khách. Lượt gọi đầu tiên sau đó chờ máy dậy 30–60 giây: người dân thấy quay mãi, trang tưởng máy chủ hỏng mà bật trang dự phòng; việc tự xoá dấu nối ([[83]]) cũng đứng trong lúc ngủ. `server/src/lib/giu-thuc.js` cho máy chủ tự gọi health của chính nó qua địa chỉ công khai mỗi 10 phút.' },
    { k: 'ds', t: [
      '**Bật bằng tay** (`GIU_THUC=1`), không bật ngầm. Giờ chạy miễn phí tính chung cho **cả tài khoản**: một dịch vụ thức suốt tháng đã gần hết; bật cho hai dịch vụ là hết giờ giữa tháng và nền tảng dừng mọi dịch vụ miễn phí. Tệ hơn nhiều so với ngủ 30 giây.',
      '**Chỉ nhận `https`, chỉ lấy phần gốc** của địa chỉ rồi ghép đường cố định `/api/health`. Không tin phần đường dẫn trong biến môi trường.',
      '**Có hạn chờ** cho mỗi lượt gọi, và hẹn giờ gọi `unref()`: tắt máy chủ là tắt luôn, hẹn giờ không giữ tiến trình sống một mình.',
      '**Chỉ ghi nhật ký khi đổi trạng thái** (từ được sang lỗi, từ lỗi sang được), không làm đầy nhật ký mỗi 10 phút.',
      '**Mọi thứ bên ngoài truyền vào được** (`env`, `fetchFn`, `henGio`, `ghiLog`), nên kiểm thử không cần mạng, không cần chờ 10 phút.'
    ] },

    { k: 'h', t: 'Kiểm tải trên bản sao' },
    { k: 'p', t: 'Thư mục `kiem-tai/` dựng một bản sao chạy thật trên một máy thử bỏ đi được: MySQL đủ lược đồ, hai máy chủ chạy chế độ production, Nginx cấu hình như máy thật, rồi bộ sinh tải giả lập người dân và cán bộ suốt một ngày (tua nhanh được).' },
    { k: 'ds', t: [
      '**Không bao giờ chạy trên máy thật.** Bản sao trỏ tên miền của các dịch vụ ngoài về máy giả; chạy trên máy thật là mất chống máy tự động, mất gửi mã. Công cụ tự dừng khi thấy dấu hiệu máy thật, và bộ sinh tải chỉ nối tới `127.0.0.1`, thiếu tệp đánh dấu bản sao thì không chạy. “Fail-safe, không fail-open.” áp cả cho công cụ.',
      '**Dịch vụ ngoài là máy giả** có hành vi giống thật: mã chống máy tự động dùng một lần, tin SMS trễ vài trăm mili giây, có hạn mức.',
      '**Không giả tiêu đề, không tắt giới hạn nào.** Mỗi người ảo nối từ một địa chỉ `127.x.y.z` riêng, Nginx ghi đè `X-Forwarded-For` bằng địa chỉ đó. Chế độ `cgnat` cho phần lớn người dùng 4G chung vài IP, như mạng thật ([[60]]).',
      '**Kiểm toàn vẹn sau mỗi ngày**: số tin nhận khớp tuyệt đối, không mã tra cứu trùng, không danh tính nào lưu chưa mã hoá ([[72]], [[77]]).'
    ] },
    { k: 'p', t: 'Lần đo đã lộ ra cả lỗi **chức năng** chứ không chỉ chậm: cán bộ cả đồn ra Internet qua một IP thì vài người bị chặn đăng nhập; người dùng 4G chung IP bị chặn gửi vì mạng chung đã chạm trần. Giới hạn theo IP ([[61]], [[80]]) phải được đo trên mạng giống thật mới biết nó chặn nhầm ai.' },
    { k: 'p', t: 'Một lần chạy lại trên kho dữ liệu đã lớn thì máy bão hoà. Cách tìm thủ phạm là xếp các câu truy vấn theo **số lần × thời gian × số dòng phải quét**. Ba câu đứng đầu: bản đồ công khai gộp dữ liệu ở mỗi lượt xem mà không nhớ; dọn mã xác minh quét cả bảng ở mỗi lần xin mã; thống kê trang chủ có nhớ nhưng không gộp yêu cầu. Sửa (nhớ tạm có gộp, chỉ mục, dọn có giới hạn) rồi chạy lại **đúng kịch bản đó**: hết lỗi 5xx, độ trễ giờ cao điểm về dưới nửa giây.' },
    { k: 'bang', dau: ['Đọc', 'Vì sao'], dong: [
      ['**p95, p99** (95%, 99% số yêu cầu nhanh hơn mức này), không phải trung bình', 'trung bình giấu đuôi chậm: 19 yêu cầu 0,1 giây và một yêu cầu 30 giây có trung bình 1,6 giây, nhưng 95% người dùng vẫn nhanh'],
      ['theo **từng khung ngắn** (ví dụ 10 giây), không gộp cả ngày', 'cả ngày nhanh mà mười phút giờ cao điểm nghẽn hẳn thì vẫn có người không gửi được tin'],
      ['lỗi đường truyền và 5xx, tách khỏi 429', '429 là giới hạn cố ý ([[61]]); mã 0, 500, 503 mới là hệ thống hỏng'],
      ['số dòng quét mỗi câu truy vấn', 'câu chạy nhanh trên kho nhỏ, quét cả bảng thì chậm dần theo dữ liệu'],
      ['kiểm toàn vẹn sau ngày', 'nhanh mà mất tin hay trùng mã là hỏng nặng hơn chậm']
    ] },
    { k: 'meo', t: 'Đo, sửa đúng chỗ đo ra, rồi **chạy lại đúng kịch bản cũ** để so. Sửa theo cảm giác (“chắc chỗ này chậm”) thường tốn công ở chỗ không ai chờ.' }
  ],
  lam: [
    { k: 'thu', id: '87t', loai: 'js',
      de: 'Viết `taoNhoTam({ hanMs, toiDa = 100, bayGio = Date.now })` trả `{ lay, xoa }`.\n\n1. `hanMs` không phải số dương: ném lỗi.\n2. `lay(khoa, tinh)` (hàm `async`): còn bản nhớ của `khoa` với `bayGio() - luc < hanMs` thì trả nó.\n3. Đang có một lần tính cho `khoa`: trả **chính lời hứa đó**, không gọi `tinh` lần nữa.\n4. Không thì gọi `tinh()`. Xong: nhớ `{ luc: bayGio(), giaTri }`, đưa khoá xuống **cuối** thứ tự; quá `toiDa` khoá thì bỏ khoá **cũ nhất**. Lỗi: không nhớ gì, người đang chờ cùng nhận lỗi, lần sau tính lại.\n5. `xoa()` xoá mọi bản nhớ.\n\nCác hàm thử `thuGop`, `thuHan`, `thuLoi`, `thuKhoa`, `thuToiDa`, `thuDoiCho`, `thuXoa` có sẵn.',
      mau: CO_SAN_87T + '\n' + ma`
        function taoNhoTam({ hanMs, toiDa = 100, bayGio = Date.now }) {
          const daNho = new Map();
          async function lay(khoa, tinh) {
            const co = daNho.get(khoa);
            if (co && bayGio() - co.luc < hanMs) return co.giaTri;
            const giaTri = await tinh();
            daNho.set(khoa, { luc: bayGio(), giaTri });
            return giaTri;
          }
          return { lay, xoa() { daNho.clear(); } };
        }
      `,
      giai: CO_SAN_87T + '\n' + GIAI_87T,
      giai_thich: 'Bản mẫu nhớ được, nhưng khi bản nhớ hết hạn thì **mỗi** yêu cầu đến trong lúc đang tính đều tự tính lại: năm yêu cầu cùng lúc là năm câu đếm nặng. Đó đúng là cơn dồn đã làm MySQL bận hết. Nó cũng không có trần số khoá và nhận `hanMs` bằng 0. Bản giải cất lời hứa đang chạy vào `dangTinh` ngay khi bắt đầu, gỡ nó trong `finally`, và xoá rồi ghi lại để khoá vừa tính thành mới nhất.',
      goi_y: ['Hai `Map`: `daNho` (kết quả) và `dangTinh` (lời hứa đang chạy).', 'Bọc lần tính trong `(async () => { try { ... } finally { dangTinh.delete(khoa); } })()` rồi `dangTinh.set(khoa, lan)` ngay sau đó.', '`Map.set` lên khoá đã có **không** đổi vị trí của nó; muốn đưa xuống cuối thì `delete` trước.'],
      kiem: [
        { goi: 'thuGop', vao: [], ra: { dem: 1, kq: [1, 1, 1, 1, 1] }, bao: 'Năm yêu cầu cùng lúc: một lần tính.' },
        { goi: 'thuHan', vao: [], ra: [1, 1, 2, 2], bao: 'Hết hạn đúng lúc hiệu số bằng hanMs.' },
        { goi: 'thuLoi', vao: [], ra: { ba: ['lỗi: CSDL bận', 'lỗi: CSDL bận', 'lỗi: CSDL bận'], sau: 'ok2', dem: 2 }, bao: 'Lỗi không được nhớ.' },
        { goi: 'thuKhoa', vao: [], ra: { kq: ['a1', 'b2', 'a1'], dem: 2 } },
        { goi: 'thuToiDa', vao: [], ra: { a: 2, b: 2, c: 1 } },
        { goi: 'thuDoiCho', vao: [], ra: { a: 2, b: 1, c: 1 }, bao: 'Khoá vừa tính lại phải thành mới nhất.' },
        { goi: 'thuXoa', vao: [], ra: 2 },
        { nem: 'taoNhoTam', vao: [{ hanMs: 0 }] },
        { nem: 'taoNhoTam', vao: [{}] }
      ] },
    { k: 'thu', id: '87t2', loai: 'js',
      de: 'Viết `batGiuThuc({ env, fetchFn, henGio, ghiLog })`.\n\n1. `String(env.GIU_THUC || \'\').trim()` khác `\'1\'`: trả `null`, không ghi gì.\n2. Địa chỉ: `env.GIU_THUC_URL`, không có thì `env.RENDER_EXTERNAL_URL`; `trim`, phân tích bằng `new URL`. Lỗi, không phải `https:` hoặc không có tên máy: ghi `\'Giữ thức: thiếu địa chỉ https, máy chủ vẫn sẽ ngủ.\'` và trả `null`. Hợp lệ: `url = u.origin + \'/api/health\'`.\n3. Hàm `goi()` gọi `fetchFn(url, { signal: AbortSignal.timeout(20000), headers: { \'User-Agent\': \'giu-thuc\' } })`. Lỗi lần đầu (đang không lỗi): ghi `\'Giữ thức: chưa gọi được <url> (<thông điệp lỗi>).\'`. Được lại sau khi lỗi: ghi `\'Giữ thức: gọi lại được (<status>).\'`. Ngoài ra không ghi gì.\n4. `const h = henGio(goi, 600000)`, gọi `h?.unref?.()`, ghi `\'Giữ thức: bật, gọi <url> mỗi 10 phút.\'` rồi trả `h`.\n\nHàm thử `thu(env, ketQua)` có sẵn: `ketQua` là danh sách mã trả về (`200`…) hoặc `\'loi\'` cho từng lượt gọi.',
      mau: CO_SAN_87T2 + '\n' + ma`
        function batGiuThuc({ env, fetchFn, henGio, ghiLog }) {
          if (!env.GIU_THUC) return null;
          const url = env.RENDER_EXTERNAL_URL + '/api/health';
          async function goi() {
            try {
              const r = await fetchFn(url, {});
              ghiLog('Giữ thức: gọi lại được (' + r.status + ').');
            } catch (e) {
              ghiLog('Giữ thức: chưa gọi được ' + url + ' (' + e.message + ').');
            }
          }
          ghiLog('Giữ thức: bật, gọi ' + url + ' mỗi 10 phút.');
          return henGio(goi, 600000);
        }
      `,
      giai: CO_SAN_87T2 + '\n' + GIAI_87T2,
      giai_thich: 'Bản mẫu bật với **bất kỳ** giá trị nào của `GIU_THUC` (kể cả `\'0\'`, `\'true\'`), ghép chuỗi nên nhận cả `http`, cả đường dẫn và tài khoản trong địa chỉ; không có hạn chờ, không `unref`, và ghi nhật ký mỗi lượt gọi. Bản giải dùng bộ phân tích `URL` (chữ hoa được chuẩn hoá, `javascript:` bị loại), chỉ lấy `origin`, và chỉ ghi khi trạng thái đổi.',
      goi_y: ['`new URL(\'https://a:b@hop-thu.example.com/x?y=1\').origin` là `\'https://hop-thu.example.com\'`.', 'Giữ một biến `dangLoi` để biết trạng thái trước đó.', 'Ghi dòng “bật” **sau** khi gọi `henGio`.'],
      kiem: [
        { goi: 'thu', vao: [{}], ra: TAT },
        { goi: 'thu', vao: [{ GIU_THUC: 'true', RENDER_EXTERNAL_URL: 'https://hop-thu.example.com' }, [200]], ra: TAT, bao: 'Chỉ đúng chữ 1 mới bật.' },
        { goi: 'thu', vao: [{ GIU_THUC: '0', RENDER_EXTERNAL_URL: 'https://hop-thu.example.com' }, [200]], ra: TAT },
        { goi: 'thu', vao: [{ GIU_THUC: ' 1 ', RENDER_EXTERNAL_URL: 'https://hop-thu.example.com' }, [200]], ra: MO(URL_H, [200]) },
        { goi: 'thu', vao: [{ GIU_THUC: '1' }, [200]], ra: KHONG_URL },
        { goi: 'thu', vao: [{ GIU_THUC: '1', RENDER_EXTERNAL_URL: 'http://hop-thu.example.com' }, [200]], ra: KHONG_URL, bao: 'Không nhận http.' },
        { goi: 'thu', vao: [{ GIU_THUC: '1', RENDER_EXTERNAL_URL: 'javascript:alert(1)' }, [200]], ra: KHONG_URL },
        { goi: 'thu', vao: [{ GIU_THUC: '1', GIU_THUC_URL: 'https://', RENDER_EXTERNAL_URL: 'https://hop-thu.example.com' }, [200]], ra: KHONG_URL, bao: 'GIU_THUC_URL có khai thì dùng nó, kể cả khi hỏng.' },
        { goi: 'thu', vao: [{ GIU_THUC: '1', GIU_THUC_URL: 'https://giu.example.com', RENDER_EXTERNAL_URL: 'https://hop-thu.example.com' }, [200]], ra: MO('https://giu.example.com/api/health', [200]) },
        { goi: 'thu', vao: [{ GIU_THUC: '1', RENDER_EXTERNAL_URL: 'https://u:p@hop-thu.example.com/trang?x=1' }, [200]], ra: MO(URL_H, [200]), bao: 'Chỉ lấy phần gốc.' },
        { goi: 'thu', vao: [{ GIU_THUC: '1', RENDER_EXTERNAL_URL: 'HTTPS://Hop-Thu.Example.com/' }, []], ra: MO(URL_H, []) },
        { goi: 'thu', vao: [{ GIU_THUC: '1', RENDER_EXTERNAL_URL: 'https://hop-thu.example.com' }, [200, 'loi', 'loi', 200, 200]],
          ra: { bat: true, chuKy: 600000, unref: true, goiDen: [GOI(), GOI(), GOI(), GOI(), GOI()], log: [BAT(), `Giữ thức: chưa gọi được ${URL_H} (mất mạng).`, 'Giữ thức: gọi lại được (200).'] }, bao: 'Chỉ ghi khi trạng thái đổi.' }
      ] },
    { k: 'tu-luan', id: '87v', de: 'Trang danh sách hồ sơ của cán bộ chậm vào giờ cao điểm. Một đồng nghiệp đề nghị bọc truy vấn danh sách bằng `taoNhoTam({ hanMs: 60_000 })` với khoá là chuỗi bộ lọc (`?status=moi&page=1`). Bạn trả lời thế nào? Nêu cái hỏng, rồi đề xuất hướng làm nhanh trang đó mà không phá phân quyền. (6–10 dòng.)',
      goi_y: 'Không được: khoá chỉ có bộ lọc, không có người xem, nên kết quả tính cho lãnh đạo (thấy cả tin tố giác mật, tin ngoài thẩm quyền) sẽ được trả cho cán bộ thường gọi cùng bộ lọc trong 60 giây sau. Đó là phá lớp phạm vi hồ sơ, và chú thích của `nho-tam.js` đã cấm đúng việc này. Thêm người xem vào khoá thì vẫn sai theo kiểu khác: danh sách là dữ liệu làm việc, trễ 60 giây là cán bộ không thấy tin vừa giao, đổi trạng thái xong vẫn thấy trạng thái cũ; khoá theo từng người còn làm bộ nhớ phình. Hướng đúng: đo trước (truy vấn nào, quét bao nhiêu dòng); thêm chỉ mục cho các cột lọc và sắp xếp; phân trang có giới hạn; chỉ lấy các cột cần cho danh sách; rồi chạy lại đúng kịch bản tải để so. Bộ nhớ đệm dùng chung chỉ dành cho số liệu tổng hợp công khai.' }
  ],
  kiem: [
    { id: '87a', hoi: 'Bản nhớ số liệu trang chủ vừa hết hạn, và không có gộp yêu cầu. Chuyện gì xảy ra?', chon: ['Không sao, yêu cầu đầu tiên tính lại', 'Trang chủ báo lỗi 500', 'Mọi yêu cầu đến trong lúc đang tính đều tự tính lại: nhiều câu đếm nặng chồng nhau, kho bận hết', 'Trình duyệt tự nhớ thay'], dung: 2, giai: 'Đó là cơn dồn khi bộ nhớ đệm hết hạn (cache stampede). Gộp yêu cầu: chỉ một lần tính, ai đến sau chờ chung.' },
    { id: '87b', hoi: 'Vì sao bộ nhớ tạm **không** nhớ kết quả lỗi?', chon: ['Nhớ lỗi là phát một lỗi thoáng qua cho mọi người tới hết hạn; không nhớ thì yêu cầu sau tính lại', 'Vì lỗi không lưu vào Map được', 'Vì lỗi chiếm nhiều bộ nhớ', 'Để giấu lỗi khỏi nhật ký'], dung: 0, giai: 'Người đang chờ lần tính lỗi vẫn cùng nhận lỗi đó; chỉ là không ai nhận lại nó từ bản nhớ.' },
    { id: '87c', hoi: 'Vì sao `nho-tam.js` không được dùng cho thứ phân quyền theo người xem?', chon: ['Vì nó chậm', 'Vì nó chỉ nhớ số', 'Vì nó hết hạn quá nhanh', 'Một kết quả nhớ là dùng chung cho mọi người gọi: người này sẽ thấy dữ liệu tính cho phạm vi của người kia'], dung: 3, giai: 'Bộ nhớ đệm dùng chung chỉ dành cho số liệu tổng hợp công khai. Lớp phạm vi phải chạy ở mỗi yêu cầu.' },
    { id: '87d', hoi: 'Health luôn trả `ok: true`, kể cả khi kho dữ liệu đã chết. Hậu quả?', chon: ['Không có hậu quả gì', 'Công cụ theo dõi im lặng, và giao diện không đưa người dân sang trang dự phòng có số 113', 'Máy chủ tự khởi động lại', 'Kho tự sống lại'], dung: 1, giai: 'Một tín hiệu sức khoẻ nói dối còn tệ hơn không có: ai cũng tin nó.' },
    { id: '87e', hoi: 'Vì sao health chỉ hỏi kho vài giây một lần và gộp các lời gọi chồng nhau?', chon: ['Health là đường công khai; hỏi kho mỗi lần gọi là cho người ngoài dồn tải lên kho qua đó', 'Vì kho không trả lời nhanh được', 'Vì trình duyệt chỉ gọi vài giây một lần', 'Để tiết kiệm băng thông'], dung: 0, giai: 'Cộng thêm hạn chờ: kho treo không được làm treo health.' },
    { id: '87f', hoi: 'Kho dữ liệu chết. `/api/health` trả mã trạng thái gì?', chon: ['503, cho đúng nghĩa', '500 kèm lời lỗi của kho', 'Vẫn 200, kèm `db: false`: trả 5xx thì nền tảng khởi động lại máy chủ mãi mà không chữa được kho', '404'], dung: 2, giai: 'Mã 200 nói “tiến trình sống”; cờ `db` nói về kho. Lời lỗi của kho không bao giờ ra ngoài.' },
    { id: '87g', hoi: 'Vì sao giữ máy chủ thức phải **bật bằng tay**?', chon: ['Vì nó chậm', 'Giờ chạy miễn phí tính chung cả tài khoản; bật ngầm cho hai dịch vụ là hết giờ giữa tháng và mọi dịch vụ miễn phí bị dừng', 'Vì nó cần mật khẩu', 'Vì nó chỉ chạy được ban ngày'], dung: 1, giai: 'Một lựa chọn có cái giá ẩn thì để người vận hành quyết, kèm lời giải thích ở nhật ký khởi động.' },
    { id: '87h', hoi: 'Vì sao bản sao kiểm tải cho mỗi người ảo một địa chỉ `127.x.y.z` riêng và để Nginx ghi đè `X-Forwarded-For`?', chon: ['Cho chạy nhanh hơn', 'Vì Linux bắt buộc', 'Để tắt giới hạn tần suất', 'Để đo đúng các giới hạn theo IP mà không giả tiêu đề hay tắt giới hạn nào; chế độ cgnat còn lộ ra người dùng chung IP bị chặn nhầm'], dung: 3, giai: 'Bài đo mà tắt lớp bảo vệ thì đo một hệ thống khác với hệ thống thật.' }
  ],
  them: [
    { k: 'thu', id: '87u', loai: 'sql', cao: true,
      de: 'Bảng `goi(id, giay, duong, ma, ms)` ghi từng yêu cầu của một lần kiểm tải: `giay` là giây thứ mấy kể từ lúc bắt đầu, `ma` là mã trạng thái (`0` là đứt kết nối), `ms` là thời gian trả lời.\n\nChia theo **khung 10 giây** (`khung = giay / 10`, chia nguyên). Với mỗi khung tính:\n- `so_goi`: số yêu cầu;\n- `p95`: xếp `ms` tăng dần, lấy giá trị ở vị trí **k = làm tròn lên của 0,95 × so_goi** (vị trí đếm từ 1);\n- `so_loi`: số yêu cầu có `ma = 0` hoặc `ma >= 500` (429 **không** phải lỗi).\n\nChỉ in các khung có `p95 > 1000` **hoặc** `so_loi > 0`, theo `khung` tăng dần, đúng bốn cột `khung, so_goi, p95, so_loi`.\n\nGợi ý: làm tròn lên bằng số nguyên là `(95 * n + 99) / 100`.',
      nap: NAP_87U,
      mau: ma`
        SELECT giay / 10 AS khung,
               COUNT(*) AS so_goi,
               AVG(ms) AS p95,
               SUM(CASE WHEN ma >= 400 THEN 1 ELSE 0 END) AS so_loi
        FROM goi
        GROUP BY giay / 10
        HAVING AVG(ms) > 1000 OR so_loi > 0
        ORDER BY khung;
      `,
      giai: ma`
        WITH xep AS (
          SELECT giay / 10 AS khung, ms, ma,
                 ROW_NUMBER() OVER (PARTITION BY giay / 10 ORDER BY ms) AS hang,
                 COUNT(*) OVER (PARTITION BY giay / 10) AS n
          FROM goi
        ), tong AS (
          SELECT khung,
                 MAX(n) AS so_goi,
                 MAX(CASE WHEN hang = (95 * n + 99) / 100 THEN ms END) AS p95,
                 SUM(CASE WHEN ma = 0 OR ma >= 500 THEN 1 ELSE 0 END) AS so_loi
          FROM xep
          GROUP BY khung
        )
        SELECT khung, so_goi, p95, so_loi
        FROM tong
        WHERE p95 > 1000 OR so_loi > 0
        ORDER BY khung;
      `,
      giai_thich: 'Bản mẫu dùng **trung bình**: khung 1 có một yêu cầu 30 giây làm trung bình vượt 1 giây dù 95% người dùng nhanh, còn khung 2 có hai yêu cầu chậm bị trung bình giấu đi. Nó còn tính 429 là lỗi. Lời giải đánh số từng yêu cầu trong khung bằng `ROW_NUMBER() OVER (PARTITION BY …)`, lấy đúng vị trí p95. Để ý khung 3 (11 yêu cầu): 0,95 × 11 = 10,45; làm tròn lên là 11, còn `ROUND` hay chia nguyên đều ra 10 và bỏ sót khung đó.',
      goi_y: ['Hàm cửa sổ: `ROW_NUMBER() OVER (PARTITION BY giay / 10 ORDER BY ms)` và `COUNT(*) OVER (PARTITION BY giay / 10)`.', 'Trong SQLite, số nguyên chia số nguyên ra số nguyên: `95 * 11 / 100` là `10`. Cộng 99 trước khi chia để làm tròn lên.', 'Lấy giá trị ở đúng một hàng của nhóm: `MAX(CASE WHEN hang = k THEN ms END)`.'],
      kiem: [
        { cot: ['khung', 'so_goi', 'p95', 'so_loi'] },
        { ra: [[2, 20, 2500, 0], [3, 11, 1800, 0], [5, 12, 300, 2], [7, 1, 1500, 0]] }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'Wikipedia: Cache stampede (cơn dồn khi bộ nhớ đệm hết hạn)', url: 'https://en.wikipedia.org/wiki/Cache_stampede', loai: 'doc' },
      { ten: 'Wikipedia: Percentile (cách tính theo hạng gần nhất)', url: 'https://en.wikipedia.org/wiki/Percentile', loai: 'doc' },
      { ten: 'SQLite: Window Functions', url: 'https://www.sqlite.org/windowfunctions.html', loai: 'doc' },
      { ten: 'Render: gói miễn phí và chuyện máy ngủ', url: 'https://render.com/docs/free', loai: 'doc' },
      { ten: 'YouTube: cache stampede, thundering herd (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=cache+stampede+thundering+herd', loai: 'video' }
    ] }
  ]
};
