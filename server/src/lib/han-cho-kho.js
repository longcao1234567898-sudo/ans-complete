/**
 * HẠN CHỜ KHO DỮ LIỆU — kho không trả lời thì báo 503 nhanh, không treo (BUG-065)
 * ============================================================================
 *
 * Vì sao có tệp này: đường mạng tới kho bị NUỐT gói tin (đứt mạng VPC, tường lửa DROP
 * — không có RST) thì socket vẫn "mở", gửi đi không lỗi, chỉ là không bao giờ có trả
 * lời. mysql2 không có hạn chờ truy vấn nào mặc định, hàng đợi lấy kết nối không có
 * trần, TCP keepalive theo hệ điều hành là 2 giờ — nên mọi yêu cầu cần CSDL treo tới
 * khi đường thông. Người dân thấy vòng xoay 60–120 s, hàng chờ gửi lại trên trình
 * duyệt không kịp chuyển sang "thử lại sau", kết nối dồn lên.
 *
 * Gốc rễ nằm ở pool dùng chung (src/db.js) nên chặn ở đó, một chỗ cho cả 300+ câu
 * truy vấn, không rải hạn chờ vào từng route:
 *
 *   1. Mọi truy vấn có HẠN. Quá hạn -> HUỶ kết nối đó (không trả về pool): kết nối
 *      đang treo coi như chết, không để người sau nhận phải nó; kho tự hoàn tác giao
 *      dịch dở của kết nối bị đóng. Lấy kết nối cũng nằm trong hạn.
 *   2. Hạn của một YÊU CẦU WEB là tổng thời gian chờ kho của cả yêu cầu đó, không phải
 *      mỗi câu một hạn mới: nhiều route "bắt lỗi rồi hỏi câu dự phòng" — mỗi câu 10 s
 *      thì một yêu cầu vẫn treo 20–30 s. Chỉ tính lúc ĐANG chờ kho: thời gian đọc thân
 *      yêu cầu (tải video 20 MB qua 3G), băm mật khẩu, gọi Cloudflare không bị tính.
 *   3. Lỗi "kho tạm ngưng" (hết hạn, mất kết nối, kho từ chối) ra 503 + câu tiếng Việt
 *      cố định — hàng chờ gửi lại của trình duyệt coi >= 500 là "thử lại sau". Route tự
 *      bắt lỗi rồi trả 500 cũng được đổi thành 503 (không phải sửa từng route); route
 *      không bọc try/catch thì lỗi được chuyển cho errorHandler thay vì làm sập tiến
 *      trình (Express 4 không tự bắt promise bị từ chối).
 *
 * ĐÁNH ĐỔI ĐÃ CHẤP NHẬN (con số chọn ở phiên FIX BUG-065):
 *   · HAN_CHO_WEB_MS = 10 s. Câu truy vấn bình thường của hệ thống này chạy vài ms
 *     (bảng cỡ một phường); 10 s là gấp hàng nghìn lần, chỉ chạm tới khi kho thật sự
 *     có chuyện. Dưới trần 15 s Bug Log đề xuất, chừa chỗ cho Nginx và mạng di động,
 *     và xa dưới hạn tự huỷ 60 s của hàng chờ gửi lại trên trình duyệt. Thấp hơn nữa
 *     (vd 3 s) thì một lần kho khựng (sao lưu, khoá bảng ngắn) thành 503 hàng loạt.
 *   · HAN_CHO_DAI_MS = 60 s cho vài đường xuất / thống kê của cán bộ (choKhoLau): câu
 *     gom số liệu nhiều năm được phép chậm; cán bộ ngồi mạng nội bộ, chờ được.
 *   · HAN_CHO_NEN_MS = 10 phút mỗi câu cho việc chạy ngoài yêu cầu web (dọn dẹp định kỳ,
 *     hàng đợi trích chữ, script sao lưu đọc cả bảng...) và việc chạy tiếp SAU khi đã trả
 *     lời người dùng. Không cắt việc dài hợp lệ, nhưng cũng không để một kết nối chết giữ
 *     chỗ trong pool mãi.
 *   · Việc nền giữ cùng lúc nhiều nhất TRAN_VIEC_NEN kết nối; việc nền thứ tư đợi chỗ
 *     (thời gian đợi tính vào hạn của nó). Không có trần này thì các vòng nạp 30 s một
 *     lần (cấu hình gửi mã, thông tin đơn vị...) chạy chồng lên nhau lúc kho mất đường,
 *     mỗi câu giữ một kết nối chết tới 10 phút, sau vài phút chiếm đủ 10 chỗ: đường thông
 *     lại mà yêu cầu web vẫn 503 tới 10 phút (trọng tài phiên FIX BUG-065 dựng được).
 *   · Cắt ở phía máy ứng dụng không dừng được câu đang chạy trong kho: kho chậm vì
 *     khoá thì câu đó vẫn chạy tới khi xong hoặc innodb_lock_wait_timeout. Câu INSERT
 *     bị cắt có thể ĐÃ ghi — lần gửi lại cùng mã lần gửi được nhận ra (lib/lan-gui.js;
 *     ki-ốt cán bộ: routes/admin/kiosk.js, BUG-067), không thành đơn thứ hai. Không gửi KILL QUERY: cần thêm một kết nối đúng lúc kho
 *     đang có chuyện, và thêm một lối để câu lệnh quản trị chạy từ máy ứng dụng.
 *   · Không thêm biến môi trường: con số sai dạng trong .env không thể làm hạn chờ
 *     lặng lẽ thành 0 hay vô hạn (luật 1). Muốn đổi thì sửa hằng số ở đây, có review.
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import Layer from 'express/lib/router/layer.js';

export const HAN_CHO_WEB_MS = 10_000;
export const HAN_CHO_DAI_MS = 60_000;
export const HAN_CHO_NEN_MS = 10 * 60_000;
/** Trần hàng đợi lấy kết nối của pool (db.js) — quá trần thì 503 ngay, không xếp hàng vô hạn */
export const TRAN_HANG_DOI_KHO = 100;
/** Số kết nối tối đa việc NỀN được giữ cùng lúc (pool có 10) — phần còn lại luôn dành cho yêu cầu web */
export const TRAN_VIEC_NEN = 3;

