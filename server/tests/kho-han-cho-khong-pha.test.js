/**
 * BUG-065 — HẠN CHỜ KHO KHÔNG ĐƯỢC LÀM HỎNG THỨ KHÁC (nhóm B của Bug Log)
 *
 * Cắt truy vấn treo là đúng, nhưng chỗ nào đang "bắt lỗi kho rồi cho qua" thì một lỗi
 * hết hạn mới sẽ đi thẳng vào nhánh cho qua đó. Tệp này khoá:
 *   B1 gửi lại cùng mã lần gửi không thành đơn thứ hai khi kho chập chờn
 *   B2 giới hạn đếm / khoá / chống spam: kho lỗi hoặc hết hạn -> TỪ CHỐI, không cho qua
 *   B3 tác vụ nền và thao tác cán bộ dài có hạn riêng, không bị hạn yêu cầu web cắt
 *   B5 đủ ba điểm khởi động
 *   B6 không thêm biến môi trường mới
 *   B7 kết nối có truy vấn bị cắt bị HUỶ (kho tự hoàn tác giao dịch dở), không trả về pool
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { datBienMoiTruongHopLe } from './helpers-test.js';

datBienMoiTruongHopLe();

const doc = (p) => fs.readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8');
const ngu = (ms) => new Promise((ok) => setTimeout(ok, ms));

/* Lỗi kho thật kiểu mysql2 trả khi kho dừng / đường đứt */
const loiTuChoi = () => Object.assign(new Error('connect ECONNREFUSED 10.0.0.5:3306'), { code: 'ECONNREFUSED', fatal: true });
const loiMatKetNoi = () => Object.assign(new Error('Connection lost: The server closed the connection.'), { code: 'PROTOCOL_CONNECTION_LOST', fatal: true });
const poolLoi = (taoLoi) => ({ query: async () => { throw taoLoi(); } });

/* ---------------------------------------------------------------- B1 */
test('B1: kho lỗi khi kiểm cột mã lần gửi -> NÉM lỗi, không lặng lẽ bỏ qua bước nhận ra lần gửi lại', async () => {
  const { coCotLanGui } = await import('../src/lib/lan-gui.js');
  for (const taoLoi of [loiTuChoi, loiMatKetNoi]) {
    await assert.rejects(coCotLanGui(poolLoi(taoLoi)), undefined,
      'trả false = route coi như chưa có cột -> bỏ qua traLaiNeuDaNhan -> gửi lại thành đơn thứ hai');
  }
  /* Thiếu cột thật (chưa chạy v40) vẫn là false như cũ */
  const thieuCot = { query: async () => { throw Object.assign(new Error('Unknown column'), { code: 'ER_BAD_FIELD_ERROR' }); } };
  assert.equal(await coCotLanGui(thieuCot), false);
});

/* ---------------------------------------------------------------- B2 */
test('B2: chống spam — không kiểm được danh sách khoá vì kho lỗi -> NÉM lỗi, không coi là "không bị khoá"', async () => {
  const { xetTruocKhiNhan } = await import('../src/lib/chan-spam.js');
  const req = { body: { isAnonymous: false, deviceId: '0123abcd-0123-4abc-8abc-0123456789ab' } };
  for (const taoLoi of [loiTuChoi, loiMatKetNoi]) {
    await assert.rejects(xetTruocKhiNhan(poolLoi(taoLoi), req));
  }
  /* Thiếu bảng (chưa nâng cấp v12) vẫn cho qua như quyết định cũ */
  const thieuBang = { query: async () => { throw Object.assign(new Error('no table'), { code: 'ER_NO_SUCH_TABLE' }); } };
  assert.equal((await xetTruocKhiNhan(thieuBang, req)).chanNgam, false);
});

test('B2: chống trùng gần đúng (chặn cùng mạng) — kho lỗi -> NÉM lỗi, không coi là "không trùng"', async () => {
  const { kiemTraTrungLapGanDung } = await import('../src/lib/duplicate.js');
  for (const taoLoi of [loiTuChoi, loiMatKetNoi]) {
    await assert.rejects(kiemTraTrungLapGanDung(poolLoi(taoLoi), 'nội dung đủ dài để so độ tương đồng giữa hai tin', 'ip'));
  }
});

