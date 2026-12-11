
/* ===== bài thực hành có chấm: khung chung, nạp thư viện, bộ chấm ===== */

/* nạp thư viện nằm cạnh trang (chỉ khi cần, một lần) */
var THU_VIEN = { babel: 'thu-vien/babel.js', react: 'thu-vien/react.js', 'react-dom': 'thu-vien/react-dom.js', sql: 'thu-vien/sql.js' };
var DA_NAP = {};
function napThuVien(ten) {
  if (!DA_NAP[ten]) DA_NAP[ten] = new Promise(function (ok, hong) {
    var s = document.createElement('script');
    s.src = THU_VIEN[ten];
    s.onload = function () { ok(); };
    s.onerror = function () { delete DA_NAP[ten]; hong(new Error('Không tải được ' + THU_VIEN[ten])); };
    document.head.appendChild(s);
  });
  return DA_NAP[ten];
}
var BABEL_SAN = null;
function sanBabel() {
  if (!BABEL_SAN) BABEL_SAN = napThuVien('babel').then(function () {
    /* chèn một câu kiểm vào đầu mỗi vòng lặp: vòng lặp không có điểm dừng sẽ bị ngắt thay vì làm treo trang */
    window.Babel.registerPlugin('chan-vong-lap', function (api) {
      var t = api.types;
      function chen(path) {
        var gac = api.template.statement.ast('if (__vl()) throw new RangeError("Vòng lặp chạy quá lâu nên đã bị ngắt: có thể vòng lặp không có điểm dừng.");');
        var than = path.get('body');
        if (than.isBlockStatement()) than.unshiftContainer('body', gac);
        else than.replaceWith(t.blockStatement([gac, than.node]));
      }
      return { visitor: { WhileStatement: chen, ForStatement: chen, DoWhileStatement: chen, ForInStatement: chen, ForOfStatement: chen } };
    });
  }, function (e) { BABEL_SAN = null; throw e; });
  return BABEL_SAN;
}
/* import trên một dòng → require (dự án viết máy chủ bằng import, như Node thật); giữ nguyên số dòng */
function doiImport(dong) {
  var m = /^(\s*)import\s+type\s/.exec(dong);
  if (m) return dong.replace(/[^\n]/g, ' ');
  m = /^(\s*)import\s+(['"][^'"]+['"])\s*;?\s*$/.exec(dong);
  if (m) return m[1] + 'require(' + m[2] + ');';
  m = /^(\s*)import\s+([\s\S]+?)\s+from\s+(['"][^'"]+['"])\s*;?\s*$/.exec(dong);
  if (!m) return dong;
  var vao = m[2].trim(), mod = m[3], ds = [], ten = null, phan = vao;
  var ns = /^\*\s+as\s+([\w$]+)$/.exec(vao);
  if (ns) return m[1] + 'const ' + ns[1] + ' = require(' + mod + ');';
  var mac = /^([\w$]+)\s*(?:,\s*([\s\S]+))?$/.exec(vao);
  if (mac && vao.charAt(0) !== '{') { ten = mac[1]; phan = mac[2] || ''; }
  if (ten) ds.push(ten + ' = require(' + mod + ')');
  phan = phan.trim();
  if (phan.charAt(0) === '{') ds.push(phan.replace(/\s+as\s+/g, ': ') + ' = require(' + mod + ')');
  else if (/^\*\s+as\s+/.test(phan)) ds.push(phan.replace(/^\*\s+as\s+/, '') + ' = require(' + mod + ')');
  return ds.length ? m[1] + 'const ' + ds.join(', ') + ';' : dong;
}
/* bỏ import/export để chạy được như một tệp kịch bản thường (laNode: import đổi thành require) */
function boModule(ma, laNode) {
  return String(ma)
    .replace(/^\s*import\s+[^;\n]*?from\s+['"][^'"]+['"];?[ \t]*$/gm, function (x) { return laNode ? doiImport(x) : x.replace(/[^\n]/g, ' '); })
    .replace(/^\s*import\s+['"][^'"]+['"];?[ \t]*$/gm, function (x) { return laNode ? doiImport(x) : x.replace(/[^\n]/g, ' '); })
    .replace(/^(\s*)export\s+default\s+(?=(async\s+)?function|class)/gm, '$1')
    .replace(/^(\s*)export\s+default\s+/gm, '$1var __macDinh = ')
    .replace(/^(\s*)export\s+(?=(async\s+)?function|const|let|var|class|interface|type|enum)/gm, '$1');
}
function bienDich(ma, kieu) {
  /* kieu: 'ts' | 'react' | 'dom'  → trả về mã JS thường, giữ nguyên số dòng */
  return sanBabel().then(function () {
    var presets = [], plugins = [];
    if (kieu === 'ts' || kieu === 'react') presets.push(['typescript', { allExtensions: true, isTSX: kieu === 'react', onlyRemoveTypeImports: true }]);
    if (kieu === 'react') presets.push(['react', { runtime: 'classic' }]);
    if (kieu !== 'ts') plugins.push('chan-vong-lap');
    return window.Babel.transform(boModule(ma, kieu === 'ts'), { presets: presets, plugins: plugins, filename: kieu === 'react' ? 'App.tsx' : 'bai.ts', sourceType: 'script', retainLines: true, compact: false, comments: true }).code;
  });
}

/* vòng lặp dài trên luồng chính: đồng hồ đặt lại mỗi khi trình duyệt được thở; vòng lặp chiếm luồng quá 1,5 giây thì ngắt */
var VL_DEM = 0, VL_MOC = 0, VL_NHIP = 0;
function __vl() {
  if (++VL_DEM % 2000) return false;
  var bay = performance.now();
  if (!VL_MOC) { VL_MOC = bay; return false; }
  return bay - VL_MOC > 1500;
}
function batNhipVl() { if (!VL_NHIP) VL_NHIP = setInterval(function () { VL_MOC = 0; }, 150); }

/* giải nghĩa lỗi thường gặp */
var GIAI_LOI = [
  [/is not defined/, 'Tên này chưa được khai báo. Kiểm tra chính tả (chữ hoa, chữ thường) hoặc xem đã khai báo bằng let/const/function chưa.'],
  [/is not a function/, 'Bạn đang gọi một thứ không phải hàm: sai tên hàm, hoặc giá trị đó đang là undefined.'],
  [/Cannot read propert(y|ies) of (undefined|null)/, 'Bạn đọc thuộc tính của một giá trị undefined hoặc null: biến đó chưa có giá trị như bạn nghĩ. Thử console.log biến đó ra xem.'],
  [/Cannot set propert(y|ies) of (undefined|null)/, 'Bạn gán thuộc tính cho một giá trị undefined hoặc null: thường là querySelector không tìm thấy phần tử.'],
  [/Assignment to constant variable/, 'Biến khai báo bằng const thì không gán lại được. Dùng let nếu giá trị cần đổi.'],
  [/has already been declared/, 'Một tên được khai báo hai lần. Đổi tên một trong hai, hoặc bỏ chữ let/const ở lần thứ hai.'],
  [/Unexpected end of input/, 'Mã kết thúc giữa chừng: thường do thiếu dấu đóng } hoặc ) ở đâu đó.'],
  [/Invalid or unexpected token/, 'Có ký tự lạ: hay gặp nhất là nháy cong “ ” thay cho nháy thẳng " hoặc quên đóng nháy.'],
  [/Unexpected token|Unexpected identifier|missing \) after/, 'Lỗi cú pháp: thiếu hoặc thừa dấu ngoặc, dấu phẩy, dấu chấm phẩy ở gần dòng được chỉ.'],
  [/await is only valid/, 'Chỉ dùng được await bên trong hàm có chữ async.'],
  [/Maximum call stack/, 'Hàm gọi lại chính nó mãi không dừng (đệ quy thiếu điểm dừng).'],
  [/Vòng lặp chạy quá lâu/, 'Kiểm tra điều kiện dừng của vòng lặp: biến đếm có tăng không, điều kiện có lúc nào sai không.'],
  [/Failed to fetch/, 'Không gọi được tới địa chỉ đó. Trong bản thử chỉ có máy chủ giả ở đường dẫn /api/....']
];
function giaiNghia(chu) { for (var i = 0; i < GIAI_LOI.length; i++) if (GIAI_LOI[i][0].test(chu)) return GIAI_LOI[i][1]; return ''; }

