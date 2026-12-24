/**
 * BUG-076 — XOÁ VĨNH VIỄN HỒ SƠ KHÔNG ĐƯỢC PHÁ DẤU VẾT
 *
 * Chạy trên MySQL 8 THẬT dựng tạm (gia-lap/mysql-that.js): trigger và khoá ngoại của MySQL
 * khác SQLite (MySQL không chạy trigger cho dòng bị xoá theo khoá ngoại) nên không dùng
 * node:sqlite. Kho dựng như README (V5 + mọi nang_cap_v*.sql) bằng tài khoản quản trị; máy
 * chủ thật (src/index.js, src/may-chu-can-bo.js) nối bằng tài khoản quyền tối thiểu như
 * HUONG-DAN-TRIEN-KHAI B7 (SELECT, INSERT, UPDATE, DELETE, EXECUTE). Gọi bằng HTTP thật.
 *
 * Hướng do người vận hành chọn ("Giữ ghi chú", SEC-DEC-076): xoá vĩnh viễn chỉ xoá NỘI DUNG
 * và DANH TÍNH, giữ khung hồ sơ, ghi chú nội bộ, lịch sử trạng thái.
 *
 * Máy không có mysqld / mysql -> cả tệp BỎ QUA, in rõ lý do (bộ test chung vẫn chạy được).
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import jwt from 'jsonwebtoken';
import mysql from 'mysql2/promise';
import { dungMysqlThat } from './gia-lap/mysql-that.js';
import { TEST_JWT_SECRET, TEST_PEPPER, TEST_ENCRYPTION_KEY } from './helpers-test.js';

const THU_MUC_SERVER = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const THU_MUC_DB = path.join(THU_MUC_SERVER, '..', 'database');
const TEN_KHO = 'hop_thu_an_ninh_so';
const MK_QT = 'QuanTri12345';
const MK_UD = 'UngDung12345';
const NGAY_GIU = 7;

let kho = null;
let lyDoBoQua = false;
const loiDung = [];
const mayChu = {};          // tên tệp -> { cong, tienTrinh, ra }
const canBo = {};           // pho, cb1 -> { id, ve }

/** Chạy một tệp SQL của dự án bằng tài khoản quản trị kho (như HeidiSQL / mysql) */
function chayTepSql(ten) {
  const r = spawnSync('mysql', ['-h127.0.0.1', `-P${kho.cong}`, '-uquan_tri', `-p${MK_QT}`,
    '--default-character-set=utf8mb4', TEN_KHO], { input: fs.readFileSync(path.join(THU_MUC_DB, ten)), encoding: 'utf8' });
  return String(r.stderr).split('\n').filter((d) => /^ERROR/.test(d)).map((d) => `${ten}: ${d}`);
}

/** Như chayTepSql nhưng chọn tài khoản chạy và trả cả đầu ra (BUG-080) */
function chayTepSqlKetQua(ten, nguoiChay, { them = [], truocTep = '', doiTep = (x) => x } = {}) {
  const mk = { quan_tri: MK_QT, hop_thu_ung_dung: MK_UD }[nguoiChay];
  const r = spawnSync('mysql', ['-h127.0.0.1', `-P${kho.cong}`, `-u${nguoiChay}`, `-p${mk}`,
    '--default-character-set=utf8mb4', ...them, TEN_KHO],
  { input: truocTep + doiTep(fs.readFileSync(path.join(THU_MUC_DB, ten), 'utf8')), encoding: 'utf8' });
  return { loi: String(r.stderr).split('\n').filter((d) => /^ERROR/.test(d)), ra: String(r.stdout) };
}

async function congTrong() {
  return new Promise((ok, loi) => {
    const s = net.createServer();
    s.once('error', loi);
    s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); });
  });
}

function batMayChu(tep, cong) {
  return new Promise((ok, loi) => {
    const p = spawn(process.execPath, [tep], {
      cwd: THU_MUC_SERVER,
      env: {
        PATH: process.env.PATH, HOME: process.env.HOME, TZ: 'UTC',
        NODE_ENV: 'development', JWT_SECRET: TEST_JWT_SECRET, HASH_PEPPER: TEST_PEPPER, ENCRYPTION_KEY: TEST_ENCRYPTION_KEY,
        HOST: '127.0.0.1', PORT: String(cong), ADMIN_PORT: String(cong),
        DB_HOST: '127.0.0.1', DB_PORT: String(kho.cong), DB_USER: 'hop_thu_ung_dung', DB_PASSWORD: MK_UD, DB_NAME: TEN_KHO,
      },
    });
    const ghi = { cong, tienTrinh: p, ra: '' };
    let xong = false;
    const han = setTimeout(() => { if (!xong) { xong = true; p.kill('SIGKILL'); loi(new Error(`${tep} không lên:\n${ghi.ra}`)); } }, 40_000);
    const nghe = (b) => {
      ghi.ra += b;
      /* Phần cán bộ chỉ mở sau khi kiểm xong giờ kho + trigger nhật ký (503 trước đó) */
      if (!xong && /Trigger nhật ký chỉ ghi thêm: đủ bốn/.test(ghi.ra) && /chạy (ở cổng|tại)/.test(ghi.ra)) {
        xong = true; clearTimeout(han); ok(ghi);
      }
    };
    p.stdout.on('data', nghe);
    p.stderr.on('data', nghe);
    p.on('exit', (code) => { if (!xong) { xong = true; clearTimeout(han); loi(new Error(`${tep} thoát ${code}:\n${ghi.ra}`)); } });
  });
}

async function root(sql, thamSo) {
  const c = await kho.ketNoi();
  try {
    await c.query(`USE ${TEN_KHO}`);
    const [r] = await c.query(sql, thamSo);
    return r;
  } finally { await c.end(); }
}

async function ungDung() {
  return mysql.createConnection({ host: '127.0.0.1', port: kho.cong, user: 'hop_thu_ung_dung', password: MK_UD, database: TEN_KHO });
}

