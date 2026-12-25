/**
 * BUG-075 — ĐĂNG XUẤT LÚC KHO LỖI KHÔNG ĐƯỢC BÁO THÀNH CÔNG KHI CHƯA THU HỒI ĐƯỢC PHIÊN
 *
 * Cán bộ bấm đăng xuất thường là vì nghi phiên bị lộ hoặc đang dùng máy chung. Nếu lúc
 * đó kho lỗi mà máy chủ vẫn trả `ok` và xoá cookie, cán bộ tin phiên đã chết trong khi
 * bản sao cookie refresh (nếu đã bị lấy) vẫn đổi được access token mới. Báo thành công
 * cho một việc chưa làm là fail-open (luật 1).
 *
 * Hai lớp:
 *   I.  Khung SQLite trong bộ nhớ (chạy mọi nơi có node:sqlite): kho ném lỗi ở mọi câu
 *       (A1), chỉ câu UPDATE thu hồi lỗi (A3), kho lên lại (A4), nhóm B.
 *   II. MySQL 8 THẬT, máy chủ thật (`src/index.js` và `src/may-chu-can-bo.js`, A6) nối kho
 *       qua một cổng trung gian để tắt (A1), làm treo (A2), và chặn riêng câu UPDATE bằng
 *       trigger (A3). Chỉ chạy khi đặt KIEM_MYSQL_THAT=1 cùng DB_HOST/DB_PORT/DB_USER/
 *       DB_PASSWORD/DB_NAME trỏ vào CSDL đã nạp lược đồ thật; tài khoản cần quyền TRIGGER,
 *       và máy MySQL bật binlog thì cần `SET GLOBAL log_bin_trust_function_creators = 1`.
 *       Mỗi ca đều kiểm đăng nhập THÀNH CÔNG và có cookie refresh thật trước khi làm hỏng
 *       kho — bằng chứng gốc của phiên rà soát từng hỏng vì đăng nhập bị chặn mà không ai
 *       kiểm, khiến "refresh 401" là do thiếu cookie chứ không do đã thu hồi.
 */
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import { fork } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import express from 'express';
import cookieParser from 'cookie-parser';
import { datBienMoiTruongHopLe } from './helpers-test.js';
import { BO_QUA, dungCsdl } from './khung-sqlite.js';

/* Lớp II cần env DB_* thật — chép lại TRƯỚC khi datBienMoiTruongHopLe đặt NODE_ENV=test */
const DB_THAT = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'hop_thu_an_ninh_so',
};
const BO_QUA_MYSQL = process.env.KIEM_MYSQL_THAT === '1' ? false
  : 'đặt KIEM_MYSQL_THAT=1 và DB_* (CSDL MySQL 8 đã nạp lược đồ thật) để chạy trên kho thật';

datBienMoiTruongHopLe();

const { pool } = await import('../src/db.js');
const { hashRefreshToken } = await import('../src/lib/token.js');
const { default: authRouter } = await import('../src/routes/auth.js');

/** Cookie refresh trong phản hồi: undefined = không đụng; '' = bị xoá */
function cookieRefresh(res) {
  for (const c of res.headers.getSetCookie()) {
    const m = c.match(/^refreshToken=([^;]*)/);
    if (m) return m[1];
  }
  return undefined;
}