function boChuThich(ma) {
  return String(ma || '').replace(/("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\/\/[^\n]*|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, function (m, chuoi) { return chuoi || ''; });
}
function boChuThichSql(ma) { return String(ma || '').replace(/('(?:''|[^'])*')|--[^\n]*|#[^\n]*|\/\*[\s\S]*?\*\//g, function (m, s) { return s || ''; }); }
function thuGon(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
function gtNgan(v) { var s; try { s = JSON.stringify(v); } catch (e) { s = String(v); } if (s === undefined) s = 'undefined'; return s.length > 90 ? s.slice(0, 87) + '…' : s; }
function giongSau(a, b) {
  if (a === b) return true;
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) < 1e-9 || (isNaN(a) && isNaN(b));
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    var ka = Object.keys(a), kb = Object.keys(b);
    if (ka.length !== kb.length) return false;
    return ka.every(function (k) { return Object.prototype.hasOwnProperty.call(b, k) && giongSau(a[k], b[k]); });
  }
  return false;
}
/* mong đợi là "tập con": mọi khoá trong mau phải có trong thuc với giá trị giống; "*" = có là được */
function khopMot(thuc, mau) {
  if (mau === '*') return thuc !== undefined;
  if (mau && typeof mau === 'object' && !Array.isArray(mau)) {
    if (!thuc || typeof thuc !== 'object') return false;
    return Object.keys(mau).every(function (k) { return khopMot(thuc[k], mau[k]); });
  }
  return giongSau(thuc, mau);
}

/* mô tả một luật bằng tiếng Việt */
function moTaLuat(L, loai) {
  if (L.ten) return L.ten;
  if (L.log != null) return 'In ra dòng “' + L.log + '”';
  if (L.log_co != null) return 'Có dòng in ra chứa “' + L.log_co + '”';
  if (L.log_so != null) return 'In ra đúng ' + L.log_so + ' dòng';
  if (L.goi) return L.goi + '(' + (L.vao || []).map(gtNgan).join(', ') + ') trả về ' + gtNgan(L.ra);
  if (L.nem) return L.nem + '(' + (L.vao || []).map(gtNgan).join(', ') + ') phải báo lỗi (throw)';
  if (L.ma_co != null) return 'Mã có dùng ' + L.ma_co;
  if (L.ma_co_i != null) return 'Mã có ' + L.ma_co_i + ' (viết hoa hay thường đều được)';
  if (L.ma_khong != null) return 'Mã không dùng ' + L.ma_khong;
  if (L.khong_loi) return 'Chạy không báo lỗi';
  if (L.test_dat != null) return 'Có ít nhất ' + L.test_dat + ' test và tất cả đều đạt';
  if (L.test_bat) return 'Bộ test của bạn phát hiện được một bản ' + L.test_bat + ' viết sai';
  if (L.co) return 'Có ' + (L.it_nhat > 1 ? 'ít nhất ' + L.it_nhat + ' phần tử ' : 'phần tử ') + L.co;
  if (L.khong_co) return 'Không có phần tử ' + L.khong_co;
  if (L.chu) return L.chu + ' có chữ “' + L.co_chu + '”';
  if (L.thuoc_tinh) return L.thuoc_tinh + ' có thuộc tính ' + L.ten_tt + (L.la != null && L.la !== true ? '="' + L.la + '"' : '');
  if (L.kieu) return L.kieu + ' có ' + L.prop + ': ' + (Array.isArray(L.la) ? L.la.join(' hoặc ') : L.la);
  if (L.media) return 'Trong một khối @media có ' + L.media + ' { ' + L.prop + ': ' + L.la + ' }';
  if (L.ra && loai === 'sql' && !L.sau) return 'Kết quả câu truy vấn đúng (' + L.ra.length + ' dòng)';
  if (L.sau) return 'Sau khi chạy, ' + thuGon(L.sau) + ' cho kết quả đúng';
  if (L.cot) return 'Kết quả có các cột: ' + L.cot.join(', ');
  if (L.yeu_cau) {
    var y = L.yeu_cau, s = (y.method || 'GET') + ' ' + y.url;
    if (L.trang_thai) s += ' → mã ' + L.trang_thai;
    if (L.json_co) s += ', trả JSON có ' + gtNgan(L.json_co);
    if (L.co_chu_tra) s += ', có chữ “' + L.co_chu_tra + '”';
    if (L.khong_co_chu) s += ', không lộ “' + L.khong_co_chu + '”';
    if (L.tieu_de) s += ', có tiêu đề ' + Object.keys(L.tieu_de).join(', ');
    return s;
  }
  if (L.thu_muc) return 'Có thư mục ' + L.thu_muc;
  if (L.xa_khop) return 'Đã đẩy lên: ' + L.xa_khop + ' trùng với nhánh của bạn';
  if (L.tep) return 'Có tệp ' + L.tep + (L.co_chu ? ' chứa “' + L.co_chu + '”' : '') + (L.khong_co_chu ? ' và không còn “' + L.khong_co_chu + '”' : '');
  if (L.khong_tep) return 'Không còn tệp ' + L.khong_tep;
  if (L.cwd) return 'Đang đứng ở thư mục ' + L.cwd;
  if (L.git_commit != null) return 'Kho git có ít nhất ' + L.git_commit + ' commit';
  if (L.git_nhanh) return 'Có nhánh ' + L.git_nhanh;
  if (L.git_sach) return 'git status sạch (mọi thay đổi đã được commit)';
  if (L.git_bo_qua) return 'Git bỏ qua ' + L.git_bo_qua + ' (không theo dõi tệp này)';
  if (L.lenh_da_go) return 'Đã gõ lệnh ' + L.lenh_da_go;
  return 'Điều kiện';
}
function laThaoTac(L) { return L.bam || L.nhap || L.gui || L.doi != null || L.chon_gt; }
function moTaThaoTac(L) {
  if (L.bam) return 'Bấm ' + L.bam;
  if (L.nhap) return 'Gõ “' + L.gia_tri + '” vào ' + L.nhap;
  if (L.chon_gt) return 'Chọn “' + L.gia_tri + '” ở ' + L.chon_gt;
  if (L.gui) return 'Gửi biểu mẫu ' + L.gui;
  return 'Chờ ' + L.doi + ' mili giây';
}

/* ===== vẽ HTML của người học vào khung xem (shadow DOM), đã gỡ mã chạy ===== */
var NEN_KHUNG = ':host{all:initial;display:block;font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#111;background:#fff}';
/* :root trong CSS của người học chỉ khớp gốc của trang lớn; trong khung, gốc là :host */
function doiGoc(css) { return String(css || '').replace(/:root\b/g, ':host'); }
function lamSachHtml(chuoi) {
  var doc = new DOMParser().parseFromString(String(chuoi || ''), 'text/html');
  doc.querySelectorAll('script,iframe,object,embed,base,meta[http-equiv],link').forEach(function (x) { x.remove(); });
  doc.querySelectorAll('*').forEach(function (el) {
    Array.prototype.slice.call(el.attributes).forEach(function (a) {
      var t = a.name.toLowerCase();
      if (t.indexOf('on') === 0) el.removeAttribute(a.name);
      else if ((t === 'href' || t === 'src' || t === 'action' || t === 'formaction' || t === 'xlink:href') && /^\s*(javascript|data:text\/html)/i.test(a.value)) el.removeAttribute(a.name);
    });
  });
  return doc;
}
function veVaoKhung(khung, htmlChuoi, cssChuoi) {
  var goc = khung.shadowRoot || khung.attachShadow({ mode: 'open' });
  while (goc.firstChild) goc.removeChild(goc.firstChild);
  var doc = lamSachHtml(htmlChuoi);
  var nen = document.createElement('style'); nen.textContent = NEN_KHUNG; goc.appendChild(nen);
  /* style trong head và body của người học giữ nguyên thứ tự */
  function themStyle(chu) { var c = document.createElement('style'); c.textContent = doiGoc(chu); goc.appendChild(c); }
  doc.head.querySelectorAll('style').forEach(function (s) { themStyle(s.textContent); });
  if (cssChuoi) themStyle(cssChuoi);
  /* phần tử html và body thật: bộ chọn html, body, html[lang] trong bài của người học có tác dụng như trên trang thật */
  var vo = document.createElement('html');
  Array.prototype.slice.call(doc.documentElement.attributes).forEach(function (a) { vo.setAttribute(a.name, a.value); });
  var than = document.createElement('body');
  Array.prototype.slice.call(doc.body.attributes).forEach(function (a) { than.setAttribute(a.name, a.value); });
  than.classList.add('__than');
  Array.prototype.slice.call(doc.body.childNodes).forEach(function (x) { than.appendChild(document.importNode(x, true)); });
  than.querySelectorAll('style').forEach(function (s) { s.textContent = doiGoc(s.textContent); });
  vo.appendChild(than);
  goc.appendChild(vo);
  if (!goc.__daChan) {
    goc.__daChan = true;
    /* biểu mẫu và liên kết trong bản thử không được đưa trang đi nơi khác */
    goc.addEventListener('submit', function (e) { if (!e.defaultPrevented) { e.preventDefault(); bao('Biểu mẫu đã được “gửi”. Trong bản thử không đi đâu cả: trang thật sẽ gửi tới máy chủ.'); } });
    goc.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (a) { e.preventDefault(); var h = a.getAttribute('href'); if (h && h.charAt(0) === '#') { var dich = goc.getElementById(h.slice(1)); if (dich) dich.scrollIntoView({ block: 'nearest' }); } else bao('Liên kết tới: ' + h + ' (bản thử không mở trang khác)'); }
    });
  }
  return { goc: goc, than: than, tieuDe: doc.title || '' };
}

