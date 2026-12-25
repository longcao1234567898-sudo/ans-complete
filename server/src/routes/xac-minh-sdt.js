/**
 * XÁC MINH SỐ ĐIỆN THOẠI BẰNG MÃ GỬI QUA ZALO / SMS (P86)
 * ============================================================================
 *
 * VÌ SAO: tin có danh tính hiện cho điền số của bất kỳ ai. SIM ở Việt Nam đăng
 * ký chính chủ — người nhận được mã gửi về số đó mới đúng là người cầm số. Tin
 * có vé xác minh mang nhãn "Đã xác minh số điện thoại" cho cán bộ (P89). Mặc định
 * không xác minh vẫn gửi được; bật XAC_MINH_SDT_BAT_BUOC thì tin có tên BẮT BUỘC
 * xác minh (P134 — xem chanTinChuaXacMinh).
 *
 * KHÔNG BAO GIỜ áp cho tin ẩn danh: số điện thoại + giờ nhận mã nằm ở nhà mạng
 * và nhà cung cấp tin nhắn — dấu vết ngoài tầm kiểm soát của hệ thống.
 *
 * Luồng:
 *   GET  /api/xac-minh-sdt/trang-thai            -> { bat, kenh: ['zalo', ...], kenhHienTen: [...] }
 *   POST /api/xac-minh-sdt/gui-ma   { soDienThoai, phieuMoForm, veVaoCua, deviceId, kenh?, xacNhanHienTen? }
 *        xacNhanHienTen: BUG-064 — đang hứa người gửi trung tính thì kênh hiện tên đơn vị
 *        chỉ gửi khi cờ này === true (giao diện đã cảnh báo tại nút)
 *        huaTrungTinh: BUG-074 — trang đã hiện lời hứa "người gửi Verify" hay chưa. Chỉ
 *        đúng giá trị false mới là "chưa hứa"; thiếu / sai kiểu = đã hứa (an toàn)
 *        BUG-073: máy chủ có kênh trung tính thì kênh hiện tên đơn vị CHỈ là dự phòng — gửi tới
 *        một số khi kênh trung tính vừa gửi tới chính số đó (cùng phiếu) và nhà cung cấp báo lỗi
 *        (502 code KENH_TRUNG_TINH_LOI); ngoài ra 403 HIEN_TEN_CHI_DU_PHONG, cờ nào cũng vậy
 *        kenh: người dân tự chọn ("Không nhận được Zalo? Gửi qua SMS") — chỉ nhận
 *        kênh ĐANG MỞ trong KENH_XAC_MINH_SDT; SMS chưa mở thì không gửi được SMS
 *        -> { phien }: mã phiên gắn với ĐÚNG lần gửi này — bước xác nhận bắt buộc có
 *   POST /api/xac-minh-sdt/xac-nhan { soDienThoai, ma, phien } -> { veSdt } (sống 30 phút)
 *
 * MỖI MÃ GỬI ĐI LÀ TIỀN THẬT — 7 lớp chặn, kiểm ở máy chủ:
 *   1. Cổng "không phải người máy" (Turnstile, lib/cong-vao.js) trước khi gửi
 *   2. Phiếu mở form đã đủ 15 giây (đang điền ý kiến thật, không gọi thẳng API);
 *      mỗi phiếu / mỗi vé vào cửa xin tối đa 3 mã. Máy thật thiếu Turnstile -> TẮT
 *   3. Theo máy: 3 mã/giờ cho mỗi mã thiết bị (bắt buộc gửi kèm). Mã do trình duyệt
 *      tự sinh nên máy tự động đổi mã mỗi lượt là né — lớp này giữ người dùng thật,
 *      KHÔNG phải lớp chặn chi phí (đó là lớp 1, 2, 4, 6). Theo số: 1 mã/60 giây,
 *      3 mã/giờ, 5 mã/ngày
 *   4. Theo mạng: 10 mã/giờ/IP (đã băm)
 *   5. Chỉ số di động Việt Nam 10 số — không bao giờ gửi ra số quốc tế
 *   6. Trần tin cả hệ thống mỗi ngày (XAC_MINH_TRAN_NGAY, mặc định 500).
 *      Chạm trần: NGỪNG GỬI MÃ, KHÔNG ngừng nhận ý kiến
 *   7. (Ngoài mã) gói trả trước ở nhà cung cấp — xem tài liệu triển khai
 * Mọi bộ đếm atomic (lib/dem-gioi-han.js). Lượt bị từ chối ở lớp sau vẫn đã tính
 * ở lớp trước — đếm dư, không đếm thiếu; lớp theo SỐ đứng sau cùng để lượt bị chặn
 * không khoá oan số của người khác.
 */
import { Router } from 'express';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { pool } from '../db.js';
import { layIpThat, khoaIp } from '../lib/helpers.js';
import { hashIdentifier, maHoaTheoMucDich, giaiMaTheoMucDich } from '../lib/crypto.js';
import { normalizePhone, getPhoneError } from '../lib/security.js';
import { quaCongVao } from '../lib/cong-vao.js';
import { giuLuotDuPhong, LOI_HET_LUOT_DU_PHONG } from '../lib/cong-du-phong.js';
import { danhGiaThoiGianDien } from '../lib/phieu-mo-form.js';
import { bamPin, kiemPin } from '../lib/bam-pin.js';
import { giuLuot } from '../lib/dem-gioi-han.js';
import { cauHinhKenh, guiQuaKenh, NOI_DUNG_MA } from '../lib/kenh-gui-ma.js';
import { chonKenh, tranHieuLuc } from '../lib/cau-hinh-gui-ma.js';
import '../lib/kenh/esms.js';
import '../lib/kenh/speedsms.js';   // P135: SMS qua SpeedSMS, brandname mặc định "Verify"
import { layMaThietBi } from '../lib/chan-spam.js';
import { JWT_SECRET } from '../lib/token.js';

const router = Router();

