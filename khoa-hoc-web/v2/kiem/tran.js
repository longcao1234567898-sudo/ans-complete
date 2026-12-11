'use strict';
/* tìm phần tử tràn ngang: node v2/kiem/tran.js "#hash" rộng */
const { chromium } = require('playwright');
const mayChu = require('./may-chu-tinh');
(async () => {
  const [hash = '', rong = '400'] = process.argv.slice(2);
  const s = await mayChu(); const cong = s.address().port;
  const b = await chromium.launch();
  const page = await b.newPage({ viewport: { width: +rong, height: 900 } });
  await page.goto(`http://127.0.0.1:${cong}/${hash}`);
  await page.waitForTimeout(1500);
  const ds = await page.evaluate((W) => {
    function trongCuon(el) { for (let p = el.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden') return true; } return false; }
    const kq = [];
    document.querySelectorAll('body *').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width && r.right > W + 1 && !trongCuon(el)) {
        kq.push({ the: el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ').join('.') : ''), phai: Math.round(r.right), rong: Math.round(r.width), chu: (el.textContent || '').trim().slice(0, 70) });
      }
    });
    return kq.slice(0, 25);
  }, +rong);
  console.log(ds.map((x) => JSON.stringify(x)).join('\n') || 'không có phần tử tràn');
  await b.close(); s.close();
})();
