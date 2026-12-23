/**
 * BUG-069 — KHO THIẾU TRIGGER "NHẬT KÝ CHỈ GHI THÊM" MÀ MÁY CHỦ VẪN CHẠY BÌNH THƯỜNG
 *
 * Chạy trên MySQL 8 THẬT dựng tạm (gia-lap/mysql-that.js) với BINLOG BẬT và
 * log_bin_trust_function_creators=OFF (mặc định của nhiều kho thuê). Kho dựng ĐÚNG THEO
 * README bằng tài khoản quản trị không có SUPER -> ERROR 1419, kho không có trigger nào.
 * Máy chủ nối bằng tài khoản QUYỀN TỐI THIỂU như HUONG-DAN-TRIEN-KHAI B7 (chỉ SELECT,
 * INSERT, UPDATE, DELETE, EXECUTE — tài khoản này KHÔNG đọc được information_schema.TRIGGERS).
 *
 * Máy không có mysqld / mysql -> các test cần kho BỎ QUA, in rõ lý do (B4). Test với kho giả
 * và phép soát tĩnh vẫn chạy.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import { dungMysqlThat } from './gia-lap/mysql-that.js';
import { TEST_JWT_SECRET, TEST_PEPPER, TEST_ENCRYPTION_KEY } from './helpers-test.js';

const THU_MUC_SERVER = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const THU_MUC_DB = path.join(THU_MUC_SERVER, '..', 'database');
const TEN_KHO = 'hop_thu_an_ninh_so';
const MK_QT = 'QuanTri12345';
const MK_UD = 'UngDung12345';
const BON_TRIGGER = ['trg_nhat_ky_khong_sua', 'trg_nhat_ky_khong_xoa', 'trg_ghi_chu_khong_sua', 'trg_ghi_chu_khong_xoa'];

/** Nạp module của bản vá lúc chạy test (chưa có -> test đỏ từng cái, không làm hỏng cả tệp) */
const napModule = () => import('../src/lib/trigger-nhat-ky.js');

let kho = null;
let lyDoBoQua = false;
const loiDung = [];   // dòng ERROR khi dựng kho theo README
before(async () => {
  const coMysql = spawnSync('sh', ['-c', 'command -v mysql'], { encoding: 'utf8' }).status === 0;
  kho = coMysql ? await dungMysqlThat({ binlog: true }) : null;
  if (!kho) {
    lyDoBoQua = 'máy không có mysqld/mysql (apt-get install mysql-server-8.0) — BỎ QUA test cần kho thật của BUG-069';
    console.warn(`⚠️  ${lyDoBoQua}`);
    return;
  }
  const c = await kho.ketNoi();
  await c.query(`
    CREATE DATABASE ${TEN_KHO} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
    CREATE USER quan_tri@'127.0.0.1' IDENTIFIED BY '${MK_QT}';
    GRANT ALL PRIVILEGES ON ${TEN_KHO}.* TO quan_tri@'127.0.0.1';
    CREATE USER hop_thu_ung_dung@'127.0.0.1' IDENTIFIED BY '${MK_UD}';
    GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE ON ${TEN_KHO}.* TO hop_thu_ung_dung@'127.0.0.1';`);
  await c.end();
  /* Dựng theo đúng thứ tự README mục 3, bằng tài khoản quản trị KHÔNG SUPER (như root kho thuê) */
  const tep = ['TRON_BO_DATABASE_V5.sql',
    ...fs.readdirSync(THU_MUC_DB).filter((f) => /^nang_cap_v\d+\.sql$/.test(f))
      .sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]))];
  for (const t of tep) {
    const r = spawnSync('mysql', ['-h127.0.0.1', `-P${kho.cong}`, '-uquan_tri', `-p${MK_QT}`,
      '--default-character-set=utf8mb4', TEN_KHO], { input: fs.readFileSync(path.join(THU_MUC_DB, t)), encoding: 'utf8' });
    for (const d of String(r.stderr).split('\n')) if (/^ERROR/.test(d)) loiDung.push(`${t}: ${d}`);
  }
});
after(async () => { await kho?.dong(); });

async function root(sql) {
  const c = await kho.ketNoi();
  await c.query(`USE ${TEN_KHO}`);
  const [r] = await c.query(sql);
  await c.end();
  return r;
}

/** Câu CREATE TRIGGER nguyên văn trong tệp SQL của dự án */
function cauTrigger(ten) {
  for (const t of ['nang_cap_v27.sql', 'nang_cap_v28.sql']) {
    const m = fs.readFileSync(path.join(THU_MUC_DB, t), 'utf8').match(new RegExp(`CREATE TRIGGER ${ten}\\b[^;]*;`));
    if (m) return m[0];
  }
  throw new Error(`không thấy ${ten}`);
}

/** Đặt bộ trigger của kho: bỏ hết bốn trigger rồi tạo lại theo danh sách (bằng root kho) */
async function datTrigger({ coDung = [], them = [] } = {}) {
  const [hien] = [await root(`SELECT TRIGGER_NAME FROM information_schema.TRIGGERS WHERE TRIGGER_SCHEMA = DATABASE()
    AND EVENT_OBJECT_TABLE IN ('staff_activity_logs', 'ghi_chu_noi_bo')`)];
  for (const { TRIGGER_NAME } of hien) await root(`DROP TRIGGER ${TRIGGER_NAME}`);
  for (const ten of coDung) await root(cauTrigger(ten));
  for (const sql of them) await root(sql);
}

