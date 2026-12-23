/**
 * BUG-071 A6 — HÀNH VI giao diện người dân khi mạng chung đã chạm TRẦN theo mạng
 * ============================================================================
 *
 * Trang /gui-y-kien dựng bằng Vite, Chromium thật (Playwright). Khác test hành vi của BUG-066:
 * đường /api/submissions đi tới ROUTER THẬT của máy chủ (routes/submissions.js trên khung SQLite
 * tests/khung-sqlite.js), nên câu trả lời ở trần là câu trả lời thật của bản mã đang xét — không
 * phải máy chủ giả trả lời theo ý người viết test. Chỉ giả ở rìa: kịch bản api.js của Cloudflare
 * (ô Turnstile tự cấp mã như ô thật), phép kiểm siteverify của Cloudflare (mỗi mã một lần), và
 * các API phụ không liên quan (phân tích nội dung, sức khoẻ, cổng vào).
 *
 * Mạng của trình duyệt được đặt bằng X-Forwarded-For khi chuyển tiếp (trust proxy 1, như bản
 * chạy thật); mạng đó được chèn sẵn 6 tin ẩn danh trong ngày — đúng kịch bản gốc.
 *
 * Cần `vite` ở node_modules thư mục gốc (npm ci ở thư mục gốc), gói `playwright` có Chromium và
 * node:sqlite. Thiếu thì BỎ QUA và ghi rõ lý do — không âm thầm coi là đạt.
 */
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import express from 'express';
import { datBienMoiTruongHopLe } from './helpers-test.js';
import { BO_QUA as BO_QUA_CSDL, dungCsdl } from './khung-sqlite.js';

datBienMoiTruongHopLe();

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const VITE = path.join(GOC, 'node_modules/vite/dist/node/index.js');

let chromium = null;
let lyDoBoQua = BO_QUA_CSDL || '';
if (!lyDoBoQua) {
  try {
    ({ chromium } = createRequire(path.join(GOC, 'package.json'))('playwright'));
  } catch {
    lyDoBoQua = 'không có gói playwright';
  }
}
if (!lyDoBoQua && !existsSync(VITE)) lyDoBoQua = 'không có vite ở node_modules thư mục gốc (chạy npm ci ở thư mục gốc)';
if (lyDoBoQua) console.log(`# BỎ QUA test hành vi giao diện BUG-071: ${lyDoBoQua}`);
const BO_QUA = lyDoBoQua || false;

const { pool } = await import('../src/db.js');
const { default: submissionsRouter } = await import('../src/routes/submissions.js');
const { capVe } = await import('../src/lib/cong-vao.js');
const { hashIdentifier } = await import('../src/lib/crypto.js');

const API = 'http://api.test';
const NOI_DUNG = 'Tối qua khoảng 10 giờ ở khu phố 3 có nhóm thanh niên tụ tập đánh nhau bằng gậy gộc, gây mất trật tự nghiêm trọng ở đầu hẻm 15.';

/* Cloudflare siteverify giả (phía máy chủ): mã do ô Turnstile giả cấp ('tk-...'), mỗi mã MỘT lần */
const fetchGoc = globalThis.fetch;
const maDaDung = new Set();
globalThis.fetch = async (url, opt) => {
  if (String(url).includes('challenges.cloudflare.com')) {
    const token = new URLSearchParams(String(opt?.body)).get('response') ?? '';
    const ok = token.startsWith('tk-') && !maDaDung.has(token);
    if (ok) maDaDung.add(token);
    return new Response(JSON.stringify({ success: ok }), { headers: { 'content-type': 'application/json' } });
  }
  return fetchGoc(url, opt);
};

let vs;
let trinhDuyet;
let diaChi;
let mayChu;
let ctl;

before(async () => {
  if (BO_QUA) return;
  process.env.TURNSTILE_SECRET_KEY = 'khoa-thu-bug-071-giao-dien';
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));
  app.use('/api/submissions', submissionsRouter);
  mayChu = app.listen(0, '127.0.0.1');
  process.env.VITE_API_URL = API;
  process.env.VITE_TURNSTILE_SITE_KEY = '1x00000000000000000000AA';
  const { createServer } = await import(VITE);
  vs = await createServer({
    root: GOC,
    configFile: path.join(GOC, 'vite.config.ts'),
    server: { port: 0, host: '127.0.0.1', open: false },
    logLevel: 'error',
  });
  await vs.listen();
  diaChi = vs.resolvedUrls.local[0];
  trinhDuyet = await chromium.launch();
});

after(async () => {
  await trinhDuyet?.close();
  await vs?.close();
  mayChu?.close();
  globalThis.fetch = fetchGoc;
  delete process.env.TURNSTILE_SECRET_KEY;
});

beforeEach(() => {
  if (BO_QUA) return;
  ctl = dungCsdl(pool);
  ctl.dongHo = Math.floor(Date.now() / 1000) * 1000;
});

