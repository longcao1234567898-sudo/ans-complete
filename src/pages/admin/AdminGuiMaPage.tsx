/**
 * GỬI MÃ XÁC MINH SỐ — lãnh đạo chọn MỘT kênh và đặt trần tin/ngày (P136)
 * ============================================================================
 *
 * Người vận hành yêu cầu: chỉ dùng một kênh (Zalo hoặc SMS), đổi qua lại bằng nút,
 * tự sửa tổng số tin mỗi ngày. Máy chủ là nơi chốt (routes/admin/cau-hinh-gui-ma.js):
 * chỉ chọn được kênh máy chủ cho phép, trần không vượt trần máy chủ — trang này
 * chỉ hiện đúng những gì máy chủ cho chọn (luật 2).
 */
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, MessageSquareText, Save, TriangleAlert } from 'lucide-react';
import AdminLayout from '../../components/admin/AdminLayout';
import { layCauHinhGuiMa, luuCauHinhGuiMa, type CauHinhGuiMa } from '../../services/adminService';

/* Tên kênh cho người đọc — kênh lạ thì hiện nguyên mã */
const TEN_KENH: Record<string, { ten: string; moTa: string }> = {
  zalo: { ten: 'Zalo (qua eSMS)', moTa: 'Tin Zalo từ Zalo OA của đơn vị — rẻ nhất, cần mẫu tin đã duyệt. Người nhận thấy tên OA (tên đơn vị).' },
  sms: { ten: 'Tin nhắn SMS (qua eSMS)', moTa: 'SMS với tên thương hiệu riêng đã đăng ký. Người nhận thấy tên thương hiệu đó.' },
  speedsms: { ten: 'Tin nhắn SMS (qua SpeedSMS)', moTa: 'SMS người gửi "Verify" — không phí đăng ký, người nhận không thấy tên công an.' },
};
const tenKenh = (k: string) => TEN_KENH[k]?.ten ?? k;

