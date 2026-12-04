/**
 * B1 — Nạp được toàn bộ router mà không ném lỗi.
 *
 * Đây là test rẻ nhất trong cả bộ và chặn được đúng loại lỗi đã làm chết backend
 * trên bản chạy thật: `routes/ai.js` import `geminiAnalyze` / `geminiModerateImage`
 * từ `lib/ai.js` trong khi file đó không hề export hai thứ này. ESM kiểm tra
 * liên kết TRƯỚC khi chạy -> SyntaxError, process chết ngay lúc khởi động, không
 * một dòng log nghiệp vụ nào kịp in ra.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { datBienMoiTruongHopLe } from './helpers-test.js';

datBienMoiTruongHopLe();

const CAC_ROUTER = [
  '../src/routes/ai.js',
  '../src/routes/auth.js',
  '../src/routes/tracking.js',
  '../src/routes/news.js',
  '../src/routes/otp.js',
  '../src/routes/submissions.js',
  '../src/routes/admin/index.js',
];

for (const duongDan of CAC_ROUTER) {
  test(`nạp được ${duongDan} mà không ném lỗi`, async () => {
    const mod = await import(duongDan);
    assert.ok(mod.default, `${duongDan} phải export default một Router`);
  });
}

/* P148 (ADR-010): trợ lý hỏi đáp chạy trên trình duyệt, máy chủ KHÔNG còn gọi Gemini.
   Test cũ ở chỗ này kiểm "lib/ai.js export đủ thứ routes/ai.js import" — lib/ai.js nay đã xoá.
   Thay bằng canh ngược: không ai lặng lẽ nối lại dịch vụ AI ngoài. Câu hỏi của bà con hay chứa
   đúng những gì sắp tố giác, nên đường đó mở lại phải là một quyết định có ADR, không phải một
   dòng import tiện tay. */
test('máy chủ không còn đường gọi Gemini hay trò chuyện qua máy chủ (ADR-010)', async () => {
  const { readFileSync, readdirSync } = await import('node:fs');
  const goc = new URL('../src/', import.meta.url);
  const tep = readdirSync(goc, { recursive: true }).filter((p) => String(p).endsWith('.js'));
  assert.ok(tep.length > 10);
  for (const p of tep) {
    const ma = readFileSync(new URL(String(p), goc), 'utf8');
    assert.doesNotMatch(ma, /generativelanguage\.googleapis\.com|process\.env\.GEMINI|geminiChat/, `${p} còn mã gọi Gemini`);
  }
  const ai = readFileSync(new URL('routes/ai.js', goc), 'utf8');
  assert.doesNotMatch(ai, /router\.(get|post)\('\/(chat|status)'/, 'routes/ai.js còn /chat hoặc /status');
});

test('nạp được src/index.js mà KHÔNG mở cổng, KHÔNG cần MySQL', async () => {
  // NODE_ENV=test -> index.js không gọi start(), nên test chạy được trên máy
  // không có MySQL. Nếu ai đó bỏ điều kiện đó đi, test này sẽ treo/đỏ.
  const mod = await import('../src/index.js');
  assert.ok(mod.default, 'index.js phải export app để test nạp được');
});
