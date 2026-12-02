/**
 * BỘ SINH TẢI (kiem-tai/, P141) — giả lập một ngày dân số 80.000 người dùng web trên BẢN SAO chạy thật.
 *
 * ⛔ Chỉ chạy trên máy dựng bằng kiem-tai/dung-ban-sao.sh: chỉ nối tới 127.0.0.1 và tự dừng nếu thiếu
 * dấu /etc/hop-thu/.ban-sao-kiem-tai (không bao giờ dội tải vào máy thật).
 *
 * Mỗi người ảo đi đúng chuỗi lời gọi trình duyệt thật gửi (ghi lại bằng Playwright, P141):
 * tải trang (lần đầu: 33 tệp tĩnh ~2 MB; lần sau: 3 tệp), API trang chủ, rồi tuỳ người: đọc
 * tin/bản đồ, tra cứu + phòng trao đổi, hoặc mở form -> xác minh số (SMS giả) -> gửi.
 * Cán bộ làm việc song song (đăng nhập, xem danh sách, mở hồ sơ, xem danh tính, trả lời, đổi
 * trạng thái).
 *
 * KHÔNG giả header IP: mỗi người ảo nối từ một địa chỉ 127.x.y.z riêng (Linux cho mọi địa chỉ
 * 127/8), Nginx ghi đè X-Forwarded-For bằng địa chỉ đó — đúng như người thật sau Nginx.
 * Kiểu mạng "cgnat": người dùng 4G dùng chung một số ít IP (CGNAT).
 *
 * TUA NHANH: cả nhịp người tới lẫn thời gian nghĩ đều chia cho hệ số k = (giờ mô phỏng)/(phút
 * thật) — số người ĐỒNG THỜI giữ như thật, số yêu cầu/giây gấp k lần. Ngoại lệ có chủ đích:
 * máy chủ đòi form mở >= 15 giây THẬT mới gửi mã / gửi tin (chống máy tự động) — giữ nguyên.
 *
 *   node sinh-tai.mjs --ten ngay1 --dan-so 80000 --gio 0-24 --phut 30 --ip rieng
 *   node sinh-tai.mjs --ten cao-diem --dan-so 80000 --gio 20-20.5 --phut 30 --ip cgnat --can-bo-chung-ip
 */
import https from 'node:https';
import http from 'node:http';
import fs from 'node:fs';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { performance, monitorEventLoopDelay } from 'node:perf_hooks';

/* ---------------- tham số ---------------- */
const arg = (k, md) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? md : (process.argv[i + 1] ?? true); };
const co = (k) => process.argv.includes(`--${k}`);
const TEN = arg('ten', 'thu');
const DAN_SO = Number(arg('dan-so', 80000));
const [GIO_DAU, GIO_CUOI] = String(arg('gio', '0-24')).split('-').map(Number);
const PHUT_THAT = Number(arg('phut', 30));
const KIEU_IP = arg('ip', 'rieng');                  // rieng | cgnat
const SO_IP_4G = Number(arg('so-ip-4g', 64));        // cgnat: số IP công cộng nhà mạng cho cả phường
const TY_LE_4G = Number(arg('ty-le-4g', 0.6));
const CAN_BO_CHUNG_IP = co('can-bo-chung-ip');       // cả đồn ra Internet qua một IP
const SO_CAN_BO = Number(arg('so-can-bo', 15));
const GIOI_HAN_HOAT_DONG = Number(arg('toi-da-dong-thoi', 30000));
const TY_LE_TINH = Number(arg('ty-le-tinh', 1));   // tua nhanh: chỉ một phần khách lần đầu tải tệp tĩnh thật (Nginx đo riêng)
const KQ = process.env.KET_QUA || '/var/tmp/hop-thu-kiem-tai';
const RA = arg('ra', `${KQ}/tai`);
const KHO = `${KQ}/tai/kho-ma.json`;
if (!fs.existsSync('/etc/hop-thu/.ban-sao-kiem-tai')) { console.error('❌ Không phải bản sao kiểm tải (thiếu /etc/hop-thu/.ban-sao-kiem-tai). Dừng.'); process.exit(1); }
fs.mkdirSync(RA, { recursive: true });

const K = ((GIO_CUOI - GIO_DAU) * 60) / PHUT_THAT;  // hệ số tua nhanh
const CA = fs.readFileSync('/etc/hop-thu/ca-ban-sao.pem');
const WWW = 'www.chanh-hiep.test', API = 'api.chanh-hiep.test', CB = 'canbo-api.chanh-hiep.test';
const ORIGIN = `https://${WWW}`;
const UA = 'Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
/* Danh sách tệp một lượt vào trang lần đầu — trinh-duyet/do-tai-trang.cjs đo bằng trình duyệt thật */
const TEP_LAN_DAU = (() => { try { return fs.readFileSync(`${KQ}/tep-lan-dau.txt`, 'utf8').split('\n').filter(Boolean); } catch { return ['/']; } })();
/* Mật khẩu cán bộ thử: ngẫu nhiên, do dung-ban-sao.sh tạo, chỉ root đọc — không ghi trong mã nguồn */
const MAT_KHAU = (() => { try { return fs.readFileSync('/etc/hop-thu/ban-sao-mat-khau-can-bo', 'utf8').trim(); } catch { return ''; } })();
const CLOUD = (fs.readFileSync(new URL('../.env.production', import.meta.url), 'utf8').match(/^VITE_CLOUDINARY_CLOUD_NAME=(.*)$/m) || [])[1] || 'x';

/* Tỉ lệ hành vi (giả định, nêu trong báo cáo) */
const TL = {
  lanDau: 0.7,           // khách lần đầu (chưa có bộ nhớ đệm / service worker)
  traCuu: 0.15, moForm: 0.25,       // phần còn lại: chỉ đọc (tin tức, bản đồ, điểm đen...)
  boForm: 0.30,          // mở form rồi bỏ ngang
  anDanh: 0.25,          // trong người gửi: tố giác ẩn danh (còn lại: có tên, phải xác minh số)
  coAnh: 0.12,           // tin gửi kèm 1 ảnh (đã tải lên kho ảnh như trình duyệt làm)
  maThat: 0.75,          // tra cứu bằng mã có thật (còn lại gõ sai)
  vaoPhong: 0.4, nhanTin: 0.5, batDay: 0.1, troLy: 0.05,
};

