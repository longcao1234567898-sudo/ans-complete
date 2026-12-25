/**
 * BUG-066 — MÁY CHỦ KHÔNG TỚI ĐƯỢC CLOUDFLARE: NGƯỜI DÂN VẪN GỬI ĐƯỢC Ý KIẾN (hướng H1)
 * ============================================================================
 *
 * Chỉ khi CHÍNH MÁY CHỦ dò thấy Cloudflare không trả lời (turnstile.js, cloudflareKhongTraLoi —
 * phép dò của BUG-063), cổng vào cấp THỬ THÁCH PROOF-OF-WORK do máy chủ tự cấp, tự ký, tự kiểm.
 * Giải xong -> VÉ DỰ PHÒNG: sống ngắn, hạn mức chặt, mang dấu "dự phòng" tới tận đơn.
 *
 *   Nhóm A — phải hết hỏng: A1 hết giờ · A2 từ chối kết nối / không phân giải tên ·
 *            A3 HTTP 5xx / thân không phải JSON · A4 giao diện có đường xin thử thách khi ô
 *            Turnstile không tải được · A5 xác minh thêm (CAN_XAC_MINH_THEM) trong lúc sự cố ·
 *            A6 giải trong Web Worker, có chỉ báo tiến độ.
 *   Nhóm B — KHÔNG được mở ra: B1 Cloudflare trả lời success:false · B2 client không tự bật ·
 *            B3 một lần / không tính trước / không giả / atomic · B4 hạn mức chặt hơn, atomic,
 *            vé ngắn hơn, dấu tới đơn · B5 không thêm dấu vết danh tính · B6 thiếu khoá ·
 *            B7 vé dự phòng KHÔNG đăng nhập cán bộ · B8 tự host · B9 ba điểm khởi động ·
 *            B10 không cần cột mới, không âm thầm bỏ dấu.
 *
 * CSDL: khung SQLite thật (tests/khung-sqlite.js) — câu SQL của route chạy nguyên văn, kể cả bộ
 * đếm atomic. Cloudflare: fetch giả, chỉ thay đúng địa chỉ challenges.cloudflare.com.
 * Độ khó: các test luồng hạ xuống DO_KHO_THU để chạy nhanh; một test riêng giải ở độ khó thật.
 */
import { describe, test, before, after, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFile } from 'node:fs/promises';
import express from 'express';
import cookieParser from 'cookie-parser';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { datBienMoiTruongHopLe } from './helpers-test.js';
import { BO_QUA, dungCsdl, donCoTen } from './khung-sqlite.js';

datBienMoiTruongHopLe();

const KHOA_TS = 'khoa-turnstile-thu-bug-066';
const DO_KHO_THU = 8;
const MAT_KHAU = 'mat-khau-dung-cua-can-bo-bon';

const { pool } = await import('../src/db.js');
const { default: congVaoRouter } = await import('../src/routes/cong-vao.js');
const { default: submissionsRouter } = await import('../src/routes/submissions.js');
const { default: authRouter } = await import('../src/routes/auth.js');
const { quaCongVao, capVe } = await import('../src/lib/cong-vao.js');
const { kiemKhoaTurnstileKhiKhoiDong } = await import('../src/lib/turnstile.js');
/* Chưa có bản vá thì mô-đun chưa tồn tại: test vẫn chạy và ĐỎ, không vỡ cả tệp */
const duPhong = await import('../src/lib/cong-du-phong.js').catch(() => null);
const xmSdt = await import('../src/routes/xac-minh-sdt.js');
const { dangKyKenh } = await import('../src/lib/kenh-gui-ma.js');
const maZalo = new Map();
dangKyKenh('zalo', { guiMa: async ({ soDienThoai, ma }) => (maZalo.set(soDienThoai, ma), { ok: true }) });

/* ---------------- Cloudflare giả ---------------- */
const fetchThat = globalThis.fetch;
let cheDoCf = 'that';
const loiMang = (ma) => Object.assign(new TypeError('fetch failed'), { cause: Object.assign(new Error(ma), { code: ma }) });
const SU_CO = {
  'A1 het-gio (goi tin bi nuot)': () => { throw new DOMException('The operation was aborted due to timeout', 'TimeoutError'); },
  'A2 ECONNREFUSED': () => { throw loiMang('ECONNREFUSED'); },
  'A2 ENOTFOUND': () => { throw loiMang('ENOTFOUND'); },
  'A2 EAI_AGAIN': () => { throw loiMang('EAI_AGAIN'); },
  'A3 HTTP 502 trang HTML': () => new Response('<html>502 Bad Gateway</html>', { status: 502, headers: { 'Content-Type': 'text/html' } }),
  'A3 HTTP 503 kem JSON': () => Response.json({ success: false, 'error-codes': ['internal-error'] }, { status: 503 }),
  'A3 HTTP 200 than khong phai JSON': () => new Response('<html>dang bao tri</html>', { status: 200, headers: { 'Content-Type': 'text/html' } }),
};
function traLoiCf(opts) {
  const token = new URLSearchParams(String(opts?.body ?? '')).get('response') ?? '';
  if (cheDoCf === 'that') return Response.json({ success: token === 'that' });
  if (cheDoCf === 'tra-4xx-html') return new Response('<html>429</html>', { status: 429, headers: { 'Content-Type': 'text/html' } });
  return SU_CO[cheDoCf]();
}
before(() => {
  globalThis.fetch = async (url, opts) => {
    if (String(url).includes('challenges.cloudflare.com')) return traLoiCf(opts);
    return fetchThat(url, opts);
  };
});
after(() => { globalThis.fetch = fetchThat; });