export const MA_KHO_TAM_NGUNG = 'KHO_TAM_NGUNG';
/* Câu cố định — không bao giờ ghép err.message vào (B4: tên máy, cổng, tài khoản, câu SQL) */
export const CAU_KHO_TAM_NGUNG = 'Hệ thống đang tạm gián đoạn kết nối dữ liệu. Bà con vui lòng thử lại sau ít phút. '
  + 'Việc khẩn cấp xin gọi ngay 113 hoặc liên hệ Công an phường.';
const GIAY_THU_LAI = '30';

/* Mã lỗi của mysql2 / Node nghĩa là "không nói chuyện được với kho lúc này".
   Allow-list (luật 5): lỗi câu lệnh (trùng khoá, thiếu bảng, sai cú pháp...) KHÔNG nằm ở
   đây — các nhánh "chưa nâng cấp CSDL" vẫn chạy như cũ. */
const MA_LOI_KET_NOI = new Set([
  MA_KHO_TAM_NGUNG, 'PROTOCOL_SEQUENCE_TIMEOUT', 'PROTOCOL_CONNECTION_LOST', 'ECONNREFUSED',
  'ECONNRESET', 'ETIMEDOUT', 'EHOSTUNREACH', 'ENETUNREACH', 'EHOSTDOWN', 'ENOTFOUND', 'EAI_AGAIN',
  'EPIPE', 'ECONNABORTED', 'ER_CON_COUNT_ERROR', 'POOL_CLOSED', 'PROTOCOL_ENQUEUE_AFTER_FATAL_ERROR',
  'ER_SERVER_SHUTDOWN', 'ER_TOO_MANY_USER_CONNECTIONS', 'ER_HOST_IS_BLOCKED',
  /* Kho chỉ đọc lúc chuyển dự phòng (Aiven HA...): câu ghi không chạy được, lát nữa chạy được */
  'ER_OPTION_PREVENTS_STATEMENT',
]);
const CAU_LOI_POOL = /^(Queue limit reached|Pool is closed|No connections available)/;

