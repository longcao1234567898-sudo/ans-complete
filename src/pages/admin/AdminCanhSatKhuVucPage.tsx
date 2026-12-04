/**
 * CẢNH SÁT KHU VỰC — lãnh đạo nhập họ tên, cấp bậc, số điện thoại CSKV phụ trách từng khu
 * phố (P151). Trang Giới thiệu hiện danh bạ cho người dân; chatbox sẽ đọc (P152).
 * ============================================================================
 *
 * Người vận hành chọn thêm mục này khi mở P150 ("Danh bạ CSKV từng khu phố"), chỉ Trưởng,
 * Phó. Máy chủ là nơi chốt (routes/admin/canh-sat-khu-vuc.js, lib/canh-sat-khu-vuc.js):
 * allow-list từng ô, ghi nhật ký cũ -> mới trước khi lưu. Trang này chỉ là form (luật 2).
 * Mỗi khu phố lưu riêng — sửa khu phố này không đụng khu phố khác.
 */
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Phone, Save, Trash2, TriangleAlert, Users } from 'lucide-react';
import AdminLayout from '../../components/admin/AdminLayout';
import {
  boCanhSatKhuVuc, layDanhBaCanhSat, luuCanhSatKhuVuc,
  type CanhSatNhap, type DanhBaCanhSatQuanTri, type KhuPhoCanhSat,
} from '../../services/adminService';

const KHOA = ['canh-sat-khu-vuc'];
const TRONG: CanhSatNhap = { hoTen: '', capBac: '', soDienThoai: '' };
const lopO = (loi?: string) => 'w-full rounded-xl border bg-white px-3 py-2 text-base outline-none focus:border-primary-500 dark:bg-slate-800 dark:text-slate-100 sm:text-sm '
  + (loi ? 'border-rose-400 dark:border-rose-700' : 'border-slate-300 dark:border-slate-600');

function gioDoc(s: string | null): string {
  if (!s) return '';
  const d = new Date(s.includes('T') ? s : s.replace(' ', 'T'));
  return Number.isNaN(d.getTime()) ? s : d.toLocaleString('vi-VN');
}

