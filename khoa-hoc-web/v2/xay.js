#!/usr/bin/env node
/* Ghép trang + kiểm nội dung + chép sang dist/. Chạy: node v2/xay.js (từ thư mục khoa-hoc-web; lần đầu chạy node v2/lay-thu-vien.js trước) */
'use strict';
const fs = require('fs');
const path = require('path');
const GOC = __dirname, DIST = path.join(GOC, '..', 'dist');
const loi = [], canh = [];
const doc = (p) => fs.readFileSync(path.join(GOC, p), 'utf8');

/* ---- 1. đề cương ---- */
const dc = JSON.parse(doc('de-cuong.json'));
const NGAY = {}; dc.ngay.forEach((d) => { NGAY[d.n] = d; });
const SO_NGAY = dc.ngay.length;
dc.phan.forEach((p) => { for (let n = p.tu; n <= p.den; n++) if (!NGAY[n] || NGAY[n].p !== p.so) loi.push(`đề cương: ngày ${n} không thuộc phần ${p.so}`); });

/* ---- 2. nội dung từng phần ---- */
const WIDGET = ['byte-chu', 'tach-url', 'mo-phong-gui', 'lop-trang', 'hanh-trinh', 'hop-model', 'flex-thu', 'kiem-sdt', 'sinh-ma', 'bam-ma-hoa', 'dua-dem', 'lop-bao-ve', 'sql-tiem'];
const LOAI_THU = ['js', 'ts', 'html', 'dom', 'react', 'sql', 'express', 'shell'];
const KHOI = ['p', 'h', 'ds', 'so', 'ma', 'meo', 'luat', 'canh', 'du-an', 'bang', 'hinh', 'widget', 'may', 'tu-luan', 'lien-ket', 'thu'];
const MA_CAU = /^\d{1,2}[a-z]$/, MA_THU = /^\d{1,2}[a-z]{1,2}\d?$/;
const daCoThu = {}, daCoCau = {}, thuDs = [];
let soChu = 0;
function demChu(s) { return String(s || '').replace(/[`*=\[\]()]/g, ' ').split(/\s+/).filter(Boolean).length; }
function kiemChu(s, noi) {
  String(s || '').replace(/\[\[(\d+)\]\]/g, (m, n) => { if (!NGAY[+n]) loi.push(`${noi}: liên kết [[${n}]] không có ngày này`); return m; });
  String(s || '').replace(/\]\(([^)]+)\)/g, (m, u) => { if (!/^https:\/\//.test(u) && !/^#/.test(u)) loi.push(`${noi}: liên kết không phải https: ${u}`); return m; });
  /* không chép số liệu dự án, không lộ bí mật */
  if (/BUG-\d{3}/.test(s)) loi.push(`${noi}: có mã BUG cụ thể (chỉ dùng BUG-xxx)`);
  if (/(sk-[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|-----BEGIN)/.test(s)) loi.push(`${noi}: trông như khoá bí mật`);
}
function kiemKhoi(k, noi, n) {
  if (!k || KHOI.indexOf(k.k) < 0) { loi.push(`${noi}: khối lạ ${JSON.stringify(k && k.k)}`); return; }
  ['t', 'de', 'chu', 'tieu'].forEach((f) => { if (typeof k[f] === 'string') kiemChu(k[f], noi); });
  if (Array.isArray(k.t)) k.t.forEach((x) => typeof x === 'string' && kiemChu(x, noi));
  if (['p', 'h', 'meo', 'luat', 'canh', 'du-an'].includes(k.k)) { if (typeof k.t !== 'string' || !k.t.trim()) loi.push(`${noi}: khối ${k.k} thiếu chữ`); soChu += demChu(k.t); }
  if (['ds', 'so'].includes(k.k)) { if (!Array.isArray(k.t) || !k.t.length) loi.push(`${noi}: danh sách rỗng`); else soChu += k.t.reduce((a, x) => a + demChu(x), 0); }
  if (k.k === 'ma' && typeof k.t !== 'string') loi.push(`${noi}: khối mã thiếu t`);
  if (k.k === 'bang') { if (!Array.isArray(k.dau) || !Array.isArray(k.dong)) loi.push(`${noi}: bảng thiếu dau/dong`); else { k.dong.forEach((r) => { if (r.length !== k.dau.length) loi.push(`${noi}: bảng có dòng lệch cột`); r.forEach((x) => { kiemChu(x, noi); soChu += demChu(x); }); }); } }
  if (k.k === 'hinh') { if (!/^hinh\/[\w-]+\.(svg|png|jpg)$/.test(k.src || '')) loi.push(`${noi}: hình sai đường dẫn ${k.src}`); else if (!fs.existsSync(path.join(GOC, k.src))) loi.push(`${noi}: thiếu tệp ${k.src}`); if (!k.alt) loi.push(`${noi}: hình thiếu alt`); }
  if (k.k === 'widget' && WIDGET.indexOf(k.ten) < 0) loi.push(`${noi}: widget lạ ${k.ten}`);
  if (k.k === 'may' && (!Array.isArray(k.buoc) || !k.buoc.length)) loi.push(`${noi}: việc trên máy thiếu bước`);
  if (k.k === 'tu-luan' && (!/^[\w-]{1,20}$/.test(k.id || '') || !k.de)) loi.push(`${noi}: tự luận thiếu id/đề`);
  if (k.k === 'lien-ket') (k.t || []).forEach((x) => { if (!/^https:\/\//.test(x.url || '')) loi.push(`${noi}: liên kết ngoài không phải https: ${x.url}`); if (!x.ten) loi.push(`${noi}: liên kết thiếu tên`); });
  if (k.k === 'thu') {
    if (!MA_THU.test(k.id || '')) loi.push(`${noi}: bài thực hành có id sai dạng: ${k.id}`);
    if (String(k.id).replace(/[a-z]{1,2}\d?$/, '') !== String(n)) loi.push(`${noi}: id ${k.id} không bắt đầu bằng số ngày ${n}`);
    if (daCoThu[k.id]) loi.push(`${noi}: trùng id bài ${k.id}`); daCoThu[k.id] = 1;
    if (LOAI_THU.indexOf(k.loai) < 0) loi.push(`${noi}: loại bài lạ ${k.loai}`);
    if (typeof k.giai !== 'string' || !k.giai.trim()) loi.push(`${noi}: bài ${k.id} thiếu lời giải`);
    if (typeof k.mau !== 'string') loi.push(`${noi}: bài ${k.id} thiếu mã mẫu (mau)`);
    if (!Array.isArray(k.kiem) || !k.kiem.length) loi.push(`${noi}: bài ${k.id} thiếu luật kiểm`);
    if (!k.de) loi.push(`${noi}: bài ${k.id} thiếu đề`);
    thuDs.push(k);
  }
}
const noiDung = {};
dc.phan.forEach((p) => {
  /* nguồn viết bằng JS (dễ chứa mã nguồn hơn JSON); vẫn nhận .json */
  const ten = 'phan-' + String(p.so).padStart(2, '0');
  const tepJs = path.join(GOC, 'noi-dung', ten + '.js'), tepJson = path.join(GOC, 'noi-dung', ten + '.json');
  let d;
  try {
    if (fs.existsSync(tepJs)) { delete require.cache[require.resolve(tepJs)]; d = require(tepJs); }
    else if (fs.existsSync(tepJson)) d = JSON.parse(fs.readFileSync(tepJson, 'utf8'));
    else {
      /* ghép từ từng ngày: noi-dung/ngay/NN.js */
      const ds = [];
      for (let n = p.tu; n <= p.den; n++) {
        const t = path.join(GOC, 'noi-dung', 'ngay', String(n).padStart(2, '0') + '.js');
        if (fs.existsSync(t)) { delete require.cache[require.resolve(t)]; ds.push(require(t)); }
      }
      if (!ds.length) { canh.push(`chưa có nội dung phần ${p.so}`); return; }
      d = { phan: p.so, ngay: ds };
    }
  } catch (e) { loi.push(`phần ${p.so}: nạp hỏng: ${e.message}`); return; }
  noiDung[p.so] = d;
  if (d.phan !== p.so) loi.push(`phần ${p.so}: trường phan = ${d.phan}`);
  const coNgay = {};
  (d.ngay || []).forEach((x) => {
    const noi = `ngày ${x.n}`;
    coNgay[x.n] = 1;
    if (!NGAY[x.n] || NGAY[x.n].p !== p.so) { loi.push(`${noi}: không thuộc phần ${p.so}`); return; }
    if (x.ten && x.ten !== NGAY[x.n].ten) loi.push(`${noi}: tên khác đề cương ("${x.ten}" ≠ "${NGAY[x.n].ten}")`);
    x.ten = NGAY[x.n].ten; x.phut = NGAY[x.n].phut;
    if (!Array.isArray(x.muc_tieu) || x.muc_tieu.length < 2 || x.muc_tieu.length > 4) loi.push(`${noi}: mục tiêu phải 2–4 ý`);
    (x.muc_tieu || []).forEach((m) => kiemChu(m, noi));
    soChu = 0;
    (x.hoc || []).forEach((k) => kiemKhoi(k, noi + ' (học)', x.n));
    const chuHoc = soChu;
    if (chuHoc < 450) canh.push(`${noi}: phần học chỉ ${chuHoc} chữ`);
    (x.lam || []).forEach((k) => kiemKhoi(k, noi + ' (làm)', x.n));
    (x.them || []).forEach((k) => kiemKhoi(k, noi + ' (thêm)', x.n));
    if (!(x.lam || []).some((k) => k.k === 'thu' || k.k === 'may')) loi.push(`${noi}: phần làm không có bài thực hành hay việc trên máy`);
    const soCau = (x.kiem || []).length;
    if (soCau < 4 || soCau > 8) loi.push(`${noi}: có ${soCau} câu kiểm tra (cần 4–8)`);
    (x.kiem || []).forEach((c, i) => {
      const nc = `${noi} câu ${i + 1}`;
      if (!MA_CAU.test(c.id || '') || String(c.id).slice(0, -1) !== String(x.n)) loi.push(`${nc}: id sai ${c.id}`);
      if (daCoCau[c.id]) loi.push(`${nc}: trùng id ${c.id}`); daCoCau[c.id] = 1;
      if (!Array.isArray(c.chon) || c.chon.length < 2 || c.chon.length > 6) loi.push(`${nc}: số lựa chọn`);
      if (!(c.dung >= 0 && c.dung < (c.chon || []).length)) loi.push(`${nc}: đáp án đúng nằm ngoài`);
      if (!c.giai) loi.push(`${nc}: thiếu giải thích`);
      kiemChu(c.hoi, nc); (c.chon || []).forEach((y) => kiemChu(y, nc)); kiemChu(c.giai, nc);
    });
    x.__chu = chuHoc;
  });
  for (let n = p.tu; n <= p.den; n++) if (!coNgay[n]) canh.push(`phần ${p.so}: thiếu ngày ${n}`);
});

/* phân bố đáp án đúng: tránh luôn là A */
const demDung = [0, 0, 0, 0, 0, 0];
Object.values(noiDung).forEach((d) => (d.ngay || []).forEach((x) => (x.kiem || []).forEach((c) => { demDung[c.dung]++; })));

/* ---- 3. ghép trang ---- */
const dau = doc('khung/1-dau.html'), than = doc('khung/2-than.html');
const js = fs.readdirSync(path.join(GOC, 'khung')).filter((f) => /^3.*\.js$/.test(f)).sort().map((f) => `/* ---- ${f} ---- */\n` + doc('khung/' + f)).join('\n');
if (/<\/script/i.test(js)) loi.push('mã JS có chuỗi </script');
const jsAnToan = js.replace(/<!--/g, '<\\!--').replace(/-->/g, '--\\>');
/* video nào đã dựng xong (đủ mp4 + ảnh bìa + lời thoại) thì trang mới hiện nút xem; chưa có thì hiện chỗ chờ */
dc.video = dc.phan.map((p) => p.so).filter((so) => ['mp4', 'jpg', 'json'].every((d) => fs.existsSync(path.join(DIST, 'video', 'phan-' + String(so).padStart(2, '0') + '.' + d))));
if (dc.video.length < dc.phan.length) canh.push(`video: mới có ${dc.video.length}/${dc.phan.length} phần`);
/* giọng đọc dựng sẵn (v2/video/doc.py): chỉ nhận khi lời thoại của giọng đọc trùng từng câu với lời thoại video;
   video dựng lại mà quên chạy doc.py thì giọng đọc lệch câu, nên bỏ hẳn phần đó (trang vẫn có đọc to của Claude) */
dc.doc = dc.video.filter((so) => {
  const ten = path.join(DIST, 'video', 'phan-' + String(so).padStart(2, '0'));
  if (!fs.existsSync(ten + '-doc.mp3') || !fs.existsSync(ten + '-doc.json')) return false;
  const d = JSON.parse(fs.readFileSync(ten + '-doc.json', 'utf8')), v = JSON.parse(fs.readFileSync(ten + '.json', 'utf8'));
  const khop = Array.isArray(d.doan) && Array.isArray(d.loi) && d.loi.length === v.loi.length && d.doan.length === v.loi.length && v.loi.every((c, i) => c.chu === d.loi[i]);
  if (!khop) canh.push(`giọng đọc phần ${so} đã cũ so với lời thoại video: chạy lại python3 v2/video/doc.py`);
  return khop;
});
if (dc.video.length && dc.doc.length < dc.video.length) canh.push(`giọng đọc dựng sẵn: mới có ${dc.doc.length}/${dc.video.length} phần có video`);
/* ngày nào đã có bài: ngày chưa soạn thì trang báo “đang soạn”, không báo nhầm là lỗi mạng */
dc.coBai = Object.values(noiDung).flatMap((d) => d.ngay.map((x) => x.n)).sort((a, b) => a - b);
const dcJson = JSON.stringify(dc).replace(/</g, '\\u003c');
const trang = dau + '\n' + than + '\n<script type="application/json" id="de-cuong">' + dcJson + '</script>\n<script>\n' + jsAnToan + '\n</script>\n';

/* ---- 4. chép sang dist ---- */
fs.mkdirSync(path.join(DIST, 'bai'), { recursive: true });
fs.mkdirSync(path.join(DIST, 'hinh'), { recursive: true });
fs.writeFileSync(path.join(DIST, 'index.html'), trang);
Object.keys(noiDung).forEach((so) => {
  const d = JSON.parse(JSON.stringify(noiDung[so]));
  d.ngay.forEach((x) => { delete x.__chu; });
  fs.writeFileSync(path.join(DIST, 'bai', 'phan-' + String(so).padStart(2, '0') + '.json'), JSON.stringify(d));
});
const tepTd = fs.existsSync(path.join(GOC, 'tu-dien.js')) ? path.join(GOC, 'tu-dien.js') : (fs.existsSync(path.join(GOC, 'tu-dien.json')) ? path.join(GOC, 'tu-dien.json') : null);
if (tepTd) {
  const td = /\.js$/.test(tepTd) ? require(tepTd) : JSON.parse(fs.readFileSync(tepTd, 'utf8'));
  td.forEach((x) => { if (!x.tu || !x.nghia) loi.push('từ điển: mục thiếu tu/nghia'); if (x.ngay && !NGAY[x.ngay]) loi.push(`từ điển: ${x.tu} trỏ tới ngày không có`); kiemChu(x.nghia, 'từ điển ' + x.tu); });
  fs.writeFileSync(path.join(DIST, 'tu-dien.json'), JSON.stringify(td));
} else canh.push('chưa có tu-dien.json');
if (fs.existsSync(path.join(GOC, 'hinh'))) fs.readdirSync(path.join(GOC, 'hinh')).filter((f) => /\.(svg|png|jpg)$/.test(f)).forEach((f) => fs.copyFileSync(path.join(GOC, 'hinh', f), path.join(DIST, 'hinh', f)));
fs.writeFileSync(path.join(GOC, 'kiem', 'thu-ds.json'), JSON.stringify(thuDs));

/* ---- 5. báo cáo ---- */
const chuNgay = [];
Object.values(noiDung).forEach((d) => d.ngay.forEach((x) => chuNgay.push([x.n, x.__chu])));
console.log(`index.html: ${(trang.length / 1024).toFixed(0)} KB · ${Object.keys(noiDung).length} phần · ${chuNgay.length} ngày · ${thuDs.length} bài thực hành · ${Object.keys(daCoCau).length} câu hỏi`);
console.log('đáp án đúng theo vị trí A..F:', demDung.join(' '));
if (chuNgay.length) console.log('chữ phần học: ít nhất', Math.min(...chuNgay.map((x) => x[1])), '· nhiều nhất', Math.max(...chuNgay.map((x) => x[1])), '· trung bình', Math.round(chuNgay.reduce((a, x) => a + x[1], 0) / chuNgay.length));
canh.forEach((x) => console.log('⚠ ' + x));
loi.forEach((x) => console.log('✖ ' + x));
process.exit(loi.length ? 1 : 0);