/* Đường cong 24 giờ (tỉ trọng lượt vào theo giờ, giờ Việt Nam) */
const DUONG_CONG = [0.6, 0.35, 0.25, 0.2, 0.25, 0.6, 1.6, 3.0, 4.8, 6.2, 6.6, 6.0, 4.6, 4.4, 5.4, 5.8, 5.6, 5.0, 4.6, 6.0, 7.2, 7.4, 5.4, 2.6];

/* ---------------- tiện ích ---------------- */
const ngauNhien = (a, b) => a + Math.random() * (b - a);
const chon = (m) => m[Math.floor(Math.random() * m.length)];
const ngu = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms)));
const nghi = (giayThat) => ngu((giayThat * 1000) / K);   // thời gian nghĩ của người thật, đã tua
const bayGio = () => performance.now();

/* ---------------- đo ---------------- */
const do_ = new Map();     // khoá -> { n, ma: {}, tre: [] }
const loiMau = new Map();  // khoá|mã -> câu lỗi mẫu
const kichBan = {};        // tên -> { thu, dat, chiTiet: {} }
const dongThoiGian = [];   // theo từng 10 s thật
let dangHoatDong = 0, tongNguoi = 0, boDiVaQuaTai = 0, byteTinh = 0;
let demKhung = { yc: 0, loi: 0, tre: [] };
const kq = (ten, dat, lyDo) => {
  const k = (kichBan[ten] ||= { thu: 0, dat: 0, chiTiet: {} });
  k.thu += 1; if (dat) k.dat += 1; else k.chiTiet[lyDo] = (k.chiTiet[lyDo] || 0) + 1;
};
const chuanHoa = (p) => p.split('?')[0].replace(/\/[A-Z0-9]{6}(?=$|\/)/, '/:ma').replace(/\/\d+(?=$|\/)/g, '/:id')
  .replace(/\/assets\/.*$/, '/assets/*').replace(/\/media\/.*$/, '/media/*');
function ghiDo(host, m, duong, ma, ms, cauLoi) {
  const khoa = `${host === API ? 'api' : host === CB ? 'canbo' : 'www'} ${m} ${chuanHoa(duong)}`;
  const d = do_.get(khoa) || { n: 0, ma: {}, tre: [] };
  d.n += 1; d.ma[ma] = (d.ma[ma] || 0) + 1; d.tre.push(ms);
  do_.set(khoa, d);
  demKhung.yc += 1; demKhung.tre.push(ms);
  if (ma === 0 || ma >= 500) demKhung.loi += 1;
  if (cauLoi && (ma === 0 || ma >= 400)) { const kk = `${khoa}|${ma}`; if (!loiMau.has(kk)) loiMau.set(kk, String(cauLoi).slice(0, 220)); }
}

/* ---------------- HTTP ---------------- */
function taoKhach(ip) {
  return { ip, agent: new https.Agent({ keepAlive: true, maxSockets: 6, maxCachedSessions: 10, localAddress: ip, ca: CA, keepAliveMsecs: 5000 }), cookie: '' };
}
function goi(kh, host, m, duong, { than, headers = {}, thoiHan = 60_000, chiDem = false } = {}) {
  return new Promise((ok) => {
    const t0 = bayGio();
    const data = than === undefined ? null : JSON.stringify(than);
    const h = { Host: host, 'User-Agent': UA, Accept: chiDem ? '*/*' : 'application/json', 'Accept-Encoding': 'gzip',
      ...(host !== WWW ? { Origin: ORIGIN } : {}), ...(kh.cookie && host === CB ? { Cookie: kh.cookie } : {}),
      ...(data ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } : {}), ...headers };
    const req = https.request({ host: '127.0.0.1', port: 443, servername: host, method: m, path: duong, agent: kh.agent, headers: h }, (res) => {
      const c = []; let n = 0;
      res.on('data', (x) => { n += x.length; if (!chiDem) c.push(x); });
      res.on('end', () => {
        const ms = bayGio() - t0;
        if (chiDem) { byteTinh += n; ghiDo(host, m, duong, res.statusCode, ms); return ok({ st: res.statusCode }); }
        let buf = Buffer.concat(c);
        try { if (res.headers['content-encoding'] === 'gzip') buf = zlib.gunzipSync(buf); } catch { /* */ }
        let j = null; try { j = JSON.parse(buf.toString()); } catch { /* */ }
        const sc = res.headers['set-cookie']; if (sc) kh.cookie = sc.map((s) => s.split(';')[0]).join('; ');
        ghiDo(host, m, duong, res.statusCode, ms, j?.error || j?.code);
        ok({ st: res.statusCode, j, ms });
      });
      res.on('error', (e) => { ghiDo(host, m, duong, 0, bayGio() - t0, e.code); ok({ st: 0, loi: e.code }); });
    });
    req.setTimeout(thoiHan, () => req.destroy(Object.assign(new Error('timeout'), { code: 'HET_GIO' })));
    req.on('error', (e) => { ghiDo(host, m, duong, 0, bayGio() - t0, e.code || e.message); ok({ st: 0, loi: e.code || e.message }); });
    if (data) req.write(data);
    req.end();
  });
}
const get = (kh, host, d, o) => goi(kh, host, 'GET', d, o);
const post = (kh, host, d, than, o = {}) => goi(kh, host, 'POST', d, { ...o, than });

/* ---------------- IP ---------------- */
let soIp = 0;
/* Mỗi lần chạy bắt đầu ở một khoảng địa chỉ khác (DIEM_IP) để các ngày chạy liền nhau không dùng lại IP cũ */
const DIEM_IP = Number(arg('diem-ip', Math.floor(Math.random() * 40) * 254 * 256));
function ipRieng() {
  soIp += 1; const n = DIEM_IP + soIp;
  return `127.${10 + (Math.floor(n / (254 * 256)) % 200)}.${Math.floor(n / 254) % 256}.${(n % 254) + 1}`;
}
function ipNguoiDan() {
  if (KIEU_IP === 'cgnat' && Math.random() < TY_LE_4G) { const i = Math.floor(Math.random() * SO_IP_4G); return `127.250.${Math.floor(i / 250)}.${(i % 250) + 1}`; }
  return ipRieng();
}