function DongKhuPho({ kp, capBac, coBang }: { kp: KhuPhoCanhSat; capBac: string[]; coBang: boolean }) {
  const qc = useQueryClient();
  const [o, setO] = useState<CanhSatNhap>(kp.cskv ?? TRONG);
  const [loiO, setLoiO] = useState<Record<string, string>>({});
  const [thongBao, setThongBao] = useState('');

  /* Nạp lại ô khi giá trị ĐÃ LƯU của chính khu phố này đổi — lưu khu phố khác (cả danh bạ
     tải lại) không xoá chữ đang gõ dở ở đây */
  const { hoTen = '', capBac: cb = '', soDienThoai = '' } = kp.cskv ?? {};
  useEffect(() => { setO({ hoTen, capBac: cb, soDienThoai }); }, [hoTen, cb, soDienThoai]);

  const sauKhiSua = (moi: DanhBaCanhSatQuanTri, cau: string) => {
    qc.setQueryData<DanhBaCanhSatQuanTri>(KHOA, { coBang: moi.coBang, khuPho: moi.khuPho, capBac: moi.capBac });
    setLoiO({});
    setThongBao(cau);
  };
  const khiLoi = (e: unknown) => {
    setLoiO((e as { loi?: Record<string, string> }).loi ?? {});
    setThongBao(e instanceof Error ? e.message : 'Chưa lưu được.');
  };
  const luu = useMutation({
    mutationFn: (cskv: CanhSatNhap) => luuCanhSatKhuVuc(kp.wardId, cskv),
    onSuccess: (moi) => sauKhiSua(moi, moi.daDoi
      ? 'Đã lưu. Trang Giới thiệu cập nhật trong khoảng 1–2 phút.'
      : 'Không có gì khác với giá trị đang dùng.'),
    onError: khiLoi,
  });
  const bo = useMutation({
    mutationFn: () => boCanhSatKhuVuc(kp.wardId),
    onSuccess: (moi) => sauKhiSua(moi, 'Đã bỏ. Trang Giới thiệu thôi hiện khu phố này trong khoảng 1–2 phút.'),
    onError: khiLoi,
  });
  const dangGui = luu.isPending || bo.isPending;

  function bamLuu() {
    setThongBao('');
    const moi = { hoTen: o.hoTen.trim(), capBac: o.capBac, soDienThoai: o.soDienThoai.trim() };
    if (kp.cskv && moi.hoTen === kp.cskv.hoTen && moi.capBac === kp.cskv.capBac && moi.soDienThoai === kp.cskv.soDienThoai) {
      setThongBao('Chưa có gì thay đổi.');
      return;
    }
    /* Ô rủi ro nhất: bà con gọi số này tưởng là công an — hỏi lại khi số mới hoặc đổi số */
    if (moi.soDienThoai !== (kp.cskv?.soDienThoai ?? '')
      && !window.confirm(`Bà con ${kp.ten} sẽ gọi số ${moi.soDienThoai} để gặp cảnh sát khu vực. Đã kiểm đúng số này chưa?`)) return;
    luu.mutate(moi);
  }

  function bamBo() {
    setThongBao('');
    if (!window.confirm(`Bỏ cảnh sát khu vực của ${kp.ten}? Trang Giới thiệu sẽ không hiện khu phố này nữa.`)) return;
    bo.mutate();
  }

  const id = (ten: string) => `cskv-${kp.wardId}-${ten}`;
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">{kp.ten}</h2>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          {kp.cskv
            ? `Đang hiện trên trang Giới thiệu${kp.suaBoi ? ` — ${kp.suaBoi}` : ''}${kp.suaLuc ? `, ${gioDoc(kp.suaLuc)}` : ''}`
            : kp.saiDang ? '' : 'Chưa nhập — trang Giới thiệu không hiện khu phố này'}
        </p>
      </div>
      {kp.saiDang && (
        <p className="mb-3 rounded-xl bg-amber-50 p-2.5 text-xs text-amber-800 dark:bg-amber-900/20 dark:text-amber-200">
          Dữ liệu của khu phố này trong máy chủ sai dạng (có thể bị sửa thẳng trong cơ sở dữ liệu) nên đang ẩn với người
          dân. Nhập lại rồi lưu, hoặc bấm Bỏ.
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-[1fr_11rem_11rem]">
        <div>
          <label htmlFor={id('hoTen')} className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Họ và tên</label>
          <input
            id={id('hoTen')}
            type="text"
            autoComplete="off"
            maxLength={60}
            value={o.hoTen}
            placeholder="vd Nguyễn Văn An"
            onChange={(e) => setO((c) => ({ ...c, hoTen: e.target.value }))}
            className={lopO(loiO.hoTen)}
          />
          {loiO.hoTen && <p className="mt-1 text-xs font-medium text-rose-600">{loiO.hoTen}</p>}
        </div>
        <div>
          <label htmlFor={id('capBac')} className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Cấp bậc</label>
          <select
            id={id('capBac')}
            value={o.capBac}
            onChange={(e) => setO((c) => ({ ...c, capBac: e.target.value }))}
            className={lopO(loiO.capBac)}
          >
            <option value="">— Chọn —</option>
            {capBac.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          {loiO.capBac && <p className="mt-1 text-xs font-medium text-rose-600">{loiO.capBac}</p>}
        </div>
        <div>
          <label htmlFor={id('soDienThoai')} className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Số điện thoại</label>
          <input
            id={id('soDienThoai')}
            type="tel"
            inputMode="tel"
            autoComplete="off"
            maxLength={24}
            value={o.soDienThoai}
            placeholder="vd 0909 111 222"
            onChange={(e) => setO((c) => ({ ...c, soDienThoai: e.target.value }))}
            className={lopO(loiO.soDienThoai)}
          />
          {loiO.soDienThoai && <p className="mt-1 text-xs font-medium text-rose-600">{loiO.soDienThoai}</p>}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={bamLuu}
          disabled={dangGui || !coBang}
          className="flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-700 disabled:opacity-50"
        >
          {luu.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Lưu
        </button>
        {(kp.cskv || kp.saiDang) && (
          <button
            type="button"
            onClick={bamBo}
            disabled={dangGui || !coBang}
            className="flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {bo.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />} Bỏ
          </button>
        )}
        {/* Thử đúng số người dân đang thấy (đã lưu), không phải chữ chưa lưu */}
        {kp.cskv && (
          <a
            href={`tel:${kp.cskv.soDienThoai.replace(/[^0-9+]/g, '')}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary-700 hover:underline dark:text-primary-300"
          >
            <Phone className="h-3 w-3" /> Gọi thử {kp.cskv.soDienThoai}
          </a>
        )}
        {thongBao && <p role="status" className="text-sm text-slate-600 dark:text-slate-300">{thongBao}</p>}
      </div>
    </div>
  );
}

export default function AdminCanhSatKhuVucPage() {
  const { data, isLoading, error } = useQuery({ queryKey: KHOA, queryFn: layDanhBaCanhSat });

  return (
    <AdminLayout>
      <h1 className="mb-1 flex items-center gap-2 text-xl font-extrabold text-slate-800 dark:text-slate-100">
        <Users className="h-5 w-5 text-slate-400" /> Cảnh sát khu vực
      </h1>
      <p className="mb-4 max-w-3xl text-sm leading-relaxed text-slate-500 dark:text-slate-400">
        Họ tên, cấp bậc và số điện thoại cảnh sát khu vực phụ trách từng khu phố. Khu phố đã nhập hiện ở trang Giới thiệu
        cho bà con gọi; khu phố chưa nhập thì không hiện.
      </p>

      <p className="mb-4 flex max-w-3xl items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-800 dark:border-amber-900/50 dark:bg-amber-900/15 dark:text-amber-200">
        <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          Bà con gọi vào số này và tin đó là công an. Chỉ ghi số liên lạc công khai của cán bộ, đã được đồng ý đưa lên web;
          gọi thử sau khi lưu. Mỗi lần nhập, đổi hay bỏ được ghi vào Nhật ký (ai, khu phố nào, từ gì sang gì).
        </span>
      </p>

      {isLoading && <p className="flex items-center gap-2 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> Đang tải…</p>}
      {error && <p className="text-sm font-medium text-rose-600">{error instanceof Error ? error.message : 'Không tải được.'}</p>}

      {data && (
        <div className="max-w-3xl space-y-3">
          {!data.coBang && (
            <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-900/20 dark:text-amber-200">
              Máy chủ chưa có bảng danh bạ — người vận hành chạy <code>database/nang_cap_v43.sql</code> thì mới lưu được.
              Trang Giới thiệu chưa hiện mục này.
            </p>
          )}
          {data.khuPho.length === 0 && (
            <p className="text-sm text-slate-500">Chưa có khu phố nào trong máy chủ (bảng địa bàn trống).</p>
          )}
          {data.khuPho.map((kp) => <DongKhuPho key={kp.wardId} kp={kp} capBac={data.capBac} coBang={data.coBang} />)}
        </div>
      )}
    </AdminLayout>
  );
}
