/**
 * XacMinhThem — ô "xác minh thêm một lần" khi máy chủ báo mạng vừa có nhiều ý
 * kiến (P88, chặn mềm theo mạng — ADR-006).
 *
 * VÌ SAO: trên 4G hàng trăm người dùng chung một IP. Trước đây người thứ hai gửi
 * trong 2 phút bị chặn thẳng, dù là người lạ. Nay máy chủ trả mã CAN_XAC_MINH_THEM;
 * ô này hiện Turnstile, lấy mã tươi rồi gửi lại ĐÚNG đơn đang điền — không bắt
 * điền lại, không đóng trang (khác màn hình cổng vào, vốn thay cả trang).
 *
 * Đây chỉ là trải nghiệm: máy chủ mới là nơi kiểm (luật 2) — mã dùng một lần,
 * kiểm nghiêm ngặt, có trần cứng theo mạng.
 */
import { Loader2, ShieldCheck, Phone } from 'lucide-react';
import { useState } from 'react';
import Turnstile, { captchaEnabled } from '../common/Turnstile';
import GiaiThuThachDuPhong from '../common/GiaiThuThachDuPhong';
import { useNgonNgu } from '../../i18n/useNgonNgu';
import { UNIT } from '../../utils/constants';
import LopPhu from '../common/LopPhu';

interface Props {
  onToken: (token: string) => void;
  onDong: () => void;
  /** 'het_ve': vé "không phải người máy" hết hạn lúc bấm gửi (P90) — cùng ô, khác lời */
  loai?: 'mang' | 'het_ve';
  /** Đang đổi mã lấy vé — ô GIỮ NGUYÊN (che trang, khoá nút Gửi) cho tới khi xong;
   *  "Để sau" lúc này là huỷ tự gửi (trọng tài P90) */
  dangXuLy?: boolean;
  /** BUG-066 vòng 2: MÁY CHỦ vừa từ chối mã Turnstile của ô này (XAC_MINH_THEM_KHONG_QUA, hoặc
   *  không đổi được mã lấy vé mới) -> hiện đường dự phòng, KHÔNG dựng ô Turnstile tự cấp mã
   *  (tự cấp là tự gửi lại, lặp mãi). Nơi gọi giữ cờ này; máy chủ báo không cần dự phòng
   *  (409) thì onKhongCanDuPhong để nơi gọi tắt cờ, ô Turnstile thường hiện lại. */
  mayChuTuChoi?: boolean;
  onKhongCanDuPhong?: () => void;
  /** Lý do lần vừa rồi không qua (lời máy chủ) — hiện ngay trong ô */
  loi?: string;
}

export default function XacMinhThem({ onToken, onDong, loai = 'mang', dangXuLy = false, mayChuTuChoi = false, onKhongCanDuPhong, loi = '' }: Props) {
  const { t } = useNgonNgu();
  /* BUG-066: ô Turnstile không hiện được, hoặc máy chủ từ chối mã -> đường xác minh dự phòng. Lời
     giải đi qua onToken như một mã thường: 'mang' -> trường xacMinhThem; 'het_ve' -> layVeMoi đổi
     lấy vé dự phòng */
  const [oLoi, setOLoi] = useState(false);
  const duPhong = captchaEnabled && (oLoi || mayChuTuChoi);
  /* LopPhu: đưa ra document.body — trong <main> thì chân trang vẽ đè lên đáy ô */
  return (
    <LopPhu>
    <div role="dialog" aria-modal="true" aria-labelledby="xmt-tieu-de"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/60 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-soft dark:bg-slate-900">
        <ShieldCheck className="mx-auto mb-3 h-10 w-10 text-primary-600" />
        <h2 id="xmt-tieu-de" className="text-lg font-extrabold text-slate-800 dark:text-slate-100">{t(loai === 'het_ve' ? 'xmt.tieuDeHetVe' : 'xmt.tieuDe')}</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{t(loai === 'het_ve' ? 'xmt.loiHetVe' : 'xmt.loi')}</p>
        <div className="mt-4 flex justify-center">
          {dangXuLy
            ? <p className="flex items-center gap-1.5 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> {t('xnm.dangXacMinh')}</p>
            : !captchaEnabled
              ? <p className="text-sm font-medium text-rose-600">{t('xmt.khongCo')}</p>
              : mayChuTuChoi
                ? <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{t('dp.mayChuChuaKiem')}</p>
                : <Turnstile onToken={(tk) => { if (tk) onToken(tk); }} onLoi={() => setOLoi(true)} />}
        </div>
        {loi && !dangXuLy && <p role="alert" className="mt-2 text-sm font-medium text-rose-600">{loi}</p>}
        {/* Không gỡ theo dangXuLy: gỡ ra là huỷ phép giải đang chạy (khoa chỉ khoá nút bấm) */}
        {duPhong && (
          <GiaiThuThachDuPhong
            onXong={onToken}
            khoa={dangXuLy}
            onKhongCan={() => { setOLoi(false); onKhongCanDuPhong?.(); }}
          />
        )}
        <p className="mt-4 flex items-center justify-center gap-1.5 text-sm text-rose-700 dark:text-rose-300">
          <Phone className="h-4 w-4" /> {t('xmt.gap')}{' '}
          <a href={`tel:${UNIT.emergency}`} className="font-extrabold underline">{UNIT.emergency}</a>
        </p>
        <button type="button" onClick={onDong}
          className="mt-4 min-h-[44px] rounded-xl px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
          {t('xmt.dong')}
        </button>
      </div>
    </div>
    </LopPhu>
  );
}
