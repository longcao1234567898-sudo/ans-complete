/**
 * BÁO NGƯỜI DÂN KHI CÁN BỘ NHẮN — WEB PUSH TỰ CHỌN BẬT (P133, ADR-009)
 * ============================================================================
 *
 * VÌ SAO CẦN:
 * Cán bộ hỏi thêm trong phòng trao đổi, nhưng bà con đã đóng trang thì không biết
 * có câu hỏi, câu hỏi nằm đó hàng tuần. Không có số điện thoại để gọi (tố giác ẩn
 * danh), nên đường báo duy nhất là chính trình duyệt của bà con.
 *
 * ĐÁNH ĐỔI ĐÃ CHẤP NHẬN (người vận hành chọn ở P133, ghi ở ADR-009):
 * Để báo khi trang đã đóng, máy chủ phải giữ "địa chỉ nhận thông báo" của trình
 * duyệt — một MÃ ĐỊNH DANH THIẾT BỊ do Google/Apple/Mozilla cấp, gắn với tin tố
 * giác. Hãng đó nối được mã với một máy (và tài khoản trên máy). Nên:
 *   · chỉ lưu khi bà con TỰ BẤM BẬT, sau khi đọc lời nói rõ đánh đổi
 *   · chỉ người cầm vé PIN lưu / xoá được; không route cán bộ nào đọc ra
 *   · lưu MÃ HOÁ bằng khoá con riêng ('thong_bao_day'), không dùng chung khoá danh tính
 *   · tự xoá khi hồ sơ khép lại, bị xoá, đã xoá danh tính, hoặc sau 30 ngày
 *   · máy chủ thông báo trả "không còn" (404/410 — bà con gỡ quyền) thì xoá ngay
 *
 * THÔNG BÁO KHÔNG MANG NỘI DUNG:
 * Gửi yêu cầu RỖNG (RFC 8030 cho phép). Không mã hoá nội dung vì không có nội dung:
 * máy chủ của hãng chỉ biết "máy này có một thông báo lúc mấy giờ". Service worker
 * trên máy bà con tự hiện câu trung tính, không có chữ "Công an", "tố giác", "cán
 * bộ" — thông báo hiện trên màn hình khoá, người cầm máy nào cũng đọc được (cùng lý
 * do với lib/kenh-gui-ma.js). Vì không mã hoá nội dung nên cũng KHÔNG lưu khoá
 * p256dh/auth của trình duyệt — bớt một thứ để giữ.
 *
 * CHỈ GỌI TỚI MÁY CHỦ THÔNG BÁO CỦA HÃNG (allow-list, luật 5):
 * Địa chỉ do trình duyệt đưa lên — tức là do người dùng tự đặt được. Nhận địa chỉ
 * tuỳ ý thì máy chủ thành công cụ gọi vào mạng nội bộ (SSRF). Danh sách ở MAY_CHU_DAY.
 * Kiểm cả lúc nhận LẪN lúc gửi (không tin dữ liệu đã nằm trong CSDL).
 *
 * CẤU HÌNH (luật 1):
 *   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT — cả ba trống: tính năng tắt
 *   (bà con vẫn được báo khi trang còn mở). Khai thiếu / sai dạng / hai khoá không
 *   cùng cặp: TẮT và báo lỗi lúc khởi động — không nhận địa chỉ khi không gửi được.
 *   Khoá riêng là BÍ MẬT, chỉ đặt ở máy chủ (không bao giờ là biến VITE_*).
 *   Hai máy chủ tách (công khai nhận đăng ký, cán bộ gửi) phải khai CÙNG một cặp.
 */
import crypto from 'node:crypto';
import { maHoaTheoMucDich, giaiMaTheoMucDich } from './crypto.js';

export const MUC_DICH_KHOA = 'thong_bao_day';
export const SO_NGAY_GIU = 30;

/* Trạng thái còn trao đổi — PHẢI khớp TRANG_THAI_DUOC_CHAT ở routes/chat.js và
   routes/admin/chat.js. Hồ sơ đã khép lại thì không còn ai nhắn, giữ địa chỉ chỉ có hại. */
