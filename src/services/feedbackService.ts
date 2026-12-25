import toast from 'react-hot-toast';
/**
 * Dịch vụ gửi ý kiến (MOCK — lưu localStorage) kèm cơ chế CHỐNG SPAM:
 * - Phải chờ tối thiểu 2 phút giữa 2 lần gửi
 * - Tối đa 5 ý kiến/giờ trên mỗi trình duyệt
 * - Chặn nội dung trùng lặp với ý kiến vừa gửi trong 1 giờ
 * (Khi có backend thật, các kiểm tra này cần làm thêm ở phía server.)
 */
import type { FeedbackDraft, FeedbackSubmission } from '../types/feedback';
import { ANTI_SPAM, STORAGE_KEYS } from '../utils/constants';
import { layMaThietBi } from '../utils/deviceId';
import { delay, generateTrackingCode, getPhoneError } from '../utils/helpers';
import { containsProfanity, sanitizeText, scanTextForThreats } from '../utils/security';
import { apiFetch, hanCho, hasBackend } from './api';
import { loiGuiDeHieu } from '../utils/loiGui';
import { layVe, veHetHan } from '../utils/veVaoCua';
import { coHangCho, DaXepHang, KhongCatDuoc, themTinCho } from './hangChoGui';
import { prepareImages } from './uploadService';

/** UUID v4 cho mã lần gửi (máy chủ chỉ nhận đúng dạng này) */
function taoMaLanGui(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** Đọc danh sách ý kiến đã gửi từ localStorage */
export function readSubmissions(): FeedbackSubmission[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.submissions) || '[]') as FeedbackSubmission[];
  } catch {
    return [];
  }
}

/** Đọc mốc thời gian các lần gửi gần đây (phục vụ chống spam) */
function readSubmitTimes(): number[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.submitTimes) || '[]') as number[];
  } catch {
    return [];
  }
}

/** Kiểm tra chống spam — ném Error kèm thông báo thân thiện nếu vi phạm */
function assertNotSpamming(content: string): void {
  const now = Date.now();
  const recentTimes = readSubmitTimes().filter((t) => now - t < 3_600_000);

  // 1) Chưa hết thời gian chờ giữa 2 lần gửi
  const lastTime = recentTimes.length > 0 ? Math.max(...recentTimes) : 0;
  if (lastTime && now - lastTime < ANTI_SPAM.cooldownMs) {
    const waitSec = Math.ceil((ANTI_SPAM.cooldownMs - (now - lastTime)) / 1000);
    throw new Error(
      `Bà con vừa gửi một ý kiến. Vui lòng chờ thêm ${waitSec} giây trước khi gửi ý kiến tiếp theo.`
    );
  }

  // 2) Vượt số lượt gửi trong 1 giờ
  if (recentTimes.length >= ANTI_SPAM.maxPerHour) {
    throw new Error(
      `Mỗi thiết bị chỉ được gửi tối đa ${ANTI_SPAM.maxPerHour} ý kiến trong 1 giờ. Bà con vui lòng quay lại sau.`
    );
  }

  // 3) Nội dung trùng với ý kiến vừa gửi
  const duplicate = readSubmissions().find(
    (s) =>
      s.content.trim() === content.trim() &&
      now - new Date(s.createdAt).getTime() < ANTI_SPAM.duplicateWindowMs
  );
  if (duplicate) {
    throw new Error(
      `Nội dung này trùng với ý kiến bà con đã gửi (mã ${duplicate.trackingCode}). Vui lòng dùng mã đó để theo dõi tiến độ.`
    );
  }
}

/** Ghi nhận mốc thời gian gửi thành công */
function recordSubmitTime(): void {
  const now = Date.now();
  const times = readSubmitTimes().filter((t) => now - t < 3_600_000);
  times.push(now);
  try {
    localStorage.setItem(STORAGE_KEYS.submitTimes, JSON.stringify(times));
  } catch {
    /* bỏ qua */
  }
}

