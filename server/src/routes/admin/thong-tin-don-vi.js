/**
 * THÔNG TIN LIÊN HỆ CỦA ĐƠN VỊ — TRANG CÁN BỘ (P150)
 * ============================================================================
 *   GET /api/admin/thong-tin-don-vi  -> mọi ô sửa được: giá trị đã đặt (null = đang dùng
 *                                       thông tin gốc của bản build), ai sửa, lúc nào
 *   PUT /api/admin/thong-tin-don-vi  { trucBan?, gioLamViec?, ..., webThanhPho? }
 *                                       giá trị null hoặc "" = trả về thông tin gốc
 *
 * CHỈ LÃNH ĐẠO (Trưởng, Phó — người vận hành chọn): số trực ban và các đường dẫn hiện
 * trên mọi trang người dân và trong chatbox. Đổi sang số / trang giả là người dân gọi,
 * gửi tố giác vào tay kẻ khác (lib/thong-tin-don-vi.js).
 *
 * Kiểm hết các ô trước — một ô sai là không lưu gì. Ghi nhật ký TRƯỚC khi lưu, mỗi ô đổi
 * một dòng (cũ -> mới), để dòng nào cũng đủ chỗ ghi nguyên giá trị (giới hạn 2.000 ký tự
 * của ghiNhatKyTruoc). Không ghi được nhật ký thì không đổi.
 */
import { Router } from 'express';
import { pool } from '../../db.js';
import { requireAuth } from '../../middleware/auth.js';
import { authorize } from '../../middleware/authorize.js';
import { LANH_DAO } from '../../lib/vai-tro.js';
import { ghiNhatKyTruoc } from '../../lib/helpers.js';
import {
  TRUONG_DON_VI, kiemGiaTriDonVi, laTenTruong, luuThongTinDonVi, napLaiThongTinDonVi, thongTinDaLuu,
} from '../../lib/thong-tin-don-vi.js';

const router = Router();
/* Lớp thứ hai sau routes/admin/index.js — phòng khi router bị gắn chỗ khác */
router.use(requireAuth);
router.use(authorize(...LANH_DAO));

const LOI_THIEU_BANG = 'Máy chủ chưa có bảng cấu hình — người vận hành chạy database/nang_cap_v42.sql.';
/* Chỉ bảng cau_hinh: thiếu bảng nhật ký là lỗi khác (500), không phải "chưa chạy v42" */
const thieuBangCauHinh = (e) => (e?.code === 'ER_NO_SUCH_TABLE' || e?.errno === 1146
  || /no such table|doesn't exist/i.test(String(e?.message || ''))) && /cau_hinh/i.test(String(e?.message || ''));

async function moTa() {
  /* Đọc lại CSDL mỗi lần xem: máy chủ cán bộ tách riêng không chạy vòng nạp định kỳ */
  await napLaiThongTinDonVi(pool);
  const { giaTri, chiTiet, coBang } = thongTinDaLuu();
  return {
    coBang: coBang === true,
    truong: TRUONG_DON_VI.map((t) => ({
      ten: t.ten,
      nhan: t.nhan,
      giaTri: giaTri[t.ten] ?? null,
      suaLuc: chiTiet[t.ten]?.suaLuc ?? null,
      suaBoi: chiTiet[t.ten]?.suaBoi ?? null,
    })),
  };
}

router.get('/', async (_req, res) => {
  try {
    res.json(await moTa());
  } catch (err) {
    console.error('Xem thông tin đơn vị lỗi:', err.message);
    res.status(500).json({ error: 'Không tải được thông tin đơn vị.' });
  }
});

router.put('/', async (req, res) => {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({ error: 'Dữ liệu gửi lên không đúng dạng.' });
  }
  const cacO = Object.keys(body);
  if (cacO.length === 0) return res.status(400).json({ error: 'Chưa có gì để đổi.' });
  const oLa = cacO.filter((t) => !laTenTruong(t));
  if (oLa.length) return res.status(400).json({ error: `Không sửa được qua trang này: ${oLa.join(', ')}.` });

  /* Kiểm HẾT trước — một ô sai thì cả lượt không lưu */
  const moi = {};
  const loi = {};
  for (const ten of cacO) {
    const v = body[ten];
    if (v === null || (typeof v === 'string' && v.trim() === '')) { moi[ten] = null; continue; }
    const kq = kiemGiaTriDonVi(ten, v);
    if (kq.ok) moi[ten] = kq.giaTri;
    else loi[ten] = kq.loi;
  }
  if (Object.keys(loi).length) return res.status(400).json({ error: 'Có ô chưa đúng — chưa lưu gì.', loi });

  try {
    await napLaiThongTinDonVi(pool);
    const truoc = thongTinDaLuu();
    if (truoc.coBang === false) return res.status(503).json({ error: LOI_THIEU_BANG });

    /* Chỉ các ô thật sự đổi, theo thứ tự allow-list (số trực ban trước) */
    const doi = TRUONG_DON_VI.filter((t) => Object.hasOwn(moi, t.ten) && (truoc.giaTri[t.ten] ?? null) !== moi[t.ten]);
    if (doi.length === 0) return res.json({ ok: true, daDoi: [], ...(await moTa()) });

    /* Nhật ký TRƯỚC (bắt buộc): đổi nơi người dân gọi tới, nhắn tới — không ghi được thì không đổi */
    for (const t of doi) {
      await ghiNhatKyTruoc(pool, req, {
        hanhDong: 'doi_thong_tin_don_vi',
        loaiDoiTuong: 'cau_hinh',
        chiTiet: { truong: t.ten, nhan: t.nhan, cu: truoc.giaTri[t.ten] ?? null, moi: moi[t.ten] },
      });
    }
    await luuThongTinDonVi(pool, Object.fromEntries(doi.map((t) => [t.ten, moi[t.ten]])), req.staff?.id);
    res.json({ ok: true, daDoi: doi.map((t) => t.ten), ...(await moTa()) });
  } catch (err) {
    if (thieuBangCauHinh(err)) return res.status(503).json({ error: LOI_THIEU_BANG });
    console.error('Lưu thông tin đơn vị lỗi:', err.message);
    res.status(500).json({ error: 'Chưa lưu được. Thử lại sau.' });
  }
});

export default router;
