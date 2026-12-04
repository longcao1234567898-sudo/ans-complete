/**
 * DANH BẠ CẢNH SÁT KHU VỰC — TRANG CÁN BỘ (P151)
 * ============================================================================
 *   GET    /api/admin/canh-sat-khu-vuc          -> mọi khu phố + CSKV đang nhập, ai sửa, lúc nào
 *   PUT    /api/admin/canh-sat-khu-vuc/:wardId  { hoTen, capBac, soDienThoai } — đặt / đổi
 *   DELETE /api/admin/canh-sat-khu-vuc/:wardId  -> bỏ CSKV của khu phố (trang người dân thôi hiện)
 *
 * CHỈ LÃNH ĐẠO: số CSKV hiện ở trang Giới thiệu và chatbox, bà con gọi vào tưởng là công
 * an (lib/canh-sat-khu-vuc.js). Kiểm đủ cả ba ô trước; ghi nhật ký cũ -> mới TRƯỚC khi
 * lưu — không ghi được nhật ký thì không đổi.
 */
import { Router } from 'express';
import { pool } from '../../db.js';
import { requireAuth } from '../../middleware/auth.js';
import { authorize } from '../../middleware/authorize.js';
import { LANH_DAO } from '../../lib/vai-tro.js';
import { ghiNhatKyTruoc } from '../../lib/helpers.js';
import {
  CAP_BAC, docDanhBa, kiemCanhSat, laOCanhSat, luuCanhSat, thieuBangCanhSat, xoaCanhSat,
} from '../../lib/canh-sat-khu-vuc.js';

const router = Router();
/* Lớp thứ hai sau routes/admin/index.js — phòng khi router bị gắn chỗ khác */
router.use(requireAuth);
router.use(authorize(...LANH_DAO));

const LOI_THIEU_BANG = 'Máy chủ chưa có bảng danh bạ cảnh sát khu vực — người vận hành chạy database/nang_cap_v43.sql.';

const moTa = async () => ({ ...(await docDanhBa(pool)), capBac: CAP_BAC });

function maKhuPho(req, res) {
  const id = Number(req.params.wardId);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Mã khu phố không đúng.' });
    return null;
  }
  return id;
}

/* Khu phố đang có + tình trạng bảng; trả lời 503 / 404 thay nơi gọi khi cần */
/* Giá trị "cũ" ghi vào nhật ký: dòng sửa tay sai dạng vẫn là "có gì đó", không phải null */
const giaTriCu = (kp) => kp.cskv ?? (kp.saiDang ? { saiDang: true } : null);

async function timKhuPho(res, wardId) {
  const ds = await docDanhBa(pool);
  if (!ds.coBang) { res.status(503).json({ error: LOI_THIEU_BANG }); return null; }
  const kp = ds.khuPho.find((k) => k.wardId === wardId);
  if (!kp) { res.status(404).json({ error: 'Không có khu phố này.' }); return null; }
  return kp;
}

function loiLuu(res, err) {
  if (thieuBangCanhSat(err)) return res.status(503).json({ error: LOI_THIEU_BANG });
  console.error('Lưu danh bạ cảnh sát khu vực lỗi:', err.message);
  return res.status(500).json({ error: 'Chưa lưu được. Thử lại sau.' });
}

router.get('/', async (_req, res) => {
  try {
    res.json(await moTa());
  } catch (err) {
    console.error('Xem danh bạ cảnh sát khu vực lỗi:', err.message);
    res.status(500).json({ error: 'Không tải được danh bạ.' });
  }
});

router.put('/:wardId', async (req, res) => {
  const wardId = maKhuPho(req, res);
  if (wardId === null) return;
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({ error: 'Dữ liệu gửi lên không đúng dạng.' });
  }
  const oLa = Object.keys(body).filter((o) => !laOCanhSat(o));
  if (oLa.length) return res.status(400).json({ error: `Không sửa được qua trang này: ${oLa.join(', ')}.` });
  const kq = kiemCanhSat(body);
  if (!kq.ok) return res.status(400).json({ error: 'Có ô chưa đúng — chưa lưu gì.', loi: kq.loi });

  try {
    const kp = await timKhuPho(res, wardId);
    if (!kp) return;
    const cu = kp.cskv;
    if (cu && cu.hoTen === kq.giaTri.hoTen && cu.capBac === kq.giaTri.capBac && cu.soDienThoai === kq.giaTri.soDienThoai) {
      return res.json({ ok: true, daDoi: false, ...(await moTa()) });
    }
    /* Nhật ký TRƯỚC (bắt buộc): đổi số bà con gọi tới — không ghi được thì không đổi */
    await ghiNhatKyTruoc(pool, req, {
      hanhDong: 'doi_canh_sat_khu_vuc',
      loaiDoiTuong: 'khu_pho',
      doiTuongId: wardId,
      chiTiet: { khuPho: kp.ten, cu: giaTriCu(kp), moi: kq.giaTri },
    });
    await luuCanhSat(pool, wardId, kq.giaTri, req.staff?.id);
    res.json({ ok: true, daDoi: true, ...(await moTa()) });
  } catch (err) {
    loiLuu(res, err);
  }
});

router.delete('/:wardId', async (req, res) => {
  const wardId = maKhuPho(req, res);
  if (wardId === null) return;
  try {
    const kp = await timKhuPho(res, wardId);
    if (!kp) return;
    if (!kp.cskv && !kp.saiDang) return res.json({ ok: true, daDoi: false, ...(await moTa()) });
    await ghiNhatKyTruoc(pool, req, {
      hanhDong: 'doi_canh_sat_khu_vuc',
      loaiDoiTuong: 'khu_pho',
      doiTuongId: wardId,
      chiTiet: { khuPho: kp.ten, cu: giaTriCu(kp), moi: null },
    });
    await xoaCanhSat(pool, wardId);
    res.json({ ok: true, daDoi: true, ...(await moTa()) });
  } catch (err) {
    loiLuu(res, err);
  }
});

export default router;
