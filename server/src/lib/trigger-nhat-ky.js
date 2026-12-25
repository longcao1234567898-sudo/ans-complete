/**
 * KIỂM TRIGGER "NHẬT KÝ CHỈ GHI THÊM" LÚC KHỞI ĐỘNG (BUG-069)
 * ============================================================================
 *
 * Vì sao có tệp này: lời hứa ADR-003 "nhật ký cán bộ và ghi chú nội bộ không ai sửa, xoá
 * được" nằm ở bốn trigger trong kho (database/nang_cap_v27.sql, nang_cap_v28.sql). Trigger
 * có thể không có mà không ai biết: kho thuê bật binlog, tài khoản quản trị không có SUPER
 * thì CREATE TRIGGER báo ERROR 1419 — chép/dựng kho bỏ sót dòng lỗi đó là mất trigger,
 * web vẫn chạy như thường. Mối đe doạ #2 (cán bộ xoá dấu vết) mất lớp chặn ở kho lặng lẽ.
 *
 * CÁCH KIỂM — THỬ HÀNH VI, KHÔNG ĐỌC DANH SÁCH TRIGGER:
 *   Trên MỘT kết nối riêng, trong MỘT giao dịch luôn ROLLBACK: ghi thử một dòng vào từng bảng
 *   rồi thử UPDATE, DELETE đúng dòng đó. Trigger còn chặn thì UPDATE/DELETE bị kho từ chối
 *   bằng SIGNAL (errno 1644). Không bị từ chối = trigger thiếu, hoặc cùng tên mà sai bảng,
 *   sai sự kiện, thân không báo lỗi — cả ba bị bắt như nhau vì chỉ xét kết quả.
 *
 * ĐÁNH ĐỔI ĐÃ CHẤP NHẬN (chọn ở phiên FIX BUG-069):
 *   · Không đọc information_schema.TRIGGERS / SHOW TRIGGERS: tài khoản quyền tối thiểu của
 *     máy chủ (SELECT, INSERT, UPDATE, DELETE, EXECUTE — không TRIGGER) chỉ thấy RỖNG ở đó dù
 *     trigger có hay không. Đọc đó thì hoặc từ chối oan, hoặc phải coi "không thấy" là đủ
 *     (fail-open). Thử hành vi chạy được với đúng tài khoản ấy.
 *   · Dòng thử ghi id ÂM, chọn ngẫu nhiên: id ghi tường minh không đẩy bộ đếm AUTO_INCREMENT,
 *     nên số thứ tự nhật ký không có khoảng trống (khoảng trống trông như dòng bị xoá). Giao
 *     dịch không bao giờ COMMIT; kết nối bị huỷ sau khi xong (pool.chayRieng) — kho tự
 *     rollback nếu ROLLBACK không kịp chạy. Giao dịch rollback không vào binlog.
 *   · autocommit = 0 trên kết nối dò, TRƯỚC mọi câu ghi (BUG-072): có lỗi khiến InnoDB tự
 *     rollback CẢ giao dịch — 1213 deadlock (luôn luôn), 1205 khi innodb_rollback_on_timeout=ON.
 *     Phiên đang autocommit=1 thì sau đó mỗi câu ghi tự COMMIT: dòng thử nằm lại vĩnh viễn trong
 *     bảng chỉ ghi thêm (trigger chặn xoá) và sang bản sao qua binlog. Với autocommit = 0 thì
 *     không câu nào của phép dò COMMIT được, dù giao dịch kết thúc ngầm vì lý do gì: câu sau
 *     mở giao dịch mới, ROLLBACK cuối (hoặc huỷ kết nối) bỏ nó. Chọn cách này thay vì "dừng ở
 *     lỗi đầu tiên" vì nó chặn ở gốc, không cần đoán trước lỗi nào kết thúc giao dịch; kết luận
 *     vẫn là không đạt vì chính lỗi đó đã được ghi. Không tắt được autocommit (lỗi, cờ trạng
 *     thái kho trả về vẫn báo bật, hoặc đọc lại @@session.autocommit không ra đúng 0) -> không
 *     ghi thử câu nào, kết luận không kiểm được.
 *   · foreign_key_checks = 0 CHỈ trên kết nối riêng đó (kết nối bị huỷ, không quay lại pool):
 *     ghi chú nội bộ đòi hồ sơ và cán bộ có thật; kho mới dựng chưa có hồ sơ nào.
 *   · Bị từ chối vì QUYỀN (1142, 1143) KHÔNG tính là chặn (trọng tài P167): lỗi quyền chỉ nói về
 *     quyền ĐANG BẬT trong phiên — tài khoản vẫn có thể sửa, xoá nhật ký qua ROLE chưa kích hoạt
 *     (SET ROLE ALL), qua VIEW, qua thủ tục DEFINER, hay qua cột khác (1143). Chỉ SIGNAL của
 *     trigger chứng minh được kho chặn. Đánh đổi: tài khoản siết kiểu ND-041 (không UPDATE,
 *     DELETE, hay không ghi được cột id) thì máy chủ cán bộ không chạy — siết quyền như vậy cần
 *     một cách kiểm khác, làm cùng ND-041 (fail-safe, luật 1).
 *   · Lỗi khác (thiếu bảng, khoá chờ quá hạn…) = KHÔNG kiểm được = không đạt (luật 1).
 *   · Trigger có điều kiện (chỉ chặn khi cột mang giá trị nào đó) có thể lọt phép thử —
 *     bốn trigger của dự án chặn vô điều kiện; ai viết lại trigger có điều kiện là việc của
 *     người cầm quyền quản trị kho (ND-041), phép kiểm này không nhằm chống người đó.
 *   · Chỉ kiểm lúc khởi động. Gỡ trigger khi máy chủ đang chạy cần quyền quản trị kho (ND-041).
 *   · Không có biến môi trường nào tắt được phép kiểm (luật 1).
 */
