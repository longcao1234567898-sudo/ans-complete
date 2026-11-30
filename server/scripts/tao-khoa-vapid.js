/**
 * TẠO CẶP KHOÁ VAPID cho thông báo khi cán bộ nhắn (P133, ADR-009).
 *
 * Chạy:  cd server && npm run tao-khoa-vapid
 * In ra hai dòng để chép vào tệp .env của CẢ HAI máy chủ (công khai nhận đăng ký,
 * cán bộ gửi thông báo) — hai máy phải dùng CÙNG một cặp.
 *
 * VAPID_PRIVATE_KEY là BÍ MẬT: chỉ nằm trong .env của máy chủ, không gửi qua chat,
 * không bao giờ đặt vào biến VITE_* (Vite nhúng thẳng vào gói JS công khai).
 * Thay khoá về sau thì mọi người dân đã bật phải bật lại (đăng ký cũ hỏng, máy chủ
 * tự xoá khi hãng báo 403).
 */
import crypto from 'node:crypto';

const { privateKey, publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
const cong = publicKey.export({ format: 'jwk' });
const diem = Buffer.concat([Buffer.from([4]), Buffer.from(cong.x, 'base64url'), Buffer.from(cong.y, 'base64url')]);

console.log(`VAPID_PUBLIC_KEY=${diem.toString('base64url')}`);
console.log(`VAPID_PRIVATE_KEY=${privateKey.export({ format: 'jwk' }).d}`);
console.log('VAPID_SUBJECT=mailto:<hop-thu-ky-thuat-cua-don-vi>');
