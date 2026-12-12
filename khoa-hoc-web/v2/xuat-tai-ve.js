'use strict';
/* Đóng gói bản tải về máy: nhúng bài học vào index.html (fetch tệp cục bộ qua file:// bị chặn),
   chép thư viện, hình và video, nén zip. Chạy sau node v2/xay.js: node v2/xuat-tai-ve.js <tên-thư-mục> */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const GOC = path.join(__dirname, '..');
const DIST = path.join(GOC, 'dist');
const TEN = process.argv[2] || 'hoc-lap-trinh-web';
const RA = path.join(GOC, 'tai-ve', TEN);

fs.rmSync(RA, { recursive: true, force: true });
fs.mkdirSync(RA, { recursive: true });

const bai = {};
for (const f of fs.readdirSync(path.join(DIST, 'bai'))) {
  const m = /^phan-(\d+)\.json$/.exec(f);
  if (m) bai[Number(m[1])] = JSON.parse(fs.readFileSync(path.join(DIST, 'bai', f), 'utf8'));
}
const tepTd = path.join(DIST, 'tu-dien.json');
const tuDien = fs.existsSync(tepTd) ? fs.readFileSync(tepTd, 'utf8') : null;
/* lời thoại video: nhúng như bài học, vì trang đọc chúng bằng fetch */
const loiThoai = {}, doan = {};
const thuVd = path.join(DIST, 'video');
if (fs.existsSync(thuVd)) for (const f of fs.readdirSync(thuVd)) {
  const m = /^phan-(\d+)\.json$/.exec(f), md = /^phan-(\d+)-doc\.json$/.exec(f);
  if (m) loiThoai[Number(m[1])] = JSON.parse(fs.readFileSync(path.join(thuVd, f), 'utf8'));
  if (md) doan[Number(md[1])] = { doan: JSON.parse(fs.readFileSync(path.join(thuVd, f), 'utf8')).doan };   // giọng đọc dựng sẵn: chỉ cần mốc từng câu
}
const nhung = '<script>window.__BAN_TAI_VE=true;window.__BAI_SAN=' + JSON.stringify(bai).replace(/</g, '\\u003c') + ';'
  + (tuDien ? 'window.__TU_DIEN_SAN=' + JSON.stringify(JSON.parse(tuDien)).replace(/</g, '\\u003c') + ';' : '')
  + (Object.keys(loiThoai).length ? 'window.__LOI_THOAI_SAN=' + JSON.stringify(loiThoai).replace(/</g, '\\u003c') + ';' : '')
  + (Object.keys(doan).length ? 'window.__DOC_SAN=' + JSON.stringify(doan) + ';' : '') + '</script>\n';
let trang = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
const moc = '<script type="application/json" id="de-cuong">';
if (!trang.includes(moc)) throw new Error('không thấy chỗ chèn bài');
trang = trang.replace(moc, () => nhung + moc);   // hàm thay: chữ $' $& trong bài không bị hiểu là mẫu thay thế
fs.writeFileSync(path.join(RA, 'index.html'), trang);

for (const thu of ['thu-vien', 'hinh', 'video']) {
  if (!fs.existsSync(path.join(DIST, thu))) continue;
  fs.mkdirSync(path.join(RA, thu), { recursive: true });
  for (const f of fs.readdirSync(path.join(DIST, thu))) fs.copyFileSync(path.join(DIST, thu, f), path.join(RA, thu, f));
}
fs.writeFileSync(path.join(RA, 'DOC-TRUOC.txt'), [
  'CÁCH MỞ',
  '1. Giải nén cả thư mục (đừng mở thẳng trong tệp zip).',
  '2. Mở index.html bằng Chrome, Edge hoặc Firefox.',
  '',
  'Bản này chạy được khi không có mạng. Tiến độ và bài làm lưu trong trình duyệt của máy này.',
  'Video từng phần nằm trong thư mục video/, xem ngay trên trang: không tiếng, có phụ đề, lời thoại,',
  'và nút “Nghe đọc lời thoại” đọc theo video bằng giọng dựng sẵn, không cần mạng.',
  'Giọng đọc: Piper, giọng vi_VN vais1000; dữ liệu VAIS-1000, giấy phép CC BY 4.0.',
  'Bản trên claude.ai còn có Claude đọc to, hỏi Claude và lưu tiến độ theo tài khoản.',
  ''
].join('\n'));

const zip = path.join(GOC, 'tai-ve', TEN + '.zip');
fs.rmSync(zip, { force: true });
execFileSync('zip', ['-qr', zip, TEN], { cwd: path.join(GOC, 'tai-ve') });
console.log(zip, (fs.statSync(zip).size / 1048576).toFixed(1) + ' MB');
