
/* ----- dòng lệnh giả: hệ thư mục trong bộ nhớ + git giả lập đủ để tập ----- */
var NHA = '/home/ban';
function taoMayGia(tc) {
  return { goc: { loai: 'd', con: { home: { loai: 'd', con: { ban: { loai: 'd', con: {} } } }, tmp: { loai: 'd', con: {} } } }, cwd: NHA, lichSu: [], kho: {}, cauHinh: {}, dem: 0, dongNghiep: !!(tc && tc.dong_nghiep) };
}
function tachDuong(may, p) {
  if (p == null || p === '') return may.cwd;
  p = String(p);
  if (p === '~' || p.indexOf('~/') === 0) p = NHA + p.slice(1);
  var ds = p.charAt(0) === '/' ? [] : may.cwd.split('/').filter(Boolean);
  p.split('/').forEach(function (x) { if (!x || x === '.') return; if (x === '..') ds.pop(); else ds.push(x); });
  return '/' + ds.join('/');
}
function timNut(may, duong) {
  var ds = duong.split('/').filter(Boolean), nut = may.goc;
  for (var i = 0; i < ds.length; i++) { if (!nut || nut.loai !== 'd') return null; nut = Object.prototype.hasOwnProperty.call(nut.con, ds[i]) ? nut.con[ds[i]] : null; }
  return nut || null;
}
function chaCua(may, duong) { var i = duong.lastIndexOf('/'); return { cha: timNut(may, duong.slice(0, i) || '/'), ten: duong.slice(i + 1) }; }
function ganDuong(may, duong) { return duong === NHA ? '~' : (duong.indexOf(NHA + '/') === 0 ? '~' + duong.slice(NHA.length) : duong); }
function tenHopLe(t) { return t && t !== '.' && t !== '..' && t.indexOf('/') < 0 && t.length <= 120; }
function ghiTep(may, duong, noiDung, them) {
  var c = chaCua(may, duong);
  if (!c.cha || c.cha.loai !== 'd') return 'Không có thư mục ' + duong.slice(0, duong.lastIndexOf('/') || 1);
  if (!tenHopLe(c.ten)) return 'Tên tệp không hợp lệ';
  var cu = c.cha.con[c.ten];
  if (cu && cu.loai === 'd') return duong + ' là thư mục';
  c.cha.con[c.ten] = { loai: 'f', nd: (them && cu ? cu.nd : '') + noiDung };
  return '';
}
function moiTep(may, goc, tienTo) {
  /* liệt kê mọi tệp dưới một thư mục: {đường dẫn tương đối: nội dung} */
  var ra = {};
  (function di(nut, p) {
    Object.keys(nut.con).forEach(function (t) {
      var x = nut.con[t], q = p ? p + '/' + t : t;
      if (x.loai === 'd') { if (t !== '.git') di(x, q); } else ra[q] = x.nd;
    });
  })(goc, tienTo || '');
  return ra;
}
function bamNgan(s) {
  var h1 = 0x811c9dc5, h2 = 0x01000193;
  for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619) >>> 0; h2 = Math.imul(h2 ^ (c + 31), 2246822519) >>> 0; }
  return ('00000000' + h1.toString(16)).slice(-8) + ('00000000' + h2.toString(16)).slice(-8);
}

/* .gitignore: dòng trống và # bỏ qua; mẫu có / ở cuối chỉ khớp thư mục; mẫu có / ở giữa hoặc đầu thì tính từ gốc kho;
   dòng bắt đầu bằng ! cho theo dõi lại thứ dòng trước đã chặn (dòng khớp sau cùng quyết định, như git thật) */
