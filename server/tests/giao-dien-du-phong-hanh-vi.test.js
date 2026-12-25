/**
 * BUG-066 (vòng 2) — HÀNH VI giao diện người dân khi MÁY CHỦ không kiểm được Turnstile
 * ============================================================================
 *
 * Kịch bản gốc của BUG-066: TRÌNH DUYỆT vẫn tới được Cloudflare và lấy được mã, chỉ MÁY
 * CHỦ là không kiểm được — máy chủ từ chối mọi mã Turnstile (cổng vào 400, xác minh thêm
 * XAC_MINH_THEM_KHONG_QUA) nhưng cấp thử thách dự phòng. Vòng 1 chỉ dẫn người dân tới
 * đường dự phòng khi Ô TURNSTILE trên trình duyệt hỏng, nên trong đúng kịch bản gốc:
 *   - ô "xác minh thêm" (ngưỡng mềm theo mạng, và vé hết hạn lúc gửi) không bao giờ hiện
 *     nút dự phòng -> người dân dưới mạng 4G chung không gửi được, kể cả tố giác ẩn danh;
 *   - ô ở bước chọn nhóm cứ dựng lại ô Turnstile, ô mới tự cấp mã và GỠ thành phần dự
 *     phòng -> nút chập chờn, phép giải đang chạy bị huỷ.
 *
 * Test này chạy THÀNH PHẦN THẬT: trang /gui-y-kien dựng bằng Vite, Chromium thật
 * (Playwright), Web Worker giải thử thách thật. Chỉ giả hai thứ ở rìa mạng của trình
 * duyệt: kịch bản api.js của Cloudflare (ô Turnstile tự cấp mã như ô thật) và API máy
 * chủ (trả lời như máy chủ thật trong kịch bản gốc; lời giải dự phòng được KIỂM bằng
 * node:crypto đúng công thức của server/src/lib/cong-du-phong.js).
 *
 * Cần `vite` ở node_modules thư mục gốc (npm ci ở thư mục gốc) và gói `playwright` có
 * Chromium. Thiếu thì BỎ QUA và ghi rõ lý do — không âm thầm coi là đạt.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const VITE = path.join(GOC, 'node_modules/vite/dist/node/index.js');

let chromium = null;
let lyDoBoQua = '';
try {
  ({ chromium } = createRequire(path.join(GOC, 'package.json'))('playwright'));
} catch {
  lyDoBoQua = 'không có gói playwright';
}
if (!lyDoBoQua && !existsSync(VITE)) lyDoBoQua = 'không có vite ở node_modules thư mục gốc (chạy npm ci ở thư mục gốc)';
if (lyDoBoQua) console.log(`# BỎ QUA test hành vi giao diện BUG-066: ${lyDoBoQua}`);
const BO_QUA = lyDoBoQua || false;

const API = 'http://api.test';
const DO_KHO = 12;   // nhỏ cho test nhanh; Worker và phép kiểm vẫn là thật (kb.doKho để đổi)
const NOI_DUNG = 'Tối qua khoảng 10 giờ ở khu phố 3 có nhóm thanh niên tụ tập đánh nhau, gây mất trật tự nghiêm trọng.';

let vs;
let trinhDuyet;
let diaChi;

before(async () => {
  if (BO_QUA) return;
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
});

function soBitKhongDau(buf) {
  let n = 0;
  for (const b of buf) {
    if (b === 0) { n += 8; continue; }
    return n + Math.clz32(b) - 24;
  }
  return n;
}

/**
 * Máy chủ giả theo kịch bản gốc. `kb`:
 *  - treXacMinhMs: máy chủ chờ phép dò Cloudflare rồi mới từ chối mã (thật là ~8 s)
 *  - suCo: phép dò của máy chủ thấy sự cố -> cấp thử thách; false -> 409 KHONG_CAN_DU_PHONG
 *  - nguongMem: đơn chưa kèm xacMinhThem -> 429 CAN_XAC_MINH_THEM
 *  - veHetHan: vé thường bị từ chối khi gửi -> 403 CAN_XAC_MINH
 *  - doKho: độ khó thử thách (mặc định DO_KHO)
 */
