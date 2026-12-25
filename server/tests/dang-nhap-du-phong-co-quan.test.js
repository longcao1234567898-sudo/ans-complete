/**
 * BUG-063 — MÁY CHỦ KHÔNG TỚI ĐƯỢC CLOUDFLARE: CÁN BỘ Ở MẠNG CƠ QUAN VẪN ĐĂNG NHẬP ĐƯỢC
 * ============================================================================
 *
 * Hướng H2 (người vận hành chọn 2026-12-22): chỉ gỡ cho ĐĂNG NHẬP CÁN BỘ từ IP thuộc
 * ADMIN_ALLOWED_IPS, khi lớp chặn IP đang thật sự có hiệu lực. Đường người dân giữ nguyên.
 *
 *   Nhóm A — phải hết hỏng: A1 hết giờ · A2 từ chối kết nối / không phân giải tên ·
 *            A3 HTTP 5xx / thân không phải JSON · A4 đăng nhập lần đầu và sau ≥3 lần sai.
 *   Nhóm B — KHÔNG được mở ra (giữ ý BUG-002):
 *            B1 Cloudflare trả lời success:false -> vẫn từ chối
 *            B2 client không tự bật được đường dự phòng
 *            B3 số lần thử mật khẩu theo tên / theo IP có trần, atomic
 *            B4 IP chỉ từ req.ip; ADMIN_ALLOWED_IPS trống / HOST không nội bộ -> không nới
 *            B5 thiếu TURNSTILE_SECRET_KEY ở máy thật -> vẫn từ chối
 *            B6 đủ ba điểm khởi động
 *
 * CSDL: khung SQLite thật (tests/khung-sqlite.js) — câu SQL của route chạy nguyên văn, kể cả
 * bộ đếm atomic. Cloudflare: fetch giả, chỉ thay đúng địa chỉ challenges.cloudflare.com.
 */
import { describe, test, before, after, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { fork } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import express from 'express';
import bcrypt from 'bcryptjs';
import { datBienMoiTruongHopLe, TEST_JWT_SECRET, TEST_PEPPER, TEST_ENCRYPTION_KEY } from './helpers-test.js';
import { BO_QUA, dungCsdl } from './khung-sqlite.js';

datBienMoiTruongHopLe();

const KHOA_TS = 'khoa-turnstile-thu-bug-063';
/* Dải IP cơ quan đủ rộng để mỗi lượt gọi dùng một IP riêng: loginLimiter (5 lần / 15 phút / IP,
   bộ nhớ trong tiến trình) là lớp KHÁC — để nó chặn thì test đỏ vì 429 chứ không vì điều đang đo. */
const IP_CO_QUAN = Array.from({ length: 200 }, (_, i) => `203.0.113.${i + 1}`);
let soIp = 0;
const ipCoQuanMoi = () => IP_CO_QUAN[soIp++ % IP_CO_QUAN.length];

const MAT_KHAU = 'mat-khau-dung-cua-can-bo-bon';
const LOI_SAI = 'Tên đăng nhập hoặc mật khẩu không đúng.';

let envCu;
function datEnv(them) {
  for (const [k, v] of Object.entries(them)) {
    if (v === undefined) delete process.env[k]; else process.env[k] = v;
  }
}
const ENV_CHUAN = {
  TURNSTILE_SECRET_KEY: KHOA_TS,
  ADMIN_ALLOWED_IPS: IP_CO_QUAN.join(','),
  HOST: '127.0.0.1',
  NODE_ENV: 'test',
};

const { pool } = await import('../src/db.js');
const { default: authRouter } = await import('../src/routes/auth.js');
const { chanTheoIpPhanCanBo } = await import('../src/nen-tang.js');
const { layIpThat } = await import('../src/lib/helpers.js');
const { capVe } = await import('../src/lib/cong-vao.js');

/* ---------------- Cloudflare giả ---------------- */
const fetchThat = globalThis.fetch;
let cheDoCf = 'that';
let soLanGoiCf = 0;
let ma4xx = 429;
const loiMang = (ma) => Object.assign(new TypeError('fetch failed'), { cause: Object.assign(new Error(ma), { code: ma }) });
/* Mỗi chế độ là một kiểu "máy chủ không gọi được / Cloudflare hỏng" trong Phần 1 */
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
  soLanGoiCf++;
  const token = new URLSearchParams(String(opts?.body ?? '')).get('response') ?? '';
  if (cheDoCf === 'that') return Response.json({ success: token === 'that' });
  /* B2: Cloudflare VẪN CHẠY, nhưng trả trang lỗi không phải JSON cho mã dài bất thường (giả lập
     413/400 dạng HTML). Client tự chọn được mã gửi lên -> tự gây được "thân không phải JSON". */
  if (cheDoCf === 'tra-4xx-html') return new Response(`<html>${ma4xx}</html>`, { status: ma4xx, headers: { 'Content-Type': 'text/html' } });
  if (cheDoCf === 'html-voi-ma-dai') {
    if (token.length > 100) return new Response('<html>413</html>', { status: 413, headers: { 'Content-Type': 'text/html' } });
    return Response.json({ success: false, 'error-codes': ['invalid-input-response'] });
  }
  return SU_CO[cheDoCf]();
}
before(() => {
  globalThis.fetch = async (url, opts) => {
    if (String(url).includes('challenges.cloudflare.com')) return traLoiCf(opts);
    return fetchThat(url, opts);
  };
});
after(() => { globalThis.fetch = fetchThat; });