before(async () => {
  const coMysql = spawnSync('sh', ['-c', 'command -v mysql'], { encoding: 'utf8' }).status === 0;
  kho = coMysql ? await dungMysqlThat() : null;
  if (!kho) {
    lyDoBoQua = 'máy không có mysqld/mysql (apt-get install mysql-server-8.0) — BỎ QUA test kho thật của BUG-076';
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
  const tep = ['TRON_BO_DATABASE_V5.sql',
    ...fs.readdirSync(THU_MUC_DB).filter((f) => /^nang_cap_v\d+\.sql$/.test(f))
      .sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]))];
  for (const t of tep) loiDung.push(...chayTepSql(t));

  for (const [ten, vaiTro] of [['pho', 'manager'], ['cb1', 'handler']]) {
    const r = await root(`INSERT INTO staff (full_name, username, password_hash, role, is_active) VALUES (?, ?, 'x', ?, 1)`,
      [`Can bo ${ten}`, ten, vaiTro]);
    canBo[ten] = {
      id: r.insertId,
      ve: jwt.sign({ sub: r.insertId, username: ten, role: vaiTro, name: ten }, TEST_JWT_SECRET,
        { expiresIn: '2h', audience: 'hop-thu:can-bo' }),
    };
  }
  for (const t of ['src/index.js', 'src/may-chu-can-bo.js']) mayChu[t] = await batMayChu(t, await congTrong());
});

after(async () => {
  for (const m of Object.values(mayChu)) m.tienTrinh.kill('SIGKILL');
  await kho?.dong();
});

/** Gọi API bằng HTTP thật */
async function goi(tep, ai, cach, duong, than) {
  const r = await fetch(`http://127.0.0.1:${mayChu[tep].cong}${duong}`, {
    method: cach,
    headers: { 'Content-Type': 'application/json', ...(ai ? { Authorization: `Bearer ${canBo[ai].ve}` } : {}) },
    body: than ? JSON.stringify(than) : undefined,
  });
  let body = null;
  try { body = await r.json(); } catch { /* rỗng */ }
  return { status: r.status, body };
}

const KY_TU = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const maMoi = () => Array.from({ length: 6 }, () => KY_TU[crypto.randomInt(KY_TU.length)]).join('');
const NHOM = { to_giac: 1, khieu_nai: 2, phan_anh: 3 };

/**
 * Dựng một hồ sơ có tên kèm ĐỦ các bảng con (bằng root kho) — như hồ sơ thật sau vài ngày xử lý.
 * @returns {Promise<{ id: number, ma: string }>}
 */
async function taoHoSo({ nhom = 'to_giac', status = 'processing', anDanh = false } = {}) {
  const ma = maMoi();
  const r = await root(
    `INSERT INTO submissions (tracking_code, original_content, ai_processed_content, category_id, status, is_anonymous,
                              sender_name, sender_phone, sender_phone_hash, sender_email, ip_address, user_agent, device_id,
                              chat_pin_hash, incident_lat, incident_lng, content_hash, resolution_note)
     VALUES (?, 'NOI DUNG TO GIAC: ong X buon ma tuy tai nha so 5', 'Ban AI: ong X', ?, ?, ?, ?, ?, ?, ?, '10.0.0.9', 'UA-test', ?,
             'pinhash', 10.9, 106.6, ?, 'tra loi nguoi dan')`,
    [ma, NHOM[nhom], status, anDanh ? 1 : 0,
      anDanh ? null : 'enc:NguyenVanA', anDanh ? null : 'enc:0900000000', anDanh ? null : 'f'.repeat(64),
      anDanh ? null : 'enc:a@b.vn', `may-${ma}`, crypto.randomBytes(32).toString('hex')]
  );
  const id = r.insertId;
  await root(`INSERT INTO status_history (submission_id, old_status, new_status, note, changed_by) VALUES (?, 'received', 'processing', 'Sàng lọc: xác nhận', ?)`,
    [id, canBo.cb1.id]);
  await root(`INSERT INTO ghi_chu_noi_bo (submission_id, staff_id, noi_dung) VALUES (?, ?, 'Ghi chu goc: da goi lai nguoi bao, thong tin co that')`,
    [id, canBo.cb1.id]);
  await root(`INSERT INTO report_messages (submission_id, sender_type, message) VALUES (?, 'reporter', 'Toi la nguoi bao, so nha toi la 7')`, [id]);
  await root(`INSERT INTO bo_sung_thong_tin (submission_id, thu_tu, noi_dung) VALUES (?, 1, 'Bo sung: bien so xe 59A-12345')`, [id]);
  const anh = await root(`INSERT INTO submission_images (submission_id, image_url, storage, mime_type) VALUES (?, 'data:image/jpeg;base64,QUJD', 'base64', 'image/jpeg')`, [id]);
  await root(`INSERT INTO trich_chu_tep (tep_id, submission_id, trang_thai, noi_dung) VALUES (?, ?, 'xong', 'CCCD so 0790000')`, [anh.insertId, id]);
  await root(`INSERT INTO tep_khong_nhan (submission_id, loai, ly_do) VALUES (?, 'anh', 'Ảnh quá lớn')`, [id]);
  await root(`INSERT INTO dang_ky_thong_bao (submission_id, dia_chi_ma_hoa, tao_luc, het_han) VALUES (?, 'kc:v1:abc', NOW(), NOW() + INTERVAL 30 DAY)`, [id]);
  await root(`INSERT INTO khoa_mo_phong (submission_id, so_lan, dem_tu) VALUES (?, 1, NOW())`, [id]);
  return { id, ma };
}

const BANG_GIU = ['ghi_chu_noi_bo', 'status_history'];
const BANG_XOA = ['report_messages', 'bo_sung_thong_tin', 'submission_images', 'trich_chu_tep', 'tep_khong_nhan',
  'dang_ky_thong_bao', 'khoa_mo_phong'];

async function dem(bang, id) {
  const [r] = await root(`SELECT COUNT(*) AS n FROM ${bang} WHERE submission_id = ?`, [id]);
  return Number(r.n);
}

/** Hồ sơ đã bị xoá vĩnh viễn ĐÚNG theo SEC-DEC-076: khung + ghi chú + lịch sử còn; nội dung, danh tính, bảng con chứa nội dung mất */
async function kiemDaXoaGiuDauVet(id, ma, nhan) {
  const [s] = await root('SELECT * FROM submissions WHERE id = ?', [id]);
  assert.ok(s, `${nhan}: khung hồ sơ ${id} phải còn (giữ để ghi chú, lịch sử có chỗ bám)`);
  assert.equal(s.tracking_code, ma, `${nhan}: mã tra cứu phải còn để đối chiếu`);
  assert.ok(s.deleted_at, `${nhan}: hồ sơ vẫn ở trạng thái đã xoá`);
  for (const bang of BANG_GIU) assert.ok(await dem(bang, id) > 0, `${nhan}: ${bang} phải còn`);
  const [gc] = await root('SELECT noi_dung FROM ghi_chu_noi_bo WHERE submission_id = ? ORDER BY id LIMIT 1', [id]);
  assert.match(gc.noi_dung, /Ghi chu goc/, `${nhan}: nội dung ghi chú phải nguyên vẹn`);
  for (const bang of BANG_XOA) assert.equal(await dem(bang, id), 0, `${nhan}: ${bang} (nội dung / danh tính) phải bị xoá`);
  assert.equal(s.original_content, '', `${nhan}: nội dung người dân gửi phải bị xoá`);
  for (const cot of ['ai_processed_content', 'sender_name', 'sender_phone', 'sender_phone_hash', 'sender_email', 'ip_address',
    'user_agent', 'device_id', 'chat_pin_hash', 'incident_lat', 'incident_lng', 'content_hash', 'resolution_note']) {
    assert.equal(s[cot], null, `${nhan}: cột ${cot} phải bị xoá`);
  }
  assert.equal(Number(s.identity_erased), 1, `${nhan}: hồ sơ phải mang cờ đã xoá danh tính`);
}