export const TRANG_THAI_CON_BAO = ['received', 'processing', 'pending_review'];

/* Hồ sơ nào còn được giữ địa chỉ: chưa vào thùng rác, chưa xoá danh tính (Nghị định
   13 — địa chỉ thông báo là dữ liệu gắn với thiết bị), còn trong luồng xử lý.
   ⚠️ Điều kiện này VIẾT THẲNG ở hai câu SQL (baoTinMoi, donDangKyHet) — không ghép
   chuỗi vào SQL (khong-duoc-pha.test.js G8). Sửa một chỗ thì sửa cả hai. */

/* ---------------------------------------------------------------------------
   ALLOW-LIST MÁY CHỦ THÔNG BÁO
   Chrome, Cốc Cốc, Samsung Internet, Opera, Brave: fcm.googleapis.com
   Firefox: updates.push.services.mozilla.com · Safari (macOS 13+, iOS 16.4+ khi đã
   thêm vào màn hình chính): web.push.apple.com · Edge: <tên>.notify.windows.com
   Trình duyệt dùng máy chủ khác -> 400, bà con vẫn được báo khi trang còn mở.
   --------------------------------------------------------------------------- */
const MAY_CHU_DAY = new Set(['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com']);
const DUOI_MAY_CHU_DAY = ['.notify.windows.com'];
const DAI_TOI_DA = 2048;

/** Địa chỉ hợp lệ -> chuỗi đã chuẩn hoá; còn lại -> null. */
export function kiemDiaChiDay(tho) {
  if (typeof tho !== 'string' || tho.length === 0 || tho.length > DAI_TOI_DA) return null;
  let u;
  try { u = new URL(tho); } catch { return null; }
  if (u.protocol !== 'https:' || u.username || u.password || u.port) return null;
  const ten = u.hostname.toLowerCase();
  const hopLe = MAY_CHU_DAY.has(ten)
    || DUOI_MAY_CHU_DAY.some((d) => ten.endsWith(d) && /^[a-z0-9-]+$/.test(ten.slice(0, -d.length)));
  if (!hopLe) return null;
  if (u.pathname.length < 2) return null;
  return u.href;
}

/* ---------------------------------------------------------------------------
   CẤU HÌNH VAPID
   --------------------------------------------------------------------------- */
const tuB64 = (s) => (/^[A-Za-z0-9_-]+$/.test(s) ? Buffer.from(s, 'base64url') : Buffer.alloc(0));

/** { bat, loi, lyDo, khoaCongKhai?, khoaRieng?, chuThe? } — loi=true là khai sai, cần báo to. */
export function cauHinhDay(env = process.env) {
  const cong = String(env.VAPID_PUBLIC_KEY || '').trim();
  const rieng = String(env.VAPID_PRIVATE_KEY || '').trim();
  const chuThe = String(env.VAPID_SUBJECT || '').trim();
  const tat = (lyDo) => ({ bat: false, loi: true, lyDo: `${lyDo} — TẮT thông báo khi đã đóng trang` });

  if (!cong && !rieng && !chuThe) {
    return { bat: false, loi: false, lyDo: 'chưa khai VAPID_* (chỉ báo khi trang còn mở)' };
  }
  if (!cong || !rieng || !chuThe) return tat('khai thiếu: cần đủ VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT');
  /* Hãng dùng địa chỉ này để liên hệ khi máy chủ gửi sai; Apple từ chối vé không có nó */
  if (!/^(mailto:[^\s@]+@[^\s@]+\.[^\s@]+|https:\/\/[^\s]+)$/.test(chuThe)) {
    return tat('VAPID_SUBJECT phải dạng mailto:thu@donvi hoặc https://...');
  }
  const diem = tuB64(cong);
  if (diem.length !== 65 || diem[0] !== 4) return tat('VAPID_PUBLIC_KEY sai dạng (cần 65 byte base64url, điểm P-256 không nén)');
  if (tuB64(rieng).length !== 32) return tat('VAPID_PRIVATE_KEY sai dạng (cần 32 byte base64url)');

  const x = diem.subarray(1, 33).toString('base64url');
  const y = diem.subarray(33).toString('base64url');
  let khoaRieng;
  let khoaCong;
  try {
    khoaRieng = crypto.createPrivateKey({ key: { kty: 'EC', crv: 'P-256', d: rieng, x, y }, format: 'jwk' });
    khoaCong = crypto.createPublicKey({ key: { kty: 'EC', crv: 'P-256', x, y }, format: 'jwk' });
  } catch {
    return tat('khoá VAPID không đọc được');
  }
  /* Hai khoá phải cùng một cặp — ký thử rồi kiểm. Lệch cặp thì mọi thông báo bị hãng
     từ chối (403) mà không ai biết vì sao. */
  const mau = Buffer.from('kiem-cap-khoa-vapid');
  const ky = crypto.sign('sha256', mau, { key: khoaRieng, dsaEncoding: 'ieee-p1363' });
  if (!crypto.verify('sha256', mau, { key: khoaCong, dsaEncoding: 'ieee-p1363' }, ky)) {
    return tat('VAPID_PUBLIC_KEY và VAPID_PRIVATE_KEY không cùng một cặp');
  }
  return { bat: true, loi: false, lyDo: '', khoaCongKhai: cong, khoaRieng, chuThe };
}