function luatBoQua(kho, may) {
  var nut = timNut(may, kho.goc + '/.gitignore');
  if (!nut || nut.loai !== 'f') return [];
  return nut.nd.split('\n').map(function (d, i) { return { dong: i + 1, mau: d.trim() }; }).filter(function (x) { return x.mau && x.mau.charAt(0) !== '#' && x.mau !== '!'; }).map(function (x) {
    var m = x.mau, phuDinh = m.charAt(0) === '!'; if (phuDinh) m = m.slice(1);
    var chiThuMuc = /\/$/.test(m); m = m.replace(/\/$/, '');
    var neo = m.indexOf('/') >= 0; m = m.replace(/^\//, '');
    var re = new RegExp('^' + m.split('**').map(function (p) { return p.split('*').map(function (q) { return q.replace(/[.+^${}()|[\]\\?]/g, function (c) { return c === '?' ? '[^/]' : '\\' + c; }); }).join('[^/]*'); }).join('.*') + '$');
    return { dong: x.dong, goc: x.mau, re: re, neo: neo, chiThuMuc: chiThuMuc, phuDinh: phuDinh };
  });
}
function biBoQua(luat, rel) {
  var phan = rel.split('/');
  for (var i = 0; i < phan.length; i++) {
    var laThuMuc = i < phan.length - 1, duong = phan.slice(0, i + 1).join('/'), ten = phan[i], cuoi = null;
    for (var j = 0; j < luat.length; j++) {
      var L = luat[j];
      if (L.chiThuMuc && !laThuMuc) continue;
      if (L.neo ? L.re.test(duong) : L.re.test(ten)) cuoi = L;
    }
    /* thư mục cha đã bị chặn thì tệp bên trong không theo dõi lại được nữa */
    if (cuoi && !cuoi.phuDinh) return cuoi;
  }
  return null;
}

/* ----- git ----- */
function khoCua(may) {
  var tot = null;
  Object.keys(may.kho).forEach(function (g) { if ((may.cwd === g || may.cwd.indexOf(g + '/') === 0) && (!tot || g.length > tot.length)) tot = g; });
  return tot ? may.kho[tot] : null;
}
function anhHead(kho) { var h = kho.nhanh[kho.HEAD]; return h ? kho.commit[h].anh : {}; }
function trangThaiGit(kho, may) {
  var nut = timNut(may, kho.goc), W = nut ? moiTep(may, nut) : {}, I = kho.chiMuc, H = anhHead(kho), luat = luatBoQua(kho, may);
  var san = [], chua = [], la = [];
  Object.keys(Object.assign({}, H, I)).sort().forEach(function (k) {
    if (H[k] === I[k]) return;
    san.push({ k: k, kieu: H[k] === undefined ? 'new file' : (I[k] === undefined ? 'deleted' : 'modified') });
  });
  Object.keys(I).sort().forEach(function (k) { if (W[k] !== I[k]) chua.push({ k: k, kieu: W[k] === undefined ? 'deleted' : 'modified' }); });
  Object.keys(W).sort().forEach(function (k) { if (I[k] === undefined && !biBoQua(luat, k)) la.push(k); });
  return { san: san, chua: chua, la: la, W: W, luat: luat };
}
function demCommit(kho) {
  var thay = {}, ds = [kho.nhanh[kho.HEAD]];
  while (ds.length) { var h = ds.pop(); if (!h || thay[h]) continue; thay[h] = 1; (kho.commit[h].cha || []).forEach(function (c) { ds.push(c); }); }
  return Object.keys(thay).length;
}
function toTien(kho, h) { var ra = {}, ds = [h]; while (ds.length) { var x = ds.pop(); if (!x || ra[x]) continue; ra[x] = 1; (kho.commit[x].cha || []).forEach(function (c) { ds.push(c); }); } return ra; }
/* tham chiếu: HEAD, tên nhánh, nhánh theo dõi kho từ xa (origin/main) hoặc mã commit rút gọn */
function giaiRef(kho, r) {
  var co = Object.prototype.hasOwnProperty;
  if (r === 'HEAD') return kho.nhanh[kho.HEAD] || undefined;
  if (co.call(kho.nhanh, r)) return kho.nhanh[r] || undefined;
  if (kho.xaNhanh && co.call(kho.xaNhanh, r)) return kho.xaNhanh[r] || undefined;
  if (/^[0-9a-f]{4,16}$/.test(r)) { var m = Object.keys(kho.commit).filter(function (h) { return h.indexOf(r) === 0; }); if (m.length === 1) return m[0]; }
  return undefined;
}
function lechNhau(kho, hA, hB) {
  var sA = toTien(kho, hA), sB = toTien(kho, hB);
  return { truoc: Object.keys(sA).filter(function (h) { return !sB[h]; }).length, sau: Object.keys(sB).filter(function (h) { return !sA[h]; }).length };
}
/* bài “đồng nghiệp”: sau khi bạn clone, một người khác đã đẩy lên commit thêm bộ đếm lượt truy cập và,
   không liên quan gì, xoá luôn dòng buglogs/ khỏi .gitignore. Dự án thật từng gặp đúng chuyện này. */
function keoCommitDongNghiep(kho) {
  var goc = kho.xaNhanh['origin/main'], anh = JSON.parse(JSON.stringify(kho.commit[goc].anh));
  anh['.gitignore'] = String(anh['.gitignore'] || '').split('\n').filter(function (d) { return d.trim() !== 'buglogs/'; }).join('\n').replace(/\n*$/, '\n') + '*.log\n';
  anh['server/bo-dem.js'] = 'let luot = 0;\nmodule.exports = function demLuot() { luot += 1; return luot; };\n';
  kho.dem = (kho.dem || 0) + 1;
  var loi = 'Them bo dem luot truy cap', h = bamNgan(JSON.stringify(anh) + loi + goc + kho.dem + 'dong-nghiep');
  kho.commit[h] = { h: h, loi: loi, cha: [goc], anh: anh, tac_gia: 'Đồng nghiệp', so: kho.dem };
  kho.xaNhanh['origin/main'] = h; kho.choKeo = false;
  return 'From ' + kho.xa.origin + '\n   ' + goc.slice(0, 7) + '..' + h.slice(0, 7) + '  main       -> origin/main';
}
/* gộp nhánh (hoặc origin/main) vào nhánh đang đứng: dùng chung cho git merge và git pull */
function gopVao(kho, may, nh, hB) {
  var tt = trangThaiGit(kho, may);
  if (tt.san.length || tt.chua.length) return { loi: 'error: Your local changes would be overwritten by merge. Commit them first.' };
  var hA = kho.nhanh[kho.HEAD], xa = !Object.prototype.hasOwnProperty.call(kho.nhanh, nh);
  if (!hB || hA === hB || toTien(kho, hA)[hB]) return { ra: 'Already up to date.' };
  if (!hA || toTien(kho, hB)[hA]) {
    var cuF = anhHead(kho); kho.nhanh[kho.HEAD] = hB; var moiF = anhHead(kho);
    datCayLamViec(kho, may, cuF, moiF); kho.chiMuc = JSON.parse(JSON.stringify(moiF));
    return { ra: 'Updating ' + (hA || '0000000').slice(0, 7) + '..' + hB.slice(0, 7) + '\nFast-forward', phu: 'Gộp kiểu "tua nhanh": nhánh hiện tại chỉ việc nhảy tới commit mới nhất của ' + nh + '.' };
  }
  /* gộp ba phía: tìm tổ tiên chung gần nhất */
  var tA = toTien(kho, hA), goc6 = null, hang6 = [hB], thay6 = {};
  while (hang6.length) { hang6.sort(function (p, q) { return kho.commit[q].so - kho.commit[p].so; }); var c6 = hang6.shift(); if (thay6[c6]) continue; thay6[c6] = 1; if (tA[c6]) { goc6 = c6; break; } (kho.commit[c6].cha || []).forEach(function (p) { hang6.push(p); }); }
  var S0 = goc6 ? kho.commit[goc6].anh : {}, SA = kho.commit[hA].anh, SB = kho.commit[hB].anh, gop = {}, xung = [];
  Object.keys(Object.assign({}, S0, SA, SB)).forEach(function (k) {
    var o = S0[k], p = SA[k], q = SB[k];
    if (p === q) { if (p !== undefined) gop[k] = p; }
    else if (o === p) { if (q !== undefined) gop[k] = q; }
    else if (o === q) { if (p !== undefined) gop[k] = p; }
    else { xung.push(k); gop[k] = '<<<<<<< HEAD\n' + (p || '') + (p && !/\n$/.test(p) ? '\n' : '') + '=======\n' + (q || '') + (q && !/\n$/.test(q) ? '\n' : '') + '>>>>>>> ' + nh + '\n'; }
  });
  datCayLamViec(kho, may, SA, gop);
  if (xung.length) {
    kho.chiMuc = JSON.parse(JSON.stringify(gop)); xung.forEach(function (k) { kho.chiMuc[k] = SA[k]; });
    Object.keys(kho.chiMuc).forEach(function (k) { if (kho.chiMuc[k] === undefined) delete kho.chiMuc[k]; });
    kho.gop = hB;
    return { loi: xung.map(function (k) { return 'CONFLICT (content): Merge conflict in ' + k; }).join('\n') + '\nAutomatic merge failed; fix conflicts and then commit the result.', phu: 'Hai nhánh cùng sửa một chỗ. Mở tệp (nano ' + xung[0] + '), giữ bản đúng, xoá các dòng đánh dấu, rồi git add và git commit.' };
  }
  kho.chiMuc = gop;
  var hm = taoCommit(kho, may, xa ? "Merge remote-tracking branch '" + nh + "'" : "Merge branch '" + nh + "'", [hA, hB]);
  return { ra: "Merge made by the 'ort' strategy.", phu: 'Đã tự gộp được vì hai nhánh sửa ở những chỗ khác nhau (commit gộp ' + hm.slice(0, 7) + ').' };
}
function taoCommit(kho, may, loi, cha) {
  kho.dem = (kho.dem || 0) + 1;
  var anh = JSON.parse(JSON.stringify(kho.chiMuc));
  var h = bamNgan(JSON.stringify(anh) + loi + (cha || []).join() + kho.dem + (may.cauHinh['user.name'] || ''));
  kho.commit[h] = { h: h, loi: loi, cha: cha, anh: anh, tac_gia: may.cauHinh['user.name'] || 'Bạn', so: kho.dem };
  kho.nhanh[kho.HEAD] = h;
  return h;
}
function datCayLamViec(kho, may, anhCu, anhMoi) {
  /* đổi các tệp đang theo dõi từ ảnh cũ sang ảnh mới (tệp chưa theo dõi giữ nguyên) */
  Object.keys(anhCu).forEach(function (k) { if (anhMoi[k] === undefined) { var c = chaCua(may, kho.goc + '/' + k); if (c.cha) delete c.cha.con[c.ten]; } });
  Object.keys(anhMoi).forEach(function (k) {
    var ds = k.split('/'), duong = kho.goc;
    for (var i = 0; i < ds.length - 1; i++) { duong += '/' + ds[i]; var c = chaCua(may, duong); if (!c.cha.con[c.ten]) c.cha.con[c.ten] = { loai: 'd', con: {} }; }
    ghiTep(may, kho.goc + '/' + k, anhMoi[k], false);
  });
}
function soDong(a, b) {
  /* so sánh hai bản theo dòng (LCS nhỏ) → các dòng có dấu + - */
  var x = a === undefined ? [] : a.split('\n'), y = b === undefined ? [] : b.split('\n');
  if (x.length * y.length > 40000) return ['- (tệp lớn, bỏ qua so sánh chi tiết)'];
  var m = x.length, n = y.length, L = [];
  for (var i = 0; i <= m; i++) { L.push(new Array(n + 1).fill(0)); }
  for (i = m - 1; i >= 0; i--) for (var j = n - 1; j >= 0; j--) L[i][j] = x[i] === y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  var ra = []; i = 0; j = 0;
  while (i < m || j < n) {
    if (i < m && j < n && x[i] === y[j]) { ra.push(' ' + x[i]); i++; j++; }
    else if (j < n && (i >= m || L[i][j + 1] >= L[i + 1][j])) { ra.push('+' + y[j]); j++; }
    else { ra.push('-' + x[i]); i++; }
  }
  return ra;
}
var DU_AN_MAU = {
  'README.md': '# Hộp thư mẫu\n\nDự án tập: trang gửi phản ánh.\n\n## Chạy thử\n\nnpm install\nnpm run dev\n',
  'package.json': '{\n  "name": "hop-thu-mau",\n  "version": "1.0.0",\n  "scripts": {\n    "dev": "vite",\n    "build": "tsc && vite build",\n    "test": "node --test"\n  }\n}\n',
  '.gitignore': 'node_modules/\n.env\ndist/\nbuglogs/\n',
  'src/App.tsx': 'export default function App() {\n  return <h1>Hộp thư mẫu</h1>;\n}\n',
  'src/main.tsx': "import App from './App';\n",
  'server/index.js': "const express = require('express');\nconst app = express();\napp.listen(4000);\n"
};

function lenhGit(may, a, ghi) {
  var con = a[0], kho = khoCua(may);
  if (!con) return { ra: 'usage: git <lệnh> [<tham số>]\nCác lệnh có trong bản thử: init clone status add commit log diff restore rm branch switch checkout merge check-ignore remote fetch pull push rev-list config' };
  if (con === '--version' || con === 'version') return { ra: 'git version 2.47.0 (bản thử)' };
  if (con === 'config') {
    var i = a.indexOf('--global') >= 0 ? a.indexOf('--global') + 1 : 1;
    if (a[i] && a[i + 1] !== undefined) { may.cauHinh[a[i]] = a[i + 1]; return { ra: '' }; }
    if (a[i]) return may.cauHinh[a[i]] !== undefined ? { ra: may.cauHinh[a[i]] } : { ma: 1, ra: '' };
    if (a.indexOf('--list') >= 0 || a.indexOf('-l') >= 0) return { ra: Object.keys(may.cauHinh).map(function (k) { return k + '=' + may.cauHinh[k]; }).join('\n') };
    return { loi: 'usage: git config --global <tên> <giá trị>' };
  }
  if (con === 'init') {
    var g = may.cwd;
    if (may.kho[g]) return { ra: 'Reinitialized existing Git repository in ' + g + '/.git/' };
    var nut = timNut(may, g); nut.con['.git'] = { loai: 'd', con: {} };
    may.kho[g] = { goc: g, commit: {}, nhanh: { main: null }, HEAD: 'main', chiMuc: {}, dem: 0, xa: {}, xaNhanh: {}, theoDoi: {} };
    return { ra: 'Initialized empty Git repository in ' + g + '/.git/', phu: 'Thư mục này giờ là một kho git (có thư mục ẩn .git). Mọi lịch sử nằm trong đó.' };
  }
  if (con === 'clone') {
    var url = a[1]; if (!url) return { loi: 'fatal: thiếu địa chỉ kho. Ví dụ: git clone https://example.com/hop-thu-mau.git' };
    var ten = a[2] || url.replace(/\/+$/, '').split('/').pop().replace(/\.git$/, '');
    if (!tenHopLe(ten)) return { loi: 'fatal: tên thư mục không hợp lệ' };
    var dich = tachDuong(may, ten);
    if (timNut(may, dich)) return { loi: "fatal: destination path '" + ten + "' already exists and is not an empty directory." };
    var c = chaCua(may, dich); c.cha.con[c.ten] = { loai: 'd', con: { '.git': { loai: 'd', con: {} } } };
    var k2 = may.kho[dich] = { goc: dich, commit: {}, nhanh: { main: null }, HEAD: 'main', chiMuc: {}, dem: 0, xa: { origin: url }, xaNhanh: {}, theoDoi: { main: 'origin/main' } };
    var lop = [['README.md', '.gitignore', 'package.json'], ['src/App.tsx', 'src/main.tsx'], ['server/index.js']], loiC = ['Khởi tạo dự án', 'Thêm giao diện React', 'Thêm máy chủ Express'];
    lop.forEach(function (ds, j) { ds.forEach(function (t) { k2.chiMuc[t] = DU_AN_MAU[t]; }); taoCommit(k2, may, loiC[j], k2.nhanh.main ? [k2.nhanh.main] : []); });
    datCayLamViec(k2, may, {}, k2.chiMuc);
    k2.xaNhanh['origin/main'] = k2.nhanh.main;
    if (may.dongNghiep) k2.choKeo = true;
    return { ra: "Cloning into '" + ten + "'...\nReceiving objects: 100% (9/9), done.", phu: 'Đã chép cả dự án lẫn toàn bộ lịch sử về máy (bản thử: không tải gì thật). Gõ cd ' + ten + ' để vào.' };
  }
  if (!kho) return { loi: 'fatal: not a git repository (or any of the parent directories): .git', phu: 'Thư mục này chưa phải kho git. Vào đúng thư mục dự án, hoặc gõ git init để tạo kho.' };
  var tt, ra = [];
  switch (con) {
    case 'status':
      tt = trangThaiGit(kho, may);
      ra.push('On branch ' + kho.HEAD);
      var tdS = kho.theoDoi && kho.theoDoi[kho.HEAD], hS = tdS && kho.xaNhanh[tdS];
      if (hS && kho.nhanh[kho.HEAD]) {
        var lS = lechNhau(kho, kho.nhanh[kho.HEAD], hS), soC = function (n) { return n + ' commit' + (n > 1 ? 's' : ''); };
        if (!lS.truoc && !lS.sau) ra.push("Your branch is up to date with '" + tdS + "'.");
        else if (!lS.sau) ra.push("Your branch is ahead of '" + tdS + "' by " + soC(lS.truoc) + '.\n  (use "git push" to publish your local commits)');
        else if (!lS.truoc) ra.push("Your branch is behind '" + tdS + "' by " + soC(lS.sau) + ', and can be fast-forwarded.\n  (use "git pull" to update your local branch)');
        else ra.push("Your branch and '" + tdS + "' have diverged,\nand have " + lS.truoc + ' and ' + lS.sau + ' different commits each, respectively.');
      }
      if (kho.gop) ra.push('You have unmerged paths.\n  (fix conflicts and run "git commit")');
      if (!kho.nhanh[kho.HEAD]) ra.push('\nNo commits yet');
      if (tt.san.length) { ra.push('\nChanges to be committed:'); tt.san.forEach(function (x) { ra.push('\t' + (x.kieu + ':').padEnd(12) + x.k); }); }
      if (tt.chua.length) { ra.push('\nChanges not staged for commit:'); tt.chua.forEach(function (x) { ra.push('\t' + (x.kieu + ':').padEnd(12) + x.k); }); }
      if (tt.la.length) { ra.push('\nUntracked files:'); tt.la.forEach(function (x) { ra.push('\t' + x); }); }
      if (!tt.san.length && !tt.chua.length && !tt.la.length) ra.push((hS ? '\n' : '') + 'nothing to commit, working tree clean');
      var giai = [];
      if (tt.san.length) giai.push('đã chuẩn bị commit ' + tt.san.length + ' tệp');
      if (tt.chua.length) giai.push(tt.chua.length + ' tệp đã sửa nhưng chưa git add');
      if (tt.la.length) giai.push(tt.la.length + ' tệp mới git chưa theo dõi');
      return { ra: ra.join('\n'), phu: (giai.length ? 'Nghĩa là: ' + giai.join('; ') + '.' : 'Nghĩa là: mọi thứ đã được lưu vào lịch sử.') + (hS ? ' Dòng “' + tdS + '” so với lần git fetch gần nhất, không phải với GitHub ngay lúc này.' : '') };
    case 'add':
      var ep = a.indexOf('-f') >= 0 || a.indexOf('--force') >= 0;
      var duong = a.slice(1).filter(function (x) { return x.charAt(0) !== '-' || x === '-A'; });
      if (!duong.length) return { loi: 'Nothing specified, nothing added.', phu: 'Ghi rõ tệp cần thêm, ví dụ git add index.html, hoặc git add . để thêm tất cả.' };
      tt = trangThaiGit(kho, may);
      var biChan = [], dem = 0;
      for (var x = 0; x < duong.length; x++) {
        var tuyet = duong[x] === '-A' ? kho.goc : tachDuong(may, duong[x]);
        if (tuyet !== kho.goc && tuyet.indexOf(kho.goc + '/') !== 0) return { loi: "fatal: '" + duong[x] + "' is outside repository" };
        var rel = tuyet === kho.goc ? '' : tuyet.slice(kho.goc.length + 1);
        var nutX = timNut(may, tuyet);
        var tatCa = Object.keys(tt.W).concat(Object.keys(kho.chiMuc)).filter(function (k, i, s) { return s.indexOf(k) === i && (!rel || k === rel || k.indexOf(rel + '/') === 0); });
        if (!tatCa.length && !nutX) return { loi: "fatal: pathspec '" + duong[x] + "' did not match any files" };
        var laMotTep = nutX && nutX.loai === 'f';
        tatCa.forEach(function (k) {
          var bq = biBoQua(tt.luat, k);
          if (bq && kho.chiMuc[k] === undefined && !ep) { if (laMotTep) biChan.push(k); return; }
          /* chỉ đếm tệp thật sự đổi so với khu chuẩn bị, để câu báo khớp với git status */
          if (tt.W[k] === kho.chiMuc[k]) return;
          if (tt.W[k] === undefined) delete kho.chiMuc[k]; else kho.chiMuc[k] = tt.W[k];
          dem++;
        });
      }
      if (biChan.length) return { loi: 'The following paths are ignored by one of your .gitignore files:\n' + biChan.join('\n') + '\nhint: Use -f if you really want to add them.', phu: 'Git từ chối vì tệp này nằm trong .gitignore: đúng như mong muốn với .env hay buglogs/. Đừng dùng -f cho tệp bí mật.' };
      return { ra: '', phu: dem ? 'Đã đưa ' + dem + ' thay đổi vào khu chuẩn bị (staging). Gõ git status để xem.' : 'Không có thay đổi nào để thêm.' };
    case 'rm':
      if (a.indexOf('--cached') >= 0) {
        var ds2 = a.slice(1).filter(function (x) { return x.charAt(0) !== '-'; }), da = [];
        ds2.forEach(function (p) {
          var rel2 = tachDuong(may, p).slice(kho.goc.length + 1);
          Object.keys(kho.chiMuc).forEach(function (k) { if (k === rel2 || (a.indexOf('-r') >= 0 && k.indexOf(rel2 + '/') === 0)) { delete kho.chiMuc[k]; da.push(k); } });
        });
        if (!da.length) return { loi: "fatal: pathspec '" + (ds2[0] || '') + "' did not match any files" };
        return { ra: da.map(function (k) { return "rm '" + k + "'"; }).join('\n'), phu: 'Git thôi theo dõi tệp (tệp trên máy vẫn còn). Nhớ thêm nó vào .gitignore rồi commit.' };
      }
      return { loi: 'Bản thử chỉ hỗ trợ git rm --cached <tệp>. Muốn xoá tệp thật, dùng rm rồi git add.' };
    case 'commit':
      var iM = a.indexOf('-m'), iAm = a.indexOf('-am');
      var loiCommit = iM >= 0 ? a[iM + 1] : (iAm >= 0 ? a[iAm + 1] : null);
      if (iAm >= 0 || a.indexOf('-a') >= 0) {
        tt = trangThaiGit(kho, may);
        tt.chua.forEach(function (x) { if (x.kieu === 'deleted') delete kho.chiMuc[x.k]; else kho.chiMuc[x.k] = tt.W[x.k]; });
      }
      if (loiCommit == null) return { loi: 'Bản thử cần ghi lời nhắn ngay trong lệnh: git commit -m "lời nhắn"', phu: 'Trên máy thật, thiếu -m thì git mở trình soạn thảo để bạn gõ lời nhắn.' };
      if (!String(loiCommit).trim()) return { loi: 'Aborting commit due to empty commit message.' };
      if (!may.cauHinh['user.name'] && !may.daNhacTen) { may.daNhacTen = true; }
      var H2 = anhHead(kho);
      if (kho.gop) {
        var conXung = Object.keys(kho.chiMuc).filter(function (k) { return /^<<<<<<< /m.test(kho.chiMuc[k]); });
        if (conXung.length) return { loi: 'error: Committing is not possible because you have unmerged files.\n' + conXung.join('\n'), phu: 'Mở các tệp trên, xoá các dòng <<<<<<<, =======, >>>>>>> và giữ phần đúng, rồi git add và commit lại.' };
        var hg = taoCommit(kho, may, loiCommit, [kho.nhanh[kho.HEAD], kho.gop]);
        kho.gop = null;
        return { ra: '[' + kho.HEAD + ' ' + hg.slice(0, 7) + '] ' + loiCommit, phu: 'Đã tạo commit gộp. Hai nhánh giờ đã chung một lịch sử.' };
      }
      if (giongSau(H2, kho.chiMuc)) {
        tt = trangThaiGit(kho, may);
        return { loi: tt.chua.length || tt.la.length ? 'no changes added to commit (use "git add" and/or "git commit -a")' : 'nothing to commit, working tree clean', phu: tt.chua.length || tt.la.length ? 'Bạn cần git add trước khi commit.' : '' };
      }
      var soTep = Object.keys(Object.assign({}, H2, kho.chiMuc)).filter(function (k) { return H2[k] !== kho.chiMuc[k]; }).length;
      var dau = !kho.nhanh[kho.HEAD];
      var h3 = taoCommit(kho, may, loiCommit, dau ? [] : [kho.nhanh[kho.HEAD]]);
      return { ra: '[' + kho.HEAD + (dau ? ' (root-commit)' : '') + ' ' + h3.slice(0, 7) + '] ' + loiCommit + '\n ' + soTep + ' file' + (soTep > 1 ? 's' : '') + ' changed', phu: 'Đã chụp một ảnh của dự án vào lịch sử, kèm lời nhắn của bạn.' };
    case 'log':
      var h = kho.nhanh[kho.HEAD];
      if (!h) return { loi: "fatal: your current branch '" + kho.HEAD + "' does not have any commits yet" };
      var gon = a.indexOf('--oneline') >= 0, toiDa = 50, iN = a.indexOf('-n');
      if (iN >= 0) toiDa = +a[iN + 1] || 50;
      var thamL = a.slice(1).filter(function (x, i, s) { return x.charAt(0) !== '-' && s[i - 1] !== '-n'; })[0], boL = {};
      if (thamL) {
        var mL = thamL.match(/^(.*?)\.\.(.*)$/), dauL = giaiRef(kho, mL ? (mL[2] || 'HEAD') : thamL);
        if (dauL === undefined || (mL && giaiRef(kho, mL[1] || 'HEAD') === undefined)) return { loi: "fatal: ambiguous argument '" + thamL + "': unknown revision or path not in the working tree." };
        if (mL) boL = toTien(kho, giaiRef(kho, mL[1] || 'HEAD'));
        h = dauL;
      }
      var thay = {}, hang = [h], ds3 = [];
      while (hang.length && ds3.length < toiDa) {
        hang.sort(function (p, q) { return kho.commit[q].so - kho.commit[p].so; });
        var c3 = kho.commit[hang.shift()]; if (thay[c3.h] || boL[c3.h]) continue; thay[c3.h] = 1; ds3.push(c3);
        (c3.cha || []).forEach(function (p) { hang.push(p); });
      }
      var nhanCua = {}; Object.keys(kho.nhanh).forEach(function (b) { var hh = kho.nhanh[b]; if (hh) (nhanCua[hh] = nhanCua[hh] || []).push(b === kho.HEAD ? 'HEAD -> ' + b : b); });
      Object.keys(kho.xaNhanh || {}).forEach(function (b) { var hh = kho.xaNhanh[b]; if (hh) (nhanCua[hh] = nhanCua[hh] || []).push(b); });
      if (!ds3.length) return { ra: '', phu: 'Không có commit nào trong khoảng ' + thamL + '.' };
      return { ra: ds3.map(function (c4) {
        var nh = nhanCua[c4.h] ? ' (' + nhanCua[c4.h].join(', ') + ')' : '';
        return gon ? c4.h.slice(0, 7) + nh + ' ' + c4.loi : 'commit ' + c4.h + nh + (c4.cha.length > 1 ? '\nMerge: ' + c4.cha.map(function (p) { return p.slice(0, 7); }).join(' ') : '') + '\nAuthor: ' + c4.tac_gia + '\n\n    ' + c4.loi + '\n';
      }).join('\n') };
    case 'diff':
      var daSan = a.indexOf('--staged') >= 0 || a.indexOf('--cached') >= 0;
      var refD = a.slice(1).filter(function (x) { return x.charAt(0) !== '-'; }), capD = null;
      if (refD.length === 1 && refD[0].indexOf('...') >= 0) return { loi: 'Bản thử chưa có git diff A...B. Dùng git diff A B, ví dụ git diff main origin/main' };
      if (refD.length === 1 && refD[0].indexOf('..') > 0) refD = refD[0].split('..');
      if (refD.length === 2) {
        var dA = giaiRef(kho, refD[0]), dB = giaiRef(kho, refD[1]);
        if (dA === undefined || dB === undefined) return { loi: "fatal: ambiguous argument '" + (dA === undefined ? refD[0] : refD[1]) + "': unknown revision or path not in the working tree." };
        capD = [kho.commit[dA].anh, kho.commit[dB].anh];
      }
      tt = trangThaiGit(kho, may);
      var trai = capD ? capD[0] : (daSan ? anhHead(kho) : kho.chiMuc), phai = capD ? capD[1] : (daSan ? kho.chiMuc : tt.W);
      Object.keys(Object.assign({}, trai, phai)).sort().forEach(function (k) {
        if (!daSan && !capD && trai[k] === undefined) return;
        if (trai[k] === phai[k]) return;
        ra.push('diff --git a/' + k + ' b/' + k);
        ra.push('--- ' + (trai[k] === undefined ? '/dev/null' : 'a/' + k));
        ra.push('+++ ' + (phai[k] === undefined ? '/dev/null' : 'b/' + k));
        soDong(trai[k], phai[k]).forEach(function (d) { if (d.charAt(0) !== ' ') ra.push(d); });
      });
      return { ra: ra.join('\n'), phu: ra.length ? 'Dòng + là thêm vào, dòng - là bỏ đi.' : (capD ? 'Hai bản giống hệt nhau.' : (daSan ? 'Chưa có gì trong khu chuẩn bị.' : 'Không có thay đổi nào chưa git add.')) };
    case 'restore':
      var stg = a.indexOf('--staged') >= 0, ds4 = a.slice(1).filter(function (x) { return x.charAt(0) !== '-'; });
      if (!ds4.length) return { loi: 'fatal: you must specify path(s) to restore' };
      tt = trangThaiGit(kho, may);
      var H4 = anhHead(kho);
      for (var y = 0; y < ds4.length; y++) {
        var t4 = tachDuong(may, ds4[y]), r4 = t4 === kho.goc ? '' : t4.slice(kho.goc.length + 1);
        var khop = Object.keys(Object.assign({}, kho.chiMuc, H4)).filter(function (k) { return !r4 || k === r4 || k.indexOf(r4 + '/') === 0; });
        if (!khop.length) return { loi: "error: pathspec '" + ds4[y] + "' did not match any file(s) known to git" };
        khop.forEach(function (k) {
          if (stg) { if (H4[k] === undefined) delete kho.chiMuc[k]; else kho.chiMuc[k] = H4[k]; }
          else if (kho.chiMuc[k] !== undefined) ghiTep(may, kho.goc + '/' + k, kho.chiMuc[k], false);
        });
      }
      return { ra: '', phu: stg ? 'Đã đưa tệp ra khỏi khu chuẩn bị (nội dung trên máy giữ nguyên).' : 'Đã bỏ các sửa đổi chưa git add, tệp trở lại như lần add/commit gần nhất.' };
    case 'branch':
      var ds5 = a.slice(1);
      if (!ds5.length) return { ra: Object.keys(kho.nhanh).filter(function (b) { return kho.nhanh[b] || b === kho.HEAD; }).sort().map(function (b) { return (b === kho.HEAD ? '* ' : '  ') + b; }).join('\n') };
      if (ds5[0] === '-a' || ds5[0] === '-r' || ds5[0] === '--all' || ds5[0] === '--remotes') {
        var chiXa = ds5[0] === '-r' || ds5[0] === '--remotes';
        var dsB = chiXa ? [] : Object.keys(kho.nhanh).filter(function (b) { return kho.nhanh[b] || b === kho.HEAD; }).sort().map(function (b) { return (b === kho.HEAD ? '* ' : '  ') + b; });
        Object.keys(kho.xaNhanh || {}).sort().forEach(function (r) { dsB.push('  ' + (chiXa ? '' : 'remotes/') + r); });
        return { ra: dsB.join('\n'), phu: 'Dòng có origin/ là bản sao nhánh trên kho từ xa, tính tới lần git fetch gần nhất.' };
      }
      if (ds5[0].charAt(0) === '-' && ds5[0] !== '-d' && ds5[0] !== '-D') return { loi: 'Bản thử hỗ trợ: git branch, git branch -a, git branch <tên>, git branch -d <tên>' };
      if (ds5[0] === '-d' || ds5[0] === '-D') {
        var bx = ds5[1];
        if (!kho.nhanh.hasOwnProperty(bx)) return { loi: "error: branch '" + bx + "' not found." };
        if (bx === kho.HEAD) return { loi: "error: Cannot delete branch '" + bx + "' checked out" };
        if (ds5[0] === '-d' && kho.nhanh[bx] && !toTien(kho, kho.nhanh[kho.HEAD])[kho.nhanh[bx]]) return { loi: "error: The branch '" + bx + "' is not fully merged.", phu: 'Nhánh này còn commit chưa gộp vào nhánh hiện tại. Gộp trước (git merge ' + bx + ') rồi hãy xoá.' };
        delete kho.nhanh[bx]; return { ra: 'Deleted branch ' + bx + '.' };
      }
      if (!/^[\w.\-\/]{1,60}$/.test(ds5[0])) return { loi: "fatal: '" + ds5[0] + "' is not a valid branch name" };
      if (!kho.nhanh[kho.HEAD]) return { loi: "fatal: Not a valid object name: '" + kho.HEAD + "'.", phu: 'Cần ít nhất một commit trước khi tạo nhánh.' };
      if (kho.nhanh.hasOwnProperty(ds5[0])) return { loi: "fatal: a branch named '" + ds5[0] + "' already exists" };
      kho.nhanh[ds5[0]] = kho.nhanh[kho.HEAD];
      return { ra: '', phu: 'Đã tạo nhánh ' + ds5[0] + ' (chưa chuyển sang). Gõ git switch ' + ds5[0] + ' để sang.' };
    case 'switch': case 'checkout':
      var moi = a.indexOf('-c') >= 0 || a.indexOf('-b') >= 0;
      var tenN = a.slice(1).filter(function (x) { return x.charAt(0) !== '-'; })[0];
      if (!tenN) return { loi: 'fatal: thiếu tên nhánh' };
      if (moi) {
        if (kho.nhanh.hasOwnProperty(tenN) && kho.nhanh[tenN]) return { loi: "fatal: a branch named '" + tenN + "' already exists" };
        if (!/^[\w.\-\/]{1,60}$/.test(tenN)) return { loi: "fatal: '" + tenN + "' is not a valid branch name" };
        kho.nhanh[tenN] = kho.nhanh[kho.HEAD]; kho.HEAD = tenN;
        return { ra: "Switched to a new branch '" + tenN + "'", phu: 'Bạn đang ở nhánh mới. Commit từ giờ chỉ nằm trên nhánh này cho tới khi gộp.' };
      }
      if (!kho.nhanh.hasOwnProperty(tenN)) return { loi: "fatal: invalid reference: " + tenN, phu: 'Chưa có nhánh này. Muốn tạo mới thì thêm -c: git switch -c ' + tenN };
      if (tenN === kho.HEAD) return { ra: "Already on '" + tenN + "'" };
      tt = trangThaiGit(kho, may);
      if (tt.san.length || tt.chua.length) return { loi: 'error: Your local changes to the following files would be overwritten by checkout:\n\t' + tt.san.concat(tt.chua).map(function (x) { return x.k; }).join('\n\t') + '\nPlease commit your changes or stash them before you switch branches.', phu: 'Commit (hoặc bỏ) các thay đổi đang dở rồi mới đổi nhánh.' };
      var cu5 = anhHead(kho); kho.HEAD = tenN; var moi5 = anhHead(kho);
      datCayLamViec(kho, may, cu5, moi5); kho.chiMuc = JSON.parse(JSON.stringify(moi5));
      return { ra: "Switched to branch '" + tenN + "'" };
    case 'merge':
      var nh = a.slice(1).filter(function (x) { return x.charAt(0) !== '-'; })[0], hG = nh && nh !== 'HEAD' ? giaiRef(kho, nh) : undefined;
      if (!nh || hG === undefined) return { loi: 'merge: ' + (nh || '') + ' - not something we can merge', phu: nh && /^origin\//.test(nh) ? 'Chưa có ' + nh + ' trên máy. Gõ git fetch trước.' : 'Gõ git branch -a để xem các nhánh có thể gộp.' };
      return gopVao(kho, may, nh, hG);
    case 'check-ignore':
      var p7 = a.filter(function (x) { return x.charAt(0) !== '-'; })[1];
      if (!p7) return { loi: 'fatal: no path specified' };
      var r7 = tachDuong(may, p7).slice(kho.goc.length + 1), L7 = biBoQua(luatBoQua(kho, may), r7);
      if (!L7) {
        var ten7 = r7.split('/').pop(), phD = null;
        luatBoQua(kho, may).forEach(function (L) { if (L.phuDinh && (L.neo ? L.re.test(r7) : L.re.test(ten7))) phD = L; });
        return { ma: 1, ra: '', phu: phD ? 'Dòng ' + phD.dong + ' (' + phD.goc + ') cho git theo dõi lại ' + p7 + ', dù dòng trước đó có chặn.' : 'Không có dòng nào ra lệnh bỏ qua ' + p7 + ': git sẽ theo dõi nó nếu bạn git add.' };
      }
      return { ra: (a.indexOf('-v') >= 0 ? '.gitignore:' + L7.dong + ':' + L7.goc + '\t' : '') + p7, phu: 'Git bỏ qua ' + p7 + ' nhờ dòng ' + L7.dong + ' của .gitignore.' };
    case 'remote':
      if (a[1] === 'add' && a[2] && a[3]) { kho.xa[a[2]] = a[3]; return { ra: '' }; }
      if (a[1] === '-v' || !a[1]) return { ra: Object.keys(kho.xa).map(function (r) { return r + '\t' + kho.xa[r] + ' (fetch)\n' + r + '\t' + kho.xa[r] + ' (push)'; }).join('\n') };
      return { loi: 'Bản thử hỗ trợ: git remote -v, git remote add origin <địa chỉ>' };
    case 'push':
      if (!Object.keys(kho.xa).length) return { loi: "fatal: No configured push destination.", phu: 'Cần git remote add origin <địa chỉ kho trên GitHub> trước.' };
      var thamP = a.slice(1).filter(function (x) { return x.charAt(0) !== '-'; }), datTD = a.indexOf('-u') >= 0 || a.indexOf('--set-upstream') >= 0;
      var xaP = thamP[0] || (kho.theoDoi[kho.HEAD] ? kho.theoDoi[kho.HEAD].split('/')[0] : 'origin');
      if (!Object.prototype.hasOwnProperty.call(kho.xa, xaP)) return { loi: "fatal: '" + xaP + "' does not appear to be a git repository", phu: 'Xem các kho từ xa đang có: git remote -v' };
      var nhP = thamP[1] || kho.HEAD;
      if (!Object.prototype.hasOwnProperty.call(kho.nhanh, nhP) || !kho.nhanh[nhP]) return { loi: 'error: src refspec ' + nhP + ' does not match any', phu: 'Chưa có nhánh này, hoặc nhánh chưa có commit nào.' };
      if (!thamP[1] && !datTD && !kho.theoDoi[kho.HEAD]) return { loi: 'fatal: The current branch ' + kho.HEAD + ' has no upstream branch.\nTo push the current branch and set the remote as upstream, use\n\n    git push --set-upstream origin ' + kho.HEAD, phu: 'Lần đầu đẩy một nhánh mới: git push -u origin ' + kho.HEAD + ' (-u để những lần sau chỉ cần git push).' };
      var keyP = xaP + '/' + nhP, cuP = kho.xaNhanh[keyP], urlP = kho.xa[xaP];
      var tuChoi = function (ly) { return { loi: 'To ' + urlP + '\n ! [rejected]        ' + nhP + ' -> ' + nhP + ' (' + ly + ")\nerror: failed to push some refs to '" + urlP + "'", phu: 'Trên kho từ xa có commit mà máy bạn chưa có. Kéo về và gộp trước (git fetch rồi git merge ' + keyP + ', hoặc git pull), kiểm lại, rồi mới push.' }; };
      if (kho.choKeo && keyP === 'origin/main') return tuChoi('fetch first');
      if (cuP && !toTien(kho, kho.nhanh[nhP])[cuP]) return tuChoi('non-fast-forward');
      if (datTD) kho.theoDoi[nhP] = keyP;
      if (cuP === kho.nhanh[nhP]) return { ra: 'Everything up-to-date' };
      kho.xaNhanh[keyP] = kho.nhanh[nhP];
      return { ra: 'To ' + urlP + '\n' + (cuP ? '   ' + cuP.slice(0, 7) + '..' + kho.nhanh[nhP].slice(0, 7) + '  ' + nhP + ' -> ' + nhP : ' * [new branch]      ' + nhP + ' -> ' + nhP) + (datTD ? "\nbranch '" + nhP + "' set up to track '" + keyP + "'." : ''), phu: 'Bản thử: không gửi đi đâu. Trên máy thật, lệnh này đưa các commit lên GitHub, ai có quyền xem kho đều thấy — nên không bao giờ commit bí mật.' };
    case 'fetch':
      if (!Object.keys(kho.xa).length) return { loi: 'fatal: không có kho từ xa nào (git remote -v)' };
      if (kho.choKeo) return { ra: keoCommitDongNghiep(kho), phu: 'Đã tải commit mới của người khác về origin/main, nhưng CHƯA gộp vào nhánh của bạn. Xem lệch bao nhiêu: git rev-list --left-right --count HEAD...origin/main' };
      return { ra: '', phu: 'Không có gì mới: kho từ xa không có commit nào mà máy bạn chưa có.' };
    case 'pull':
      if (!Object.keys(kho.xa).length) return { loi: 'fatal: không có kho từ xa nào (git remote -v)' };
      var tdP = kho.theoDoi[kho.HEAD];
      if (!tdP) return { loi: 'There is no tracking information for the current branch.', phu: 'Nhánh này chưa gắn với nhánh nào trên kho từ xa. Lần đầu đẩy nhánh, dùng git push -u origin ' + kho.HEAD + '.' };
      tt = trangThaiGit(kho, may);
      if (tt.san.length || tt.chua.length) return { loi: 'error: Your local changes to the following files would be overwritten by merge:\n\t' + tt.san.concat(tt.chua).map(function (x) { return x.k; }).join('\n\t') + '\nPlease commit your changes or stash them before you merge.\nAborting' };
      var dauP = kho.choKeo && tdP === 'origin/main' ? keoCommitDongNghiep(kho) + '\n' : '';
      var kqP = gopVao(kho, may, tdP, kho.xaNhanh[tdP]);
      return kqP.loi ? { loi: dauP + kqP.loi, phu: kqP.phu } : { ra: dauP + kqP.ra, phu: 'git pull = git fetch + git merge ' + tdP + '. ' + (kqP.phu || '') };
    case 'rev-list':
      var thamR = a.slice(1).filter(function (x) { return x.charAt(0) !== '-'; })[0] || '', mR = thamR.match(/^(.+?)(\.\.\.?)(.+)$/);
      if (a.indexOf('--count') < 0 || !mR) return { loi: 'Bản thử hỗ trợ: git rev-list --left-right --count HEAD...origin/main' };
      var rA = giaiRef(kho, mR[1]), rB = giaiRef(kho, mR[3]);
      if (rA === undefined || rB === undefined) return { loi: "fatal: ambiguous argument '" + thamR + "': unknown revision or path not in the working tree.", phu: /master/.test(thamR) ? 'Kho mẫu đặt tên nhánh chính là main (dự án thật của bạn dùng master): gõ origin/main.' : 'Xem các nhánh đang có: git branch -a' };
      var lR = lechNhau(kho, rA, rB);
      if (mR[2] === '..') return { ra: String(lR.sau), phu: 'Số commit ' + mR[3] + ' có mà ' + mR[1] + ' chưa có.' };
      if (a.indexOf('--left-right') < 0) return { ra: String(lR.truoc + lR.sau) };
      return { ra: lR.truoc + '\t' + lR.sau, phu: 'Số bên trái: commit ' + mR[1] + ' có mà ' + mR[3] + ' chưa có. Số bên phải: commit ' + mR[3] + ' có mà ' + mR[1] + ' chưa có.' + (lR.sau ? ' Bên phải khác 0: bạn đang đọc mã cũ, gộp về trước đã.' : (lR.truoc ? '' : ' Hai số 0: không lệch.')) };
    case 'stash':
      return { loi: 'Bản thử chưa có git stash. Hãy commit hoặc git restore để dọn thay đổi.' };
    default:
      return { loi: "git: '" + con + "' is not a git command (trong bản thử). Gõ git để xem các lệnh có." };
  }
}

/* ----- các lệnh dòng lệnh ----- */
function tachTu(dong) {
  /* tách thành từ, giữ nguyên chữ trong nháy; nhận ra && ; | > >> */
  var ra = [], cur = '', coCur = false, i = 0, q = null;
  while (i < dong.length) {
    var c = dong.charAt(i);
    if (q) { if (c === q) q = null; else if (c === '\\' && q === '"' && i + 1 < dong.length) { cur += dong.charAt(++i); } else cur += c; i++; continue; }
    if (c === '"' || c === "'") { q = c; coCur = true; i++; continue; }
    if (c === ' ' || c === '\t') { if (coCur) { ra.push({ t: cur }); cur = ''; coCur = false; } i++; continue; }
    var hai = dong.substr(i, 2);
    if (hai === '&&' || hai === '>>' || hai === '||') { if (coCur) { ra.push({ t: cur }); cur = ''; coCur = false; } ra.push({ op: hai }); i += 2; continue; }
    if (c === ';' || c === '|' || c === '>') { if (coCur) { ra.push({ t: cur }); cur = ''; coCur = false; } ra.push({ op: c }); i++; continue; }
    cur += c; coCur = true; i++;
  }
  if (q) return { loi: 'Thiếu dấu nháy đóng ' + q };
  if (coCur) ra.push({ t: cur });
  return { tu: ra };
}
function veCay(may, duong, tienTo, ra, sau) {
  var nut = timNut(may, duong); if (!nut || nut.loai !== 'd' || sau > 6) return;
  var ten = Object.keys(nut.con).filter(function (t) { return t !== '.git'; }).sort();
  ten.forEach(function (t, i) {
    var cuoi = i === ten.length - 1, x = nut.con[t];
    ra.push(tienTo + (cuoi ? '└── ' : '├── ') + t + (x.loai === 'd' ? '/' : ''));
    if (x.loai === 'd') veCay(may, duong + '/' + t, tienTo + (cuoi ? '    ' : '│   '), ra, sau + 1);
  });
}
var LENH_CO = 'pwd ls cd mkdir touch echo cat nano rm rmdir mv cp tree clear history grep wc head tail sort whoami date node npm git code help exit';
function lenhMot(may, a, vao, ghi) {
  /* cờ gộp như -rn, -la, -rf được hiểu như từng cờ rời (-r -n, -l -a…) giống dòng lệnh thật */
  var ten = a[0], r = a.slice(1), thamSo = r.filter(function (x) { return x.charAt(0) !== '-' || x === '-'; });
  var co = function (f) { return r.some(function (x) { return x === f || (f.length === 2 && /^-[a-zA-Z]{2,}$/.test(x) && x.indexOf(f.charAt(1)) > 0); }); };
  var nut, duong, ra = [];
  switch (ten) {
    case 'help': return { ra: 'Các lệnh có trong bản thử:\n  ' + LENH_CO.split(' ').join('  ') + '\nPhím ↑ ↓ để gọi lại lệnh cũ, Tab để điền nốt tên tệp.' };
    case 'pwd': return { ra: may.cwd };
    case 'whoami': return { ra: 'ban' };
    case 'date': return { ra: new Date().toString() };
    case 'clear': return { xoa: true };
    case 'exit': return { ra: '', phu: 'Trong bản thử không thoát được, cứ gõ tiếp nhé.' };
    case 'history': return { ra: may.lichSu.filter(function (x) { return x.charAt(0) !== '#'; }).map(function (x, i) { return String(i + 1).padStart(4) + '  ' + x; }).join('\n') };
    case 'cd':
      duong = tachDuong(may, thamSo[0] || '~'); nut = timNut(may, duong);
      if (!nut) return { loi: 'cd: ' + thamSo[0] + ': No such file or directory', phu: 'Không có thư mục này ở đây. Gõ ls để xem trong thư mục hiện tại có gì.' };
      if (nut.loai !== 'd') return { loi: 'cd: ' + thamSo[0] + ': Not a directory' };
      may.cwd = duong; return { ra: '' };
    case 'ls':
      var tat = co('-a') || co('-la') || co('-al'), dai = co('-l') || co('-la') || co('-al');
      var dsDuong = thamSo.length ? thamSo : ['.'];
      for (var i = 0; i < dsDuong.length; i++) {
        duong = tachDuong(may, dsDuong[i]); nut = timNut(may, duong);
        if (!nut) return { loi: "ls: cannot access '" + dsDuong[i] + "': No such file or directory" };
        if (nut.loai === 'f') { ra.push(dsDuong[i]); continue; }
        var tenDs = Object.keys(nut.con).sort().filter(function (t) { return tat || t.charAt(0) !== '.'; });
        if (tat) tenDs = ['.', '..'].concat(tenDs);
        if (dsDuong.length > 1) ra.push(dsDuong[i] + ':');
        if (dai) tenDs.forEach(function (t) { var x = t === '.' || t === '..' ? { loai: 'd' } : nut.con[t]; ra.push((x.loai === 'd' ? 'drwxr-xr-x' : '-rw-r--r--') + ' ban ban ' + String(x.loai === 'd' ? 4096 : new Blob([x.nd]).size).padStart(6) + ' ' + t + (x.loai === 'd' ? '/' : '')); });
        else if (tenDs.length) ra.push(tenDs.map(function (t) { return t + (t !== '.' && t !== '..' && nut.con[t].loai === 'd' ? '/' : ''); }).join('  '));
      }
      return { ra: ra.join('\n') };
    case 'tree':
      duong = tachDuong(may, thamSo[0] || '.');
      if (!timNut(may, duong)) return { loi: thamSo[0] + ' [error opening dir]' };
      ra.push(thamSo[0] || '.'); veCay(may, duong, '', ra, 0);
      return { ra: ra.join('\n') };
    case 'mkdir':
      if (!thamSo.length) return { loi: 'mkdir: missing operand' };
      for (i = 0; i < thamSo.length; i++) {
        duong = tachDuong(may, thamSo[i]);
        if (co('-p')) {
          var ds = duong.split('/').filter(Boolean), cur = may.goc;
          for (var j = 0; j < ds.length; j++) { if (!tenHopLe(ds[j])) return { loi: 'mkdir: tên không hợp lệ' }; if (!cur.con[ds[j]]) cur.con[ds[j]] = { loai: 'd', con: {} }; else if (cur.con[ds[j]].loai !== 'd') return { loi: 'mkdir: ' + ds[j] + ' là tệp' }; cur = cur.con[ds[j]]; }
          continue;
        }
        var c = chaCua(may, duong);
        if (!c.cha || c.cha.loai !== 'd') return { loi: "mkdir: cannot create directory '" + thamSo[i] + "': No such file or directory", phu: 'Thư mục cha chưa có. Thêm -p để tạo cả đường: mkdir -p ' + thamSo[i] };
        if (c.cha.con[c.ten]) return { loi: "mkdir: cannot create directory '" + thamSo[i] + "': File exists" };
        if (!tenHopLe(c.ten)) return { loi: 'mkdir: tên không hợp lệ' };
        c.cha.con[c.ten] = { loai: 'd', con: {} };
      }
      return { ra: '' };
    case 'touch':
      if (!thamSo.length) return { loi: 'touch: missing file operand' };
      for (i = 0; i < thamSo.length; i++) { duong = tachDuong(may, thamSo[i]); if (!timNut(may, duong)) { var e = ghiTep(may, duong, '', false); if (e) return { loi: 'touch: ' + e }; } }
      return { ra: '' };
    case 'echo': return { ra: r.filter(function (x) { return x !== '-e'; }).join(' ').replace(/\$HOME/g, NHA).replace(/\$USER/g, 'ban') };
    case 'cat':
      if (!thamSo.length) return { ra: vao || '' };
      for (i = 0; i < thamSo.length; i++) {
        nut = timNut(may, tachDuong(may, thamSo[i]));
        if (!nut) return { loi: 'cat: ' + thamSo[i] + ': No such file or directory' };
        if (nut.loai === 'd') return { loi: 'cat: ' + thamSo[i] + ': Is a directory' };
        ra.push(nut.nd.replace(/\n$/, ''));
      }
      return { ra: ra.join('\n') };
    case 'nano': case 'vim': case 'vi': case 'code':
      if (ten === 'code' && (!thamSo.length || thamSo[0] === '.')) return { ra: '', phu: 'Trên máy thật, lệnh này mở VS Code ở thư mục hiện tại. Trong bản thử, dùng nano <tệp> để sửa tệp.' };
      if (!thamSo[0]) return { loi: ten + ': cần tên tệp, ví dụ nano index.html' };
      duong = tachDuong(may, thamSo[0]); nut = timNut(may, duong);
      if (nut && nut.loai === 'd') return { loi: ten + ': ' + thamSo[0] + ' là thư mục' };
      var c2 = chaCua(may, duong); if (!c2.cha) return { loi: ten + ': không có thư mục chứa ' + thamSo[0] };
      return { soan: duong, nd: nut ? nut.nd : '' };
    case 'rm':
      if (!thamSo.length) return { loi: 'rm: missing operand' };
      var deQuy = co('-r') || co('-rf') || co('-fr') || co('-R');
      for (i = 0; i < thamSo.length; i++) {
        duong = tachDuong(may, thamSo[i]);
        if (duong === '/' || duong === NHA || duong === '/home') return { loi: "rm: refusing to remove '" + thamSo[i] + "'", phu: 'Bản thử chặn xoá cả thư mục nhà. Trên máy thật, rm -rf ở sai chỗ là mất sạch, không có thùng rác.' };
        nut = timNut(may, duong);
        if (!nut) { if (co('-f') || co('-rf') || co('-fr')) continue; return { loi: "rm: cannot remove '" + thamSo[i] + "': No such file or directory" }; }
        if (nut.loai === 'd' && !deQuy) return { loi: "rm: cannot remove '" + thamSo[i] + "': Is a directory", phu: 'Xoá thư mục cần -r (và hãy chắc chắn: không có thùng rác).' };
        var c3 = chaCua(may, duong); delete c3.cha.con[c3.ten];
        if (may.kho[duong]) delete may.kho[duong];
        if (may.cwd === duong || may.cwd.indexOf(duong + '/') === 0) may.cwd = c3.cha === may.goc ? '/' : duong.slice(0, duong.lastIndexOf('/'));
      }
      return { ra: '' };
    case 'rmdir':
      duong = tachDuong(may, thamSo[0]); nut = timNut(may, duong);
      if (!nut || nut.loai !== 'd') return { loi: "rmdir: failed to remove '" + (thamSo[0] || '') + "': No such directory" };
      if (Object.keys(nut.con).length) return { loi: "rmdir: failed to remove '" + thamSo[0] + "': Directory not empty" };
      var c4 = chaCua(may, duong); delete c4.cha.con[c4.ten]; return { ra: '' };
    case 'mv': case 'cp':
      if (thamSo.length < 2) return { loi: ten + ': missing destination file operand' };
      var nguon = tachDuong(may, thamSo[0]), dich = tachDuong(may, thamSo[1]);
      nut = timNut(may, nguon);
      if (!nut) return { loi: ten + ": cannot stat '" + thamSo[0] + "': No such file or directory" };
      if (nut.loai === 'd' && ten === 'cp' && !co('-r')) return { loi: "cp: -r not specified; omitting directory '" + thamSo[0] + "'" };
      var nDich = timNut(may, dich);
      if (nDich && nDich.loai === 'd') dich = dich + '/' + nguon.split('/').pop();
      if (dich === nguon || dich.indexOf(nguon + '/') === 0) return { loi: ten + ': không thể chuyển một thư mục vào chính nó' };
      var c5 = chaCua(may, dich); if (!c5.cha || c5.cha.loai !== 'd') return { loi: ten + ": cannot move to '" + thamSo[1] + "': No such file or directory" };
      c5.cha.con[c5.ten] = ten === 'cp' ? JSON.parse(JSON.stringify(nut)) : nut;
      if (ten === 'mv') { var c6 = chaCua(may, nguon); delete c6.cha.con[c6.ten]; }
      return { ra: '' };
    case 'grep':
      var mau = thamSo[0]; if (mau == null) return { loi: 'usage: grep [-i] [-n] mẫu [tệp...]' };
      var hoa = co('-i'), soD = co('-n'), re;
      try { re = new RegExp(mau.replace(/[.*+?^${}()|[\]\\]/g, function (x) { return x === '.' || x === '*' ? x : '\\' + x; }), hoa ? 'i' : ''); } catch (x) { re = new RegExp(mau.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), hoa ? 'i' : ''); }
      var tepDs = thamSo.slice(1), nhieu = tepDs.length > 1 || co('-r');
      var nguonDs = [];
      if (!tepDs.length && vao != null) nguonDs.push({ ten: '', nd: vao });
      tepDs.forEach(function (t) {
        var d = tachDuong(may, t), x = timNut(may, d);
        if (!x) { ra.push('grep: ' + t + ': No such file or directory'); return; }
        if (x.loai === 'd') { if (co('-r')) { var all = moiTep(may, x); Object.keys(all).forEach(function (k) { nguonDs.push({ ten: t.replace(/\/$/, '') + '/' + k, nd: all[k] }); }); } else ra.push('grep: ' + t + ': Is a directory'); return; }
        nguonDs.push({ ten: t, nd: x.nd });
      });
      var thay2 = 0;
      nguonDs.forEach(function (s) { s.nd.split('\n').forEach(function (l, k) { if (re.test(l)) { thay2++; ra.push((nhieu && s.ten ? s.ten + ':' : '') + (soD ? (k + 1) + ':' : '') + l); } }); });
      return { ra: ra.join('\n'), ma: thay2 ? 0 : 1 };
    case 'wc': case 'head': case 'tail': case 'sort':
      var vb = vao;
      if (thamSo.length && !/^\d+$/.test(thamSo[thamSo.length - 1])) { nut = timNut(may, tachDuong(may, thamSo[thamSo.length - 1])); if (!nut || nut.loai !== 'f') return { loi: ten + ': ' + thamSo[thamSo.length - 1] + ': No such file' }; vb = nut.nd; }
      vb = vb || '';
      var dongs = vb.replace(/\n$/, '').split('\n'); if (vb === '') dongs = [];
      if (ten === 'wc') return { ra: co('-l') ? String(dongs.length) : dongs.length + ' ' + vb.split(/\s+/).filter(Boolean).length + ' ' + new Blob([vb]).size };
      if (ten === 'sort') return { ra: dongs.slice().sort().join('\n') };
      var iN = r.indexOf('-n'), soN = iN >= 0 ? +r[iN + 1] || 10 : 10;
      return { ra: (ten === 'head' ? dongs.slice(0, soN) : dongs.slice(-soN)).join('\n') };
    case 'node':
      if (co('-v') || co('--version')) return { ra: 'v22.11.0' };
      if (!thamSo[0]) return { loi: 'Bản thử không có chế độ gõ node tương tác. Viết mã vào tệp rồi chạy: node ten-tep.js' };
      nut = timNut(may, tachDuong(may, thamSo[0]));
      if (!nut || nut.loai !== 'f') return { loi: "Error: Cannot find module '" + tachDuong(may, thamSo[0]) + "'" };
      return { node: nut.nd };
    case 'npm':
      if (co('-v') || co('--version')) return { ra: '10.9.0' };
      var pk = timNut(may, may.cwd + '/package.json');
      if (r[0] === 'init') {
        if (pk) return { ra: 'package.json đã có sẵn.' };
        var tenDa = may.cwd.split('/').pop() || 'du-an';
        ghiTep(may, may.cwd + '/package.json', '{\n  "name": "' + tenDa + '",\n  "version": "1.0.0",\n  "scripts": {\n    "test": "node --test"\n  },\n  "dependencies": {}\n}\n', false);
        return { ra: 'Wrote to ' + may.cwd + '/package.json', phu: 'package.json là "tờ khai" của dự án: tên, các lệnh (scripts) và các gói phụ thuộc.' };
      }
      if (!pk) return { loi: 'npm error code ENOENT\nnpm error enoent Could not read package.json', phu: 'Thư mục này không có package.json. Vào đúng thư mục dự án (cd) hoặc npm init -y.' };
      var goi;
      try { goi = JSON.parse(pk.nd); } catch (x) { return { loi: 'npm error JSON.parse: package.json không phải JSON hợp lệ' }; }
      if (r[0] === 'install' || r[0] === 'i' || r[0] === 'add') {
        var ten2 = thamSo.filter(function (x) { return x !== r[0]; });
        if (!timNut(may, may.cwd + '/node_modules')) timNut(may, may.cwd).con.node_modules = { loai: 'd', con: {} };
        if (!ten2.length) return { ra: 'added ' + Object.keys(goi.dependencies || {}).length + ' packages in 1s', phu: 'Đã tải mọi gói ghi trong package.json về thư mục node_modules.' };
        goi.dependencies = goi.dependencies || {};
        ten2.forEach(function (t) { var tt2 = t.replace(/@[^@]*$/, '') || t; goi.dependencies[tt2] = '^1.0.0'; timNut(may, may.cwd + '/node_modules').con[tt2.replace('/', '__')] = { loai: 'd', con: {} }; });
        ghiTep(may, may.cwd + '/package.json', JSON.stringify(goi, null, 2) + '\n', false);
        return { ra: 'added ' + ten2.length + ' package' + (ten2.length > 1 ? 's' : '') + ' in 1s', phu: 'Bản thử: không tải gì thật, chỉ ghi tên gói vào package.json như npm vẫn làm.' };
      }
      if (r[0] === 'run' || r[0] === 'test' || r[0] === 'start') {
        var lenh2 = r[0] === 'run' ? r[1] : r[0];
        if (!lenh2) return { ra: 'Scripts có trong package.json:\n' + Object.keys(goi.scripts || {}).map(function (s) { return '  ' + s + '\n    ' + goi.scripts[s]; }).join('\n') };
        if (!goi.scripts || !goi.scripts[lenh2]) return { loi: 'npm error Missing script: "' + lenh2 + '"' };
        return { ra: '> ' + goi.name + ' ' + lenh2 + '\n> ' + goi.scripts[lenh2], phu: 'npm run chỉ là tên tắt cho lệnh ghi trong "scripts". Bản thử dừng ở đây; trên máy thật lệnh đó sẽ chạy.' };
      }
      return { loi: 'Bản thử hỗ trợ: npm -v, npm init -y, npm install <gói>, npm run <tên>, npm test' };
    case 'git': return lenhGit(may, r, ghi);
    case 'sudo': return { loi: 'sudo: bản thử không có quyền quản trị (và bạn cũng hiếm khi cần nó khi lập trình web).' };
    default:
      return { loi: ten + ': command not found', phu: 'Lệnh này chưa có trong bản thử (gõ help để xem các lệnh), hoặc bạn gõ sai chính tả.' };
  }
}
/* chạy một dòng: chuỗi lệnh nối bằng && hoặc ; và có thể chuyển hướng > >> và ống | */
function chayDong(may, dong, ghi) {
  var t = tachTu(dong);
  if (t.loi) { ghi('loi', t.loi); return Promise.resolve(); }
  var tu = t.tu, nhom = [], cur = [];
  tu.forEach(function (x) { if (x.op === '&&' || x.op === ';' || x.op === '||') { nhom.push({ ds: cur, noi: x.op }); cur = []; } else cur.push(x); });
  if (cur.length) nhom.push({ ds: cur, noi: null });
  var maTruoc = 0, i = 0;
  function tiep() {
    if (i >= nhom.length) return Promise.resolve();
    var g = nhom[i], noiTruoc = i ? nhom[i - 1].noi : null; i++;
    if (noiTruoc === '&&' && maTruoc) return tiep();
    if (noiTruoc === '||' && !maTruoc) return tiep();
    /* chia ống */
    var ong = [[]], chuyen = null;
    for (var j = 0; j < g.ds.length; j++) {
      var x = g.ds[j];
      if (x.op === '|') ong.push([]);
      else if (x.op === '>' || x.op === '>>') { var dich = g.ds[j + 1]; if (!dich || dich.op) { ghi('loi', 'cú pháp: thiếu tên tệp sau ' + x.op); maTruoc = 2; return tiep(); } chuyen = { them: x.op === '>>', tep: dich.t }; j++; }
      else ong[ong.length - 1].push(x.t);
    }
    var vao = null, k = 0;
    function buocOng() {
      if (k >= ong.length) return Promise.resolve();
      var a = ong[k++];
      if (!a.length) return buocOng();
      var kq = lenhMot(may, a, vao, ghi);
      maTruoc = kq.loi ? (kq.ma || 1) : (kq.ma || 0);
      var cuoiOng = k >= ong.length;
      if (kq.node != null) {
        return chayLuong(boModule(kq.node), [], {}, '').then(function (z) {
          var ra = z.logs.map(function (l) { return l.chu; }).join('\n');
          z.loi.forEach(function (e) { ghi('loi', (e.ten || 'Error') + ': ' + e.chu + (e.dong ? ' (dòng ' + e.dong + ')' : '')); });
          maTruoc = z.loi.length ? 1 : 0;
          if (cuoiOng) xuat(ra); else vao = ra;
          return buocOng();
        });
      }
      if (kq.xoa) ghi('xoa');
      if (kq.soan) ghi('soan', kq);
      if (kq.loi) ghi('loi', kq.loi);
      if (cuoiOng) xuat(kq.ra); else vao = kq.ra || '';
      if (kq.phu) ghi('phu', '↳ ' + kq.phu);
      return buocOng();
    }
    function xuat(s) {
      if (s == null) return;
      if (chuyen) {
        var e = ghiTep(may, tachDuong(may, chuyen.tep), s + (s === '' ? '' : '\n'), chuyen.them);
        if (e) { ghi('loi', e); maTruoc = 1; }
      } else if (s !== '') ghi('ra', s);
    }
    return buocOng().then(tiep);
  }
  return tiep();
}

/* ----- giao diện bài dòng lệnh ----- */
function veThuShell(k, n) {
  var id = k.id;
  var w = tao('div', { 'class': 'thu', id: 'thu-' + id });
  var nhan = tao('span', { 'class': 'nhan-tt', text: 'Chưa làm' });
  w.appendChild(tao('div', { 'class': 'thu-dau' }, [tao('h3', null, [tao('span', { 'class': 'tay', text: '✎' }), (k.cao ? 'Thử thách: ' : 'Thực hành: ') + 'Dòng lệnh' + (/git/.test(k.de || '') ? ' và Git' : '')]), nhan]));
  var de = tao('div', { 'class': 'thu-de' });
  String(k.de || '').split(/\n\n+/).forEach(function (x) { de.appendChild(doanChu(x)); });
  w.appendChild(de);
  var than = tao('div', { 'class': 'thu-than' });
  var trai = tao('div', { 'class': 'thu-trai' }), phai = tao('div', { 'class': 'thu-phai' });
  than.appendChild(trai); than.appendChild(phai); w.appendChild(than);

  var may = taoMayGia(k);
  var vo = tao('div', { 'class': 'vo-shell', attrs: { role: 'log', 'aria-label': 'Cửa sổ dòng lệnh' } });
  var dauNhac = tao('span', { 'class': 'dau-nhac' });
  var o = tao('input', { attrs: { type: 'text', 'aria-label': 'Gõ lệnh rồi nhấn Enter', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' } });
  var form = tao('form', null, [dauNhac, o]);
  vo.appendChild(form);
  trai.appendChild(vo);
  var soan = tao('div', { attrs: { hidden: true }, style: 'border-top:1.5px solid var(--vien);background:var(--giay)' });
  trai.appendChild(soan);
  var nutCham = tao('button', { 'class': 'nut nho', text: 'Chấm bài', attrs: { type: 'button' } });
  var nutGoiY = tao('button', { 'class': 'nut-chu', text: 'Gợi ý', attrs: { type: 'button' } });
  var nutGiai = tao('button', { 'class': 'nut-chu', text: 'Xem các lệnh mẫu', attrs: { type: 'button' } });
  var nutLai = tao('button', { 'class': 'nut-chu', text: 'Làm lại từ đầu', attrs: { type: 'button' } });
  trai.appendChild(tao('div', { 'class': 'thu-nut' }, [nutCham, nutGoiY, nutGiai, nutLai, tao('span', { 'class': 'phim', text: '↑ ↓ gọi lại lệnh · Tab điền tên' })]));
  phai.appendChild(tao('div', { 'class': 'xem-dau' }, [tao('i'), tao('i'), tao('i'), tao('span', { text: 'Thư mục và Git' })]));
  var cay = tao('pre', { style: 'margin:0;padding:10px 14px;font:13px/1.5 JetBrains Mono,monospace;white-space:pre;overflow:auto;flex:1;background:var(--giay);color:var(--muc)' });
  phai.appendChild(cay);

  var kq = tao('div', { 'class': 'thu-kq', attrs: { hidden: true, 'aria-live': 'polite' } });
  var goiY = tao('div', { 'class': 'thu-goi-y' }), giai = tao('div', { 'class': 'thu-giai', attrs: { hidden: true } });
  w.appendChild(kq); w.appendChild(goiY); w.appendChild(giai);
  var ctx = { k: k, n: n, id: id, loai: 'shell' };

  function dauNhacChu() { return 'ban@may:' + ganDuong(may, may.cwd) + '$'; }
  function dong(loai, chu) {
    if (loai === 'xoa') { $$('.dong', vo).forEach(function (x) { x.remove(); }); return; }
    if (loai === 'soan') { moSoan(chu.soan, chu.nd); return; }
    var d = tao('div', { 'class': 'dong' + (loai === 'loi' ? ' loi' : (loai === 'phu' ? ' phu' : '')), text: chu });
    vo.insertBefore(d, form);
  }
  function veCayPhai() {
    var ra = [ganDuong(may, may.cwd) === '~' ? '~ (thư mục nhà)' : '~'];
    veCay(may, NHA, '', ra, 0);
    var kho = khoCua(may);
    if (kho) {
      var tt = trangThaiGit(kho, may);
      ra.push('', 'Git · nhánh ' + kho.HEAD + ' · ' + (kho.nhanh[kho.HEAD] ? demCommit(kho) + ' commit' : 'chưa có commit'));
      if (tt.san.length) ra.push('  chuẩn bị commit: ' + tt.san.map(function (x) { return x.k; }).join(', '));
      if (tt.chua.length) ra.push('  sửa chưa add: ' + tt.chua.map(function (x) { return x.k; }).join(', '));
      if (tt.la.length) ra.push('  chưa theo dõi: ' + tt.la.join(', '));
    } else if (Object.keys(may.kho).length) ra.push('', '(đang đứng ngoài kho git)');
    cay.textContent = ra.join('\n');
    dauNhac.textContent = dauNhacChu() + ' ';
  }
  function luu() { docNgay(n).ma[id] = may.lichSu.join('\n').slice(-19000); ghiNgay(n); }
  var hangDoi = Promise.resolve();
  function go(lenh, imLang) {
    hangDoi = hangDoi.then(function () {
      if (lenh.indexOf('#ghi ') === 0) {
        try { var x = JSON.parse(lenh.slice(5)); ghiTep(may, x[0], x[1], false); } catch (e) { }
        return;
      }
      if (!imLang) { dong('', dauNhacChu() + ' ' + lenh); }
      return chayDong(may, lenh, imLang ? function (l, c) { if (l === 'xoa' && !imLang) dong(l, c); } : dong);
    }).then(function () { if (!imLang) { veCayPhai(); vo.scrollTop = vo.scrollHeight; } }).catch(function (e) { dong('loi', String(e && e.message || e)); });
    return hangDoi;
  }
  function moSoan(duong, nd) {
    xoaCon(soan);
    var ta = tao('textarea', { 'class': 'o-ma', attrs: { spellcheck: 'false', 'aria-label': 'Sửa tệp ' + duong }, style: 'min-height:160px' });
    ta.value = nd;
    function luuTep() { var e = ghiTep(may, duong, ta.value, false); if (e) { bao(e); return; } may.lichSu.push('#ghi ' + JSON.stringify([duong, ta.value])); luu(); veCayPhai(); dong('phu', '↳ Đã lưu ' + ganDuong(may, duong)); }
    ta.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) { e.preventDefault(); luuTep(); } });
    soan.appendChild(tao('div', { 'class': 'xem-dau' }, [tao('span', { text: 'nano · ' + ganDuong(may, duong) })]));
    soan.appendChild(ta);
    soan.appendChild(tao('div', { 'class': 'thu-nut' }, [
      tao('button', { 'class': 'nut nho', text: 'Lưu (Ctrl+S)', attrs: { type: 'button' }, on: { click: luuTep } }),
      tao('button', { 'class': 'nut nho phu', text: 'Lưu và đóng', attrs: { type: 'button' }, on: { click: function () { luuTep(); soan.hidden = true; o.focus(); } } }),
      tao('button', { 'class': 'nut-chu', text: 'Đóng không lưu', attrs: { type: 'button' }, on: { click: function () { soan.hidden = true; o.focus(); } } })
    ]));
    soan.hidden = false; ta.focus();
  }
  var viTri = -1;
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var lenh = o.value.trim(); o.value = ''; viTri = -1;
    if (!lenh) { dong('', dauNhacChu()); return; }
    if (lenh.charAt(0) === '#') { dong('phu', lenh); return; }
    may.lichSu.push(lenh); luu();
    go(lenh, false);
  });
  o.addEventListener('keydown', function (e) {
    var ds = may.lichSu.filter(function (x) { return x.indexOf('#ghi ') !== 0; });
    if (e.key === 'ArrowUp') { e.preventDefault(); if (!ds.length) return; viTri = viTri < 0 ? ds.length - 1 : Math.max(0, viTri - 1); o.value = ds[viTri]; }
    else if (e.key === 'ArrowDown') { e.preventDefault(); if (viTri < 0) return; viTri++; if (viTri >= ds.length) { viTri = -1; o.value = ''; } else o.value = ds[viTri]; }
    else if (e.key === 'Tab') {
      var gt = o.value, m = /(\S*)$/.exec(gt), dau = m[1];
      if (!gt.trim()) return;
      e.preventDefault();
      var cat = dau.lastIndexOf('/'), thu = cat >= 0 ? dau.slice(0, cat + 1) : '', tien = dau.slice(cat + 1);
      var nut = timNut(may, tachDuong(may, thu || '.'));
      if (!nut || nut.loai !== 'd') return;
      var khop = Object.keys(nut.con).filter(function (t) { return t.indexOf(tien) === 0 && t !== '.git'; });
      if (khop.length === 1) o.value = gt.slice(0, gt.length - dau.length) + thu + khop[0] + (nut.con[khop[0]].loai === 'd' ? '/' : '');
      else if (khop.length > 1) dong('phu', khop.join('  '));
    }
  });
  vo.addEventListener('click', function (e) { if (!getSelection().toString() && e.target.tagName !== 'INPUT') o.focus(); });

  /* khôi phục những lệnh đã gõ lần trước */
  var cu = docNgay(n).ma[id];
  dong('phu', 'Bản thử dòng lệnh: một máy Linux giả, chỉ sống trong trang này. Gõ help để xem các lệnh.');
  if (cu) {
    var dsCu = cu.split('\n').filter(Boolean);
    may.lichSu = dsCu.slice();
    dsCu.forEach(function (l) { go(l, true); });
    hangDoi.then(function () { dong('phu', '(đã khôi phục ' + dsCu.filter(function (x) { return x.indexOf('#ghi ') !== 0; }).length + ' lệnh bạn gõ lần trước)'); veCayPhai(); });
  } else veCayPhai();

  function veNhan() { var dat = !!TT.dat[id]; nhan.className = 'nhan-tt' + (dat ? ' dat' : (ctx.daCham ? ' chua' : '')); nhan.textContent = dat ? '✓ Đạt' : (ctx.daCham ? 'Chưa đạt' : 'Chưa làm'); }
  veNhan();
  nutCham.addEventListener('click', function () {
    hangDoi.then(function () {
      var r = chamShell(k, may);
      veKetQua(ctx, kq, r); ctx.daCham = true; veNhan();
    });
  });
  var soGoiY = 0;
  nutGoiY.hidden = !(k.goi_y && k.goi_y.length);
  nutGoiY.addEventListener('click', function () {
    if (soGoiY >= k.goi_y.length) return;
    goiY.appendChild(chuNho('Gợi ý ' + (soGoiY + 1) + ': ' + k.goi_y[soGoiY], tao('p'))); soGoiY++;
    nutGoiY.textContent = soGoiY >= k.goi_y.length ? 'Hết gợi ý' : 'Gợi ý tiếp (' + soGoiY + '/' + k.goi_y.length + ')';
    nutGoiY.disabled = soGoiY >= k.goi_y.length;
  });
  nutGiai.addEventListener('click', function () {
    if (!giai.hidden) { giai.hidden = true; nutGiai.textContent = 'Xem các lệnh mẫu'; return; }
    xoaCon(giai);
    giai.appendChild(tao('p', { style: 'margin:0 0 8px;font-weight:700', text: 'Các lệnh mẫu (gõ lại từng dòng thay vì dán, tay sẽ nhớ):' }));
    giai.appendChild(khoiMa(String(k.giai || '').split('\n').filter(function (l) { return l.indexOf('#ghi ') !== 0; }).join('\n'), 'sh'));
    giai.hidden = false; nutGiai.textContent = 'Ẩn lệnh mẫu';
  });
  var hoiLai = false;
  nutLai.addEventListener('click', function () {
    if (!hoiLai) { hoiLai = true; nutLai.textContent = 'Xoá hết máy giả? Bấm lần nữa'; setTimeout(function () { hoiLai = false; nutLai.textContent = 'Làm lại từ đầu'; }, 4000); return; }
    hoiLai = false; nutLai.textContent = 'Làm lại từ đầu';
    may = taoMayGia(k); hangDoi = Promise.resolve(); luu();
    $$('.dong', vo).forEach(function (x) { x.remove(); }); soan.hidden = true; kq.hidden = true;
    dong('phu', 'Máy giả đã được làm mới.'); veCayPhai();
  });
  return w;
}
function chamShell(k, may) {
  var ds = (k.kiem || []).map(function (L) {
    var r, nut, kho;
    if (L.thu_muc) { nut = timNut(may, tachDuong(may, L.thu_muc)); r = { dat: !!nut && nut.loai === 'd' }; }
    else if (L.tep) {
      nut = timNut(may, tachDuong(may, L.tep));
      if (!nut || nut.loai !== 'f') r = { dat: false, chi: 'chưa có tệp này' };
      else if (L.co_chu) r = { dat: nut.nd.indexOf(L.co_chu) >= 0, chi: 'nội dung: ' + gtNgan(nut.nd.slice(0, 80)) };
      else if (L.khong_co_chu) r = { dat: nut.nd.indexOf(L.khong_co_chu) < 0, chi: 'tệp vẫn còn “' + L.khong_co_chu + '”' };
      else r = { dat: true };
    }
    else if (L.khong_tep) { r = { dat: !timNut(may, tachDuong(may, L.khong_tep)) }; }
    else if (L.cwd) { r = { dat: may.cwd === tachDuong(may, L.cwd), chi: 'đang ở ' + ganDuong(may, may.cwd) }; }
    else if (L.git_commit != null || L.git_nhanh || L.git_sach || L.git_bo_qua || L.tren_nhanh || L.commit_co || L.xa_khop) {
      var goc = L.kho ? tachDuong(may, L.kho) : null;
      kho = goc ? may.kho[goc] : khoCua(may) || may.kho[Object.keys(may.kho)[0]];
      if (!kho) r = { dat: false, chi: 'chưa có kho git' + (goc ? ' ở ' + L.kho : '') };
      else if (L.git_commit != null) { var dem = kho.nhanh[kho.HEAD] ? demCommit(kho) : 0; r = { dat: dem >= L.git_commit, chi: dem + ' commit' }; }
      else if (L.git_nhanh) r = { dat: kho.nhanh.hasOwnProperty(L.git_nhanh) && !!kho.nhanh[L.git_nhanh], chi: 'các nhánh: ' + Object.keys(kho.nhanh).filter(function (b) { return kho.nhanh[b]; }).join(', ') };
      else if (L.tren_nhanh) r = { dat: kho.HEAD === L.tren_nhanh, chi: 'đang ở nhánh ' + kho.HEAD };
      else if (L.xa_khop) { var nhX = L.xa_khop.split('/').slice(1).join('/'), lX = kho.xaNhanh && kho.xaNhanh[L.xa_khop] && kho.nhanh[nhX] ? lechNhau(kho, kho.nhanh[nhX], kho.xaNhanh[L.xa_khop]) : null; r = { dat: !!lX && !lX.truoc && !lX.sau, chi: lX ? nhX + ' hơn ' + lX.truoc + ', kém ' + lX.sau + ' commit so với ' + L.xa_khop : 'chưa có ' + L.xa_khop }; }
      else if (L.commit_co) r = { dat: Object.keys(kho.commit).some(function (h) { return kho.commit[h].loi.toLowerCase().indexOf(L.commit_co.toLowerCase()) >= 0; }) };
      else if (L.git_sach) { var tt = trangThaiGit(kho, may); r = { dat: !tt.san.length && !tt.chua.length && !tt.la.length && !!kho.nhanh[kho.HEAD], chi: tt.san.length + ' chờ commit, ' + tt.chua.length + ' sửa chưa add, ' + tt.la.length + ' chưa theo dõi' }; }
      else { var rel = tachDuong(may, L.git_bo_qua).slice(kho.goc.length + 1); var bq = biBoQua(luatBoQua(kho, may), rel); r = { dat: !!bq && kho.chiMuc[rel] === undefined && !Object.keys(anhHead(kho)).some(function (x) { return x === rel || x.indexOf(rel + '/') === 0; }), chi: bq ? (kho.chiMuc[rel] !== undefined ? 'đã lỡ git add tệp này' : 'tệp vẫn nằm trong commit cũ') : 'chưa có dòng nào trong .gitignore khớp' }; }
    }
    else if (L.lenh_da_go) r = { dat: may.lichSu.some(function (x) { return thuGon(x).indexOf(L.lenh_da_go) === 0 || thuGon(x).indexOf('&& ' + L.lenh_da_go) >= 0; }) };
    else r = { dat: false, chi: 'luật không rõ' };
    var mo = L.tren_nhanh ? (L.ten || 'Đang ở nhánh ' + L.tren_nhanh) : (L.commit_co ? (L.ten || 'Có commit với lời nhắn chứa “' + L.commit_co + '”') : moTaLuat(L, 'shell'));
    return { dat: r.dat, mo: mo, chi: r.chi, bao: L.bao };
  });
  return { dat: ds.every(function (x) { return x.dat; }), ds: ds };
}
MAY_CHAY.shell = {
  cham: function (k, ma) {
    /* chấm không giao diện: chạy lần lượt các lệnh rồi kiểm */
    var may = taoMayGia(k), p = Promise.resolve();
    String(ma || '').split('\n').forEach(function (l) {
      l = l.trim(); if (!l) return;
      p = p.then(function () {
        may.lichSu.push(l);
        if (l.indexOf('#ghi ') === 0) { try { var x = JSON.parse(l.slice(5)); ghiTep(may, tachDuong(may, x[0]), x[1], false); } catch (e) { } return; }
        return chayDong(may, l, function () { });
      });
    });
    return p.then(function () { return chamShell(k, may); });
  }
};
/* gọi từ công cụ kiểm (v2/kiem/thu-lenh.js): chạy từng dòng lệnh trên một máy giả mới, trả lại đầu ra để soạn bài */
window.__thuLenh = function (ds, tc) {
  var may = taoMayGia(tc), out = [], p = Promise.resolve();
  (ds || []).forEach(function (l) {
    p = p.then(function () {
      out.push('$ ' + l); may.lichSu.push(l);
      if (l.indexOf('#ghi ') === 0) { try { var x = JSON.parse(l.slice(5)); ghiTep(may, tachDuong(may, x[0]), x[1], false); } catch (e) { out.push('  [loi] #ghi hỏng'); } return; }
      return chayDong(may, l, function (loai, chu) { out.push('  [' + loai + '] ' + String(chu).split('\n').join('\n  ')); });
    });
  });
  return p.then(function () { out.push('cwd: ' + may.cwd); return out.join('\n'); });
};
