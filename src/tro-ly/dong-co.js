/**
 * BỘ MÁY TRỢ LÝ HỎI ĐÁP — chạy ngay trên máy của bà con (P148, ADR-010)
 * ============================================================================
 *
 * VÌ SAO KHÔNG CÒN GỌI DỊCH VỤ AI BÊN NGOÀI:
 *   - Bà con hay gõ vào ô trò chuyện chính chuyện mình định báo ("hàng xóm tôi
 *     bán ma tuý ở…"). Gửi câu đó sang máy chủ của hãng AI là đưa một tin tố
 *     giác ra khỏi đơn vị — đúng thứ hệ thống được dựng lên để bảo vệ.
 *   - Mô hình ngôn ngữ trả lời trôi chảy cả khi sai: bịa mức phạt, bịa thời hạn,
 *     bịa tính năng. Trợ lý của cơ quan công an nói sai mà nói chắc thì bà con
 *     làm theo, hậu quả đổ lên người dân.
 *   - Phụ thuộc khoá, hạn mức, mạng ra nước ngoài: hết hạn mức là trợ lý câm.
 *
 * NÊN Ở ĐÂY: câu trả lời đều soạn sẵn trong tri-thuc.js (người vận hành đọc,
 * sửa được), bộ máy chỉ làm một việc — nhận ra câu hỏi đang nói về chủ đề nào.
 * Không có gì rời khỏi trình duyệt: không máy chủ, không dịch vụ ngoài, không
 * lưu câu hỏi ở đâu khác ngoài chính khung trò chuyện trên máy bà con.
 *
 * CÁCH NHẬN RA CÂU HỎI (đủ dùng cho câu ngắn, viết vội, thiếu dấu):
 *   1. Tách TIẾNG, giữ cả dạng bỏ dấu lẫn dạng còn dấu. Mở viết tắt ("sdt",
 *      "ko", "cccd"…), gỡ lối gõ Telex khi máy chưa bật bộ gõ ("aanr danh"), sửa
 *      lỗi gõ dựa trên ngữ cảnh ("tra cuuu" -> "tra cuu" vì "tra cuu" là cặp chữ
 *      có trong tri thức; một chữ lạ đứng một mình thì KHÔNG sửa, sửa bừa còn tệ
 *      hơn để nguyên).
 *   2. So CỤM TỪ của từng chủ đề theo DẤU — cùng quy tắc với bộ phân loại ở máy
 *      chủ (server/src/lib/khop-tu-khoa.js, P144): câu gõ CÓ DẤU thì tiếng có
 *      dấu phải đúng dấu, và tiếng gõ thiếu dấu là CHỮ THẬT ("mua vé" là mua,
 *      không phải mưa; "tư vấn" không phải "tự vẫn"). Câu gõ không dấu cả câu
 *      thì khớp theo dạng bỏ dấu — bà con không bật bộ gõ.
 *      Cụm dài nặng điểm hơn cụm ngắn; khớp nhiều cụm thì cộng dồn nhưng giảm
 *      dần, để một cụm thật trúng thắng ba chữ chung chung.
 *   3. Cộng thêm điểm GIỐNG CÂU MẪU: câu hỏi phủ được bao nhiêu phần thông tin
 *      (chữ hiếm nặng hơn chữ thường gặp) trong bộ chữ của chủ đề.
 *   4. Quyết định: đủ chắc thì trả lời; lưng chừng thì HỎI LẠI kèm vài chủ đề
 *      gần nhất cho bà con bấm; quá xa thì nói thẳng là ngoài phạm vi và chỉ
 *      chỗ hỏi người thật (trực ban, 113). Không bao giờ đoán bừa cho có.
 *
 * Tệp này là JavaScript thuần (kèm dong-co.d.ts cho TypeScript) để bộ test của
 * máy chủ (`cd server && npm test`) nạp thẳng được, không cần bước biên dịch.
 */

/* ------------------------------------------------------------------------ */
/* 1. TÁCH TIẾNG, CHUẨN HOÁ                                                   */
/* ------------------------------------------------------------------------ */