/** Lỗi này là "kho tạm ngưng" (hết hạn / mất đường nối / kho từ chối), không phải lỗi câu lệnh */
export function laLoiKhoTamNgung(err) {
  if (!err || typeof err !== 'object') return false;
  /* fatal: mysql2 đánh dấu lỗi làm hỏng cả kết nối (có lỗi không kèm code — vd "connection is
     in closed state"). Lỗi câu lệnh bình thường không bao giờ fatal. */
  return err.khoTamNgung === true || err.fatal === true || MA_LOI_KET_NOI.has(err.code)
    || CAU_LOI_POOL.test(String(err.message || ''));
}

function loiKhoTamNgung(nguyenNhan) {
  /* message chỉ đọc ở nhật ký máy chủ; người dùng nhận CAU_KHO_TAM_NGUNG */
  return Object.assign(new Error(`Kho dữ liệu tạm ngưng: ${nguyenNhan}`), { code: MA_KHO_TAM_NGUNG, khoTamNgung: true });
}

/* ---------------------------------------------------------------------------
   NGỮ CẢNH YÊU CẦU WEB — mỗi yêu cầu một sổ đếm thời gian chờ kho
   --------------------------------------------------------------------------- */
const nguCanh = new AsyncLocalStorage();

/**
 * Middleware: mở ngữ cảnh hạn chờ cho yêu cầu; đổi trả lời 5xx thành 503 cố định khi
 * yêu cầu đã gặp "kho tạm ngưng". Gắn ĐẦU TIÊN (ganHanChoKho).
 */
export function hanChoKho() {
  return function hanChoKhoMiddleware(_req, res, next) {
    const so = { lau: false, xong: false, dangCho: 0, moc: 0, daCho: 0, khoLoi: false, cauRieng: false };
    /* Đã trả lời xong thì việc còn chạy tiếp (ghi nhật ký, dọn dẹp) thuộc về nền.
       CHỈ 'finish', không 'close': người gọi tự ngắt kết nối giữa chừng mà được chuyển
       sang hạn nền thì gửi rồi ngắt ngay là cách giữ kết nối kho lâu gấp nhiều lần. */
    res.on('finish', () => { so.xong = true; });
    const jsonGoc = res.json;
    res.json = function json(than) {
      if (so.khoLoi && res.statusCode >= 500 && !so.cauRieng) {
        res.statusCode = 503;
        res.set('Retry-After', GIAY_THU_LAI);
        return jsonGoc.call(this, { error: CAU_KHO_TAM_NGUNG, code: MA_KHO_TAM_NGUNG });
      }
      return jsonGoc.call(this, than);
    };
    nguCanh.run(so, next);
  };
}

/** Middleware cho đường cán bộ xuất / thống kê: hạn chờ kho dài (HAN_CHO_DAI_MS) */
export function choKhoLau(_req, _res, next) {
  const so = nguCanh.getStore();
  if (so) so.lau = true;
  next();
}

/**
 * Trả 503 cho lỗi kho tạm ngưng. Không đối số: câu cố định cho người dân (errorHandler dùng).
 * `rieng` = { error, code, ... } CỐ ĐỊNH do route đặt (không ghép err.message): cho đường mà
 * "thử lại sau" là lời khuyên SAI — ki-ốt cán bộ (BUG-067): câu ghi bị cắt có thể ĐÃ ghi,
 * nhập lại thành đơn mới là ra đơn thứ hai. Câu riêng không bị bộ đổi 5xx ở trên đè lại.
 */
export function traLoiKhoTamNgung(res, rieng = null) {
  res.status(503);
  res.set?.('Retry-After', GIAY_THU_LAI);
  const so = nguCanh.getStore();
  if (so) {
    so.khoLoi = true;
    if (rieng) so.cauRieng = true;
  }
  return res.json(rieng || { error: CAU_KHO_TAM_NGUNG, code: MA_KHO_TAM_NGUNG });
}

/* Express 4 bỏ mặc promise bị từ chối của route async: lỗi không tới errorHandler, tiến
   trình nhận unhandledRejection (Node >= 15: SẬP) hoặc yêu cầu treo mãi. Trước đây kho
   treo thì lỗi không bao giờ tới nên chưa lộ ra; nay có hạn chờ, route không bọc
   try/catch (vd GET /api/thong-ke) sẽ làm sập cả máy chủ đúng lúc kho có chuyện.
   Chuyển promise bị từ chối sang next(err) — đúng cách Express 5 làm sẵn. */