export const MA_SONG_PHUT = 5;
export const SAI_TOI_DA = 5;
export const VE_SONG = '30m';
const MUC_DICH_VE = 'sdt_xac_minh';
const MUC_DICH_PHIEN = 'sdt_phien_ma';
/* ND-087: mã hoá giữ nguyên độ dài bản rõ — số thứ tự mã không đệm thì đọc độ dài mã phiên là biết
   hệ thống đã cấp cỡ chục, trăm hay nghìn mã. Đệm ra 16 chữ số: đủ cho mọi số nguyên an toàn của JS
   (trên 2^53 thì phía đọc từ chối sẵn); phía đọc Number('000…42') = 42 */
const DO_DAI_SO_PHIEN = 16;
const TRAN_MAC_DINH = 500;
/* BUG-073 — xem chotDuPhongHienTen. Không có biến môi trường nào nới hay tắt hai hằng này (luật 1) */
export const DU_PHONG_SONG_GIAY = 30 * 60;
export const TRAN_DU_PHONG_NGAY = 50;

/** Trần tin/ngày. Sai dạng (chữ, 0, số âm) thì TẮT — không đoán, không bỏ trần. */
export function tranNgay(env = process.env) {
  const tho = String(env.XAC_MINH_TRAN_NGAY ?? '').trim();
  if (!tho) return TRAN_MAC_DINH;
  return /^\d+$/.test(tho) && Number(tho) > 0 ? Number(tho) : null;
}

/** Trạng thái tính năng: bật được không, lý do nếu không */
export function trangThai(env = process.env) {
  const kenh = cauHinhKenh(env);
  if (!kenh.bat) return kenh;
  /* Lớp 1 không được tự mở: cổng vào cho qua hết khi thiếu khoá Turnstile, nên
     máy thật thiếu khoá thì TẮT hẳn gửi mã — không gửi tin tốn tiền cho máy tự động.
     Allow-list: chỉ máy ghi rõ development/test mới chạy không cần Turnstile. */
  if (!['development', 'test'].includes(env.NODE_ENV) && !String(env.TURNSTILE_SECRET_KEY || '').trim()) {
    return { bat: false, danhSach: [], lyDo: 'chưa khai TURNSTILE_SECRET_KEY — không gửi mã khi chưa có chống máy tự động' };
  }
  if (tranNgay(env) === null) return { bat: false, danhSach: [], lyDo: 'XAC_MINH_TRAN_NGAY phải là số nguyên dương — TẮT gửi mã' };
  /* P136: lãnh đạo chọn MỘT kênh trong số máy chủ cho phép, đặt trần trong 0..trần máy chủ
     (lib/cau-hinh-gui-ma.js). Trần 0 = tạm dừng gửi mã. */
  if (tranHieuLuc(tranNgay(env)) === 0) {
    return { bat: false, danhSach: [], lyDo: 'lãnh đạo đặt trần 0 tin/ngày trên trang cán bộ — tạm dừng gửi mã' };
  }
  return { ...kenh, danhSach: chonKenh(kenh.danhSach) };
}

/** Ngày theo giờ Việt Nam — trần tính theo ngày ở phường, không theo UTC */
export const ngayVN = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());

const daBaoTran = new Set();

/* P145 (ND-127): dọn mã quá một ngày THEO NHỊP, không ở mỗi lần xin mã. Cột
   tao_luc không có chỉ mục nên câu dọn quét cả bảng và khoá mọi dòng đã quét —
   đo P141 ở 10.000 tin SMS/ngày: 2.927 lần × ~234 ms, tranh khoá với các lượt
   xin mã khác. Giờ mỗi tiến trình dọn tối đa một lần mỗi 5 phút, chạy NỀN (lượt
   xin mã không chờ). Đánh đổi: dòng "số nào nhận mã lúc nào" sống tối đa một
   ngày + 5 phút (trước đây: một ngày). Vẫn chỉ dọn khi có người xin mã như cũ.
   An toàn không phụ thuộc việc dọn: mã hết hạn bị chặn ở câu SELECT (het_han). */
const NHIP_DON_MS = 5 * 60_000;
let lanDonCuoi = 0;
function donMaCuTheoNhip() {
  const bayGio = Date.now();
  if (bayGio - lanDonCuoi < NHIP_DON_MS) return;
  lanDonCuoi = bayGio;   // đặt TRƯỚC khi chạy: yêu cầu đến cùng lúc không dọn chồng
  pool.query('DELETE FROM ma_xac_minh_sdt WHERE tao_luc < NOW() - INTERVAL 1 DAY')
    .catch((err) => {
      /* Thiếu bảng thì chính lượt xin mã báo 503 ở câu kế tiếp; lỗi khác để lần sau */
      if (err.code !== 'ER_NO_SUCH_TABLE') console.warn('[gửi mã] chưa dọn được mã cũ — nhịp sau thử lại:', err.message);
    });
}
export function _datLaiNhipDonChoTest() { lanDonCuoi = 0; }

/* BĂM RIÊNG CHO TÍNH NĂNG NÀY. Không dùng chung bản băm với submissions
   (ip_address, sender_phone_hash): dùng chung thì người đọc được CSDL nối
   "IP của một tin ẩn danh" -> bộ đếm gửi mã cùng giờ -> số điện thoại (mô hình
   đe doạ #2). Băm khác miền thì hai bảng không có cột nào trùng nhau. */
const bamRieng = (loai, v) => hashIdentifier(`xac-minh-sdt:${loai}:${v}`);

/** Số di động Việt Nam 10 số hợp lệ -> chuỗi số; không thì null */
function soDiDong(raw) {
  const p = normalizePhone(raw);
  return p.length === 10 && !getPhoneError(p) ? p : null;
}