import crypto from 'node:crypto';
import { laLoiKhoTamNgung, traLoiKhoTamNgung } from './han-cho-kho.js';
import { KIEM_LAI_SAU_MS } from './gio-vn.js';

export { KIEM_LAI_SAU_MS };

/** Mã lỗi MySQL khi SIGNAL trong trigger chặn câu lệnh */
const ER_SIGNAL_EXCEPTION = 1644;
/** Lỗi quyền (bảng, cột): KHÔNG phải bằng chứng kho chặn — xem đầu tệp */
const LOI_QUYEN = new Set([1142, 1143]);
/** DEFINER của trigger không còn tồn tại — kho chặn bằng lỗi, không phải bằng trigger chạy đúng */
const ER_NO_SUCH_USER = 1449;
/** Cờ SERVER_STATUS_AUTOCOMMIT trong gói OK của giao thức MySQL */
const CO_AUTOCOMMIT = 0x0002;

const CACH_SUA = 'Bằng tài khoản QUẢN TRỊ kho, chạy database/tao_lai_trigger_nhat_ky.sql (tạo lại đúng bốn '
  + 'trigger của nang_cap_v27.sql và nang_cap_v28.sql, chạy lại không hại). Báo ERROR 1419 thì kho bật '
  + 'binlog mà tài khoản không có SUPER: đặt log_bin_trust_function_creators = 1 trước '
  + '(docs/HUONG-DAN-TRIEN-KHAI.md, C2 Kiểm 3), rồi chạy lại.';

/** Hai bảng chỉ ghi thêm và bốn trigger giữ chúng (ADR-003) */
const BANG = [
  {
    bang: 'staff_activity_logs',
    ghi: "INSERT INTO staff_activity_logs (id, staff_id, action, target_type) VALUES (?, -1, 'kiem_trigger', 'bug069')",
    sua: "UPDATE staff_activity_logs SET action = 'kiem_trigger_sua' WHERE id = ?",
    xoa: "DELETE FROM staff_activity_logs WHERE id = ?",
    triggerSua: 'trg_nhat_ky_khong_sua',
    triggerXoa: 'trg_nhat_ky_khong_xoa',
  },
  {
    bang: 'ghi_chu_noi_bo',
    ghi: "INSERT INTO ghi_chu_noi_bo (id, submission_id, staff_id, noi_dung) VALUES (?, -1, -1, 'kiem_trigger')",
    sua: "UPDATE ghi_chu_noi_bo SET noi_dung = 'kiem_trigger_sua' WHERE id = ?",
    xoa: "DELETE FROM ghi_chu_noi_bo WHERE id = ?",
    triggerSua: 'trg_ghi_chu_khong_sua',
    triggerXoa: 'trg_ghi_chu_khong_xoa',
  },
];

const maLoi = (e) => `${e?.code || 'lỗi'}${e?.errno ? ` ${e.errno}` : ''}`;
/** Lỗi kết nối thì ném ra để người gọi thử lại; lỗi câu lệnh thì trả về để phân loại */
async function thu(q, sql, thamSo) {
  try {
    const [kq] = await q(sql, thamSo);
    return { thanhCong: true, soDong: Number(kq?.affectedRows ?? 0), trangThai: kq?.serverStatus };
  } catch (e) {
    if (laLoiKhoTamNgung(e)) throw e;
    return { thanhCong: false, loi: e };
  }
}

