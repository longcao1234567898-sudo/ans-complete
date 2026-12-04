/**
 * THÔNG TIN LIÊN HỆ CỦA ĐƠN VỊ DO LÃNH ĐẠO SỬA TRÊN TRANG CÁN BỘ (P150)
 * ============================================================================
 *
 * VÌ SAO: số trực ban, giờ trực, đường dẫn nhóm Zalo (mã mời Zalo hết hạn khoảng 30
 * ngày), trang Facebook, web Công an Thành phố… đổi theo thời gian. Trước P150 các giá
 * trị này ghi cứng trong mã (src/utils/constants.ts — ND-044), đổi một số điện thoại
 * là phải sửa mã rồi build lại.
 *
 * RỦI RO CHÍNH: đây là thứ người dân TIN là của công an. Tài khoản lãnh đạo bị chiếm
 * (hoặc cán bộ tha hoá) đổi số trực ban sang số lừa đảo, đổi Facebook / Zalo / web sang
 * trang giả thì người dân gọi, nhắn, gửi tố giác — kèm danh tính — vào tay kẻ khác.
 * Nên:
 *   · Chỉ lãnh đạo sửa, mỗi ô đổi ghi nhật ký cũ -> mới TRƯỚC khi lưu
 *     (routes/admin/thong-tin-don-vi.js).
 *   · Allow-list chặt ở đây (luật 5): số điện thoại Việt Nam; email và web chỉ đuôi
 *     .gov.vn; Facebook / Zalo chỉ đúng tên miền của họ; chỉ https, không tài khoản,
 *     không cổng lạ. Không chặn được kẻ có quyền đặt MỘT số di động lạ — chỗ đó nhật ký
 *     và việc lãnh đạo khác thấy "ai sửa lúc nào" trên trang là lớp phát hiện.
 *   · Ô chữ (giờ làm việc, địa chỉ, lịch tiếp dân, tên nhóm Zalo) chỉ nhận chữ, số và
 *     dấu câu thường: không đường dẫn, không số điện thoại (số chỉ đi qua ô Số trực ban
 *     đã kiểm), không ký hiệu Markdown — chatbox hiện chữ này bằng Markdown, một chuỗi
 *     "[Bấm vào đây](https://...)" sẽ thành nút bấm.
 *   · Tên đơn vị, tỉnh, số khẩn cấp 113 KHÔNG nằm trong danh sách — không sửa qua đây.
 *
 * Lưu ở bảng cau_hinh (database/nang_cap_v42.sql, khoá don_vi.*), giống P136: máy chủ
 * cán bộ ghi, máy chủ công khai đọc lại mỗi CHU_KY_MS. Đọc ra cũng kiểm lại — giá trị
 * sửa tay trong CSDL sai dạng bị bỏ qua, giao diện dùng thông tin gốc của bản build.
 */

const CHU_KY_MS = 30_000;

/* Chữ thường của người Việt: chữ (cả dấu), số 0-9, khoảng trắng và dấu câu thông dụng.
   Không có [ ] < > * _ # | ` ~ \ @ " ! — đủ để không tạo được liên kết, thẻ hay định dạng
   Markdown nào. Chỉ số 0-9: chữ số toàn khổ (０９０９…) hay chữ số chữ khác cũng là số nhưng
   \d không khớp, sẽ lách được luật "không số điện thoại" bên dưới (rà soát bảo mật P150). */