function mayChuGia(kb) {
  const nk = { xacMinh: 0, thuThach: 0, nopDuPhong: 0, donTurnstile: 0, donDuPhong: 0, don: 0, thuThachDaDung: new Set() };
  const kiemLoiGiai = (thuThach, loiGiai) => {
    if (!kb.thuThachDaCap.has(thuThach) || nk.thuThachDaDung.has(thuThach)) return false;
    if (!/^\d{1,16}$/.test(String(loiGiai))) return false;
    const bam = crypto.createHash('sha256').update(`${thuThach}:${loiGiai}`).digest();
    if (soBitKhongDau(bam) < (kb.doKho ?? DO_KHO)) return false;
    nk.thuThachDaDung.add(thuThach);
    return true;
  };
  kb.thuThachDaCap = new Set();
  const xuLy = async (route) => {
    const rq = route.request();
    const u = new URL(rq.url());
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    const tra = (status, o) => route.fulfill({ status, contentType: 'application/json', headers: cors, body: JSON.stringify(o) });
    if (rq.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    let than = {};
    try { than = JSON.parse(rq.postData() || '{}'); } catch { /* không phải JSON */ }
    switch (u.pathname) {
      case '/api/health': return tra(200, { ok: true, db: true });
      case '/api/ai/analyze':
        return tra(200, { normalizedContent: NOI_DUNG, suggestedCategory: 'to_giac', confidence: 0.9, keywords: [] });
      case '/api/submissions/wards': return tra(200, []);
      case '/api/cong-vao/xac-minh':
        nk.xacMinh++;
        await new Promise((r) => setTimeout(r, kb.treXacMinhMs ?? 300));
        return tra(400, { error: 'Xác minh không thành công. Bà con thử lại.' });
      case '/api/cong-vao/thu-thach': {
        nk.thuThach++;
        if (!kb.suCo) return tra(409, { error: 'Ô xác minh thường vẫn hoạt động.', code: 'KHONG_CAN_DU_PHONG' });
        const thuThach = `tt.${crypto.randomBytes(12).toString('hex')}`;
        kb.thuThachDaCap.add(thuThach);
        return tra(200, { thuThach, doKho: kb.doKho ?? DO_KHO, hetHanGiay: 600 });
      }
      case '/api/cong-vao/xac-minh-du-phong':
        nk.nopDuPhong++;
        if (!kb.suCo || !kiemLoiGiai(than.thuThach, than.loiGiai)) return tra(400, { error: 'Chưa xác minh được.', code: 'DU_PHONG_KHONG_QUA' });
        return tra(200, { ve: 've-du-phong', hetHanGio: 0.5 });
      case '/api/submissions':
        if (rq.method() !== 'POST') return tra(200, {});
        nk.don++;
        if (kb.veHetHan && than.veVaoCua !== 've-du-phong') {
          return tra(403, { error: 'Bà con cần xác minh lại.', code: 'CAN_XAC_MINH' });
        }
        if (kb.nguongMem) {
          const xmt = typeof than.xacMinhThem === 'string' ? than.xacMinhThem : '';
          if (!xmt) return tra(429, { error: 'Mạng bà con đang dùng vừa có nhiều ý kiến gửi lên.', code: 'CAN_XAC_MINH_THEM' });
          if (!xmt.startsWith('du-phong:')) {
            nk.donTurnstile++;
            return tra(429, { error: 'Bước xác minh thêm chưa thành công hoặc hệ thống chưa kiểm được lúc này. Bà con chờ vài phút rồi bấm gửi lại.', code: 'XAC_MINH_THEM_KHONG_QUA' });
          }
          const [loiGiai, ...conLai] = xmt.slice('du-phong:'.length).split(':');
          if (!kb.suCo || !kiemLoiGiai(conLai.join(':'), loiGiai)) {
            return tra(429, { error: 'Bước xác minh thêm chưa thành công.', code: 'XAC_MINH_THEM_KHONG_QUA' });
          }
          nk.donDuPhong++;
        }
        return tra(201, { trackingCode: 'ABC123', chatPin: '1234', pendingReview: true, tepKhongNhan: [], content: NOI_DUNG, normalizedContent: NOI_DUNG, category: 'to_giac' });
      default:
        return tra(200, {});
    }
  };
  return { nk, xuLy };
}

/** Mở trang với máy chủ giả + ô Turnstile giả (cấp mã sau treCapMaMs; null = Cloudflare sập toàn cầu) */
async function moTrang(kb, { coVe, treCapMaMs }) {
  const ctx = await trinhDuyet.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  const loiTrang = [];
  p.on('pageerror', (e) => loiTrang.push(e.message));
  const may = mayChuGia(kb);
  const ts = { render: 0 };
  await p.exposeFunction('__demRender', () => { ts.render++; });
  await p.route('https://challenges.cloudflare.com/**', (route) => {
    if (treCapMaMs === null) return route.abort('connectionrefused');
    return route.fulfill({
      contentType: 'text/javascript',
      body: `window.turnstile = {
        render(el, o) { window.__demRender(); const id = Math.random();
          el.setAttribute('data-o-turnstile-gia', '1');
          setTimeout(() => o.callback('tk-' + id), ${treCapMaMs}); return id; },
        remove() {}, reset() {} };`,
    });
  });
  await p.route(`${API}/**`, may.xuLy);
  if (coVe) {
    await p.addInitScript(() => {
      if (!sessionStorage.getItem('htans_ve_vao_cua')) {
        sessionStorage.setItem('htans_ve_vao_cua', JSON.stringify({ ve: 've-thuong', hetHan: Date.now() + 3_600_000 }));
      }
    });
  }
  await p.goto(`${diaChi}gui-y-kien`);
  return { p, ctx, nk: may.nk, ts, loiTrang, may };
}

async function toiBuocChonNhom(p) {
  await p.locator('textarea').first().fill(NOI_DUNG);
  await p.getByRole('button', { name: /Tiếp tục — Hệ thống phân tích/ }).click();
  await p.getByRole('button', { name: /Tiếp tục — Chọn nhóm/ }).click();
  await p.getByRole('button', { name: /Tố giác tin báo/ }).click();
}

async function toiBuocGui(p) {
  await toiBuocChonNhom(p);
  await p.getByRole('button', { name: /Tiếp tục — Thông tin liên hệ/ }).click();
  await p.getByRole('button', { name: /Gửi ẩn danh/ }).click();
  await p.getByRole('button', { name: /Tiếp tục — Xác nhận/ }).click();
  await p.locator('input[type=checkbox]:visible').first().check();
}

const nutDuPhong = (p) => p.getByRole('button', { name: /Bấm vào đây để máy tự xác minh/ });
const thanhCong = (p) => p.getByText('ABC123').first();

test('BUG-066 vòng 2 — A5 (3.1): ngưỡng mềm, máy chủ từ chối mã Turnstile -> ô xác minh thêm dẫn tới đường dự phòng, gửi được tố giác ẩn danh', { skip: BO_QUA, timeout: 90_000 }, async () => {
  const kb = { suCo: true, nguongMem: true, treXacMinhMs: 300 };
  const { p, ctx, nk, loiTrang } = await moTrang(kb, { coVe: true, treCapMaMs: 250 });
  try {
    await toiBuocGui(p);
    await p.getByRole('button', { name: /^Gửi ý kiến$/ }).click();
    /* Ô xác minh thêm hiện, ô Turnstile tự cấp mã, máy chủ từ chối -> phải có đường dự phòng */
    await nutDuPhong(p).waitFor({ state: 'visible', timeout: 15_000 });
    assert.ok(nk.donTurnstile >= 1, 'máy chủ phải đã từ chối ít nhất một mã Turnstile trước');
    const truocBam = nk.donTurnstile;
    await nutDuPhong(p).click();
    await thanhCong(p).waitFor({ state: 'visible', timeout: 30_000 });
    assert.equal(nk.donDuPhong, 1, 'đơn phải đi qua đúng một lời giải dự phòng');
    /* Không vòng lặp: sau khi máy chủ đã từ chối, giao diện không tự nộp mã Turnstile mới */
    assert.equal(nk.donTurnstile, truocBam, 'không được tự nộp thêm mã Turnstile sau khi đã chuyển sang đường dự phòng');
    assert.deepEqual(loiTrang, []);
  } finally { await ctx.close(); }
});

test('BUG-066 vòng 2 — A5 (3.1, nhánh het_ve): vé hết hạn lúc gửi, máy chủ từ chối mã Turnstile khi lấy vé mới -> có đường dự phòng, gửi được', { skip: BO_QUA, timeout: 90_000 }, async () => {
  const kb = { suCo: true, veHetHan: true, treXacMinhMs: 300 };
  const { p, ctx, nk, loiTrang } = await moTrang(kb, { coVe: true, treCapMaMs: 250 });
  try {
    await toiBuocGui(p);
    await p.getByRole('button', { name: /^Gửi ý kiến$/ }).click();
    await nutDuPhong(p).waitFor({ state: 'visible', timeout: 15_000 });
    assert.ok(nk.xacMinh >= 1, 'máy chủ phải đã từ chối ít nhất một mã Turnstile khi lấy vé mới');
    const truocBam = nk.xacMinh;
    await nutDuPhong(p).click();
    await thanhCong(p).waitFor({ state: 'visible', timeout: 30_000 });
    assert.equal(nk.nopDuPhong, 1);
    assert.equal(nk.xacMinh, truocBam, 'không được tự nộp thêm mã Turnstile sau khi đã chuyển sang đường dự phòng');
    assert.deepEqual(loiTrang, []);
  } finally { await ctx.close(); }
});

test('BUG-066 vòng 2 — 3.2: cổng vào bước chọn nhóm, máy chủ từ chối mã -> nút dự phòng đứng yên, phép giải không bị huỷ, lấy được vé', { skip: BO_QUA, timeout: 90_000 }, async () => {
  /* Độ khó cao hơn để phép giải kéo dài qua vài lượt "ô Turnstile cấp mã mới" (250 ms) */
  const kb = { suCo: true, treXacMinhMs: 1500, doKho: 19 };
  const { p, ctx, nk, loiTrang } = await moTrang(kb, { coVe: false, treCapMaMs: 250 });
  try {
    await toiBuocChonNhom(p);
    await nutDuPhong(p).waitFor({ state: 'visible', timeout: 15_000 });
    /* Lấy mẫu 6 s (dài hơn 3 lượt "ô mới cấp mã + máy chủ chờ dò") — nút phải luôn có */
    let co = 0; let tong = 0;
    for (let i = 0; i < 60; i++) {
      tong++;
      if (await nutDuPhong(p).isVisible()) co++;
      await p.waitForTimeout(100);
    }
    assert.equal(co, tong, `nút dự phòng chập chờn: chỉ hiện ${co}/${tong} mẫu`);
    const xacMinhTruocBam = nk.xacMinh;
    await nutDuPhong(p).click();
    await p.getByText('Đã xác minh không phải người máy').waitFor({ state: 'visible', timeout: 60_000 });
    assert.equal(nk.thuThach, 1, 'một lần bấm = một thử thách (không bị huỷ rồi xin lại)');
    assert.equal(nk.nopDuPhong, 1);
    assert.equal(nk.xacMinh, xacMinhTruocBam, 'không tự nộp mã Turnstile chồng lên lúc đang giải');
    assert.deepEqual(loiTrang, []);
  } finally { await ctx.close(); }
});

test('BUG-066 vòng 2 — A4 (giữ cửa): Cloudflare sập toàn cầu -> cổng vào vẫn có đường dự phòng', { skip: BO_QUA, timeout: 90_000 }, async () => {
  const kb = { suCo: true };
  const { p, ctx, nk } = await moTrang(kb, { coVe: false, treCapMaMs: null });
  try {
    await toiBuocChonNhom(p);
    await nutDuPhong(p).waitFor({ state: 'visible', timeout: 20_000 });
    await nutDuPhong(p).click();
    await p.getByText('Đã xác minh không phải người máy').waitFor({ state: 'visible', timeout: 30_000 });
    assert.equal(nk.xacMinh, 0);
    assert.equal(nk.nopDuPhong, 1);
  } finally { await ctx.close(); }
});

test('BUG-066 vòng 2 — máy chủ quyết định: phép dò của máy chủ KHÔNG thấy sự cố (409) -> không có vé dự phòng, giao diện trả về ô Turnstile thường', { skip: BO_QUA, timeout: 90_000 }, async () => {
  const kb = { suCo: false, treXacMinhMs: 300 };
  const { p, ctx, nk, ts } = await moTrang(kb, { coVe: false, treCapMaMs: 250 });
  try {
    await toiBuocChonNhom(p);
    await nutDuPhong(p).waitFor({ state: 'visible', timeout: 15_000 });
    const renderTruoc = ts.render;
    await nutDuPhong(p).click();
    /* 409 -> báo "ô thường vẫn hoạt động", dựng lại ô Turnstile để bà con thử lại */
    await p.waitForTimeout(1500);
    assert.equal(nk.thuThach, 1);
    assert.equal(nk.nopDuPhong, 0, 'không có thử thách thì không có gì để nộp');
    assert.ok(ts.render > renderTruoc, 'phải dựng lại ô Turnstile thường sau khi máy chủ báo không cần dự phòng');
    assert.equal(await p.getByText('Đã xác minh không phải người máy').count(), 0);
  } finally { await ctx.close(); }
});

test('BUG-066 vòng 2 — A5 (hàng chờ gửi ngầm): tin cất lúc mất mạng, có mạng lại gặp ngưỡng mềm, máy chủ từ chối mã Turnstile -> thanh hàng chờ có đường dự phòng, không tự nộp lặp', { skip: BO_QUA, timeout: 120_000 }, async () => {
  const kb = { suCo: true, nguongMem: true, treXacMinhMs: 300 };
  const { p, ctx, nk, loiTrang } = await moTrang(kb, { coVe: true, treCapMaMs: 250 });
  try {
    await toiBuocGui(p);
    /* Mất mạng đúng lúc bấm gửi -> tin vào hàng chờ gửi ngầm (P92) */
    await ctx.setOffline(true);
    await p.getByRole('button', { name: /^Gửi ý kiến$/ }).click();
    await p.locator('[data-hd="thanh-tin-cho"]').waitFor({ state: 'visible', timeout: 15_000 });
    await ctx.setOffline(false);
    await p.evaluate(() => window.dispatchEvent(new Event('online')));
    const thanh = p.locator('[data-hd="thanh-tin-cho"]');
    await thanh.getByRole('button', { name: /Bấm vào đây để máy tự xác minh/ }).waitFor({ state: 'visible', timeout: 30_000 });
    assert.ok(nk.donTurnstile >= 1, 'máy chủ phải đã từ chối ít nhất một mã Turnstile trước');
    /* Không tự nộp lặp: chờ quá một chu kỳ tự gửi (20 s) mà không bấm gì */
    const truoc = nk.donTurnstile;
    await p.waitForTimeout(22_000);
    assert.equal(nk.donTurnstile, truoc, 'thanh hàng chờ không được tự nộp mã Turnstile lặp lại sau khi máy chủ đã từ chối');
    await thanh.getByRole('button', { name: /Bấm vào đây để máy tự xác minh/ }).click();
    await p.locator('[data-hd="ket-qua-gui-ngam"]').getByText('ABC123').waitFor({ state: 'visible', timeout: 30_000 });
    assert.equal(nk.donDuPhong, 1, 'tin chờ phải đi qua đúng một lời giải dự phòng');
    assert.deepEqual(loiTrang, []);
  } finally { await ctx.close(); }
});
