/**
 * Kết nối MySQL bằng connection pool (mysql2/promise).
 * Hỗ trợ SSL cho MySQL cloud (Aiven...) qua biến DB_SSL_CA hoặc DB_SSL.
 */
import fs from 'node:fs';
import mysql from 'mysql2/promise';
import 'dotenv/config';
import { boHanCho, TRAN_HANG_DOI_KHO } from './lib/han-cho-kho.js';

/* BUG-033: mysql2 với { ca } chỉ kiểm chữ ký CA, KHÔNG kiểm tên máy trên chứng chỉ.
   CA của nhà cung cấp ký cho MỌI khách -> kẻ đứng giữa cầm chứng chỉ của khách khác
   vẫn qua, đọc được kết quả truy vấn (gồm danh tính đã giải mã khi cán bộ bấm xem).
   verifyIdentity: tên trong DB_HOST phải khớp chứng chỉ — sai thì TỪ CHỐI nối (luật 1),
   nên DB_HOST phải là tên máy nhà cung cấp cấp, không dùng địa chỉ IP. */
export function buildSsl() {
  if (process.env.DB_SSL_CA) return { ca: fs.readFileSync(process.env.DB_SSL_CA), verifyIdentity: true };
  // Nhà cung cấp cho tải ca.pem nhưng Render không có filesystem cố định
  // -> cho phép dán thẳng nội dung PEM vào biến môi trường.
  if (process.env.DB_SSL_CA_PEM) return { ca: process.env.DB_SSL_CA_PEM, verifyIdentity: true };
  /* DB_SSL=true: BẬT TLS và VẪN xác thực CA của hệ thống.
     Trước đây nhánh này trả rejectUnauthorized:false -> mã hoá mà KHÔNG xác
     thực, tức chỉ chống nghe lén thụ động, không chống được man-in-the-middle.
     Kẻ đứng giữa Render và MySQL cloud đọc được đúng thứ mà lớp AES-256-GCM
     đang cố bảo vệ: bản ghi danh tính ĐÃ GIẢI MÃ trong kết quả truy vấn. */
  if (process.env.DB_SSL === 'true') return { minVersion: 'TLSv1.2', verifyIdentity: true };
  return undefined;
}

/* BUG-065: mọi truy vấn đi qua lớp hạn chờ (lib/han-cho-kho.js) — kho không trả lời thì
   503 nhanh, không treo tới khi đường thông. Ở đây chỉ thêm phần thuộc về pool:
   · queueLimit: hàng đợi lấy kết nối có trần — 10 kết nối cùng treo thì yêu cầu thứ
     111 bị từ chối ngay, không xếp hàng vô hạn giữ bộ nhớ và socket.
   · connectTimeout 5 s (mặc định 10 s): kết nối MỚI tới kho bị nuốt gói tin trả chỗ
     trong pool sớm hơn. Bắt tay TLS tới kho cùng vùng mất cỡ chục ms.
   · keepAliveInitialDelay 10 s (mặc định hệ điều hành 2 giờ): kết nối rảnh bắt đầu được
     thăm dò sớm hơn. CHỈ là lớp phụ: nhịp và số lần thăm dò vẫn theo hệ điều hành
     (Linux mặc định 75 s × 9 lần ≈ 11 phút mới loại) — lớp chặn chính là hạn chờ ở
     lib/han-cho-kho.js, không trông vào keepalive. */
export const pool = boHanCho(mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'hop_thu_an_ninh_so',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: TRAN_HANG_DOI_KHO,
  connectTimeout: 5_000,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10_000,
  charset: 'utf8mb4_unicode_ci',
  ssl: buildSsl(),
}));