test('B2: các bộ đếm / khoá atomic — kho lỗi thì ném, không trả "được"', async () => {
  const { giuLuot } = await import('../src/lib/dem-gioi-han.js');
  const { datLuotThu } = await import('../src/lib/khoa-mo-phong.js');
  const { giuCho, datLaiChoThu } = await import('../src/lib/giu-cho-gui.js');
  datLaiChoThu();
  for (const taoLoi of [loiTuChoi, loiMatKetNoi]) {
    await assert.rejects(giuLuot(poolLoi(taoLoi), 'k', 3, 60));
    await assert.rejects(datLuotThu(poolLoi(taoLoi), 1));
    await assert.rejects(giuCho(poolLoi(taoLoi), ['mang:x']));
  }
});

test('B2: lỗi hết hạn do lớp hạn chờ sinh ra được nhận là "kho tạm ngưng" (để các nhánh trên ném lại)', async () => {
  const { boHanCho, laLoiKhoTamNgung } = await import('../src/lib/han-cho-kho.js');
  const kho = boHanCho(poolGia({ treMs: 10_000 }).goc, { hanNenMs: 50 });
  const e = await kho.query('SELECT 1').then(() => null, (x) => x);
  assert.ok(e && laLoiKhoTamNgung(e), String(e));
  assert.ok(laLoiKhoTamNgung(loiTuChoi()) && laLoiKhoTamNgung(loiMatKetNoi()));
  assert.ok(!laLoiKhoTamNgung(Object.assign(new Error('dup'), { code: 'ER_DUP_ENTRY' })));
  assert.ok(!laLoiKhoTamNgung(Object.assign(new Error('no table'), { code: 'ER_NO_SUCH_TABLE' })));
});

/* ---------------------------------------------------------------- B3, B7 */

/** Pool giả: mỗi truy vấn trả lời sau treMs; ghi lại kết nối nào bị release / destroy */
function poolGia({ treMs = 0 } = {}) {
  const ghi = { release: 0, destroy: 0, cau: [] };
  const goc = {
    async getConnection() {
      return {
        query: (sql) => { ghi.cau.push(sql); return ngu(treMs).then(() => [[{ kq: 1 }], []]); },
        execute: (sql) => { ghi.cau.push(sql); return ngu(treMs).then(() => [[{ kq: 1 }], []]); },
        release: () => { ghi.release += 1; },
        destroy: () => { ghi.destroy += 1; },
      };
    },
    end: async () => {},
  };
  return { goc, ghi };
}

/** Chạy `viec` trong ngữ cảnh một yêu cầu web (đúng middleware app dùng) */
async function trongYeuCau(viec, { lau = false, xongTruoc = false } = {}) {
  const { hanChoKho, choKhoLau } = await import('../src/lib/han-cho-kho.js');
  const { EventEmitter } = await import('node:events');
  const res = Object.assign(new EventEmitter(), { statusCode: 200, json() { return this; }, status(c) { this.statusCode = c; return this; }, set() { return this; } });
  return new Promise((ok, loi) => {
    hanChoKho()({}, res, () => {
      const chay = () => Promise.resolve().then(viec).then(ok, loi);
      if (lau) choKhoLau({}, res, chay);
      else if (xongTruoc) { res.emit('finish'); chay(); } else chay();
    });
  });
}