const KY_TU_CHU = /^[\p{L}\p{M}0-9 ,.:;/()'&\-–—]+$/u;
/* Mã ký tự HTML có tên (&colon; &lbrack; …): chatbox hiện chữ bằng Markdown, giải mã thành
   ký tự thật — "https&colon;&sol;&sol;…" lách được luật "không ://". Mã số (&#58;) đã bị
   chặn vì ô chữ không nhận #. */
const MA_KY_TU = /&[\p{L}0-9]+;/u;
/* Ký tự được phép trong đường dẫn: không khoảng trắng, ngoặc, nháy, @, \ */
const KY_TU_DUONG_DAN = /^https:\/\/[A-Za-z0-9\-._~:/?#=&%+]+$/;

const MAY_FACEBOOK = Object.freeze(['facebook.com', 'www.facebook.com', 'm.facebook.com', 'web.facebook.com', 'fb.com', 'www.fb.com']);
const MAY_ZALO = Object.freeze(['zalo.me', 'www.zalo.me', 'chat.zalo.me', 'zaloapp.com', 'www.zaloapp.com']);
const DUOI_GOV_VN = /^([a-z0-9-]+\.)+gov\.vn$/;

function kiemChu(v, toiDa) {
  const s = v.normalize('NFC').replace(/\s+/g, ' ').trim();
  if (s.length < 2 || s.length > toiDa) return { ok: false, loi: `Từ 2 đến ${toiDa} ký tự.` };
  if (!KY_TU_CHU.test(s)) {
    return { ok: false, loi: 'Chỉ dùng chữ, số, khoảng trắng và dấu , . : ; - / ( ) \' & — không dùng ký hiệu khác.' };
  }
  if (MA_KY_TU.test(s)) return { ok: false, loi: 'Không dùng mã ký tự kiểu "&...;" trong ô chữ — gõ thẳng chữ.' };
  if (/:\/\/|www\./i.test(s)) return { ok: false, loi: 'Không ghi đường dẫn web trong ô chữ — dùng ô đường dẫn riêng.' };
  /* Số điện thoại chỉ đi qua ô Số trực ban (đã kiểm). 7 chữ số liền nhau (bỏ qua khoảng
     trắng, dấu chấm, gạch) là số điện thoại — giờ "7:30–12:00", ngày "01/7/2025", số nhà
     không bao giờ dài thế. */
  if (/\d{7,}/.test(s.replace(/[\s.\-–—]/g, ''))) {
    return { ok: false, loi: 'Không ghi số điện thoại trong ô chữ — dùng ô Số điện thoại trực ban.' };
  }
  return { ok: true, giaTri: s };
}

/* Dùng chung với danh bạ cảnh sát khu vực (lib/canh-sat-khu-vuc.js, P151): cùng một luật số */
export function kiemSoDienThoai(v) {
  const s = v.replace(/\s+/g, ' ').trim();
  const loi = { ok: false, loi: 'Số điện thoại Việt Nam: bắt đầu bằng 0 (10–11 số), +84 (bỏ số 0 đầu), hoặc 1900 / 1800.' };
  if (!/^\+?[0-9][0-9 .-]{5,20}[0-9]$/.test(s)) return loi;
  const so = s.replace(/[^0-9+]/g, '');
  /* Sau 0 / +84 là mã vùng hay đầu số, không phải 0 nữa: "+84 0909…" (gõ nhầm hay gặp) làm
     liên kết gọi điện hỏng, "00…" là đầu số gọi quốc tế. */
  if (!/^(0[1-9]\d{8,9}|\+84[1-9]\d{8,9}|1[89]00\d{4,6})$/.test(so)) return loi;
  return { ok: true, giaTri: s };
}

function kiemEmail(v) {
  const s = v.trim().toLowerCase();
  if (s.length > 100 || !/^[a-z0-9._%+-]{1,64}@([a-z0-9-]+\.)+gov\.vn$/.test(s)) {
    return { ok: false, loi: 'Email của cơ quan nhà nước, đuôi .gov.vn (vd ...@tphcm.gov.vn).' };
  }
  return { ok: true, giaTri: s };
}

function kiemDuongDan(v, { may, canDuong, loi }) {
  const s = v.trim();
  const sai = { ok: false, loi };
  if (s.length > 200 || !KY_TU_DUONG_DAN.test(s)) return sai;
  let u;
  try { u = new URL(s); } catch { return sai; }
  if (u.protocol !== 'https:' || u.username || u.password || u.port) return sai;
  const host = u.hostname.toLowerCase();
  if (!(may ? may.includes(host) : DUOI_GOV_VN.test(host))) return sai;
  if (canDuong && (u.pathname === '/' || u.pathname === '')) return sai;
  const chuan = u.href;
  if (chuan.length > 255 || !KY_TU_DUONG_DAN.test(chuan)) return sai;
  return { ok: true, giaTri: chuan };
}

/** Allow-list các ô sửa được. ten: tên trong API; khoa: khoá ở bảng cau_hinh. */
export const TRUONG_DON_VI = Object.freeze([
  { ten: 'trucBan', khoa: 'don_vi.truc_ban', nhan: 'Số điện thoại trực ban', kiem: kiemSoDienThoai },
  { ten: 'gioLamViec', khoa: 'don_vi.gio_lam_viec', nhan: 'Giờ làm việc, giờ trực ban', kiem: (v) => kiemChu(v, 160) },
  { ten: 'gioLamViecEn', khoa: 'don_vi.gio_lam_viec_en', nhan: 'Giờ làm việc (tiếng Anh)', kiem: (v) => kiemChu(v, 160) },
  { ten: 'lichTiepDan', khoa: 'don_vi.lich_tiep_dan', nhan: 'Lịch tiếp công dân', kiem: (v) => kiemChu(v, 200) },
  { ten: 'diaChi', khoa: 'don_vi.dia_chi', nhan: 'Địa chỉ trụ sở', kiem: (v) => kiemChu(v, 160) },
  { ten: 'email', khoa: 'don_vi.email', nhan: 'Email', kiem: kiemEmail },
  {
    ten: 'facebook', khoa: 'don_vi.facebook', nhan: 'Trang Facebook của đơn vị',
    kiem: (v) => kiemDuongDan(v, { may: MAY_FACEBOOK, canDuong: true, loi: 'Đường dẫn trang Facebook, dạng https://www.facebook.com/... (không dùng tên miền khác).' }),
  },
  { ten: 'zaloTen', khoa: 'don_vi.zalo_ten', nhan: 'Tên nhóm Zalo', kiem: (v) => kiemChu(v, 80) },
  {
    ten: 'zaloLienKet', khoa: 'don_vi.zalo_lien_ket', nhan: 'Đường dẫn vào nhóm Zalo',
    kiem: (v) => kiemDuongDan(v, { may: MAY_ZALO, canDuong: true, loi: 'Đường dẫn mời vào nhóm Zalo, dạng https://zalo.me/g/... (không dùng tên miền khác).' }),
  },
  {
    ten: 'webThanhPho', khoa: 'don_vi.web_thanh_pho', nhan: 'Trang web Công an Thành phố',
    kiem: (v) => kiemDuongDan(v, { may: null, canDuong: false, loi: 'Trang web cơ quan nhà nước: https và đuôi .gov.vn (vd https://congan.tphcm.gov.vn).' }),
  },
].map((t) => Object.freeze(t)));

const THEO_TEN = new Map(TRUONG_DON_VI.map((t) => [t.ten, t]));
const THEO_KHOA = new Map(TRUONG_DON_VI.map((t) => [t.khoa, t]));

/** Kiểm một ô. Trả { ok: true, giaTri: dạng chuẩn } hoặc { ok: false, loi }. */
export function kiemGiaTriDonVi(ten, giaTri) {
  const t = typeof ten === 'string' ? THEO_TEN.get(ten) : undefined;
  if (!t) return { ok: false, loi: 'Ô này không sửa được trên trang cán bộ.' };
  if (typeof giaTri !== 'string') return { ok: false, loi: 'Giá trị phải là chữ.' };
  return t.kiem(giaTri);
}

export const laTenTruong = (ten) => typeof ten === 'string' && THEO_TEN.has(ten);
export const khoaCua = (ten) => THEO_TEN.get(ten)?.khoa;
export const nhanCua = (ten) => THEO_TEN.get(ten)?.nhan;

const thieuBang = (e) => e?.code === 'ER_NO_SUCH_TABLE' || e?.errno === 1146
  || /no such table|doesn't exist/i.test(String(e?.message || ''));

/* giaTri: { ten: chuỗi đã kiểm }; chiTiet: { ten: { suaLuc, suaBoi } }; coBang: null = chưa đọc */
let nho = { giaTri: {}, chiTiet: {}, coBang: null };
let daBaoThieuBang = false;

/**
 * Đọc lại từ CSDL. Kèm tên người sửa (cho trang lãnh đạo) — endpoint công khai không trả
 * phần này. Chỉ đọc đúng các khoá trong allow-list.
 */
export async function napLaiThongTinDonVi(pool) {
  try {
    const [rows] = await pool.query(
      `SELECT c.khoa, c.gia_tri, c.sua_luc, s.full_name AS ten_nguoi_sua
         FROM cau_hinh c LEFT JOIN staff s ON s.id = c.sua_boi
        WHERE c.khoa IN (?)`,
      [TRUONG_DON_VI.map((t) => t.khoa)]
    );
    const giaTri = {};
    const chiTiet = {};
    for (const r of rows) {
      const t = THEO_KHOA.get(r.khoa);
      if (!t) continue;
      const kq = t.kiem(String(r.gia_tri ?? ''));
      if (!kq.ok) continue;            // sửa tay sai dạng: bỏ qua, không đoán
      giaTri[t.ten] = kq.giaTri;
      chiTiet[t.ten] = { suaLuc: r.sua_luc ?? null, suaBoi: r.ten_nguoi_sua ?? null };
    }
    nho = { giaTri, chiTiet, coBang: true };
  } catch (e) {
    if (thieuBang(e)) {
      nho = { giaTri: {}, chiTiet: {}, coBang: false };
      if (!daBaoThieuBang) {
        daBaoThieuBang = true;
        console.warn('🟠 Chưa có bảng cau_hinh (database/nang_cap_v42.sql) — trang người dân dùng thông tin đơn vị gốc của bản build');
      }
      return;
    }
    /* Lỗi tạm (mất kết nối): giữ bản đang có — không để số trực ban biến mất vì CSDL chập chờn */
    console.error('🔴 Không đọc được thông tin đơn vị — giữ bản đang có:', e.message);
  }
}

/** Các ô đã đặt và hợp lệ — đúng thứ endpoint công khai trả ra */
export const thongTinCongKhai = () => ({ ...nho.giaTri });

/** Cho trang lãnh đạo: giá trị + ai sửa lúc nào */
export const thongTinDaLuu = () => ({ giaTri: { ...nho.giaTri }, chiTiet: { ...nho.chiTiet }, coBang: nho.coBang });

/**
 * Lưu các ô đã kiểm (giá trị null = trả về thông tin gốc: xoá khoá). Nơi gọi đã kiểm
 * và đã ghi nhật ký. Lưu xong đọc lại để tiến trình này có hiệu lực ngay.
 */
export async function luuThongTinDonVi(pool, thayDoi, staffId) {
  for (const [ten, giaTri] of Object.entries(thayDoi)) {
    const khoa = khoaCua(ten);
    if (!khoa) throw new Error(`Ô không có trong allow-list: ${ten}`);
    if (giaTri === null) {
      await pool.query('DELETE FROM cau_hinh WHERE khoa = ?', [khoa]);
    } else {
      await pool.query(
        `INSERT INTO cau_hinh (khoa, gia_tri, sua_boi, sua_luc) VALUES (?, ?, ?, NOW())
         ON DUPLICATE KEY UPDATE gia_tri = VALUES(gia_tri), sua_boi = VALUES(sua_boi), sua_luc = VALUES(sua_luc)`,
        [khoa, giaTri, staffId ?? null]
      );
    }
  }
  await napLaiThongTinDonVi(pool);
}

/**
 * Gọi ở máy chủ phục vụ người dân (index.js gộp, may-chu-cong-khai.js): đọc ngay rồi đọc
 * lại mỗi 30 giây. Máy chủ cán bộ không phục vụ /api/don-vi — trang lãnh đạo đọc thẳng CSDL.
 */
export function batNapThongTinDonVi(pool, { chuKyMs = CHU_KY_MS } = {}) {
  const motLuot = () => napLaiThongTinDonVi(pool).catch(() => {});
  motLuot();
  const hen = setInterval(motLuot, chuKyMs);
  hen.unref?.();
  return { dung: () => clearInterval(hen) };
}

/** Lần đầu có người hỏi mà vòng nạp chưa chạy xong (máy chủ vừa bật) */
export async function damBaoDaNap(pool) {
  if (nho.coBang === null) await napLaiThongTinDonVi(pool);
}

/* ---- Chỉ cho test ---------------------------------------------------------- */
export function _datLaiChoTest() { nho = { giaTri: {}, chiTiet: {}, coBang: null }; daBaoThieuBang = false; }