/* ==========================================================================
   XÁC MINH BẮT BUỘC VỚI TIN CÓ TÊN (P134) — công tắc XAC_MINH_SDT_BAT_BUOC

   Người vận hành yêu cầu: tin thường (không ẩn danh) phải xác minh số. Đang thử
   nghiệm nên có công tắc: nhà cung cấp SMS hết tiền / lỗi thì người vận hành gạt
   XAC_MINH_SDT_BAT_BUOC=0 (khởi động lại) cho tin có tên đi qua.

   Bật mà kênh gửi mã KHÔNG chạy (chưa khai, khai sai, thiếu Turnstile, trần sai)
   -> TỪ CHỐI tin có tên (luật 1). KHÔNG tự cho qua: tự cho qua thì kẻ muốn gửi
   tin mạo danh số người khác chỉ cần làm kênh hỏng (đốt trần ngày) là xong.
   Tố giác ẩn danh KHÔNG BAO GIỜ bị đòi xác minh — vẫn nhận lúc kênh hỏng.

   Giá trị công tắc: trống hoặc '0' = tắt; '1' = bật; giá trị lạ ('true', 'tat'...)
   = BẬT và báo lúc khởi động — gõ nhầm không được âm thầm nới lỏng.
   ========================================================================== */
export function cheDoBatBuoc(env = process.env) {
  const tho = String(env.XAC_MINH_SDT_BAT_BUOC ?? '').trim();
  if (tho === '' || tho === '0') return { batBuoc: false, giaTriLa: false };
  return { batBuoc: true, giaTriLa: tho !== '1' };
}

const KHONG_CAN_XAC_MINH = ', hoặc gửi ý kiến không cần xác minh số';
/** Đang bắt buộc thì không mời "gửi không cần xác minh" — mời ẩn danh / 113 */
const loiMoi = (batBuoc) => (batBuoc
  ? '. Tố giác có thể gửi ẩn danh (không cần xác minh). Việc khẩn cấp xin gọi ngay 113.'
  : `${KHONG_CAN_XAC_MINH}.`);

function loiTat(batBuoc = cheDoBatBuoc().batBuoc) {
  return {
    error: batBuoc
      ? 'Hệ thống tạm thời chưa gửi được mã xác nhận, nên chưa nhận được ý kiến có tên. Tố giác có thể gửi '
        + 'ẩn danh (không cần xác minh). Việc khẩn cấp xin gọi ngay 113.'
      : 'Hệ thống tạm thời chưa gửi được mã xác nhận. Bà con vẫn gửi ý kiến bình thường (tin chỉ không có '
        + 'nhãn "đã xác minh số"). Việc khẩn cấp xin gọi ngay 113.',
    code: 'XAC_MINH_TAT',
  };
}

/**
 * Chốt ở bước GỬI Ý KIẾN (routes/submissions.js). null = cho qua; còn lại là
 * { status, body } để trả ngay, TRƯỚC mọi bước ghi. Không đọc gì của tin ẩn danh.
 */
export function chanTinChuaXacMinh({ isAnonymous, veSdt, phone }, env = process.env) {
  if (isAnonymous) return null;
  if (!cheDoBatBuoc(env).batBuoc) return null;
  if (!trangThai(env).bat) {
    return {
      status: 503,
      body: {
        error: 'Hệ thống tạm thời chưa xác minh được số điện thoại, nên chưa nhận được ý kiến có tên. '
          + 'Tố giác có thể gửi ẩn danh (không cần xác minh). Việc khẩn cấp xin gọi ngay 113.',
        code: 'XAC_MINH_SDT_TAM_DUNG',
      },
    };
  }
  if (veSdtHopLe(veSdt, phone)) return null;
  return {
    status: 403,
    body: {
      error: 'Bà con cần xác minh số điện thoại (nhập mã gửi về số đó) trước khi gửi ý kiến có tên. '
        + 'Đổi số hoặc để quá 30 phút thì xác minh lại.',
      code: 'CAN_XAC_MINH_SDT',
    },
  };
}

/** Nhật ký lúc khởi động — biết ngay tính năng bật hay tắt, có bắt buộc không, vì sao */
export function moTaXacMinhSdt(env = process.env) {
  const tt = trangThai(env);
  const { batBuoc, giaTriLa } = cheDoBatBuoc(env);
  const dong = [tt.bat
    ? `📱 Mã xác minh số điện thoại: BẬT (kênh ${tt.danhSach.join(' → ')}, trần ${tranNgay(env)} tin/ngày)`
      + (batBuoc ? ' — BẮT BUỘC với tin có tên' : ' — không bắt buộc')
    : `📱 Mã xác minh số điện thoại: TẮT — ${tt.lyDo}`];
  if (batBuoc && !tt.bat) {
    dong.push('🔴 XAC_MINH_SDT_BAT_BUOC đang bật mà kênh gửi mã TẮT -> máy chủ TỪ CHỐI tin có tên (tố giác ẩn danh '
      + 'vẫn nhận). Muốn cho qua: đặt XAC_MINH_SDT_BAT_BUOC=0 rồi khởi động lại.');
  }
  /* BUG-073: không có kênh trung tính để kênh hiện tên chỉ làm dự phòng -> ai nhập số nào vào form
     cũng làm tin mang tên đơn vị hiện trên máy số đó. Đơn vị được chọn cấu hình này (vẫn chạy) nhưng
     phải thấy rủi ro mỗi lần khởi động */
  const dsMayChu = cauHinhKenh(env).danhSach;
  if (tt.bat && dsMayChu.length > 0 && !coKenhTrungTinh(env)) {
    dong.push(`🔴 Chỉ khai kênh hiện tên đơn vị (${dsMayChu.join(', ')}) — tin mã xác minh mang tên đơn vị sẽ hiện trên máy `
      + 'của BẤT KỲ số nào được nhập vào form, kể cả số của người không hề vào trang. Thêm kênh speedsms (người gửi '
      + '"Verify", để trống SPEEDSMS_SENDER) để kênh hiện tên chỉ còn là dự phòng. Xem HUONG-DAN-TRIEN-KHAI B9c.');
  }
  if (giaTriLa) {
    dong.push(`🟠 XAC_MINH_SDT_BAT_BUOC="${String(env.XAC_MINH_SDT_BAT_BUOC).trim()}" là giá trị lạ — coi như BẬT. `
      + 'Dùng 1 (bật) hoặc 0 (tắt).');
  }
  return dong.join('\n');
}

