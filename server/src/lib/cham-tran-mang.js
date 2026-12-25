/**
 * ĐẾM LƯỢT CHẠM TRẦN THEO MẠNG (BUG-071)
 * ============================================================================
 *
 * Trần theo mạng (20 tin / giờ, 6 tin ẩn danh / ngày) KHÔNG còn chặn hẳn: dưới CGNAT của 4G
 * một IP công cộng chung cho rất nhiều thuê bao, chặn hẳn là chặn người tố giác thật. Chạm
 * trần thì đòi xác minh thêm như ngưỡng mềm (routes/submissions.js). Con số trần cũ giữ lại
 * làm MỐC ĐẾM: người vận hành cần biết mạng chung ở địa bàn chạm mốc này bao nhiêu lần mỗi
 * ngày để biết trần có hợp với địa bàn không — số IP công cộng nhà mạng cấp cho địa bàn là
 * thứ không ai biết trước.
 *
 * KHÔNG LƯU MẠNG: khoá đếm chỉ có NGÀY + loại trần + kết quả. Không IP, không bản băm IP —
 * đếm theo mạng là dựng lại danh sách "mạng nào hay gửi tố giác", thứ không được có.
 *
 * Bộ đếm: bảng dem_gioi_han (cùng bảng của lib/dem-gioi-han.js), một câu INSERT ... ON
 * DUPLICATE KEY UPDATE so = so + 1 — atomic, không SELECT rồi ghi (luật 6). Dòng sống 3 ngày
 * (đủ để đọc hôm nay và hai ngày trước), dọn chung với các dòng hết hạn khác.
 *
 * Báo: nhật ký hệ thống (nhóm "Cảnh báo của hệ thống", staff NULL, không IP) ghi ở lượt thứ
 * 1, 10, 100, 1000... của mỗi loại trong ngày — đủ để thấy độ lớn mà không ghi một dòng cho
 * mỗi tin. Đọc đủ số: docChamTranMang().
 *
 * Không bao giờ ném lỗi ra ngoài: đếm hỏng không được làm hỏng việc bà con gửi tin.
 */
import { ghiNhatKy } from './helpers.js';

export const LOAI_TRAN = ['an_danh_ngay', 'gio'];
export const KET_QUA = ['doi', 'qua', 'chan_lu'];   // bị đòi xác minh thêm · đã qua · chặn ở trần lũ
const TIEN_TO = 'cham-tran-mang:';
const SONG_GIAY = 3 * 24 * 3600;

/** Ngày theo giờ Việt Nam (UTC+7, không đổi giờ mùa) — "hôm nay" của người vận hành */
export function ngayVN(luc = Date.now()) {
  return new Date(luc + 7 * 3600_000).toISOString().slice(0, 10);
}

const laLuyThuaMuoi = (n) => n >= 1 && 10 ** Math.round(Math.log10(n)) === n;

/**
 * Ghi một lượt chạm trần. `tran`, `ketQua`: allow-list ở trên (khác thì bỏ qua).
 * @returns {Promise<number|null>} số lượt của loại này trong ngày sau khi ghi, null nếu không ghi được
 */
export async function ghiChamTran(pool, tran, ketQua) {
  if (!LOAI_TRAN.includes(tran) || !KET_QUA.includes(ketQua)) return null;
  const ngay = ngayVN();
  const khoa = `${TIEN_TO}${ngay}:${tran}:${ketQua}`;
  try {
    await pool.query(
      `INSERT INTO dem_gioi_han (khoa, so, het_han) VALUES (?, 1, NOW() + INTERVAL ? SECOND)
       ON DUPLICATE KEY UPDATE so = so + 1`,
      [khoa, SONG_GIAY]
    );
    const [[dong]] = await pool.query('SELECT so FROM dem_gioi_han WHERE khoa = ?', [khoa]);
    const so = Number(dong?.so ?? 0);
    /* Đọc lại sau khi tăng không atomic với lượt tăng: hai lượt song song có thể cùng đọc một
       số — nhật ký thừa/thiếu một dòng mốc, con số trong bảng vẫn đúng. Chấp nhận. */
    if (laLuyThuaMuoi(so)) {
      console.warn(`[trần mạng] ${ngay}: ${so} lượt ${tran}/${ketQua}`);
      /* req = null: không staff, không IP */
      await ghiNhatKy(pool, null, { hanhDong: 'cham_tran_mang', chiTiet: { ngay, tran, ketQua, soLuot: so } });
    }
    return so;
  } catch (e) {
    console.warn('[trần mạng] không đếm được:', e.message);
    return null;
  }
}

/**
 * Số lượt chạm trần theo ngày (mới nhất trước), cho người vận hành.
 * @returns {Promise<Array<{ngay: string, tran: string, doi: number, qua: number, chan_lu: number}>>}
 */
export async function docChamTranMang(pool) {
  try {
    const [rows] = await pool.query(
      `SELECT khoa, so FROM dem_gioi_han WHERE khoa LIKE 'cham-tran-mang:%' ORDER BY khoa DESC`
    );
    const gom = new Map();
    for (const { khoa, so } of rows) {
      const [ngay, tran, ketQua] = String(khoa).slice(TIEN_TO.length).split(':');
      if (!LOAI_TRAN.includes(tran) || !KET_QUA.includes(ketQua)) continue;
      const k = `${ngay}:${tran}`;
      if (!gom.has(k)) gom.set(k, { ngay, tran, doi: 0, qua: 0, chan_lu: 0 });
      gom.get(k)[ketQua] = Number(so);
    }
    return [...gom.values()];
  } catch (e) {
    console.warn('[trần mạng] không đọc được số đếm:', e.message);
    return [];
  }
}
