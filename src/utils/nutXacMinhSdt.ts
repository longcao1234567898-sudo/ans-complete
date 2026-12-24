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
  const tinVuaGuiHienTen = !!o.kenhDaGui && laHienTen(o.kenhDaGui);
  const huaTrungTinh = !!tt.tenGuiTrungTinh && !tinVuaGuiHienTen && !nutDauCanXacNhan;
  return { canXacNhan, kenhMacDinh, kenhDuPhong, kenhGuiLai, nutDauCanXacNhan, coSms, smsCanXacNhan, guiLaiCanXacNhan, huaTrungTinh };
}

/** Câu đầu ô nói về người gửi tin */
export function khoaCauNguoiGui(nut: { huaTrungTinh: boolean }, o: { trongTinCho?: boolean; batBuoc?: boolean }): KhoaChu {
  if (nut.huaTrungTinh) return 'xms.tenNguoiGuiVerify';
  if (o.trongTinCho) return 'xms.tenNguoiGuiTinCho';
  return o.batBuoc ? 'xms.tenNguoiGuiBatBuoc' : 'xms.tenNguoiGui';
}