/* ---------------- dữ liệu giả cho giống thật ---------------- */
const KP = ['Bình Đức', 'Bình Hiệp', 'Bình Hoà', 'Chánh Lộc', 'Chánh Thiện', 'Định Hoà', 'Hoà Long', 'Tương Bình Hiệp'];
const DUONG = ['Huỳnh Văn Lũy', 'Lê Hồng Phong', 'Nguyễn Chí Thanh', 'Phạm Ngọc Thạch', 'Huỳnh Thị Hiếu', 'Mỹ Phước Tân Vạn', 'Hồ Văn Cống', 'Trần Ngọc Lên', 'Đồng Cây Viết', 'Nguyễn Văn Thành'];
const MOC = ['chợ Định Hoà', 'trường tiểu học', 'nhà văn hoá khu phố', 'tiệm tạp hoá đầu hẻm', 'cây xăng', 'trạm y tế', 'chùa', 'quán cà phê góc ngã ba', 'bãi giữ xe', 'cầu Ông Cộ'];
const HO = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Võ', 'Đặng', 'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương', 'Lý'];
const DEM = ['Văn', 'Thị', 'Minh', 'Ngọc', 'Thanh', 'Hữu', 'Đức', 'Thu', 'Kim', 'Quốc', 'Hoài', 'Bảo'];
const TEN_ = ['An', 'Bình', 'Cường', 'Dũng', 'Hà', 'Hải', 'Hạnh', 'Hiếu', 'Hoa', 'Hùng', 'Hương', 'Khánh', 'Lan', 'Linh', 'Long', 'Mai', 'Nam', 'Nga', 'Phúc', 'Phương', 'Quang', 'Sơn', 'Tâm', 'Thảo', 'Thắng', 'Trang', 'Tuấn', 'Vy', 'Yến'];
const DAU_SO = ['032', '033', '034', '035', '036', '037', '038', '039', '070', '076', '077', '078', '079', '081', '082', '083', '084', '085', '086', '088', '089', '090', '091', '093', '094', '096', '097', '098'];
const soDt = () => `${chon(DAU_SO)}${String(Math.floor(Math.random() * 1e7)).padStart(7, '0')}`;
const hoTen = () => `${chon(HO)} ${chon(DEM)} ${chon(TEN_)}`;
const f = () => ({ so: 2 + Math.floor(Math.random() * 180), kp: chon(KP), duong: chon(DUONG), moc: chon(MOC), gio: 7 + Math.floor(Math.random() * 16),
  n: 2 + Math.floor(Math.random() * 9), bien: `61${chon(['B', 'C', 'F', 'G', 'H'])}${Math.floor(Math.random() * 9)}-${String(Math.floor(Math.random() * 1e5)).padStart(5, '0')}` });
const MAU = {
  phan_anh: [
    (x) => `Đèn đường ở hẻm ${x.so} khu phố ${x.kp} hỏng ${x.n} ngày nay, buổi tối đi lại rất tối, đã có người té xe.`,
    (x) => `Nhóm thanh niên tụ tập nẹt pô trên đường ${x.duong} khoảng ${x.gio} giờ, gây ồn ào cho bà con khu phố ${x.kp}.`,
    (x) => `Có người đổ xà bần ra lề đường ${x.duong} gần ${x.moc}, lấn hết lối đi bộ của học sinh.`,
    (x) => `Quán karaoke ở khu phố ${x.kp} mở nhạc lớn tới ${x.gio} giờ khuya suốt ${x.n} đêm liền, người già mất ngủ.`,
    (x) => `Xe tải đậu chiếm lòng đường ${x.duong} trước ${x.moc} cả buổi, giờ tan học kẹt xe kéo dài.`,
    (x) => `Cống thoát nước hẻm ${x.so} khu phố ${x.kp} nghẹt, mưa xuống ngập sâu, nước tràn vào ${x.n} nhà.`,
    (x) => `Chó thả rông không rọ mõm ở khu phố ${x.kp}, tuần này đã cắn ${x.n} người đi đường.`,
  ],
  de_xuat: [
    (x) => `Đề nghị lắp thêm camera ở ngã tư đường ${x.duong} vì gần đây hay mất trộm xe máy lúc ${x.gio} giờ đêm.`,
    (x) => `Xin hướng dẫn thủ tục đăng ký tạm trú cho ${x.n} người thuê trọ tại khu phố ${x.kp}, chủ trọ cần giấy tờ gì.`,
    (x) => `Đề nghị bố trí người phân luồng trước cổng ${x.moc} trên đường ${x.duong} giờ tan học buổi chiều.`,
  ],
  khieu_nai: [
    (x) => `Tôi nộp hồ sơ đăng ký thường trú ${x.n} tuần trước tại trụ sở mà chưa có phản hồi, đề nghị kiểm tra giúp.`,
  ],
  to_giac: [
    (x) => `Khoảng ${x.gio} giờ các tối gần đây có nhóm ${x.n} người tụ tập trong căn nhà cuối hẻm ${x.so} khu phố ${x.kp}, nghi đánh bạc ăn tiền, xe ra vào liên tục.`,
    (x) => `Một người đi xe máy biển số ${x.bien} thường lảng vảng quanh các dãy trọ khu phố ${x.kp}, nghi trộm cắp, đã có ${x.n} phòng bị mất đồ.`,
    (x) => `Có người gọi điện giả danh công an bắt chuyển tiền để xác minh tài khoản, ${x.n} hộ ở khu phố ${x.kp} đã nhận cuộc gọi này.`,
    (x) => `Căn nhà gần ${x.moc} trên đường ${x.duong} ban đêm thường có người lạ chở hàng ra vào lúc ${x.gio} giờ, nghi cất giấu hàng cấm.`,
    (x) => `Nhóm cho vay nặng lãi tới đe doạ một hộ ở hẻm ${x.so} khu phố ${x.kp}, ném chất bẩn vào nhà lúc ${x.gio} giờ sáng.`,
  ],
};
const THEM = [
  (x) => `Việc này lặp lại ${x.n} lần trong tháng.`, () => 'Mong cơ quan sớm xem xét xử lý.', () => 'Bà con trong xóm rất bức xúc.',
  () => 'Tôi có thể cung cấp thêm thông tin khi cán bộ cần.', (x) => `Lần gần nhất là khoảng ${x.gio} giờ hôm qua.`,
  (x) => `Gần nhà số ${x.so} có camera có thể đã ghi lại.`, () => 'Kính mong được giữ kín thông tin người báo.',
];
function noiDung(nhom) {
  const x = f();
  const cau = [chon(MAU[nhom])(x)];
  const soThem = 1 + Math.floor(Math.random() * 3);
  const tron = [...THEM].sort(() => Math.random() - 0.5);   // câu thêm KHÔNG lặp (người thật ít khi lặp nguyên câu)
  for (let i = 0; i < soThem; i += 1) cau.push(tron[i](f()));
  return cau.join(' ');
}

