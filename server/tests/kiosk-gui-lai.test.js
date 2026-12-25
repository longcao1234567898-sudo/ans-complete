/**
 * KI-ỐT: LƯU ĐƠN BỊ CẮT Ở HẠN CHỜ MÀ VẪN GHI — GỬI LẠI KHÔNG THÀNH ĐƠN THỨ HAI (BUG-067)
 * ============================================================================
 *
 * Bản đầu-cuối trên MySQL thật (khoá bảng giữa hai phiên, hạn chờ 10 s thật) ở
 * kiosk-gui-lai-mysql.test.js — chỉ chạy khi có KIEM_KHO_MYSQL=1. Tệp này chạy trong
 * bộ test thường (SQLite): mô phỏng đúng hình dạng hỏng — câu INSERT ĐÃ GHI xong trong
 * kho nhưng máy ứng dụng nhận lỗi "kho tạm ngưng" (lib/han-cho-kho.js cắt ở hạn).
 *
 * Ghi nhớ thứ tự test: lib/lan-gui.js nhớ "đã có cột lan_gui_*" suốt tiến trình, nên
 * test "kho chưa chạy v40" (B6) phải đứng TRƯỚC mọi test thấy cột.
 */
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { datBienMoiTruongHopLe } from './helpers-test.js';
import { BO_QUA, dungCsdl, goi as goiGoc, CAN_BO, CAN_BO_5 } from './khung-sqlite.js';

datBienMoiTruongHopLe();

const { pool } = await import('../src/db.js');
const { signAccessToken } = await import('../src/lib/token.js');
const { default: adminRouter } = await import('../src/routes/admin/index.js');
const { kiemPin } = await import('../src/lib/bam-pin.js');
const kiosk = await import('../src/routes/admin/kiosk.js');

const goi = (staff, body) => goiGoc({
  duongGoc: '/api/admin', router: adminRouter, staff, signAccessToken, method: 'POST', duong: '/kiosk/submit', body,
});

let ctl;
/** Bật thì câu INSERT INTO submissions kế tiếp GHI XONG rồi mới ném lỗi kho tạm ngưng */
let catSauKhiGhi = 0;
/** Bật thì mọi câu nhắc tới cột lan_gui_* lỗi như kho chưa chạy nang_cap_v40.sql */
let khoChuaV40 = false;

beforeEach(() => {
  if (BO_QUA) return;
  ctl = dungCsdl(pool);
  catSauKhiGhi = 0;
  khoChuaV40 = false;
  const goc = pool.query;
  pool.query = async (sql, p) => {
    const cau = String(sql);
    if (khoChuaV40 && /lan_gui_/.test(cau)) {
      throw Object.assign(new Error("Unknown column 'lan_gui_bam' in 'field list'"), { code: 'ER_BAD_FIELD_ERROR' });
    }
    const kq = await goc(sql, p);
    if (catSauKhiGhi > 0 && /^\s*INSERT INTO submissions/i.test(cau)) {
      catSauKhiGhi -= 1;
      throw Object.assign(new Error('Kho dữ liệu tạm ngưng: truy vấn quá hạn'), { code: 'KHO_TAM_NGUNG', khoTamNgung: true });
    }
    return kq;
  };
});

let soDon = 0;
function donMoi(them = {}) {
  soDon += 1;
  return {
    content: `Tối qua khoảng 22 giờ tại ngõ ${soDon} đường Lê Lợi có nhóm thanh niên tụ tập đua xe, rú ga gây ồn ào `
      + 'và nguy hiểm cho người đi đường, đề nghị công an phường kiểm tra.',
    category: 'phan_anh',
    fullName: 'Nguyễn Văn Thử',
    phone: '0916284735',
    ...them,
  };
}
const soDonKiosk = () => ctl.db.prepare("SELECT COUNT(*) n FROM submissions WHERE ip_address = 'KIOSK'").get().n;
const donKiosk = () => ctl.db.prepare("SELECT * FROM submissions WHERE ip_address = 'KIOSK' ORDER BY id").all();
const nhatKy = (id) => ctl.db.prepare(
  "SELECT staff_id FROM staff_activity_logs WHERE action = 'kiosk_submit' AND CAST(target_id AS INTEGER) = ?"
).all(Number(id));   // SQLite lưu số vào cột TEXT dạng '1.0' — so theo số như cột BIGINT của MySQL

