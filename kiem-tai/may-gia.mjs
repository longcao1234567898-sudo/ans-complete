/**
 * MÁY GIẢ CÁC DỊCH VỤ NGOÀI cho bản sao kiểm tải (kiem-tai/, P141).
 *
 * /etc/hosts trỏ tên các dịch vụ ngoài về 127.0.0.2; máy này nghe HTTPS 443 bằng chứng chỉ
 * do CA cục bộ ký (máy chủ Node tin qua NODE_EXTRA_CA_CERTS). Ứng dụng KHÔNG sửa một dòng
 * nào: nó vẫn gọi đúng https://api.speedsms.vn..., chỉ là tới máy giả.
 *
 * Giả lập cho giống thật ở chỗ ảnh hưởng tới tải:
 *   - Turnstile: mã dùng MỘT lần (Cloudflare thật từ chối lần hai), trễ 80–200 ms.
 *   - SpeedSMS: trễ 300–900 ms; ghi mã theo số để bộ sinh tải đọc lại (cổng điều khiển 9999);
 *     tuỳ chọn "hết tiền" sau N tin (mã 300).
 *   - Gemini: trễ 0,8–2,5 s; hạn mức theo phút và theo ngày như gói miễn phí (đặt qua /cau-hinh).
 *   - Open-Meteo: chuỗi mưa theo giờ hợp lệ (unixtime).
 *   - Cloudinary: nhận tải lên, trả secure_url; res.cloudinary.com trả lại ảnh.
 */
import https from 'node:https';
import http from 'node:http';
import fs from 'node:fs';
import crypto from 'node:crypto';

const tls = { key: fs.readFileSync('/etc/hop-thu/tls-ngoai.key'), cert: fs.readFileSync('/etc/hop-thu/tls-ngoai.pem') };
const MP3 = fs.readFileSync(new URL('../public/media/huong-dan/b1.mp3', import.meta.url));
/* JPEG 1x1 hợp lệ (ảnh trả về từ res.cloudinary.com) */
const JPEG = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/yQALCAABAAEBAREA/8wABgAQEAX/2gAIAQEAAD8A0s8g/9k=', 'base64');

const cauHinh = {
  smsTreMin: 300, smsTreMax: 900, smsHetTienSau: Infinity,
  geminiRpm: Infinity, geminiRpd: Infinity, geminiTreMin: 800, geminiTreMax: 2500,
  turnstileTreMin: 80, turnstileTreMax: 200,
};
const dem = {
  turnstileDung: 0, turnstileSai: 0, turnstileTrung: 0,
  smsGui: 0, smsHetTien: 0, gemini: 0, gemini429: 0, openMeteo: 0, metNo: 0, tts: 0,
  cloudinaryTaiLen: 0, cloudinaryXoa: 0, khac: 0,
};
const maTheoSo = new Map();      // '84xxxxxxxxx' -> { ma, luc }
const tokenDaDung = new Set();
const geminiPhut = [];           // mốc thời gian các lượt trong 60 s gần nhất
let geminiNgay = 0;

const ngauNhien = (a, b) => a + Math.random() * (b - a);
const ngu = (ms) => new Promise((r) => setTimeout(r, ms));
const docThan = (req) => new Promise((ok) => {
  const c = []; req.on('data', (d) => c.push(d)); req.on('end', () => ok(Buffer.concat(c)));
});
const json = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };

const API_JS = `(() => {
  let id = 0;
  window.turnstile = {
    render(el, o) {
      const ma = ++id;
      const n = document.createElement('div');
      n.textContent = 'Ô xác minh giả (bản sao kiểm tải)';
      n.setAttribute('data-turnstile-gia', String(ma));
      try { (typeof el === 'string' ? document.querySelector(el) : el).appendChild(n); } catch {}
      setTimeout(() => { try { o && o.callback && o.callback('tok-' + Math.random().toString(36).slice(2) + Date.now().toString(36)); } catch {} }, 250);
      return String(ma);
    },
    remove() {}, reset() {}, getResponse() { return ''; }, execute() {}, ready(f) { try { f(); } catch {} },
  };
})();`;