/* ---------------- kho mã đã cấp (tra cứu, phòng trao đổi) ---------------- */
let kho = []; try { kho = JSON.parse(fs.readFileSync(KHO, 'utf8')); } catch { /* */ }
const khoMoi = [];
const mauBiChan = [];
let wardIds = [];

/* ---------------- KỊCH BẢN NGƯỜI DÂN ---------------- */
async function taiTrang(kh, lanDau) {
  if (lanDau && Math.random() >= TY_LE_TINH) { await get(kh, WWW, '/', { chiDem: true }); return; }
  const ds = lanDau ? TEP_LAN_DAU : ['/', '/sw.js', '/theme-init.js'];
  /* trình duyệt tải song song ~6 luồng */
  for (let i = 0; i < ds.length; i += 6) await Promise.all(ds.slice(i, i + 6).map((p) => get(kh, WWW, p, { chiDem: true, thoiHan: 60_000 })));
}
async function apiTrangChu(kh) {
  const r = await Promise.all([get(kh, API, '/api/health'), get(kh, API, '/api/news'), get(kh, API, '/api/thong-ke'),
    get(kh, API, '/api/diem-den/du-bao-mua'), post(kh, API, '/api/thong-ke/ghi-nhan', { laKhachMoi: true })]);
  return r.every((x) => x.st === 200);
}

async function nguoiDan() {
  tongNguoi += 1; dangHoatDong += 1;
  const kh = taoKhach(ipNguoiDan());
  const lanDau = Math.random() < TL.lanDau;
  try {
    const t0 = bayGio();
    await taiTrang(kh, lanDau);
    const ok = await apiTrangChu(kh);
    kq('vao-trang-chu', ok && bayGio() - t0 < 10_000, ok ? 'cham_hon_10s' : 'api_loi');
    await nghi(ngauNhien(8, 40));
    const r = Math.random();
    if (r < TL.traCuu) await traCuu(kh);
    else if (r < TL.traCuu + TL.moForm) await guiYKien(kh);
    else await docTrang(kh);
    if (Math.random() < TL.troLy) await troLy(kh);
  } catch (e) { kq('loi-bo-sinh-tai', false, String(e.message).slice(0, 80)); } finally { kh.agent.destroy(); dangHoatDong -= 1; }
}

async function docTrang(kh) {
  const r = Math.random();
  if (r < 0.45) { const x = await get(kh, API, '/api/news'); kq('doc-tin-tuc', x.st === 200, `ma_${x.st}`); await post(kh, API, '/api/news/1/xem', {}); }
  else if (r < 0.7) { const x = await get(kh, API, '/api/ban-do'); kq('ban-do', x.st === 200, `ma_${x.st}`); }
  else if (r < 0.9) { const x = await Promise.all([get(kh, API, '/api/diem-den'), get(kh, API, '/api/diem-den/du-bao-mua')]); kq('diem-den', x.every((y) => y.st === 200), `ma_${x.map((y) => y.st).join('/')}`); }
  await post(kh, API, '/api/thong-ke/ghi-nhan', { laKhachMoi: false });
  await nghi(ngauNhien(20, 90));
}

async function troLy(kh) {
  const x = await post(kh, API, '/api/ai/chat', { message: chon(['Làm sao gửi tố giác ẩn danh?', 'Thủ tục tạm trú cần gì?', 'Tra cứu kết quả ở đâu?']), history: [] }, { thoiHan: 30_000 });
  kq('tro-ly-ai', x.st === 200, `ma_${x.st}`);
}

async function traCuu(kh) {
  await Promise.all([get(kh, API, '/api/health'), post(kh, API, '/api/thong-ke/ghi-nhan', { laKhachMoi: false })]);
  await nghi(ngauNhien(5, 20));
  const coMa = (kho.length || khoMoi.length) && Math.random() < TL.maThat;
  const muc = coMa ? chon(khoMoi.length && Math.random() < 0.6 ? khoMoi : (kho.length ? kho : khoMoi)) : null;
  const ma = muc ? muc.ma : Array.from({ length: 6 }, () => chon('ABCDEFGHJKLMNPQRSTUVWXYZ23456789'.split(''))).join('');
  const x = await get(kh, API, `/api/tracking/${ma}`);
  kq(coMa ? 'tra-cuu-ma-that' : 'tra-cuu-ma-sai', coMa ? x.st === 200 : x.st === 404, `ma_${x.st}`);
  if (!coMa || x.st !== 200 || Math.random() >= TL.vaoPhong) { await nghi(ngauNhien(10, 40)); return; }
  await nghi(ngauNhien(5, 15));
  const o = await post(kh, API, '/api/chat/open', { code: ma, pin: muc.pin });
  kq('vao-phong-trao-doi', o.st === 200 && o.j?.chatToken, `ma_${o.st}${o.j?.code ? `_${o.j.code}` : ''}`);
  if (o.st !== 200 || !o.j?.chatToken) return;
  const au = { headers: { Authorization: `Bearer ${o.j.chatToken}` } };
  await Promise.all([get(kh, API, '/api/chat/thong-bao', au), get(kh, API, '/api/chat/messages', au)]);
  if (Math.random() < TL.batDay) {
    const d = await post(kh, API, '/api/chat/thong-bao', { endpoint: `https://fcm.googleapis.com/fcm/send/${crypto.randomBytes(16).toString('hex')}:APA91b${crypto.randomBytes(40).toString('base64url')}` }, au);
    kq('bat-thong-bao-day', d.st === 200 || d.st === 201, `ma_${d.st}`);
  }
  if (Math.random() < TL.nhanTin) {
    await nghi(ngauNhien(10, 40));
    const g = await post(kh, API, '/api/chat/messages', { message: chon(['Cán bộ cho tôi hỏi hồ sơ tới đâu rồi ạ?', 'Tôi bổ sung: sự việc vẫn tiếp diễn tối qua.', 'Cảm ơn cán bộ đã phản hồi.']) }, au);
    kq('nhan-tin-trong-phong', g.st === 201, `ma_${g.st}`);
  }
  /* trang tự xem tin mỗi 15 giây khi đang mở */
  const soLan = Math.floor(ngauNhien(2, 12));
  for (let i = 0; i < soLan; i += 1) { await nghi(15); await get(kh, API, '/api/chat/messages', au); }
}

