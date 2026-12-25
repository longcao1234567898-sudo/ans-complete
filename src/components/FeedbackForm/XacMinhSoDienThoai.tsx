/**
 * XacMinhSoDienThoai — ô "xác minh số điện thoại" ngay dưới ô số, ở bước thông
 * tin liên hệ (P89). CHỈ cho tin có danh tính; ẩn danh không bao giờ thấy ô này.
 *
 * MẶC ĐỊNH KHÔNG BẮT BUỘC: người lớn tuổi, máy không có Zalo, sóng yếu... bắt nhập
 * mã là mất tin. Không xác minh vẫn gửi được — cán bộ chỉ thấy "chưa xác minh số".
 * P134: người vận hành bật XAC_MINH_SDT_BAT_BUOC thì tin có tên BẮT BUỘC xác minh
 * (máy chủ báo `batBuoc`); máy chủ là nơi chốt, ở đây chỉ nói trước cho rõ.
 *
 * Kênh: máy chủ báo kênh nào đang mở (đang thử nghiệm chỉ Zalo). Nút "Gửi qua
 * SMS" chỉ hiện khi máy chủ mở SMS — SMS tốn tiền hơn, chỉ gửi khi bà con cần.
 * BUG-064: đã hứa người gửi trung tính ("Verify") thì nút nào gửi qua kênh hiện tên
 * đơn vị (máy chủ báo `kenhHienTen`) phải mang cảnh báo ngay tại nút và gửi kèm xác
 * nhận — máy chủ từ chối nếu thiếu (lớp chặn thật ở máy chủ, ở đây chỉ là nói trước).
 * BUG-074: lời hứa "Verify" đã hiện thì NHỚ trong suốt lúc ô còn mở — trạng thái tải lại (cấu
 * hình vừa đổi sang kênh hiện tên) không được âm thầm xoá lời hứa; nút nào giờ hiện tên đơn vị
 * thì mang cảnh báo tại nút và gửi kèm xác nhận. Mỗi lượt gửi kèm lời hứa đã hiện (huaTrungTinh)
 * để máy chủ hỏi lại khi cấu hình đổi giữa chừng.
 * BUG-073: máy chủ có kênh trung tính (`hienTenChiDuPhong`) thì kênh hiện tên đơn vị CHỈ là dự
 * phòng — chỉ mời (nút + cảnh báo tại nút) sau khi máy chủ báo kênh trung tính lỗi cho đúng số này
 * (KENH_TRUNG_TINH_LOI); "Gửi lại" luôn đi kênh trung tính. Máy chủ là nơi chốt (luật 2).
 * Mọi giới hạn (3 mã/giờ cho mỗi máy, mỗi số) do máy chủ kiểm; đếm ngược 60 giây
 * ở đây chỉ để bà con khỏi bấm phí lượt (luật 2).
 */
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Loader2, Send, Smartphone } from 'lucide-react';
import { useNgonNgu } from '../../i18n/useNgonNgu';
import type { KhoaChu } from '../../i18n/chu';
import { guiMaSdt, trangThaiXacMinhSdt, xacNhanMaSdt } from '../../services/feedbackService';

interface Props {
  soDienThoai: string;
  soHopLe: boolean;
  veSdt?: string;
  onXacMinh: (veSdt: string) => void;
  /** Gửi mã thành công — ContactInfo nhớ để cảnh báo nếu sau đó chuyển ẩn danh */
  onDaGuiMa?: () => void;
  /** Nhóm này cho gửi ẩn danh (tố giác) — nhắc chọn ẩn danh TRƯỚC khi xin mã */
  coTheAnDanh?: boolean;
  /** Phiếu mở form của tin chờ (ND-115) — dùng thay phiếu của trang */
  phieuMoForm?: string;
  /** Đang ở thanh tin chờ (ND-116): không có ô "Gửi ẩn danh" phía trên để chỉ tới */
  trongTinCho?: boolean;
}