let daBocLoiBatDongBo = false;
function chuyenLoiBatDongBo() {
  if (daBocLoiBatDongBo) return;
  daBocLoiBatDongBo = true;
  const goc = Layer.prototype.handle_request;
  Layer.prototype.handle_request = function handle(req, res, next) {
    const fn = this.handle;
    if (fn.length > 3) return next();
    let kq;
    try {
      kq = fn(req, res, next);
    } catch (err) {
      return next(err);
    }
    if (kq && typeof kq.then === 'function') {
      kq.then(undefined, (err) => {
        /* Đã trả lời rồi thì không trả lời lần hai — chỉ ghi nhật ký */
        if (res.headersSent) console.error('Lỗi sau khi đã trả lời:', err?.message || err);
        else next(err || new Error('Route từ chối promise không kèm lỗi'));
      });
    }
    return undefined;
  };
  Layer.prototype.handle_request.goc = goc;
}

/** Gắn hạn chờ kho vào app — gọi NGAY sau express(), trước mọi middleware khác */
export function ganHanChoKho(app) {
  chuyenLoiBatDongBo();
  app.use(hanChoKho());
}

/* ---------------------------------------------------------------------------
   POOL CÓ HẠN CHỜ
   --------------------------------------------------------------------------- */

/** Chạy `hua` trong `ms`; quá hạn -> reject, và `donDep(kqMuon)` khi hua có kết quả muộn */
function trongHan(hua, ms, nguyenNhan, donDep) {
  return new Promise((ok, loi) => {
    let het = false;
    const hen = setTimeout(() => { het = true; loi(loiKhoTamNgung(nguyenNhan)); }, Math.max(0, ms));
    /* Bộ hẹn giờ không tự giữ tiến trình sống: máy chủ đã có cổng nghe, script đã có socket
       tới kho — hết việc thật thì tiến trình (script sao lưu, test) thoát, không đợi 10 phút */
    hen.unref?.();
    hua.then(
      (v) => { if (het) { donDep?.(v); return; } clearTimeout(hen); ok(v); },
      (e) => { if (het) return; clearTimeout(hen); loi(e); },
    );
  });
}

/**
 * Bọc pool mysql2/promise: mọi truy vấn có hạn chờ; quá hạn -> huỷ kết nối, ném lỗi
 * "kho tạm ngưng". Chỉ mở query / execute / end / chayRieng — KHÔNG mở getConnection: giao
 * dịch nhiều câu trên một kết nối riêng mà đi vòng qua hạn chờ thì treo lại đúng như cũ.
 * Cần giao dịch thì dùng chayRieng (có hạn chờ cho từng câu, luôn huỷ kết nối khi xong).
 *
 * Trả về object thường (thuộc tính ghi được): test cũ gán pool.query = ... vẫn chạy.
 */
