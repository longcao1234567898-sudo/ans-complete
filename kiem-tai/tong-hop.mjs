/* Tổng hợp các lần chạy: node tong-hop.mjs ngay-1 ngay-2 ... */
import fs from 'node:fs';
const D = `${process.env.KET_QUA || '/var/tmp/hop-thu-kiem-tai'}/tai/`;
const ten = process.argv.slice(2);
const pv = (a, p) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };
for (const t of ten) {
  const b = JSON.parse(fs.readFileSync(`${D}${t}.json`, 'utf8'));
  let tv = {}; try { tv = JSON.parse(fs.readFileSync(`${D}toan-ven-${t}.json`, 'utf8')); } catch { /* */ }
  const dt = b.dongThoiGian || [];
  const cpu01 = dt.map((x) => (x.nhanCpu ? (x.nhanCpu[0] + x.nhanCpu[1]) / 2 : 0));
  const cpu2 = dt.map((x) => (x.nhanCpu ? x.nhanCpu[2] : 0));
  const cpu3 = dt.map((x) => (x.nhanCpu ? x.nhanCpu[3] : 0));
  const ram = dt.map((x) => x.congKhai?.rssMb || 0).filter(Boolean);
  const ramCb = dt.map((x) => x.canBo?.rssMb || 0).filter(Boolean);
  const loi = dt.reduce((a, x) => a + (x.loi || 0), 0);
  console.log(`\n=== ${t}: ${b.soNguoiChay} người, ${b.tongYeuCau} yêu cầu / ${b.thoiGianGiay}s (TB ${b.ycGiayTB} yc/s, đỉnh ${Math.max(...dt.map((x) => x.ycGiay))} yc/s), tua x${b.thamSo.K}`);
  console.log(`  CPU máy chủ (nhân 0-1) TB ${Math.round(cpu01.reduce((a, c) => a + c, 0) / (cpu01.length || 1))}% đỉnh ${Math.max(...cpu01)}% | MySQL (nhân 2) đỉnh ${Math.max(...cpu2)}% | bộ sinh tải (nhân 3) đỉnh ${Math.max(...cpu3)}%`);
  console.log(`  RAM công khai đầu ${ram[0]}MB cuối ${ram[ram.length - 1]}MB đỉnh ${Math.max(...ram)}MB | cán bộ đầu ${ramCb[0]}MB cuối ${ramCb[ramCb.length - 1]}MB`);
  console.log(`  lỗi (mã 0/5xx) ${loi} | độ trễ từng khung 10s: p95 cao nhất ${Math.max(...dt.map((x) => x.p95))}ms, p99 cao nhất ${Math.max(...dt.map((x) => x.p99))}ms | trễ vòng lặp bộ sinh tải đỉnh ${Math.max(...dt.map((x) => x.treVongLapBoSinh))}ms`);
  const kb = Object.entries(b.kichBan).sort();
  for (const [k, v] of kb) console.log(`   ${k.padEnd(28)} ${String(v.dat).padStart(6)}/${String(v.thu).padEnd(6)} ${(100 * v.dat / v.thu).toFixed(2).padStart(6)}% ${Object.entries(v.chiTiet).map(([a, c]) => `${a}:${c}`).join(' ')}`);
  const chinh = ['api POST /api/submissions', 'api POST /api/xac-minh-sdt/gui-ma', 'api GET /api/tracking/:ma', 'api POST /api/chat/open', 'api GET /api/news', 'api GET /api/thong-ke',
    'canbo GET /api/admin/submissions', 'canbo GET /api/admin/submissions/:id', 'canbo POST /api/auth/login', 'canbo POST /api/auth/refresh', 'api POST /api/ai/chat'];
  for (const k of chinh) { const r = b.theoDuong.find((x) => x.khoa === k); if (r) console.log(`   ${k.padEnd(42)} n=${String(r.n).padStart(7)} p50=${r.p50} p95=${r.p95} p99=${r.p99} max=${r.max} ${JSON.stringify(r.ma)}`); }
  console.log('  cán bộ:', JSON.stringify(b.canBo));
  if (Object.keys(tv).length) console.log('  toàn vẹn:', JSON.stringify(tv));
}
