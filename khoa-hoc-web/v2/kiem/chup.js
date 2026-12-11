'use strict';
/* chụp màn hình vài trang: node v2/kiem/chup.js "#hash" rộng [toi|sang] [ten] [cuộn: số px hoặc bộ chọn CSS] */
const { chromium } = require('playwright');
const mayChu = require('./may-chu-tinh');
(async () => {
  const [hash = '', rong = '1280', che = 'sang', ten = 'chup', cuon = '0'] = process.argv.slice(2);
  const s = await mayChu(); const cong = s.address().port;
  const b = await chromium.launch();
  const page = await b.newPage({ viewport: { width: +rong, height: 900 }, colorScheme: che === 'toi' ? 'dark' : 'light' });
  const loi = [];
  page.on('console', (m) => { if (m.type() === 'error' && !/^Failed to load resource/.test(m.text())) loi.push(m.text()); });
  page.on('pageerror', (e) => loi.push('uncaught: ' + String(e.stack || e).slice(0, 400)));
  page.on('response', (r) => { if (r.status() >= 400) loi.push(r.status() + ' ' + r.url().replace(/^http:\/\/127\.0\.0\.1:\d+/, '')); });
  await page.goto(`http://127.0.0.1:${cong}/${hash}`);
  await page.waitForTimeout(1500);
  if (+cuon) { await page.evaluate((y) => window.scrollTo(0, y), +cuon); await page.waitForTimeout(300); }
  else if (cuon && cuon !== '0') { await page.evaluate((sel) => { const e = document.querySelector(sel); if (e) { e.scrollIntoView({ block: 'start' }); window.scrollBy(0, -70); } }, cuon); await page.waitForTimeout(400); }
  const tran = await page.evaluate(() => ({ rong: document.documentElement.scrollWidth, vp: innerWidth, cao: document.documentElement.scrollHeight }));
  await page.screenshot({ path: `${__dirname}/anh/${ten}.png`, fullPage: false });
  console.log(JSON.stringify(tran), loi.length ? '\n' + loi.join('\n') : '');
  await b.close(); s.close();
})();
