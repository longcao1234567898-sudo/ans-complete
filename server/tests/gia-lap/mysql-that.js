/**
 * MYSQL 8 THẬT, DỰNG TẠM CHO MỘT TỆP TEST (BUG-068)
 *
 * Lệch múi giờ giữa tiến trình Node và kho chỉ tái hiện được trên kho thật: kho giả nói
 * giao thức (gia-lap/kho-qua-mang.js) không có NOW(), CURDATE(), DEFAULT CURRENT_TIMESTAMP
 * hay biến time_zone. Tệp này dựng một mysqld riêng trong thư mục tạm, cổng ngẫu nhiên,
 * chỉ nghe 127.0.0.1, tài khoản root không mật khẩu — xoá sạch khi test xong.
 *
 * Máy không có `mysqld` -> trả null, test gọi nó tự BỎ QUA và in rõ lý do (bộ test chung
 * vẫn phải chạy được trên máy không có MySQL). Cài: apt-get install mysql-server-8.0.
 */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import mysql from 'mysql2/promise';

function timMysqld() {
  for (const p of ['/usr/sbin/mysqld', '/usr/bin/mysqld', '/usr/local/mysql/bin/mysqld']) {
    if (fs.existsSync(p)) return p;
  }
  const r = spawnSync('sh', ['-c', 'command -v mysqld'], { encoding: 'utf8' });
  return r.status === 0 ? r.stdout.trim() : null;
}

async function congTrong() {
  return new Promise((ok, loi) => {
    const s = net.createServer();
    s.once('error', loi);
    s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); });
  });
}

/**
 * @param {object} [o]
 * @param {boolean} [o.binlog]  BUG-069: bật binlog như kho thuê (Viettel vDBS, Aiven…) — lúc đó
 *   tạo trigger/hàm bằng tài khoản không SUPER gặp ERROR 1419 nếu log_bin_trust_function_creators=OFF
 * @param {string[]} [o.thamSoThem]  BUG-072: tham số mysqld chỉ đặt được lúc khởi động
 *   (vd --innodb-rollback-on-timeout=ON — kho tự rollback CẢ giao dịch khi chờ khoá quá hạn)
 * @returns {Promise<null | { cong: number, ketNoi: () => Promise<any>, dong: () => Promise<void> }>}
 */
export async function dungMysqlThat({ binlog = false, thamSoThem = [] } = {}) {
  const bin = timMysqld();
  if (!bin) return null;
  const thuMuc = fs.mkdtempSync(path.join(os.tmpdir(), 'mysql-bug068-'));
  const duLieu = path.join(thuMuc, 'data');
  const laRoot = process.getuid?.() === 0;
  const chung = ['--no-defaults', `--datadir=${duLieu}`, ...(laRoot ? ['--user=root'] : [])];
  const khoiTao = spawnSync(bin, [...chung, '--initialize-insecure'], { encoding: 'utf8' });
  if (khoiTao.status !== 0) throw new Error(`mysqld --initialize-insecure lỗi: ${khoiTao.stderr}`);
  const cong = await congTrong();
  const tienTrinh = spawn(bin, [
    ...chung, `--port=${cong}`, '--bind-address=127.0.0.1', `--socket=${path.join(thuMuc, 's.sock')}`,
    `--pid-file=${path.join(thuMuc, 'm.pid')}`, `--log-error=${path.join(thuMuc, 'loi.log')}`,
    '--mysqlx=OFF', ...(binlog ? ['--log-bin=binlog', '--server-id=1'] : ['--skip-log-bin']), '--performance-schema=OFF', '--innodb-buffer-pool-size=32M',
    /* Mặc định UTC, không theo múi giờ của máy chạy test (B4); từng kịch bản tự đặt time_zone */
    '--default-time-zone=+00:00',
    ...thamSoThem,
  ], { stdio: 'ignore' });

  const ketNoi = () => mysql.createConnection({ host: '127.0.0.1', port: cong, user: 'root', multipleStatements: true });
  const han = Date.now() + 60_000;
  for (;;) {
    try { const c = await ketNoi(); await c.end(); break; } catch (e) {
      if (Date.now() > han || tienTrinh.exitCode !== null) {
        tienTrinh.kill('SIGKILL');
        const nk = fs.existsSync(path.join(thuMuc, 'loi.log')) ? fs.readFileSync(path.join(thuMuc, 'loi.log'), 'utf8') : '';
        throw new Error(`mysqld không lên: ${e.message}\n${nk.slice(-2000)}`);
      }
      await new Promise((ok) => setTimeout(ok, 300));
    }
  }
  return {
    cong,
    ketNoi,
    async dong() {
      tienTrinh.kill('SIGTERM');
      await new Promise((ok) => { if (tienTrinh.exitCode !== null) ok(); else tienTrinh.once('exit', ok); setTimeout(ok, 10_000).unref(); });
      fs.rmSync(thuMuc, { recursive: true, force: true });
    },
  };
}
