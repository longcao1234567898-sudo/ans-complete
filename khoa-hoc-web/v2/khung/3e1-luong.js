
/* ===== máy chủ giả của hộp thư: dùng chung cho fetch trong luồng phụ và trên trang =====
   Hàm này được chép nguyên văn vào luồng phụ bằng toString(), nên KHÔNG được dùng biến bên ngoài. */
function TAO_MAY_CHU_GIA() {
  var BANG = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  var don = { 'ABC234': { ma: 'ABC234', loai: 'phan-anh', trang_thai: 'dang-xu-ly', cap_nhat: '2026-12-01' } };
  var lanGui = [];
  function maMoi() { var s = ''; for (var i = 0; i < 6; i++) s += BANG[Math.floor(Math.random() * BANG.length)]; return s; }
  function json(status, o, them) {
    var h = { 'content-type': 'application/json; charset=utf-8' };
    if (them) for (var k in them) h[k] = them[k];
    return new Response(JSON.stringify(o), { status: status, headers: h });
  }
  function xuLy(method, duong, than) {
    if (duong === '/api/submissions' && method === 'POST') {
      var bay = Date.now();
      lanGui = lanGui.filter(function (t) { return bay - t < 60000; });
      if (lanGui.length >= 3) return json(429, { loi: 'Bạn gửi quá nhanh. Vui lòng thử lại sau ít phút.' }, { 'retry-after': '60' });
      if (!than || typeof than !== 'object') return json(400, { loi: 'Dữ liệu gửi lên phải là JSON.' });
      var nd = typeof than.noi_dung === 'string' ? than.noi_dung.trim() : '';
      if (nd.length < 10) return json(400, { loi: 'Nội dung phải có ít nhất 10 ký tự.' });
      if (nd.length > 5000) return json(400, { loi: 'Nội dung quá dài (tối đa 5000 ký tự).' });
      if (['phan-anh', 'to-giac', 'gop-y'].indexOf(than.loai) < 0) return json(400, { loi: 'Loại tin không hợp lệ.' });
      if (than.an_danh === false) {
        var so = String(than.so_dien_thoai || '').replace(/[\s.\-()]/g, '');
        if (!/^0\d{9}$/.test(so)) return json(400, { loi: 'Số điện thoại phải có 10 số.' });
      }
      lanGui.push(bay);
      var ma = maMoi();
      don[ma] = { ma: ma, loai: than.loai, trang_thai: 'moi', cap_nhat: new Date().toISOString().slice(0, 10) };
      return json(201, { ma_tra_cuu: ma, trang_thai: 'moi' });
    }
    var m = /^\/api\/tra-cuu\/([^/]+)$/.exec(duong);
    if (m && method === 'GET') {
      var ma2 = decodeURIComponent(m[1]).toUpperCase();
      if (!/^[A-Z0-9]{6}$/.test(ma2)) return json(400, { loi: 'Mã tra cứu gồm đúng 6 chữ hoặc số.' });
      if (!don[ma2]) return json(404, { loi: 'Không tìm thấy mã này.' });
      return json(200, don[ma2]);
    }
    if (duong === '/api/tin-tuc' && method === 'GET') return json(200, [
      { id: 1, tieu_de: 'Cảnh giác cuộc gọi giả danh công an', ngay: '2026-11-28' },
      { id: 2, tieu_de: 'Hướng dẫn gửi phản ánh không cần để lại tên', ngay: '2026-11-20' },
      { id: 3, tieu_de: 'Lịch tiếp công dân tháng 12', ngay: '2026-11-15' }
    ]);
    if (duong === '/api/thong-ke' && method === 'GET') return json(200, { tong: 128, da_xu_ly: 117, dang_xu_ly: 11 });
    if (duong === '/api/loi') return json(500, { loi: 'Máy chủ gặp sự cố.' });
    return json(404, { loi: 'Không có đường dẫn ' + method + ' ' + duong });
  }
  return function fetchGia(url, opt) {
    opt = opt || {};
    var method = String(opt.method || 'GET').toUpperCase();
    return new Promise(function (ok, hong) {
      var duong = String(url);
      if (/^https?:\/\//i.test(duong)) {
        var mm = /^https?:\/\/(localhost(:\d+)?|127\.0\.0\.1(:\d+)?|example\.com)(\/.*)?$/i.exec(duong);
        if (!mm) { setTimeout(function () { hong(new TypeError('Failed to fetch')); }, 300); return; }
        duong = mm[4] || '/';
      }
      var q = duong.indexOf('?'); if (q >= 0) duong = duong.slice(0, q);
      var than = null;
      if (opt.body != null) { try { than = JSON.parse(opt.body); } catch (e) { than = undefined; } }
      setTimeout(function () { ok(xuLy(method, duong, than)); }, 250 + Math.random() * 300);
    });
  };
}