/** Kết quả thử UPDATE / DELETE -> { chan: true } | { chan: false, lyDo } */
function phanLoai(kq, viec) {
  if (kq.thanhCong) {
    return { chan: false, lyDo: kq.soDong > 0
      ? `${viec} thử KHÔNG bị chặn — trigger thiếu hoặc không còn chặn (sai bảng, sai sự kiện, thân không báo lỗi)`
      : `${viec} thử không chạm dòng nào — không kiểm được` };
  }
  if (kq.loi?.errno === ER_SIGNAL_EXCEPTION) return { chan: true };
  if (LOI_QUYEN.has(kq.loi?.errno)) {
    return { chan: false, lyDo: `${viec} thử bị từ chối vì QUYỀN (${maLoi(kq.loi)}) — không chứng minh được nhật ký không sửa, xoá được (ROLE, VIEW, thủ tục DEFINER còn mở đường); không kiểm được trigger` };
  }
  if (kq.loi?.errno === ER_NO_SUCH_USER) {
    return { chan: false, lyDo: `${viec} thử lỗi ${maLoi(kq.loi)} — DEFINER của trigger không còn tồn tại; tạo lại trigger bằng tài khoản quản trị hiện có` };
  }
  return { chan: false, lyDo: `${viec} thử lỗi ${maLoi(kq.loi)} — không kiểm được (không phải trigger chặn)` };
}

/**
 * Thử UPDATE / DELETE trên hai bảng chỉ ghi thêm, trong một giao dịch luôn ROLLBACK.
 * Ném lỗi nếu không nói chuyện được với kho (để người gọi phân biệt với "kho trả lời sai").
 * @param {{ chayRieng: Function }} pool  pool của src/db.js (lib/han-cho-kho.js)
 * @returns {Promise<{ ok: boolean, hong: Array<{ trigger: string, bang: string, lyDo: string }> }>}
 */
export async function kiemTriggerNhatKy(pool) {
  return pool.chayRieng(async (q) => {
    const hong = [];
    const hongCa = (b, lyDo) => {
      hong.push({ trigger: b.triggerSua, bang: b.bang, lyDo });
      hong.push({ trigger: b.triggerXoa, bang: b.bang, lyDo });
    };
    /* BUG-072: tắt autocommit TRƯỚC mọi câu ghi — xem đầu tệp */
    const ac = await thu(q, 'SET SESSION autocommit = 0');
    /* Không tin riêng câu SET (proxy có thể nuốt nó, gói OK có thể không mang cờ): đọc lại, phải
       thấy đúng 0. Thiếu, lạ, hay khác 0 đều là chưa tắt (luật 1). */
    let docLai = null;
    if (ac.thanhCong) {
      try {
        const [dong] = await q('SELECT @@session.autocommit AS ac');
        docLai = Array.isArray(dong) && dong.length === 1 ? dong[0]?.ac : null;
      } catch (e) {
        if (laLoiKhoTamNgung(e)) throw e;
      }
    }
    if (!ac.thanhCong || (typeof ac.trangThai === 'number' && (ac.trangThai & CO_AUTOCOMMIT))
        || docLai === null || docLai === undefined || Number(docLai) !== 0) {
      const lyDo = ac.thanhCong ? 'kho vẫn báo autocommit bật' : maLoi(ac.loi);
      for (const b of BANG) hongCa(b, `không tắt được autocommit trên kết nối dò (${lyDo}) — không ghi thử, không kiểm được`);
      return { ok: false, hong };
    }
    const fk = await thu(q, 'SET SESSION foreign_key_checks = 0');
    const batDau = fk.thanhCong ? await thu(q, 'START TRANSACTION') : fk;
    if (!batDau.thanhCong) {
      for (const b of BANG) hongCa(b, `không mở được giao dịch thử (${maLoi(batDau.loi)}) — không kiểm được`);
      return { ok: false, hong };
    }
    try {
      for (const b of BANG) {
        /* Số âm ngẫu nhiên: không đẩy AUTO_INCREMENT, hai máy chủ khởi động cùng lúc không đụng nhau */
        const id = -(1 + crypto.randomInt(2 ** 47));
        const ghi = await thu(q, b.ghi, [id]);
        if (!ghi.thanhCong) {
          hongCa(b, ghi.loi?.errno === ER_SIGNAL_EXCEPTION
            ? `có trigger chặn cả việc GHI THÊM vào ${b.bang} (sai sự kiện) — máy chủ sẽ không ghi được nhật ký`
            : `không ghi thử được vào ${b.bang} (${maLoi(ghi.loi)}) — không kiểm được`);
          continue;
        }
        for (const [viec, sql, trigger] of [['UPDATE', b.sua, b.triggerSua], ['DELETE', b.xoa, b.triggerXoa]]) {
          const kq = phanLoai(await thu(q, sql, [id]), viec);
          if (!kq.chan) hong.push({ trigger, bang: b.bang, lyDo: kq.lyDo });
        }
      }
    } finally {
      /* Luôn ROLLBACK. Lỗi ở đây không đổi kết luận: kết nối bị huỷ ngay sau, kho tự rollback
         (autocommit = 0 nên cả giao dịch mở ngầm sau một lần kho tự rollback cũng bị bỏ). */
      await q('ROLLBACK').catch(() => {});
    }
    return { ok: hong.length === 0, hong };
  });
}

