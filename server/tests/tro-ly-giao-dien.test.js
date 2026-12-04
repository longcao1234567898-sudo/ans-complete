/**
 * TRỢ LÝ HỎI ĐÁP — PHẦN NỐI VỚI GIAO DIỆN (P148, ADR-010)
 *
 * tro-ly-hoi-dap.test.js đo việc hiểu câu hỏi; tri-thuc-tro-ly.test.js canh câu trả lời
 * khớp hệ thống thật. Tệp này canh những chỗ nối mà sửa nhầm thì không test nào kia đỏ:
 *   - lịch sử trò chuyện quay lại localStorage (lộ trên máy dùng chung)
 *   - giao diện lại hỏi máy chủ "có AI không" trước khi phân loại (phụ thuộc ngầm cũ)
 *   - bộ tri thức bị nhập tĩnh, nặng lần mở trang đầu của mọi người
 *   - tri thức thêm tham số đơn vị mà aiService.ts quên truyền từ UNIT
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';

const goc = (p) => new URL(`../../${p}`, import.meta.url);
const doc = (p) => readFile(goc(p), 'utf8');

/** Mọi tệp .ts/.tsx/.js trong src/ (đường dẫn tương đối gốc dự án) */
async function tepGiaoDien(thuMuc = 'src') {
  const ds = [];
  for (const m of await readdir(goc(thuMuc), { withFileTypes: true })) {
    const p = `${thuMuc}/${m.name}`;
    if (m.isDirectory()) ds.push(...(await tepGiaoDien(p)));
    else if (/\.(tsx?|js)$/.test(m.name) && !m.name.endsWith('.d.ts')) ds.push(p);
  }
  return ds;
}

/** Bỏ chú thích để câu giải thích lịch sử trong chú thích không làm test đỏ oan */
const boChuThich = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

