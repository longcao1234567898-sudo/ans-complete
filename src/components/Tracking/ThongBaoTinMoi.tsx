/**
 * KHUNG BẬT THÔNG BÁO KHI CÁN BỘ NHẮN — phía người dân (P133, ADR-009)
 * ============================================================================
 *
 * Hai mức, bà con tự chọn, mức sau chỉ hiện khi đã bật mức trước:
 *   1. Báo khi trang CÒN MỞ — chỉ xin quyền thông báo của trình duyệt. Không gửi
 *      gì lên máy chủ: ChatPanel tự xem tin mới mỗi 15 giây.
 *   2. Báo cả khi ĐÃ ĐÓNG TRANG (Web Push) — máy chủ phải giữ địa chỉ nhận thông
 *      báo của trình duyệt, tức là một mã định danh thiết bị gắn với tin tố giác.
 *      Nên phải NÓI RÕ đánh đổi và bà con bấm "Tôi hiểu, bật" mới lưu.
 *
 * Không tự bật lời xin quyền khi vừa vào phòng: trình duyệt chặn lời xin không đến
 * từ một lần bấm, và bà con cần đọc hiểu trước khi cho phép.
 */
import { useEffect, useState } from 'react';
import { Bell, BellOff, BellRing, ChevronDown, Loader2, ShieldAlert } from 'lucide-react';
import { hasBackend } from '../../services/api';
import {
  layTrangThaiThongBao, batThongBaoKhiDong, tatThongBaoKhiDong, type TrangThaiThongBao,
} from '../../services/trackingService';
import {
  quyenThongBao, xinQuyenThongBao, hoTroDay, laIosChuaCaiDat, layDiaChiDay, type QuyenThongBao,
} from '../../utils/thongBaoTinMoi';

interface Props {
  code: string;
}

/* Lỗi trình duyệt khi đăng ký Web Push -> câu bà con hiểu được */
function loiDangKy(e: unknown): string {
  const ten = (e as { name?: string })?.name;
  if (ten === 'NotAllowedError') return 'Trình duyệt chưa cho phép thông báo. Bà con bấm "Cho phép" khi được hỏi.';
  if (ten === 'AbortError' || ten === 'NotSupportedError' || ten === 'InvalidStateError') {
    return 'Trình duyệt này không đăng ký được dịch vụ thông báo (một số trình duyệt tắt sẵn). '
      + 'Bà con vẫn được báo khi trang này còn mở.';
  }
  return (e as Error)?.message || 'Không bật được. Bà con thử lại sau.';
}

