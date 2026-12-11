'use strict';
const { chromium } = require('playwright');
const mayChu = require('./may-chu-tinh');
(async () => {
  const [hash = '', rong = '400'] = process.argv.slice(2);
  const s = await mayChu(); const cong = s.address().port;
  const b = await chromium.launch();
  const page = await b.newPage({ viewport: { width: +rong, height: 900 } });
  await page.goto(`http://127.0.0.1:${cong}/${hash}`);
  await page.waitForTimeout(1500);
  const kq = await page.evaluate(() => {
    const W0 = document.documentElement.scrollWidth;
    // đi xuống cây: ở mỗi tầng tìm con mà ẩn đi thì hết tràn
    let cha = document.getElementById('v-ngay'); const duong = [];
    for (let tang = 0; tang < 14 && cha; tang++) {
      let thay = null;
      for (const c of cha.children) {
        const cu = c.style.display; c.style.display = 'none';
        const w = document.documentElement.scrollWidth;
        c.style.display = cu;
        if (w < W0) { thay = c; break; }
      }
      if (!thay) break;
      const r = thay.getBoundingClientRect();
      duong.push({ the: thay.tagName.toLowerCase() + '.' + String(thay.className).replace(/ /g, '.'), phai: Math.round(r.right), rong: Math.round(r.width), sw: thay.scrollWidth, ox: getComputedStyle(thay).overflowX, chu: (thay.textContent || '').trim().slice(0, 50) });
      cha = thay;
    }
    return { W0, duong };
  });
  console.log(JSON.stringify(kq, null, 1));
  await b.close(); s.close();
})();