function moiTruong(them = {}) {
  return {
    PATH: process.env.PATH, HOME: process.env.HOME, TZ: 'UTC',
    NODE_ENV: 'development', JWT_SECRET: TEST_JWT_SECRET, HASH_PEPPER: TEST_PEPPER, ENCRYPTION_KEY: TEST_ENCRYPTION_KEY,
    HOST: '127.0.0.1', PORT: '0', ADMIN_PORT: '0',
    DB_HOST: '127.0.0.1', DB_PORT: String(kho.cong), DB_USER: 'hop_thu_ung_dung', DB_PASSWORD: MK_UD, DB_NAME: TEN_KHO,
    ...them,
  };
}

/** Chạy một điểm khởi động; trả { thoat, ra } khi tự thoát hoặc sau khi đã nghe cổng + chờ thêm */
function khoiDong(tep, them = {}, { choThemMs = 2500, hanMs = 30_000 } = {}) {
  return new Promise((ok) => {
    const p = spawn(process.execPath, [tep], { cwd: THU_MUC_SERVER, env: moiTruong(them) });
    let ra = '';
    let xong = false;
    const ket = (thoat) => { if (xong) return; xong = true; clearTimeout(h); p.kill('SIGKILL'); ok({ thoat, ra }); };
    const h = setTimeout(() => ket('het-han'), hanMs);
    const nghe = (b) => {
      ra += b;
      if (/chạy (ở cổng|tại)/.test(ra) && !nghe.daHen) { nghe.daHen = true; setTimeout(() => ket('dang-chay'), choThemMs); }
    };
    p.stdout.on('data', nghe);
    p.stderr.on('data', nghe);
    p.on('exit', (code) => ket(code));
  });
}
/** Dòng đỏ nói về trigger nhật ký */
const dongDo = (ra) => ra.split('\n').filter((d) => d.includes('🔴') && /trigger/i.test(d));
const DIEM_KHOI_DONG = [
  { tep: 'src/index.js', tuChoi: true },
  { tep: 'src/may-chu-can-bo.js', tuChoi: true },
  { tep: 'src/may-chu-cong-khai.js', tuChoi: false },
];
/** Đoạn báo lỗi (từ dòng đỏ tới hết) — nơi phải nêu đúng tên trigger */
const doanBao = (ra) => { const i = ra.indexOf('🔴'); return i < 0 ? '' : ra.slice(i); };

/* ---------------------------------------------------------------------------
   Phần 1 — kho dựng theo tài liệu trên kho bật binlog thật sự không có trigger
   --------------------------------------------------------------------------- */
test('BUG-069 Phần 1: dựng kho theo README bằng tài khoản quản trị không SUPER -> ERROR 1419, 0 trigger', async (t) => {
  if (lyDoBoQua) return t.skip(lyDoBoQua);
  const [[bien]] = [await root('SELECT @@log_bin AS b, @@log_bin_trust_function_creators AS f')];
  assert.equal(bien.b, 1, 'kho test phải bật binlog');
  assert.equal(bien.f, 0, 'kho test phải để log_bin_trust_function_creators=OFF');
  const l1419 = loiDung.filter((d) => /ERROR 1419/.test(d));
  for (const can of ['TRON_BO_DATABASE_V5.sql: ERROR 1419 (HY000) at line 360', 'nang_cap_v27.sql: ERROR 1419 (HY000) at line 73',
    'nang_cap_v28.sql: ERROR 1419 (HY000) at line 93']) {
    assert.ok(l1419.some((d) => d.startsWith(can)), `phải tái hiện "${can}"; thấy:\n${loiDung.join('\n')}`);
  }
  const tr = await root('SELECT COUNT(*) AS n FROM information_schema.TRIGGERS WHERE TRIGGER_SCHEMA = DATABASE()');
  assert.equal(tr[0].n, 0);
  /* B1: tài khoản ứng dụng không thấy trigger nào trong information_schema dù có hay không */
  await datTrigger({ coDung: BON_TRIGGER });
  const ud = await mysql.createConnection({ host: '127.0.0.1', port: kho.cong, user: 'hop_thu_ung_dung', password: MK_UD, database: TEN_KHO });
  const [[thay]] = await ud.query('SELECT COUNT(*) AS n FROM information_schema.TRIGGERS WHERE TRIGGER_SCHEMA = DATABASE()');
  await ud.end();
  assert.equal(thay.n, 0, 'tài khoản quyền tối thiểu không được thấy trigger — đúng giả định B1');
});

/* ---------------------------------------------------------------------------
   A1 — thiếu trigger: máy chủ cán bộ, máy chủ gộp TỪ CHỐI; máy chủ công khai BÁO ĐỎ (A3)
   --------------------------------------------------------------------------- */
for (const d of DIEM_KHOI_DONG) {
  test(`BUG-069 A1 ${d.tep}: kho thiếu cả bốn trigger (như dựng lỗi 1419) -> ${d.tuChoi ? 'TỪ CHỐI khởi động' : 'báo đỏ, vẫn nhận tin'}`, async (t) => {
    if (lyDoBoQua) return t.skip(lyDoBoQua);
    await datTrigger({});
    const kq = await khoiDong(d.tep);
    assert.ok(dongDo(kq.ra).length > 0, `phải có dòng đỏ nói về trigger:\n${kq.ra}`);
    for (const ten of BON_TRIGGER) assert.match(doanBao(kq.ra), new RegExp(ten), `phải nêu ${ten}:\n${kq.ra}`);
    assert.match(doanBao(kq.ra), /nang_cap_v27\.sql/, 'phải nêu cách sửa (chạy lại tệp tạo trigger)');
    assert.match(doanBao(kq.ra), /log_bin_trust_function_creators/, 'phải nêu nguyên nhân hay gặp (ERROR 1419)');
    if (d.tuChoi) assert.equal(kq.thoat, 1, `phải thoát mã 1, thực tế: ${kq.thoat}\n${kq.ra}`);
    else assert.equal(kq.thoat, 'dang-chay', `máy chủ công khai vẫn nhận tin (thực tế: ${kq.thoat})\n${kq.ra}`);
  });
}

