'use strict';
/* máy chủ tĩnh cho dist/ (có Range để tua video), chỉ nghe 127.0.0.1 */
const http = require('http'), fs = require('fs'), path = require('path');
const DIST = path.resolve(__dirname, '..', '..', 'dist');
const LOAI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.png': 'image/png', '.css': 'text/css' };
module.exports = function mayChu(cong) {
  return new Promise((ok) => {
    const s = http.createServer((req, res) => {
      let p;
      try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch (e) { res.writeHead(400); res.end(); return; }
      if (p.endsWith('/')) p += 'index.html';
      const f = path.join(DIST, path.normalize(p));
      if (!f.startsWith(DIST + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('404'); return; }
      const st = fs.statSync(f), loai = LOAI[path.extname(f)] || 'application/octet-stream';
      const r = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
      if (r) {
        const a = r[1] ? +r[1] : 0, b = r[2] ? Math.min(+r[2], st.size - 1) : st.size - 1;
        res.writeHead(206, { 'Content-Type': loai, 'Content-Range': `bytes ${a}-${b}/${st.size}`, 'Accept-Ranges': 'bytes', 'Content-Length': b - a + 1 });
        fs.createReadStream(f, { start: a, end: b }).pipe(res); return;
      }
      res.writeHead(200, { 'Content-Type': loai, 'Content-Length': st.size, 'Accept-Ranges': 'bytes' });
      fs.createReadStream(f).pipe(res);
    });
    s.listen(cong || 0, '127.0.0.1', () => ok(s));
  });
};