async function guiYKien(kh) {
  const maMay = crypto.randomUUID();
  const t0 = Date.now();
  const [, , pf] = await Promise.all([
    get(kh, API, `/api/khieu-nai/trang-thai?deviceId=${maMay}`), post(kh, API, '/api/submissions/kiem-tra-khoa', { deviceId: maMay }),
    get(kh, API, '/api/submissions/phieu-mo-form'), post(kh, API, '/api/thong-ke/ghi-nhan', { laKhachMoi: false }), get(kh, API, '/api/ai/status')]);
  const phieu = pf.j?.phieu;
  if (!phieu) { kq('mo-form', false, `phieu_${pf.st}`); return; }
  const lucNhanPhieu = Date.now();
  const anDanh = Math.random() < TL.anDanh;
  const nhom = anDanh ? 'to_giac' : chon(['phan_anh', 'phan_anh', 'phan_anh', 'de_xuat', 'to_giac', 'khieu_nai']);
  let nd = noiDung(nhom);
  await nghi(ngauNhien(40, 150));                     // gõ nội dung
  let pt = await post(kh, API, '/api/ai/analyze', { content: nd });
  kq('phan-loai-noi-dung', pt.st === 200, `ma_${pt.st}`);
  if (pt.j && pt.j.duRo === false) {                  // giao diện mời viết lại cho rõ -> người dân viết lại
    kq('bi-moi-viet-lai', false, 'chua_du_ro');
    mauBiChan.push({ loai: 'phan-loai-chua-du-ro', nd: nd.slice(0, 300), lyDo: pt.j.lyDo });
    nd = noiDung(nhom); await nghi(ngauNhien(20, 60));
    pt = await post(kh, API, '/api/ai/analyze', { content: nd });
  }
  await nghi(ngauNhien(5, 20));
  const cv = await post(kh, API, '/api/cong-vao/xac-minh', { captchaToken: `tok-${crypto.randomBytes(12).toString('hex')}` });
  kq('cong-khong-phai-nguoi-may', cv.st === 200 && cv.j?.ve, `ma_${cv.st}`);
  if (!cv.j?.ve) return;
  const ve = cv.j.ve;
  await Promise.all([get(kh, API, '/api/xac-minh-sdt/trang-thai'), get(kh, API, '/api/submissions/wards').then((w) => {
    if (!wardIds.length && Array.isArray(w.j)) wardIds = w.j.map((x) => x.id).filter(Boolean);
  })]);
  if (Math.random() < TL.boForm) { kq('bo-ngang-form', true); await nghi(ngauNhien(5, 30)); return; }
  await nghi(ngauNhien(15, 60));                      // điền thông tin liên hệ
  /* Máy chủ đòi phiếu form >= 15 giây THẬT (chống máy tự động) — không tua được */
  const conCho = 16_500 - (Date.now() - lucNhanPhieu); if (conCho > 0) await ngu(conCho);
  const so = soDt(); const ten = hoTen();
  let veSdt = null;
  if (!anDanh) {
    const gm = await post(kh, API, '/api/xac-minh-sdt/gui-ma', { soDienThoai: so, phieuMoForm: phieu, veVaoCua: ve, deviceId: maMay, kenh: 'speedsms' });
    kq('xin-ma-sms', gm.st === 200, `ma_${gm.st}${gm.j?.code ? `_${gm.j.code}` : ''}`);
    if (gm.st !== 200) {
      /* không xác minh được số -> tin có tên KHÔNG gửi được (bắt buộc). Tố giác thì có người chuyển sang ẩn danh */
      kq('gui-co-ten', false, `khong_xin_duoc_ma_${gm.st}${gm.j?.code ? `_${gm.j.code}` : ''}`);
      return;
    }
    await nghi(ngauNhien(10, 40));                    // chờ tin, gõ mã
    let maSms = null;
    for (let i = 0; i < 20 && !maSms; i += 1) {
      const r = await new Promise((ok) => http.get(`http://127.0.0.2:9999/ma?so=${so}`, (res) => { let b = ''; res.on('data', (d) => { b += d; }); res.on('end', () => { try { ok(JSON.parse(b)); } catch { ok({}); } }); }).on('error', () => ok({})));
      maSms = r.ma; if (!maSms) await ngu(250);
    }
    const xn = await post(kh, API, '/api/xac-minh-sdt/xac-nhan', { soDienThoai: so, ma: maSms, phien: gm.j.phien });
    kq('nhap-ma-sms', xn.st === 200 && xn.j?.veSdt, `ma_${xn.st}`);
    veSdt = xn.j?.veSdt; if (!veSdt) { kq('gui-co-ten', false, 'xac_nhan_hong'); return; }
  }
  const anh = Math.random() < TL.coAnh ? [{ url: `https://res.cloudinary.com/${CLOUD}/image/upload/v1/hop-thu-an-ninh-so/${crypto.randomBytes(8).toString('hex')}.jpg`, publicId: `hop-thu-an-ninh-so/${crypto.randomBytes(8).toString('hex')}` }] : [];
  const than = {
    content: nd, normalizedContent: nd, category: nhom, fullName: anDanh ? '' : ten, phone: anDanh ? '' : so, email: undefined,
    images: anh, taiLieu: [], viTri: null, wardId: wardIds.length && Math.random() < 0.8 ? chon(wardIds) : null,
    veVaoCua: ve, phieuMoForm: phieu, otpToken: '', ...(veSdt ? { veSdt } : {}), anonId: '', deviceId: maMay,
    isAnonymous: anDanh, maLanGui: crypto.randomUUID(),
  };
  const ten_kb = anDanh ? 'gui-an-danh' : 'gui-co-ten';
  let r = await post(kh, API, '/api/submissions', than, { thoiHan: 60_000 });
  if (r.st === 429 && r.j?.code === 'CAN_XAC_MINH_THEM') {
    kq('gap-xac-minh-them', true);
    await nghi(ngauNhien(5, 15));
    r = await post(kh, API, '/api/submissions', { ...than, xacMinhThem: `tok-${crypto.randomBytes(12).toString('hex')}` }, { thoiHan: 60_000 });
  }
  if (r.st === 0 || r.st >= 500) {                    // mất phản hồi: hàng chờ tự gửi lại cùng mã lần gửi
    await ngu(3000);
    r = await post(kh, API, '/api/submissions', than, { thoiHan: 60_000 });
    kq('gui-lai-sau-loi', r.st === 201 || r.st === 200, `ma_${r.st}`);
  }
  const daNhan = (r.st === 201 || r.st === 200) && r.j?.trackingCode;
  if (!daNhan && r.st >= 400 && r.st < 500 && mauBiChan.length < 400) mauBiChan.push({ loai: `gui_${r.st}_${r.j?.code || ''}`, nd: nd.slice(0, 300), loi: String(r.j?.error || '').slice(0, 160), anDanh, ip: kh.ip });
  kq(ten_kb, daNhan, `ma_${r.st}${r.j?.code ? `_${r.j.code}` : ''}`);
  if (daNhan) khoMoi.push({ ma: r.j.trackingCode, pin: r.j.chatPin, anDanh, luc: Date.now() });
  await nghi(ngauNhien(10, 30));
}

