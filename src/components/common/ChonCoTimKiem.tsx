/**
 * Ô CHỌN CÓ TÌM KIẾM — thay <select> khi danh sách dài (P147).
 *
 * VÌ SAO: ô "Hoạt động" của trang Nhật ký có hàng chục mục, ô "Cán bộ" dài theo
 * số người — kéo cuộn tìm từng dòng trong <select> rất mệt. Bấm vào là có ô gõ;
 * gõ KHÔNG DẤU vẫn ra ("xem danh tinh" khớp "Xem danh tính"), vì cán bộ hay gõ
 * vội trên máy không cài bộ gõ.
 *
 * Bàn phím: ↑/↓ chọn dòng, Enter chốt, Esc đóng. Bấm ra ngoài là đóng.
 * Chỉ lọc trên danh sách đã có ở trình duyệt — không gọi máy chủ.
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { cn } from '../../utils/helpers';

export interface LuaChon {
  value: string;
  label: string;
}

interface Props {
  value: string;
  onChange: (value: string) => void;
  options: LuaChon[];
  /** Nhãn của lựa chọn rỗng (value = '') — mặc định "Tất cả" */
  nhanTatCa?: string;
  placeholderTim?: string;
  className?: string;
  /** Tên đọc cho trình đọc màn hình khi không bọc trong <label> */
  ariaLabel?: string;
}

/** Bỏ dấu tiếng Việt để so khớp: "Đ" -> "d", "ế" -> "e" */
const boDau = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

export default function ChonCoTimKiem({
  value, onChange, options, nhanTatCa = 'Tất cả', placeholderTim = 'Gõ để tìm…', className, ariaLabel,
}: Props) {
  const [mo, setMo] = useState(false);
  const [tu, setTu] = useState('');
  const [dangTro, setDangTro] = useState(0);
  const goc = useRef<HTMLDivElement>(null);
  const oTim = useRef<HTMLInputElement>(null);
  const danhSach = useRef<HTMLUListElement>(null);
  const idDs = useId();

  const tatCa: LuaChon[] = useMemo(() => [{ value: '', label: nhanTatCa }, ...options], [options, nhanTatCa]);
  const daLoc = useMemo(() => {
    const k = boDau(tu.trim());
    if (!k) return tatCa;
    /* Mọi chữ gõ vào đều phải có, không cần đúng thứ tự: "danh tinh xem" vẫn ra */
    const cacChu = k.split(/\s+/);
    return tatCa.filter((o) => o.value !== '' && cacChu.every((c) => boDau(o.label).includes(c)));
  }, [tu, tatCa]);

  const dangChon = tatCa.find((o) => o.value === value) ?? tatCa[0];

  /* Bấm ra ngoài thì đóng */
  useEffect(() => {
    if (!mo) return;
    const ngoai = (e: MouseEvent) => {
      if (goc.current && !goc.current.contains(e.target as Node)) setMo(false);
    };
    document.addEventListener('mousedown', ngoai);
    return () => document.removeEventListener('mousedown', ngoai);
  }, [mo]);

  /* Mở ra: xoá chữ cũ, trỏ vào mục đang chọn, đặt con trỏ vào ô gõ */
  useEffect(() => {
    if (!mo) return;
    setTu('');
    setDangTro(Math.max(0, tatCa.findIndex((o) => o.value === value)));
    requestAnimationFrame(() => oTim.current?.focus());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mo]);

  useEffect(() => { setDangTro(0); }, [tu]);

  /* Giữ dòng đang trỏ trong tầm nhìn khi đi bằng phím */
  useEffect(() => {
    danhSach.current?.querySelector<HTMLElement>(`[data-chi-so="${dangTro}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [dangTro]);

  const chot = (o: LuaChon | undefined) => {
    if (!o) return;
    onChange(o.value);
    setMo(false);
  };

  const phim = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setDangTro((i) => Math.min(i + 1, daLoc.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setDangTro((i) => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); chot(daLoc[dangTro]); }
    else if (e.key === 'Escape') { e.preventDefault(); setMo(false); }
  };

  return (
    <div ref={goc} className={cn('relative', className)}>
      <button
        type="button"
        role="combobox"
        aria-expanded={mo}
        aria-controls={idDs}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        onClick={() => setMo((m) => !m)}
        onKeyDown={(e) => { if (!mo && (e.key === 'ArrowDown' || e.key === 'Enter')) { e.preventDefault(); setMo(true); } }}
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-left text-sm text-slate-700 hover:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
      >
        <span className="truncate">{dangChon.label}</span>
        <ChevronDown className={cn('h-4 w-4 shrink-0 text-slate-400 transition-transform', mo && 'rotate-180')} aria-hidden />
      </button>

      {mo && (
        <div className="absolute left-0 z-30 mt-1 w-full min-w-[16rem] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center gap-2 border-b border-slate-100 px-3 py-2 dark:border-slate-700">
            <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
            <input
              ref={oTim}
              value={tu}
              onChange={(e) => setTu(e.target.value)}
              onKeyDown={phim}
              placeholder={placeholderTim}
              aria-label={placeholderTim}
              aria-controls={idDs}
              className="w-full bg-transparent text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none dark:text-slate-200"
            />
          </div>
          <ul ref={danhSach} id={idDs} role="listbox" className="max-h-64 overflow-y-auto py-1">
            {daLoc.length === 0 && (
              <li className="px-3 py-2 text-sm text-slate-400">Không thấy mục nào khớp “{tu.trim()}”</li>
            )}
            {daLoc.map((o, i) => {
              const chon = o.value === value;
              return (
                <li
                  key={o.value || '__tat_ca__'}
                  role="option"
                  aria-selected={chon}
                  data-chi-so={i}
                  onMouseEnter={() => setDangTro(i)}
                  onMouseDown={(e) => e.preventDefault()}   // giữ con trỏ ở ô gõ
                  onClick={() => chot(o)}
                  className={cn(
                    'flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm text-slate-700 dark:text-slate-200',
                    i === dangTro && 'bg-primary-50 dark:bg-primary-900/30',
                    chon && 'font-semibold text-primary-700 dark:text-primary-300'
                  )}
                >
                  <span>{o.label}</span>
                  {chon && <Check className="h-4 w-4 shrink-0" aria-hidden />}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