/* Giao diện cần biết kênh nào mở (nút "Gửi qua SMS") và có bắt buộc không — cấu
   hình công khai, không có gì bí mật */
/* P135: kênh đầu là SpeedSMS với brandname mặc định "Verify" -> người gửi KHÔNG phải tên
   công an. Giao diện nói điều đó với bà con, nên bước gửi mã PHẢI giữ đúng lời hứa (xem
   /gui-ma). Zalo OA, brandname riêng thì vẫn cảnh báo tên đơn vị. */
/* BUG-064: xếp loại TỪNG kênh, không suy cả danh sách từ kênh đầu. Allow-list kênh TRUNG
   TÍNH — chỉ SpeedSMS với brandname mặc định "Verify". Mọi kênh khác (Zalo OA, eSMS brandname
   riêng, SpeedSMS có SPEEDSMS_SENDER, kênh mới thêm sau này chưa ai xếp loại) coi là HIỆN TÊN
   ĐƠN VỊ: xếp nhầm kênh trung tính thành hiện tên chỉ tốn bà con một lần xác nhận; xếp ngược
   lại là lộ việc làm việc với công an trên màn hình khoá. */
export function kenhHienTenDonVi(ten, env = process.env) {
  return !(ten === 'speedsms' && !String(env.SPEEDSMS_SENDER || '').trim());
}

const nguoiGuiTrungTinh = (tt) => tt.bat && tt.danhSach.length > 0 && !kenhHienTenDonVi(tt.danhSach[0]);

/* BUG-074: lời hứa xét theo điều TRANG ĐÃ HIỆN, không chỉ theo cấu hình LÚC GỬI. Trang giữ
   /trang-thai nhiều phút; trong lúc đó người vận hành khai brandname / đổi thứ tự kênh rồi khởi
   động lại, hoặc lãnh đạo chọn kênh khác trên trang cán bộ (hiệu lực ngay). Giao diện gửi kèm
   huaTrungTinh = lời hứa nó đã hiện. Allow-list: chỉ đúng boolean false mới là "trang chưa hứa
   trung tính"; thiếu trường (giao diện cũ trong bộ nhớ đệm), sai kiểu -> coi như ĐÃ HỨA.
   Đánh đổi đã chấp nhận: giao diện cũ gửi qua kênh hiện tên bị hỏi lại một lần dù có thể trang
   chưa hứa gì — tốn bà con một lần tải lại trang, còn đoán ngược là lộ việc liên hệ công an
   trên màn hình khoá. Máy chủ ĐANG hứa trung tính thì vẫn hỏi như BUG-064 (hợp hai điều kiện,
   không thay). */
const trangDaHuaTrungTinh = (body) => body.huaTrungTinh !== false;

/**
 * CHỐT XÁC NHẬN KÊNH HIỆN TÊN ĐƠN VỊ (BUG-064 + BUG-074) — một chỗ duy nhất, mọi đường gửi mã
 * đi qua đây. true = phải hỏi lại (409), không gửi. Xét cả danh sách SẼ THỬ, không chỉ body.kenh.
 */
export function canHoiLaiHienTen(tt, danhSachGui, body) {
  if (!danhSachGui.some((k) => kenhHienTenDonVi(k))) return false;
  if (body.xacNhanHienTen === true) return false;
  return nguoiGuiTrungTinh(tt) || trangDaHuaTrungTinh(body);
}

/* BUG-064: đang hứa người gửi trung tính mà bà con chọn kênh hiện tên đơn vị (nút "Gửi qua
   SMS") -> chỉ gửi khi yêu cầu kèm xacNhanHienTen === true, tức giao diện đã hiện cảnh báo
   ngay tại nút. Đúng kiểu boolean — chuỗi "true", số 1, mảng... coi như không có. Không nhớ
   qua lần gửi: mỗi lần gửi (kể cả "Gửi lại") đều phải kèm. Giao diện cũ trong bộ nhớ đệm
   không biết cờ này -> bị từ chối, lời báo bảo tải lại trang. */
const LOI_CAN_XAC_NHAN_HIEN_TEN = {
  error: 'Tin nhắn qua cách gửi này hiện tên đơn vị công an trên màn hình điện thoại — ai cầm máy cũng đọc được. '
    + 'Chưa gửi. Bà con tải lại trang, đọc cảnh báo ngay tại nút rồi mới bấm nếu vẫn muốn nhận mã theo cách này.',
  code: 'CAN_XAC_NHAN_HIEN_TEN',
};