/* ===== luật kiểm trên khung xem (html, dom, react) ===== */
function laySheet(goc) { return Array.prototype.slice.call(goc.querySelectorAll('style')).map(function (s) { return s.sheet; }).filter(Boolean); }
function chuanCss(prop, gt, goc) {
  var thu = document.createElement('div');
  thu.style.setProperty(prop, gt);
  var v = thu.style.getPropertyValue(prop);
  if (!v) return thuGon(gt).toLowerCase();
  goc.appendChild(thu);
  var r = getComputedStyle(thu).getPropertyValue(prop);
  thu.remove();
  return thuGon(r || v).toLowerCase();
}
var TT_BAT_TAT = ['required', 'disabled', 'checked', 'readonly', 'multiple', 'hidden', 'novalidate', 'autofocus', 'selected', 'open', 'controls', 'autoplay', 'muted', 'loop', 'defer', 'async', 'inert'];
function kiemKhung(L, goc, nguon) {
  /* trả về {dat, chi} */
  var ds, i;
  try {
    if (L.co) { ds = goc.querySelectorAll(L.co); var can = L.it_nhat || 1; return { dat: ds.length >= can, chi: 'tìm thấy ' + ds.length }; }
    if (L.khong_co) { ds = goc.querySelectorAll(L.khong_co); return { dat: ds.length === 0, chi: 'tìm thấy ' + ds.length }; }
    if (L.chu) {
      ds = goc.querySelectorAll(L.chu);
      if (!ds.length) return { dat: false, chi: 'không tìm thấy ' + L.chu };
      var can2 = thuGon(L.co_chu).toLowerCase(), thay = '';
      for (i = 0; i < ds.length; i++) {
        var t = thuGon(ds[i].textContent || ds[i].value || '');
        if (t.toLowerCase().indexOf(can2) >= 0) return { dat: true };
        if (!thay) thay = t;
      }
      return { dat: false, chi: 'đang có “' + (thay.length > 80 ? thay.slice(0, 77) + '…' : thay) + '”' };
    }
    if (L.thuoc_tinh) {
      ds = goc.querySelectorAll(L.thuoc_tinh);
      if (!ds.length) return { dat: false, chi: 'không tìm thấy ' + L.thuoc_tinh };
      var batTat = L.la === true || (L.la == null && TT_BAT_TAT.indexOf(String(L.ten_tt).toLowerCase()) >= 0);
      for (i = 0; i < ds.length; i++) {
        var v = ds[i].getAttribute(L.ten_tt);
        if (v == null) continue;
        if (batTat || (L.la != null ? thuGon(v) === L.la : thuGon(v) !== '')) return { dat: true };
      }
      return { dat: false, chi: L.ten_tt + ' đang là ' + gtNgan(ds[0].getAttribute(L.ten_tt)) };
    }
    if (L.kieu) {
      ds = goc.querySelectorAll(L.kieu);
      if (!ds.length) return { dat: false, chi: 'không tìm thấy ' + L.kieu };
      var mong = (Array.isArray(L.la) ? L.la : [L.la]).map(function (x) { return chuanCss(L.prop, x, goc); });
      var thucTe = '';
      for (i = 0; i < ds.length; i++) {
        var gt = thuGon(getComputedStyle(ds[i]).getPropertyValue(L.prop)).toLowerCase();
        if (mong.indexOf(gt) >= 0) return { dat: true };
        if (!thucTe) thucTe = gt;
      }
      return { dat: false, chi: 'đang là ' + L.prop + ': ' + (thucTe || '(trống)') };
    }
    if (L.media) {
      var muon = chuanCss(L.prop, L.la, goc), chon = thuGon(L.media);
      var co = laySheet(goc).some(function (sh) {
        return Array.prototype.some.call(sh.cssRules, function (r) {
          if (!r.media) return false;
          return Array.prototype.some.call(r.cssRules, function (q) {
            if (!q.selectorText) return false;
            var chonQ = q.selectorText.split(',').map(thuGon);
            if (chonQ.indexOf(chon) < 0) return false;
            var g = q.style.getPropertyValue(L.prop);
            return g && chuanCss(L.prop, g, goc) === muon;
          });
        });
      });
      return { dat: co, chi: co ? '' : 'chưa thấy quy tắc này bên trong @media' };
    }
  } catch (e) { return { dat: false, chi: 'bộ chọn không hợp lệ: ' + e.message }; }
  if (L.ma_co != null) { var sach = boChuThich(nguon); return { dat: sach.indexOf(L.ma_co) >= 0 }; }
  if (L.ma_co_i != null) { var sachI = boChuThich(nguon).toLowerCase(); return { dat: sachI.indexOf(String(L.ma_co_i).toLowerCase()) >= 0 }; }
  if (L.ma_khong != null) { var sach2 = boChuThich(nguon); return { dat: sach2.indexOf(L.ma_khong) < 0 }; }
  return null;
}
function kiemLog(L, logs, loi) {
  var dong = logs.filter(function (x) { return x.m === 'log'; }).map(function (x) { return x.chu; });
  var tatCa = [];
  dong.forEach(function (x) { String(x).split('\n').forEach(function (y) { tatCa.push(y); }); });
  if (L.log != null) { var co = tatCa.some(function (x) { return thuGon(x) === thuGon(L.log); }); return { dat: co, chi: co ? '' : (tatCa.length ? 'dòng in ra: ' + tatCa.slice(0, 4).map(function (x) { return '“' + thuGon(x).slice(0, 60) + '”'; }).join(', ') + (tatCa.length > 4 ? '…' : '') : 'chưa in ra dòng nào') }; }
  if (L.log_co != null) { var co2 = tatCa.some(function (x) { return x.indexOf(L.log_co) >= 0; }); return { dat: co2, chi: co2 ? '' : (tatCa.length ? 'chưa có dòng nào chứa chuỗi này' : 'chưa in ra dòng nào') }; }
  if (L.log_so != null) return { dat: dong.length === L.log_so, chi: 'đang in ' + dong.length + ' dòng' };
  if (L.khong_loi) return { dat: !loi.length, chi: loi.length ? loi[0].ten + ': ' + loi[0].chu : '' };
  return null;
}

