/**
 * HỒ SƠ MẪU DEMO01–04 KHÔNG NẰM LẠI TRÊN MÁY CHẠY THẬT (ND-085)
 *
 * TRON_BO_DATABASE_V5.sql nạp 4 hồ sơ mẫu (tên giả, chữ thường) cho máy thử. Cài mới
 * trên máy thật thì chúng lẫn vào hàng việc, thống kê của cán bộ, và trang Tra cứu
 * còn mời người dân gõ mã DEMO. Cần: tệp xoá có chốt (chỉ xoá đúng hồ sơ mẫu, không
 * bao giờ xoá hồ sơ thật trùng mã), README nhắc chạy, giao diện chỉ gợi ý mã DEMO khi
 * chạy một mình không có máy chủ (dữ liệu mẫu trong mockData).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const doc = (p) => readFile(new URL(`../../${p}`, import.meta.url), 'utf8');

test('có tệp xoá hồ sơ mẫu, chốt theo mã DEMO VÀ tên giả chữ thường (không đụng hồ sơ đã mã hoá)', async () => {
  const s = await doc('database/xoa_ho_so_mau.sql');
  const xoa = s.replace(/^\s*--.*$/gm, '').match(/DELETE\s+FROM\s+submissions\s+WHERE([\s\S]*?);/i);
  assert.ok(xoa, 'phải có DELETE FROM submissions WHERE ...');
  const dk = xoa[1];
  assert.match(dk, /tracking_code\s+IN\s*\(\s*'DEMO01'\s*,\s*'DEMO02'\s*,\s*'DEMO03'\s*,\s*'DEMO04'\s*\)/i);
  assert.match(dk, /sender_name\s+NOT\s+LIKE\s+'enc:%'/i, 'không được xoá hồ sơ có danh tính đã mã hoá');
  assert.match(dk, /sender_name\s+LIKE\s+'% Demo'/i, 'chỉ xoá hồ sơ mang tên giả "... Demo"');
});

test('BUG-080 hồ sơ mẫu có ghi chú nội bộ: câu xoá hồ sơ bỏ qua nó, cùng điều kiện với câu xoá lịch sử', async () => {
  /*
   * Ghi chú nội bộ chỉ ghi thêm và khoá hồ sơ (RESTRICT, nang_cap_v44.sql). Một câu DELETE là
   * nguyên tử: hồ sơ mẫu có ghi chú lọt vào câu xoá hồ sơ thì cả câu hỏng 1451 — không hồ sơ
   * mẫu nào bị xoá, trong khi câu xoá lịch sử chạy trước đã xoá lịch sử các hồ sơ mẫu khác.
   * Hai câu phải chọn ĐÚNG cùng một tập hồ sơ. Ca chạy thật: xoa-vinh-vien-giu-dau-vet.test.js.
   */
  const s = (await doc('database/xoa_ho_so_mau.sql')).replace(/--.*$/gm, '');
  const chuan = (x) => x.replace(/\b[a-z]\./gi, '').replace(/\s+/g, ' ').trim().toLowerCase();
  const lichSu = s.match(/DELETE\s+h\s+FROM\s+status_history\s+h\s+JOIN\s+submissions\s+s\s+ON\s+s\.id\s*=\s*h\.submission_id\s+WHERE([\s\S]*?);/i);
  const hoSo = s.match(/DELETE\s+FROM\s+submissions\s+WHERE([\s\S]*?);/i);
  assert.ok(lichSu && hoSo, 'phải có câu xoá lịch sử (JOIN submissions s) và câu xoá hồ sơ');
  const KHONG_GHI_CHU = /NOT\s+EXISTS\s*\(\s*SELECT\s+1\s+FROM\s+ghi_chu_noi_bo\s+(\w+)\s+WHERE\s+\1\.submission_id\s*=\s*(s|submissions)\.id\s*\)/i;
  assert.match(lichSu[1], KHONG_GHI_CHU, 'câu xoá lịch sử phải bỏ qua hồ sơ có ghi chú');
  assert.match(hoSo[1], KHONG_GHI_CHU, 'câu xoá hồ sơ phải bỏ qua hồ sơ có ghi chú (không thì cả câu hỏng 1451)');
  assert.equal(chuan(hoSo[1].replace(/submissions\.id/gi, 's.id')), chuan(lichSu[1]),
    'hai câu xoá phải chọn đúng cùng một tập hồ sơ mẫu');
  /* Cán bộ ghi chú / đổi trạng thái chen vào giữa hai câu: phải chạy trong một giao dịch, khoá
     hồ sơ mẫu trước câu xoá đầu tiên, chỉ chốt sau câu cuối (ca chạy thật: "Ca chen"). Lỗi giữa
     chừng mà mysql không thoát (--force, source, HeidiSQL): tệp tự kiểm, không chắc thì ROLLBACK
     (ca chạy thật: "Ca lỗi giữa chừng") */
  const viTri = (re) => s.search(re);
  const batDau = viTri(/START\s+TRANSACTION\s*;/i);
  const khoa = viTri(/FROM\s+submissions\s+WHERE[^;]*tracking_code\s+IN[^;]*FOR\s+UPDATE\s*;/i);
  const xoaDau = viTri(/DELETE\s+h\s+FROM\s+status_history/i);
  const xoaCuoi = viTri(/DELETE\s+FROM\s+submissions/i);
  const ketThuc = viTri(/EXECUTE\s+chot_giao_dich\s*;/i);
  assert.ok(batDau >= 0 && khoa > batDau && xoaDau > khoa && xoaCuoi > xoaDau && ketThuc > xoaCuoi,
    'START TRANSACTION -> khoá hồ sơ mẫu FOR UPDATE -> xoá lịch sử -> xoá hồ sơ -> chốt');
  /* Chốt: mặc định ROLLBACK, COMMIT chỉ khi không còn sót hồ sơ mẫu không ghi chú */
  assert.match(s, /SET\s+@chot\s*=\s*IF\(\s*@con_sot\s*=\s*0\b[^;]*'COMMIT'\s*,\s*'ROLLBACK'\s*\)\s*;/i);
  assert.match(s, /SET\s+@chot\s*=\s*COALESCE\(\s*@chot\s*,\s*'ROLLBACK'\s*\)\s*;\s*PREPARE\s+chot_giao_dich\s+FROM\s+@chot\s*;/i);
  assert.doesNotMatch(s, /^\s*COMMIT\s*;/im, 'không COMMIT vô điều kiện');
  /* Lỗi huỷ CẢ giao dịch (deadlock 1213) mà tệp đi tiếp (--force): câu sau không được autocommit,
     và không có khoá thì hai câu xoá không chạm gì (ca chạy thật: huyCaGiaoDich) */
  assert.ok(viTri(/SET\s+autocommit\s*=\s*0\s*;/i) >= 0 && viTri(/SET\s+autocommit\s*=\s*0\s*;/i) < batDau, 'autocommit = 0 trước giao dịch');
  /* Câu khoá chạy lại trên phiên mới sau khi mysql tự nối lại (`source`): không được bật @khoa_ok */
  assert.match(s, /SELECT\s+COUNT\(\*\)\s*,\s*IF\(\s*@@autocommit\s*=\s*0\s*,\s*1\s*,\s*NULL\s*\)\s+INTO\s+@\w+\s*,\s*@khoa_ok\s+FROM\s+submissions[^;]*FOR\s+UPDATE\s*;/i);
  assert.match(lichSu[1], /AND\s+@khoa_ok\s*=\s*1\s+AND\s+@@autocommit\s*=\s*0\s*$/i, 'xoá lịch sử chỉ khi đã khoá, trong giao dịch');
  assert.match(s, /@con_sot\s*=\s*0\s+AND\s+@khoa_ok\s*=\s*1/i, 'chỉ chốt khi đã khoá');
  const batLai = viTri(/SET\s+autocommit\s*=\s*1\s*;/i);
  assert.ok(batLai > ketThuc && /^\s*ROLLBACK\s*;/im.test(s.slice(ketThuc, batLai)), 'chốt hụt thì ROLLBACK trước khi bật lại autocommit');
  assert.doesNotMatch(s.slice(batDau + 1, ketThuc), /^\s*(COMMIT|ROLLBACK|BEGIN|START\s+TRANSACTION|SET\s+autocommit)\b/im,
    'không ngắt giao dịch giữa chừng');
});

test('README nhắc chạy tệp xoá hồ sơ mẫu khi cài máy thật', async () => {
  assert.match(await doc('README.md'), /xoa_ho_so_mau\.sql/);
});

test('trang Tra cứu chỉ gợi ý mã DEMO khi không có máy chủ', async () => {
  const s = await doc('src/pages/TrackingPage.tsx');
  assert.match(s, /!hasBackend\s*&&[\s\S]{0,200}Thử ngay với mã demo/, 'gợi ý mã demo phải nằm sau !hasBackend &&');
});

test('hướng dẫn G6 không ghi cứng số bảng (CLAUDE.md: không chép số vào tài liệu)', async () => {
  const s = await doc('docs/HUONG-DAN-TRIEN-KHAI.md');
  const g6 = s.slice(s.indexOf('### G6.'), s.indexOf('### G7.'));
  assert.doesNotMatch(g6, /\b\d+\s+bảng\b/);
});
