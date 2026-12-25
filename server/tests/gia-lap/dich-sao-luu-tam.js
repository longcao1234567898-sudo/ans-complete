/**
 * Nạp bằng `node --import <tệp này> scripts-sao-luu.js` (BUG-068): đổi `./dich-sao-luu.js`
 * của script sang thư mục tạm SAO_LUU_TAM, để test chạy ĐÚNG mã sao lưu trên kho thật mà
 * không ghi vào server/sao-luu/ — tệp khong-theo-doi-sao-luu.test.js chạy song song và soi
 * đúng thư mục đó. Không đụng vào mã script.
 */
import { register } from 'node:module';

register('./hook-dich-sao-luu-tam.js', import.meta.url);
