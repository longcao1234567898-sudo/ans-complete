/**
 * GIỜ CỦA KHO VÀ NGÀY VIỆT NAM (BUG-068)
 * ============================================================================
 *
 * Vì sao có tệp này: máy chủ Node và kho MySQL mỗi bên hiểu "bây giờ" theo múi giờ của
 * mình. mysql2 mặc định đổi Date thành chuỗi giờ theo múi giờ của TIẾN TRÌNH NODE, còn
 * NOW(), CURDATE(), DEFAULT CURRENT_TIMESTAMP theo múi giờ của PHIÊN KẾT NỐI KHO. Hai bên
 * khác nhau (Ubuntu mặc định UTC, kho đặt +07:00) thì hồ sơ còn 2 giờ bị tính quá hạn, giờ
 * tạo đọc ra lệch 7 giờ; hai bên cùng UTC thì "hôm nay" đổi ngày lúc 7 giờ sáng.
 *
 * CÁCH CHỮA — chuẩn hoá về UTC, chỉ đổi sang ngày Việt Nam ở chỗ cần:
 *   1. Mọi kết nối của pool (src/db.js) ghim phiên về UTC (SET time_zone = '+00:00') và
 *      mysql2 đổi Date <-> DATETIME theo UTC (timezone: 'Z'). Giá trị thô trong kho luôn là
 *      giờ UTC, không phụ thuộc múi giờ của máy Node lẫn múi giờ mặc định của kho.
 *   2. Chỗ nào cần NGÀY / GIỜ LỊCH Việt Nam thì đổi tường minh bằng các hàm dưới đây:
 *      lọc ("hôm nay", "từ ngày… đến ngày…") bằng mốc tính ở Node truyền làm tham số;
 *      gom (theo ngày, khung giờ, thứ; số ngày quá hạn) bằng biểu thức SQL dời +7 giờ.
 *   3. Lúc khởi động so đồng hồ kho với đồng hồ Node và kiểm phiên đã thật sự ở UTC
 *      (kiemGioKho) — lệch thì máy chủ cán bộ từ chối chạy (luật 1).
 *
 * ĐÁNH ĐỔI ĐÃ CHẤP NHẬN (chọn ở phiên FIX BUG-068):
 *   · Chọn UTC chứ không ghim +07:00 vì DỮ LIỆU ĐANG CÓ: kho chạy thật (Render + Aiven) là
 *     Node UTC + kho UTC, nên mọi giá trị thô đang là giờ UTC. Ghim UTC thì đọc hàng cũ
 *     đúng ngay, không phải đổi dữ liệu. Ghim +07:00 thì phải cộng 7 giờ cho mọi cột
 *     DATETIME của cả kho, đúng một lần, khớp đúng lúc đổi mã — chạy hai lần hay chạy lệch
 *     lúc là dữ liệu lệch vĩnh viễn (bảng nhật ký còn cấm UPDATE bằng trigger).
 *   · Giá phải trả: câu SQL cần ngày VN phải viết qua hàm ở đây. Test soát tĩnh
 *     (tests/mui-gio-kho.test.js) chặn CURDATE(), DATE(cột), HOUR(cột)... viết thẳng.
 *   · Lệch +7 giờ CỐ ĐỊNH, không dùng CONVERT_TZ('Asia/Ho_Chi_Minh'): Việt Nam không đổi
 *     giờ mùa hè từ 1975, và CONVERT_TZ theo tên vùng trả NULL trên kho chưa nạp bảng múi
 *     giờ (vDBS, Aiven không chắc có) — NULL trong WHERE là âm thầm mất dữ liệu thống kê.
 *   · Không thêm biến môi trường nào (B5): ngưỡng, múi giờ là hằng số ở đây, có review.
 */

import { laLoiKhoTamNgung, traLoiKhoTamNgung } from './han-cho-kho.js';

/** Múi giờ của mọi phiên kết nối kho (src/db.js) */
export const MUI_GIO_PHIEN_KHO = '+00:00';
/** Lệch của giờ Việt Nam so với UTC — cố định, Việt Nam không đổi giờ mùa hè */
const LECH_VN_MS = 7 * 3600_000;
/** Đồng hồ kho lệch đồng hồ máy chủ quá mức này là cấu hình hỏng */
export const LECH_DONG_HO_TOI_DA_MS = 60_000;
/** Kho chưa trả lời lúc khởi động thì thử lại phép kiểm sau mỗi khoảng này */
export const KIEM_LAI_SAU_MS = 10_000;

/* ---------- Phía Node: mốc ngày Việt Nam, truyền vào SQL làm THAM SỐ ---------- */
/* Lọc theo ngày ("hôm nay", "từ ngày… đến ngày…") thì so CỘT THÔ với mốc tính sẵn ở Node:
   không bọc hàm quanh cột nên vẫn dùng được chỉ mục. Đồng hồ Node và đồng hồ kho được
   kiemGioKho() giữ lệch nhau dưới LECH_DONG_HO_TOI_DA_MS. */

