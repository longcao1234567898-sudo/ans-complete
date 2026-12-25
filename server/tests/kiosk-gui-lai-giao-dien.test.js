/**
 * GIAO DIỆN KI-ỐT GỬI LẠI ĐÚNG LẦN NHẬP (BUG-067)
 *
 * Máy chủ chỉ nhận ra lần gửi lại khi giao diện giữ NGUYÊN mã lần gửi qua các lần bấm
 * "Tiếp nhận" của cùng một đơn, và chỉ đổi mã khi bắt đầu đơn mới. Kiểm HÀNH VI của
 * src/services/kioskLanGui.ts (dịch bằng TypeScript của frontend, chạy thật), cộng một
 * lớp kiểm tĩnh rằng trang ki-ốt thật sự dùng nó.
 *
 * Máy ki-ốt mở trang qua mạng nội bộ bằng http:// (không phải ngữ cảnh an toàn) —
 * crypto.randomUUID KHÔNG có ở đó; mã vẫn phải sinh được, đúng dạng UUID v4.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const GOC = new URL('../../', import.meta.url);
const require = createRequire(new URL('package.json', GOC));
let ts = null;
try { ts = require('typescript'); } catch { /* chưa cài phụ thuộc frontend */ }
const BO_QUA = ts ? false : 'cần phụ thuộc frontend (npm ci ở thư mục gốc) để dịch TypeScript';

async function napModule() {
  const nguon = await readFile(new URL('src/services/kioskLanGui.ts', GOC), 'utf8');
  const js = ts.transpileModule(nguon, { compilerOptions: { module: ts.ModuleKind.ES2020, target: ts.ScriptTarget.ES2020 } }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);
}

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

test('mã lần gửi đúng dạng UUID v4 — cả khi trình duyệt không có crypto.randomUUID (http nội bộ)', { skip: BO_QUA }, async () => {
  const m = await napModule();
  const goc = globalThis.crypto.randomUUID;
  try {
    Object.defineProperty(globalThis.crypto, 'randomUUID', { value: undefined, configurable: true });
    const ds = Array.from({ length: 200 }, () => m.taoMaLanGui());
    for (const ma of ds) assert.match(ma, UUID_V4);
    assert.equal(new Set(ds).size, ds.length);
  } finally {
    Object.defineProperty(globalThis.crypto, 'randomUUID', { value: goc, configurable: true });
  }
  assert.match(m.taoMaLanGui(), UUID_V4);
});

test('một đơn giữ NGUYÊN mã qua các lần bấm lại; đơn mới mới đổi mã', { skip: BO_QUA }, async () => {
  const m = await napModule();
  const lan1 = m.maChoLanGui(null);
  assert.match(lan1, UUID_V4);
  assert.equal(m.maChoLanGui(lan1), lan1, 'bấm lại sau lỗi phải gửi cùng mã');
  assert.notEqual(m.maChoLanGui(null), lan1);
});

test('lỗi khi gửi -> luôn GIỮ mã (đơn đang chờ xác nhận), không bao giờ biến lỗi thành màn "đã tiếp nhận"', { skip: BO_QUA }, async () => {
  const m = await napModule();
  const coTheDaLuu = Object.assign(new Error('… CÓ THỂ ĐÃ ĐƯỢC LƯU …'), {
    status: 503, duLieu: { code: 'KIOSK_CO_THE_DA_LUU', nhanRaLanGuiLai: true },
  });
  const a = m.xuLyLoiKiosk(coTheDaLuu);
  assert.equal(a.dangCho, true);
  assert.match(a.thongBao, /CÓ THỂ ĐÃ ĐƯỢC LƯU/);

  /* Trọng tài P172: 409 lệch nội dung từng được biến thành màn "đã tiếp nhận" với mã đơn của
     người khác. Giờ chỉ là lời báo; đơn vẫn đang chờ (giữ mã). */
  const khacBan = Object.assign(new Error('Lần gửi này khác …'), {
    status: 409, duLieu: { code: 'KIOSK_KHAC_BAN_DA_LUU', trackingCode: 'AB12CD', chatPin: '123456' },
  });
  const b = m.xuLyLoiKiosk(khacBan);
  assert.equal('ketQua' in b, false);
  assert.equal(b.dangCho, true);
  assert.doesNotMatch(JSON.stringify(b), /AB12CD|123456/);

  /* Lỗi kiểm dữ liệu (400): máy chủ chưa lưu gì — không phải "đang chờ", sửa form được */
  const c = m.xuLyLoiKiosk(Object.assign(new Error('Chưa chọn nhóm xử lý.'), { status: 400, duLieu: {} }));
  assert.equal(c.dangCho, false);
  assert.equal(c.thongBao, 'Chưa chọn nhóm xử lý.');

  /* Mất mạng (fetch ném TypeError, không có status) */
  const d = m.xuLyLoiKiosk(new TypeError('Failed to fetch'));
  assert.equal(d.dangCho, true);
  assert.match(d.thongBao, /có thể đã được lưu/i);
});