/* BUG-074: lời hứa "người gửi là Verify" đã hiện thì nhớ cho CẢ TAB, không chỉ trong state của ô —
   bật/tắt ẩn danh hay đổi bước rồi quay lại là ô bị gỡ rồi gắn lại, bộ đệm truy vấn có thể đã dọn,
   ô mới đọc cấu hình mới và quên điều bà con đã đọc (trọng tài P181). Biến cấp mô-đun để trình
   duyệt chặn sessionStorage vẫn nhớ trong lượt mở trang. Chỉ lưu một cờ, không có số hay nội dung. */
const KHOA_DA_HUA = 'htans_da_hua_nguoi_gui_trung_tinh';
let daHuaTrongTrang = false;
function docDaHua(): boolean {
  if (daHuaTrongTrang) return true;
  try { return sessionStorage.getItem(KHOA_DA_HUA) === '1'; } catch { return false; }
}
function ghiDaHua() {
  daHuaTrongTrang = true;
  try { sessionStorage.setItem(KHOA_DA_HUA, '1'); } catch { /* trình duyệt chặn lưu trữ: còn biến mô-đun */ }
}

/* speedsms (P135) cũng là tin nhắn SMS với bà con — chỉ khác nhà cung cấp */
const TEN_KENH: Record<string, KhoaChu> = { zalo: 'xms.kenhZalo', sms: 'xms.kenhSms', speedsms: 'xms.kenhSms', thu: 'xms.kenhThu' };

