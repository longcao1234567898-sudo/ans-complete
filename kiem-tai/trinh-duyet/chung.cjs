/* Phần dùng chung cho các kịch bản trình duyệt chạy trên bản sao kiểm tải (kiem-tai/, P141). */
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

const WWW = 'https://www.chanh-hiep.test';
const API = 'https://api.chanh-hiep.test';
const CANBO = 'https://canbo-api.chanh-hiep.test';
const KQ = process.env.KET_QUA || '/var/tmp/hop-thu-kiem-tai';
const RA = path.join(KQ, 'trinh-duyet');
fs.mkdirSync(RA, { recursive: true });
/* Mật khẩu cán bộ thử: ngẫu nhiên, do dung-ban-sao.sh tạo, chỉ root đọc */
const MAT_KHAU = (() => { try { return fs.readFileSync('/etc/hop-thu/ban-sao-mat-khau-can-bo', 'utf8').trim(); } catch { return ''; } })();

const LUAT_DNS = [
  'MAP chanh-hiep.test 127.0.0.1', 'MAP *.chanh-hiep.test 127.0.0.1',
  'MAP challenges.cloudflare.com 127.0.0.2', 'MAP api.cloudinary.com 127.0.0.2', 'MAP res.cloudinary.com 127.0.0.2',
  'MAP fcm.googleapis.com 127.0.0.2', 'MAP updates.push.services.mozilla.com 127.0.0.2',
].join(', ');

async function moTrinhDuyet() {
  return chromium.launch({ channel: 'chromium', args: [`--host-resolver-rules=${LUAT_DNS}`, '--no-proxy-server'] });
}

/** Gắn bộ ghi: lỗi JS, console error, yêu cầu hỏng, phản hồi API >= 400, và nhật ký gọi API. */
function ganBoGhi(page, nhan) {
  const ghi = { loiJs: [], consoleLoi: [], yeuCauHong: [], api: [], apiLoi: [] };
  page.on('pageerror', (e) => ghi.loiJs.push(String(e.message).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error') ghi.consoleLoi.push(m.text().slice(0, 300)); });
  page.on('requestfailed', (r) => {
    const u = r.url();
    if (u.startsWith('data:') || u.startsWith('blob:')) return;
    ghi.yeuCauHong.push(`${r.method()} ${u.slice(0, 160)} — ${r.failure()?.errorText}`);
  });
  page.on('response', async (res) => {
    const u = res.url();
    if (!u.startsWith(API) && !u.startsWith(CANBO)) return;
    const req = res.request();
    const muc = { nhan, m: req.method(), u: u.replace(/^https:\/\/[^/]+/, ''), host: u.startsWith(API) ? 'api' : 'canbo', st: res.status(),
      ms: Math.round(res.request().timing().responseEnd || 0) };
    if (req.method() !== 'GET' && req.method() !== 'OPTIONS') {
      const pd = req.postData() || '';
      muc.than = pd.length > 600 ? `${pd.slice(0, 600)}…(${pd.length}B)` : pd;
    }
    ghi.api.push(muc);
    if (res.status() >= 400) {
      let b = ''; try { b = (await res.text()).slice(0, 200); } catch { /* */ }
      ghi.apiLoi.push(`${muc.m} ${muc.u} -> ${muc.st} ${b}`);
    }
  });
  return ghi;
}

async function maSmsGiaCuaSo(so) {
  for (let i = 0; i < 40; i += 1) {
    const r = await fetch(`http://127.0.0.2:9999/ma?so=${so}`).catch(() => null);
    if (r && r.ok) { const j = await r.json(); if (Date.now() - j.luc < 120_000) return j.ma; }
    await new Promise((ok) => setTimeout(ok, 500));
  }
  return null;
}

module.exports = { moTrinhDuyet, ganBoGhi, maSmsGiaCuaSo, WWW, API, CANBO, RA, KQ, MAT_KHAU };
