/**
 * BUG-077 — MỐC THU HỒI PHIÊN (staff.sessions_valid_from, nang_cap_v9.sql) PHẢI CÓ HIỆU LỰC
 *
 * v9 thêm cột này và hứa "mọi vé cấp TRƯỚC mốc này đều mất hiệu lực — dùng khi nghi lộ mật
 * khẩu". Không mã nào đọc nó: người vận hành đặt mốc giữa sự cố mà không phiên nào bị cắt.
 * Cần gạt duy nhất còn lại là khoá tài khoản — mà khoá rồi mở khoá thì refresh cũ dùng lại được.
 *
 * Kiểm (A7 và các ca thêm của phiên FIX):
 *   · access VÀ refresh cấp trước mốc -> 401 ở cả requireAuth lẫn /refresh, sau tối đa thời
 *     gian đệm trạng thái tài khoản (30 s);
 *   · refresh cũ bị dùng sau mốc thì bị THU HỒI hẳn: xoá mốc rồi cũng không dùng lại được;
 *   · chuỗi refresh đã xoay vòng trước mốc cũng chết;
 *   · mốc chỉ ảnh hưởng đúng cán bộ đó;
 *   · đăng nhập mới sau mốc dùng được; mốc ở tương lai chặn đăng nhập tới khi qua mốc;
 *   · mốc NULL: hành vi cũ, không thêm truy vấn kho nào;
 *   · kho lỗi lúc đọc mốc: chặn (luật 1), giữ 503 của BUG-065.
 *
 * Hai lớp:
 *   I.  Khung SQLite trong bộ nhớ. Đồng hồ NOW() của khung lùi một ngày so với giờ máy: đúng
 *       tình huống giờ kho lệch giờ máy ứng dụng, nên các ca ở đây cũng kiểm phép bù lệch giờ.
 *   II. MySQL 8 THẬT, máy chủ thật (`src/index.js` và `src/may-chu-can-bo.js`). Chỉ chạy khi
 *       đặt KIEM_MYSQL_THAT=1 cùng DB_* trỏ vào CSDL đã nạp lược đồ thật (TRON_BO + v6..v43, v45).
 *       Kiểm đăng nhập THÀNH CÔNG (200, có cookie refresh sống trong kho) trước khi đặt mốc —
 *       giới hạn đăng nhập theo IP từng làm hỏng bằng chứng của phiên rà soát. Mỗi máy chủ
 *       đăng nhập đúng 5 lần (trần loginLimiter 5 lần / 15 phút / IP).
 */