export default function XacMinhSoDienThoai({ soDienThoai, soHopLe, veSdt, onXacMinh, onDaGuiMa, coTheAnDanh, phieuMoForm, trongTinCho }: Props) {
  const { t } = useNgonNgu();
  const { data: tt } = useQuery({ queryKey: ['xac-minh-sdt'], queryFn: trangThaiXacMinhSdt, staleTime: 5 * 60_000 });
  const qc = useQueryClient();

  const [kenhDaGui, setKenhDaGui] = useState('');
  const [ma, setMa] = useState('');
  const [phien, setPhien] = useState('');
  const [maThu, setMaThu] = useState('');
  const [dang, setDang] = useState(false);
  const [loi, setLoi] = useState('');
  const [demNguoc, setDemNguoc] = useState(0);
  /* BUG-073: máy chủ vừa báo kênh trung tính lỗi cho số này — mới mời gửi qua kênh hiện tên */
  const [duPhong, setDuPhong] = useState(false);
  /* BUG-074: đã hiện lời hứa "người gửi là Verify" một lần thì giữ — không đặt lại khi đổi số */
  const [daHuaTrungTinh, setDaHuaTrungTinh] = useState(docDaHua);
  useEffect(() => {
    if (tt?.tenGuiTrungTinh) { ghiDaHua(); setDaHuaTrungTinh(true); }
  }, [tt?.tenGuiTrungTinh]);

  /* Đổi số -> mã đã gửi là của số cũ, bắt đầu lại (ContactInfo đã huỷ vé) */
  useEffect(() => {
    setKenhDaGui(''); setMa(''); setPhien(''); setMaThu(''); setLoi(''); setDemNguoc(0); setDuPhong(false);
  }, [soDienThoai]);

  useEffect(() => {
    if (demNguoc <= 0) return;
    const h = setTimeout(() => setDemNguoc((n) => n - 1), 1000);
    return () => clearTimeout(h);
  }, [demNguoc]);

  /* P134: đang bắt buộc mà máy chủ không gửi được mã -> nói rõ NGAY ở đây (ContactInfo
     cũng chặn bước Tiếp), thay vì để bà con điền xong mới bị từ chối */
  if (tt?.batBuoc && !tt.bat) {
    return (
      <p role="alert" className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 text-sm leading-relaxed text-amber-800 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-300">
        {t('xms.tamDung')}
      </p>
    );
  }
  if (!tt?.bat || tt.kenh.length === 0) return null;
  const tenKenh = (k: string) => (TEN_KENH[k] ? t(TEN_KENH[k]) : k);

  if (veSdt) {
    return (
      <div className="flex items-start gap-2.5 rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-4 dark:border-emerald-800 dark:bg-emerald-900/15">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
        <div>
          <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">{t('xms.daXacMinh')}</p>
          <p className="text-xs text-emerald-700/80 dark:text-emerald-400/80">{t('xms.daXacMinhMoTa')}</p>
        </div>
      </div>
    );
  }

  /* Luôn gửi ĐÚNG kênh trang đang hiện (/security-review P135+P136): máy chủ không tự đổi sang
     kênh khác với điều đã nói cho bà con (vd "người gửi là Verify"). Lãnh đạo vừa đổi kênh thì
     máy chủ trả KENH_CHUA_MO -> hỏi lại trạng thái, bà con bấm gửi lại */
  async function gui(kenh?: string, nutDuPhong = false) {
    if (!soHopLe) { setLoi(t('xms.nhapSoTruoc')); return; }
    if (!tt) return;
    const k = kenh ?? kenhMacDinh;
    setDang(true); setLoi('');
    try {
      /* Chỉ nút đang hiện cảnh báo tại chỗ (canXacNhan, nút dự phòng luôn có) mới gửi cờ xác nhận */
      const r = await guiMaSdt(soDienThoai, k, phieuMoForm, nutDuPhong || canXacNhan(k), huaDaHien);
      setDuPhong(false);
      setKenhDaGui(r.kenh);
      setPhien(r.phien);
      setMaThu(r.maThu ?? '');
      setMa('');
      setDemNguoc(60);
      onDaGuiMa?.();
    } catch (e) {
      const code = (e as { code?: string })?.code;
      if (code === 'KENH_CHUA_MO') {
        qc.invalidateQueries({ queryKey: ['xac-minh-sdt'] });
        setLoi(t('xms.kenhVuaDoi'));
      } else if (code === 'KENH_TRUNG_TINH_LOI') {
        /* BUG-073: kênh trung tính báo lỗi cho số này -> mời kênh dự phòng (máy chủ chặn 1 phút/số) */
        setDuPhong(true);
        setDemNguoc(60);
        setLoi(t('xms.trungTinhLoi'));
      } else if (code === 'HIEN_TEN_CHI_DU_PHONG') {
        setDuPhong(false);
        qc.invalidateQueries({ queryKey: ['xac-minh-sdt'] });
        setLoi(t('xms.chiDuPhong'));
      } else if (code === 'CAN_XAC_NHAN_HIEN_TEN') {
        /* Trạng thái trang đã cũ (cách gửi vừa đổi): hỏi lại máy chủ để nút hiện cảnh báo */
        qc.invalidateQueries({ queryKey: ['xac-minh-sdt'] });
        setLoi(t('xms.canXacNhanHienTen'));
      } else {
        setLoi(e instanceof Error ? e.message : String(e));
      }
    } finally {
      setDang(false);
    }
  }

  async function xacNhan() {
    if (!/^\d{6}$/.test(ma)) { setLoi(t('xms.maSai')); return; }
    setDang(true); setLoi('');
    try {
      const r = await xacNhanMaSdt(soDienThoai, ma, phien);
      onXacMinh(r.veSdt);
    } catch (e) {
      setLoi(e instanceof Error ? e.message : String(e));
    } finally {
      setDang(false);
    }
  }

  /* BUG-074: lời hứa trang đã hiện = đang hiện, HOẶC đã hiện trước đó trong tab. Tin chờ
     (ADR-008) có thể tạo ở lượt mở trang trước — không biết khi đó trang hứa gì -> coi như ĐÃ
     HỨA (cùng quy tắc máy chủ áp cho yêu cầu thiếu trường) */
  const huaDaHien = !!trongTinCho || daHuaTrungTinh || !!tt.tenGuiTrungTinh;
  /* BUG-064: xét TỪNG kênh theo máy chủ báo, không suy từ kênh đầu */
  function canXacNhan(k: string) {
    return huaDaHien && (tt?.kenhHienTen ?? []).includes(k);
  }
  /* BUG-073: máy chủ có kênh trung tính -> kênh hiện tên chỉ là dự phòng: nút đầu và "Gửi lại"
     đi kênh trung tính; nút kênh hiện tên chỉ hiện sau khi máy chủ báo kênh trung tính lỗi */
  const chiDuPhong = !!tt.hienTenChiDuPhong;
  const laHienTen = (k: string) => (tt.kenhHienTen ?? []).includes(k);
  const kenhMacDinh = (chiDuPhong && tt.kenh.find((k) => !laHienTen(k))) || tt.kenh[0];
  const kenhDuPhong = chiDuPhong && duPhong ? tt.kenh.find(laHienTen) : undefined;
  const kenhGuiLai = chiDuPhong && kenhDaGui && laHienTen(kenhDaGui) ? kenhMacDinh : kenhDaGui;
  /* BUG-074: kênh mặc định cũng có thể vừa đổi sang kênh hiện tên -> cảnh báo ngay tại nút đầu */
  const nutDauCanXacNhan = canXacNhan(kenhMacDinh);
  const coSms = tt.kenh.includes('sms') && kenhDaGui !== 'sms' && !(chiDuPhong && laHienTen('sms'));
  const smsCanXacNhan = canXacNhan('sms');
  const guiLaiCanXacNhan = !!kenhGuiLai && canXacNhan(kenhGuiLai);
  /* Câu "người gửi Verify" chỉ đúng khi mã đi qua kênh trung tính — đã gửi qua kênh hiện
     tên thì quay về câu cảnh báo tên đơn vị */
  const huaTrungTinh = !!tt.tenGuiTrungTinh && !guiLaiCanXacNhan && !nutDauCanXacNhan;

  /* BUG-073: nút gửi qua kênh hiện tên — chỉ sau khi kênh trung tính báo lỗi, luôn kèm cảnh báo
     của BUG-064 ngay tại nút, gửi kèm xác nhận */
  function nutDuPhong() {
    if (!kenhDuPhong) return null;
    return (
      <div className="mt-2 space-y-2">
        <CanhBaoHienTen chu={t('xms.canhBaoHienTen')} />
        <button
          type="button"
          onClick={() => gui(kenhDuPhong, true)}
          disabled={demNguoc > 0 || dang}
          className="min-h-[44px] w-full rounded-xl border border-primary-300 px-4 py-2 text-xs font-bold text-primary-700 transition hover:bg-primary-50 disabled:opacity-50 dark:border-primary-700 dark:text-primary-300"
        >
          {demNguoc > 0 ? `${t('xms.guiLaiSau')} ${demNguoc} ${t('xms.giay')}` : <>{t('xms.guiHienTen')} ({tenKenh(kenhDuPhong)})</>}
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border-2 border-primary-200 bg-primary-50/50 p-4 dark:border-slate-700 dark:bg-slate-800/40">
      <div className="mb-3 flex items-start gap-2">
        <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-primary-600" />
        <div>
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
            {t('xms.tieuDe')}{' '}
            {tt.batBuoc
              ? <span className="font-semibold text-red-600 dark:text-red-400">{t('xms.batBuoc')}</span>
              : <span className="font-normal text-slate-500">{t('xms.khongBatBuoc')}</span>}
          </p>
          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">{t(tt.batBuoc ? 'xms.moTaBatBuoc' : 'xms.moTa')}</p>
          {/* Nội dung tin trung tính, nhưng TÊN NGƯỜI GỬI (Zalo OA, tên thương hiệu SMS)
              là của đơn vị — hiện trên màn hình khoá. Người dân phải biết trước (trọng tài P89).
              Bắt buộc thì không còn "bỏ qua bước này" — chỉ đường ẩn danh / 113 */}
          <p className="mt-1 text-xs font-semibold leading-relaxed text-amber-700 dark:text-amber-300">{t(huaTrungTinh ? 'xms.tenNguoiGuiVerify' : trongTinCho ? 'xms.tenNguoiGuiTinCho' : tt.batBuoc ? 'xms.tenNguoiGuiBatBuoc' : 'xms.tenNguoiGui')}</p>
        </div>
      </div>

      {/* Xin mã là để lại SỐ + GIỜ ở Zalo/eSMS — ngoài tầm kiểm soát của hệ thống.
          Người định gửi ẩn danh phải biết TRƯỚC khi bấm (trọng tài P89) */}
      {coTheAnDanh && !kenhDaGui && (
        <p className="mb-3 rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-800 dark:bg-amber-900/20 dark:text-amber-300">
          {t('xms.anDanhTruoc')}
        </p>
      )}

      {!kenhDaGui ? (
        <>
        {nutDauCanXacNhan && <div className="mb-2"><CanhBaoHienTen chu={t('xms.canhBaoHienTen')} /></div>}
        <button
          type="button"
          onClick={() => gui()}
          disabled={dang || !soHopLe}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-primary-600 px-4 py-3 text-sm font-bold text-white shadow-soft transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {dang ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          {nutDauCanXacNhan ? t('xms.guiHienTen') : <>{t('xms.guiQua')} {tenKenh(kenhMacDinh)}</>}
        </button>
        {kenhDuPhong && nutDuPhong()}
        </>
      ) : (
        <div className="space-y-3">
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            {t('xms.daGuiQua')} {tenKenh(kenhDaGui)}. {t('xms.hetHan')}
          </p>
          {/* Chỉ máy chủ chạy thử (kênh "thu", bị chặn ở máy thật) mới trả mã */}
          {maThu && (
            <div className="rounded-xl border border-dashed border-amber-400 bg-amber-50 p-3 text-center dark:bg-amber-900/20">
              <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">{t('xms.maThu')}</p>
              <p className="mt-1 font-mono text-2xl font-extrabold tracking-[0.3em] text-amber-700 dark:text-amber-300">{maThu}</p>
            </div>
          )}
          <div className="flex gap-2">
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={ma}
              aria-label={t('xms.tieuDe')}
              onChange={(e) => setMa(e.target.value.replace(/\D/g, ''))}
              placeholder="000000"
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-center font-mono text-2xl font-bold tracking-[0.4em] text-slate-800 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={xacNhan}
              disabled={dang || ma.length !== 6}
              className="min-h-[44px] shrink-0 rounded-xl bg-primary-600 px-5 text-sm font-bold text-white transition hover:bg-primary-700 disabled:opacity-50"
            >
              {dang ? <Loader2 className="h-4 w-4 animate-spin" /> : t('xms.xacNhan')}
            </button>
          </div>
          {/* BUG-064: cảnh báo NGAY TẠI NÚT — gửi lại qua kênh hiện tên cũng vậy, mỗi lần */}
          {guiLaiCanXacNhan && <CanhBaoHienTen chu={t('xms.canhBaoHienTen')} />}
          <button
            type="button"
            onClick={() => gui(kenhGuiLai)}
            disabled={demNguoc > 0 || dang}
            className="min-h-[44px] w-full text-xs font-semibold text-primary-600 transition hover:underline disabled:text-slate-400 disabled:no-underline dark:text-primary-300"
          >
            {demNguoc > 0 ? `${t('xms.guiLaiSau')} ${demNguoc} ${t('xms.giay')}` : t(guiLaiCanXacNhan ? 'xms.guiLaiHienTen' : 'xms.guiLai')}
          </button>
          {kenhDuPhong && nutDuPhong()}
          {coSms && (
            <div className="space-y-2">
              {smsCanXacNhan && <CanhBaoHienTen chu={t('xms.canhBaoHienTen')} />}
              <button
                type="button"
                onClick={() => gui('sms')}
                disabled={demNguoc > 0 || dang}
                className="min-h-[44px] w-full rounded-xl border border-primary-300 px-4 py-2 text-xs font-bold text-primary-700 transition hover:bg-primary-50 disabled:opacity-50 dark:border-primary-700 dark:text-primary-300"
              >
                {t(smsCanXacNhan ? 'xms.quaSmsHienTen' : 'xms.quaSms')}
              </button>
            </div>
          )}
        </div>
      )}

      {loi && <p role="alert" className="mt-2 text-xs font-medium text-red-600 dark:text-red-400">{loi}</p>}
      <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">{t('xms.gioiHan')}</p>
    </div>
  );
}

/** BUG-064: cảnh báo đặt sát nút gửi qua kênh hiện tên đơn vị công an */
function CanhBaoHienTen({ chu }: { chu: string }) {
  return (
    <p role="note" className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-semibold leading-relaxed text-amber-800 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-300">
      {chu}
    </p>
  );
}