test('BUG-069 A1: thiếu đúng MỘT trigger (trg_ghi_chu_khong_xoa) -> máy chủ cán bộ từ chối, nêu đúng trigger đó', async (t) => {
  if (lyDoBoQua) return t.skip(lyDoBoQua);
  await datTrigger({ coDung: BON_TRIGGER.filter((x) => x !== 'trg_ghi_chu_khong_xoa') });
  const kq = await khoiDong('src/may-chu-can-bo.js');
  assert.equal(kq.thoat, 1, `phải thoát mã 1, thực tế: ${kq.thoat}\n${kq.ra}`);
  const bao = doanBao(kq.ra);
  assert.match(bao, /trg_ghi_chu_khong_xoa/, kq.ra);
  for (const ten of BON_TRIGGER.filter((x) => x !== 'trg_ghi_chu_khong_xoa')) {
    assert.doesNotMatch(bao, new RegExp(`${ten}\\b`), `không được báo oan ${ten}:\n${kq.ra}`);
  }
});

/* ---------------------------------------------------------------------------
   A2 — trigger CÙNG TÊN nhưng không còn chặn: kiểm theo hành vi, không theo tên
   --------------------------------------------------------------------------- */
const BIEN_THE_A2 = [
  {
    ten: 'sai bảng (trg_nhat_ky_khong_sua gắn vào ghi_chu_noi_bo)',
    sai: 'trg_nhat_ky_khong_sua',
    sql: `CREATE TRIGGER trg_nhat_ky_khong_sua BEFORE UPDATE ON ghi_chu_noi_bo FOR EACH ROW
          SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Nhat ky chi ghi them: khong duoc sua dong da ghi (ADR-003)'`,
  },
  {
    ten: 'sai sự kiện (trg_nhat_ky_khong_xoa chặn INSERT thay vì DELETE)',
    sai: 'trg_nhat_ky_khong_xoa',
    sql: `CREATE TRIGGER trg_nhat_ky_khong_xoa BEFORE INSERT ON staff_activity_logs FOR EACH ROW
          SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Nhat ky chi ghi them: khong duoc xoa dong da ghi (ADR-003)'`,
  },
  {
    ten: 'thân không báo lỗi (trg_ghi_chu_khong_sua chỉ gán lại cột)',
    sai: 'trg_ghi_chu_khong_sua',
    sql: 'CREATE TRIGGER trg_ghi_chu_khong_sua BEFORE UPDATE ON ghi_chu_noi_bo FOR EACH ROW SET NEW.noi_dung = NEW.noi_dung',
  },
  {
    ten: 'sai sự kiện (trg_ghi_chu_khong_xoa là AFTER INSERT không chặn gì)',
    sai: 'trg_ghi_chu_khong_xoa',
    sql: 'CREATE TRIGGER trg_ghi_chu_khong_xoa AFTER INSERT ON ghi_chu_noi_bo FOR EACH ROW SET @bo_qua = 1',
  },
];
for (const b of BIEN_THE_A2) {
  test(`BUG-069 A2: trigger ${b.ten} -> máy chủ cán bộ từ chối, nêu ${b.sai}`, async (t) => {
    if (lyDoBoQua) return t.skip(lyDoBoQua);
    await datTrigger({ coDung: BON_TRIGGER.filter((x) => x !== b.sai), them: [b.sql] });
    const tenCo = await root(`SELECT TRIGGER_NAME FROM information_schema.TRIGGERS WHERE TRIGGER_SCHEMA = DATABASE()`);
    assert.deepEqual(tenCo.map((r) => r.TRIGGER_NAME).sort(), [...BON_TRIGGER].sort(), 'đủ bốn TÊN trigger — kiểm theo tên sẽ cho qua');
    const kq = await khoiDong('src/may-chu-can-bo.js');
    assert.equal(kq.thoat, 1, `phải thoát mã 1, thực tế: ${kq.thoat}\n${kq.ra}`);
    assert.match(doanBao(kq.ra), new RegExp(b.sai), kq.ra);
  });
}

/* ---------------------------------------------------------------------------
   B1 + B2 — kho đủ trigger, tài khoản quyền tối thiểu: chạy như cũ, không để lại dấu
   --------------------------------------------------------------------------- */
for (const d of DIEM_KHOI_DONG) {
  test(`BUG-069 B1/B2 ${d.tep}: đủ bốn trigger, tài khoản chỉ SELECT/INSERT/UPDATE/DELETE/EXECUTE -> chạy, không báo đỏ`, async (t) => {
    if (lyDoBoQua) return t.skip(lyDoBoQua);
    await datTrigger({ coDung: BON_TRIGGER });
    const kq = await khoiDong(d.tep);
    assert.equal(kq.thoat, 'dang-chay', `phải chạy, thực tế: ${kq.thoat}\n${kq.ra}`);
    assert.deepEqual(dongDo(kq.ra), [], `không được báo đỏ:\n${kq.ra}`);
    assert.match(kq.ra, /trigger/i, `phải có dòng nhật ký xác nhận đã kiểm trigger:\n${kq.ra}`);
  });
}