test('B3: tác vụ nền (ngoài yêu cầu web) KHÔNG bị hạn của yêu cầu web cắt', async () => {
  const { boHanCho } = await import('../src/lib/han-cho-kho.js');
  const { goc } = poolGia({ treMs: 150 });
  const kho = boHanCho(goc, { hanWebMs: 50, hanDaiMs: 100, hanNenMs: 1_000 });
  const [rows] = await kho.query('DELETE FROM dem_gioi_han WHERE het_han < NOW()');
  assert.deepEqual(rows, [{ kq: 1 }]);
  /* ...nhưng có hạn riêng: treo quá hạn nền thì vẫn bị cắt, không giữ kết nối mãi */
  const kho2 = boHanCho(poolGia({ treMs: 10_000 }).goc, { hanWebMs: 50, hanNenMs: 100 });
  await assert.rejects(kho2.query('SELECT 1'));
});

test('B3: trong yêu cầu web thì bị cắt ở hạn web; việc chạy tiếp SAU khi đã trả lời dùng hạn nền', async () => {
  const { boHanCho, laLoiKhoTamNgung } = await import('../src/lib/han-cho-kho.js');
  const kho = boHanCho(poolGia({ treMs: 150 }).goc, { hanWebMs: 50, hanDaiMs: 100, hanNenMs: 1_000 });
  const t0 = Date.now();
  const e = await trongYeuCau(() => kho.query('SELECT 1')).then(() => null, (x) => x);
  assert.ok(e && laLoiKhoTamNgung(e), 'yêu cầu web phải bị cắt ở hạn web');
  assert.ok(Date.now() - t0 < 140, `cắt sau ${Date.now() - t0} ms`);
  /* Việc lẻ chạy tiếp sau khi đã trả lời người dùng (ghi nhật ký, dọn dẹp...) */
  const [rows] = await trongYeuCau(() => kho.query('UPDATE x SET y = 1'), { xongTruoc: true });
  assert.deepEqual(rows, [{ kq: 1 }]);
});

test('B3: thao tác cán bộ dài (xuất, thống kê) được hạn dài riêng', async () => {
  const { boHanCho } = await import('../src/lib/han-cho-kho.js');
  const kho = boHanCho(poolGia({ treMs: 80 }).goc, { hanWebMs: 40, hanDaiMs: 500, hanNenMs: 1_000 });
  const [rows] = await trongYeuCau(() => kho.query('SELECT COUNT(*) FROM submissions'), { lau: true });
  assert.deepEqual(rows, [{ kq: 1 }]);
  /* Đúng các đường xuất / thống kê của cán bộ đã khai hạn dài */
  for (const [tep, duong] of [
    ['routes/admin/logs.js', '/xuat'], ['routes/admin/logs.js', '/thong-ke'],
    ['routes/admin/reports.js', '/summary'], ['routes/admin/reports.js', '/details'],
    ['routes/admin/dashboard.js', '/stats'],
  ]) {
    const re = new RegExp(`router\\.get\\('${duong.replace('/', '\\/')}',\\s*choKhoLau\\b`);
    assert.match(doc(tep), re, `${tep} ${duong}`);
  }
});

test('B3 / A1: hạn của MỘT yêu cầu là tổng thời gian chờ kho, không phải mỗi câu một hạn mới', async () => {
  const { boHanCho } = await import('../src/lib/han-cho-kho.js');
  const kho = boHanCho(poolGia({ treMs: 40 }).goc, { hanWebMs: 100, hanNenMs: 1_000 });
  const t0 = Date.now();
  /* Route bắt lỗi rồi hỏi tiếp (kiểu "chưa nâng cấp -> câu dự phòng"): 5 câu × 40 ms > 100 ms */
  const e = await trongYeuCau(async () => { for (let i = 0; i < 5; i++) await kho.query('SELECT 1'); })
    .then(() => null, (x) => x);
  assert.ok(e, 'phải bị cắt khi tổng thời gian chờ kho quá hạn');
  assert.ok(Date.now() - t0 < 180, `${Date.now() - t0} ms`);
});

