'use strict';
/* Kiểm bản tải về khi mở bằng file:// (không máy chủ, không mạng).
   node v2/kiem/thu-tai-ve.js <đường dẫn TUYỆT ĐỐI tới thư mục đã giải nén> [ngày cuối đã có]
   vd: node v2/kiem/thu-tai-ve.js "$PWD/tai-ve/hoc-lap-trinh-web-45-ngay" 45
   Đạt khi: ngày 1 và ngày cuối hiện bài, ngày kế tiếp báo "đang được soạn", từ điển đếm được số từ,
   trang phần 1 có thẻ video và lời thoại đủ câu, Worker chạy, không lỗi console.
   Ảnh chụp ngày cuối ghi vào v2/kiem/anh/tai-ve.png. */
const path = require('path');
const { chromium } = require('playwright');
(async () => {
  const [thuMuc, cuoiChu = '45'] = process.argv.slice(2);
  if (!thuMuc || !path.isAbsolute(thuMuc)) { console.error('Cần đường dẫn tuyệt đối tới thư mục đã giải nén.'); process.exit(2); }
  const cuoi = Number(cuoiChu);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 400, height: 800 } });
  const loi = [];
  p.on('pageerror', (e) => loi.push('pageerror ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error') loi.push('console ' + m.text()); });
  const goc = 'file://' + thuMuc + '/index.html';
  const hashes = ['#ngay-1', '#ngay-' + cuoi].concat(cuoi < 90 ? ['#ngay-' + (cuoi + 1)] : []);
  for (const h of hashes) {
    await p.goto(goc + h); await p.waitForTimeout(1500);
    const t = await p.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 220));
    console.log(h, '→', t);
  }
  await p.goto(goc + '#tu-dien'); await p.waitForTimeout(1500);
  console.log('#tu-dien →', await p.evaluate(() => { const d = document.querySelector('#tu-dem'); return d ? d.textContent : 'không thấy #tu-dem'; }));
  /* video: thẻ video trỏ đúng tệp, lời thoại nhúng sẵn hiện đủ câu (Chromium của Playwright có thể không có H.264,
     nên chỉ báo canPlayType chứ không đòi phát được) */
  await p.goto(goc + '#phan-1'); await p.waitForTimeout(2000);
  console.log('#phan-1 →', JSON.stringify(await p.evaluate(() => {
    const v = document.querySelector('.phan-trang video');
    return { video: v ? v.getAttribute('src') : (document.querySelector('.vd-cho') ? 'vd-cho' : 'không có'), cau: document.querySelectorAll('.loi-thoai li button').length, h264: document.createElement('video').canPlayType('video/mp4; codecs="avc1.640028"') || 'không' };
  })));
  await p.goto(goc + '#ngay-' + cuoi); await p.waitForTimeout(1500);
  await p.screenshot({ path: path.join(__dirname, 'anh', 'tai-ve.png') });
  const w = await p.evaluate(() => new Promise((ok) => {
    try { const wk = new Worker(URL.createObjectURL(new Blob(['postMessage(1)'], { type: 'text/javascript' }))); wk.onmessage = () => ok('worker ok'); wk.onerror = (e) => ok('worker loi ' + e.message); setTimeout(() => ok('worker im lặng'), 2000); } catch (e) { ok('worker ném ' + e.message); }
  }));
  console.log(w);
  console.log('lỗi console:', loi.slice(0, 10));
  await b.close();
})();