/* ---------------- CSDL thật trong bộ nhớ ---------------- */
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

beforeEach(() => {
  envCu = Object.fromEntries(Object.keys(ENV_CHUAN).map((k) => [k, process.env[k]]));
  datEnv(ENV_CHUAN);
  cheDoCf = 'that';
  soLanGoiCf = 0;
  if (!ctl) return;
  ctl.db.prepare('DELETE FROM staff').run();
  ctl.db.prepare('DELETE FROM dem_gioi_han').run();
  ctl.db.prepare('DELETE FROM refresh_tokens').run();
  ctl.db.prepare(`INSERT INTO staff (id, username, full_name, role, password_hash, failed_attempts)
    VALUES (4, 'cb4', 'Cán bộ Bốn', 'handler', ?, 0)`).run(bcrypt.hashSync(MAT_KHAU, 4));
});
afterEach(() => datEnv(envCu));

const soPhienDaCap = () => ctl.db.prepare('SELECT COUNT(*) AS n FROM refresh_tokens').get().n;

/* Bộ đếm lần sai theo TÊN ĐÃ GÕ của routes/auth.js (BUG-054): đặt sẵn n lần sai cho 'cb4' */
function datLanSai(n) {
  const khoa = 'dang-nhap-sai:' + crypto.createHash('sha256').update('cb4').digest('hex');
  ctl.db.prepare('INSERT OR REPLACE INTO dem_gioi_han (khoa, so, het_han) VALUES (?, ?, ?)').run(khoa, n, ctl.luc(-60));
}

/**
 * Gọi /api/auth/login qua HTTP thật, xếp lớp như bản chạy gộp index.js: trust proxy 1, chặn IP
 * phần cán bộ, rồi router đăng nhập. `ip` đi qua X-Forwarded-For như Nginx ghi; `xff` (nếu có)
 * là nguyên chuỗi X-Forwarded-For. `khongChanIp`: bỏ lớp chặn IP — để đo riêng route đăng nhập.
 */