test('lịch sử trò chuyện giữ ở sessionStorage, không lưu lâu dài trên máy (máy dùng chung)', async () => {
  const ma = boChuThich(await doc('src/hooks/useChat.ts'));
  assert.ok(!/localStorage\.setItem|useLocalStorage\s*[<(]/.test(ma),
    'useChat ghi lịch sử vào localStorage — người dùng sau trên máy dùng chung đọc được điều bà con định tố giác');
  assert.match(ma, /sessionStorage\.setItem/, 'useChat phải giữ lịch sử ở sessionStorage');
  assert.match(ma, /localStorage\.removeItem\(\s*STORAGE_KEYS\.chatCu\s*\)/,
    'phải xoá lịch sử cũ (trước P148) còn nằm ở localStorage');
  const hang = await doc('src/utils/constants.ts');
  assert.match(hang, /chatCu:\s*'htans_chat_history'/, 'khoá xoá phải đúng khoá bản cũ đã dùng');
});

test('giao diện không còn hỏi máy chủ "có AI không" hay gửi câu hỏi trò chuyện lên máy chủ', async () => {
  const sai = [];
  for (const p of await tepGiaoDien()) {
    const ma = boChuThich(await doc(p));
    if (/backendHasAI|\/api\/ai\/(status|chat)\b/.test(ma)) sai.push(p);
  }
  assert.deepEqual(sai, [],
    'còn chỗ gọi /api/ai/status, /api/ai/chat hoặc backendHasAI — máy chủ đã gỡ hai đường này, '
    + 'và chờ "có AI" là phân loại âm thầm rơi về bản rút gọn (ADR-010)');
});

test('bộ máy và tri thức chỉ nạp động — không nằm trong gói tải lần mở trang đầu', async () => {
  const sai = [];
  for (const p of await tepGiaoDien()) {
    if (p.startsWith('src/tro-ly/')) continue;
    const ma = boChuThich(await doc(p));
    /* import kiểu (import type …) bị xoá khi dựng nên được phép; import giá trị thì không */
    for (const d of ma.match(/^\s*import\s+(?!type\b)[^;]*?from\s+['"][^'"]*tro-ly\/[^'"]+['"]/gm) ?? []) sai.push(`${p}: ${d.trim()}`);
  }
  assert.deepEqual(sai, []);
  const dv = await doc('src/services/aiService.ts');
  assert.match(dv, /import\(\s*'\.\.\/tro-ly\/dong-co\.js'\s*\)/);
  assert.match(dv, /import\(\s*'\.\.\/tro-ly\/tri-thuc\.js'\s*\)/);
});

test('mọi tham số đơn vị tri thức nhận được đều truyền từ UNIT (aiService.ts)', async () => {
  const kieu = await doc('src/tro-ly/tri-thuc.d.ts');
  const khoi = kieu.match(/export interface DonVi \{([\s\S]*?)\n\}/);
  assert.ok(khoi, 'không tìm thấy interface DonVi trong tri-thuc.d.ts');
  const truong = [...khoi[1].matchAll(/^\s*(\w+)\??:/gm)].map((m) => m[1]);
  assert.ok(truong.length >= 10, `đọc được quá ít trường DonVi (${truong.length}) — mẫu đọc đã lệch`);

  const dv = await doc('src/services/aiService.ts');
  const ham = dv.match(/function donViChoTroLy\(\): DonVi \{([\s\S]*?)\n\}/);
  assert.ok(ham, 'không tìm thấy donViChoTroLy trong aiService.ts');
  const thieu = truong.filter((t) => !new RegExp(`^\\s*${t}:`, 'm').test(ham[1]));
  assert.deepEqual(thieu, [], 'tri thức có tham số này nhưng giao diện không truyền — câu trả lời sẽ thiếu thông tin đơn vị');
});

test('tên hiển thị là "Chatbox hỗ trợ" ở giao diện và trong lời bot tự xưng (P149)', async () => {
  const chu = await doc('src/i18n/chu.ts');
  assert.match(chu, /'tl\.ten':\s*'Chatbox hỗ trợ'/, 'tên khung tiếng Việt phải là "Chatbox hỗ trợ"');
  assert.match(chu, /'tl\.ten':\s*'Support chatbox'/, 'tên khung tiếng Anh phải là "Support chatbox"');
  /* Tên cũ còn sót ở chữ người dân đọc thì một trang hai tên — bà con tưởng hai thứ khác nhau */
  const sai = [];
  for (const p of ['src/i18n/chu.ts', 'src/tro-ly/tri-thuc.js', 'src/pages/HomePage.tsx', 'src/hooks/useChat.ts']) {
    /* Cụm nhận diện ['trợ lý ảo', 3] được giữ: bà con quen miệng vẫn gõ tên cũ, bot vẫn phải hiểu */
    const ma = boChuThich(await doc(p)).replace(/\['[^'\]]*',\s*[\d.]+\]/g, '');
    for (const m of ma.match(/[^\n]{0,40}(trợ lý ảo|virtual assistant)[^\n]{0,20}/gi) ?? []) sai.push(`${p}: ${m.trim()}`);
  }
  assert.deepEqual(sai, []);
});

test('ND-133: trên điện thoại khung chatbox nằm TRÊN hàng nút nổi, nút SOS không đè ô nhập', async () => {
  /* Nút SOS (z-50) và nút chatbox đặt đáy ở calc(GỐC + --tab-bar-h), cao h-14 (3.5rem).
     Khung chatbox (z-40) trước P149 đặt bottom-24 (6rem) cố định: thanh dưới hiện thì
     nút SOS trùm lên góc trái ô nhập — bấm vào đó là mở bảng SOS thay vì gõ được.
     Sửa bằng cách nhấc khung lên trên hàng nút, KHÔNG dời hay ẩn nút SOS. */
  const sos = await doc('src/components/common/EmergencyButton.tsx');
  const goc = sos.match(/bottom:\s*'calc\(([\d.]+)rem \+ var\(--tab-bar-h/);
  assert.ok(goc, 'không đọc được công thức bottom của nút SOS');
  assert.match(sos, /className="animate-ripple[^"]*\bh-14\b/, 'nút SOS không còn cao h-14 — cập nhật test');
  const dinhNut = Number(goc[1]) + 3.5;

  const w = await doc('src/components/AIChat/ChatWidget.tsx');
  const lop = w.match(/className="(glass fixed[^"]*)"\s*\n\s*role="dialog"/);
  assert.ok(lop, 'không tìm thấy lớp của khung chatbox (role="dialog")');
  const day = lop[1].match(/(?:^|\s)bottom-\[calc\(([\d.]+)rem_\+_var\(--tab-bar-h,0rem\)\)\]/);
  assert.ok(day, `khung chatbox trên điện thoại phải đặt đáy theo --tab-bar-h như hai nút nổi; đang là: ${lop[1]}`);
  assert.ok(Number(day[1]) >= dinhNut + 0.5,
    `đáy khung ${day[1]}rem phải cao hơn đỉnh nút SOS ${dinhNut}rem (cộng khoảng hở 0,5rem)`);
  assert.match(lop[1], /(?:^|\s)sm:bottom-24(?:\s|$)/, 'máy tính giữ nguyên vị trí cũ (sm:bottom-24)');
});
