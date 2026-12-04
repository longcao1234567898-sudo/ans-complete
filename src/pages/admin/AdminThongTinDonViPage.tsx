/**
 * THÔNG TIN ĐƠN VỊ — lãnh đạo sửa số trực ban, giờ làm việc, lịch tiếp dân, địa chỉ, email,
 * Facebook, nhóm Zalo, web Công an Thành phố (P150)
 * ============================================================================
 *
 * Người vận hành yêu cầu: "bên phần cán bộ thêm chỗ chỉnh sửa link zalo, web công an thành
 * phố, sđt trực ban, giờ trực hay toàn bộ thông tin liên quan" — chỉ Trưởng, Phó.
 * Máy chủ là nơi chốt (routes/admin/thong-tin-don-vi.js, lib/thong-tin-don-vi.js): kiểm
 * allow-list từng ô, ghi nhật ký cũ -> mới trước khi lưu. Trang này chỉ là form (luật 2).
 *
 * Ô để trống = dùng thông tin gốc của bản build (hiện mờ trong ô để lãnh đạo so).
 */
import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, ExternalLink, Loader2, Phone, RotateCcw, Save, TriangleAlert } from 'lucide-react';
import AdminLayout from '../../components/admin/AdminLayout';
import { layThongTinDonVi, luuThongTinDonVi, type ThongTinDonViQuanTri } from '../../services/adminService';
import { UNIT } from '../../utils/constants';
import { EN, VI } from '../../i18n/chu';

/* Thông tin gốc của bản build cho từng ô — hiện làm chữ mờ, và là thứ người dân thấy khi ô trống */
const GOC: Record<string, string> = {
  trucBan: UNIT.hotline,
  gioLamViec: VI['ab.thu2Thu6'] ?? '',
  gioLamViecEn: EN['ab.thu2Thu6'] ?? '',
  lichTiepDan: '',
  diaChi: UNIT.address,
  email: UNIT.email,
  facebook: UNIT.facebookUrl,
  zaloTen: UNIT.zaloGroupName,
  zaloLienKet: UNIT.zaloJoinUrl,
  webThanhPho: UNIT.websiteUrl,
};

/* Gợi ý dưới từng ô — nói rõ ô hiện ở đâu và nhận dạng gì (máy chủ kiểm lại) */
const GOI_Y: Record<string, string> = {
  trucBan: 'Hiện ở nút SOS, chân trang, trang Giới thiệu, phiếu mã tra cứu và chatbox. Số Việt Nam: 0…, +84… (bỏ số 0 đầu) hoặc 1900/1800.',
  gioLamViec: 'Hiện ở trang Giới thiệu và chatbox. Không ghi số điện thoại hay đường dẫn trong ô này.',
  gioLamViecEn: 'Bản tiếng Anh. Để trống thì trang tiếng Anh hiện bản tiếng Việt khi giờ đã đổi.',
  lichTiepDan: 'Không bắt buộc. Ví dụ: Thứ Năm hằng tuần, lãnh đạo tiếp công dân tại trụ sở.',
  diaChi: 'Hiện ở chân trang, trang Giới thiệu và chatbox.',
  email: 'Chỉ nhận email cơ quan nhà nước (đuôi .gov.vn).',
  facebook: 'Chỉ nhận đường dẫn facebook.com, bắt đầu bằng https://',
  zaloTen: 'Tên nhóm hiện phía trên mã QR ở chân trang.',
  zaloLienKet: 'Chỉ nhận zalo.me / zaloapp.com. Đổi đường dẫn thì mã QR ở chân trang tự vẽ lại theo đường dẫn mới.',
  webThanhPho: 'Chỉ nhận trang https có đuôi .gov.vn.',
};

const O_DAI = new Set(['gioLamViec', 'gioLamViecEn', 'lichTiepDan', 'diaChi']);
const DUONG_DAN = new Set(['facebook', 'zaloLienKet', 'webThanhPho']);
const TOI_DA: Record<string, number> = { trucBan: 24, zaloTen: 80, email: 100, lichTiepDan: 200 };

