/**
 * PHÁT HIỆN NỘI DUNG NHẢM
 * ============================================================================
 *
 * Bắt các kiểu gõ bừa cho đủ số ký tự tối thiểu, ví dụ:
 *
 *   "Aaaabdjiwma"           -> gõ bừa, không phải tiếng Việt
 *   "aaaaaaaaaaaaaaaaaaaa"  -> lặp một ký tự
 *   "asdfghjkl qwerty"      -> rê tay trên bàn phím
 *   "test test test test"   -> lặp một từ
 *   "111111111111"          -> toàn số
 *   "ádfjk ;lasdjf ;lkasjd" -> phụ âm liên tiếp, không có nguyên âm
 *
 * VÌ SAO CẦN:
 * Ô nội dung bắt tối thiểu 20 ký tự để bà con mô tả cho rõ. Nhưng người muốn
 * nghịch chỉ cần gõ bừa cho đủ 20 ký tự là gửi được. Mỗi ý kiến rác đều tốn
 * công cán bộ mở ra đọc rồi mới xoá được.
 *
 * NGUYÊN TẮC KHI VIẾT BỘ LỌC NÀY:
 * Thà bỏ lọt còn hơn chặn nhầm. Chặn nhầm một tố giác thật thì hậu quả nặng
 * hơn nhiều so với việc cán bộ phải xoá một ý kiến rác. Vì vậy mọi ngưỡng
 * dưới đây đều đặt ở mức DỄ DÃI, và chỉ chặn khi có bằng chứng rõ ràng.
 */

const bo_dau = (t) =>
  String(t)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();

/* Các dãy phím nằm cạnh nhau — rê tay là ra đúng thứ tự này.
   ĐÃ BỎ dãy số '1234567890' (P143): số điện thoại, số tài khoản của kẻ gian trong tin tố giác
   lừa đảo hay có 5 số liền nhau ("0901234567", "123456789") — bị cộng 40 điểm "rê tay". Gõ bừa
   toàn số đã có rào "hầu như không có chữ cái" bắt. */
const DAY_PHIM = [
  'qwertyuiop', 'asdfghjkl', 'zxcvbnm',
  'qwerty', 'asdfgh', 'zxcvbn',
  'poiuytrewq', 'lkjhgfdsa', 'mnbvcxz',
];

/* Chữ viết tắt viết HOA, 2–6 chữ cái: TP, TPHCM, UBND, CSGT, CCCD, KCN, BHXH… Không phải "tiếng"
   nên không xét theo luật ghép vần (P143: "TP. Thủ Đức", "TPHCM" bị tính là không đọc được).
   Dài hơn 6 chữ thì vẫn xét — chữ HOA gõ bừa dài không được miễn. */
const laVietTat = (tuGoc) => /^\p{Lu}{2,6}$/u.test(tuGoc);

/* Độ đa dạng từ: số từ khác nhau / tổng số từ. Văn bản dài thì tỉ lệ này TỰ GIẢM (hư từ "của, là,
   và", "đối tượng", "xe máy" lặp lại khi kể chi tiết) nên văn bản trên 30 từ tính TRUNG BÌNH TRƯỢT
   trên từng khung 30 từ — tin dài, kỹ không bị coi là lặp chỉ vì dài (P143). */
function doDaDang(cacTu) {
  const KHUNG = 30;
  if (cacTu.length <= KHUNG) return new Set(cacTu).size / cacTu.length;
  let tong = 0, soKhung = 0;
  for (let i = 0; i + KHUNG <= cacTu.length; i += 5) {
    tong += new Set(cacTu.slice(i, i + KHUNG)).size / KHUNG;
    soKhung += 1;
  }
  return tong / soKhung;
}

/* Đoạn LẶP LIỀN NHAU dài nhất: một cụm 1–4 từ lặp sát nhau bao nhiêu lần ("không có gì không
   có gì không có gì"). Trả { soLan, n, cum }. Chỉ tính lặp LIỀN — "đối tượng A … đối tượng B …
   đối tượng C" là cách kể bình thường, không phải lặp (P143). */