async function dangNhap(body, { ip = ipCoQuanMoi(), xff, headers = {}, khongChanIp = false } = {}) {
  const app = express();
  app.set('trust proxy', 1);
  if (!khongChanIp) app.use(chanTheoIpPhanCanBo(layIpThat));
  app.use(express.json({ limit: '1mb' }));
  app.use('/api/auth', authRouter);
  const sv = await new Promise((ok) => { const s = app.listen(0, '127.0.0.1', () => ok(s)); });
  try {
    const r = await fetch(`http://127.0.0.1:${sv.address().port}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': xff ?? ip, ...headers },
      body: JSON.stringify({ username: 'cb4', ...body }),
    });
    return { status: r.status, body: await r.json().catch(() => ({})) };
  } finally { sv.close(); }
}

/* ============================================================================
   NHÓM A — PHẢI HẾT HỎNG
   ============================================================================ */
describe('BUG-063 nhóm A: Cloudflare hỏng phía máy chủ, cán bộ ở IP cơ quan vẫn đăng nhập được', { skip: BO_QUA }, () => {
  for (const suCo of Object.keys(SU_CO)) {
    test(`${suCo} — A4 lần đầu: không có vé cổng vào, đúng mật khẩu -> 200`, async () => {
      cheDoCf = suCo;
      const r = await dangNhap({ password: MAT_KHAU });
      assert.equal(r.status, 200, `cán bộ ở IP cơ quan không đăng nhập được: ${JSON.stringify(r.body)}`);
      assert.ok(r.body.accessToken);
      assert.equal(soPhienDaCap(), 1);
    });

    test(`${suCo} — A4 sau ≥3 lần sai: có vé cũ, kèm captchaToken, đúng mật khẩu -> 200`, async () => {
      cheDoCf = suCo;
      datLanSai(3);
      const r = await dangNhap({ password: MAT_KHAU, veVaoCua: capVe(), captchaToken: 'ma-tu-trinh-duyet' });
      assert.equal(r.status, 200, JSON.stringify(r.body));
      assert.ok(r.body.accessToken);
    });

    test(`${suCo} — A4 sau ≥3 lần sai: không vé, giao diện cũ chỉ gửi captchaToken -> 200`, async () => {
      cheDoCf = suCo;
      datLanSai(5);
      const r = await dangNhap({ password: MAT_KHAU, captchaToken: 'ma-tu-trinh-duyet' });
      assert.equal(r.status, 200, JSON.stringify(r.body));
    });
  }

  test('đường dự phòng vẫn so mật khẩu: sai mật khẩu -> 401 như thường, không cấp phiên', async () => {
    cheDoCf = 'A2 ECONNREFUSED';
    const r = await dangNhap({ password: 'sai-roi' });
    assert.equal(r.status, 401, JSON.stringify(r.body));
    assert.equal(r.body.error, LOI_SAI);
    assert.equal(soPhienDaCap(), 0);
  });
});

/* ============================================================================
   NHÓM B — KHÔNG ĐƯỢC MỞ RA
   ============================================================================ */
describe('BUG-063 B1: Cloudflare TRẢ LỜI success:false -> vẫn từ chối, không rơi sang dự phòng', { skip: BO_QUA }, () => {
  test('IP cơ quan, không vé, không mã -> 403 CAN_XAC_MINH', async () => {
    const r = await dangNhap({ password: MAT_KHAU });
    assert.equal(r.status, 403, JSON.stringify(r.body));
    assert.equal(r.body.code, 'CAN_XAC_MINH');
    assert.equal(soPhienDaCap(), 0);
  });

  test('IP cơ quan, không vé, captchaToken sai/hết hạn/dùng lại -> 403 CAN_XAC_MINH', async () => {
    const r = await dangNhap({ password: MAT_KHAU, captchaToken: 'ma-da-dung-roi' });
    assert.equal(r.status, 403, JSON.stringify(r.body));
    assert.equal(soPhienDaCap(), 0);
  });

  test('IP cơ quan, có vé, sau 3 lần sai, captchaToken sai -> 401 canCaptcha', async () => {
    datLanSai(3);
    const r = await dangNhap({ password: MAT_KHAU, veVaoCua: capVe(), captchaToken: 'ma-sai' });
    assert.equal(r.status, 401, JSON.stringify(r.body));
    assert.equal(r.body.canCaptcha, true);
    assert.equal(soPhienDaCap(), 0);
  });

  test('IP cơ quan, có vé, sau 3 lần sai, KHÔNG gửi captchaToken -> 401 canCaptcha', async () => {
    datLanSai(3);
    const r = await dangNhap({ password: MAT_KHAU, veVaoCua: capVe() });
    assert.equal(r.status, 401, JSON.stringify(r.body));
    assert.equal(r.body.canCaptcha, true);
  });

  test('đối chứng: Cloudflare xác nhận mã "that" -> 200 (khung test không chặn oan)', async () => {
    datLanSai(3);
    const r = await dangNhap({ password: MAT_KHAU, veVaoCua: capVe(), captchaToken: 'that' });
    assert.equal(r.status, 200, JSON.stringify(r.body));
  });
});

describe('BUG-063 B2: client không tự bật được đường dự phòng', { skip: BO_QUA }, () => {
  const TRUONG_GIA = { cloudflareHong: true, duPhong: true, turnstileDown: 1, khongKiemDuoc: true, boQuaXacMinh: true };
  const TIEU_DE_GIA = { 'X-Turnstile-Down': '1', 'X-Cloudflare-Unreachable': 'true', 'X-Du-Phong': '1' };

  test('Cloudflare chạy bình thường, client gửi trường + tiêu đề tự đặt -> 403, không cấp phiên', async () => {
    const r = await dangNhap({ password: MAT_KHAU, ...TRUONG_GIA }, { headers: TIEU_DE_GIA });
    assert.equal(r.status, 403, JSON.stringify(r.body));
    assert.equal(soPhienDaCap(), 0);
  });

  test('sau 3 lần sai, client gửi trường + tiêu đề tự đặt, captchaToken sai -> 401', async () => {
    datLanSai(3);
    const r = await dangNhap({ password: MAT_KHAU, veVaoCua: capVe(), captchaToken: 'ma-sai', ...TRUONG_GIA },
      { headers: TIEU_DE_GIA });
    assert.equal(r.status, 401, JSON.stringify(r.body));
    assert.equal(soPhienDaCap(), 0);
  });

  /* Trọng tài (bước 5): 4xx dạng HTML (429 giới hạn tần suất, 403) có thể do người ngoài gây ra cho
     cả máy chủ (dội siteverify qua các đường công dân) — Cloudflare ĐÃ trả lời, không tính là sự cố. */
  for (const [ten, phan] of [['429 HTML', 429], ['403 HTML', 403], ['400 HTML', 400]]) {
    test(`Cloudflare trả ${ten} cho mọi gói -> không mở dự phòng`, async () => {
      cheDoCf = 'tra-4xx-html';
      ma4xx = phan;
      const r = await dangNhap({ password: MAT_KHAU });
      assert.equal(r.status, 403, JSON.stringify(r.body));
      assert.equal(soPhienDaCap(), 0);
    });
  }

  test('client gửi mã dài khiến Cloudflare trả trang HTML (không phải JSON) -> vẫn từ chối', async () => {
    cheDoCf = 'html-voi-ma-dai';
    const maDai = 'x'.repeat(5000);
    const r1 = await dangNhap({ password: MAT_KHAU, captchaToken: maDai });
    assert.equal(r1.status, 403, `lỗi do CHÍNH client gây ra mở được dự phòng: ${JSON.stringify(r1.body)}`);
    datLanSai(3);
    const r2 = await dangNhap({ password: MAT_KHAU, veVaoCua: capVe(), captchaToken: maDai });
    assert.equal(r2.status, 401, JSON.stringify(r2.body));
    assert.equal(soPhienDaCap(), 0);
  });
});

describe('BUG-063 B3: số lần thử mật khẩu qua đường dự phòng có trần, atomic', { skip: BO_QUA }, () => {
  test('12 lượt sai SONG SONG, cùng tên, 12 IP cơ quan, Cloudflare hỏng: dự phòng mở nhưng tối đa 3 lượt tới bước so mật khẩu', async () => {
    cheDoCf = 'A2 ECONNREFUSED';
    const kq = await Promise.all(Array.from({ length: 12 }, (_, i) => dangNhap({ password: `sai-${i}` })));
    const daSo = kq.filter((r) => r.body.error === LOI_SAI).length;
    assert.ok(daSo >= 1, `đường dự phòng không mở (0 lượt tới bước so mật khẩu): ${JSON.stringify(kq[0].body)}`);
    assert.ok(daSo <= 3, `${daSo}/12 lượt tới bước so mật khẩu — vượt trần dự phòng theo tên (3)`);
    assert.equal(soPhienDaCap(), 0);
  });

  test('hết lượt dự phòng theo tên thì ĐÚNG mật khẩu cũng không vào (đếm theo tên đã gõ, không theo IP)', async () => {
    cheDoCf = 'A1 het-gio (goi tin bi nuot)';
    for (let i = 0; i < 3; i++) await dangNhap({ password: `sai-${i}` });
    const r = await dangNhap({ password: MAT_KHAU });
    assert.notEqual(r.status, 200, 'đã hết lượt dự phòng mà vẫn đăng nhập được');
    assert.equal(soPhienDaCap(), 0);
    /* tên khác vẫn có lượt riêng — không khoá cả cơ quan vì một tên */
    ctl.db.prepare(`INSERT INTO staff (id, username, full_name, role, password_hash) VALUES (5, 'cb5', 'Cán bộ Năm', 'handler', ?)`)
      .run(bcrypt.hashSync(MAT_KHAU, 4));
    const r5 = await dangNhap({ username: 'cb5', password: MAT_KHAU });
    assert.equal(r5.status, 200, JSON.stringify(r5.body));
  });

  test('cùng một IP cơ quan: hết lượt dự phòng theo IP thì tên khác cũng không thử tiếp được', async () => {
    cheDoCf = 'A2 ENOTFOUND';
    const { khoaDuPhongTheoIp, DU_PHONG_MOI_IP } = await import('../src/lib/dang-nhap-du-phong.js');
    const ip = ipCoQuanMoi();
    ctl.db.prepare('INSERT OR REPLACE INTO dem_gioi_han (khoa, so, het_han) VALUES (?, ?, ?)')
      .run(khoaDuPhongTheoIp(ip), DU_PHONG_MOI_IP, ctl.luc(-30));
    const r = await dangNhap({ password: MAT_KHAU }, { ip });
    assert.notEqual(r.status, 200, JSON.stringify(r.body));
    assert.equal(soPhienDaCap(), 0);
    const doiChung = await dangNhap({ password: MAT_KHAU });   // IP cơ quan khác
    assert.equal(doiChung.status, 200, JSON.stringify(doiChung.body));
  });

  test('trần dự phòng theo tên cùng cửa sổ với bộ đếm lần sai (30 ngày); theo IP ≤ loginLimiter (5 / 15 phút)', async () => {
    const m = await import('../src/lib/dang-nhap-du-phong.js');
    assert.ok(m.DU_PHONG_MOI_TEN <= 3 && m.GIAY_DU_PHONG_TEN >= 30 * 86400, `${m.DU_PHONG_MOI_TEN} / ${m.GIAY_DU_PHONG_TEN}s`);
    assert.ok(m.DU_PHONG_MOI_IP / m.GIAY_DU_PHONG_IP <= 5 / 900, `${m.DU_PHONG_MOI_IP} / ${m.GIAY_DU_PHONG_IP}s`);
  });

  /* Trọng tài (bước 5): lúc Turnstile chạy, máy dò có vé được 3 lần thử một tên trong cửa sổ trượt
     30 ngày; trần "mỗi giờ" của đường dự phòng thì hồi lại mỗi giờ — sự cố 24 giờ ≈ 120 lần. */
  test('sự cố kéo dài 48 giờ, máy dò có vé, mỗi giờ một loạt lượt sai: tổng lượt tới bước so mật khẩu ≤ 3 + 3', async () => {
    cheDoCf = 'A2 ECONNREFUSED';
    let daSo = 0;
    for (let gio = 0; gio < 48; gio++) {
      for (let i = 0; i < 6; i++) {
        const r = await dangNhap({ password: `sai-${gio}-${i}`, veVaoCua: capVe(), captchaToken: 'ma-cu' });
        if (r.body.error === LOI_SAI) daSo++;
      }
      ctl.troiQua(61);
    }
    assert.ok(daSo <= 6, `${daSo} lượt tới bước so mật khẩu trong 48 giờ sự cố (bình thường: 3 / 30 ngày)`);
  });

  /* Trọng tài vòng 2: bộ đếm lần sai là cửa sổ TRƯỢT 30 ngày (mỗi lần sai đẩy hạn ra) — bộ đếm dự
     phòng cửa sổ CỐ ĐỊNH thì cứ hết 30 ngày lại hồi 3 lượt dù máy dò chưa từng ngừng. */
  test('bộ đếm dự phòng theo tên là cửa sổ TRƯỢT: máy dò thử đều mỗi 20 ngày thì không bao giờ hồi lượt', async () => {
    cheDoCf = 'A2 ECONNREFUSED';
    let daSo = 0;
    for (let lan = 0; lan < 12; lan++) {
      const r = await dangNhap({ password: `sai-${lan}` });
      if (r.body.error === LOI_SAI) daSo++;
      if (lan >= 2) ctl.troiQua(20 * 24 * 60);
    }
    assert.ok(daSo <= 3, `${daSo} lượt tới bước so mật khẩu trong ~200 ngày dò đều (trượt: 3)`);
  });

  test('đăng nhập ĐÚNG xoá bộ đếm dự phòng của tên đó (như bộ đếm lần sai) — cán bộ thật không tự tiêu hết lượt', async () => {
    cheDoCf = 'A1 het-gio (goi tin bi nuot)';
    for (let lan = 0; lan < 6; lan++) {
      const r = await dangNhap({ password: MAT_KHAU });
      assert.equal(r.status, 200, `lần ${lan + 1}: ${JSON.stringify(r.body)}`);
    }
  });
});

describe('BUG-063 B4: chỉ nới khi lớp chặn IP thật sự có hiệu lực, IP chỉ từ req.ip', { skip: BO_QUA }, () => {
  const SU_CO_MAU = 'A2 ECONNREFUSED';

  test('ADMIN_ALLOWED_IPS trống -> không nới gì: 403 CAN_XAC_MINH', async () => {
    cheDoCf = SU_CO_MAU;
    process.env.ADMIN_ALLOWED_IPS = '';
    const r = await dangNhap({ password: MAT_KHAU });
    assert.equal(r.status, 403, JSON.stringify(r.body));
    assert.equal(r.body.code, 'CAN_XAC_MINH');
  });

  test('ADMIN_ALLOWED_IPS toàn khoảng trắng / dấu phẩy -> không nới gì', async () => {
    cheDoCf = SU_CO_MAU;
    process.env.ADMIN_ALLOWED_IPS = ' , ,  ';
    const r = await dangNhap({ password: MAT_KHAU });
    assert.equal(r.status, 403, JSON.stringify(r.body));
  });

  for (const [ten, host] of [['để trống (nghe mọi giao diện)', undefined], ['0.0.0.0', '0.0.0.0'], ['IP công khai', '198.51.100.20'], ['::', '::']]) {
    test(`HOST ${ten} (có cảnh báo BUG-047) -> không nới gì`, async () => {
      cheDoCf = SU_CO_MAU;
      datEnv({ HOST: host });
      const r = await dangNhap({ password: MAT_KHAU });
      assert.equal(r.status, 403, JSON.stringify(r.body));
      assert.equal(soPhienDaCap(), 0);
    });
  }

  test('IP ngoài danh sách gọi thẳng route đăng nhập (bỏ lớp chặn IP) -> route tự từ chối: 403', async () => {
    cheDoCf = SU_CO_MAU;
    const r = await dangNhap({ password: MAT_KHAU }, { ip: '198.51.100.77', khongChanIp: true });
    assert.equal(r.status, 403, JSON.stringify(r.body));
    assert.equal(r.body.code, 'CAN_XAC_MINH');
  });

  test('X-Forwarded-For tự đặt IP cơ quan ở ĐẦU chuỗi, chặng thật là IP ngoài -> không nới', async () => {
    cheDoCf = SU_CO_MAU;
    const r = await dangNhap({ password: MAT_KHAU }, { xff: `${IP_CO_QUAN[0]}, 198.51.100.77`, khongChanIp: true });
    assert.equal(r.status, 403, JSON.stringify(r.body));
    assert.equal(soPhienDaCap(), 0);
  });
});

describe('BUG-063 B5: thiếu TURNSTILE_SECRET_KEY ở máy không phải development -> vẫn từ chối', { skip: BO_QUA }, () => {
  for (const [ten, nodeEnv] of [['không đặt', undefined], ['production', 'production'], ['test', 'test']]) {
    test(`NODE_ENV ${ten}, thiếu khoá, IP cơ quan, Cloudflare hỏng, sau 3 lần sai -> 401, không dùng dự phòng`, async () => {
      cheDoCf = 'A2 ECONNREFUSED';
      datEnv({ TURNSTILE_SECRET_KEY: undefined, NODE_ENV: nodeEnv });
      datLanSai(3);
      const r = await dangNhap({ password: MAT_KHAU, captchaToken: 'ma-bat-ky' });
      assert.equal(r.status, 401, JSON.stringify(r.body));
      assert.equal(soPhienDaCap(), 0);
    });
  }
});

/* ============================================================================
   B6 — BA ĐIỂM KHỞI ĐỘNG THẬT (fork, tệp nạp trước của lưới ma trận quyền: CSDL giả,
   mọi fetch ra ngoài NÉM LỖI — đúng là máy chủ không tới được Cloudflare)
   ============================================================================ */
const GOC = fileURLToPath(new URL('..', import.meta.url));
const NAP_TRUOC = pathToFileURL(fileURLToPath(new URL('./gia-lap/khoi-dong-ma-tran.js', import.meta.url))).href;

function chayVaGoi(tep, them) {
  const giu = ['PATH', 'Path', 'SystemRoot', 'SYSTEMROOT', 'windir', 'TEMP', 'TMP', 'TMPDIR', 'HOME', 'USERPROFILE'];
  const env = {};
  for (const k of giu) if (process.env[k] !== undefined) env[k] = process.env[k];
  Object.assign(env, {
    JWT_SECRET: TEST_JWT_SECRET, HASH_PEPPER: TEST_PEPPER, ENCRYPTION_KEY: TEST_ENCRYPTION_KEY,
    DOTENV_CONFIG_PATH: fileURLToPath(new URL('./gia-lap/khong-co-tep-nay.env', import.meta.url)),
    TURNSTILE_SECRET_KEY: 'khoa-that-gia', HOST: '127.0.0.1', ADMIN_ALLOWED_IPS: '127.0.0.1',
  }, them);
  for (const [k, v] of Object.entries(env)) if (v === undefined) delete env[k];
  return new Promise((ok, loi) => {
    const con = fork(tep, [], { cwd: GOC, env, execArgv: ['--import', NAP_TRUOC], stdio: ['ignore', 'pipe', 'pipe', 'ipc'] });
    let log = '';
    con.stdout.on('data', (d) => { log += d; });
    con.stderr.on('data', (d) => { log += d; });
    const hen = setTimeout(() => { con.kill(); loi(new Error(`${tep} không lên:\n${log.slice(-600)}`)); }, 60_000);
    con.once('exit', (ma) => { clearTimeout(hen); loi(new Error(`${tep} thoát ${ma}:\n${log.slice(-600)}`)); });
    con.on('message', async (m) => {
      if (m?.loai !== 'san-sang') return;
      clearTimeout(hen);
      con.removeAllListeners('exit');
      try {
        const r = await fetchThat(`http://127.0.0.1:${m.cong}/api/auth/login`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: 'khong-co', password: 'bat-ky' }),
        });
        ok({ status: r.status, body: await r.json().catch(() => ({})) });
      } catch (e) { loi(e); } finally { con.send('dung'); setTimeout(() => con.kill(), 5_000).unref(); }
    });
  });
}