let soIp = 0;
const ipMoi = () => { soIp++; return `100.72.${(soIp >> 8) & 255}.${soIp & 255}`; };
function chenTinAnDanh(ip, n, cachGiay = 600) {
  const st = ctl.db.prepare(`INSERT INTO submissions (tracking_code, original_content, content_hash, category_id, status, ip_address, is_anonymous, created_at)
    VALUES (?, ?, ?, 1, 'received', ?, 1, datetime(NOW(), '-' || ? || ' seconds'))`);
  for (let k = 0; k < n; k++) {
    st.run(`CU${crypto.randomBytes(4).toString('hex')}`, `tin cũ ${k}`, `bam-${crypto.randomUUID()}`,
      hashIdentifier(ip).slice(0, 32), 180 + k * cachGiay);
  }
}
const soDon = () => ctl.db.prepare('SELECT COUNT(*) AS n FROM submissions').get().n;

/** Mở trang; /api/submissions/* chuyển tiếp tới router thật với X-Forwarded-For = ip */
async function moTrang(ip) {
  const ctx = await trinhDuyet.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  const loiTrang = [];
  p.on('pageerror', (e) => loiTrang.push(e.message));
  const nk = { postDon: 0, traLoi: [] };
  await p.route('https://challenges.cloudflare.com/**', (route) => route.fulfill({
    contentType: 'text/javascript',
    body: `window.turnstile = {
      render(el, o) { const id = Math.random().toString(36).slice(2);
        setTimeout(() => o.callback('tk-' + id), 250); return id; },
      remove() {}, reset() {} };`,
  }));
  await p.route(`${API}/**`, async (route) => {
    const rq = route.request();
    const u = new URL(rq.url());
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    const tra = (status, o) => route.fulfill({ status, contentType: 'application/json', headers: cors, body: JSON.stringify(o) });
    if (rq.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (u.pathname.startsWith('/api/submissions')) {
      const laGuiDon = u.pathname === '/api/submissions' && rq.method() === 'POST';
      if (laGuiDon) nk.postDon++;
      const r = await fetchGoc(`http://127.0.0.1:${mayChu.address().port}${u.pathname}${u.search}`, {
        method: rq.method(),
        headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip },
        body: rq.method() === 'GET' ? undefined : rq.postData() ?? undefined,
      });
      const text = await r.text();
      if (laGuiDon) { let j = {}; try { j = JSON.parse(text); } catch { /* */ } nk.traLoi.push({ status: r.status, ...j }); }
      return route.fulfill({ status: r.status, contentType: 'application/json', headers: cors, body: text });
    }
    switch (u.pathname) {
      case '/api/health': return tra(200, { ok: true, db: true });
      case '/api/ai/analyze':
        return tra(200, { normalizedContent: NOI_DUNG, suggestedCategory: 'to_giac', confidence: 0.9, keywords: [] });
      case '/api/cong-vao/xac-minh': return tra(200, { ve: capVe(), hetHanGio: 6 });
      default: return tra(200, {});
    }
  });
  const ve = capVe();
  await p.addInitScript((v) => {
    if (!sessionStorage.getItem('htans_ve_vao_cua')) {
      sessionStorage.setItem('htans_ve_vao_cua', JSON.stringify({ ve: v, hetHan: Date.now() + 3_600_000 }));
    }
  }, ve);
  await p.goto(`${diaChi}gui-y-kien`);
  return { p, ctx, nk, loiTrang };
}

async function toiBuocGui(p) {
  await p.locator('textarea').first().fill(NOI_DUNG);
  await p.getByRole('button', { name: /Tiếp tục — Hệ thống phân tích/ }).click();
  await p.getByRole('button', { name: /Tiếp tục — Chọn nhóm/ }).click();
  await p.getByRole('button', { name: /Tố giác tin báo/ }).click();
  await p.getByRole('button', { name: /Tiếp tục — Thông tin liên hệ/ }).click();
  await p.getByRole('button', { name: /Gửi ẩn danh/ }).click();
  await p.getByRole('button', { name: /Tiếp tục — Xác nhận/ }).click();
  await p.locator('input[type=checkbox]:visible').first().check();
}
const maTraCuuCua = (nk) => nk.traLoi.find((t) => t.status === 201)?.trackingCode;

