'use strict';
/* Chấm mọi bài thực hành trong trình duyệt thật: lời giải phải ĐẠT, mã mẫu phải CHƯA ĐẠT.
   node v2/kiem/chay-thu.js [lọc id...]   (CHI_TIET=1 để in từng luật) */
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const mayChu = require('./may-chu-tinh');
(async () => {
  const s = await mayChu(); const cong = s.address().port;
  const tepDs = path.join(__dirname, 'thu-ds.json');
  let ds = [...(process.env.KHONG_MAU ? [] : require('./mau-thu.js')), ...(fs.existsSync(tepDs) ? JSON.parse(fs.readFileSync(tepDs, 'utf8')) : [])];
  const loc = process.argv.slice(2);
  if (loc.length) ds = ds.filter((k) => loc.some((x) => k.id === x || k.loai === x));
  const b = await chromium.launch();
  const page = await b.newPage();
  const loiTrang = [];
  page.on('console', (m) => { if (m.type() === 'error' && !/^Failed to load resource/.test(m.text())) loiTrang.push(m.text().slice(0, 300)); });
  page.on('response', (r) => { if (r.status() >= 400) loiTrang.push(r.status() + ' ' + r.url().replace(/^http:\/\/127\.0\.0\.1:\d+/, '')); });
  page.on('pageerror', (e) => loiTrang.push('uncaught: ' + String(e.stack || e).slice(0, 500)));
  await page.goto(`http://127.0.0.1:${cong}/`);
  await page.waitForFunction(() => typeof window.__chamThu === 'function', null, { timeout: 15000 });
  let hong = 0;
  for (const k of ds) {
    for (const [ten, ma, mong] of [['lời giải', k.giai, true], ['mã mẫu', k.mau || '', false]]) {
      const t0 = Date.now();
      let r;
      try { r = await page.evaluate(([k, ma]) => window.__chamThu(k, ma), [k, ma]); } catch (e) { r = { dat: null, loi: String(e.message).slice(0, 400) }; }
      const dung = r.dat === mong;
      if (!dung) hong++;
      console.log(`${dung ? '✓' : '✖'} ${k.id} ${k.loai} · ${ten}: ${r.dat ? 'đạt' : 'chưa đạt'} (${Date.now() - t0} ms)`);
      if (!dung || process.env.CHI_TIET) (r.ds || []).forEach((x) => console.log(`    ${x.thao_tac ? '→' : (x.dat ? '✓' : '✗')} ${x.mo}${x.chi ? ' — ' + x.chi : ''}`));
      if (r.loi) console.log('    lỗi: ' + r.loi);
    }
  }
  console.log(loiTrang.length ? '\nLỗi trên trang:\n  ' + loiTrang.join('\n  ') : '\nKhông có lỗi trên trang.');
  console.log(hong ? `\n${hong} lần chấm sai kỳ vọng.` : `\nTất cả ${ds.length} bài chấm đúng kỳ vọng.`);
  await b.close(); s.close();
  process.exit(hong ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