/** Bỏ dấu tiếng Việt, về chữ thường: "Đăng ký" -> "dang ky" */
export function boDau(s) {
  return String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

/* Dấu THANH (huyền, sắc, ngã, hỏi, nặng). Dấu mũ/móc/trăng là một phần của chữ. */
const DAU_THANH = /[\u0300\u0301\u0303\u0309\u0323]/g;

/**
 * Dạng còn dấu để so của một tiếng: dấu thanh dồn về cuối ("hoà" = "hòa").
 * "đ" là chữ riêng, không phải "d" gõ thiếu: "đâm" ≠ "dâm", "đầu hẻm" ≠ "dầu",
 * "đông người" ≠ "mưa dông" — giống bộ phân loại ở máy chủ.
 */
function dangCoDau(tieng) {
  const d = tieng.normalize('NFD');
  const thanh = (d.match(DAU_THANH) || []).join('');
  return d.replace(DAU_THANH, '') + thanh;
}

/**
 * Một tiếng: kd = bỏ dấu (để tra), cd = còn dấu (để so dấu), coDau = tiếng có dấu.
 * Tiếng do bộ máy SINH RA (mở viết tắt, sửa lỗi gõ) có cd = null: không biết
 * dấu, nên so lỏng.
 */
function tachTieng(s) {
  return String(s ?? '').toLowerCase().normalize('NFC')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map((goc) => {
      const kd = boDau(goc).replace(/[^a-z0-9]/g, '');
      const cd = dangCoDau(goc);
      return { kd, cd, coDau: cd !== kd };
    })
    .filter((t) => t.kd);
}
const tiengMoi = (kd) => ({ kd, cd: null, coDau: false });
const noiTieng = (ds) => ds.map((t) => t.kd).join(' ');

/* Câu "gõ có dấu" khi từ 30% số tiếng có chữ trở lên mang dấu — cùng ngưỡng với
   bộ phân loại ở máy chủ. Lẫn vài từ tiếng Anh, viết tắt vẫn qua ngưỡng. */
const NGUONG_GO_CO_DAU = 0.3;
function laGoCoDau(ds) {
  const coChu = ds.filter((t) => /[a-z]/.test(t.kd));
  return coChu.length > 0 && coChu.filter((t) => t.coDau).length / coChu.length >= NGUONG_GO_CO_DAU;
}

/* Viết tắt, cách gõ tắt hay gặp -> dạng đầy đủ (đã bỏ dấu). So theo TỪ NGUYÊN VẸN,
   và chỉ với tiếng gõ không dấu (đã có dấu thì là chữ thật, không phải viết tắt).
   ⚠️ Chỉ đưa vào chữ KHÔNG nước đôi. "hong" vừa là "hông" (= không) vừa là
   "hỏng"; "bn" vừa là "bạn" vừa là "bao nhiêu" — để nguyên, đoán sai còn hại hơn. */
const VIET_TAT = new Map(Object.entries({
  ko: 'khong', k: 'khong', kg: 'khong', khg: 'khong', hok: 'khong', hem: 'khong', hk: 'khong',
  dc: 'duoc', dk: 'dang ky', dky: 'dang ky', dki: 'dang ky',
  sdt: 'so dien thoai', dt: 'dien thoai', dthoai: 'dien thoai',
  cccd: 'can cuoc cong dan', cmnd: 'chung minh nhan dan', cmt: 'chung minh nhan dan',
  ubnd: 'uy ban nhan dan', tp: 'thanh pho', tphcm: 'thanh pho ho chi minh', hcm: 'ho chi minh',
  csgt: 'canh sat giao thong', cs113: 'canh sat 113', cskv: 'canh sat khu vuc',
  ntn: 'nhu the nao', lm: 'lam', j: 'gi', z: 'vay', v: 'vay', zay: 'vay', vs: 'voi', ng: 'nguoi', ngta: 'nguoi ta',
  trc: 'truoc', bik: 'biet', bit: 'biet', dag: 'dang', wa: 'qua', ak: 'a', kh: 'khong', chx: 'chua', cx: 'cung',
  mk: 'minh', mik: 'minh', mn: 'moi nguoi', mng: 'moi nguoi', mun: 'muon', r: 'roi', s: 'sao', lsao: 'lam sao', e: 'em',
  kq: 'ket qua', tt: 'thong tin', ttcn: 'thong tin ca nhan', stk: 'so tai khoan', tk: 'tai khoan', mxh: 'mang xa hoi',
  gplx: 'giay phep lai xe', oke: 'ok', okie: 'ok', okela: 'ok',
  tks: 'cam on', thanks: 'cam on', thank: 'cam on', thankyou: 'cam on', camon: 'cam on', cmon: 'cam on',
  nt: 'nhan tin', ib: 'nhan tin', inbox: 'nhan tin', fb: 'facebook', zl: 'zalo',
  app: 'ung dung', web: 'trang web', website: 'trang web', mail: 'email', gmail: 'email',
}));

/* "ca" đứng trước tên cấp hành chính là "công an" ("ca phường"); đứng một mình
   thì nước đôi (cá, cà, ca trực…) nên để nguyên */
const SAU_CA = new Set(['phuong', 'xa', 'tinh', 'quan', 'huyen', 'thanh', 'tp']);

/* Từ địa phương, cách nói thường ngày -> chữ tri thức dùng. Đổi MỘT tiếng lấy MỘT
   tiếng, áp cho cả câu hỏi lẫn cụm từ của tri thức (cùng qua chuanHoaTieng), nên
   tri thức viết "mất bóp" hay "mất ví" đều như nhau.
   Chỉ đưa vào chữ mà nghĩa kia không làm khớp nhầm chủ đề nào: KHÔNG có "ba"
   (= bố, nhưng cũng = số 3: "ba thanh niên đánh con tôi" thành bạo lực gia đình),
   "kêu" ("kêu cứu"), "mắc" ("mắc kẹt"). */
const DONG_NGHIA_CO_DAU = new Map([
  ['xài', 'dùng'], ['coi', 'xem'], ['bóp', 'ví'], ['rớt', 'rơi'], ['lượm', 'nhặt'], ['kiếm', 'tìm'], ['hình', 'ảnh'], ['giùm', 'giúp'],
  ['dùm', 'giúp'], ['tui', 'tôi'], ['hông', 'không'], ['hổng', 'không'], ['mần', 'làm'], ['bịnh', 'bệnh'], ['má', 'mẹ'], ['ghé', 'đến'],
  ['lẹ', 'nhanh'], ['đợi', 'chờ'], ['té', 'ngã'], ['chẳng', 'không'], ['chả', 'không'],
].map(([a, b]) => [dangCoDau(a), b]));
/* …và bản gõ không dấu của những chữ trên mà không trùng chữ khác ("kiem" có thể là
   "kiểm", "rot" là "rót", "ghe" là "ghe thuyền" -> không đưa vào) */
const DONG_NGHIA_KHONG_DAU = new Map([
  ['xai', 'dùng'], ['luom', 'nhặt'], ['gium', 'giúp'], ['tui', 'tôi'], ['coi', 'xem'], ['bop', 'ví'], ['hinh', 'ảnh'],
]);

function chuanHoaTieng(ds) {
  const ra = [];
  const moVietTat = (t) => {
    /* "đc", "sđt", "đk": chỉ có "đ" mà không có dấu thanh/dấu mũ — vẫn là viết tắt */
    const chiCoD = t.cd !== null && t.cd.replace(/đ/g, 'd') === t.kd;
    const mo = t.coDau && !chiCoD ? null : VIET_TAT.get(t.kd);
    return mo ? mo.split(' ').map(tiengMoi) : null;
  };
  const doiDongNghia = (t) => {
    const thay = t.coDau ? DONG_NGHIA_CO_DAU.get(t.cd) : (t.cd !== null ? DONG_NGHIA_KHONG_DAU.get(t.kd) ?? DONG_NGHIA_CO_DAU.get(t.cd) : null);
    return thay ? tachTieng(thay)[0] : t;
  };
  for (let i = 0; i < ds.length; i++) {
    let t = ds[i];
    let mo = moVietTat(t);
    if (!mo) {
      /* "khongggg" -> "khongg" (bộ sửa lỗi gõ lo phần còn lại). Mở viết tắt TRƯỚC
         bước này — gộp trước thì "cccd" thành "ccd", mất luôn */
      const gon = t.kd.replace(/([a-z])\1{2,}/g, '$1$1');
      if (gon !== t.kd) { t = tiengMoi(gon); mo = moVietTat(t); }
    }
    if (!mo && !t.coDau && t.kd === 'ca' && SAU_CA.has(ds[i + 1]?.kd)) mo = [tiengMoi('cong'), tiengMoi('an')];
    if (mo) {
      /* "trang web" -> "trang" + mở "web" = "trang trang web": bỏ phần đầu của chữ mở
         trùng với chữ vừa đứng trước. Không bỏ thì cụm tri thức "trang web này" thành
         "trang trang web này" và câu "web này…" không bao giờ khớp (tương tự "số sđt"). */
      let trung = Math.min(mo.length - 1, ra.length);
      while (trung > 0 && !mo.slice(0, trung).every((x, k) => x.kd === ra[ra.length - trung + k].kd)) trung--;
      ra.push(...mo.slice(trung));
    } else ra.push(doiDongNghia(t));
  }
  return ra;
}

/** Chuẩn hoá một câu về dạng so khớp: bỏ dấu, chữ thường, mở viết tắt. KHÔNG sửa lỗi gõ. */
export function chuanHoa(s) {
  return noiTieng(chuanHoaTieng(tachTieng(s)));
}

/* Chữ chỉ có tác dụng nối câu — không mang thông tin chủ đề. Chỉ dùng cho phần
   "giống câu mẫu"; phần cụm từ vẫn so cả câu nên "ở đâu", "bao lâu" vẫn bắt được.
   ⚠️ KHÔNG có "ma" (mã/mà) — "mã" là chữ then chốt của cả chục chủ đề. */
const TU_NOI = new Set((
  'toi tui minh em anh chi chu bac co cau ban ba con ong ho chung moi nguoi '
  + 'cho hoi xin vui long giup do nho a ah nhe nha nhen ha hen vay the thi la '
  + 'khong duoc nao gi sao lam cua va voi de o tai trong tren ra vao mot cac nhung '
  + 'nay do kia roi se da dang can muon phai nen biet hay nhu neu ve theo tu den bang '
  + 'qua len xuong lai nua oi day luon rat thoi thuc su vi ad bao nhieu khi'
).split(' '));

/* ------------------------------------------------------------------------ */
/* 2. SỬA LỖI GÕ DỰA TRÊN NGỮ CẢNH                                            */
/* ------------------------------------------------------------------------ */

/**
 * Gỡ dấu kiểu Telex còn sót khi máy chưa bật bộ gõ tiếng Việt: "tooi muoons gui
 * aanr danh" -> "toi muon gui an danh". Chữ tiếng Việt bỏ dấu không bao giờ tận
 * cùng bằng s/f/r/x/j và không có "w", "dd", "aa"… nên gỡ những dấu vết đó gần
 * như không đụng nhầm chữ thật. Kết quả chỉ được dùng khi nó là chữ có trong
 * tri thức (xem taoBoSuaLoi).
 */
function goTelex(w) {
  return w
    .replace(/dd/g, 'd')
    .replace(/aa|aw|ee|oo|ow|uw/g, (m) => m[0])
    .replace(/w/g, 'u')
    .replace(/^([a-z]*[aeiouy][a-z]*?)[sfrxj]$/, '$1');
}

/** Mọi chuỗi thu được khi xoá ĐÚNG một ký tự (chỉ mục "xoá đối xứng") */
function xoaMotKyTu(w) {
  const ra = [];
  for (let i = 0; i < w.length; i++) ra.push(w.slice(0, i) + w.slice(i + 1));
  return ra;
}

/**
 * Dựng bộ sửa lỗi gõ từ bộ chữ của tri thức.
 * Chỉ sửa tiếng gõ KHÔNG dấu và KHÔNG có trong bộ chữ (tiếng có dấu là bà con
 * gõ bằng bộ gõ — chữ thật, không đoán lại). Gõ sai một ký tự thì chỉ sửa khi
 * chữ sửa ra tạo thành một CẶP CHỮ có thật trong tri thức với chữ đứng trước
 * hoặc sau nó: tiếng Việt bỏ dấu có rất nhiều chữ cách nhau một ký tự
 * (tinh/minh/ninh…), sửa không nhìn ngữ cảnh là biến câu đúng thành câu sai.
 */
function taoBoSuaLoi(tuVung, capChu) {
  const chiMuc = new Map();   // chuỗi đã xoá 1 ký tự (hoặc nguyên chữ) -> các chữ gốc
  const them = (k, w) => { const ds = chiMuc.get(k); if (ds) ds.add(w); else chiMuc.set(k, new Set([w])); };
  for (const w of tuVung) {
    if (w.length < 2) continue;
    them(w, w);
    for (const x of xoaMotKyTu(w)) them(x, w);
  }

  function ungVien(w) {
    const ra = new Set();
    for (const k of [w, ...xoaMotKyTu(w)]) for (const g of chiMuc.get(k) ?? []) if (g !== w) ra.add(g);
    return [...ra];
  }

  return function sua(ds) {
    const ra = [];
    for (let i = 0; i < ds.length; i++) {
      const t = ds[i];
      const w = t.kd;
      if (t.coDau || tuVung.has(w) || /\d/.test(w)) { ra.push(t); continue; }
      /* (0) gõ kiểu Telex khi máy chưa bật bộ gõ: "aanr" -> "an" */
      const telex = goTelex(w);
      if (telex !== w && tuVung.has(telex)) { ra.push(tiengMoi(telex)); continue; }
      if (w.length < 3) { ra.push(t); continue; }
      const truoc = ra.length ? ra[ra.length - 1].kd : null;
      const sau = ds[i + 1]?.kd ?? null;
      /* (a) gõ sai một ký tự: chọn ứng viên ghép được cặp chữ có thật */
      const hop = ungVien(w).filter((c) => (truoc && capChu.has(`${truoc} ${c}`)) || (sau && capChu.has(`${c} ${sau}`)));
      if (hop.length === 1) { ra.push(tiengMoi(hop[0])); continue; }
      /* (b) gõ dính hai chữ: "tracuu" -> "tra cuu", "andanh" -> "an danh" */
      let tach = null;
      if (w.length >= 4) {
        for (let k = 1; k < w.length; k++) {
          const a = w.slice(0, k); const b = w.slice(k);
          if (tuVung.has(a) && tuVung.has(b) && capChu.has(`${a} ${b}`)) { tach = [tiengMoi(a), tiengMoi(b)]; break; }
        }
      }
      if (tach) ra.push(...tach); else ra.push(t);
    }
    return ra;
  };
}

/* ------------------------------------------------------------------------ */
/* 3. SO CỤM TỪ                                                               */
/* ------------------------------------------------------------------------ */

/* Chữ đệm được phép CHEN VÀO GIỮA một cụm mà cụm vẫn tính là khớp: "số điện
   thoại CỦA công an phường" vẫn khớp cụm "số điện thoại công an phường". Chỉ một
   chữ, và chỉ chữ đệm — KHÔNG có "nó", "không", "đã", "đang": chen những chữ đó
   vào là đổi nghĩa ("muốn nó chết" không phải "muốn chết"). */
const CHU_DEM = new Set(('cua cho thi la cai nay ay nhe nha a ah oi ha vay the roi o ve voi nhung cac mot '
  + 'minh toi em anh chi ban ho duoc giup dum gi').split(' '));

/**
 * Một tiếng của câu có khớp một tiếng của cụm không.
 *
 * Khác bộ phân loại ở máy chủ đúng MỘT chỗ: ở đó tiếng không dấu của từ khoá khớp
 * mọi cách đánh dấu, vì các bảng từ khoá cũ viết toàn không dấu. Tri thức ở đây
 * viết CÓ DẤU từ đầu, nên một tiếng không dấu trong tri thức là chữ thật không
 * dấu: "dao" (con dao) không khớp "dạo", "ngu" không khớp "ngủ", "cho" không
 * khớp "chờ" — khi bà con gõ có dấu.
 *
 * @param chiCoDau cụm có '!' đầu: chỉ tính khi bà con gõ đúng dấu (xem taoBoSo)
 */
function khopTieng(t, p, goCoDau, chiCoDau) {
  if (t.kd !== p.kd) return false;
  if (p.cd === null) return true;                 // tiếng của cụm do mở viết tắt: không biết dấu
  if (t.coDau) return t.cd === p.cd;              // gõ có dấu: phải đúng dấu
  if (t.cd === null) return !chiCoDau;            // tiếng bộ máy sinh ra (mở viết tắt, sửa lỗi gõ)
  if (!p.coDau) return true;                      // hai bên cùng không dấu
  return !goCoDau && !chiCoDau;                   // gõ thiếu dấu: chỉ tính khi CẢ CÂU gõ không dấu
}

/* Tiếng đứng ngay sau những tiếng này là NỬA SAU của một từ ghép, không được làm đầu
   cụm: "tra cứu", "nghiên cứu" không phải lời kêu "cứu". Thiếu luật này, vì bộ so cho
   chen chữ đệm, "mã tra cứu CỦA tôi", "tra cứu GIÚP tôi" khớp cụm khẩn "cứu tôi" — bà
   con hỏi mã tra cứu lại nhận câu trả lời khẩn cấp (đo trên trình duyệt, P148). */
const NUA_SAU_TU_GHEP = new Map([['cuu', new Set(['tra', 'nghien'])]]);

function laNuaSauTuGhep(ds, i) {
  const truoc = NUA_SAU_TU_GHEP.get(ds[i].kd);
  return !!truoc && i > 0 && truoc.has(ds[i - 1].kd);
}

/** Cụm (các tiếng liền nhau, cho chen một chữ đệm) có nằm trong câu không */
function coCum(ds, cum, goCoDau, choChen, chiCoDau) {
  for (let i = 0; i < ds.length; i++) {
    if (!khopTieng(ds[i], cum[0], goCoDau, chiCoDau)) continue;
    if (laNuaSauTuGhep(ds, i)) continue;
    let k = i + 1;
    let j = 1;
    while (j < cum.length && k < ds.length) {
      if (khopTieng(ds[k], cum[j], goCoDau, chiCoDau)) { k++; j++; continue; }
      if (choChen && CHU_DEM.has(ds[k].kd) && k + 1 < ds.length && khopTieng(ds[k + 1], cum[j], goCoDau, chiCoDau)) { k += 2; j++; continue; }
      break;
    }
    if (j === cum.length) return true;
  }
  return false;
}

/**
 * Dựng bộ so cho một cụm của tri thức.
 *   "trụ sở ở đâu"        -> các tiếng liền nhau (cho chen một chữ đệm)
 *   "ẩn danh + an toàn"   -> câu có ĐỦ các phần, ở đâu trong câu cũng được
 *   "!số đề"              -> CHỈ khớp khi bà con gõ đúng dấu. Dành cho cụm mà bản
 *                            không dấu là chuyện khác hẳn: "so de" có thể là "số để
 *                            liên hệ", "choi da" có thể là "chơi đá bóng".
 */
function taoBoSo(chu, choChen = true) {
  let s = String(chu).trim();
  const chiCoDau = s.startsWith('!');
  if (chiCoDau) s = s.slice(1);
  const phan = s.split('+').map((x) => chuanHoaTieng(tachTieng(x))).filter((p) => p.length > 0);
  if (phan.length === 0) return null;
  return {
    ten: (chiCoDau ? '!' : '') + phan.map(noiTieng).join(' + '),
    va: phan.length > 1,
    khop: (ds, goCoDau) => phan.every((p) => coCum(ds, p, goCoDau, choChen, chiCoDau)),
  };
}

/* Bộ so của các cụm tri thức dùng trong hàm (link, batBuoc) — dựng một lần, dùng lại */
const boSoDaDung = new Map();
function coCumTrongCau(chu, tieng, goCoDau) {
  let b = boSoDaDung.get(chu);
  if (b === undefined) { b = taoBoSo(chu); boSoDaDung.set(chu, b); }
  return Boolean(b && b.khop(tieng, goCoDau));
}

/* ------------------------------------------------------------------------ */
/* 4. NHẬN RA TIẾNG ANH                                                       */
/* ------------------------------------------------------------------------ */

/* Chữ chỉ tiếng Anh mới có — người Việt gõ không dấu không dùng những chữ này */
const CHU_TIENG_ANH = new Set((
  'how what where when why which who the is are am do does did can could would should '
  + 'please help report reporting police crime submit track tracking anonymous anonymously '
  + 'emergency english language hello hey thanks thank you your my want need lost '
  + 'number phone call contact address office hours open privacy delete safe secure '
  + 'scam scammed fraud website site page find code receipt chat officer complaint '
  + 'it this that there here with without about from into '
  + 'i send photos pictures upload mean official status pending after happens station ward ambulance fire '
  /* P152: thời tiết, đường ngập, cảnh sát khu vực — không chữ nào trùng một tiếng Việt bỏ dấu */
  + 'will rain today tomorrow weather forecast flood flooded flooding neighbourhood neighborhood news'
).split(' '));

/** Câu này viết bằng tiếng Anh? Cần ít nhất hai chữ chỉ tiếng Anh mới có, và câu gốc không có dấu tiếng Việt. */
export function laTiengAnh(cauGoc, cauChuanHoa) {
  if (/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(cauGoc)) return false;
  const tu = cauChuanHoa.split(' ');
  return tu.filter((w) => CHU_TIENG_ANH.has(w)).length >= 2;
}

/* ------------------------------------------------------------------------ */
/* 5. DỰNG TRỢ LÝ TỪ TRI THỨC                                                 */
/* ------------------------------------------------------------------------ */

/** Ngưỡng điểm — chỉnh theo bộ câu hỏi kiểm thử ở server/tests/tro-ly-hoi-dap.test.js */
export const NGUONG = {
  /** Từ mức này trở lên: trả lời thẳng */
  traLoi: 2,
  /** Từ mức này tới dưới traLoi: hỏi lại, đưa vài chủ đề gần nhất cho bấm */
  hoiLai: 1.05,
  /** Chủ đề thứ hai đạt chừng này phần của chủ đề đứng đầu thì gợi ý kèm */
  sat: 0.8,
};

const GIAM_DAN = 0.6;           // cụm khớp thứ hai tính 60%, thứ ba 36%…
const HE_SO_TRU = 0.35;         // câu có cụm "trừ" của chủ đề: điểm cụm còn 35%
const DIEM_TRUNG_CAU_MAU = 4;   // câu hỏi trùng nguyên văn câu mẫu / câu gợi ý của chủ đề
const HE_SO_GIONG_MAU = 3;      // điểm tối đa của phần "giống câu mẫu"
const DIEM_LIEN_QUAN = 0.5;     // chủ đề nằm trong danh sách "liên quan" của câu trước
const DIEM_LIEN_QUAN_CAU_NGAN = 2.5;   // …khi câu hỏi ngắn kiểu hỏi nối ("có an toàn không?")
const CAU_NGAN = 6;             // số chữ tối đa để coi là câu hỏi nối

/** Trọng số mặc định của một cụm: càng nhiều chữ càng cụ thể (tối đa 4) */
const trongSoMacDinh = (ten) => Math.min(4, ten.split(/ \+ | /).length);

/** Đặc trưng của một câu cho phần "giống câu mẫu": chữ mang nghĩa + cặp chữ liền nhau */
function dacTrung(cau) {
  const tu = cau.split(' ').filter(Boolean);
  const ra = new Set();
  for (const w of tu) if (!TU_NOI.has(w) && (w.length >= 2 || /\d/.test(w))) ra.add(w);
  for (let i = 0; i + 1 < tu.length; i++) {
    if (TU_NOI.has(tu[i]) && TU_NOI.has(tu[i + 1])) continue;
    ra.add(`${tu[i]} ${tu[i + 1]}`);
  }
  return ra;
}

/**
 * Dựng trợ lý từ bộ tri thức (mảng chủ đề — xem tri-thuc.js).
 * Ném lỗi ngay nếu tri thức hỏng cấu trúc: thà trang báo lỗi lúc dựng còn hơn
 * trợ lý chạy mà trả lời lung tung.
 */
export function taoTroLy(triThuc) {
  const { chuDe: dsChuDe, ngoaiPhamVi, ngoaiPhamViEn, hoiLaiMoDau, hoiLaiMoDauEn, goiYMoDau, goiYMoDauEn } = triThuc;
  if (!Array.isArray(dsChuDe) || dsChuDe.length === 0) throw new Error('Tri thức trợ lý rỗng');

  const theoId = new Map();
  for (const c of dsChuDe) {
    if (!c.id || theoId.has(c.id)) throw new Error(`Chủ đề trùng hoặc thiếu mã: ${c.id}`);
    if (!c.hoi || !c.dap) throw new Error(`Chủ đề ${c.id} thiếu câu hỏi hoặc câu trả lời`);
    theoId.set(c.id, c);
  }
  for (const c of dsChuDe) {
    for (const id of c.them ?? []) if (!theoId.has(id)) throw new Error(`Chủ đề ${c.id} trỏ tới chủ đề không có: ${id}`);
  }

  /* Cụm từ của từng chủ đề: bộ so + trọng số. Hai cụm viết y hệt nhau chỉ giữ
     một, lấy trọng số lớn hơn — không thì một chữ được cộng hai lần. */
  const chuCuaCum = (x) => (Array.isArray(x) ? x[0] : x);
  const cumCuaChuDe = dsChuDe.map((c) => {
    const theoChu = new Map();
    for (const x of c.tu ?? []) {
      const [chu, so] = Array.isArray(x) ? x : [x, undefined];
      /* Mảng có lỗ ("tu: [ , 'a']") hay cụm không phải chữ thì String() thành "undefined"
         — một cụm giả khớp với câu có chữ "undefined". Báo lỗi ngay lúc dựng. */
      if (typeof chu !== 'string' || !chu.trim() || (so !== undefined && !(Number.isFinite(so) && so > 0))) {
        throw new Error(`Chủ đề ${c.id} có cụm từ hỏng: ${JSON.stringify(x)}`);
      }
      const khoa = String(chu).toLowerCase().normalize('NFC').trim();
      const bo = taoBoSo(chu, !c.cumLienNhau);
      if (!bo) continue;
      const trongSo = so ?? trongSoMacDinh(bo.ten);
      const cu = theoChu.get(khoa);
      if (!cu || cu.trongSo < trongSo) theoChu.set(khoa, { ...bo, trongSo });
    }
    return {
      c,
      cum: [...theoChu.values()],
      tru: (c.tru ?? []).map((x) => taoBoSo(x)).filter(Boolean),
    };
  });

  /* Từng phần của các câu có trong tri thức (cụm "a + b" tách làm hai phần) */
  const cacCauCua = (c) => [
    c.hoi, ...(c.hoiEn ? [c.hoiEn] : []), ...(c.mau ?? []),
    ...(c.tu ?? []).flatMap((x) => String(chuCuaCum(x)).replace(/^\s*!/, '').split('+')),
  ];

  /* Bộ chữ + cặp chữ có thật trong tri thức — nguyên liệu cho bộ sửa lỗi gõ */
  const tuVung = new Set();
  const capChu = new Set();
  for (const c of dsChuDe) {
    for (const cau of cacCauCua(c)) {
      const tu = chuanHoa(cau).split(' ').filter(Boolean);
      tu.forEach((w) => tuVung.add(w));
      for (let i = 0; i + 1 < tu.length; i++) capChu.add(`${tu[i]} ${tu[i + 1]}`);
    }
  }
  const suaLoi = taoBoSuaLoi(tuVung, capChu);

  /* Câu hỏi trùng nguyên văn câu gợi ý / câu mẫu của chủ đề: gần như chắc chắn
     đúng chủ đề đó — nhất là khi bà con BẤM nút gợi ý (nút gửi nguyên câu "hoi") */
  const cauMauChinhXac = new Map();
  for (const c of dsChuDe) {
    for (const cau of [c.hoi, ...(c.hoiEn ? [c.hoiEn] : []), ...(c.mau ?? [])]) {
      const k = noiTieng(suaLoi(chuanHoaTieng(tachTieng(cau))));
      if (!k) continue;
      if (!cauMauChinhXac.has(k)) cauMauChinhXac.set(k, new Set());
      cauMauChinhXac.get(k).add(c.id);
    }
  }

  /* Phần "giống câu mẫu": đặc trưng mỗi chủ đề + độ hiếm của từng đặc trưng */
  const dtChuDe = dsChuDe.map((c) => {
    const ra = new Set();
    for (const cau of cacCauCua(c)) for (const f of dacTrung(chuanHoa(cau))) ra.add(f);
    return ra;
  });
  const soChuDeCo = new Map();
  for (const ds of dtChuDe) for (const f of ds) soChuDeCo.set(f, (soChuDeCo.get(f) ?? 0) + 1);
  const N = dsChuDe.length;
  const doHiem = (f) => Math.log(1 + N / (soChuDeCo.get(f) ?? 0.5));

  /* So với TỪNG câu mẫu, không so với "túi chữ" gộp của cả chủ đề. Gộp thì chủ
     đề càng nhiều câu mẫu càng dễ nhặt được vài chữ trùng với câu ngoài phạm vi
     ("đổi tiền đô" trúng chữ "đổi" ở câu này, "tiền" ở câu kia) — đo trên các bộ
     câu thử, so từng câu cho nhiều câu đúng hơn và ít câu ngoài phạm vi lọt hơn. */
  const mauCuaChuDe = dsChuDe.map((c) => [c.hoi, ...(c.hoiEn ? [c.hoiEn] : []), ...(c.mau ?? [])]
    .map((cau) => {
      const dt = dacTrung(chuanHoa(cau));
      let tong = 0;
      for (const f of dt) tong += doHiem(f);
      return { dt, tong };
    })
    .filter((m) => m.tong > 0));

  /** Đọc một câu hỏi: tách tiếng, chuẩn hoá, sửa lỗi gõ, nhận tiếng Anh */
  function doc(cauHoi) {
    const goc = String(cauHoi ?? '').slice(0, 1000);
    const tiengGoc = tachTieng(goc);
    const daChuan = chuanHoaTieng(tiengGoc);
    const tieng = suaLoi(daChuan);
    const goCoDau = laGoCoDau(tiengGoc);
    return {
      goc,
      cau: noiTieng(tieng),
      en: laTiengAnh(goc, noiTieng(daChuan)),
      tieng,
      goCoDau,
      /** Câu có chứa cụm này không — cùng quy tắc dấu với phần chấm điểm. Cho tri thức dùng trong link/batBuoc. */
      co: (...cacCum) => cacCum.some((chu) => coCumTrongCau(chu, tieng, goCoDau)),
    };
  }

  /** Chấm điểm mọi chủ đề cho một câu đã đọc */
  function chamDiem(ngu, chuDeTruoc) {
    const { cau, tieng, goCoDau } = ngu;
    const trungMau = cauMauChinhXac.get(cau) ?? new Set();
    const dtCau = dacTrung(cau);
    let tongHiem = 0;
    for (const f of dtCau) tongHiem += doHiem(f);
    const lienQuan = new Set(chuDeTruoc ? theoId.get(chuDeTruoc)?.them ?? [] : []);
    const cauNgan = tieng.length <= CAU_NGAN;

    return cumCuaChuDe.map(({ c, cum, tru }, i) => {
      /* Hai cụm khác dấu mà cùng khớp một chỗ ("ẩn danh" và "an danh" khi câu
         gõ không dấu) là MỘT bằng chứng: giữ trọng số lớn hơn */
      const theoTen = new Map();
      for (const x of cum) {
        if (!x.khop(tieng, goCoDau)) continue;
        const cu = theoTen.get(x.ten);
        if (!cu || cu.trongSo < x.trongSo) theoTen.set(x.ten, x);
      }
      const khop = [...theoTen.values()];
      /* Cụm nằm gọn trong một cụm khác cũng khớp ("ẩn danh" trong "gửi ẩn danh")
         thì không tính thêm — cùng một chỗ trong câu, không phải hai bằng chứng */
      const conLai = khop
        .filter((x) => x.va || !khop.some((y) => y !== x && !y.va && ` ${y.ten} `.includes(` ${x.ten} `)));
      const trung = conLai.map((x) => x.trongSo).sort((a, b) => b - a);
      /* Câu có cụm "trừ" của chủ đề ("chơi đá CẦU", "bổ sung VITAMIN"): câu đang nói
         chuyện khác — hạ cả điểm cụm lẫn điểm giống câu mẫu */
      const biTru = tru.some((t) => t.khop(tieng, goCoDau));
      let diemCum = trung.reduce((s, w, k) => s + w * GIAM_DAN ** k, 0);
      if (biTru) diemCum *= HE_SO_TRU;
      if (trungMau.has(c.id)) diemCum += DIEM_TRUNG_CAU_MAU;

      /* Độ giống câu mẫu gần nhất: trung bình nhân của "câu hỏi được câu mẫu giải
         thích bao nhiêu" và "câu mẫu có mặt trong câu hỏi bao nhiêu". Chỉ một
         chiều thì câu một chữ trùng ("mấy giờ rồi") hoặc câu mẫu dài bị cắt
         vụn đều được điểm cao giả. */
      let giong = 0;
      if (tongHiem > 0) {
        for (const m of mauCuaChuDe[i]) {
          let chung = 0;
          for (const f of m.dt) if (dtCau.has(f)) chung += doHiem(f);
          if (chung === 0) continue;
          const s = Math.sqrt((chung / tongHiem) * (chung / m.tong));
          if (s > giong) giong = s;
        }
      }
      let diemMau = HE_SO_GIONG_MAU * giong ** 1.5;
      if (biTru) diemMau *= HE_SO_TRU;

      /* Câu hỏi nối thường ngắn và dựa vào câu trước ("có an toàn không?" sau khi
         hỏi gửi ẩn danh) — chủ đề liên quan tới câu trước được ưu tiên rõ */
      const thuong = lienQuan.has(c.id) && (diemCum > 0 || diemMau > 0.3) ? (cauNgan ? DIEM_LIEN_QUAN_CAU_NGAN : DIEM_LIEN_QUAN) : 0;
      return { c, i, diem: diemCum + diemMau + thuong, diemCum, diemMau, cumKhop: conLai.map((x) => x.ten) };
    }).sort((a, b) => b.diem - a.diem || (b.c.uuTien ? 1 : 0) - (a.c.uuTien ? 1 : 0));
  }

  const lay = (c, en) => {
    const dap = en && c.dapEn ? c.dapEn : c.dap;
    return typeof dap === 'function' ? dap : () => dap;
  };
  const cauGoiY = (id, en) => {
    const c = theoId.get(id);
    return c ? (en && c.hoiEn ? c.hoiEn : c.hoi) : null;
  };

  /**
   * Trả lời một câu hỏi.
   * @param {string} cauHoi — nguyên văn bà con gõ
   * @param {{ chuDeTruoc?: string | null }} [nguCanh] — chủ đề của câu trả lời ngay trước (để hiểu câu hỏi nối)
   */
  function hoi(cauHoi, nguCanh = {}) {
    const ngu = doc(cauHoi);
    const { cau, en } = ngu;

    if (!cau) {
      return { loai: 'hoi_lai', chuDe: null, noiDung: en ? hoiLaiMoDauEn : hoiLaiMoDau, lienKet: [], goiY: en ? goiYMoDauEn : goiYMoDau, diem: 0, ngonNgu: en ? 'en' : 'vi' };
    }

    const bang = chamDiem(ngu, nguCanh.chuDeTruoc ?? null);
    const [nhat, nhi] = bang;
    /* Chủ đề thường đủ chắc đứng đầu — kèm làm nút gợi ý khi chủ đề đặc biệt thắng */
    const thuongDauBang = (truId) => bang.find((x) => !x.c.uuTien && x.c.id !== truId && x.diem >= NGUONG.traLoi)?.c ?? null;

    /* 1. Đang nguy hiểm thắng MỌI THỨ, kể cả mã tra cứu trong câu. Phải trúng CỤM TỪ
          khẩn cấp thật ("cứu tôi", "đang cháy"…), không tính phần "giống chữ" —
          nếu không thì câu thường có vài chữ chung chung cũng bị coi là khẩn. */
    const uuTien = bang.find((x) => x.c.uuTien && x.diemCum >= NGUONG.traLoi);
    if (uuTien) return dongGoi(uuTien.c, uuTien.diem, thuongDauBang(uuTien.c.id), ngu);

    /* 2. Chủ đề có "bắt buộc" (mã tra cứu, mã PIN gõ trong câu) */
    for (const c of dsChuDe) {
      if (typeof c.batBuoc === 'function' && c.batBuoc(ngu)) return dongGoi(c, 99, thuongDauBang(c.id), ngu);
    }

    if (nhat.diem >= NGUONG.traLoi) {
      const kem = nhi && nhi.diem >= NGUONG.traLoi * 0.75 && nhi.diem >= nhat.diem * NGUONG.sat ? nhi.c : null;
      return dongGoi(nhat.c, nhat.diem, kem, ngu);
    }

    if (nhat.diem >= NGUONG.hoiLai) {
      const ungVien = bang.filter((x) => x.diem >= NGUONG.hoiLai * 0.8).slice(0, 4).map((x) => x.c);
      return {
        loai: 'hoi_lai',
        chuDe: null,
        noiDung: en ? hoiLaiMoDauEn : hoiLaiMoDau,
        lienKet: [],
        goiY: ungVien.map((c) => cauGoiY(c.id, en)),
        diem: nhat.diem,
        ngonNgu: en ? 'en' : 'vi',
        ungVien: ungVien.map((c) => c.id),
      };
    }

    return {
      loai: 'ngoai_pham_vi',
      chuDe: null,
      noiDung: en ? ngoaiPhamViEn : ngoaiPhamVi,
      lienKet: [],
      goiY: en ? goiYMoDauEn : goiYMoDau,
      diem: nhat.diem,
      ngonNgu: en ? 'en' : 'vi',
    };
  }

  function dongGoi(c, diem, kem, ngu) {
    const en = ngu.en && Boolean(c.dapEn);
    /* Bà con hỏi tiếng Anh mà chủ đề chỉ có bản tiếng Việt: nói trước một câu */
    const chiTiengViet = ngu.en && !c.dapEn ? '_(This answer is only available in Vietnamese.)_\n\n' : '';
    const goiY = [];
    if (kem) goiY.push(cauGoiY(kem.id, en));
    for (const id of c.them ?? []) {
      const g = cauGoiY(id, en);
      if (g && !goiY.includes(g)) goiY.push(g);
    }
    const lienKet = typeof c.link === 'function' ? c.link(ngu) : (c.link ?? []);
    return {
      loai: 'tra_loi',
      chuDe: c.id,
      noiDung: chiTiengViet + lay(c, en)(ngu),
      lienKet: lienKet.map((l) => ({ nhan: en && l.nhanEn ? l.nhanEn : l.nhan, duong: l.duong })),
      goiY: goiY.slice(0, 3),
      diem,
      ngonNgu: en ? 'en' : 'vi',
    };
  }

  return {
    hoi,
    /** Câu gợi ý lúc mới mở khung trò chuyện */
    goiYMoDau: (en = false) => (en ? goiYMoDauEn : goiYMoDau),
    /** Dùng cho kiểm thử: điểm 5 chủ đề cao nhất của một câu */
    _chamDiem: (cauHoi, chuDeTruoc) => chamDiem(doc(cauHoi), chuDeTruoc ?? null)
      .slice(0, 5).map((x) => ({ id: x.c.id, diem: +x.diem.toFixed(2), cum: +x.diemCum.toFixed(2), mau: +x.diemMau.toFixed(2) })),
    /** Dùng cho kiểm thử: câu sau khi chuẩn hoá và sửa lỗi gõ */
    _chuanHoaDayDu: (cauHoi) => doc(cauHoi).cau,
    /** Dùng cho kiểm thử và cho người sửa tri thức: vì sao trợ lý chọn chủ đề này (cụm nào khớp,
        chữ nào của câu hỏi chủ đề không giải thích được) */
    _giaiThich: (cauHoi, chuDeTruoc) => {
      const ngu = doc(cauHoi);
      const dtCau = dacTrung(ngu.cau);
      return chamDiem(ngu, chuDeTruoc ?? null).slice(0, 5).map((x) => ({
        id: x.c.id, diem: +x.diem.toFixed(2), cum: +x.diemCum.toFixed(2), mau: +x.diemMau.toFixed(2), cumKhop: x.cumKhop,
        chuNgoai: [...dtCau].filter((f) => !f.includes(' ') && soChuDeCo.has(f) && !dtChuDe[x.i].has(f)),
      }));
    },
    /** Dùng cho kiểm thử: câu hỏi đã đọc, đúng dạng tri thức nhận trong dap/link/batBuoc */
    _doc: doc,
    soChuDe: dsChuDe.length,
  };
}
