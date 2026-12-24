/**
 * BUG-081 — ĐĂNG XUẤT PHẢI THU HỒI CẢ CHUỖI REFRESH TOKEN ĐÃ XOAY VÒNG CỦA LẦN ĐĂNG NHẬP ĐÓ
 *
 * Kịch bản gốc: kẻ gian có bản sao cookie refresh, làm mới trước (chuỗi token tiếp theo nằm
 * trong tay kẻ gian), cán bộ đăng xuất bằng token cũ đã bị xoay -> máy chủ báo thành công mà
 * token mới của kẻ gian vẫn làm mới được tới 30 ngày.
 *
 * Kiểm (Phần 1 của hồ sơ lỗi):
 *   A1. nạn nhân đăng xuất bằng token đã bị xoay -> cả họ token (mọi token sinh ra từ cùng một
 *       lần đăng nhập) mất hiệu lực;
 *   A2. token đã bị xoay mà vẫn đem đi làm mới (ngoài khoảng ân hạn ngắn) -> thu hồi cả họ, ghi
 *       nhật ký; cả hai chiều (kẻ gian dùng lại, hoặc nạn nhân dùng lại sau khi kẻ gian xoay);
 *   A3. cả `src/index.js` và `src/may-chu-can-bo.js` (lớp II);
 *   B1. làm mới liên tiếp bình thường không bị đá; hai tab làm mới cùng lúc không tự đá nhau;
 *   B2. đăng xuất ở thiết bị này không đá thiết bị khác của cùng cán bộ;
 *   B3. kho lỗi lúc đăng xuất -> 503, không xoá cookie (BUG-075) — tệp dang-xuat-kho-loi.test.js
 *       giữ; ở đây thêm một ca cho đúng câu thu hồi theo họ.
 *
 * Hai lớp:
 *   I.  Khung SQLite trong bộ nhớ (đồng hồ kho đẩy được: không phải chờ hết ân hạn thật).
 *   II. MySQL 8 THẬT, máy chủ thật. Chỉ chạy khi KIEM_MYSQL_THAT=1 cùng DB_* trỏ vào CSDL đã nạp
 *       lược đồ thật (TRON_BO + v6..v46). Mỗi máy chủ đăng nhập đúng 5 lần (trần loginLimiter
 *       5 lần / 15 phút / IP) và mỗi lần đều kiểm 200 kèm cookie refresh sống trong kho.
 */
import { test, describe, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import express from 'express';
import cookieParser from 'cookie-parser';
import { datBienMoiTruongHopLe } from './helpers-test.js';
import { BO_QUA, dungCsdl } from './khung-sqlite.js';

const DB_THAT = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'hop_thu_an_ninh_so',
};
const BO_QUA_MYSQL = process.env.KIEM_MYSQL_THAT === '1' ? false
  : 'đặt KIEM_MYSQL_THAT=1 và DB_* (CSDL MySQL 8 đã nạp lược đồ thật) để chạy trên kho thật';

/* Lâu hơn khoảng ân hạn của máy chủ cho token vừa bị xoay (giây) — xem routes/auth.js */
const QUA_AN_HAN_MS = 11_500;

datBienMoiTruongHopLe();

const { pool } = await import('../src/db.js');
const { hashRefreshToken } = await import('../src/lib/token.js');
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
const lamMoi = (goc, cookie) => goiHttp(goc, '/api/auth/refresh', { cookie });
const dangXuat = (goc, cookie) => goiHttp(goc, '/api/auth/logout', { cookie });

/* ======================================================================== */
/* I. Khung SQLite trong bộ nhớ                                              */
/* ======================================================================== */