const DANG_NGAY = /^\d{4}-\d{2}-\d{2}$/;

/** Ngày Việt Nam 'YYYY-MM-DD' của một thời điểm (mặc định: bây giờ) */
export const ngayVNChuoi = (moc = Date.now()) => new Date(Number(moc) + LECH_VN_MS).toISOString().slice(0, 10);

/**
 * Thời điểm 00:00 giờ Việt Nam của ngày 'YYYY-MM-DD' (Date, đưa thẳng vào tham số SQL).
 * Sai dạng hoặc ngày không có thật (2026-02-30) -> null: người gọi tự quyết báo lỗi.
 */
export function dauNgayVN(chuoi) {
  const s = String(chuoi ?? '');
  if (!DANG_NGAY.test(s)) return null;
  const nuaDemUtc = new Date(`${s}T00:00:00Z`);
  if (Number.isNaN(nuaDemUtc.getTime()) || nuaDemUtc.toISOString().slice(0, 10) !== s) return null;
  return new Date(nuaDemUtc.getTime() - LECH_VN_MS);
}

/** 00:00 giờ Việt Nam hôm nay */
export const dauHomNayVN = () => dauNgayVN(ngayVNChuoi());

/* ---------- Biểu thức SQL: GOM theo ngày / giờ Việt Nam ---------- */
/* Đầu vào là tên cột hoặc NOW() do mã viết sẵn — KHÔNG BAO GIỜ là dữ liệu người dùng.
   Viết bằng DATE_ADD(…, INTERVAL 7 HOUR) (không viết "+ INTERVAL") để một dạng duy nhất
   cho bộ dịch MySQL -> SQLite của test (tests/gia-lap/dich-gio-vn-sqlite.js). */

/** Giờ UTC thô trong kho -> giờ lịch Việt Nam */
export const sangGioVN = (cot) => `DATE_ADD(${cot}, INTERVAL 7 HOUR)`;
/** Ngày Việt Nam của một cột thời gian */
export const ngayVNSql = (cot) => `DATE(${sangGioVN(cot)})`;
/** Khung giờ (0–23) theo giờ Việt Nam */
export const gioVNSql = (cot) => `HOUR(${sangGioVN(cot)})`;
/** Thứ trong tuần theo ngày Việt Nam (1 = Chủ nhật … 7 = Thứ bảy, như DAYOFWEEK) */
export const thuVNSql = (cot) => `DAYOFWEEK(${sangGioVN(cot)})`;
/** Số ngày lịch Việt Nam từ `tu` đến `den` (như DATEDIFF(den, tu)) */
export const soNgayVNSql = (den, tu) => `DATEDIFF(${sangGioVN(den)}, ${sangGioVN(tu)})`;

/**
 * Hỏi kho: đồng hồ có khớp đồng hồ máy chủ không, phiên có thật sự ở UTC không, một Date
 * gửi đi có quay về nguyên vẹn không. Đi qua đúng `pool` mọi route dùng.
 * Ném lỗi nếu không nói chuyện được với kho (để người gọi phân biệt với "kho trả lời sai").
 * @returns {Promise<{ ok: boolean, lyDo?: string, lechMs: number, muiGio: string, muiGioChung: string }>}
 */
export async function kiemGioKho(pool) {
  const mau = new Date(Math.floor(Date.now() / 1000) * 1000);
  const truoc = Date.now();
  const [[r]] = await pool.query(
    `SELECT NOW(3) AS bay_gio, @@session.time_zone AS mui_gio, @@global.time_zone AS mui_gio_chung,
            @@system_time_zone AS mui_gio_may, CAST(? AS DATETIME) AS khu_hoi`,
    [mau]
  );
  const sau = Date.now();
  const bayGio = r.bay_gio instanceof Date ? r.bay_gio.getTime() : NaN;
  const lechMs = bayGio - (truoc + sau) / 2;
  const muiGio = String(r.mui_gio);
  const muiGioChung = `${r.mui_gio_chung} (máy kho: ${r.mui_gio_may})`;
  const kq = { ok: true, lechMs, muiGio, muiGioChung };
  if (muiGio !== MUI_GIO_PHIEN_KHO) {
    return { ...kq, ok: false, lyDo: `phiên kết nối kho đang ở múi giờ ${muiGio}, không phải ${MUI_GIO_PHIEN_KHO} — lớp ghim múi giờ ở src/db.js không chạy` };
  }
  if (!(r.khu_hoi instanceof Date) || r.khu_hoi.getTime() !== mau.getTime()) {
    return { ...kq, ok: false, lyDo: `giờ gửi vào kho đọc ra không khớp (${mau.toISOString()} -> ${r.khu_hoi instanceof Date ? r.khu_hoi.toISOString() : r.khu_hoi}) — tuỳ chọn timezone của mysql2 ở src/db.js sai` };
  }
  if (!Number.isFinite(lechMs) || Math.abs(lechMs) > LECH_DONG_HO_TOI_DA_MS) {
    return { ...kq, ok: false, lyDo: `đồng hồ kho lệch đồng hồ máy chủ ${Math.round(lechMs / 1000)} giây (cho phép ${LECH_DONG_HO_TOI_DA_MS / 1000} giây) — kiểm NTP trên máy chủ và giờ của kho` };
  }
  return kq;
}