/* ---------------- KỊCH BẢN CÁN BỘ ---------------- */
const IP_DON = '127.200.0.1';
const DS_CAN_BO = [['ld.truong', true], ['ld.pho', true], ...Array.from({ length: 12 }, (_, i) => [`cb.thu${i + 1}`, false]), ['qt.admin', true]];
const demCanBo = { dangNhap: 0, dangNhapLoi: {}, lamMoi: 0, lamMoiLoi: {}, thaoTac: 0, xemDanhTinh: 0, traLoi: 0, doiTrangThai: 0, biDayRa: 0 };
async function dangNhapCanBo(kh, ten) {
  const cv = await post(kh, API, '/api/cong-vao/xac-minh', { captchaToken: `tok-${crypto.randomBytes(12).toString('hex')}` });
  const r = await post(kh, CB, '/api/auth/login', { username: ten, password: MAT_KHAU, veVaoCua: cv.j?.ve });
  demCanBo.dangNhap += 1;
  if (r.st !== 200 || !r.j?.accessToken) { demCanBo.dangNhapLoi[`ma_${r.st}`] = (demCanBo.dangNhapLoi[`ma_${r.st}`] || 0) + 1; kq('can-bo-dang-nhap', false, `ma_${r.st}`); return null; }
  kq('can-bo-dang-nhap', true);
  return r.j.accessToken;
}
async function canBo(ten, laLanhDao, gioVao, gioRa) {
  const kh = taoKhach(CAN_BO_CHUNG_IP ? IP_DON : ipRieng());
  let tok = null;
  const moTrang = async () => {          // F5 / mở tab mới: trang lấy lại phiên bằng cookie
    const r = await post(kh, CB, '/api/auth/refresh', {});
    demCanBo.lamMoi += 1;
    if (r.st === 200 && r.j?.accessToken) { tok = r.j.accessToken; return true; }
    demCanBo.lamMoiLoi[`ma_${r.st}`] = (demCanBo.lamMoiLoi[`ma_${r.st}`] || 0) + 1;
    return false;
  };
  try {
    await nghi(gioVao * 3600 - GIO_DAU * 3600);
    tok = await dangNhapCanBo(kh, ten);
    if (!tok) return;
    const au = () => ({ headers: { Authorization: `Bearer ${tok}` } });
    const hetGio = () => (performance.now() - batDau) / 1000 * K / 3600 + GIO_DAU >= gioRa;
    while (!hetGio() && !dungLai) {
      demCanBo.thaoTac += 1;
      if (Math.random() < 0.08) {                    // tải lại trang
        if (!(await moTrang())) {
          demCanBo.biDayRa += 1; kq('can-bo-giu-phien', false, 'lam_moi_bi_tu_choi');
          tok = await dangNhapCanBo(kh, ten); if (!tok) { await nghi(900); tok = await dangNhapCanBo(kh, ten); if (!tok) return; }
        } else kq('can-bo-giu-phien', true);
      }
      const ds = await get(kh, CB, `/api/admin/submissions?phan=${chon(['xu_ly', 'xu_ly', 'to_giac', 'sang_loc'])}&page=1&limit=20&sort=${chon(['mac_dinh', 'moi_nhat'])}`, au());
      kq('can-bo-xem-danh-sach', ds.st === 200, `ma_${ds.st}`);
      if (Math.random() < 0.15) await Promise.all([get(kh, CB, '/api/admin/dashboard/stats', au()), get(kh, CB, '/api/admin/dashboard/canh-bao-dot-bien', au())]);
      const muc = Array.isArray(ds.j?.data) ? chon(ds.j.data) : Array.isArray(ds.j?.items) ? chon(ds.j.items) : null;
      if (muc?.id) {
        await nghi(ngauNhien(3, 10));
        const [ct] = await Promise.all([get(kh, CB, `/api/admin/submissions/${muc.id}`, au()), get(kh, CB, `/api/admin/submissions/${muc.id}/trich-chu`, au()),
          get(kh, CB, `/api/admin/chat/${muc.id}/messages`, au())]);
        kq('can-bo-mo-ho-so', ct.st === 200, `ma_${ct.st}`);
        await nghi(ngauNhien(20, 90));
        if (laLanhDao && !muc.is_anonymous && Math.random() < 0.2) {
          const rv = await post(kh, CB, `/api/admin/submissions/${muc.id}/reveal`, {}, au());
          demCanBo.xemDanhTinh += rv.st === 200 ? 1 : 0; kq('lanh-dao-xem-danh-tinh', rv.st === 200, `ma_${rv.st}`);
        }
        if (Math.random() < 0.5) {
          const tl = await post(kh, CB, `/api/admin/chat/${muc.id}/messages`, { message: chon(['Cảm ơn bà con, đơn vị đã tiếp nhận và đang xác minh.', 'Bà con cho biết thêm thời gian cụ thể được không?', 'Tổ công tác sẽ xuống kiểm tra trong hôm nay.']) }, au());
          if (tl.st === 201) demCanBo.traLoi += 1; kq('can-bo-tra-loi', tl.st === 201 || tl.st === 403 || tl.st === 409, `ma_${tl.st}`);
        }
        if (Math.random() < 0.3) {
          const st = await goi(kh, CB, 'PATCH', `/api/admin/submissions/${muc.id}/status`, { ...au(), than: { status: chon(['processing', 'processing', 'resolved']), note: 'Đã xác minh, đang xử lý theo quy định.' } });
          if (st.st === 200) demCanBo.doiTrangThai += 1; kq('can-bo-doi-trang-thai', st.st === 200 || st.st === 403 || st.st === 409, `ma_${st.st}`);
        }
      }
      await nghi(ngauNhien(60, 240));
    }
  } finally { kh.agent.destroy(); }
}