describe('BUG-063 B6: đủ ba điểm khởi động', () => {
  for (const tep of ['src/index.js', 'src/may-chu-can-bo.js']) {
    test(`${tep}: IP cơ quan, máy chủ không tới được Cloudflare -> không còn bị chặn ở CAN_XAC_MINH`, async () => {
      const r = await chayVaGoi(tep, {});
      assert.notEqual(r.body.code, 'CAN_XAC_MINH', `${tep} vẫn đòi vé cổng vào: ${JSON.stringify(r)}`);
      /* CSDL giả của lưới ma trận ghi được 0 dòng -> bộ đếm dự phòng không giành được chỗ -> 429
         "hết lượt dự phòng". Đúng câu đó chứng minh đường dự phòng ĐÃ chạy tới bộ đếm (dò thấy sự
         cố, IP cơ quan hợp lệ) ở điểm khởi động thật — và CSDL không ghi được thì từ chối (luật 1). */
      assert.equal(r.status, 429, JSON.stringify(r));
      assert.match(r.body.error ?? '', /hết số lần đăng nhập dự phòng/);
    });

    test(`${tep}: ADMIN_ALLOWED_IPS trống -> vẫn 403 CAN_XAC_MINH (không nới)`, async () => {
      const r = await chayVaGoi(tep, { ADMIN_ALLOWED_IPS: '' });
      assert.equal(r.status, 403, JSON.stringify(r));
      assert.equal(r.body.code, 'CAN_XAC_MINH');
    });
  }

  test('src/may-chu-cong-khai.js: không có đường đăng nhập cán bộ (BUG-045) -> 404', async () => {
    const r = await chayVaGoi('src/may-chu-cong-khai.js', {});
    assert.equal(r.status, 404, JSON.stringify(r));
  });
});
