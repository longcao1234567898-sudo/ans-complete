/**
 * NÚT VÀ LỜI HỨA CỦA Ô XÁC MINH SỐ ĐIỆN THOẠI (tách từ XacMinhSoDienThoai.tsx — BUG-082)
 * ============================================================================
 *
 * Tính từ trạng thái máy chủ báo + hai trạng thái ô đang giữ: nút nào đi kênh nào, nút nào mang
 * cảnh báo "hiện tên đơn vị công an", và câu đầu ô nói gì về người gửi tin. Tách ra tệp thuần để
 * test chạy thẳng bằng Node theo đúng chuỗi người dân bấm (server/tests/
 * xac-minh-sdt-loi-hua-sau-du-phong.test.js) — test kiểm tĩnh tên biến đã để lọt BUG-082.
 *
 * Không phải lớp bảo vệ (luật 2): máy chủ chốt kênh, cờ xác nhận và lời hứa (BUG-064/073/074).
 * Ở đây chỉ để điều ô NÓI khớp với điều máy chủ LÀM.
 *
 * Chỉ import kiểu, không thư viện: Node chạy thẳng tệp này.
 */
import type { KhoaChu } from '../i18n/chu.ts';

/** Phần trạng thái máy chủ báo (GET /api/xac-minh-sdt/trang-thai) mà ô cần */
export interface CauHinhGuiMa {
  kenh: string[];
  kenhHienTen?: string[];
  tenGuiTrungTinh?: boolean;
  hienTenChiDuPhong?: boolean;
}

/** Trạng thái ô đang giữ */
export interface TrangThaiO {
  /** Kênh của tin VỪA GỬI, theo câu trả lời máy chủ ('' = chưa gửi) */
  kenhDaGui: string;
  /** Máy chủ vừa báo kênh trung tính lỗi cho số này (KENH_TRUNG_TINH_LOI) */
  duPhong: boolean;
  /** BUG-074: lời hứa "Verify" đang/đã hiện (hoặc là tin chờ — không biết đã hứa gì) */
  huaDaHien: boolean;
  /** BUG-083: tin vừa gửi mang (hoặc có thể đã mang) tên đơn vị — ghi LÚC GỬI, xem tinHienTenSauLuotGui */
  tinHienTen?: boolean;
}

export function tinhNutXacMinh(tt: CauHinhGuiMa, o: TrangThaiO) {
  const laHienTen = (k: string) => (tt.kenhHienTen ?? []).includes(k);
  /* BUG-064: xét TỪNG kênh theo máy chủ báo, không suy từ kênh đầu */
  const canXacNhan = (k: string) => o.huaDaHien && laHienTen(k);
  /* BUG-073: máy chủ có kênh trung tính -> kênh hiện tên chỉ là dự phòng: nút đầu và "Gửi lại"
     đi kênh trung tính; nút kênh hiện tên chỉ hiện sau khi máy chủ báo kênh trung tính lỗi */
  const chiDuPhong = !!tt.hienTenChiDuPhong;
  const kenhMacDinh = (chiDuPhong && tt.kenh.find((k) => !laHienTen(k))) || tt.kenh[0];
  const kenhDuPhong = chiDuPhong && o.duPhong ? tt.kenh.find(laHienTen) : undefined;
  const kenhGuiLai = chiDuPhong && o.kenhDaGui && laHienTen(o.kenhDaGui) ? kenhMacDinh : o.kenhDaGui;
  /* BUG-074: kênh mặc định cũng có thể vừa đổi sang kênh hiện tên -> cảnh báo ngay tại nút đầu */
  const nutDauCanXacNhan = canXacNhan(kenhMacDinh);
  const coSms = tt.kenh.includes('sms') && o.kenhDaGui !== 'sms' && !(chiDuPhong && laHienTen('sms'));
  const smsCanXacNhan = canXacNhan('sms');
  const guiLaiCanXacNhan = !!kenhGuiLai && canXacNhan(kenhGuiLai);
  /* Câu "người gửi Verify" chỉ đúng khi mã đi qua kênh trung tính — đã gửi qua kênh hiện
     tên thì quay về câu cảnh báo tên đơn vị.
     BUG-082: câu này nói về TIN VỪA GỬI, nên xét kênh của chính tin đó (kenhDaGui, máy chủ báo) —
     không xét kênh lần "Gửi lại" sẽ dùng. Từ BUG-073 hai kênh đó khác nhau: tin dự phòng hiện tên
     vừa đi thì "Gửi lại" lại là kênh trung tính, nên lấy kênh gửi lại làm lời hứa là hứa sai. */
  /* BUG-083: điều ghi LÚC GỬI (tinHienTen) là chính; xếp loại lại kênh theo cấu hình hiện tại chỉ
     được thêm cảnh báo, không được gỡ — cấu hình đổi sau khi tin đã đi không đổi được tin đã tới máy */
  const tinVuaGuiHienTen = !!o.tinHienTen || (!!o.kenhDaGui && laHienTen(o.kenhDaGui));
  const huaTrungTinh = !!tt.tenGuiTrungTinh && !tinVuaGuiHienTen && !nutDauCanXacNhan;
  return { canXacNhan, kenhMacDinh, kenhDuPhong, kenhGuiLai, nutDauCanXacNhan, coSms, smsCanXacNhan, guiLaiCanXacNhan, huaTrungTinh };
}