/** Hồ sơ còn NGUYÊN — chưa bị xoá gì */
async function kiemConNguyen(id, nhan) {
  const [s] = await root('SELECT original_content, sender_name FROM submissions WHERE id = ?', [id]);
  assert.ok(s, `${nhan}: hồ sơ phải còn`);
  assert.match(s.original_content, /NOI DUNG TO GIAC/, `${nhan}: nội dung phải còn nguyên`);
  for (const bang of [...BANG_GIU, ...BANG_XOA]) assert.ok(await dem(bang, id) > 0, `${nhan}: ${bang} phải còn`);
}

async function nhatKy(action, id) {
  return root(`SELECT staff_id, target_type, target_id, details FROM staff_activity_logs WHERE action = ? AND target_id = ? ORDER BY id`,
    [action, id]);
}

/** Đặt hồ sơ vào thùng rác đã quá hạn giữ */
async function quaHan(id) {
  await root(`UPDATE submissions SET deleted_at = NOW() - INTERVAL ${NGAY_GIU + 1} DAY WHERE id = ?`, [id]);
}

const boQua = (t) => (lyDoBoQua ? (t.skip(lyDoBoQua), true) : false);

/* ---------------------------------------------------------------------------
   Kho
   --------------------------------------------------------------------------- */
test('BUG-076 kho: dựng đủ V5 + mọi tệp nâng cấp, không có lỗi ngoài các lỗi lặp cột đã biết', (t) => {
  if (boQua(t)) return;
  /* V5 đã gộp v2…v28 nên chạy lại các tệp cũ báo trùng cột / thiếu cột — đó là lỗi đã biết của lối dựng này.
     Tệp mới (v44) KHÔNG được có dòng ERROR nào. */
  assert.deepEqual(loiDung.filter((d) => /^nang_cap_v4[4-9]/.test(d)), []);
});

test('BUG-076 A8: ghi_chu_noi_bo và status_history đổi sang RESTRICT; các bảng con chứa nội dung giữ CASCADE', async (t) => {
  if (boQua(t)) return;
  const r = await root(`SELECT TABLE_NAME AS bang, DELETE_RULE AS luat FROM information_schema.REFERENTIAL_CONSTRAINTS
                         WHERE CONSTRAINT_SCHEMA = DATABASE() AND REFERENCED_TABLE_NAME = 'submissions'`);
  const luat = Object.fromEntries(r.map((x) => [x.bang, x.luat]));
  for (const b of BANG_GIU) assert.equal(luat[b], 'RESTRICT', `${b}: ${JSON.stringify(luat)}`);
  for (const b of ['report_messages', 'bo_sung_thong_tin', 'submission_images', 'trich_chu_tep', 'tep_khong_nhan',
    'dang_ky_thong_bao', 'khoa_mo_phong']) assert.equal(luat[b], 'CASCADE', `${b}: ${JSON.stringify(luat)}`);
});

test('BUG-076 v44: chạy lại trên kho ĐÃ CÓ dữ liệu (ghi chú, lịch sử) không lỗi, không đổi gì thêm', async (t) => {
  if (boQua(t)) return;
  const hs = await taoHoSo();
  assert.ok(fs.existsSync(path.join(THU_MUC_DB, 'nang_cap_v44.sql')), 'thiếu database/nang_cap_v44.sql');
  assert.deepEqual(chayTepSql('nang_cap_v44.sql'), []);
  assert.deepEqual(chayTepSql('nang_cap_v44.sql'), []);
  await kiemConNguyen(hs.id, 'sau khi chạy lại v44');
});

test('BUG-076 A9: tài khoản ứng dụng DELETE FROM submissions trực tiếp -> kho chặn (khoá ngoại: 1451, hoặc 1217 khi tài khoản không có quyền REFERENCES), ghi chú còn', async (t) => {
  if (boQua(t)) return;
  const hs = await taoHoSo();
  const c = await ungDung();
  try {
    await assert.rejects(c.query('DELETE FROM submissions WHERE id = ?', [hs.id]), (e) => [1217, 1451].includes(e.errno));
    /* Chỉ có lịch sử trạng thái (chưa ai ghi chú) cũng chặn — lịch sử là dấu vết được giữ */
    const r = await root(`INSERT INTO submissions (tracking_code, original_content, category_id) VALUES (?, 'x', 3)`, [maMoi()]);
    await root(`INSERT INTO status_history (submission_id, old_status, new_status) VALUES (?, 'received', 'processing')`, [r.insertId]);
    await assert.rejects(c.query('DELETE FROM submissions WHERE id = ?', [r.insertId]), (e) => [1217, 1451].includes(e.errno));
  } finally { await c.end(); }
  await kiemConNguyen(hs.id, 'A9');
});

test('BUG-076 B1: trigger vẫn chặn sửa / xoá ghi chú trực tiếp (1644)', async (t) => {
  if (boQua(t)) return;
  const hs = await taoHoSo();
  const c = await ungDung();
  try {
    await assert.rejects(c.query('UPDATE ghi_chu_noi_bo SET noi_dung = ? WHERE submission_id = ?', ['sua', hs.id]), (e) => e.errno === 1644);
    await assert.rejects(c.query('DELETE FROM ghi_chu_noi_bo WHERE submission_id = ?', [hs.id]), (e) => e.errno === 1644);
  } finally { await c.end(); }
});

/* ---------------------------------------------------------------------------
   Kịch bản gốc + A1…A7, trên CẢ HAI điểm khởi động mang router thùng rác (A10)
   --------------------------------------------------------------------------- */