/* ---- B6: kho chưa chạy nang_cap_v40.sql — đứng ĐẦU tệp (xem chú thích đầu) ---------- */

test('B6: kho chưa có cột lan_gui_* -> ki-ốt vẫn nhận đơn như cũ (có mã lần gửi cũng không chặn)',
  { skip: BO_QUA }, async () => {
    khoChuaV40 = true;
    const r = await goi(CAN_BO, donMoi({ maLanGui: crypto.randomUUID() }));
    assert.equal(r.status, 201, r.text);
    assert.match(r.body.chatPin, /^\d{6}$/);
    assert.equal(soDonKiosk(), 1);
  });

test('B6: kho chưa có cột lan_gui_*, lưu bị cắt -> báo rõ "có thể đã lưu, kiểm danh sách trước khi nhập lại"',
  { skip: BO_QUA }, async () => {
    khoChuaV40 = true;
    catSauKhiGhi = 1;
    const r = await goi(CAN_BO, donMoi({ maLanGui: crypto.randomUUID() }));
    assert.equal(r.status, 503, r.text);
    assert.equal(r.body.code, 'KIOSK_CO_THE_DA_LUU');
    assert.equal(r.body.nhanRaLanGuiLai, false);
    assert.match(r.body.error, /danh sách/);
  });

/* ---- Nhóm A ------------------------------------------------------------------------- */

test('A1–A4: lưu bị cắt mà vẫn ghi -> gửi lại cùng mã lần gửi trả ĐÚNG đơn đó, không đơn thứ hai, PIN dùng được, có nhật ký',
  { skip: BO_QUA }, async () => {
    const don = donMoi({ maLanGui: crypto.randomUUID() });
    catSauKhiGhi = 1;
    const lan1 = await goi(CAN_BO, don);
    assert.equal(lan1.status, 503, lan1.text);
    /* A2: không mời "thử lại" mù như người dân — báo có thể đã lưu, gửi lại đúng lần này */
    assert.equal(lan1.body.code, 'KIOSK_CO_THE_DA_LUU', lan1.text);
    assert.equal(lan1.body.nhanRaLanGuiLai, true);
    assert.doesNotMatch(lan1.body.error, /Bà con vui lòng thử lại/);
    assert.equal(soDonKiosk(), 1, 'mô phỏng: câu INSERT đã ghi');

    const lan2 = await goi(CAN_BO, don);
    assert.ok([200, 201].includes(lan2.status), lan2.text);
    /* A1 */
    assert.equal(soDonKiosk(), 1, `gửi lại ra đơn thứ hai: ${donKiosk().map((d) => d.tracking_code)}`);
    const [giu] = donKiosk();
    /* A4 */
    assert.equal(lan2.body.trackingCode, giu.tracking_code);
    assert.ok(await kiemPin(lan2.body.chatPin, giu.chat_pin_hash), 'PIN trả về không mở được phòng trao đổi');
    assert.equal(lan2.body.daNhanTruoc, true);
    /* A3 */
    const nk = nhatKy(giu.id);
    assert.equal(nk.length, 1);
    assert.equal(Number(nk[0].staff_id), CAN_BO.id);

    /* Bấm thêm lần nữa: vẫn một đơn, một dòng nhật ký, cùng PIN */
    const lan3 = await goi(CAN_BO, don);
    assert.equal(lan3.body.trackingCode, giu.tracking_code);
    assert.equal(lan3.body.chatPin, lan2.body.chatPin);
    assert.equal(soDonKiosk(), 1);
    assert.equal(nhatKy(giu.id).length, 1);
  });

const batDau = () => ctl.db.prepare(
  "SELECT staff_id, details FROM staff_activity_logs WHERE action = 'kiosk_bat_dau'"
).all();

/* Trọng tài P172: hẹn giờ xem lại rồi ghi bù không đủ — khoá ghi kéo dài quá các mốc (mysqldump
   --lock-tables) hoặc máy chủ khởi động lại thì đơn vào kho mà không bao giờ có dấu ai nhập hộ.
   Dấu phải có TRƯỚC câu INSERT, không phụ thuộc lúc nào câu INSERT xong. */