test('BUG-071 A6 — trang gửi: mạng chung đã có 6 tin ẩn danh trong ngày -> mở ô xác minh thêm, gửi lại đúng một lần, nhận mã tra cứu', { skip: BO_QUA, timeout: 90_000 }, async () => {
  const ip = ipMoi();
  chenTinAnDanh(ip, 6);
  const truoc = soDon();
  const { p, ctx, nk, loiTrang } = await moTrang(ip);
  try {
    await toiBuocGui(p);
    await p.getByRole('button', { name: /^Gửi ý kiến$/ }).click();
    /* Ô Turnstile của "xác minh thêm" tự cấp mã -> trang gửi lại -> máy chủ thật nhận */
    const han = Date.now() + 20_000;
    while (!maTraCuuCua(nk) && Date.now() < han) await p.waitForTimeout(200);
    const ma = maTraCuuCua(nk);
    assert.ok(ma, `máy chủ không nhận tin; các câu trả lời: ${JSON.stringify(nk.traLoi.map((t) => [t.status, t.code, t.error]))}`);
    await p.getByText(ma).first().waitFor({ state: 'visible', timeout: 15_000 });
    assert.equal(nk.traLoi[0].code, 'CAN_XAC_MINH_THEM');
    /* Không lặp: đúng hai lượt (lượt đầu bị đòi xác minh, lượt sau kèm mã) — chờ thêm vẫn vậy */
    await p.waitForTimeout(2000);
    assert.equal(nk.postDon, 2, `số lượt gửi: ${nk.postDon}`);
    assert.equal(soDon() - truoc, 1);
    assert.deepEqual(loiTrang, []);
  } finally { await ctx.close(); }
});

test('BUG-071 A6 — hàng chờ gửi ngầm: tin cất lúc mất mạng, có mạng lại gặp trần -> thanh hàng chờ mở ô xác minh thêm, tin được nhận, không lặp', { skip: BO_QUA, timeout: 120_000 }, async () => {
  const ip = ipMoi();
  chenTinAnDanh(ip, 6);
  const truoc = soDon();
  const { p, ctx, nk, loiTrang } = await moTrang(ip);
  try {
    await toiBuocGui(p);
    await ctx.setOffline(true);
    await p.getByRole('button', { name: /^Gửi ý kiến$/ }).click();
    await p.locator('[data-hd="thanh-tin-cho"]').waitFor({ state: 'visible', timeout: 15_000 });
    await ctx.setOffline(false);
    await p.evaluate(() => window.dispatchEvent(new Event('online')));
    const han = Date.now() + 40_000;
    while (!maTraCuuCua(nk) && Date.now() < han) await p.waitForTimeout(250);
    const ma = maTraCuuCua(nk);
    assert.ok(ma, `hàng chờ không gửi được tin; các câu trả lời: ${JSON.stringify(nk.traLoi.map((t) => [t.status, t.code, t.error]))}`);
    await p.locator('[data-hd="ket-qua-gui-ngam"]').getByText(ma).waitFor({ state: 'visible', timeout: 15_000 });
    assert.ok(nk.traLoi.some((t) => t.code === 'CAN_XAC_MINH_THEM'), 'phải đã gặp trần trước');
    const sau = nk.postDon;
    /* Chờ quá một chu kỳ tự gửi (20 s): không gửi thêm gì */
    await p.waitForTimeout(22_000);
    assert.equal(nk.postDon, sau, 'hàng chờ còn gửi lặp sau khi tin đã được nhận');
    assert.ok(nk.postDon <= 3, `số lượt gửi: ${nk.postDon}`);
    assert.equal(soDon() - truoc, 1);
    assert.deepEqual(loiTrang, []);
  } finally { await ctx.close(); }
});

test('BUG-071 A6 — trần lũ tuyệt đối: hàng chờ KHÔNG bỏ tin, không mở ô xác minh lặp, câu báo nhắc 113', { skip: BO_QUA, timeout: 120_000 }, async () => {
  const ip = ipMoi();
  chenTinAnDanh(ip, 200, 400);
  const { p, ctx, nk, loiTrang } = await moTrang(ip);
  try {
    await toiBuocGui(p);
    await ctx.setOffline(true);
    await p.getByRole('button', { name: /^Gửi ý kiến$/ }).click();
    const thanh = p.locator('[data-hd="thanh-tin-cho"]');
    await thanh.waitFor({ state: 'visible', timeout: 15_000 });
    await ctx.setOffline(false);
    await p.evaluate(() => window.dispatchEvent(new Event('online')));
    const han = Date.now() + 30_000;
    while (!nk.traLoi.some((t) => t.code === 'MANG_QUA_TAI') && Date.now() < han) await p.waitForTimeout(250);
    assert.ok(nk.traLoi.some((t) => t.code === 'MANG_QUA_TAI'), JSON.stringify(nk.traLoi.map((t) => [t.status, t.code])));
    await p.waitForTimeout(22_000);
    assert.ok(nk.postDon <= 4, `gửi lặp ở trần lũ: ${nk.postDon} lượt`);
    /* Tin còn trong hàng chờ, thanh báo còn, có nhắc 113 */
    await thanh.waitFor({ state: 'visible', timeout: 5_000 });
    assert.match(await thanh.innerText(), /113/);
    assert.deepEqual(loiTrang, []);
  } finally { await ctx.close(); }
});