for (const tep of ['src/index.js', 'src/may-chu-can-bo.js']) {
  test(`BUG-076 kịch bản gốc ${tep}: cb1 ghi chú + "Tin rác" một TỐ GIÁC có tên, 8 ngày sau tự mở thùng rác -> hồ sơ KHÔNG bị xoá`, async (t) => {
    if (boQua(t)) return;
    const hs = await taoHoSo({ nhom: 'to_giac', status: 'processing' });
    assert.equal((await goi(tep, 'cb1', 'POST', `/api/admin/submissions/${hs.id}/ghi-chu`, { noiDung: 'Da xac minh, nguoi bao noi that' })).status, 201);
    const ms = await goi(tep, 'cb1', 'POST', `/api/admin/submissions/${hs.id}/mark-spam`, { reason: 'bia dat' });
    assert.equal(ms.status, 200, JSON.stringify(ms.body));
    await quaHan(hs.id);
    const tr = await goi(tep, 'cb1', 'GET', '/api/admin/trash');
    assert.equal(tr.status, 200, JSON.stringify(tr.body));
    /* A5: tố giác bị "Tin rác" chờ lãnh đạo — không tự xoá dù quá 7 ngày */
    await kiemConNguyen(hs.id, 'tố giác bị Tin rác, quá hạn');
    const [s] = await root('SELECT giu_cho_lanh_dao FROM submissions WHERE id = ?', [hs.id]);
    assert.equal(Number(s.giu_cho_lanh_dao), 1, 'tố giác bị Tin rác phải giữ cho lãnh đạo');
    /* A7: nhật ký Tin rác có mã tra cứu + loại đối tượng */
    const nk = await nhatKy('mark_spam', hs.id);
    assert.equal(nk.length, 1);
    assert.equal(nk[0].target_type, 'submission');
    assert.equal(nk[0].details?.maTraCuu, hs.ma);
    assert.equal(nk[0].details?.nhom, 'to_giac');
  });

  test(`BUG-076 A3 ${tep}: tự dọn do CÁN BỘ THƯỜNG mở thùng rác -> giữ khung + ghi chú + lịch sử, xoá nội dung, ghi nhật ký TỪNG hồ sơ`, async (t) => {
    if (boQua(t)) return;
    const a = await taoHoSo({ nhom: 'phan_anh', status: 'processing' });
    const b = await taoHoSo({ nhom: 'khieu_nai', status: 'received' });
    for (const hs of [a, b]) {
      assert.equal((await goi(tep, 'cb1', 'POST', `/api/admin/submissions/${hs.id}/mark-spam`, {})).status, 200);
      await quaHan(hs.id);
    }
    const tr = await goi(tep, 'cb1', 'GET', '/api/admin/trash');
    assert.equal(tr.status, 200, JSON.stringify(tr.body));
    for (const hs of [a, b]) {
      await kiemDaXoaGiuDauVet(hs.id, hs.ma, `A3 ${hs.ma}`);
      const nk = await nhatKy('trash_auto_purge', hs.id);
      assert.equal(nk.length, 1, `A6: phải có đúng một dòng trash_auto_purge cho hồ sơ ${hs.id}`);
      assert.equal(nk[0].target_type, 'submission');
      assert.equal(nk[0].details?.maTraCuu, hs.ma);
      assert.ok(nk[0].details?.nhom);
      assert.equal(nk[0].details?.nguoiDanhRac, canBo.cb1.id);
      /* Khung đã xoá không hiện lại trong thùng rác, không khôi phục / xoá lại được */
      assert.ok(!tr.body.items.some((x) => x.id === hs.id), 'khung đã xoá không còn nằm trong thùng rác');
      assert.equal((await goi(tep, 'cb1', 'POST', `/api/admin/trash/${hs.id}/restore`)).status, 404);
      assert.equal((await goi(tep, 'pho', 'DELETE', `/api/admin/trash/${hs.id}`)).status, 404);
    }
  });

  test(`BUG-076 A1 ${tep}: lãnh đạo DELETE /trash/:id (tố giác chờ lãnh đạo) -> ghi chú, lịch sử còn; nội dung, danh tính mất`, async (t) => {
    if (boQua(t)) return;
    const hs = await taoHoSo({ nhom: 'to_giac' });
    assert.equal((await goi(tep, 'cb1', 'POST', `/api/admin/submissions/${hs.id}/mark-spam`, {})).status, 200);
    assert.equal((await goi(tep, 'cb1', 'DELETE', `/api/admin/trash/${hs.id}`)).status, 403, 'B2: cán bộ thường vẫn 403');
    const r = await goi(tep, 'pho', 'DELETE', `/api/admin/trash/${hs.id}`);
    assert.equal(r.status, 200, JSON.stringify(r.body));
    await kiemDaXoaGiuDauVet(hs.id, hs.ma, 'A1');
    const nk = await nhatKy('trash_purge', hs.id);
    assert.equal(nk.length, 1);
    assert.equal(nk[0].details?.maTraCuu, hs.ma);
  });
}

test('BUG-076 A2: lãnh đạo dọn sạch thùng rác -> mọi hồ sơ giữ khung + ghi chú + lịch sử', async (t) => {
  if (boQua(t)) return;
  const tep = 'src/index.js';
  const ds = [await taoHoSo({ nhom: 'to_giac' }), await taoHoSo({ nhom: 'phan_anh' })];
  for (const hs of ds) assert.equal((await goi(tep, 'cb1', 'POST', `/api/admin/submissions/${hs.id}/mark-spam`, {})).status, 200);
  assert.equal((await goi(tep, 'cb1', 'DELETE', '/api/admin/trash')).status, 403);
  const r = await goi(tep, 'pho', 'DELETE', '/api/admin/trash');
  assert.equal(r.status, 200, JSON.stringify(r.body));
  for (const hs of ds) await kiemDaXoaGiuDauVet(hs.id, hs.ma, `A2 ${hs.ma}`);
  const tr = await goi(tep, 'pho', 'GET', '/api/admin/trash');
  for (const hs of ds) assert.ok(!tr.body.items.some((x) => x.id === hs.id));
});

test('BUG-076 A4: tự dọn do LÃNH ĐẠO mở thùng rác -> giữ dấu vết, nhật ký mang tên người mở', async (t) => {
  if (boQua(t)) return;
  const tep = 'src/may-chu-can-bo.js';
  const hs = await taoHoSo({ nhom: 'phan_anh' });
  assert.equal((await goi(tep, 'cb1', 'POST', `/api/admin/submissions/${hs.id}/mark-spam`, {})).status, 200);
  await quaHan(hs.id);
  assert.equal((await goi(tep, 'pho', 'GET', '/api/admin/trash')).status, 200);
  await kiemDaXoaGiuDauVet(hs.id, hs.ma, 'A4');
  const nk = await nhatKy('trash_auto_purge', hs.id);
  assert.equal(nk.length, 1);
  assert.equal(nk[0].staff_id, canBo.pho.id);
});