/* thao tác giống người dùng thật (React cần bộ đặt value gốc để nhận ra thay đổi) */
function datGiaTri(el, v) {
  var proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : (el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype);
  var d = Object.getOwnPropertyDescriptor(proto, 'value');
  if (d && d.set) d.set.call(el, v); else el.value = v;
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}
function choMs(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function lamThaoTac(L, goc) {
  var el;
  if (L.doi != null) return choMs(Math.min(+L.doi || 0, 4000));
  var chon = L.bam || L.nhap || L.gui || L.chon_gt;
  el = goc.querySelector(chon);
  if (!el) return Promise.resolve('không tìm thấy ' + chon);
  if (L.bam) el.click();
  else if (L.nhap || L.chon_gt) datGiaTri(el, String(L.gia_tri));
  else if (L.gui) {
    var f = el.tagName === 'FORM' ? el : el.closest('form');
    if (!f) return Promise.resolve('không tìm thấy biểu mẫu ' + chon);
    var nutGui = f.querySelector('button:not([type="button"]):not([type="reset"]),input[type="submit"]');
    if (nutGui) nutGui.click(); else f.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  }
  return choMs(40).then(function () { return null; });
}

/* ===== khung giao diện một bài thực hành ===== */
var THU_SONG = {}; /* id → {dung()} để dừng luồng phụ, máy chủ giả khi rời trang */
function dungHetThu() { Object.keys(THU_SONG).forEach(function (k) { try { THU_SONG[k].dung(); } catch (e) { } }); THU_SONG = {}; }
var TEN_LOAI = { js: 'JavaScript', ts: 'TypeScript', html: 'HTML', css: 'CSS', dom: 'JavaScript trên trang', react: 'React', sql: 'SQL', express: 'Máy chủ Express', shell: 'Dòng lệnh' };
var TEN_TEP = { js: 'bai.js', ts: 'bai.ts', html: 'index.html', css: 'style.css', dom: 'script.js', react: 'App.tsx', sql: 'truy-van.sql', express: 'server.js' };
var NGON_TEP = { js: 'js', ts: 'ts', html: 'html', css: 'css', dom: 'js', react: 'jsx', sql: 'sql', express: 'js' };

function veThu(k, n) {
  var loai = k.loai, id = k.id;
  if (loai === 'shell') return veThuShell(k, n);
  var laCss = loai === 'html' && k.html != null; /* có HTML cho sẵn: người học viết CSS */
  var loaiSua = laCss ? 'css' : loai;
  var w = tao('div', { 'class': 'thu', id: 'thu-' + id });
  var nhan = tao('span', { 'class': 'nhan-tt', text: 'Chưa làm' });
  w.appendChild(tao('div', { 'class': 'thu-dau' }, [tao('h3', null, [tao('span', { 'class': 'tay', text: '✎' }), (k.cao ? 'Thử thách: ' : 'Thực hành: ') + (TEN_LOAI[loaiSua] || loai)]), nhan]));
  var de = tao('div', { 'class': 'thu-de' });
  String(k.de || '').split(/\n\n+/).forEach(function (x) { de.appendChild(doanChu(x)); });
  w.appendChild(de);

  var hai = loai !== 'js' && loai !== 'ts';
  var than = tao('div', { 'class': 'thu-than' });
  var trai = tao('div', { 'class': 'thu-trai' }), phai = tao('div', { 'class': 'thu-phai' });
  than.appendChild(trai); than.appendChild(phai);
  w.appendChild(than);

  /* thẻ tệp: tệp người học sửa + tệp cho sẵn (chỉ đọc) */
  var tep = [{ ten: TEN_TEP[loaiSua], sua: true }];
  if (laCss || ((loai === 'dom' || loai === 'react') && k.html)) tep.push({ ten: 'index.html', sua: false, ma: k.html, ngon: 'html' });
  if (k.css && !laCss) tep.push({ ten: 'style.css', sua: false, ma: k.css, ngon: 'css' });
  if (k.nap && loai === 'sql') tep.push({ ten: 'du-lieu.sql', sua: false, ma: k.nap, ngon: 'sql' });
  var oMa = tao('textarea', { 'class': 'o-ma', attrs: { spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', 'aria-label': 'Mã của bạn: ' + TEN_TEP[loaiSua], wrap: 'off' } });
  var maLuu = docNgay(n).ma[id];
  oMa.value = maLuu != null ? maLuu : (k.mau || '');
  oMa.rows = Math.min(22, Math.max(9, oMa.value.split('\n').length + 2));
  var xemTep = tao('div', { attrs: { hidden: true }, style: 'flex:1;overflow:auto;background:var(--ma-nen)' });
  if (tep.length > 1) {
    var thanhTep = tao('div', { 'class': 'the-tep', attrs: { role: 'tablist', 'aria-label': 'Các tệp' } });
    tep.forEach(function (t, i) {
      var b = tao('button', { text: t.ten + (t.sua ? '' : ' · có sẵn'), attrs: { type: 'button', role: 'tab', 'aria-selected': i ? 'false' : 'true' } });
      b.addEventListener('click', function () {
        $$('button', thanhTep).forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
        oMa.hidden = !t.sua; xemTep.hidden = t.sua;
        if (!t.sua) { xoaCon(xemTep).appendChild(khoiMa(t.ma, t.ngon)); var p = xemTep.querySelector('.ma'); if (p) { p.style.margin = '0'; p.style.borderRadius = '0'; } }
      });
      thanhTep.appendChild(b);
    });
    trai.appendChild(thanhTep);
  } else trai.appendChild(tao('div', { 'class': 'the-tep' }, [tao('button', { text: TEN_TEP[loaiSua], attrs: { type: 'button', 'aria-selected': 'true', tabindex: '-1' } })]));
  trai.appendChild(oMa);
  trai.appendChild(xemTep);

  var hen = null;
  oMa.addEventListener('input', function () { clearTimeout(hen); hen = setTimeout(function () { docNgay(n).ma[id] = oMa.value; ghiNgay(n); }, 600); });
  oMa.addEventListener('keydown', function (e) {
    if (e.key === 'Tab' && !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey) {
      /* Tab chèn 2 dấu cách; Esc rồi Tab để rời ô (bàn phím vẫn thoát được) */
      if (oMa.__thoat) { oMa.__thoat = false; return; }
      e.preventDefault();
      var a = oMa.selectionStart, b = oMa.selectionEnd;
      oMa.setRangeText('  ', a, b, 'end');
      oMa.dispatchEvent(new Event('input'));
    } else if (e.key === 'Escape') oMa.__thoat = true;
    else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); chay(); }
    else oMa.__thoat = false;
  });

  /* nút */
  var nutChay = tao('button', { 'class': 'nut nho', text: '▶ Chạy', attrs: { type: 'button' } });
  var nutCham = tao('button', { 'class': 'nut nho phu', text: 'Chấm bài', attrs: { type: 'button' } });
  var nutGoiY = tao('button', { 'class': 'nut-chu', text: 'Gợi ý', attrs: { type: 'button' } });
  var nutGiai = tao('button', { 'class': 'nut-chu', text: 'Xem lời giải', attrs: { type: 'button' } });
  var nutLai = tao('button', { 'class': 'nut-chu', text: 'Làm lại từ đầu', attrs: { type: 'button' } });
  var thanhNut = tao('div', { 'class': 'thu-nut' }, [nutChay, nutCham, nutGoiY, nutGiai, nutLai, tao('span', { 'class': 'phim', text: 'Ctrl + Enter để chạy' })]);
  trai.appendChild(thanhNut);

  /* bảng phải theo loại */
  var ctx = { k: k, n: n, id: id, loai: loai, laCss: laCss, phai: phai, layMa: function () { return oMa.value; } };
  dungBangPhai(ctx);

  var kq = tao('div', { 'class': 'thu-kq', attrs: { hidden: true, 'aria-live': 'polite' } });
  var goiY = tao('div', { 'class': 'thu-goi-y' });
  var giai = tao('div', { 'class': 'thu-giai', attrs: { hidden: true } });
  var nx = tao('div', { 'class': 'nhan-xet', attrs: { hidden: true, 'aria-live': 'polite' }, style: 'margin:0 16px 14px' });
  w.appendChild(kq); w.appendChild(goiY); w.appendChild(giai);
  var hangClaude = tao('div', { 'class': 'hang-nut', style: 'padding:0 16px 14px;margin-top:0' }, [nutNhoClaude('Nhờ Claude xem mã giúp', function () {
    return { viec: 'xem-ma', n: n, de: k.de, loai: loaiSua, ma: oMa.value, ket_qua: ctx.ketQuaCuoi || '' };
  }, nx)]);
  w.appendChild(hangClaude); w.appendChild(nx);

  function veNhan() {
    var dat = !!TT.dat[id];
    nhan.className = 'nhan-tt' + (dat ? ' dat' : (ctx.daCham ? ' chua' : ''));
    nhan.textContent = dat ? '✓ Đạt' : (ctx.daCham ? 'Chưa đạt' : 'Chưa làm');
  }
  veNhan();
  ctx.veNhan = veNhan;

  var dangChay = false;
  function chay() {
    if (dangChay) return;
    dangChay = true; nutChay.disabled = true;
    Promise.resolve().then(function () { return MAY_CHAY[loai].chay(ctx, oMa.value); }).catch(function (e) { ghiBang(ctx, 'loi', String(e && e.message || e)); })
      .then(function () { dangChay = false; nutChay.disabled = false; });
  }
  nutChay.addEventListener('click', chay);
  nutCham.addEventListener('click', function () {
    if (dangChay) return;
    dangChay = true; nutCham.disabled = true; nutChay.disabled = true;
    nutCham.textContent = 'Đang chấm…';
    chamThu(k, oMa.value, ctx).then(function (r) { veKetQua(ctx, kq, r); }, function (e) {
      veKetQua(ctx, kq, { dat: false, ds: [{ dat: false, mo: 'Không chấm được', chi: String(e && e.message || e) }] });
    }).then(function () {
      dangChay = false; nutCham.disabled = false; nutChay.disabled = false; nutCham.textContent = 'Chấm bài';
      ctx.daCham = true; veNhan();
    });
  });
  var soGoiY = 0;
  nutGoiY.hidden = !(k.goi_y && k.goi_y.length);
  nutGoiY.addEventListener('click', function () {
    if (soGoiY >= k.goi_y.length) return;
    goiY.appendChild(chuNho('Gợi ý ' + (soGoiY + 1) + ': ' + k.goi_y[soGoiY], tao('p')));
    soGoiY++;
    nutGoiY.textContent = soGoiY >= k.goi_y.length ? 'Hết gợi ý' : 'Gợi ý tiếp (' + soGoiY + '/' + k.goi_y.length + ')';
    nutGoiY.disabled = soGoiY >= k.goi_y.length;
  });
  var hoiGiai = false;
  nutGiai.addEventListener('click', function () {
    if (!giai.hidden) { giai.hidden = true; nutGiai.textContent = 'Xem lời giải'; return; }
    if (!ctx.daCham && !TT.dat[id] && !hoiGiai) { hoiGiai = true; nutGiai.textContent = 'Thử chấm một lần đã? Bấm lần nữa để xem'; return; }
    xoaCon(giai);
    giai.appendChild(tao('p', { style: 'margin:0 0 8px;font-weight:700', text: 'Một lời giải (còn nhiều cách đúng khác):' }));
    giai.appendChild(khoiMa(k.giai, NGON_TEP[loaiSua] || 'text'));
    if (k.giai_thich) giai.appendChild(doanChu(k.giai_thich));
    giai.appendChild(tao('div', { 'class': 'hang-nut' }, [tao('button', { 'class': 'nut-chu', text: 'Chép lời giải vào ô mã', attrs: { type: 'button' }, on: { click: function () { oMa.value = k.giai; oMa.dispatchEvent(new Event('input')); bao('Đã chép. Đọc kỹ từng dòng rồi bấm Chấm bài.'); } } })]));
    giai.hidden = false; nutGiai.textContent = 'Ẩn lời giải';
  });
  var hoiLai = false;
  nutLai.addEventListener('click', function () {
    if (!hoiLai) { hoiLai = true; nutLai.textContent = 'Mất mã đang viết. Bấm lần nữa để làm lại'; setTimeout(function () { hoiLai = false; nutLai.textContent = 'Làm lại từ đầu'; }, 4000); return; }
    hoiLai = false; nutLai.textContent = 'Làm lại từ đầu';
    oMa.value = k.mau || ''; oMa.dispatchEvent(new Event('input'));
    kq.hidden = true; xoaCon(goiY); soGoiY = 0; nutGoiY.disabled = false; nutGoiY.textContent = 'Gợi ý';
    if (MAY_CHAY[loai].xoa) MAY_CHAY[loai].xoa(ctx);
  });
  if (loai === 'html' || loai === 'react') setTimeout(function () { if (w.isConnected) chay(); }, 60);
  return w;
}

function dungBangPhai(ctx) {
  var p = ctx.phai, loai = ctx.loai;
  var dauXem = function (chu) { return tao('div', { 'class': 'xem-dau' }, [tao('i'), tao('i'), tao('i'), tao('span', { text: chu })]); };
  if (loai === 'js' || loai === 'ts') {
    p.appendChild(dauXem('Bảng điều khiển (console)'));
    ctx.bang = tao('div', { 'class': 'bang-dieu', attrs: { role: 'log', 'aria-live': 'polite' }, style: 'flex:1;max-height:none' });
    p.appendChild(ctx.bang);
  } else if (loai === 'html' || loai === 'dom' || loai === 'react') {
    ctx.dauXem = dauXem(loai === 'react' ? 'Trình duyệt · ứng dụng React' : 'Trình duyệt');
    p.appendChild(ctx.dauXem);
    ctx.xem = tao('div', { 'class': 'xem-truoc' });
    p.appendChild(ctx.xem);
    if (loai !== 'html') {
      ctx.bang = tao('div', { 'class': 'bang-dieu', attrs: { role: 'log', 'aria-live': 'polite' }, style: 'min-height:64px;max-height:150px' });
      p.appendChild(ctx.bang);
    }
  } else if (loai === 'sql') {
    p.appendChild(dauXem('Kết quả'));
    ctx.ketSql = tao('div', { 'class': 'ket-sql', style: 'flex:1' }, [tao('p', { text: 'Bấm ▶ Chạy để chạy câu SQL trên cơ sở dữ liệu mẫu.' })]);
    p.appendChild(ctx.ketSql);
  } else if (loai === 'express') {
    MAY_CHAY.express.bangPhai(ctx, dauXem);
  }
}
function ghiBang(ctx, loai, chu) {
  if (!ctx.bang) return;
  ctx.bang.appendChild(tao('div', { 'class': loai ? 'l-' + loai : null, text: chu }));
  ctx.bang.scrollTop = ctx.bang.scrollHeight;
}
function ghiLoi(ctx, e) {
  var dong = e.dong ? ' ở dòng ' + e.dong : '';
  ghiBang(ctx, 'loi', '✖ Lỗi' + dong + ': ' + (e.ten ? e.ten + ': ' : '') + e.chu);
  var g = giaiNghia(e.chu);
  if (g) ghiBang(ctx, 'phu', '  ↳ ' + g);
}

function veKetQua(ctx, kq, r) {
  xoaCon(kq);
  var soDat = r.ds.filter(function (x) { return x.dat; }).length, soLuat = r.ds.filter(function (x) { return !x.thao_tac; }).length;
  kq.appendChild(tao('h4', { text: r.dat ? '✓ Đạt cả ' + soLuat + ' điều kiện. Tốt lắm!' : 'Đạt ' + soDat + '/' + soLuat + ' điều kiện. Sửa những dòng đỏ rồi chấm lại.' }));
  var ul = tao('ul', { 'class': 'kq-ds' });
  r.ds.forEach(function (x) {
    if (x.thao_tac) { ul.appendChild(tao('li', { style: 'color:var(--muc-2);font-size:13.5px' }, [tao('i', { text: '→', style: 'background:var(--giay-3);color:var(--muc-2)', attrs: { 'aria-hidden': 'true' } }), tao('span', { text: x.mo + (x.chi ? ' (' + x.chi + ')' : '') })])); return; }
    var li = tao('li', { 'class': x.dat ? 'dat' : 'truot' }, [tao('i', { text: x.dat ? '✓' : '✗', attrs: { 'aria-hidden': 'true' } })]);
    var s = tao('span', null, [x.mo]);
    if (!x.dat && (x.bao || x.chi)) s.appendChild(tao('small', { text: (x.bao ? x.bao : '') + (x.bao && x.chi ? ' · ' : '') + (x.chi ? 'Thực tế: ' + x.chi : '') }));
    li.appendChild(s);
    ul.appendChild(li);
  });
  kq.appendChild(ul);
  kq.hidden = false;
  ctx.ketQuaCuoi = r.ds.filter(function (x) { return !x.thao_tac; }).map(function (x) { return (x.dat ? '[đạt] ' : '[chưa đạt] ') + x.mo + (x.chi ? ' — thực tế: ' + x.chi : ''); }).join('\n');
  var id = ctx.id, n = ctx.n;
  if (r.dat && !TT.dat[id]) { TT.dat[id] = 1; ghiTT(); bao('Đạt bài thực hành!'); tuDanhDau(n); }
  else if (r.dat) bao('Vẫn đạt. Bạn có thể thử cách viết khác.');
}

/* chấm: chạy mã một lần, rồi đi qua từng luật (thao tác xen kẽ luật cho dom và react) */
function chamThu(k, ma, ctx) {
  var may = MAY_CHAY[k.loai];
  if (!may || !may.cham) return Promise.reject(new Error('Chưa có bộ chấm cho loại ' + k.loai));
  return may.cham(k, ma, ctx || {});
}
/* gọi từ bộ kiểm tự động: chấm không cần giao diện */
window.__chamThu = function (k, ma) {
  var tam = tao('div', { style: 'position:fixed;left:-10000px;top:0;width:800px;height:600px;overflow:hidden', attrs: { 'aria-hidden': 'true' } });
  document.body.appendChild(tam);
  var ctx = { k: k, n: 0, id: k.id, loai: k.loai, laCss: k.loai === 'html' && k.html != null, phai: tam, an: true };
  if (k.loai !== 'shell') dungBangPhai(ctx);
  return chamThu(k, ma, ctx).then(function (r) { tam.remove(); if (ctx.dung) ctx.dung(); return r; }, function (e) { tam.remove(); if (ctx.dung) ctx.dung(); throw e; });
};

var MAY_CHAY = {};

/* ----- JavaScript và TypeScript: chạy trong luồng phụ ----- */
function tenXuatTuLuat(luat) {
  var ten = [];
  (luat || []).forEach(function (L) { [L.goi, L.nem].forEach(function (x) { if (x && ten.indexOf(x) < 0) ten.push(x); }); });
  return ten;
}
/* bài có thể cho sẵn biến môi trường (k.env) để dạy "thiếu là dừng" mà không cần khoá thật */
function capEnv(k) { return k && k.env ? 'self.process.env = ' + JSON.stringify(k.env).replace(/</g, '\\u003c') + ';' : ''; }
function chayLuong(ma, luat, ctx, cungCap, giuSong) {
  return new Promise(function (ok) {
    var kq = { logs: [], loi: [], test: [], goi: [], qua_gio: false };
    var w;
    try { w = taoLuong(ma, tenXuatTuLuat(luat), (luat || []).map(function (L) { return (L.goi || L.nem) ? { goi: L.goi, nem: L.nem, vao: L.vao, ra: L.ra } : {}; }), cungCap); }
    catch (e) { kq.loi.push({ ten: 'Error', chu: String(e.message || e) }); ok(kq); return; }
    var xong = false;
    function ket() { if (xong) return; xong = true; clearTimeout(gio); clearTimeout(henLoi); if (!giuSong) { w.terminate(); URL.revokeObjectURL(w.__url); } ok(kq); }
    var gio = setTimeout(function () {
      kq.qua_gio = true;
      kq.loi.push({ ten: 'Hết giờ', chu: 'Chương trình chạy quá 4 giây nên đã bị dừng. Có thể có vòng lặp không có điểm dừng, hoặc setInterval chưa được clearInterval.' });
      ghiBang(ctx, 'loi', '✖ Chạy quá 4 giây nên đã dừng. Kiểm tra vòng lặp và setInterval.');
      if (giuSong) { w.terminate(); }
      ket();
    }, 4000);
    var henLoi = null;
    kq.luong = w;
    w.onmessage = function (ev) {
      var d = ev.data || {};
      if (d.t === 'log') { kq.logs.push({ m: d.m, chu: d.chu }); ghiBang(ctx, { warn: 'canh', error: 'loi', ok: 'ok', phu: 'phu' }[d.m] || null, d.chu); }
      else if (d.t === 'xoa') { if (ctx.bang) xoaCon(ctx.bang); }
      else if (d.t === 'loi') { kq.loi.push(d); ghiLoi(ctx, d); }
      else if (d.t === 'xong') { kq.test = d.test || []; kq.goi = d.goi || []; kq.coApp = d.coApp; ket(); }
      else if (d.t === 'phan-hoi' && kq.khiPhanHoi) kq.khiPhanHoi(d);
    };
    w.onerror = function (ev) {
      ev.preventDefault();
      var dong = ev.lineno ? ev.lineno - w.__dongDau : 0;
      var chu = String(ev.message || 'Lỗi').replace(/^Uncaught\s+/, '');
      var m = /^(\w*Error):\s*([\s\S]*)$/.exec(chu);
      var e = { ten: m ? m[1] : 'Error', chu: m ? m[2] : chu, dong: dong >= 1 ? dong : null };
      kq.loi.push(e); ghiLoi(ctx, e);
      clearTimeout(henLoi); henLoi = setTimeout(ket, 400);
    };
  });
}
MAY_CHAY.js = {
  chuanBi: function (ma, k) { return k.loai === 'ts' ? bienDich(ma, 'ts') : Promise.resolve(boModule(ma, true)); },
  chay: function (ctx, ma) {
    xoaCon(ctx.bang);
    var self = this;
    return this.chuanBi(ma, ctx.k).then(function (js) {
      return chayLuong(js, [], ctx, capEnv(ctx.k)).then(function (kq) {
        if (!kq.loi.length && !kq.logs.length) ghiBang(ctx, 'phu', '(chương trình chạy xong, không in ra gì: dùng console.log để xem giá trị)');
        else if (!kq.loi.length) ghiBang(ctx, 'phu', '— chạy xong —');
      });
    }, function (e) { ghiBang(ctx, 'loi', '✖ ' + thuGon(e.message)); });
  },
  cham: function (k, ma, ctx) {
    if (ctx.bang) xoaCon(ctx.bang);
    var luat = k.kiem || [];
    return this.chuanBi(ma, k).then(function (js) {
      return chayLuong(js, luat, ctx, capEnv(k)).then(function (kq) {
        var ds = [], hua = [];
        var iGoi = 0;
        luat.forEach(function (L, i) {
          var mo = moTaLuat(L, k.loai), r = null;
          if (L.goi || L.nem) { var g = kq.goi[i]; r = g ? { dat: !!g.dat, chi: g.dat ? '' : g.thuc } : { dat: false, chi: kq.loi.length ? 'chương trình báo lỗi trước khi chấm được' : 'không gọi được' }; }
          else if (L.test_dat != null) {
            var dat = kq.test.filter(function (x) { return x.dat; }).length, truot = kq.test.length - dat;
            var dauTruot = kq.test.filter(function (x) { return !x.dat; })[0];
            r = { dat: kq.test.length >= L.test_dat && !truot, chi: kq.test.length + ' test, ' + dat + ' đạt, ' + truot + ' trượt' + (dauTruot ? ' (“' + dauTruot.ten + '”: ' + dauTruot.loi + ')' : '') };
          } else if (L.test_bat) {
            /* chạy lại bộ test với bản hàm viết sai: bộ test tốt phải có ít nhất một test trượt */
            var p = chayLuong(js + '\n' + L.loi, [], { bang: null }, capEnv(k)).then(function (kq2) {
              var truot2 = kq2.test.filter(function (x) { return !x.dat; }).length;
              if (!kq2.test.length) return { dat: false, chi: kq2.loi.length ? 'bản sai không chạy được: ' + kq2.loi[0].chu : 'chưa có test nào' };
              return { dat: truot2 > 0, chi: truot2 ? '' : 'mọi test vẫn đạt với bản viết sai, nên bộ test chưa bắt được lỗi' };
            });
            hua.push(p.then(function (x) { ds[i] = Object.assign({ mo: mo, bao: L.bao }, x); }));
            ds[i] = null; return;
          } else r = kiemLog(L, kq.logs, kq.loi);
          if (!r && (L.ma_co != null || L.ma_khong != null)) { var sach = boChuThich(ma); r = L.ma_co != null ? { dat: sach.indexOf(L.ma_co) >= 0 } : { dat: sach.indexOf(L.ma_khong) < 0 }; }
          if (!r) r = { dat: false, chi: 'luật không rõ' };
          ds[i] = { dat: r.dat, mo: mo, chi: r.chi, bao: L.bao };
        });
        return Promise.all(hua).then(function () {
          if (kq.qua_gio) ds.unshift({ dat: false, mo: 'Chạy xong trong 4 giây', chi: 'chương trình không dừng' });
          return { dat: ds.every(function (x) { return x.dat; }), ds: ds };
        });
      });
    }, function (e) { return { dat: false, ds: [{ dat: false, mo: 'Mã dịch được', chi: thuGon(e.message) }] }; });
  }
};
MAY_CHAY.ts = MAY_CHAY.js;

/* ----- HTML và CSS ----- */
function nguonHtml(ctx, ma) {
  var k = ctx.k;
  if (ctx.laCss) return { html: k.html, css: ma, tron: k.html + '\n' + ma };
  return { html: ma, css: k.css || '', tron: ma };
}
MAY_CHAY.html = {
  chay: function (ctx, ma) {
    var s = nguonHtml(ctx, ma);
    var r = veVaoKhung(ctx.xem, s.html, s.css);
    if (ctx.dauXem) { var sp = ctx.dauXem.querySelector('span'); sp.textContent = 'Trình duyệt' + (r.tieuDe ? ' · tab: “' + r.tieuDe + '”' : ''); }
    return Promise.resolve(r);
  },
  cham: function (k, ma, ctx) {
    var self = this;
    return this.chay(ctx, ma).then(function (r) {
      var s = nguonHtml(ctx, ma);
      var ds = (k.kiem || []).map(function (L) {
        var x;
        if (L.tieu_de != null) x = { dat: thuGon(r.tieuDe).toLowerCase().indexOf(thuGon(L.tieu_de).toLowerCase()) >= 0 && !!r.tieuDe, chi: r.tieuDe ? '“' + r.tieuDe + '”' : 'chưa có <title>' };
        else x = kiemKhung(L, r.goc, s.tron) || { dat: false, chi: 'luật không rõ' };
        return { dat: x.dat, mo: L.tieu_de != null ? (L.ten || 'Tab trình duyệt có tiêu đề “' + L.tieu_de + '”') : moTaLuat(L, 'html'), chi: x.chi, bao: L.bao };
      });
      return { dat: ds.every(function (x) { return x.dat; }), ds: ds };
    });
  }
};

/* ----- JavaScript chạy trên trang (DOM) và React ----- */
function bangLuuGia() {
  var kho = {};
  return { getItem: function (k) { return Object.prototype.hasOwnProperty.call(kho, k) ? kho[k] : null; }, setItem: function (k, v) { kho[k] = String(v); }, removeItem: function (k) { delete kho[k]; }, clear: function () { kho = {}; }, key: function (i) { return Object.keys(kho)[i] || null; }, get length() { return Object.keys(kho).length; } };
}
function moiTruongTrang(ctx, goc, than) {
  /* document giả: mọi tìm kiếm chỉ trong khung xem của bài */
  var hen = [], lap = [], nghe = [];
  var mt = {
    document: {
      querySelector: function (s) { return goc.querySelector(s); },
      querySelectorAll: function (s) { return goc.querySelectorAll(s); },
      getElementById: function (i) { return goc.getElementById(i); },
      getElementsByClassName: function (c) { return than.getElementsByClassName(c); },
      getElementsByTagName: function (t) { return than.getElementsByTagName(t); },
      createElement: function (t) { return document.createElement(t); },
      createTextNode: function (t) { return document.createTextNode(t); },
      createDocumentFragment: function () { return document.createDocumentFragment(); },
      addEventListener: function (t, f, o) { if (t === 'DOMContentLoaded' || t === 'load') mt.setTimeout(f, 0); else { goc.addEventListener(t, f, o); nghe.push([t, f, o]); } },
      removeEventListener: function (t, f, o) { goc.removeEventListener(t, f, o); },
      body: than, documentElement: than, get title() { return ''; }, set title(v) { }
    },
    console: {
      log: function () { mt.__log('log', arguments); }, info: function () { mt.__log('log', arguments); },
      warn: function () { mt.__log('warn', arguments); }, error: function () { mt.__log('error', arguments); },
      table: function (x) { mt.__log('log', [x]); }, clear: function () { if (ctx.bang) xoaCon(ctx.bang); }
    },
    localStorage: bangLuuGia(), sessionStorage: bangLuuGia(),
    fetch: TAO_MAY_CHU_GIA(),
    alert: function (x) { mt.__log('warn', ['[hộp thoại alert] ' + String(x)]); },
    confirm: function (x) { mt.__log('warn', ['[hộp thoại confirm] ' + String(x) + ' → giả định bấm OK']); return true; },
    setTimeout: function (f, ms) { var i = setTimeout(function () { try { f(); } catch (e) { mt.__loi(e); } }, ms); hen.push(i); return i; },
    clearTimeout: function (i) { clearTimeout(i); },
    setInterval: function (f, ms) { var i = setInterval(function () { try { f(); } catch (e) { mt.__loi(e); } }, Math.max(ms || 0, 16)); lap.push(i); return i; },
    clearInterval: function (i) { clearInterval(i); },
    logs: [], loi: [],
    dung: function () { hen.forEach(clearTimeout); lap.forEach(clearInterval); nghe.forEach(function (x) { goc.removeEventListener(x[0], x[1], x[2]); }); nghe = []; }
  };
  mt.window = { document: mt.document, localStorage: mt.localStorage, addEventListener: mt.document.addEventListener, setTimeout: mt.setTimeout, setInterval: mt.setInterval, clearTimeout: mt.clearTimeout, clearInterval: mt.clearInterval, fetch: mt.fetch, alert: mt.alert, location: { href: 'https://example.com/', pathname: '/', search: '', hash: '' } };
  mt.__log = function (m, args) {
    var chu = Array.prototype.map.call(args, function (x) { if (typeof x === 'string') return x; if (x instanceof Element) return '<' + x.tagName.toLowerCase() + (x.id ? '#' + x.id : '') + '>'; try { return JSON.stringify(x); } catch (e) { return String(x); } }).join(' ');
    mt.logs.push({ m: m, chu: chu });
    ghiBang(ctx, m === 'warn' ? 'canh' : (m === 'error' ? 'loi' : null), chu);
  };
  mt.__loi = function (e) {
    var dong = null, st = String(e && e.stack || '');
    var x = /bai-thu-[\w-]+\.js:(\d+):(\d+)/.exec(st);
    if (x) dong = +x[1] - 2;
    var o = { ten: e && e.name || 'Error', chu: String(e && e.message || e), dong: dong >= 1 ? dong : null };
    mt.loi.push(o); ghiLoi(ctx, o);
  };
  return mt;
}
var TEN_THAM_DOM = ['document', 'window', 'console', 'localStorage', 'sessionStorage', 'fetch', 'alert', 'confirm', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', '__vl'];
MAY_CHAY.dom = {
  dung: function (ctx) { if (ctx.mt) { ctx.mt.dung(); ctx.mt = null; } },
  chay: function (ctx, ma) {
    this.dung(ctx);
    if (ctx.bang) xoaCon(ctx.bang);
    var k = ctx.k;
    var r = veVaoKhung(ctx.xem, k.html || '', k.css || '');
    var mt = moiTruongTrang(ctx, r.goc, r.than);
    ctx.mt = mt; THU_SONG[ctx.id] = { dung: function () { mt.dung(); } };
    batNhipVl();
    return bienDich(ma, 'dom').then(function (js) {
      var f;
      try { f = new Function(TEN_THAM_DOM.join(','), js + '\n//# sourceURL=bai-thu-' + ctx.id + '.js'); }
      catch (e) { mt.__loi(e); return { r: r, mt: mt }; }
      VL_MOC = 0;
      try { f.apply(null, TEN_THAM_DOM.map(function (t) { return t === '__vl' ? __vl : mt[t]; })); }
      catch (e) { mt.__loi(e); }
      return choMs(30).then(function () { return { r: r, mt: mt }; });
    }, function (e) { var o = { ten: 'SyntaxError', chu: thuGon(String(e.message).replace(/^.*?: /, '')), dong: e.loc ? e.loc.line : null }; mt.loi.push(o); ghiLoi(ctx, o); return { r: r, mt: mt }; });
  },
  cham: function (k, ma, ctx) {
    var self = this;
    return this.chay(ctx, ma).then(function (x) { return chamTrenTrang(k, ma, x.r.goc, x.mt, ctx); });
  }
};
function chamTrenTrang(k, ma, goc, mt, ctx) {
  var ds = [];
  var luat = k.kiem || [];
  var i = 0;
  function tiep() {
    if (i >= luat.length) return Promise.resolve();
    var L = luat[i++];
    if (laThaoTac(L)) return lamThaoTac(L, goc).then(function (loi) { ds.push({ thao_tac: true, mo: moTaThaoTac(L), chi: loi || '' }); if (loi) ds.push({ dat: false, mo: moTaThaoTac(L), chi: loi, bao: L.bao }); return tiep(); });
    var r = kiemLog(L, mt.logs, mt.loi) || kiemKhung(L, goc, ma) || { dat: false, chi: 'luật không rõ' };
    ds.push({ dat: r.dat, mo: moTaLuat(L, k.loai), chi: r.chi, bao: L.bao });
    return tiep();
  }
  return tiep().then(function () {
    if (mt.loi.length && !luat.some(function (L) { return L.khong_loi; })) ds.push({ dat: false, mo: 'Chạy không báo lỗi', chi: mt.loi[0].ten + ': ' + mt.loi[0].chu });
    return { dat: ds.filter(function (x) { return !x.thao_tac; }).every(function (x) { return x.dat; }), ds: ds };
  });
}

/* React: dịch JSX, vẽ <App /> vào khung xem */
var TEN_THAM_REACT = ['React', 'ReactDOM', 'useState', 'useEffect', 'useRef', 'useMemo', 'useCallback', 'useReducer', 'useContext', 'createContext', 'Fragment', 'console', 'fetch', 'localStorage', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', '__vl', 'document', 'window', 'alert'];
function sanReact() { return napThuVien('react').then(function () { return napThuVien('react-dom'); }); }
MAY_CHAY.react = {
  dung: function (ctx) {
    if (ctx.root) { try { ctx.root.unmount(); } catch (e) { } ctx.root = null; }
    if (ctx.mt) { ctx.mt.dung(); ctx.mt = null; }
  },
  chay: function (ctx, ma) {
    var self = this;
    this.dung(ctx);
    if (ctx.bang) xoaCon(ctx.bang);
    var k = ctx.k;
    var r = veVaoKhung(ctx.xem, k.html || '<div id="root"></div>', k.css || '');
    var mt = moiTruongTrang(ctx, r.goc, r.than);
    ctx.mt = mt; THU_SONG[ctx.id] = { dung: function () { self.dung(ctx); } };
    batNhipVl();
    var choRoot = r.goc.getElementById('root') || r.than;
    xoaCon(choRoot).appendChild(tao('p', { style: 'color:#666;margin:0', text: 'Đang nạp React và bộ dịch JSX (lần đầu hơi lâu)…' }));
    return Promise.all([sanReact(), bienDich(ma, 'react')]).then(function (kq) {
      var js = kq[1], R = window.React;
      var f;
      try { f = new Function(TEN_THAM_REACT.join(','), js + '\nreturn typeof App === "function" ? App : (typeof __macDinh === "function" ? __macDinh : null);\n//# sourceURL=bai-thu-' + ctx.id + '.js'); }
      catch (e) { mt.__loi(e); return { r: r, mt: mt }; }
      var App = null;
      VL_MOC = 0;
      try {
        App = f.apply(null, TEN_THAM_REACT.map(function (t) {
          if (t === 'React') return R; if (t === 'ReactDOM') return window.ReactDOM; if (t === '__vl') return __vl;
          if (t === 'Fragment') return R.Fragment;
          if (R[t]) return R[t];
          return mt[t];
        }));
      } catch (e) { mt.__loi(e); }
      xoaCon(choRoot);
      if (typeof App !== 'function') { if (!mt.loi.length) { var o = { ten: 'Thiếu App', chu: 'Chưa thấy hàm App. Bài React cần một hàm tên App trả về JSX.' }; mt.loi.push(o); ghiLoi(ctx, o); } return { r: r, mt: mt }; }
      /* bắt lỗi khi vẽ để hiện ra thay vì trang trắng */
      function RangLoi(p) { R.Component.call(this, p); this.state = { loi: null }; }
      RangLoi.prototype = Object.create(R.Component.prototype);
      RangLoi.getDerivedStateFromError = function (e) { return { loi: e }; };
      RangLoi.prototype.componentDidCatch = function (e) { mt.__loi(e); };
      RangLoi.prototype.render = function () { return this.state.loi ? R.createElement('p', { style: { color: '#b3261e', margin: 0 } }, 'Ứng dụng gặp lỗi khi vẽ: ' + this.state.loi.message) : this.props.children; };
      var goc0 = window.ReactDOM.createRoot(choRoot);
      ctx.root = goc0;
      try { window.ReactDOM.flushSync(function () { goc0.render(R.createElement(RangLoi, null, R.createElement(App))); }); }
      catch (e) { mt.__loi(e); }
      return choMs(60).then(function () { return { r: r, mt: mt }; });
    }, function (e) {
      xoaCon(choRoot);
      var o = { ten: e.loc ? 'SyntaxError' : 'Lỗi', chu: thuGon(String(e.message).replace(/^.*?App\.tsx: /, '')), dong: e.loc ? e.loc.line : null };
      mt.loi.push(o); ghiLoi(ctx, o); return { r: r, mt: mt };
    });
  },
  cham: function (k, ma, ctx) {
    return this.chay(ctx, ma).then(function (x) { return chamTrenTrang(k, ma, x.r.goc, x.mt, ctx); });
  },
  xoa: function (ctx) { this.dung(ctx); }
};
MAY_CHAY.dom.xoa = function (ctx) { MAY_CHAY.dom.dung(ctx); };