for (const [ten, them] of [['có mã lần gửi', () => ({ maLanGui: crypto.randomUUID() })], ['giao diện cũ, không mã', () => ({})]]) {
  test(`A3 (${ten}): lưu bị cắt mà vẫn ghi, cán bộ KHÔNG gửi lại -> đã có dấu cán bộ + mã tra cứu của đơn đó`,
    { skip: BO_QUA }, async () => {
      catSauKhiGhi = 1;
      const r = await goi(CAN_BO, donMoi(them()));
      assert.equal(r.status, 503, r.text);
      const [giu] = donKiosk();
      const dau = batDau().filter((d) => JSON.parse(d.details).maTraCuu === giu.tracking_code);
      assert.equal(dau.length, 1, 'đơn bị cắt không có dấu ai nhập hộ');
      assert.equal(Number(dau[0].staff_id), CAN_BO.id);
    });
}

test('A3: dấu "bắt đầu lưu" không có danh tính người nộp (chỉ mã tra cứu)', { skip: BO_QUA }, async () => {
  const r = await goi(CAN_BO, donMoi({ maLanGui: crypto.randomUUID() }));
  assert.equal(r.status, 201, r.text);
  const [d] = batDau();
  assert.deepEqual(Object.keys(JSON.parse(d.details)), ['maTraCuu']);
});

/* Trọng tài P172: cán bộ xoá form sau lỗi rồi nhập CÔNG DÂN KHÁC (cùng mã lần gửi) — trả mã +
   PIN đơn người 1 là đưa người 2 chìa khoá hồ sơ người 1, còn đơn người 2 không được lưu mà
   màn hình báo "đã tiếp nhận". Lệch nội dung thì KHÔNG trả mã tra cứu / PIN. */
for (const [ten, sua] of [
  ['sửa nội dung', (d) => ({ ...d, content: `${d.content} Bổ sung: thường vào cuối tuần.` })],
  ['công dân khác', (d) => ({ ...donMoi(), maLanGui: d.maLanGui, fullName: 'Trần Thị Khác', phone: '0987162534' })],
]) {
  test(`cùng mã lần gửi mà khác nội dung (${ten}) -> 409, KHÔNG thêm đơn, KHÔNG trả mã tra cứu / PIN`,
    { skip: BO_QUA }, async () => {
      const don = donMoi({ maLanGui: crypto.randomUUID() });
      catSauKhiGhi = 1;
      assert.equal((await goi(CAN_BO, don)).status, 503);
      const r = await goi(CAN_BO, sua(don));
      assert.equal(r.status, 409, r.text);
      assert.equal(r.body.code, 'KIOSK_KHAC_BAN_DA_LUU');
      assert.equal(r.body.trackingCode, undefined, 'trả mã tra cứu đơn khác');
      assert.equal(r.body.chatPin, undefined, 'trả PIN đơn khác');
      const [giu] = donKiosk();
      assert.ok(!r.text.includes(giu.tracking_code));
      assert.equal(soDonKiosk(), 1);
      /* Gửi lại ĐÚNG bản đã lưu vẫn lấy được mã (A4) */
      const lai = await goi(CAN_BO, don);
      assert.equal(lai.body.trackingCode, giu.tracking_code);
    });
}

test('gửi trùng song song cùng mã (bấm hai lần) -> một đơn', { skip: BO_QUA }, async () => {
  const don = donMoi({ maLanGui: crypto.randomUUID() });
  const [a, b] = await Promise.all([goi(CAN_BO, don), goi(CAN_BO, don)]);
  assert.ok([200, 201, 409].includes(a.status) && [200, 201, 409].includes(b.status), `${a.text} | ${b.text}`);
  assert.equal(soDonKiosk(), 1);
});

/* ---- Nhóm B ------------------------------------------------------------------------- */