test('BUG-076 A5: tố giác "Tin rác" ở HÀNG SÀNG LỌC và ở HÀNG KIỂM DUYỆT ẩn danh -> không tự xoá; lãnh đạo xoá tay được', async (t) => {
  if (boQua(t)) return;
  const tep = 'src/index.js';
  /* Hàng sàng lọc: tin có tên, status received */
  const sl = await taoHoSo({ nhom: 'to_giac', status: 'received' });
  assert.equal((await goi(tep, 'cb1', 'POST', `/api/admin/submissions/${sl.id}/mark-spam`, {})).status, 200);
  /* Hàng kiểm duyệt tin ẩn danh: nút "Tin rác" đi đường /review */
  const an = await taoHoSo({ nhom: 'to_giac', status: 'processing', anDanh: true });
  await root(`UPDATE submissions SET status = 'pending_review' WHERE id = ?`, [an.id]);
  const rv = await goi(tep, 'cb1', 'POST', `/api/admin/submissions/${an.id}/review`, { action: 'spam' });
  assert.equal(rv.status, 200, JSON.stringify(rv.body));
  /* Tố giác vào thùng rác TRƯỚC bản vá (không có cờ giữ) cũng không tự xoá */
  const cu = await taoHoSo({ nhom: 'to_giac' });
  await root('UPDATE submissions SET deleted_at = NOW(), deleted_by = ?, giu_cho_lanh_dao = 0 WHERE id = ?', [canBo.cb1.id, cu.id]);
  for (const hs of [sl, an, cu]) await quaHan(hs.id);
  assert.equal((await goi(tep, 'cb1', 'GET', '/api/admin/trash')).status, 200);
  for (const hs of [sl, an, cu]) await kiemConNguyen(hs.id, `A5 ${hs.ma}`);
  assert.equal((await goi(tep, 'pho', 'DELETE', `/api/admin/trash/${sl.id}`)).status, 200);
  await kiemDaXoaGiuDauVet(sl.id, sl.ma, 'A5 lãnh đạo xoá tay');
});

/* ---------------------------------------------------------------------------
   A6, A7 — ghi nhật ký không được thì không làm
   --------------------------------------------------------------------------- */
async function chanGhiNhatKy(action) {
  await root('DROP TRIGGER IF EXISTS trg_test_bug076_chan_ghi');
  await root(`CREATE TRIGGER trg_test_bug076_chan_ghi BEFORE INSERT ON staff_activity_logs FOR EACH ROW
              BEGIN IF NEW.action = '${action}' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'test BUG-076: chan ghi'; END IF; END`);
}
const boChanGhi = () => root('DROP TRIGGER IF EXISTS trg_test_bug076_chan_ghi');

test('BUG-076 A6: tự dọn mà KHÔNG ghi được nhật ký -> không xoá hồ sơ nào', async (t) => {
  if (boQua(t)) return;
  const tep = 'src/index.js';
  const hs = await taoHoSo({ nhom: 'phan_anh' });
  assert.equal((await goi(tep, 'cb1', 'POST', `/api/admin/submissions/${hs.id}/mark-spam`, {})).status, 200);
  await quaHan(hs.id);
  await chanGhiNhatKy('trash_auto_purge');
  try {
    await goi(tep, 'cb1', 'GET', '/api/admin/trash');
    await kiemConNguyen(hs.id, 'A6 ghi nhật ký hỏng');
  } finally { await boChanGhi(); }
  /* Ghi được lại -> lần mở sau dọn bình thường */
  assert.equal((await goi(tep, 'cb1', 'GET', '/api/admin/trash')).status, 200);
  await kiemDaXoaGiuDauVet(hs.id, hs.ma, 'A6 sau khi ghi được');
});

test('BUG-076 A7: "Tin rác" mà KHÔNG ghi được nhật ký -> báo lỗi, hồ sơ không vào thùng rác', async (t) => {
  if (boQua(t)) return;
  const tep = 'src/index.js';
  const hs = await taoHoSo({ nhom: 'phan_anh' });
  await chanGhiNhatKy('mark_spam');
  try {
    const r = await goi(tep, 'cb1', 'POST', `/api/admin/submissions/${hs.id}/mark-spam`, {});
    assert.equal(r.status, 500, JSON.stringify(r.body));
  } finally { await boChanGhi(); }
  const [s] = await root('SELECT deleted_at, status FROM submissions WHERE id = ?', [hs.id]);
  assert.equal(s.deleted_at, null, 'không ghi được nhật ký thì không đánh rác');
  assert.equal(s.status, 'processing');
});

/* ---------------------------------------------------------------------------
   Nhóm B — không được hỏng
   --------------------------------------------------------------------------- */
test('BUG-076 B3: khôi phục từ thùng rác trong 7 ngày mang theo ghi chú, lịch sử, nội dung', async (t) => {
  if (boQua(t)) return;
  const tep = 'src/index.js';
  const hs = await taoHoSo({ nhom: 'phan_anh' });
  assert.equal((await goi(tep, 'cb1', 'POST', `/api/admin/submissions/${hs.id}/mark-spam`, {})).status, 200);
  assert.equal((await goi(tep, 'cb1', 'GET', '/api/admin/trash')).status, 200);
  const r = await goi(tep, 'cb1', 'POST', `/api/admin/trash/${hs.id}/restore`);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  await kiemConNguyen(hs.id, 'B3');
  const [s] = await root('SELECT deleted_at FROM submissions WHERE id = ?', [hs.id]);
  assert.equal(s.deleted_at, null);
});

test('BUG-076 B4: người dân yêu cầu xoá danh tính (hồ sơ đã đóng) vẫn xoá danh tính thật', async (t) => {
  if (boQua(t)) return;
  const hs = await taoHoSo({ nhom: 'to_giac', status: 'resolved' });
  const r = await goi('src/index.js', null, 'POST', `/api/tracking/${hs.ma}/request-deletion`);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.status, 'done');
  const [s] = await root('SELECT sender_name, sender_phone, sender_email, device_id, identity_erased FROM submissions WHERE id = ?', [hs.id]);
  assert.deepEqual([s.sender_name, s.sender_phone, s.sender_email, s.device_id, Number(s.identity_erased)], [null, null, null, null, 1]);
  /* Ghi chú, lịch sử của hồ sơ vẫn còn */
  for (const bang of BANG_GIU) assert.ok(await dem(bang, hs.id) > 0);
});