test('BUG-069 B1: phép kiểm không để lại dòng nào, không làm nhảy số thứ tự nhật ký; kiểm nhanh (B2)', async (t) => {
  if (lyDoBoQua) return t.skip(lyDoBoQua);
  const { kiemTriggerNhatKy } = await napModule();
  const { boHanCho } = await import('../src/lib/han-cho-kho.js');
  await datTrigger({ coDung: BON_TRIGGER });
  const soThuTu = async () => {
    const c = await kho.ketNoi();
    await c.query('SET SESSION information_schema_stats_expiry = 0');
    const [r] = await c.query(`SELECT TABLE_NAME AS t, AUTO_INCREMENT AS a FROM information_schema.TABLES
      WHERE TABLE_SCHEMA = '${TEN_KHO}' AND TABLE_NAME IN ('staff_activity_logs', 'ghi_chu_noi_bo') ORDER BY t`);
    await c.end();
    return r;
  };
  const truoc = await soThuTu();
  const demTruoc = await root('SELECT (SELECT COUNT(*) FROM staff_activity_logs) a, (SELECT COUNT(*) FROM ghi_chu_noi_bo) b');
  const goc = mysql.createPool({ host: '127.0.0.1', port: kho.cong, user: 'hop_thu_ung_dung', password: MK_UD, database: TEN_KHO, connectionLimit: 2 });
  const pool = boHanCho(goc);
  try {
    const batDau = Date.now();
    const kq = await kiemTriggerNhatKy(pool);
    const ms = Date.now() - batDau;
    assert.equal(kq.ok, true, JSON.stringify(kq));
    assert.ok(ms < 2000, `phép kiểm mất ${ms} ms`);
    /* Kết nối trong pool không bị để lại foreign_key_checks = 0 hay giao dịch dở */
    const [[fk]] = await goc.query('SELECT @@session.foreign_key_checks AS f');
    assert.equal(fk.f, 1);
  } finally {
    await goc.end();
  }
  assert.deepEqual(await soThuTu(), truoc, 'số thứ tự AUTO_INCREMENT không được nhảy (khoảng trống trong nhật ký trông như dòng bị xoá)');
  assert.deepEqual(await root('SELECT (SELECT COUNT(*) FROM staff_activity_logs) a, (SELECT COUNT(*) FROM ghi_chu_noi_bo) b'), demTruoc);
});

/* B1 nửa sau: thiếu quyền ĐỌC trigger không được biến thành "coi như đủ" — ở kho thiếu trigger,
   chính tài khoản đó (không thấy information_schema.TRIGGERS) phải ra ok:false, không phải ok:true */
test('BUG-069 B1: tài khoản không đọc được trigger + kho thiếu trigger -> ok:false (không fail-open)', async (t) => {
  if (lyDoBoQua) return t.skip(lyDoBoQua);
  const { kiemTriggerNhatKy } = await napModule();
  const { boHanCho } = await import('../src/lib/han-cho-kho.js');
  await datTrigger({ coDung: ['trg_nhat_ky_khong_sua'] });
  const goc = mysql.createPool({ host: '127.0.0.1', port: kho.cong, user: 'hop_thu_ung_dung', password: MK_UD, database: TEN_KHO, connectionLimit: 2 });
  try {
    const kq = await kiemTriggerNhatKy(boHanCho(goc));
    assert.equal(kq.ok, false);
    assert.deepEqual([...kq.hong.map((h) => h.trigger)].sort(), BON_TRIGGER.filter((x) => x !== 'trg_nhat_ky_khong_sua').sort());
  } finally {
    await goc.end();
  }
  assert.deepEqual(await root('SELECT (SELECT COUNT(*) FROM staff_activity_logs) a, (SELECT COUNT(*) FROM ghi_chu_noi_bo) b'),
    [{ a: 0, b: 0 }], 'kho thiếu trigger: phép kiểm vẫn không được để lại dòng (rollback)');
});

/* Kho chưa lên lúc khởi động -> phép kiểm KHÔNG được bỏ qua: kho lên sau, thiếu trigger -> vẫn tự dừng */
test('BUG-069 A1: kho lên SAU máy chủ cán bộ, thiếu trigger -> vẫn tự dừng khi kho trả lời', async (t) => {
  if (lyDoBoQua) return t.skip(lyDoBoQua);
  await datTrigger({});
  const cong = await new Promise((ok) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const c = s.address().port; s.close(() => ok(c)); }); });
  let chuyen = null;
  const hen = setTimeout(() => {
    chuyen = net.createServer((vao) => {
      const ra = net.connect(kho.cong, '127.0.0.1');
      vao.pipe(ra).pipe(vao);
      vao.on('error', () => ra.destroy()); ra.on('error', () => vao.destroy());
    }).listen(cong, '127.0.0.1');
  }, 3000);
  try {
    const kq = await khoiDong('src/may-chu-can-bo.js', { DB_PORT: String(cong) }, { choThemMs: 40_000, hanMs: 45_000 });
    assert.equal(kq.thoat, 1, `phải tự dừng khi kho lên và thấy thiếu trigger, thực tế: ${kq.thoat}\n${kq.ra}`);
    assert.ok(dongDo(kq.ra).length > 0, kq.ra);
  } finally {
    clearTimeout(hen);
    chuyen?.close();
  }
});