/** Lưu danh sách ý kiến; nếu localStorage đầy (do ảnh) thì lưu bản không ảnh */
function saveSubmissions(list: FeedbackSubmission[], newest: FeedbackSubmission): void {
  try {
    localStorage.setItem(STORAGE_KEYS.submissions, JSON.stringify(list));
  } catch {
    // Quota đầy: thay bản mới nhất bằng bản không kèm ảnh rồi lưu lại
    const lite = list.map((s) => (s.trackingCode === newest.trackingCode ? { ...s, images: [] } : s));
    try {
      localStorage.setItem(STORAGE_KEYS.submissions, JSON.stringify(lite));
    } catch {
      /* vẫn đầy — bỏ qua, mã tra cứu vẫn hiển thị cho người dùng */
    }
  }
}

/* PHIẾU MỞ FORM (ADR-003 việc 24): máy chủ cấp lúc mở trang gửi ý kiến, lúc gửi
   máy chủ tự đo thời gian điền. Giao diện không tự đo, không tự báo giờ —
   giờ trình duyệt thì máy tự động sửa được. */
let phieuMoForm = '';

/** Gọi khi mở trang gửi ý kiến và khi bắt đầu một đơn mới */
/* ND-116: phiếu mở form RIÊNG cho tin chờ xác minh lại số khi phiếu của tin đã hết hạn —
   không đè phiếu của trang (bà con có thể đang soạn tin khác). Lỗi -> '' */
export async function layPhieuMoFormRieng(): Promise<string> {
  if (!hasBackend) return '';
  try { return (await apiFetch<{ phieu: string }>('/api/submissions/phieu-mo-form')).phieu || ''; } catch { return ''; }
}