test('B7: truy vấn bị cắt -> kết nối bị HUỶ (kho hoàn tác giao dịch dở), không trả về pool cho người sau', async () => {
  const { boHanCho } = await import('../src/lib/han-cho-kho.js');
  const { goc, ghi } = poolGia({ treMs: 10_000 });
  const kho = boHanCho(goc, { hanNenMs: 50 });
  await assert.rejects(kho.query('INSERT INTO submissions SET a = 1'));
  assert.equal(ghi.destroy, 1);
  assert.equal(ghi.release, 0);
  /* Truy vấn xong bình thường -> trả kết nối về pool */
  const ok = poolGia();
  await boHanCho(ok.goc).query('SELECT 1');
  assert.deepEqual([ok.ghi.release, ok.ghi.destroy], [1, 0]);
  /* Không có lối lấy kết nối riêng (giao dịch nhiều câu) đi vòng qua hạn chờ */
  assert.equal(kho.getConnection, undefined);
  for (const tep of fs.readdirSync(new URL('../src/', import.meta.url), { recursive: true })) {
    /* Chỗ DUY NHẤT được lấy kết nối riêng là chính lớp hạn chờ */
    if (!String(tep).endsWith('.js') || String(tep) === 'lib/han-cho-kho.js') continue;
    assert.doesNotMatch(doc(tep), /beginTransaction|\.getConnection\(/, tep);
    /* Giao dịch nhiều câu chỉ được chạy qua pool.chayRieng (BUG-069) — có hạn chờ từng câu */
    if (/START TRANSACTION/.test(doc(tep))) assert.match(doc(tep), /pool\.chayRieng\(/, tep);
  }
});

/* ---------------------------------------------------------------- B5, B6 */
test('B5: đủ ba điểm khởi động — index.js và nền tảng chung (máy chủ công khai, cán bộ) đều gắn hạn chờ kho', () => {
  assert.match(doc('index.js'), /ganHanChoKho\(app\)/);
  assert.match(doc('nen-tang.js'), /ganHanChoKho\(app\)/);
  assert.match(doc('may-chu-cong-khai.js'), /taoApp\(/);
  assert.match(doc('may-chu-can-bo.js'), /taoApp\(/);
  /* Gắn TRƯỚC mọi middleware khác (giới hạn lượt, đọc thân, route...) */
  for (const tep of ['index.js', 'nen-tang.js']) {
    const s = doc(tep);
    const i = s.indexOf('ganHanChoKho(app)');
    assert.ok(i > 0 && i < s.indexOf('app.use('), `${tep}: phải gắn trước app.use đầu tiên`);
  }
  /* pool dùng chung của mọi route đi qua lớp hạn chờ */
  assert.match(doc('db.js'), /export const pool = boHanCho\(/);
});

test('B6: không thêm biến môi trường mới (không có giá trị sai dạng nào làm yếu đi lặng lẽ)', () => {
  const cu = new Set(['DB_HOST', 'DB_PORT', 'DB_USER', 'DB_PASSWORD', 'DB_NAME', 'DB_SSL', 'DB_SSL_CA', 'DB_SSL_CA_PEM']);
  for (const tep of ['db.js', 'lib/han-cho-kho.js']) {
    for (const [, ten] of doc(tep).matchAll(/process\.env\.([A-Z0-9_]+)/g)) {
      assert.ok(cu.has(ten), `${tep}: biến mới ${ten}`);
    }
  }
});

/* ======================================================================
   Vòng 2 — các đường trọng tài (subagent, phiên FIX BUG-065) dựng được
   ====================================================================== */

test('H1 / A5: việc nền giữ cùng lúc nhiều nhất TRAN_VIEC_NEN kết nối — yêu cầu web luôn còn chỗ', async () => {
  const { boHanCho, TRAN_VIEC_NEN } = await import('../src/lib/han-cho-kho.js');
  let dangMuon = 0;
  let toiDa = 0;
  const goc = {
    async getConnection() {
      dangMuon += 1; toiDa = Math.max(toiDa, dangMuon);
      const tra = () => { dangMuon -= 1; };
      return { query: () => new Promise(() => {}), release: tra, destroy: tra };
    },
  };
  const kho = boHanCho(goc, { hanWebMs: 100, hanNenMs: 300 });
  /* 10 việc nền treo (vòng nạp chồng lượt lúc kho mất đường) */
  const nen = Array.from({ length: 10 }, () => kho.query('SELECT 1').catch((e) => e));
  await ngu(20);
  assert.ok(toiDa <= TRAN_VIEC_NEN, `việc nền giữ ${toiDa} kết nối`);
  assert.ok(TRAN_VIEC_NEN <= 3, 'pool có 10 kết nối: việc nền không được giữ quá 3');
  await Promise.all(nen);
});

test('H2: dò cột "chưa nâng cấp" gặp kho tạm ngưng -> NÉM, không kết luận thiếu cột (mất cờ tố giác mật, mất toạ độ...)', async () => {
  const { pool } = await import('../src/db.js');
  const goc = pool.query;
  const loiHangDoi = () => new Error('Queue limit reached.');   // pool đầy: lỗi trả về NGAY, không tốn hạn chờ
  const thamDo = [
    ['../src/lib/pham-vi-ho-so.js', 'coCotCo'],
    ['../src/lib/tep-khong-nhan.js', 'coBangTepKhongNhan'],
    ['../src/lib/hang-doi-trich-chu.js', 'coBangTrichChu'],
    ['../src/lib/bo-sung.js', 'coBangBoSung'],
    ['../src/lib/sang-loc.js', 'coCotSangLoc'],
  ];
  try {
    for (const [tep, ham] of thamDo) {
      const m = await import(tep);
      for (const taoLoi of [loiHangDoi, loiTuChoi, loiMatKetNoi]) {
        pool.query = async () => { throw taoLoi(); };
        await assert.rejects(m[ham](), undefined, `${ham} nuốt lỗi kho ${taoLoi().message}`);
      }
      /* Thiếu cột thật thì vẫn false như cũ */
      pool.query = async () => { throw Object.assign(new Error('Unknown column'), { code: 'ER_BAD_FIELD_ERROR' }); };
      assert.equal(await m[ham](), false, ham);
    }
  } finally {
    pool.query = goc;
  }
  /* Các hàm dò riêng trong route (không xuất ra) — mỗi khối bắt lỗi đều ném lại lỗi kho */
  for (const [tep, soCho] of [['routes/submissions.js', 2], ['routes/admin/submissions.js', 2], ['routes/admin/news.js', 1]]) {
    const n = (doc(tep).match(/catch \(err\) \{\s*\/\*[^*]*\*\/\s*if \(laLoiKhoTamNgung\(err\)\) throw err;/g) || []).length;
    assert.ok(n >= soCho, `${tep}: ${n}/${soCho} hàm dò cột ném lại lỗi kho`);
  }
});

test('H3 + H4: requireAuth khi kho tạm ngưng -> 503 (không 401 làm đăng xuất), không nhớ vai trò cũ trong JWT', async () => {
  const { pool } = await import('../src/db.js');
  const { requireAuth, xoaDemTrangThai } = await import('../src/middleware/auth.js');
  const { signAccessToken } = await import('../src/lib/token.js');
  const ve = signAccessToken({ id: 7, username: 'cb', role: 'admin', full_name: 'Cán bộ' });
  const goi = async () => {
    const res = { statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, set() { return this; }, json(b) { this.body = b; return this; } };
    const req = { headers: { authorization: `Bearer ${ve}` } };
    let qua = false;
    await requireAuth(req, res, () => { qua = true; });
    return { res, req, qua };
  };
  const goc = pool.query;
  try {
    /* H3: is_active đọc được, câu role bị cắt -> không qua với role 'admin' của JWT */
    xoaDemTrangThai();
    pool.query = async (sql) => {
      if (/SELECT is_active/.test(sql)) return [[{ is_active: 1 }]];
      throw new Error('Queue limit reached.');
    };
    let kq = await goi();
    assert.equal(kq.qua, false, 'không được cho qua bằng vai trò trong JWT khi không đọc được vai trò hiện hành');
    assert.equal(kq.res.statusCode, 503);
    /* Kho khoẻ lại, CSDL nói đã hạ quyền -> nhận ngay vai trò mới (không nhớ 'admin' 30 s) */
    pool.query = async (sql) => (/SELECT is_active/.test(sql) ? [[{ is_active: 1 }]] : [[{ role: 'handler' }]]);
    kq = await goi();
    assert.equal(kq.qua, true);
    assert.equal(kq.req.staff.role, 'handler');
    /* H4: kho tạm ngưng hẳn -> 503 "thử lại sau", KHÔNG 401 "tài khoản bị khoá" */
    xoaDemTrangThai();
    pool.query = async () => { throw loiMatKetNoi(); };
    kq = await goi();
    assert.equal(kq.qua, false);
    assert.equal(kq.res.statusCode, 503);
    assert.doesNotMatch(JSON.stringify(kq.res.body), /bị khoá/);
    /* Tài khoản bị khoá thật thì vẫn 401 */
    xoaDemTrangThai();
    pool.query = async () => [[{ is_active: 0 }]];
    kq = await goi();
    assert.equal(kq.res.statusCode, 401);
  } finally {
    pool.query = goc;
    xoaDemTrangThai();
  }
});

test('H7: đường xuất danh sách ngoài thẩm quyền cũng được hạn dài', () => {
  assert.match(doc('routes/admin/sang-loc.js'), /router\.get\('\/ngoai-tham-quyen\/xuat',\s*choKhoLau\b/);
});

/* ======================================================================
   Vòng 3 — trọng tài lượt 2
   ====================================================================== */

test('P2: mọi lỗi KẾT NỐI thật của mysql2 / MySQL đều là "kho tạm ngưng" (không thì dò cột kết luận nhầm "thiếu cột")', async () => {
  const { laLoiKhoTamNgung } = await import('../src/lib/han-cho-kho.js');
  const loi = (msg, them) => Object.assign(new Error(msg), them);
  for (const e of [
    loi("Can't add new command when connection is in closed state", { fatal: true }),
    loi('enqueue after fatal', { code: 'PROTOCOL_ENQUEUE_AFTER_FATAL_ERROR', fatal: true }),
    loi('Server shutdown in progress', { code: 'ER_SERVER_SHUTDOWN', errno: 1053 }),
    loi('read only', { code: 'ER_OPTION_PREVENTS_STATEMENT', errno: 1290 }),
    loi('too many', { code: 'ER_TOO_MANY_USER_CONNECTIONS', errno: 1203 }),
    loi('blocked', { code: 'ER_HOST_IS_BLOCKED', errno: 1129 }),
    loi('aborted', { code: 'ECONNABORTED' }),
  ]) assert.ok(laLoiKhoTamNgung(e), `${e.code || e.message}`);
  /* Lỗi câu lệnh vẫn KHÔNG phải — các nhánh "chưa nâng cấp" phải còn chạy */
  for (const code of ['ER_BAD_FIELD_ERROR', 'ER_NO_SUCH_TABLE', 'ER_DUP_ENTRY', 'ER_PARSE_ERROR']) {
    assert.ok(!laLoiKhoTamNgung(loi('x', { code })), code);
  }
});

test('P1: cán bộ đánh rác mà kho tạm ngưng lúc ghi khoá thiết bị -> NÉM (báo lỗi), không lặng lẽ "đã đánh dấu" mà mất khoá', async () => {
  const { khoaThietBi, xetKhoaTaiPham } = await import('../src/lib/chan-spam.js');
  const thietBi = '0123abcd-0123-4abc-8abc-0123456789ab';
  /* Câu đọc "thiết bị tin cậy" chạy được, câu ghi khoá bị cắt */
  const pool = { query: async (sql) => { if (/trusted_device/.test(sql)) return [[]]; throw loiMatKetNoi(); } };
  await assert.rejects(khoaThietBi(pool, { deviceId: thietBi, staffId: 1, lyDo: 'x', anDanh: false }));
  await assert.rejects(xetKhoaTaiPham(pool, { deviceId: thietBi, staffId: 1, anDanh: false }));
});
