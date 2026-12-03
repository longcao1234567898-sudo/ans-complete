/**
 * BỘ KẾT NỐI SpeedSMS — gửi mã xác minh số qua SMS (P135)
 * ============================================================================
 *
 * VÌ SAO THÊM: eSMS gửi SMS cần tên thương hiệu riêng (đăng ký với nhà mạng, có
 * công văn đơn vị, phí khởi tạo + duy trì hằng tháng) — quá sức giai đoạn thử
 * nghiệm. SpeedSMS có sẵn brandname dùng chung "Verify" cho mã OTP: KHÔNG phí
 * đăng ký, KHÔNG phí duy trì, không thủ tục nhà mạng (speedsms.vn/sms-otp-service).
 * Thêm một điểm cho người tố giác: tin hiện người gửi "Verify", KHÔNG phải tên
 * đơn vị công an — người cầm máy không biết bà con vừa làm việc với công an.
 *
 * Khai bằng biến môi trường (BÍ MẬT, chỉ ở máy chủ, KHÔNG BAO GIỜ để VITE_*):
 *   SPEEDSMS_ACCESS_TOKEN — lấy ở connect.speedsms.vn: Settings -> Profile
 *   SPEEDSMS_SENDER       — để TRỐNG = brandname mặc định "Verify" (sms_type 4);
 *                           khai tên = brandname riêng đã đăng ký (sms_type 3)
 * Thiếu token thì KHÔNG đăng ký kênh -> KENH_XAC_MINH_SDT có "speedsms" thì cả tính
 * năng TẮT và báo lúc khởi động (luật 1), không âm thầm bỏ.
 *
 * GIAO THỨC theo mã mẫu NodeJS chính thức của SpeedSMS (speedsms.vn/sms-api-service,
 * đọc 2026-11-30): POST https://api.speedsms.vn/index.php/sms/send, header
 * Authorization: Basic base64(token + ':x'), JSON { to: [số 84...], content,
 * sms_type, sender }; trả { status: 'success', code: '00', data } hoặc
 * { status: 'error', code, message }.
 * ⚠️ Ví dụ curl của SpeedSMS để token trên địa chỉ (?access-token=) — KHÔNG làm vậy:
 * địa chỉ lọt vào nhật ký proxy / máy chủ trung gian. Token chỉ đi trong header.
 *
 * KHÔNG CÓ CHẾ ĐỘ THỬ (sandbox) trong tài liệu SpeedSMS: mỗi lệnh là một tin thật,
 * tốn tiền thật. Thử trên máy cá nhân bằng kênh "thu" (lib/kenh-gui-ma.js).
 *
 * Không ghi số điện thoại, mã, token vào nhật ký.
 */
import { dangKyKenh } from '../kenh-gui-ma.js';

export const DUONG_SPEEDSMS = 'https://api.speedsms.vn/index.php/sms/send';
const HET_GIO_MS = 10_000;
/* Mã lỗi theo tài liệu SpeedSMS mà lệnh CHẮC CHẮN chưa gửi: 007 IP bị khoá,
   008 tài khoản bị khoá, 009 tài khoản không được gọi API, 101 thiếu/sai tham số,
   105 số không hợp lệ, 110 mã hoá nội dung không hỗ trợ, 113 nội dung quá dài,
   300 không đủ tiền. "500 lỗi nội bộ" và mã lạ là MẬP MỜ (allow-list, luật 5). */
const MA_CHUA_GUI = new Set(['007', '008', '009', '101', '105', '110', '113', '300']);

const mien = (s) => String(s ?? '').trim();

/** 0xxxxxxxxx (di động VN 10 số, route đã kiểm) -> 84xxxxxxxxx như mẫu của SpeedSMS */
const so84 = (so) => (/^0\d{9}$/.test(so) ? `84${so.slice(1)}` : null);

async function goi(token, than) {
  /* Địa chỉ ghi thẳng tại chỗ gọi — lan can A10 (tests/ra-soat-owasp) soi fetch */
  const r = await fetch('https://api.speedsms.vn/index.php/sms/send', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Basic ${Buffer.from(`${token}:x`).toString('base64')}`,
    },
    body: JSON.stringify(than),
    redirect: 'error',
    signal: AbortSignal.timeout(HET_GIO_MS),
  });
  /* CHỈ "chưa gửi" khi chắc chắn; mọi thứ khác NÉM để kenh-gui-ma không gửi thêm
     kênh khác (có thể đã tính tiền). Lỗi không mang số, mã, token. */
  const j = await r.json().catch(() => null);
  const ma = mien(j?.code).slice(0, 10);
  if (!r.ok) throw new Error(`SpeedSMS lỗi máy chủ (HTTP ${r.status}${ma ? `, mã ${ma}` : ''})`);
  if (j?.status === 'success' && ma === '00') return { ok: true };
  if (j?.status === 'error' && MA_CHUA_GUI.has(ma)) {
    console.error(`[SpeedSMS] từ chối lệnh gửi, mã ${ma}${ma === '300' ? ' (tài khoản hết tiền — nạp thêm hoặc tắt bắt buộc xác minh)' : ''}`);
    return { ok: false, lyDo: `speedsms_${ma}` };
  }
  throw new Error(`SpeedSMS trả lời mập mờ (${ma ? `mã ${ma}` : 'không đọc được'}, HTTP ${r.status})`);
}

/** Đăng ký kênh "speedsms" khi đủ cấu hình. Gọi lại được (thử nghiệm đổi biến). */
export function dangKySpeedSms(env = process.env) {
  const token = mien(env.SPEEDSMS_ACCESS_TOKEN);
  if (!token) return [];
  const sender = mien(env.SPEEDSMS_SENDER);
  dangKyKenh('speedsms', {
    guiMa: async ({ soDienThoai, noiDung }) => {
      const to = so84(soDienThoai);
      if (!to) return { ok: false, lyDo: 'speedsms_so_sai' };
      /* Nội dung không dấu (NOI_DUNG_MA) — tin có dấu tính giá gấp đôi */
      return goi(token, { to: [to], content: noiDung, sms_type: sender ? 3 : 4, sender });
    },
  });
  return ['speedsms'];
}

dangKySpeedSms();