/* ---------------------------------------------------------------------------
   Kho giả (không cần MySQL — B4): cách phân loại kết quả và cổng 503
   --------------------------------------------------------------------------- */
/** Kho giả: mỗi câu SQL khớp mẫu -> lỗi định sẵn, còn lại thành công 1 dòng */
function khoGia(loiTheoMau = []) {
  const cau = [];
  let daTra = 0;
  const pool = {
    cau,
    get daTra() { return daTra; },
    async chayRieng(viec) {
      const q = async (sql) => {
        cau.push(sql);
        const m = loiTheoMau.find(([re]) => re.test(sql));
        if (m) throw Object.assign(new Error(m[1].message || 'loi'), m[1]);
        /* BUG-072: phép dò đọc lại autocommit sau khi tắt — trả lời như kho thật đã tắt */
        if (/^SELECT @@session\.autocommit\b/i.test(sql)) return [[{ ac: 0 }]];
        return [{ affectedRows: 1 }];
      };
      try { return await viec(q); } finally { daTra += 1; }
    },
    async query() { throw new Error('phép kiểm trigger không được chạy câu nào ngoài một kết nối riêng'); },
  };
  return pool;
}
const CHAN = (bang, su) => [new RegExp(`^${su}\\b.*\\b${bang}\\b`, 'is'), { errno: 1644, sqlState: '45000', code: 'ER_SIGNAL_EXCEPTION', message: 'Nhat ky chi ghi them' }];

test('BUG-069 (kho giả): đủ bốn chặn -> ok; chạy trong giao dịch và luôn ROLLBACK', async () => {
  const { kiemTriggerNhatKy } = await napModule();
  const p = khoGia([CHAN('staff_activity_logs', 'UPDATE'), CHAN('staff_activity_logs', 'DELETE'),
    CHAN('ghi_chu_noi_bo', 'UPDATE'), CHAN('ghi_chu_noi_bo', 'DELETE')]);
  const kq = await kiemTriggerNhatKy(p);
  assert.equal(kq.ok, true, JSON.stringify(kq));
  assert.ok(p.cau.some((s) => /^(START TRANSACTION|BEGIN)/i.test(s)), p.cau.join('\n'));
  assert.match(p.cau.at(-1), /^ROLLBACK/i, 'câu cuối phải là ROLLBACK');
  /* \b: "autocommit" (BUG-072) không phải câu COMMIT; mọi câu có từ COMMIT riêng vẫn bị bắt */
  assert.ok(!p.cau.some((s) => /\bCOMMIT\b/i.test(s)), 'không bao giờ COMMIT');
  assert.match(p.cau[0], /^SET SESSION autocommit = 0$/, 'BUG-072: câu đầu tiên phải tắt autocommit, trước mọi câu ghi');
});

test('BUG-069 (kho giả): lỗi khác "SIGNAL" (vd cú pháp, mất bảng) không được tính là đã chặn', async () => {
  const { kiemTriggerNhatKy } = await napModule();
  const p = khoGia([CHAN('staff_activity_logs', 'UPDATE'), CHAN('staff_activity_logs', 'DELETE'), CHAN('ghi_chu_noi_bo', 'UPDATE'),
    [/^DELETE\b.*ghi_chu_noi_bo/is, { errno: 1205, code: 'ER_LOCK_WAIT_TIMEOUT', message: 'Lock wait timeout' }]]);
  const kq = await kiemTriggerNhatKy(p);
  assert.equal(kq.ok, false);
  assert.deepEqual(kq.hong.map((h) => h.trigger), ['trg_ghi_chu_khong_xoa']);
});

test('BUG-069 (kho giả): không GHI THÊM được vào bảng nhật ký -> ok:false (không kiểm được = không đạt)', async () => {
  const { kiemTriggerNhatKy } = await napModule();
  const p = khoGia([[/^INSERT\b.*ghi_chu_noi_bo/is, { errno: 1146, code: 'ER_NO_SUCH_TABLE', message: "Table doesn't exist" }],
    CHAN('staff_activity_logs', 'UPDATE'), CHAN('staff_activity_logs', 'DELETE')]);
  const kq = await kiemTriggerNhatKy(p);
  assert.equal(kq.ok, false);
  assert.deepEqual(kq.hong.map((h) => h.trigger).sort(), ['trg_ghi_chu_khong_sua', 'trg_ghi_chu_khong_xoa']);
});

test('BUG-069 (kho giả): kho chưa lên -> batKiemTriggerNhatKy chờ thử lại, cổng 503 đóng tới khi kiểm xong', async () => {
  const { batKiemTriggerNhatKy, chanKhiChuaKiemTrigger, KIEM_LAI_SAU_MS } = await napModule();
  assert.ok(KIEM_LAI_SAU_MS > 0);
  const res = () => ({ code: 0, headers: {}, status(c) { this.code = c; return this; }, set(k, v) { this.headers[k] = v; return this; }, json() { return this; } });
  const r1 = res();
  let quaCong = false;
  chanKhiChuaKiemTrigger({}, r1, () => { quaCong = true; });
  assert.equal(quaCong, false, 'chưa kiểm -> không được qua');
  assert.equal(r1.code, 503);
  const p = {
    async chayRieng() { throw Object.assign(new Error('connect ECONNREFUSED'), { code: 'ECONNREFUSED' }); },
  };
  let dung = null;
  await batKiemTriggerNhatKy(p, { ten: 'thử', tuChoi: true, dung: (e) => { dung = e; } });
  assert.equal(dung, null, 'kho chưa lên: chưa kết luận');
  const r2 = res();
  chanKhiChuaKiemTrigger({}, r2, () => { quaCong = true; });
  assert.equal(quaCong, false, 'kho chưa lên -> cổng vẫn đóng');
});

