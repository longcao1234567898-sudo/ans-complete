/**
 * KI-ỐT: LƯU ĐƠN BỊ CẮT Ở HẠN CHỜ MÀ VẪN GHI -> GỬI LẠI KHÔNG THÀNH ĐƠN THỨ HAI (BUG-067)
 * ĐẦU-CUỐI TRÊN MYSQL 8 THẬT, QUA MÁY CHỦ THẬT (máy chủ cán bộ + máy chủ gộp)
 * ============================================================================
 *
 * Vì sao cần MySQL thật: cái hỏng nằm ở chỗ câu INSERT bị máy ứng dụng cắt ở hạn 10 s
 * (lib/han-cho-kho.js) nhưng VẪN chạy xong trong kho. SQLite trong bộ nhớ không có
 * khoá bảng giữa hai phiên, không có hạn chờ thật — không dựng lại được.
 *
 * ⚠️ TEST NÀY GHI VÀO CSDL: chỉ chạy trên database dựng riêng để thử (TRON_BO + các tệp
 * nâng cấp). Bật bằng KIEM_KHO_MYSQL=1 cùng DB_HOST / DB_PORT / DB_USER / DB_PASSWORD /
 * DB_NAME. Không có biến đó thì BỎ QUA (bộ test thường không được cần MySQL).
 *
 *   KIEM_KHO_MYSQL=1 DB_USER=ans DB_PASSWORD=... DB_NAME=hop_thu_an_ninh_so \
 *     node --test tests/kiosk-gui-lai-mysql.test.js
 *
 * Khoá dùng ở đây là LOCK TABLES submissions READ: phiên khác vẫn ĐỌC được (các câu
 * SELECT đầu route chạy qua), chỉ câu GHI phải đợi — đúng hình dạng "câu INSERT bị cắt".
 * Khoá WRITE chặn luôn câu SELECT đầu tiên của route, nên route bị cắt TRƯỚC khi gửi
 * INSERT: không có gì được ghi, không tái hiện được (đo ở phiên FIX BUG-067, xem test
 * cuối tệp — giữ lại để ghi nhận khác biệt với kịch bản cơ chế của phiên RETEST BUG-065).
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import net from 'node:net';
import { setTimeout as cho } from 'node:timers/promises';
import { TEST_JWT_SECRET, TEST_PEPPER, TEST_ENCRYPTION_KEY } from './helpers-test.js';

const BAT = process.env.KIEM_KHO_MYSQL === '1';
const BO_QUA = BAT ? false : 'cần KIEM_KHO_MYSQL=1 và một MySQL 8 dựng riêng để thử (xem đầu tệp)';

const KHO = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'hop_thu_an_ninh_so',
};

const SERVER = new URL('../', import.meta.url);
const MAT_KHAU = 'Kiem-thu-ki-ot-067!';
const DAU = `k067${Date.now().toString(36)}`;   // tên cán bộ thử riêng lần chạy này

let mysql;
let bcrypt;
let kho;          // kết nối quản trị của test (đọc / dọn)
const mayChu = [];
const canBo = {};

async function congTrong() {
  return new Promise((ok) => {
    const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); });
  });
}

/** Chạy một điểm khởi động thật của máy chủ; trả về địa chỉ gốc */
async function batMayChu(tep, bienCong) {
  const cong = await congTrong();
  const con = spawn(process.execPath, [tep], {
    cwd: SERVER,
    env: {
      ...process.env,
      NODE_ENV: 'development',
      JWT_SECRET: TEST_JWT_SECRET,
      HASH_PEPPER: TEST_PEPPER,
      ENCRYPTION_KEY: TEST_ENCRYPTION_KEY,
      DB_HOST: KHO.host, DB_PORT: String(KHO.port), DB_USER: KHO.user, DB_PASSWORD: KHO.password, DB_NAME: KHO.database,
      [bienCong]: String(cong),
      HOST: '127.0.0.1',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let nhatKy = '';
  con.stdout.on('data', (d) => { nhatKy += d; });
  con.stderr.on('data', (d) => { nhatKy += d; });
  mayChu.push(con);
  const goc = `http://127.0.0.1:${cong}`;
  for (let i = 0; i < 100; i++) {
    try {
      const r = await fetch(`${goc}/api/health`);
      if (r.status < 500 || r.status === 503) return goc;
    } catch { /* chưa nghe */ }
    if (con.exitCode !== null) break;
    await cho(100);
  }
  throw new Error(`máy chủ ${tep} không lên:\n${nhatKy}`);
}

async function dangNhap(goc, username) {
  const r = await fetch(`${goc}/api/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password: MAT_KHAU }),
  });
  const b = await r.json();
  assert.equal(r.status, 200, JSON.stringify(b));
  return b.accessToken;
}

async function guiKiosk(goc, token, than) {
  const t0 = Date.now();
  const r = await fetch(`${goc}/api/admin/kiosk/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(than),
  });
  return { status: r.status, body: await r.json().catch(() => null), ms: Date.now() - t0 };
}

let soDon = 0;
function donMoi(them = {}) {
  soDon += 1;
  return {
    content: `Tối qua khoảng 22 giờ tại ngõ ${soDon} đường Lê Lợi có nhóm thanh niên tụ tập đua xe, rú ga gây ồn ào `
      + `và nguy hiểm cho người đi đường, đề nghị công an phường kiểm tra (dấu thử ${DAU}-${soDon}-).`,
    category: 'phan_anh',
    fullName: 'Nguyễn Văn Thử',
    phone: '0916284735',
    ...them,
  };
}

/** Đơn của lần chạy này có nội dung chứa `chuoi` */
async function donChua(chuoi) {
  const [r] = await kho.query(
    "SELECT id, tracking_code, chat_pin_hash FROM submissions WHERE ip_address = 'KIOSK' AND original_content LIKE ? ORDER BY id",
    [`%${chuoi}%`]
  );
  return r;
}

async function nhatKyKiosk(id) {
  const [r] = await kho.query(
    "SELECT staff_id FROM staff_activity_logs WHERE action = 'kiosk_submit' AND target_id = ?", [String(id)]
  );
  return r;
}

/** Phiên MySQL khác giữ khoá bảng `kieu` trong `giay` giây rồi nhả. Trả về { nha }: promise nhả xong
    (bọc trong object — hàm async trả thẳng promise thì người gọi await luôn tới lúc nhả khoá). */
async function giuKhoa(kieu, giay) {
  const c = await mysql.createConnection(KHO);
  await c.query(`LOCK TABLES submissions ${kieu}`);
  const xong = (async () => {
    await c.query('SELECT SLEEP(?)', [giay]);
    await c.query('UNLOCK TABLES');
    await c.end();
  })();
  return { nha: xong };
}

/** Đợi tới khi đơn chứa `chuoi` có trong kho (câu INSERT bị cắt chạy tiếp sau khi nhả khoá) */
async function doiCoDon(chuoi, n = 1) {
  for (let i = 0; i < 50; i++) {
    if ((await donChua(chuoi)).length >= n) return;
    await cho(100);
  }
}

before(async () => {
  if (BO_QUA) return;
  mysql = (await import('mysql2/promise')).default;
  bcrypt = (await import('bcryptjs')).default;
  kho = await mysql.createConnection(KHO);
  const bam = await bcrypt.hash(MAT_KHAU, 10);
  for (const ten of ['a', 'b']) {
    const [r] = await kho.query(
      "INSERT INTO staff (full_name, username, password_hash, role, is_active) VALUES (?, ?, ?, 'handler', 1)",
      [`Cán bộ thử ${ten}`, `${DAU}${ten}`, bam]
    );
    canBo[ten] = { id: r.insertId, username: `${DAU}${ten}` };
  }
});

after(async () => {
  for (const c of mayChu) c.kill('SIGKILL');
  if (kho) await kho.end();
});

for (const [tep, bienCong] of [['src/may-chu-can-bo.js', 'ADMIN_PORT'], ['src/index.js', 'PORT']]) {
  test(`${tep}: lưu đơn bị cắt ở hạn chờ mà vẫn ghi -> cán bộ gửi lại KHÔNG thành đơn thứ hai (A1–A4, B1)`,
    { skip: BO_QUA, timeout: 90_000 }, async () => {
      const goc = await batMayChu(tep, bienCong);
      const token = await dangNhap(goc, canBo.a.username);
      const don = donMoi({ maLanGui: crypto.randomUUID() });
      const dau = don.content.match(/dấu thử (\S+)\)/)[1];

      const { nha } = await giuKhoa('READ', 15);
      let lan1;
      try {
        lan1 = await guiKiosk(goc, token, don);
      } finally {
        await nha;   // nhả khoá dù test hỏng giữa chừng — không để khoá đè lên test sau
      }
      /* B1: kho bị khoá -> vẫn 503 nhanh (hạn 10 s của BUG-065), không treo tới khi nhả khoá */
      assert.equal(lan1.status, 503, JSON.stringify(lan1.body));
      assert.ok(lan1.ms < 13_000, `kiosk treo ${lan1.ms} ms`);
      await doiCoDon(dau);
      const sauLan1 = await donChua(dau);
      assert.equal(sauLan1.length, 1, 'câu INSERT bị cắt đã ghi xong đơn trong kho (kịch bản BUG-067)');

      const lan2 = await guiKiosk(goc, token, don);
      assert.ok([200, 201].includes(lan2.status), JSON.stringify(lan2.body));
      const sauLan2 = await donChua(dau);
      /* A1 */
      assert.equal(sauLan2.length, 1, `gửi lại ra đơn thứ hai: ${sauLan2.map((d) => d.tracking_code).join(', ')}`);
      /* A4: mã tra cứu và PIN trả về là của ĐÚNG đơn được giữ, PIN dùng được */
      assert.equal(lan2.body.trackingCode, sauLan2[0].tracking_code);
      assert.match(String(lan2.body.chatPin), /^\d{6}$/);
      const { kiemPin } = await import('../src/lib/bam-pin.js');
      assert.ok(await kiemPin(lan2.body.chatPin, sauLan2[0].chat_pin_hash), 'PIN trả về không mở được phòng trao đổi');
      /* A3: đơn giữ lại có dấu người nhập hộ, đúng một dòng */
      const nk = await nhatKyKiosk(sauLan2[0].id);
      assert.equal(nk.length, 1, `nhật ký kiosk_submit của đơn: ${nk.length} dòng`);
      assert.equal(Number(nk[0].staff_id), canBo.a.id);

      /* Gửi lại lần nữa (cán bộ bấm hai lần): vẫn một đơn, vẫn một dòng nhật ký, cùng PIN */
      const lan3 = await guiKiosk(goc, token, don);
      assert.equal(lan3.body.trackingCode, lan2.body.trackingCode);
      assert.equal(lan3.body.chatPin, lan2.body.chatPin);
      assert.equal((await donChua(dau)).length, 1);
      assert.equal((await nhatKyKiosk(sauLan2[0].id)).length, 1);

      /* A2: lần đầu bị cắt — cán bộ không được mời "thử lại" mù như người dân, mà được báo đơn
         có thể đã lưu và gửi lại đúng lần này (không nhập đơn mới) */
      assert.equal(lan1.body?.code, 'KIOSK_CO_THE_DA_LUU', JSON.stringify(lan1.body));
      assert.doesNotMatch(String(lan1.body?.error), /Bà con vui lòng thử lại/,
        `cán bộ nhận câu mời thử lại mù: ${lan1.body?.error}`);
    });
}

test('A3: lưu bị cắt mà vẫn ghi, cán bộ KHÔNG gửi lại -> vẫn có dấu cán bộ nhập hộ đơn đó',
  { skip: BO_QUA, timeout: 90_000 }, async () => {
    const goc = await batMayChu('src/may-chu-can-bo.js', 'ADMIN_PORT');
    const token = await dangNhap(goc, canBo.a.username);
    const don = donMoi({ maLanGui: crypto.randomUUID() });
    const dau = don.content.match(/dấu thử (\S+)\)/)[1];
    const { nha } = await giuKhoa('READ', 15);
    let r;
    try { r = await guiKiosk(goc, token, don); } finally { await nha; }
    assert.equal(r.status, 503);
    await doiCoDon(dau);
    const [giu] = await donChua(dau);
    assert.ok(giu, 'câu INSERT bị cắt đã ghi');
    /* Dấu ai nhập hộ có TRƯỚC câu INSERT (không phụ thuộc khoá kéo dài bao lâu) */
    const [nk] = await kho.query(
      "SELECT staff_id FROM staff_activity_logs WHERE action = 'kiosk_bat_dau' AND JSON_EXTRACT(details, '$.maTraCuu') = ?",
      [giu.tracking_code]
    );
    assert.equal(nk.length, 1, 'đơn bị cắt không có dấu ai nhập hộ');
    assert.equal(Number(nk[0].staff_id), canBo.a.id);
  });

