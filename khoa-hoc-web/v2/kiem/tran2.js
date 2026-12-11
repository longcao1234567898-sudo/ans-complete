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
    const out = { truoc: W0, body: document.body.scrollWidth };
    // ẩn lần lượt từng con của main/body để tìm thủ phạm
    const goc = document.querySelector('main') || document.body;
    function quet(cha, sau) {
      const res = [];
      for (const c of cha.children) {
        const cu = c.style.display; c.style.display = 'none';
        const w = document.documentElement.scrollWidth;
        c.style.display = cu;
        if (w < W0) res.push({ the: c.tagName.toLowerCase() + '.' + String(c.className).replace(/ /g, '.'), id: c.id, w, chu: (c.textContent || '').trim().slice(0, 60) });
      }
      return res;
    }
    out.cap1 = quet(document.body);
    out.cap2 = quet(goc);
    return out;
  });
  console.log(JSON.stringify(kq, null, 1));
  await b.close(); s.close();
})();