/**
 * Chạy phép kiểm lúc khởi động. Kho chưa trả lời thì KHÔNG bỏ qua: thử lại mỗi
 * KIEM_LAI_SAU_MS tới khi kho trả lời rồi mới kết luận (kho lên sau máy chủ là chuyện
 * thường sau khi mất điện — không được để máy chủ chạy luôn mà chưa từng kiểm).
 *
 * @param {object} pool  pool của src/db.js
 * @param {object} o
 * @param {string} o.ten        tên máy chủ cho dòng nhật ký
 * @param {boolean} o.tuChoi    true: sai thì gọi o.dung() (máy chủ cán bộ); false: chỉ báo đỏ
 * @param {(loi: Error) => void} [o.dung]  mặc định: in lỗi rồi thoát mã 1
 * @returns {Promise<void>}  lần kiểm ĐẦU TIÊN xong (kho trả lời) hoặc kho chưa trả lời
 *                          (lúc đó việc thử lại chạy nền). Sai mà tuChoi -> promise bị từ chối.
 */
export function batKiemGioKho(pool, { ten, tuChoi, dung = macDinhDung }) {
  const ketLuan = (kq) => {
    if (kq.ok) {
      gioKhoDaKiem = true;
      console.log(`🕒 [${ten}] Giờ kho khớp máy chủ (lệch ${Math.round(kq.lechMs)} ms; phiên ${kq.muiGio}, múi giờ chung của kho ${kq.muiGioChung})`);
      return;
    }
    const thu = `🔴 ĐỒNG HỒ / MÚI GIỜ KHO SAI [${ten}] (BUG-068): ${kq.lyDo}.\n`
      + '   Hạn xử lý, "quá hạn", "hôm nay" và mọi thống kê theo ngày sẽ sai.';
    if (tuChoi) {
      throw new Error(`${thu}\n   Máy chủ KHÔNG chạy cho tới khi sửa xong (luật 1).`);
    }
    console.error(`${thu}\n   Máy chủ công khai VẪN NHẬN TIN (kênh tố giác không được tắt vì lỗi giờ) — sửa ngay.`);
  };
  const lan = async () => {
    try {
      return { kq: await kiemGioKho(pool) };
    } catch (e) {
      /* Chỉ lỗi "không nói chuyện được với kho" mới được chờ thử lại. Kho trả lời mà câu
         kiểm lỗi (quyền, cú pháp…) là không kiểm được -> coi như sai (fail-safe). */
      if (laLoiKhoTamNgung(e)) return { loiKetNoi: e };
      return { kq: { ok: false, lyDo: `câu kiểm giờ kho lỗi (${e?.code || e?.message})`, lechMs: NaN, muiGio: '?', muiGioChung: '?' } };
    }
  };
  return lan().then(({ kq, loiKetNoi }) => {
    if (kq) return ketLuan(kq);
    console.error(`⚠️  [${ten}] Chưa kiểm được giờ kho (${loiKetNoi?.code || 'không nối được'}) — thử lại mỗi ${KIEM_LAI_SAU_MS / 1000} giây`);
    const hen = setInterval(async () => {
      const l = await lan();
      if (!l.kq) return;
      clearInterval(hen);
      try { ketLuan(l.kq); } catch (e) { dung(e); }
    }, KIEM_LAI_SAU_MS);
    hen.unref?.();
    return undefined;
  });
}

/* Tiến trình này đã kiểm giờ kho và thấy đúng chưa. Chỉ batKiemGioKho đặt thành true. */
let gioKhoDaKiem = false;

/**
 * Chặn phần cán bộ cho tới khi giờ kho đã kiểm xong và đúng: kho lên SAU máy chủ thì từ
 * lúc kho trả lời tới lần kiểm lại kế tiếp (tối đa KIEM_LAI_SAU_MS) không được phục vụ
 * hạn xử lý, "quá hạn", nhật ký bằng đồng hồ chưa kiểm. Trả 503 "thử lại sau" như khi kho
 * tạm ngưng. Gắn ở máy chủ có tuChoi (cán bộ, gộp) — không gắn ở kênh nhận tin công khai.
 */
export function chanKhiChuaKiemGio(_req, res, next) {
  if (gioKhoDaKiem) return next();
  return traLoiKhoTamNgung(res);
}

function macDinhDung(e) {
  console.error(e?.message || e);
  process.exit(1);
}