/* ===== mã chạy trong luồng phụ (Worker) =====
   Mã của người học chạy ở đây: vòng lặp vô tận không làm treo trang, và trang ngắt luồng sau vài giây.
   Hàm dưới đây được chép vào luồng phụ bằng toString(). */
function LUONG_PHU() {
  var goc = { setTimeout: self.setTimeout.bind(self), clearTimeout: self.clearTimeout.bind(self), setInterval: self.setInterval.bind(self), clearInterval: self.clearInterval.bind(self) };
  var gui = function (o) { self.postMessage(o); };

  /* in giá trị giống Node */
  function inGT(v, sau, trongDs) {
    sau = sau || 0;
    var t = typeof v;
    if (v === null) return 'null';
    if (t === 'undefined') return 'undefined';
    if (t === 'string') return trongDs ? "'" + v.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n') + "'" : v;
    if (t === 'number') return Object.is(v, -0) ? '-0' : String(v);
    if (t === 'bigint') return v + 'n';
    if (t === 'boolean') return String(v);
    if (t === 'symbol') return v.toString();
    if (t === 'function') return /^class\s/.test(Function.prototype.toString.call(v)) ? '[class ' + (v.name || '(anonymous)') + ']' : '[Function: ' + (v.name || '(anonymous)') + ']';
    if (v instanceof Error) return (v.name || 'Error') + ': ' + v.message;
    if (v instanceof Date) return isNaN(v) ? 'Invalid Date' : v.toISOString();
    if (v instanceof RegExp) return String(v);
    if (typeof Promise !== 'undefined' && v instanceof Promise) return 'Promise { <đang chờ> }';
    if (v instanceof Map) { if (sau > 2) return '[Map]'; var mm = []; v.forEach(function (x, k) { mm.push(inGT(k, sau + 1, true) + ' => ' + inGT(x, sau + 1, true)); }); return 'Map(' + v.size + ') {' + (mm.length ? ' ' + mm.join(', ') + ' ' : '') + '}'; }
    if (v instanceof Set) { if (sau > 2) return '[Set]'; var ss = []; v.forEach(function (x) { ss.push(inGT(x, sau + 1, true)); }); return 'Set(' + v.size + ') {' + (ss.length ? ' ' + ss.join(', ') + ' ' : '') + '}'; }
    if (Array.isArray(v)) {
      if (!v.length) return '[]';
      if (sau > 2) return '[Array]';
      var a = v.slice(0, 100).map(function (x) { return inGT(x, sau + 1, true); });
      if (v.length > 100) a.push('... còn ' + (v.length - 100) + ' phần tử');
      var mot = '[ ' + a.join(', ') + ' ]';
      return mot.length <= 72 ? mot : '[\n' + a.map(function (x) { return thut(sau + 1) + x; }).join(',\n') + '\n' + thut(sau) + ']';
    }
    if (t === 'object') {
      var keys = Object.keys(v);
      var ten = v.constructor && v.constructor !== Object && v.constructor.name ? v.constructor.name + ' ' : '';
      if (!keys.length) return ten + '{}';
      if (sau > 2) return '[Object]';
      var b = keys.map(function (k) { return (/^[A-Za-z_$][\w$]*$/.test(k) ? k : "'" + k + "'") + ': ' + inGT(v[k], sau + 1, true); });
      var mot2 = ten + '{ ' + b.join(', ') + ' }';
      return mot2.length <= 72 ? mot2 : ten + '{\n' + b.map(function (x) { return thut(sau + 1) + x; }).join(',\n') + '\n' + thut(sau) + '}';
    }
    return String(v);
  }
  function thut(n) { return new Array(n + 1).join('  '); }
  function noi(args) { return Array.prototype.map.call(args, function (x) { return inGT(x, 0, false); }).join(' '); }
  var demLog = 0;
  function ghi(loai) { return function () { if (++demLog > 2000) { if (demLog === 2001) gui({ t: 'log', m: 'warn', chu: '… (đã in quá 2000 dòng, phần sau bị bỏ)' }); return; } gui({ t: 'log', m: loai, chu: noi(arguments) }); }; }
  var con = { log: ghi('log'), info: ghi('log'), debug: ghi('log'), warn: ghi('warn'), error: ghi('error'),
    table: function (d) { gui({ t: 'log', m: 'log', chu: Array.isArray(d) ? d.map(function (r, i) { return i + ' │ ' + inGT(r, 1, true); }).join('\n') : inGT(d) }); },
    clear: function () { gui({ t: 'xoa' }); } };
  self.console = con;

  /* hẹn giờ: đếm số hẹn còn chờ để biết lúc nào chương trình thật sự xong */
  var cho = 0, hen = {};
  self.setTimeout = function (f, ms) { var args = Array.prototype.slice.call(arguments, 2); cho++; var id = goc.setTimeout(function () { if (hen[id]) { delete hen[id]; cho--; } try { f.apply(null, args); } catch (e) { baoLoi(e); } }, ms); hen[id] = 1; return id; };
  self.clearTimeout = function (id) { if (hen[id]) { delete hen[id]; cho--; } goc.clearTimeout(id); };
  self.setInterval = function (f, ms) { cho++; var id = goc.setInterval(function () { try { f(); } catch (e) { baoLoi(e); } }, Math.max(ms || 0, 10)); hen['i' + id] = 1; return id; };
  self.clearInterval = function (id) { if (hen['i' + id]) { delete hen['i' + id]; cho--; } goc.clearInterval(id); };

  /* test và assert, giống node:test + node:assert */
  var dsTest = [];
  self.test = function (ten, f) { dsTest.push({ ten: String(ten), f: f }); };
  self.it = self.test;
  self.describe = function (ten, f) { f(); };
  function AssertionError(msg) { var e = new Error(msg); e.name = 'AssertionError'; return e; }
  function giong(a, b) {
    if (a === b) return true;
    if (typeof a === 'number' && typeof b === 'number' && isNaN(a) && isNaN(b)) return true;
    if (a && b && typeof a === 'object' && typeof b === 'object') {
      if (Array.isArray(a) !== Array.isArray(b)) return false;
      var ka = Object.keys(a), kb = Object.keys(b);
      if (ka.length !== kb.length) return false;
      return ka.every(function (k) { return Object.prototype.hasOwnProperty.call(b, k) && giong(a[k], b[k]); });
    }
    return false;
  }
  self.__giong = giong;
  self.assert = function (v, m) { self.assert.ok(v, m); };
  var cacKiem = {
    ok: function (v, m) { if (!v) throw AssertionError(m || 'Mong đợi một giá trị đúng (truthy), nhận được ' + inGT(v, 0, true)); },
    equal: function (a, b, m) { if (a != b) throw AssertionError(m || 'Mong đợi ' + inGT(b, 0, true) + ', nhận được ' + inGT(a, 0, true)); },
    strictEqual: function (a, b, m) { if (!Object.is(a, b)) throw AssertionError(m || 'Mong đợi ' + inGT(b, 0, true) + ', nhận được ' + inGT(a, 0, true)); },
    notStrictEqual: function (a, b, m) { if (Object.is(a, b)) throw AssertionError(m || 'Không được bằng ' + inGT(b, 0, true)); },
    deepEqual: function (a, b, m) { if (!giong(a, b)) throw AssertionError(m || 'Mong đợi ' + inGT(b, 0, true) + ', nhận được ' + inGT(a, 0, true)); },
    deepStrictEqual: function (a, b, m) { if (!giong(a, b)) throw AssertionError(m || 'Mong đợi ' + inGT(b, 0, true) + ', nhận được ' + inGT(a, 0, true)); },
    match: function (s, re, m) { if (!re.test(s)) throw AssertionError(m || inGT(s, 0, true) + ' không khớp ' + re); },
    throws: function (f, m) { var nem = false; try { f(); } catch (e) { nem = true; } if (!nem) throw AssertionError(typeof m === 'string' ? m : 'Mong đợi hàm báo lỗi (throw) nhưng nó chạy êm'); },
    rejects: function (p, m) { return Promise.resolve(typeof p === 'function' ? p() : p).then(function () { throw AssertionError(typeof m === 'string' ? m : 'Mong đợi lời hứa bị từ chối'); }, function () { }); },
    notEqual: function (a, b, m) { if (a == b) throw AssertionError(m || 'Không được bằng ' + inGT(b, 0, true)); },
    notDeepStrictEqual: function (a, b, m) { if (giong(a, b)) throw AssertionError(m || 'Không được giống ' + inGT(b, 0, true)); },
    fail: function (m) { throw AssertionError(m || 'Thất bại'); }
  };
  Object.keys(cacKiem).forEach(function (k) { self.assert[k] = cacKiem[k]; });
  self.assert.strict = self.assert;

  /* fetch giả: chỉ nói chuyện với máy chủ giả của hộp thư */
  self.fetch = (__TAO_MAY_CHU_GIA__)();

  /* ===== Express giả lập ===== */
  function khopDuong(mau, duong, tienTo) {
    if (mau === '*' || mau === '/*') return {};
    var a = mau.replace(/\/+$/, '').split('/'), b = duong.replace(/\/+$/, '').split('/');
    if (tienTo ? b.length < a.length : b.length !== a.length) return null;
    var p = {};
    for (var i = 0; i < a.length; i++) {
      if (a[i].charAt(0) === ':') { if (!b[i]) return null; p[a[i].slice(1).replace(/\?$/, '')] = decodeURIComponent(b[i]); }
      else if (a[i] !== b[i]) return null;
    }
    return p;
  }
  function taoRouter() {
    var lop = [];
    var r = function (req, res, next) { chayLop(lop, req, res, next); };
    r.__lop = lop;
    ['get', 'post', 'put', 'patch', 'delete', 'all'].forEach(function (m) {
      r[m] = function (duong) { var fns = Array.prototype.slice.call(arguments, 1); lop.push({ method: m === 'all' ? null : m.toUpperCase(), duong: duong, fns: fns, tuyen: true }); return r; };
    });
    r.use = function (a) {
      var duong = typeof a === 'string' ? a : '/', fns = Array.prototype.slice.call(arguments, typeof a === 'string' ? 1 : 0);
      fns.forEach(function (f) { lop.push({ method: null, duong: duong, fns: [f], tuyen: false }); });
      return r;
    };
    r.route = function (duong) { var o = {}; ['get', 'post', 'put', 'patch', 'delete'].forEach(function (m) { o[m] = function () { r[m].apply(null, [duong].concat(Array.prototype.slice.call(arguments))); return o; }; }); return o; };
    return r;
  }
  function chayLop(lop, req, res, xong) {
    var i = 0, goc0 = req.baseUrl || '';
    function next(loi) {
      if (res.__daGui) return;
      if (loi === 'route') loi = undefined;
      while (i < lop.length) {
        var l = lop[i++];
        var duongCon = req.path.slice(goc0.length) || '/';
        if (l.method && l.method !== req.method) continue;
        var p = khopDuong(l.duong === '/' && !l.tuyen ? '' : l.duong, duongCon, !l.tuyen);
        if (l.duong === '/' && !l.tuyen) p = {};
        if (!p) continue;
        if (l.tuyen) for (var k in p) req.params[k] = p[k];
        return goiChuoi(l, req, res, next, loi, l.tuyen ? goc0 : goc0 + (l.duong === '/' ? '' : l.duong.replace(/\/+$/, '')));
      }
      xong(loi);
    }
    next();
  }
  function goiChuoi(l, req, res, next, loi, base) {
    var j = 0;
    function buoc(e) {
      if (res.__daGui) return;
      if (e === 'route') return next();
      if (j >= l.fns.length) return next(e);
      var f = l.fns[j++];
      var laXuLyLoi = typeof f === 'function' && f.length === 4;
      if (e ? !laXuLyLoi : laXuLyLoi) return buoc(e);
      var baseCu = req.baseUrl; req.baseUrl = base;
      try {
        var kq = e ? f(e, req, res, buoc) : (f.__lop ? f(req, res, function (x) { req.baseUrl = baseCu; buoc(x); }) : f(req, res, buoc));
        if (kq && typeof kq.then === 'function') kq.then(null, function (loiAsync) {
          console.error('⚠ Lỗi trong hàm async không được bắt: ' + (loiAsync && loiAsync.message || loiAsync));
          self.__asyncLoi = true;
        });
      } catch (x) { buoc(x); }
    }
    buoc(loi);
  }
  function taoApp() {
    var r = taoRouter();
    var app = r;
    app.listen = function (cong, f) { console.log('Máy chủ đang chạy ở cổng ' + (cong || 3000)); if (typeof f === 'function') f(); return { close: function () { } }; };
    app.set = function () { return app; };
    app.disable = function () { return app; };
    app.enable = function () { return app; };
    self.__app = app;
    return app;
  }
  var expressGia = function () { return taoApp(); };
  expressGia.json = function () { return function json(req, res, next) { next(); }; };
  expressGia.urlencoded = function () { return function urlencoded(req, res, next) { next(); }; };
  expressGia.static = function () { return function serveStatic(req, res, next) { next(); }; };
  expressGia.Router = taoRouter;
  self.express = expressGia;
  self.helmet = function () { return function helmet(req, res, next) { res.set('x-content-type-options', 'nosniff'); res.set('x-frame-options', 'SAMEORIGIN'); res.set('strict-transport-security', 'max-age=15552000; includeSubDomains'); next(); }; };
  self.cors = function (o) {
    o = o || {};
    return function cors(req, res, next) {
      var nguon = req.headers.origin;
      var duoc = o.origin === undefined || o.origin === '*' ? true : (Array.isArray(o.origin) ? o.origin.indexOf(nguon) >= 0 : (typeof o.origin === 'function' ? null : o.origin === nguon));
      if (nguon && duoc) res.set('access-control-allow-origin', o.origin === '*' || o.origin === undefined ? '*' : nguon);
      next();
    };
  };
  self.rateLimit = function (o) {
    o = o || {}; var dem = {}, cua = o.windowMs || 60000, toi = o.max || o.limit || 5;
    return function rateLimit(req, res, next) {
      var k = req.ip, bay = Date.now();
      dem[k] = (dem[k] || []).filter(function (t) { return bay - t < cua; });
      if (dem[k].length >= toi) { res.status(429).json(o.message && typeof o.message === 'object' ? o.message : { loi: o.message || 'Too many requests' }); return; }
      dem[k].push(bay); next();
    };
  };

  /* SHA-256 đồng bộ (cho jwt và bcrypt giả lập) */
  function sha256(chuoi) {
    function rotr(n, x) { return (x >>> n) | (x << (32 - n)); }
    var K = [], H = [], p = 2, dem = 0;
    function la(n) { for (var i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; }
    function phan(x) { return ((x - Math.floor(x)) * 4294967296) | 0; }
    while (dem < 64) { if (la(p)) { if (dem < 8) H[dem] = phan(Math.pow(p, 1 / 2)); K[dem] = phan(Math.pow(p, 1 / 3)); dem++; } p++; }
    var b = typeof chuoi === 'string' ? new TextEncoder().encode(chuoi) : chuoi;
    var l = b.length, so = ((l + 9 + 63) >> 6) << 4, w = new Array(so).fill(0);
    for (var i = 0; i < l; i++) w[i >> 2] |= b[i] << (24 - (i % 4) * 8);
    w[l >> 2] |= 0x80 << (24 - (l % 4) * 8);
    w[so - 1] = l * 8;
    var h = H.slice();
    for (var j = 0; j < so; j += 16) {
      var W = w.slice(j, j + 16), a = h[0], bb = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], hh = h[7];
      for (var t = 0; t < 64; t++) {
        if (t >= 16) { var s0 = rotr(7, W[t - 15]) ^ rotr(18, W[t - 15]) ^ (W[t - 15] >>> 3), s1 = rotr(17, W[t - 2]) ^ rotr(19, W[t - 2]) ^ (W[t - 2] >>> 10); W[t] = (W[t - 16] + s0 + W[t - 7] + s1) | 0; }
        var t1 = hh + (rotr(6, e) ^ rotr(11, e) ^ rotr(25, e)) + ((e & f) ^ (~e & g)) + K[t] + W[t];
        var t2 = (rotr(2, a) ^ rotr(13, a) ^ rotr(22, a)) + ((a & bb) ^ (a & c) ^ (bb & c));
        hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0;
      }
      h = [h[0] + a, h[1] + bb, h[2] + c, h[3] + d, h[4] + e, h[5] + f, h[6] + g, h[7] + hh].map(function (x) { return x | 0; });
    }
    var out = new Uint8Array(32);
    for (var k = 0; k < 8; k++) { out[k * 4] = h[k] >>> 24; out[k * 4 + 1] = (h[k] >>> 16) & 255; out[k * 4 + 2] = (h[k] >>> 8) & 255; out[k * 4 + 3] = h[k] & 255; }
    return out;
  }
  function hex(u) { return Array.prototype.map.call(u, function (x) { return (x < 16 ? '0' : '') + x.toString(16); }).join(''); }
  function hmac(khoa, chuoi) {
    var k = new TextEncoder().encode(khoa); if (k.length > 64) k = sha256(k);
    var kk = new Uint8Array(64); kk.set(k);
    var ip = new Uint8Array(64), op = new Uint8Array(64);
    for (var i = 0; i < 64; i++) { ip[i] = kk[i] ^ 0x36; op[i] = kk[i] ^ 0x5c; }
    var m = new TextEncoder().encode(chuoi), a = new Uint8Array(64 + m.length); a.set(ip); a.set(m, 64);
    var trong = sha256(a), b2 = new Uint8Array(96); b2.set(op); b2.set(trong, 64);
    return sha256(b2);
  }
  function b64url(u) { var s = ''; for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_'); }
  function b64urlChu(s) { return b64url(new TextEncoder().encode(s)); }
  function giaiB64url(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var bin = atob(s), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new TextDecoder().decode(u); }
  /* giống mô-đun crypto của Node ở những hàm bài học dùng: createHash, createHmac, randomBytes, randomInt, randomUUID */
  function goiByte(u) {
    return { length: u.length, bytes: u, toString: function (k) { return k === 'base64' ? btoa(String.fromCharCode.apply(null, u)) : (k === 'base64url' ? b64url(u) : hex(u)); }, equals: function (o) { return !!o && o.toString() === hex(u); } };
  }
  function boBam(thuat, khoa) {
    if (String(thuat).toLowerCase() !== 'sha256') throw new Error('Bản thử chỉ có thuật toán sha256');
    var phan = [], xong = false;
    var o = {
      update: function (x) { if (xong) throw new Error('Digest already called'); phan.push(x && x.bytes ? new TextDecoder().decode(x.bytes) : String(x)); return o; },
      digest: function (kieu) { xong = true; var chu = phan.join(''), u = khoa != null ? hmac(String(khoa && khoa.bytes ? new TextDecoder().decode(khoa.bytes) : khoa), chu) : sha256(chu); return kieu ? goiByte(u).toString(kieu) : goiByte(u); }
    };
    return o;
  }
  self.crypto2 = {
    sha256: function (s) { return hex(sha256(String(s))); }, hmac: function (k, s) { return hex(hmac(String(k), String(s))); },
    createHash: function (t) { return boBam(t, null); },
    createHmac: function (t, k) { if (k == null || k === '') throw new Error('Khoá HMAC không được để trống'); return boBam(t, k); },
    randomBytes: function (n) { var u = new Uint8Array(n); self.crypto.getRandomValues(u); return goiByte(u); },
    randomUUID: function () { return self.crypto.randomUUID(); },
    randomInt: function (a, b) {
      if (b === undefined) { b = a; a = 0; }
      var tam = b - a, gioi = Math.floor(4294967296 / tam) * tam, u = new Uint32Array(1);
      do { self.crypto.getRandomValues(u); } while (u[0] >= gioi);
      return a + (u[0] % tam);
    },
    timingSafeEqual: function (x, y) { var a = String(x && x.bytes ? hex(x.bytes) : x), b = String(y && y.bytes ? hex(y.bytes) : y); if (a.length !== b.length) throw new RangeError('Input buffers must have the same byte length'); var d = 0; for (var i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
  };
  self.jwt = {
    sign: function (tai, khoa, o) {
      if (!khoa) throw new Error('secretOrPrivateKey must have a value');
      var bay = Math.floor(Date.now() / 1000), t = JSON.parse(JSON.stringify(tai)); t.iat = bay;
      if (o && o.expiresIn) { var m = /^(\d+)([smhd]?)$/.exec(String(o.expiresIn)); var giay = m ? +m[1] * ({ s: 1, m: 60, h: 3600, d: 86400 }[m[2]] || 1) : 3600; t.exp = bay + giay; }
      var dau = b64urlChu(JSON.stringify({ alg: 'HS256', typ: 'JWT' })) + '.' + b64urlChu(JSON.stringify(t));
      return dau + '.' + b64url(hmac(String(khoa), dau));
    },
    verify: function (token, khoa) {
      var p = String(token || '').split('.');
      if (p.length !== 3) { var e1 = new Error('jwt malformed'); e1.name = 'JsonWebTokenError'; throw e1; }
      if (b64url(hmac(String(khoa), p[0] + '.' + p[1])) !== p[2]) { var e2 = new Error('invalid signature'); e2.name = 'JsonWebTokenError'; throw e2; }
      var t = JSON.parse(giaiB64url(p[1]));
      if (t.exp && Math.floor(Date.now() / 1000) >= t.exp) { var e3 = new Error('jwt expired'); e3.name = 'TokenExpiredError'; throw e3; }
      return t;
    },
    decode: function (token) { try { return JSON.parse(giaiB64url(String(token).split('.')[1])); } catch (e) { return null; } }
  };
  self.bcrypt = {
    hashSync: function (mk, vong) {
      vong = vong || 10; var muoi = b64url(crypto.getRandomValues(new Uint8Array(16))).slice(0, 22);
      var h = String(mk) + muoi; for (var i = 0; i < Math.pow(2, Math.min(vong, 12)) / 64; i++) h = hex(sha256(h + muoi));
      return '$2b$' + (vong < 10 ? '0' : '') + vong + '$' + muoi + b64url(sha256(h)).slice(0, 31);
    },
    compareSync: function (mk, bam) {
      var m = /^\$2b\$(\d\d)\$(.{22})(.{31})$/.exec(String(bam || '')); if (!m) return false;
      var vong = +m[1], muoi = m[2], h = String(mk) + muoi;
      for (var i = 0; i < Math.pow(2, Math.min(vong, 12)) / 64; i++) h = hex(sha256(h + muoi));
      return b64url(sha256(h)).slice(0, 31) === m[3];
    }
  };
  self.bcrypt.hash = function (mk, v) { return Promise.resolve(self.bcrypt.hashSync(mk, v)); };
  self.bcrypt.compare = function (mk, b) { return Promise.resolve(self.bcrypt.compareSync(mk, b)); };
  self.process = { env: {}, exit: function (c) { throw new Error('process.exit(' + (c || 0) + ') — chương trình dừng'); }, argv: ['node', 'bai.js'], version: 'v22.0.0', platform: 'linux' };
  var goiTest = function (ten, f) { return self.test(ten, f); };
  goiTest.test = goiTest; goiTest.it = goiTest; goiTest.describe = function (ten, f) { return self.describe(ten, f); };
  self.require = function (ten) {
    var bang = { express: self.express, helmet: self.helmet, cors: self.cors, 'express-rate-limit': self.rateLimit, jsonwebtoken: self.jwt, bcryptjs: self.bcrypt, bcrypt: self.bcrypt,
      'node:assert': self.assert, assert: self.assert, 'node:assert/strict': self.assert, 'assert/strict': self.assert, 'node:test': goiTest, test: goiTest, 'node:crypto': self.crypto2, crypto: self.crypto2,
      dotenv: { config: function () { return { parsed: {} }; } } };
    if (bang[ten]) return bang[ten];
    throw new Error("Cannot find module '" + ten + "' (bản thử chỉ có: " + Object.keys(bang).join(', ') + ')');
  };
  self.module = { exports: {} };

  /* gửi yêu cầu giả vào app Express */
  function guiYeuCau(yc) {
    return new Promise(function (ok) {
      var app = self.__app;
      if (!app) { ok({ khong_app: true }); return; }
      var url = String(yc.url || '/'), q = url.indexOf('?');
      var duong = q >= 0 ? url.slice(0, q) : url, query = {};
      if (q >= 0) url.slice(q + 1).split('&').forEach(function (cap) { if (!cap) return; var i = cap.indexOf('='); var k = decodeURIComponent(i >= 0 ? cap.slice(0, i) : cap), v = i >= 0 ? decodeURIComponent(cap.slice(i + 1).replace(/\+/g, ' ')) : ''; query[k] = v; });
      var tieuDe = {}; Object.keys(yc.headers || {}).forEach(function (k) { tieuDe[k.toLowerCase()] = String(yc.headers[k]); });
      if (yc.body !== undefined && !tieuDe['content-type']) tieuDe['content-type'] = 'application/json';
      var req = { method: String(yc.method || 'GET').toUpperCase(), url: url, originalUrl: url, path: duong, baseUrl: '', query: query, params: {}, body: yc.body === undefined ? undefined : JSON.parse(JSON.stringify(yc.body)),
        headers: tieuDe, ip: yc.ip || '203.0.113.10', get: function (h) { return tieuDe[String(h).toLowerCase()]; }, header: function (h) { return tieuDe[String(h).toLowerCase()]; } };
      if (req.body === undefined && (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH')) req.body = {};
      var kq = { trang_thai: 200, headers: {}, than: '', json: undefined };
      var xong = false;
      function ketThuc() { if (xong) return; xong = true; res.__daGui = true; ok(kq); }
      var res = { __daGui: false, locals: {}, statusCode: 200,
        status: function (c) { kq.trang_thai = +c; res.statusCode = +c; return res; },
        set: function (k, v) { if (typeof k === 'object') { for (var x in k) kq.headers[x.toLowerCase()] = String(k[x]); } else kq.headers[String(k).toLowerCase()] = String(v); return res; },
        json: function (o) { kq.json = o === undefined ? null : JSON.parse(JSON.stringify(o)); kq.than = JSON.stringify(o); kq.headers['content-type'] = 'application/json; charset=utf-8'; ketThuc(); return res; },
        send: function (x) { if (x !== null && typeof x === 'object') return res.json(x); kq.than = x == null ? '' : String(x); if (!kq.headers['content-type']) kq.headers['content-type'] = 'text/html; charset=utf-8'; ketThuc(); return res; },
        sendStatus: function (c) { kq.trang_thai = +c; kq.than = String(c); ketThuc(); return res; },
        end: function (x) { if (x != null) kq.than = String(x); ketThuc(); return res; },
        cookie: function (k, v) { kq.headers['set-cookie'] = k + '=' + v; return res; },
        redirect: function (a, b) { kq.trang_thai = typeof a === 'number' ? a : 302; kq.headers.location = String(typeof a === 'number' ? b : a); ketThuc(); return res; } };
      res.setHeader = res.set; res.header = res.set;
      Object.defineProperty(res, 'headersSent', { get: function () { return res.__daGui; } });
      self.__asyncLoi = false;
      try {
        chayLop(app.__lop, req, res, function (loi) {
          if (res.__daGui) return;
          if (loi) { console.error((loi && loi.stack ? String(loi.stack).split('\n')[0] : String(loi))); kq.trang_thai = loi.status || loi.statusCode || 500; kq.than = 'Internal Server Error'; kq.headers['content-type'] = 'text/html; charset=utf-8'; ketThuc(); return; }
          kq.trang_thai = 404; kq.than = 'Cannot ' + req.method + ' ' + duong; kq.headers['content-type'] = 'text/html; charset=utf-8'; ketThuc();
        });
      } catch (e) { console.error(String(e)); kq.trang_thai = 500; kq.than = 'Internal Server Error'; ketThuc(); }
      goc.setTimeout(function () { if (!xong) { xong = true; kq = { khong_tra_loi: true, async_loi: !!self.__asyncLoi }; ok(kq); } }, 1500);
    });
  }

  function baoLoi(e) {
    /* tìm khung ngăn xếp đầu tiên nằm trong mã của người học (bỏ qua các dòng của phần chạy sẵn) */
    var dong = null, st = e && e.stack ? String(e.stack) : '', re = /blob:[^\s)]*?:(\d+):(\d+)\)?\s*$/gm, m;
    st.split('\n').some(function (l) {
      var x = /:(\d+):(\d+)\)?\s*$/.exec(l);
      if (!x || l.indexOf('blob:') < 0) return false;
      var d = +x[1] - self.__DONG_DAU;
      if (d >= 1 && d <= self.__SO_DONG) { dong = d; return true; }
      return false;
    });
    gui({ t: 'loi', ten: e && e.name || 'Error', chu: e && e.message != null ? String(e.message) : String(e), dong: dong });
  }
  self.__baoLoi = baoLoi;
  self.addEventListener('unhandledrejection', function (ev) { ev.preventDefault(); if (self.__app && self.__asyncLoi) return; baoLoi(ev.reason); });

  self.__batDau = function (luat) {
    (async function () {
      var xuat = null, coLoi = false;
      try { xuat = await self.__chay(); } catch (e) { coLoi = true; baoLoi(e); }
      var bd = Date.now();
      while (cho > 0 && Date.now() - bd < 6000) await new Promise(function (r) { goc.setTimeout(r, 20); });
      await new Promise(function (r) { goc.setTimeout(r, 30); });
      var testKq = [];
      for (var i = 0; i < dsTest.length; i++) {
        var tt = dsTest[i];
        try { await tt.f(); testKq.push({ ten: tt.ten, dat: true }); gui({ t: 'log', m: 'ok', chu: '✔ ' + tt.ten }); }
        catch (e) { testKq.push({ ten: tt.ten, dat: false, loi: e && e.message }); gui({ t: 'log', m: 'error', chu: '✖ ' + tt.ten + '\n    ' + (e && e.message) }); }
      }
      if (dsTest.length) gui({ t: 'log', m: 'phu', chu: '# test ' + dsTest.length + ' · đạt ' + testKq.filter(function (x) { return x.dat; }).length + ' · trượt ' + testKq.filter(function (x) { return !x.dat; }).length });
      var goiKq = [];
      for (var j = 0; j < (luat || []).length; j++) {
        var L = luat[j];
        if (L.goi || L.nem) {
          var ten = L.goi || L.nem, f = xuat && xuat[ten];
          if (typeof f !== 'function') { goiKq.push({ dat: false, thuc: 'chưa có hàm ' + ten }); continue; }
          try {
            var r = f.apply(null, JSON.parse(JSON.stringify(L.vao || [])));
            if (r && typeof r.then === 'function') r = await r;
            if (L.nem) goiKq.push({ dat: false, thuc: 'không báo lỗi, trả về ' + inGT(r, 0, true) });
            else goiKq.push({ dat: giong(r, L.ra), thuc: inGT(r, 0, true) });
          } catch (e) {
            if (L.nem) goiKq.push({ dat: true, thuc: 'báo lỗi: ' + (e && e.message) });
            else goiKq.push({ dat: false, thuc: 'báo lỗi: ' + (e && e.message) });
          }
        } else goiKq.push(null);
      }
      gui({ t: 'xong', coLoi: coLoi, test: testKq, goi: goiKq, coApp: !!self.__app });
    })();
  };
  self.onmessage = function (ev) {
    var d = ev.data || {};
    if (d.t === 'yeu-cau') {
      guiYeuCau(d.yc).then(function (kq) { gui({ t: 'phan-hoi', so: d.so, kq: kq }); }, function (e) { gui({ t: 'phan-hoi', so: d.so, kq: { loi: String(e) } }); });
    }
  };
}

/* dựng mã nguồn của luồng phụ: phần chạy sẵn + mã người học (đếm dòng để báo đúng số dòng lỗi) */
var NGUON_LUONG = null;
function nguonLuong() {
  if (!NGUON_LUONG) {
    var than = LUONG_PHU.toString().replace('__TAO_MAY_CHU_GIA__', TAO_MAY_CHU_GIA.toString());
    NGUON_LUONG = '(' + than + ')();\n';
  }
  return NGUON_LUONG;
}
function taoLuong(ma, tenXuat, luat, cungCap) {
  var dau = nguonLuong() + (cungCap || '') + '\n';
  var soDongDau = dau.split('\n').length + 1; /* +1: dòng mở hàm bên dưới */
  var xuat = (tenXuat || []).filter(function (x) { return /^[A-Za-z_$][\w$]*$/.test(x); }).map(function (x) { return JSON.stringify(x) + ': typeof ' + x + ' !== "undefined" ? ' + x + ' : undefined'; }).join(', ');
  /* dau kết thúc bằng xuống dòng: dòng tiếp theo là __DONG_DAU, rồi dòng mở hàm, rồi dòng 1 của người học.
     Vậy dòng k của người học = dòng (soDongDau + k) trong tệp. */
  var nguon = dau + 'self.__DONG_DAU = ' + soDongDau + '; self.__SO_DONG = ' + String(ma).split('\n').length + ';\nself.__chay = async function () {\n' + ma + '\n;return {' + xuat + '};\n};\nself.__batDau(' + JSON.stringify(luat || []) + ');\n';
  var url = URL.createObjectURL(new Blob([nguon], { type: 'text/javascript' }));
  var w = new Worker(url);
  w.__url = url;
  w.__dongDau = soDongDau;
  return w;
}
