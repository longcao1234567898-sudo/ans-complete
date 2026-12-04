/**
 * MÀN HÌNH BÁO TẠM KHOÁ
 * ============================================================================
 *
 * Hiện thay cho biểu mẫu khi thiết bị đang bị khoá vì gửi tin rác.
 *
 * VĂN PHONG — ba nguyên tắc:
 *
 *   1. KHÔNG buộc tội. Máy ở tiệm net, điện thoại mượn của người thân đều có
 *      thể bị khoá oan. Viết "hệ thống tạm dừng nhận" chứ không viết "bạn đã
 *      spam" — nói chắc chắn về điều mình không chắc là xúc phạm người vô can.
 *
 *   2. NÓI RÕ THỜI GIAN. Không biết chờ bao lâu thì bà con hoặc bỏ luôn, hoặc
 *      thử lại liên tục. Cả hai đều không tốt.
 *
 *   3. LUÔN CHỪA LỐI RA. Việc gấp thì gọi 113 — khoá kênh này không được phép
 *      chặn đường cầu cứu của người đang gặp nguy.
 */
import { ShieldAlert, Clock, PhoneCall, ArrowLeft } from 'lucide-react';
import { useNgonNgu } from '../../i18n/useNgonNgu';
import { Link } from 'react-router-dom';
import { useDonVi } from '../../services/donViService';
import KhieuNaiMoKhoa from './KhieuNaiMoKhoa';

interface Props {
  /** Số phút còn lại của lệnh khoá */
  conLaiPhut: number;
}

export default function ManHinhBiKhoa({ conLaiPhut }: Props) {
  /* Số trực ban lãnh đạo đặt trên trang cán bộ (P150) */
  const dv = useDonVi();
  const { t } = useNgonNgu();
  const gio = Math.floor(conLaiPhut / 60);
  const phut = conLaiPhut % 60;

  /* Ghép chuỗi thời gian cho tự nhiên tiếng Việt: "2 giờ 15 phút", "45 phút",
     "3 giờ" — không viết "2 giờ 0 phút". */
  const chuoiThoiGian = gio > 0
    ? (phut > 0 ? `${gio} giờ ${phut} phút` : `${gio} giờ`)
    : `${phut} phút`;

  return (
    <div className="mx-auto max-w-xl">
      <div className="overflow-hidden rounded-3xl border-2 border-amber-300 bg-white shadow-soft dark:border-amber-800 dark:bg-slate-900">

        {/* Dải đầu — dùng màu hổ phách, KHÔNG dùng đỏ.
            Đỏ mang nghĩa nguy hiểm hoặc bị phạt nặng; đây chỉ là tạm dừng có
            thời hạn, dùng đỏ là doạ người vô can. */}
        <div className="flex items-center gap-3 bg-gradient-to-r from-amber-500 to-amber-600 px-5 py-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/20">
            <ShieldAlert className="h-6 w-6 text-white" />
          </span>
          <div>
            <h2 className="text-lg font-extrabold leading-tight text-white">
              {t('mk.tamDungTiepNhan')}
            </h2>
            <p className="text-xs text-white/85">
              {t('mk.bienPhapTuDong')}
            </p>
          </div>
        </div>

        <div className="px-5 py-5">
          {/* Đồng hồ đếm — thông tin quan trọng nhất, đặt trên cùng */}
          <div className="mb-4 flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 dark:border-amber-800 dark:bg-amber-900/20">
            <Clock className="h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400" />
            <div>
              <p className="text-xs font-medium text-amber-800 dark:text-amber-300">
                {t('mk.baConCoThe')}
              </p>
              <p className="text-xl font-extrabold leading-tight text-amber-900 dark:text-amber-200">
                {chuoiThoiGian}
              </p>
            </div>
          </div>

          <p className="mb-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {t('mk.heThongGhiNhan')}
          </p>

          {/* Nói rõ khả năng khoá oan — quan trọng để người vô can không thấy
              mình bị quy kết */}
          <p className="mb-4 rounded-xl bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-600 dark:bg-slate-800/60 dark:text-slate-400">
            {t('mk.neuBaConKhong')} <b>{t('mk.tuHetHan')}</b>{t('mk.baConKhongCan')}
          </p>

          {/* Lối ra cho việc gấp — KHÔNG được thiếu phần này */}
          <div className="mb-4 rounded-2xl border-2 border-rose-200 bg-rose-50 px-4 py-3.5 dark:border-rose-800 dark:bg-rose-900/20">
            <p className="mb-1 flex items-center gap-1.5 text-sm font-bold text-rose-800 dark:text-rose-300">
              <PhoneCall className="h-4 w-4 shrink-0" />
              {t('mk.neuViecGapDung')}
            </p>
            <p className="text-xs leading-relaxed text-rose-800 dark:text-rose-300">
              Có nguy hiểm cần lực lượng đến ngay, bà con gọi{' '}
              <a href={`tel:${dv.emergency}`} className="font-extrabold underline">
                {dv.emergency}
              </a>
              {' '}hoặc số trực ban{' '}
              <a href={`tel:${dv.hotline.replace(/[^0-9+]/g, '')}`} className="font-extrabold underline">
                {dv.hotline}
              </a>
              {t('mk.haiSoNayLuon')}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700"
            >
              <ArrowLeft className="h-4 w-4" />
              {t('mk.veTrangChu')}
            </Link>
            <Link
              to="/tra-cuu"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {t('mk.traCuuYKien')}
            </Link>
          </div>

          {/* KHIẾU NẠI MỞ KHOÁ — đặt cuối, sau khi bà con đã đọc hết phần giải
              thích vì sao bị tạm dừng. Component tự ẩn nếu máy chủ báo không
              khiếu nại được (hết lượt, hoặc đơn trước đang chờ). */}
          <KhieuNaiMoKhoa />

          <p className="mt-4 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            Bà con cho rằng đây là nhầm lẫn cần xử lý gấp thì liên hệ trực tiếp{' '}
            {dv.name} theo số {dv.hotline} để được hướng dẫn.
          </p>
        </div>
      </div>
    </div>
  );
}