/* Tiến trình này đã kiểm trigger và thấy đủ chưa. Chỉ batKiemTriggerNhatKy đặt thành true. */
let triggerDaKiem = false;

/**
 * Chạy phép kiểm lúc khởi động. Kho chưa trả lời thì KHÔNG bỏ qua: thử lại mỗi
 * KIEM_LAI_SAU_MS (cùng nhịp phép kiểm giờ kho, lib/gio-vn.js) tới khi kho trả lời.
 *
 * @param {object} pool  pool của src/db.js
 * @param {object} o
 * @param {string} o.ten        tên máy chủ cho dòng nhật ký
 * @param {boolean} o.tuChoi    true: thiếu thì từ chối chạy (máy chủ cán bộ, gộp); false: chỉ báo đỏ
 * @param {(loi: Error) => void} [o.dung]  mặc định: in lỗi rồi thoát mã 1
 * @returns {Promise<void>}  lần kiểm đầu xong, hoặc kho chưa trả lời (việc thử lại chạy nền).
 *                          Thiếu mà tuChoi -> promise bị từ chối.
 */
export function batKiemTriggerNhatKy(pool, { ten, tuChoi, dung = macDinhDung }) {
  const ketLuan = (kq) => {
    if (kq.ok) {
      triggerDaKiem = true;
      console.log(`🔏 [${ten}] Trigger nhật ký chỉ ghi thêm: đủ bốn, thử sửa và xoá đều bị kho chặn (ADR-003)`);
      return;
    }
    const dong = kq.hong.map((h) => `   · ${h.trigger} (${h.bang}): ${h.lyDo}`).join('\n');
    const thu = `🔴 TRIGGER NHẬT KÝ CHỈ GHI THÊM KHÔNG CHẶN [${ten}] (BUG-069) — nhật ký cán bộ / ghi chú nội bộ sửa, xoá được:\n${dong}\n`
      + `   Cách sửa: ${CACH_SUA}`;
    if (tuChoi) throw new Error(`${thu}\n   Máy chủ KHÔNG chạy cho tới khi sửa xong (luật 1).`);
    console.error(`${thu}\n   Máy chủ công khai VẪN NHẬN TIN (kênh tố giác không được tắt vì lỗi này) — máy chủ cán bộ đã từ chối chạy; sửa ngay.`);
  };
  const lan = async () => {
    try {
      return { kq: await kiemTriggerNhatKy(pool) };
    } catch (e) {
      /* Chỉ lỗi "không nói chuyện được với kho" mới được chờ thử lại; lỗi khác = không kiểm được */
      if (laLoiKhoTamNgung(e)) return { loiKetNoi: e };
      const lyDo = `phép kiểm lỗi (${maLoi(e)}) — không kiểm được`;
      return { kq: { ok: false, hong: BANG.flatMap((b) => [b.triggerSua, b.triggerXoa].map((trigger) => ({ trigger, bang: b.bang, lyDo }))) } };
    }
  };
  return lan().then(({ kq, loiKetNoi }) => {
    if (kq) return ketLuan(kq);
    console.error(`⚠️  [${ten}] Chưa kiểm được trigger nhật ký (${loiKetNoi?.code || 'không nối được'}) — thử lại mỗi ${KIEM_LAI_SAU_MS / 1000} giây`);
    let dangChay = false;
    const hen = setInterval(async () => {
      if (dangChay) return;
      dangChay = true;
      try {
        const l = await lan();
        if (!l.kq) return;
        clearInterval(hen);
        try { ketLuan(l.kq); } catch (e) { dung(e); }
      } finally {
        dangChay = false;
      }
    }, KIEM_LAI_SAU_MS);
    hen.unref?.();
    return undefined;
  });
}

/**
 * Chặn phần cán bộ cho tới khi trigger đã kiểm xong và đủ (kho lên sau máy chủ). Trả 503
 * "thử lại sau" như khi kho tạm ngưng. Gắn ở máy chủ có tuChoi (cán bộ, gộp) — không gắn ở
 * kênh nhận tin công khai.
 */
export function chanKhiChuaKiemTrigger(_req, res, next) {
  if (triggerDaKiem) return next();
  return traLoiKhoTamNgung(res);
}

function macDinhDung(e) {
  console.error(e?.message || e);
  process.exit(1);
}
