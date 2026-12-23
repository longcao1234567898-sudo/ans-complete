/**
 * PHẦN G CỦA HƯỚNG DẪN TRIỂN KHAI — sao lưu mã hoá sang nhà cung cấp khác (P78)
 *
 * Người cài chép NGUYÊN khối lệnh trong tài liệu. Những điều dưới đây đã chạy thử
 * thật (MySQL 8.0, 2026-10-20) và phải còn nguyên mỗi khi ai sửa tài liệu:
 *   · Chữ trần không chạm đĩa: dump -> nén -> mã hoá trong MỘT đường ống, có pipefail để
 *     hỏng ở khâu nào cũng biết; chỉ bản đã mã hoá được ghi tạm rồi mới tải lên (BUG-070).
 *   · Không để lại tệp cụt trông như bản sao lưu — đã thử sai mật khẩu. Từ BUG-070 làm
 *     bằng cách mã hoá TRỌN VẸN vào tệp tạm trên máy rồi mới tải (kho S3 chỉ tạo đối tượng
 *     khi nhận đủ), thay cho "tên tạm rồi đổi tên" — cách cũ cần quyền xoá trên kho.
 *     Kiểm bằng cách chạy thật: tests/sao-luu-khoa-chi-ghi.test.js.
 *   · Tài khoản sao lưu PHẢI có SHOW_ROUTINE — thiếu thì mysqldump lặng lẽ bỏ hết
 *     thủ tục mà vẫn báo thành công (đã gặp: 4 thủ tục -> 0).
 *   · Diễn tập khôi phục so cả số thủ tục, không chỉ số bảng.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

async function phanG() {
  const s = await readFile(new URL('../../docs/HUONG-DAN-TRIEN-KHAI.md', import.meta.url), 'utf8');
  const dau = s.indexOf('## Phần G');
  assert.ok(dau > 0, 'thiếu Phần G');
  return s.slice(dau, s.indexOf('## Phụ lục', dau));
}

async function tepLenh() {
  const g = await phanG();
  const m = g.match(/```bash\n(#!\/bin\/bash[\s\S]*?)```/);
  assert.ok(m, 'G3 phải có tệp lệnh bắt đầu bằng #!/bin/bash');
  return m[1];
}

test('tệp lệnh sao lưu đúng cú pháp bash', async () => {
  const tep = join(await mkdtemp(join(tmpdir(), 'sao-luu-')), 'sl.sh');
  await writeFile(tep, await tepLenh());
  execFileSync('bash', ['-n', tep]);
});

test('một đường ống dump -> nén -> mã hoá, có pipefail, không tệp chữ trần trung gian', async () => {
  const s = await tepLenh();
  assert.match(s, /set -euo pipefail/);
  // BUG-070: đường ống dừng ở age > tệp tạm (đã mã hoá); tải lên là bước riêng
  assert.match(s, /mysqldump[\s\S]*?\|\s*gzip[^|]*\|\s*age -r "\$AGE_RECIPIENT"\s*>\s*"\$TAM"/);
  assert.doesNotMatch(s, /mysqldump[^|]*>\s*\S/, 'không ghi bản sao chữ trần ra tệp');
  assert.match(s, /--defaults-extra-file=/, 'mật khẩu CSDL nằm trong tệp, không trên dòng lệnh');
  assert.doesNotMatch(s, /\s-p\S|--password=/);
});

test('tải lên chỉ sau khi mã hoá trọn vẹn, không cần quyền xoá trên kho (BUG-070)', async () => {
  const s = await tepLenh();
  assert.match(s, /rclone copyto --no-check-dest --s3-no-check-bucket --s3-no-head "\$TAM" "\$RCLONE_DICH\/\$TEN"/);
  assert.doesNotMatch(s, /dang-tai|rclone (rcat|moveto|deletefile|delete)\b/);
});

test('tài khoản sao lưu chỉ đọc, có SHOW_ROUTINE; diễn tập khôi phục so cả thủ tục', async () => {
  const g = await phanG();
  const grant = g.match(/GRANT SELECT[^;]*;/);
  assert.ok(grant);
  assert.doesNotMatch(grant[0], /INSERT|UPDATE|DELETE|ALL PRIVILEGES/);
  assert.match(g, /GRANT SHOW_ROUTINE ON \*\.\*/);
  assert.match(g, /information_schema\.routines/);
  assert.match(g, /information_schema\.triggers/);
});

test('bộ hẹn giờ ghi rõ múi giờ Việt Nam — máy để UTC thì "2:30" thành 9:30 sáng giờ làm việc', async () => {
  const g = await phanG();
  assert.match(g, /OnCalendar=\*-\*-\* 02:30:00 Asia\/Ho_Chi_Minh/);
  assert.match(g, /Persistent=true/, 'máy tắt đúng giờ hẹn thì phải chạy bù');
});