async function xuLy(req, res) {
  const host = String(req.headers.host || '').split(':')[0];
  const url = new URL(req.url, `https://${host}`);
  const than = await docThan(req);

  if (host === 'challenges.cloudflare.com') {
    if (url.pathname === '/turnstile/v0/api.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript', 'Access-Control-Allow-Origin': '*' });
      return res.end(API_JS);
    }
    if (url.pathname === '/turnstile/v0/siteverify') {
      await ngu(ngauNhien(cauHinh.turnstileTreMin, cauHinh.turnstileTreMax));
      const f = new URLSearchParams(than.toString());
      const tok = f.get('response') || '';
      if (!f.get('secret') || !tok.startsWith('tok-')) { dem.turnstileSai += 1; return json(res, 200, { success: false, 'error-codes': ['invalid-input-response'] }); }
      if (tokenDaDung.has(tok)) { dem.turnstileTrung += 1; return json(res, 200, { success: false, 'error-codes': ['timeout-or-duplicate'] }); }
      tokenDaDung.add(tok); dem.turnstileDung += 1;
      return json(res, 200, { success: true, hostname: 'www.chanh-hiep.test', challenge_ts: new Date().toISOString() });
    }
  }

  if (host === 'api.speedsms.vn' && url.pathname === '/index.php/sms/send') {
    await ngu(ngauNhien(cauHinh.smsTreMin, cauHinh.smsTreMax));
    if (!String(req.headers.authorization || '').startsWith('Basic ')) return json(res, 401, { status: 'error', code: '007' });
    let j = null; try { j = JSON.parse(than.toString()); } catch { /* */ }
    if (dem.smsGui >= cauHinh.smsHetTienSau) { dem.smsHetTien += 1; return json(res, 200, { status: 'error', code: '300', message: 'not enough balance' }); }
    const so = j?.to?.[0]; const ma = String(j?.content || '').match(/\b(\d{6})\b/)?.[1];
    if (so && ma) maTheoSo.set(String(so), { ma, luc: Date.now() });
    dem.smsGui += 1;
    return json(res, 200, { status: 'success', code: '00', data: { tranId: crypto.randomInt(1e9), totalSMS: 1, totalPrice: 600, invalidPhone: [] } });
  }

  if (host === 'generativelanguage.googleapis.com' && url.pathname.includes(':generateContent')) {
    const bay = Date.now();
    while (geminiPhut.length && bay - geminiPhut[0] > 60_000) geminiPhut.shift();
    if (geminiPhut.length >= cauHinh.geminiRpm || geminiNgay >= cauHinh.geminiRpd) {
      dem.gemini429 += 1;
      return json(res, 429, { error: { code: 429, status: 'RESOURCE_EXHAUSTED', message: 'Quota exceeded (máy giả)' } });
    }
    geminiPhut.push(bay); geminiNgay += 1; dem.gemini += 1;
    await ngu(ngauNhien(cauHinh.geminiTreMin, cauHinh.geminiTreMax));
    return json(res, 200, { candidates: [{ content: { parts: [{ text: 'Bà con vào mục **Gửi ý kiến**, điền nội dung rồi bấm Gửi. Cần gấp thì gọi 113.' }] }, finishReason: 'STOP' }] });
  }

  if (host === 'api.open-meteo.com' && url.pathname === '/v1/forecast') {
    dem.openMeteo += 1;
    const gio = Math.floor(Date.now() / 3_600_000) * 3600 - 24 * 3600;
    const time = Array.from({ length: 96 }, (_, i) => gio + i * 3600);
    const precipitation = time.map((_, i) => (i % 17 === 0 ? 2.4 : i % 5 === 0 ? 0.3 : 0));
    return json(res, 200, { latitude: 11.01, longitude: 106.66, hourly_units: { time: 'unixtime', precipitation: 'mm' }, hourly: { time, precipitation } });
  }
  if (host === 'api.met.no') { dem.metNo += 1; return json(res, 503, {}); }

  if ((host === 'translate.google.com' || host === 'translate.googleapis.com') && url.pathname === '/translate_tts') {
    dem.tts += 1; await ngu(ngauNhien(150, 400));
    res.writeHead(200, { 'Content-Type': 'audio/mpeg' }); return res.end(MP3);
  }

  if (host === 'api.cloudinary.com') {
    /* Trình duyệt tải thẳng lên (không đi qua máy chủ ứng dụng) — cần CORS như Cloudinary thật */
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
    if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
    const m = url.pathname.match(/^\/v1_1\/([^/]+)\/(image|video|raw)\/(upload|destroy)$/);
    if (m && m[3] === 'upload') {
      dem.cloudinaryTaiLen += 1; await ngu(ngauNhien(300, 1200));
      const id = `p141/${crypto.randomBytes(8).toString('hex')}`;
      res.writeHead(200, { 'Content-Type': 'application/json', ...cors });
      return res.end(JSON.stringify({ public_id: id, resource_type: m[2], format: m[2] === 'video' ? 'mp4' : 'jpg', bytes: than.length,
        width: 800, height: 600, secure_url: `https://res.cloudinary.com/${m[1]}/${m[2]}/upload/v1/${id}.${m[2] === 'video' ? 'mp4' : 'jpg'}` }));
    }
    if (m && m[3] === 'destroy') { dem.cloudinaryXoa += 1; return json(res, 200, { result: 'ok' }); }
  }
  if (host === 'res.cloudinary.com') {
    res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Access-Control-Allow-Origin': '*' }); return res.end(JPEG);
  }

  /* Máy thông báo đẩy của hãng: nhận thông báo rỗng, trả 201 như FCM/Mozilla/Apple */
  if (['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com'].includes(host) && req.method === 'POST') {
    dem.day = (dem.day || 0) + 1; await ngu(ngauNhien(50, 250));
    res.writeHead(201); return res.end();
  }

  dem.khac += 1;
  console.warn('[máy giả] chưa giả:', req.method, host, url.pathname);
  return json(res, 404, { error: 'may-gia: chua gia duong nay' });
}