export default function ThongBaoTinMoi({ code }: Props) {
  const [quyen, setQuyen] = useState<QuyenThongBao>(() => quyenThongBao());
  const [trangThai, setTrangThai] = useState<TrangThaiThongBao | null>(null);
  const [moChiTiet, setMoChiTiet] = useState(false);
  const [dangLam, setDangLam] = useState(false);
  const [loi, setLoi] = useState('');
  const [vuaBat, setVuaBat] = useState(false);

  /* Trạng thái phía máy chủ: có gửi được khi đóng trang không, hồ sơ đã bật chưa */
  useEffect(() => {
    if (!hasBackend) return;
    let conSong = true;
    layTrangThaiThongBao(code)
      .then((tt) => { if (conSong) setTrangThai(tt); })
      .catch(() => { /* không lấy được thì chỉ còn mức 1 — không chặn phòng trao đổi */ });
    return () => { conSong = false; };
  }, [code]);

  async function batTrongTrang() {
    setLoi('');
    setQuyen(await xinQuyenThongBao());
  }

  async function batKhiDong() {
    if (!trangThai?.khoaCongKhai) return;
    setDangLam(true);
    setLoi('');
    try {
      const q = quyenThongBao() === 'granted' ? 'granted' : await xinQuyenThongBao();
      setQuyen(q);
      if (q !== 'granted') throw Object.assign(new Error(), { name: 'NotAllowedError' });
      const diaChi = await layDiaChiDay(trangThai.khoaCongKhai);
      await batThongBaoKhiDong(code, diaChi);
      setTrangThai({ ...trangThai, daDangKy: true });
      setMoChiTiet(false);
      setVuaBat(true);
    } catch (e) {
      setLoi(loiDangKy(e));
    } finally {
      setDangLam(false);
    }
  }

  async function tatKhiDong() {
    if (!trangThai) return;
    setDangLam(true);
    setLoi('');
    try {
      /* Chỉ xoá trên máy chủ. Không huỷ đăng ký trong trình duyệt: địa chỉ hiện có của
         trình duyệt có thể là của ý kiến bật SAU (mỗi lần bật tạo địa chỉ mới — xem
         layDiaChiDay). Máy chủ không còn địa chỉ thì không gửi gì. */
      await tatThongBaoKhiDong(code);
      setTrangThai({ ...trangThai, daDangKy: false });
      setVuaBat(false);
    } catch (e) {
      setLoi((e as Error).message || 'Chưa tắt được. Bà con thử lại sau.');
    } finally {
      setDangLam(false);
    }
  }

  const nutPhu = 'rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50';

  return (
    <div className="border-b border-slate-100 px-4 py-3 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-300">
      {/* ---------------- MỨC 1: báo khi trang còn mở ---------------- */}
      {quyen === 'khong_ho_tro' && (
        <p className="flex items-start gap-2">
          <BellOff className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
          Trình duyệt này không hiện được thông báo. Bà con nhớ quay lại trang này để xem trả lời của cán bộ.
        </p>
      )}

      {quyen === 'default' && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-start gap-2">
            <Bell className="mt-0.5 h-4 w-4 shrink-0 text-primary-600" />
            <span>
              Muốn máy báo khi cán bộ trả lời?
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                Thông báo chỉ ghi "Tin nhắn mới", không có nội dung.
              </span>
            </span>
          </p>
          <button type="button" onClick={batTrongTrang} className={`${nutPhu} bg-primary-600 text-white hover:bg-primary-700`}>
            Bật thông báo
          </button>
        </div>
      )}

      {quyen === 'denied' && (
        <p className="flex items-start gap-2">
          <BellOff className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
          <span>
            Trang này đang bị chặn thông báo. Muốn bật lại, bà con bấm biểu tượng ổ khoá cạnh địa chỉ
            trang → <b>Thông báo</b> → <b>Cho phép</b>, rồi tải lại trang.
          </span>
        </p>
      )}

      {quyen === 'granted' && (
        <p className="flex items-start gap-2">
          <BellRing className="mt-0.5 h-4 w-4 shrink-0 text-primary-600" />
          <span>
            Đang bật: máy báo khi có tin mới <b>lúc trang này còn mở</b> (kể cả khi bà con chuyển sang ứng dụng khác).
          </span>
        </p>
      )}

      {/* ---------------- MỨC 2: báo cả khi đã đóng trang ---------------- */}
      {trangThai?.daDangKy && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-primary-50/70 px-3 py-2 dark:bg-primary-900/20">
          <span>
            {vuaBat ? <b>Đã bật. </b> : null}
            Hồ sơ này đang được báo <b>cả khi đã đóng trang</b>. Tự tắt khi hồ sơ khép lại hoặc sau{' '}
            {trangThai.soNgayGiu} ngày.
          </span>
          <button
            type="button"
            onClick={tatKhiDong}
            disabled={dangLam}
            className={`${nutPhu} border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200`}
          >
            {dangLam ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Tắt'}
          </button>
        </div>
      )}

      {quyen === 'granted' && trangThai?.coDay && !trangThai.daDangKy && (
        <div className="mt-2">
          {laIosChuaCaiDat() ? (
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Trên iPhone/iPad, muốn được báo cả khi đã đóng trang: bấm nút <b>Chia sẻ</b> →{' '}
              <b>Thêm vào Màn hình chính</b>, mở trang từ biểu tượng đó, vào lại phòng trao đổi rồi bật.
            </p>
          ) : !hoTroDay() ? (
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Trình duyệt này chưa báo được khi đã đóng trang.
            </p>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setMoChiTiet((v) => !v)}
                aria-expanded={moChiTiet}
                className="flex items-center gap-1 font-semibold text-primary-700 hover:underline dark:text-primary-300"
              >
                Báo cả khi đã đóng trang
                <ChevronDown className={`h-3.5 w-3.5 transition ${moChiTiet ? 'rotate-180' : ''}`} />
              </button>

              {moChiTiet && (
                <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-slate-700 dark:border-amber-900/50 dark:bg-amber-900/15 dark:text-slate-200">
                  <p className="mb-1.5 flex items-center gap-1.5 font-semibold">
                    <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
                    Bà con đọc kỹ trước khi bật
                  </p>
                  <ul className="list-disc space-y-1 pl-5">
                    <li>
                      Máy chủ phải lưu <b>địa chỉ nhận thông báo của trình duyệt này</b>, gắn với ý kiến của bà con.
                      Địa chỉ được mã hoá, không hiện ở trang cán bộ, tự xoá khi hồ sơ khép lại hoặc sau{' '}
                      {trangThai.soNgayGiu} ngày. Bà con tắt lúc nào cũng được.
                    </li>
                    <li>
                      Thông báo đi qua máy chủ của hãng trình duyệt (Google, Apple hoặc Mozilla). Hãng biết máy này
                      nhận một thông báo lúc nào, <b>không biết nội dung</b>.
                    </li>
                    <li>
                      Mỗi trình duyệt chỉ được báo cho <b>một ý kiến</b> một lúc: bật ở đây thì ý kiến khác đã bật
                      trên máy này sẽ thôi nhận báo.
                    </li>
                    <li>
                      Thông báo không có chữ nào về công an hay tố giác, nhưng điện thoại vẫn hiện <b>tên trang web</b>.
                      Nếu người khác có thể cầm máy của bà con, <b>đừng bật</b> — quay lại trang này để xem là an toàn nhất.
                    </li>
                  </ul>
                  <button
                    type="button"
                    onClick={batKhiDong}
                    disabled={dangLam}
                    className={`${nutPhu} mt-3 flex items-center gap-1.5 bg-primary-600 text-white hover:bg-primary-700`}
                  >
                    {dangLam && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Tôi hiểu, bật
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {loi && <p className="mt-2 font-medium text-rose-600 dark:text-rose-400">{loi}</p>}
    </div>
  );
}