test('BUG-076 B5: khung giữ lại không mang nội dung lớn (tệp, nội dung, trao đổi đã xoá)', async (t) => {
  if (boQua(t)) return;
  const tep = 'src/index.js';
  const hs = await taoHoSo({ nhom: 'phan_anh' });
  await root(`UPDATE submission_images SET image_url = CONCAT('data:image/jpeg;base64,', REPEAT('A', 200000)) WHERE submission_id = ?`, [hs.id]);
  assert.equal((await goi(tep, 'cb1', 'POST', `/api/admin/submissions/${hs.id}/mark-spam`, {})).status, 200);
  assert.equal((await goi(tep, 'pho', 'DELETE', `/api/admin/trash/${hs.id}`)).status, 200);
  const [s] = await root(`SELECT LENGTH(original_content) + COALESCE(LENGTH(ai_processed_content), 0) AS n FROM submissions WHERE id = ?`, [hs.id]);
  assert.equal(Number(s.n), 0);
  assert.equal(await dem('submission_images', hs.id), 0);
});

test('BUG-076 tệp xoá hồ sơ mẫu (xoa_ho_so_mau.sql) vẫn chạy được sau v44', async (t) => {
  if (boQua(t)) return;
  /*
   * BUG-080: hồ sơ mẫu đã có ghi chú nội bộ (chỉ ghi thêm, RESTRICT) thì để nguyên CẢ hồ sơ đó
   * (lịch sử lẫn dòng hồ sơ); các hồ sơ mẫu khác vẫn xoá được; chạy lại không hỏng, không đổi
   * gì thêm; hồ sơ thật (kể cả trùng mã DEMO) không bao giờ bị đụng. Một câu DELETE là nguyên tử:
   * một hồ sơ mẫu có ghi chú mà lọt vào câu xoá hồ sơ thì cả câu hỏng 1451 — không hồ sơ mẫu nào
   * bị xoá, trong khi câu trước đã xoá lịch sử của các hồ sơ mẫu khác.
   */
  const MA = ['DEMO01', 'DEMO02', 'DEMO03', 'DEMO04'];
  const hoSoMau = new Set();    // id các hồ sơ mẫu do kịch bản này biết (V5 + tự dựng)
  for (const r of await root(`SELECT id FROM submissions WHERE tracking_code IN (?)`, [MA])) hoSoMau.add(Number(r.id));

  /* Ảnh chụp mọi hồ sơ KHÔNG phải mẫu: dòng hồ sơ + số dòng lịch sử, ghi chú, tin trao đổi, ảnh */
  const anhChupHoSoThat = async () => JSON.stringify(await root(
    `SELECT s.id, s.tracking_code, s.sender_name, s.original_content,
            (SELECT COUNT(*) FROM status_history h WHERE h.submission_id = s.id) AS ls,
            (SELECT COUNT(*) FROM ghi_chu_noi_bo g WHERE g.submission_id = s.id) AS gc,
            (SELECT COUNT(*) FROM report_messages m WHERE m.submission_id = s.id) AS tn,
            (SELECT COUNT(*) FROM submission_images i WHERE i.submission_id = s.id) AS anh
       FROM submissions s WHERE s.id NOT IN (?) ORDER BY s.id`, [[0, ...hoSoMau]]));
  /* Trạng thái hồ sơ mẫu: mã -> [số dòng lịch sử, số ghi chú] (chỉ những hồ sơ còn) */
  const hoSoMauCon = async () => Object.fromEntries((await root(
    `SELECT s.tracking_code AS ma,
            (SELECT COUNT(*) FROM status_history h WHERE h.submission_id = s.id) AS ls,
            (SELECT COUNT(*) FROM ghi_chu_noi_bo g WHERE g.submission_id = s.id) AS gc
       FROM submissions s WHERE s.id IN (?) ORDER BY s.tracking_code`, [[0, ...hoSoMau]]))
    .map((r) => [r.ma, [Number(r.ls), Number(r.gc)]]));
  const ghiChu = (id) => root(`INSERT INTO ghi_chu_noi_bo (submission_id, staff_id, noi_dung) VALUES (?, ?, 'Ghi chu tren ho so mau')`, [id, canBo.cb1.id]);
  /* Dựng lại một hồ sơ mẫu như V5 (tên giả chữ thường, có một dòng lịch sử) */
  const datHoSoMau = async (ma, coGhiChu) => {
    const r = await root(`INSERT INTO submissions (tracking_code, original_content, category_id, sender_name, sender_phone, status)
                          VALUES (?, 'noi dung mau', 3, 'Nguyễn Văn Demo', '0909123456', 'received')`, [ma]);
    hoSoMau.add(r.insertId);   // trigger của kho tự ghi một dòng lịch sử 'received'
    if (coGhiChu) await ghiChu(r.insertId);
    return r.insertId;
  };
  /* Hồ sơ thật trùng mã mẫu (mã đã trống sau khi xoá mẫu): danh tính mã hoá / ẩn danh */
  const datHoSoThat = async (ma, ten) => {
    const r = await root(`INSERT INTO submissions (tracking_code, original_content, category_id, sender_name, is_anonymous, status)
                          VALUES (?, 'NOI DUNG THAT', 1, ?, ?, 'processing')`, [ma, ten, ten ? 0 : 1]);
    await root(`INSERT INTO status_history (submission_id, old_status, new_status, note) VALUES (?, 'received', 'processing', 'that')`, [r.insertId]);
    return r.insertId;
  };
  /** Đọc cột so_ho_so_mau_da_xoa trong đầu ra dạng bảng (tab) của mysql */
  const soDaXoa = (ra) => {
    const dong = ra.trim().split('\n').map((d) => d.split('\t'));
    const i = dong.findIndex((d) => d.includes('so_ho_so_mau_da_xoa'));
    assert.ok(i >= 0 && dong[i + 1], ra);
    return Number(dong[i + 1][dong[i].indexOf('so_ho_so_mau_da_xoa')]);
  };
  /** Chạy tệp, kiểm không ERROR, hồ sơ thật nguyên vẹn; trả số hồ sơ mẫu tệp báo đã xoá */
  const chay = async (nguoiChay) => {
    const truoc = await anhChupHoSoThat();
    const kq = chayTepSqlKetQua('xoa_ho_so_mau.sql', nguoiChay);
    assert.deepEqual(kq.loi, [], `chạy bằng ${nguoiChay}`);
    assert.equal(await anhChupHoSoThat(), truoc, 'hồ sơ thật không bao giờ bị đụng');
    return soDaXoa(kq.ra);
  };

  /* Ca 1 — không hồ sơ mẫu nào có ghi chú (V5 nguyên trạng, kể cả khi test khác đã chạy trước) */
  assert.deepEqual(Object.keys(await hoSoMauCon()), MA);
  assert.equal(await chay('quan_tri'), 4);
  assert.deepEqual(await hoSoMauCon(), {});
  /* Chạy lại lần hai: không lỗi, không đổi gì */
  assert.equal(await chay('quan_tri'), 0);

  /*
   * Ca chen (trọng tài P191): cán bộ thao tác trên hồ sơ mẫu ĐÚNG lúc tệp đang chạy giữa câu xoá
   * lịch sử và câu xoá hồ sơ. Kéo dài khoảng giữa bằng SLEEP để ca chen chắc chắn rơi vào đó (khoảng
   * này có thật, SLEEP chỉ nới nó ra). Bất biến: không hồ sơ mẫu nào CÒN mà mất lịch sử, tệp không lỗi.
   */
  const chayChen = async (ma, chen) => {
    const id = await datHoSoMau(ma, false);
    const lsTruoc = (await hoSoMauCon())[ma][0];
    const tep = fs.readFileSync(path.join(THU_MUC_DB, 'xoa_ho_so_mau.sql'), 'utf8')
      .replace(/(DELETE\s+h\s+FROM\s+status_history[\s\S]*?;)/i, '$1\nSELECT SLEEP(2);');
    assert.match(tep, /SLEEP\(2\)/);
    const truoc = await anhChupHoSoThat();
    const tienTrinh = spawn('mysql', ['-h127.0.0.1', `-P${kho.cong}`, '-uquan_tri', `-p${MK_QT}`,
      '--default-character-set=utf8mb4', TEN_KHO]);
    let ra = '', loi = '';
    tienTrinh.stdout.on('data', (b) => { ra += b; });
    tienTrinh.stderr.on('data', (b) => { loi += b; });
    const xong = new Promise((ok) => tienTrinh.on('close', ok));
    tienTrinh.stdin.end(tep);
    await new Promise((ok) => setTimeout(ok, 800));          // tệp đang ở SLEEP: lịch sử đã qua câu xoá
    const c = await ungDung();
    const ketQuaChen = await chen(c, id).then(() => 'được', (e) => `bị từ chối ${e.errno}`).finally(() => c.end());
    await xong;
    assert.deepEqual(loi.split('\n').filter((d) => /^ERROR/.test(d)), [], `chen ${ma} (${ketQuaChen})`);
    assert.match(ra, /so_ho_so_mau_da_xoa/);
    assert.equal(await anhChupHoSoThat(), truoc, 'hồ sơ thật không bao giờ bị đụng');
    const sau = (await hoSoMauCon())[ma];
    if (sau) assert.ok(sau[0] >= lsTruoc, `hồ sơ mẫu ${ma} còn mà mất lịch sử (${sau[0]} < ${lsTruoc}), chen ${ketQuaChen}`);
  };
  /* 5a: ghi chú chen vào */
  await chayChen('DEMO03', (c, id) => c.query(`INSERT INTO ghi_chu_noi_bo (submission_id, staff_id, noi_dung) VALUES (?, ?, 'Ghi chu chen')`, [id, canBo.cb1.id]));
  /* 5b: đổi trạng thái chen vào (máy chủ ghi kèm một dòng lịch sử) */
  await chayChen('DEMO04', async (c, id) => {
    await c.query(`UPDATE submissions SET status = 'processing' WHERE id = ?`, [id]);
    await c.query(`INSERT INTO status_history (submission_id, old_status, new_status, note, changed_by) VALUES (?, 'received', 'processing', 'chen', ?)`, [id, canBo.cb1.id]);
  });
  assert.deepEqual(await hoSoMauCon(), {}, 'khoá giữ hồ sơ mẫu tới khi xoá xong: thao tác chen phải chờ rồi hụt');

  /*
   * Ca lỗi giữa chừng (trọng tài P191 vòng 2): câu xoá hồ sơ hỏng SAU khi câu xoá lịch sử đã chạy
   * (ở đây: chờ khoá quá hạn 1205 vì một giao dịch khác đang giữ tin trao đổi của hồ sơ mẫu), mà
   * người chạy dùng `mysql --force` (hay `source` trong cửa sổ mysql) nên tệp không thoát ở lỗi.
   * Bất biến: không hồ sơ mẫu nào còn mà mất lịch sử; tệp không báo đã xoá khi chưa xoá.
   */
  /*
   * Hai biến thể: (a) 1205 chỉ huỷ CÂU hỏng, giao dịch còn; (b) trọng tài P191 vòng 3: deadlock 1213
   * huỷ CẢ giao dịch — với --force các câu sau chạy tiếp; nếu chúng chạy autocommit thì câu xoá lịch
   * sử được ghi luôn và ROLLBACK cuối tệp không còn gì để huỷ. Mô phỏng tất định (b) bằng một câu
   * ROLLBACK chèn ngay sau câu khoá hồ sơ mẫu (đúng tác dụng của 1213 lên giao dịch). (c) trọng tài
   * P191 vòng 4: `source` trong cửa sổ mysql mất kết nối khi câu khoá đang chờ -> mysql tự nối lại và
   * chạy lại CHÍNH câu khoá trên phiên mới (autocommit bật, không giao dịch, biến @ trống). Mô phỏng
   * bằng `SET autocommit = 1;` chèn ngay trước câu khoá.
   */
  for (const kieu of ['loi-cau', 'huy-ca-giao-dich', 'phien-moi']) {
    const huyCaGiaoDich = kieu !== 'loi-cau';
    const id = await datHoSoMau('DEMO03', false);
    await root(`INSERT INTO report_messages (submission_id, sender_type, message) VALUES (?, 'reporter', 'tin mau')`, [id]);
    const lsTruoc = (await hoSoMauCon()).DEMO03[0];
    const giu = await ungDung();
    try {
      await giu.query('START TRANSACTION');
      await giu.query('UPDATE report_messages SET message = message WHERE submission_id = ?', [id]);
      const truoc = await anhChupHoSoThat();
      const kq = chayTepSqlKetQua('xoa_ho_so_mau.sql', 'quan_tri', {
        them: ['--force'], truocTep: 'SET SESSION innodb_lock_wait_timeout = 1;\n',
        doiTep: (x) => {
          if (kieu === 'loi-cau') return x;
          const y = kieu === 'huy-ca-giao-dich'
            ? x.replace(/(FOR\s+UPDATE\s*;)/i, '$1\nROLLBACK;')
            : x.replace(/(\nSELECT\s+COUNT\(\*\)[^;]*FOR\s+UPDATE\s*;)/i, '\nSET autocommit = 1;$1');
          assert.notEqual(y, x, `phải chèn được câu mô phỏng ${kieu}`);
          return y;
        },
      });
      assert.ok(kq.loi.some((d) => /ERROR 1205/.test(d)) || huyCaGiaoDich, `phải chạm lỗi chờ khoá: ${kq.loi}`);
      assert.equal(await anhChupHoSoThat(), truoc, 'hồ sơ thật không bao giờ bị đụng');
      const con = (await hoSoMauCon()).DEMO03;
      if (con) {
        assert.equal(con[0], lsTruoc, `hồ sơ mẫu còn thì phải còn đủ lịch sử (lỗi giữa chừng phải huỷ cả giao dịch; kiểu: ${kieu})`);
        assert.equal(soDaXoa(kq.ra), 0, `chưa xoá được gì thì không được báo đã xoá: ${kq.ra}`);
      }
    } finally { await giu.query('ROLLBACK'); await giu.end(); }
    const conLai = (await hoSoMauCon()).DEMO03 ? 1 : 0;
    assert.equal(await chay('quan_tri'), conLai, 'hết khoá, chạy lại là xoá xong');
    assert.deepEqual(await hoSoMauCon(), {});
  }

  /*
   * Ca báo kết quả trên phiên mới (trọng tài P191 vòng 5): `source` mất kết nối ngay sau khi chốt ->
   * mysql nối lại, chạy câu báo kết quả trên phiên mới (biến @ trống). Không biết đã chốt hay chưa
   * thì không được báo "đã huỷ, không xoá gì" hay "xong" — phải nói rõ là không rõ.
   */
  {
    const tep = fs.readFileSync(path.join(THU_MUC_DB, 'xoa_ho_so_mau.sql'), 'utf8').replace(/--.*$/gm, '');
    const cauBao = tep.match(/SELECT\s[^;]*\bAS\s+so_ho_so_mau_da_xoa\b[^;]*;/i);
    assert.ok(cauBao, 'phải có câu báo kết quả');
    const [r] = await root(cauBao[0]);    // phiên mới: mọi biến @ đều NULL
    assert.equal(r.so_ho_so_mau_da_xoa, null, `phiên mới không được báo một con số: ${JSON.stringify(r)}`);
    assert.doesNotMatch(String(r.ket_qua), /KHONG XOA GI|^xong$/i, `phiên mới: ${JSON.stringify(r)}`);
    assert.match(String(r.ket_qua), /KHONG RO/i);
  }

  /* Ca 2 — kịch bản tái hiện của BUG-080: DEMO01 có ghi chú, DEMO02 không; DEMO03 là hồ sơ THẬT
     (danh tính mã hoá) trùng mã mẫu, DEMO04 là hồ sơ thật ẩn danh trùng mã mẫu */
  await datHoSoMau('DEMO01', true);
  await datHoSoMau('DEMO02', false);
  await datHoSoThat('DEMO03', 'enc:NguyenVanDemo');
  await datHoSoThat('DEMO04', null);
  assert.deepEqual(await hoSoMauCon(), { DEMO01: [1, 1], DEMO02: [1, 0] });
  assert.equal(await chay('quan_tri'), 1);
  assert.deepEqual(await hoSoMauCon(), { DEMO01: [1, 1] }, 'hồ sơ mẫu có ghi chú để nguyên cả lịch sử; hồ sơ mẫu khác xoá');
  /* Chạy lại lần hai — bằng tài khoản ứng dụng quyền tối thiểu của HUONG-DAN-TRIEN-KHAI B7
     (SELECT, INSERT, UPDATE, DELETE, EXECUTE): tệp không cần quyền gì hơn README (root) đã cấp */
  assert.equal(await chay('hop_thu_ung_dung'), 0);
  assert.deepEqual(await hoSoMauCon(), { DEMO01: [1, 1] });

  /* Ca 3 — mọi hồ sơ mẫu đều có ghi chú: không xoá gì, không mất lịch sử, không lỗi */
  await datHoSoMau('DEMO02', true);
  assert.deepEqual(await hoSoMauCon(), { DEMO01: [1, 1], DEMO02: [1, 1] });
  assert.equal(await chay('quan_tri'), 0);
  assert.equal(await chay('quan_tri'), 0);
  assert.deepEqual(await hoSoMauCon(), { DEMO01: [1, 1], DEMO02: [1, 1] });
});