export function boHanCho(goc, {
  hanWebMs = HAN_CHO_WEB_MS, hanDaiMs = HAN_CHO_DAI_MS, hanNenMs = HAN_CHO_NEN_MS, tranNen = TRAN_VIEC_NEN,
} = {}) {
  /* Chỗ cho việc nền: đếm số đang giữ + hàng đợi (người đợi quá hạn tự rút tên) */
  let nenDangGiu = 0;
  const doiNen = [];
  function layChoNen(ms) {
    if (nenDangGiu < tranNen) { nenDangGiu += 1; return Promise.resolve(); }
    return new Promise((ok, loi) => {
      const nguoi = { ok, huy: false };
      doiNen.push(nguoi);
      setTimeout(() => {
        if (nguoi.huy) return;
        nguoi.huy = true;
        loi(loiKhoTamNgung('việc nền đợi chỗ quá hạn'));
      }, Math.max(0, ms)).unref?.();
    });
  }
  function traChoNen() {
    while (doiNen.length) {
      const nguoi = doiNen.shift();
      if (nguoi.huy) continue;
      nguoi.huy = true;   // trao thẳng chỗ cho người đợi, nenDangGiu giữ nguyên
      nguoi.ok();
      return;
    }
    nenDangGiu -= 1;
  }

  async function chay(cach, sql, thamSo) {
    const so0 = nguCanh.getStore();
    /* Đã trả lời người dùng rồi -> việc chạy tiếp là việc nền */
    const so = so0 && !so0.xong ? so0 : null;
    let han = hanNenMs;
    if (so) {
      const dangChoMs = so.dangCho > 0 ? Date.now() - so.moc : 0;
      han = (so.lau ? hanDaiMs : hanWebMs) - so.daCho - dangChoMs;
      if (han <= 0) { so.khoLoi = true; throw loiKhoTamNgung('hết hạn chờ của yêu cầu'); }
      if (so.dangCho++ === 0) so.moc = Date.now();
    }
    const batDau = Date.now();
    const laNen = !so;
    let coChoNen = false;
    try {
      if (laNen) { await layChoNen(han); coChoNen = true; }
      let conn;
      try {
        conn = await trongHan(goc.getConnection(), han, 'lấy kết nối quá hạn', (c) => c.release());
      } catch (e) {
        if (laLoiKhoTamNgung(e)) throw Object.assign(e, { khoTamNgung: true });
        throw e;
      }
      const conLai = han - (Date.now() - batDau);
      if (conLai <= 0) { conn.release(); throw loiKhoTamNgung('hết hạn ngay sau khi lấy kết nối'); }
      const hua = conn[cach](sql, thamSo);
      hua.catch(() => {});   // bị huỷ sau khi quá hạn thì lỗi muộn này không ai đợi
      let kq;
      try {
        kq = await trongHan(hua, conLai, 'truy vấn quá hạn');
      } catch (e) {
        /* Quá hạn hoặc mất kết nối: huỷ — không trả kết nối có thể đang treo / lệch giao
           thức về pool. Lỗi câu lệnh bình thường: kết nối còn tốt, trả về. */
        if (laLoiKhoTamNgung(e) || e?.fatal) {
          try { conn.destroy(); } catch { /* đã đóng */ }
          if (laLoiKhoTamNgung(e)) e.khoTamNgung = true;
        } else {
          conn.release();
        }
        throw e;
      }
      conn.release();
      return kq;
    } catch (e) {
      if (so && laLoiKhoTamNgung(e)) so.khoLoi = true;
      throw e;
    } finally {
      if (coChoNen) traChoNen();
      if (so && --so.dangCho === 0) so.daCho += Date.now() - so.moc;
    }
  }
  /**
   * BUG-069: việc cần NHIỀU câu trên CÙNG một kết nối (giao dịch rồi ROLLBACK — phép kiểm
   * trigger lúc khởi động). Chỉ dùng cho việc nền: tính vào chỗ việc nền, mỗi câu có hạn chờ
   * như yêu cầu web. Kết nối LUÔN bị huỷ khi xong, không trả về pool: biến phiên viec() đặt
   * (foreign_key_checks…) hay giao dịch dở không bao giờ lọt sang yêu cầu khác — kho tự
   * rollback giao dịch còn mở khi kết nối đóng.
   * @param {(q: (sql: string, thamSo?: any[]) => Promise<any>) => Promise<any>} viec
   */
  async function chayRieng(viec) {
    await layChoNen(hanWebMs);
    let conn;
    try {
      conn = await trongHan(goc.getConnection(), hanWebMs, 'lấy kết nối quá hạn', (c) => c.destroy());
    } catch (e) {
      traChoNen();
      if (laLoiKhoTamNgung(e)) e.khoTamNgung = true;
      throw e;
    }
    const q = (sql, thamSo) => {
      const hua = conn.query(sql, thamSo);
      hua.catch(() => {});
      return trongHan(hua, hanWebMs, 'truy vấn quá hạn');
    };
    try {
      return await viec(q);
    } catch (e) {
      if (laLoiKhoTamNgung(e)) e.khoTamNgung = true;
      throw e;
    } finally {
      try { conn.destroy(); } catch { /* đã đóng */ }
      traChoNen();
    }
  }
  return {
    query: (sql, thamSo) => chay('query', sql, thamSo),
    execute: (sql, thamSo) => chay('execute', sql, thamSo),
    chayRieng,
    end: () => goc.end(),
  };
}
