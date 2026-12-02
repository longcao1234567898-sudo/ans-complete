/* ĐO MỘT LƯỢT VÀO TRANG LẦN ĐẦU bằng trình duyệt thật (bộ nhớ đệm trống, có service worker):
   tải những tệp nào từ máy giao diện. Ghi danh sách vào $KET_QUA/tep-lan-dau.txt để bộ sinh tải
   tải y như vậy cho khách lần đầu; in tổng số byte qua mạng (đọc từ nhật ký Nginx thì chính xác hơn). */
const fs = require('node:fs');
const path = require('node:path');
const { moTrinhDuyet, WWW, KQ } = require('./chung.cjs');

(async () => {
  const browser = await moTrinhDuyet();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const tep = new Set();
  let byte = 0;
  /* Mức context: gồm cả yêu cầu của service worker (Chromium) */
  ctx.on('request', (r) => { if (r.url().startsWith(WWW)) tep.add(new URL(r.url()).pathname); });
  ctx.on('response', async (r) => {
    if (!r.url().startsWith(WWW)) return;
    try { const s = await r.request().sizes(); byte += s.responseBodySize + s.responseHeadersSize; } catch { /* */ }
  });
  const page = await ctx.newPage();
  await page.goto(`${WWW}/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(8000);           // cho service worker cài xong và tải sẵn
  await browser.close();
  const ds = [...tep].sort();
  fs.mkdirSync(KQ, { recursive: true });
  fs.writeFileSync(path.join(KQ, 'tep-lan-dau.txt'), `${ds.join('\n')}\n`);
  console.log(`lượt vào trang lần đầu: ${ds.length} tệp khác nhau, ~${Math.round(byte / 1024)} KB (đo ở trình duyệt) -> ${path.join(KQ, 'tep-lan-dau.txt')}`);
})().catch((e) => { console.error(e); process.exit(2); });