/* ---------------- GIÁM SÁT MÁY ---------------- */
const giamSat = [];
let cpuTruoc = null;
function docCpu() { try { return fs.readFileSync('/proc/stat', 'utf8').split('\n').filter((l) => /^cpu\d/.test(l)).map((l) => l.trim().split(/\s+/).slice(1).map(Number)); } catch { return null; } }
function layMau() {
  return new Promise((ok) => {
    execFile('ps', ['-eo', 'pid,rss,pcpu,args', '--no-headers'], (e, out) => {
      const dong = (out || '').split('\n');
      const lay = (re) => dong.filter((l) => re.test(l)).map((l) => { const [pid, rss, cpu] = l.trim().split(/\s+/); return { pid: +pid, rssMb: Math.round(+rss / 1024), cpu: +cpu }; });
      const cpuNay = docCpu();
      let banDung = null;
      if (cpuNay && cpuTruoc) banDung = cpuNay.map((c, i) => { const t = c.reduce((a, b) => a + b, 0) - cpuTruoc[i].reduce((a, b) => a + b, 0); const ranh = (c[3] + c[4]) - (cpuTruoc[i][3] + cpuTruoc[i][4]); return t > 0 ? Math.round(100 * (1 - ranh / t)) : 0; });
      cpuTruoc = cpuNay;
      ok({ congKhai: lay(/may-chu-cong-khai/)[0], canBo: lay(/may-chu-can-bo/)[0], mysql: lay(/\/mysqld/)[0], nhanCpu: banDung });
    });
  });
}

/* ---------------- LỊCH NGƯỜI TỚI ---------------- */
function lichToi() {
  const gioNguyen = [];
  for (let h = Math.floor(GIO_DAU); h < Math.ceil(GIO_CUOI); h += 1) {
    const tu = Math.max(h, GIO_DAU), den = Math.min(h + 1, GIO_CUOI);
    gioNguyen.push({ h, tu, den, w: DUONG_CONG[h % 24] * (den - tu) });
  }
  const tongW = DUONG_CONG.reduce((a, b) => a + b, 0);
  const soNguoi = Math.round(DAN_SO * gioNguyen.reduce((a, g) => a + g.w, 0) / tongW);
  const ds = [];
  for (let i = 0; i < soNguoi; i += 1) {
    let x = Math.random() * gioNguyen.reduce((a, g) => a + g.w, 0); let g = gioNguyen[0];
    for (const gg of gioNguyen) { if (x < gg.w) { g = gg; break; } x -= gg.w; }
    ds.push(((g.tu + Math.random() * (g.den - g.tu)) - GIO_DAU) * 3600);   // giây mô phỏng tính từ đầu khung
  }
  return ds.sort((a, b) => a - b);
}

