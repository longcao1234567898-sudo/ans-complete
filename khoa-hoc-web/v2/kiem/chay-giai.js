'use strict';
/* chạy lời giải một bài trong khung xem thật rồi chụp khung: node v2/kiem/chay-giai.js <id> <ngày> [rộng] */
const { chromium } = require('playwright');
const path = require('path');
const mayChu = require('./may-chu-tinh');
(async () => {
  const [id, ngay, rong = '400'] = process.argv.slice(2);
  const bai = require(path.resolve(__dirname, '../noi-dung/ngay/' + String(ngay).padStart(2, '0') + '.js'));
  const k = [...bai.lam, ...bai.them].find((x) => x.id === id);
  const s = await mayChu(); const cong = s.address().port;
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +rong, height: 900 } });
  p.on('pageerror', (e) => console.log('LOI', e.message));
  await p.goto(`http://127.0.0.1:${cong}/#ngay-${Number(ngay)}`);
  await p.waitForTimeout(1200);
  const khoi = p.locator('#thu-' + id);
  await khoi.scrollIntoViewIfNeeded();
  await khoi.locator('textarea').first().fill(k.giai);
  await khoi.getByRole('button', { name: /Chạy/ }).first().click();
  await p.waitForTimeout(700);
  const xem = khoi.locator('.xem-truoc');
  await xem.scrollIntoViewIfNeeded();
  const r = await xem.evaluate((el) => { const a = el.getBoundingClientRect(); const ds = [...el.shadowRoot.querySelectorAll('.sos,.tro-ly,.thanh-duoi')].map((c) => { const q = c.getBoundingClientRect(); return [c.className, Math.round(q.top - a.top), Math.round(q.bottom - a.top), Math.round(q.left - a.left)]; }); return { khung: [Math.round(a.width), Math.round(a.height)], ds }; });
  console.log(JSON.stringify(r));
  await xem.screenshot({ path: `${__dirname}/anh/giai-${id}.png` });
  await b.close(); s.close();
})();