let cauHinhNho = null;
export function layCauHinhDay() {
  if (!cauHinhNho) cauHinhNho = cauHinhDay(process.env);
  return cauHinhNho;
}

/* ---------------------------------------------------------------------------
   VÉ VAPID (RFC 8292): JWT ES256 — aud là gốc địa chỉ, hạn 12 giờ (trần là 24)
   --------------------------------------------------------------------------- */
const b64 = (v) => Buffer.from(v).toString('base64url');

export function taoVeVapid(diaChi, cauHinh, bayGioMs = Date.now()) {
  const dau = b64(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const than = b64(JSON.stringify({
    aud: new URL(diaChi).origin,
    exp: Math.floor(bayGioMs / 1000) + 12 * 3600,
    sub: cauHinh.chuThe,
  }));
  const ky = crypto.sign('sha256', Buffer.from(`${dau}.${than}`), { key: cauHinh.khoaRieng, dsaEncoding: 'ieee-p1363' });
  return `${dau}.${than}.${b64(ky)}`;
}

/* Hãng giữ thông báo tối đa 1 ngày khi máy đang tắt — đủ cho máy để qua đêm, không
   để hãng giữ dấu vết lâu hơn cần */
const TTL_GIAY = 24 * 3600;
const HET_GIO_GUI_MS = 10_000;

/* Tiêm được cho kiểm thử — đặt tên goiMang để lan can SSRF (ra-soat-owasp.test.js A10)
   soi nó như soi fetch, cùng lối lib/du-bao-mua.js */
const FETCH_GOC = globalThis.fetch.bind(globalThis);
let goiMang = FETCH_GOC;

/** Địa chỉ đã qua allow-list máy chủ thông báo. Không qua thì NÉM — không bao giờ gọi
 *  ra một địa chỉ chưa kiểm, kể cả khi nơi gọi quên kiểm. */
function urlMayChuDay(diaChi) {
  const da = kiemDiaChiDay(diaChi);
  if (!da) throw new Error('địa chỉ ngoài danh sách máy chủ thông báo');
  return da;
}

/** Gửi một thông báo rỗng. Trả mã HTTP; đứt mạng / hết giờ thì ném lỗi. */
async function guiRong(diaChi, cauHinh) {
  const c = new AbortController();
  const hen = setTimeout(() => c.abort(), HET_GIO_GUI_MS);
  try {
    const res = await goiMang(urlMayChuDay(diaChi), {
      method: 'POST',
      /* Máy chủ thông báo không có lý do gì để chuyển hướng — chuyển hướng là dấu hiệu lạ,
         đi theo là ra khỏi allow-list */
      redirect: 'error',
      headers: {
        TTL: String(TTL_GIAY),
        Authorization: `vapid t=${taoVeVapid(diaChi, cauHinh)}, k=${cauHinh.khoaCongKhai}`,
      },
      signal: c.signal,
    });
    await res.arrayBuffer?.().catch(() => {});   // trả kết nối về bể
    return res.status;
  } finally {
    clearTimeout(hen);
  }
}

/* ---------------------------------------------------------------------------
   ĐỌC / GHI BẢNG dang_ky_thong_bao (database/nang_cap_v41.sql)
   --------------------------------------------------------------------------- */
export const thieuBang = (e) => e?.code === 'ER_NO_SUCH_TABLE' || e?.errno === 1146
  || /no such table|doesn't exist/i.test(String(e?.message || ''));

/** Bảng có chưa (chưa chạy v41 thì tính năng coi như tắt, không vỡ trang). */
export async function coBangDangKy(pool) {
  try {
    await pool.query('SELECT 1 FROM dang_ky_thong_bao LIMIT 1');
    return true;
  } catch (e) {
    if (thieuBang(e)) return false;
    throw e;
  }
}

export async function coDangKy(pool, submissionId) {
  const [r] = await pool.query('SELECT 1 AS co FROM dang_ky_thong_bao WHERE submission_id = ? AND het_han > NOW() LIMIT 1', [submissionId]);
  return r.length > 0;
}

/** Lưu (hoặc thay) địa chỉ của một hồ sơ. Khoá chính theo hồ sơ: bật dồn bao nhiêu
 *  lần cùng lúc cũng chỉ một dòng (luật 6 — không đếm rồi mới ghi). */
export async function luuDangKy(pool, submissionId, diaChi) {
  await pool.query(
    `INSERT INTO dang_ky_thong_bao (submission_id, dia_chi_ma_hoa, tao_luc, het_han)
     VALUES (?, ?, NOW(), NOW() + INTERVAL ? DAY)
     ON DUPLICATE KEY UPDATE dia_chi_ma_hoa = VALUES(dia_chi_ma_hoa), tao_luc = VALUES(tao_luc), het_han = VALUES(het_han)`,
    [submissionId, maHoaTheoMucDich(MUC_DICH_KHOA, diaChi), SO_NGAY_GIU]
  );
}

export async function xoaDangKy(pool, submissionId) {
  await pool.query('DELETE FROM dang_ky_thong_bao WHERE submission_id = ?', [submissionId]);
}

/**
 * Báo cho người dân của một hồ sơ là có tin mới. Gọi sau khi cán bộ nhắn.
 * Trả: 'tat' | 'khong_co' | 'da_gui' | 'da_xoa' | 'loi_tam'. Không ném lỗi mạng;
 * lỗi CSDL thì ném để nơi gọi ghi log.
 *
 * Nhật ký KHÔNG bao giờ ghi địa chỉ (là mã định danh thiết bị) — chỉ mã HTTP.
 */
export async function baoTinMoi(pool, submissionId) {
  const ch = layCauHinhDay();
  if (!ch.bat) return 'tat';
  let dong;
  try {
    [dong] = await pool.query(
      `SELECT d.dia_chi_ma_hoa
         FROM dang_ky_thong_bao d
         JOIN submissions s ON s.id = d.submission_id
        WHERE d.submission_id = ? AND d.het_han > NOW()
          AND s.deleted_at IS NULL AND COALESCE(s.identity_erased, 0) = 0 AND s.status IN (?)
        LIMIT 1`,
      [submissionId, TRANG_THAI_CON_BAO]
    );
  } catch (e) {
    if (thieuBang(e)) return 'khong_co';
    throw e;
  }
  if (!dong.length) return 'khong_co';

  /* Kiểm lại allow-list lúc GỬI: dòng trong CSDL có thể đã bị sửa tay / ghi bằng mã cũ */
  const diaChi = kiemDiaChiDay(giaiMaTheoMucDich(MUC_DICH_KHOA, dong[0].dia_chi_ma_hoa));
  if (!diaChi) {
    await xoaDangKy(pool, submissionId);
    console.warn('[THÔNG BÁO ĐẨY] địa chỉ đã lưu không giải mã được hoặc ngoài danh sách cho phép — đã xoá');
    return 'da_xoa';
  }

  let ma;
  try {
    ma = await guiRong(diaChi, ch);
  } catch (e) {
    console.warn(`[THÔNG BÁO ĐẨY] không gửi được (${e?.name === 'AbortError' ? 'hết giờ' : 'mạng'}) — tin vẫn lưu, bà con thấy khi mở trang`);
    return 'loi_tam';
  }
  if (ma >= 200 && ma < 300) return 'da_gui';
  /* 404/410: bà con đã gỡ quyền / trình duyệt đổi địa chỉ. 400/403: địa chỉ hỏng hoặc
     đăng ký bằng cặp khoá khác (đã thay khoá VAPID) — gửi lại cũng hỏng mãi. Xoá. */
  if ([400, 403, 404, 410].includes(ma)) {
    await xoaDangKy(pool, submissionId);
    if (ma === 400 || ma === 403) console.warn(`[THÔNG BÁO ĐẨY] máy chủ thông báo từ chối (mã ${ma}) — đã xoá đăng ký; kiểm hai máy chủ có khai CÙNG cặp khoá VAPID`);
    return 'da_xoa';
  }
  console.warn(`[THÔNG BÁO ĐẨY] máy chủ thông báo trả mã ${ma} — bỏ lần này, giữ đăng ký`);
  return 'loi_tam';
}

/* ---------------------------------------------------------------------------
   TỰ DỌN — không chờ ai mở trang nào (cùng lối lib/vong-doi-dau-noi.js)
   --------------------------------------------------------------------------- */
export async function donDangKyHet(pool) {
  try {
    const [kq] = await pool.query(
      `DELETE FROM dang_ky_thong_bao
        WHERE het_han <= NOW()
           OR NOT EXISTS (SELECT 1 FROM submissions s
                           WHERE s.id = dang_ky_thong_bao.submission_id
                             AND s.deleted_at IS NULL AND COALESCE(s.identity_erased, 0) = 0 AND s.status IN (?))`,
      [TRANG_THAI_CON_BAO]
    );
    return Number(kq?.affectedRows || 0);
  } catch (e) {
    if (thieuBang(e)) return 0;
    throw e;
  }
}

const CHU_KY_DON_MS = 60 * 60_000;

/**
 * Gọi ở CẢ BA điểm vào (index.js, may-chu-cong-khai.js, may-chu-can-bo.js): báo
 * cấu hình lúc khởi động, rồi tự dọn mỗi giờ. Dọn chạy CẢ KHI tính năng tắt — địa
 * chỉ lưu từ lúc còn bật vẫn phải hết hạn đúng hẹn.
 */
export function batThongBaoDay(pool, { chuKyMs = CHU_KY_DON_MS } = {}) {
  const ch = layCauHinhDay();
  if (ch.bat) console.log('🔔 Thông báo khi đã đóng trang (Web Push): BẬT');
  else if (ch.loi) console.error(`🔴 Thông báo khi đã đóng trang: ${ch.lyDo}`);
  else console.log(`ℹ️  Thông báo khi đã đóng trang: tắt — ${ch.lyDo}`);

  const motLuot = async () => {
    try {
      const so = await donDangKyHet(pool);
      if (so > 0) console.log(`🧹 Đã xoá ${so} địa chỉ nhận thông báo hết dùng (hồ sơ khép lại / quá ${SO_NGAY_GIU} ngày)`);
    } catch (err) {
      console.error('🔴 KHÔNG dọn được địa chỉ nhận thông báo — sẽ thử lại chu kỳ sau:', err.message);
    }
  };
  motLuot();
  const hen = setInterval(motLuot, chuKyMs);
  hen.unref?.();
  return { dung: () => clearInterval(hen) };
}

/* ---- Chỉ cho test ---------------------------------------------------------- */
export function _datLaiChoTest() { cauHinhNho = null; }
export function _datHamGuiChoTest(fn) { goiMang = fn ?? FETCH_GOC; }
export const _maHoaChoTest = (s) => maHoaTheoMucDich(MUC_DICH_KHOA, s);
export const _giaiMaChoTest = (s) => giaiMaTheoMucDich(MUC_DICH_KHOA, s);
