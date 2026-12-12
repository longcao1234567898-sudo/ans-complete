'use strict';
/* Dựng video từng phần: node v2/video/dung.js [số phần…]  (không ghi số = cả 10 phần)
   Đọc v2/video/kb-XX.js, vẽ từng khung trên canvas trong Chromium (ve-chung.js), đẩy JPEG sang ffmpeg.
   Ra dist/video/phan-XX.mp4 (1280x720, 24 khung/giây, H.264 CRF 24, không tiếng), phan-XX.jpg (ảnh bìa, không phụ đề),
   phan-XX.json = { dai, loi: [{ t, d, chu }] } cho trang. Thêm --thu để chỉ chụp vài khung vào v2/kiem/anh/. */
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const GOC = __dirname;
const RA = path.join(GOC, '..', '..', 'dist', 'video');
const thu = process.argv.includes('--thu');
let ds = process.argv.slice(2).filter((x) => /^\d+$/.test(x)).map(Number);
if (!ds.length) ds = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const hai = (n) => String(n).padStart(2, '0');

function chayFfmpeg(tep) {
  const p = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '24', '-i', '-',
    '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '24', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', tep], { stdio: ['pipe', 'inherit', 'inherit'] });
  const xong = new Promise((ok, loi) => p.on('close', (m) => (m === 0 ? ok() : loi(new Error('ffmpeg thoát mã ' + m)))));
  return { p, xong };
}
function ghi(luong, buf) { return luong.write(buf) ? Promise.resolve() : new Promise((ok) => luong.once('drain', ok)); }

(async () => {
  fs.mkdirSync(RA, { recursive: true });
  const b = await chromium.launch();
  for (const so of ds) {
    const kb = path.join(GOC, 'kb-' + hai(so) + '.js');
    if (!fs.existsSync(kb)) { console.log('bỏ qua phần', so, '(chưa có kịch bản)'); continue; }
    const page = await b.newPage({ viewport: { width: 1280, height: 720 } });
    const loiTrang = [];
    page.on('pageerror', (e) => loiTrang.push(String(e)));
    await page.setContent('<!DOCTYPE html><meta charset="utf-8"><body style="margin:0"><canvas id="c" width="1280" height="720"></canvas>');
    await page.addScriptTag({ path: path.join(GOC, 've-chung.js') });
    await page.addScriptTag({ path: kb });
    await page.evaluate(() => Promise.all(['400 34px Inter', '600 40px Inter', '800 64px Inter', '400 26px "JetBrains Mono"'].map((f) => document.fonts.load(f))));
    const tt = await page.evaluate(() => VE.chuanBi(KB));
    if (loiTrang.length) throw new Error('phần ' + so + ': ' + loiTrang.join('; '));
    const bia = await page.evaluate(() => Math.round((KB.bia || 3) * 24));
    if (thu) {
      const moc = await page.evaluate(() => KB.canh.map((c) => Math.round((c.bd + c.dai * 0.8) * 24)));
      for (const [i, k] of moc.entries()) {
        const d = await page.evaluate((x) => VE.veKhung(x), k);
        fs.writeFileSync(path.join(GOC, '..', 'kiem', 'anh', `vd-${hai(so)}-${hai(i + 1)}.jpg`), Buffer.from(d, 'base64'));
      }
      console.log('phần', so, 'thử:', moc.length, 'khung ·', tt.dai, 'giây ·', tt.loi.length, 'câu');
      await page.close(); continue;
    }
    const bd = Date.now();
    const f = chayFfmpeg(path.join(RA, 'phan-' + hai(so) + '.mp4'));
    for (let i = 0; i < tt.soKhung; i += 24) {
      const lo = await page.evaluate(([a, c]) => VE.veLo(a, c), [i, Math.min(tt.soKhung, i + 24)]);
      for (const d of lo) await ghi(f.p.stdin, Buffer.from(d, 'base64'));
    }
    f.p.stdin.end(); await f.xong;
    fs.writeFileSync(path.join(RA, 'phan-' + hai(so) + '.jpg'), Buffer.from(await page.evaluate((x) => VE.veKhung(x, true), bia), 'base64'));
    fs.writeFileSync(path.join(RA, 'phan-' + hai(so) + '.json'), JSON.stringify({ dai: tt.dai, loi: tt.loi }));
    if (loiTrang.length) throw new Error('phần ' + so + ': ' + loiTrang.join('; '));
    console.log('phần', so, ':', tt.dai, 'giây,', tt.soKhung, 'khung,', tt.loi.length, 'câu,', ((Date.now() - bd) / 1000).toFixed(0), 'giây dựng');
    await page.close();
  }
  await b.close();
})().catch((e) => { console.error(e.message || e); process.exit(1); });