/** Kho lưu kiểu sessionStorage trong bộ nhớ */
function khoGia() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m };
}

test('mã đơn đang chờ sống qua tải lại trang (sessionStorage) — CHỈ mã + giờ, không danh tính', { skip: BO_QUA }, async () => {
  const m = await napModule();
  const kho = khoGia();
  const ma = m.taoMaLanGui();
  m.luuMaDangCho(kho, ma, 1_000_000);
  const tho = [...kho.m.values()].join('');
  assert.deepEqual(Object.keys(JSON.parse(tho)).sort(), ['luc', 'ma']);
  assert.deepEqual(m.docMaDangCho(kho, 1_000_000 + 60_000), { ma, luc: 1_000_000 });
  /* quá 24 giờ (máy chủ đã quên mã) -> bỏ */
  assert.equal(m.docMaDangCho(kho, 1_000_000 + 25 * 3600_000), null);
  m.xoaMaDangCho(kho);
  assert.equal(m.docMaDangCho(kho, 1_000_000), null);
  /* hỏng / sai dạng / bị chặn lưu trữ -> null, không ném */
  kho.setItem([...kho.m.keys()][0] || 'x', '{hong');
  assert.equal(m.docMaDangCho(kho, 0), null);
  assert.equal(m.docMaDangCho({ getItem() { throw new Error('chặn'); } }, 0), null);
  assert.doesNotThrow(() => m.luuMaDangCho({ setItem() { throw new Error('chặn'); } }, ma, 0));
  const sai = khoGia();
  m.luuMaDangCho(sai, 'khong-phai-uuid', 0);
  assert.equal(m.docMaDangCho(sai, 0), null);
});

test('trang ki-ốt gửi kèm mã lần gửi và dùng các hàm trên', async () => {
  const boChuThich = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
  const trang = boChuThich(await readFile(new URL('src/pages/admin/AdminKioskPage.tsx', GOC), 'utf8'));
  assert.match(trang, /from '\.\.\/\.\.\/services\/kioskLanGui'/);
  assert.match(trang, /maChoLanGui\(/);
  assert.match(trang, /xuLyLoiKiosk\(/);
  assert.match(trang, /JSON\.stringify\(\{[^}]*\bmaLanGui\b[^}]*\}\)/, 'thân yêu cầu ki-ốt thiếu maLanGui');
  /* Đơn đang chờ: mã sống qua tải lại trang, form khoá (không sửa thành đơn người khác), có nút
     bỏ đơn đang chờ để nhập đơn mới */
  assert.match(trang, /docMaDangCho\(/);
  assert.match(trang, /luuMaDangCho\(/);
  assert.match(trang, /xoaMaDangCho\(/);
  assert.ok((trang.match(/readOnly=\{dangCho\}|disabled=\{dangCho\}/g) || []).length >= 3, 'form không khoá khi đơn đang chờ');
  assert.match(trang, /boDonDangCho/);
});