function doanLapLienNhau(cacTu) {
  const N = cacTu.length;
  const giong = (a, b, n) => { for (let k = 0; k < n; k += 1) if (cacTu[a + k] !== cacTu[b + k]) return false; return true; };
  let tot = { soLan: 1, n: 1, cum: '' };
  for (let n = 1; n <= 4; n += 1) {
    let i = 0;
    while (i + n <= N) {
      let soLan = 1;
      while (i + (soLan + 1) * n <= N && giong(i, i + soLan * n, n)) soLan += 1;
      if (soLan * n > tot.soLan * tot.n) tot = { soLan, n, cum: cacTu.slice(i, i + n).join(' ') };
      /* Bỏ qua phần đã nằm trong đoạn lặp: bắt đầu giữa đoạn không dài hơn -> tuyến tính theo độ dài */
      i += soLan > 1 ? (soLan - 1) * n + 1 : 1;
    }
  }
  return tot;
}

/* Từ tiếng Việt thông dụng — dùng để xác nhận đây là câu tiếng Việt thật.
   Chỉ cần khớp vài từ là đủ kết luận không phải gõ bừa. */
const TU_THONG_DUNG = [
  'toi', 'la', 'co', 'khong', 'duoc', 'nguoi', 'nha', 'o', 'tai', 'cho', 'nay',
  'va', 'cua', 'cho', 'den', 'di', 'ra', 'vao', 'len', 'xuong', 'nhieu', 'rat',
  'bi', 'da', 'se', 'dang', 'thi', 'ma', 'nhung', 'vi', 'nen', 'mong', 'xin',
  'de nghi', 'kinh', 'ba con', 'cong an', 'khu vuc', 'duong', 'xa', 'phuong',
  'ap', 'khom', 'gio', 'ngay', 'dem', 'sang', 'chieu', 'toi qua', 'hom',
  'viec', 'vu', 'tinh hinh', 'phan anh', 'bao', 'giup', 'lam', 'gay', 'anh huong',
];

/* --------------------------------------------------------------------------
   KIỂM TRA "TIẾNG" CÓ ĐỌC ĐƯỢC KHÔNG

   Tiếng Việt có cấu trúc rất chặt: [phụ âm đầu] + [nguyên âm] + [phụ âm cuối].
   Chỉ 27 phụ âm đầu và 8 phụ âm cuối được phép.

   Nhờ vậy phân biệt được ngay:
       "truong"  -> tr + uo + ng   ✅ đọc được
       "bdjiwma" -> bdj...          ❌ không đọc được

   Đây là dấu hiệu mạnh nhất để bắt gõ bừa, và bắt được cả chuỗi NGẮN —
   những rào khác đều cần văn bản đủ dài mới hoạt động.
   -------------------------------------------------------------------------- */

const PHU_AM_DAU = [
  'ngh', 'ng', 'nh', 'ch', 'gh', 'gi', 'kh', 'ph', 'qu', 'th', 'tr',
  'b', 'c', 'd', 'g', 'h', 'k', 'l', 'm', 'n', 'p', 'r', 's', 't', 'v', 'x',
];
const PHU_AM_CUOI = ['ng', 'nh', 'ch', 'c', 'm', 'n', 'p', 't'];

/** Một "tiếng" có đọc được theo luật tiếng Việt không? */
function tiengDocDuoc(tieng) {
  let s = tieng;
  if (!s || !/^[a-z]+$/.test(s)) return true; // có số hoặc ký tự khác -> bỏ qua, không xét

  // Bóc phụ âm đầu (thử cụm dài trước: ngh trước ng trước n)
  for (const pa of PHU_AM_DAU) {
    if (s.startsWith(pa)) { s = s.slice(pa.length); break; }
  }
  // Bóc phụ âm cuối
  for (const pc of PHU_AM_CUOI) {
    if (s.length > 1 && s.endsWith(pc)) { s = s.slice(0, -pc.length); break; }
  }
  // Phần còn lại phải toàn nguyên âm, tối đa 3 (uye, uyu, oai...)
  return /^[aeiouy]{1,3}$/.test(s);
}

/**
 * Kiểm tra một đoạn văn bản.
 * @returns {{ nham: boolean, lyDo: string, diem: number, chiTiet: string[] }}
 *   nham = true  -> nên CHẶN, kèm câu giải thích cho bà con
 *   diem         -> càng cao càng đáng ngờ (để ghi log, tiện chỉnh ngưỡng sau)
 */