/* BUG-083: mã lỗi máy chủ trả TRƯỚC mọi bước gửi tin (hoặc sau khi nhà cung cấp báo lỗi rõ) — chắc
   chắn không có tin nào đi trong lượt đó. Allow-list (luật 5): mã lạ, lỗi không mã (mạng đứt, hết giờ
   chờ, trang 502/504 của cổng mạng, 502/500 không mã của máy chủ) đều là MẬP MỜ — tin có thể đã đi. */
const CHAC_CHUA_GUI = new Set([
  'XAC_MINH_TAT', 'CAN_XAC_MINH', 'CHUA_DIEN_FORM', 'KENH_CHUA_MO', 'CAN_XAC_NHAN_HIEN_TEN',
  'HIEN_TEN_CHI_DU_PHONG', 'QUA_NHIEU_MA', 'CHO_GUI_LAI', 'KENH_TRUNG_TINH_LOI',
]);

/** Một lượt bấm gửi mã: kênh ô xin, có gửi kèm xác nhận hiện tên không, và điều trang nhận về */
export interface LuotGui {
  kenh?: string;
  xacNhanHienTen: boolean;
  /** Lời hứa "Verify" đã hiện lúc bấm (gửi kèm là huaTrungTinh). Thiếu = chưa hứa (thận trọng) */
  huaDaHien?: boolean;
  ketQua:
    | { ok: true; kenh: string; hienTen?: unknown }
    | { ok: false; code?: string; tuMayChu?: boolean; status?: number };
}

/**
 * BUG-083: sau mỗi lượt bấm, tin vừa gửi có mang tên đơn vị không — suy từ SỰ KIỆN LÚC GỬI, không
 * suy lại từ cấu hình về sau (máy chủ hỏi lại /trang-thai có thể đã bỏ kênh đó, đổi SPEEDSMS_SENDER).
 * · Thành công: máy chủ báo `hienTen` (xếp loại lúc gửi) thì tin theo; máy chủ cũ không báo thì xếp
 *   loại kênh máy chủ báo theo trạng thái trang đang giữ — ngay lúc này, rồi ô nhớ.
 * · Lỗi máy chủ báo rõ là chưa gửi: không đổi (tin cuối tới máy vẫn là tin trước).
 * · Lỗi mập mờ sau khi bấm nút có thể đi kênh hiện tên (nút mang cảnh báo, hoặc kênh hiện tên theo
 *   trạng thái trang): coi như tin ĐÃ mang tên (luật 1). Chiều thận trọng: ô nói "tên đơn vị" cho một
 *   tin có khi không tới — chấp nhận; chiều ngược lại là hứa "Verify" cho tin mang tên công an.
 */
export function tinHienTenSauLuotGui(tt: CauHinhGuiMa, truoc: boolean, luot: LuotGui): boolean {
  const laHienTen = (k: string) => (tt.kenhHienTen ?? []).includes(k);
  const kq = luot.ketQua;
  if (kq.ok) return typeof kq.hienTen === 'boolean' ? kq.hienTen : laHienTen(kq.kenh);
  if (kq.tuMayChu && kq.code && CHAC_CHUA_GUI.has(kq.code)) return truoc;
  /* Trạng thái trang có thể đã cũ so với máy chủ lúc gửi. Trang ĐÃ hứa "Verify" thì máy chủ không gửi
     kênh hiện tên khi thiếu xác nhận (BUG-064/074: 409) — chỉ xét nút và kênh. Trang CHƯA hứa thì máy
     chủ có thể vừa đổi sang tên đơn vị mà không hỏi lại -> mọi lượt mập mờ đều có thể đã mang tên */
  const coTheHienTen = luot.xacNhanHienTen || !luot.huaDaHien
    || (luot.kenh ? laHienTen(luot.kenh) : (tt.kenhHienTen ?? []).length > 0);
  return truoc || coTheHienTen;
}

/** Câu đầu ô nói về người gửi tin */
export function khoaCauNguoiGui(nut: { huaTrungTinh: boolean }, o: { trongTinCho?: boolean; batBuoc?: boolean }): KhoaChu {
  if (nut.huaTrungTinh) return 'xms.tenNguoiGuiVerify';
  if (o.trongTinCho) return 'xms.tenNguoiGuiTinCho';
  return o.batBuoc ? 'xms.tenNguoiGuiBatBuoc' : 'xms.tenNguoiGui';
}