https.createServer(tls, (req, res) => xuLy(req, res).catch((e) => { console.error(e); json(res, 500, {}); }))
  .listen(443, '127.0.0.2', () => console.log('máy giả HTTPS 127.0.0.2:443'));

/* Cổng điều khiển — chỉ bộ sinh tải trên máy này dùng */
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/ma') {
    const so = url.searchParams.get('so') || '';
    const r = maTheoSo.get(so.startsWith('0') ? `84${so.slice(1)}` : so);
    return json(res, r ? 200 : 404, r || {});
  }
  if (url.pathname === '/thong-ke') return json(res, 200, { dem, cauHinh: { ...cauHinh, smsHetTienSau: String(cauHinh.smsHetTienSau), geminiRpm: String(cauHinh.geminiRpm), geminiRpd: String(cauHinh.geminiRpd) }, geminiNgay });
  if (url.pathname === '/cau-hinh' && req.method === 'POST') {
    const j = JSON.parse((await docThan(req)).toString() || '{}');
    for (const [k, v] of Object.entries(j)) if (k in cauHinh) cauHinh[k] = v === null ? Infinity : Number(v);
    if (j.datLaiNgay) { geminiNgay = 0; }
    if (j.datLaiDem) for (const k of Object.keys(dem)) dem[k] = 0;
    return json(res, 200, { ok: true });
  }
  return json(res, 404, {});
}).listen(9999, '127.0.0.2', () => console.log('điều khiển http://127.0.0.2:9999'));