export function kiemTraNoiDungNham(vanBanGoc) {
  const goc = String(vanBanGoc || '').trim();
  const t = bo_dau(goc);
  const chiTiet = [];
  let diem = 0;

  // Quá ngắn thì đã có lớp kiểm tra khác lo, ở đây bỏ qua
  if (goc.length < 8) return { nham: false, lyDo: '', diem: 0, chiTiet: [] };

  const chuCai = t.replace(/[^a-z]/g, '');
  const cacTu = t.split(/[^a-z0-9]+/).filter(Boolean);
  /* Cụm chữ GIỮ NGUYÊN chữ hoa/thường — để nhận ra chữ viết tắt (TPHCM, UBND) */
  const tuGoc = goc.split(/[^\p{L}\p{N}]+/u).filter(Boolean);

  /* ---- 1. Lặp cùng một CHỮ CÁI quá nhiều lần liên tiếp ----------------
     "aaaaaa" — người viết thật không bao giờ gõ quá 3 chữ giống nhau
     liên tiếp (trừ vài trường hợp nhấn mạnh như "hlepppp").
     Chỉ xét CHỮ CÁI, trừ 'x' (P143): số tiền viết liền "5000000 đồng", số điện thoại che
     bớt "0909xxxx12", "!!!!" lúc hoảng đều là cách viết của người thật. */
  const lapKyTu = t.match(/([a-wyz])\1{3,}/g);
  if (lapKyTu) {
    diem += 40;
    chiTiet.push(`lặp ký tự "${lapKyTu[0][0]}" ${lapKyTu[0].length} lần liên tiếp`);
  }

  /* ---- 2. Toàn số hoặc toàn ký tự đặc biệt --------------------------- */
  if (chuCai.length < goc.replace(/\s/g, '').length * 0.3) {
    diem += 35;
    chiTiet.push('hầu như không có chữ cái');
  }

  /* ---- 3. Rê tay trên bàn phím --------------------------------------- */
  for (const day of DAY_PHIM) {
    for (let i = 0; i + 5 <= day.length; i++) {
      if (t.includes(day.slice(i, i + 5))) {
        diem += 40;
        chiTiet.push(`chứa dãy phím liền nhau "${day.slice(i, i + 5)}"`);
        break;
      }
    }
    if (diem >= 40) break;
  }

  /* ---- 4. Lặp lại cùng một từ ----------------------------------------
     "test test test test" — đếm tỷ lệ từ khác nhau trên tổng số từ. */
  if (cacTu.length >= 4) {
    const tyLeKhacNhau = doDaDang(cacTu);
    if (tyLeKhacNhau <= 0.25) {
      /* Rất ít từ khác nhau -> đủ mạnh để chặn một mình.
         Trước đây chỉ cộng 35, chưa tới ngưỡng 60 nên
         "xin chào xin chào xin chào xin chào" vẫn lọt qua. */
      diem += 60;
      chiTiet.push('lặp đi lặp lại cùng một vài từ');
    } else if (tyLeKhacNhau <= 0.4) {
      diem += 35;
      chiTiet.push('lặp đi lặp lại cùng một vài từ');
    }
  }

  /* ---- 4b. Lặp lại nguyên một CỤM TỪ ----------------------------------
     Khác mục 4 ở chỗ: mục 4 đếm từ rời, mục này bắt cả cụm.

     Vì sao cần thêm: bà con gõ bừa bằng TỪ TIẾNG VIỆT THẬT thì mục 4 không
     bắt được. Ví dụ "không có gì không có gì không có gì không có gì" —
     mỗi từ đều là tiếng Việt hợp lệ, tỷ lệ nguyên âm bình thường, không có
     dãy phím liền. Nhưng cả câu rõ ràng vô nghĩa.

     Cách làm (P143): tìm đoạn một cụm 1–4 từ lặp LIỀN NHAU từ 3 lần trở lên, và đoạn lặp đó
     chiếm ít nhất nửa số từ của cả tin. Bản cũ đếm một cụm 2–4 từ xuất hiện 3 lần Ở BẤT KỲ
     ĐÂU — tin tố giác càng chi tiết càng hay nhắc lại "đối tượng", "xe máy", "màu đen", nên
     chặn nhầm đúng những tin có giá trị nhất (P143: tin cướp giật của người vận hành). */
  if (cacTu.length >= 6) {
    const lap = doanLapLienNhau(cacTu);
    if (lap.soLan >= 3 && (lap.soLan * lap.n) / cacTu.length >= 0.5) {
      diem += 60;
      chiTiet.push(`cụm "${lap.cum}" lặp liền nhau ${lap.soLan} lần`);
    }
  }

  /* ---- 5. Thiếu nguyên âm --------------------------------------------
     Tiếng Việt có tỷ lệ nguyên âm rất cao (khoảng 45-50%). Dưới 20% gần
     như chắc chắn là gõ bừa. */
  if (chuCai.length >= 8) {
    const soNguyenAm = (chuCai.match(/[aeiouy]/g) || []).length;
    const tyLe = soNguyenAm / chuCai.length;
    if (tyLe < 0.2) {
      diem += 35;
      chiTiet.push('tỷ lệ nguyên âm quá thấp, không giống tiếng Việt');
    }
  }

  /* ---- 6. Từ dài bất thường ------------------------------------------
     Tiếng Việt viết rời từng tiếng, mỗi tiếng tối đa khoảng 7 chữ cái
     ("nghieng", "thuong"). Một cụm liền 12 chữ cái trở lên là bất thường. */
  const tuDai = cacTu.filter((w) => /^[a-z]+$/.test(w) && w.length >= 10);
  if (tuDai.length > 0) {
    diem += 30;
    chiTiet.push(`có cụm chữ dài bất thường "${tuDai[0]}"`);
  }

  /* ---- 7. Không có từ tiếng Việt thông dụng nào -----------------------
     Đây là dấu hiệu mạnh nhất. Một câu tiếng Việt thật dài trên 20 ký tự
     gần như luôn chứa ít nhất một trong các từ rất thông dụng. */
  const coTuThat = TU_THONG_DUNG.some((w) => ` ${t} `.includes(` ${w} `));
  if (!coTuThat && goc.length >= 12) {
    diem += 30;
    chiTiet.push('không chứa từ tiếng Việt thông dụng nào');
  }

  /* ---- 8. Cả đoạn chỉ là MỘT cụm không dấu cách ----------------------- */
  if (cacTu.length === 1 && goc.replace(/\s/g, '').length >= 10) {
    diem += 25;
    chiTiet.push('cả đoạn là một cụm liền, không có dấu cách');
  }

  /* ---- 9. Phụ âm liên tiếp quá dài ------------------------------------
     Tiếng Việt tối đa 3 phụ âm liền ("ngh"). Từ 5 trở lên là gõ bừa.
     Xét TRONG TỪNG CỤM CHỮ (P143). Bản cũ xét trên chữ cái đã ghép liền cả câu, nên chỗ
     nối giữa hai từ cũng thành "phụ âm liền": "482.xx (không" -> "xxxkh", "TP. Thủ" -> "tpth".
     Bỏ qua cụm có chữ số (biển số, mã) và chữ viết tắt viết HOA (TPHCM). */
  const coCumPhuAm = tuGoc.some((w) => !/\p{N}/u.test(w) && !laVietTat(w)
    && /[bcdfghjklmnpqrstvwxz]{5,}/.test(bo_dau(w)));
  if (coCumPhuAm) {
    diem += 30;
    chiTiet.push('có chuỗi phụ âm liên tiếp không đọc được');
  }

  /* ---- 10. Tỷ lệ "tiếng" đọc được theo luật tiếng Việt ----------------
     Rào mạnh nhất, và là rào DUY NHẤT bắt được chuỗi ngắn như "Aaaabdjiwma".
     Chỉ xét các cụm toàn chữ cái; cụm có số (biển số xe, ngày tháng) bỏ qua. */
  /* Chữ viết tắt viết HOA không phải "tiếng" — không tính vào tỉ lệ (P143) */
  const tuChuCai = tuGoc.filter((w) => !laVietTat(w)).map(bo_dau).filter((w) => /^[a-z]+$/.test(w));
  if (tuChuCai.length > 0) {
    const soDocDuoc = tuChuCai.filter(tiengDocDuoc).length;
    const tyLe = soDocDuoc / tuChuCai.length;
    if (tyLe < 0.4) {
      diem += 40;
      chiTiet.push(`${tuChuCai.length - soDocDuoc}/${tuChuCai.length} cụm chữ không đọc được theo tiếng Việt`);
    } else if (tyLe < 0.65 && tuChuCai.length >= 3) {
      diem += 20;
      chiTiet.push('nhiều cụm chữ không đọc được');
    }
  }

  /* ---- Kết luận -------------------------------------------------------
     Ngưỡng 60: phải có ÍT NHẤT HAI dấu hiệu mạnh mới chặn.
     Một dấu hiệu đơn lẻ có thể là oan (ví dụ bà con viết tắt, viết hoa
     hết, hoặc dùng nhiều số khi ghi biển số xe). */
  const nham = diem >= 60;

  /* ---- Câu nhắc cụ thể theo đúng dấu hiệu bắt được ---------------------
     Trước đây mọi trường hợp đều nhận CÙNG MỘT câu chung chung, nên bà con
     không biết mình sai ở đâu để sửa — dễ bỏ cuộc không gửi nữa.
     Nay nhìn vào chiTiet để nói đúng vấn đề. Xếp theo thứ tự ưu tiên:
     dấu hiệu nào rõ nhất thì nhắc dấu hiệu đó. */
  function nhacCuThe() {
    const co = (tu) => chiTiet.some((c) => c.includes(tu));

    if (co('lặp ký tự'))
      return 'Nội dung có ký tự bị lặp nhiều lần. Bà con vui lòng viết lại bằng câu tiếng Việt bình thường.';
    if (co('dãy phím liền nhau'))
      return 'Nội dung giống như gõ bừa trên bàn phím. Bà con vui lòng mô tả sự việc bằng lời.';
    if (co('lặp đi lặp lại cùng một vài từ'))
      return 'Nội dung lặp lại cùng một vài từ. Bà con vui lòng mô tả rõ sự việc thay vì gõ lặp.';
    if (co('hầu như không có chữ cái'))
      return 'Nội dung hầu như chỉ có chữ số. Bà con vui lòng mô tả sự việc bằng lời.';
    if (co('không đọc được theo tiếng Việt') || co('phụ âm liên tiếp'))
      return 'Nội dung chưa đọc được thành câu tiếng Việt. Bà con vui lòng viết rõ: sự việc gì, ở đâu, khi nào.';
    if (co('không chứa từ tiếng Việt thông dụng'))
      return 'Nội dung chưa rõ nghĩa. Bà con vui lòng mô tả cụ thể: sự việc gì, xảy ra ở đâu, khi nào, ai liên quan.';

    return 'Nội dung có vẻ chưa được viết rõ ràng. Bà con vui lòng mô tả cụ thể sự việc: '
      + 'xảy ra ở đâu, khi nào, ai liên quan — để cán bộ có căn cứ xử lý.';
  }

  return {
    nham,
    diem,
    chiTiet,
    lyDo: nham ? nhacCuThe() : '',
  };
}