/** Phiếu còn hạn ít nhất `bienGiay` giây nữa (đọc hạn trong phiếu — chỉ để biết nên lấy phiếu mới, máy chủ vẫn kiểm chữ ký) */
export function phieuConHan(phieu: string, bienGiay = 120): boolean {
  try {
    const p = JSON.parse(atob(phieu.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof p.exp === 'number' && p.exp * 1000 > Date.now() + bienGiay * 1000;
  } catch {
    return false;
  }
}

export async function batDauDienDon(): Promise<void> {
  if (!hasBackend) return;
  try {
    const kq = await apiFetch<{ phieu: string }>('/api/submissions/phieu-mo-form');
    phieuMoForm = kq.phieu;
  } catch {
    /* Không lấy được phiếu thì vẫn gửi được — máy chủ chỉ gắn cờ, không chặn */
    phieuMoForm = '';
  }
}

/* ===== XÁC MINH SỐ ĐIỆN THOẠI BẰNG MÃ GỬI QUA ZALO / SMS (P89) =====
   Chỉ cho tin có danh tính. Máy chủ quyết kênh nào mở và giới hạn bao nhiêu mã;
   giao diện chỉ hỏi và hiện kết quả (luật 2). */
/* batBuoc (P134): máy chủ bật XAC_MINH_SDT_BAT_BUOC — tin có tên phải xác minh số.
   Giao diện chỉ dùng để nói trước và chặn bước Tiếp; chốt thật ở máy chủ (luật 2). */
export interface TrangThaiXacMinhSdt {
  bat: boolean; kenh: string[]; batBuoc: boolean;
  /** P135: người gửi là tên chung "Verify" (SpeedSMS), không phải tên đơn vị công an */
  tenGuiTrungTinh?: boolean;
  /** BUG-064: kênh hiện tên đơn vị công an trên màn hình khoá — cảnh báo tại nút, gửi kèm xác nhận */
  kenhHienTen: string[];
  /** BUG-073: máy chủ có kênh trung tính — kênh hiện tên chỉ mở sau khi kênh trung tính báo lỗi cho số đó */
  hienTenChiDuPhong?: boolean;
}

export async function trangThaiXacMinhSdt(): Promise<TrangThaiXacMinhSdt> {
  if (!hasBackend) return { bat: false, kenh: [], batBuoc: false, kenhHienTen: [] };
  try {
    const r = await apiFetch<{ bat?: boolean; kenh?: unknown; batBuoc?: boolean; tenGuiTrungTinh?: boolean; kenhHienTen?: unknown; hienTenChiDuPhong?: boolean }>('/api/xac-minh-sdt/trang-thai');
    const kenh = Array.isArray(r.kenh) ? r.kenh.filter((k): k is string => typeof k === 'string') : [];
    return {
      bat: r.bat === true,
      kenh,
      batBuoc: r.batBuoc === true,
      tenGuiTrungTinh: r.tenGuiTrungTinh === true,
      /* Máy chủ cũ chưa báo trường này: coi MỌI kênh là hiện tên — cảnh báo thừa còn hơn thiếu */
      kenhHienTen: Array.isArray(r.kenhHienTen) ? r.kenhHienTen.filter((k): k is string => typeof k === 'string') : kenh,
      hienTenChiDuPhong: r.hienTenChiDuPhong === true,
    };
  } catch {
    /* Không hỏi được: không chặn ở giao diện — máy chủ vẫn chốt lúc gửi (403/503 có lời rõ) */
    return { bat: false, kenh: [], batBuoc: false, kenhHienTen: [] };
  }
}

/** `kenh`: chỉ khi bà con tự chọn ("Gửi qua SMS"); để trống thì máy chủ dùng kênh đầu (Zalo) */
/* `phieu`: phiếu mở form riêng (tin chờ xác minh lại — ND-115: trang hiện tại có thể không
   phải trang gửi ý kiến, phiếu của chính tin đó còn hạn) */
/* `xacNhanHienTen` (BUG-064): bà con bấm nút đã ghi rõ "hiện tên đơn vị công an" — máy chủ
   chỉ gửi qua kênh hiện tên khi có cờ này lúc đang hứa người gửi trung tính */
/* `huaTrungTinh` (BUG-074): lời hứa trang ĐANG/ĐÃ hiện cho bà con ("người gửi là Verify") —
   máy chủ xét theo điều trang đã nói, không chỉ theo cấu hình lúc gửi (cấu hình có thể vừa đổi).
   Luôn gửi đúng boolean; máy chủ coi thiếu trường là "đã hứa" (an toàn) */
export function guiMaSdt(soDienThoai: string, kenh: string | undefined, phieu: string | undefined, xacNhanHienTen: boolean, huaTrungTinh: boolean) {
  return apiFetch<{ ok: true; kenh: string; hienTen?: unknown; hetHanPhut: number; phien: string; maThu?: string }>('/api/xac-minh-sdt/gui-ma', {
    method: 'POST',
    body: JSON.stringify({
      soDienThoai: soDienThoai.trim(),
      phieuMoForm: phieu || phieuMoForm,
      veVaoCua: layVe(),
      /* Mã máy: máy chủ giới hạn 3 mã/giờ cho mỗi máy. Chỉ gửi ở tin có danh tính */
      deviceId: layMaThietBi(),
      ...(kenh ? { kenh } : {}),
      ...(xacNhanHienTen ? { xacNhanHienTen: true } : {}),
      huaTrungTinh,
    }),
  });
}

/** `phien`: máy chủ trả ở lần gửi mã — chỉ máy vừa xin mã mới nhập được mã đó (BUG-042) */
export function xacNhanMaSdt(soDienThoai: string, ma: string, phien: string) {
  return apiFetch<{ ok: true; veSdt: string }>('/api/xac-minh-sdt/xac-nhan', {
    method: 'POST',
    body: JSON.stringify({ soDienThoai: soDienThoai.trim(), ma, phien }),
  });
}

/** Gửi ý kiến: kiểm tra chống spam, sinh mã tra cứu 6 ký tự, lưu lại */
/** `xacMinhThem`: mã Turnstile tươi khi máy chủ đòi xác minh thêm (CAN_XAC_MINH_THEM — P88) */
export async function submitFeedback(draft: FeedbackDraft, xacMinhThem?: string): Promise<FeedbackSubmission> {

  await delay(1100);

  // Tuyến phòng thủ thứ 2: làm sạch + quét lại toàn bộ văn bản ngay trước khi lưu
  const content = sanitizeText(draft.content);
  const fullName = sanitizeText(draft.contact.fullName, 100);

  const isAnon = draft.contact.isAnonymous === true;

  if (!content.trim()) throw new Error('Nội dung ý kiến không được để trống.');
  if (!draft.category) throw new Error('Vui lòng chọn nhóm xử lý.');

  // ẨN DANH: KHÔNG yêu cầu họ tên / số điện thoại (bảo vệ người tố giác)
  if (!isAnon) {
    if (!fullName.trim()) throw new Error('Vui lòng nhập họ và tên.');
    if (!draft.contact.phone.trim()) throw new Error('Vui lòng nhập số điện thoại.');
  } else if (content.trim().length < 50) {
    throw new Error('Gửi ẩn danh cần mô tả chi tiết ít nhất 50 ký tự (thời gian, địa điểm, đối tượng) vì cán bộ không thể liên hệ lại để hỏi thêm.');
  }

  const contentScan = scanTextForThreats(content);
  if (!contentScan.safe) {
    throw new Error(
      `Nội dung chứa yếu tố không an toàn (${contentScan.reasons.join(', ')}). Vui lòng mô tả bằng lời văn thông thường.`
    );
  }
  if (!isAnon) {
    const nameScan = scanTextForThreats(fullName);
    if (!nameScan.safe) throw new Error('Họ tên chứa ký tự không hợp lệ.');
  }

  // Chặn ngôn từ thô tục/xúc phạm
  if (containsProfanity(content) || (!isAnon && containsProfanity(fullName))) {
    throw new Error('Nội dung chứa ngôn từ không phù hợp. Vui lòng diễn đạt lịch sự để ý kiến được tiếp nhận.');
  }

  // Kiểm tra số điện thoại nghiêm ngặt (bỏ qua khi ẩn danh — không có SĐT)
  if (!isAnon) {
    const phoneError = getPhoneError(draft.contact.phone);
    if (phoneError) throw new Error(`Số điện thoại: ${phoneError.toLowerCase()}.`);
  }

  // ============ CHẾ ĐỘ DATABASE: gửi lên backend, backend lưu vào MySQL ============
  // Backend kiểm tra CHỐNG SPAM + TỪ CẤM + SĐT lần nữa phía máy chủ (không tin trình duyệt)
  if (hasBackend) {
    /* Nhớ vé đã gửi đi: chỉ bỏ vé khi chính vé này bị từ chối — không xoá mù một
       vé mới vừa lấy trong lúc yêu cầu này đang chạy (trọng tài P90) */
    const veDaGui = layVe();
    /* Mất mạng ngay lúc bấm gửi: chuẩn bị xong thân yêu cầu rồi cất hàng chờ (P92).
       Ảnh không tải lên được thì prepareImages giữ dạng base64 — máy chủ vẫn nhận */
    let than: Record<string, unknown> | null = null;
    try {
      than = {
          content,
          normalizedContent: draft.analysis?.normalizedContent ?? content,
          category: draft.category,
          fullName,
          phone: draft.contact.phone.trim(),
          email: draft.contact.email.trim() || undefined,
          images: await prepareImages(draft.images),
          /* Tài liệu gửi thẳng dạng chuỗi — máy chủ kiểm an toàn bốn lớp trước
             khi lưu (lib/tai-lieu-an-toan.js). Không qua kho ảnh vì kho ảnh chỉ
             nhận ảnh, và tài liệu cần kiểm nội dung chứ không chỉ lưu trữ. */
          taiLieu: draft.taiLieu ?? [],
          /* Toạ độ nơi xảy ra vụ việc — người dân TỰ NGUYỆN bấm nút gửi.
             Không bấm thì trường này rỗng, máy chủ bỏ qua. */
          viTri: draft.viTri ?? null,
          wardId: draft.contact.wardId ?? null,
          /* Vé cổng vào (ADR-003 việc 23) — thay ô xác minh ở form */
          veVaoCua: veDaGui,
          /* Chỉ có khi máy chủ vừa đòi xác minh thêm vì mạng chung vượt ngưỡng */
          ...(xacMinhThem ? { xacMinhThem } : {}),
          phieuMoForm,
          otpToken: draft.contact.otpToken ?? '',
          /* Vé "đã xác minh số" — tin ẩn danh KHÔNG gửi (máy chủ cũng bỏ qua) */
          ...(!isAnon && draft.contact.veSdt ? { veSdt: draft.contact.veSdt } : {}),
          /* Mã phiên ẩn danh — máy chủ dùng để đối chiếu "vé" xác thực.
             Thiếu trường này thì gửi ẩn danh luôn báo "phiên không khớp". */
          anonId: draft.contact.anonId ?? '',
          /* MÃ THIẾT BỊ — để cán bộ khoá đúng máy phá hoại khi đánh dấu tin rác.
             Đơn có tên thiếu mã thì máy chủ trả 400 (ADR-003 việc 5); đơn ẩn
             danh thì máy chủ bỏ qua trường này (BUG-014). */
          deviceId: layMaThietBi(),
          isAnonymous: draft.contact.isAnonymous === true,
          /* Không gửi mức khẩn: máy chủ tự đánh giá theo nội dung (ADR-003 việc 10) */
          /* Mã lần gửi (P91): mạng đứt lúc chờ trả lời thì gửi lại cùng mã — máy chủ
             trả lại đúng mã tra cứu + PIN, không tạo đơn trùng */
          maLanGui: taoMaLanGui(),
        };
      if (coHangCho && typeof navigator !== 'undefined' && navigator.onLine === false) {
        throw new DaXepHang(await themTinCho(than, false));
      }
      /* Hạn chờ theo cỡ thân (như hàng chờ — hangChoGui.ts): mạng "treo" thì hết hạn ->
         rơi xuống nhánh cất hàng chờ bên dưới, không quay mãi ở nút Gửi (P92) */
      const body = JSON.stringify(than);
      return await apiFetch<FeedbackSubmission>('/api/submissions', {
        method: 'POST',
        body,
        signal: hanCho(Math.min(Math.max(60_000, (body.length / (32 * 1024)) * 1000), 15 * 60_000)),
      });
    } catch (e) {
      if (e instanceof DaXepHang || e instanceof KhongCatDuoc) throw e;
      /* Không tới được máy chủ (đứt mạng, cổng mạng trả trang lỗi) hoặc máy chủ lỗi
         5xx — có thể đã lưu mà chưa kịp trả lời: cất NGUYÊN thân yêu cầu (cùng mã lần
         gửi) để tự gửi lại khi có mạng; máy chủ nhận ra nếu đã lưu (P91).
         5xx CÓ mã lỗi (vd ENCRYPTION_UNAVAILABLE) là máy chủ nói rõ lý do -> báo ngay
         như 4xx, không cất (trọng tài P92: trước đây bà con chỉ thấy "mất mạng") */
      const st = (e as { status?: number; tuMayChu?: boolean; code?: string });
      if (than && coHangCho && (!st.tuMayChu || (Number(st.status) >= 500 && !st.code))) {
        try {
          throw new DaXepHang(await themTinCho(than, true));
        } catch (loiCat) {
          if (loiCat instanceof DaXepHang || loiCat instanceof KhongCatDuoc) throw loiCat;
          console.error('[gửi ý kiến] không cất được vào hàng chờ:', loiCat instanceof Error ? loiCat.message : loiCat);
        }
      }
      /* Vé cổng vào hết hạn -> hiện lại màn hình xác minh; lời máy chủ (có 113) giữ nguyên */
      if ((e as { code?: string })?.code === 'CAN_XAC_MINH' && layVe() === veDaGui) veHetHan();
      /* Mất mạng, máy chủ sập, tải ảnh lỗi... -> câu cố định có 113, thay cho
         "Failed to fetch". Lời giải thích của máy chủ thì giữ nguyên. */
      console.error('[gửi ý kiến] thất bại:', e instanceof Error ? e.message : e);
      throw loiGuiDeHieu(e);
    }
  }
  // ============ CHẾ ĐỘ DEMO: lưu localStorage như cũ ============

  // Chống spam trước khi cấp mã
  assertNotSpamming(content);

  const submission: FeedbackSubmission = {
    trackingCode: generateTrackingCode(),
    content,
    normalizedContent: draft.analysis?.normalizedContent ?? content,
    category: draft.category,
    contact: {
      fullName,
      phone: draft.contact.phone.trim(),
      ...(draft.contact.email.trim() ? { email: draft.contact.email.trim() } : {}),
    },
    images: draft.images,
    createdAt: new Date().toISOString(),
  };

  const list = readSubmissions();
  list.unshift(submission);
  saveSubmissions(list, submission);
  recordSubmitTime();

  return submission;
}


/** V2: Danh sách địa bàn (phường/xã) để chọn ở form */
export interface WardOption { id: number; name: string }
export async function fetchWards(): Promise<WardOption[]> {
  if (!hasBackend) return [];
  try {
    return await apiFetch<WardOption[]>('/api/submissions/wards');
  } catch {
    return [];
  }
}

/**
 * V10: Tra thông tin điểm QR định vị — dùng khi bà con quét mã QR dán tại
 * hiện trường (?diem=MÃ trên đường dẫn) để tự điền sẵn địa bàn.
 * Mã không hợp lệ hoặc chưa có backend -> trả null, form vẫn hoạt động bình thường.
 */
export interface QrPointInfo { name: string; ward_id: number; ward_name: string }
export async function fetchQrPointInfo(code: string): Promise<QrPointInfo | null> {
  if (!hasBackend || !code) return null;
  try {
    return await apiFetch<QrPointInfo>(`/api/submissions/qr-points/${encodeURIComponent(code)}`);
  } catch {
    return null;
  }
}


/* ============================================================
   XÁC THỰC OTP QUA EMAIL — bắt buộc trước khi gửi ý kiến
   ============================================================ */

export interface OtpSendResult {
  ok: boolean;
  message: string;
  expiresInMinutes: number;
  /** Chỉ có khi hệ thống CHƯA cấu hình email (chế độ demo) */
  devCode?: string;
  demoMode?: boolean;
}

/** Gửi mã 6 số về email của bà con */
export async function sendOtp(email: string): Promise<OtpSendResult> {
  return apiFetch<OtpSendResult>('/api/otp/send', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export interface OtpVerifyResult {
  ok: boolean;
  otpToken: string;
  message: string;
}

/** Kiểm tra mã — đúng thì nhận "vé" để gửi ý kiến (hiệu lực 15 phút) */
export async function verifyOtp(email: string, code: string): Promise<OtpVerifyResult> {
  return apiFetch<OtpVerifyResult>('/api/otp/verify', {
    method: 'POST',
    body: JSON.stringify({ email, code }),
  });
}


/* ============================================================
   MÃ XÁC THỰC ẨN DANH — không có email nên mã hiện trên màn hình
   ============================================================ */

export interface AnonCodeResult {
  ok: boolean;
  code: string;            // mã 6 số hiện trong ô vàng
  /** Mã phiên do máy chủ cấp — trình duyệt giữ và gửi lại khi xác nhận.
   *  Trước đây luồng ẩn danh khớp theo địa chỉ IP, nên mạng 4G đổi IP giữa
   *  chừng là báo "Mã đã hết hạn" dù bà con vừa lấy mã xong. */
  anonId: string;
  expiresInMinutes: number;
  message: string;
}

/**
 * Xin mã xác thực cho người gửi ẩn danh.
 *
 * @param prevAnonId Mã phiên của lần xin trước, nếu có. Máy chủ dùng nó để huỷ
 *   đúng mã cũ của CHÍNH bà con này.
 *
 *   Trước đây máy chủ huỷ mã theo địa chỉ IP. Nhà mạng di động cho hàng trăm
 *   thuê bao dùng chung một IP, nên người khác xin mã là mã của mình bị huỷ —
 *   bấm Xác nhận báo "Mã đã hết hạn" dù mã vẫn đang hiện trên màn hình.
 */
export async function requestAnonCode(prevAnonId?: string): Promise<AnonCodeResult> {
  return apiFetch<AnonCodeResult>('/api/otp/anon-code', {
    method: 'POST',
    body: JSON.stringify(prevAnonId ? { prevAnonId } : {}),
  });
}

/** Xác nhận mã ẩn danh — đúng thì nhận "vé" gửi tin báo (15 phút) */
export async function verifyAnonCode(code: string, anonId: string): Promise<OtpVerifyResult> {
  return apiFetch<OtpVerifyResult>('/api/otp/anon-verify', {
    method: 'POST',
    body: JSON.stringify({ code, anonId }),
  });
}

/** Kiểm tra thiết bị có đang bị tạm khoá không (gọi khi mở trang Gửi ý kiến) */
export async function kiemTraBiKhoa(): Promise<{ biKhoa: boolean; conLaiPhut?: number }> {
  if (!hasBackend) return { biKhoa: false };
  try {
    return await apiFetch('/api/submissions/kiem-tra-khoa', {
      method: 'POST',
      body: JSON.stringify({ deviceId: layMaThietBi() }),
    });
  } catch {
    /* Gọi hỏng thì KHÔNG chặn — thà để lọt còn hơn chặn oan vì lỗi mạng */
    return { biKhoa: false };
  }
}
