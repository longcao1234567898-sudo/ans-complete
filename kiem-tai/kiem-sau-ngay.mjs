/* KIỂM TOÀN VẸN SAU MỖI NGÀY GIẢ LẬP — đọc thẳng CSDL bằng root (không qua ứng dụng).
   node kiem-sau-ngay.mjs <mốc giờ bắt đầu ISO> [tên] */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const tu = process.argv[2]; const ten = process.argv[3] || 'kiem';
const q = (s) => execFileSync('mysql', ['-N', '-B', 'hop_thu_an_ninh_so', '-e', s], { encoding: 'utf8' }).trim();
const so = (s) => Number(q(s) || 0);
const TU = `'${tu.replace('T', ' ').slice(0, 19)}'`;
const r = {
  tongDon: so('SELECT COUNT(*) FROM submissions'),
  donMoi: so(`SELECT COUNT(*) FROM submissions WHERE created_at >= ${TU}`),
  donMoiAnDanh: so(`SELECT COUNT(*) FROM submissions WHERE created_at >= ${TU} AND is_anonymous = 1`),
  maTraCuuTrung: so('SELECT COUNT(*) FROM (SELECT tracking_code FROM submissions GROUP BY tracking_code HAVING COUNT(*) > 1) t'),
  coTenChuaMaHoa: so(`SELECT COUNT(*) FROM submissions WHERE created_at >= ${TU} AND is_anonymous = 0 AND (sender_name NOT LIKE 'enc:v1:%' OR sender_phone NOT LIKE 'enc:v1:%')`),
  anDanhConDanhTinh: so(`SELECT COUNT(*) FROM submissions WHERE created_at >= ${TU} AND is_anonymous = 1 AND (COALESCE(sender_name,'') <> '' OR COALESCE(sender_phone,'') <> '')`),
  ipThoTrongDon: so(`SELECT COUNT(*) FROM submissions WHERE created_at >= ${TU} AND ip_address REGEXP '^[0-9]{1,3}(\\\\.[0-9]{1,3}){3}$'`),
  donCoTenCoNhanXacMinh: so(`SELECT COUNT(*) FROM submissions WHERE created_at >= ${TU} AND is_anonymous = 0 AND sdt_xac_minh = 1`),
  donCoTenKhongNhan: so(`SELECT COUNT(*) FROM submissions WHERE created_at >= ${TU} AND is_anonymous = 0 AND COALESCE(sdt_xac_minh,0) = 0`),
  donSpamNgam: so(`SELECT COUNT(*) FROM submissions WHERE created_at >= ${TU} AND is_spam = 1`),
  tinNhanMoi: so(`SELECT COUNT(*) FROM report_messages WHERE created_at >= ${TU}`),
  luotXemDanhTinh: so(`SELECT COUNT(*) FROM staff_activity_logs WHERE created_at >= ${TU} AND action LIKE '%reveal%'`),
  nhatKyCanBo: so(`SELECT COUNT(*) FROM staff_activity_logs WHERE created_at >= ${TU}`),
  dangKyThongBao: so('SELECT COUNT(*) FROM dang_ky_thong_bao'),
  bangDemGioiHan: so('SELECT COUNT(*) FROM dem_gioi_han'),
  bangGiuChoConSot: so('SELECT COUNT(*) FROM khoa_gui_tam'),
  maXacMinhSdt: so('SELECT COUNT(*) FROM ma_xac_minh_sdt'),
  tranNgay: q("SELECT GROUP_CONCAT(CONCAT(khoa,'=',so)) FROM dem_gioi_han WHERE khoa LIKE 'tran-ngay:%'"),
  luotXemTrang: q('SELECT GROUP_CONCAT(CONCAT(ngay,":",luot_xem,"/",luot_khach)) FROM site_visits'),
  dungLuongMB: q("SELECT ROUND(SUM(data_length+index_length)/1048576,1) FROM information_schema.tables WHERE table_schema='hop_thu_an_ninh_so'"),
  bangLonNhat: q("SELECT GROUP_CONCAT(CONCAT(table_name,':',ROUND((data_length+index_length)/1048576,1),'MB') ORDER BY data_length+index_length DESC SEPARATOR ' ') FROM (SELECT table_name,data_length,index_length FROM information_schema.tables WHERE table_schema='hop_thu_an_ninh_so' ORDER BY data_length+index_length DESC LIMIT 6) t"),
  mysql: q("SELECT GROUP_CONCAT(CONCAT(VARIABLE_NAME,'=',VARIABLE_VALUE)) FROM performance_schema.global_status WHERE VARIABLE_NAME IN ('Slow_queries','Innodb_row_lock_waits','Innodb_row_lock_time_max','Threads_connected','Max_used_connections','Aborted_connects','Questions')"),
  deadlock: (() => { try { const s = execFileSync('mysql', ['-e', 'SHOW ENGINE INNODB STATUS\\G'], { encoding: 'utf8' }); const m = s.match(/LATEST DETECTED DEADLOCK\n-+\n([^\n]+)/); return m ? m[1] : 'khong'; } catch { return '?'; } })(),
};
const log = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
const KQ = process.env.KET_QUA || '/var/tmp/hop-thu-kiem-tai';
const D = `${KQ}/log/`;
for (const t of ['cong-khai', 'can-bo']) {
  const s = log(`${D}${t}.log`);
  r[`khoiDong_${t}`] = (s.match(/=== khoi dong/g) || []).length;
  r[`loiLog_${t}`] = (s.match(/(Error|❌|ECONN|ER_|deadlock|Deadlock|heap)/g) || []).length;
}
console.log(JSON.stringify(r, null, 1));
fs.mkdirSync(`${KQ}/tai`, { recursive: true });
fs.writeFileSync(`${KQ}/tai/toan-ven-${ten}.json`, JSON.stringify(r, null, 1));
