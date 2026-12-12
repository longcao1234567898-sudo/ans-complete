(function () {
"use strict";

/* ===== dữ liệu đề cương (nhúng sẵn trong trang) ===== */
var DC = JSON.parse(document.getElementById('de-cuong').textContent);
var SO_NGAY = DC.ngay.length;
var NGAY = {}; DC.ngay.forEach(function (d) { NGAY[d.n] = d; });
var PHAN = {}; DC.phan.forEach(function (p) { PHAN[p.so] = p; });
function phanCua(n) { return PHAN[NGAY[n].p]; }
function hai(n) { return (n < 10 ? '0' : '') + n; }
/* video nào đã dựng xong thì lúc ghép trang mới ghi vào DC.video; chưa có thì hiện chỗ chờ, không hiện lỗi */
function coVideo(so) { return Array.isArray(DC.video) && DC.video.indexOf(so) >= 0; }
/* phần có giọng đọc dựng sẵn (đọc lời thoại khi không có Claude, kể cả mở từ máy không mạng) */
function coDoc(so) { return Array.isArray(DC.doc) && DC.doc.indexOf(so) >= 0; }

/* ===== tiện ích DOM ===== */
function $(s, g) { return (g || document).querySelector(s); }
function $$(s, g) { return Array.prototype.slice.call((g || document).querySelectorAll(s)); }
/* tao('div', {class:'x', text:'chữ', attrs:{...}, on:{click:fn}}, [con...]) — chữ luôn đi qua textContent */
function tao(tag, o, con) {
  var e = document.createElement(tag);
  o = o || {};
  if (o['class']) e.className = o['class'];
  if (o.text != null) e.textContent = o.text;
  if (o.id) e.id = o.id;
  if (o.html != null) e.innerHTML = o.html; /* CHỈ dùng cho mẫu tĩnh viết sẵn trong mã này, không bao giờ cho dữ liệu nạp từ tệp */
  if (o.attrs) Object.keys(o.attrs).forEach(function (k) { if (o.attrs[k] != null && o.attrs[k] !== false) e.setAttribute(k, o.attrs[k] === true ? '' : o.attrs[k]); });
  if (o.on) Object.keys(o.on).forEach(function (k) { e.addEventListener(k, o.on[k]); });
  if (o.style) e.setAttribute('style', o.style);
  (con || []).forEach(function (c) { if (c != null) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
  return e;
}
function xoaCon(e) { while (e.firstChild) e.removeChild(e.firstChild); return e; }

var henBao = null;
function bao(chu) {
  var b = $('#bao'); if (!b) return;
  b.textContent = chu; b.classList.add('hien');
  clearTimeout(henBao); henBao = setTimeout(function () { b.classList.remove('hien'); }, 3200);
}

/* ===== ngày giờ: luôn theo giờ máy của người học ===== */
function homNay() { var d = new Date(); return d.getFullYear() + '-' + hai(d.getMonth() + 1) + '-' + hai(d.getDate()); }
function tachNgay(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
function ngayDep(s) { var d = tachNgay(s); return d ? hai(d.getDate()) + '/' + hai(d.getMonth() + 1) + '/' + d.getFullYear() : ''; }
function chuoiNgay(d) { return d.getFullYear() + '-' + hai(d.getMonth() + 1) + '-' + hai(d.getDate()); }
function congNgay(s, k) { var d = tachNgay(s); if (!d) return ''; d.setDate(d.getDate() + k); return chuoiNgay(d); }
function soNgayGiua(a, b) { var x = tachNgay(a), y = tachNgay(b); if (!x || !y) return 0; return Math.round((y - x) / 86400000); }

/* ===== bỏ dấu tiếng Việt để tìm kiếm ===== */
function boDau(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase(); }

/* ===== chữ có đánh dấu nhỏ: **đậm** *nghiêng* `mã` [chữ](https://…) [[12]] ==dạ quang== =====
   Dữ liệu bài học nạp từ tệp, nên KHÔNG bao giờ đi qua innerHTML: mọi mẩu chữ dựng bằng textContent. */
var RE_CHU = /\*\*([\s\S]+?)\*\*|`([^`]+)`|\[\[(\d{1,2})\]\]|\[([^\]]+)\]\(((?:https:\/\/|#)[^)\s]+)\)|==([^=]+)==|\*([^*\s][^*]*?)\*/g;
function chuNho(s, cha) {
  s = String(s == null ? '' : s);
  var i = 0, m; RE_CHU.lastIndex = 0;
  var re = new RegExp(RE_CHU.source, 'g');
  while ((m = re.exec(s))) {
    if (m.index > i) themChu(cha, s.slice(i, m.index));
    if (m[1] != null) { var b = tao('strong'); chuNho(m[1], b); cha.appendChild(b); }
    else if (m[2] != null) cha.appendChild(tao('code', { text: m[2] }));
    else if (m[3] != null) { var n = +m[3]; cha.appendChild(tao('a', { text: 'Ngày ' + n, attrs: { href: '#ngay-' + n } })); }
    else if (m[4] != null) {
      var url = m[5], a = tao('a', { text: m[4], attrs: { href: url } });
      if (url.indexOf('https://') === 0) a.setAttribute('rel', 'noopener noreferrer');
      cha.appendChild(a);
    }
    else if (m[6] != null) { var q = tao('span', { 'class': 'dq' }); chuNho(m[6], q); cha.appendChild(q); }
    else if (m[7] != null) { var em = tao('em'); chuNho(m[7], em); cha.appendChild(em); }
    i = re.lastIndex;
  }
  if (i < s.length) themChu(cha, s.slice(i));
  return cha;
}
function themChu(cha, t) {
  var phan = t.split('\n');
  phan.forEach(function (x, k) { if (k) cha.appendChild(tao('br')); if (x) cha.appendChild(document.createTextNode(x)); });
}
function doanChu(s, tag, cls) { return chuNho(s, tao(tag || 'p', cls ? { 'class': cls } : null)); }

/* ===== tô màu mã (chỉ tạo span + textContent) ===== */
var TU_KHOA = {
  js: 'const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|new|class|extends|import|from|export|default|async|await|try|catch|finally|throw|typeof|instanceof|in|of|null|undefined|true|false|this|delete|void|yield|static|get|set',
  ts: 'const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|new|class|extends|import|from|export|default|async|await|try|catch|finally|throw|typeof|instanceof|in|of|null|undefined|true|false|this|interface|type|enum|implements|readonly|public|private|protected|as|keyof|string|number|boolean|void|any|unknown|never',
  sql: 'SELECT|FROM|WHERE|AND|OR|NOT|NULL|IS|IN|LIKE|ORDER|BY|ASC|DESC|LIMIT|OFFSET|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|PRIMARY|KEY|FOREIGN|REFERENCES|INT|INTEGER|VARCHAR|TEXT|DATETIME|DATE|DEFAULT|AUTO_INCREMENT|AUTOINCREMENT|UNIQUE|INDEX|JOIN|INNER|LEFT|RIGHT|ON|AS|GROUP|HAVING|COUNT|SUM|AVG|MIN|MAX|DISTINCT|ALTER|ADD|COLUMN|DROP|BEGIN|COMMIT|ROLLBACK|TRANSACTION|CHECK|CONSTRAINT|IF|EXISTS|BOOLEAN|CHAR|TINYINT|BIGINT|TIMESTAMP|CURRENT_TIMESTAMP|ENGINE|CHARSET|USE|DATABASE|GRANT|REVOKE|ALL|PRIVILEGES|TO|IDENTIFIED',
  sh: 'cd|ls|pwd|mkdir|touch|echo|cat|rm|mv|cp|git|npm|npx|node|sudo|systemctl|nginx|certbot|ufw|curl|ssh|scp|chmod|chown|apt|mysql|mysqldump|tar|grep|tail|head|less|exit'
};
function luatTo(ngon) {
  var L = [];
  if (ngon === 'html' || ngon === 'xml' || ngon === 'svg') {
    L.push(['cm', /<!--[\s\S]*?-->/], ['ch', /"[^"]*"|'[^']*'/], ['th', /<\/?[a-zA-Z][\w-]*|\/?>/], ['tt', /[a-zA-Z_:][\w:.-]*(?==)/]);
  } else if (ngon === 'css') {
    L.push(['cm', /\/\*[\s\S]*?\*\//], ['ch', /"[^"]*"|'[^']*'/], ['kw', /@[a-z-]+/], ['tt', /[a-z-]+(?=\s*:[^:{;]*;|\s*:[^{]*$)/m], ['so', /#[0-9a-fA-F]{3,8}\b|-?\b\d+(?:\.\d+)?(?:px|rem|em|%|vh|vw|fr|s|ms|deg)?\b/], ['th', /[.#][a-zA-Z][\w-]*/]);
  } else if (ngon === 'sql') {
    L.push(['cm', /--[^\n]*/], ['ch', /'(?:[^'\\]|\\.)*'/], ['so', /\b\d+(?:\.\d+)?\b/], ['kw', new RegExp('\\b(?:' + TU_KHOA.sql + ')\\b', 'i')]);
  } else if (ngon === 'sh') {
    L.push(['cm', /(?:^|\s)#[^\n]*/], ['ch', /"[^"]*"|'[^']*'/], ['th', /^\$ |^> /m], ['kw', new RegExp('\\b(?:' + TU_KHOA.sh + ')\\b')]);
  } else if (ngon === 'json') {
    L.push(['tt', /"[^"\n]*"(?=\s*:)/], ['ch', /"[^"\n]*"/], ['so', /-?\b\d+(?:\.\d+)?\b|\btrue\b|\bfalse\b|\bnull\b/]);
  } else if (ngon === 'js' || ngon === 'jsx' || ngon === 'ts' || ngon === 'tsx') {
    var kw = (ngon === 'ts' || ngon === 'tsx') ? TU_KHOA.ts : TU_KHOA.js;
    L.push(['cm', /\/\/[^\n]*|\/\*[\s\S]*?\*\//], ['ch', /`(?:[^`\\]|\\.)*`|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/]);
    if (ngon === 'jsx' || ngon === 'tsx') L.push(['th', /<\/?[A-Za-z][\w.]*|\/?>(?!=)/]);
    L.push(['so', /\b\d+(?:\.\d+)?\b/], ['kw', new RegExp('\\b(?:' + kw + ')\\b')], ['ham', /\b[A-Za-z_$][\w$]*(?=\()/]);
  }
  return L;
}
function toMau(code, ngon) {
  var frag = document.createDocumentFragment();
  var L = luatTo(ngon);
  if (!L.length) { frag.appendChild(document.createTextNode(code)); return frag; }
  var re = new RegExp(L.map(function (x) { return '(' + x[1].source + ')'; }).join('|'), 'g' + (ngon === 'sql' ? 'i' : '') + 'm');
  var i = 0, m;
  while ((m = re.exec(code))) {
    if (!m[0]) { re.lastIndex++; continue; }
    if (m.index > i) frag.appendChild(document.createTextNode(code.slice(i, m.index)));
    var k = 1; while (k <= L.length && m[k] == null) k++;
    frag.appendChild(tao('span', { 'class': 't-' + L[k - 1][0], text: m[0] }));
    i = re.lastIndex;
  }
  if (i < code.length) frag.appendChild(document.createTextNode(code.slice(i)));
  return frag;
}
function khoiMa(code, ngon, ten) {
  var w = tao('div', { 'class': 'ma' });
  if (ten) w.appendChild(tao('div', { 'class': 'ma-ten' }, [tao('span', { text: ten })]));
  var pre = tao('pre', { attrs: { tabindex: '0' } }), c = tao('code');
  c.appendChild(toMau(String(code || ''), ngon));
  pre.appendChild(c); w.appendChild(pre);
  return w;
}

/* ===== lưu trên trình duyệt (có thể bị chặn: luôn bọc try/catch) ===== */
function docLS(k) { try { var s = localStorage.getItem(k); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
function ghiLS(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
function xoaLS(k) { try { localStorage.removeItem(k); } catch (e) { } }

/* ===== nạp tệp bài học (mỗi phần một tệp, nhớ lời hứa để không tải hai lần) ===== */
var TAI = {};
function taiPhan(p) {
  /* bản tải về máy (mở bằng file://): bài đã nhúng sẵn trong trang, vì fetch tệp cục bộ bị trình duyệt chặn */
  if (!TAI[p] && window.__BAI_SAN && window.__BAI_SAN[p]) TAI[p] = Promise.resolve(window.__BAI_SAN[p]);
  if (!TAI[p]) TAI[p] = fetch('bai/phan-' + hai(p) + '.json').then(function (r) {
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }).catch(function (e) { delete TAI[p]; throw e; });
  return TAI[p];
}
function taiNgay(n) {
  return taiPhan(NGAY[n].p).then(function (ph) {
    var d = (ph.ngay || []).filter(function (x) { return x.n === n; })[0];
    if (!d) throw new Error('thiếu ngày ' + n);
    return d;
  });
}
