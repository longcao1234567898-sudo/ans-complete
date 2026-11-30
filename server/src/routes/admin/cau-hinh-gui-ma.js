/**
 * KÊNH GỬI MÃ XÁC MINH SỐ VÀ TRẦN TIN/NGÀY — TRANG CÁN BỘ (P136)
 * ============================================================================
 *   GET /api/admin/gui-ma  -> kênh máy chủ cho phép, kênh đang dùng, trần, đã gửi hôm nay
 *   PUT /api/admin/gui-ma  { kenh?, tranNgay? }
 *
 * CHỈ LÃNH ĐẠO (Trưởng, Phó): đổi kênh / trần là đổi CHI PHÍ thật và đổi việc người
 * dân có gửi được tin có tên hay không (khi đang bắt buộc xác minh — P134).
 * Máy chủ là trần cứng (lib/cau-hinh-gui-ma.js): chỉ chọn được kênh có trong
 * KENH_XAC_MINH_SDT, trần chỉ trong 0..XAC_MINH_TRAN_NGAY — allow-list (luật 5).
 * Ghi nhật ký TRƯỚC khi lưu (ghiNhatKyTruoc): không ghi được nhật ký thì không đổi.
 */
import { Router } from 'express';
import { pool } from '../../db.js';
import { requireAuth } from '../../middleware/auth.js';
import { authorize } from '../../middleware/authorize.js';
import { LANH_DAO } from '../../lib/vai-tro.js';
import { ghiNhatKyTruoc } from '../../lib/helpers.js';
import { cauHinhKenh } from '../../lib/kenh-gui-ma.js';
import { cauHinhDaLuu, kenhChonDuoc, luuCauHinhGuiMa, napLaiCauHinhGuiMa, tranHieuLuc } from '../../lib/cau-hinh-gui-ma.js';
import { trangThai, tranNgay, cheDoBatBuoc, ngayVN } from '../xac-minh-sdt.js';

const router = Router();
/* Lớp thứ hai sau routes/admin/index.js — phòng khi router bị gắn chỗ khác */
router.use(requireAuth);
router.use(authorize(...LANH_DAO));

const thieuBang = (e) => e?.code === 'ER_NO_SUCH_TABLE' || /no such table|doesn't exist/i.test(String(e?.message || ''));

/** Kênh máy chủ cho phép mà trang cán bộ được chọn (bỏ "thu" — kênh trả mã ra màn hình) */
function kenhChoPhep() {
  const k = cauHinhKenh(process.env);
  return k.bat ? k.danhSach.filter(kenhChonDuoc) : [];
}

async function daGuiHomNay() {
  try {
    const [r] = await pool.query(
      'SELECT so FROM dem_gioi_han WHERE khoa = ? AND het_han > NOW() LIMIT 1',
      [`tran-ngay:${ngayVN()}`]
    );
    return Number(r[0]?.so || 0);
  } catch {
    return null;   // không đếm được thì không bịa số
  }
}

async function moTa() {
  /* Đọc lại CSDL mỗi lần xem: máy chủ cán bộ tách riêng không chạy vòng nạp định kỳ */
  await napLaiCauHinhGuiMa(pool);
  const daLuu = cauHinhDaLuu();
  const tt = trangThai();
  const choPhep = kenhChoPhep();
  return {
    bat: tt.bat,
    lyDo: tt.bat ? '' : tt.lyDo,
    batBuoc: cheDoBatBuoc().batBuoc,
    kenhChoPhep: choPhep,
    kenhDaChon: daLuu.kenh,
    kenhDangDung: tt.bat ? tt.danhSach : [],
    canhBao: daLuu.kenh && !choPhep.includes(daLuu.kenh)
      ? `Kênh đã chọn "${daLuu.kenh}" không còn được máy chủ cho phép (KENH_XAC_MINH_SDT) — đang dùng kênh của máy chủ.`
      : '',
    tranNgay: tranHieuLuc(tranNgay()),
    tranToiDa: tranNgay(),
    daGuiHomNay: await daGuiHomNay(),
    coBang: daLuu.coBang === true,
  };
}

router.get('/', async (_req, res) => {
  try {
    res.json(await moTa());
  } catch (err) {
    console.error('Xem cấu hình gửi mã lỗi:', err.message);
    res.status(500).json({ error: 'Không tải được cấu hình gửi mã.' });
  }
});

router.put('/', async (req, res) => {
  const body = req.body || {};
  const coKenh = body.kenh !== undefined;
  const coTran = body.tranNgay !== undefined;
  if (!coKenh && !coTran) return res.status(400).json({ error: 'Chưa có gì để đổi.' });

  const choPhep = kenhChoPhep();
  if (coKenh && !(typeof body.kenh === 'string' && choPhep.includes(body.kenh))) {
    return res.status(400).json({
      error: choPhep.length
        ? `Chỉ chọn được kênh máy chủ cho phép: ${choPhep.join(', ')}.`
        : 'Máy chủ chưa mở kênh gửi mã nào (KENH_XAC_MINH_SDT).',
    });
  }
  const tranToiDa = tranNgay();
  if (coTran && !(Number.isInteger(body.tranNgay) && body.tranNgay >= 0 && tranToiDa !== null && body.tranNgay <= tranToiDa)) {
    return res.status(400).json({ error: `Số tin mỗi ngày phải là số nguyên từ 0 đến ${tranToiDa ?? 0} (trần máy chủ).` });
  }

  try {
    await napLaiCauHinhGuiMa(pool);
    const truoc = cauHinhDaLuu();
    if (truoc.coBang === false) {
      return res.status(503).json({ error: 'Máy chủ chưa có bảng cấu hình — người vận hành chạy database/nang_cap_v42.sql.' });
    }
    const tranCu = tranHieuLuc(tranToiDa);
    /* Nhật ký TRƯỚC (bắt buộc): đổi chi phí và đường gửi tin — không ghi được thì không đổi */
    await ghiNhatKyTruoc(pool, req, {
      hanhDong: 'doi_cau_hinh_gui_ma',
      loaiDoiTuong: 'cau_hinh',
      chiTiet: {
        kenh_cu: truoc.kenh,
        kenh_moi: coKenh ? body.kenh : truoc.kenh,
        tran_cu: tranCu,
        tran_moi: coTran ? body.tranNgay : tranCu,
      },
    });
    await luuCauHinhGuiMa(pool, { kenh: coKenh ? body.kenh : undefined, tran: coTran ? body.tranNgay : undefined }, req.staff?.id);
    res.json({ ok: true, ...(await moTa()) });
  } catch (err) {
    if (thieuBang(err)) {
      return res.status(503).json({ error: 'Máy chủ chưa có bảng cấu hình — người vận hành chạy database/nang_cap_v42.sql.' });
    }
    console.error('Lưu cấu hình gửi mã lỗi:', err.message);
    res.status(500).json({ error: 'Chưa lưu được. Thử lại sau.' });
  }
});

export default router;
