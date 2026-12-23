/**
 * Ô XÁC MINH DỰ PHÒNG CỦA NGƯỜI DÂN (BUG-066)
 * ============================================================================
 *
 * Hiện khi ô Turnstile không tải được hoặc máy chủ không đổi được mã lấy vé. Bấm nút
 * -> xin MÁY CHỦ một thử thách; máy chủ tự dò Cloudflare và chỉ cấp khi chính nó
 * thấy Cloudflare không trả lời (server/src/lib/cong-du-phong.js). Nút này không mở
 * thêm quyền gì: Cloudflare vẫn chạy thì máy chủ từ chối, ô báo người dân thử lại ô thường.
 *
 * Giải trong Web Worker (workers/giaiThuThach.worker.ts) để màn hình không đơ trên
 * điện thoại cũ; có thanh tiến độ và đồng hồ giây cho người lớn tuổi biết máy vẫn
 * đang chạy, không phải treo.
 *
 * KHÔNG dùng ở màn hình đăng nhập cán bộ (CongVao.tsx): máy chủ không nhận vé dự
 * phòng cho đăng nhập (B7) — cán bộ trong sự cố có đường riêng (BUG-063).
 *
 * `onXong(ma)`: ma = "du-phong:<lời giải>:<thử thách>" — nơi gọi chuyền tiếp như một
 * mã Turnstile (lấy vé, hoặc xác minh thêm).
 * `onKhongCan()`: máy chủ báo Cloudflare vẫn trả lời (409) — nơi gọi dựng lại ô Turnstile
 * thường. `khoa`: nơi gọi đang nộp một mã — chỉ khoá nút bấm, KHÔNG dừng phép giải đang chạy.
 *
 * Vòng 2: nơi gọi giữ thành phần này cố định trên màn hình suốt lúc giải (không gỡ ra
 * theo trạng thái "đang gửi"), vì gỡ ra là cleanup huỷ Worker — trên điện thoại cũ
 * người dân có thể không bao giờ giải xong.
 */
import { useEffect, useRef, useState } from 'react';
import { Cpu, Loader2, RotateCcw } from 'lucide-react';
import { useNgonNgu } from '../../i18n/useNgonNgu';
import { xinThuThachDuPhong, TIEN_TO_DU_PHONG } from '../../services/congVaoService';

type TrangThai = 'cho' | 'dang_xin' | 'dang_giai' | 'khong_can' | 'loi';

interface TinWorker { xong: boolean; loiGiai?: string; soLanThu: number; ms: number }

interface Props {
  onXong: (ma: string) => void;
  onKhongCan?: () => void;
  khoa?: boolean;
}

export default function GiaiThuThachDuPhong({ onXong, onKhongCan, khoa = false }: Props) {
  const { t } = useNgonNgu();
  const [tt, setTt] = useState<TrangThai>('cho');
  const [tienDo, setTienDo] = useState(0);
  const [giay, setGiay] = useState(0);
  const worker = useRef<Worker | null>(null);
  const onXongRef = useRef(onXong);
  useEffect(() => { onXongRef.current = onXong; }, [onXong]);
  const onKhongCanRef = useRef(onKhongCan);
  useEffect(() => { onKhongCanRef.current = onKhongCan; }, [onKhongCan]);

  /* Rời trang giữa chừng: dừng worker, không để máy chạy nóng vô ích */
  useEffect(() => () => { worker.current?.terminate(); worker.current = null; }, []);

  async function batDau() {
    if (khoa || tt === 'dang_xin' || tt === 'dang_giai') return;
    setTt('dang_xin');
    setTienDo(0);
    setGiay(0);
    let thu;
    try {
      thu = await xinThuThachDuPhong();
    } catch (e) {
      if ((e as { code?: string })?.code === 'KHONG_CAN_DU_PHONG') {
        setTt('khong_can');
        onKhongCanRef.current?.();
      } else {
        setTt('loi');
      }
      return;
    }
    setTt('dang_giai');
    const kyVong = 2 ** thu.doKho;
    worker.current?.terminate();
    const w = new Worker(new URL('../../workers/giaiThuThach.worker.ts', import.meta.url), { type: 'module' });
    worker.current = w;
    w.onmessage = (ev: MessageEvent<TinWorker>) => {
      const m = ev.data;
      setGiay(Math.floor(m.ms / 1000));
      if (!m.xong) {
        /* Số lần thử là ngẫu nhiên (phân phối mũ): 1 - e^(-thử/kỳ vọng), chặn 95% để không
           "đứng ở 100%" khi máy cần thử lâu hơn trung bình */
        setTienDo(Math.min(95, Math.round(100 * (1 - Math.exp(-m.soLanThu / kyVong)))));
        return;
      }
      setTienDo(100);
      w.terminate();
      worker.current = null;
      onXongRef.current(`${TIEN_TO_DU_PHONG}${m.loiGiai}:${thu.thuThach}`);
      setTt('cho');
    };
    w.onerror = () => {
      w.terminate();
      worker.current = null;
      setTt('loi');
    };
    w.postMessage({ thuThach: thu.thuThach, doKho: thu.doKho });
  }

  if (tt === 'dang_giai' || tt === 'dang_xin') {
    return (
      <div data-hd="o-du-phong" className="mt-3 rounded-xl border border-primary-200 bg-white p-3 text-left dark:border-slate-700 dark:bg-slate-900">
        <p className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary-600" />
          {t(tt === 'dang_xin' ? 'dp.dangXin' : 'dp.dangGiai')}
        </p>
        {tt === 'dang_giai' && (
          <>
            <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={tienDo}
              aria-label={t('dp.dangGiai')}
              className="mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div className="h-full rounded-full bg-primary-600 transition-[width] duration-300" style={{ width: `${tienDo}%` }} />
            </div>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              {tienDo}% · {t('dp.daChay').replace('{s}', String(giay))}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{t('dp.moTa')}</p>
          </>
        )}
      </div>
    );
  }

  return (
    <div data-hd="o-du-phong" className="mt-3 text-center">
      {tt === 'khong_can' && <p role="status" className="mb-2 text-xs font-medium text-amber-700 dark:text-amber-300">{t('dp.khongCan')}</p>}
      {tt === 'loi' && <p role="alert" className="mb-2 text-xs font-medium text-rose-600">{t('dp.loi')}</p>}
      <button
        type="button"
        disabled={khoa}
        onClick={() => { void batDau(); }}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border-2 border-primary-300 bg-white px-4 py-2 text-sm font-bold text-primary-700 hover:bg-primary-50 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-900 dark:text-primary-300"
      >
        {tt === 'loi' ? <RotateCcw className="h-4 w-4" /> : <Cpu className="h-4 w-4" />}
        {tt === 'loi' ? t('dp.lamLai') : t('dp.nut')}
      </button>
    </div>
  );
}