describe('lớp I — khung SQLite', { skip: BO_QUA }, () => {
  const THEM = [
    `CREATE TABLE refresh_tokens (id INTEGER PRIMARY KEY, staff_id INT, token_hash TEXT, expires_at TEXT,
       revoked INT DEFAULT 0, created_at TEXT DEFAULT (NOW()),
       ho_token TEXT, xoay_luc TEXT, ho_da_thu_hoi INT NOT NULL DEFAULT 0)`,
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
  after(() => { pool.query = queryThat; sv?.close(); });
  beforeEach(() => { pool.query = queryThat; });

  /** Một lần đăng nhập: token gốc của một họ mới (đúng như /login ghi) */
  function dangNhapGia(staffId = 4) {
    const raw = randomBytes(40).toString('hex');
    ctl.db.prepare('INSERT INTO refresh_tokens (staff_id, token_hash, expires_at, ho_token) VALUES (?,?,?,?)')
      .run(staffId, hashRefreshToken(raw), '2099-01-01 00:00:00', randomBytes(32).toString('hex'));
    return raw;
  }
  const song = (raw) => ctl.db.prepare('SELECT revoked FROM refresh_tokens WHERE token_hash = ?')
    .get(hashRefreshToken(raw))?.revoked === 0;
  /** Đẩy đồng hồ kho qua hết khoảng ân hạn */
  const quaAnHan = () => ctl.troiQua(1);
  const soDong = (hanhDong) => ctl.db.prepare('SELECT COUNT(*) AS n FROM staff_activity_logs WHERE action = ?')
    .get(hanhDong).n;

  test('A1 — kẻ gian làm mới bằng bản sao, nạn nhân đăng xuất bằng token cũ: token mới của kẻ gian chết', async () => {
    const t1 = dangNhapGia();
    const keGian = await lamMoi(goc, t1);
    assert.equal(keGian.status, 200, keGian.text);
    const out = await dangXuat(goc, t1);
    assert.equal(out.status, 200);
    const tiep = await lamMoi(goc, keGian.cookie);
    assert.equal(tiep.status, 401, `nạn nhân đã đăng xuất mà token của kẻ gian vẫn làm mới được: ${tiep.status}`);
    assert.equal(song(keGian.cookie), false);
  });

  test('A1 — đăng xuất bằng token giữa chuỗi (đã xoay nhiều lần) cũng thu hồi token cuối', async () => {
    const t1 = dangNhapGia();
    const t2 = (await lamMoi(goc, t1)).cookie;
    const t3 = (await lamMoi(goc, t2)).cookie;
    assert.ok(song(t3));
    assert.equal((await dangXuat(goc, t2)).status, 200);
    assert.equal(song(t3), false, 'token cuối chuỗi vẫn sống sau khi đăng xuất bằng token giữa chuỗi');
    assert.equal((await lamMoi(goc, t3)).status, 401);
  });

  test('A2 — kẻ gian dùng lại token đã bị nạn nhân xoay (quá ân hạn): thu hồi cả họ, ghi nhật ký', async () => {
    const t1 = dangNhapGia();
    const nanNhan = await lamMoi(goc, t1);
    assert.equal(nanNhan.status, 200);
    quaAnHan();
    const truoc = soDong('dung_lai_phien');
    const keGian = await lamMoi(goc, t1);
    assert.equal(keGian.status, 401);
    assert.equal(song(nanNhan.cookie), false, 'dùng lại token đã xoay mà họ token không bị thu hồi');
    assert.equal(soDong('dung_lai_phien'), truoc + 1, 'không ghi nhật ký phát hiện dùng lại');
  });

  test('A2 — kẻ gian xoay trước, nạn nhân dùng lại token cũ (quá ân hạn): token của kẻ gian chết', async () => {
    const t1 = dangNhapGia();
    const keGian = await lamMoi(goc, t1);
    assert.equal(keGian.status, 200);
    quaAnHan();
    assert.equal((await lamMoi(goc, t1)).status, 401);
    assert.equal((await lamMoi(goc, keGian.cookie)).status, 401, 'token của kẻ gian vẫn làm mới được');
  });

  test('A2 — dùng lại TRONG ân hạn không được cấp gì (không cookie, không vé)', async () => {
    const t1 = dangNhapGia();
    const nanNhan = await lamMoi(goc, t1);
    assert.equal(nanNhan.status, 200);
    const lai = await lamMoi(goc, t1);
    assert.notEqual(lai.status, 200);
    assert.equal(lai.cookie, undefined);
    assert.equal(lai.body?.accessToken, undefined);
  });

  test('B1 — làm mới liên tiếp không bị đá; hai tab cùng lúc không tự đá nhau', async () => {
    let t = dangNhapGia();
    for (let i = 0; i < 4; i += 1) {
      const r = await lamMoi(goc, t);
      assert.equal(r.status, 200, `lần làm mới thứ ${i + 1}: ${r.text}`);
      t = r.cookie;
    }
    const [a, b] = await Promise.all([lamMoi(goc, t), lamMoi(goc, t)]);
    const thang = [a, b].filter((r) => r.status === 200);
    const thua = [a, b].filter((r) => r.status !== 200);
    assert.equal(thang.length, 1, `${a.status} ${b.status}`);
    /* Tab thua (cùng trình duyệt: hộp cookie đã có token của tab thắng) thử lại bằng token mới */
    assert.equal(thua[0].body?.code, 'PHIEN_VUA_XOAY', `tab thua phải được báo thử lại: ${thua[0].text}`);
    const tabThua = await lamMoi(goc, thang[0].cookie);
    assert.equal(tabThua.status, 200, 'hai tab làm mới cùng lúc mà phiên bị thu hồi');
    /* Tab thua lỡ gửi lại token cũ trong ân hạn: vẫn không đá */
    assert.equal((await lamMoi(goc, thang[0].cookie)).body?.code, 'PHIEN_VUA_XOAY');
    assert.equal((await lamMoi(goc, tabThua.cookie)).status, 200);
  });

  test('B2 — đăng xuất ở thiết bị X không đá thiết bị Y của cùng cán bộ', async () => {
    const x = dangNhapGia(5);
    const y = dangNhapGia(5);
    const x2 = (await lamMoi(goc, x)).cookie;
    assert.equal((await dangXuat(goc, x2)).status, 200);
    assert.equal(song(x2), false);
    assert.equal((await lamMoi(goc, y)).status, 200, 'đăng xuất ở X đá luôn Y');
  });

  test('B3 — câu thu hồi theo họ lỗi: 503, không xoá cookie, không thu hồi gì; gỡ lỗi rồi đăng xuất lại được', async () => {
    const t1 = dangNhapGia();
    const t2 = (await lamMoi(goc, t1)).cookie;
    pool.query = async (sql, p) => {
      if (/^\s*UPDATE refresh_tokens/i.test(sql)) {
        throw Object.assign(new Error('Lock wait timeout exceeded'), { code: 'ER_LOCK_WAIT_TIMEOUT' });
      }
      return queryThat.call(pool, sql, p);
    };
    let r;
    try { r = await dangXuat(goc, t1); } finally { pool.query = queryThat; }
    assert.notEqual(r.status, 200);
    assert.equal(r.status, 503);
    assert.equal(r.cookie, undefined);
    assert.ok(song(t2));
    assert.equal((await dangXuat(goc, t1)).status, 200);
    assert.equal(song(t2), false);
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
    let kho; let con; let goc; let staffId;
    const TEN = `cb081_${mc.bienCong.toLowerCase()}_${Date.now().toString(36)}`;
    const matKhau = 'MatKhau#Thu2026';

    before(async () => {
      const mysql = (await import('mysql2/promise')).default;
      const bcrypt = (await import('bcryptjs')).default;
      kho = await mysql.createConnection(DB_THAT);
      const [kq] = await kho.query(
        "INSERT INTO staff (username, password_hash, full_name, role, is_active) VALUES (?,?,?,'handler',1)",
        [TEN, bcrypt.hashSync(matKhau, 10), 'Cán bộ thử BUG-081']);
      staffId = kq.insertId;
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

    const revoked = async (raw) => {
      const [r] = await kho.query('SELECT revoked FROM refresh_tokens WHERE token_hash = ?', [hashRefreshToken(raw)]);
      return Number(r[0]?.revoked);
    };
    /** Đăng nhập thật; kiểm THÀNH CÔNG và có cookie refresh sống trong kho */
    async function dangNhap() {
      const r = await goiHttp(goc, '/api/auth/login', { body: { username: TEN, password: matKhau } });
      assert.equal(r.status, 200, `đăng nhập phải thành công: ${r.status} ${r.text}`);
      assert.ok(r.body?.accessToken, 'thiếu access token');
      assert.ok(r.cookie && r.cookie.length >= 40, 'thiếu cookie refresh thật');
      assert.equal(await revoked(r.cookie), 0);
      return r.cookie;
    }

    test('A1 — bằng chứng gốc: kẻ gian làm mới bằng bản sao cookie, nạn nhân đăng xuất, kẻ gian làm mới tiếp', async () => {
      const t1 = await dangNhap();                                  // đăng nhập 1/5
      const keGian = await lamMoi(goc, t1);
      assert.equal(keGian.status, 200, keGian.text);
      console.log(`ke gian (ban sao cookie) refresh: cookie moi len=${keGian.cookie?.length}`);
      const out = await dangXuat(goc, t1);
      console.log(`nan nhan logout: ${out.text} HTTP=${out.status}`);
      assert.equal(out.status, 200);
      const tiep = await lamMoi(goc, keGian.cookie);
      console.log(`ke gian refresh bang cookie moi: HTTP=${tiep.status}`);
      assert.equal(tiep.status, 401, 'nạn nhân đã đăng xuất mà kẻ gian vẫn làm mới được');
      assert.equal(await revoked(keGian.cookie), 1);
    });

    test('A2 — dùng lại token đã xoay (quá ân hạn), hai chiều: thu hồi cả họ, ghi nhật ký', { timeout: 60_000 }, async () => {
      /* Chiều 1: nạn nhân xoay, kẻ gian dùng lại bản sao */
      const t1 = await dangNhap();                                  // 2/5
      const nanNhan = await lamMoi(goc, t1);
      assert.equal(nanNhan.status, 200, nanNhan.text);
      /* Chiều 2: kẻ gian xoay trước, nạn nhân dùng lại cookie cũ của mình */
      const u1 = await dangNhap();                                  // 3/5
      const keGian = await lamMoi(goc, u1);
      assert.equal(keGian.status, 200, keGian.text);
      await ngu(QUA_AN_HAN_MS);
      const [[{ n: truoc }]] = await kho.query(
        "SELECT COUNT(*) AS n FROM staff_activity_logs WHERE staff_id = ? AND action = 'dung_lai_phien'", [staffId]);
      assert.equal((await lamMoi(goc, t1)).status, 401);
      assert.equal((await lamMoi(goc, nanNhan.cookie)).status, 401, 'chiều 1: phiên của nạn nhân phải bị thu hồi cùng họ');
      assert.equal((await lamMoi(goc, u1)).status, 401);
      const kg = await lamMoi(goc, keGian.cookie);
      console.log(`chieu 2 — ke gian refresh sau khi nan nhan dung lai cookie cu: HTTP=${kg.status}`);
      assert.equal(kg.status, 401, 'chiều 2: token của kẻ gian vẫn làm mới được');
      const [[{ n: sau }]] = await kho.query(
        "SELECT COUNT(*) AS n FROM staff_activity_logs WHERE staff_id = ? AND action = 'dung_lai_phien'", [staffId]);
      assert.equal(Number(sau), Number(truoc) + 2, 'mỗi lần phát hiện dùng lại phải ghi một dòng nhật ký');
    });

    test('B1 — làm mới liên tiếp; hai tab làm mới cùng lúc không tự đá nhau', async () => {
      let t = await dangNhap();                                     // 4/5
      for (let i = 0; i < 3; i += 1) {
        const r = await lamMoi(goc, t);
        assert.equal(r.status, 200, `lần ${i + 1}: ${r.text}`);
        t = r.cookie;
      }
      const ket = await Promise.all([lamMoi(goc, t), lamMoi(goc, t), lamMoi(goc, t)]);
      const thang = ket.filter((r) => r.status === 200);
      assert.equal(thang.length, 1, ket.map((r) => r.status).join(' '));
      for (const r of ket.filter((x) => x.status !== 200)) {
        assert.equal(r.body?.code, 'PHIEN_VUA_XOAY', `tab thua phải được báo thử lại: ${r.status} ${r.text}`);
      }
      const tiep = await lamMoi(goc, thang[0].cookie);
      assert.equal(tiep.status, 200, 'hai tab làm mới cùng lúc mà phiên bị thu hồi');
    });

    test('B2 — đăng xuất ở thiết bị Y không đá thiết bị X của cùng cán bộ', async () => {
      const y = await dangNhap();                                   // 5/5 (Y)
      /* Thiết bị X = phiên còn sống của ca B1: một lần đăng nhập thật khác của cùng cán bộ
         (hết lượt đăng nhập theo IP, không đăng nhập thêm được) */
      const [[x]] = await kho.query(
        `SELECT token_hash FROM refresh_tokens WHERE staff_id = ? AND revoked = FALSE AND token_hash <> ?
         ORDER BY id DESC LIMIT 1`, [staffId, hashRefreshToken(y)]);
      assert.ok(x, 'thiếu phiên thiết bị X (ca B1 chưa chạy)');
      const yXoay = await lamMoi(goc, y);
      assert.equal(yXoay.status, 200);
      /* Đăng xuất Y bằng token hiện hành của Y; X (họ khác) phải còn sống */
      assert.equal((await dangXuat(goc, yXoay.cookie)).status, 200);
      assert.equal(await revoked(yXoay.cookie), 1);
      const [[xx]] = await kho.query('SELECT revoked FROM refresh_tokens WHERE token_hash = ?', [x.token_hash]);
      assert.equal(Number(xx.revoked), 0, 'đăng xuất ở thiết bị này đá luôn thiết bị khác');
    });
  });
}

/* ======================================================================== */
/* III. Tệp nâng cấp v46 (không cần MySQL)                                   */
/* ======================================================================== */

test('nang_cap_v46.sql: thêm cột họ token, chạy lại được, không tự chọn database, không xoá gì', async () => {
  const { readFile } = await import('node:fs/promises');
  const sql = await readFile(new URL('../../database/nang_cap_v46.sql', import.meta.url), 'utf8');
  for (const cot of ['ho_token', 'xoay_luc', 'ho_da_thu_hoi']) {
    assert.match(sql, new RegExp(`COLUMN_NAME\\s*=\\s*'${cot}'`), `kiểm cột ${cot} trước khi thêm (chạy lại được)`);
  }
  assert.match(sql, /WHERE ho_token IS NULL/, 'token có sẵn lúc nâng cấp phải được gán họ');
  assert.doesNotMatch(sql, /^\s*USE\s/im);
  assert.doesNotMatch(sql, /DROP\s+(TABLE|COLUMN)/i);
  assert.match(sql, /^SET NAMES utf8mb4;/);
});
