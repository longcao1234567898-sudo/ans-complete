/**
 * BUG-075 (A5) — HÀNH VI giao diện cán bộ khi máy chủ CHƯA thu hồi được phiên lúc đăng xuất
 * ============================================================================
 *
 * Máy chủ trả lỗi (kho lỗi -> 503) hoặc không tới được máy chủ: phiên ở máy chủ vẫn sống.
 * Giao diện mà cứ xoá phiên trong RAM rồi đưa về trang đăng nhập như thường thì cán bộ tin
 * mình đã đăng xuất — đúng điều BUG-075 muốn chặn. Giao diện phải nói rõ là CHƯA đăng xuất
 * được ở máy chủ và để cán bộ bấm lại.
 *
 * Chạy THÀNH PHẦN THẬT: trang /quan-tri dựng bằng Vite, Chromium thật (Playwright). Chỉ giả
 * API máy chủ ở rìa mạng của trình duyệt. Thiếu vite/playwright thì BỎ QUA, ghi rõ lý do.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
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
if (lyDoBoQua) console.log(`# BỎ QUA test hành vi giao diện BUG-075: ${lyDoBoQua}`);
const BO_QUA = lyDoBoQua || false;

const API = 'http://api.test';
const CAN_BO = { id: 7, name: 'Cán bộ Thử', username: 'cbthu', role: 'handler' };
const CHUA_DANG_XUAT = /chưa đăng xuất được ở máy chủ/i;

let vs;
let trinhDuyet;
let diaChi;

before(async () => {
  if (BO_QUA) return;
  process.env.VITE_API_URL = API;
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

/** Mở /quan-tri với phiên khôi phục từ cookie; `traLogout(route)` quyết câu trả lời của /logout */
async function moKhuCanBo(traLogout) {
  const nk = { logout: 0 };
  const trang = await trinhDuyet.newPage({ viewport: { width: 1280, height: 900 } });
  const cors = {
    'access-control-allow-origin': new URL(diaChi).origin,
    'access-control-allow-credentials': 'true',
    'access-control-allow-headers': '*',
    'access-control-allow-methods': '*',
  };
  await trang.route(`${API}/**`, async (route) => {
    const rq = route.request();
    const u = new URL(rq.url());
    const tra = (status, o) => route.fulfill({ status, contentType: 'application/json', headers: cors, body: JSON.stringify(o) });
    if (rq.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (u.pathname === '/api/auth/refresh') return tra(200, { accessToken: 'tok-thu', staff: CAN_BO });
    if (u.pathname === '/api/auth/logout') { nk.logout++; return traLogout(route, tra); }
    if (u.pathname === '/api/health') return tra(200, { ok: true, db: true });
    return tra(200, {});
  });
  await trang.goto(`${diaChi}quan-tri/nhat-ky`);
  await trang.getByRole('button', { name: 'Đăng xuất' }).waitFor({ timeout: 20_000 });
  return { trang, nk };
}

for (const ca of [
  { ten: 'máy chủ trả 503 (kho lỗi, chưa thu hồi)', tra: (_r, tra) => tra(503, { error: 'Chưa đăng xuất được ở máy chủ.' }) },
  { ten: 'không tới được máy chủ (lỗi mạng)', tra: (r) => r.abort('connectionrefused') },
]) {
  test(`A5 — ${ca.ten}: báo rõ "chưa đăng xuất được ở máy chủ", vẫn ở khu cán bộ để bấm lại`, { skip: BO_QUA, timeout: 60_000 }, async () => {
    const { trang, nk } = await moKhuCanBo(ca.tra);
    try {
      await trang.getByRole('button', { name: 'Đăng xuất' }).click();
      const baoLoi = trang.getByRole('alert').filter({ hasText: CHUA_DANG_XUAT });
      await baoLoi.waitFor({ timeout: 10_000 }).catch(() => {});
      assert.equal(nk.logout, 1);
      assert.ok(await baoLoi.isVisible(), `không thấy cảnh báo "chưa đăng xuất được ở máy chủ"; đang ở ${trang.url()}`);
      assert.match(new URL(trang.url()).pathname, /^\/quan-tri/, 'không được đưa về trang đăng nhập như đã đăng xuất xong');
      assert.ok(await trang.getByRole('button', { name: 'Đăng xuất' }).isVisible(), 'phải còn nút để bấm lại');
    } finally { await trang.close(); }
  });
}

test('A5 không hồi quy — máy chủ trả 200: rời khu cán bộ, không hiện cảnh báo', { skip: BO_QUA, timeout: 60_000 }, async () => {
  const { trang, nk } = await moKhuCanBo((_r, tra) => tra(200, { ok: true }));
  try {
    await trang.getByRole('button', { name: 'Đăng xuất' }).click();
    await trang.waitForURL((u) => !/^\/quan-tri/.test(u.pathname), { timeout: 10_000 });
    assert.equal(nk.logout, 1);
    assert.equal(await trang.getByText(CHUA_DANG_XUAT).count(), 0);
  } finally { await trang.close(); }
});