/* ---------------- CSDL + môi trường ---------------- */
let ctl;
let queryGoc;
before(() => {
  if (BO_QUA) return;
  queryGoc = pool.query;
  ctl = dungCsdl(pool, { themCau: [
    'ALTER TABLE staff ADD COLUMN password_hash TEXT',
    'ALTER TABLE staff ADD COLUMN failed_attempts INT DEFAULT 0',
    'ALTER TABLE staff ADD COLUMN locked_until TEXT',
    'ALTER TABLE staff ADD COLUMN last_login TEXT',
    'CREATE TABLE IF NOT EXISTS refresh_tokens (id INTEGER PRIMARY KEY, staff_id INT, token_hash TEXT, expires_at TEXT, revoked INT DEFAULT 0, ho_token TEXT, xoay_luc TEXT, ho_da_thu_hoi INT NOT NULL DEFAULT 0)',
  ] });
});
after(() => { if (queryGoc) pool.query = queryGoc; });

const ENV = ['TURNSTILE_SECRET_KEY', 'NODE_ENV', 'ADMIN_ALLOWED_IPS', 'HOST', 'KENH_XAC_MINH_SDT', 'XAC_MINH_SDT_BAT_BUOC'];
let envCu;
beforeEach(() => {
  envCu = Object.fromEntries(ENV.map((k) => [k, process.env[k]]));
  process.env.TURNSTILE_SECRET_KEY = KHOA_TS;
  process.env.NODE_ENV = 'test';
  delete process.env.ADMIN_ALLOWED_IPS;
  cheDoCf = 'that';
  duPhong?.datLaiDoDuong?.();
  duPhong?.datDoKhoChoTest?.(DO_KHO_THU);
  if (!ctl) return;
  for (const b of ['submissions', 'dem_gioi_han', 'staff', 'refresh_tokens', 'khoa_gui_tam', 'ma_xac_minh_sdt']) ctl.db.prepare(`DELETE FROM ${b}`).run();
  ctl.db.prepare(`INSERT INTO staff (id, username, full_name, role, password_hash, failed_attempts)
    VALUES (4, 'cb4', 'Cán bộ Bốn', 'handler', ?, 0)`).run(bcrypt.hashSync(MAT_KHAU, 4));
});
afterEach(() => {
  for (const [k, v] of Object.entries(envCu)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
});

/* Mỗi lượt một IP riêng — express-rate-limit (bộ nhớ trong tiến trình) là lớp KHÁC */
let soIp = 0;
const ipMoi = () => { soIp++; return `198.51.${Math.floor(soIp / 250)}.${(soIp % 250) + 1}`; };

/** Gọi một router qua HTTP thật, trust proxy 1 như bản chạy thật; IP qua X-Forwarded-For */
async function goi(duongGoc, router, duong, body, { ip = ipMoi(), headers = {} } = {}) {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));
  app.use(cookieParser());
  app.use(duongGoc, router);
  const sv = await new Promise((ok) => { const s = app.listen(0, '127.0.0.1', () => ok(s)); });
  try {
    const r = await fetch(`http://127.0.0.1:${sv.address().port}${duongGoc}${duong}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip, ...headers },
      body: JSON.stringify(body ?? {}),
    });
    const text = await r.text();
    let json = {};
    try { json = JSON.parse(text); } catch { /* để trống */ }
    return { status: r.status, body: json, text };
  } finally { sv.close(); }
}
const xinThuThach = (body = {}, o) => goi('/api/cong-vao', congVaoRouter, '/thu-thach', body, o);
const nopLoiGiai = (body, o) => goi('/api/cong-vao', congVaoRouter, '/xac-minh-du-phong', body, o);
const xacMinhThuong = (body, o) => goi('/api/cong-vao', congVaoRouter, '/xac-minh', body, o);
const guiTin = (body, o) => goi('/api/submissions', submissionsRouter, '/', body, o);
const dangNhap = (body, o) => goi('/api/auth', authRouter, '/login', { username: 'cb4', ...body }, o);

/* ---------------- Giải thử thách như trình duyệt ---------------- */
function soBitKhongDau(buf) {
  let n = 0;
  for (const b of buf) {
    if (b === 0) { n += 8; continue; }
    n += Math.clz32(b) - 24;
    break;
  }
  return n;
}
const bam = (thuThach, loiGiai) => crypto.createHash('sha256').update(`${thuThach}:${loiGiai}`).digest();
function giai(thuThach, doKho) {
  for (let n = 0; ; n++) if (soBitKhongDau(bam(thuThach, n)) >= doKho) return String(n);
}
/** Một lời giải ĐÚNG độ khó `thap` nhưng KHÔNG đạt `cao` */
function giaiVuaDu(thuThach, thap, cao) {
  for (let n = 0; ; n++) {
    const b = soBitKhongDau(bam(thuThach, n));
    if (b >= thap && b < cao) return String(n);
  }
}
function loiGiaiSai(thuThach, doKho) {
  for (let n = 0; ; n++) if (soBitKhongDau(bam(thuThach, n)) < doKho) return String(n);
}

async function layThuThach(o) {
  const r = await xinThuThach({}, o);
  assert.equal(r.status, 200, `máy chủ không cấp thử thách dự phòng: ${r.text}`);
  assert.equal(typeof r.body.thuThach, 'string');
  return r.body;
}
async function layVeDuPhong(o) {
  const tt = await layThuThach(o);
  const r = await nopLoiGiai({ thuThach: tt.thuThach, loiGiai: giai(tt.thuThach, tt.doKho) }, o);
  assert.equal(r.status, 200, `giải đúng mà không được vé: ${r.text}`);
  assert.equal(typeof r.body.ve, 'string');
  return r.body;
}
const maXacMinhThemDuPhong = (tt) => `du-phong:${giai(tt.thuThach, tt.doKho)}:${tt.thuThach}`;

const TIN_AN_DANH = {
  isAnonymous: true, category: 'to_giac',
  content: 'Tối thứ bảy tuần trước khoảng 22 giờ tại bến sông khu phố 2 có nhóm người hút cát trái phép bằng hai tàu sắt lớn.',
};
/* Ngưỡng mềm theo mạng (P88): đặt sẵn 5 tin cùng mạng trong giờ — khoá đếm là bản băm của mạng */
const { hashIdentifier } = await import('../src/lib/crypto.js');
function datTinCungMang(ip, n = 5) {
  const bamMang = hashIdentifier(ip).slice(0, 32);
  for (let i = 0; i < n; i++) {
    ctl.db.prepare(`INSERT INTO submissions (tracking_code, original_content, category_id, status, ip_address, content_hash)
      VALUES (?, 'tin cu', 3, 'received', ?, ?)`).run(`CU${soIp}${i}`, bamMang, `bam-cu-${soIp}-${i}`);
  }
}
const donMoi = () => ctl.db.prepare('SELECT * FROM submissions ORDER BY id DESC LIMIT 1').get();

test('BUG-066: có mô-đun thử thách dự phòng (lib/cong-du-phong.js)', () => {
  assert.ok(duPhong, 'thiếu server/src/lib/cong-du-phong.js');
});

/* ============================================================================
   NHÓM A — PHẢI HẾT HỎNG
   ============================================================================ */
describe('BUG-066 nhóm A1–A3: máy chủ không tới được Cloudflare, người dân vẫn lấy được vé và gửi được tin', { skip: BO_QUA }, () => {
  for (const suCo of Object.keys(SU_CO)) {
    test(`${suCo} — đường thường vẫn 400 như BUG-002, đường dự phòng cấp vé; gửi được tin CÓ TÊN và ẨN DANH`, async () => {
      cheDoCf = suCo;
      const thuong = await xacMinhThuong({ captchaToken: 'that' });
      assert.equal(thuong.status, 400, 'đường thường không được đổi (BUG-002)');

      const ve = await layVeDuPhong();
      const coTen = await guiTin(donCoTen(0, { veVaoCua: ve.ve }));
      assert.equal(coTen.status, 201, `tin có tên không gửi được: ${coTen.text.slice(0, 300)}`);

      const anDanh = await guiTin({ ...TIN_AN_DANH, veVaoCua: ve.ve });
      assert.equal(anDanh.status, 201, `tố giác ẩn danh không gửi được: ${anDanh.text.slice(0, 300)}`);
    });
  }
});

describe('BUG-066 A1 (tin có tên khi BẮT BUỘC xác minh số): gửi mã xác minh số bằng vé dự phòng', { skip: BO_QUA }, () => {
  const xm = xmSdt;
  test('sự cố: vé dự phòng -> gửi mã -> xác nhận -> gửi tin có tên 201; bước gửi mã tính vào hạn mức dự phòng', async () => {
    cheDoCf = 'A1 het-gio (goi tin bi nuot)';
    process.env.KENH_XAC_MINH_SDT = 'zalo';
    process.env.XAC_MINH_SDT_BAT_BUOC = '1';
    try {
      const ip = ipMoi();
      const ve = await layVeDuPhong({ ip });
      const don = donCoTen(6, { veVaoCua: ve.ve });
      const phieu = jwt.sign({ purpose: 'mo_form', iat: Math.floor(Date.now() / 1000) - 60 }, process.env.JWT_SECRET, { expiresIn: '2h', jwtid: crypto.randomUUID() });
      const g = await goi('/api/xac-minh-sdt', xm.default, '/gui-ma',
        { soDienThoai: don.phone, phieuMoForm: phieu, veVaoCua: ve.ve, deviceId: crypto.randomUUID(),
          /* Zalo hiện tên đơn vị: từ BUG-064 máy chủ đòi lời đồng ý của người dân (nút có cảnh báo) */
          xacNhanHienTen: true }, { ip });
      assert.equal(g.status, 200, `gửi mã bằng vé dự phòng bị chặn: ${g.text}`);
      const x = await goi('/api/xac-minh-sdt', xm.default, '/xac-nhan', { soDienThoai: don.phone, ma: maZalo.get(don.phone), phien: g.body.phien }, { ip });
      assert.equal(x.status, 200, x.text);
      const r = await guiTin({ ...don, veSdt: x.body.veSdt }, { ip });
      assert.equal(r.status, 201, r.text.slice(0, 300));
      assert.equal(donMoi().is_flagged, 1);
      const dem = ctl.db.prepare("SELECT so FROM dem_gioi_han WHERE khoa LIKE 'du-phong-luot-ve:%'").get();
      assert.equal(dem?.so, 2, 'gửi mã và gửi tin đều phải tính vào lượt của vé dự phòng');
    } finally {
      delete process.env.KENH_XAC_MINH_SDT;
      delete process.env.XAC_MINH_SDT_BAT_BUOC;
    }
  });

  test('routes/xac-minh-sdt.js bật vé dự phòng và đếm vào hạn mức dự phòng', async () => {
    const nguon = await readFile(new URL('../src/routes/xac-minh-sdt.js', import.meta.url), 'utf8');
    assert.match(nguon, /choPhepDuPhong: true/);
    assert.match(nguon, /giuLuotDuPhong/);
  });
});

describe('BUG-066 A5: ngưỡng mềm theo mạng (CAN_XAC_MINH_THEM) trong lúc sự cố có đường xác minh thêm', { skip: BO_QUA }, () => {
  test('vé dự phòng: tin thứ hai cùng mạng -> CAN_XAC_MINH_THEM; kèm lời giải thử thách mới -> 201, mang dấu dự phòng', async () => {
    cheDoCf = 'A1 het-gio (goi tin bi nuot)';
    const ip = ipMoi();
    const ve = await layVeDuPhong({ ip });
    datTinCungMang(ip);
    const canThem = await guiTin(donCoTen(1, { veVaoCua: ve.ve }), { ip });
    assert.equal(canThem.status, 429);
    assert.equal(canThem.body.code, 'CAN_XAC_MINH_THEM');
    const tt = await layThuThach({ ip });
    const r = await guiTin(donCoTen(1, { veVaoCua: ve.ve, xacMinhThem: maXacMinhThemDuPhong(tt) }), { ip });
    assert.equal(r.status, 201, r.text.slice(0, 300));
    assert.equal(donMoi().is_flagged, 1);
  });

  test('vé THƯỜNG lấy trước sự cố: xác minh thêm bằng thử thách dự phòng -> 201, đơn mang dấu dự phòng', async () => {
    const ip = ipMoi();
    const veThuong = capVe();
    datTinCungMang(ip);
    const r0 = await guiTin(donCoTen(2, { veVaoCua: veThuong }), { ip });
    assert.equal(r0.body.code, 'CAN_XAC_MINH_THEM');
    cheDoCf = 'A2 ECONNREFUSED';
    const tt = await layThuThach({ ip });
    const r = await guiTin(donCoTen(3, { veVaoCua: veThuong, xacMinhThem: maXacMinhThemDuPhong(tt) }), { ip });
    assert.equal(r.status, 201, r.text.slice(0, 300));
    const don = donMoi();
    assert.equal(don.is_flagged, 1);
    assert.match(don.flag_reason, /dự phòng/i);
  });
});

describe('BUG-066 A4, A6: giao diện có đường xin thử thách dự phòng, giải trong Web Worker có tiến độ', () => {
  const doc = (p) => readFile(new URL(`../../${p}`, import.meta.url), 'utf8');

  test('A4: ô Turnstile báo được lỗi tải ra ngoài (onLoi), ô người dân và ô xác minh thêm có đường dự phòng', async () => {
    const turnstile = await doc('src/components/common/Turnstile.tsx');
    assert.match(turnstile, /onLoi/, 'Turnstile.tsx phải báo lỗi tải ô ra ngoài để hiện đường dự phòng');
    for (const tep of ['src/components/FeedbackForm/OXacMinhNguoiMay.tsx', 'src/components/FeedbackForm/XacMinhThem.tsx']) {
      assert.match(await doc(tep), /GiaiThuThachDuPhong/, `${tep} chưa có đường xin thử thách dự phòng`);
    }
    const dv = await doc('src/services/congVaoService.ts');
    assert.match(dv, /\/api\/cong-vao\/thu-thach/);
    assert.match(dv, /\/api\/cong-vao\/xac-minh-du-phong/);
  });

  test('B7 phía giao diện: màn hình đăng nhập cán bộ KHÔNG có đường thử thách dự phòng', async () => {
    assert.doesNotMatch(await doc('src/components/common/CongVao.tsx'), /GiaiThuThachDuPhong|thu-thach/);
  });

  test('A6: lời giải tính trong Web Worker (không đơ giao diện), có báo tiến độ', async () => {
    const tp = await doc('src/components/common/GiaiThuThachDuPhong.tsx');
    assert.match(tp, /new Worker\(/, 'phải giải trong Web Worker');
    assert.match(tp, /role="progressbar"|aria-valuenow/, 'phải có chỉ báo tiến độ');
    const worker = await doc('src/workers/giaiThuThach.worker.ts');
    assert.match(worker, /postMessage/);
  });
});

/* ============================================================================
   NHÓM B — KHÔNG ĐƯỢC MỞ RA
   ============================================================================ */
describe('BUG-066 B1: Cloudflare TRẢ LỜI -> không có đường dự phòng', { skip: BO_QUA }, () => {
  for (const che of ['that', 'tra-4xx-html']) {
    test(`Cloudflare ${che}: không cấp thử thách; mã sai vẫn 400 như nay`, async () => {
      cheDoCf = che;
      const r = await xinThuThach();
      assert.notEqual(r.status, 200);
      assert.equal(r.body.thuThach, undefined);
      assert.equal((await xacMinhThuong({ captchaToken: 'gia' })).status, 400);
    });
  }

  test('thử thách lấy lúc sự cố, Cloudflare trả lời lại -> lời giải không đổi được vé, không qua xác minh thêm', async () => {
    cheDoCf = 'A2 ENOTFOUND';
    const a = await layThuThach();
    const b = await layThuThach();
    cheDoCf = 'that';
    duPhong.datLaiDoDuong();
    const r = await nopLoiGiai({ thuThach: a.thuThach, loiGiai: giai(a.thuThach, a.doKho) });
    assert.notEqual(r.status, 200);
    assert.equal(r.body.ve, undefined);

    const ip = ipMoi();
    datTinCungMang(ip);
    const them = await guiTin(donCoTen(1, { veVaoCua: capVe(), xacMinhThem: maXacMinhThemDuPhong(b) }), { ip });
    assert.equal(them.status, 429);
    assert.equal(them.body.code, 'XAC_MINH_THEM_KHONG_QUA');
  });
});

describe('BUG-066 B2: client không tự bật được đường dự phòng', { skip: BO_QUA }, () => {
  test('trường, tiêu đề, tham số tự đặt khi Cloudflare chạy -> không có thử thách', async () => {
    cheDoCf = 'that';
    const thu = [
      [{ duPhong: true, cloudflareKhongTraLoi: true, suCo: 1 }, {}],
      [{}, { 'X-Du-Phong': '1', 'X-Cloudflare-Down': 'true' }],
    ];
    for (const [body, headers] of thu) {
      const r = await xinThuThach(body, { headers });
      assert.notEqual(r.status, 200, JSON.stringify({ body, headers }));
      assert.equal(r.body.thuThach, undefined);
    }
    const q = await goi('/api/cong-vao', congVaoRouter, '/thu-thach?duPhong=1&suCo=1', {});
    assert.notEqual(q.status, 200);
  });

  test('client gửi mã Turnstile dài bất thường / rác để "gây" lỗi -> không có thử thách (phép dò dùng gói cố định)', async () => {
    cheDoCf = 'that';
    for (const captchaToken of ['x'.repeat(5000), '<html>', '']) {
      await xacMinhThuong({ captchaToken });
      const r = await xinThuThach({ captchaToken });
      assert.notEqual(r.status, 200);
    }
  });
});

describe('BUG-066 B3: thử thách một lần, không tính trước, không giả được, atomic', { skip: BO_QUA }, () => {
  beforeEach(() => { cheDoCf = 'A2 ECONNREFUSED'; });

  test('độ khó thật ≥ 18 bit; cấp thử thách ở độ khó thật và giải được', async () => {
    assert.ok(duPhong.DO_KHO_BIT >= 18, `độ khó ${duPhong.DO_KHO_BIT} bit quá thấp`);
    duPhong.datDoKhoChoTest(duPhong.DO_KHO_BIT);
    const tt = await layThuThach();
    assert.equal(tt.doKho, duPhong.DO_KHO_BIT);
    const r = await nopLoiGiai({ thuThach: tt.thuThach, loiGiai: giai(tt.thuThach, tt.doKho) });
    assert.equal(r.status, 200, r.text);
  });

  test('mỗi thử thách khác nhau (chuỗi ngẫu nhiên máy chủ cấp), có hạn ngắn', async () => {
    const a = await layThuThach();
    const b = await layThuThach();
    assert.notEqual(a.thuThach, b.thuThach);
    const p = jwt.decode(a.thuThach);
    assert.ok(p.exp - p.iat <= 15 * 60, 'thử thách sống quá 15 phút');
    assert.ok(typeof p.n === 'string' && p.n.length >= 32, 'thiếu chuỗi ngẫu nhiên ≥ 128 bit');
  });

  test('dùng lại cùng lời giải -> lần hai bị từ chối (đổi vé lẫn xác minh thêm)', async () => {
    const tt = await layThuThach();
    const loiGiai = giai(tt.thuThach, tt.doKho);
    assert.equal((await nopLoiGiai({ thuThach: tt.thuThach, loiGiai })).status, 200);
    const lan2 = await nopLoiGiai({ thuThach: tt.thuThach, loiGiai });
    assert.notEqual(lan2.status, 200);
    assert.equal(lan2.body.ve, undefined);
    /* Đã đổi vé rồi thì cũng không dùng làm xác minh thêm được */
    const ip = ipMoi();
    datTinCungMang(ip);
    const them = await guiTin(donCoTen(1, { veVaoCua: capVe(), xacMinhThem: `du-phong:${loiGiai}:${tt.thuThach}` }), { ip });
    assert.equal(them.status, 429);
  });

  test('gửi SONG SONG cùng một lời giải -> đúng một lần qua (atomic)', async () => {
    const tt = await layThuThach();
    const loiGiai = giai(tt.thuThach, tt.doKho);
    const kq = await Promise.all(Array.from({ length: 8 }, () => nopLoiGiai({ thuThach: tt.thuThach, loiGiai })));
    assert.equal(kq.filter((r) => r.status === 200).length, 1, kq.map((r) => r.status).join(','));
  });

  test('thử thách giả: ký khoá khác, hết hạn, sai mục đích, tự hạ độ khó, vé cổng vào đem làm thử thách -> từ chối', async () => {
    const S = process.env.JWT_SECRET;
    const n = crypto.randomBytes(16).toString('hex');
    const gia = [
      jwt.sign({ purpose: 'thu_thach_du_phong', d: DO_KHO_THU, n }, 'khoa-cua-ke-gia-mao-0123456789abcdef', { expiresIn: '10m', jwtid: crypto.randomUUID() }),
      jwt.sign({ purpose: 'thu_thach_du_phong', d: DO_KHO_THU, n, iat: Math.floor(Date.now() / 1000) - 3600 }, S, { expiresIn: '10m', jwtid: crypto.randomUUID() }),
      jwt.sign({ purpose: 'cong_vao', d: DO_KHO_THU, n }, S, { expiresIn: '10m', jwtid: crypto.randomUUID() }),
      capVe(),
    ];
    for (const thuThach of gia) {
      const r = await nopLoiGiai({ thuThach, loiGiai: giai(thuThach, DO_KHO_THU) });
      assert.notEqual(r.status, 200, `nhận thử thách giả: ${jwt.decode(thuThach)?.purpose}`);
    }
    /* Ký đúng khoá nhưng khai độ khó 1 bit: lời giải chỉ đạt 1 bit -> phải từ chối */
    const de = jwt.sign({ purpose: 'thu_thach_du_phong', d: 1, n }, S, { expiresIn: '10m', jwtid: crypto.randomUUID() });
    assert.notEqual((await nopLoiGiai({ thuThach: de, loiGiai: giaiVuaDu(de, 1, DO_KHO_THU) })).status, 200);
  });

  test('lời giải sai / kiểu lạ / quá dài -> từ chối, không cấp vé', async () => {
    const tt = await layThuThach();
    for (const loiGiai of [loiGiaiSai(tt.thuThach, tt.doKho), 12, ['1'], '1'.repeat(200), '', null]) {
      const r = await nopLoiGiai({ thuThach: tt.thuThach, loiGiai });
      assert.notEqual(r.status, 200, JSON.stringify(loiGiai));
      assert.equal(r.body.ve, undefined);
    }
    /* Lời giải sai không được "tiêu" thử thách: lời giải đúng sau đó vẫn qua */
    assert.equal((await nopLoiGiai({ thuThach: tt.thuThach, loiGiai: giai(tt.thuThach, tt.doKho) })).status, 200);
  });
});

describe('BUG-066 B4: hạn mức chặt hơn, atomic; vé ngắn hơn; dấu dự phòng tới tận đơn', { skip: BO_QUA }, () => {
  beforeEach(() => { cheDoCf = 'A1 het-gio (goi tin bi nuot)'; });

  test('vé dự phòng sống ngắn hơn vé thường, mục đích riêng', async () => {
    const ve = await layVeDuPhong();
    const p = jwt.verify(ve.ve, process.env.JWT_SECRET);
    const thuong = jwt.decode(capVe());
    assert.notEqual(p.purpose, 'cong_vao', 'vé dự phòng không được trùng mục đích vé thường');
    assert.ok(p.exp - p.iat <= 30 * 60, 'vé dự phòng sống quá 30 phút');
    assert.ok(p.exp - p.iat < thuong.exp - thuong.iat);
    assert.ok(ve.hetHanGio <= 0.5);
  });

  test('số vé dự phòng mỗi mạng có trần, gọi SONG SONG cũng không vượt', async () => {
    const ip = ipMoi();
    const tran = duPhong.VE_MOI_MANG_GIO;
    assert.ok(Number.isInteger(tran) && tran > 0 && tran <= 10);
    const ds = [];
    for (let i = 0; i < tran + 4; i++) ds.push(await layThuThach({ ip }));
    const kq = await Promise.all(ds.map((tt) => nopLoiGiai({ thuThach: tt.thuThach, loiGiai: giai(tt.thuThach, tt.doKho) }, { ip })));
    assert.equal(kq.filter((r) => r.status === 200).length, tran, kq.map((r) => r.status).join(','));
    assert.ok(kq.filter((r) => r.status !== 200).every((r) => r.status === 429));
  });

  test('một vé dự phòng dùng được có hạn số lần (mỗi lần gửi từ một mạng khác vẫn tính)', async () => {
    const ve = await layVeDuPhong();
    const tran = duPhong.LUOT_MOI_VE;
    assert.ok(Number.isInteger(tran) && tran > 0 && tran <= 5);
    for (let i = 0; i < tran; i++) {
      assert.equal((await guiTin(donCoTen(i, { veVaoCua: ve.ve }))).status, 201, `lượt ${i + 1}`);
    }
    const qua = await guiTin(donCoTen(tran, { veVaoCua: ve.ve }));
    assert.notEqual(qua.status, 201);
  });

  test('số tin qua đường dự phòng mỗi mạng có trần (nhiều vé, cùng mạng)', async () => {
    const ip = ipMoi();
    const tran = duPhong.LUOT_MOI_MANG_GIO;
    assert.ok(Number.isInteger(tran) && tran > 0 && tran < 20, 'phải chặt hơn trần thường 20 tin/giờ/mạng');
    let qua = 0;
    for (let i = 0; i < tran + 3; i++) {
      /* Mỗi lượt một phép đếm: gọi thẳng lớp giữ lượt, khỏi vướng các ngưỡng khác của route */
      const req = { ip, headers: {} };
      if (await duPhong.giuLuotDuPhong(pool, req, crypto.randomUUID())) qua++;
    }
    assert.equal(qua, tran);
  });

  test('đơn qua vé dự phòng: is_flagged = 1, flag_reason nói rõ "dự phòng"; đơn đường thường thì không', async () => {
    const ve = await layVeDuPhong();
    assert.equal((await guiTin({ ...TIN_AN_DANH, veVaoCua: ve.ve })).status, 201);
    const don = donMoi();
    assert.equal(don.is_flagged, 1);
    assert.match(don.flag_reason, /dự phòng/i);

    cheDoCf = 'that';
    duPhong.datLaiDoDuong();
    assert.equal((await guiTin(donCoTen(5, { veVaoCua: capVe() }))).status, 201);
    const thuong = donMoi();
    assert.ok(!/dự phòng/i.test(thuong.flag_reason ?? ''), 'đơn đường thường không được mang dấu dự phòng');
  });
});

describe('BUG-066 B5: không thêm dấu vết danh tính', { skip: BO_QUA }, () => {
  test('thử thách, vé, bộ đếm không chứa IP thô; tin ẩn danh không mang mã máy, user-agent', async () => {
    cheDoCf = 'A2 EAI_AGAIN';
    const ip = '203.0.113.77';
    const tt = await layThuThach({ ip });
    assert.deepEqual(Object.keys(jwt.decode(tt.thuThach)).sort(), ['d', 'exp', 'iat', 'jti', 'n', 'purpose']);
    const r = await nopLoiGiai({ thuThach: tt.thuThach, loiGiai: giai(tt.thuThach, tt.doKho) }, { ip });
    assert.deepEqual(Object.keys(jwt.decode(r.body.ve)).sort(), ['exp', 'iat', 'jti', 'purpose']);
    assert.equal((await guiTin({ ...TIN_AN_DANH, veVaoCua: r.body.ve, deviceId: '3f9c2a71-5b4e-4d8a-9c1f-7e2b6a0d4c95' }, { ip })).status, 201);
    const don = donMoi();
    assert.equal(don.device_id, null);
    assert.equal(don.user_agent, null);
    assert.ok(!String(don.flag_reason).includes(ip));
    const khoa = ctl.db.prepare('SELECT khoa FROM dem_gioi_han').all().map((x) => x.khoa).join('\n');
    assert.ok(!khoa.includes(ip) && !khoa.includes('203.0.113'), `bộ đếm chứa IP thô:\n${khoa}`);
  });
});

describe('BUG-066 B6: thiếu TURNSTILE_SECRET_KEY ở máy không phải development', { skip: BO_QUA }, () => {
  test('khởi động vẫn ném lỗi; không cấp thử thách, không đổi được vé dự phòng', async () => {
    process.env.TURNSTILE_SECRET_KEY = '';
    process.env.NODE_ENV = 'production';
    assert.throws(() => kiemKhoaTurnstileKhiKhoiDong(process.env), /THIẾU TURNSTILE_SECRET_KEY/);
    cheDoCf = 'A2 ECONNREFUSED';
    assert.notEqual((await xinThuThach()).status, 200);
    const thuThach = jwt.sign({ purpose: 'thu_thach_du_phong', d: DO_KHO_THU, n: crypto.randomBytes(16).toString('hex') },
      process.env.JWT_SECRET, { expiresIn: '10m', jwtid: crypto.randomUUID() });
    assert.notEqual((await nopLoiGiai({ thuThach, loiGiai: giai(thuThach, DO_KHO_THU) })).status, 200);
  });
});

describe('BUG-066 B7: vé dự phòng KHÔNG đăng nhập cán bộ được', { skip: BO_QUA }, () => {
  test('sự cố, vé dự phòng hợp lệ, đúng mật khẩu, IP ngoài cơ quan -> 403 CAN_XAC_MINH, không cấp phiên', async () => {
    cheDoCf = 'A1 het-gio (goi tin bi nuot)';
    const ve = await layVeDuPhong();
    const r = await dangNhap({ password: MAT_KHAU, veVaoCua: ve.ve });
    assert.equal(r.status, 403, r.text);
    assert.equal(r.body.code, 'CAN_XAC_MINH');
    assert.equal(ctl.db.prepare('SELECT COUNT(*) AS n FROM refresh_tokens').get().n, 0);
  });

  test('quaCongVao mặc định (đăng nhập) không nhận vé dự phòng; chỉ nhận khi nơi gọi cho phép', async () => {
    cheDoCf = 'A2 ECONNREFUSED';
    const ve = await layVeDuPhong();
    assert.equal((await quaCongVao({ veVaoCua: ve.ve }, '1.2.3.4')).ok, false);
    const choPhep = await quaCongVao({ veVaoCua: ve.ve }, '1.2.3.4', { choPhepDuPhong: true });
    assert.equal(choPhep.ok, true);
    assert.equal(choPhep.duPhong, true);
  });

  test('routes/auth.js không bật choPhepDuPhong', async () => {
    const nguon = await readFile(new URL('../src/routes/auth.js', import.meta.url), 'utf8');
    assert.doesNotMatch(nguon, /choPhepDuPhong/);
  });
});

describe('BUG-066 B8, B9, B10: tự host, đủ ba điểm khởi động, không cần cột mới', () => {
  test('B8: worker không tải gì từ ngoài; CSP không thêm nguồn script mới; máy chủ không gọi dịch vụ ngoài mới', async () => {
    const worker = await readFile(new URL('../../src/workers/giaiThuThach.worker.ts', import.meta.url), 'utf8');
    assert.doesNotMatch(worker, /https?:\/\/|importScripts|cdn/i);
    const hdr = await readFile(new URL('../../public/_headers', import.meta.url), 'utf8');
    assert.match(hdr, /script-src 'self' https:\/\/challenges\.cloudflare\.com;/);
    assert.match(hdr, /worker-src 'self'/);
    const lib = await readFile(new URL('../src/lib/cong-du-phong.js', import.meta.url), 'utf8');
    assert.doesNotMatch(lib, /fetch\(|https?:\/\//);
  });

  test('B9: router cổng vào có hai đường dự phòng và cả ba điểm khởi động gắn router đó', async () => {
    const duong = congVaoRouter.stack.filter((l) => l.route).map((l) => l.route.path);
    for (const p of ['/thu-thach', '/xac-minh-du-phong']) assert.ok(duong.includes(p), `thiếu ${p}`);
    for (const tep of ['index.js', 'may-chu-cong-khai.js', 'may-chu-can-bo.js']) {
      const nguon = await readFile(new URL(`../src/${tep}`, import.meta.url), 'utf8');
      assert.match(nguon, /app\.use\('\/api\/cong-vao', congVaoRouter\)/, tep);
    }
  });

  test('B10: dấu dự phòng nằm ở cột có sẵn từ lược đồ gốc (is_flagged, flag_reason) — không phụ thuộc tệp nâng cấp', async () => {
    const goc = await readFile(new URL('../../database/TRON_BO_DATABASE_V5.sql', import.meta.url), 'utf8');
    assert.match(goc, /is_flagged\s+BOOLEAN|is_flagged\s+TINYINT|is_flagged\s/i);
    assert.match(goc, /flag_reason\s+VARCHAR\(255\)/);
    assert.ok(duPhong && typeof duPhong.GHI_CHU_DU_PHONG === 'string' && duPhong.GHI_CHU_DU_PHONG.length < 120);
  });
});
