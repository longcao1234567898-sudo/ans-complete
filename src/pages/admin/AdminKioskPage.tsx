/**
 * TRANG KI-ỐT — cán bộ nhập hộ ý kiến cho bà con TẠI TRỤ SỞ.
 *
 * Dành cho bà con không có điện thoại thông minh / không có mạng / ngại gõ.
 * Cán bộ ngồi quầy tiếp dân, nghe bà con trình bày rồi nhập vào đây,
 * in phiếu có mã tra cứu đưa bà con cầm về.
 *
 * Thiết kế CỐ Ý khác trang quản trị:
 *   • Chữ TO, nút TO — cán bộ thao tác nhanh, bà con ngồi cạnh cũng đọc được
 *   • Ít bước nhất có thể: nội dung -> nhóm -> họ tên + SĐT -> xong
 *   • Không cần OTP (cán bộ đã gặp mặt trực tiếp)
 *   • Xong là hiện MÃ TRA CỨU CỠ LỚN + nút IN PHIẾU
 */
import { useEffect, useRef, useState } from 'react';
import { Printer, RotateCcw, CheckCircle2, Loader2, Mic } from 'lucide-react';
import AdminLayout from '../../components/admin/AdminLayout';
import VoiceInput from '../../components/common/VoiceInput';
import { adminFetch } from '../../services/adminService';
import { donViHienTai, useDonVi } from '../../services/donViService';
import {
  maChoLanGui, xuLyLoiKiosk, luuMaDangCho, docMaDangCho, xoaMaDangCho, type KioskResult,
} from '../../services/kioskLanGui';

const CATEGORIES = [
  { code: 'to_giac', label: 'Tố giác tin báo', desc: 'Báo tin tội phạm, vi phạm' },
  { code: 'khieu_nai', label: 'Khiếu nại', desc: 'Khiếu nại quyết định, hành vi' },
  { code: 'phan_anh', label: 'Phản ánh', desc: 'Phản ánh tình hình ANTT' },
  { code: 'de_xuat', label: 'Đề xuất', desc: 'Góp ý, hiến kế' },
];