import { test, describe, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import express from 'express';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import { datBienMoiTruongHopLe } from './helpers-test.js';
import { BO_QUA, dungCsdl, norm } from './khung-sqlite.js';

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
const { hashRefreshToken, signAccessToken } = await import('../src/lib/token.js');
const { xoaDemTrangThai } = await import('../src/middleware/auth.js');
const { default: authRouter } = await import('../src/routes/auth.js');

function cookieRefresh(res) {
  for (const c of res.headers.getSetCookie()) {
    const m = c.match(/^refreshToken=([^;]*)/);
    if (m) return m[1];
  }
  return undefined;
}

async function goiHttp(goc, duong, { cookie, ve, method = 'POST', body } = {}) {
  const res = await fetch(`${goc}${duong}`, {
    method,
    headers: {
      ...(cookie !== undefined ? { Cookie: `refreshToken=${cookie}` } : {}),
      ...(ve ? { Authorization: `Bearer ${ve}` } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(30_000),
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* để trống */ }
  return { status: res.status, body: json, text, cookie: cookieRefresh(res) };
}

const ngu = (ms) => new Promise((ok) => setTimeout(ok, ms));

/* ======================================================================== */
/* I. Khung SQLite trong bộ nhớ                                              */
/* ======================================================================== */

describe('lớp I — khung SQLite (giờ kho lệch giờ máy một ngày)', { skip: BO_QUA }, () => {
  const THEM = [
    'ALTER TABLE staff ADD COLUMN password_hash TEXT',
    'ALTER TABLE staff ADD COLUMN failed_attempts INT DEFAULT 0',
    'ALTER TABLE staff ADD COLUMN locked_until TEXT',
    'ALTER TABLE staff ADD COLUMN last_login TEXT',
    `CREATE TABLE refresh_tokens (id INTEGER PRIMARY KEY, staff_id INT, token_hash TEXT, expires_at TEXT,
       revoked INT DEFAULT 0, created_at TEXT DEFAULT (NOW()),
       ho_token TEXT, xoay_luc TEXT, ho_da_thu_hoi INT NOT NULL DEFAULT 0)`   /* v46, BUG-081 */,
  ];
  const CB = { id: 4, username: 'cb4', role: 'handler', full_name: 'Cán bộ Bốn' };
  const CB5 = { id: 5, username: 'cb5', role: 'handler', full_name: 'Cán bộ Năm' };
  let ctl; let sv; let goc; let queryThat; const nowThat = Date.now;

  before(async () => {
    ctl = dungCsdl(pool, { themCau: THEM });
    /* Khung chung có thể đã có cột mốc (lược đồ v9) — thêm nếu chưa có */
    const cot = ctl.db.prepare("SELECT 1 FROM pragma_table_info('staff') WHERE name = 'sessions_valid_from'").get();
    if (!cot) ctl.db.exec('ALTER TABLE staff ADD COLUMN sessions_valid_from TEXT');
    const bcrypt = (await import('bcryptjs')).default;
    ctl.db.prepare('UPDATE staff SET password_hash = ? WHERE id = 4').run(bcrypt.hashSync('MatKhau#Thu2026', 4));
    queryThat = pool.query;
    const app = express();
    app.use(express.json());
    app.use(cookieParser());
    app.use('/api/auth', authRouter);
    sv = app.listen(0);
    goc = `http://127.0.0.1:${sv.address().port}`;
  });
  after(() => { Date.now = nowThat; pool.query = queryThat; sv?.close(); });
  beforeEach(() => {
    Date.now = nowThat; pool.query = queryThat; xoaDemTrangThai();
    ctl.db.exec('UPDATE staff SET sessions_valid_from = NULL, is_active = 1');
  });

  /** Giờ kho (NOW() của khung) lệch `giay` giây, dạng DATETIME */
  const gioKho = (giay = 0) => norm(new Date(ctl.dongHo + giay * 1000));
  const datMoc = (id, giay) => ctl.db.prepare('UPDATE staff SET sessions_valid_from = ? WHERE id = ?')
    .run(giay === null ? null : gioKho(giay), id);
  /** Access token cấp `giayTruoc` giây trước (theo giờ máy ứng dụng) */
  function veLuc(staff, giayTruoc = 0) {
    const goc0 = Date.now;
    Date.now = () => goc0() - giayTruoc * 1000;
    try { return signAccessToken(staff); } finally { Date.now = goc0; }
  }
  /** Refresh token lưu trong kho, tạo lúc giờ kho + `giay` */
  function phien(staffId, giay = 0) {
    const raw = randomBytes(40).toString('hex');
    /* ho_token: mọi token cấp sau v46 đều có họ (BUG-081) */
    ctl.db.prepare('INSERT INTO refresh_tokens (staff_id, token_hash, expires_at, created_at, ho_token) VALUES (?,?,?,?,?)')
      .run(staffId, hashRefreshToken(raw), '2099-01-01 00:00:00', gioKho(giay), randomBytes(32).toString('hex'));
    return raw;
  }
  const daThuHoi = (raw) => ctl.db.prepare('SELECT revoked FROM refresh_tokens WHERE token_hash = ?')
    .get(hashRefreshToken(raw)).revoked === 1;
  /** Đẩy đồng hồ máy ứng dụng đi `giay` giây — để đệm trạng thái tài khoản (30 s) hết hạn */
  const troiGio = (giay) => { const g = Date.now; Date.now = () => g() + giay * 1000; };

  test('A7 — access cấp trước mốc: 401 ở requireAuth sau khi đệm 30 s hết hạn', async () => {
    const ve = veLuc(CB, 60);
    assert.equal((await goiHttp(goc, '/api/auth/me', { ve, method: 'GET' })).status, 200);
    datMoc(4, 0);
    troiGio(31);
    const r = await goiHttp(goc, '/api/auth/me', { ve, method: 'GET' });
    assert.equal(r.status, 401, `access cấp trước mốc vẫn dùng được: ${r.status} ${r.text}`);
  });

  test('A7 — refresh cấp trước mốc: 401 ở /refresh, và bị thu hồi luôn — xoá mốc cũng không dùng lại được', async () => {
    const raw = phien(4, -60);
    datMoc(4, 0);
    const r = await goiHttp(goc, '/api/auth/refresh', { cookie: raw });
    assert.equal(r.status, 401, `refresh cấp trước mốc vẫn đổi được access: ${r.status} ${r.text}`);
    assert.equal(daThuHoi(raw), true, 'refresh cũ bị dùng sau mốc phải bị thu hồi trong kho');
    datMoc(4, null);
    assert.equal((await goiHttp(goc, '/api/auth/refresh', { cookie: raw })).status, 401);
  });

  test('chuỗi refresh đã xoay vòng trước mốc cũng chết (cả access cấp từ lần xoay)', async () => {
    const goc1 = phien(4, -120);
    const xoay = await goiHttp(goc, '/api/auth/refresh', { cookie: goc1 });
    assert.equal(xoay.status, 200, xoay.text);
    assert.ok(xoay.cookie && xoay.cookie.length >= 40);
    datMoc(4, 0);
    troiGio(31);
    const me = await goiHttp(goc, '/api/auth/me', { ve: xoay.body.accessToken, method: 'GET' });
    assert.equal(me.status, 401, `access từ lần xoay trước mốc vẫn dùng được: ${me.status}`);
    const r = await goiHttp(goc, '/api/auth/refresh', { cookie: xoay.cookie });
    assert.equal(r.status, 401, `refresh đã xoay vòng trước mốc vẫn dùng được: ${r.status} ${r.text}`);
    assert.equal(daThuHoi(xoay.cookie), true);
  });

  test('mốc chỉ ảnh hưởng đúng cán bộ đó', async () => {
    const ve5 = veLuc(CB5, 60); const raw5 = phien(5, -60);
    datMoc(4, 0);
    troiGio(31);
    assert.equal((await goiHttp(goc, '/api/auth/me', { ve: ve5, method: 'GET' })).status, 200);
    const r = await goiHttp(goc, '/api/auth/refresh', { cookie: raw5 });
    assert.equal(r.status, 200, r.text);
    assert.equal((await goiHttp(goc, '/api/auth/me', { ve: veLuc(CB, 60), method: 'GET' })).status, 401);
  });

  test('phiên cấp SAU mốc dùng được (access và refresh); phiên cấp trước vẫn chết', async () => {
    datMoc(4, -10);
    assert.equal((await goiHttp(goc, '/api/auth/me', { ve: veLuc(CB, 0), method: 'GET' })).status, 200);
    xoaDemTrangThai();
    assert.equal((await goiHttp(goc, '/api/auth/me', { ve: veLuc(CB, 30), method: 'GET' })).status, 401);
    assert.equal((await goiHttp(goc, '/api/auth/refresh', { cookie: phien(4, 0) })).status, 200);
    assert.equal((await goiHttp(goc, '/api/auth/refresh', { cookie: phien(4, -30) })).status, 401);
  });

  test('đăng nhập: mốc ở tương lai chặn, không cấp phiên; mốc đã qua thì đăng nhập được và phiên mới dùng được', async () => {
    const veVaoCua = jwt.sign({ purpose: 'cong_vao' }, process.env.JWT_SECRET, { expiresIn: '6h' });
    const body = { username: 'cb4', password: 'MatKhau#Thu2026', veVaoCua };
    const soPhien = () => ctl.db.prepare('SELECT COUNT(*) AS n FROM refresh_tokens WHERE staff_id = 4').get().n;
    datMoc(4, 60);
    const truoc = soPhien();
    const chan = await goiHttp(goc, '/api/auth/login', { body });
    assert.notEqual(chan.status, 200, `mốc ở tương lai mà vẫn đăng nhập được: ${chan.text.slice(0, 80)}`);
    assert.equal(chan.cookie, undefined);
    assert.equal(soPhien(), truoc, 'không được cấp refresh token khi đang bị thu hồi');
    datMoc(4, -10);
    const ok = await goiHttp(goc, '/api/auth/login', { body });
    assert.equal(ok.status, 200, ok.text);
    assert.ok(ok.cookie && ok.cookie.length >= 40);
    assert.equal((await goiHttp(goc, '/api/auth/me', { ve: ok.body.accessToken, method: 'GET' })).status, 200);
    assert.equal((await goiHttp(goc, '/api/auth/refresh', { cookie: ok.cookie })).status, 200);
  });

  test('mốc NULL: /me và /refresh như cũ, không thêm truy vấn kho nào', async () => {
    const dem = []; pool.query = async (sql, p) => { dem.push(sql); return queryThat(sql, p); };
    const me = await goiHttp(goc, '/api/auth/me', { ve: veLuc(CB, 60), method: 'GET' });
    assert.equal(me.status, 200);
    assert.equal(dem.length, 2, `requireAuth (đệm trống) phải đúng 2 truy vấn như trước: ${dem.join(' | ')}`);
    dem.length = 0;
    const rf = await goiHttp(goc, '/api/auth/refresh', { cookie: phien(4, -60) });
    assert.equal(rf.status, 200);
    assert.equal(dem.length, 3, `/refresh phải đúng 3 truy vấn như trước: ${dem.join(' | ')}`);
  });

  test('kho lỗi lúc đọc mốc: không cho qua — 503 (BUG-065) ở requireAuth, không 200 ở /refresh', async () => {
    const ve = veLuc(CB, 60); const raw = phien(4, -60);
    pool.query = async () => { throw Object.assign(new Error('connect ECONNREFUSED 127.0.0.1:3306'), { code: 'ECONNREFUSED' }); };
    const me = await goiHttp(goc, '/api/auth/me', { ve, method: 'GET' });
    const rf = await goiHttp(goc, '/api/auth/refresh', { cookie: raw });
    pool.query = queryThat;
    assert.equal(me.status, 503, me.text);
    assert.notEqual(rf.status, 200);
  });

  test('refresh đang chạy dở lúc đặt mốc (trọng tài P188 vòng 2): không cấp ra chuỗi phiên sống sau mốc', async () => {
    const raw = phien(4, -60);
    /* Mốc được đặt đúng lúc /refresh đã đọc phiên gốc (chưa có mốc) nhưng chưa ghi phiên mới */
    pool.query = async (sql, p) => {
      if (/^\s*INSERT INTO refresh_tokens/i.test(String(sql))) datMoc(4, -5);
      return queryThat(sql, p);
    };
    const r = await goiHttp(goc, '/api/auth/refresh', { cookie: raw });
    pool.query = queryThat;
    if (r.status === 200) {
      troiGio(31);
      const me = await goiHttp(goc, '/api/auth/me', { ve: r.body.accessToken, method: 'GET' });
      const tiep = await goiHttp(goc, '/api/auth/refresh', { cookie: r.cookie });
      assert.equal(tiep.status, 401, `phiên gốc cấp trước mốc mà chuỗi xoay vòng sống tiếp sau mốc: refresh ${tiep.status}, /me ${me.status}`);
      assert.equal(me.status, 401, `access cấp từ lượt refresh chạy dở vẫn dùng được: ${me.status}`);
    }
    assert.equal(daThuHoi(raw), true);
  });

  test('B3 — khoá tài khoản vẫn chặn (≤ 30 s)', async () => {
    const ve = veLuc(CB, 60);
    assert.equal((await goiHttp(goc, '/api/auth/me', { ve, method: 'GET' })).status, 200);
    ctl.db.exec('UPDATE staff SET is_active = 0 WHERE id = 4');
    troiGio(31);
    assert.equal((await goiHttp(goc, '/api/auth/me', { ve, method: 'GET' })).status, 401);
  });
});

/* ======================================================================== */
/* II. MySQL 8 thật, máy chủ thật                                            */
/* ======================================================================== */

async function choMayChu(goc, con) {
  for (let i = 0; i < 100; i += 1) {
    if (con.exitCode !== null) throw new Error(`máy chủ đã thoát (mã ${con.exitCode})`);
    try {
      const r = await fetch(`${goc}/api/auth/logout`, { method: 'POST', signal: AbortSignal.timeout(1000) });
      if (r.status === 200) return;
    } catch { /* chưa nghe cổng */ }
    await ngu(200);
  }
  throw new Error('máy chủ không lên sau 20 giây');
}

const MAY_CHU = [
  { ten: 'src/index.js', tep: '../src/index.js', bienCong: 'PORT' },
  { ten: 'src/may-chu-can-bo.js', tep: '../src/may-chu-can-bo.js', bienCong: 'ADMIN_PORT' },
];

for (const mc of MAY_CHU) {
  describe(`lớp II — MySQL 8 thật, ${mc.ten}`, { skip: BO_QUA_MYSQL }, () => {
    let kho; let con; let goc; const id = {};
    const hau = `${mc.bienCong.toLowerCase()}_${Date.now().toString(36)}`;
    const TEN = { a: `cb077a_${hau}`, b: `cb077b_${hau}` };
    const matKhau = 'MatKhau#Thu2026';
    const giu = {};

    before(async () => {
      const mysql = (await import('mysql2/promise')).default;
      const bcrypt = (await import('bcryptjs')).default;
      kho = await mysql.createConnection(DB_THAT);
      for (const k of ['a', 'b']) {
        const [kq] = await kho.query(
          "INSERT INTO staff (username, password_hash, full_name, role, is_active) VALUES (?,?,?,'handler',1)",
          [TEN[k], bcrypt.hashSync(matKhau, 10), `Cán bộ thử BUG-077 ${k}`]);
        id[k] = kq.insertId;
      }
      const port = 20000 + Math.floor(Math.random() * 20000);
      goc = `http://127.0.0.1:${port}`;
      con = fork(new URL(mc.tep, import.meta.url), [], {
        cwd: new URL('..', import.meta.url),
        env: {
          ...process.env,
          NODE_ENV: 'development',
          [mc.bienCong]: String(port),
          DB_HOST: DB_THAT.host, DB_PORT: String(DB_THAT.port),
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
      await kho?.end();
    });

    const datMoc = (k, bieuThuc) => kho.query(`UPDATE staff SET sessions_valid_from = ${bieuThuc} WHERE id = ?`, [id[k]]);
    const revoked = async (raw) => {
      const [r] = await kho.query('SELECT revoked FROM refresh_tokens WHERE token_hash = ?', [hashRefreshToken(raw)]);
      return r[0]?.revoked;
    };
    /** Đăng nhập thật; kiểm THÀNH CÔNG và có cookie refresh sống trong kho */
    async function dangNhap(k) {
      const r = await goiHttp(goc, '/api/auth/login', { body: { username: TEN[k], password: matKhau } });
      assert.equal(r.status, 200, `đăng nhập phải thành công: ${r.status} ${r.text}`);
      assert.ok(r.body?.accessToken, 'thiếu access token');
      assert.ok(r.cookie && r.cookie.length >= 40, 'thiếu cookie refresh thật');
      assert.equal(await revoked(r.cookie), 0);
      return { ve: r.body.accessToken, raw: r.cookie };
    }

    test('chuẩn bị — hai cán bộ đăng nhập thật; A xoay vòng refresh một lần; mọi thứ 200', async () => {
      giu.a = await dangNhap('a');
      giu.b = await dangNhap('b');
      for (const k of ['a', 'b']) {
        assert.equal((await goiHttp(goc, '/api/auth/me', { ve: giu[k].ve, method: 'GET' })).status, 200);
      }
      const xoay = await goiHttp(goc, '/api/auth/refresh', { cookie: giu.a.raw });
      assert.equal(xoay.status, 200, xoay.text);
      giu.aXoay = { ve: xoay.body.accessToken, raw: xoay.cookie };
    });

    test('A7 — đặt mốc NOW(), chờ hết đệm 30 s: access (cả bản từ lần xoay) 401, refresh 401 và bị thu hồi luôn', { timeout: 60_000 }, async () => {
      assert.ok(giu.aXoay, 'ca chuẩn bị chưa chạy');
      await ngu(1100);   // phiên cấp ở ca trước nằm hẳn trong giây trước mốc
      await datMoc('a', 'NOW()');
      await ngu(31_000);
      for (const ve of [giu.a.ve, giu.aXoay.ve]) {
        const r = await goiHttp(goc, '/api/auth/me', { ve, method: 'GET' });
        assert.equal(r.status, 401, `access cấp trước mốc vẫn dùng được: ${r.status} ${r.text}`);
        assert.equal((await goiHttp(goc, '/api/admin/submissions', { ve, method: 'GET' })).status, 401);
      }
      const rf = await goiHttp(goc, '/api/auth/refresh', { cookie: giu.aXoay.raw });
      assert.equal(rf.status, 401, `refresh cấp trước mốc vẫn dùng được: ${rf.status} ${rf.text}`);
      assert.equal(await revoked(giu.aXoay.raw), 1);
      await datMoc('a', 'NULL');
      assert.equal((await goiHttp(goc, '/api/auth/refresh', { cookie: giu.aXoay.raw })).status, 401,
        'xoá mốc rồi refresh cũ vẫn phải chết');
    });

    test('mốc của A không đụng B', async () => {
      assert.ok(giu.b, 'ca chuẩn bị chưa chạy');
      assert.equal((await goiHttp(goc, '/api/auth/me', { ve: giu.b.ve, method: 'GET' })).status, 200);
      const xoay = await goiHttp(goc, '/api/auth/refresh', { cookie: giu.b.raw });
      assert.equal(xoay.status, 200, xoay.text);
      giu.bXoay = { ve: xoay.body.accessToken, raw: xoay.cookie };
    });

    /* Trọng tài P188: cột DATETIME ghi NOW() theo múi giờ PHIÊN của người đặt mốc, máy chủ đọc
       theo múi giờ phiên của nó — người vận hành dùng công cụ đặt phiên UTC-7 thì mốc lùi 7 giờ
       về quá khứ, không phiên nào bị cắt (lại đúng lỗi gốc). Cần nang_cap_v45.sql. */
    test('mốc đặt từ phiên MySQL KHÁC múi giờ máy chủ vẫn có hiệu lực, đúng thời điểm (v45)', { timeout: 60_000 }, async () => {
      assert.ok(giu.bXoay, 'ca trước chưa chạy');
      const mysql = (await import('mysql2/promise')).default;
      const vanHanh = await mysql.createConnection(DB_THAT);
      try {
        await ngu(1100);
        await vanHanh.query("SET time_zone = '-07:00'");
        await vanHanh.query('UPDATE staff SET sessions_valid_from = NOW() WHERE id = ?', [id.b]);
        await ngu(31_000);
        const me = await goiHttp(goc, '/api/auth/me', { ve: giu.bXoay.ve, method: 'GET' });
        assert.equal(me.status, 401, `mốc đặt từ phiên UTC-7: access cấp trước mốc vẫn dùng được (${me.status})`);
        const rf = await goiHttp(goc, '/api/auth/refresh', { cookie: giu.bXoay.raw });
        assert.equal(rf.status, 401, `mốc đặt từ phiên UTC-7: refresh cấp trước mốc vẫn dùng được (${rf.status})`);
        /* Chiều ngược: phiên UTC+7 đặt NOW() — mốc không được hiểu thành 7 giờ sau (chặn đăng nhập
           cả buổi). Chạy đúng biểu thức chặn đăng nhập của /login trên phiên mặc định như máy chủ. */
        await vanHanh.query("SET time_zone = '+07:00'");
        await vanHanh.query('UPDATE staff SET sessions_valid_from = NOW() WHERE id = ?', [id.b]);
        await ngu(3_500);
        const [[{ dang }]] = await kho.query(
          `SELECT (sessions_valid_from IS NOT NULL AND sessions_valid_from >= NOW() - INTERVAL 2 SECOND) AS dang
           FROM staff WHERE id = ?`, [id.b]);
        assert.equal(Number(dang), 0, 'mốc đặt từ phiên UTC+7 bị hiểu thành thời điểm tương lai: đăng nhập bị chặn nhiều giờ');
      } finally {
        await vanHanh.query('UPDATE staff SET sessions_valid_from = NULL WHERE id = ?', [id.b]);
        await vanHanh.end();
      }
    });

    test('đăng nhập mới sau mốc dùng được; mốc ở tương lai chặn đăng nhập tới khi qua mốc', { timeout: 60_000 }, async () => {
      await datMoc('a', 'NOW() - INTERVAL 5 SECOND');   // mốc đã qua, vẫn còn đặt
      const moi = await dangNhap('a');
      assert.equal((await goiHttp(goc, '/api/auth/me', { ve: moi.ve, method: 'GET' })).status, 200);
      const [[{ n: truoc }]] = await kho.query('SELECT COUNT(*) AS n FROM refresh_tokens WHERE staff_id = ?', [id.a]);
      await datMoc('a', 'NOW() + INTERVAL 4 SECOND');
      const chan = await goiHttp(goc, '/api/auth/login', { body: { username: TEN.a, password: matKhau } });
      assert.notEqual(chan.status, 200, `mốc ở tương lai mà vẫn đăng nhập được: ${chan.text.slice(0, 80)}`);
      assert.equal(chan.cookie, undefined);
      const [[{ n: sau }]] = await kho.query('SELECT COUNT(*) AS n FROM refresh_tokens WHERE staff_id = ?', [id.a]);
      assert.equal(Number(sau), Number(truoc), 'không được cấp refresh token khi đang bị thu hồi');
      await ngu(8_000);
      const lai = await dangNhap('a');
      assert.equal((await goiHttp(goc, '/api/auth/me', { ve: lai.ve, method: 'GET' })).status, 200);
      const xoayLai = await goiHttp(goc, '/api/auth/refresh', { cookie: lai.raw });
      assert.equal(xoayLai.status, 200, xoayLai.text);
      giu.aLai = { ve: xoayLai.body.accessToken, raw: xoayLai.cookie };
      await datMoc('a', 'NULL');
    });

    test('refresh đang chạy dở lúc đặt mốc (kho chậm — khoá bảng): không cấp ra chuỗi phiên sống sau mốc', { timeout: 60_000 }, async () => {
      assert.ok(giu.aLai, 'ca trước chưa chạy');
      const mysql = (await import('mysql2/promise')).default;
      const khoa = await mysql.createConnection(DB_THAT);
      let dangBay;
      try {
        await ngu(1100);
        await khoa.query('LOCK TABLES refresh_tokens READ');
        dangBay = goiHttp(goc, '/api/auth/refresh', { cookie: giu.aLai.raw });   // đọc được, ghi thì chờ khoá
        await ngu(700);
        await datMoc('a', 'NOW()');
        await ngu(3_000);
      } finally {
        await khoa.query('UNLOCK TABLES');
        await khoa.end();
      }
      const r = await dangBay;
      if (r.status === 200) {
        const tiep = await goiHttp(goc, '/api/auth/refresh', { cookie: r.cookie });
        assert.equal(tiep.status, 401, `phiên gốc cấp trước mốc mà chuỗi xoay vòng sống tiếp sau mốc: ${tiep.status} ${tiep.text}`);
      }
      assert.equal(await revoked(giu.aLai.raw), 1);
      await datMoc('a', 'NULL');
    });
  });
}

/* ======================================================================== */
/* III. Tệp nâng cấp v45 (không cần MySQL)                                   */
/* ======================================================================== */

test('nang_cap_v45.sql: đổi mốc thu hồi sang TIMESTAMP, chạy lại được, không tự chọn database', async () => {
  const { readFile } = await import('node:fs/promises');
  const sql = await readFile(new URL('../../database/nang_cap_v45.sql', import.meta.url), 'utf8');
  assert.match(sql, /MODIFY COLUMN sessions_valid_from TIMESTAMP NULL DEFAULT NULL/);
  assert.match(sql, /WHEN @kieu = 'timestamp' THEN/, 'đã là TIMESTAMP thì bỏ qua (chạy lại không sao)');
  assert.doesNotMatch(sql, /^\s*USE\s/im);
  assert.doesNotMatch(sql, /DROP\s+(TABLE|COLUMN)/i);
  assert.match(sql, /^SET NAMES utf8mb4;/);
});