/* ---------------- CHẠY ---------------- */
let batDau = 0; let dungLai = false;
async function main() {
  const lich = lichToi();
  console.log(`[${TEN}] ${lich.length} người trong khung ${GIO_DAU}h–${GIO_CUOI}h, tua x${K.toFixed(1)} -> ${PHUT_THAT} phút thật; IP: ${KIEU_IP}${KIEU_IP === 'cgnat' ? ` (${Math.round(TY_LE_4G * 100)}% dùng 4G chung ${SO_IP_4G} IP)` : ''}; cán bộ ${CAN_BO_CHUNG_IP ? 'chung một IP' : 'mỗi người một IP'}`);
  const eld = monitorEventLoopDelay({ resolution: 20 }); eld.enable();
  batDau = performance.now();
  /* cán bộ: ca sáng 7h30–11h30, ca chiều 13h30–17h (cắt theo khung) */
  const caLam = [[7.5, 11.5], [13.5, 17]].map(([a, b]) => [Math.max(a, GIO_DAU), Math.min(b, GIO_CUOI)]).filter(([a, b]) => b > a);
  const viecCanBo = [];
  for (const [vao, ra] of caLam) for (const [ten, ld] of DS_CAN_BO.slice(0, SO_CAN_BO)) viecCanBo.push(canBo(ten, ld, vao + Math.random() * 0.4, ra));
  /* giám sát mỗi 10 s thật */
  await layMau();
  const hen = setInterval(async () => {
    const m = await layMau();
    const tre = demKhung.tre.sort((a, b) => a - b);
    const cpuBoSinh = process.cpuUsage();
    dongThoiGian.push({ giay: Math.round((performance.now() - batDau) / 1000), gioMoPhong: +(GIO_DAU + (performance.now() - batDau) / 1000 * K / 3600).toFixed(2),
      dangHoatDong, yc: demKhung.yc, ycGiay: +(demKhung.yc / 10).toFixed(1), loi: demKhung.loi, p50: Math.round(tre[Math.floor(tre.length * 0.5)] || 0), p95: Math.round(tre[Math.floor(tre.length * 0.95)] || 0),
      p99: Math.round(tre[Math.floor(tre.length * 0.99)] || 0), treVongLapBoSinh: Math.round(eld.max / 1e6), ...m, cpuBoSinh: Math.round((cpuBoSinh.user + cpuBoSinh.system) / 1000) });
    eld.reset(); demKhung = { yc: 0, loi: 0, tre: [] };
    if (dongThoiGian.length % 6 === 0) ghiBaoCao((performance.now() - batDau) / 1000, lich.length, true);   // lưu giữa chừng mỗi phút
    const d = dongThoiGian[dongThoiGian.length - 1];
    process.stdout.write(`  ${String(d.giay).padStart(5)}s ~${String(d.gioMoPhong).padStart(5)}h đồng thời=${String(d.dangHoatDong).padStart(5)} ${String(d.ycGiay).padStart(6)} yc/s lỗi=${d.loi} p50=${d.p50} p95=${d.p95} p99=${d.p99}ms | CPU nhân ${d.nhanCpu?.join('/')}% | RAM công khai ${d.congKhai?.rssMb}MB cán bộ ${d.canBo?.rssMb}MB\n`);
  }, 10_000);
  const viecDan = [];
  for (const t of lich) {
    const hen_ = batDau + (t * 1000) / K;
    const cho = hen_ - performance.now();
    if (cho > 0) await ngu(cho);
    if (dangHoatDong >= GIOI_HAN_HOAT_DONG) { boDiVaQuaTai += 1; continue; }
    viecDan.push(nguoiDan());
    if (viecDan.length > 5000) { /* giải phóng mảng promise đã xong */ const xong = viecDan.splice(0, viecDan.length - 2000); Promise.allSettled(xong); }
  }
  console.log(`[${TEN}] đã phát hết người tới, chờ các phiên đang dở...`);
  await Promise.allSettled(viecDan);
  dungLai = true;
  await Promise.race([Promise.allSettled(viecCanBo), ngu(120_000)]);
  clearInterval(hen);
  const thoiGian = (performance.now() - batDau) / 1000;
  ghiBaoCao(thoiGian, lich.length);
}

function phanVi(m, p) { if (!m.length) return 0; const s = Float64Array.from(m).sort(); return Math.round(s[Math.min(s.length - 1, Math.floor(s.length * p))]); }
function ghiBaoCao(thoiGian, soNguoi, giuaChung = false) {
  const bang = [...do_.entries()].map(([k, d]) => ({ khoa: k, n: d.n, ma: d.ma, p50: phanVi(d.tre, 0.5), p95: phanVi(d.tre, 0.95), p99: phanVi(d.tre, 0.99), max: phanVi(d.tre, 1) }))
    .sort((a, b) => b.n - a.n);
  const tongYc = bang.reduce((a, b) => a + b.n, 0);
  const bc = { ten: TEN, thamSo: { TY_LE_TINH, DAN_SO, GIO_DAU, GIO_CUOI, PHUT_THAT, K, KIEU_IP, SO_IP_4G, TY_LE_4G, CAN_BO_CHUNG_IP, SO_CAN_BO, TL },
    soNguoiLich: soNguoi, soNguoiChay: tongNguoi, boDiVaQuaTai, thoiGianGiay: Math.round(thoiGian), tongYeuCau: tongYc, ycGiayTB: +(tongYc / thoiGian).toFixed(1),
    byteTinhMB: Math.round(byteTinh / 1048576), kichBan, canBo: demCanBo, theoDuong: bang, loiMau: Object.fromEntries(loiMau), dongThoiGian, soMaMoi: khoMoi.length, mauBiChan };
  bc.giuaChung = giuaChung;
  fs.writeFileSync(`${RA}/${TEN}.json`, JSON.stringify(bc, null, 1));
  fs.writeFileSync(KHO, JSON.stringify([...kho, ...khoMoi].slice(-50000)));
  if (giuaChung) return;
  console.log(`\n===== ${TEN}: ${tongNguoi} người, ${tongYc} yêu cầu trong ${Math.round(thoiGian)} s (${bc.ycGiayTB} yc/s TB), tĩnh ${bc.byteTinhMB} MB, bỏ đi vì quá tải ${boDiVaQuaTai}`);
  console.log('KỊCH BẢN (đạt/thử — lý do hỏng):');
  for (const [t, k] of Object.entries(kichBan).sort()) console.log(`  ${t.padEnd(28)} ${String(k.dat).padStart(6)}/${String(k.thu).padEnd(6)} ${(100 * k.dat / k.thu).toFixed(2).padStart(6)}%  ${Object.entries(k.chiTiet).map(([a, b]) => `${a}:${b}`).join(' ')}`);
  console.log('LỜI GỌI NHIỀU NHẤT:');
  for (const b of bang.slice(0, 28)) console.log(`  ${b.khoa.padEnd(52)} n=${String(b.n).padStart(7)} p50=${b.p50} p95=${b.p95} p99=${b.p99} max=${b.max}  ${JSON.stringify(b.ma)}`);
  console.log('CÁN BỘ:', JSON.stringify(demCanBo));
  if (loiMau.size) { console.log('CÂU LỖI MẪU:'); for (const [k, v] of loiMau) console.log(`  ${k} -> ${v}`); }
}

main().catch((e) => { console.error(e); process.exit(2); });