/* B3 — không có công tắc tắt phép kiểm qua biến môi trường */
test('BUG-069 B3: phép kiểm trigger không đọc biến môi trường nào; ba điểm khởi động đều gọi nó', () => {
  const ma = fs.readFileSync(path.join(THU_MUC_SERVER, 'src/lib/trigger-nhat-ky.js'), 'utf8');
  assert.doesNotMatch(ma, /process\.env/);
  for (const d of DIEM_KHOI_DONG) {
    const m = fs.readFileSync(path.join(THU_MUC_SERVER, d.tep), 'utf8');
    assert.match(m, new RegExp(`batKiemTriggerNhatKy\\(pool, \\{[^}]*tuChoi: ${d.tuChoi}`), d.tep);
    const dong = m.split('\n').filter((l) => /batKiemTriggerNhatKy\(/.test(l));
    assert.ok(dong.every((l) => !/process\.env/.test(l)), `${d.tep}: lời gọi không được phụ thuộc biến môi trường`);
    if (d.tuChoi) assert.match(m, /chanKhiChuaKiemTrigger/, `${d.tep}: phải chặn phần cán bộ khi chưa kiểm xong`);
  }
});

/* Cách sửa nêu trong dòng đỏ phải thật sự sửa được: tệp tạo lại khớp nguyên văn v27/v28, và
   chạy nó (bằng quản trị kho, sau khi bật tham số như tài liệu C2 Kiểm 3) thì máy chủ cán bộ chạy */
test('BUG-069: database/tao_lai_trigger_nhat_ky.sql khớp nguyên văn nang_cap_v27/v28.sql', () => {
  const tep = fs.readFileSync(path.join(THU_MUC_DB, 'tao_lai_trigger_nhat_ky.sql'), 'utf8');
  for (const ten of BON_TRIGGER) {
    const m = tep.match(new RegExp(`CREATE TRIGGER ${ten}\\b[^;]*;`));
    assert.ok(m, `thiếu ${ten}`);
    assert.equal(m[0], cauTrigger(ten), `${ten} lệch với tệp nâng cấp gốc`);
    assert.match(tep, new RegExp(`DROP TRIGGER IF EXISTS ${ten};`));
  }
  assert.doesNotMatch(tep, /^\s*USE\s/m, 'không tự USE (ND-049)');
  /* Ngoài bốn câu tạo trigger và chú thích, chỉ được có DROP TRIGGER, SET NAMES và câu SELECT kiểm */
  const conLai = tep.replace(/CREATE TRIGGER [^;]*;/g, '').replace(/--.*$/gm, '').split('\n').filter((d) => !/^\s*(--|$)/.test(d)).join('\n')
    .split(';').map((c) => c.trim()).filter(Boolean);
  for (const c of conLai) assert.match(c, /^(SET NAMES utf8mb4|DROP TRIGGER IF EXISTS trg_\w+|SELECT COUNT\(\*\) AS so_trigger\s+FROM information_schema\.TRIGGERS[\s\S]*)$/, `câu lạ: ${c}`);
});

test('BUG-069: kho thiếu trigger -> bật tham số, chạy tao_lai_trigger_nhat_ky.sql -> máy chủ cán bộ chạy', async (t) => {
  if (lyDoBoQua) return t.skip(lyDoBoQua);
  await datTrigger({});
  const chay = () => spawnSync('mysql', ['-h127.0.0.1', `-P${kho.cong}`, '-uquan_tri', `-p${MK_QT}`, '--default-character-set=utf8mb4', TEN_KHO],
    { input: fs.readFileSync(path.join(THU_MUC_DB, 'tao_lai_trigger_nhat_ky.sql')), encoding: 'utf8' });
  const r0 = chay();
  assert.match(r0.stderr, /ERROR 1419/, 'tham số còn OFF thì tệp phải báo 1419 như tài liệu tả');
  const c = await kho.ketNoi();
  await c.query('SET GLOBAL log_bin_trust_function_creators = 1');
  try {
    const r1 = chay();
    assert.equal(r1.status, 0, r1.stderr);
    assert.match(r1.stdout, /so_trigger\s+4/, r1.stdout);
  } finally {
    await c.query('SET GLOBAL log_bin_trust_function_creators = 0');
    await c.end();
  }
  const kq = await khoiDong('src/may-chu-can-bo.js');
  assert.equal(kq.thoat, 'dang-chay', kq.ra);
  assert.deepEqual(dongDo(kq.ra), [], kq.ra);
});

/* A4 — tài liệu triển khai: C1/C2 nói rõ yêu cầu và cách xử lý ERROR 1419, C3/C4 có câu kiểm trigger */
test('BUG-069 A4: HUONG-DAN-TRIEN-KHAI C1–C4 nói về log_bin_trust_function_creators, ERROR 1419, kiểm trigger', () => {
  const tl = fs.readFileSync(path.join(THU_MUC_SERVER, '..', 'docs/HUONG-DAN-TRIEN-KHAI.md'), 'utf8');
  const muc = (ma) => {
    const i = tl.indexOf(`### ${ma}.`);
    assert.ok(i >= 0, `không thấy mục ${ma}`);
    const j = tl.indexOf('\n### ', i + 5);
    return tl.slice(i, j < 0 ? undefined : j);
  };
  assert.match(muc('C1'), /log_bin_trust_function_creators[\s\S]*SUPER[\s\S]*BUG-069/);
  assert.match(muc('C2'), /ERROR 1419[\s\S]*tao_lai_trigger_nhat_ky\.sql/);
  const kiem = /trg_nhat_ky_khong_sua','trg_nhat_ky_khong_xoa','trg_ghi_chu_khong_sua','trg_ghi_chu_khong_xoa'/;
  assert.match(muc('C3'), kiem);
  assert.match(muc('C3'), /phải ra so_trigger_nhat_ky = 4/);
  assert.match(muc('C4'), kiem);
  assert.match(muc('C4'), /Sau MỖI tệp/);
});

/* pool.chayRieng (lib/han-cho-kho.js): kết nối riêng cho phép kiểm — luôn HUỶ (không trả về pool
   với foreign_key_checks = 0 hay giao dịch dở), câu treo bị cắt theo hạn chờ (BUG-065 B7) */
test('BUG-069: pool.chayRieng luôn huỷ kết nối, cắt câu treo theo hạn chờ', async () => {
  const { boHanCho, laLoiKhoTamNgung } = await import('../src/lib/han-cho-kho.js');
  const goiGia = (treMs) => {
    const ghi = { release: 0, destroy: 0, cau: [] };
    const goc = {
      async getConnection() {
        return {
          query: (sql) => { ghi.cau.push(sql); return new Promise((ok) => setTimeout(() => ok([{ affectedRows: 1 }]), treMs)); },
          release: () => { ghi.release += 1; },
          destroy: () => { ghi.destroy += 1; },
        };
      },
      end: async () => {},
    };
    return { goc, ghi };
  };
  const tot = goiGia(0);
  const kq = await boHanCho(tot.goc).chayRieng(async (q) => { await q('SET SESSION foreign_key_checks = 0'); await q('ROLLBACK'); return 7; });
  assert.equal(kq, 7);
  assert.deepEqual([tot.ghi.release, tot.ghi.destroy], [0, 1], 'xong bình thường vẫn huỷ, không trả về pool');
  const treo = goiGia(5_000);
  const t0 = Date.now();
  const e = await boHanCho(treo.goc, { hanWebMs: 80 }).chayRieng((q) => q('SELECT 1')).then(() => null, (x) => x);
  assert.ok(e && laLoiKhoTamNgung(e), `câu treo phải bị cắt thành "kho tạm ngưng": ${e}`);
  assert.ok(Date.now() - t0 < 1000, `${Date.now() - t0} ms`);
  assert.deepEqual([treo.ghi.release, treo.ghi.destroy], [0, 1]);
  const loi = goiGia(0);
  await assert.rejects(boHanCho(loi.goc).chayRieng(async () => { throw new Error('việc lỗi'); }), /việc lỗi/);
  assert.deepEqual([loi.ghi.release, loi.ghi.destroy], [0, 1]);
});

/* Trọng tài P167: quyền THEO CỘT. 1143 (không có quyền trên cột đang sửa) nghĩa là tài khoản
   CÒN quyền UPDATE trên cột khác của bảng — không được tính là "chặn bằng quyền" (fail-open). */
async function taiKhoanRieng(ten, grants) {
  await root(`DROP USER IF EXISTS ${ten}@'127.0.0.1'`);
  await root(`CREATE USER ${ten}@'127.0.0.1' IDENTIFIED BY '${MK_UD}'`);
  for (const g of grants) await root(`GRANT ${g} TO ${ten}@'127.0.0.1'`);
}
test('BUG-069 B1: tài khoản có UPDATE theo cột (details, target_id, ip_address), kho thiếu trigger -> TỪ CHỐI', async (t) => {
  if (lyDoBoQua) return t.skip(lyDoBoQua);
  await datTrigger({ coDung: ['trg_ghi_chu_khong_sua', 'trg_ghi_chu_khong_xoa'] });
  await taiKhoanRieng('ud_cot', [
    `SELECT, INSERT, UPDATE, DELETE, EXECUTE ON ${TEN_KHO}.*`,
  ]);
  await root(`REVOKE UPDATE, DELETE ON ${TEN_KHO}.* FROM ud_cot@'127.0.0.1'`);
  /* Mọi bảng khác vẫn đủ quyền như B7; riêng staff_activity_logs chỉ sửa được ba cột */
  const [bang] = [await root(`SELECT TABLE_NAME AS t FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_TYPE = 'BASE TABLE'`)];
  for (const { t: b } of bang) if (b !== 'staff_activity_logs') await root(`GRANT UPDATE, DELETE ON ${TEN_KHO}.${b} TO ud_cot@'127.0.0.1'`);
  await root(`GRANT UPDATE (details, target_id, ip_address) ON ${TEN_KHO}.staff_activity_logs TO ud_cot@'127.0.0.1'`);
  const kq = await khoiDong('src/may-chu-can-bo.js', { DB_USER: 'ud_cot' });
  assert.equal(kq.thoat, 1, `tài khoản vẫn sửa được target_id/details/ip của nhật ký -> phải từ chối, thực tế: ${kq.thoat}\n${kq.ra}`);
  assert.match(doanBao(kq.ra), /trg_nhat_ky_khong_sua/, kq.ra);
});

/* Trọng tài P167 vòng 2: "bị từ chối vì QUYỀN" (1142) không chứng minh nhật ký không sửa được —
   quyền có thể nằm trong ROLE chưa kích hoạt, VIEW, thủ tục DEFINER. Không thấy trigger chặn thì
   KHÔNG kiểm được -> từ chối (luật 1), kể cả với tài khoản siết kiểu ND-041 (chỉ INSERT theo cột). */
test('BUG-069 B1: chỉ INSERT theo cột, không UPDATE/DELETE trên nhật ký -> TỪ CHỐI (không kiểm được trigger)', async (t) => {
  if (lyDoBoQua) return t.skip(lyDoBoQua);
  await datTrigger({ coDung: BON_TRIGGER });
  await taiKhoanRieng('ud_hep', [`SELECT, INSERT, UPDATE, DELETE, EXECUTE ON ${TEN_KHO}.*`]);
  await root(`REVOKE INSERT, UPDATE, DELETE ON ${TEN_KHO}.* FROM ud_hep@'127.0.0.1'`);
  const [bang] = [await root(`SELECT TABLE_NAME AS t FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_TYPE = 'BASE TABLE'`)];
  for (const { t: b } of bang) {
    if (b === 'staff_activity_logs') {
      await root(`GRANT INSERT (staff_id, action, target_type, target_id, details, ip_address, attempted_username) ON ${TEN_KHO}.${b} TO ud_hep@'127.0.0.1'`);
    } else if (b === 'ghi_chu_noi_bo') {
      await root(`GRANT INSERT (submission_id, staff_id, noi_dung) ON ${TEN_KHO}.${b} TO ud_hep@'127.0.0.1'`);
    } else {
      await root(`GRANT INSERT, UPDATE, DELETE ON ${TEN_KHO}.${b} TO ud_hep@'127.0.0.1'`);
    }
  }
  const kq = await khoiDong('src/may-chu-can-bo.js', { DB_USER: 'ud_hep' });
  assert.equal(kq.thoat, 1, `không kiểm được trigger -> phải từ chối, thực tế: ${kq.thoat}\n${kq.ra}`);
  assert.doesNotMatch(kq.ra, /đủ bốn, thử sửa và xoá đều bị kho chặn/);
});

for (const ca of [
  {
    ten: 'quyền UPDATE/DELETE nằm trong ROLE chưa kích hoạt',
    dung: async () => {
      await root("DROP ROLE IF EXISTS r_sua_nhat_ky");
      await root("CREATE ROLE r_sua_nhat_ky");
      await root(`GRANT UPDATE, DELETE ON ${TEN_KHO}.staff_activity_logs TO r_sua_nhat_ky`);
      await root("GRANT r_sua_nhat_ky TO ud_vong@'127.0.0.1'");
    },
  },
  {
    ten: 'thủ tục DEFINER xoá nhật ký, tài khoản chỉ cần EXECUTE',
    dung: async () => {
      await root('DROP PROCEDURE IF EXISTS don_nhat_ky');
      await root('CREATE PROCEDURE don_nhat_ky(IN p BIGINT) SQL SECURITY DEFINER DELETE FROM staff_activity_logs WHERE id = p');
    },
  },
]) {
  test(`BUG-069 A1/B1: kho thiếu trigger nhật ký, ${ca.ten} -> TỪ CHỐI`, async (t) => {
    if (lyDoBoQua) return t.skip(lyDoBoQua);
    await datTrigger({ coDung: ['trg_ghi_chu_khong_sua', 'trg_ghi_chu_khong_xoa'] });
    await taiKhoanRieng('ud_vong', [`SELECT, INSERT, UPDATE, DELETE, EXECUTE ON ${TEN_KHO}.*`]);
    await root(`REVOKE UPDATE, DELETE ON ${TEN_KHO}.* FROM ud_vong@'127.0.0.1'`);
    const [bang] = [await root(`SELECT TABLE_NAME AS t FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_TYPE = 'BASE TABLE'`)];
    for (const { t: b } of bang) if (b !== 'staff_activity_logs') await root(`GRANT UPDATE, DELETE ON ${TEN_KHO}.${b} TO ud_vong@'127.0.0.1'`);
    const c = await kho.ketNoi();
    await c.query('SET GLOBAL log_bin_trust_function_creators = 1');
    try { await ca.dung(); } finally { await c.query('SET GLOBAL log_bin_trust_function_creators = 0'); await c.end(); }
    try {
      const kq = await khoiDong('src/may-chu-can-bo.js', { DB_USER: 'ud_vong' });
      assert.equal(kq.thoat, 1, `tài khoản máy chủ vẫn sửa / xoá được nhật ký -> phải từ chối, thực tế: ${kq.thoat}\n${kq.ra}`);
      assert.match(doanBao(kq.ra), /trg_nhat_ky_khong_xoa/, kq.ra);
    } finally {
      await root('DROP PROCEDURE IF EXISTS don_nhat_ky');
      await root('DROP ROLE IF EXISTS r_sua_nhat_ky');
    }
  });
}

test('BUG-069 (kho giả): DEFINER của trigger không còn (1449) -> không đạt, câu báo nêu DEFINER', async () => {
  const { kiemTriggerNhatKy } = await napModule();
  const p = khoGia([[/^(UPDATE|DELETE)\b/i, { errno: 1449, code: 'ER_NO_SUCH_USER', message: 'The user specified as a definer does not exist' }]]);
  const kq = await kiemTriggerNhatKy(p);
  assert.equal(kq.ok, false);
  assert.equal(kq.hong.length, 4);
  assert.ok(kq.hong.every((h) => /DEFINER/.test(h.lyDo)), JSON.stringify(kq.hong));
});