test('B3: cán bộ khác dùng lại đúng mã lần gửi -> không đọc được mã tra cứu / PIN đơn của người khác',
  { skip: BO_QUA, timeout: 60_000 }, async () => {
    const goc = await batMayChu('src/may-chu-can-bo.js', 'ADMIN_PORT');
    const ta = await dangNhap(goc, canBo.a.username);
    const tb = await dangNhap(goc, canBo.b.username);
    const don = donMoi({ maLanGui: crypto.randomUUID() });
    const a = await guiKiosk(goc, ta, don);
    assert.equal(a.status, 201, JSON.stringify(a.body));
    const b = await guiKiosk(goc, tb, don);
    assert.ok(!b.body?.trackingCode || b.body.trackingCode !== a.body.trackingCode,
      'cán bộ B nhận được mã tra cứu đơn cán bộ A nhập');
    assert.ok(!b.body?.chatPin || b.body.chatPin !== a.body.chatPin);
  });

test('B4: hai đơn khác nhau nhập liên tiếp (cùng / khác cán bộ, cả cùng nội dung) không bị gộp',
  { skip: BO_QUA, timeout: 60_000 }, async () => {
    const goc = await batMayChu('src/may-chu-can-bo.js', 'ADMIN_PORT');
    const ta = await dangNhap(goc, canBo.a.username);
    const tb = await dangNhap(goc, canBo.b.username);
    const d1 = donMoi({ maLanGui: crypto.randomUUID() });
    const d2 = { ...d1, maLanGui: crypto.randomUUID() };   // cùng nội dung, lần nhập khác
    const d3 = donMoi({ maLanGui: crypto.randomUUID() });
    const r1 = await guiKiosk(goc, ta, d1);
    const r2 = await guiKiosk(goc, ta, d2);
    const r3 = await guiKiosk(goc, tb, d3);
    for (const r of [r1, r2, r3]) assert.equal(r.status, 201, JSON.stringify(r.body));
    assert.equal(new Set([r1, r2, r3].map((r) => r.body.trackingCode)).size, 3);
  });

test('ghi nhận: khoá WRITE chặn cả câu SELECT đầu route -> bị cắt TRƯỚC INSERT, không ghi gì',
  { skip: BO_QUA, timeout: 60_000 }, async () => {
    const goc = await batMayChu('src/may-chu-can-bo.js', 'ADMIN_PORT');
    const token = await dangNhap(goc, canBo.a.username);
    const don = donMoi({ maLanGui: crypto.randomUUID() });
    const dau = don.content.match(/dấu thử (\S+)\)/)[1];
    const { nha } = await giuKhoa('WRITE', 15);
    let r;
    try { r = await guiKiosk(goc, token, don); } finally { await nha; }
    assert.equal(r.status, 503);
    assert.ok(r.ms < 13_000, `kiosk treo ${r.ms} ms`);
    await cho(500);
    assert.equal((await donChua(dau)).length, 0);
  });
