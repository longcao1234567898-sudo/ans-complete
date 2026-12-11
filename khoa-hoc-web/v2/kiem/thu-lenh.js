'use strict';
/* chạy thử từng dòng lệnh trên máy giả và in đầu ra: node v2/kiem/thu-lenh.js [--dong-nghiep] "lệnh 1" "lệnh 2" ... */
const { chromium } = require('playwright');
const mayChu = require('./may-chu-tinh');
(async () => {
  let lenh = process.argv.slice(2); const tc = {};
  if (lenh[0] === '--dong-nghiep') { tc.dong_nghiep = true; lenh = lenh.slice(1); }
  const s = await mayChu(); const cong = s.address().port;
  const b = await chromium.launch();
  const page = await b.newPage();
  await page.goto(`http://127.0.0.1:${cong}/`);
  await page.waitForTimeout(800);
  const ra = await page.evaluate(([ds, t]) => window.__thuLenh(ds, t), [lenh, tc]);
  console.log(ra);
  await b.close(); s.close();
})();
