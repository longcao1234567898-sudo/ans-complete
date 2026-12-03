/* KIỂM MỌI TRANG — người dân (chưa đăng nhập) và cán bộ (đã đăng nhập), điện thoại + máy tính.
   Bắt: lỗi JS, console error, yêu cầu hỏng, API >= 400, ảnh không hiện, tràn ngang. */
const fs = require('node:fs');
const path = require('node:path');
const { moTrinhDuyet, ganBoGhi, WWW, RA, MAT_KHAU } = require('./chung.cjs');

const TRANG_DAN = ['/', '/gui-y-kien', '/tra-cuu', '/tin-tuc', '/ban-do', '/diem-den', '/gioi-thieu', '/chinh-sach-bao-mat', '/dang-nhap', '/khong-co-trang-nay'];
const TRANG_CAN_BO = ['/quan-tri', '/quan-tri/sang-loc', '/quan-tri/y-kien', '/quan-tri/to-giac', '/quan-tri/to-giac-mat',
  '/quan-tri/ngoai-tham-quyen', '/quan-tri/bao-cao', '/quan-tri/ban-do', '/quan-tri/nhat-ky', '/quan-tri/kiem-duyet',
  '/quan-tri/ki-ot', '/quan-tri/thung-rac', '/quan-tri/ma-qr', '/quan-tri/tin-tuc', '/quan-tri/diem-den',
  '/quan-tri/danh-sach-khoa', '/quan-tri/gui-ma-xac-minh'];
const KHUNG = [{ ten: 'dt', viewport: { width: 360, height: 780 } }, { ten: 'mt', viewport: { width: 1280, height: 800 } }];
const TAI_KHOAN = process.env.TAI_KHOAN || 'qt.admin';

async function doTrang(page) {
  return page.evaluate(() => {
    const anhHong = [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.src && !i.src.startsWith('data:'))
      .map((i) => i.src.slice(0, 120));
    const rong = document.documentElement.scrollWidth;
    /* phần tử lòi ra ngoài bề ngang (chỉ lấy 3 cái đầu để biết chỗ) */
    const loi = rong > innerWidth + 1 ? [...document.querySelectorAll('body *')].filter((e) => {
      const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 && r.width > 0 && getComputedStyle(e).position !== 'fixed';
    }).slice(0, 3).map((e) => `${e.tagName.toLowerCase()}.${String(e.className).slice(0, 40)} right=${Math.round(e.getBoundingClientRect().right)}`) : [];
    return { anhHong, tranNgang: rong > innerWidth + 1 ? `${rong}>${innerWidth}` : '', loi, tieuDe: document.title,
      chu: document.body.innerText.replace(/\s+/g, ' ').slice(0, 140) };
  });
}

async function dangNhap(page) {
  await page.goto(`${WWW}/dang-nhap`, { waitUntil: 'networkidle' });
  await page.locator('input[autocomplete="username"]').waitFor({ timeout: 15000 });
  await page.locator('input[autocomplete="username"]').fill(TAI_KHOAN);
  await page.locator('input[type="password"]').first().fill(MAT_KHAU);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await page.waitForURL(/\/quan-tri/, { timeout: 15000 }).catch(() => {});
  return page.url().includes('/quan-tri');
}

(async () => {
  const browser = await moTrinhDuyet();
  const bao = [];
  for (const k of KHUNG) {
    /* Người dân */
    const ctx = await browser.newContext({ viewport: k.viewport, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    for (const t of TRANG_DAN) {
      const g = ganBoGhi(page, `dan${t}`);
      const t0 = Date.now();
      const res = await page.goto(`${WWW}${t}`, { waitUntil: 'networkidle', timeout: 30000 }).catch((e) => ({ status: () => `LOI ${e.message.slice(0, 60)}` }));
      await page.waitForTimeout(800);
      const d = await doTrang(page);
      await page.screenshot({ path: path.join(RA, `trang-${k.ten}${t.replace(/\//g, '_') || '_goc'}.png`), fullPage: false });
      bao.push({ khung: k.ten, trang: t, http: res.status(), ms: Date.now() - t0, ...d, ...g });
      page.removeAllListeners('response'); page.removeAllListeners('console'); page.removeAllListeners('pageerror'); page.removeAllListeners('requestfailed');
    }
    await ctx.close();

    /* Cán bộ */
    const ctx2 = await browser.newContext({ viewport: k.viewport, deviceScaleFactor: 1 });
    const p2 = await ctx2.newPage();
    const gDn = ganBoGhi(p2, 'dang-nhap');
    const ok = await dangNhap(p2);
    bao.push({ khung: k.ten, trang: 'ĐĂNG NHẬP', ok, url: p2.url(), ...gDn });
    await p2.screenshot({ path: path.join(RA, `cb-${k.ten}-dang-nhap.png`) });
    p2.removeAllListeners('response'); p2.removeAllListeners('console'); p2.removeAllListeners('pageerror'); p2.removeAllListeners('requestfailed');
    if (ok) {
      for (const t of TRANG_CAN_BO) {
        const g = ganBoGhi(p2, `cb${t}`);
        const t0 = Date.now();
        await p2.goto(`${WWW}${t}`, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => {});
        await p2.waitForTimeout(800);
        const d = await doTrang(p2);
        await p2.screenshot({ path: path.join(RA, `cb-${k.ten}${t.replace(/\//g, '_')}.png`), fullPage: false });
        bao.push({ khung: k.ten, trang: t, url: p2.url(), ms: Date.now() - t0, ...d, ...g });
        p2.removeAllListeners('response'); p2.removeAllListeners('console'); p2.removeAllListeners('pageerror'); p2.removeAllListeners('requestfailed');
      }
    }
    await ctx2.close();
  }
  await browser.close();
  fs.writeFileSync(path.join(RA, `moi-trang-${TAI_KHOAN}.json`), JSON.stringify(bao, null, 1));
  for (const b of bao) {
    const van = [b.loiJs?.length && `JS:${b.loiJs.join(' | ')}`, b.consoleLoi?.length && `console:${b.consoleLoi.length}`,
      b.yeuCauHong?.length && `hong:${b.yeuCauHong.join(' | ')}`, b.apiLoi?.length && `api:${b.apiLoi.join(' | ')}`,
      b.anhHong?.length && `anh:${b.anhHong.length}`, b.tranNgang && `tran:${b.tranNgang} ${b.loi.join(',')}`].filter(Boolean);
    console.log(`${van.length ? 'XEM ' : 'ỔN  '} ${b.khung} ${String(b.trang).padEnd(28)} ${b.http ?? ''} ${b.ms ?? ''}ms ${van.join(' ; ').slice(0, 400)}`);
  }
})().catch((e) => { console.error(e); process.exit(2); });