/**
 * Kiểm tra HỌ TÊN có phải gõ bừa không.
 * Tên người Việt: chỉ gồm chữ cái và dấu cách, mỗi tiếng 1-7 chữ cái.
 */
export function kiemTraHoTenNham(tenGoc) {
  const ten = String(tenGoc || '').trim();
  if (!ten) return { nham: false, lyDo: '' };

  const t = bo_dau(ten);

  // Có chữ số hoặc ký tự lạ
  if (/[0-9]/.test(ten)) {
    return { nham: true, lyDo: 'Họ tên không được chứa chữ số.' };
  }
  if (/[^\p{L}\s.']/u.test(ten)) {
    return { nham: true, lyDo: 'Họ tên chỉ gồm chữ cái và dấu cách.' };
  }
  // Lặp ký tự
  if (/(.)\1{3,}/.test(t)) {
    return { nham: true, lyDo: 'Họ tên không hợp lệ. Vui lòng nhập đúng họ tên của bà con.' };
  }
  // Một tiếng quá dài
  const tieng = t.split(/\s+/).filter(Boolean);
  if (tieng.some((w) => w.length > 8)) {
    return { nham: true, lyDo: 'Họ tên không hợp lệ. Vui lòng nhập đúng họ tên của bà con.' };
  }
  // Phụ âm liên tiếp
  if (/[bcdfghjklmnpqrstvwxz]{5,}/.test(t.replace(/\s/g, ''))) {
    return { nham: true, lyDo: 'Họ tên không hợp lệ. Vui lòng nhập đúng họ tên của bà con.' };
  }
  // Quá ít tiếng
  if (tieng.length < 2) {
    return { nham: true, lyDo: 'Vui lòng nhập đầy đủ họ và tên.' };
  }

  return { nham: false, lyDo: '' };
}