/* ==========================================================================
   BUG-073 — KÊNH HIỆN TÊN ĐƠN VỊ CHỈ LÀ DỰ PHÒNG (người vận hành chọn 2026-12-24, SEC-DEC-073)

   Số nhận mã do người gọi tự khai, nên kênh hiện tên đơn vị (Zalo OA, SMS brandname) là cách cho
   bất kỳ ai làm hiện tin "công an" trên máy của người khác. Cờ xacNhanHienTen (BUG-064) là lời
   đồng ý của người dùng, ai gọi thẳng API cũng tự khai được — không phải lớp chặn người ngoài.

   Quy tắc: máy chủ (KENH_XAC_MINH_SDT) có kênh trung tính thì kênh hiện tên CHỈ gửi tới một số khi
   kênh trung tính VỪA gửi tới chính số đó, với chính phiếu mở form đó, và nhà cung cấp BÁO LỖI RÕ
   ({ ok: false } — "chắc chắn chưa gửi"). Hết giờ chờ / đứt mạng KHÔNG tính: mập mờ, tin "Verify"
   có thể đã tới, và kênh đó vốn không cho gửi thêm tin (kenh-gui-ma.js).
   · Nhớ ở dem_gioi_han (bảng đếm sẵn có, hai máy công khai dùng chung), khoá = băm riêng của
     số + phiếu, sống DU_PHONG_SONG_GIAY. Mỗi lần báo lỗi cho MỘT tin dự phòng; tiêu bằng một câu
     UPDATE có điều kiện (atomic, luật 6) — hai yêu cầu song song chỉ một tiêu được.
   · Xét theo danh sách của MÁY CHỦ, không theo lựa chọn của lãnh đạo: tài khoản cán bộ bị chiếm
     chọn Zalo OA cũng không mở được đường gửi tin hiện tên (khi đó chỉ còn dự phòng, mà dự phòng
     cần kênh trung tính chạy trước — tức không gửi mã; báo rõ ở nhật ký).
   · Trần riêng TRAN_DU_PHONG_NGAY tin dự phòng/ngày cả hệ thống: lúc SpeedSMS hỏng (hết tiền) ai
     cũng tự gây được "báo lỗi", trần này giới hạn số tin hiện tên kẻ xấu lấy được trong lúc đó.
   · Máy chủ chỉ có kênh hiện tên: đơn vị chấp nhận rủi ro, máy chủ báo đỏ lúc khởi động
     (moTaXacMinhSdt), luồng như trước.
   ========================================================================== */
/** Danh sách kênh MÁY CHỦ cho phép có kênh trung tính không (không xét lựa chọn của lãnh đạo) */
export function coKenhTrungTinh(env = process.env) {
  return cauHinhKenh(env).danhSach.some((k) => !kenhHienTenDonVi(k, env));
}

const khoaDuPhong = (so, phieu) => `du-phong:${bamRieng('du-phong', `${so}|${phieu}`).slice(0, 40)}`;

/** Kênh trung tính vừa báo lỗi cho số + phiếu này: mở MỘT tin dự phòng (ghi đè lượt cũ) */
async function ghiTrungTinhBaoLoi(khoa) {
  await pool.query(
    `INSERT INTO dem_gioi_han (khoa, so, het_han) VALUES (?, 0, NOW() + INTERVAL ? SECOND)
     ON DUPLICATE KEY UPDATE so = 0, het_han = VALUES(het_han)`,
    [khoa, DU_PHONG_SONG_GIAY]
  );
}

/** Còn lượt dự phòng chưa dùng không — chỉ ĐỌC, để từ chối trước mọi bộ đếm */
async function conDuPhong(khoa) {
  const [rows] = await pool.query('SELECT so FROM dem_gioi_han WHERE khoa = ? AND so < 1 AND het_han > NOW()', [khoa]);
  return rows.length > 0;
}

/** Tiêu lượt dự phòng — một câu UPDATE có điều kiện, chỉ một yêu cầu đổi được so 0 -> 1 */
async function tieuDuPhong(khoa) {
  const [kq] = await pool.query('UPDATE dem_gioi_han SET so = so + 1 WHERE khoa = ? AND so < 1 AND het_han > NOW()', [khoa]);
  return kq.affectedRows === 1;
}

const LOI_CHI_DU_PHONG = {
  error: 'Cách gửi này hiện tên đơn vị công an, chỉ dùng khi tin nhắn người gửi "Verify" vừa không gửi được tới số này. '
    + 'Bà con bấm "Gửi mã" thường trước.',
  code: 'HIEN_TEN_CHI_DU_PHONG',
};
const daBaoLanhDaoChonHienTen = { roi: false };

router.get('/trang-thai', (_req, res) => {
  const tt = trangThai();
  const danhSach = tt.bat ? tt.danhSach : [];
  /* Chỉ gửi trường này khi đúng — giữ nguyên dạng trả lời cũ */
  const trungTinh = nguoiGuiTrungTinh(tt);
  res.json({
    bat: tt.bat, kenh: danhSach, batBuoc: cheDoBatBuoc().batBuoc,
    /* BUG-064: giao diện cảnh báo tại đúng nút của kênh hiện tên đơn vị */
    kenhHienTen: danhSach.filter((k) => kenhHienTenDonVi(k)),
    ...(trungTinh ? { tenGuiTrungTinh: true } : {}),
    /* BUG-073: kênh hiện tên chỉ mở sau khi kênh trung tính báo lỗi — giao diện không mời trước */
    ...(tt.bat && coKenhTrungTinh() ? { hienTenChiDuPhong: true } : {}),
  });
});