function gioDoc(s: string | null): string {
  if (!s) return '';
  const d = new Date(s.includes('T') ? s : s.replace(' ', 'T'));
  return Number.isNaN(d.getTime()) ? s : d.toLocaleString('vi-VN');
}

export default function AdminThongTinDonViPage() {
  const qc = useQueryClient();
  const { data, isLoading, error } = useQuery({ queryKey: ['thong-tin-don-vi'], queryFn: layThongTinDonVi });

  const [o, setO] = useState<Record<string, string>>({});
  const [loiO, setLoiO] = useState<Record<string, string>>({});
  const [thongBao, setThongBao] = useState('');

  /* Nạp giá trị đang đặt vào ô khi tải xong / sau khi lưu (trống = đang dùng thông tin gốc) */
  useEffect(() => {
    if (!data) return;
    setO(Object.fromEntries(data.truong.map((t) => [t.ten, t.giaTri ?? ''])));
  }, [data]);

  const thayDoi = useMemo(() => {
    const kq: Record<string, string | null> = {};
    for (const t of data?.truong ?? []) {
      const moi = (o[t.ten] ?? '').trim();
      if (moi !== (t.giaTri ?? '')) kq[t.ten] = moi === '' ? null : moi;
    }
    return kq;
  }, [o, data]);
  const soO = Object.keys(thayDoi).length;

  const luu = useMutation({
    mutationFn: (td: Record<string, string | null>) => luuThongTinDonVi(td),
    onSuccess: (moi) => {
      qc.setQueryData<ThongTinDonViQuanTri>(['thong-tin-don-vi'], { coBang: moi.coBang, truong: moi.truong });
      setLoiO({});
      setThongBao(moi.daDoi.length
        ? 'Đã lưu. Trang người dân và chatbox cập nhật trong khoảng 1–2 phút (bà con đang mở trang thì tải lại trang).'
        : 'Không có gì khác với giá trị đang dùng.');
    },
    onError: (e) => {
      setLoiO((e as { loi?: Record<string, string> }).loi ?? {});
      setThongBao(e instanceof Error ? e.message : 'Chưa lưu được.');
    },
  });

  function bamLuu() {
    setThongBao('');
    if (soO === 0) { setThongBao('Chưa có gì thay đổi.'); return; }
    /* Ô rủi ro nhất: người dân gọi vào số này tưởng là công an — hỏi lại một lần */
    if ('trucBan' in thayDoi) {
      const so = thayDoi.trucBan ?? GOC.trucBan;
      if (!window.confirm(`Người dân sẽ gọi số trực ban ${so} từ mọi trang và chatbox. Đã kiểm đúng số này chưa?`)) return;
    }
    luu.mutate(thayDoi);
  }

  return (
    <AdminLayout>
      <h1 className="mb-1 flex items-center gap-2 text-xl font-extrabold text-slate-800 dark:text-slate-100">
        <Building2 className="h-5 w-5 text-slate-400" /> Thông tin đơn vị
      </h1>
      <p className="mb-4 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
        Số trực ban, giờ làm việc, địa chỉ, email, trang Facebook, nhóm Zalo và trang web Công an Thành phố hiện trên mọi
        trang người dân và trong chatbox hỗ trợ. Để trống một ô là dùng thông tin gốc (chữ mờ trong ô).
      </p>

      <p className="mb-4 flex max-w-3xl items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-800 dark:border-amber-900/50 dark:bg-amber-900/15 dark:text-amber-200">
        <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          Người dân gọi vào số này, bấm vào các đường dẫn này và tin đó là của công an. Kiểm kỹ trước khi lưu — gọi thử
          số, mở thử đường dẫn sau khi lưu. Mỗi ô đổi được ghi vào Nhật ký (ai đổi, đổi từ gì sang gì). Số khẩn cấp 113 và tên
          đơn vị không sửa ở đây.
        </span>
      </p>

      {isLoading && <p className="flex items-center gap-2 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> Đang tải…</p>}
      {error && <p className="text-sm font-medium text-rose-600">{error instanceof Error ? error.message : 'Không tải được.'}</p>}

      {data && (
        <div className="max-w-3xl space-y-3">
          {!data.coBang && (
            <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-900/20 dark:text-amber-200">
              Máy chủ chưa có bảng cấu hình — người vận hành chạy <code>database/nang_cap_v42.sql</code> thì mới lưu được.
              Trang người dân đang dùng thông tin gốc.
            </p>
          )}

          {data.truong.map((t) => {
            const dangDung = t.giaTri ?? GOC[t.ten] ?? '';
            const id = `dv-${t.ten}`;
            const lop = 'w-full rounded-xl border bg-white px-3 py-2 text-base outline-none focus:border-primary-500 dark:bg-slate-800 dark:text-slate-100 sm:text-sm '
              + (loiO[t.ten] ? 'border-rose-400 dark:border-rose-700' : 'border-slate-300 dark:border-slate-600');
            return (
              <div key={t.ten} className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
                <label htmlFor={id} className="mb-1 block text-sm font-bold text-slate-700 dark:text-slate-200">{t.nhan}</label>
                {O_DAI.has(t.ten) ? (
                  <textarea
                    id={id}
                    rows={2}
                    maxLength={TOI_DA[t.ten] ?? 160}
                    value={o[t.ten] ?? ''}
                    placeholder={GOC[t.ten] || 'Chưa có — để trống thì không hiện'}
                    onChange={(e) => setO((c) => ({ ...c, [t.ten]: e.target.value }))}
                    className={lop}
                  />
                ) : (
                  <input
                    id={id}
                    type={t.ten === 'trucBan' ? 'tel' : t.ten === 'email' ? 'email' : DUONG_DAN.has(t.ten) ? 'url' : 'text'}
                    inputMode={t.ten === 'trucBan' ? 'tel' : undefined}
                    maxLength={TOI_DA[t.ten] ?? 200}
                    value={o[t.ten] ?? ''}
                    placeholder={GOC[t.ten]}
                    onChange={(e) => setO((c) => ({ ...c, [t.ten]: e.target.value }))}
                    className={lop}
                  />
                )}
                {loiO[t.ten] && <p className="mt-1 text-xs font-medium text-rose-600">{loiO[t.ten]}</p>}
                <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">{GOI_Y[t.ten]}</p>

                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                  {t.giaTri !== null ? (
                    <>
                      <span>Đang dùng giá trị đã sửa{t.suaBoi ? ` — ${t.suaBoi}` : ''}{t.suaLuc ? `, ${gioDoc(t.suaLuc)}` : ''}</span>
                      <button
                        type="button"
                        onClick={() => setO((c) => ({ ...c, [t.ten]: '' }))}
                        className="inline-flex items-center gap-1 font-semibold text-primary-700 hover:underline dark:text-primary-300"
                      >
                        <RotateCcw className="h-3 w-3" /> Dùng lại thông tin gốc
                      </button>
                    </>
                  ) : (
                    <span>{GOC[t.ten] ? 'Đang dùng thông tin gốc' : 'Chưa đặt — trang không hiện mục này'}</span>
                  )}
                  {/* Thử đúng thứ người dân đang thấy (giá trị đã lưu hoặc thông tin gốc), không phải chữ chưa lưu */}
                  {t.ten === 'trucBan' && dangDung && (
                    <a href={`tel:${dangDung.replace(/[^0-9+]/g, '')}`} className="inline-flex items-center gap-1 font-semibold text-primary-700 hover:underline dark:text-primary-300">
                      <Phone className="h-3 w-3" /> Gọi thử {dangDung}
                    </a>
                  )}
                  {DUONG_DAN.has(t.ten) && dangDung.startsWith('https://') && (
                    <a href={dangDung} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-primary-700 hover:underline dark:text-primary-300">
                      <ExternalLink className="h-3 w-3" /> Mở thử
                    </a>
                  )}
                </div>
              </div>
            );
          })}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={bamLuu}
              disabled={luu.isPending || !data.coBang}
              className="flex items-center gap-2 rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700 disabled:opacity-50"
            >
              {luu.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Lưu{soO > 0 ? ` (${soO} ô)` : ''}
            </button>
            {thongBao && <p role="status" className="text-sm text-slate-600 dark:text-slate-300">{thongBao}</p>}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