export default function AdminKioskPage() {
  /* Nạp sẵn số trực ban lãnh đạo đã sửa (P150) để phiếu in ra ghi đúng số */
  useDonVi();
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [result, setResult] = useState<KioskResult | null>(null);
  /* Mã lần gửi của đơn đang nhập (BUG-067): giữ qua mọi lần bấm lại sau lỗi — máy chủ nhận
     ra lần gửi lại, không tạo đơn thứ hai. Chỉ đổi khi gửi xong / bắt đầu đơn mới. */
  const maLanGuiRef = useRef<string | null>(null);
  /* dangCho: lần gửi vừa rồi lỗi mà máy chủ CÓ THỂ đã lưu -> khoá form: bấm lại chỉ gửi lại đúng
     đơn này, không sửa thành đơn của người khác (trọng tài P172). coDonCho: có mã đang chờ
     (kể cả sau khi tải lại trang — form trống, không khoá) -> hiện nút bỏ đơn đang chờ. */
  const [dangCho, setDangCho] = useState(false);
  const [coDonCho, setCoDonCho] = useState(false);

  useEffect(() => {
    const cho = docMaDangCho(sessionStorage);
    if (!cho) return;
    maLanGuiRef.current = cho.ma;
    setCoDonCho(true);
    setErr(`Có một đơn nhập lúc ${new Date(cho.luc).toLocaleTimeString('vi-VN')} chưa xác nhận đã lưu. Nhập lại ĐÚNG đơn đó `
      + 'thì hệ thống trả đúng mã tra cứu; nhập đơn khác thì kiểm tra danh sách hồ sơ (nguồn ki-ốt) rồi bấm "Bỏ đơn đang chờ".');
  }, []);

  function quenDonCho() {
    maLanGuiRef.current = null;
    xoaMaDangCho(sessionStorage);
    setDangCho(false); setCoDonCho(false);
  }

  function reset() {
    setContent(''); setCategory(''); setFullName(''); setPhone('');
    setErr(''); setResult(null);
    quenDonCho();
  }

  /** Bỏ đơn đang chờ để nhập đơn khác: đổi mã lần gửi. Đơn cũ có thể đã lưu -> dặn kiểm danh sách. */
  function boDonDangCho() {
    if (!window.confirm('Đơn đang chờ CÓ THỂ ĐÃ ĐƯỢC LƯU. Đồng chí đã kiểm tra danh sách hồ sơ (nguồn ki-ốt) chưa? '
      + 'Bấm OK để bỏ đơn đang chờ và nhập đơn mới.')) return;
    reset();
  }

  async function submit() {
    setErr('');
    if (content.trim().length < 20) { setErr('Nội dung phải từ 20 ký tự trở lên.'); return; }
    if (!category) { setErr('Chưa chọn nhóm xử lý.'); return; }
    if (fullName.trim().length < 2) { setErr('Chưa nhập họ tên công dân.'); return; }
    if (!/^0\d{9}$/.test(phone)) { setErr('Số điện thoại phải gồm 10 số, bắt đầu bằng 0.'); return; }

    setBusy(true);
    const maLanGui = maChoLanGui(maLanGuiRef.current);
    maLanGuiRef.current = maLanGui;
    /* Lưu TRƯỚC khi gửi: tải lại trang giữa chừng cũng không mất mã */
    luuMaDangCho(sessionStorage, maLanGui);
    try {
      const r = await adminFetch<KioskResult>('/api/admin/kiosk/submit', {
        method: 'POST',
        body: JSON.stringify({ content, category, fullName, phone, maLanGui }),
      });
      quenDonCho();
      setResult(r);
    } catch (e) {
      const xl = xuLyLoiKiosk(e);
      setErr(xl.thongBao);
      if (xl.dangCho) {
        setDangCho(true); setCoDonCho(true);
      } else if (!coDonCho) {
        /* Máy chủ từ chối trước khi lưu (thiếu ô...) — không có gì đang chờ */
        xoaMaDangCho(sessionStorage);
      }
    } finally {
      setBusy(false);
    }
  }

  /**
   * Thoát ký tự HTML trước khi ghép vào phiếu in.
   *
   * VÌ SAO CẦN: cửa sổ in mở bằng window.open('') nên CÙNG NGUỒN GỐC với trang
   * quản trị. Ghép thẳng họ tên do cán bộ gõ vào chuỗi HTML là mở đường XSS:
   * bà con đọc cho cán bộ ghi một "họ tên" kiểu <img src=x onerror=...> là mã
   * chạy trong phiên đăng nhập của cán bộ, truy cập được cả window.opener.
   */
  function thoatHtml(s: unknown) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /** In phiếu tiếp nhận đưa bà con cầm về */
  function printReceipt() {
    if (!result) return;
    const win = window.open('', '_blank', 'width=800,height=600');
    if (!win) return;
    win.document.write(`
      <html><head><meta charset="utf-8"><title>Phiếu tiếp nhận ý kiến</title>
      <style>
        body{font-family:Arial,sans-serif;padding:32px;color:#111}
        .box{border:3px solid #1B5E20;border-radius:12px;padding:28px;max-width:620px;margin:0 auto}
        h1{color:#1B5E20;font-size:20px;margin:0 0 4px;text-align:center}
        .unit{text-align:center;font-size:13px;color:#555;margin-bottom:20px}
        .code{font-size:44px;font-weight:bold;color:#1B5E20;letter-spacing:5px;text-align:center;
              padding:18px;background:#F1F8E9;border-radius:10px;margin:16px 0}
        table{width:100%;font-size:14px;border-collapse:collapse;margin-top:12px}
        td{padding:7px 0;vertical-align:top}
        td:first-child{color:#555;width:130px}
        .note{margin-top:18px;font-size:12px;color:#555;line-height:1.7;border-top:1px dashed #bbb;padding-top:12px}
        .hotline{text-align:center;margin-top:14px;font-size:13px;font-weight:bold;color:#B91C1C}
      </style></head><body>
      <div class="box">
        <h1>PHIẾU TIẾP NHẬN Ý KIẾN</h1>
        <div class="unit">${thoatHtml(donViHienTai().name)}</div>
        <div style="text-align:center;font-size:13px;color:#555">Mã tra cứu của bà con</div>
        <div class="code">${thoatHtml(result.trackingCode)}</div>
        <table>
          <tr><td>Mã PIN trao đổi:</td><td><b>${thoatHtml(result.chatPin || '—')}</b></td></tr>
          <tr><td>Người gửi:</td><td><b>${thoatHtml(fullName)}</b></td></tr>
          <tr><td>Điện thoại:</td><td>${thoatHtml(phone)}</td></tr>
          <tr><td>Nhóm xử lý:</td><td>${thoatHtml(CATEGORIES.find((c) => c.code === category)?.label ?? '')}</td></tr>
          <tr><td>Ngày tiếp nhận:</td><td>${thoatHtml(new Date().toLocaleString('vi-VN'))}</td></tr>
          <tr><td>Hạn xử lý:</td><td><b>${thoatHtml(new Date(result.deadlineAt).toLocaleDateString('vi-VN'))}</b> (${thoatHtml(result.slaDays)} ngày)</td></tr>
        </table>
        <div class="note">
          <b>Cách tra cứu kết quả:</b><br>
          1. Truy cập: <b>${thoatHtml(window.location.host)}</b> → bấm "Tra cứu kết quả"<br>
          2. Nhập mã <b>${thoatHtml(result.trackingCode)}</b> để xem tiến độ xử lý (dùng thêm mã PIN <b>${thoatHtml(result.chatPin || '—')}</b> để nhắn tin / bổ sung thông tin)<br>
          3. Hoặc gọi trực ban đơn vị để được hỗ trợ tra cứu<br><br>
          Danh tính của bà con được bảo mật theo quy định pháp luật.
        </div>
        <div class="hotline">Khẩn cấp gọi 113 · Trực ban: ${thoatHtml(donViHienTai().hotline)}</div>
      </div>
      </body></html>
    `);
    win.document.close();
    win.focus();
    setTimeout(() => {
      try { win.print(); } catch { /* bỏ qua nếu trình duyệt chặn in tự động */ }
    }, 150);
  }

  // ═══════ ĐÃ GỬI XONG — hiện mã cỡ lớn ═══════
  if (result) {
    return (
      <AdminLayout>
        <div className="mx-auto max-w-2xl text-center">
          <CheckCircle2 className="mx-auto mb-3 h-14 w-14 text-emerald-500" />
          <h1 className="mb-1 text-2xl font-extrabold text-slate-800 dark:text-slate-100">
            Đã tiếp nhận ý kiến
          </h1>
          <p className="mb-6 text-sm text-slate-500 dark:text-slate-400">
            Cán bộ in phiếu đưa bà con cầm về để tra cứu sau
          </p>

          <div className="mb-6 rounded-2xl border-4 border-primary-600 bg-primary-50 p-8 dark:bg-primary-900/20">
            <p className="mb-2 text-sm font-semibold text-slate-600 dark:text-slate-300">MÃ TRA CỨU</p>
            <p className="font-mono text-5xl font-extrabold tracking-[0.2em] text-primary-700 dark:text-primary-300">
              {result.trackingCode}
            </p>
            {result.chatPin && (
              <p className="mt-3 text-base font-bold text-slate-700 dark:text-slate-200">
                Mã PIN trao đổi: <span className="font-mono tracking-widest text-primary-700 dark:text-primary-300">{result.chatPin}</span>
              </p>
            )}
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
              Hạn xử lý: <b>{new Date(result.deadlineAt).toLocaleDateString('vi-VN')}</b> ({result.slaDays} ngày)
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              onClick={printReceipt}
              className="btn-shine flex min-h-[56px] items-center justify-center gap-2 rounded-xl bg-primary-600 px-8 text-base font-bold text-white transition hover:bg-primary-700"
            >
              <Printer className="h-5 w-5" /> In phiếu cho bà con
            </button>
            <button
              onClick={reset}
              className="flex min-h-[56px] items-center justify-center gap-2 rounded-xl border-2 border-slate-300 px-8 text-base font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-5 w-5" /> Nhập cho người tiếp theo
            </button>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // ═══════ FORM NHẬP ═══════
  return (
    <AdminLayout>
      <div className="mx-auto max-w-3xl">
        <h1 className="mb-1 text-xl font-extrabold text-slate-800 dark:text-slate-100">
          Ki-ốt tiếp dân — nhập hộ ý kiến
        </h1>
        <p className="mb-6 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          Dùng khi bà con đến trực tiếp trụ sở trình bày. Cán bộ nghe và nhập hộ, in phiếu
          có mã tra cứu đưa bà con cầm về. Không cần bà con có điện thoại hay email.
        </p>

        {/* 1. Nội dung */}
        <div className="mb-5">
          <label className="mb-2 block text-base font-bold text-slate-700 dark:text-slate-200">
            1. Nội dung bà con trình bày
          </label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            readOnly={dangCho}
            rows={6}
            placeholder="Ghi lại lời bà con: thời gian, địa điểm, sự việc cụ thể..."
            className="w-full rounded-xl border-2 border-slate-300 bg-white px-4 py-3 text-base leading-relaxed transition-all focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
          />
          <div className="mt-2 flex items-center justify-between">
            <VoiceInput onText={(t) => { if (!dangCho) setContent((c) => (c ? c.trimEnd() + ' ' : '') + t); }} />
            <span className="text-xs text-slate-400">{content.length} ký tự (tối thiểu 20)</span>
          </div>
          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-400">
            <Mic className="h-3.5 w-3.5" /> Cán bộ có thể bấm "Nói thay vì gõ" để nhập nhanh hơn
          </p>
        </div>

        {/* 2. Nhóm xử lý */}
        <div className="mb-5">
          <label className="mb-2 block text-base font-bold text-slate-700 dark:text-slate-200">
            2. Nhóm xử lý
          </label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {CATEGORIES.map((c) => (
              <label
                key={c.code}
                className="flex min-h-[60px] cursor-pointer items-center gap-3 rounded-xl border-2 border-slate-200 bg-white p-3 transition has-[:checked]:border-primary-500 has-[:checked]:bg-primary-50 dark:border-slate-700 dark:bg-slate-800/60 dark:has-[:checked]:bg-primary-900/20"
              >
                <input
                  type="radio"
                  name="cat"
                  checked={category === c.code}
                  onChange={() => setCategory(c.code)}
                  disabled={dangCho}
                  className="h-5 w-5 shrink-0 accent-primary-600"
                />
                <span>
                  <span className="block text-sm font-bold text-slate-700 dark:text-slate-200">{c.label}</span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">{c.desc}</span>
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* 3. Thông tin bà con */}
        <div className="mb-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-base font-bold text-slate-700 dark:text-slate-200">
              3. Họ tên bà con
            </label>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              readOnly={dangCho}
              placeholder="Nguyễn Văn A"
              className="w-full rounded-xl border-2 border-slate-300 bg-white px-4 py-3 text-base transition-all focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="mb-2 block text-base font-bold text-slate-700 dark:text-slate-200">
              4. Số điện thoại
            </label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              readOnly={dangCho}
              inputMode="numeric"
              placeholder="0912345678"
              className="w-full rounded-xl border-2 border-slate-300 bg-white px-4 py-3 text-base transition-all focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
        </div>

        {/* Mức khẩn: hệ thống tự đánh giá theo nội dung (ADR-003 việc 10) */}
        <p className="mb-6 text-xs text-slate-500 dark:text-slate-400">
          Mức độ khẩn cấp do hệ thống tự đánh giá theo nội dung. Việc đang xảy ra, nguy hiểm tính mạng:
          báo ngay trực ban hoặc 113, không chờ hệ thống.
        </p>

        {err && (
          <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-600 dark:bg-red-900/20 dark:text-red-400">
            {err}
          </p>
        )}

        <button
          onClick={submit}
          disabled={busy}
          className="btn-shine flex min-h-[60px] w-full items-center justify-center gap-2 rounded-xl bg-primary-600 text-lg font-bold text-white transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy && <Loader2 className="h-5 w-5 animate-spin" />}
          {busy ? 'Đang lưu...' : dangCho ? 'Gửi lại đơn này' : 'Tiếp nhận và cấp mã tra cứu'}
        </button>

        {coDonCho && (
          <button
            onClick={boDonDangCho}
            disabled={busy}
            className="mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-2 border-slate-300 text-base font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-5 w-5" /> Bỏ đơn đang chờ — nhập đơn mới
          </button>
        )}

        <p className="mt-3 text-center text-xs leading-relaxed text-slate-400">
          Ý kiến nhập tại ki-ốt được xác minh trực tiếp bởi cán bộ tiếp dân,
          không cần xác thực email. Hệ thống ghi nhật ký cán bộ nhập hộ.
        </p>
      </div>
    </AdminLayout>
  );
}