router.post('/gui-ma', async (req, res) => {
  const tt = trangThai();
  const { batBuoc } = cheDoBatBuoc();
  const LOI_TAT = loiTat(batBuoc);
  if (!tt.bat) return res.status(503).json(LOI_TAT);
  const body = req.body || {};
  const ip = layIpThat(req);

  // Lớp 1 — cổng chống máy tự động. BUG-066: nhận cả vé dự phòng (máy chủ không tới được
  // Cloudflare) để tin CÓ TÊN vẫn gửi được khi bắt buộc xác minh số; mỗi lần gửi mã bằng vé đó
  // tốn một lượt ở hạn mức dự phòng (theo mạng, theo vé — đếm ở đầu khối giới hạn bên dưới, sau
  // khi đã kiểm đầu vào) cộng thêm mọi lớp chặn chi phí sẵn có.
  const cong = await quaCongVao(body, ip, { choPhepDuPhong: true });
  if (!cong.ok) return res.status(403).json({ error: cong.error, code: cong.code });

  // Lớp 2 — đang điền form thật
  if (danhGiaThoiGianDien(body.phieuMoForm).nghiMay) {
    return res.status(429).json({
      error: 'Bà con điền nội dung ý kiến trước, rồi mới bấm gửi mã xác nhận.',
      code: 'CHUA_DIEN_FORM',
    });
  }

  // Lớp 5 — chỉ số di động Việt Nam
  const so = soDiDong(body.soDienThoai);
  if (!so) return res.status(400).json({ error: 'Chỉ gửi mã được tới số di động Việt Nam 10 số (03, 05, 07, 08, 09).' });

  /* Lớp 3 cần mã máy. Trình duyệt thật luôn có (utils/deviceId.ts); thiếu là gọi
     thẳng API — không cho bỏ trống để né giới hạn theo máy. Chỉ tin có danh tính
     mới xác minh số, nên đọc mã máy ở đây không đụng tin ẩn danh (BUG-014). */
  const maMay = layMaThietBi(req);
  if (!maMay) return res.status(400).json({ error: 'Trình duyệt chưa gửi mã thiết bị. Bà con tải lại trang rồi thử lại.' });

  /* Allow-list: chỉ kênh đang mở. Không nhận kiểu lạ, không tự đổi chữ hoa */
  let danhSachGui = tt.danhSach;
  if (body.kenh !== undefined && body.kenh !== null) {
    if (typeof body.kenh !== 'string' || !tt.danhSach.includes(body.kenh)) {
      return res.status(400).json({ error: 'Kênh gửi mã này chưa mở.', code: 'KENH_CHUA_MO' });
    }
    danhSachGui = [body.kenh];
  } else if (nguoiGuiTrungTinh(tt)) {
    /* /security-review P135+P136: đã báo bà con người gửi là "Verify" thì SpeedSMS từ chối
       (hết tiền...) KHÔNG được rơi sang Zalo / brandname hiện tên đơn vị trên màn hình khoá */
    danhSachGui = ['speedsms'];
  }
  /* BUG-064 + BUG-074: chốt chung cho MỌI đường vào — xét cả danh sách sẽ thử, không chỉ
     body.kenh, và cả lời hứa trang đã hiện. Đặt TRƯỚC mọi bộ đếm: lượt bị hỏi lại không ăn
     hạn mức của số / máy / mạng. */
  if (canHoiLaiHienTen(tt, danhSachGui, body)) {
    return res.status(409).json(LOI_CAN_XAC_NHAN_HIEN_TEN);
  }
  /* BUG-073: máy chủ có kênh trung tính -> kênh hiện tên chỉ là dự phòng. Đặt SAU chốt đồng ý
     (BUG-064/074 giữ nguyên: thiếu đồng ý vẫn 409) và TRƯỚC mọi bộ đếm */
  const chiDuPhong = coKenhTrungTinh();
  let khoaDp = null;
  if (chiDuPhong && danhSachGui.some((k) => kenhHienTenDonVi(k))) {
    if (body.kenh === undefined || body.kenh === null) {
      /* Không tự chọn kênh: chỉ thử kênh trung tính, không bao giờ rơi sang kênh hiện tên */
      danhSachGui = danhSachGui.filter((k) => !kenhHienTenDonVi(k));
      if (danhSachGui.length === 0) {
        if (!daBaoLanhDaoChonHienTen.roi) {
          daBaoLanhDaoChonHienTen.roi = true;
          console.error('🔴 [gửi mã] trang cán bộ đang chọn kênh hiện tên đơn vị trong khi máy chủ có kênh trung tính — '
            + 'kênh hiện tên chỉ là dự phòng (BUG-073), nên KHÔNG gửi mã. Chọn lại kênh SMS "Verify" trên trang cán bộ.');
        }
        return res.status(403).json(LOI_CHI_DU_PHONG);
      }
    } else {
      khoaDp = khoaDuPhong(so, body.phieuMoForm);
    }
  }

  try {
    /* BUG-073: chưa có lỗi kênh trung tính cho số + phiếu này -> từ chối TRƯỚC mọi bộ đếm (lượt bị
       từ chối không ăn hạn mức của số nạn nhân) */
    if (khoaDp && !(await conDuPhong(khoaDp))) return res.status(403).json(LOI_CHI_DU_PHONG);
    const sdtBam = bamRieng('sdt', so);
    const tran = tranHieuLuc(tranNgay());   // P136: trần lãnh đạo đặt, không vượt trần máy chủ

    /* Thứ tự: theo mạng và theo phiếu TRƯỚC, theo số SAU — lượt bị chặn ở lớp
       trước không được ăn hạn mức của số. Không thế thì kẻ xấu dùng một mạng đã
       hết lượt bấm 5 lần cho số của người khác là khoá người đó 24 giờ mà không
       tốn tin nào. */
    const loiNhieu = { error: `Số này đã yêu cầu nhiều mã. Vui lòng thử lại sau${loiMoi(batBuoc)}`, code: 'QUA_NHIEU_MA' };
    // BUG-066 — vé dự phòng: hạn mức riêng, atomic
    if (cong.duPhong && !(await giuLuotDuPhong(pool, req, cong.maVe))) {
      return res.status(429).json({ error: LOI_HET_LUOT_DU_PHONG, code: 'HET_LUOT_DU_PHONG' });
    }
    // Lớp 4 — theo mạng
    if (!(await giuLuot(pool, `ip-gio:${bamRieng('ip', khoaIp(req)).slice(0, 32)}`, 10, 3600))) return res.status(429).json(loiNhieu);
    // Lớp 2 — một phiếu mở form / một vé vào cửa chỉ xin được vài mã (phiếu sống 1 ngày, dùng lại được)
    if (!(await giuLuot(pool, `phieu:${bamRieng('phieu', body.phieuMoForm).slice(0, 40)}`, 3, 86400))) return res.status(429).json(loiNhieu);
    if (typeof body.veVaoCua === 'string' && body.veVaoCua
        && !(await giuLuot(pool, `ve:${bamRieng('ve', body.veVaoCua).slice(0, 40)}`, 3, 6 * 3600))) return res.status(429).json(loiNhieu);
    // Lớp 3 — theo máy, TRƯỚC theo số: máy hết lượt không được ăn hạn mức số người khác
    if (!(await giuLuot(pool, `thiet-bi-gio:${bamRieng('tb', maMay).slice(0, 40)}`, 3, 3600))) {
      return res.status(429).json({ error: `Máy này đã yêu cầu 3 mã trong 1 giờ. Vui lòng thử lại sau${loiMoi(batBuoc)}`, code: 'QUA_NHIEU_MA' });
    }
    // Lớp 3 — theo số
    const loiCho = { error: 'Bà con vừa yêu cầu mã. Vui lòng chờ 1 phút rồi thử lại.', code: 'CHO_GUI_LAI' };
    if (!(await giuLuot(pool, `sdt-phut:${sdtBam}`, 1, 60))) return res.status(429).json(loiCho);
    if (!(await giuLuot(pool, `sdt-gio:${sdtBam}`, 3, 3600))) return res.status(429).json(loiNhieu);
    if (!(await giuLuot(pool, `sdt-ngay:${sdtBam}`, 5, 86400))) return res.status(429).json(loiNhieu);

    const ngay = ngayVN();
    if (khoaDp) {
      /* BUG-073: trần riêng cho tin dự phòng cả hệ thống (lúc SpeedSMS hỏng ai cũng gây được "báo
         lỗi"), rồi tiêu lượt dự phòng — atomic; hai yêu cầu song song chỉ một qua */
      if (!(await giuLuot(pool, `du-phong-ngay:${ngay}`, TRAN_DU_PHONG_NGAY, 26 * 3600))) {
        console.error(`🔴 [gửi mã] chạm trần ${TRAN_DU_PHONG_NGAY} tin dự phòng hiện tên đơn vị hôm ${ngay} — xem kênh trung tính có hỏng / bị phá không.`);
        return res.status(503).json(LOI_TAT);
      }
      if (!(await tieuDuPhong(khoaDp))) return res.status(403).json(LOI_CHI_DU_PHONG);
    }

    /* Lớp 6 — trần tin cả hệ thống mỗi ngày, trừ cho TỪNG tin có thể bị tính tiền
       (Zalo từ chối rồi sang SMS là hai lượt). Khoá theo ngày VN; cửa sổ dài hơn
       một ngày cho chắc. */
    const truTran = async () => {
      if (await giuLuot(pool, `tran-ngay:${ngay}`, tran, 26 * 3600)) return true;
      if (!daBaoTran.has(ngay)) {
        daBaoTran.add(ngay);
        console.error(`🔴 [gửi mã] CHẠM TRẦN ${tran} tin hôm ${ngay} — ngừng gửi mã tới hết ngày. Ý kiến vẫn nhận bình thường. Xem có bị phá không.`);
      }
      return false;
    };

    /* Không giữ lịch sử "số nào nhận mã lúc nào" quá một ngày (+ nhịp dọn) */
    donMaCuTheoNhip();

    // Huỷ mã cũ chưa dùng của số này, tạo mã mới
    await pool.query('UPDATE ma_xac_minh_sdt SET da_dung = 1 WHERE sdt_bam = ? AND da_dung = 0', [sdtBam]);
    const ma = String(crypto.randomInt(100000, 1_000_000));
    const [kq] = await pool.query(
      `INSERT INTO ma_xac_minh_sdt (sdt_bam, ma_bam, kenh, het_han, tao_luc) VALUES (?, ?, ?, NOW() + INTERVAL ? MINUTE, NOW())`,
      [sdtBam, await bamPin(ma), danhSachGui[0], MA_SONG_PHUT]
    );

    const gui = await guiQuaKenh(danhSachGui, { soDienThoai: so, noiDung: NOI_DUNG_MA(ma, MA_SONG_PHUT), ma }, truTran);
    if (!gui.ok) {
      await pool.query('UPDATE ma_xac_minh_sdt SET da_dung = 1 WHERE id = ?', [kq.insertId]);
      if (gui.lyDo === 'het_tran') return res.status(503).json(LOI_TAT);
      /* BUG-073: chỉ "từ chối rõ" (tu_choi) của danh sách TOÀN kênh trung tính mới mở dự phòng —
         mập mờ (map_mo) thì không. Chỉ báo mã cho giao diện khi đang có kênh hiện tên để dự phòng */
      if (gui.lyDo === 'tu_choi' && chiDuPhong && danhSachGui.every((k) => !kenhHienTenDonVi(k))) {
        await ghiTrungTinhBaoLoi(khoaDuPhong(so, body.phieuMoForm));
        if (tt.danhSach.some((k) => kenhHienTenDonVi(k))) {
          return res.status(502).json({
            error: 'Tin nhắn người gửi "Verify" chưa gửi được tới số này. Bà con kiểm tra lại số, hoặc nhận mã theo cách '
              + `hiện tên đơn vị công an (đọc cảnh báo ngay tại nút)${loiMoi(batBuoc)}`,
            code: 'KENH_TRUNG_TINH_LOI',
          });
        }
      }
      return res.status(502).json({
        error: batBuoc
          ? `Chưa gửi được mã tới số này. Bà con kiểm tra lại số rồi thử lại${loiMoi(true)}`
          : `Chưa gửi được mã tới số này. Bà con kiểm tra lại số${loiMoi(false)}`,
      });
    }
    if (gui.kenh !== danhSachGui[0]) {
      await pool.query('UPDATE ma_xac_minh_sdt SET kenh = ? WHERE id = ?', [gui.kenh, kq.insertId]);
    }

    res.json({
      ok: true,
      kenh: gui.kenh,
      /* BUG-083: tin VỪA GỬI có hiện tên đơn vị không — xếp loại ngay lúc gửi. Giao diện nhớ điều này
         cho lời hứa về người gửi, không suy lại từ /trang-thai về sau (cấu hình có thể đã đổi) */
      hienTen: kenhHienTenDonVi(gui.kenh),
      hetHanPhut: MA_SONG_PHUT,
      /* BUG-042: chỉ máy vừa xin mã mới cầm phiên — người ngoài không dò được số
         nào đang có mã chờ, không đốt được lượt nhập của người khác */
      /* BUG-043: JWT chỉ KÝ, phần thân ai cũng đọc được — số thứ tự của mã để trần
         thì xin mã hai lần là biết giữa hai lần có bao nhiêu người vừa xin mã. Mã
         hoá (AES-GCM, IV ngẫu nhiên): không đọc được, không so thứ tự được */
      phien: jwt.sign({ purpose: MUC_DICH_PHIEN, k: maHoaTheoMucDich(MUC_DICH_PHIEN, String(kq.insertId).padStart(DO_DAI_SO_PHIEN, '0')), sdt: sdtBam }, JWT_SECRET, { expiresIn: `${MA_SONG_PHUT + 5}m` }),
      /* Chỉ kênh thử (đã bị chặn ở production trong cauHinhKenh) mới trả mã */
      ...(gui.kenh === 'thu' ? { maThu: ma } : {}),
    });
  } catch (err) {
    if (err.code === 'ER_NO_SUCH_TABLE') {
      console.error('🔴 [gửi mã] thiếu bảng — chạy database/nang_cap_v38.sql');
      return res.status(503).json(LOI_TAT);
    }
    console.error('[gửi mã] lỗi:', err.message);
    res.status(500).json({ error: 'Không gửi được mã. Bà con thử lại sau.' });
  }
});