test('B3: cán bộ khác dùng lại đúng mã lần gửi + nội dung -> không nhận mã tra cứu / PIN đơn người khác',
  { skip: BO_QUA }, async () => {
    const don = donMoi({ maLanGui: crypto.randomUUID() });
    catSauKhiGhi = 1;
    assert.equal((await goi(CAN_BO, don)).status, 503);
    const [cuaA] = donKiosk();
    const b = await goi(CAN_BO_5, don);
    assert.notEqual(b.body?.trackingCode, cuaA.tracking_code, 'cán bộ khác đọc được mã tra cứu đơn không phải mình nhập');
    if (b.body?.chatPin) assert.equal(await kiemPin(b.body.chatPin, cuaA.chat_pin_hash), false);
  });

test('B3: mã lần gửi không đoán được — CSDL không giữ mã thô, PIN không suy từ mã khi không có bí mật máy chủ',
  { skip: BO_QUA }, async () => {
    const ma = crypto.randomUUID();
    const r = await goi(CAN_BO, donMoi({ maLanGui: ma }));
    assert.equal(r.status, 201, r.text);
    const [d] = donKiosk();
    assert.ok(d.lan_gui_bam, 'đơn ki-ốt có mã lần gửi phải lưu băm');
    assert.ok(!JSON.stringify(d).includes(ma), 'CSDL lưu mã lần gửi thô');
    assert.equal(r.body.chatPin, kiosk.pinKiosk(CAN_BO.id, ma));
  });

test('B3: chưa đăng nhập -> 401, không tạo gì', { skip: BO_QUA }, async () => {
  const r = await goi(null, donMoi({ maLanGui: crypto.randomUUID() }));
  assert.equal(r.status, 401);
  assert.equal(soDonKiosk(), 0);
});

test('B4: hai đơn khác nhau liên tiếp (cùng cán bộ — kể cả cùng nội dung; khác cán bộ) không bị gộp',
  { skip: BO_QUA }, async () => {
    const d1 = donMoi({ maLanGui: crypto.randomUUID() });
    const r1 = await goi(CAN_BO, d1);
    const r2 = await goi(CAN_BO, { ...d1, maLanGui: crypto.randomUUID() });
    const r3 = await goi(CAN_BO_5, donMoi({ maLanGui: crypto.randomUUID() }));
    const r4 = await goi(CAN_BO, donMoi());   // giao diện cũ, không mã
    for (const r of [r1, r2, r3, r4]) assert.equal(r.status, 201, r.text);
    assert.equal(new Set([r1, r2, r3, r4].map((r) => r.body.trackingCode)).size, 4);
    assert.equal(soDonKiosk(), 4);
  });

test('mã lần gửi sai dạng -> bỏ qua như không có (không 500, không chặn)', { skip: BO_QUA }, async () => {
  for (const ma of ['khong-phai-uuid', 12345, { a: 1 }, ['x']]) {
    const r = await goi(CAN_BO, donMoi({ maLanGui: ma }));
    assert.equal(r.status, 201, r.text);
  }
});

test('lỗi khác (không phải kho tạm ngưng) vẫn 500 như cũ, không đội lốt "có thể đã lưu"', { skip: BO_QUA }, async () => {
  const goc = pool.query;
  pool.query = async (sql, p) => {
    if (/^\s*INSERT INTO submissions/i.test(String(sql))) throw Object.assign(new Error('x'), { code: 'ER_PARSE_ERROR' });
    return goc(sql, p);
  };
  const r = await goi(CAN_BO, donMoi({ maLanGui: crypto.randomUUID() }));
  assert.equal(r.status, 500, r.text);
});

test('băm cũ QUÁ HẠN của đúng mã này (bộ dọn chưa kịp xoá) không chặn đơn mới, không trả đơn cũ', { skip: BO_QUA }, async () => {
  const { bamMaLanGui } = await import('../src/lib/lan-gui.js');
  const ma = crypto.randomUUID();
  ctl.db.prepare(`INSERT INTO submissions (tracking_code, original_content, category_id, status, ip_address, lan_gui_bam, created_at)
                  VALUES ('CU0001', 'đơn cũ', 3, 'received', 'KIOSK', ?, ?)`).run(bamMaLanGui(`kiosk:${CAN_BO.id}:${ma}`), ctl.luc(25 * 60));
  const r = await goi(CAN_BO, donMoi({ maLanGui: ma }));
  assert.equal(r.status, 201, r.text);
  assert.notEqual(r.body.trackingCode, 'CU0001');
  assert.equal(soDonKiosk(), 2);
});