async function goiHttp(goc, duong, { cookie, method = 'POST', body, timeoutMs = 30_000 } = {}) {
  const res = await fetch(`${goc}${duong}`, {
    method,
    headers: {
      ...(cookie !== undefined ? { Cookie: `refreshToken=${cookie}` } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(timeoutMs),
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* để trống */ }
  return { status: res.status, body: json, text, cookie: cookieRefresh(res) };
}

const baoThanhCong = (r) => r.status === 200 && r.body?.ok === true;

/* ======================================================================== */
/* I. Khung SQLite trong bộ nhớ                                              */
/* ======================================================================== */

describe('lớp I — khung SQLite', { skip: BO_QUA }, () => {
  const THEM = [
    `CREATE TABLE refresh_tokens (id INTEGER PRIMARY KEY, staff_id INT, token_hash TEXT, expires_at TEXT,
       revoked INT DEFAULT 0, created_at TEXT DEFAULT (NOW()),
       ho_token TEXT, xoay_luc TEXT, ho_da_thu_hoi INT NOT NULL DEFAULT 0)`   /* v46, BUG-081 */,
  ];
  let ctl; let sv; let goc; let queryThat;

  before(() => {
    ctl = dungCsdl(pool, { themCau: THEM });
    queryThat = pool.query;
    const app = express();
    app.use(express.json());
    app.use(cookieParser());
    app.use('/api/auth', authRouter);
    sv = app.listen(0);
    goc = `http://127.0.0.1:${sv.address().port}`;
  });
  after(() => { sv?.close(); });

  function phienMoi(staffId = 7) {
    const raw = randomBytes(40).toString('hex');
    ctl.db.prepare('INSERT INTO refresh_tokens (staff_id, token_hash, expires_at) VALUES (?,?,?)')
      .run(staffId, hashRefreshToken(raw), '2099-01-01 00:00:00');
    return raw;
  }
  const daThuHoi = (raw) => ctl.db.prepare('SELECT revoked FROM refresh_tokens WHERE token_hash = ?')
    .get(hashRefreshToken(raw)).revoked === 1;
  const soDongLogout = () => ctl.db.prepare("SELECT COUNT(*) AS n FROM staff_activity_logs WHERE action = 'logout'").get().n;

  test('A1 — kho tắt hẳn (mọi câu ném ECONNREFUSED): không báo thành công, không xoá cookie; kho lên lại thì đăng xuất lại được (A4)', async () => {
    const raw = phienMoi();
    pool.query = async () => { throw Object.assign(new Error('connect ECONNREFUSED 127.0.0.1:3306'), { code: 'ECONNREFUSED' }); };
    let r;
    try { r = await goiHttp(goc, '/api/auth/logout', { cookie: raw }); } finally { pool.query = queryThat; }
    assert.equal(baoThanhCong(r), false, `kho tắt mà máy chủ báo đăng xuất thành công: ${r.status} ${r.text}`);
    assert.equal(r.status, 503);
    assert.equal(r.cookie, undefined, 'chưa thu hồi được thì không được xoá cookie (giao diện còn thử lại được)');
    assert.equal(daThuHoi(raw), false);
    /* A4: kho lên lại, giao diện bấm đăng xuất lần nữa bằng chính cookie đó */
    const lai = await goiHttp(goc, '/api/auth/logout', { cookie: raw });
    assert.equal(baoThanhCong(lai), true);
    assert.equal(daThuHoi(raw), true);
  });

  test('A3 — SELECT qua nhưng UPDATE thu hồi lỗi: không báo thành công; gỡ lỗi rồi đăng xuất lại thì thu hồi được (A4)', async () => {
    const raw = phienMoi();
    ctl.db.exec(`CREATE TRIGGER chan_thu_hoi BEFORE UPDATE ON refresh_tokens
                 BEGIN SELECT RAISE(ABORT, 'gia lap: UPDATE bi tu choi'); END`);
    let r;
    try { r = await goiHttp(goc, '/api/auth/logout', { cookie: raw }); } finally { ctl.db.exec('DROP TRIGGER chan_thu_hoi'); }
    assert.equal(baoThanhCong(r), false, `UPDATE thu hồi lỗi mà vẫn báo thành công: ${r.status} ${r.text}`);
    assert.equal(r.status, 503);
    assert.equal(r.cookie, undefined);
    assert.equal(daThuHoi(raw), false);
    const lai = await goiHttp(goc, '/api/auth/logout', { cookie: raw });
    assert.equal(baoThanhCong(lai), true);
    assert.equal(daThuHoi(raw), true);
  });

  test('B1 — đăng xuất bình thường: 200, xoá cookie, thu hồi, ghi nhật ký logout đúng một lần', async () => {
    const raw = phienMoi(9);
    const truoc = soDongLogout();
    const r = await goiHttp(goc, '/api/auth/logout', { cookie: raw });
    assert.equal(baoThanhCong(r), true);
    assert.equal(r.cookie, '');
    assert.equal(daThuHoi(raw), true);
    assert.equal(soDongLogout() - truoc, 1);
    /* Bấm lần nữa (phiên đã thu hồi): vẫn 200, không ghi thêm dòng */
    await goiHttp(goc, '/api/auth/logout', { cookie: raw });
    assert.equal(soDongLogout() - truoc, 1);
  });

  test('B2 — không cookie / cookie lạ: 200 giống hệt cookie thật, không lộ gì; không cookie thì không cần kho', async () => {
    const raw = phienMoi();
    const that = await goiHttp(goc, '/api/auth/logout', { cookie: raw });
    const la = await goiHttp(goc, '/api/auth/logout', { cookie: 'khong-phai-phien-nao' });
    const khong = await goiHttp(goc, '/api/auth/logout');
    for (const r of [that, la, khong]) {
      assert.equal(r.status, 200);
      assert.equal(r.text, that.text);
      assert.equal(r.cookie, '');
    }
    /* Không có cookie thì không có gì để thu hồi — kho tắt cũng không làm đăng xuất hỏng */
    pool.query = async () => { throw new Error('connect ECONNREFUSED'); };
    let r;
    try { r = await goiHttp(goc, '/api/auth/logout'); } finally { pool.query = queryThat; }
    assert.equal(baoThanhCong(r), true);
  });
});

/* ======================================================================== */
/* II. MySQL 8 thật, máy chủ thật                                            */
/* ======================================================================== */

/** Cổng trung gian giữa máy chủ và MySQL: thông / tắt (từ chối nối) / treo (nhận, không trả lời) */
async function taoCongKho(dich) {
  let cheDo = 'thong';
  const ketNoi = new Set();
  const theo = (s) => { ketNoi.add(s); s.on('close', () => ketNoi.delete(s)); s.on('error', () => {}); };
  const sv = net.createServer((c) => {
    theo(c);
    if (cheDo === 'treo') return;          // nhận kết nối nhưng không bao giờ trả lời
    const d = net.connect(dich.port, dich.host);
    theo(d);
    d.on('error', () => c.destroy());
    c.on('error', () => d.destroy());
    c.pipe(d); d.pipe(c);
  });
  await new Promise((ok) => sv.listen(0, '127.0.0.1', ok));
  const port = sv.address().port;
  const catHet = () => { for (const s of ketNoi) s.destroy(); };
  return {
    port,
    async tat() { cheDo = 'tat'; await new Promise((ok) => { sv.close(() => ok()); catHet(); }); },
    treo() { cheDo = 'treo'; catHet(); },
    async thong() {
      if (!sv.listening) await new Promise((ok) => sv.listen(port, '127.0.0.1', ok));
      cheDo = 'thong';
    },
    async dong() { catHet(); if (sv.listening) await new Promise((ok) => sv.close(() => ok())); },
  };
}

async function choMayChu(goc, con) {
  for (let i = 0; i < 100; i += 1) {
    if (con.exitCode !== null) throw new Error(`máy chủ đã thoát (mã ${con.exitCode})`);
    try {
      const r = await fetch(`${goc}/api/auth/logout`, { method: 'POST', signal: AbortSignal.timeout(1000) });
      if (r.status === 200) return;
    } catch { /* chưa nghe cổng */ }
    await new Promise((ok) => setTimeout(ok, 200));
  }
  throw new Error('máy chủ không lên sau 20 giây');
}

const MAY_CHU = [
  { ten: 'src/index.js', tep: '../src/index.js', bienCong: 'PORT' },
  { ten: 'src/may-chu-can-bo.js', tep: '../src/may-chu-can-bo.js', bienCong: 'ADMIN_PORT' },
];

for (const mc of MAY_CHU) {
  describe(`lớp II — MySQL 8 thật, ${mc.ten} (A6)`, { skip: BO_QUA_MYSQL }, () => {
    let mysql; let kho; let cong; let con; let goc; let staffId;
    const tenDn = `cb075_${mc.bienCong.toLowerCase()}_${Date.now().toString(36)}`;
    const matKhau = 'MatKhau#Thu2026';
    const ketQua = {};

    before(async () => {
      mysql = (await import('mysql2/promise')).default;
      const bcrypt = (await import('bcryptjs')).default;
      kho = await mysql.createConnection(DB_THAT);
      const [kq] = await kho.query(
        "INSERT INTO staff (username, password_hash, full_name, role, is_active) VALUES (?,?,?,'handler',1)",
        [tenDn, bcrypt.hashSync(matKhau, 10), 'Cán bộ thử BUG-075']);
      staffId = kq.insertId;
      await kho.query('DROP TRIGGER IF EXISTS bug075_chan_thu_hoi');

      cong = await taoCongKho(DB_THAT);
      const port = 20000 + Math.floor(Math.random() * 20000);
      goc = `http://127.0.0.1:${port}`;
      con = fork(new URL(mc.tep, import.meta.url), [], {
        cwd: new URL('..', import.meta.url),
        env: {
          ...process.env,
          NODE_ENV: 'development',
          [mc.bienCong]: String(port),
          DB_HOST: '127.0.0.1', DB_PORT: String(cong.port),
          DB_USER: DB_THAT.user, DB_PASSWORD: DB_THAT.password, DB_NAME: DB_THAT.database,
          JWT_SECRET: randomBytes(32).toString('hex'),
          ENCRYPTION_KEY: randomBytes(32).toString('hex'),
          HASH_PEPPER: randomBytes(32).toString('hex'),
        },
        stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
      });
      con.stdout.resume(); con.stderr.resume();
      await choMayChu(goc, con);
    });

    after(async () => {
      con?.kill();
      await cong?.dong();
      try { await kho?.query('DROP TRIGGER IF EXISTS bug075_chan_thu_hoi'); } catch { /* bỏ qua */ }
      await kho?.end();
    });

    /** Đăng nhập thật; kiểm THÀNH CÔNG và có cookie refresh còn sống trong kho */
    async function dangNhap() {
      const r = await goiHttp(goc, '/api/auth/login', { body: { username: tenDn, password: matKhau } });
      assert.equal(r.status, 200, `đăng nhập phải thành công trước khi thử: ${r.status} ${r.text}`);
      assert.ok(r.body?.accessToken, 'thiếu access token');
      assert.ok(r.cookie && r.cookie.length >= 40, 'thiếu cookie refresh thật');
      const [rows] = await kho.query('SELECT revoked FROM refresh_tokens WHERE token_hash = ? AND staff_id = ?',
        [hashRefreshToken(r.cookie), staffId]);
      assert.equal(rows.length, 1); assert.equal(rows[0].revoked, 0);
      return r.cookie;
    }

    const soLogout = async () => {
      const [[{ n }]] = await kho.query(
        "SELECT COUNT(*) AS n FROM staff_activity_logs WHERE action = 'logout' AND staff_id = ?", [staffId]);
      return Number(n);
    };

    test('B1 + B2 — đăng xuất bình thường: 200, xoá cookie, refresh cũ 401, nhật ký logout một lần; cookie lạ/không cookie: 200 y hệt', async () => {
      const raw = await dangNhap();
      const truoc = await soLogout();
      const la = await goiHttp(goc, '/api/auth/logout', { cookie: 'khong-phai-phien-nao' });
      const khong = await goiHttp(goc, '/api/auth/logout');
      const r = await goiHttp(goc, '/api/auth/logout', { cookie: raw });
      for (const x of [la, khong, r]) {
        assert.equal(x.status, 200); assert.equal(x.text, r.text); assert.equal(x.cookie, '');
      }
      assert.equal(baoThanhCong(r), true);
      assert.equal((await goiHttp(goc, '/api/auth/refresh', { cookie: raw })).status, 401);
      assert.equal(await soLogout() - truoc, 1);
    });

    const CA = [
      {
        ma: 'A1', ten: 'kho tắt hẳn (cổng từ chối nối)',
        hong: () => cong.tat(), sua: () => cong.thong(),
      },
      {
        ma: 'A2', ten: 'kho treo (nhận kết nối, không trả lời)',
        hong: async () => cong.treo(), sua: () => cong.thong(),
      },
      {
        ma: 'A3', ten: 'SELECT qua, UPDATE thu hồi lỗi (trigger chặn)',
        hong: () => kho.query(`CREATE TRIGGER bug075_chan_thu_hoi BEFORE UPDATE ON refresh_tokens FOR EACH ROW
                               SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'gia lap BUG-075: UPDATE bi tu choi'`),
        sua: () => kho.query('DROP TRIGGER IF EXISTS bug075_chan_thu_hoi'),
      },
    ];

    for (const ca of CA) {
      test(`${ca.ma} — ${ca.ten}: không báo đăng xuất thành công, không xoá cookie`, { timeout: 90_000 }, async () => {
        const raw = await dangNhap();
        await ca.hong();
        let r;
        try {
          r = await goiHttp(goc, '/api/auth/logout', { cookie: raw, timeoutMs: 60_000 });
        } finally { await ca.sua(); }
        ketQua[ca.ma] = { raw, r };
        /* A4 — kho lên lại: nếu máy chủ đã báo thành công thì refresh cũ PHẢI 401 */
        if (baoThanhCong(r)) {
          const rf = await goiHttp(goc, '/api/auth/refresh', { cookie: raw });
          assert.equal(rf.status, 401,
            `A4 (${ca.ma}): máy chủ báo đăng xuất thành công (${r.status} ${r.text}, cookie bị xoá: ${r.cookie === ''}) ` +
            `nhưng kho lên lại thì refresh bằng cookie cũ ra ${rf.status} ${rf.text.slice(0, 40)}`);
        }
        assert.equal(baoThanhCong(r), false, `${ca.ma}: ${r.status} ${r.text}`);
        assert.equal(r.status, 503);
        assert.equal(r.cookie, undefined, 'chưa thu hồi được thì không được xoá cookie');
      });

      test(`A4 sau ${ca.ma} — kho lên lại: đăng xuất lại bằng cookie đó thì thu hồi, refresh cũ 401`, async () => {
        const daCo = ketQua[ca.ma];
        assert.ok(daCo, `ca ${ca.ma} chưa chạy`);
        const lai = await goiHttp(goc, '/api/auth/logout', { cookie: daCo.raw });
        assert.equal(baoThanhCong(lai), true, `${lai.status} ${lai.text}`);
        const rf = await goiHttp(goc, '/api/auth/refresh', { cookie: daCo.raw });
        assert.equal(rf.status, 401);
      });
    }
  });
}