/** Mã phiên hợp lệ cho số này -> id dòng mã; không thì null. Không đụng CSDL */
function idTuPhien(phien, sdtBam) {
  if (typeof phien !== 'string' || !phien) return null;
  try {
    const p = jwt.verify(phien, JWT_SECRET, { algorithms: ['HS256'] });
    if (p.purpose !== MUC_DICH_PHIEN || p.sdt !== sdtBam || typeof p.k !== 'string') return null;
    /* ND-088: khoá con riêng của mã phiên, không dùng khoá danh tính. Sai khoá / hỏng / phiên cũ
       mã hoá bằng khoá danh tính -> null -> Number(null)=0 -> từ chối (phiên cũ: xin lại mã) */
    const id = Number(giaiMaTheoMucDich(MUC_DICH_PHIEN, p.k));
    return Number.isSafeInteger(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}

router.post('/xac-nhan', async (req, res) => {
  const so = soDiDong(req.body?.soDienThoai);
  const ma = String(req.body?.ma ?? '').trim();
  if (!so) return res.status(400).json({ error: 'Số điện thoại không hợp lệ.' });
  if (!/^\d{6}$/.test(ma)) return res.status(400).json({ error: 'Mã xác nhận gồm 6 chữ số.' });
  const loiSai = { error: 'Mã xác nhận không đúng hoặc đã hết hạn. Bà con bấm gửi lại mã.' };
  try {
    const sdtBam = bamRieng('sdt', so);
    /* BUG-042: KHÔNG có phiên của chính lần gửi này thì trả lời ngay, cùng một câu,
       không tra CSDL, không chạy scrypt — trước đây số có mã chờ trả chậm hơn hẳn
       (lộ "số này đang gửi ý kiến") và 5 lượt sai của người ngoài huỷ mã người thật */
    const idPhien = idTuPhien(req.body?.phien, sdtBam);
    if (!idPhien) return res.status(400).json(loiSai);
    const [rows] = await pool.query(
      `SELECT id, ma_bam FROM ma_xac_minh_sdt
        WHERE id = ? AND sdt_bam = ? AND da_dung = 0 AND het_han > NOW()`,
      [idPhien, sdtBam]
    );
    if (rows.length === 0) return res.status(400).json(loiSai);
    const { id, ma_bam: maBam } = rows[0];

    /* Giành lượt thử TRƯỚC khi so mã — gửi dồn cũng chỉ SAI_TOI_DA lượt được so */
    const [luot] = await pool.query(
      'UPDATE ma_xac_minh_sdt SET so_lan_sai = so_lan_sai + 1 WHERE id = ? AND da_dung = 0 AND so_lan_sai < ?',
      [id, SAI_TOI_DA]
    );
    if (luot.affectedRows !== 1) {
      return res.status(429).json({ error: 'Nhập sai quá nhiều lần, mã đã bị huỷ. Bà con bấm gửi lại mã.' });
    }
    if (!(await kiemPin(ma, maBam))) return res.status(400).json(loiSai);

    /* Dùng một lần: chỉ một yêu cầu đổi được da_dung 0 -> 1 */
    const [dung] = await pool.query('UPDATE ma_xac_minh_sdt SET da_dung = 1 WHERE id = ? AND da_dung = 0', [id]);
    if (dung.affectedRows !== 1) return res.status(400).json(loiSai);

    const veSdt = jwt.sign({ purpose: MUC_DICH_VE, sdt: sdtBam }, JWT_SECRET, { expiresIn: VE_SONG });
    res.json({ ok: true, veSdt });
  } catch (err) {
    if (err.code === 'ER_NO_SUCH_TABLE') return res.status(503).json(loiTat());
    console.error('[xác nhận mã] lỗi:', err.message);
    res.status(500).json({ error: 'Không kiểm được mã. Bà con thử lại sau.' });
  }
});

/**
 * Vé xác minh có đúng là của số điện thoại này không. Dùng ở bước gửi ý kiến
 * (phiên sau) để gắn nhãn "đã xác minh số". Sai, hết hạn, khác số -> false.
 */
export function veSdtHopLe(ve, soDienThoai) {
  if (typeof ve !== 'string' || !ve) return false;
  const so = soDiDong(soDienThoai);
  if (!so) return false;
  try {
    const p = jwt.verify(ve, JWT_SECRET, { algorithms: ['HS256'] });
    return p.purpose === MUC_DICH_VE && p.sdt === bamRieng('sdt', so);
  } catch {
    return false;
  }
}

export default router;