test('BUG-076 trọng tài N1: khôi phục chạy chen với xoá vĩnh viễn -> khung đã xoá KHÔNG sống lại', async (t) => {
  if (boQua(t)) return;
  const tep = 'src/index.js';
  const hs = await taoHoSo({ nhom: 'phan_anh' });
  assert.equal((await goi(tep, 'cb1', 'POST', `/api/admin/submissions/${hs.id}/mark-spam`, {})).status, 200);
  /* Phiên khác giữ khoá dòng hồ sơ và đang xoá vĩnh viễn (đúng câu UPDATE của máy chủ) */
  const c = await kho.ketNoi();
  try {
    await c.query(`USE ${TEN_KHO}`);
    await c.query('START TRANSACTION');
    await c.query('SELECT id FROM submissions WHERE id = ? FOR UPDATE', [hs.id]);
    const khoiPhuc = goi(tep, 'cb1', 'POST', `/api/admin/trash/${hs.id}/restore`);   // SELECT đọc được, UPDATE chờ khoá
    await new Promise((ok) => setTimeout(ok, 800));
    await c.query(`UPDATE submissions SET original_content = '', identity_erased = 1, xoa_han_luc = NOW()
                    WHERE id = ? AND deleted_at IS NOT NULL AND xoa_han_luc IS NULL`, [hs.id]);
    await c.query('COMMIT');
    const r = await khoiPhuc;
    assert.equal(r.status, 404, JSON.stringify(r.body));
  } finally { await c.end(); }
  const [s] = await root('SELECT deleted_at, xoa_han_luc FROM submissions WHERE id = ?', [hs.id]);
  assert.ok(s.deleted_at, 'khung đã xoá vĩnh viễn không được quay về danh sách xử lý');
  assert.ok(s.xoa_han_luc);
});