export default function AdminGuiMaPage() {
  const qc = useQueryClient();
  const { data, isLoading, error } = useQuery({ queryKey: ['cau-hinh-gui-ma'], queryFn: layCauHinhGuiMa });

  const [kenh, setKenh] = useState('');
  const [tran, setTran] = useState('');
  const [thongBao, setThongBao] = useState('');

  /* Nạp giá trị đang dùng vào ô khi tải xong / sau khi lưu */
  useEffect(() => {
    if (!data) return;
    setKenh(data.kenhDaChon && data.kenhChoPhep.includes(data.kenhDaChon) ? data.kenhDaChon : (data.kenhDangDung[0] ?? ''));
    setTran(data.tranNgay === null ? '' : String(data.tranNgay));
  }, [data]);

  const luu = useMutation({
    mutationFn: (thayDoi: { kenh?: string; tranNgay?: number }) => luuCauHinhGuiMa(thayDoi),
    onSuccess: (moi) => {
      qc.setQueryData<CauHinhGuiMa>(['cau-hinh-gui-ma'], moi);
      setThongBao('Đã lưu. Máy chủ người dân áp dụng trong vòng 30 giây.');
    },
    onError: (e) => setThongBao(e instanceof Error ? e.message : 'Chưa lưu được.'),
  });

  const soTran = tran.trim() === '' ? NaN : Number(tran);
  const tranHopLe = data?.tranToiDa != null && Number.isInteger(soTran) && soTran >= 0 && soTran <= data.tranToiDa;

  function bamLuu() {
    if (!data) return;
    setThongBao('');
    const thayDoi: { kenh?: string; tranNgay?: number } = {};
    if (kenh && kenh !== data.kenhDaChon) thayDoi.kenh = kenh;
    if (tranHopLe && soTran !== data.tranNgay) thayDoi.tranNgay = soTran;
    if (!thayDoi.kenh && thayDoi.tranNgay === undefined) { setThongBao('Chưa có gì thay đổi.'); return; }
    luu.mutate(thayDoi);
  }

  return (
    <AdminLayout>
      <h1 className="mb-1 flex items-center gap-2 text-xl font-extrabold text-slate-800 dark:text-slate-100">
        <MessageSquareText className="h-5 w-5 text-slate-400" /> Gửi mã xác minh số
      </h1>
      <p className="mb-4 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
        Chọn kênh gửi mã 6 số khi người dân xác minh số điện thoại, và tổng số tin tối đa mỗi ngày của cả hệ
        thống. Mỗi tin là tiền thật; chạm trần thì ngừng gửi tới hết ngày.
      </p>

      {isLoading && <p className="flex items-center gap-2 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> Đang tải…</p>}
      {error && <p className="text-sm font-medium text-rose-600">{error instanceof Error ? error.message : 'Không tải được.'}</p>}

      {data && (
        <div className="max-w-2xl space-y-4">
          {/* Trạng thái hiện tại — đọc từ máy chủ */}
          <div className={`rounded-2xl border p-4 text-sm ${data.bat
            ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-900/15 dark:text-emerald-200'
            : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/50 dark:bg-amber-900/15 dark:text-amber-200'}`}>
            <p className="font-bold">
              {data.bat ? `Đang gửi mã qua: ${data.kenhDangDung.map(tenKenh).join(' → ')}` : 'Đang TẮT gửi mã'}
            </p>
            {!data.bat && data.lyDo && <p className="mt-1 text-xs">{data.lyDo}</p>}
            <p className="mt-1 text-xs">
              Hôm nay đã gửi: <b>{data.daGuiHomNay ?? '—'}</b> / {data.tranNgay ?? '—'} tin.
              {' '}Xác minh số với tin có tên: <b>{data.batBuoc ? 'BẮT BUỘC' : 'không bắt buộc'}</b>
              {data.batBuoc && ' — tắt gửi mã (hoặc trần 0) thì tin có tên bị từ chối, tố giác ẩn danh vẫn nhận.'}
            </p>
          </div>

          {data.canhBao && (
            <p className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-900/20 dark:text-amber-200">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" /> {data.canhBao}
            </p>
          )}
          {!data.coBang && (
            <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-900/20 dark:text-amber-200">
              Máy chủ chưa có bảng cấu hình — người vận hành chạy <code>database/nang_cap_v42.sql</code> thì mới lưu được.
            </p>
          )}

          {/* Chọn MỘT kênh */}
          <fieldset className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
            <legend className="px-1 text-sm font-bold text-slate-700 dark:text-slate-200">Kênh gửi mã (chỉ dùng một)</legend>
            {data.kenhChoPhep.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Máy chủ chưa mở kênh nào. Người vận hành khai khoá nhà cung cấp và <code>KENH_XAC_MINH_SDT</code> (vd
                <code> zalo,speedsms</code>) — các kênh khai ở đó sẽ hiện ra đây để chọn.
              </p>
            ) : (
              <div className="space-y-2">
                {data.kenhChoPhep.map((k) => (
                  <label key={k} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${kenh === k
                    ? 'border-primary-400 bg-primary-50/60 dark:border-primary-700 dark:bg-primary-900/20'
                    : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/50'}`}>
                    <input type="radio" name="kenh" value={k} checked={kenh === k} onChange={() => setKenh(k)} className="mt-1" />
                    <span>
                      <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">{tenKenh(k)}</span>
                      {TEN_KENH[k] && <span className="block text-xs text-slate-500 dark:text-slate-400">{TEN_KENH[k].moTa}</span>}
                    </span>
                  </label>
                ))}
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Chỉ hiện kênh máy chủ cho phép. Muốn thêm kênh: người vận hành khai ở <code>KENH_XAC_MINH_SDT</code>.
                </p>
              </div>
            )}
          </fieldset>

          {/* Trần tin/ngày */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
            <label htmlFor="tran-ngay" className="mb-1 block text-sm font-bold text-slate-700 dark:text-slate-200">
              Tối đa bao nhiêu tin mỗi ngày (cả hệ thống)
            </label>
            <input
              id="tran-ngay"
              type="number"
              inputMode="numeric"
              min={0}
              max={data.tranToiDa ?? undefined}
              value={tran}
              onChange={(e) => setTran(e.target.value)}
              className="w-40 rounded-xl border border-slate-300 bg-white px-3 py-2 text-base outline-none focus:border-primary-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 sm:text-sm"
            />
            <p className={`mt-1 text-xs ${tran !== '' && !tranHopLe ? 'font-medium text-rose-600' : 'text-slate-500 dark:text-slate-400'}`}>
              Từ 0 đến {data.tranToiDa ?? '—'} (trần máy chủ). 0 = tạm dừng gửi mã. Thử nghiệm nên để khoảng 20.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={bamLuu}
              disabled={luu.isPending || !data.coBang || (tran !== '' && !tranHopLe)}
              className="flex items-center gap-2 rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700 disabled:opacity-50"
            >
              {luu.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Lưu
            </button>
            {thongBao && <p role="status" className="text-sm text-slate-600 dark:text-slate-300">{thongBao}</p>}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Mỗi lần lưu được ghi vào Nhật ký (ai đổi, đổi từ gì sang gì).</p>
        </div>
      )}
    </AdminLayout>
  );
}
